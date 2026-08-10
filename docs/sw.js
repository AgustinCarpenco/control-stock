/* Service worker: guarda la app en el celular para que abra al instante y
 * funcione sin señal.
 *
 * Regla de oro de este archivo: NUNCA dejar el celular peor de como estaba.
 * Si algo no se puede guardar, se sigue igual con lo que haya. Es preferible
 * una app a la que le falte una foto que una app que no abre.
 */

const CACHE = "noma-stock-v8";

// Sin estos archivos la app no funciona.
const ESENCIALES = [
  "./",
  "index.html",
  "estilos.css",
  "calculos.js",
  "app.js",
  "config.js",
  "exceljs.min.js",
  "productos.json",
  "manifest.json",
];

/* Guarda una lista de archivos, uno por uno.
 *
 * Va de a uno a propósito. La forma corta (cache.addAll) guarda todo o nada:
 * si un solo archivo falla, se pierden todos los demás. Así, si una foto no
 * baja, el resto queda guardado igual.
 *
 * Tampoco guardamos respuestas redirigidas: cuando la sesión del login vence,
 * el servidor contesta con un redirect a la pantalla de Cloudflare, y guardar
 * eso significaría mostrar la pantalla de login en vez de la app. */
async function guardar(cache, rutas) {
  await Promise.allSettled(
    rutas.map(async (ruta) => {
      const respuesta = await fetch(ruta, { cache: "reload" });
      if (respuesta.ok && !respuesta.redirected) {
        await cache.put(ruta, respuesta);
      }
    })
  );
}

/* Al instalarse guarda los archivos de la app y también las fotos.
 *
 * Las fotos hay que guardarlas acá a propósito: antes se guardaban recién
 * cuando aparecían en pantalla, y como la lista carga las imágenes a medida
 * que se baja, las de más abajo nunca se pedían y sin conexión salían vacías.
 *
 * La lista sale de productos.json, así que al agregar una foto nueva se
 * guarda sola, sin tocar este archivo. */
self.addEventListener("install", (evento) => {
  evento.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);

      await guardar(cache, ESENCIALES);

      try {
        const respuesta = await fetch("productos.json", { cache: "reload" });
        const datos = await respuesta.json();
        const fotos = datos.productos
          .filter((p) => p.foto)
          .map((p) => "fotos/" + p.foto);
        await guardar(cache, fotos);
      } catch (error) {
        // Sin fotos la app funciona igual: se muestran con el ícono 📦.
      }

      await self.skipWaiting();
    })()
  );
});

/* Borra las versiones viejas, pero sólo si la nueva quedó completa.
 *
 * Si la instalación no llegó a guardar lo esencial (se cortó la señal a mitad,
 * por ejemplo), conviene dejar la versión vieja: es preferible una app
 * desactualizada que abre, a una actualizada que no abre. */
self.addEventListener("activate", (evento) => {
  evento.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      const nuevaSirve = await cache.match("index.html");

      if (nuevaSirve) {
        const claves = await caches.keys();
        await Promise.all(
          claves.filter((k) => k !== CACHE).map((k) => caches.delete(k))
        );
      }

      await self.clients.claim();
    })()
  );
});

/* Busca en TODAS las versiones guardadas, no sólo en la actual.
 *
 * Sirve de red de seguridad: si la versión nueva quedó a medias, el archivo
 * todavía puede estar en una versión anterior. */
async function buscarGuardado(pedido) {
  const enLaActual = await caches.match(pedido, { cacheName: CACHE });
  if (enLaActual) return enLaActual;
  return caches.match(pedido);
}

self.addEventListener("fetch", (evento) => {
  const pedido = evento.request;

  if (pedido.method !== "GET") return;
  if (!pedido.url.startsWith(self.location.origin)) return;

  evento.respondWith(
    (async () => {
      // productos.json va primero a la red, para tomar los cambios del Excel.
      if (pedido.url.includes("productos.json")) {
        try {
          const respuesta = await fetch(pedido);
          if (respuesta.ok && !respuesta.redirected) {
            const cache = await caches.open(CACHE);
            cache.put(pedido, respuesta.clone());
          }
          return respuesta;
        } catch (error) {
          const guardado = await buscarGuardado(pedido);
          if (guardado) return guardado;
          throw error;
        }
      }

      // Todo lo demás sale de lo guardado, que es lo que la hace instantánea.
      const guardado = await buscarGuardado(pedido);
      if (guardado) return guardado;

      try {
        const respuesta = await fetch(pedido);
        if (respuesta.ok && !respuesta.redirected) {
          const cache = await caches.open(CACHE);
          cache.put(pedido, respuesta.clone());
        }
        return respuesta;
      } catch (error) {
        // Sin señal y sin nada guardado: si es una navegación, al menos
        // mostramos la app en vez de un error del navegador.
        if (pedido.mode === "navigate") {
          const inicio = await buscarGuardado("index.html");
          if (inicio) return inicio;
        }
        throw error;
      }
    })()
  );
});
