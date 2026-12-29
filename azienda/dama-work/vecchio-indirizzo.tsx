// Vecchio indirizzo di Dama Ore: porta alla nuova app Dama Work. L'archivio in /data non viene toccato.
const NUOVA = "https://dama-work-production.up.railway.app/";
const ICONA = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><defs><linearGradient id="dwA" x1="82" y1="84" x2="330" y2="440" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#ff9d42"/><stop offset=".48" stop-color="#ff6b0f"/><stop offset="1" stop-color="#e64500"/></linearGradient><linearGradient id="dwF" x1="0" y1="0" x2="0" y2="512" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#1d2b52"/><stop offset="1" stop-color="#0f1832"/></linearGradient><linearGradient id="dwB" x1="0" y1="76" x2="0" y2="352" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#ffe9d4"/></linearGradient></defs><rect width="512" height="512" rx="112" fill="url(#dwF)"/><g transform="translate(4 4)"><path d="M134 84H246A172 172 0 0 1 246 428H96A14 14 0 0 1 82 414V136A14 14 0 0 1 86.100 126.100L124 88.200A14 14 0 0 1 134 84Z" fill="url(#dwA)"/><line x1="384.9" y1="226.5" x2="398.6" y2="223.6" stroke="#121b37" stroke-width="15" stroke-linecap="round"/><line x1="386.3" y1="278.2" x2="400.1" y2="280.4" stroke="#121b37" stroke-width="15" stroke-linecap="round"/><line x1="369.0" y1="327.0" x2="381.1" y2="334.0" stroke="#121b37" stroke-width="15" stroke-linecap="round"/><path d="M108 160H156L190 262L214 190H262L208 352H172Z" fill="#121b37" stroke="#121b37" stroke-width="8" stroke-linejoin="round"/><path d="M214 190H262L296 292L368 76H418L326 352H268Z" fill="#121b37" stroke="#121b37" stroke-width="34" stroke-linejoin="round"/><path d="M214 190H262L296 292L368 76H418L326 352H268Z" fill="url(#dwB)" stroke="url(#dwB)" stroke-width="6" stroke-linejoin="round"/></g></svg>`;
const PAGINA = `<!doctype html><html lang="it"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>Dama Ore è diventata Dama Work</title><meta name="theme-color" content="#0e1528"><meta name="robots" content="noindex"><link rel="icon" href="/icona.svg"><style>
*{box-sizing:border-box}body{margin:0;min-height:100dvh;display:grid;place-items:center;padding:28px;background:radial-gradient(90% 60% at 50% 0,#22336b,#0e1528 70%) #0e1528;color:#f4f6fb;font:500 17px/1.5 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
main{max-width:420px;display:grid;gap:18px;justify-items:start}svg{width:88px;height:88px;border-radius:22px}h1{font-size:34px;line-height:1.08;letter-spacing:-.02em;margin:6px 0 0}p{margin:0;color:#c3cbe0}
a{display:block;width:100%;text-align:center;background:#ff6b0f;color:#0f1830;font-weight:750;text-decoration:none;border-radius:14px;padding:16px;font-size:18px}a:focus-visible{outline:3px solid #fff;outline-offset:3px}</style></head>
<body><main>${ICONA}<h1>Dama Ore è diventata Dama Work</h1><p>Nuova app, stesso PIN. Le tue ore si segnano da qui in avanti.</p><a href="${NUOVA}">Apri Dama Work</a><p>Poi aggiungila alla schermata Home e togli la vecchia icona.</p></main>
<script>if("serviceWorker"in navigator)navigator.serviceWorker.getRegistrations().then(function(l){l.forEach(function(r){r.unregister()})}).catch(function(){});if(window.caches)caches.keys().then(function(k){k.forEach(function(n){caches.delete(n)})}).catch(function(){})</script></body></html>`;
// i telefoni con la vecchia app installata prendono questo file, svuotano la memoria e si ricaricano
const SW = `self.addEventListener("install",()=>self.skipWaiting());self.addEventListener("activate",e=>e.waitUntil((async()=>{for(const k of await caches.keys())await caches.delete(k);await self.registration.unregister();for(const c of await self.clients.matchAll({type:"window"}))c.navigate(c.url).catch(()=>{})})()));`;
const testa = (tipo: string) => ({ "Content-Type": tipo, "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff", "Referrer-Policy": "no-referrer" });
// Dal vecchio indirizzo controlla solo lo stato pubblico del nuovo archivio.
// Non inoltrare cookie, credenziali o parametri della richiesta del telefono.
async function saluteWork() {
  let pronto = false;
  try {
    const r = await fetch(NUOVA + "health", { redirect: "error", cache: "no-store", signal: AbortSignal.timeout(6000) });
    if (r.status === 200 && r.headers.get("content-type")?.includes("application/json")) {
      const s = await r.json();
      pronto = s?.ok === true && s?.archivio === true && s?.cloud === true;
    }
  } catch {}
  return Response.json({ app: "Dama Work", ok: pronto, archivio: pronto, cloud: pronto }, {
    status: pronto ? 200 : 503, headers: testa("application/json; charset=utf-8"),
  });
}
Bun.serve({
  port: Number(Bun.env.PORT || 3000), hostname: "0.0.0.0",
  fetch(req) {
    const p = new URL(req.url).pathname;
    if (p === "/sw.js") return new Response(SW, { headers: testa("text/javascript; charset=utf-8") });
    if (p === "/icona.svg") return new Response(ICONA, { headers: testa("image/svg+xml") });
    if (p === "/health") return saluteWork();
    if (p.startsWith("/api/") || (req.method !== "GET" && req.method !== "HEAD")) return Response.json({ error: "Dama Ore è diventata Dama Work: " + NUOVA }, { status: 410 });
    return new Response(PAGINA, { headers: testa("text/html; charset=utf-8") });
  },
});
console.log("Vecchio indirizzo: rimanda a Dama Work");
