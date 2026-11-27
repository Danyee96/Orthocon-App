/* ORTHOCON 2026 · Service worker
   ▸ Bump VERSION every time you push code changes (CSS/JS/HTML).
     Installed apps then show "A new version is available → Update".
   ▸ Content edits made in /admin do NOT need a version bump. */
const VERSION = 'v1.0.2';
const SHELL = `orthocon-shell-${VERSION}`;
const RUNTIME = 'orthocon-runtime';

const ASSETS = [
  './', './index.html', './manifest.webmanifest', './data/official.json',
  './assets/css/app.css',
  './assets/js/app.js', './assets/js/config.js', './assets/js/icons.js', './assets/js/store.js',
  './assets/js/utils.js', './assets/js/components.js', './assets/js/pwa.js',
  './assets/js/views/home.js', './assets/js/views/programme.js', './assets/js/views/people.js',
  './assets/js/views/research.js', './assets/js/views/expo.js', './assets/js/views/more.js',
  './assets/icons/icon-192.png', './assets/icons/icon-512.png', './assets/icons/favicon.png', './assets/icons/apple-touch-icon.png',
  './assets/fonts/dm-sans-latin-400-normal.woff2', './assets/fonts/dm-sans-latin-500-normal.woff2',
  './assets/fonts/dm-sans-latin-600-normal.woff2', './assets/fonts/dm-sans-latin-700-normal.woff2',
  './assets/fonts/dm-sans-latin-800-normal.woff2', './assets/fonts/plus-jakarta-sans-latin-700-normal.woff2',
  './assets/fonts/plus-jakarta-sans-latin-800-normal.woff2',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(SHELL).then((c) => c.addAll(ASSETS)));
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k.startsWith('orthocon-shell-') && k !== SHELL).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('message', (e) => { if (e.data === 'SKIP_WAITING') self.skipWaiting(); });

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const sameOrigin = url.origin === self.location.origin;

  // Never cache the admin panel or the content API (the app stores content itself).
  if (sameOrigin && (url.pathname.includes('/admin') || url.pathname.includes('/api/'))) return;

  // Page loads: network first so new deploys show up, cached shell when offline.
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).catch(() => caches.match('./index.html')));
    return;
  }

  // Uploaded images/PDFs: show cached copy, refresh in background.
  if (sameOrigin && url.pathname.includes('/uploads/')) {
    e.respondWith(staleWhileRevalidate(req));
    return;
  }

  // App files: cache first (versioned by VERSION).
  if (sameOrigin) {
    e.respondWith(caches.match(req).then((hit) => hit || fetch(req)));
  }
});

async function staleWhileRevalidate(req) {
  const cache = await caches.open(RUNTIME);
  const hit = await cache.match(req);
  const net = fetch(req).then((res) => { if (res.ok) cache.put(req, res.clone()); return res; }).catch(() => hit);
  return hit || net;
}
