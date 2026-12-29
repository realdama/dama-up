// Alfanauti Club: server Bun + SQLite. I dati stanno nel volume /data.
// Ogni richiesta che cambia qualcosa passa da qui: prezzi, sconti e permessi si calcolano sul server, mai sul telefono.
import { cassetta } from "./cassetta.ts";
import { cartellino } from "./cartellino.ts";
import { notifiche } from "./notifiche.ts";
import { insieme, passwordDebole, apparecchio, emailOk } from "./insieme.mjs";
import { vocali, pulito, testata, testoVoce, MAX as VOCE_MAX } from "./vocali.mjs";
import { scudo } from "./scudo.mjs";
import { gruppo } from "./gruppo.mjs";
import { TESTI, chiVede } from "./gruppo-testi.mjs";
import { collegata } from "./collegata.ts";
import { Database } from "bun:sqlite";
import { mkdirSync, existsSync, readdirSync, statSync, unlinkSync, readFileSync, renameSync } from "node:fs";
import { join, extname } from "node:path";
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { TESSERE, EVENTI_INIZIALI, GADGET_INIZIALI, IMPOSTAZIONI_INIZIALI, PASSAPORTO } from "./public/js/club.js";
import { PELLEGRINAGGIO, QUIZ } from "./public/js/storia.js";

const ROOT = import.meta.dir;
const PUB = join(ROOT, "public");
const PORT = Number(Bun.env.PORT || 3000);
const ON_RAILWAY = !!(Bun.env.RAILWAY_ENVIRONMENT_NAME || Bun.env.RAILWAY_PROJECT_ID);
if (ON_RAILWAY && !Bun.env.DATA_DIR && !existsSync("/data")) {
  console.error("ERRORE: manca il volume /data. Senza volume i dati sparirebbero a ogni aggiornamento: mi fermo.");
  process.exit(1);
}
const DATA = Bun.env.DATA_DIR || (existsSync("/data") ? "/data" : join(ROOT, ".data"));
const MEDIA = join(DATA, "media"), BACKUP = join(DATA, "backup");
for (const d of [DATA, MEDIA, BACKUP]) mkdirSync(d, { recursive: true });

const RELEASE = "1.0 definitiva"; // la versione che si legge nell’app, in /health e nella Centrale
const DAY = 86400000, SESSIONE = 180 * DAY, STARTED = Date.now();
const sha = (s: string) => createHash("sha256").update(s).digest("hex");

/* ---------------- archivio ---------------- */
const db = new Database(join(DATA, "alfanauti.sqlite"), { create: true });
db.exec(`PRAGMA journal_mode=WAL; PRAGMA synchronous=NORMAL; PRAGMA busy_timeout=5000; PRAGMA foreign_keys=OFF;
CREATE TABLE IF NOT EXISTS meta(k TEXT PRIMARY KEY, v TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS utenti(id TEXT PRIMARY KEY, nome TEXT NOT NULL, sopra TEXT NOT NULL DEFAULT '', email TEXT NOT NULL UNIQUE, pass TEXT NOT NULL, ruolo TEXT NOT NULL DEFAULT 'socio',
  tel TEXT NOT NULL DEFAULT '', citta TEXT NOT NULL DEFAULT '', nascita TEXT NOT NULL DEFAULT '', foto TEXT NOT NULL DEFAULT '', invito TEXT NOT NULL UNIQUE, portato TEXT NOT NULL DEFAULT '', classifica INTEGER NOT NULL DEFAULT 0, spunte TEXT NOT NULL DEFAULT '{}', creato INTEGER NOT NULL, visto INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS sessioni(h TEXT PRIMARY KEY, utente TEXT NOT NULL, scade INTEGER NOT NULL, visto INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS tentativi(k TEXT PRIMARY KEY, n INTEGER NOT NULL, reset INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS vocali(msg TEXT PRIMARY KEY, file TEXT NOT NULL, sec INTEGER NOT NULL, onda TEXT NOT NULL DEFAULT '');
CREATE TABLE IF NOT EXISTS tessere(id TEXT PRIMARY KEY, utente TEXT NOT NULL, tipo TEXT NOT NULL, anno INTEGER NOT NULL, stato TEXT NOT NULL, numero INTEGER, importo REAL NOT NULL DEFAULT 0, causale TEXT NOT NULL, codice TEXT NOT NULL UNIQUE,
  genitore TEXT NOT NULL DEFAULT '', albo INTEGER NOT NULL DEFAULT 0, nota TEXT NOT NULL DEFAULT '', creato INTEGER NOT NULL, dichiarato INTEGER, confermato INTEGER, da TEXT);
CREATE INDEX IF NOT EXISTS tessere_utente ON tessere(utente);
CREATE TABLE IF NOT EXISTS eventi(id TEXT PRIMARY KEY, dati TEXT NOT NULL, ordine INTEGER NOT NULL, agg INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS adesioni(evento TEXT NOT NULL, utente TEXT NOT NULL, persone INTEGER NOT NULL DEFAULT 1, creato INTEGER NOT NULL, PRIMARY KEY(evento, utente));
CREATE TABLE IF NOT EXISTS timbri(evento TEXT NOT NULL, utente TEXT NOT NULL, creato INTEGER NOT NULL, da TEXT, PRIMARY KEY(evento, utente));
CREATE TABLE IF NOT EXISTS gadget(id TEXT PRIMARY KEY, dati TEXT NOT NULL, ordine INTEGER NOT NULL, agg INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS ordini(id TEXT PRIMARY KEY, utente TEXT NOT NULL, gadget TEXT NOT NULL, nome TEXT NOT NULL, taglia TEXT NOT NULL DEFAULT '', colore TEXT NOT NULL DEFAULT '', qta INTEGER NOT NULL, prezzo REAL, sconto REAL NOT NULL DEFAULT 0, totale REAL, stato TEXT NOT NULL, causale TEXT NOT NULL, creato INTEGER NOT NULL, agg INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS partner(id TEXT PRIMARY KEY, dati TEXT NOT NULL, agg INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS avvisi(id TEXT PRIMARY KEY, titolo TEXT NOT NULL, testo TEXT NOT NULL, foto TEXT NOT NULL DEFAULT '', soci INTEGER NOT NULL DEFAULT 0, da TEXT NOT NULL DEFAULT '', creato INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS cuori(avviso TEXT NOT NULL, utente TEXT NOT NULL, PRIMARY KEY(avviso, utente));
CREATE TABLE IF NOT EXISTS garage(id TEXT PRIMARY KEY, utente TEXT NOT NULL, modello TEXT NOT NULL, anno TEXT NOT NULL DEFAULT '', nome TEXT NOT NULL DEFAULT '', testo TEXT NOT NULL DEFAULT '', foto TEXT NOT NULL DEFAULT '', creato INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS messaggi(id TEXT PRIMARY KEY, utente TEXT NOT NULL, staff INTEGER NOT NULL DEFAULT 0, testo TEXT NOT NULL, letto INTEGER NOT NULL DEFAULT 0, creato INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS quiz(utente TEXT PRIMARY KEY, punti INTEGER NOT NULL, creato INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS recuperi(id TEXT PRIMARY KEY, utente TEXT NOT NULL, codice TEXT NOT NULL DEFAULT '', scade INTEGER NOT NULL DEFAULT 0, creato INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS registro(id INTEGER PRIMARY KEY AUTOINCREMENT, ts INTEGER NOT NULL, chi TEXT NOT NULL, cosa TEXT NOT NULL);
-- tessere fatte dal Presidente e non ancora collegate a un iscritto: il socio le collega con il codice
CREATE TABLE IF NOT EXISTS pronte(id TEXT PRIMARY KEY, nome TEXT NOT NULL, tipo TEXT NOT NULL, anno INTEGER NOT NULL, numero INTEGER NOT NULL, importo REAL NOT NULL DEFAULT 0, codice TEXT NOT NULL UNIQUE, tel TEXT NOT NULL DEFAULT '', causale TEXT NOT NULL, creato INTEGER NOT NULL, da TEXT NOT NULL);`);

// da quale telefono è aperto il profilo e da quando (dal 24/12/2026)
{ const c = (db.query("PRAGMA table_info(sessioni)").all() as any[]).map((x) => x.name); if (!c.includes("nome")) db.exec("ALTER TABLE sessioni ADD COLUMN nome TEXT NOT NULL DEFAULT ''"); if (!c.includes("creata")) db.exec("ALTER TABLE sessioni ADD COLUMN creata INTEGER NOT NULL DEFAULT 0"); }

const q = (sql: string) => db.query(sql);
const uno = (sql: string, ...a: any[]) => q(sql).get(...a) as any;
const tutti = (sql: string, ...a: any[]) => q(sql).all(...a) as any[];
const fai = (sql: string, ...a: any[]) => q(sql).run(...a);
const metaGet = (k: string) => uno("SELECT v FROM meta WHERE k=?", k)?.v as string | undefined;
const metaSet = (k: string, v: string) => fai("INSERT INTO meta(k,v) VALUES(?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v", k, v);
const nid = () => randomBytes(9).toString("base64url");
const ALFA = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
const codice = (n: number) => Array.from(randomBytes(n), (b) => ALFA[b % ALFA.length]).join("");
const logga = (chi: string, cosa: string) => { fai("INSERT INTO registro(ts,chi,cosa) VALUES(?,?,?)", Date.now(), chi, cosa.slice(0, 300)); };

let IMP: any;
function leggiImp() {
  let s: any = {}; try { s = JSON.parse(metaGet("impostazioni") || "{}"); } catch {}
  IMP = { ...IMPOSTAZIONI_INIZIALI, ...s, quote: { ...IMPOSTAZIONI_INIZIALI.quote, ...(s.quote || {}) }, sconti: { ...IMPOSTAZIONI_INIZIALI.sconti, ...(s.sconti || {}) } };
}
leggiImp();
// Cecco presidente onorario (richiesta del Presidente, 23/12/2026): si aggiunge la carica una volta sola, senza toccare i nomi già scritti.
if (!metaGet("cariche-onorario-v1")) {
  let s: any = {}; try { s = JSON.parse(metaGet("impostazioni") || "{}"); } catch {}
  if (Array.isArray(s.cariche)) {
    if (!s.cariche.some((c: any) => c[0] === "Presidente onorario")) s.cariche.splice(s.cariche.findIndex((c: any) => c[0] === "Presidente") + 1, 0, ["Presidente onorario", "Cecco"]);
    const v = s.cariche.find((c: any) => c[0] === "Vicepresidente"); if (v && !v[1]) v[1] = "Ciminiera";
    metaSet("impostazioni", JSON.stringify(s)); leggiImp();
  }
  metaSet("cariche-onorario-v1", "1");
}

if (!metaGet("seminato")) {
  db.transaction(() => {
    EVENTI_INIZIALI.forEach((e: any, i: number) => fai("INSERT INTO eventi VALUES(?,?,?,?)", nid(), JSON.stringify({ luogo: "", data: "", ora: "", prezzo: null, posti: null, stato: "previsto", ...e }), i, Date.now()));
    GADGET_INIZIALI.forEach((g: any, i: number) => fai("INSERT INTO gadget VALUES(?,?,?,?)", nid(), JSON.stringify({ attivo: true, foto: "", ...g }), i, Date.now()));
    fai("INSERT INTO avvisi VALUES(?,?,?,?,?,?,?)", nid(), "L’app del club è online", "Scegliete la tessera, guardate le tappe dell’anno e provate il quiz dell’alfista. Le date dei raduni le trovate qui appena sono fissate.", "", 0, "Alfanauti Club", Date.now());
    metaSet("seminato", new Date().toISOString());
  })();
}

let V = Number(metaGet("v") || 1);
const ascolto = new Map<ReadableStreamDefaultController, string>();
const enc = new TextEncoder();
function cambia() {
  V++; metaSet("v", String(V));
  const m = enc.encode(`data: ${V}\n\n`);
  for (const [c] of ascolto) { try { c.enqueue(m); } catch { ascolto.delete(c); } }
}

/* ---------------- risposte ---------------- */
const SEC: Record<string, string> = {
  "X-Content-Type-Options": "nosniff", "Referrer-Policy": "no-referrer", "X-Frame-Options": "DENY", "Permissions-Policy": "camera=(self), microphone=(self), geolocation=()",
  "Content-Security-Policy": "default-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; script-src 'self'; connect-src 'self'; media-src 'self' blob:; font-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",
  "Strict-Transport-Security": "max-age=31536000", "Cross-Origin-Opener-Policy": "same-origin",
};
const NOSTORE = { ...SEC, "Cache-Control": "no-store" };
class Stop extends Error { constructor(public stato: number, m: string) { super(m); } }
const no = (m: string, stato = 400): never => { throw new Stop(stato, m); };
const json = (o: any, stato = 200, h: Record<string, string> = {}) => new Response(JSON.stringify(o), { status: stato, headers: { ...NOSTORE, "Content-Type": "application/json; charset=utf-8", ...h } });

/* ---------------- controlli sui dati ---------------- */
const testo = (v: any, max: number, campo = "", min = 0) => {
  const s = typeof v === "string" ? v.replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, "").trim() : "";
  if (s.length < min) no(campo ? `Compila il campo «${campo}»` : "Manca un dato");
  if (s.length > max) no(`${campo || "Testo"}: massimo ${max} caratteri`);
  return s;
};
const intero = (v: any, min: number, max: number, def: number | null = null) => { const n = Math.round(Number(v)); if (v === "" || v == null || !Number.isFinite(n)) return def; return Math.min(max, Math.max(min, n)); };
const soldi = (v: any) => { if (v === "" || v == null) return null; const n = Number(String(v).replace(",", ".")); if (!Number.isFinite(n) || n < 0 || n > 100000) no("Importo non valido"); return Math.round(n * 100) / 100; };
const data = (v: any) => { const s = String(v || ""); return /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s)) ? s : ""; };
const fotoOk = (v: any) => (/^\/media\/[a-f0-9]{32}\.(webp|jpg|png)$/.test(String(v || "")) ? String(v) : "");
const linkOk = (v: any) => { const s = testo(v, 200); return /^https:\/\/[^\s"'<>]+$/.test(s) ? s : ""; };
const email = (v: any) => { const s = testo(v, 120, "E-mail", 5).toLowerCase(); if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s)) no("L’indirizzo e-mail non è valido"); return s; };
/** "" se la password va bene, altrimenti la frase da mostrare */
const passwordMale = (v: any, ...nomi: string[]) => (typeof v !== "string" || v.length < 8 ? "La password deve avere almeno 8 caratteri" : v.length > 200 ? "Password troppo lunga" : passwordDebole(v, ...nomi) ? "Questa password si indovina subito: scegline un’altra, per esempio tre parole a caso" : "");
const parola = (v: any, ...nomi: string[]) => { const m = passwordMale(v, ...nomi); if (m) no(m); return v as string; };
const oggi = () => new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Rome" }).format(new Date());
const annoVero = () => Number(oggi().slice(0, 4));
const eta = (nascita: string, al = oggi()) => { if (!nascita) return null; const [a, m, g] = nascita.split("-").map(Number), [A, M, G] = al.split("-").map(Number); return A - a - (M < m || (M === m && G < g) ? 1 : 0); };

/* ---------------- accessi ---------------- */
function ip(req: Request, srv: any) {
  const real = (req.headers.get("x-real-ip") || "").trim();
  const fwd = (req.headers.get("x-forwarded-for") || "").split(",").map((x) => x.trim()).filter(Boolean).pop() || "";
  return (real || fwd || srv?.requestIP?.(req)?.address || "?").slice(0, 80);
}
const bloccato = (k: string, max: number) => { const r = uno("SELECT n, reset FROM tentativi WHERE k=?", k); return !!r && r.reset > Date.now() && r.n >= max; };
function conta(k: string, min = 15) {
  const now = Date.now(), r = uno("SELECT n, reset FROM tentativi WHERE k=?", k);
  if (!r || r.reset <= now) fai("INSERT INTO tentativi VALUES(?,1,?) ON CONFLICT(k) DO UPDATE SET n=1, reset=excluded.reset", k, now + min * 60000);
  else fai("UPDATE tentativi SET n=n+1 WHERE k=?", k);
}
function limite(k: string, max: number, min = 15, m = "Troppi tentativi. Riprova tra un po’.") { if (bloccato(k, max)) no(m, 429); conta(k, min); }
const gettone = (req: Request) => /(?:^|;\s*)ac_s=([a-f0-9]{64})/.exec(req.headers.get("cookie") || "")?.[1] || "";
function chi(req: Request) {
  const g = gettone(req); if (!g) return null;
  const h = sha(g), s = uno("SELECT s.h, s.scade, s.visto AS sv, u.* FROM sessioni s JOIN utenti u ON u.id=s.utente WHERE s.h=?", h);
  if (!s || s.scade < Date.now()) return null;
  const now = Date.now();
  if (now - s.sv > 60000) { fai("UPDATE sessioni SET visto=?, scade=? WHERE h=?", now, now + SESSIONE, h); fai("UPDATE utenti SET visto=? WHERE id=?", now, s.id); }
  return s;
}
const biscotto = (req: Request, url: URL, v: string, eta: number) => `ac_s=${v}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${eta}${(req.headers.get("x-forwarded-proto") || url.protocol.replace(":", "")) === "https" ? "; Secure" : ""}`;
function entra(req: Request, url: URL, utente: string, dispositivo: any = "", altro: any = {}) {
  const g = randomBytes(32).toString("hex"), now = Date.now(), h = sha(g), nome = apparecchio(req.headers.get("user-agent") || "");
  fai("INSERT INTO sessioni(h,utente,scade,visto,nome,creata) VALUES(?,?,?,?,?,?)", h, utente, now + SESSIONE, now, nome, now);
  INS.accesso(utente, h, nome, dispositivo); // se il telefono è nuovo, gli altri suoi telefoni lo sanno
  return json({ ok: true, ...altro }, 200, { "Set-Cookie": biscotto(req, url, g, SESSIONE / 1000) });
}
const staff = (u: any) => u.ruolo === "staff" || u.ruolo === "presidente";
const soloStaff = (u: any) => { if (!staff(u)) no("Questa parte è riservata al Presidente e al suo staff", 403); };
const soloPres = (u: any) => { if (u.ruolo !== "presidente") no("Solo il Presidente può farlo", 403); };
const pubblico = (u: any) => (u.sopra || u.nome.split(" ")[0] || "Socio").slice(0, 30);

/* ---------------- tessere ---------------- */
const ORDINE = ["president", "fondatore", "racing", "pro", "expert", "junior", "friend"];
const annoSociale = () => Math.max(annoVero(), Number(IMP.anno) || 0);
const tipoOk = (t: any) => { if (!TESSERE.some((x: any) => x.id === t)) no("Tessera sconosciuta"); return t as string; };
function nuovoNumero(tipo: string) {
  if (tipo === "president") return 1;
  const r = tipo === "friend" ? uno("SELECT MAX(numero) AS m FROM tessere WHERE tipo='friend'") : uno("SELECT MAX(numero) AS m FROM tessere WHERE tipo<>'friend'");
  const q = tipo === "friend" ? null : uno("SELECT MAX(numero) AS m FROM pronte");
  return Math.max(tipo === "friend" ? 0 : 1, r?.m || 0, q?.m || 0) + 1;
}
const CAMPI = "INSERT INTO tessere(id,utente,tipo,anno,stato,numero,importo,causale,codice,genitore,albo,nota,creato,dichiarato,confermato,da) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)";
const bello = (c: string) => c.slice(0, 4) + "-" + c.slice(4);
const causale = (p: string) => `${p}${String(annoSociale()).slice(2)}-${codice(4)}`;
function assicuraTessera(u: any) {
  // Il President ha sempre la N° 001; tutti gli altri partono dalla Friend, gratis.
  const A = annoSociale(), tipo = u.ruolo === "presidente" ? "president" : "friend";
  const c = uno("SELECT id FROM tessere WHERE utente=? AND stato='attiva' AND anno>=? " + (tipo === "president" ? "AND tipo='president' " : "") + "LIMIT 1", u.id, annoVero());
  if (c) return false;
  fai(CAMPI, nid(), u.id, tipo, A, "attiva", nuovoNumero(tipo), 0, causale("AC"), codice(16), "", 0, "", Date.now(), null, Date.now(), "");
  return true;
}
function attive(utente: string) {
  return tutti("SELECT * FROM tessere WHERE utente=? AND stato='attiva' AND anno>=?", utente, annoVero()).sort((a, b) => ORDINE.indexOf(a.tipo) - ORDINE.indexOf(b.tipo));
}
const tipoDi = (utente: string) => attive(utente)[0]?.tipo || "friend";
const socio = (utente: string) => tipoDi(utente) !== "friend";
function attiva(t: any, da: string) {
  db.transaction(() => {
    // la tessera che c'era prima lascia il posto a quella nuova e, se era già numerata, le passa il numero
    const prima = attive(t.utente).find((x) => x.tipo !== "friend" && x.id !== t.id);
    fai("UPDATE tessere SET stato='sostituita' WHERE utente=? AND stato='attiva' AND id<>?", t.utente, t.id);
    fai("UPDATE tessere SET stato='attiva', numero=?, confermato=?, da=? WHERE id=?", t.numero || prima?.numero || nuovoNumero(t.tipo), Date.now(), da, t.id);
  })();
}

/* ---------------- fotografia dei dati per chi guarda ---------------- */
const righe = (t: string) => tutti(`SELECT * FROM ${t} ORDER BY ordine`).map((r) => ({ id: r.id, ordine: r.ordine, ...JSON.parse(r.dati) }));
const pubTessera = (t: any) => ({ id: t.id, tipo: t.tipo, anno: t.anno, stato: t.stato, numero: t.numero, importo: t.importo, causale: t.causale, codice: t.stato === "attiva" ? t.codice : "", genitore: t.genitore, albo: !!t.albo, nota: t.nota, creato: t.creato });
function dati(u: any) {
  const st = u && staff(u), sonoSocio = u && (st || socio(u.id));
  const ade = new Map(tutti("SELECT evento, SUM(persone) AS n FROM adesioni GROUP BY evento").map((r) => [r.evento, r.n]));
  const mie = u ? new Map(tutti("SELECT evento, persone FROM adesioni WHERE utente=?", u.id).map((r) => [r.evento, r.persone])) : new Map();
  const timbri = u ? tutti("SELECT evento, creato FROM timbri WHERE utente=?", u.id) : [];
  const pren = new Map(tutti("SELECT gadget, SUM(qta) AS n FROM ordini WHERE stato<>'annullato' GROUP BY gadget").map((r) => [r.gadget, r.n]));
  const cuori = new Map(tutti("SELECT avviso, COUNT(*) AS n FROM cuori GROUP BY avviso").map((r) => [r.avviso, r.n]));
  const miei = u ? new Set(tutti("SELECT avviso FROM cuori WHERE utente=?", u.id).map((r) => r.avviso)) : new Set();
  const A = annoVero();
  const o: any = {
    v: V, app: VERSIONE, release: RELEASE, gr: Number(metaGet("gruppo") || 0), oggi: oggi(), annoSociale: annoSociale(),
    conf: { paypal: IMP.paypal, iscrizioni: !!IMP.iscrizioni, quote: IMP.quote, sconti: IMP.sconti, benvenuto: IMP.benvenuto, cariche: (IMP.cariche || []).filter((c: any) => c[1]), titolare: IMP.titolare, contatto: IMP.contatto, presidente: !!metaGet("presidente"), push: PUSH.chiave },
    eventi: righe("eventi").map((e) => ({ ...e, iscritti: ade.get(e.id) || 0, io: mie.get(e.id) || 0, timbro: timbri.some((t) => t.evento === e.id) })),
    gadget: righe("gadget").filter((g) => g.attivo || st).map((g) => ({ ...g, prenotati: pren.get(g.id) || 0 })),
    partner: tutti("SELECT * FROM partner ORDER BY agg").map((p) => ({ id: p.id, ...JSON.parse(p.dati) })),
    avvisi: tutti("SELECT * FROM avvisi ORDER BY creato DESC LIMIT 60").filter((a) => !a.soci || sonoSocio).map((a) => ({ ...a, soci: !!a.soci, cuori: cuori.get(a.id) || 0, mio: miei.has(a.id) })),
    albo: tutti("SELECT u.nome, t.numero FROM tessere t JOIN utenti u ON u.id=t.utente WHERE t.tipo='fondatore' AND t.stato='attiva' AND t.albo=1 ORDER BY t.numero"),
    soci: uno("SELECT COUNT(DISTINCT utente) AS n FROM tessere WHERE stato='attiva' AND tipo<>'friend' AND anno>=?", A).n,
  };
  if (!u) return o;
  o.io = { id: u.id, nome: u.nome, sopra: u.sopra, email: u.email, tel: u.tel, citta: u.citta, nascita: u.nascita, foto: u.foto, ruolo: u.ruolo, invito: u.invito, classifica: !!u.classifica, spunte: JSON.parse(u.spunte || "{}"), portati: uno("SELECT COUNT(*) AS n FROM utenti p WHERE p.portato=? AND EXISTS(SELECT 1 FROM tessere t WHERE t.utente=p.id AND t.stato='attiva' AND t.tipo<>'friend')", u.id).n };
  const mieT = tutti("SELECT * FROM tessere WHERE utente=? AND stato<>'sostituita' ORDER BY creato DESC", u.id);
  o.tessera = attive(u.id).map(pubTessera)[0] || null;
  o.richiesta = mieT.filter((t) => ["attesa", "dapagare", "verifica", "rifiutata"].includes(t.stato)).map(pubTessera)[0] || null;
  if (o.richiesta?.stato === "rifiutata" && o.tessera && o.tessera.tipo !== "friend") o.richiesta = null;
  o.timbri = timbri;
  o.ordini = tutti("SELECT * FROM ordini WHERE utente=? ORDER BY creato DESC", u.id);
  o.messaggi = conVoce(tutti("SELECT id, staff, testo, letto, creato FROM messaggi WHERE utente=? ORDER BY creato", u.id).slice(-200));
  o.garage = tutti("SELECT g.*, u.nome AS un, u.sopra AS us FROM garage g JOIN utenti u ON u.id=g.utente ORDER BY g.creato DESC LIMIT 200").map((g) => ({ id: g.id, mio: g.utente === u.id, modello: g.modello, anno: g.anno, nome: g.nome, testo: g.testo, foto: g.foto, di: pubblico({ nome: g.un, sopra: g.us }), chi: g.utente, tipo: tipoDi(g.utente) }));
  o.classifica = tutti("SELECT u.id, u.nome, u.sopra, COUNT(*) AS n, MAX(t.creato) AS ult FROM timbri t JOIN utenti u ON u.id=t.utente WHERE u.classifica=1 AND t.creato>=? GROUP BY u.id ORDER BY n DESC, ult ASC LIMIT 20", Date.parse(A + "-01-01")).map((r) => ({ nome: pubblico(r), n: r.n, io: r.id === u.id }));
  o.quiz = { mio: uno("SELECT punti FROM quiz WHERE utente=?", u.id)?.punti ?? null, top: tutti("SELECT u.id, u.nome, u.sopra, q.punti FROM quiz q JOIN utenti u ON u.id=q.utente WHERE u.classifica=1 ORDER BY q.punti DESC, q.creato ASC LIMIT 10").map((r) => ({ nome: pubblico(r), punti: r.punti, io: r.id === u.id })) };
  if (st) o.plancia = plancia(u);
  return o;
}
const laCassa = () => ({
  quote: uno("SELECT COALESCE(SUM(importo),0) AS s FROM tessere WHERE confermato IS NOT NULL AND importo>0 AND stato IN ('attiva','sostituita') AND anno=?", annoSociale()).s + uno("SELECT COALESCE(SUM(importo),0) AS s FROM pronte WHERE anno=?", annoSociale()).s,
  ordini: uno("SELECT COALESCE(SUM(totale),0) AS s FROM ordini WHERE stato IN ('pagato','consegnato')").s,
  attesa: uno("SELECT COALESCE(SUM(importo),0) AS s FROM tessere WHERE stato IN ('dapagare','verifica')").s + uno("SELECT COALESCE(SUM(totale),0) AS s FROM ordini WHERE stato IN ('dapagare','verifica')").s,
});
function plancia(u: any) {
  const A = annoVero(), us = tutti("SELECT * FROM utenti ORDER BY creato");
  const nomi = new Map(us.map((x) => [x.id, x]));
  const con = (r: any) => ({ ...r, chi: nomi.get(r.utente)?.nome || "Socio cancellato", tel: nomi.get(r.utente)?.tel || "", email: nomi.get(r.utente)?.email || "" });
  const ric = tutti("SELECT * FROM tessere WHERE stato IN ('attesa','dapagare','verifica') ORDER BY creato").map((t) => ({ ...con(pubTessera(t)), utente: t.utente, chi: nomi.get(t.utente)?.nome || "", tel: nomi.get(t.utente)?.tel || "", email: nomi.get(t.utente)?.email || "", nascita: nomi.get(t.utente)?.nascita || "", eta: eta(nomi.get(t.utente)?.nascita || "") }));
  const att = new Map<string, any>(); for (const x of us) att.set(x.id, attive(x.id)[0]);
  return {
    richieste: ric,
    ordini: tutti("SELECT * FROM ordini ORDER BY creato DESC LIMIT 500").map(con),
    soci: us.map((x) => ({ id: x.id, nome: x.nome, sopra: x.sopra, email: x.email, tel: x.tel, citta: x.citta, ruolo: x.ruolo, nascita: x.nascita, creato: x.creato, visto: x.visto, tessera: att.get(x.id) ? { tipo: att.get(x.id).tipo, numero: att.get(x.id).numero, anno: att.get(x.id).anno } : null, timbri: uno("SELECT COUNT(*) AS n FROM timbri WHERE utente=? AND creato>=?", x.id, Date.parse(A + "-01-01")).n, portatoDa: nomi.get(x.portato)?.nome || "" })),
    presenze: tutti("SELECT evento, utente, persone FROM adesioni"), timbri: tutti("SELECT evento, utente FROM timbri"),
    messaggi: conVoce(tutti("SELECT * FROM messaggi ORDER BY creato").slice(-1000).map((m) => ({ ...m, chi: nomi.get(m.utente)?.nome || "" }))),
    recuperi: INS.richieste().filter((r: any) => !(r.scade > Date.now())).length, // chi ha già un codice sta solo per rientrare
    pronte: tutti("SELECT * FROM pronte ORDER BY creato DESC").map((t) => ({ id: t.id, nome: t.nome, tipo: t.tipo, anno: t.anno, numero: t.numero, importo: t.importo, tel: t.tel, creato: t.creato, codice: bello(t.codice), scaduta: t.anno < A })),
    cassa: laCassa(),
    registro: u.ruolo === "presidente" ? tutti("SELECT r.ts, r.cosa, u.nome AS chi FROM registro r LEFT JOIN utenti u ON u.id=r.chi ORDER BY r.id DESC LIMIT 60") : [],
    impostazioni: u.ruolo === "presidente" ? IMP : null,
  };
}

/* ---------------- foto ---------------- */
function tipoFoto(b: Uint8Array) {
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "jpg";
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return "png";
  if (b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 && b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50) return "webp";
  return "";
}
const viaFoto = (f: string) => { if (fotoOk(f)) { try { unlinkSync(join(MEDIA, f.slice(7))); } catch {} } };

/* ---------------- officina e club: attrezzi personali e in comune ---------------- */
const PUSH = notifiche(db, metaGet, metaSet, () => "https://" + (INS.indirizzi().vero || Bun.env.RAILWAY_PUBLIC_DOMAIN || "localhost"));
const MESI_IT = ["gennaio", "febbraio", "marzo", "aprile", "maggio", "giugno", "luglio", "agosto", "settembre", "ottobre", "novembre", "dicembre"];
const quando = (d: string, o = "") => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(d || ""); return m ? `${Number(m[3])} ${MESI_IT[Number(m[2]) - 1]}${o ? " alle " + o : ""}` : ""; };
const idStaff = () => tutti("SELECT id FROM utenti WHERE ruolo IN ('staff','presidente')").map((x: any) => x.id as string);

/* ---------------- password dimenticata, telefoni collegati, indirizzi dell'app (insieme.mjs è lo stesso file in tutte le app Dama) ---------------- */
const nomeDi = (id: string) => (uno("SELECT nome FROM utenti WHERE id=?", id)?.nome || "") as string;
const chiudi = (h: string) => { fai("DELETE FROM sessioni WHERE h=?", h); PUSH.chiudi(h); };
const telNoto = (id: string, tel: any) => { const t = /^[a-z0-9]{8,40}$/i.test(String(tel || "")) ? sha(String(tel)).slice(0, 24) : ""; return t && uno("SELECT 1 AS n FROM in_telefoni WHERE uid=? AND tel=?", id, t) ? t : ""; };
const INS = insieme({
  db, email: Bun.env.RESET_EMAIL, nome: nomeDi, utente: (id: string) => uno("SELECT email FROM utenti WHERE id=?", id)?.email || "",
  trova: (t: string) => { // l'e-mail dell'iscrizione; oppure il nome o il soprannome, se ce l'ha una persona sola
    const x = t.trim().toLowerCase(), u = uno("SELECT id FROM utenti WHERE email=?", x); if (u) return u.id;
    const l = tutti("SELECT id, nome, sopra FROM utenti").filter((v) => v.nome.toLowerCase() === x || (v.sopra && v.sopra.toLowerCase() === x)); return l.length === 1 ? l[0].id : "";
  },
  valido: (s: string, id: string) => { const u = uno("SELECT nome, sopra, email FROM utenti WHERE id=?", id) || {}; return passwordMale(s, u.nome, u.sopra, String(u.email || "").split("@")[0]); },
  imposta: async (id: string, s: string) => { fai("UPDATE utenti SET pass=? WHERE id=?", await Bun.password.hash(s), id); fai("DELETE FROM sessioni WHERE utente=?", id); PUSH.cancella(id); fai("DELETE FROM tentativi WHERE k=?", "u:" + (uno("SELECT email FROM utenti WHERE id=?", id)?.email || "")); },
  sessioni: (id: string) => tutti("SELECT h, nome, creata, visto AS vista FROM sessioni WHERE utente=? AND scade>?", id, Date.now()),
  chiudi, avvisa: (titolo: string, t: string) => PUSH.a(idStaff(), { titolo, testo: t, url: "/#/profilo/richieste", tag: "accesso" }),
  avvisaLui: (id: string, titolo: string, t: string) => PUSH.a([id], { titolo, testo: t, url: "/#/profilo", tag: "accesso" }),
});
// i codici chiesti prima del 24/12/2026 passano qui e valgono fino alla loro scadenza
for (const r of tutti("SELECT r.*, u.nome, u.email FROM recuperi r JOIN utenti u ON u.id=r.utente")) if (emailOk(r.email)) fai("INSERT OR IGNORE INTO in_richieste(id,chi,uid,email,creato,codice,scade) VALUES(?,?,?,?,?,?,?)", r.id, r.nome, r.utente, r.email, r.creato, r.codice, r.scade);
fai("DELETE FROM recuperi");
// se resta fuori proprio il Presidente: RIENTRO_HASH = impronta sha256 di un codice di 8 caratteri (vale 2 giorni, una volta sola)
{ const p = uno("SELECT id FROM utenti WHERE ruolo='presidente'"); if (p && Bun.env.RIENTRO_HASH && INS.emergenza(p.id, Bun.env.RIENTRO_HASH)) console.log("Codice di rientro pronto per il Presidente"); }
/** il profilo del Presidente lo ripristina solo il Presidente: nessuno dello staff può farsi un codice per entrarci */
function guardaCodice(b: any, u: any) {
  if (!u || u.ruolo === "presidente") return; const r = uno("SELECT uid FROM in_richieste WHERE id=?", String(b.id || "")), id = r?.uid || String(b.uid || "");
  if (id && uno("SELECT ruolo FROM utenti WHERE id=?", id)?.ruolo === "presidente") no("Il profilo del Presidente non si ripristina da qui", 403);
}

const CAS = cassetta(db, { tagliandi: "p", pieni: "p", scadenze: "p", gomme: "p", collezione: "p", strade: "a", officine: "a", mercatino: "a", passaggi: "a", sondaggi: "a" });

/* ---------------- messaggi, anche vocali: li sentono solo chi li ha scritti o ricevuti e lo staff ---------------- */
const VOC = vocali({ cartella: join(DATA, "vocali") });
function mettiMessaggio(b: any, utente: string, daStaff: number) {
  const v = pulito(b.vocale); if (v && !VOC.esiste(v.id)) no("Il vocale non è arrivato: registralo di nuovo.");
  const t = v ? testoVoce(v) : testo(b.testo, 1000, "Messaggio", 1), id = nid();
  fai("INSERT INTO messaggi VALUES(?,?,?,?,?,?)", id, utente, daStaff, t, 0, Date.now()); if (v) fai("INSERT INTO vocali VALUES(?,?,?,?)", id, v.id, v.sec, v.onda);
  return t;
}
function conVoce(l: any[]) { const v = new Map(tutti("SELECT * FROM vocali").map((x: any) => [x.msg, x])); return v.size ? l.map((m) => { const x: any = v.get(m.id); return x ? { ...m, vocale: { id: x.file, sec: x.sec, onda: x.onda } } : m; }) : l; }
const viaVoci = (utente: string) => { for (const x of tutti("SELECT v.file FROM vocali v JOIN messaggi m ON m.id=v.msg WHERE m.utente=?", utente)) VOC.togli(x.file); fai("DELETE FROM vocali WHERE msg IN (SELECT id FROM messaggi WHERE utente=?)", utente); };
const pulisciVocali = () => { try { fai("DELETE FROM vocali WHERE msg NOT IN (SELECT id FROM messaggi)"); VOC.pulisci(new Set(tutti("SELECT file FROM vocali").map((x: any) => x.file))); } catch (e) { console.error("vocali", e); } };
setTimeout(pulisciVocali, 60000); setInterval(pulisciVocali, 6 * 3600000);

/* ---------------- azioni ---------------- */
type Az = (b: any, u: any, x: { req: Request; url: URL; ip: string }) => any;
const leggi = (tab: string, id: any, m = "Non trovato") => { const r = uno(`SELECT * FROM ${tab} WHERE id=?`, String(id || "")); if (!r) no(m, 404); return r; };
const suo = (tab: string, id: any, u: any) => { const r = leggi(tab, id); if (r.utente !== u.id) no("Non trovato", 404); return r; };

const LIBERE: Record<string, Az> = {
  async iscrizione(b, _u, x) {
    const nome = testo(b.nome, 60, "Nome e cognome", 3), mail = email(b.email), pass = parola(b.password, nome, String(b.sopra || ""), mail.split("@")[0]);
    if (!/\s/.test(nome)) no("Scrivi nome e cognome: finiscono sulla tessera");
    if (b.privacy !== true) no("Per iscriverti serve leggere e accettare l’informativa privacy");
    if (b.eta14 !== true) no("Per iscriversi da soli servono almeno 14 anni. Sotto i 14 anni si iscrive un genitore.");
    limite("isc:" + x.ip, 60, 60, "Troppe iscrizioni da questa rete. Riprova tra un’ora.");
    if (uno("SELECT COUNT(*) AS n FROM utenti").n >= (Number(IMP.massimo) || 20)) no("Il club è al completo. Chiedi al Presidente di aprire altri posti.", 409);
    if (uno("SELECT 1 FROM utenti WHERE email=?", mail)) no("Con questa e-mail c’è già un’iscrizione. Accedi, oppure usa «Password dimenticata».", 409);
    const portato = uno("SELECT id FROM utenti WHERE invito=?", String(b.invito || "").toUpperCase().trim())?.id || "";
    const id = nid(), now = Date.now();
    fai("INSERT INTO utenti(id,nome,sopra,email,pass,invito,portato,classifica,creato,visto) VALUES(?,?,?,?,?,?,?,?,?,?)", id, nome, testo(b.sopra, 30), mail, await Bun.password.hash(pass), codice(6), portato, b.classifica === true ? 1 : 0, now, now);
    assicuraTessera({ id, ruolo: "socio" }); cambia();
    return entra(x.req, x.url, id, b.dispositivo);
  },
  async accesso(b, _u, x) {
    const mail = String(b.email || "").trim().toLowerCase().slice(0, 120), u = uno("SELECT * FROM utenti WHERE email=?", mail);
    // da un telefono già usato con questo profilo i tentativi si contano a parte: gli estranei che provano le password non lo chiudono fuori
    const mio = u ? telNoto(u.id, b.dispositivo) : "", conti: [string, number][] = mio ? [["t:" + mio, 10]] : [["ip:" + x.ip, 12], ["u:" + mail, mail === "dama" ? 5 : 10]];
    if (conti.some(([k, n]) => bloccato(k, n))) no("Troppi tentativi. Riprova tra 15 minuti.", 429);
    const ok = await Bun.password.verify(String(b.password || "").slice(0, 200), u?.pass || FINTA).catch(() => false);
    if (!u || !ok) { for (const [k] of conti) conta(k); no("Nome utente o password non corretti", 401); }
    fai("DELETE FROM tentativi WHERE k IN (?,?,?)", "ip:" + x.ip, "u:" + mail, "t:" + mio);
    return entra(x.req, x.url, u.id, b.dispositivo);
  },
};

const DASOCIO: Record<string, Az> = {
  uscita(_b, u, x) { chiudi(u.h); return json({ ok: true }, 200, { "Set-Cookie": biscotto(x.req, x.url, "", 0) }); },
  profilo(b, u) {
    const nome = testo(b.nome, 60, "Nome e cognome", 3), foto = b.foto === undefined ? u.foto : fotoOk(b.foto);
    if (foto !== u.foto) viaFoto(u.foto);
    fai("UPDATE utenti SET nome=?, sopra=?, tel=?, citta=?, foto=?, classifica=? WHERE id=?", nome, testo(b.sopra, 30), testo(b.tel, 25), testo(b.citta, 60), foto, b.classifica ? 1 : 0, u.id);
  },
  async password(b, u) {
    limite("pw:" + u.id, 8);
    if (!(await Bun.password.verify(String(b.vecchia || ""), u.pass).catch(() => false))) no("La password attuale non è corretta");
    fai("UPDATE utenti SET pass=? WHERE id=?", await Bun.password.hash(parola(b.nuova, u.nome, u.sopra, u.email.split("@")[0])), u.id);
    for (const s of tutti("SELECT h FROM sessioni WHERE utente=? AND h<>?", u.id, u.h)) chiudi(s.h);
  },
  async "elimina-account"(b, u, x) {
    limite("pw:" + u.id, 8);
    if (u.ruolo === "presidente") no("Il profilo del Presidente non si può eliminare da qui");
    if (!(await Bun.password.verify(String(b.password || ""), u.pass).catch(() => false))) no("La password non è corretta");
    cancellaUtente(u.id); cambia();
    return json({ ok: true }, 200, { "Set-Cookie": biscotto(x.req, x.url, "", 0) });
  },
  presidente(b, u) {
    limite("pres:" + u.id, 6, 60);
    const atteso = (Bun.env.CODICE_PRESIDENTE_HASH || "").trim();
    if (!/^[a-f0-9]{64}$/.test(atteso) || metaGet("presidente") === atteso) no("Il codice è già stato usato", 409);
    const dato = sha(String(b.codice || "").toUpperCase().replace(/[^A-Z0-9]/g, ""));
    if (!timingSafeEqual(Buffer.from(dato), Buffer.from(atteso))) no("Codice non corretto");
    db.transaction(() => {
      // se la carica passa di mano, chi c'era prima torna socio
      for (const p of tutti("SELECT id FROM utenti WHERE ruolo='presidente' AND id<>?", u.id)) { fai("UPDATE utenti SET ruolo='socio' WHERE id=?", p.id); fai("UPDATE tessere SET stato='sostituita' WHERE utente=? AND tipo='president'", p.id); }
      fai("UPDATE utenti SET ruolo='presidente' WHERE id=?", u.id);
      fai("UPDATE tessere SET stato='sostituita' WHERE utente=? AND stato='attiva'", u.id);
      assicuraTessera({ id: u.id, ruolo: "presidente" });
      metaSet("presidente", atteso);
    })();
    logga(u.id, "Ha attivato il profilo del Presidente");
  },
  "tessera/richiedi"(b, u) {
    const tipo = tipoOk(b.tipo), t: any = TESSERE.find((x: any) => x.id === tipo);
    if (!IMP.iscrizioni) no("Le iscrizioni sono chiuse in questo momento. Seguite la bacheca.");
    if (tipo === "president" || tipo === "friend") no("Questa tessera non si richiede");
    if (socio(u.id)) no("Hai già una tessera attiva. Per cambiarla scrivi al Presidente.");
    if (uno("SELECT 1 FROM tessere WHERE utente=? AND stato IN ('attesa','dapagare','verifica')", u.id)) no("Hai già una richiesta aperta");
    const nascita = data(b.nascita); const e = eta(nascita);
    if (!nascita || e === null || e < 5 || e > 110) no("Controlla la data di nascita");
    if (tipo === "junior" && e! > 20) no("La Junior vale fino a 20 anni. Per te c’è la Expert.");
    if (tipo === "expert" && e! <= 20) no("Fino a 20 anni la tessera giusta è la Junior: costa meno.");
    if (tipo !== "junior" && e! < 18) no("Per questa tessera servono 18 anni. Per te c’è la Junior.");
    const tel = testo(b.tel, 25, "Telefono", 6);
    let genitore = "";
    if (e! < 18) {
      const g = testo(b.genitore, 60, "Nome del genitore", 3), gt = testo(b.telGenitore, 25, "Telefono del genitore", 6);
      if (b.consenso !== true) no("Serve il consenso di un genitore");
      genitore = `${g} · ${gt}`;
    }
    fai("UPDATE utenti SET nascita=?, tel=?, citta=? WHERE id=?", nascita, tel, testo(b.citta, 60) || u.citta, u.id);
    fai("DELETE FROM tessere WHERE utente=? AND stato='rifiutata'", u.id);
    fai(CAMPI, nid(), u.id, tipo, annoSociale(), t.approva ? "attesa" : "dapagare", null, IMP.quote[tipo], causale("AC"), codice(16), genitore, tipo === "fondatore" && b.albo === true ? 1 : 0, testo(b.nota, 300), Date.now(), null, null, "");
  },
  "tessera/collega"(b, u) {
    limite("col:" + u.id, 8, 30, "Troppi codici sbagliati. Riprova tra mezz’ora.");
    if (u.ruolo === "presidente") no("Il Presidente ha già la sua tessera N° 001");
    const c = String(b.codice || "").toUpperCase().replace(/[^A-Z0-9]/g, ""), p = c.length === 8 ? uno("SELECT * FROM pronte WHERE codice=?", c) : null;
    if (!p) no("Codice non valido. Controlla le lettere o chiedilo al Presidente.");
    if (p.anno < annoVero()) no("Questa tessera è dell’anno scorso. Chiedi al Presidente quella nuova.");
    const id = nid();
    db.transaction(() => {
      fai("DELETE FROM tessere WHERE utente=? AND stato IN ('attesa','dapagare','rifiutata')", u.id);
      fai("UPDATE tessere SET stato='sostituita' WHERE utente=? AND stato='verifica'", u.id);
      fai(CAMPI, id, u.id, p.tipo, p.anno, "verifica", p.numero, p.importo, p.causale, codice(16), "", 0, "Fatta dal Presidente per " + p.nome, p.creato, null, null, "");
      attiva(leggi("tessere", id), p.da);
      fai("UPDATE tessere SET confermato=? WHERE id=?", p.creato, id); // la quota era già stata incassata quando è stata fatta
      fai("DELETE FROM pronte WHERE id=?", p.id);
    })();
    logga(u.id, `Ha collegato la tessera ${p.tipo} N° ${String(p.numero).padStart(3, "0")} fatta per ${p.nome}`);
    return { tipo: p.tipo };
  },
  "tessera/pagato"(b, u) { const t = suo("tessere", b.id, u); if (t.stato !== "dapagare") no("Questa richiesta non è da pagare"); fai("UPDATE tessere SET stato='verifica', dichiarato=? WHERE id=?", Date.now(), t.id); },
  "tessera/annulla"(b, u) { const t = suo("tessere", b.id, u); if (!["attesa", "dapagare", "rifiutata"].includes(t.stato)) no("Hai già segnalato il pagamento. Per annullare scrivi al Presidente."); fai("DELETE FROM tessere WHERE id=?", t.id); },
  "evento/adesione"(b, u) {
    const r = leggi("eventi", b.evento), e = JSON.parse(r.dati), n = intero(b.persone, 0, 8, 0)!;
    if (n === 0) { fai("DELETE FROM adesioni WHERE evento=? AND utente=?", r.id, u.id); return; }
    if (["fatto", "annullato", "chiuso"].includes(e.stato)) no("Le adesioni per questa tappa sono chiuse");
    if (e.aperto === "soci" && !staff(u) && !socio(u.id)) no("Questa tappa è riservata ai soci con tessera");
    if (e.posti) { const presi = uno("SELECT COALESCE(SUM(persone),0) AS n FROM adesioni WHERE evento=? AND utente<>?", r.id, u.id).n; if (presi + n > e.posti) no(presi >= e.posti ? "I posti sono finiti" : `Restano ${e.posti - presi} posti`); }
    fai("INSERT INTO adesioni VALUES(?,?,?,?) ON CONFLICT(evento,utente) DO UPDATE SET persone=excluded.persone", r.id, u.id, n, Date.now());
  },
  ordine(b, u) {
    const r = leggi("gadget", b.gadget), g = JSON.parse(r.dati);
    if (!g.attivo) no("Questo articolo non è disponibile");
    const taglie = String(g.taglie || "").split(",").map((x: string) => x.trim()).filter(Boolean);
    if (taglie.length && !taglie.includes(b.taglia)) no("Scegli la taglia");
    if (uno("SELECT COUNT(*) AS n FROM ordini WHERE utente=? AND stato='prenotato'", u.id).n >= 30) no("Hai già molte prenotazioni aperte");
    const qta = intero(b.qta, 1, 10, 1)!, tipo = tipoDi(u.id), sconto = Number(IMP.sconti[tipo]) || 0;
    const colore = g.colorata ? tipo : ""; // la divisa ha sempre i colori della propria tessera
    const totale = g.prezzo == null ? null : Math.round(g.prezzo * qta * (100 - sconto)) / 100;
    fai("INSERT INTO ordini VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?)", nid(), u.id, r.id, g.nome, taglie.length ? b.taglia : "", colore, qta, g.prezzo, sconto, totale, "prenotato", causale("AG"), Date.now(), Date.now());
  },
  "ordine/pagato"(b, u) { const o = suo("ordini", b.id, u); if (o.stato !== "dapagare") no("Questo ordine non è da pagare"); fai("UPDATE ordini SET stato='verifica', agg=? WHERE id=?", Date.now(), o.id); },
  "ordine/annulla"(b, u) { const o = suo("ordini", b.id, u); if (!["prenotato", "dapagare"].includes(o.stato)) no("Hai già segnalato il pagamento. Per annullare scrivi al Presidente."); fai("UPDATE ordini SET stato='annullato', agg=? WHERE id=?", Date.now(), o.id); },
  cuore(b, u) { const a = leggi("avvisi", b.avviso); if (uno("SELECT 1 FROM cuori WHERE avviso=? AND utente=?", a.id, u.id)) fai("DELETE FROM cuori WHERE avviso=? AND utente=?", a.id, u.id); else fai("INSERT INTO cuori VALUES(?,?)", a.id, u.id); },
  garage(b, u) {
    const c = [testo(b.modello, 50, "Modello", 2), testo(b.anno, 4), testo(b.nome, 40), testo(b.testo, 300), fotoOk(b.foto)];
    if (c[1] && !/^(19|20)\d\d$/.test(c[1])) no("Controlla l’anno dell’auto");
    if (b.id) { const g = suo("garage", b.id, u); if (g.foto !== c[4]) viaFoto(g.foto); fai("UPDATE garage SET modello=?, anno=?, nome=?, testo=?, foto=? WHERE id=?", ...c, g.id); return; }
    if (uno("SELECT COUNT(*) AS n FROM garage WHERE utente=?", u.id).n >= 5) no("Il tuo garage è pieno: massimo 5 auto");
    fai("INSERT INTO garage VALUES(?,?,?,?,?,?,?,?)", nid(), u.id, ...c, Date.now());
  },
  "garage/elimina"(b, u) { const g = leggi("garage", b.id); if (g.utente !== u.id && !staff(u)) no("Non trovato", 404); viaFoto(g.foto); fai("DELETE FROM garage WHERE id=?", g.id); if (g.utente !== u.id) logga(u.id, `Ha tolto un’auto dal garage: ${g.modello}`); },
  messaggio(b, u) { limite("msg:" + u.id, 30, 60, "Troppi messaggi. Riprova tra un po’."); const t = mettiMessaggio(b, u.id, 0); PUSH.a(idStaff().filter((x) => x !== u.id), { titolo: "Messaggio da " + pubblico(u), testo: t, url: "/#/plancia/messaggi/" + u.id, tag: "msg-" + u.id }); },
  "notifiche/iscrivi"(b, u) { limite("push:" + u.id, 20, 60); try { PUSH.iscrivi(u.id, b.sub, u.h); } catch (e: any) { no(e.message); } return { muto: true }; },
  "notifiche/togli"(b, u) { PUSH.togli(u.id, b.endpoint); return { muto: true }; },
  async "notifiche/prova"(_b, u) { limite("pushp:" + u.id, 6, 60); if (!PUSH.ha(u.id)) no("Prima attiva le notifiche su questo telefono"); const n = await PUSH.a([u.id], { titolo: "Alfanauti Club", testo: "Le notifiche funzionano. Ci vediamo alla prossima tappa!", url: "/#/", tag: "prova" }); if (!n) no("Il servizio di notifiche non ha risposto. Riprova tra poco."); return { muto: true, mandate: n }; },
  "messaggio/letto"(_b, u) { const r = fai("UPDATE messaggi SET letto=1 WHERE utente=? AND staff=1 AND letto=0", u.id); if (!r.changes) return { muto: true }; },
  quiz(b, u) { const p = intero(b.punti, 0, QUIZ.length, 0)!; fai("INSERT INTO quiz VALUES(?,?,?) ON CONFLICT(utente) DO UPDATE SET punti=excluded.punti, creato=excluded.creato WHERE excluded.punti>quiz.punti", u.id, p, Date.now()); },
  spunta(b, u) { if (!PELLEGRINAGGIO.some((p: any) => p[0] === b.chiave)) no("Voce sconosciuta"); const s = JSON.parse(u.spunte || "{}"); if (b.on) s[b.chiave] = 1; else delete s[b.chiave]; fai("UPDATE utenti SET spunte=? WHERE id=?", JSON.stringify(s), u.id); },
};

const nonTrovato = (utente: string, importo: number, c: string) => fai("INSERT INTO messaggi VALUES(?,?,?,?,?,?)", nid(), utente, 1, `Non troviamo ancora il tuo pagamento di ${String(importo).replace(".", ",")} € con il codice ${c}. Controlla su PayPal che sia partito. Se è tutto a posto scrivici qui la data e l’importo.`, 0, Date.now());
// Quando la prenotazione diventa da pagare si usano il prezzo e la tessera di quel momento
function daPagare(o: any) {
  const g = JSON.parse(leggi("gadget", o.gadget).dati); if (g.prezzo == null) no("Prima metti il prezzo a questo gadget");
  const tipo = tipoDi(o.utente), sconto = Number(IMP.sconti[tipo]) || 0;
  fai("UPDATE ordini SET stato='dapagare', prezzo=?, sconto=?, totale=?, colore=?, agg=? WHERE id=?", g.prezzo, sconto, Math.round(g.prezzo * o.qta * (100 - sconto)) / 100, g.colorata ? tipo : "", Date.now(), o.id);
}
const ICONE = ["bandiera", "neve", "chiave", "vetta", "pista", "museo", "mare", "castello", "cuore", "voto", "calice", "caffe"];
const DISEGNI = ["giacca", "felpa", "polo", "tshirt", "cappellino", "adesivo-tondo", "adesivo-numero", "adesivo-tessera", "portachiavi", "spilla", "laccetto"];
const salva = (tab: string, b: any, d: any) => {
  if (b.id) { leggi(tab, b.id); fai(`UPDATE ${tab} SET dati=?, agg=? WHERE id=?`, JSON.stringify(d), Date.now(), b.id); return b.id; }
  const id = nid();
  if (tab === "partner") fai("INSERT INTO partner VALUES(?,?,?)", id, JSON.stringify(d), Date.now());
  else fai(`INSERT INTO ${tab} VALUES(?,?,?,?)`, id, JSON.stringify(d), (uno(`SELECT MAX(ordine) AS m FROM ${tab}`).m ?? 0) + 1, Date.now());
  return id;
};
const DASTAFF: Record<string, Az> = {
  "tessera/crea"(b, u) { // il Presidente fa la tessera e dà il codice: il socio la collega al suo profilo
    const nome = testo(b.nome, 60, "Nome e cognome", 3), tipo = tipoOk(b.tipo), anno = annoSociale();
    if (tipo === "president" || tipo === "friend") no("Scegli una tessera da socio");
    let numero = intero(b.numero, 2, 9999);
    if (numero != null && (uno("SELECT 1 FROM tessere WHERE numero=? AND tipo<>'friend' AND stato='attiva' AND anno>=?", numero, annoVero()) || uno("SELECT 1 FROM pronte WHERE numero=?", numero))) no(`Il numero ${String(numero).padStart(3, "0")} è già di un’altra tessera`);
    numero ??= nuovoNumero(tipo);
    let c = codice(8); while (uno("SELECT 1 FROM pronte WHERE codice=?", c)) c = codice(8);
    const id = nid(); fai("INSERT INTO pronte VALUES(?,?,?,?,?,?,?,?,?,?,?)", id, nome, tipo, anno, numero, soldi(b.importo) ?? 0, c, testo(b.tel, 25), causale("AC"), Date.now(), u.id);
    logga(u.id, `Ha fatto la tessera ${tipo} N° ${String(numero).padStart(3, "0")} per ${nome}`);
    return { id, codice: bello(c), numero };
  },
  "tessera/pronta"(b, u) {
    const p = leggi("pronte", b.id);
    if (b.azione === "elimina") { fai("DELETE FROM pronte WHERE id=?", p.id); logga(u.id, `Ha tolto la tessera fatta per ${p.nome}`); return; }
    if (b.azione === "codice") { let c = codice(8); while (uno("SELECT 1 FROM pronte WHERE codice=?", c)) c = codice(8); fai("UPDATE pronte SET codice=? WHERE id=?", c, p.id); logga(u.id, `Nuovo codice per la tessera di ${p.nome}`); return { codice: bello(c) }; }
    no("Azione sconosciuta");
  },
  tessera(b, u) {
    if (b.azione === "assegna") { // tessera data a mano: contanti, omaggio o cambio di tipo
      const p = leggi("utenti", b.utente), tipo = tipoOk(b.tipo); if (tipo === "president" || p.ruolo === "presidente") no("La tessera President non si assegna da qui");
      const id = nid();
      if (tipo === "friend") { fai("UPDATE tessere SET stato='sostituita' WHERE utente=? AND stato='attiva'", p.id); assicuraTessera(p); logga(u.id, `Ha riportato a Friend ${p.nome}`); return; }
      fai("DELETE FROM tessere WHERE utente=? AND stato IN ('attesa','dapagare','rifiutata')", p.id);
      fai("UPDATE tessere SET stato='sostituita' WHERE utente=? AND stato='verifica'", p.id);
      fai(CAMPI, id, p.id, tipo, annoSociale(), "verifica", null, soldi(b.importo) ?? 0, causale("AC"), codice(16), "", 0, "Assegnata dallo staff", Date.now(), null, null, "");
      attiva(leggi("tessere", id), u.id); logga(u.id, `Ha assegnato la tessera ${tipo} a ${p.nome}`); return;
    }
    const t = leggi("tessere", b.id), nome = uno("SELECT nome FROM utenti WHERE id=?", t.utente)?.nome || "";
    if (b.azione === "approva") { if (t.stato !== "attesa") no("Richiesta già gestita"); fai("UPDATE tessere SET stato='dapagare' WHERE id=?", t.id); logga(u.id, `Ha approvato la domanda ${t.tipo} di ${nome}`); PUSH.a([t.utente], { titolo: "Domanda approvata", testo: "Ora puoi pagare la quota dall’app: la tessera si attiva appena arriva il pagamento.", url: "/#/tessera", tag: "tessera" }); }
    else if (b.azione === "conferma") { if (!["dapagare", "verifica"].includes(t.stato)) no("Richiesta già gestita"); attiva(t, u.id); logga(u.id, `Ha confermato ${t.importo} € e attivato la ${t.tipo} di ${nome}`); PUSH.a([t.utente], { titolo: "La tua tessera è attiva", testo: "Benvenuto nell’Alfanauti Club! La tessera è nell’app, anche senza rete.", url: "/#/tessera", tag: "tessera" }); }
    else if (b.azione === "nonarrivato") { if (t.stato !== "verifica") no("Richiesta già gestita"); fai("UPDATE tessere SET stato='dapagare', dichiarato=NULL WHERE id=?", t.id); nonTrovato(t.utente, t.importo, t.causale); PUSH.a([t.utente], { titolo: "Pagamento non ancora arrivato", testo: "Il Presidente ti ha scritto: apri i messaggi.", url: "/#/messaggi", tag: "msg" }); logga(u.id, `Pagamento non trovato: ${t.causale} di ${nome}`); }
    else if (b.azione === "rifiuta") { if (!["attesa", "dapagare", "verifica"].includes(t.stato)) no("Richiesta già gestita"); fai("UPDATE tessere SET stato='rifiutata', nota=? WHERE id=?", testo(b.nota, 200), t.id); logga(u.id, `Ha rifiutato la domanda ${t.tipo} di ${nome}`); }
    else no("Azione sconosciuta");
  },
  ordine(b, u) {
    const o = leggi("ordini", b.id), passi: Record<string, string[]> = { dapagare: ["prenotato"], pagato: ["prenotato", "dapagare", "verifica"], consegnato: ["pagato"], annullato: ["prenotato", "dapagare", "verifica"], nonarrivato: ["verifica"] };
    if (!passi[b.stato]?.includes(o.stato)) no("Passaggio non possibile");
    if (b.stato === "dapagare") daPagare(o); else if (b.stato === "nonarrivato") { fai("UPDATE ordini SET stato='dapagare', agg=? WHERE id=?", Date.now(), o.id); nonTrovato(o.utente, o.totale, o.causale); } else fai("UPDATE ordini SET stato=?, agg=? WHERE id=?", b.stato, Date.now(), o.id);
    logga(u.id, `Ordine ${o.causale} (${o.nome}): ${b.stato}`);
  },
  "gadget/avvia"(b, u) { // ordine di gruppo: tutte le prenotazioni diventano da pagare
    const r = leggi("gadget", b.id), g = JSON.parse(r.dati); if (g.prezzo == null) no("Prima metti il prezzo a questo gadget");
    let n = 0; for (const o of tutti("SELECT * FROM ordini WHERE gadget=? AND stato='prenotato'", r.id)) { daPagare(o); n++; }
    if (!n) no("Nessuna prenotazione da avviare"); logga(u.id, `Ha avviato l’ordine di gruppo: ${g.nome} (${n} prenotazioni)`);
  },
  evento(b, u) {
    const d = { titolo: testo(b.titolo, 60, "Titolo", 2), mese: intero(b.mese, 0, 12, 0), data: data(b.data), ora: /^\d{2}:\d{2}$/.test(b.ora || "") ? b.ora : "", luogo: testo(b.luogo, 100), testo: testo(b.testo, 1500), prezzo: soldi(b.prezzo), posti: intero(b.posti, 1, 5000), icona: ICONE.includes(b.icona) ? b.icona : "bandiera", stato: ["previsto", "chiuso", "fatto", "annullato"].includes(b.stato) ? b.stato : "previsto", aperto: b.aperto === "soci" ? "soci" : "tutti", mappa: linkOk(b.mappa) };
    if (d.data) d.mese = Number(d.data.slice(5, 7));
    const prima = b.id ? JSON.parse(leggi("eventi", b.id).dati) : null, id = salva("eventi", b, d); logga(u.id, `Ha salvato la tappa ${d.titolo}`);
    const dove = [quando(d.data, d.ora), d.luogo].filter(Boolean).join(" · "), av = { url: "/#/tappe", tag: "tappa-" + id };
    if (!prima) PUSH.tutti({ ...av, titolo: "Nuova tappa: " + d.titolo, testo: dove || "Guarda le tappe dell’anno nell’app" }, (x) => x !== u.id);
    else if (d.stato === "annullato" && prima.stato !== "annullato") PUSH.tutti({ ...av, titolo: "Tappa annullata: " + d.titolo, testo: "Apri l’app per i dettagli" }, (x) => x !== u.id);
    else if (d.data && (d.data !== prima.data || d.ora !== prima.ora) && d.stato !== "annullato") PUSH.tutti({ ...av, titolo: (prima.data ? "Cambio data: " : "Data fissata: ") + d.titolo, testo: dove }, (x) => x !== u.id);
  },
  "evento/elimina"(b, u) { const r = leggi("eventi", b.id); fai("DELETE FROM eventi WHERE id=?", r.id); fai("DELETE FROM adesioni WHERE evento=?", r.id); logga(u.id, `Ha eliminato la tappa ${JSON.parse(r.dati).titolo}`); },
  timbro(b, u) {
    const e = leggi("eventi", b.evento), p = leggi("utenti", b.utente);
    if (b.on === false) { fai("DELETE FROM timbri WHERE evento=? AND utente=?", e.id, p.id); return; }
    const r = fai("INSERT OR IGNORE INTO timbri VALUES(?,?,?,?)", e.id, p.id, Date.now(), u.id); if (!r.changes) no(`${p.nome} ha già il timbro di questa tappa`);
    logga(u.id, `Timbro a ${p.nome}: ${JSON.parse(e.dati).titolo}`);
  },
  gadget(b, u) {
    const prima = b.id ? JSON.parse(leggi("gadget", b.id).dati) : {}, foto = fotoOk(b.foto); if (prima.foto && prima.foto !== foto) viaFoto(prima.foto);
    const d = { nome: testo(b.nome, 60, "Nome", 2), gruppo: b.gruppo === "Divise" ? "Divise" : "Gadget", disegno: DISEGNI.includes(b.disegno) ? b.disegno : "adesivo-tondo", prezzo: soldi(b.prezzo), minimo: intero(b.minimo, 0, 1000, 0), taglie: testo(b.taglie, 80), colorata: !!b.colorata, testo: testo(b.testo, 600), attivo: b.attivo !== false, foto };
    salva("gadget", b, d); logga(u.id, `Ha salvato il gadget ${d.nome}`);
  },
  "gadget/elimina"(b, u) { const r = leggi("gadget", b.id); if (uno("SELECT 1 FROM ordini WHERE gadget=? AND stato NOT IN ('annullato','consegnato')", r.id)) no("Ci sono ordini aperti: chiudili prima, oppure nascondi il gadget"); viaFoto(JSON.parse(r.dati).foto); fai("DELETE FROM gadget WHERE id=?", r.id); logga(u.id, `Ha eliminato il gadget ${JSON.parse(r.dati).nome}`); },
  partner(b, u) { const d = { nome: testo(b.nome, 60, "Nome", 2), categoria: testo(b.categoria, 20), luogo: testo(b.luogo, 120), testo: testo(b.testo, 400), link: linkOk(b.link), livello: ["Bronze", "Silver", "Gold"].includes(b.livello) ? b.livello : "" }; salva("partner", b, d); logga(u.id, `Ha salvato il partner ${d.nome}`); },
  "partner/elimina"(b, u) { const r = leggi("partner", b.id); fai("DELETE FROM partner WHERE id=?", r.id); logga(u.id, `Ha eliminato il partner ${JSON.parse(r.dati).nome}`); },
  avviso(b, u) {
    const t = testo(b.titolo, 90, "Titolo", 2), x = testo(b.testo, 3000, "Testo", 1), foto = fotoOk(b.foto);
    if (b.id) { const a = leggi("avvisi", b.id); if (a.foto !== foto) viaFoto(a.foto); fai("UPDATE avvisi SET titolo=?, testo=?, foto=?, soci=? WHERE id=?", t, x, foto, b.soci ? 1 : 0, a.id); }
    else { fai("INSERT INTO avvisi VALUES(?,?,?,?,?,?,?)", nid(), t, x, foto, b.soci ? 1 : 0, u.ruolo === "presidente" ? "Dama, il Presidente" : pubblico(u), Date.now()); const st = new Set(idStaff()); PUSH.tutti({ titolo: t, testo: x, url: "/#/bacheca", tag: "bacheca" }, (id) => id !== u.id && (!b.soci || st.has(id) || socio(id))); }
    logga(u.id, `Bacheca: ${t}`);
  },
  "avviso/elimina"(b, u) { const a = leggi("avvisi", b.id); viaFoto(a.foto); fai("DELETE FROM avvisi WHERE id=?", a.id); fai("DELETE FROM cuori WHERE avviso=?", a.id); logga(u.id, `Ha tolto dalla bacheca: ${a.titolo}`); },
  messaggio(b, _u) { const p = leggi("utenti", b.utente), t = mettiMessaggio(b, p.id, 1); PUSH.a([p.id], { titolo: "Messaggio dal Presidente", testo: t, url: "/#/messaggi", tag: "msg" }); fai("UPDATE messaggi SET letto=1 WHERE utente=? AND staff=0", p.id); },
  "messaggio/letto"(b) { const r = fai("UPDATE messaggi SET letto=1 WHERE utente=? AND staff=0 AND letto=0", String(b.utente || "")); if (!r.changes) return { muto: true }; },
  ruolo(b, u) { soloPres(u); const p = leggi("utenti", b.utente); if (p.ruolo === "presidente") no("Il ruolo del Presidente non cambia da qui"); fai("UPDATE utenti SET ruolo=? WHERE id=?", b.ruolo === "staff" ? "staff" : "socio", p.id); logga(u.id, `${p.nome} ora è ${b.ruolo === "staff" ? "nello staff" : "socio"}`); },
  "socio/elimina"(b, u) { soloPres(u); const p = leggi("utenti", b.utente); if (p.ruolo === "presidente") no("Non puoi eliminare il Presidente"); cancellaUtente(p.id); logga(u.id, `Ha eliminato l’iscrizione di ${p.nome}`); },
  impostazioni(b, u) {
    soloPres(u);
    const s: any = { paypal: testo(b.paypal, 40, "Nome PayPal", 3).replace(/^@/, ""), anno: intero(b.anno, 2026, 2100, IMP.anno), iscrizioni: !!b.iscrizioni, massimo: intero(b.massimo, 1, 2000, Number(IMP.massimo) || 20), benvenuto: testo(b.benvenuto, 1200), titolare: testo(b.titolare, 120), contatto: testo(b.contatto, 120), quote: {}, sconti: {}, cariche: [] };
    if (!/^[A-Za-z0-9]{3,40}$/.test(s.paypal)) no("Il nome PayPal ha solo lettere e numeri, senza @");
    for (const k of Object.keys(IMPOSTAZIONI_INIZIALI.quote)) s.quote[k] = soldi(b.quote?.[k]) ?? (IMP.quote as any)[k];
    for (const k of Object.keys(IMPOSTAZIONI_INIZIALI.sconti)) s.sconti[k] = intero(b.sconti?.[k], 0, 90, (IMP.sconti as any)[k]);
    for (const c of Array.isArray(b.cariche) ? b.cariche.slice(0, 12) : []) if (Array.isArray(c) && c[0]) s.cariche.push([testo(c[0], 40), testo(c[1], 60)]);
    metaSet("impostazioni", JSON.stringify(s)); leggiImp(); logga(u.id, "Ha cambiato le impostazioni");
  },
};
function cancellaUtente(id: string) {
  const u = uno("SELECT * FROM utenti WHERE id=?", id); if (!u) return;
  CAS.cancella(id, true); PUSH.cancella(id); INS.dimentica(id); GRU.dimentica(id); LEG.dimentica(id); viaVoci(id); viaFoto(u.foto); for (const g of tutti("SELECT foto FROM garage WHERE utente=?", id)) viaFoto(g.foto);
  db.transaction(() => {
    for (const t of ["sessioni", "adesioni", "timbri", "garage", "messaggi", "quiz", "recuperi", "cuori"]) fai(`DELETE FROM ${t} WHERE utente=?`, id);
    // quote e ordini pagati restano in cassa senza nome: servono al rendiconto del club
    fai("DELETE FROM tessere WHERE utente=? AND importo=0", id); fai("DELETE FROM tessere WHERE utente=? AND stato IN ('attesa','dapagare','rifiutata')", id);
    fai("UPDATE tessere SET stato='sostituita', genitore='', nota='' WHERE utente=?", id);
    fai("DELETE FROM ordini WHERE utente=? AND stato IN ('prenotato','dapagare','annullato')", id);
    fai("DELETE FROM utenti WHERE id=?", id);
  })();
}

/* ---------------- fogli per i registri ---------------- */
const cella = (v: any) => { let s = v == null ? "" : String(v); if (/^[=+\-@\t]/.test(s)) s = "'" + s; return /[;"\n]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s; };
const foglio = (nome: string, r: any[][]) => new Response("\ufeff" + r.map((x) => x.map(cella).join(";")).join("\r\n"), { headers: { ...NOSTORE, "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="${nome}.csv"` } });
const gg = (t: number | null) => (t ? new Intl.DateTimeFormat("it-IT", { timeZone: "Europe/Rome", day: "2-digit", month: "2-digit", year: "numeric" }).format(t) : "");
function libroSoci() {
  const r: any[][] = [["Numero", "Nome e cognome", "Tessera", "Anno", "Data di nascita", "Telefono", "E-mail", "Città", "Iscritto il", "Tessera attiva dal", "Genitore"]];
  for (const t of tutti("SELECT t.*, u.nome, u.nascita, u.tel, u.email, u.citta, u.creato AS uc FROM tessere t JOIN utenti u ON u.id=t.utente WHERE t.stato='attiva' AND t.tipo<>'friend' ORDER BY t.numero")) r.push([String(t.numero).padStart(3, "0"), t.nome, t.tipo, t.anno, t.nascita ? t.nascita.split("-").reverse().join("/") : "", t.tel, t.email, t.citta, gg(t.uc), gg(t.confermato), t.genitore]);
  return foglio("libro-soci-" + oggi(), r);
}
function libroCassa() {
  const r: any[][] = [["Data", "Voce", "Causale", "Da chi", "Importo"]], v: any[] = [];
  for (const t of tutti("SELECT t.*, u.nome FROM tessere t LEFT JOIN utenti u ON u.id=t.utente WHERE t.confermato IS NOT NULL AND t.importo>0")) v.push([t.confermato, "Quota " + t.tipo + " " + t.anno, t.causale, t.nome || "Socio cancellato", t.importo]);
  for (const o of tutti("SELECT o.*, u.nome AS un FROM ordini o LEFT JOIN utenti u ON u.id=o.utente WHERE o.stato IN ('pagato','consegnato')")) v.push([o.agg, `${o.nome} x${o.qta}`, o.causale, o.un || "Socio cancellato", o.totale]);
  for (const t of tutti("SELECT * FROM pronte WHERE importo>0")) v.push([t.creato, "Quota " + t.tipo + " " + t.anno + " (da collegare)", t.causale, t.nome, t.importo]);
  v.sort((a, b) => a[0] - b[0]); for (const x of v) r.push([gg(x[0]), x[1], x[2], x[3], String(x[4] ?? 0).replace(".", ",")]);
  return foglio("entrate-" + oggi(), r);
}

/* ---------------- copie di sicurezza ---------------- */
function copia(adesso = false) {
  try {
    const f = join(BACKUP, `alfanauti-${oggi()}.sqlite`);
    if (adesso || !existsSync(f)) { const n = join(BACKUP, "nuova.sqlite"); try { unlinkSync(n); } catch {} db.exec(`VACUUM INTO '${n.replaceAll("'", "''")}'`); renameSync(n, f); }
    const tutte = readdirSync(BACKUP).filter((x) => x.startsWith("alfanauti-")).sort(); while (tutte.length > 14) unlinkSync(join(BACKUP, tutte.shift()!));
    return tutte.at(-1);
  } catch (e) { console.error("Copia di sicurezza non riuscita", e); if (adesso) throw e; }
}
copia(); setInterval(() => copia(), 3 * 3600000);
// via le foto caricate e mai usate
function pulisciFoto() {
  const usate = new Set([...tutti("SELECT foto FROM utenti"), ...tutti("SELECT foto FROM garage"), ...tutti("SELECT foto FROM avvisi"), ...tutti("SELECT dati FROM gadget").map((g) => JSON.parse(g.dati))].map((x) => x.foto).filter(Boolean));
  for (const f of readdirSync(MEDIA)) { try { if (!usate.has("/media/" + f) && Date.now() - statSync(join(MEDIA, f)).mtimeMs > DAY) unlinkSync(join(MEDIA, f)); } catch {} }
}
setInterval(pulisciFoto, 6 * 3600000);
setInterval(() => { const n = Date.now(); fai("DELETE FROM tentativi WHERE reset<?", n); fai("DELETE FROM sessioni WHERE scade<?", n); }, 3600000);

/* ---------------- file dell'app ---------------- */
const TIPI: Record<string, string> = { ".m4a": "audio/mp4", ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".json": "application/manifest+json", ".webp": "image/webp", ".png": "image/png", ".jpg": "image/jpeg", ".woff2": "font/woff2", ".svg": "image/svg+xml", ".txt": "text/plain; charset=utf-8" };
const FILE = new Map<string, { b: Uint8Array | string; t: string; z?: Uint8Array }>();
(function carica(d: string, p: string) { for (const f of readdirSync(d).sort()) { const x = join(d, f); if (statSync(x).isDirectory()) carica(x, p + f + "/"); else FILE.set(p + f, { b: readFileSync(x), t: TIPI[extname(f)] || "application/octet-stream" }); } })(PUB, "/");
for (const n of ["gruppo.js", "gruppo.svg"]) FILE.set("/" + n, { b: readFileSync(join(ROOT, n)), t: TIPI[extname(n)] }); // le finestre di Dama Group: lo stesso file in tutte le app
const h0 = createHash("sha256"); for (const [k, f] of FILE) { h0.update(k); h0.update(f.b as Uint8Array); } for (const f of readdirSync(ROOT).filter((x) => /\.(ts|mjs)$/.test(x)).sort()) h0.update(readFileSync(join(ROOT, f)));
const VERSIONE = h0.digest("hex").slice(0, 12);
for (const [, f] of FILE) if (/javascript|css|html|manifest/.test(f.t)) { f.b = new TextDecoder().decode(f.b as Uint8Array).replaceAll("__VERSIONE__", VERSIONE).replaceAll("__ORIGINE__", Bun.env.RAILWAY_PUBLIC_DOMAIN ? "https://" + Bun.env.RAILWAY_PUBLIC_DOMAIN : ""); f.z = Bun.gzipSync(enc.encode(f.b)); }
try { JSON.parse(FILE.get("/manifest.json")!.b as string); } catch { console.error("ERRORE: manifest.json non valido"); }
const FINTA = await Bun.password.hash(randomBytes(12).toString("hex"));

// Amministratore locale. Il nome di accesso non è un indirizzo registrabile.
// La migrazione non cambia mai credenziali, cariche o tessere già assegnate.
const improntaDama=Buffer.from(Bun.env.DAMA_BOOT_HASH||"", "base64").toString("utf8");
if (/^\$2[aby]\$12\$[./a-zA-Z0-9]{53}$/.test(improntaDama) && !metaGet("owner-dama-v1")) {
  db.transaction(()=>{
    if (uno("SELECT 1 FROM utenti WHERE lower(email)='dama'")) return;
    const id=nid(), adesso=Date.now();
    const ruolo=uno("SELECT 1 FROM utenti WHERE ruolo='presidente'")?"staff":"presidente";
    fai("INSERT INTO utenti(id,nome,sopra,email,pass,ruolo,invito,creato,visto) VALUES(?,?,?,?,?,?,?,?,?)",id,"Dama","Dama","dama",improntaDama,ruolo,codice(6),adesso,adesso);
    assicuraTessera({id,ruolo});
    if (ruolo==="presidente") metaSet("presidente", (Bun.env.CODICE_PRESIDENTE_HASH||"").trim()||"assegnata");
    metaSet("owner-dama-v1","1"); cambia();
    console.log("Account amministratore del club pronto",ruolo);
  })();
}

function servi(req: Request, p: string) {
  const f = FILE.get(p === "/favicon.ico" ? "/img/favicon.png" : p); if (!f) return null;
  const lungo = /^\/(fonts|img)\//.test(p) || new URL(req.url).searchParams.has("v");
  const h: Record<string, string> = { ...SEC, "Content-Type": f.t, "Cache-Control": lungo ? "public, max-age=31536000, immutable" : "no-cache", Vary: "Accept-Encoding" };
  if (f.z && /\bgzip\b/.test(req.headers.get("accept-encoding") || "")) return new Response(f.z, { headers: { ...h, "Content-Encoding": "gzip" } });
  return new Response(f.b, { headers: h });
}

/* ---------------- calendario ---------------- */
function romaUtc(d: string, o: string) { // ora italiana -> UTC, con l'ora legale
  const t = Date.parse(`${d}T${o}:00Z`), f = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Rome", dateStyle: "short", timeStyle: "medium" }), diff = Date.parse(f.format(t).replace(" ", "T") + "Z") - t;
  return new Date(t - diff).toISOString().replace(/[-:]|\.\d{3}/g, "");
}
function calendario(id: string) {
  const r = uno("SELECT * FROM eventi WHERE id=?", id); if (!r) return null; const e = JSON.parse(r.dati); if (!e.data) return null;
  const x = (t: string) => String(t || "").replace(/[\\;,]/g, (c) => "\\" + c).replace(/\r?\n/g, "\\n"), piega = (l: string) => { const o: string[] = []; let c = ""; for (const ch of l) { if (Buffer.byteLength(c + ch) > 73) { o.push(c); c = " "; } c += ch; } o.push(c); return o.join("\r\n"); };
  const g = e.data.replaceAll("-", ""), dopo = new Date(Date.parse(e.data) + DAY).toISOString().slice(0, 10).replaceAll("-", "");
  const quando = e.ora ? [`DTSTART:${romaUtc(e.data, e.ora)}`, "DURATION:PT3H"] : [`DTSTART;VALUE=DATE:${g}`, `DTEND;VALUE=DATE:${dopo}`];
  const righe = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Alfanauti Club//IT", "BEGIN:VEVENT", `UID:${r.id}@alfanauti`, `DTSTAMP:${new Date(r.agg).toISOString().replace(/[-:]|\.\d{3}/g, "")}`, ...quando, `SUMMARY:${x("Alfanauti Club: " + e.titolo)}`, `LOCATION:${x(e.luogo)}`, `DESCRIPTION:${x(e.testo)}`, "END:VEVENT", "END:VCALENDAR"];
  return new Response(righe.map(piega).join("\r\n") + "\r\n", { headers: { ...NOSTORE, "Content-Type": "text/calendar; charset=utf-8", "Content-Disposition": 'inline; filename="tappa-alfanauti.ics"' } });
}

/* ---------------- instradamento ---------------- */
function mioCartellino() { // per la Centrale delle app dentro Stelvio: solo numeri
  const g = Date.now() - DAY, n = (q: string, ...p: any[]) => Number(uno(q, ...p)?.n || 0), copie = readdirSync(BACKUP).filter((x) => x.startsWith("alfanauti-")).sort();
  return { app: "alfanauti", versione: RELEASE, avviato: STARTED, indirizzo: INS.indirizzi().vero, archivio: n("SELECT 1 AS n") === 1, sincronia: 10, profili: n("SELECT COUNT(*) AS n FROM utenti"), maxProfili: Number(IMP.massimo) || 20, attivi24h: n("SELECT COUNT(*) AS n FROM utenti WHERE visto>?", g), ultimaAttivita: n("SELECT MAX(visto) AS n FROM utenti"),
    fa: [["Soci con tessera attiva", n("SELECT COUNT(DISTINCT utente) AS n FROM tessere WHERE stato='attiva' AND tipo<>'friend' AND anno>=?", annoVero())], ["Richieste da vedere", n("SELECT COUNT(*) AS n FROM tessere WHERE stato IN ('attesa','verifica')")], ["Messaggi da leggere", n("SELECT COUNT(*) AS n FROM messaggi WHERE staff=0 AND letto=0")], ["Voci in Officina e club", CAS.conta()], ["Collegati adesso", ascolto.size], ["Richieste sospette fermate, 24 ore", SCUDO.conto().fermate]], errori24h: ERRORI.filter((e) => e.t > g).length, ultimaCopia: copie.at(-1) || null, copie: copie.length,
    accessiNo24h: SCUDO.conto().accessiNo24h, bloccati24h: SCUDO.conto().bloccati24h, scudo: SCUDO.conto() };
}
/** per l'app Dama Group: che cosa succede oggi e che cosa c'è da fare. Solo numeri, mai nomi, telefoni o incassi. */
function perGruppo() {
  const g = oggi(), n = (q: string, ...p: any[]) => Number(uno(q, ...p)?.n || 0), da = Date.parse(romaUtc(g, "00:00").replace(/^(\d{4})(\d\d)(\d\d)T(\d\d)(\d\d)(\d\d)Z$/, "$1-$2-$3T$4:$5:$6Z"));
  const prossima = righe("eventi").filter((e: any) => e.data && e.data >= g).sort((a: any, b: any) => (a.data < b.data ? -1 : 1))[0];
  return { ...mioCartellino(), oggi: [["Nuovi iscritti oggi", n("SELECT COUNT(*) AS n FROM utenti WHERE creato>=?", da)], ["Messaggi di oggi", n("SELECT COUNT(*) AS n FROM messaggi WHERE creato>=?", da)], ["Ordini di oggi", n("SELECT COUNT(*) AS n FROM ordini WHERE creato>=?", da)], ["Persone alla prossima tappa", prossima ? n("SELECT SUM(persone) AS n FROM adesioni WHERE evento=?", prossima.id) : 0]],
    fare: ([["Tessere da controllare", n("SELECT COUNT(*) AS n FROM tessere WHERE stato IN ('attesa','verifica')"), "/#/plancia"], ["Ordini da controllare", n("SELECT COUNT(*) AS n FROM ordini WHERE stato='verifica'"), "/#/plancia/ordini"], ["Messaggi da leggere", n("SELECT COUNT(*) AS n FROM messaggi WHERE staff=0 AND letto=0"), "/#/plancia/messaggi"], ["Password dimenticate", INS.richieste().length, "/#/profilo/richieste"]] as [string, number, string][]).filter((x) => x[1] > 0) };
}
/* ---------------- Dama Shield e Dama Group (scudo.mjs, gruppo.mjs, gruppo.js e gruppo.svg sono gli stessi file in tutte le app Dama) ---------------- */
// lo scudo ferma chi manda troppe richieste; chi è già entrato ha un conto tutto suo e continua a usare l'app
const CHIAVE_C = sha(Bun.env.CENTRALE_KEY || randomBytes(16).toString("hex")), CHIAVE_G = sha(Bun.env.GRUPPO_KEY || randomBytes(16).toString("hex"));
const SCUDO = scudo({
  nome: "Alfanauti Club", flussi: /^\/api\/flusso$/, pesanti: /^\/api\/(accesso|iscrizione|password|elimina-account|presidente|tessera\/collega|insieme\/(dimenticato|nuovo)|legame\/(collega|permessi))$/,
  corpi: [[/^\/api\/foto$/, 4_100_000], [/^\/api\/vocale$/, 2_600_000], [/^\/api\/cassetta$/, 950_000], [/./, 70_000]],
  gettone: (h: any) => /(?:^|;\s*)ac_s=([a-f0-9]{64})/.exec(h("cookie") || "")?.[1] || /^Bearer (\S{20,200})$/.exec(h("authorization") || "")?.[1] || "",
  persona: (g: string) => { const k = sha(g); return k === CHIAVE_C ? "centrale" : k === CHIAVE_G ? "gruppo" : uno("SELECT utente FROM sessioni WHERE h=? AND scade>?", k, Date.now())?.utente || LEG.persona(g); },
  avvisa: ({ fermate }: any) => PUSH.a(idStaff(), { titolo: "Traffico insolito", testo: `Lo scudo ha fermato ${fermate} richieste in un minuto. Chi è già entrato continua a usare l’app.`, url: "/#/plancia", tag: "scudo" }),
});
// di chi è l'app, privacy, condizioni, segnalazioni, persone bloccate, avvisi e collegamento con l'app che le gestisce tutte
const GRU = gruppo({
  app: "alfanauti", nome: "Alfanauti Club", db, chiave: Bun.env.GRUPPO_KEY || "", cartella: DATA, archivi: [join(DATA, "alfanauti.sqlite")], scudo: SCUDO, dati: perGruppo, copia: () => copia(true), riavvia: () => ferma(1),
  testi: { ...TESTI, get vede() { return chiVede(IMP.titolare, IMP.contatto); } },
  avvisa: (titolo: string, t: string) => PUSH.a(idStaff(), { titolo, testo: t, url: "/#/plancia", tag: "gruppo" }), avvisaLui: (id: string, titolo: string, t: string) => PUSH.a([id], { titolo, testo: t, url: "/#/profilo/segnalazioni", tag: "gruppo" }),
  novita: () => { metaSet("gruppo", String(Number(metaGet("gruppo") || 0) + 1)); cambia(); }, // i telefoni aperti rileggono avvisi e risposte
});
// Stelvio, l'assistente: vede solo quello che il Presidente gli permette dal suo profilo (legame.mjs è lo stesso in tutte le app Dama, collegata.ts dice che cosa c'è qui)
const LEG = collegata({
  db, tutti, oggi, tappe: () => righe("eventi"), utente: (id: string) => uno("SELECT nome, ruolo FROM utenti WHERE id=?", id), dimenticati: () => INS.richieste().filter((r: any) => !(r.scade > Date.now())), cassa: laCassa,
  verifica: async (id: string, p: string) => { const u = uno("SELECT pass FROM utenti WHERE id=?", id); return !!u && Bun.password.verify(p, u.pass); },
});
async function conStelvio(req: Request, via: string, b: any, u: any) { const r = await LEG.rispondi(via, req.method, b, u && { uid: u.id }, /^Bearer (\S{20,200})$/.exec(req.headers.get("authorization") || "")?.[1]); return r ? json(r) : json({ errore: "Non trovato" }, 404); }
async function api(req: Request, url: URL, srv: any): Promise<Response> {
  const p = url.pathname.slice(5), u = chi(req), IP = ip(req, srv), casa = req.headers.get("host") || "", lui = u && { uid: u.id, h: u.h, capo: staff(u) };
  if (req.method === "GET") {
    if (p === "insieme" || p.startsWith("insieme/")) { const r = await INS.rispondi(url.pathname, "GET", null, lui, IP, casa); return r ? json(r) : json({ errore: "Non trovato" }, 404); }
    if (p === "legame" || p.startsWith("legame/")) return conStelvio(req, url.pathname, null, u);
    if (p === "dati") {
      if (u && assicuraTessera(u)) cambia();
      const et = `W/"${V}-${VERSIONE}-${oggi()}-${u ? u.id + u.ruolo : "x"}"`;
      if (req.headers.get("if-none-match") === et) return new Response(null, { status: 304, headers: { ...SEC, ETag: et, "Cache-Control": "private, no-cache" } });
      return json(dati(u), 200, { ETag: et, "Cache-Control": "private, no-cache", Vary: "Cookie" });
    }
    if (p === "flusso") {
      if ([...ascolto.values()].filter((x) => x === IP).length >= 400 || ascolto.size > 3000) return json({ errore: "Troppi collegamenti" }, 429);
      let c: ReadableStreamDefaultController, t: any;
      return new Response(new ReadableStream({
        start(k) { c = k; ascolto.set(k, IP); k.enqueue(enc.encode(`retry: 4000\ndata: ${V}\n\n`)); t = setInterval(() => { try { k.enqueue(enc.encode(": ping\n\n")); } catch { clearInterval(t); ascolto.delete(k); } }, 20000); },
        cancel() { clearInterval(t); ascolto.delete(c); },
      }), { headers: { ...NOSTORE, "Content-Type": "text/event-stream; charset=utf-8", "Cache-Control": "no-cache, no-transform", "X-Accel-Buffering": "no" } });
    }
    if (p === "cassetta") { if (!u) no("Per continuare devi accedere", 401); return json(CAS.leggi({ id: u.id, nome: pubblico(u), capo: staff(u) }, Number(url.searchParams.get("da") || 0))); }
    if (p === "stato") { // per il resoconto ogni 3 ore: solo numeri, nessun dato personale
      const k = Bun.env.STATUS_KEY || ""; if (!k || sha(url.searchParams.get("k") || "") !== sha(k)) return json({ errore: "Non trovato" }, 404);
      const n = Date.now(), A = annoVero(), copie = readdirSync(BACKUP).filter((x) => x.startsWith("alfanauti-")).sort();
      return json({ ok: true, app: "alfanauti", versione: VERSIONE, avviato: new Date(STARTED).toISOString(), ora: new Date(n).toISOString(),
        iscritti: uno("SELECT COUNT(*) AS n FROM utenti").n, nuovi24h: uno("SELECT COUNT(*) AS n FROM utenti WHERE creato>?", n - DAY).n, attivi24h: uno("SELECT COUNT(*) AS n FROM utenti WHERE visto>?", n - DAY).n,
        soci: uno("SELECT COUNT(DISTINCT utente) AS n FROM tessere WHERE stato='attiva' AND tipo<>'friend' AND anno>=?", A).n,
        richiesteAperte: uno("SELECT COUNT(*) AS n FROM tessere WHERE stato IN ('attesa','verifica')").n, daPagare: uno("SELECT COUNT(*) AS n FROM tessere WHERE stato='dapagare'").n,
        tessereDaCollegare: uno("SELECT COUNT(*) AS n FROM pronte").n, ordiniDaVerificare: uno("SELECT COUNT(*) AS n FROM ordini WHERE stato='verifica'").n,
        messaggiNonLetti: uno("SELECT COUNT(*) AS n FROM messaggi WHERE staff=0 AND letto=0").n, recuperiPassword: INS.richieste().length,
        collegatiOra: ascolto.size, telefoniConNotifiche: PUSH.conta(), notificheMandate: PUSH.stat.mandate, notificheFallite: PUSH.stat.fallite, errori24h: ERRORI.filter((e) => e.t > n - DAY).length, ultimiErrori: ERRORI.slice(-5).map((e) => ({ quando: new Date(e.t).toISOString(), dove: e.p, cosa: e.m })),
        ultimaCopia: copie.at(-1) || null, copie: copie.length, integrita: uno("PRAGMA quick_check").quick_check });
    }
    if (p.startsWith("verifica/")) {
      if (bloccato("ver:" + IP, 400)) no("Troppe verifiche. Riprova tra un po’.", 429); conta("ver:" + IP, 10);
      const c = p.slice(9).toUpperCase(), t = /^[A-Z0-9]{16}$/.test(c) ? uno("SELECT t.*, u.nome, u.sopra, u.nascita FROM tessere t JOIN utenti u ON u.id=t.utente WHERE t.codice=?", c) : null;
      if (!t) return json({ valida: false, motivo: "Questa tessera non esiste" });
      const ok = t.stato === "attiva" && t.anno >= annoVero();
      return json({ valida: ok, motivo: ok ? "" : "Questa tessera non è più valida", tipo: t.tipo, nome: ok ? (t.tipo === "president" && t.sopra ? t.sopra : t.nome) : "", numero: t.numero, anno: t.anno, ...(u && staff(u) ? { utente: t.utente, timbri: tutti("SELECT evento FROM timbri WHERE utente=?", t.utente).map((x) => x.evento), minore: (eta(t.nascita) ?? 99) < 18 } : {}) });
    }
    if (p.startsWith("vocale/")) {
      if (!u) no("Accedi", 401); const f = p.slice(7), x = uno("SELECT m.utente FROM vocali v JOIN messaggi m ON m.id=v.msg WHERE v.file=?", f), v = x && (x.utente === u.id || staff(u)) ? VOC.leggi(f) : null;
      return v ? new Response(v.b, { headers: { ...SEC, ...testata(v) } }) : json({ errore: "Questo vocale non c’è più" }, 404);
    }
    if (p === "plancia/soci.csv" || p === "plancia/entrate.csv") { if (!u) no("Accedi", 401); soloStaff(u); logga(u.id, "Ha scaricato " + (p.includes("soci") ? "il libro soci" : "le entrate")); return p.includes("soci") ? libroSoci() : libroCassa(); }
    return json({ errore: "Non trovato" }, 404);
  }
  if (req.method !== "POST") return json({ errore: "Metodo non previsto" }, 405);
  // le modifiche arrivano solo dalle pagine dell'app
  const or = req.headers.get("origin"); if (or && new URL(or).host !== (req.headers.get("x-forwarded-host") || req.headers.get("host") || url.host)) no("Richiesta non valida", 403);
  if (p === "foto") {
    if (!u) no("Accedi per caricare una foto", 401); limite("foto:" + u.id, 40, 60);
    if (Number(req.headers.get("content-length") || 0) > 4_000_000) no("La foto è troppo grande", 413);
    const b = new Uint8Array(await req.arrayBuffer()); if (b.length > 4_000_000) no("La foto è troppo grande", 413);
    const est = tipoFoto(b); if (!est) no("Formato non supportato: usa una foto JPG, PNG o WebP", 415);
    const n = randomBytes(16).toString("hex") + "." + est; await Bun.write(join(MEDIA, n), b); return json({ url: "/media/" + n });
  }
  if (p === "vocale") {
    if (!u) no("Accedi per mandare un vocale", 401); if (Number(req.headers.get("content-length") || 0) > VOCE_MAX) no("Il vocale è troppo lungo.", 413);
    try { return json(VOC.salva(new Uint8Array(await req.arrayBuffer()), u.id)); } catch (e: any) { if (e.stato) no(e.message, e.stato); throw e; }
  }
  if (p === "cassetta") {
    if (!u) no("Per continuare devi accedere", 401); limite("cas:" + u.id, 1500, 15, "Troppe modifiche insieme. Riprova tra poco.");
    const t = await req.text(); if (t.length > 900000) no("Troppi dati", 413);
    let b: any; try { b = JSON.parse(t); } catch { no("Dati non validi"); }
    try { return json(CAS.scrivi({ id: u.id, nome: pubblico(u), capo: staff(u) }, b)); } catch (e: any) { no(e.message, 400); }
  }
  const grezzo = await req.text(); if (grezzo.length > 60000) no("Troppi dati", 413);
  let b: any = {}; try { b = JSON.parse(grezzo || "{}"); } catch { no("Dati non validi"); } if (!b || typeof b !== "object" || Array.isArray(b)) b = {};
  if (p.startsWith("legame/")) return conStelvio(req, url.pathname, b, u);
  if (p.startsWith("insieme/")) {
    if (p === "insieme/codice") guardaCodice(b, u);
    const r = await INS.rispondi(url.pathname, "POST", b, lui, IP, casa); if (!r) return json({ errore: "Non trovato" }, 404);
    if (p === "insieme/codice") logga(u.id, `Ha preparato le istruzioni per rientrare per ${r.nome}`);
    if (/\/(dimenticato|nuovo|togli)$/.test(p)) cambia(); // chi è in Plancia vede subito quante richieste ci sono
    return p === "insieme/nuovo" ? entra(req, url, r.uid, b.dispositivo, r) : json(r);
  }
  const st = p.startsWith("plancia/"), nome = st ? p.slice(8) : p, gruppo = st ? DASTAFF : Object.hasOwn(LIBERE, nome) ? LIBERE : DASOCIO;
  if (!Object.hasOwn(gruppo, nome)) return json({ errore: "Non trovato" }, 404);
  if (gruppo !== LIBERE) { if (!u) no("Per continuare devi accedere", 401); if (st) soloStaff(u); }
  const r = await gruppo[nome](b, u, { req, url, ip: IP });
  if (r instanceof Response) return r;
  if (!r?.muto) cambia();
  return json({ ok: true, ...(r || {}), v: V });
}

const ERRORI: { t: number; p: string; m: string }[] = [];
const server = Bun.serve({
  port: PORT, idleTimeout: 120, maxRequestBodySize: 4_200_000,
  fetch: SCUDO.bun(async (req: Request, srv: any) => {
    const url = new URL(req.url), p = url.pathname;
    try {
      if (p === "/health") return json({ ok: true, release: RELEASE, versione: VERSIONE, avviato: new Date(STARTED).toISOString() });
      if (p === "/version.json") return json({ versione: VERSIONE });
      if (p === "/api/centrale") return await cartellino(req, Bun.env.CENTRALE_KEY, mioCartellino, () => copia(true));
      if (GRU.mia(p) && !FILE.has(p)) { const u = p.startsWith("/api/") ? chi(req) : null, r = await GRU.bun(req, { chi: u && { uid: u.id, nome: u.nome }, ip: ip(req, srv), sec: SEC }); if (r) return r; }
      if (p.startsWith("/api/")) return await api(req, url, srv);
      if (p.startsWith("/media/")) {
        const n = p.slice(7), f = Bun.file(join(MEDIA, n)); if (!/^[a-f0-9]{32}\.(webp|jpg|png)$/.test(n) || !(await f.exists())) return new Response("Foto non trovata", { status: 404, headers: SEC });
        return new Response(f, { headers: { ...SEC, "Content-Type": TIPI[extname(n)], "Cache-Control": "public, max-age=31536000, immutable" } });
      }
      if (p.startsWith("/tappa/") && p.endsWith(".ics")) return calendario(decodeURIComponent(p.slice(7, -4))) || new Response("Questa tappa non ha ancora una data", { status: 404, headers: { ...SEC, "Content-Type": "text/plain; charset=utf-8" } });
      if (p !== "/" && p !== "/index.html") { const f = servi(req, decodeURIComponent(p)); if (f) return f; }
      if (p === "/" || p === "/index.html" || p.startsWith("/t/")) return servi(req, "/index.html")!;
      return new Response("Pagina non trovata", { status: 404, headers: { ...SEC, "Content-Type": "text/plain; charset=utf-8" } });
    } catch (e: any) {
      if (e?.stato) return json({ errore: e.message }, e.stato);
      console.error("Errore", p, e); ERRORI.push({ t: Date.now(), p: p.slice(0, 60), m: String(e?.message || e).slice(0, 160) }); if (ERRORI.length > 200) ERRORI.shift();
      return json({ errore: "Qualcosa non ha funzionato. Riprova." }, 500);
    }
  }),
});
console.info(`Alfanauti Club ${VERSIONE} su :${server.port} · dati in ${DATA} · ${uno("SELECT COUNT(*) AS n FROM utenti").n} iscritti · timbri per il premio: ${PASSAPORTO.timbri}`);
function ferma(codice: number) { try { db.exec("PRAGMA wal_checkpoint(TRUNCATE)"); db.close(); } catch {} process.exit(codice); }
for (const s of ["SIGTERM", "SIGINT"] as const) process.on(s, () => ferma(0));
