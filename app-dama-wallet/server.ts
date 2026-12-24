/* Dama Wallet: spese, entrate, carte e conti, budget, scadenze e obiettivi. Di Dama Group.
   Ogni cosa è un «documento» con un numero di sequenza: il telefono chiede solo quello che è cambiato.
   Visibilità: «famiglia» (tutti i profili) o «io» (solo chi l'ha creato). Delle carte si salvano solo le ultime 4 cifre. */
import { join } from "node:path";
import { existsSync } from "node:fs";
import { base, riga, sbaglio } from "./base.ts";
import { contieneCarta } from "./public/js/motore.js";

const VERSIONE = "1.0.0";
const DATI = process.env.DATA_DIR || "/data";
if (!process.env.DATA_DIR && !existsSync("/data") && process.env.NODE_ENV === "production") { console.error("Manca il volume /data: senza, i dati sparirebbero. Il server non parte."); process.exit(1); }
const SHIELD = process.env.SHIELD_URL || "https://dama-shield.up.railway.app";
const CHIAVE_SHIELD = process.env.SHIELD_KEY || process.env.CENTRALE_KEY || "";
const GIORNO = 86_400_000;

const B = base({
  app: "wallet", nome: "Dama Wallet", versione: VERSIONE, dataDir: DATI, pubblico: join(import.meta.dir, "public"), cookie: "dw_s", maxProfili: 20,
  csp: `default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self' ${SHIELD}; worker-src 'self'; manifest-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'; object-src 'none'; upgrade-insecure-requests`,
  permessi: "camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()",
  attivazioneHash: process.env.ATTIVAZIONE_HASH, email: process.env.RESET_EMAIL, centraleKey: process.env.CENTRALE_KEY, vapidMail: "mailto:wallet@damagroup.app",
  numeri: () => Object.fromEntries(B.tutti<{ tipo: string; n: number }>("SELECT tipo, COUNT(*) AS n FROM doc WHERE via=0 GROUP BY tipo").map((r) => ["doc_" + r.tipo, r.n])),
  anomalia: (tipo, dettagli, livello) => { if (!CHIAVE_SHIELD) return; fetch(SHIELD + "/api/shield/anomalia", { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + CHIAVE_SHIELD }, body: JSON.stringify({ app: "Dama Wallet", tipo, dettagli, livello }), signal: AbortSignal.timeout(6000) }).catch(() => {}); },
});
const { db, uno, tutti, fai, json } = B;
db.exec("CREATE TABLE IF NOT EXISTS doc(id TEXT PRIMARY KEY, tipo TEXT NOT NULL, autore TEXT NOT NULL, vis TEXT NOT NULL, dati TEXT NOT NULL, agg INTEGER NOT NULL, seq INTEGER NOT NULL, via INTEGER NOT NULL DEFAULT 0)");
db.exec("CREATE INDEX IF NOT EXISTS doc_seq ON doc(seq)"); db.exec("CREATE INDEX IF NOT EXISTS doc_tipo ON doc(tipo, via)");
db.exec("CREATE TABLE IF NOT EXISTS promemoria(k TEXT PRIMARY KEY, quando INTEGER NOT NULL)");
let SEQ = uno<{ s: number }>("SELECT COALESCE(MAX(seq),0) AS s FROM doc")!.s;

/* ---------------- controlli sui dati ---------------- */
const TIPI = ["conto", "movimento", "categoria", "budget", "ricorrente", "obiettivo"];
const hex = (x: any, d = "") => (typeof x === "string" && /^#[0-9a-f]{6}$/i.test(x) ? x.toLowerCase() : d);
const giorno = (x: any) => (typeof x === "string" && /^\d{4}-\d{2}-\d{2}$/.test(x) && !isNaN(Date.parse(x)) ? x : "");
const cent = (x: any, max = 1e9) => { const n = Math.round(Number(x)); return Number.isFinite(n) && n >= 0 && n <= max ? n : -1; };
const scelta = <T extends string>(x: any, l: readonly T[], d: T): T => (l.includes(x) ? x : d);
const idOk = (x: any) => typeof x === "string" && /^[a-z0-9-]{3,40}$/.test(x);
const emoji = (x: any) => [...String(x ?? "")].slice(0, 2).join("").replace(/[<>&"']/g, "");
function pulisci(tipo: string, d: any): any {
  if (!d || typeof d !== "object") throw new Error("Dati mancanti");
  const testi = JSON.stringify(d); if (contieneCarta(testi)) throw new Error("Non salvare il numero intero della carta: bastano le ultime 4 cifre.");
  if (/\bcvv\b|\bcvc\b|codice di sicurezza/i.test(Object.keys(d).join(" "))) throw new Error("Il codice di sicurezza della carta non si salva mai.");
  switch (tipo) {
    case "conto": {
      const tipo2 = scelta(d.tipo, ["debito", "credito", "prepagata", "conto", "contanti", "paypal", "satispay", "buoni", "altro"] as const, "conto");
      const sc = typeof d.scadenza === "string" && /^(0[1-9]|1[0-2])\/\d{2}$/.test(d.scadenza) ? d.scadenza : "";
      const u4 = typeof d.ultime4 === "string" && /^\d{4}$/.test(d.ultime4) ? d.ultime4 : "";
      return { nome: riga(d.nome, 40) || "Conto", tipo: tipo2, circuito: scelta(d.circuito, ["", "visa", "mastercard", "maestro", "amex", "pagobancomat", "altro"] as const, ""), ultime4: u4, scadenza: sc, banca: riga(d.banca, 40), colore: hex(d.colore, "#16a34a"), iniziale: Math.max(-1e9, Math.min(1e9, Math.round(Number(d.iniziale) || 0))), plafond: Math.max(0, cent(d.plafond)), nascosto: !!d.nascosto };
    }
    case "movimento": {
      const imp = cent(d.importo, 1e10); if (imp <= 0) throw new Error("Importo non valido"); const g = giorno(d.data); if (!g) throw new Error("Data non valida");
      return { tipo: scelta(d.tipo, ["uscita", "entrata", "giroconto"] as const, "uscita"), importo: imp, data: g, categoria: idOk(d.categoria) ? d.categoria : "", conto: idOk(d.conto) ? d.conto : "", verso: idOk(d.verso) ? d.verso : "", nota: riga(d.nota, 140), luogo: riga(d.luogo, 60), ricorrente: idOk(d.ricorrente) ? d.ricorrente : "" };
    }
    case "categoria": return { nome: riga(d.nome, 24) || "Categoria", emoji: emoji(d.emoji) || "•", colore: hex(d.colore, "#16a34a"), tipo: scelta(d.tipo, ["uscita", "entrata"] as const, "uscita"), ordine: Math.max(0, Math.min(999, Math.round(Number(d.ordine) || 0))) };
    case "budget": { const l = cent(d.limite); if (l <= 0) throw new Error("Limite non valido"); return { categoria: idOk(d.categoria) ? d.categoria : "", limite: l, mese: typeof d.mese === "string" && /^(\d{4}-\d{2}|\*)$/.test(d.mese) ? d.mese : "*" }; }
    case "ricorrente": { const imp = cent(d.importo, 1e10); if (imp <= 0) throw new Error("Importo non valido"); const g = giorno(d.prossima); if (!g) throw new Error("Data non valida"); return { nome: riga(d.nome, 40) || "Scadenza", importo: imp, tipo: scelta(d.tipo, ["uscita", "entrata"] as const, "uscita"), ogni: scelta(d.ogni, ["settimana", "mese", "bimestre", "trimestre", "semestre", "anno"] as const, "mese"), prossima: g, categoria: idOk(d.categoria) ? d.categoria : "", conto: idOk(d.conto) ? d.conto : "", avviso: Math.max(0, Math.min(30, Math.round(Number(d.avviso) || 0))), attivo: d.attivo !== false }; }
    case "obiettivo": { const t = cent(d.traguardo); if (t <= 0) throw new Error("Traguardo non valido"); return { nome: riga(d.nome, 40) || "Obiettivo", emoji: emoji(d.emoji) || "⭐", traguardo: t, messo: Math.max(0, cent(d.messo)), entro: giorno(d.entro), colore: hex(d.colore, "#f5b400") }; }
  }
  throw new Error("Tipo sconosciuto");
}
const visibili = (uid: string) => "(vis='famiglia' OR autore=?)";
const mese = (g: string) => g.slice(0, 7);
const euro = (c: number) => (c / 100).toLocaleString("it-IT", { style: "currency", currency: "EUR" });

/* ---------------- avvisi automatici: budget, spese insolite, scadenze, carte ---------------- */
function dopoMovimento(uid: string, d: any, vis: string) {
  if (d.tipo !== "uscita" || !d.categoria) return;
  const m = mese(d.data), bud = tutti<{ dati: string }>(`SELECT dati FROM doc WHERE tipo='budget' AND via=0 AND ${visibili(uid)}`, uid).map((r) => JSON.parse(r.dati)).find((b) => b.categoria === d.categoria && (b.mese === m || b.mese === "*"));
  const spesi = tutti<{ dati: string }>(`SELECT dati FROM doc WHERE tipo='movimento' AND via=0 AND ${visibili(uid)}`, uid).map((r) => JSON.parse(r.dati)).filter((x) => x.tipo === "uscita" && x.categoria === d.categoria && mese(x.data) === m).reduce((t, x) => t + x.importo, 0);
  const cat = uno<{ dati: string }>(`SELECT dati FROM doc WHERE id=? AND tipo='categoria'`, d.categoria); const nome = cat ? JSON.parse(cat.dati).nome : "questa categoria";
  if (bud) {
    const prima = spesi - d.importo, soglie = [[1, "Budget superato", `Hai speso ${euro(spesi)} per ${nome}: il budget del mese era ${euro(bud.limite)}.`], [0.8, "Budget quasi finito", `Per ${nome} hai già speso ${euro(spesi)} su ${euro(bud.limite)} (${Math.round((spesi / bud.limite) * 100)}%).`]] as const;
    for (const [s, t, x] of soglie) if (prima < bud.limite * s && spesi >= bud.limite * s) { const k = `bud:${d.categoria}:${m}:${s}`; if (!uno("SELECT 1 FROM promemoria WHERE k=?", k)) { fai("INSERT INTO promemoria(k,quando) VALUES(?,?)", k, Date.now()); for (const u of chiVede(uid, vis)) B.avvisa(u, t, x, "#budget"); } break; }
  }
  const storia = tutti<{ dati: string }>(`SELECT dati FROM doc WHERE tipo='movimento' AND via=0 AND autore=?`, uid).map((r) => JSON.parse(r.dati)).filter((x) => x.tipo === "uscita" && x.categoria === d.categoria && Date.parse(x.data) > Date.now() - 90 * GIORNO);
  if (storia.length >= 5) { const media = storia.reduce((t, x) => t + x.importo, 0) / storia.length; if (d.importo >= 20000 && d.importo > media * 4) B.avvisa(uid, "Spesa insolita", `${euro(d.importo)} per ${nome}: di solito spendi circa ${euro(Math.round(media))}. Se non sei stato tu, controlla subito la carta.`, "#movimenti"); }
}
const chiVede = (uid: string, vis: string) => (vis === "famiglia" ? tutti<{ id: string }>("SELECT id FROM utenti").map((r) => r.id) : [uid]);
function giro() {
  const oggi = new Date(); oggi.setHours(0, 0, 0, 0); const ora = oggi.getTime();
  for (const r of tutti<{ id: string; tipo: string; autore: string; vis: string; dati: string }>("SELECT id, tipo, autore, vis, dati FROM doc WHERE via=0 AND tipo IN ('ricorrente','conto')")) {
    const d = JSON.parse(r.dati);
    if (r.tipo === "ricorrente") {
      if (d.attivo === false) continue; const giorni = Math.round((Date.parse(d.prossima) - ora) / GIORNO);
      if (giorni >= 0 && giorni <= d.avviso) { const k = `ric:${r.id}:${d.prossima}`; if (!uno("SELECT 1 FROM promemoria WHERE k=?", k)) { fai("INSERT INTO promemoria(k,quando) VALUES(?,?)", k, Date.now()); for (const u of chiVede(r.autore, r.vis)) B.avvisa(u, giorni === 0 ? `Oggi: ${d.nome}` : `Tra ${giorni === 1 ? "un giorno" : giorni + " giorni"}: ${d.nome}`, `${d.tipo === "entrata" ? "Arriva" : "Da pagare"} ${euro(d.importo)}.`, "#scadenze"); } }
    } else if (d.scadenza) {
      const [mm, aa] = d.scadenza.split("/").map(Number), fine = new Date(2000 + aa, mm, 0).getTime(), giorni = Math.round((fine - ora) / GIORNO);
      if (giorni >= 0 && giorni <= 30) { const k = `scad:${r.id}:${d.scadenza}`; if (!uno("SELECT 1 FROM promemoria WHERE k=?", k)) { fai("INSERT INTO promemoria(k,quando) VALUES(?,?)", k, Date.now()); for (const u of chiVede(r.autore, r.vis)) B.avvisa(u, "Carta in scadenza", `${d.nome}${d.ultime4 ? " ···· " + d.ultime4 : ""} scade a fine ${String(mm).padStart(2, "0")}/20${aa}. Controlla di aver ricevuto quella nuova.`, "#carte"); } }
    }
  }
  fai("DELETE FROM promemoria WHERE quando<?", Date.now() - 400 * GIORNO);
}
setTimeout(giro, 15_000); setInterval(giro, 60 * 60_000);

/* ---------------- le vie del portafoglio ---------------- */
async function wallet(req: Request, via: string): Promise<Response | null> {
  if (!via.startsWith("/api/sync")) return null;
  const c = B.serveChi(req);
  if (req.method === "GET") {
    const da = Math.max(0, Number(new URL(req.url).searchParams.get("da")) || 0);
    const righe = tutti<any>(`SELECT id, tipo, autore, vis, dati, agg, seq, via FROM doc WHERE seq>? AND ${visibili(c.id)} ORDER BY seq LIMIT 3000`, da, c.id);
    return json({ seq: righe.length ? righe[righe.length - 1].seq : Math.max(da, 0), fine: righe.length < 3000, docs: righe.map((r) => ({ id: r.id, tipo: r.tipo, autore: r.autore, vis: r.vis, agg: r.agg, seq: r.seq, via: !!r.via, dati: r.via ? null : JSON.parse(r.dati) })) });
  }
  if (req.method !== "POST") return null;
  const b = await B.corpo(req, 900_000), docs = Array.isArray(b.docs) ? b.docs.slice(0, 500) : [], rifiutati: any[] = [], dopo: (() => void)[] = [];
  db.transaction(() => {
    for (const x of docs) {
      try {
        if (!idOk(x?.id) || !TIPI.includes(x?.tipo)) throw new Error("Documento non valido");
        const vis = x.vis === "io" ? "io" : "famiglia", agg = Math.min(Date.now() + 60_000, Math.max(0, Math.round(Number(x.agg) || Date.now())));
        const prima = uno<{ autore: string; vis: string; agg: number; tipo: string }>("SELECT autore, vis, agg, tipo FROM doc WHERE id=?", x.id);
        if (prima && prima.tipo !== x.tipo) throw new Error("Documento non valido");
        if (prima && prima.vis === "io" && prima.autore !== c.id) throw new Error("Questo è di un altro profilo");
        if (prima && prima.agg > agg) continue; // c'è già una modifica più recente
        const autore = prima?.autore || c.id;
        if (x.via) { fai("INSERT INTO doc(id,tipo,autore,vis,dati,agg,seq,via) VALUES(?,?,?,?,?,?,?,1) ON CONFLICT(id) DO UPDATE SET dati='{}', agg=excluded.agg, seq=excluded.seq, via=1", x.id, x.tipo, autore, prima?.vis || vis, "{}", agg, ++SEQ); continue; }
        const dati = pulisci(x.tipo, x.dati), visFinale = autore === c.id ? vis : prima!.vis;
        fai("INSERT INTO doc(id,tipo,autore,vis,dati,agg,seq,via) VALUES(?,?,?,?,?,?,?,0) ON CONFLICT(id) DO UPDATE SET dati=excluded.dati, vis=excluded.vis, agg=excluded.agg, seq=excluded.seq, via=0", x.id, x.tipo, autore, visFinale, JSON.stringify(dati), agg, ++SEQ);
        if (x.tipo === "movimento" && !prima) dopo.push(() => dopoMovimento(c.id, dati, visFinale));
      } catch (e: any) { rifiutati.push({ id: String(x?.id || "").slice(0, 40), errore: String(e?.message || e).slice(0, 160) }); }
    }
  })();
  for (const f of dopo) try { f(); } catch (e) { console.error(e); }
  if (rifiutati.some((r) => r.errore.includes("numero intero"))) B.anomalia("carta-intera", "Qualcuno ha provato a salvare il numero intero di una carta: bloccato", "info");
  return json({ seq: SEQ, rifiutati });
}

Bun.serve({
  port: Number(process.env.PORT || 3000), maxRequestBodySize: 1_200_000, idleTimeout: 30,
  async fetch(req, server) {
    const via = new URL(req.url).pathname, ip = B.ipDi(req, server);
    try {
      const f = B.freno(req, ip, via.startsWith("/api/")); if (f) return f;
      return (await B.comuni(req, via, ip)) || (await wallet(req, via)) || B.statico(req, via) || (via.startsWith("/api/") ? json({ errore: "Non trovato" }, 404) : B.statico(req, "/index.html")!);
    } catch (e) { return sbaglio(e, json); }
  },
  error(e) { console.error(e); return new Response("Errore", { status: 500 }); },
});
console.log(`Dama Wallet ${VERSIONE} pronta · dati in ${DATI}${process.env.ATTIVAZIONE_HASH ? "" : " · manca ATTIVAZIONE_HASH: il primo profilo non si può creare"}`);
