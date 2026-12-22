const CACHE_NAME = 'on-de-cuong-pwa-v3';
const APP_SHELL = ['./', './index.html', './manifest.webmanifest', './icons/icon.svg'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then(async (cache) => {
        await cache.addAll(APP_SHELL);
        // Precache Vite-hashed JS/CSS bundles referenced in index.html so offline works on the very first visit
        try {
          const indexRes = await cache.match('./index.html');
          if (indexRes) {
            const html = await indexRes.text();
            const assetUrls = Array.from(
              html.matchAll(/(?:src|href)="(\.\/assets\/[^"]+)"/g),
              (m) => m[1]
            );
            if (assetUrls.length > 0) {
              await Promise.allSettled(assetUrls.map((u) => cache.add(u)));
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

  // Navigation requests: network-first with offline cache fallback
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => {
              cache.put('./index.html', copy.clone());
              cache.put(req, copy);
            });
          }
          return res;
        })
        .catch(() =>
          caches
            .match(req)
            .then((matched) => matched || caches.match('./index.html'))
            .then((matched) => matched || caches.match('./'))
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
