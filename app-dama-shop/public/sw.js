/* Il negozio si apre anche senza rete e mostra gli avvisi. Versione e insegna le scrive il server. */
const V = "__VERSIONE__", MARCA = "__MARCA__", CACHE = `${MARCA}-${V}`, Q = "?v=" + V, M = `/m/${MARCA}/`;
const GUSCIO = ["/", "/negozio", "/carrello", "/io", "/404", "/css/negozio.css" + Q, `/css/${MARCA}.css${Q}`, "/js/negozio.js" + Q, "/js/comune.js", "/js/cassa.js", "/js/profilo.js", "/js/ordine.js", "/js/sicuro.js", "/js/motore.js", "/js/qr.js", "/js/__MUSICA__.js" + Q, "/js/installa.js" + Q, "/gruppo.js" + Q, "/gruppo.svg", M + "riga.webp" + Q, M + "insegna.webp" + Q, M + "icona-192.png" + Q, "/font/nunito.woff2", `/font/${{ damessence: "titan", ilovebags: "lilita" }[MARCA] || "bangers"}.woff2`];
self.addEventListener("install", (e) => { e.waitUntil(caches.open(CACHE).then((c) => Promise.all(GUSCIO.map((u) => c.add(new Request(u, { cache: "reload", headers: u.includes(".") ? {} : { Accept: "text/html" } })).catch(() => {})))).then(() => self.skipWaiting())); });
self.addEventListener("activate", (e) => { e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x !== CACHE).map((x) => caches.delete(x)))).then(() => self.clients.claim())); });
/* pagine: prima la rete; se non c'è, l'ultima copia. Ordini e richieste al server non si salvano mai */
async function pagina(r, u) {
  const c = await caches.open(CACHE), salva = !/^\/(ordine|gestione|api|lista)/.test(u.pathname) && !u.search;
  try { const x = await fetch(r); if (x.ok && salva) c.put(u.pathname, x.clone()); return x; } catch { return (salva && (await c.match(u.pathname))) || (await c.match("/", { ignoreVary: true })) || Response.error(); }
}
async function pezzo(r, u) {
  const c = await caches.open(CACHE), gia = await c.match(r), fermo = /^\/(m|foto|font)\//.test(u.pathname) || u.search.startsWith(Q); if (gia && fermo) return gia;
  const rete = fetch(r).then((x) => { if (x.ok && x.status === 200) c.put(r, x.clone()); return x; }); if (gia) { rete.catch(() => {}); return gia; } return rete;
}
self.addEventListener("fetch", (e) => {
  const r = e.request, u = new URL(r.url); if (r.method !== "GET" || u.origin !== location.origin || u.pathname.startsWith("/api/") || u.pathname === "/health" || u.pathname === "/version.json" || u.pathname === "/sw.js") return;
  if (r.mode === "navigate" || (r.headers.get("accept") || "").startsWith("text/html")) return e.respondWith(pagina(r, u)); if (/\.(css|js|webp|png|svg|jpg|woff2)$/.test(u.pathname) || u.pathname.startsWith("/foto/")) e.respondWith(pezzo(r, u));
});
self.addEventListener("push", (e) => { let d = {}; try { d = e.data.json(); } catch { d = { testo: e.data?.text() || "" }; } e.waitUntil(self.registration.showNotification(d.titolo || "__NOME__", { body: d.testo || "", icon: M + "icona-192.png" + Q, badge: M + "icona-192.png" + Q, data: { link: d.link || "/" }, tag: d.tag || MARCA })); });
self.addEventListener("notificationclick", (e) => { e.notification.close(); const dove = new URL(e.notification.data?.link || "/", location.origin); if (dove.origin !== location.origin) return; e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((l) => { const c = l.find((x) => new URL(x.url).origin === location.origin); if (c) { c.navigate?.(dove.href); return c.focus(); } return self.clients.openWindow(dove.href); })); });
