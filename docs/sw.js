/* Service worker: keeps the app on the phone so it opens instantly and works
 * with no signal.
 *
 * The golden rule of this file: NEVER leave the phone worse off than it was.
 * If something cannot be saved, we carry on with whatever is there. An app
 * missing a photo is better than an app that does not open.
 */

const CACHE = "noma-stock-v10";

// Without these files the app does not work.
const ESSENTIAL = [
  "./",
  "index.html",
  "styles.css",
  "calculations.js",
  "app.js",
  "config.js",
  "exceljs.min.js",
  "products.json",
  "manifest.json",
];

/* Saves a list of files, one by one.
 *
 * One at a time on purpose. The short way (cache.addAll) saves all or nothing:
 * if a single file fails, every other one is lost. This way, if a photo does
 * not download, the rest is saved anyway.
 *
 * We also do not save redirected responses: when the login session expires the
 * server answers with a redirect to the Cloudflare screen, and saving that
 * would mean showing the login screen instead of the app. */
async function save(cache, paths) {
  await Promise.allSettled(
    paths.map(async (path) => {
      const response = await fetch(path, { cache: "reload" });
      if (response.ok && !response.redirected) {
        await cache.put(path, response);
      }
    })
  );
}

/* On install it saves the app's files and the photos too.
 *
 * The photos have to be saved here on purpose: they used to be saved only when
 * they showed up on screen, and since the list loads images as you scroll, the
 * ones further down were never requested and came out blank offline.
 *
 * The list comes from products.json, so adding a new photo saves it by itself,
 * without touching this file. */
self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);

      await save(cache, ESSENTIAL);

      try {
        const response = await fetch("products.json", { cache: "reload" });
        const data = await response.json();
        const photos = data.products
          .filter((p) => p.photo)
          .map((p) => "photos/" + p.photo);
        await save(cache, photos);
      } catch (error) {
        // The app works without photos just the same: they show the 📦 icon.
      }

      await self.skipWaiting();
    })()
  );
});

/* Deletes the old versions, but only if the new one came out complete.
 *
 * If the install did not manage to save the essentials (the signal dropped
 * halfway, for instance) it is better to keep the old version: an out-of-date
 * app that opens beats an up-to-date one that does not.  */
self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      const newOneWorks = await cache.match("index.html");

      if (newOneWorks) {
        const keys = await caches.keys();
        await Promise.all(
          keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))
        );
      }

      await self.clients.claim();
    })()
  );
});

/* Looks in EVERY saved version, not only the current one.
 *
 * It works as a safety net: if the new version came out half-done, the file
 * may still be in an earlier one. */
async function findCached(request) {
  const inCurrent = await caches.match(request, { cacheName: CACHE });
  if (inCurrent) return inCurrent;
  return caches.match(request);
}

self.addEventListener("fetch", (event) => {
  const request = event.request;

  if (request.method !== "GET") return;
  if (!request.url.startsWith(self.location.origin)) return;

  event.respondWith(
    (async () => {
      // products.json goes to the network first, to pick up the Excel's changes.
      //
      // "no-cache" makes the browser always ask the server. Without it, a
      // server that does not say how long to keep the file (the local one,
      // python's http.server) gets the browser's own copy instead, and the
      // Excel's changes never show up.
      if (request.url.includes("products.json")) {
        try {
          const response = await fetch(request, { cache: "no-cache" });
          if (response.ok && !response.redirected) {
            const cache = await caches.open(CACHE);
            cache.put(request, response.clone());
          }
          return response;
        } catch (error) {
          const cached = await findCached(request);
          if (cached) return cached;
          throw error;
        }
      }

      // Everything else comes out of what is saved, which is what makes it instant.
      const cached = await findCached(request);
      if (cached) return cached;

      try {
        const response = await fetch(request);
        if (response.ok && !response.redirected) {
          const cache = await caches.open(CACHE);
          cache.put(request, response.clone());
        }
        return response;
      } catch (error) {
        // No signal and nothing saved: if this is a navigation, at least show
        // the app instead of a browser error.
        if (request.mode === "navigate") {
          const home = await findCached("index.html");
          if (home) return home;
        }
        throw error;
      }
    })()
  );
});
