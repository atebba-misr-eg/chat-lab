/* شات متعدد — service worker
   بيجيب أحدث نسخة من الشبكة الأول، وبيخزن نسخة للطوارئ (لما النت يقطع).
   كل نشر بيغيّر CACHE فالكاش القديم بيتشال لوحده. */
const CACHE = 'chatlab-2026-12-09-2145';

self.addEventListener('install', () => { self.skipWaiting(); });

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('message', event => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // طلبات الـAPI بتروح للشبكة على طول
  event.respondWith((async () => {
    try {
      const fresh = await fetch(req, { cache: 'no-store' });
      if (fresh && fresh.ok && !url.search) {
        const c = await caches.open(CACHE);
        c.put(req, fresh.clone());
      }
      return fresh;
    } catch (err) {
      const c = await caches.open(CACHE);
      const hit = await c.match(req);
      if (hit) return hit;
      if (req.mode === 'navigate') {
        const idx = await c.match('index.html');
        if (idx) return idx;
      }
      throw err;
    }
  })());
});
