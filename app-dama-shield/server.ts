/* Dama Shield: la protezione di Dama Group. Controlla link, messaggi, numeri e IBAN; raccoglie segnalazioni e anomalie
   da tutte le app Dama; tiene d'occhio che le app siano accese. Chiunque può fare un controllo; le segnalazioni le vede chi gestisce. */
import { join } from "node:path";
import { existsSync, readFileSync } from "node:fs";
import { createHash, timingSafeEqual } from "node:crypto";
import { base, id, riga, testo, sbaglio } from "./base.ts";
import { analizza, analizzaLink, DAMA } from "./public/js/motore.js";

const VERSIONE = "1.2.0";
const DATI = process.env.DATA_DIR || "/data";
if (!process.env.DATA_DIR && !existsSync("/data") && process.env.NODE_ENV === "production") { console.error("Manca il volume /data: senza, i dati sparirebbero. Il server non parte."); process.exit(1); }
const CENTRALE = process.env.CENTRALE_KEY || "";
const SHIELD_KEY = process.env.SHIELD_KEY || ""; // per le app che mandano anomalie dal loro server
const GIORNO = 86_400_000;
const hash = (s: string) => createHash("sha256").update("dama-shield:" + s).digest("hex").slice(0, 20);
const chiaveOk = (req: Request) => { const k = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, ""); if (k.length < 20) return false; const h = (x: string) => createHash("sha256").update(x).digest(); return [CENTRALE, SHIELD_KEY].some((v) => v.length >= 20 && timingSafeEqual(h(k), h(v))); };

const B = base({
  app: "shield", nome: "Dama Shield", versione: VERSIONE, dataDir: DATI, pubblico: join(import.meta.dir, "public"), cookie: "ds_s", maxProfili: 20,
  csp: "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self' https://api.pwnedpasswords.com; media-src 'self' blob:; worker-src 'self'; manifest-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'; object-src 'none'; upgrade-insecure-requests",
  permessi: "camera=(self), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()",
  attivazioneHash: process.env.ATTIVAZIONE_HASH, email: process.env.RESET_EMAIL, centraleKey: CENTRALE, vapidMail: "mailto:sicurezza@damagroup.app",
  numeri: () => ({ segnalazioniNuove: B.uno("SELECT COUNT(*) AS n FROM segnalazioni WHERE stato='nuova'").n, anomalie24h: B.uno("SELECT COUNT(*) AS n FROM anomalie WHERE quando>?", Date.now() - GIORNO).n, controlliOggi: B.uno("SELECT COALESCE(SUM(n),0) AS n FROM controlli WHERE giorno=?", oggi()).n }),
  sigla: "shield", gruppoChiave: process.env.GRUPPO_KEY, gruppoHash: process.env.GRUPPO_HASH,
  bella: () => {
    const n = (q: string, ...v: any[]) => Number(uno<{ n: number }>(q, ...v)?.n || 0);
    return {
      fa: [["Controlli fatti", n("SELECT COALESCE(SUM(n),0) AS n FROM controlli")], ["Truffe riconosciute", n("SELECT COALESCE(SUM(n),0) AS n FROM controlli WHERE livello='pericolo'")]],
      oggi: [["Controlli di oggi", n("SELECT COALESCE(SUM(n),0) AS n FROM controlli WHERE giorno=?", oggi())]],
      fare: [["Segnalazioni da vedere", n("SELECT COUNT(*) AS n FROM segnalazioni WHERE stato='nuova'"), "/#gestione"]],
    };
  },
  tolto: (uid) => { fai("DELETE FROM sicurezza WHERE uid=?", uid); fai("UPDATE segnalazioni SET uid='', contatto='' WHERE uid=?", uid); },
  anomalia: (tipo, dettagli, livello) => salvaAnomalia({ app: "Dama Shield", tipo, dettagli, livello, origine: "server" }),
});
const { db, uno, tutti, fai, json } = B;
for (const q of [
  "controlli(giorno TEXT NOT NULL, tipo TEXT NOT NULL, livello TEXT NOT NULL, n INTEGER NOT NULL, PRIMARY KEY(giorno, tipo, livello))",
  "pericolosi(host TEXT PRIMARY KEY, n INTEGER NOT NULL, primo INTEGER NOT NULL, ultimo INTEGER NOT NULL, motivo TEXT NOT NULL DEFAULT '')",
  "segnalazioni(id TEXT PRIMARY KEY, quando INTEGER NOT NULL, uid TEXT NOT NULL DEFAULT '', tipo TEXT NOT NULL, testo TEXT NOT NULL, link TEXT NOT NULL DEFAULT '', app TEXT NOT NULL DEFAULT '', contatto TEXT NOT NULL DEFAULT '', livello TEXT NOT NULL DEFAULT '', stato TEXT NOT NULL DEFAULT 'nuova', nota TEXT NOT NULL DEFAULT '', ip TEXT NOT NULL DEFAULT '')",
  "anomalie(id TEXT PRIMARY KEY, quando INTEGER NOT NULL, app TEXT NOT NULL, tipo TEXT NOT NULL, dettagli TEXT NOT NULL, livello TEXT NOT NULL, origine TEXT NOT NULL, ip TEXT NOT NULL DEFAULT '', vista INTEGER NOT NULL DEFAULT 0)",
  "sicurezza(uid TEXT PRIMARY KEY, dati TEXT NOT NULL, agg INTEGER NOT NULL)",
]) db.exec("CREATE TABLE IF NOT EXISTS " + q);
db.exec("CREATE INDEX IF NOT EXISTS anomalie_q ON anomalie(quando)"); db.exec("CREATE INDEX IF NOT EXISTS segn_q ON segnalazioni(quando)");
function oggi() { return new Date().toISOString().slice(0, 10); }

const TIPI_SEGN = ["sms", "whatsapp", "email", "telefonata", "sito", "social", "app-dama", "virus", "altro"];
const LIVELLI = ["info", "attenzione", "pericolo"];
let ultimaAnomaliaAvviso = 0;
function salvaAnomalia(a: { app: string; tipo: string; dettagli: string; livello?: string; origine: string; ip?: string }) {
  const livello = LIVELLI.includes(a.livello || "") ? a.livello! : "attenzione";
  fai("INSERT INTO anomalie(id,quando,app,tipo,dettagli,livello,origine,ip) VALUES(?,?,?,?,?,?,?,?)", id(9), Date.now(), riga(a.app, 40) || "?", riga(a.tipo, 60) || "?", riga(a.dettagli, 400), livello, a.origine, a.ip || "");
  fai("DELETE FROM anomalie WHERE quando<?", Date.now() - 120 * GIORNO);
  if (livello === "pericolo" && Date.now() - ultimaAnomaliaAvviso > 10 * 60_000) { ultimaAnomaliaAvviso = Date.now(); B.avvisaCapi("Anomalia in " + riga(a.app, 40), riga(a.dettagli, 160) || riga(a.tipo, 60), "#gestione"); }
}
function conta(tipo: string, livello: string) { fai("INSERT INTO controlli(giorno,tipo,livello,n) VALUES(?,?,?,1) ON CONFLICT(giorno,tipo,livello) DO UPDATE SET n=n+1", oggi(), tipo, livello); }
function ricorda(r: any) { if (r?.tipo === "link" && r.livello === "pericolo" && r.host && !r.dama) fai("INSERT INTO pericolosi(host,n,primo,ultimo,motivo) VALUES(?,1,?,?,?) ON CONFLICT(host) DO UPDATE SET n=n+1, ultimo=excluded.ultimo", r.host.slice(0, 200), Date.now(), Date.now(), riga(r.motivi?.[0]?.testo, 160)); }
/** quello che torna a chi chiede: niente di quello che ha scritto oltre al necessario */
function risultato(r: any): any {
  const base = { tipo: r.tipo, livello: r.livello, punteggio: r.punteggio, motivi: (r.motivi || []).filter((m: any) => m.testo).slice(0, 8).map((m: any) => m.testo), consigli: (r.consigli || []).slice(0, 6), ufficiale: r.ufficiale || "", dama: r.dama || "", imita: r.imita || "", host: r.host || "", schema: r.schema || null, codice: !!r.codice };
  if (r.tipo === "link" && r.host) { const p = uno<{ n: number }>("SELECT n FROM pericolosi WHERE host=?", r.host); if (p && p.n >= 3 && r.livello !== "pericolo") { base.motivi.unshift(`Altre ${p.n} persone hanno controllato questo sito e aveva segnali di pericolo.`); } }
  if (r.trovati) base["trovati"] = { link: r.trovati.link.map(risultato), numeri: r.trovati.numeri.map((n: any) => ({ ...risultato(n), numero: n.numero })), iban: r.trovati.iban.map((i: any) => ({ ...risultato(i), paese: i.paese || "" })) };
  if (r.tipo === "numero") base["numero"] = r.numero; if (r.tipo === "iban") base["paese"] = r.paese || ""; if (r.tipo === "mittente") base["indirizzo"] = r.indirizzo || "";
  return base;
}

/* ---------------- le app Dama sono accese? ---------------- */
const statoApp = new Map<string, { nome: string; host: string; ok: boolean; ms: number; versione: string; visto: number; da: number }>();
async function controllaApp() {
  for (const [host, nome] of Object.entries(DAMA)) {
    if (host.startsWith("dama-shield")) continue; const t0 = Date.now(); let ok = false, versione = "";
    try { const r = await fetch(`https://${host}/health`, { signal: AbortSignal.timeout(8000), headers: { "User-Agent": "DamaShield/1 (controllo app)" } }); ok = r.ok; } catch {}
    if (ok) try { const v = await fetch(`https://${host}/version.json`, { signal: AbortSignal.timeout(5000) }); if (v.ok) { const j: any = await v.json().catch(() => ({})); versione = riga(j.versione || j.version || "", 20); } } catch {}
    const prima = statoApp.get(host); const ora = { nome, host, ok, ms: Date.now() - t0, versione: versione || prima?.versione || "", visto: Date.now(), da: prima && prima.ok === ok ? prima.da : Date.now() };
    statoApp.set(host, ora);
    if (prima && prima.ok && !ok) salvaAnomalia({ app: nome, tipo: "app-spenta", dettagli: `${nome} non risponde`, livello: "pericolo", origine: "controllo" });
    if (prima && !prima.ok && ok) salvaAnomalia({ app: nome, tipo: "app-tornata", dettagli: `${nome} risponde di nuovo`, livello: "info", origine: "controllo" });
  }
}
setTimeout(controllaApp, 5000); setInterval(controllaApp, 5 * 60_000);
const elencoApp = () => Object.entries(DAMA).map(([host, nome]) => host.startsWith("dama-shield") ? { nome, host, ok: true, ms: 0, versione: VERSIONE, visto: Date.now(), da: avvio } : statoApp.get(host) || { nome, host, ok: null, ms: 0, versione: "", visto: 0, da: 0 });
const avvio = Date.now();

/* ---------------- risposte pubbliche, anche da altre app (CORS) ---------------- */
const APERTO = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "GET, POST, OPTIONS", "Access-Control-Allow-Headers": "Content-Type, Authorization", "Access-Control-Max-Age": "86400", "Cross-Origin-Resource-Policy": "cross-origin" };
const aperto = (o: unknown, s = 200) => json(o, s, APERTO);
const PUBBLICHE = new Set(["/api/shield/link", "/api/shield/controlla", "/api/shield/segnala", "/api/shield/anomalia"]);
const SCRIPT = () => readFileSync(join(import.meta.dir, "public/shield.js"), "utf8").replace("__SHIELD__", process.env.SHIELD_URL || "https://dama-shield.up.railway.app");

async function shield(req: Request, via: string, ip: string): Promise<Response | null> {
  const m = req.method;
  if (via === "/shield.js" && m === "GET") return new Response(SCRIPT(), { headers: { ...B.SICURE, ...APERTO, "Content-Type": "text/javascript; charset=utf-8", "Cache-Control": "public, max-age=3600" } });
  if (PUBBLICHE.has(via) && m === "OPTIONS") return new Response(null, { status: 204, headers: APERTO });
  if (via === "/api/shield/link" && m === "GET") {
    const u = new URL(req.url).searchParams.get("u") || ""; if (!u || u.length > 2000) return aperto({ errore: "Manca il link" }, 400);
    const r = analizzaLink(u); conta("link", r.livello); ricorda(r); return aperto(risultato(r));
  }
  if (via === "/api/shield/controlla" && m === "POST") {
    const b = await B.corpo(req, 12_000); const t = testo(b.testo, 6000); if (!t) return aperto({ errore: "Incolla un link, un messaggio o un numero" }, 400);
    const r: any = analizza(t); conta(r.tipo, r.livello); ricorda(r); for (const l of r.trovati?.link || []) ricorda(l);
    return aperto(risultato(r));
  }
  if (via === "/api/shield/segnala" && m === "POST") {
    const b = await B.corpo(req, 16_000), tipo = TIPI_SEGN.includes(b.tipo) ? b.tipo : "altro", t = testo(b.testo, 3000), link = riga(b.link, 500);
    if (t.length < 4 && !link) return aperto({ errore: "Scrivi che cosa è successo" }, 400);
    const c = B.chi(req), livello = (analizza(t + " " + link) as any).livello;
    const n = uno<{ n: number }>("SELECT COUNT(*) AS n FROM segnalazioni WHERE ip=? AND quando>?", hash(ip), Date.now() - 3_600_000)!.n; if (n >= 10) return aperto({ errore: "Hai mandato tante segnalazioni: riprova tra un’ora" }, 429);
    const sid = id(8); fai("INSERT INTO segnalazioni(id,quando,uid,tipo,testo,link,app,contatto,livello,ip) VALUES(?,?,?,?,?,?,?,?,?,?)", sid, Date.now(), c?.id || "", tipo, t, link, riga(b.app, 40), riga(b.contatto, 80), livello, hash(ip));
    B.avvisaCapi("Nuova segnalazione", `${tipo === "app-dama" ? "Problema in " + (riga(b.app, 40) || "un’app Dama") : "Possibile truffa (" + tipo + ")"}: ${riga(t || link, 120)}`, "#gestione");
    return aperto({ ok: true, id: sid, livello });
  }
  if (via === "/api/shield/anomalia" && m === "POST") {
    const fidato = chiaveOk(req), b = await B.corpo(req, 8000);
    if (!fidato) { const n = uno<{ n: number }>("SELECT COUNT(*) AS n FROM anomalie WHERE ip=? AND quando>?", hash(ip), Date.now() - 600_000)!.n; if (n >= 30) return aperto({ ok: false }, 429); }
    salvaAnomalia({ app: riga(b.app, 40) || "?", tipo: riga(b.tipo, 60), dettagli: riga(b.dettagli, 400), livello: fidato ? b.livello : b.livello === "pericolo" ? "attenzione" : b.livello, origine: fidato ? "server" : "pagina", ip: hash(ip) });
    return aperto({ ok: true });
  }
  /* per la scansione del telefono: quali app ufficiali rispondono (solo nome, indirizzo e sì/no) */
  if (via === "/api/shield/stato" && m === "GET") return json({ versione: VERSIONE, app: elencoApp().map((a) => ({ nome: a.nome, host: a.host, ok: a.ok })) }, 200, { "Cache-Control": "no-store" });
  /* per Dama Group e la Centrale: solo numeri e titoli, con la chiave comune */
  if (via === "/api/shield/riepilogo" && m === "GET") {
    const c = B.chi(req); if (!chiaveOk(req) && c?.ruolo !== "capo") return json({ errore: "Non trovato" }, 404);
    return json(riepilogo());
  }
  if (!via.startsWith("/api/shield/")) return null;
  const c = B.chi(req); if (!c) return json({ errore: "Entra per continuare" }, 401);
  if (via === "/api/shield/sicurezza") {
    if (m === "GET") { const r = uno<{ dati: string; agg: number }>("SELECT dati, agg FROM sicurezza WHERE uid=?", c.id); return json({ dati: r ? JSON.parse(r.dati) : {}, agg: r?.agg || 0 }); }
    if (m === "POST") { const b = await B.corpo(req, 4000), d: Record<string, boolean> = {}; for (const [k, v] of Object.entries(b.dati || {}).slice(0, 40)) if (/^[a-z0-9-]{2,30}$/.test(k)) d[k] = !!v; fai("INSERT INTO sicurezza(uid,dati,agg) VALUES(?,?,?) ON CONFLICT(uid) DO UPDATE SET dati=excluded.dati, agg=excluded.agg", c.id, JSON.stringify(d), Date.now()); return json({ ok: true }); }
  }
  if (via === "/api/shield/mie" && m === "GET") return json({ segnalazioni: tutti("SELECT id, quando, tipo, testo, link, app, livello, stato, nota FROM segnalazioni WHERE uid=? ORDER BY quando DESC LIMIT 50", c.id) });
  /* da qui solo chi gestisce */
  if (c.ruolo !== "capo") return json({ errore: "Questo lo può fare solo chi gestisce l’app" }, 403);
  if (via === "/api/shield/segnalazioni" && m === "GET") return json({ segnalazioni: tutti("SELECT id, quando, uid, tipo, testo, link, app, contatto, livello, stato, nota FROM segnalazioni ORDER BY (stato='nuova') DESC, quando DESC LIMIT 200").map((s: any) => ({ ...s, chi: s.uid ? B.utente(s.uid)?.nome || "" : "" })) });
  const ms = via.match(/^\/api\/shield\/segnalazioni\/([a-f0-9]{16})$/);
  if (ms && m === "POST") { const b = await B.corpo(req); const stato = ["nuova", "in-verifica", "risolta", "falsa"].includes(b.stato) ? b.stato : "in-verifica"; fai("UPDATE segnalazioni SET stato=?, nota=? WHERE id=?", stato, riga(b.nota, 300), ms[1]); const s = uno<{ uid: string }>("SELECT uid FROM segnalazioni WHERE id=?", ms[1]); if (s?.uid && s.uid !== c.id && ["risolta", "falsa"].includes(stato)) B.avvisa(s.uid, "La tua segnalazione", stato === "risolta" ? "L’abbiamo controllata e chiusa. Grazie!" : "L’abbiamo controllata: non era un pericolo.", "#segnala"); return json({ ok: true }); }
  if (via === "/api/shield/anomalie" && m === "GET") { const r = tutti("SELECT id, quando, app, tipo, dettagli, livello, origine, vista FROM anomalie ORDER BY quando DESC LIMIT 200"); fai("UPDATE anomalie SET vista=1 WHERE vista=0"); return json({ anomalie: r }); }
  if (via === "/api/shield/statistiche" && m === "GET") return json(statistiche());
  if (via === "/api/shield/app" && m === "GET") { if (new URL(req.url).searchParams.get("ora") === "1") await controllaApp(); return json({ app: elencoApp() }); }
  return null;
}
function statistiche() {
  const da = new Date(Date.now() - 29 * GIORNO).toISOString().slice(0, 10);
  return { giorni: tutti("SELECT giorno, tipo, livello, n FROM controlli WHERE giorno>=? ORDER BY giorno", da), pericolosi: tutti("SELECT host, n, ultimo, motivo FROM pericolosi ORDER BY n DESC, ultimo DESC LIMIT 25"), segnalazioni: tutti("SELECT stato, COUNT(*) AS n FROM segnalazioni GROUP BY stato"), anomalie: tutti("SELECT livello, COUNT(*) AS n FROM anomalie WHERE quando>? GROUP BY livello", Date.now() - 7 * GIORNO) };
}
function riepilogo() {
  const sett = Date.now() - 7 * GIORNO, somma = (da: string) => Object.fromEntries(tutti<{ livello: string; n: number }>("SELECT livello, SUM(n) AS n FROM controlli WHERE giorno>=? GROUP BY livello", da).map((r) => [r.livello, r.n]));
  return {
    app: "Dama Shield", versione: VERSIONE, proprietario: "Dama Group", aggiornato: Date.now(),
    segnalazioni: { nuove: uno("SELECT COUNT(*) AS n FROM segnalazioni WHERE stato='nuova'").n, settimana: uno("SELECT COUNT(*) AS n FROM segnalazioni WHERE quando>?", sett).n, ultime: tutti("SELECT quando, tipo, app, livello, stato, substr(testo,1,120) AS titolo FROM segnalazioni ORDER BY quando DESC LIMIT 10") },
    anomalie: { giorno: uno("SELECT COUNT(*) AS n FROM anomalie WHERE quando>?", Date.now() - GIORNO).n, settimana: uno("SELECT COUNT(*) AS n FROM anomalie WHERE quando>?", sett).n, pericolo: uno("SELECT COUNT(*) AS n FROM anomalie WHERE quando>? AND livello='pericolo'", sett).n, ultime: tutti("SELECT quando, app, tipo, livello, substr(dettagli,1,140) AS dettagli FROM anomalie ORDER BY quando DESC LIMIT 15") },
    controlli: { oggi: somma(oggi()), settimana: somma(new Date(sett).toISOString().slice(0, 10)) },
    app: elencoApp(),
  };
}

Bun.serve({
  port: Number(process.env.PORT || 3000), maxRequestBodySize: 1_000_000, idleTimeout: 30,
  async fetch(req, server) {
    const url = new URL(req.url), via = url.pathname, ip = B.ipDi(req, server);
    try {
      const pesante = via.startsWith("/api/");
      const f = B.freno(req, ip, pesante); if (f) return f;
      return (await shield(req, via, ip)) || (await B.comuni(req, via, ip)) || B.statico(req, via) || (via.startsWith("/api/") ? json({ errore: "Non trovato" }, 404) : B.statico(req, "/index.html")!);
    } catch (e) { return sbaglio(e, json, new URL(req.url).pathname); }
  },
  error(e) { console.error(e); return new Response("Errore", { status: 500 }); },
});
console.log(`Dama Shield ${VERSIONE} pronta · dati in ${DATI}${process.env.ATTIVAZIONE_HASH ? "" : " · manca ATTIVAZIONE_HASH: il primo profilo non si può creare"}`);
