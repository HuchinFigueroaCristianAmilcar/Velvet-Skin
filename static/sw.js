/* Service worker de Velvet Skin.
   Solo guarda lo esencial (estilos, iconos y la página sin conexión).
   Nunca guarda páginas con sesión, la API ni peticiones POST: reservas, pases y tablero siempre van a la red. */
const CACHE = 'velvet-skin-v1';
const ESENCIALES = ['/offline', '/static/estilos.css', '/static/icons/icon-192.png', '/static/icons/icon-512.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ESENCIALES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Páginas: red primero; si no hay internet, página "Sin conexión".
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).catch(() => caches.match('/offline')));
    return;
  }
  // Archivos estáticos: red primero, con copia guardada como respaldo.
  if (url.pathname.startsWith('/static/')) {
    e.respondWith(
      fetch(req).then((res) => {
        if (res.ok) { const copia = res.clone(); caches.open(CACHE).then((c) => c.put(req, copia)); }
        return res;
      }).catch(() => caches.match(req))
    );
  }
});
