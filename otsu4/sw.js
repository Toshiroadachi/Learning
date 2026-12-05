// オフライン対応：アプリ本体はネットワーク優先（更新をすぐ反映）、オフライン時はキャッシュ
const CACHE = 'otsu4-v1';
const SHELL = ['./', 'index.html', 'css/style.css', 'manifest.webmanifest', 'icon.svg', 'data/lessons-law.js','data/lessons-prop.js','data/lessons-sci.js','data/ox.js','data/q-law.js','data/q-prop.js','data/q-sci.js','data/substances.js','js/ai.js','js/app.js','js/gen.js','js/store.js','js/util.js'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE && k.startsWith('otsu4')).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => {
    if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
    return r;
  }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
