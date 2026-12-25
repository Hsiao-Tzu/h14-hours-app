// 離線殼層快取：一律網路優先（有更新、換封面立刻拿到），連不上或伺服器出錯才用快取。
// 不攔截 docs.google.com（表單送出）。
const CACHE = 'h14hours-v2026-12-25-1540';  // 版本戳一律 vYYYY-MM-DD-HHmm；每次改 index.html 就更新這個時間戳
const SHELL = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './icon-maskable-512.png', './apple-touch-icon.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL.map(u => new Request(u, { cache:'reload' })))).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (url.origin !== location.origin || e.request.method !== 'GET') return;
  const key = url.origin + url.pathname; // 不含參數與 #move=，紀錄不會留在快取裡
  e.respondWith((async () => {
    let r = null;
    try { r = await fetch(key, { cache:'no-cache', credentials:'same-origin' }); } catch(err){}
    if (r && r.ok){ const copy = r.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(key, copy))); return r; }
    return (await caches.match(key)) || r || (e.request.mode === 'navigate' && await caches.match(new URL('./', self.registration.scope).href)) || Response.error();
  })());
});
