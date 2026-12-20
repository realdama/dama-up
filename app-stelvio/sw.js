// Stelvio Concierge — service worker. La versione cambia a ogni aggiornamento: l'app si aggiorna da sola.
const V = "__VERSION__";
const C = "stelvio-" + V;
const CORE = ["/", "/manifest.json", "/public/owl-512.webp", "/public/avatar-128.webp", "/public/panorama.webp", "/public/orbitron-500.woff2", "/public/orbitron-700.woff2", "/public/rajdhani-600.woff2", "/public/rajdhani-700.woff2", "/public/sigla.m4a", "/public/icon-192.png", "/public/apple-touch-icon.png"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(C).then(async c=>{
    await c.add(new Request("/",{cache:"reload"}));
    await Promise.allSettled([...CORE.slice(1),"/voce-stelvio.wav"].map(path=>c.add(new Request(path,{cache:"reload"}))));
    return self.skipWaiting()
  }));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith("stelvio-") && k !== C).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  const r = e.request;
  if (r.method !== "GET") return;
  const u = new URL(r.url);
  if (u.origin !== location.origin) return;
  const p = u.pathname;
  if (p.startsWith("/api/") || p.startsWith("/cal/") || p === "/version.json" || p === "/sw.js" || p === "/health") return;
  if (p === "/voce-stelvio.wav") {
    e.respondWith(caches.open(C).then(async c=>(await c.match(p))||fetch(r)));
    return;
  }
  if (r.mode === "navigate" && (p === "/" || p === "/index.html")) {
    e.respondWith(
      fetch(r, { cache: "no-store" })
        .then(async res=>{if(res.status>=500)return (await caches.match("/"))||res;if(res.ok)try{await (await caches.open(C)).put("/",res.clone())}catch{}return res})
        .catch(() => caches.match("/").then((x) => x || new Response("Sei offline: riapri Stelvio quando torna la rete.", { status: 503, headers: { "Content-Type": "text/plain; charset=utf-8" } })))
    );
    return;
  }
  if (p.startsWith("/public/") || p === "/manifest.json" || p === "/apple-touch-icon.png" || p === "/favicon.png") {
    e.respondWith(caches.open(C).then(async (c) => {
      const hit = await c.match(r);
      const net = fetch(r).then((res) => { if (res.ok) c.put(r, res.clone()); return res; }).catch(() => hit);
      return hit || net;
    }));
  }
});

// notifiche push dal server (medicine, promemoria, appuntamenti, bollettino)
self.addEventListener("push", (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (_) { d = { title: "Stelvio Concierge", body: e.data ? e.data.text() : "" }; }
  const title = d.title || "Stelvio Concierge";
  const opt = { body: d.body || "", icon: "/public/icon-192.png", badge: "/public/icon-192.png", data: { url: d.url || "/" }, tag: d.tag || undefined, renotify: !!d.tag };
  e.waitUntil(self.registration.showNotification(title, opt).then(() => self.clients.matchAll({ type: "window", includeUncontrolled: true })).then((list) => list.forEach((c) => c.postMessage({ tipo: "push" }))));
});
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const url = (e.notification.data && e.notification.data.url) || "/";
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((list) => {
    for (const c of list) { if ("focus" in c) { c.postMessage({ tipo: "apri", url }); return c.focus(); } }
    return self.clients.openWindow(url);
  }));
});
