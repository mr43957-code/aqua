/* Service Worker — Aqua Vision v3
 * - لا يخزّن حزم Next.js أو مسارات API أو لوحة التحكم أو المصادقة.
 * - التنقل: network-first مع صفحة offline كبديل.
 * - الصور والخطوط: stale-while-revalidate مع سقف للمدخلات وتنظيف تلقائي.
 */
const VERSION = 'aqua-shell-v3';
const SHELL_CACHE = `${VERSION}-shell`;
const RUNTIME_CACHE = `${VERSION}-runtime`;
const MAX_RUNTIME_ENTRIES = 60;
const PRECACHE = ['/offline'];

const BYPASS = [/^\/api\//, /^\/admin/, /^\/_next\//, /^\/auth\//, /^\/login/];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(SHELL_CACHE)
      .then((cache) => cache.addAll(PRECACHE))
      .catch(() => {})
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((key) => !key.startsWith(VERSION)).map((key) => caches.delete(key)))
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', (event) => {
  if (event.data === 'SKIP_WAITING') self.skipWaiting();
});

function shouldBypass(url) {
  if (url.origin !== self.location.origin) return true;
  return BYPASS.some((pattern) => pattern.test(url.pathname));
}

async function trimCache(cacheName, maxEntries) {
  const cache = await caches.open(cacheName);
  const keys = await cache.keys();
  if (keys.length <= maxEntries) return;
  await Promise.all(keys.slice(0, keys.length - maxEntries).map((key) => cache.delete(key)));
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (shouldBypass(url)) return;

  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req).catch(async () => {
        const cached = await caches.match(req);
        if (cached) return cached;
        const offline = await caches.match('/offline');
        return offline || Response.error();
      })
    );
    return;
  }

  if (req.destination === 'image' || req.destination === 'font') {
    event.respondWith(
      caches.match(req).then((cached) => {
        const network = fetch(req)
          .then((res) => {
            if (res.ok) {
              const copy = res.clone();
              caches
                .open(RUNTIME_CACHE)
                .then((cache) => cache.put(req, copy))
                .then(() => trimCache(RUNTIME_CACHE, MAX_RUNTIME_ENTRIES))
                .catch(() => {});
            }
            return res;
          })
          .catch(() => cached || Response.error());
        return cached || network;
      })
    );
  }
});
