/* La porta di DamaLog: Railway dà un solo indirizzo a ogni servizio, e DamaLog ne ha due (damalog… quello nuovo, desilog… quello di prima).
   Questo piccolo servizio tiene l'indirizzo nuovo e passa ogni richiesta, così com'è, alla stessa app dentro la rete privata di Railway:
   stessi profili, stessi dati, nessuno deve rientrare. Non legge e non conserva niente. */
const DOVE = (process.env.DOVE || "http://desilog.railway.internal:3000").replace(/\/+$/, "");
const FERMO = `<!doctype html><html lang="it"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>DamaLog</title><style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#060708;color:#f3f5f7;font:600 18px/1.5 system-ui,sans-serif;text-align:center;padding:24px;box-sizing:border-box}</style><body><p>DamaLog si sta aggiornando.<br>Riprova tra un minuto.</p><script>setTimeout(()=>location.reload(),15000)</script></body></html>`;
const VIA = ["connection", "keep-alive", "transfer-encoding", "upgrade", "te", "trailer", "proxy-authorization", "proxy-connection"];
const servi = (hostname: string) => Bun.serve({
  port: Number(process.env.PORT || 3000), hostname, maxRequestBodySize: 8_000_000, idleTimeout: 120,
  async fetch(req) {
    const u = new URL(req.url), h = new Headers(req.headers);
    if (u.pathname === "/porta") return new Response("ok");
    for (const k of VIA) h.delete(k);
    h.set("host", req.headers.get("host") || u.host);
    const corpo = req.method === "GET" || req.method === "HEAD" ? undefined : await req.arrayBuffer();
    try {
      const r = await fetch(DOVE + u.pathname + u.search, { method: req.method, headers: h, body: corpo, redirect: "manual", decompress: false, signal: AbortSignal.timeout(60_000) } as any), e = new Headers(r.headers);
      for (const k of VIA) e.delete(k);
      return new Response(r.body, { status: r.status, headers: e });
    } catch (e: any) {
      console.error("app non raggiungibile:", String(e?.message || e).slice(0, 120));
      return u.pathname.startsWith("/api/") ? Response.json({ errore: "DamaLog si sta aggiornando: riprova tra un minuto" }, { status: 503, headers: { "Retry-After": "20" } }) : new Response(FERMO, { status: 503, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "Retry-After": "20" } });
    }
  },
  error() { return new Response("Errore", { status: 500 }); },
});
try { servi("::"); } catch { servi("0.0.0.0"); }
console.log("Porta di DamaLog aperta");
