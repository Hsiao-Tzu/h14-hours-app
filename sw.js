// 離線殼層快取：一律網路優先（有更新、換封面立刻拿到），連不上或伺服器出錯才用快取。
// 不攔截 docs.google.com（表單送出）。
const CACHE = 'h14hours-v2026-12-25-1604';  // 版本戳一律 vYYYY-MM-DD-HHmm；每次改 index.html 就更新這個時間戳
const SHELL = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './icon-maskable-512.png', './apple-touch-icon.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL.map(u => new Request(u, { cache:'reload' })))).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (url.origin !== location.origin || e.request.method !== 'GET') return;
  // 不含其他參數與 #move=，紀錄不會留在快取裡；保留圖示的 ?v=，舊圖不會冒充新圖
  const v = url.searchParams.get('v'), key = url.origin + url.pathname + (v ? '?v=' + encodeURIComponent(v) : '');
  const net = fetch(key, { cache:'no-cache', credentials:'same-origin' }).then(async r => { if (r.ok) try { await (await caches.open(CACHE)).put(key, r.clone()); } catch(err){} return r; /* 空間滿存不了，照樣給新的 */ }).catch(() => null);
  e.waitUntil(net);
  e.respondWith((async () => {
    const saved = await caches.match(key);
    const r = await (saved ? Promise.race([net, new Promise(f => setTimeout(f, 4000, null))]) : net); // 手機裡有存就最多等 4 秒
    if (r && r.ok) return r;
    return saved || r || (e.request.mode === 'navigate' && await caches.match(new URL('./', self.registration.scope).href)) || Response.error();
  })());
});
