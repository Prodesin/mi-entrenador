/* Service worker de «Mi entrenador».
 * - App shell: precache + cache-first. Para publicar una versión nueva, sube CACHE_VERSION.
 * - Animaciones (assets/*.webp, ≈18 MB): caché en tiempo de ejecución (MEDIA_CACHE). Se guardan al verlas
 *   y, además, la app pide un prefetch en segundo plano (mensaje «prefetch-media») tras la primera pintura,
 *   así quedan todas disponibles sin red tras abrir la app una vez. No van en el precache del shell para no
 *   retrasar la instalación.
 *   Esa caché (MEDIA_CACHE) no depende de la versión, así no se vuelven a descargar en cada actualización. */
const CACHE_VERSION = 'v6';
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

// Prefetch perezoso de animaciones: de una en una (con 2 en paralelo), saltando las ya guardadas.
let prefetching = false;
async function prefetchMedia(urls) {
  if (prefetching) return;
  prefetching = true;
  try {
    const cache = await caches.open(MEDIA_CACHE);
    const queue = urls.filter((u) => {
      try { const x = new URL(u); return x.origin === self.location.origin && /\/assets\/[^/]+\.webp$/.test(x.pathname); } catch (e) { return false; }
    });
    const worker = async () => {
      while (queue.length) {
        const u = queue.shift();
        try {
          if (await cache.match(u, { ignoreSearch: true })) continue;
          const res = await fetch(u);
          if (res.ok && res.status === 200) await cache.put(u, res);
        } catch (e) { /* sin red: se reintenta en la próxima apertura */ }
      }
    };
    await Promise.all([worker(), worker()]);
  } finally {
    prefetching = false;
  }
}

self.addEventListener('message', (event) => {
  const d = event.data;
  if (d && d.type === 'prefetch-media' && Array.isArray(d.urls)) event.waitUntil(prefetchMedia(d.urls));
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
