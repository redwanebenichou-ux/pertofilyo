/* Client workspace service worker.
   Caches ONLY the static shell of track.html. It never caches:
   - any URL containing a token/PIN query (?t=, ?token=, ?pin=)
   - Supabase REST/RPC/Edge Function traffic (different origin anyway)
   - non-GET requests
   Workspace data always comes fresh from the network. */
const CACHE = 'red1-track-shell-v1';
const SHELL = [
  './track.html',
  './css/base.css',
  './css/track.css',
  './js/config.js',
  './js/data.js',
  './js/supabase.js',
  './js/track.js',
  './track-manifest.json',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((cache) => cache.addAll(SHELL))
      .then(() => self.skipWaiting())
      .catch(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  let url;
  try { url = new URL(req.url); } catch { return; }
  if (url.origin !== self.location.origin) return; // Supabase/fonts/CDN: network only
  // Never touch token-bearing navigations: the secret link must not be
  // stored in Cache Storage. Only the bare shell is served from cache.
  if (url.searchParams.has('t') || url.searchParams.has('token') || url.searchParams.has('pin')) {
    if (req.mode === 'navigate') {
      event.respondWith(
        fetch(req).catch(() => caches.match('./track.html', { ignoreSearch: true }))
      );
    }
    return;
  }
  const isShell = SHELL.some((p) => url.pathname.endsWith(p.replace('./', '/')));
  if (!isShell) return;
  event.respondWith(
    caches.match(req, { ignoreSearch: true }).then((cached) => {
      const network = fetch(req).then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((cache) => cache.put(req, copy)).catch(() => {});
        }
        return res;
      }).catch(() => cached);
      return cached || network;
    })
  );
});
