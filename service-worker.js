// FitMitra service worker. Bump CACHE_NAME on every release so phones pick up the new files.
const CACHE_NAME = "fitmitra-v2.0.0";
const FILES = ["./", "./index.html", "./styles.css", "./core.js", "./today.js", "./food.js", "./train.js", "./progress.js", "./settings.js", "./manifest.json", "./plan.json", "./foods.json", "./quotes.json", "./icon-180.png", "./icon-192.png", "./icon-512.png", "./icon-maskable-512.png"];

self.addEventListener("install", event => {
  event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(FILES.map(f => new Request(f, { cache: "reload" })))));
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith("fitmitra-") && k !== CACHE_NAME).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Pages, code (HTML, CSS, JS) and data: network first (so updates appear when online), cache as offline fallback.
// Icons and other static files: cache first.
self.addEventListener("fetch", event => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  const isPage = req.mode === "navigate";
  const isData = /\.(json|html|js|css)$/.test(url.pathname) || url.pathname.endsWith("/");

  if (isPage || isData) {
    event.respondWith(
      fetch(req).then(res => {
        if (res && res.ok) { const copy = res.clone(); caches.open(CACHE_NAME).then(c => c.put(isPage ? "./index.html" : req, copy)); }
        return res;
      }).catch(() => caches.match(isPage ? "./index.html" : req, { ignoreSearch: true })
        .then(r => r || caches.match("./index.html")))
    );
    return;
  }

  event.respondWith(
    caches.match(req, { ignoreSearch: true }).then(cached => cached || fetch(req).then(res => {
      if (res && res.ok) { const copy = res.clone(); caches.open(CACHE_NAME).then(c => c.put(req, copy)); }
      return res;
    }))
  );
});

self.addEventListener("message", event => {
  if (event.data === "SKIP_WAITING") self.skipWaiting();
});
