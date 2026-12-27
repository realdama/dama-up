/* Base comune di DamaLog e Dama Shield (lo stesso file nelle due app).
   Sicurezza (freni contro gli attacchi, intestazioni, controlli sulle richieste), profili con PIN, inviti,
   sessioni sicure nel cookie, notifiche (in app e push), file dell'app, copie di sicurezza, cartellino per la Centrale,
   collegamento a Dama Group (gruppo.mjs: stato, avvisi, scudo forte, privacy, assistenza, segnalazioni).
   Proprietà di Dama Group. */
import { Database } from "bun:sqlite";
import { createHash, randomBytes, timingSafeEqual, randomInt } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, unlinkSync } from "node:fs";
import { extname, join, normalize, sep } from "node:path";
import webpush from "web-push";
import { insieme, pinDebole, apparecchio } from "./insieme.mjs";
import { cartellino } from "./cartellino.ts";
import { gruppo } from "./gruppo.mjs";
import testi from "./gruppo-testi.mjs";

export type Utente = { id: string; nome: string; ruolo: "capo" | "membro"; colore: string; creato: number; provvisorio?: number };
export type Chi = Utente & { h: string };
export type Config = {
  app: string; nome: string; versione: string; dataDir: string; pubblico: string; cookie: string; maxProfili: number;
  csp: string; permessi: string; attivazioneHash?: string; email?: string; centraleKey?: string; vapidMail: string; /** richieste concesse a un indirizzo in 5 minuti: i siti con tante foto ne vogliono di più */ passaggi?: number;
  numeri?: () => Record<string, number | string>; // per la Centrale: solo numeri, mai dati personali
  sigla?: string; gruppoChiave?: string; gruppoHash?: string; // come si chiama l'app in Dama Group, e la chiave (basta la sua impronta) con cui Dama Group la guarda
  bella?: () => { fa?: [string, number | string][]; oggi?: [string, number | string][]; fare?: [string, number, string][] }; // le stesse cose, scritte bene, per le caselle di Dama Group
  anomalia?: (tipo: string, dettagli: string, livello?: string) => void; // a Dama Shield
  tolto?: (uid: string) => void; // un profilo è stato eliminato
};
export class Errore extends Error { constructor(public stato: number, msg: string) { super(msg); } }
export const no = (stato: number, msg: string): never => { throw new Errore(stato, msg); };
const sha = (s: string) => createHash("sha256").update(s).digest("hex");
const ugualiHex = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));
export const riga = (x: unknown, max: number) => String(x ?? "").replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, " ").replace(/\s+/g, " ").trim().slice(0, max);
export const testo = (x: unknown, max: number) => String(x ?? "").replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g, "").trim().slice(0, max);
export const id = (n = 12) => randomBytes(n).toString("hex");
const MIN = 60_000, ORA = 60 * MIN, GIORNO = 24 * ORA;
const LETTERE = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const codice8 = () => { let c = ""; while (c.length < 8) for (const b of randomBytes(16)) if (b < 248 && c.length < 8) c += LETTERE[b % 31]; return c; };
const chiaveNome = (s: string) => riga(s, 40).toLowerCase();

/* ---------------- freni: quante richieste per indirizzo in un certo tempo ---------------- */
class Freno {
  m = new Map<string, { n: number; t: number }>();
  constructor(public max: number, public ms: number) { setInterval(() => { const t = Date.now(); for (const [k, x] of this.m) if (x.t < t) this.m.delete(k); }, Math.min(this.ms, 5 * MIN)).unref?.(); }
  /** vero se ha superato il limite */
  conta(k: string, peso = 1) { const t = Date.now(); let x = this.m.get(k); if (!x || x.t < t) { x = { n: 0, t: t + this.ms }; this.m.set(k, x); } x.n += peso; return x.n > this.max; }
  pieno(k: string) { const x = this.m.get(k); return !!x && x.t > Date.now() && x.n >= this.max; }
}

const TIPI: Record<string, string> = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".mjs": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".json": "application/json; charset=utf-8", ".webmanifest": "application/manifest+json", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".ico": "image/x-icon", ".woff2": "font/woff2", ".txt": "text/plain; charset=utf-8", ".m4a": "audio/mp4" };

export function base(cfg: Config) {
  if (!existsSync(cfg.dataDir)) mkdirSync(cfg.dataDir, { recursive: true });
  const db = new Database(join(cfg.dataDir, `${cfg.app}.sqlite`), { create: true });
  db.exec("PRAGMA journal_mode=WAL; PRAGMA synchronous=NORMAL; PRAGMA foreign_keys=ON; PRAGMA busy_timeout=4000;");
  for (const q of [
    "utenti(id TEXT PRIMARY KEY, nome TEXT NOT NULL, chiave TEXT NOT NULL UNIQUE, ruolo TEXT NOT NULL, pin TEXT NOT NULL, colore TEXT NOT NULL DEFAULT '', creato INTEGER NOT NULL, sbagli INTEGER NOT NULL DEFAULT 0, blocco INTEGER NOT NULL DEFAULT 0)",
    "sessioni(h TEXT PRIMARY KEY, uid TEXT NOT NULL, nome TEXT NOT NULL, creata INTEGER NOT NULL, vista INTEGER NOT NULL, scade INTEGER NOT NULL)",
    "inviti(h TEXT PRIMARY KEY, ruolo TEXT NOT NULL, da TEXT NOT NULL, creato INTEGER NOT NULL, scade INTEGER NOT NULL)",
    "avvisi(id TEXT PRIMARY KEY, uid TEXT NOT NULL, titolo TEXT NOT NULL, testo TEXT NOT NULL, link TEXT NOT NULL DEFAULT '', quando INTEGER NOT NULL, letto INTEGER NOT NULL DEFAULT 0)",
    "push(endpoint TEXT PRIMARY KEY, uid TEXT NOT NULL, dati TEXT NOT NULL, creato INTEGER NOT NULL)",
    "config(k TEXT PRIMARY KEY, v TEXT NOT NULL)",
    "registro(id INTEGER PRIMARY KEY AUTOINCREMENT, quando INTEGER NOT NULL, uid TEXT NOT NULL, azione TEXT NOT NULL, dettagli TEXT NOT NULL DEFAULT '')",
  ]) db.exec("CREATE TABLE IF NOT EXISTS " + q);
  db.exec("CREATE INDEX IF NOT EXISTS avvisi_uid ON avvisi(uid, quando)");
  const uno = <T = any>(q: string, ...a: any[]) => (db.prepare(q).get(...a) as T) ?? null;
  const tutti = <T = any>(q: string, ...a: any[]) => db.prepare(q).all(...a) as T[];
  const fai = (q: string, ...a: any[]) => db.prepare(q).run(...a);
  const conf = (k: string) => uno<{ v: string }>("SELECT v FROM config WHERE k=?", k)?.v ?? "";
  const metti = (k: string, v: string) => fai("INSERT INTO config(k,v) VALUES(?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v", k, v);
  const registra = (uid: string, azione: string, dettagli = "") => { fai("INSERT INTO registro(quando,uid,azione,dettagli) VALUES(?,?,?,?)", Date.now(), uid, azione, riga(dettagli, 300)); fai("DELETE FROM registro WHERE quando<?", Date.now() - 180 * GIORNO); };
  const anomalia = (tipo: string, dettagli: string, livello = "attenzione") => { registra("", "anomalia:" + tipo, dettagli); try { cfg.anomalia?.(tipo, dettagli, livello); } catch {} };

  /* ---------------- notifiche ---------------- */
  let vapid = conf("vapid"); if (!vapid) { vapid = JSON.stringify(webpush.generateVAPIDKeys()); metti("vapid", vapid); }
  const V = JSON.parse(vapid) as { publicKey: string; privateKey: string };
  webpush.setVapidDetails(cfg.vapidMail, V.publicKey, V.privateKey);
  async function spingi(uid: string, titolo: string, corpo: string, link = "") {
    for (const r of tutti<{ endpoint: string; dati: string }>("SELECT endpoint, dati FROM push WHERE uid=?", uid)) {
      try { await webpush.sendNotification(JSON.parse(r.dati), JSON.stringify({ titolo, testo: corpo, link, app: cfg.nome }), { TTL: 86400, urgency: "normal" }); }
      catch (e: any) { if ([403, 404, 410].includes(e?.statusCode)) fai("DELETE FROM push WHERE endpoint=?", r.endpoint); }
    }
  }
  function avvisa(uid: string, titolo: string, corpo: string, link = "") {
    fai("INSERT INTO avvisi(id,uid,titolo,testo,link,quando) VALUES(?,?,?,?,?,?)", id(9), uid, riga(titolo, 80), riga(corpo, 400), riga(link, 200), Date.now());
    fai("DELETE FROM avvisi WHERE uid=? AND id NOT IN (SELECT id FROM avvisi WHERE uid=? ORDER BY quando DESC LIMIT 200)", uid, uid);
    spingi(uid, titolo, corpo, link).catch(() => {});
  }
  const capi = () => tutti<{ id: string }>("SELECT id FROM utenti WHERE ruolo='capo'").map((r) => r.id);
  const avvisaCapi = (titolo: string, corpo: string, link = "") => { for (const u of capi()) avvisa(u, titolo, corpo, link); };

  /* ---------------- profili e sessioni ---------------- */
  const utente = (uid: string) => uno<Utente>("SELECT id, nome, ruolo, colore, creato, provvisorio FROM utenti WHERE id=?", uid);
  const nUtenti = () => uno<{ n: number }>("SELECT COUNT(*) AS n FROM utenti")!.n;
  if (!tutti<{ name: string }>("PRAGMA table_info(utenti)").some((x) => x.name === "provvisorio")) db.exec("ALTER TABLE utenti ADD COLUMN provvisorio INTEGER NOT NULL DEFAULT 0");
  const pinCaso = () => { let p = ""; do p = String(randomInt(0, 1_000_000)).padStart(6, "0"); while (pinDebole(p)); return p; };
  const pinOk = (s: string) => (!/^\d{6}$/.test(s) ? "Il PIN deve avere 6 cifre" : pinDebole(s) ? "Questo PIN è troppo facile da indovinare: scegline un altro" : "");
  const I = insieme({
    db, email: cfg.email,
    trova: (chi: string) => { const r = tutti<{ id: string }>("SELECT id FROM utenti WHERE chiave=?", chiaveNome(chi)); return r.length === 1 ? r[0].id : ""; },
    nome: (uid: string) => utente(uid)?.nome || "",
    valido: (s: string) => pinOk(s),
    imposta: async (uid: string, s: string) => { fai("UPDATE utenti SET pin=?, sbagli=0, blocco=0 WHERE id=?", await Bun.password.hash(s, { algorithm: "argon2id" }), uid); fai("DELETE FROM sessioni WHERE uid=?", uid); },
    sessioni: (uid: string) => tutti("SELECT h, nome, creata, vista FROM sessioni WHERE uid=? AND scade>?", uid, Date.now()),
    chiudi: (h: string) => fai("DELETE FROM sessioni WHERE h=?", h),
    avvisa: (t: string, x: string) => avvisaCapi(t, x),
    avvisaLui: (uid: string, t: string, x: string) => avvisa(uid, t, x),
  });
  const FINTO = Bun.password.hashSync("000000-finto", { algorithm: "argon2id" }); // per rispondere sempre nello stesso tempo
  function cookie(req: Request) { const c = req.headers.get("cookie") || ""; const m = c.match(new RegExp(`(?:^|;\\s*)${cfg.cookie}=([a-f0-9]{64})`)); return m ? m[1] : ""; }
  function chi(req: Request): Chi | null {
    const t = cookie(req); if (!t) return null; const h = sha(t), s = uno<{ uid: string; vista: number; scade: number }>("SELECT uid, vista, scade FROM sessioni WHERE h=?", h);
    if (!s || s.scade < Date.now()) return null; const u = utente(s.uid); if (!u) return null;
    if (Date.now() - s.vista > 5 * MIN) fai("UPDATE sessioni SET vista=? WHERE h=?", Date.now(), h);
    return { ...u, h };
  }
  function apri(uid: string, req: Request, tel: string) {
    const t = randomBytes(32).toString("hex"), h = sha(t), nome = apparecchio(req.headers.get("user-agent") || ""), ora = Date.now();
    fai("INSERT INTO sessioni(h,uid,nome,creata,vista,scade) VALUES(?,?,?,?,?,?)", h, uid, nome, ora, ora, ora + 180 * GIORNO);
    fai("DELETE FROM sessioni WHERE scade<?", ora);
    I.accesso(uid, h, nome, tel);
    return `${cfg.cookie}=${t}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${180 * 86400}`;
  }
  /** toglie un profilo e tutto quello che è solo suo */
  const via1 = (uid: string) => { for (const t of ["sessioni", "push", "avvisi"]) fai(`DELETE FROM ${t} WHERE uid=?`, uid); fai("DELETE FROM utenti WHERE id=?", uid); I.dimentica(uid); G.dimentica(uid); cfg.tolto?.(uid); };
  const esci = `${cfg.cookie}=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0`;
  const vista = (u: Utente) => ({ id: u.id, nome: u.nome, ruolo: u.ruolo, colore: u.colore, foto: I.fotoDi(u.id), creato: u.creato, provvisorio: !!u.provvisorio });

  /* ---------------- risposte e sicurezza ---------------- */
  const SICURE: Record<string, string> = {
    "X-Content-Type-Options": "nosniff", "Referrer-Policy": "strict-origin-when-cross-origin", "Strict-Transport-Security": "max-age=31536000; includeSubDomains",
    "Cross-Origin-Opener-Policy": "same-origin", "Cross-Origin-Resource-Policy": "same-origin", "Permissions-Policy": cfg.permessi, "X-Frame-Options": "DENY",
  };
  const json = (o: unknown, stato = 200, extra: Record<string, string> = {}) => new Response(JSON.stringify(o), { status: stato, headers: { ...SICURE, "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...extra } });
  const ipDi = (req: Request, server: any) => (req.headers.get("x-real-ip") || req.headers.get("x-forwarded-for")?.split(",")[0] || server?.requestIP?.(req)?.address || "?").trim().slice(0, 60);
  const fTutto = new Freno(cfg.passaggi || 900, 5 * MIN), fScrivi = new Freno(150, MIN), fAccesso = new Freno(12, 15 * MIN), fAttiva = new Freno(6, 15 * MIN);
  let secondo = 0, nelSecondo = 0, forteFino = 0; const fermate = new Map<number, number>(), fermata = () => { const h = Math.floor(Date.now() / ORA); fermate.set(h, (fermate.get(h) || 0) + 1); for (const k of fermate.keys()) if (k < h - 24) fermate.delete(k); };
  const conosciuto = (req: Request) => { const t = cookie(req); return !!t && !!uno("SELECT 1 AS n FROM sessioni WHERE h=? AND scade>?", sha(t), Date.now()); };
  /** come lo scudo delle altre app: Dama Group legge quante richieste ha fermato e può stringerlo durante un attacco */
  const SCUDO = {
    conto: () => { let bloccati = 0; const t = Date.now(); for (const f of [fTutto, fScrivi, fAccesso]) for (const x of f.m.values()) if (x.t > t && x.n > f.max) bloccati++; return { fermate: [...fermate.values()].reduce((n, x) => n + x, 0), bloccati, forte: forteFino > t ? forteFino : 0, inCorso: 0, flussi: 0 }; },
    forte: (fino: number) => (forteFino = Math.min(Number(fino) || 0, Date.now() + 7 * GIORNO)),
  };
  /** freno generale: troppe richieste dallo stesso indirizzo, o il server sotto attacco */
  function freno(req: Request, ip: string, pesante: boolean): Response | null {
    const s = Math.floor(Date.now() / 1000); if (s !== secondo) { secondo = s; nelSecondo = 0; } nelSecondo++;
    const stretto = forteFino > Date.now() && !conosciuto(req) ? 4 : 1; I.passa(req.headers.get("host"));
    if (pesante && nelSecondo > 400) { fermata(); return json({ errore: "Troppe richieste in questo momento: riprova tra poco" }, 503, { "Retry-After": "5" }); }
    if (fTutto.conta(ip, stretto)) { fermata(); if (fTutto.m.get(ip)!.n <= fTutto.max + stretto) anomalia("troppe-richieste", `Un indirizzo ha superato ${fTutto.max} richieste in 5 minuti`); return json({ errore: "Troppe richieste: riprova tra qualche minuto" }, 429, { "Retry-After": "120" }); }
    if (req.method !== "GET" && req.method !== "HEAD" && fScrivi.conta(ip, stretto)) { fermata(); return json({ errore: "Troppe richieste: rallenta un attimo" }, 429, { "Retry-After": "30" }); }
    return null;
  }
  /** le richieste che cambiano qualcosa devono arrivare dall'app stessa */
  function stessaOrigine(req: Request) {
    if (req.method === "GET" || req.method === "HEAD" || req.method === "OPTIONS") return true;
    const o = req.headers.get("origin"), host = req.headers.get("host");
    if (o && host && new URL(o).host !== host) return false;
    return req.headers.get("x-dama") === "1";
  }
  async function corpo(req: Request, max = 64_000): Promise<any> {
    const n = Number(req.headers.get("content-length") || 0); if (n > max) no(413, "Dati troppo grandi");
    const t = await req.text(); if (t.length > max) no(413, "Dati troppo grandi"); if (!t) return {};
    try { const o = JSON.parse(t); return o && typeof o === "object" ? o : {}; } catch { return no(400, "Dati non validi"); }
  }
  const serveChi = (req: Request) => chi(req) || no(401, "Entra per continuare");
  const serveCapo = (req: Request) => { const c = serveChi(req); if (c.ruolo !== "capo") no(403, "Questo lo può fare solo chi gestisce l’app"); return c; };

  /* ---------------- copie di sicurezza ---------------- */
  const cartellaCopie = join(cfg.dataDir, "backup"); if (!existsSync(cartellaCopie)) mkdirSync(cartellaCopie, { recursive: true });
  function copia() {
    const nome = `${cfg.app}-${new Date().toISOString().slice(0, 16).replace(/[:T]/g, "-")}.sqlite`, f = join(cartellaCopie, nome);
    if (existsSync(f)) unlinkSync(f); db.exec(`VACUUM INTO '${f.replace(/'/g, "''")}'`);
    const tutte = readdirSync(cartellaCopie).filter((x) => x.endsWith(".sqlite")).sort(); for (const x of tutte.slice(0, Math.max(0, tutte.length - 14))) unlinkSync(join(cartellaCopie, x));
    return { nome, byte: statSync(f).size };
  }
  setInterval(() => { const d = new Date().toISOString().slice(0, 10); if (conf("copia") !== d) { try { copia(); metti("copia", d); } catch (e) { console.error("copia non riuscita", e); } } }, 30 * MIN).unref?.();

  const copieFatte = () => { let copie = 0, ultimaCopia = 0; try { for (const x of readdirSync(cartellaCopie)) if (x.endsWith(".sqlite")) { copie++; ultimaCopia = Math.max(ultimaCopia, Math.round(statSync(join(cartellaCopie, x)).mtimeMs)); } } catch {} return { copie, ultimaCopia }; };
  const errori24h = () => ERRORI.filter((x) => x.quando > Date.now() - GIORNO).reduce((n, x) => n + x.n, 0);

  /* ---------------- Dama Group: lo stesso pezzo che hanno tutte le app ---------------- */
  const G = gruppo({
    app: cfg.sigla || cfg.app, nome: cfg.nome, db, chiave: cfg.gruppoChiave || "", impronta: cfg.gruppoHash || "", testi, scudo: SCUDO, copia: async () => copia(), archivi: [join(cfg.dataDir, `${cfg.app}.sqlite`)], cartella: cfg.dataDir,
    dati: () => { const { copie, ultimaCopia } = copieFatte(), t = Date.now(); return { release: cfg.versione, versione: cfg.versione, avviato: AVVIATO, indirizzo: I.indirizzi().vero, archivio: true, profili: nUtenti(), maxProfili: cfg.maxProfili, attivi24h: uno<{ n: number }>("SELECT COUNT(DISTINCT uid) AS n FROM sessioni WHERE vista>?", t - GIORNO)!.n, ultimaAttivita: uno<{ v: number }>("SELECT MAX(vista) AS v FROM sessioni")?.v || 0, ...(cfg.bella?.() || {}), errori24h: errori24h(), copie, ultimaCopia: ultimaCopia ? new Date(ultimaCopia).toISOString().slice(0, 10) : "" }; },
    avvisa: (t: string, x: string) => avvisaCapi(t, x), avvisaLui: (uid: string, t: string, x: string) => avvisa(uid, t, x),
  });

  /* ---------------- file dell'app (con compressione) ---------------- */
  const gz = new Map<string, { m: number; dati: Uint8Array }>();
  function statico(req: Request, via: string): Response | null {
    if (req.method !== "GET" && req.method !== "HEAD") return null;
    let p = via === "/" ? "/index.html" : via; if (p.includes("\0") || p.includes("..")) return null;
    const f = normalize(join(cfg.pubblico, p)); if (!f.startsWith(normalize(cfg.pubblico) + sep)) return null;
    let st; try { st = statSync(f); if (!st.isFile()) return null; } catch { return null; }
    const ext = extname(f).toLowerCase(), tipo = TIPI[ext] || "application/octet-stream", html = ext === ".html";
    const et = `"${st.size.toString(36)}-${Math.floor(st.mtimeMs).toString(36)}"`;
    const h: Record<string, string> = { ...SICURE, "Content-Type": tipo, ETag: et, "Cache-Control": html || p === "/sw.js" || ext === ".webmanifest" ? "no-cache" : "public, max-age=86400" };
    if (html) h["Content-Security-Policy"] = cfg.csp;
    if (p === "/sw.js") h["Service-Worker-Allowed"] = "/";
    if (req.headers.get("if-none-match") === et) return new Response(null, { status: 304, headers: h });
    const testuale = /^(text\/|application\/(json|manifest)|image\/svg)/.test(tipo);
    if (testuale && /\bgzip\b/.test(req.headers.get("accept-encoding") || "")) {
      let c = gz.get(f); if (!c || c.m !== st.mtimeMs) { c = { m: st.mtimeMs, dati: Bun.gzipSync(readFileSync(f)) }; gz.set(f, c); }
      return new Response(req.method === "HEAD" ? null : c.dati, { headers: { ...h, "Content-Encoding": "gzip", Vary: "Accept-Encoding" } });
    }
    return new Response(req.method === "HEAD" ? null : Bun.file(f), { headers: h });
  }

  /* ---------------- le vie comuni: /api/io, accesso, inviti, profili, PIN, avvisi, push, foto ---------------- */
  async function comuni(req: Request, via: string, ip: string): Promise<Response | null> {
    const m = req.method;
    if (via === "/health") return json({ ok: true, app: cfg.app, release: cfg.versione, avviato: AVVIATO, archivio: existsSync(cfg.dataDir), errori24h: errori24h(), ...copieFatte() }); // per la Centrale in Stelvio: solo numeri, nessun dato personale
    if (via === "/privacy.html") return new Response(null, { status: 301, headers: { ...SICURE, Location: "/privacy" } });
    if (G.mia(via)) { // Dama Group arriva con la sua chiave e senza cookie; dal browser si accettano solo le pagine di questa app
      const o = req.headers.get("origin"), host = req.headers.get("host"); if (m === "POST" && via !== "/api/gruppo" && o && host && new URL(o).host !== host) return json({ errore: "Richiesta non permessa" }, 403);
      const c = via === "/api/gruppo" ? null : chi(req); return G.bun(req, { chi: c && { uid: c.id, nome: c.nome }, ip, sec: SICURE });
    }
    if (via === "/api/insieme/indirizzi" && m === "GET") return json(I.indirizzi());
    if (via === "/version.json") return json({ versione: cfg.versione, app: cfg.nome, proprietario: "Dama Group" });
    if (via === "/api/centrale") return cartellino(req, cfg.centraleKey, () => ({ app: cfg.nome, versione: cfg.versione, profili: nUtenti(), sessioni: uno<{ n: number }>("SELECT COUNT(*) AS n FROM sessioni WHERE scade>?", Date.now())!.n, avvisi7g: uno<{ n: number }>("SELECT COUNT(*) AS n FROM avvisi WHERE quando>?", Date.now() - 7 * GIORNO)!.n, anomalie7g: uno<{ n: number }>("SELECT COUNT(*) AS n FROM registro WHERE azione LIKE 'anomalia:%' AND quando>?", Date.now() - 7 * GIORNO)!.n, errori: erroriRecenti(), ...(cfg.numeri?.() || {}) }), copia);
    const leggiFoto = I.leggiFoto(via); if (leggiFoto && m === "GET") { if (!chi(req)) return json({ errore: "Entra per vedere la foto" }, 401); return new Response(leggiFoto, { headers: { ...SICURE, "Content-Type": "image/jpeg", "Cache-Control": "private, max-age=31536000, immutable" } }); }
    if (!via.startsWith("/api/")) return null;
    if (!stessaOrigine(req)) return json({ errore: "Richiesta non permessa" }, 403);

    if (via === "/api/io" && m === "GET") { const c = chi(req); return c ? json({ io: vista(c), app: { nome: cfg.nome, versione: cfg.versione }, push: V.publicKey }) : json({ io: null, attiva: nUtenti() === 0, app: { nome: cfg.nome, versione: cfg.versione } }); }
    if (via === "/api/attiva" && m === "POST") {
      if (fAttiva.conta(ip)) return json({ errore: "Troppi tentativi: riprova tra 15 minuti" }, 429);
      const b = await corpo(req); if (nUtenti() > 0) return json({ errore: "L’app è già attiva: entra con il tuo nome e il PIN" }, 409);
      const cod = String(b.codice || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
      if (!cfg.attivazioneHash || !ugualiHex(sha(cod), cfg.attivazioneHash.toLowerCase())) { anomalia("attivazione-sbagliata", "Codice di attivazione sbagliato"); return json({ errore: "Codice di attivazione sbagliato" }, 401); }
      const nome = riga(b.nome, 40), pin = String(b.pin || ""); if (nome.length < 2) return json({ errore: "Scrivi il tuo nome" }, 400); const male = pinOk(pin); if (male) return json({ errore: male }, 400);
      const uid = id(8); fai("INSERT INTO utenti(id,nome,chiave,ruolo,pin,colore,creato) VALUES(?,?,?,?,?,?,?)", uid, nome, chiaveNome(nome), "capo", await Bun.password.hash(pin, { algorithm: "argon2id" }), "", Date.now());
      registra(uid, "attivazione"); return json({ ok: true, io: vista(utente(uid)!) }, 200, { "Set-Cookie": apri(uid, req, String(b.tel || "")) });
    }
    if (via === "/api/entra" && m === "POST") {
      if (fAccesso.pieno(ip)) return json({ errore: "Troppi tentativi da qui: riprova tra 15 minuti" }, 429);
      const b = await corpo(req), nome = riga(b.nome, 40), pin = String(b.pin || "").slice(0, 12);
      const u = uno<{ id: string; pin: string; sbagli: number; blocco: number }>("SELECT id, pin, sbagli, blocco FROM utenti WHERE chiave=?", chiaveNome(nome));
      if (u && u.blocco > Date.now()) { await Bun.password.verify(pin, FINTO); return json({ errore: `Profilo bloccato per troppi PIN sbagliati: riprova alle ${new Date(u.blocco).toLocaleTimeString("it-IT", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Rome" })}` }, 429); }
      const giusto = await Bun.password.verify(pin, u?.pin || FINTO);
      if (!u || !giusto) {
        fAccesso.conta(ip);
        if (u) { const n = u.sbagli + 1, blocca = n >= 5 ? Date.now() + Math.min(24 * ORA, 15 * MIN * 2 ** (n - 5)) : 0; fai("UPDATE utenti SET sbagli=?, blocco=? WHERE id=?", n, blocca, u.id); if (n === 5) { anomalia("pin-sbagliati", `5 PIN sbagliati di fila su un profilo`, "pericolo"); avvisa(u.id, "Tentativi di accesso", "Qualcuno ha sbagliato il tuo PIN 5 volte: il profilo è bloccato per 15 minuti. Se non eri tu, cambia il PIN."); } }
        if (fAccesso.pieno(ip)) anomalia("accessi-sbagliati", "Tanti accessi sbagliati dallo stesso indirizzo", "pericolo");
        return json({ errore: "Nome o PIN sbagliati" }, 401);
      }
      fai("UPDATE utenti SET sbagli=0, blocco=0 WHERE id=?", u.id); registra(u.id, "accesso", apparecchio(req.headers.get("user-agent") || ""));
      return json({ ok: true, io: vista(utente(u.id)!) }, 200, { "Set-Cookie": apri(u.id, req, String(b.tel || "")) });
    }
    if (via === "/api/esci" && m === "POST") { const t = cookie(req); if (t) fai("DELETE FROM sessioni WHERE h=?", sha(t)); return json({ ok: true }, 200, { "Set-Cookie": esci }); }
    if (via === "/api/inviti/usa" && m === "POST") {
      if (fAccesso.conta(ip)) return json({ errore: "Troppi tentativi: riprova tra 15 minuti" }, 429);
      const b = await corpo(req), cod = String(b.codice || "").toUpperCase().replace(/[^A-Z0-9]/g, ""), inv = cod.length === 8 ? uno<{ h: string; ruolo: string }>("SELECT h, ruolo FROM inviti WHERE h=? AND scade>?", sha(cod), Date.now()) : null;
      if (!inv) return json({ errore: "Codice d’invito sbagliato o scaduto" }, 401);
      if (nUtenti() >= cfg.maxProfili) return json({ errore: `Ci sono già ${cfg.maxProfili} profili` }, 409);
      const nome = riga(b.nome, 40), pin = String(b.pin || ""); if (nome.length < 2) return json({ errore: "Scrivi il tuo nome" }, 400);
      if (uno("SELECT 1 FROM utenti WHERE chiave=?", chiaveNome(nome))) return json({ errore: "Questo nome c’è già: aggiungi l’iniziale del cognome" }, 409);
      const male = pinOk(pin); if (male) return json({ errore: male }, 400);
      if (fai("DELETE FROM inviti WHERE h=?", inv.h).changes !== 1) return json({ errore: "Codice già usato" }, 409);
      const uid = id(8); fai("INSERT INTO utenti(id,nome,chiave,ruolo,pin,colore,creato) VALUES(?,?,?,?,?,?,?)", uid, nome, chiaveNome(nome), inv.ruolo === "capo" ? "capo" : "membro", await Bun.password.hash(pin, { algorithm: "argon2id" }), "", Date.now());
      registra(uid, "invito-usato"); avvisaCapi("Nuovo profilo", `${nome} è entrato in ${cfg.nome} con un invito.`);
      return json({ ok: true, io: vista(utente(uid)!) }, 200, { "Set-Cookie": apri(uid, req, String(b.tel || "")) });
    }
    if (via.startsWith("/api/insieme")) { const c = chi(req); const r = await I.rispondi(via, m, m === "POST" ? await corpo(req) : null, c ? { uid: c.id, h: c.h, capo: c.ruolo === "capo" } : null, ip); return r ? json(r) : json({ errore: "Non trovato" }, 404); }

    /* da qui serve essere entrati */
    const c = chi(req); if (!c) return json({ errore: "Entra per continuare" }, 401);
    if (via === "/api/io" && m === "POST") { const b = await corpo(req); if (typeof b.colore === "string" && /^(#[0-9a-f]{6})?$/i.test(b.colore)) fai("UPDATE utenti SET colore=? WHERE id=?", b.colore, c.id); return json({ ok: true, io: vista(utente(c.id)!) }); }
    if (via === "/api/profili" && m === "GET") return json({ profili: tutti<Utente>("SELECT id, nome, ruolo, colore, creato, provvisorio FROM utenti ORDER BY creato").map(vista) });
    if (via === "/api/profili" && m === "POST") { // chi gestisce crea il profilo di un'altra persona: il PIN è provvisorio e al primo accesso lei sceglie il suo
      serveCapo(req); const b = await corpo(req), nome = riga(b.nome, 40); if (nome.length < 2) return json({ errore: "Scrivi il nome della persona" }, 400);
      if (nUtenti() >= cfg.maxProfili) return json({ errore: `Ci sono già ${cfg.maxProfili} profili` }, 409);
      if (uno("SELECT 1 FROM utenti WHERE chiave=?", chiaveNome(nome))) return json({ errore: "Questo nome c’è già: aggiungi l’iniziale del cognome" }, 409);
      const pin = String(b.pin || "") || pinCaso(), male = pinOk(pin); if (male) return json({ errore: male }, 400);
      const uid = id(8), ruolo = b.ruolo === "capo" ? "capo" : "membro"; fai("INSERT INTO utenti(id,nome,chiave,ruolo,pin,colore,creato,provvisorio) VALUES(?,?,?,?,?,?,?,1)", uid, nome, chiaveNome(nome), ruolo, await Bun.password.hash(pin, { algorithm: "argon2id" }), "", Date.now());
      registra(c.id, "profilo-creato", nome); return json({ ok: true, profilo: vista(utente(uid)!), pin });
    }
    if (via === "/api/pin" && m === "POST") {
      const b = await corpo(req), r = uno<{ pin: string; provvisorio: number }>("SELECT pin, provvisorio FROM utenti WHERE id=?", c.id)!;
      if (!r.provvisorio && !(await Bun.password.verify(String(b.vecchio || ""), r.pin))) { if (fAccesso.conta(ip)) anomalia("pin-sbagliati", "Cambio PIN con tanti tentativi sbagliati"); return json({ errore: "Il PIN attuale è sbagliato" }, 401); }
      const male = pinOk(String(b.nuovo || "")); if (male) return json({ errore: male }, 400);
      if (r.provvisorio && (await Bun.password.verify(String(b.nuovo), r.pin))) return json({ errore: "Scegli un PIN diverso da quello provvisorio" }, 400);
      fai("UPDATE utenti SET pin=?, provvisorio=0 WHERE id=?", await Bun.password.hash(String(b.nuovo), { algorithm: "argon2id" }), c.id); fai("DELETE FROM sessioni WHERE uid=? AND h<>?", c.id, c.h); registra(c.id, "pin-cambiato");
      return json({ ok: true });
    }
    if (via === "/api/avvisi" && m === "GET") return json({ avvisi: tutti("SELECT id, titolo, testo, link, quando, letto FROM avvisi WHERE uid=? ORDER BY quando DESC LIMIT 60", c.id) });
    if (via === "/api/avvisi/letti" && m === "POST") { fai("UPDATE avvisi SET letto=1 WHERE uid=?", c.id); return json({ ok: true }); }
    if (via === "/api/push" && m === "POST") {
      const b = await corpo(req, 4000), s = b.sub; if (!s || typeof s.endpoint !== "string" || !/^https:\/\//.test(s.endpoint) || !s.keys?.p256dh || !s.keys?.auth) return json({ errore: "Iscrizione alle notifiche non valida" }, 400);
      fai("INSERT INTO push(endpoint,uid,dati,creato) VALUES(?,?,?,?) ON CONFLICT(endpoint) DO UPDATE SET uid=excluded.uid, dati=excluded.dati", s.endpoint.slice(0, 600), c.id, JSON.stringify({ endpoint: s.endpoint, keys: { p256dh: String(s.keys.p256dh).slice(0, 200), auth: String(s.keys.auth).slice(0, 100) } }), Date.now());
      return json({ ok: true });
    }
    if (via === "/api/io/elimina" && m === "POST") { // chiunque può eliminare il suo account; se è l'unico che gestisce, prima passa la gestione a un altro
      const b = await corpo(req), r = uno<{ pin: string }>("SELECT pin FROM utenti WHERE id=?", c.id)!; if (fAccesso.pieno(ip)) return json({ errore: "Troppi tentativi: riprova tra 15 minuti" }, 429);
      if (!(await Bun.password.verify(String(b.pin || ""), r.pin))) { fAccesso.conta(ip); return json({ errore: "Il PIN è sbagliato" }, 401); }
      if (c.ruolo === "capo" && capi().length <= 1) return json({ errore: nUtenti() > 1 ? "Sei l’unico che gestisce l’app: prima fai gestire l’app a un’altra persona" : "Sei l’unico profilo dell’app: per eliminarlo scrivi a Dama Group dalla pagina Assistenza" }, 409);
      via1(c.id); registra("", "account-eliminato"); return json({ ok: true }, 200, { "Set-Cookie": esci });
    }
    if (via === "/api/push/prova" && m === "POST") { avvisa(c.id, "Notifiche attive", `Da ora ${cfg.nome} ti avvisa qui.`); return json({ ok: true }); }
    if (via === "/api/foto" && (m === "POST" || m === "DELETE")) { if (m === "DELETE") return json({ foto: I.togliFoto(c.id) }); const d = new Uint8Array(await req.arrayBuffer()); return json({ foto: I.mettiFoto(c.id, d) }); }
    /* solo chi gestisce l'app */
    if (via === "/api/inviti" && m === "POST") {
      serveCapo(req); const b = await corpo(req); if (nUtenti() >= cfg.maxProfili) return json({ errore: `Ci sono già ${cfg.maxProfili} profili` }, 409);
      fai("DELETE FROM inviti WHERE scade<?", Date.now()); const cod = codice8(); fai("INSERT INTO inviti(h,ruolo,da,creato,scade) VALUES(?,?,?,?,?)", sha(cod), b.ruolo === "capo" ? "capo" : "membro", c.id, Date.now(), Date.now() + 7 * GIORNO);
      registra(c.id, "invito-creato"); return json({ codice: cod.slice(0, 4) + "-" + cod.slice(4), scade: Date.now() + 7 * GIORNO });
    }
    const mp = via.match(/^\/api\/profili\/([a-f0-9]{16})$/);
    if (mp && (m === "DELETE" || m === "POST")) {
      serveCapo(req); const u = utente(mp[1]); if (!u) return json({ errore: "Profilo non trovato" }, 404);
      if (m === "POST") { const b = await corpo(req);
        if (b.pinNuovo) { // PIN dimenticato: chi gestisce ne dà uno provvisorio (solo ai profili che non gestiscono) e i telefoni collegati escono
          if (u.ruolo === "capo") return json({ errore: "Il PIN di chi gestisce lo cambia solo lui, dal suo profilo" }, 403);
          const pin = pinCaso(); fai("UPDATE utenti SET pin=?, provvisorio=1, sbagli=0, blocco=0 WHERE id=?", await Bun.password.hash(pin, { algorithm: "argon2id" }), u.id); fai("DELETE FROM sessioni WHERE uid=?", u.id); registra(c.id, "pin-provvisorio", u.nome); return json({ ok: true, pin });
        }
        const ruolo = b.ruolo === "capo" ? "capo" : "membro"; if (u.ruolo === "capo" && ruolo === "membro" && capi().length <= 1) return json({ errore: "Serve almeno un profilo che gestisce l’app" }, 409); fai("UPDATE utenti SET ruolo=? WHERE id=?", ruolo, u.id); return json({ ok: true }); }
      if (u.ruolo === "capo" && capi().length <= 1) return json({ errore: "Non puoi eliminare l’unico profilo che gestisce l’app" }, 409);
      via1(u.id); registra(c.id, "profilo-eliminato", u.nome);
      return json({ ok: true });
    }
    if (via === "/api/registro" && m === "GET") { serveCapo(req); return json({ registro: tutti("SELECT quando, uid, azione, dettagli FROM registro ORDER BY id DESC LIMIT 150").map((r: any) => ({ ...r, nome: r.uid ? utente(r.uid)?.nome || "" : "" })) }); }
    if (via === "/api/copia" && m === "POST") { serveCapo(req); return json(copia()); }
    return null;
  }

  return { db, uno, tutti, fai, conf, metti, json, corpo, chi, serveChi, serveCapo, comuni, statico, freno, ipDi, avvisa, avvisaCapi, registra, anomalia, utente, copia, SICURE, Errore, vista, insieme: I, gruppo: G };
}

/** ultimi errori imprevisti del server, per la pagina Anomalie della Centrale: senza dati personali (via senza codici, niente email né numeri) */
const ERRORI: { quando: number; dove: string; cosa: string; n: number }[] = [];
const AVVIATO = Date.now();
export function segnaErrore(dove: string, e: any) {
  const via = dove.split("?")[0].split("/").map((p) => (p.length >= 12 || /\d{3,}/.test(p) ? ":id" : p)).join("/").slice(0, 80);
  const cosa = String(e?.name ? `${e.name}: ${e.message}` : e).replace(/[\w.+-]+@[\w-]+\.[\w.-]+/g, "…").replace(/\d{3,}/g, "…").replace(/(['"]).*?\1/g, "…").slice(0, 120);
  const x = ERRORI.find((y) => y.dove === via && y.cosa === cosa);
  if (x) { x.n++; x.quando = Date.now(); } else { ERRORI.push({ quando: Date.now(), dove: via, cosa, n: 1 }); if (ERRORI.length > 40) ERRORI.shift(); }
}
export const erroriRecenti = () => ERRORI.filter((x) => x.quando > Date.now() - GIORNO).sort((a, b) => b.quando - a.quando).slice(0, 5).map((x) => ({ ...x }));

/** gestisce gli errori lanciati con no(): sempre una risposta chiara, mai i dettagli interni */
export function sbaglio(e: any, json: (o: unknown, s?: number) => Response, dove = "?") {
  if (e instanceof Errore) return json({ errore: e.message }, e.stato);
  if (e && typeof e.stato === "number") return json({ errore: String(e.message || "Errore") }, e.stato);
  console.error(e); segnaErrore(dove, e); return json({ errore: "Qualcosa non è andato: riprova tra poco" }, 500);
}
