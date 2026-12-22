// Opens offline. Online, it fetches the newest files first, so pushing to GitHub is all it takes to update the phone.
const NAME = 'tracker-1', FILES = ['./', 'index.html', 'cloud.js', 'config.js', 'manifest.json', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(NAME).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('tracker-') && k !== NAME).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  const font = /^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname);
  if (!font && u.origin !== location.origin) return; // Supabase always goes straight to the network
  e.respondWith((async () => {
    const c = await caches.open(NAME), hit = await c.match(e.request, { ignoreSearch: !font });
    const net = fetch(e.request, font ? {} : { cache: 'no-cache' }).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; });
    if (font && hit) { net.catch(() => {}); return hit; }
    if (!hit) return net;
    return Promise.race([net.catch(() => hit), new Promise(r => setTimeout(() => r(hit), 2500))]);
  })());
});
