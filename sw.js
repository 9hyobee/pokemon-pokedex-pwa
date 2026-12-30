/* Pokédex iOS PWA Service Worker — Offline-First App Shell + Sprite Cache */
const SHELL_CACHE = 'pokedex-ios-shell-v2';
const IMG_CACHE = 'pokedex-ios-sprites-v1';

const PRECACHE_URLS = [
  './',
  './index.html',
  './styles.css',
  './app.js',
  './manifest.webmanifest',
  './icons/apple-touch-icon-180.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './icons/favicon-32.png',
  './data/catalog.json',
  './data/evolutions.json',
  './data/moves.json',
  './data/color_index.json',
  './data/search_meta.json',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(SHELL_CACHE).then((cache) => cache.addAll(PRECACHE_URLS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((k) => k !== SHELL_CACHE && k !== IMG_CACHE)
          .map((k) => caches.delete(k))
      )
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) {
    // Let cross-origin AI models / Gemini API / HD official images pass directly to network
    return;
  }

  // Sprite WebP images: cache-first so once viewed (or batch-cached) they work offline forever
  if (url.pathname.includes('/images/') && url.pathname.endsWith('.webp')) {
    event.respondWith(
      caches.open(IMG_CACHE).then((cache) =>
        cache.match(req).then((hit) => {
          if (hit) return hit;
          return fetch(req).then((resp) => {
            if (resp && resp.ok) cache.put(req, resp.clone());
            return resp;
          });
        })
      )
    );
    return;
  }

  // App shell & JSON data: cache-first with background refresh
  event.respondWith(
    caches.open(SHELL_CACHE).then((cache) =>
      cache.match(req, { ignoreSearch: true }).then((cached) => {
        const netFetch = fetch(req)
          .then((resp) => {
            if (resp && resp.ok) cache.put(req, resp.clone());
            return resp;
          })
          .catch(() => cached);
        return cached || netFetch;
      })
    )
  );
});
