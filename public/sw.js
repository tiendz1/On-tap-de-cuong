const CACHE_NAME = 'on-de-cuong-pwa-v4';

function scopeUrl(relPath) {
  return new URL(relPath, self.registration.scope).href;
}

const APP_SHELL_PATHS = [
  '',
  'index.html',
  'manifest.webmanifest',
  'icons/favicon-64.png',
  'icons/brand-128.png',
  'icons/icon-192.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then(async (cache) => {
        const shellUrls = APP_SHELL_PATHS.map((p) => scopeUrl(p));
        await Promise.allSettled(shellUrls.map((u) => cache.add(u)));
        // Precache Vite-hashed JS/CSS bundles referenced in index.html so offline works on the very first visit
        try {
          const indexRes = await cache.match(scopeUrl('index.html'));
          if (indexRes) {
            const html = await indexRes.text();
            const assetMatches = Array.from(
              html.matchAll(/(?:src|href)="([^"]*\/assets\/[^"]+)"/g),
              (m) => new URL(m[1], self.registration.scope).href
            );
            if (assetMatches.length > 0) {
              await Promise.allSettled(assetMatches.map((u) => cache.add(u)));
            }
          }
        } catch {
          // Ignore precache scan errors
        }
      })
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);

  // Never intercept Firebase, Firestore, Google Auth, or Gemini API calls
  if (
    url.hostname.includes('googleapis.com') ||
    url.hostname.includes('firebaseio.com') ||
    url.hostname.includes('firebaseapp.com') ||
    (url.hostname.includes('gstatic.com') && url.pathname.includes('firebase'))
  ) {
    return;
  }

  // Only cache same-origin assets and Google Fonts
  const isSameOrigin = url.origin === self.location.origin;
  const isFont =
    url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com';
  if (!isSameOrigin && !isFont) return;

  // Navigation requests (including deep SPA routes like /On-tap-de-cuong/de/<id>/trac-nghiem):
  // network-first, always falling back to cached root index.html so deep routes work offline!
  if (req.mode === 'navigate') {
    const indexUrl = scopeUrl('index.html');
    const rootUrl = scopeUrl('');
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => {
              cache.put(indexUrl, copy);
            });
            return res;
          }
          // If server returns 404 for a deep SPA route, fall back to cached app shell when available
          return caches
            .match(indexUrl)
            .then((cached) => cached || res);
        })
        .catch(() =>
          caches
            .match(indexUrl)
            .then((matched) => matched || caches.match(rootUrl))
        )
    );
    return;
  }

  // Static assets (JS, CSS, KaTeX fonts, icons, images): stale-while-revalidate
  event.respondWith(
    caches.match(req).then((cached) => {
      const networkFetch = fetch(req)
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
          }
          return res;
        })
        .catch(() => cached);
      return cached || networkFetch;
    })
  );
});
