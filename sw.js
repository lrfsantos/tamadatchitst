// Service worker do ambiente de TESTE — namespace isolado. Rede-primeiro
// para código (nunca servir app.js velho com correção nova no servidor);
// cache só como reserva offline.
const CACHE_PREFIX = "umbra-pals-test-";
const CACHE = "umbra-pals-test-v49.1";
const ASSETS = [
  ".", "index.html", "style.css?v=491", "manifest.webmanifest",
  "icon.svg",
  "js/app.js?v=491", "js/data.js?v=491", "js/art.js?v=491", "js/sprites.js?v=491", "js/sprites-drive.js?v=491",
  "js/dungeon.js?v=491", "js/rules.js?v=491", "js/expedition.js?v=491",
  "js/animacao.js?v=491", "js/joystick.js?v=491", "js/sprites-joystick.js?v=491", "js/baus.js?v=491", "js/tamer.js?v=491", "js/vigia.js?v=491", "js/boss.js?v=491", "js/economy.js?v=491", "js/registry.js?v=491",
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
  const url = new URL(e.request.url);
  const code = e.request.mode === "navigate" || /\.(?:html|js|css|webmanifest)$/.test(url.pathname);
  e.respondWith(
    caches.open(CACHE).then(async cache => {
      if (code) {
        try {
          const res = await fetch(e.request, { cache: "no-store" });
          cache.put(e.request, res.clone());
          return res;
        } catch { return (await cache.match(e.request, { ignoreSearch: true })) || cache.match("index.html"); }
      }
      const hit = await cache.match(e.request, { ignoreSearch: true });
      if (hit) return hit;
      const res = await fetch(e.request);
      cache.put(e.request, res.clone());
      return res;
    })
  );
});
