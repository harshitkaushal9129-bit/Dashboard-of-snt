// SNT God Mode Service Worker
const CACHE = 'dash-v4';

self.addEventListener('install', () => self.skipWaiting());

self.addEventListener('activate', e => e.waitUntil(
  caches.keys()
    .then(keys => Promise.all(keys
      .filter(k => k === 'snt-institute-cache-v1' || (k.startsWith('dash-') && k !== CACHE))
      .map(k => caches.delete(k))))
    .then(() => self.clients.claim())
));

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  const own = url.origin === location.origin;
  // Version wali library files kabhi badalti nahi
  const fixed = url.href.startsWith('https://www.gstatic.com/firebasejs/') ||
    url.hostname === 'cdnjs.cloudflare.com' ||
    (url.hostname === 'cdn.jsdelivr.net' && url.pathname.includes('@'));
  const loose = ['cdn.tailwindcss.com', 'fonts.googleapis.com', 'fonts.gstatic.com'].includes(url.hostname);
  if (!own && !fixed && !loose) return; // Firebase data ko haath nahi lagana

  const key = own ? url.origin + url.pathname : url.href;
  const cached = caches.open(CACHE).then(c => c.match(key));
  const network = fetch(req, own ? { cache: 'no-cache' } : undefined).then(res => {
    if (res.ok || (loose && res.type === 'opaque')) {
      const copy = res.clone();
      e.waitUntil(caches.open(CACHE).then(c => c.put(key, copy)));
    }
    return res;
  });
  e.waitUntil(network.catch(() => {}));

  e.respondWith((async () => {
    const hit = await cached;
    if (!own) return hit || network;
    if (!hit) return network;
    // Apni files: net pehle, 4 second se slow ho to cache
    const slow = new Promise(r => setTimeout(() => r(hit), 4000));
    return Promise.race([network.catch(() => hit), slow]);
  })());
});

self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(clients.matchAll({ type: 'window' }).then(list => {
    const open = list.find(c => c.url.startsWith(self.registration.scope));
    return open ? open.focus() : clients.openWindow('./index.html');
  }));
});
