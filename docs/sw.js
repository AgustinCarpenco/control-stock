/* Service worker: cachea todo en la primera visita para que la app abra
 * instantáneo y funcione sin señal. Subir CACHE al publicar cambios. */

const CACHE = "noma-stock-v2";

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

self.addEventListener("install", (e) => {
  e.waitUntil(
    caches
      .open(CACHE)
      .then((c) => c.addAll(ESENCIALES))
      .then(() => self.skipWaiting())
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
