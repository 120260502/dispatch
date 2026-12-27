// 派工系統離線功能。只保存網頁本身和圖示，不保存單子、照片、密碼或派工連結內容。
// 有網路時一律先抓最新版；沒網路才用上次保存的畫面。
const C = 'dispatch-page-v1', ROOT = new URL('./', self.location).pathname;
const FIXED = ['manifest.json', 'icon-192.png', 'icon-512.png'].map(f => ROOT + f);

self.addEventListener('install', e => {
  e.waitUntil(caches.open(C).then(c => c.addAll([ROOT, ...FIXED].map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(a => Promise.all(a.filter(k => k.startsWith('dispatch-page-') && k !== C).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== self.location.origin) return;
  const page = r.mode === 'navigate' && (u.pathname === ROOT || u.pathname === ROOT + 'index.html');
  if (!page && !(FIXED.includes(u.pathname) && !u.search)) return; // link.json、OneDrive、回報等都不經過這裡
  const key = page ? ROOT : u.pathname;
  e.respondWith((async () => {
    try {
      const x = await fetch(r);
      if (x.ok && !x.redirected) { const y = x.clone(); e.waitUntil(caches.open(C).then(c => c.put(key, y)).catch(() => {})); }
      return x;
    } catch (err) {
      const old = await caches.match(key);
      if (old) return old;
      throw err;
    }
  })());
});
