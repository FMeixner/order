/* Service Worker (2.1.1). `vite.config.ts` trägt beim Bauen die Dateiliste und die Kennung ein.
   - ./assets/… hat eine Prüfsumme im Namen und ändert sich nie: aus dem Cache, ohne Netz abzuwarten.
   - Die Seite selbst: aus dem Netz, damit neue Versionen sofort ankommen; nach 3 s ohne Antwort aus dem Cache (schlechtes Netz im Studio).
   - Alles andere: Netz, sonst Cache. */
const CACHE = "order-__ID__";
const FILES = __FILES__;

self.addEventListener("install", (e) => {
  self.skipWaiting();
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    // Was eine ältere Version schon geladen hat, nicht noch einmal laden
    await Promise.all(FILES.map(async (f) => { const old = await caches.match(f); return old ? c.put(f, old) : c.add(f); }));
    await c.add(new Request("./", { cache: "reload" }));
  })());
});
self.addEventListener("activate", (e) => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith("order-") && k !== CACHE) await caches.delete(k);
    await self.clients.claim();
  })());
});

const store = (key, res) => { if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(key, copy)); } return res; };

self.addEventListener("fetch", (e) => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== location.origin) return;
  if (url.pathname.includes("/assets/")) {
    e.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((res) => store(req, res))));
    return;
  }
  if (req.mode === "navigate") {
    const net = fetch(req).then((res) => store("./", res));
    const cached = () => caches.match("./");
    e.respondWith(Promise.race([net, new Promise((_, no) => setTimeout(no, 3000))]).catch(async () => (await cached()) || net));
    return;
  }
  e.respondWith(fetch(req).then((res) => store(req, res)).catch(async () => (await caches.match(req)) || Response.error()));
});
