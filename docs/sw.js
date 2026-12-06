// Service worker : l'appli s'ouvre hors ligne ; en ligne, on prend toujours la version la plus récente.
const CACHE = "sablier-v21";
const ASSETS = ["./", "index.html", "app.css", "app.js", "core.js", "notify.js", "firebase-config.js", "vendor/firebase.js",
  "manifest.webmanifest", "icons/icon-192.png", "icons/icon-512.png", "fonts/vt323-latin.woff2"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => Promise.all(ASSETS.map((a) => c.add(a).catch(() => {})))));
  self.skipWaiting();
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET" || new URL(req.url).origin !== self.location.origin) return;
  e.respondWith(
    fetch(req)
      .then((res) => { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); return res; })
      .catch(() => caches.match(req, { ignoreSearch: true }).then((r) => r || caches.match("index.html")))
  );
});
