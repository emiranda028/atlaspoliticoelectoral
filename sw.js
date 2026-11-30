/* Atlas Político Electoral — service worker
   Regla de oro: los datos y la página se piden SIEMPRE a la red primero, para que nadie
   vea resultados viejos; la copia guardada se usa solo si no hay conexión. Lo estático
   (íconos, mapas base, fuentes, librerías) se sirve de la copia y se renueva en segundo plano. */
const VERSION = 'atlas-v1';
const STATIC = VERSION + '-static', RUNTIME = VERSION + '-runtime';
const PRECACHE = ['/', '/index.html', '/offline.html', '/manifest.webmanifest', '/favicon.svg',
  '/icons/icon-192.png', '/icons/icon-512.png', '/icons/apple-touch-icon.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(STATIC).then(c => c.addAll(PRECACHE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => !k.startsWith(VERSION)).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// La clave de caché ignora el "?t=..." que agrega el sitio para no usar copias del navegador
const keyOf = req => { const u = new URL(req.url); u.searchParams.delete('t'); u.searchParams.delete('x'); return u.toString(); };

async function networkFirst(req, fallback) {
  const cache = await caches.open(RUNTIME);
  try {
    const res = await fetch(req);
    if (res && res.ok) cache.put(keyOf(req), res.clone());
    return res;
  } catch (e) {
    const hit = await cache.match(keyOf(req)) || await caches.match(keyOf(req));
    if (hit) return hit;
    if (fallback) return (await caches.match(fallback)) || (await caches.match('/offline.html'));
    throw e;
  }
}
async function staleWhileRevalidate(req) {
  const cache = await caches.open(RUNTIME);
  const hit = await cache.match(keyOf(req));
  const net = fetch(req).then(res => { if (res && (res.ok || res.type === 'opaque')) cache.put(keyOf(req), res.clone()); return res; }).catch(() => hit);
  return hit || net;
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const same = url.origin === self.location.origin;
  if (req.mode === 'navigate') { e.respondWith(networkFirst(req, '/index.html')); return; }
  if (same) {
    if (url.pathname.startsWith('/data/') && !url.pathname.startsWith('/data/geo/')) { e.respondWith(networkFirst(req)); return; }
    if (/\.(js|css|json|png|svg|webp|jpg|woff2?)$/.test(url.pathname) || url.pathname.startsWith('/data/geo/')) { e.respondWith(staleWhileRevalidate(req)); return; }
    return;
  }
  // Fuentes y librerías de CDN: copia guardada y renovación en segundo plano
  if (/^(fonts\.googleapis\.com|fonts\.gstatic\.com|cdnjs\.cloudflare\.com|flagcdn\.com)$/.test(url.hostname)) { e.respondWith(staleWhileRevalidate(req)); return; }
});
