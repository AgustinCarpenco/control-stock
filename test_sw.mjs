/* Runs docs/sw.js against a fake Cache API to check it survives the failures
 * that really happened to us: photos that do not download, the login redirect,
 * and an install cut off halfway. */

import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";

const BASE = path.dirname(new URL(import.meta.url).pathname);
const SW = path.join(BASE, "docs", "sw.js");
const products = JSON.parse(
  fs.readFileSync(path.join(BASE, "docs", "products.json"), "utf8")
);

// How many photos, how many app files and which cache name to expect are all
// read from the real files, so adding a photo, adding a file to the app or
// bumping the version does not break these tests.
const swText = fs.readFileSync(SW, "utf8");
const HOW_MANY_PHOTOS = products.products.filter((p) => p.photo).length;
const CACHE_NAME = swText.match(/const CACHE = "(.+?)"/)[1];
const HOW_MANY_ESSENTIAL = swText
  .match(/const ESSENTIAL = \[([\s\S]*?)\];/)[1]
  .split("\n")
  .filter((line) => line.includes('"')).length;

let failures = 0;
const check = (ok, msg) => { if (!ok) failures++; console.log(`${ok ? "✓" : "✗"} ${msg}`); };

/** Mounts the service worker with a simulated network. */
function mount(network) {
  const stores = new Map();

  class FakeCache {
    constructor() { this.data = new Map(); }
    async put(k, v) { this.data.set(String(k), v); }
    async match(k) { return this.data.get(String(k)); }
    get size() { return this.data.size; }
  }

  const caches = {
    async open(name) {
      if (!stores.has(name)) stores.set(name, new FakeCache());
      return stores.get(name);
    },
    async keys() { return [...stores.keys()]; },
    async delete(name) { return stores.delete(name); },
    async match(k, options) {
      if (options && options.cacheName) {
        const c = stores.get(options.cacheName);
        return c ? c.match(k) : undefined;
      }
      for (const c of stores.values()) {
        const hit = await c.match(k);
        if (hit) return hit;
      }
      return undefined;
    },
  };

  const listeners = {};
  const self_ = {
    addEventListener: (name, fn) => { listeners[name] = fn; },
    skipWaiting: async () => {},
    clients: { claim: async () => {} },
    location: { origin: "https://example.test" },
  };

  const sandbox = {
    self: self_, caches, fetch: network, console,
    Promise, Map, Set, Object, Array, JSON, String, Number, Error, TypeError,
  };
  sandbox.globalThis = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(fs.readFileSync(SW, "utf8"), sandbox);

  const fire = async (name, event = {}) => {
    let promise;
    event.waitUntil = (p) => { promise = p; };
    event.respondWith = (p) => { promise = p; };
    listeners[name](event);
    return promise;
  };

  return { fire, stores, caches };
}

const response = (options = {}) => ({
  ok: options.ok !== false,
  redirected: !!options.redirected,
  clone() { return this; },
  async json() { return products; },
});

// ---------------------------------------------------------------------------
console.log(`--- 1. all good: saves the app and the ${HOW_MANY_PHOTOS} photos ---`);
{
  const { fire, stores } = mount(async () => response());
  await fire("install");
  const cache = stores.get(CACHE_NAME);
  const total = HOW_MANY_ESSENTIAL + HOW_MANY_PHOTOS;
  check(cache.size === total,
    `saved ${cache.size} files (${HOW_MANY_ESSENTIAL} from the app + ${HOW_MANY_PHOTOS} photos)`);
  check(!!(await cache.match("index.html")), "index.html got saved");
  check(!!(await cache.match("photos/klorin.jpg")), "the photos got saved");
}

// ---------------------------------------------------------------------------
console.log("\n--- 2. one photo does not download: the rest is saved anyway ---");
{
  const { fire, stores } = mount(async (path) => {
    if (String(path).includes("blue-towel")) throw new Error("no signal");
    return response();
  });
  await fire("install");
  const cache = stores.get(CACHE_NAME);
  const total = HOW_MANY_ESSENTIAL + HOW_MANY_PHOTOS;
  check(cache.size === total - 1,
    `saved ${cache.size} of ${total} (only the one that failed is missing)`);
  check(!!(await cache.match("index.html")), "the app came out complete anyway");
  check(!(await cache.match("photos/blue-towel.jpg")), "the photo that failed was not saved");
}

// ---------------------------------------------------------------------------
console.log("\n--- 3. an expired login session answers with a redirect ---");
{
  const { fire, stores } = mount(async () => response({ redirected: true }));
  await fire("install");
  const cache = stores.get(CACHE_NAME);
  check(cache.size === 0, "saved nothing: the login screen does not get saved");
}

// ---------------------------------------------------------------------------
console.log("\n--- 4. half-done install: does NOT delete the version that worked ---");
{
  const { fire, stores, caches } = mount(async () => { throw new Error("no signal"); });
  const old = await caches.open("noma-stock-v3");
  await old.put("index.html", response());
  await old.put("app.js", response());

  await fire("install");
  await fire("activate");

  check(stores.has("noma-stock-v3"), "the old version is still there");
  check(!!(await stores.get("noma-stock-v3").match("index.html")), "and it still works");
}

// ---------------------------------------------------------------------------
console.log("\n--- 5. complete install: it DOES delete the old version ---");
{
  const { fire, stores, caches } = mount(async () => response());
  const old = await caches.open("noma-stock-v3");
  await old.put("index.html", response());

  await fire("install");
  await fire("activate");

  check(!stores.has("noma-stock-v3"), "the old one was deleted");
  check(stores.has(CACHE_NAME), "only the new one is left");
}

// ---------------------------------------------------------------------------
console.log("\n--- 6. no signal: it finds the file in an earlier version ---");
{
  const { fire, caches } = mount(async () => { throw new Error("no signal"); });
  const old = await caches.open("noma-stock-v2");
  const cached = response();
  await old.put("index.html", cached);

  const r = await fire("fetch", {
    request: { method: "GET", url: "https://example.test/", mode: "navigate" },
  });
  check(r === cached, "opened the app using what an old version had saved");
}

console.log("");
process.exit(failures ? 1 : 0);
