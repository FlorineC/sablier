// Service worker : en ligne, toujours la version la plus récente ; hors ligne, réseau muet ou serveur en
// panne, la copie gardée sur l'appareil.
// La copie est prise d'un bloc à l'installation et n'est jamais modifiée ensuite : c'est toujours une version
// complète. Elle change quand CACHE change (à augmenter à chaque version).
const CACHE = "sablier-v34";
const FONTS = ["manrope", "space-grotesk", "space-mono", "atkinson-hyperlegible"].flatMap((family) =>
  ["latin", "latin-ext", "extra"].flatMap((part) =>
    (family === "manrope" || family === "space-grotesk" ? [""] : ["-400", "-700"]).map((weight) => `fonts/${family}-${part}${weight}.woff2`)));
const ASSETS = ["./", "index.html", "app.css", "app.js", "firebase-config.js", "vendor/firebase.js", "vendor/emoji-fr.json",
  "manifest.webmanifest", "icons/icon-192.png", "icons/icon-512.png", ...FONTS];

/** Délai avant de se servir de la copie. Plus long pour un fichier : la page vient du réseau, on préfère le même réseau. */
const PAGE_TIMEOUT_MS = 3000, FILE_TIMEOUT_MS = 10000;

/** Pages ouvertes avec la copie : leurs fichiers viennent aussi de la copie (pas de mélange, pas d'attente). */
const openedFromCopy = new Set();

self.addEventListener("install", (e) => {
  // « reload » : sans passer par le cache HTTP du navigateur, qui peut garder l'ancienne version quelques minutes
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS.map((a) => new Request(a, { cache: "reload" })))));
  self.skipWaiting();
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET" || new URL(req.url).origin !== self.location.origin) return;
  e.respondWith(answer(e));
});

async function answer(e) {
  const req = e.request, isPage = req.mode === "navigate";
  const copy = await (await caches.open(CACHE)).match(req, { ignoreSearch: true });
  if (copy && !isPage && openedFromCopy.has(e.clientId)) return copy;

  const network = fetch(req);
  if (!copy) return network;
  const timeout = new Promise((resolve) => setTimeout(resolve, isPage ? PAGE_TIMEOUT_MS : FILE_TIMEOUT_MS));
  const res = await Promise.race([network.catch(() => null), timeout]);
  if (res && (res.ok || res.type === "opaqueredirect" || res.status === 304)) return res;
  if (isPage) openedFromCopy.add(e.resultingClientId);
  return copy;
}
