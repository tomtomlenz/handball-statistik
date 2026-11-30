// Handball-Statistik – Service Worker für den Offline-Betrieb.
// Strategie: Sofort aus dem Zwischenspeicher antworten (funktioniert ohne Internet)
// und im Hintergrund die neueste Version nachladen. Eine neue Version auf GitHub
// ist damit nach dem nächsten Start mit Internet geladen und ab dem übernächsten Start aktiv.
var CACHE = "handball-statistik-1";
var FILES = ["./", "index.html", "manifest.webmanifest", "icon-180.png", "icon-192.png", "icon-512.png"];

self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(FILES); }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener("fetch", function (e) {
  var req = e.request;
  if (req.method !== "GET" || new URL(req.url).origin !== location.origin) return;
  var isPage = req.mode === "navigate";
  var key = isPage ? "index.html" : req;
  e.respondWith(caches.open(CACHE).then(function (cache) {
    return cache.match(key, { ignoreSearch: true }).then(function (cached) {
      var update = fetch(req, { cache: "no-cache" }).then(function (res) {
        if (res && res.ok) cache.put(key, res.clone());
        return res;
      }).catch(function () { return null; });
      if (cached) { e.waitUntil(update); return cached; }
      return update.then(function (res) { return res || new Response("Offline", { status: 503 }); });
    });
  }));
});
