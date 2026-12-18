// Offline mode: keeps the app shell and everything already viewed (PokéAPI data and sprites).
const VERSION = 'v1';
const APP_CACHE = `app-${VERSION}`;
const DATA_CACHE = `data-${VERSION}`;
const MAX_DATA_ENTRIES = 3000;
const BASE = new URL(self.registration.scope).pathname;

self.addEventListener('install', event => {
  event.waitUntil(caches.open(APP_CACHE).then(cache => cache.addAll([BASE, `${BASE}index.html`])));
  self.skipWaiting();
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => ![APP_CACHE, DATA_CACHE].includes(k)).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

const isData = url =>
  url.hostname === 'pokeapi.co' || url.hostname === 'raw.githubusercontent.com';

async function trimDataCache() {
  const cache = await caches.open(DATA_CACHE);
  const keys = await cache.keys();
  if (keys.length > MAX_DATA_ENTRIES) {
    await Promise.all(keys.slice(0, keys.length - MAX_DATA_ENTRIES).map(k => cache.delete(k)));
  }
}

// Serve from cache right away and refresh it in the background
async function staleWhileRevalidate(request, cacheName) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(request);
  const network = fetch(request)
    .then(response => {
      if (response.ok || response.type === 'opaque') {
        cache.put(request, response.clone());
        if (cacheName === DATA_CACHE) trimDataCache();
      }
      return response;
    })
    .catch(() => cached);
  return cached || network;
}

self.addEventListener('fetch', event => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);

  // Page navigations: try the network, fall back to the cached app shell
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then(response => {
          caches.open(APP_CACHE).then(cache => cache.put(`${BASE}index.html`, response.clone()));
          return response;
        })
        .catch(() => caches.match(`${BASE}index.html`))
    );
    return;
  }

  if (isData(url)) {
    event.respondWith(staleWhileRevalidate(request, DATA_CACHE));
  } else if (url.origin === self.location.origin) {
    event.respondWith(staleWhileRevalidate(request, APP_CACHE));
  }
});
