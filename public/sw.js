// Service worker for Crum Pets: fresh when online, silent when offline.
//
// Strategy (this matters — a pure cache-first SW once served a stale game
// for days after a deploy):
//  - page navigations are NETWORK-FIRST: the browser always checks for a new
//    index.html, and the fresh copy refreshes the cache; only when the
//    network fails do we fall back to the cached page (offline play).
//  - everything else same-origin is CACHE-FIRST: Vite hashes those filenames
//    on every content change, so a cached hit can never be stale, and the
//    big music/dog files never re-download.
// Same-origin GETs only; everything else passes through.
const CACHE = 'crum-pets-v2';

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(['./', './index.html']))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET' || !request.url.startsWith(self.location.origin)) return;

  const isNavigation =
    request.mode === 'navigate' ||
    (request.headers.get('accept') || '').includes('text/html');

  if (isNavigation) {
    // network-first: new deploys land immediately, offline still plays
    event.respondWith(
      fetch(request)
        .then((response) => {
          const copy = response.clone();
          void caches.open(CACHE).then((cache) => cache.put(request, copy));
          return response;
        })
        .catch(() =>
          caches.match(request).then((hit) => hit || caches.match('./index.html')),
        ),
    );
    return;
  }

  // cache-first for hashed/immutable assets
  event.respondWith(
    caches
      .match(request)
      .then(
        (hit) =>
          hit ||
          fetch(request).then((response) => {
            const copy = response.clone();
            void caches.open(CACHE).then((cache) => cache.put(request, copy));
            return response;
          }),
      )
      .catch(() => caches.match('./index.html')),
  );
});
