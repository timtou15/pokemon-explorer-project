// Offline mode: keeps the app shell and everything already viewed (PokéAPI data and sprites).
const VERSION = 'v2';
const APP_CACHE = `app-${VERSION}`;
const DATA_CACHE = `data-${VERSION}`;
const MAX_DATA_ENTRIES = 3000;
const BASE = new URL(self.registration.scope).pathname;

// Saves the page plus the scripts and styles it links to, so one visit is enough to work offline
async function precacheApp() {
  const cache = await caches.open(APP_CACHE);
  const response = await fetch(BASE, { cache: 'reload' });
  if (!response.ok) throw new Error(`App shell: ${response.status}`);
  const html = await response.clone().text();
  await cache.put(`${BASE}index.html`, response);
  const assets = [...html.matchAll(/(?:src|href)="([^"]+\.(?:js|css))"/g)].map(match => match[1]);
  await cache.addAll(assets);
}

self.addEventListener('install', event => {
  event.waitUntil(precacheApp());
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
          // Deep links answer 404 on GitHub Pages: never store that page as the app
          if (response.ok) {
            const copy = response.clone();
            event.waitUntil(caches.open(APP_CACHE).then(cache => cache.put(`${BASE}index.html`, copy)));
          }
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
