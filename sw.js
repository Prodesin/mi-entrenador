/* Service worker de «Mi entrenador».
 * - App shell: precache + cache-first. Para publicar una versión nueva, sube CACHE_VERSION.
 * - Animaciones (assets/*.webp, ≈9 MB): caché en tiempo de ejecución, se guardan al verlas por primera vez.
 *   Esa caché (MEDIA_CACHE) no depende de la versión, así no se vuelven a descargar en cada actualización. */
const CACHE_VERSION = 'v5';
const PREFIX = 'mi-entrenador-';
const SHELL_CACHE = `${PREFIX}shell-${CACHE_VERSION}`;
const MEDIA_CACHE = `${PREFIX}media`;
const SHELL = [
  './',
  './index.html',
  './styles.css',
  './app.js',
  './manifest.webmanifest',
  './icon-192.png',
  './icon-512.png',
  './apple-touch-icon.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(SHELL_CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith(PREFIX) && k !== SHELL_CACHE && k !== MEDIA_CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  const isMedia = /\/assets\/[^/]+\.webp$/.test(url.pathname);

  event.respondWith((async () => {
    const hit = await caches.match(req, { ignoreSearch: true });
    if (hit) return hit;
    try {
      const res = await fetch(req);
      if (isMedia && res.ok && res.status === 200) {
        const copy = res.clone();
        event.waitUntil(caches.open(MEDIA_CACHE).then((c) => c.put(req, copy)));
      }
      return res;
    } catch (err) {
      if (req.mode === 'navigate') return (await caches.match('./index.html')) || Response.error();
      return Response.error();
    }
  })());
});
