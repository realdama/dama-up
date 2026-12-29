// Tiene in telefono l'app, così la tessera si apre anche senza rete. I dati passano sempre dal server.
const V = "__VERSIONE__", APP = "alfanauti-" + V, FOTO = "alfanauti-foto";
const js = ["app","colori","avvio","insieme","legame","installa","profilo","viaggio10","cassetta","attrezzi","notifiche", "vocali", "base", "viste", "plancia", "grafica", "club", "storia", "qr", "strada", "societa"].map((x) => `/js/${x}.js?v=${V}`).concat(`/gruppo.js?v=${V}`);
const BASE = ["/", `/css/app.css?v=${V}`, `/css/colori.css?v=${V}`, ...js, "/fonts/saira.woff2", "/fonts/saira-i.woff2", "/fonts/playfair-i.woff2", "/img/logo-128.webp", "/img/logo-256.webp", "/img/logo-512.webp", "/img/medaglione.webp", "/img/direttivo2-1280.webp", "/img/presidente-2.webp", "/img/favicon.png", "/img/apple-touch-icon.png", "/manifest.json?v="+V, "/img/icona-192.png", "/img/icona-512.png", "/img/icona-maskable-512.png", "/gruppo.svg","/img/badge-96.png","/tricolore-suoneria.m4a","/sportivo.m4a?v="+V];
self.addEventListener("install", (e) => e.waitUntil(caches.open(APP).then((c) => Promise.all([c.addAll(BASE.slice(0,js.length+3).map(u=>new Request(u,{cache:"reload"}))),Promise.allSettled(BASE.slice(js.length+3).map(u=>c.add(new Request(u,{cache:"reload"}))))])).then(() => self.skipWaiting())));
self.addEventListener("activate", (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x.startsWith("alfanauti-") && x !== APP && x !== FOTO).map((x) => caches.delete(x)))).then(() => self.clients.claim())));
const conTempo = (r, ms) => new Promise((ok, no) => { const t = setTimeout(() => no(new Error("lenta")), ms); fetch(r).then((x) => { clearTimeout(t); ok(x); }, (x) => { clearTimeout(t); no(x); }); });
async function foto(r) {
  const c = await caches.open(FOTO), g = await c.match(r); if (g) return g; const x = await fetch(r);
  if (x.ok) { await c.put(r, x.clone()); const k = await c.keys(); if (k.length > 80) await c.delete(k[0]); } return x;
}
self.addEventListener("fetch", (e) => {
  const r = e.request, u = new URL(r.url); if (r.method !== "GET" || u.origin !== location.origin || /^\/(api|tappa|health|version\.json|sw\.js|privacy|condizioni|assistenza)/.test(u.pathname)) return;
  if(r.headers.has("range")){e.respondWith(fetch(r).catch(()=>caches.match(r).then(x=>x||Response.error())));return;}
  if (r.mode === "navigate" && (u.pathname === "/" || u.pathname === "/index.html")) {
    // Solo l'installazione scrive la pagina di riserva e i moduli della stessa versione.
    const copia = async () => (await caches.open(APP)).match("/");
    e.respondWith(conTempo(r, 5000).then(async x => {
      if (x.status >= 500 || x.redirected || (x.ok && !x.headers.get("content-type")?.includes("text/html"))) return (await copia()) || x;
      return x;
    }).catch(async () => (await copia()) || new Response("Riapri l’app quando torna la rete.", { status: 503, headers: { "Content-Type": "text/plain; charset=utf-8" } })));
    return;
  }
  if (u.pathname.startsWith("/media/")) { e.respondWith(foto(r)); return; }
  e.respondWith(caches.match(r).then((g) => g || fetch(r).then((x) => { if (x.ok) { const y = x.clone(); caches.open(APP).then((c) => c.put(r, y)); } return x; })));
});

// notifiche dal server: titolo, testo e pagina da aprire al tocco
self.addEventListener("push", (e) => {
  let d = {}; try { d = e.data ? e.data.json() : {}; } catch { d = { b: e.data ? e.data.text() : "" }; }
  e.waitUntil(self.registration.showNotification(d.t || "Alfanauti Club", { body: d.b || "", icon: "/img/logo-256.webp", badge: "/img/badge-96.png", lang: "it", tag: d.g || undefined, renotify: !!d.g, data: { u: typeof d.u === "string" && d.u.startsWith("/") ? d.u : "/" } }));
});
self.addEventListener("notificationclick", (e) => {
  e.notification.close(); const u = e.notification.data?.u || "/", dove = new URL(u, location.origin).href;
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((l) => {
    const c = l.find((x) => new URL(x.url).origin === location.origin); if (!c) return self.clients.openWindow(dove);
    c.postMessage({ vai: u }); return c.focus().catch(() => self.clients.openWindow(dove));
  }));
});
