// 一律網路優先（換封面立刻拿到），連不上、伺服器出錯或等超過 4 秒才用快取。不攔 docs.google.com。
const CACHE = 'h14hours-v2026-12-25-1819'; // 每次改 index.html 就更新
const SHELL = ['./', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'apple-touch-icon.png'];
self.oninstall = e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL.map(u => new Request(u, { cache:'reload' })))).then(() => skipWaiting()));
self.onactivate = e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => clients.claim()));
self.onfetch = e => {
  const { origin, pathname, searchParams } = new URL(e.request.url);
  if (origin !== location.origin || e.request.method !== 'GET') return;
  const v = searchParams.get('v'), key = origin + pathname + (v ? '?v=' + encodeURIComponent(v) : ''); // 紀錄不進快取；圖示保留版本
  const net = fetch(key, { cache:'no-cache' }).then(async r => { if (r.ok) try { await (await caches.open(CACHE)).put(key, r.clone()); } catch {} return r; }).catch(() => {});
  e.waitUntil(net);
  e.respondWith((async () => {
    const saved = await caches.match(key) || e.request.mode === 'navigate' && await caches.match('./');
    const r = await (saved ? Promise.race([net, new Promise(f => setTimeout(f, 4e3))]) : net);
    return r?.ok ? r : saved || r || Response.error();
  })());
};
