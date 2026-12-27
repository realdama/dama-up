// Stelvio Concierge — service worker. La versione cambia a ogni aggiornamento: l'app si aggiorna da sola.
const V = "__VERSION__";
const C = "stelvio-" + V;
const CORE = ["/", "/manifest.json", "/public/owl-512.webp", "/public/avatar-128.webp", "/public/panorama.webp", "/public/orbitron-500.woff2", "/public/orbitron-700.woff2", "/public/rajdhani-600.woff2", "/public/rajdhani-700.woff2", "/public/icon-192.png", "/public/apple-touch-icon.png", "/gruppo.svg",
  ...["/gruppo.js", "/public/societa.js", "/public/piano10.js", "/public/pop.css", "/public/colori.css", "/public/pop-finestre.css", "/public/colori.js", "/public/installa.js", "/public/insieme.js", "/public/avvio.js", "/public/rubrica.js", "/public/anomalie.js", "/public/legami.js", "/public/strade.js", "/public/social.js", "/public/carte.js", "/public/strade.css", "/public/calcio.js", "/public/calcio.css", "/public/posizioni.js", "/public/posizioni.css", "/public/leaflet.js", "/public/leaflet.css", "/public/cassetta.js", "/public/attrezzi.js", "/public/pronuncia.js", "/public/voce.js", "/public/suoni.js", "/cervello.js", "/public/st-tasti.wav", "/public/st-sigla.m4a", "/public/st-sottofondo.m4a", "/public/stelvio-suoneria.m4a", ...["stelvio","giulia","giovanni","alba","leone","elena"].map(id=>"/public/prova-"+id+".wav")].map((x) => x + "?v=" + V)];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(C).then(async c=>{
    await c.add(new Request("/",{cache:"reload"}));
    await Promise.allSettled(CORE.slice(1).map(path=>c.add(new Request(path,{cache:"reload"}))));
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
  // motore della voce: scaricato una volta con le voci, poi sempre dal telefono
  if (p.startsWith("/voce/motore/")) {
    e.respondWith(caches.open("voce-stelvio-1").then(async (c) => (await c.match(p)) || fetch(r)));
    return;
  }
  if (r.mode === "navigate" && (p === "/" || p === "/index.html")) {
    e.respondWith(
      (async () => {
        const salvata = () => caches.match("/");
        const rete = fetch(r, { cache: "no-store" }).then(async (res) => {
          if (res.status >= 500) return (await salvata()) || res;
          if (res.ok) try { await (await caches.open(C)).put("/", res.clone()); } catch {}
          return res;
        });
        // campo debole: dopo tre secondi si apre la copia sul telefono, poi l'app si aggiorna da sola
        const attesa = new Promise((ok) => setTimeout(async () => { const x = await salvata(); if (x) ok(x); }, 3000));
        try { return await Promise.race([rete, attesa]); }
        catch { return (await salvata()) || new Response("Sei senza rete: riapri Stelvio quando torna.", { status: 503, headers: { "Content-Type": "text/plain; charset=utf-8" } }); }
      })()
    );
    return;
  }
  // foto del profilo: il nome cambia a ogni foto nuova, quindi basta scaricarla una volta
  if (p.startsWith("/foto/")) {
    e.respondWith(caches.open(C).then(async (c) => (await c.match(p)) || fetch(r).then((res) => { if (res.ok) c.put(p, res.clone()); return res; })));
    return;
  }
  if (p.startsWith("/public/") || p === "/gruppo.js" || p === "/gruppo.svg" || p === "/cervello.js" || p === "/manifest.json" || p === "/apple-touch-icon.png" || p === "/favicon.png") {
    e.respondWith(caches.open(C).then(async (c) => {
      const hit = await c.match(r);
      if (hit && u.searchParams.has("v")) return hit; // file con la versione nel nome: non cambiano mai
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
