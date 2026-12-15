/* حاسبة الفعاليات - service worker
   Offline-first: the app opens and works with no connection after the first visit. */

const VERSION = 'ions-calc-v2';
const CACHE = VERSION;

const PRECACHE = [
  './',
  'index.html',
  'style.css',
  'app.js',
  'sheet.html',
  'fonts.css',
  'manifest.webmanifest',
  'readex-pro-arabic.woff2',
  'readex-pro-latin.woff2',
  'icon-192.png',
  'icon-512.png',
  'icon-maskable-512.png',
  'apple-touch-icon.png',
  'favicon-32.png',
  'favicon.ico'
];

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    // cache each file on its own, so one failure cannot abort the whole install
    await Promise.all(PRECACHE.map(async (url) => {
      try {
        await cache.add(new Request(url, { cache: 'reload' }));
      } catch (err) {
        /* keep going; the file stays network-only */
      }
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const cached = await cache.match(req, { ignoreSearch: true });

    // serve from cache right away, refresh it in the background
    const network = fetch(req).then((res) => {
      if (res && res.ok && res.type === 'basic') cache.put(req, res.clone());
      return res;
    }).catch(() => null);

    if (cached) {
      network.catch(() => {});
      return cached;
    }

    const fresh = await network;
    if (fresh) return fresh;

    if (req.mode === 'navigate') {
      const shell = await cache.match('index.html');
      if (shell) return shell;
    }

    return new Response('', { status: 504, statusText: 'offline' });
  })());
});
