// Tiene nel telefono l'app e l'ultima fotografia dei dati si legge anche senza rete. I dati passano sempre dal server.
const V = "__VERSIONE__", QUI = "gruppo-" + V, FILE = ["/", "/gruppo.js?v=" + V, "/gruppo.svg", ...__FILE__];
self.addEventListener("install", (e) => e.waitUntil(caches.open(QUI).then((c) => c.addAll(FILE.map((u) => new Request(u, { cache: "reload" })))).then(() => self.skipWaiting())));
self.addEventListener("activate", (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x.startsWith("gruppo-") && x !== QUI).map((x) => caches.delete(x)))).then(() => self.clients.claim())));
const conTempo = (r, ms) => new Promise((ok, no) => { const t = setTimeout(() => no(Error("lenta")), ms); fetch(r).then((x) => { clearTimeout(t); ok(x); }, (x) => { clearTimeout(t); no(x); }); });
self.addEventListener("fetch", (e) => {
  const r = e.request, u = new URL(r.url); if (r.method !== "GET" || u.origin !== location.origin || /^\/(api|foto|health|version\.json|sw\.js|privacy|condizioni|assistenza)/.test(u.pathname)) return;
  if (r.mode === "navigate") { if (u.pathname !== "/") return; e.respondWith(conTempo(r, 5000).then((x) => { if (x.status >= 500) return caches.match("/").then((g) => g || x); if (x.ok) { const y = x.clone(); caches.open(QUI).then((c) => c.put("/", y)); } return x; }).catch(() => caches.match("/"))); return; }
  e.respondWith(caches.match(r).then((g) => g || fetch(r)));
});
self.addEventListener("push", (e) => {
  let d = {}; try { d = e.data ? e.data.json() : {}; } catch { d = { b: e.data ? e.data.text() : "" }; }
  e.waitUntil(self.registration.showNotification(d.t || "Dama Group", { body: d.b || "", icon: "/img/icona-192.png", badge: "/img/badge-96.png", lang: "it", tag: d.g || undefined, renotify: !!d.g, data: { u: typeof d.u === "string" && d.u.startsWith("/") ? d.u : "/" } }));
});
self.addEventListener("notificationclick", (e) => {
  e.notification.close(); const u = e.notification.data?.u || "/", dove = new URL(u, location.origin).href;
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((l) => { const c = l.find((x) => new URL(x.url).origin === location.origin); if (!c) return self.clients.openWindow(dove); c.postMessage({ vai: u }); return c.focus().catch(() => self.clients.openWindow(dove)); }));
});
