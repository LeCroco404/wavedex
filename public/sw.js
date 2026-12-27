// Permet d'ouvrir l'app sans connexion. En ligne, la version du serveur passe
// toujours en premier : une mise à jour est visible dès l'ouverture suivante.
//
// Ne sont jamais mis en cache ici : les tuiles OpenStreetMap (leur politique
// l'interdit) et les réponses de /api (données WiGLE personnelles).
const CACHE = 'wavedex-app';
const FILES = [
  '/',
  '/icon.svg',
  '/icons/apple-touch-icon.png',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
  '/js/access.js',
  '/js/api.js',
  '/js/app.js',
  '/js/card.js',
  '/js/cells.js',
  '/js/collection.js',
  '/js/demo.js',
  '/js/device.js',
  '/js/dex.js',
  '/js/geo.js',
  '/js/icons.js',
  '/js/map.js',
  '/js/oui-data.js',
  '/js/oui.js',
  '/js/player.js',
  '/js/radar.js',
  '/js/retro-layer.js',
  '/js/security.js',
  '/js/store.js',
  '/manifest.webmanifest',
  '/style.css',
  '/vendor/fonts/pixelify-sans-latin-600-normal.woff2',
  '/vendor/fonts/vt323-latin-400-normal.woff2',
  '/vendor/leaflet/leaflet.css',
  '/vendor/leaflet/leaflet.js',
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(FILES)));
  self.skipWaiting();
});

self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));

async function networkFirst(request, path) {
  const cache = await caches.open(CACHE);
  try {
    const response = await fetch(request);
    if (response.ok) await cache.put(path, response.clone()).catch(() => {});
    return response;
  } catch (error) {
    const saved = await cache.match(path);
    if (saved) return saved;
    throw error;
  }
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;
  if (FILES.includes(url.pathname)) event.respondWith(networkFirst(request, url.pathname));
});
