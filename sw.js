// 캐시를 바로 보여 주고 뒤에서 새 버전을 받아 둔다: 지하에서도 즉시 열리고, 고친 내용은 다음 실행에 반영.
const CACHE = 'sk-v1';
const FILES = ['./', 'index.html', 'app.js', 'score.js', 'manifest.webmanifest',
  'icon-192.png', 'icon-512.png', 'icon-180.png', 'img/bg.webp', 'img/chest.webp'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)));
  self.skipWaiting();
});

self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const fresh = fetch(e.request).then(async res => {
    if (res.ok) await (await caches.open(CACHE)).put(e.request, res.clone());
    return res;
  });
  e.waitUntil(fresh.catch(() => {}));
  e.respondWith(caches.match(e.request).then(cached => cached || fresh));
});
