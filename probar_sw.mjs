/* Ejecuta docs/sw.js con un Cache API falso para comprobar que aguanta
 * los fallos que nos pasaron de verdad: fotos que no bajan, el redirect
 * del login, y una instalación cortada por la mitad. */

import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";

const BASE = path.dirname(new URL(import.meta.url).pathname);
const SW = path.join(BASE, "docs", "sw.js");
const productos = JSON.parse(
  fs.readFileSync(path.join(BASE, "docs", "productos.json"), "utf8")
);

// Cuántas fotos, cuántos archivos de la app y qué nombre de caché esperar los
// sacamos de los archivos de verdad, así agregar una foto, sumar un archivo a
// la app o cambiar la versión no rompe las pruebas.
const textoSW = fs.readFileSync(SW, "utf8");
const CUANTAS_FOTOS = productos.productos.filter((p) => p.foto).length;
const NOMBRE_CACHE = textoSW.match(/const CACHE = "(.+?)"/)[1];
const CUANTOS_ESENCIALES = textoSW
  .match(/const ESENCIALES = \[([\s\S]*?)\];/)[1]
  .split("\n")
  .filter((linea) => linea.includes('"')).length;

let fallos = 0;
const check = (ok, msg) => { if (!ok) fallos++; console.log(`${ok ? "✓" : "✗"} ${msg}`); };

/** Monta el service worker con una red simulada. */
function montar(red) {
  const almacenes = new Map();

  class CacheFalso {
    constructor() { this.datos = new Map(); }
    async put(k, v) { this.datos.set(String(k), v); }
    async match(k) { return this.datos.get(String(k)); }
    get size() { return this.datos.size; }
  }

  const caches = {
    async open(nombre) {
      if (!almacenes.has(nombre)) almacenes.set(nombre, new CacheFalso());
      return almacenes.get(nombre);
    },
    async keys() { return [...almacenes.keys()]; },
    async delete(nombre) { return almacenes.delete(nombre); },
    async match(k, opciones) {
      if (opciones && opciones.cacheName) {
        const c = almacenes.get(opciones.cacheName);
        return c ? c.match(k) : undefined;
      }
      for (const c of almacenes.values()) {
        const hit = await c.match(k);
        if (hit) return hit;
      }
      return undefined;
    },
  };

  const oyentes = {};
  const self_ = {
    addEventListener: (nombre, fn) => { oyentes[nombre] = fn; },
    skipWaiting: async () => {},
    clients: { claim: async () => {} },
    location: { origin: "https://ejemplo.test" },
  };

  const sandbox = {
    self: self_, caches, fetch: red, console,
    Promise, Map, Set, Object, Array, JSON, String, Number, Error, TypeError,
  };
  sandbox.globalThis = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(fs.readFileSync(SW, "utf8"), sandbox);

  const disparar = async (nombre, evento = {}) => {
    let promesa;
    evento.waitUntil = (p) => { promesa = p; };
    evento.respondWith = (p) => { promesa = p; };
    oyentes[nombre](evento);
    return promesa;
  };

  return { disparar, almacenes, caches };
}

const respuesta = (opciones = {}) => ({
  ok: opciones.ok !== false,
  redirected: !!opciones.redirected,
  clone() { return this; },
  async json() { return productos; },
});

// ---------------------------------------------------------------------------
console.log(`--- 1. todo bien: guarda la app y las ${CUANTAS_FOTOS} fotos ---`);
{
  const { disparar, almacenes } = montar(async () => respuesta());
  await disparar("install");
  const cache = almacenes.get(NOMBRE_CACHE);
  const total = CUANTOS_ESENCIALES + CUANTAS_FOTOS;
  check(cache.size === total,
    `guardó ${cache.size} archivos (${CUANTOS_ESENCIALES} de la app + ${CUANTAS_FOTOS} fotos)`);
  check(!!(await cache.match("index.html")), "index.html quedó guardado");
  check(!!(await cache.match("fotos/klorin.jpg")), "las fotos quedaron guardadas");
}

// ---------------------------------------------------------------------------
console.log("\n--- 2. una foto no baja: el resto se guarda igual ---");
{
  const { disparar, almacenes } = montar(async (ruta) => {
    if (String(ruta).includes("blue-towel")) throw new Error("sin señal");
    return respuesta();
  });
  await disparar("install");
  const cache = almacenes.get(NOMBRE_CACHE);
  const total = CUANTOS_ESENCIALES + CUANTAS_FOTOS;
  check(cache.size === total - 1,
    `guardó ${cache.size} de ${total} (falta sólo la que falló)`);
  check(!!(await cache.match("index.html")), "la app quedó completa igual");
  check(!(await cache.match("fotos/blue-towel.jpg")), "la foto que falló no se guardó");
}

// ---------------------------------------------------------------------------
console.log("\n--- 3. la sesión del login vencida devuelve un redirect ---");
{
  const { disparar, almacenes } = montar(async () => respuesta({ redirected: true }));
  await disparar("install");
  const cache = almacenes.get(NOMBRE_CACHE);
  check(cache.size === 0, "no guardó nada: no se guarda la pantalla de login");
}

// ---------------------------------------------------------------------------
console.log("\n--- 4. instalación a medias: NO borra la versión que funcionaba ---");
{
  const { disparar, almacenes, caches } = montar(async () => { throw new Error("sin señal"); });
  const vieja = await caches.open("noma-stock-v3");
  await vieja.put("index.html", respuesta());
  await vieja.put("app.js", respuesta());

  await disparar("install");
  await disparar("activate");

  check(almacenes.has("noma-stock-v3"), "la versión vieja sigue estando");
  check(!!(await almacenes.get("noma-stock-v3").match("index.html")), "y todavía sirve");
}

// ---------------------------------------------------------------------------
console.log("\n--- 5. instalación completa: SÍ borra la versión vieja ---");
{
  const { disparar, almacenes, caches } = montar(async () => respuesta());
  const vieja = await caches.open("noma-stock-v3");
  await vieja.put("index.html", respuesta());

  await disparar("install");
  await disparar("activate");

  check(!almacenes.has("noma-stock-v3"), "la vieja se borró");
  check(almacenes.has(NOMBRE_CACHE), "queda sólo la nueva");
}

// ---------------------------------------------------------------------------
console.log("\n--- 6. sin señal, encuentra el archivo en una versión anterior ---");
{
  const { disparar, caches } = montar(async () => { throw new Error("sin señal"); });
  const vieja = await caches.open("noma-stock-v2");
  const guardado = respuesta();
  await vieja.put("index.html", guardado);

  const r = await disparar("fetch", {
    request: { method: "GET", url: "https://ejemplo.test/", mode: "navigate" },
  });
  check(r === guardado, "abrió la app usando lo guardado por una versión vieja");
}

console.log("");
process.exit(fallos ? 1 : 0);
