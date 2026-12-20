// Step 15: makes the staff panel installable and lets the app shell open without internet.
// Private data is never cached: every /api/ request goes straight to the network (no offline copies of students, money or marks),
// and nothing is written while offline, so there is nothing to replay later (no duplicate payments or overwritten forms).
const VER = 'srs-shell-v1';
const SHELL = ['/', '/app.css', '/app.js', '/manifest.webmanifest', '/icons/icon-192.png', '/fonts/noto-sans-bengali-bengali-400-normal.woff2', '/fonts/noto-sans-bengali-bengali-700-normal.woff2'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(VER).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VER).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.startsWith('/api/')) return; // network only
  const key = e.request.mode === 'navigate' ? '/' : u.pathname;
  if (!SHELL.includes(key)) return;
  // network first (so updates arrive at once), the saved shell only when offline
  e.respondWith(fetch(e.request).then((r) => { if (r.ok) { const copy = r.clone(); caches.open(VER).then((c) => c.put(key, copy)); } return r; })
    .catch(() => caches.match(key)));
});
