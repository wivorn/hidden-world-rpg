// The service worker for offline play, written into each build by scripts/build.mjs, which fills in the build's id and
// its files. The page: from the network, or the copy kept here when there's none. A file with a hash in its name:
// from here, since it never changes. Fonts and icons: the kept copy at once, refreshed in the background. Mom's
// dialogue (/api/) always goes to the network.
const BUILD = '__BUILD__';
const FILES = ['__FILES__'];
const CACHE = `numina-${BUILD}`;

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)));
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k.startsWith('numina-') && k !== CACHE).map((k) => caches.delete(k))),
      )
      .then(() => self.clients.claim()),
  );
});

const FONT_HOSTS = new Set(['fonts.googleapis.com', 'fonts.gstatic.com']);

self.addEventListener('fetch', (event) => {
  const req = event.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.pathname.includes('/api/')) return;
  const sameOrigin = url.origin === self.location.origin;
  if (req.mode === 'navigate') {
    if (!sameOrigin) return;
    const isAppShell = url.pathname === '/' || url.pathname === '/index.html';
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok && isAppShell) {
            const copy = res.clone();
            event.waitUntil(caches.open(CACHE).then((c) => c.put('./', copy)));
          }
          return res;
        })
        .catch(() => (isAppShell ? caches.match('./') : Response.error())),
    );
    return;
  }
  if (sameOrigin && /-[0-9a-f]{12}\.(?:js|css)$/.test(url.pathname)) {
    event.respondWith(caches.match(req).then((hit) => hit || fetch(req)));
    return;
  }
  // only cache our own assets and Google Fonts; never cache third-party analytics/Sentry scripts
  if (!sameOrigin && !FONT_HOSTS.has(url.hostname)) return;
  event.respondWith(
    caches.open(CACHE).then((c) =>
      c.match(req).then((hit) => {
        const fresh = fetch(req)
          .then((res) => {
            if (res.ok) event.waitUntil(c.put(req, res.clone()));
            return res;
          })
          .catch(() => hit || Response.error());
        return hit || fresh;
      }),
    ),
  );
});
