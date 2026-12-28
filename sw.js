// Service worker do ambiente de TESTE — namespace isolado do projeto
// principal, que divide a mesma origem github.io. Nunca apaga nem lê
// caches de fora do prefixo "umbra-pals-test-".
const CACHE_PREFIX = "umbra-pals-test-";
const CACHE = "umbra-pals-test-v9";
const ASSETS = [
  ".", "index.html", "style.css", "manifest.webmanifest",
  "icon.svg",
  "js/app.js", "js/data.js", "js/art.js", "js/sprites.js",
  "js/dungeon.js", "js/rules.js",
];
self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys
        .filter(k => k.startsWith(CACHE_PREFIX) && k !== CACHE)
        .map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;
  e.respondWith(
    caches.open(CACHE).then(cache =>
      cache.match(e.request, { ignoreSearch: true }).then(hit =>
        hit || fetch(e.request).then(res => {
          const copy = res.clone();
          cache.put(e.request, copy);
          return res;
        }).catch(() => cache.match("index.html"))
      )
    )
  );
});
