// Dama Home · fondamenta: archivio, cifratura, eventi dal vivo
import { Database } from "bun:sqlite";
import { existsSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { AsyncLocalStorage } from "node:async_hooks";
import { createCipheriv, createDecipheriv, randomBytes, createHash } from "node:crypto";

export const env = process.env as Record<string, string | undefined>;
export const SU_RAILWAY = !!(env.RAILWAY_ENVIRONMENT_NAME || env.RAILWAY_PROJECT_ID);
export const VERSIONE = "1.0 definitiva";
export const MIN = 60_000, ORA = 3600_000, GIORNO = 86400_000;

// I dati di Dama Home stanno in una cartella loro: quelli di Dama Sea Trade restano dove sono, intatti.
const RADICE = env.DATA_DIR || (existsSync("/data") ? "/data" : join(import.meta.dir, "..", ".dati"));
if (SU_RAILWAY && !env.DATA_DIR && !existsSync("/data")) { console.error("Manca il volume /data: non parto per non perdere i dati."); process.exit(1); }
export const DATI = join(RADICE, "dama-home");
mkdirSync(join(DATI, "foto"), { recursive: true });
export const db = new Database(join(DATI, "home.sqlite"));
db.exec(`PRAGMA journal_mode=WAL; PRAGMA synchronous=NORMAL; PRAGMA busy_timeout=5000; PRAGMA foreign_keys=ON;
CREATE TABLE IF NOT EXISTS meta(k TEXT PRIMARY KEY, v TEXT);
CREATE TABLE IF NOT EXISTS utenti(id TEXT PRIMARY KEY, login TEXT UNIQUE, nome TEXT, pw TEXT, ruolo TEXT, attivo INTEGER DEFAULT 1, creato INTEGER, visto INTEGER, colore TEXT, siri TEXT UNIQUE);
CREATE TABLE IF NOT EXISTS sessioni(h TEXT PRIMARY KEY, uid TEXT, scade INTEGER, creata INTEGER, dove TEXT);
CREATE TABLE IF NOT EXISTS inviti(h TEXT PRIMARY KEY, ruolo TEXT, scade INTEGER, da TEXT);
CREATE TABLE IF NOT EXISTS servizi(id TEXT PRIMARY KEY, dati TEXT, stato TEXT, messaggio TEXT, ultimo INTEGER, info TEXT);
CREATE TABLE IF NOT EXISTS chiamate(servizio TEXT, mese TEXT, giorno TEXT, n INTEGER, PRIMARY KEY(servizio,giorno));
CREATE TABLE IF NOT EXISTS dispositivi(id TEXT PRIMARY KEY, servizio TEXT, rif TEXT, nome TEXT, nomeMio TEXT, marca TEXT, tipo TEXT, tipoMio TEXT, stanza TEXT, stanzaMia TEXT, online INTEGER, stato TEXT, comandi TEXT, mappa TEXT, preferito INTEGER DEFAULT 0, nascosto INTEGER DEFAULT 0, guardia INTEGER DEFAULT 0, visto INTEGER, cambiato INTEGER, ordine INTEGER DEFAULT 0);
CREATE TABLE IF NOT EXISTS stanze(nome TEXT PRIMARY KEY, ordine INTEGER DEFAULT 0, piano TEXT DEFAULT '');
CREATE TABLE IF NOT EXISTS scene(id TEXT PRIMARY KEY, nome TEXT, icona TEXT, azioni TEXT, origine TEXT, rif TEXT, preferita INTEGER DEFAULT 1, ordine INTEGER DEFAULT 0, usata INTEGER);
CREATE TABLE IF NOT EXISTS regole(id TEXT PRIMARY KEY, nome TEXT, attiva INTEGER DEFAULT 1, quando TEXT, se TEXT, azioni TEXT, ultima INTEGER, creata INTEGER);
CREATE TABLE IF NOT EXISTS voci(id TEXT PRIMARY KEY, tipo TEXT, dati TEXT, fatto INTEGER DEFAULT 0, da TEXT, creata INTEGER, cambiata INTEGER);
CREATE TABLE IF NOT EXISTS eventi(id INTEGER PRIMARY KEY AUTOINCREMENT, ts INTEGER, tipo TEXT, titolo TEXT, testo TEXT, dev TEXT, uid TEXT, foto TEXT);
CREATE TABLE IF NOT EXISTS memoria(id TEXT PRIMARY KEY, testo TEXT, da TEXT, ts INTEGER, fissata INTEGER DEFAULT 0);
CREATE TABLE IF NOT EXISTS chat(id INTEGER PRIMARY KEY AUTOINCREMENT, uid TEXT, ts INTEGER, chi TEXT, testo TEXT, extra TEXT);
CREATE TABLE IF NOT EXISTS storico(dev TEXT, k TEXT, ora INTEGER, somma REAL, n INTEGER, minimo REAL, massimo REAL, PRIMARY KEY(dev,k,ora));
CREATE TABLE IF NOT EXISTS push(endpoint TEXT PRIMARY KEY, uid TEXT, p256dh TEXT, auth TEXT, creata INTEGER, errori INTEGER DEFAULT 0);
CREATE TABLE IF NOT EXISTS alexa(h TEXT PRIMARY KEY, tipo TEXT, uid TEXT, scade INTEGER, dati TEXT);
CREATE TABLE IF NOT EXISTS messaggi(id INTEGER PRIMARY KEY AUTOINCREMENT, stanza TEXT, uid TEXT, ts INTEGER, testo TEXT, foto TEXT, via INTEGER DEFAULT 0);
CREATE TABLE IF NOT EXISTS letti(uid TEXT, stanza TEXT, fino INTEGER, PRIMARY KEY(uid,stanza));
CREATE INDEX IF NOT EXISTS i_msg ON messaggi(stanza,id);
CREATE INDEX IF NOT EXISTS i_ev ON eventi(ts); CREATE INDEX IF NOT EXISTS i_chat ON chat(uid,id);`);

// colonne nate dopo la prima versione
for (const [t, c] of [["utenti", "foto TEXT"], ["servizi", "privato INTEGER DEFAULT 0"], ["dispositivi", "di TEXT DEFAULT ''"], ["dispositivi", "privato INTEGER DEFAULT 0"], ["voci", "uid TEXT DEFAULT ''"], ["voci", "privata INTEGER DEFAULT 0"], ["sessioni", "vista INTEGER"], ["push", "h TEXT"]]) try { db.exec(`ALTER TABLE ${t} ADD COLUMN ${c}`); } catch {}
/** Chi sta usando l'app in questo momento: serve per vedere anche i dispositivi solo suoi. */
export const CHI = new AsyncLocalStorage<string>();
export const FAMIGLIA = env.FAMIGLIA || "";                    // vuota per la famiglia principale
export const PREFISSO = FAMIGLIA ? `/f/${FAMIGLIA}` : "";      // strada delle altre famiglie
export const base = (id: string) => id.split("~")[0], dono = (id: string) => id.split("~")[1] || "";
export const una = <T = any>(q: string, ...p: any[]) => db.query(q).get(...p) as T | null;
export const tutte = <T = any>(q: string, ...p: any[]) => db.query(q).all(...p) as T[];
export const fai = (q: string, ...p: any[]) => db.query(q).run(...p);
export const J = <T = any>(s: any, d: T): T => { try { return s == null ? d : JSON.parse(s); } catch { return d; } };
export const meta = (k: string, d = "") => una<{ v: string }>("SELECT v FROM meta WHERE k=?", k)?.v ?? d;
export const metaJ = <T = any>(k: string, d: T): T => J(meta(k, "null"), null) ?? d;
export const scrivi = (k: string, v: any) => fai("INSERT INTO meta(k,v) VALUES(?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v", k, typeof v === "string" ? v : JSON.stringify(v));
export const nuovoId = (p = "") => p + randomBytes(9).toString("base64url");
export const sha = (s: string) => createHash("sha256").update(s).digest("hex");
export const attendi = (ms: number) => new Promise((r) => setTimeout(r, ms));

/* ---- cifratura delle chiavi dei servizi (AES-256-GCM): la chiave sta solo nelle variabili del server ---- */
const CHIAVE = (() => {
  const k = env.CHIAVE_CASA || "";
  if (/^[0-9a-f]{64}$/i.test(k)) return Buffer.from(k, "hex");
  if (SU_RAILWAY) { console.error("Manca CHIAVE_CASA: gli account collegati non si possono salvare."); return null; }
  let l = meta("chiave_locale"); if (!l) { l = randomBytes(32).toString("hex"); scrivi("chiave_locale", l); }
  return Buffer.from(l, "hex");
})();
export const cifraturaPronta = !!CHIAVE;
export function cifra(o: any) {
  if (!CHIAVE) throw new Errore("Il server non ha la chiave di cifratura.", 503);
  const iv = randomBytes(12), c = createCipheriv("aes-256-gcm", CHIAVE, iv);
  const b = Buffer.concat([c.update(JSON.stringify(o), "utf8"), c.final()]);
  return Buffer.concat([iv, c.getAuthTag(), b]).toString("base64");
}
export function decifra(s: string | null | undefined): any {
  if (!s || !CHIAVE) return null;
  try {
    const b = Buffer.from(s, "base64"), d = createDecipheriv("aes-256-gcm", CHIAVE, b.subarray(0, 12));
    d.setAuthTag(b.subarray(12, 28));
    return JSON.parse(Buffer.concat([d.update(b.subarray(28)), d.final()]).toString("utf8"));
  } catch { return null; }
}
export class Errore extends Error { constructor(m: string, public codice = 400, public dati: any = null) { super(m); } }

/* ---- versione dei dati e canale dal vivo ---- */
let V = Number(meta("v", "1")) || 1;
export const versioneDati = () => V;
const ascolto = new Set<(m: string) => void>();
let inAttesa: any = null;
export function cambiato() {
  V++;
  if (!inAttesa) inAttesa = setTimeout(() => { inAttesa = null; scrivi("v", String(V)); invia({ v: V }); }, 120);
}
export function invia(o: any) { const m = `data: ${JSON.stringify(o)}\n\n`; for (const f of ascolto) try { f(m); } catch {} }
export function flusso(req: Request) {
  let mio: any, t: any;
  return new Response(new ReadableStream({
    start(c) {
      const e = new TextEncoder();
      mio = (m: string) => c.enqueue(e.encode(m));
      ascolto.add(mio); mio(`retry: 4000\ndata: ${JSON.stringify({ v: V })}\n\n`);
      t = setInterval(() => { try { mio(": vivo\n\n"); } catch { clearInterval(t); } }, 20_000);
      req.signal.addEventListener("abort", () => { ascolto.delete(mio); clearInterval(t); try { c.close(); } catch {} });
    },
    cancel() { ascolto.delete(mio); clearInterval(t); },
  }), { headers: { "Content-Type": "text/event-stream; charset=utf-8", "Cache-Control": "no-store", "X-Accel-Buffering": "no" } });
}

/* ---- chi sta guardando l'app: decide ogni quanto chiedere ai servizi ---- */
let ultimoSguardo = 0;
export const guarda = () => { ultimoSguardo = Date.now(); };
export const qualcunoGuarda = () => Date.now() - ultimoSguardo < 26_000;

/* ---- date italiane ---- */
const FUSO = "Europe/Rome";
const fmtG = new Intl.DateTimeFormat("en-CA", { timeZone: FUSO, year: "numeric", month: "2-digit", day: "2-digit" });
const fmtO = new Intl.DateTimeFormat("it-IT", { timeZone: FUSO, hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
const fmtS = new Intl.DateTimeFormat("en-US", { timeZone: FUSO, weekday: "short" });
export const giornoRoma = (t = Date.now()) => fmtG.format(t);
export const oraRoma = (t = Date.now()) => fmtO.format(t);
export const settimanaRoma = (t = Date.now()) => ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(fmtS.format(t));
export const minuti = (hhmm: string) => { const [h, m] = hhmm.split(":").map(Number); return h * 60 + m; };
/** la prossima volta di una cosa che si ripete, sempre dopo oggi. A fine mese resta a fine mese: 31 gennaio, 28 febbraio, 31 marzo. */
export function prossima(da: string, ogni: string) {
  const [a, m, g] = da.split("-").map(Number), oggi = giornoRoma(); let n = 0, r = da;
  const giorni = ({ giorno: 1, settimana: 7, "2settimane": 14 } as any)[ogni], mesi = ({ mese: 1, "2mesi": 2, "3mesi": 3, "6mesi": 6, anno: 12 } as any)[ogni];
  do { n++; if (giorni) r = new Date(Date.UTC(a, m - 1, g + giorni * n)).toISOString().slice(0, 10); else { const u = new Date(Date.UTC(a, m - 1 + mesi * n + 1, 0)).getUTCDate(); r = new Date(Date.UTC(a, m - 1 + mesi * n, Math.min(g, u))).toISOString().slice(0, 10); } } while (r <= oggi && n < 800);
  return r;
}

/* ---- registro ---- */
export function evento(tipo: string, titolo: string, testo = "", o: { dev?: string; uid?: string; foto?: string } = {}) {
  const r = fai("INSERT INTO eventi(ts,tipo,titolo,testo,dev,uid,foto) VALUES(?,?,?,?,?,?,?)", Date.now(), tipo, titolo.slice(0, 160), testo.slice(0, 600), o.dev || null, o.uid || null, o.foto || null);
  if (Number(r.lastInsertRowid) % 50 === 0) fai("DELETE FROM eventi WHERE ts<?", Date.now() - 60 * GIORNO);
  cambiato();
  return Number(r.lastInsertRowid);
}

/* ---- conteggio delle chiamate: ogni servizio ha un tetto mensile gratuito ---- */
const TETTI_: Record<string, number> = { smartlife: 26000, imou: 30000, smartthings: 100000 };
export const TETTI = new Proxy(TETTI_, { get: (o, k) => (o as any)[base(String(k))] }) as Record<string, number>;
export function conta(servizio: string, n = 1) {
  const g = giornoRoma();
  fai("INSERT INTO chiamate(servizio,mese,giorno,n) VALUES(?,?,?,?) ON CONFLICT(servizio,giorno) DO UPDATE SET n=n+excluded.n", servizio, g.slice(0, 7), g, n);
}
export function consumo(servizio: string) {
  const g = giornoRoma(), mese = g.slice(0, 7), tetto = TETTI[servizio] || 0;
  const usate = una<{ n: number }>("SELECT COALESCE(SUM(n),0) n FROM chiamate WHERE servizio=? AND mese=?", servizio, mese)!.n;
  const oggi = una<{ n: number }>("SELECT COALESCE(SUM(n),0) n FROM chiamate WHERE servizio=? AND giorno=?", servizio, g)!.n;
  const [a, m, d] = g.split("-").map(Number), giorni = new Date(Date.UTC(a, m, 0)).getUTCDate() - d + 1;
  return { tetto, usate, oggi, giorni, quotaOggi: tetto ? Math.max(0, tetto - usate + oggi) / giorni : Infinity };
}
/** Ogni quanti millisecondi si può interrogare un servizio senza finire le chiamate gratuite prima di fine mese. */
export function passo(servizio: string, veloce: number, lento: number) {
  const c = consumo(servizio);
  if (!c.tetto) return qualcunoGuarda() ? veloce : lento;
  const resto = c.tetto - c.usate;
  if (resto < c.tetto * 0.02) return 6 * ORA;                       // quasi finite: si tengono per i comandi
  if (qualcunoGuarda()) {
    if (c.oggi < c.quotaOggi * 1.6) return veloce;                  // app aperta: ritmo pieno
    if (c.oggi < c.quotaOggi * 2.6) return Math.max(veloce, 30_000);
    return Math.max(veloce, 90_000);
  }
  return c.oggi < c.quotaOggi * 0.7 ? lento : Math.max(lento, 20 * MIN);
}
