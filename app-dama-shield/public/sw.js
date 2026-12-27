/* Dama Shield · funziona anche senza rete; mostra le notifiche */
const CACHE = "dama-shield-1.2.0";
const GUSCIO = ["/", "/css/app.css?v=1.2.0", "/js/app.js?v=1.2.0", "/js/motore.js", "/js/file.js", "/js/soccorso.js", "/js/palestra.js", "/js/installa.js?v=1.2.0", "/gruppo.js?v=1.2.0", "/gruppo.svg", "/js/musica.js?v=1.2.0", "/js/insieme.js?v=1.2.0", "/js/colori.js?v=1.2.0", "/js/avvio.js?v=1.2.0", "/img/marchio/riga.webp", "/img/marchio/mr-dama.webp", "/font/fumetto.woff2", "/manifest.webmanifest", "/img/icona-192.png"];
self.addEventListener("install", (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(GUSCIO)).then(() => self.skipWaiting())); });
self.addEventListener("activate", (e) => { e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x !== CACHE).map((x) => caches.delete(x)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", (e) => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== "GET" || u.origin !== location.origin || u.pathname.startsWith("/api/") || u.pathname.startsWith("/foto/")) return;
  if (r.mode === "navigate") { e.respondWith(fetch(r).then((x) => { const c = x.clone(); if (x.ok && u.pathname === "/") caches.open(CACHE).then((k) => k.put("/", c)); return x; }).catch(() => caches.match("/"))); return; }
  e.respondWith(caches.match(r).then((c) => { const rete = fetch(r).then((x) => { if (x.ok) { const y = x.clone(); caches.open(CACHE).then((k) => k.put(r, y)); } return x; }).catch(() => c); return c || rete; }));
});
self.addEventListener("push", (e) => {
  let d = {}; try { d = e.data.json(); } catch { d = { titolo: "Dama Shield", testo: e.data?.text() || "" }; }
  e.waitUntil(self.registration.showNotification(d.titolo || "Dama Shield", { body: d.testo || "", icon: "/img/icona-192.png", badge: "/img/badge-96.png", data: { link: d.link || "/" }, tag: "dama-shield" }));
});
self.addEventListener("notificationclick", (e) => {
  e.notification.close(); const dove = new URL(e.notification.data?.link || "/", location.origin).href;
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((l) => { const c = l.find((x) => x.url.startsWith(location.origin)); if (c) { c.navigate?.(dove); return c.focus(); } return self.clients.openWindow(dove); }));
});
