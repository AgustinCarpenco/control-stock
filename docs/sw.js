/* Service worker: cachea todo en la primera visita para que la app abra
 * instantáneo y funcione sin señal. Subir CACHE al publicar cambios. */

const CACHE = "noma-stock-v3";

const ESENCIALES = [
  "./",
  "index.html",
  "estilos.css",
  "calculos.js",
  "app.js",
  "exceljs.min.js",
  "productos.json",
  "manifest.json",
  "robots.txt",
];

/* Al instalarse guarda todo: los archivos de la app y TAMBIÉN las fotos.
 *
 * Las fotos hay que guardarlas acá a propósito. Antes se guardaban recién
 * cuando aparecían en pantalla, y como la lista carga las imágenes a medida
 * que se baja, las de más abajo nunca se pedían: sin conexión salían vacías.
 *
 * La lista de fotos sale de productos.json, así que cuando se agregue una
 * foto nueva se guarda sola, sin tocar este archivo. */
self.addEventListener("install", (e) => {
  e.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      await cache.addAll(ESENCIALES);

      try {
        const datos = await (await fetch("productos.json")).json();
        const fotos = datos.productos
          .filter((p) => p.foto)
          .map((p) => "fotos/" + p.foto);
        await cache.addAll(fotos);
      } catch (error) {
        // Si alguna foto falla no abortamos la instalación: la app tiene que
        // quedar utilizable igual. Esas fotos se guardan cuando se vean.
      }

      await self.skipWaiting();
    })()
  );
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((claves) =>
        Promise.all(claves.filter((k) => k !== CACHE).map((k) => caches.delete(k)))
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET" || !req.url.startsWith(self.location.origin)) return;

  // productos.json: red primero (para tomar cambios), caché si no hay señal.
  if (req.url.includes("productos.json")) {
    e.respondWith(
      fetch(req)
        .then((res) => {
          const copia = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copia));
          return res;
        })
        .catch(() => caches.match(req))
    );
    return;
  }

  // Todo lo demás (incluidas las fotos): caché primero, y si no está, red.
  e.respondWith(
    caches.match(req).then(
      (hit) =>
        hit ||
        fetch(req).then((res) => {
          if (res.ok) {
            const copia = res.clone();
            caches.open(CACHE).then((c) => c.put(req, copia));
          }
          return res;
        })
    )
  );
});
