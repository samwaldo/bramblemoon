// Bramblemoon Castle's offline helper (version 98). Installed from the home screen, the game opens like an app; this
// keeps a copy of everything it loads, so it still opens without the internet.
// - The game's code and data (the page, scripts, styles, JSON): always fetched fresh when online, so every update shows
//   straight away; the kept copy is only used offline.
// - Pictures, models, music and voices: the kept copy is used at once (fast) and quietly refreshed in the background,
//   so a repainted picture shows from the next visit.
const CACHE = 'bramblemoon-1';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => {
  const req = e.request; if (req.method !== 'GET' || req.headers.has('range')) return;
  const url = new URL(req.url); if (url.origin !== location.origin) return;
  const keep = (r) => { if (r && r.ok && r.status === 200 && r.type === 'basic') { const copy = r.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); } return r; };
  const code = req.mode === 'navigate' || url.pathname.endsWith('/') || /\.(html|js|mjs|css|json|webmanifest)$/.test(url.pathname);
  if (code) {
    e.respondWith(fetch(req).then(keep).catch(() => caches.match(req, { ignoreSearch: req.mode === 'navigate' }).then((r) => r || caches.match('./index.html'))));
  } else {
    e.respondWith(caches.match(req).then((hit) => { const net = fetch(req).then(keep).catch(() => hit); return hit || net; }));
  }
});
