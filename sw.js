/* Mon Monde Puzzle - Service Worker
   Cache-First + mise à jour silencieuse en arrière-plan (stale-while-revalidate) */
const CACHE_NAME = 'mon-monde-puzzle-v12';
const ASSETS = [
  './',
  './index.html',
  './style.css',
  './diag.js',
  './illustrations.js',
  './stories.js',
  './audio.js',
  './alphabet.js',
  './ferme.js',
  './saisons.js',
  './decouvertes.js',
  './creations.js',
  './app.js',
  './extras.js',
  './jeux.js',
  './profils.js',
  './voix.js',
  './phrases.js',
  './manifest.json'
];
const OPTIONAL = [
  './icon-180.png',
  './icon-192.png',
  './icon-512.png',
  './icon-512-maskable.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(ASSETS).then(() => Promise.all(
        OPTIONAL.map((u) => cache.add(u).catch(() => null))
      )))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return;
  const sameOrigin = url.origin === self.location.origin;

  event.respondWith(
    caches.match(req, { ignoreSearch: true }).then((cached) => {
      const network = fetch(req)
        .then((response) => {
          if (response && response.status === 200 && sameOrigin) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
          }
          return response;
        })
        .catch(() => null);

      if (cached) {
        event.waitUntil(network);
        return cached;
      }
      return network.then((response) => {
        if (response) return response;
        if (req.mode === 'navigate') return caches.match('./index.html');
        return new Response('', { status: 504, statusText: 'Hors-ligne' });
      });
    })
  );
});
