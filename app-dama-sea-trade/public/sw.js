/* Dama Sea Trade: funziona anche senza rete; gli aggiornamenti arrivano da soli */
const V = 'ds-__VERSIONE__', FILE = __FILE__, LIB = 'ds-lib-2';
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(['/', ...FILE].map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('ds-') && x !== V && x !== LIB).map(x => caches.delete(x)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.startsWith('/api/') || u.pathname.startsWith('/foto/') || u.pathname === '/health' || u.pathname === '/sw.js' || /^\/pesce\/.*\.(bin|wasm)$/.test(u.pathname)) return; // i due file grandi del riconoscitore se li tiene da parte lui
  if (e.request.mode === 'navigate') { e.respondWith(Promise.race([fetch(e.request), new Promise((_, no) => setTimeout(no, 4000))]).then(r => { if (!r.ok) throw 0; const c = r.clone(); caches.open(V).then(x => x.put('/', c)); return r; }).catch(() => caches.match('/').then(r => r || fetch(e.request)))); return; }
  // carta e foto dei pesci: pesano di più e cambiano poco, si tengono da parte quando servono la prima volta
  const lib = /^\/(lib|pesci|pesce|agenti)\//.test(u.pathname); e.respondWith(caches.open(lib ? LIB : V).then(async c => (await c.match(e.request)) || fetch(e.request).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; })));
});
self.addEventListener('push', e => { let d = {}; try { d = e.data.json(); } catch {} e.waitUntil(self.registration.showNotification(d.titolo || 'Dama Sea Trade', { body: d.corpo || '', icon: '/img/icona-192.png', badge: '/img/icona-192.png', data: d.dove || '#oggi', tag: d.dove || 'ds' })); });
self.addEventListener('notificationclick', e => { e.notification.close(); const u = '/' + (e.notification.data || ''); e.waitUntil(self.clients.matchAll({ type: 'window' }).then(l => { for (const c of l) if ('focus' in c) { c.postMessage({ vai: e.notification.data }); return c.focus(); } return self.clients.openWindow(u); })); });
