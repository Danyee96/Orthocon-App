/* ORTHOCON 2026 · Service worker
   ▸ Bump VERSION and the matching asset URL versions when shipping app changes.
     Installed apps then show "A new version is available → Update".
   ▸ Content edits made in /admin do NOT need a version bump. */
const VERSION = 'v1.0.20';
const SHELL = `orthocon-shell-${VERSION}`;
const RUNTIME = 'orthocon-runtime';

const ASSETS = [
  './', './index.html', './manifest.webmanifest', './data/official.json', './data/sponsors-2026.jpg?20261214', './data/orthocon-floor-plan.jpg',
  './assets/css/app.css?v1.0.20',
  './assets/js/app.js?v1.0.20', './assets/js/config.js?v1.0.20', './assets/js/icons.js?v1.0.20', './assets/js/store.js?v1.0.20',
  './assets/js/utils.js?v1.0.20', './assets/js/components.js?v1.0.20', './assets/js/pwa.js?v1.0.20',
  './assets/js/views/home.js?v1.0.20', './assets/js/views/programme.js?v1.0.20', './assets/js/views/people.js?v1.0.20',
  './assets/js/views/research.js?v1.0.20', './assets/js/views/expo.js?v1.0.20', './assets/js/views/more.js?v1.0.20',
  './assets/install/safari-menu.jpg', './assets/install/safari-share.jpg', './assets/install/safari-home-screen.jpg',
  './assets/icons/icon-192.png', './assets/icons/icon-512.png', './assets/icons/favicon.png', './assets/icons/apple-touch-icon.png',
  './assets/fonts/dm-sans-latin-400-normal.woff2', './assets/fonts/dm-sans-latin-500-normal.woff2',
  './assets/fonts/dm-sans-latin-600-normal.woff2', './assets/fonts/dm-sans-latin-700-normal.woff2',
  './assets/fonts/dm-sans-latin-800-normal.woff2', './assets/fonts/plus-jakarta-sans-latin-700-normal.woff2',
  './assets/fonts/plus-jakarta-sans-latin-800-normal.woff2',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(SHELL).then((c) => c.addAll(ASSETS.map((url) => new Request(url, { cache: 'reload' })))));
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
