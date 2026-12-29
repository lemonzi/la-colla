const CACHE_NAME = 'la-colla-v32';
const ASSETS = [
  './',
  './index.html',
  './tv.html',
  './tv/index.html',
  './styles.css',
  './tv.css',
  './manifest.json',
  './icons/icon.svg',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-192.png',
  './icons/icon-maskable-512.png',
  './icons/apple-touch-icon.png',
  './vendor/qr-lib.js',
  './js/app.js',
  './js/tv-app.js',
  './js/audio.js',
  './js/content-db.js',
  './js/content.js',
  './js/extra-packs-db.js',
  './js/game-engine.js',
  './js/mqtt-relay.js',
  './js/new-modes-db.js',
  './js/p2p.js',
  './js/qr-scanner.js',
  './js/render-games.js',
  './js/sdp-codec.js',
  './js/session-store.js',
  './js/sprites.js',
  './js/stage-canvas.js',
  './js/telemetry.js',
  './js/ui-shared.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      Promise.all(
        ASSETS.map((url) =>
          fetch(new Request(url, { cache: 'no-cache' }))
            .then((resp) => (resp && resp.ok ? cache.put(url, resp) : null))
            .catch(() => null)
        )
      )
    ).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const reqUrl = new URL(event.request.url);
  if (reqUrl.origin !== self.location.origin) return;

  const isHeavyStatic = reqUrl.pathname.includes('/vendor/') || /\.(?:svg|png|ico|webp)$/i.test(reqUrl.pathname);

  if (isHeavyStatic) {
    event.respondWith(
      caches.match(event.request, { ignoreSearch: true }).then((cached) => {
        if (cached) return cached;
        return fetch(event.request).then((resp) => {
          if (resp && resp.status === 200) {
            const clone = resp.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
          }
          return resp;
        });
      })
    );
    return;
  }

  const isTvNav = /\/tv(?:\/(?:index\.html)?|\.html)?$/i.test(reqUrl.pathname);
  const navFallback = isTvNav
    ? (reqUrl.pathname.endsWith('/tv.html') ? './tv.html' : './tv/index.html')
    : './index.html';

  // Network-first with HTTP cache revalidation (bypasses GitHub Pages 10-min max-age=600!)
  event.respondWith(
    fetch(event.request, { cache: 'no-cache' })
      .then((resp) => {
        if (resp && resp.status === 200) {
          const clone = resp.clone();
          const cacheKey = event.request.mode === 'navigate' ? navFallback : event.request;
          caches.open(CACHE_NAME).then((cache) => cache.put(cacheKey, clone));
        }
        return resp;
      })
      .catch(() => {
        if (event.request.mode === 'navigate') {
          return caches.match(navFallback);
        }
        return caches.match(event.request, { ignoreSearch: true });
      })
  );
});
