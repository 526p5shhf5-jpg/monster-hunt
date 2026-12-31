// 通信できるときは最新版、できないときは保存した版で動かす
const C = 'monster-hunt-1', F = ['./', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(F)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('monster-hunt-') && n !== C).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const q = e.request; if (q.method !== 'GET' || new URL(q.url).origin !== location.origin) return;
  if (new URL(q.url).pathname.includes('/kagekiri/')) return; // 別ゲーム「影斬」は対象外
  const key = q.mode === 'navigate' ? './' : q, old = () => caches.match(key, { ignoreSearch: true });
  const net = fetch(q, { cache: 'no-cache' }).then(r => { if (r.ok) { const c = r.clone(); e.waitUntil(caches.open(C).then(o => o.put(key, c))); } return r; });
  const slow = new Promise(r => setTimeout(r, 4000)).then(old).then(r => r || net);
  e.respondWith(Promise.race([net, slow]).catch(async () => (await old()) || Response.error()));
});
