/* DamaLog · funziona anche senza rete (i dati stanno nel telefono e partono quando torna la rete); mostra le notifiche */
const CACHE = "damalog-1.4.0";
const V = "?v=1.4.0";
const GUSCIO = ["/", "/css/app.css" + V, "/js/colori.js" + V, "/js/avvio.js" + V, "/js/installa.js" + V, "/js/insieme.js" + V, "/js/app.js" + V, "/js/musica.js" + V, "/js/base.js", "/js/tempi.js", "/js/voci.js", "/js/calcolo.js", "/js/v-turno.js", "/js/v-giri.js", "/js/v-anag.js", "/js/agenti.js" + V, "/js/v-uffici.js", "/js/v-registri.js", "/js/v-controlli.js", "/js/sagoma.js", "/js/v-prev.js", "/js/v-direzione.js", "/js/mappamondo.js", "/js/motore.js",
  "/font/titolo.woff2", "/img/logo.svg", "/img/mondo.json", "/img/icona-192.png", "/img/shield.svg", "/manifest.webmanifest", "/privacy.html"];
self.addEventListener("install", (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(GUSCIO)).then(() => self.skipWaiting())); });
self.addEventListener("activate", (e) => { e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x !== CACHE).map((x) => caches.delete(x)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", (e) => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== "GET" || u.origin !== location.origin || u.pathname.startsWith("/api/") || u.pathname.startsWith("/allegati/") || u.pathname.startsWith("/foto/")) return;
  if (r.mode === "navigate") { e.respondWith(fetch(r).then((x) => { if (x.ok && u.pathname === "/") { const c = x.clone(); caches.open(CACHE).then((k) => k.put("/", c)); } return x; }).catch(() => caches.match(u.pathname === "/privacy.html" ? "/privacy.html" : "/"))); return; }
  e.respondWith(caches.match(r).then((c) => { const rete = fetch(r).then((x) => { if (x.ok) { const y = x.clone(); caches.open(CACHE).then((k) => k.put(r, y)); } return x; }).catch(() => c); return c || rete; }));
});
self.addEventListener("push", (e) => {
  let d = {}; try { d = e.data.json(); } catch { d = { titolo: "DamaLog", testo: e.data?.text() || "" }; }
  e.waitUntil(self.registration.showNotification(d.titolo || "DamaLog", { body: d.testo || "", icon: "/img/icona-192.png", badge: "/img/badge-96.png", data: { link: d.link || "/" }, tag: "damalog-" + (d.link || "").replace(/[^a-z0-9]/gi, "").slice(0, 40), renotify: true }));
});
self.addEventListener("notificationclick", (e) => {
  e.notification.close(); const dove = new URL(e.notification.data?.link || "/", location.origin).href;
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((l) => { const c = l.find((x) => x.url.startsWith(location.origin)); if (c) { c.navigate?.(dove); return c.focus(); } return self.clients.openWindow(dove); }));
});
