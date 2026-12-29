// Dama Zampa — service worker. La versione cambia a ogni aggiornamento: l'app si aggiorna da sola.
const V = "__VERSION__";
const C = "dg-" + V;
const MEDIA = "dg-media";
const CORE = ["/","/public/agenti.js?v="+V,"/public/uffici.js?v="+V,"/gruppo.js?v="+V,"/gruppo.svg","/public/pop.css?v="+V,"/public/caratteri.css?v="+V,"/public/barlow-400.woff2","/public/barlow-500.woff2","/public/barlow-600.woff2","/public/barlow-700.woff2","/public/barlow-800.woff2","/public/barlow-sc-500.woff2","/public/barlow-sc-700.woff2","/public/barlow-sc-700i.woff2","/public/barlow-sc-800i.woff2","/public/kaushan.woff2","/public/colori.js?v="+V,"/public/insieme.js?v="+V,"/public/installa.js?v="+V,"/public/legame.js?v="+V,"/public/avvio.js?v="+V,"/public/profilo.css?v="+V,"/public/pop-finestre.css?v="+V,"/public/turno10.js?v="+V, "/public/cassetta.js?v="+V, "/public/bangers.woff2", "/public/rubrica.js?v="+V, "/public/vocali.js?v="+V, "/public/attrezzi.js?v="+V, "/manifest.json", "/public/listino-zampa.webp?v=lime1", "/public/zampa-logo.webp?v=dz22", "/public/zampa-addestramento.webp?v=dz22", "/public/zampa-toelettatura.webp?v=dz22", "/public/zampa-scritta.webp?v=dz22", "/public/zampa-icon-192.png?v=lime1", "/public/zampa-apple-touch-icon.png?v=lime1", "/public/zampa-badge.png?v=dz22", "/public/zampa-favicon.png?v=lime1", "/public/av2-sinistra.webp?v=dz22", "/public/av2-destra.webp?v=dz22","/public/zampa-rock.m4a?v="+V];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(C).then(async c=>{
    // Lascia attiva la versione precedente finché il nuovo avvio offline non è completo.
    const essenziali = CORE.filter(p=>p==="/" || /\.(js|css)(\?|$)/.test(p));
    const richiesta = path=>new Request(path,{cache:"reload"});
    await c.addAll(essenziali.map(richiesta));
    await Promise.allSettled(CORE.filter(p=>!essenziali.includes(p)).map(path=>c.add(richiesta(path))));
    await self.skipWaiting();
  }));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((ks) => Promise.all(ks.filter((k) => k.startsWith("dg-") && k !== C && k !== MEDIA).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  const r = e.request;
  if (r.method !== "GET") return;
  const u = new URL(r.url);
  if (u.origin !== location.origin) return;
  const p = u.pathname;
  // dati, versione e controlli: sempre dalla rete
  if (p.startsWith("/api/") || p === "/version.json" || p === "/sw.js" || p === "/health" || p.endsWith(".pdf")) return;
  // pagina: prima la rete (così si vede sempre l'ultima versione), copia di riserva per l'offline
  // (locandina o foto aperte a tutto schermo non devono prendere il posto della pagina nella copia offline)
  if (r.mode === "navigate" && (p === "/" || p === "/index.html")) {
    e.respondWith((async () => {
      // La pagina salvata all'installazione e i suoi script devono avere la stessa versione.
      const copia = async () => (await caches.open(C)).match("/");
      let timer;
      try {
        const res = await Promise.race([fetch(r, { cache: "no-store" }), new Promise((_,no)=>{timer=setTimeout(()=>no(Error("Rete lenta")),4500)})]);
        if (res.status >= 500 || res.redirected || (res.ok && !res.headers.get("content-type")?.includes("text/html"))) return (await copia()) || res;
        return res;
      } catch {
        return (await copia()) || new Response("Sei offline: riapri l'app quando torna la rete.", { status: 503, headers: { "Content-Type": "text/plain; charset=utf-8" } });
      } finally { clearTimeout(timer); }
    })());
    return;
  }
  // foto caricate: non cambiano mai
  if (p.startsWith("/media/") || p.startsWith("/agenti/")) {
    e.respondWith(caches.open(MEDIA).then(async (c) => {
      const hit = await c.match(r);
      if (hit) return hit;
      const res = await fetch(r);
      if (res.ok) c.put(r, res.clone());
      return res;
    }));
    return;
  }
  // Le immagini del marchio sono legate alla versione e si scaricano una sola volta.
  if (p.startsWith("/public/") || p === "/logo.webp" || p === "/manifest.json" || p === "/gruppo.js" || p === "/gruppo.svg") {
    e.respondWith(caches.open(C).then(async (c) => {
      const hit = await c.match(r);
      if (hit && (p.startsWith("/public/") || p === "/gruppo.js") && (u.searchParams.has("v") || p.startsWith("/public/av-"))) return hit;
      try {
        const res = await fetch(r);
        if (res.ok) { try { await c.put(r, res.clone()); } catch {} }
        return res.ok ? res : hit || res;
      } catch {
        return hit || new Response("Offline", {status:503});
      }
    }));
  }
});

self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  e.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((list) => {
      for (const c of list) { if ("focus" in c) { c.postMessage({ tipo: "apri-chat" }); return c.focus(); } }
      return self.clients.openWindow("/#chat");
    })
  );
});
