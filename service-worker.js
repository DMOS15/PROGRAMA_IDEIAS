const CACHE_NAME = 'jde-ideas-shell-v4';
const APP_SHELL = [
  './',
  './index.html',
  './colaboradores.html',
  './reconhecimento.html',
  './coordenadores.html',
  './admin.html',
  './styles.css',
  './jde.css',
  './kdp-logo-branco.png',
  './kdp-logo.png',
  './theme-overrides.css',
  './coordinator-dashboard.css',
  './portal-pages.js',
  './portal-config.js',
  './admin.js',
  './app-enhancements.js',
  './manifest.json',
  './offline.html',
  './dados/ideias.json',
  './logo.svg',
  './favicon.svg',
  './favicon.ico',
  './favicon-16.png',
  './favicon-32.png',
  './apple-touch-icon.png',
  './pwa-192.png',
  './pwa-512.png',
  './og-image.png'
];

const appUrl = (path) => new URL(path, self.registration.scope).href;

async function cacheResponse(key, response) {
  if (!response.ok) return;
  try {
    const cache = await caches.open(CACHE_NAME);
    await cache.put(key, response.clone());
  } catch (error) {
    console.error('[PWA] Não foi possível atualizar o cache offline.', error);
  }
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(APP_SHELL.map(appUrl)))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key.startsWith('jde-ideas-') && key !== CACHE_NAME).map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const requestUrl = new URL(request.url);
  if (requestUrl.origin !== self.location.origin) return;

  if (requestUrl.pathname.endsWith('/dados/ideias.json')) {
    const dataUrl = appUrl('./dados/ideias.json');
    event.respondWith(
      fetch(request)
        .then(async (response) => {
          await cacheResponse(dataUrl, response);
          return response;
        })
        .catch(async () => (await caches.match(dataUrl)) || Response.error())
    );
    return;
  }

  if (request.mode === 'navigate') {
    const pageUrl = new URL(request.url);
    pageUrl.search = '';
    pageUrl.hash = '';
    event.respondWith(
      fetch(request)
        .then(async (response) => {
          await cacheResponse(pageUrl.href, response);
          return response;
        })
        .catch(async () => (await caches.match(pageUrl.href)) || (await caches.match(appUrl('./offline.html')))
      )
    );
    return;
  }

  event.respondWith(
    fetch(request)
      .then(async (response) => {
        await cacheResponse(request, response);
        return response;
      })
      .catch(async () => (await caches.match(request)) || Response.error())
  );
});
