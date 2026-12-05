/* Oroboro World: network-first, no HTML cache. Drops any leftover caches so iPhone Safari is not stuck on a stale build. */
self.addEventListener('install', (e) => { self.skipWaiting(); });
self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    try { const keys = await caches.keys(); await Promise.all(keys.map((k) => caches.delete(k))); } catch (err) {}
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  const nav = req.mode === 'navigate' || /\/oroboro-world-offline\/?$/.test(url.pathname) || /index\.html$/.test(url.pathname) || /\/sw\.js$/.test(url.pathname) || /build\.json$/.test(url.pathname);
  if (!nav) return;
  event.respondWith(fetch(new Request(req, { cache: 'no-store' })).catch(() => fetch(req)));
});
