// Stelvio · Centrale delle app: controlla da qui tutte le app Dama. La vede e la usa solo chi gestisce Stelvio.
import { timingSafeEqual, createHash } from "node:crypto";
import { hostOk } from "./insieme.mjs";
type App = { id: string; nome: string; url: string; icona: string; mia?: boolean; aggiunta?: boolean; solo?: boolean; saluteDiretta?: boolean }; // solo: finché non ha /api/centrale si vede se è online, niente copia e riavvio da qui
type Esito = { ok: boolean; ms: number; ts: number; errore?: string; info?: any };
export const DAMA: App[] = [
  { id: "stelvio", nome: "Stelvio", url: "https://stelvio-production.up.railway.app", icona: "🦉", mia: true },
  { id: "home", nome: "Dama Home", url: "https://dama-home.up.railway.app", icona: "🏠", mia: true },
  { id: "alfanauti", nome: "Alfanauti Club", url: "https://alfanauti-club.up.railway.app", icona: "🏁", mia: true },
  { id: "zampa", nome: "Dama Zampa", url: "https://app-production-4073aa21.up.railway.app", icona: "🐾", mia: true },
  { id: "ore", nome: "Dama Work", url: "https://dama-work-production.up.railway.app", icona: "🦺", mia: true, solo: true, saluteDiretta: true },
  { id: "gruppo", nome: "Dama Group", url: "https://dama-group.up.railway.app", icona: "🏢", mia: true, solo: true },
  { id: "seatrade", nome: "Dama Sea Trade", url: "https://dama-sea-trade.up.railway.app", icona: "🐟", mia: true, solo: true },
  { id: "shield", nome: "Dama Shield", url: "https://dama-shield.up.railway.app", icona: "🛡️", mia: true, solo: true },
  { id: "desilog", nome: "DamaLog", url: "https://damalog.up.railway.app", icona: "🚚", mia: true, solo: true },
];
const MIN = 60_000, ORA = 3600_000, GIORNO = 24 * ORA, GIU = 3; // tre controlli andati male di fila prima di dare l'allarme: così un aggiornamento non fa scattare nulla
/** Cartellino di un'app per la Centrale: solo numeri, mai dati personali. POST: copia o riavvio. */
export async function cartellino(req: Request, chiave: string | undefined, dati: () => any, copia: () => any) {
  const j = (o: any, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "Content-Type": "application/json", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" } });
  const h = (s: string) => createHash("sha256").update(s).digest(), k = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  if (!chiave || chiave.length < 20 || !timingSafeEqual(h(k), h(chiave))) return j({ errore: "Non trovato" }, 404);
  if (req.method === "POST") {
    const b: any = await req.json().catch(() => ({}));
    if (b.azione === "copia") { try { const r = await copia(); return j({ ok: true, copia: r || null }); } catch (e: any) { return j({ ok: false, errore: String(e?.message || e).slice(0, 160) }, 500); } }
    if (b.azione === "riavvia") { console.log("Riavvio chiesto dalla Centrale delle app"); setTimeout(() => process.exit(1), 600); return j({ ok: true }); }
    return j({ errore: "Azione sconosciuta" }, 400);
  }
  try { return j({ ok: true, ...(await dati()) }); } catch (e: any) { return j({ ok: false, errore: String(e?.message || e).slice(0, 160) }); }
}
const privato = (u: URL) => u.protocol !== "https:" || !!u.port || !!u.username || !/\.[a-z]{2,}$/i.test(u.hostname) || /(\.internal|\.local|\.lan|\.home|localhost)$/i.test(u.hostname);
export function centrale(o: { db: any; leggi: (k: string, d: any) => any; scrivi: (k: string, v: any) => void; chiave?: string; avvisa: (t: string, x: string) => void; mio: () => any; miaCopia: () => any; prova?: App[]; dopo?: () => any; riavviata?: (id: string) => void }) {
  const { db } = o;
  db.exec(`CREATE TABLE IF NOT EXISTS centrale(app TEXT, ora INTEGER, n INTEGER, ok INTEGER, ms INTEGER, PRIMARY KEY(app,ora));
  CREATE TABLE IF NOT EXISTS centrale_fatti(id INTEGER PRIMARY KEY AUTOINCREMENT, ts INTEGER, app TEXT, cosa TEXT);`);
  const app = (): App[] => [...(o.prova || DAMA), ...(o.leggi("centrale_app", []) as App[]).map((a) => ({ ...a, aggiunta: true }))];
  const ora = new Map<string, Esito>(), male = new Map<string, number>(), giu: Record<string, number> = o.leggi("centrale_giu", {}), frena = new Map<string, number>();
  const segna = (a: string, cosa: string) => { db.query("INSERT INTO centrale_fatti(ts,app,cosa) VALUES(?,?,?)").run(Date.now(), a, cosa); db.query("DELETE FROM centrale_fatti WHERE ts<?").run(Date.now() - 60 * GIORNO); };
  const auth = { Authorization: "Bearer " + (o.chiave || ""), "User-Agent": "Stelvio-Centrale" };
  async function guarda(a: App): Promise<Esito> {
    const t = performance.now(), fine = (x: Partial<Esito>) => ({ ok: false, ms: Math.round(performance.now() - t), ts: Date.now(), ...x }) as Esito;
    if (a.id === "stelvio") { try { return fine({ ok: true, info: { ok: true, ...o.mio() } }); } catch (e: any) { return fine({ errore: String(e?.message || e) }); } }
    const leggi = async (via: string, h: any = {}) => { const r = await fetch(a.url + via, { headers: h, redirect: "manual", signal: AbortSignal.timeout(12000) }); return { s: r.status, t: (await r.text()).slice(0, 60000) }; };
    try {
      if (a.aggiunta) { const r = await leggi("/"); return fine({ ok: r.s < 400, errore: r.s < 400 ? undefined : `Risponde con l'errore ${r.s}`, info: null }); }
      // Work espone solo /health. Non inviare la chiave né generare un 404 a ogni controllo.
      if (!a.saluteDiretta) {
        const c = await leggi("/api/centrale", auth); let j: any = null; try { j = JSON.parse(c.t); } catch {}
        if (c.s === 200 && j) return fine({ ok: j.ok !== false, errore: j.errore, info: j });
      }
      const h = await leggi("/health"); let g: any = null; try { g = JSON.parse(h.t); } catch {}
      if (a.saluteDiretta && (h.s !== 200 || g?.ok !== true || g?.archivio !== true || g?.cloud === false)) {
        const errore = g?.archivio === false || g?.cloud === false ? "Archivio non raggiungibile" : h.s === 200 ? "Stato dell'archivio non verificabile" : `Risponde con l'errore ${h.s}`;
        return fine({ errore });
      }
      return fine({ ok: h.s === 200 && g?.ok !== false, errore: h.s === 200 ? undefined : `Risponde con l'errore ${h.s}`, info: g ? { versione: g.release || g.versione || g.v, avviato: g.avviato, ...Object.fromEntries(["indirizzo", "archivio", "errori24h", "ultimaCopia", "copie", "salute", "strade"].filter((k) => g[k] != null).map((k) => [k, g[k]])) } : null });
    } catch (e: any) { return fine({ errore: /timeout|timed/i.test(String(e)) ? "Non risponde entro 12 secondi" : "Non si riesce a raggiungerla" }); }
  }
  let corso: Promise<void> | null = null;
  function giro() { return (corso ||= (async () => { await Promise.all(app().map(async (a) => {
    const e = await guarda(a), h = Math.floor(Date.now() / ORA); ora.set(a.id, e);
    db.query("INSERT INTO centrale(app,ora,n,ok,ms) VALUES(?,?,1,?,?) ON CONFLICT(app,ora) DO UPDATE SET n=n+1, ok=ok+excluded.ok, ms=ms+excluded.ms").run(a.id, h, e.ok ? 1 : 0, e.ok ? e.ms : 0);
    if (e.ok) { male.delete(a.id); if (giu[a.id]) { const m = Math.max(1, Math.round((Date.now() - giu[a.id]) / MIN)); delete giu[a.id]; o.scrivi("centrale_giu", giu); segna(a.id, `Di nuovo online dopo ${m} ${m === 1 ? "minuto" : "minuti"}`); o.avvisa(`✅ ${a.nome} è di nuovo online`, `È stata ferma ${m} ${m === 1 ? "minuto" : "minuti"}.`); } }
    else { const n = (male.get(a.id) || 0) + 1; male.set(a.id, n); if (n === GIU && !giu[a.id]) { giu[a.id] = Date.now() - GIU * MIN; o.scrivi("centrale_giu", giu); segna(a.id, `Non risponde: ${e.errore || "errore"}`); o.avvisa(`🔴 ${a.nome} non risponde`, `${e.errore || "C'è un errore"}. Apri la Centrale delle app per i dettagli.`); } }
  })); })().finally(() => { corso = null; })); }
  const vista = () => { const o24 = Math.floor((Date.now() - 24 * ORA) / ORA), s7 = Math.floor((Date.now() - 7 * GIORNO) / ORA);
    return { ts: Math.max(0, ...[...ora.values()].map((e) => e.ts)), chiave: !!o.chiave, app: app().map((a) => { const e = ora.get(a.id), q = (d: number) => db.query("SELECT SUM(n) n, SUM(ok) ok, SUM(ms) ms FROM centrale WHERE app=? AND ora>?").get(a.id, d) as any, g = q(o24), s = q(s7);
      const casa = hostOk(e?.info?.indirizzo); // se quell'app ha un dominio nuovo, «Apri» porta lì
      return { ...a, ...(casa && !a.aggiunta && { url: "https://" + casa }), solo: !!a.solo && !e?.info?.fa, controllata: !!e, persi24: g?.n ? g.n - g.ok : 0, ok: !!e?.ok, incerta: !!e && !e.ok && !giu[a.id], giuDa: giu[a.id] || 0, ms: e?.ms || 0, errore: e?.errore || "", info: e?.info || null, su24: g?.n ? Math.round((g.ok / g.n) * 1000) / 10 : null, su7: s?.n ? Math.round((s.ok / s.n) * 1000) / 10 : null, media: g?.ok ? Math.round(g.ms / g.ok) : null,
        ore: Array.from({ length: 24 }, (_, i) => o24 + 1 + i).map((h) => { const r = db.query("SELECT n,ok FROM centrale WHERE app=? AND ora=?").get(a.id, h) as any; return r ? Math.round((r.ok / r.n) * 100) : null; }) }; }),
      fatti: db.query("SELECT ts,app,cosa FROM centrale_fatti ORDER BY id DESC LIMIT 20").all() }; };
  async function fai(b: any) {
    const a = app().find((x) => x.id === b.id), no = (m: string) => { throw new Error(m); };
    if (b.azione === "controlla") { await giro(); return vista(); }
    if (b.azione === "aggiungi") { const l = o.leggi("centrale_app", []) as App[]; if (l.length >= 15) no("Hai già 15 app aggiunte."); let u: URL; try { u = new URL(/^https?:/i.test(b.url) ? b.url : "https://" + b.url); } catch { return no("L'indirizzo non è valido."); } if (privato(u!)) no("Serve un indirizzo pubblico che inizia con https."); const nome = String(b.nome || "").trim().slice(0, 40); if (!nome) no("Scrivi il nome."); l.push({ id: "x" + crypto.randomUUID().slice(0, 8), nome, url: u!.origin, icona: "🌐" }); o.scrivi("centrale_app", l); await giro(); return vista(); }
    if (!a) no("App non trovata.");
    if (b.azione === "togli") { if (!a!.aggiunta) no("Questa app non si può togliere."); o.scrivi("centrale_app", (o.leggi("centrale_app", []) as App[]).filter((x) => x.id !== a!.id)); db.query("DELETE FROM centrale WHERE app=?").run(a!.id); ora.delete(a!.id); delete giu[a!.id]; o.scrivi("centrale_giu", giu); return vista(); }
    if (b.azione === "copia" || b.azione === "riavvia") {
      if (a!.aggiunta || (a!.solo && !ora.get(a!.id)?.info?.fa)) no("Per questa app puoi solo vedere se è online.");
      if (b.azione === "riavvia") { if ((frena.get(a!.id) || 0) > Date.now() - 10 * MIN) no("L'hai riavviata da poco: aspetta dieci minuti."); frena.set(a!.id, Date.now()); o.riavviata?.(a!.id); }
      if (a!.id === "stelvio") { if (b.azione === "copia") await o.miaCopia(); else setTimeout(() => process.exit(1), 800); }
      else { const r = await fetch(a!.url + "/api/centrale", { method: "POST", headers: { ...auth, "Content-Type": "application/json" }, body: JSON.stringify({ azione: b.azione }), signal: AbortSignal.timeout(60000) }).catch(() => null), j: any = await r?.json().catch(() => null); if (!r?.ok) { frena.delete(a!.id); no(j?.errore && r!.status !== 404 ? j.errore : "L'app non ha risposto alla richiesta."); } }
      segna(a!.id, b.azione === "copia" ? "Copia di sicurezza fatta da te" : "Riavviata da te"); if (b.azione === "copia") ora.set(a!.id, await guarda(a!)); return vista();
    }
    return no("Azione sconosciuta.");
  }
  const passo = () => giro().then(() => o.dopo?.()).catch((e) => console.error("Centrale", e));
  return { giro, vista, fai, avvia() { setTimeout(passo, 5000); setInterval(passo, MIN); } };
}
