// Dama Home · copia dell'app sul telefono e notifiche. La versione cambia a ogni aggiornamento.
const V = "__BUILD__", C = "dama-home-" + V;
const BASE = ["/", "/css/app.css?v=" + V, "/css/colori.css?v=" + V, ...["colori", "musica", "insieme", "legame", "installa", "avvio", "profilo", "app", "base", "icone", "casa", "viste", "foglio", "guide", "persone", "societa", "animali", "animali-carte", "musi"].map((x) => `/js/${x}.js?v=${V}`), "/gruppo.js?v=" + V, "/gruppo.svg", "/font/titoli.woff2", "/font/testo.woff2", "/img/logo.svg", "/img/icona-192.png"];
self.addEventListener("install", (e) => e.waitUntil(caches.open(C).then((c) => c.addAll(BASE.map((u) => new Request(u, { cache: "reload" })))).then(() => self.skipWaiting())));
self.addEventListener("activate", (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x.startsWith("dama-home-") && x !== C).map((x) => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener("fetch", (e) => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== "GET" || u.origin !== location.origin || /^\/(api|alexa|ganci|health|ponte|f\/|version\.json|sw\.js|manifest\.webmanifest)/.test(u.pathname)) return;
  if (r.mode === "navigate") {
    if (u.pathname !== "/") return;
    e.respondWith((async () => { const salvata = () => caches.match("/"); const rete = fetch(r).then(async (x) => (x.status >= 500 ? (await salvata()) || x : x)); const attesa = new Promise((ok) => setTimeout(async () => { const s = await salvata(); if (s) ok(s); }, 2500)); try { return await Promise.race([rete, attesa]); } catch { return (await salvata()) || Response.error(); } })());
    return;
  }
  e.respondWith(caches.match(r).then((x) => x || fetch(r)));
});
self.addEventListener("push", (e) => { let d = {}; try { d = e.data.json(); } catch {} e.waitUntil(self.registration.showNotification(d.title || "Dama Home", { body: d.body || "", icon: "/img/icona-192.png", badge: "/img/favicon.png", tag: d.tag || undefined, renotify: !!d.tag, data: { url: d.url || "/" } })); });
self.addEventListener("notificationclick", (e) => { e.notification.close(); const url = e.notification.data?.url || "/"; e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((l) => { const c = l[0]; if (c) { c.postMessage({ vai: url }); return c.focus(); } return self.clients.openWindow(url); })); });
