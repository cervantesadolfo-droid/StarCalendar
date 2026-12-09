// Keeps the star chart working on the iPad without internet.
// Pages and files are fetched fresh when online and fall back to the saved copy when offline.
// Star data itself never goes through here: it stays in the iPad's local storage.
const CACHE = 'star-chart-v3';
const CORE = ['./', './index.html', './manifest.webmanifest', './icon-180.png', './icon-512.png',
  './buddy-smile.png', './buddy-happy.png', './star-buddy-poster.jpg'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // Let Safari stream the celebration video itself (it asks for it in pieces, which a cache can't answer).
  if (url.pathname.endsWith('.mp4')) return;
  const save = res => { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); return res; };

  if (req.mode === 'navigate' || url.origin === location.origin) {
    e.respondWith(fetch(req).then(save).catch(() => caches.match(req).then(m => m || caches.match('./index.html'))));
    return;
  }
  if (/(^|\.)fonts\.(googleapis|gstatic)\.com$/.test(url.hostname)) {
    e.respondWith(caches.match(req).then(m => m || fetch(req).then(save)));
  }
});
