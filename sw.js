/* Service worker de «Mi entrenador».
 * - App shell: precache + cache-first. Para publicar una versión nueva, sube CACHE_VERSION.
 * - Animaciones (assets/*.webp, ≈18 MB): caché en tiempo de ejecución (MEDIA_CACHE). Se guardan al verlas
 *   y, además, la app pide un prefetch en segundo plano (mensaje «prefetch-media») tras la primera pintura,
 *   así quedan todas disponibles sin red tras abrir la app una vez. No van en el precache del shell para no
 *   retrasar la instalación.
 *   Esa caché (MEDIA_CACHE) no depende de la versión, así no se vuelven a descargar en cada actualización. */
const CACHE_VERSION = 'v7';
const PREFIX = 'mi-entrenador-';
const SHELL_CACHE = `${PREFIX}shell-${CACHE_VERSION}`;
const MEDIA_CACHE = `${PREFIX}media`;
const MEDIA_FILES = [
  'aperturas-inclinadas-v2.webp',
  'aperturas-suelo-v2.webp',
  'aperturas.webp',
  'bird-dog-v2.webp',
  'curl-concentrado-v2.webp',
  'curl-martillo-v2.webp',
  'curl-sentado.webp',
  'elevaciones-laterales-v2.webp',
  'extension-triceps-v2.webp',
  'flexiones-inclinadas-v2.webp',
  'fondos-triceps.webp',
  'goblet-v2.webp',
  'hip-thrust.webp',
  'patada-triceps-v2.webp',
  'plancha-inclinada.webp',
  'plancha-lateral-v2.webp',
  'plancha-suelo-v2.webp',
  'press-arnold-v2.webp',
  'press-banca.webp',
  'press-inclinado.webp',
  'press-militar.webp',
  'press-suelo-v2.webp',
  'puente-gluteos-v2.webp',
  'puente-una-pierna-v2.webp',
  'remo-dos-manos-v2.webp',
  'remo-pecho-apoyado-v2.webp',
  'remo-una-mano.webp',
  'sentadilla-banco.webp',
  'sentadilla-bulgara-v2.webp',
  'step-up.webp',
  'zancada-atras-v2.webp',
  'zancada-estatica-v2.webp'
]; // = CLIPS de src/app.tsx (tools/check-clips.mjs comprueba que coinciden)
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

// Borra de MEDIA_CACHE los assets/*.webp que ya no son clips vigentes (p. ej. los «monigotes» antiguos).
async function purgeOldMedia() {
  const cache = await caches.open(MEDIA_CACHE);
  const reqs = await cache.keys();
  await Promise.all(reqs.map((r) => {
    const m = new URL(r.url).pathname.match(/\/assets\/([^/]+\.webp)$/);
    return m && !MEDIA_FILES.includes(m[1]) ? cache.delete(r) : null;
  }));
}

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith(PREFIX) && k !== SHELL_CACHE && k !== MEDIA_CACHE).map((k) => caches.delete(k))))
      .then(purgeOldMedia)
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
