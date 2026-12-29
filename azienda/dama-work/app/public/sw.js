/* Dama Work: funziona anche senza rete; gli aggiornamenti arrivano da soli */
const V = 'dw-__VERSIONE__', FILE = __FILE__;
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(['/', ...FILE].map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('dw-') && x !== V && x !== 'dw-lib').map(x => caches.delete(x)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin || /^\/(api\/|foto\/|health$|sw\.js$|(privacy|condizioni|assistenza)$)/.test(u.pathname)) return;
  // Solo la pagina dell'app può aggiornare la copia iniziale. Foto, file e link restano separati.
  if (e.request.mode === 'navigate' && (u.pathname === '/' || u.pathname === '/index.html')) {
    e.respondWith((async () => {
      const c = await caches.open(V);
      let timer;
      try {
        const r = await Promise.race([fetch(e.request), new Promise((_, no) => { timer = setTimeout(() => no(Error('rete lenta')), 4000); })]);
        if (!r.ok || r.redirected || !r.headers.get('content-type')?.includes('text/html')) return (await c.match('/')) || r;
        // La pagina di riserva viene scritta con i suoi file solo durante l’installazione.
        return r;
      } catch {
        return (await c.match('/')) || new Response("Riapri l’app quando torna la rete.", { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
      } finally { clearTimeout(timer); }
    })());
    return;
  }
  const lib = u.pathname.startsWith('/lib/'); e.respondWith(caches.open(lib ? 'dw-lib' : V).then(async c => (await c.match(e.request)) || fetch(e.request).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; })));
});
self.addEventListener('push', e => { let d = {}; try { d = e.data.json(); } catch {} e.waitUntil(self.registration.showNotification(d.titolo || 'Dama Work', { body: d.corpo || '', icon: '/img/icona-192.png', badge: '/img/segnetto-96.png', data: d.dove || '#oggi', tag: d.dove || 'dw' })); });
self.addEventListener('notificationclick', e => { e.notification.close(); const u = '/' + (e.notification.data || ''); e.waitUntil(self.clients.matchAll({ type: 'window' }).then(l => { for (const c of l) if ('focus' in c) { c.postMessage({ vai: e.notification.data }); return c.focus(); } return self.clients.openWindow(u); })); });
