const CACHE_NAME = 'simlab-paravet-v6-20261217d';
const SHELL_ASSETS = [
  './',
  './index.html',
  './assets/css/simlab.css?v=20261217d',
  './assets/js/simlab-app.js?v=20261217d',
  './assets/icons/simlab-icon.svg',
  './manifest.webmanifest'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(SHELL_ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // Never cache live database or Google Drive upload API requests.
  if (
    url.hostname.endsWith('supabase.co') ||
    url.hostname.endsWith('script.google.com') ||
    url.hostname.endsWith('googleusercontent.com')
  ) {
    return;
  }

  // Network-first for navigation and core app assets so updates go live immediately.
  if (req.mode === 'navigate' || url.origin === self.location.origin) {
    event.respondWith(
      fetch(req, { cache: 'no-cache' })
        .then((res) => {
          if (res && res.status === 200) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, copy)).catch(() => {});
          }
          return res;
        })
        .catch(() => caches.match(req).then((m) => m || (req.mode === 'navigate' ? caches.match('./index.html') : undefined)))
    );
  }
});
