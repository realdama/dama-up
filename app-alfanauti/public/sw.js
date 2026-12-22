// Tiene in telefono l'app, così la tessera si apre anche senza rete. I dati passano sempre dal server.
const V = "__VERSIONE__", APP = "alfanauti-" + V, FOTO = "alfanauti-foto";
const js = ["app","viaggio10","cassetta","attrezzi", "base", "viste", "plancia", "grafica", "club", "storia", "qr", "strada"].map((x) => `/js/${x}.js?v=${V}`);
const BASE = ["/", `/css/app.css?v=${V}`, ...js, "/fonts/saira.woff2", "/fonts/saira-i.woff2", "/fonts/playfair-i.woff2", "/img/logo-128.webp", "/img/logo-256.webp", "/img/logo-512.webp", "/img/medaglione.webp", "/img/direttivo2-1280.webp", "/img/presidente-2.webp", "/img/favicon.png","/tricolore-suoneria.m4a","/sportivo.m4a?v="+V];
self.addEventListener("install", (e) => e.waitUntil(caches.open(APP).then((c) => Promise.all([c.addAll(BASE.slice(0,js.length+2).map(u=>new Request(u,{cache:"reload"}))),Promise.allSettled(BASE.slice(js.length+2).map(u=>c.add(new Request(u,{cache:"reload"}))))])).then(() => self.skipWaiting())));
self.addEventListener("activate", (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x.startsWith("alfanauti-") && x !== APP && x !== FOTO).map((x) => caches.delete(x)))).then(() => self.clients.claim())));
const conTempo = (r, ms) => new Promise((ok, no) => { const t = setTimeout(() => no(new Error("lenta")), ms); fetch(r).then((x) => { clearTimeout(t); ok(x); }, (x) => { clearTimeout(t); no(x); }); });
async function foto(r) {
  const c = await caches.open(FOTO), g = await c.match(r); if (g) return g; const x = await fetch(r);
  if (x.ok) { await c.put(r, x.clone()); const k = await c.keys(); if (k.length > 80) await c.delete(k[0]); } return x;
}
self.addEventListener("fetch", (e) => {
  const r = e.request, u = new URL(r.url); if (r.method !== "GET" || u.origin !== location.origin || /^\/(api|tappa|health|version\.json|sw\.js)/.test(u.pathname)) return;
  if(r.headers.has("range")){e.respondWith(fetch(r).catch(()=>caches.match(r).then(x=>x||Response.error())));return;} if (r.mode === "navigate"&&u.pathname==="/") { e.respondWith(conTempo(r, 5000).then((x) => { if(x.status>=500) return caches.match("/").then(g=>g||x); if (x.ok && u.pathname === "/") { const y = x.clone(); caches.open(APP).then((c) => c.put("/", y)); } return x; }).catch(() => caches.match("/"))); return; }
  if (u.pathname.startsWith("/media/")) { e.respondWith(foto(r)); return; }
  e.respondWith(caches.match(r).then((g) => g || fetch(r).then((x) => { if (x.ok) { const y = x.clone(); caches.open(APP).then((c) => c.put(r, y)); } return x; })));
});
