// Dama Zampa (ex Dama Grooming) — server cloud (Bun + SQLite sul volume /data)
// Login con profili e PIN, sincronizzazione dei dati tra tutti i dispositivi,
// eventi in tempo reale, foto, backup automatici e riepilogo per il report delle 12 ore.
import { Database } from "bun:sqlite";
import { cassetta } from "./cassetta.ts";
import { cartellino } from "./cartellino.ts";
import { maintenance } from "./maintenance.ts";
import { vocali, pulito as vocePulita, testata, MAX as VOCE_MAX } from "./vocali.mjs";
import { scudo } from "./scudo.mjs";
import { gruppo } from "./gruppo.mjs";
import { agenti } from "./agenti.mjs"; import { squadra as squadraAgenti } from "./agenti-squadra.mjs"; // «squadra» da solo qui è già un’altra funzione
import { TESTI } from "./gruppo-testi.mjs";
import { insieme, pinDebole, apparecchio } from "./insieme.mjs";
import { collegata } from "./collegata.ts";
import { mkdirSync, existsSync, readdirSync, readFileSync, statSync, unlinkSync } from "node:fs";
import { join, extname } from "node:path";
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { brotliCompressSync, gzipSync } from "node:zlib";

const ROOT = import.meta.dir;
const PORT = Number(Bun.env.PORT || 3000);
const ON_RAILWAY = !!(Bun.env.RAILWAY_ENVIRONMENT_NAME || Bun.env.RAILWAY_PROJECT_ID);
if (ON_RAILWAY && !Bun.env.DATA_DIR && !existsSync("/data")) {
  // senza volume i dati sparirebbero al primo aggiornamento: meglio non partire
  console.error("ERRORE: manca il volume /data. Collega un volume al servizio prima di avviare l'app.");
  process.exit(1);
}
const DATA = Bun.env.DATA_DIR || (existsSync("/data") ? "/data" : join(ROOT, ".data"));
const MEDIA = join(DATA, "media");
const BACKUP = join(DATA, "backup");
for (const d of [DATA, MEDIA, BACKUP]) mkdirSync(d, { recursive: true });
const RELEASE = "1.1 definitiva"; // la versione che si legge nell'app: si cambia solo qui
const STARTED = Date.now();
const VOC = vocali({ cartella: join(DATA, "vocali") }); // messaggi vocali della chat
const DAY = 86400000;
const SESSION_DAYS = 180;

/* ---------------- database ---------------- */
const db = new Database(join(DATA, "grooming.sqlite"), { create: true });
db.exec(`PRAGMA journal_mode=WAL; PRAGMA synchronous=NORMAL; PRAGMA busy_timeout=5000;
CREATE TABLE IF NOT EXISTS docs(c TEXT NOT NULL, id TEXT NOT NULL, seq INTEGER NOT NULL, v TEXT, del INTEGER NOT NULL DEFAULT 0, by TEXT, ts INTEGER NOT NULL, PRIMARY KEY(c,id));
CREATE INDEX IF NOT EXISTS docs_seq ON docs(seq);
CREATE INDEX IF NOT EXISTS dz_chat_ts ON docs(ts) WHERE c='chat' AND del=0;
CREATE TABLE IF NOT EXISTS users(id TEXT PRIMARY KEY, nome TEXT NOT NULL, pin TEXT NOT NULL, avatar TEXT, colore TEXT, ruolo TEXT NOT NULL DEFAULT 'admin', ord INTEGER NOT NULL DEFAULT 0, creato INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS sessions(h TEXT PRIMARY KEY, user TEXT NOT NULL, exp INTEGER NOT NULL, device TEXT, creato INTEGER NOT NULL, seen INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS inviti(h TEXT PRIMARY KEY, ruolo TEXT NOT NULL, scade INTEGER NOT NULL, da TEXT);
CREATE TABLE IF NOT EXISTS attempts(k TEXT PRIMARY KEY, n INTEGER NOT NULL, reset INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS telefoni(h TEXT PRIMARY KEY, user TEXT NOT NULL, visto INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS foto_via(f TEXT PRIMARY KEY, ts INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS meta(k TEXT PRIMARY KEY, v TEXT NOT NULL);`);

const metaGet = (k: string) => (db.query("SELECT v FROM meta WHERE k=?").get(k) as any)?.v as string | undefined;
const metaSet = (k: string, v: string) => db.query("INSERT INTO meta(k,v) VALUES(?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v").run(k, v);
let EPOCH = metaGet("epoch");
if (!EPOCH) { EPOCH = randomBytes(8).toString("hex"); metaSet("epoch", EPOCH); }
let SEQ: number = (db.query("SELECT COALESCE(MAX(seq),0) AS m FROM docs").get() as any).m;

const sha = (s: string) => createHash("sha256").update(s).digest("hex");
const ID = /^[A-Za-z0-9_.\-]{1,80}$/;
const COLL = new Set(["animali", "appuntamenti", "vendite", "ordini", "schede", "corsi", "config", "chat", "prodotti", "promo", "letture"]);

/* ---------------- profili ---------------- */
function seedUsers() {
  const n = (db.query("SELECT COUNT(*) AS n FROM users").get() as any).n;
  if (n > 0) return;
  let list: any[] = [];
  try { list = JSON.parse(Bun.env.DG_SEED_USERS || "[]"); } catch { list = []; }
  const ins = db.query("INSERT INTO users(id,nome,pin,avatar,colore,ruolo,ord,creato) VALUES(?,?,?,?,?,?,?,?)");
  list.forEach((u, i) => {
    if (u && ID.test(u.id) && typeof u.nome === "string" && typeof u.pin === "string" && u.pin.startsWith("$"))
      ins.run(u.id, u.nome.slice(0, 40), u.pin, u.avatar || null, u.colore || null, "admin", i, Date.now());
  });
  if (!list.length) console.warn("ATTENZIONE: nessun profilo. Imposta DG_SEED_USERS.");
}
seedUsers();

/* One-time operator-authorized PIN rotation. The new Argon2id hashes are supplied
   by the deployment environment, never by the client or committed in source. */
function rotateRequestedPins() {
  const marker = "pin_rotation_20261215_v1";
  if (metaGet(marker)) return;
  const entries = [
    { id: "manuel", hash: Bun.env.DG_PIN_RESET_MANUEL_HASH },
    { id: "christian", hash: Bun.env.DG_PIN_RESET_CHRISTIAN_HASH }
  ];
  if (!entries.some(e => e.hash)) return;
  if (!entries.every(e => typeof e.hash === "string" && /^\$argon2id\$v=19\$m=65536,t=3,p=1\$[A-Za-z0-9+/]+\$[A-Za-z0-9+/]+$/.test(e.hash))) {
    console.error("DG PIN rotation: invalid configuration; no change applied");
    return;
  }
  try {
    db.transaction(() => {
      for (const e of entries) {
        const u = db.query("SELECT id FROM users WHERE id=?").get(e.id);
        if (!u) throw new Error("target profile missing");
      }
      for (const e of entries) {
        db.query("UPDATE users SET pin=? WHERE id=?").run(e.hash!, e.id);
        db.query("DELETE FROM sessions WHERE user=?").run(e.id);
        db.query("DELETE FROM attempts WHERE k=?").run("u:" + e.id);
      }
      metaSet(marker, new Date().toISOString());
    })();
    console.info("DG PIN rotation: completed for both existing profiles");
  } catch {
    console.error("DG PIN rotation: not applied; existing data preserved");
  }
}
rotateRequestedPins();

/** l'arancione di prima è diventato il lime del logo: chi l'aveva scelto si ritrova il colore nuovo */
const pubUser = (u: any) => ({ id: u.id, nome: u.nome, avatar: u.avatar || "", colore: u.colore === "#ff8a1f" ? "#a8ff00" : u.colore || "", ruolo: u.ruolo });
function nuovoUtente(nome: string, hash: string, ruolo: string) {
  let id = nome.toLowerCase().normalize("NFD").replace(/[^a-z0-9]+/g, "").slice(0, 24) || "utente";
  while (db.query("SELECT 1 FROM users WHERE id=?").get(id)) id += Math.floor(Math.random() * 10);
  db.query("INSERT INTO users(id,nome,pin,avatar,colore,ruolo,ord,creato) VALUES(?,?,?,?,?,?,?,?)").run(id, nome, hash, "iniziali", null, ruolo === "admin" ? "admin" : "operatore", users().length, Date.now());
  return id;
}
const users = () => (db.query("SELECT * FROM users ORDER BY ord, creato").all() as any[]);

/* ---------------- sessioni e limiti ---------------- */
function clientIp(req: Request, srv: any) {
  // l'ultimo indirizzo lo aggiunge il proxy di Railway: quelli prima li può scrivere chiunque
  const real = (req.headers.get("x-real-ip") || "").trim();
  const fwd = (req.headers.get("x-forwarded-for") || "").split(",").map((x) => x.trim()).filter(Boolean).pop() || "";
  return (real || fwd || srv?.requestIP?.(req)?.address || "?").slice(0, 80);
}
function blocked(k: string, max: number) {
  const r = db.query("SELECT n, reset FROM attempts WHERE k=?").get(k) as any;
  return !!r && r.reset > Date.now() && r.n >= max;
}
function failed(k: string, minuti = 15) {
  const now = Date.now();
  const r = db.query("SELECT n, reset FROM attempts WHERE k=?").get(k) as any;
  if (!r || r.reset <= now) db.query("INSERT INTO attempts(k,n,reset) VALUES(?,1,?) ON CONFLICT(k) DO UPDATE SET n=1, reset=excluded.reset").run(k, now + minuti * 60000);
  else db.query("UPDATE attempts SET n=n+1 WHERE k=?").run(k);
}
/* Un telefono da cui una persona è già entrata porta un segno che solo lui conosce: ha un conto dei tentativi tutto suo.
   Così chi insiste con i PIN sbagliati su un profilo non lascia fuori la persona vera, e per gli sconosciuti il limite può essere severo. */
const segnoTelefono = (req: Request) => { const m = /(?:^|;\s*)dz_tel=([a-f0-9]{64})/.exec(req.headers.get("cookie") || ""); return m ? sha(m[1]) : ""; };
const telefonoDi = (h: string, uid: string) => !!h && !!db.query("SELECT 1 FROM telefoni WHERE h=? AND user=?").get(h, uid);
function ricordaTelefono(req: Request, uid: string) {
  const m = /(?:^|;\s*)dz_tel=([a-f0-9]{64})/.exec(req.headers.get("cookie") || ""), t = m ? m[1] : randomBytes(32).toString("hex");
  db.query("INSERT INTO telefoni(h,user,visto) VALUES(?,?,?) ON CONFLICT(h) DO UPDATE SET user=excluded.user, visto=excluded.visto").run(sha(t), uid, Date.now());
  return `dz_tel=${t}; Path=/api; HttpOnly; SameSite=Strict; Max-Age=34560000${ON_RAILWAY ? "; Secure" : ""}`;
}
function cookieToken(req: Request) {
  const m = /(?:^|;\s*)dg_s=([a-f0-9]{64})/.exec(req.headers.get("cookie") || "");
  return m ? m[1] : "";
}
function session(req: Request, url: URL) {
  const raw = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "") || (url.pathname === "/api/events" ? cookieToken(req) : "");
  if (!/^[a-f0-9]{64}$/.test(raw)) return null;
  const h = sha(raw);
  const s = db.query("SELECT s.h, s.user, s.exp, s.seen, u.nome, u.ruolo FROM sessions s JOIN users u ON u.id = s.user WHERE s.h = ?").get(h) as any;
  if (!s || s.exp < Date.now()) return null;
  const now = Date.now();
  if (now - s.seen > 15000) db.query("UPDATE sessions SET seen=?, exp=? WHERE h=?").run(now, now + SESSION_DAYS * DAY, h);
  return s as { h: string; user: string; nome: string; ruolo: string };
}
const validPin = (p: any) => typeof p === "string" && /^\d{6}$/.test(p);
/** un PIN nuovo: "" se va bene, altrimenti la frase da mostrare */
const pinNuovo = (p: any) => !validPin(p) ? "Il PIN deve avere 6 cifre" : pinDebole(p) ? "Questo PIN è troppo facile da indovinare: scegline un altro" : "";
/** apre la sessione su questo telefono; se il telefono è nuovo, gli altri della stessa persona lo sanno subito */
function nuovaSessione(req: Request, uid: string, b: any) {
  const token = randomBytes(32).toString("hex"), now = Date.now(), nome = apparecchio(String(req.headers.get("user-agent") || b.device || ""));
  db.query("INSERT INTO sessions(h,user,exp,device,creato,seen) VALUES(?,?,?,?,?,?)").run(sha(token), uid, now + SESSION_DAYS * DAY, nome, now, now);
  I.accesso(uid, sha(token), nome, b.tel);
  return token;
}

/* ---------------- tempo reale (SSE) ---------------- */
const enc = new TextEncoder();
const listeners = new Map<ReadableStreamDefaultController, { user: string; h: string }>();
/** un avviso del profilo ("richiesta", "accesso") a chi serve; con "fuori" il telefono scollegato torna subito all'ingresso */
function dillo(a: (x: { user: string; h: string }) => boolean, cosa: string) { const msg = enc.encode(`event: insieme\ndata: ${cosa}\n\n`); for (const [c, x] of listeners) if (a(x)) { try { c.enqueue(msg); } catch { listeners.delete(c); } } }
function chiudiSessione(h: string) {
  db.query("DELETE FROM sessions WHERE h=?").run(h); dillo((x) => x.h === h, "fuori");
  for (const [c, x] of listeners) if (x.h === h) { listeners.delete(c); try { c.close(); } catch {} }
}
/** un avviso, una risposta o i dati della società sono cambiati in Dama Group: i telefoni aperti li rileggono */
function novitaGruppo() { const msg = enc.encode("event: gruppo\ndata: 1\n\n"); for (const [c] of listeners) { try { c.enqueue(msg); } catch { listeners.delete(c); } } }
function notify() {
  const msg = enc.encode(`data: ${SEQ}\n\n`);
  for (const [c] of listeners) { try { c.enqueue(msg); } catch { listeners.delete(c); } }
}
/** nomi, foto o persone del team non sono documenti: i telefoni li rileggono anche se il numero dei dati è lo stesso */
function squadra() { notify(); dillo(() => true, "profili"); }
function events(user: string, h: string) {
  let ctrl: ReadableStreamDefaultController; let timer: any;
  const stream = new ReadableStream({
    start(c) {
      ctrl = c; listeners.set(c, { user, h });
      c.enqueue(enc.encode(`retry: 4000\ndata: ${SEQ}\n\n`));
      timer = setInterval(() => { try { c.enqueue(enc.encode(`: ping\n\n`)); } catch { clearInterval(timer); listeners.delete(c); } }, 20000);
    },
    cancel() { clearInterval(timer); listeners.delete(ctrl); },
  });
  return new Response(stream, { headers: { "Content-Type": "text/event-stream; charset=utf-8", "Cache-Control": "no-cache, no-transform", "X-Accel-Buffering": "no", Connection: "keep-alive" } });
}
function presence() {
  const rows = db.query("SELECT user, MAX(seen) AS seen FROM sessions GROUP BY user").all() as any[];
  const live = new Set([...listeners.values()].map((x) => x.user));
  const out: Record<string, { seen: number; live: boolean }> = {};
  for (const r of rows) out[r.user] = { seen: r.seen, live: live.has(r.user) };
  for (const u of live) if (!out[u]) out[u] = { seen: Date.now(), live: true };
  return out;
}

/* ---------------- sincronizzazione ---------------- */
const getDoc = db.query("SELECT v, del FROM docs WHERE c=? AND id=?");
const putDoc = db.query("INSERT INTO docs(c,id,seq,v,del,by,ts) VALUES(?,?,?,?,?,?,?) ON CONFLICT(c,id) DO UPDATE SET seq=excluded.seq, v=excluded.v, del=excluded.del, by=excluded.by, ts=excluded.ts");
const since = db.query("SELECT c, id, seq, v, del, by, ts FROM docs WHERE seq > ? ORDER BY seq LIMIT ?");

/* Nuovo marchio Dama Zampa (dicembre 2026).
   brandText cambia il nome vecchio dell'attività in "Dama Zampa": "Dama Grooming", "Dama Training" e le due insieme
   ("Dama Grooming & Training", "Dama Grooming e Dama Training"); un testo tutto in maiuscolo resta in maiuscolo.
   "Lezione Dama Training" diventa "Lezione di addestramento". Non tocca foto (data:), link e nomi senza spazio
   (damagrooming.it, @dama.grooming), né la parola "grooming" da sola (es. "Toelettatura & Grooming"). */
const BRAND_PAIR = /\bdama\s+(?:grooming|training)(?:\s*[&+\/]\s*|\s+(?:e|and)\s+|\s*,\s*(?=dama\s))(?:dama\s+)?(?:grooming|training)\b/gi;
const BRAND_ONE = /\bdama\s+(?:grooming|training)\b/gi;
const brandCase = (s: string) => s === s.toUpperCase() ? "DAMA ZAMPA" : "Dama Zampa";
function brandText(s: string) {
  if (s.startsWith("data:") || !/dama\s/i.test(s)) return s;
  return s.replace(/\bLezione\s+Dama\s+Training\b/g, "Lezione di addestramento").replace(BRAND_PAIR, brandCase).replace(BRAND_ONE, brandCase);
}
/* Applica brandText a tutti i testi di un documento (le chiavi restano uguali); cambia l'oggetto e lo restituisce. */
function brandAll(x: any): any {
  if (typeof x === "string") return brandText(x);
  if (Array.isArray(x)) return x.map(brandAll);
  if (x && typeof x === "object") { for (const k of Object.keys(x)) x[k] = brandAll(x[k]); return x; }
  return x;
}
/* La configurazione che arriva da un telefono con dati vecchi viene sempre corretta (nome, messaggi, testi). */
function brandConfig(v: any) { return brandAll(v); }
// Il marchio viene adattato in visualizzazione. I documenti storici restano invariati.
function applyChanges(changes: any[], user: string, capo = true) {
  const now = Date.now();
  const ok: string[] = [], bad: string[] = [];
  let wrote = 0;
  db.transaction(() => {
    for (const ch of changes) {
      const k = typeof ch?.k === "string" ? ch.k.slice(0, 40) : "";
      if (!ch || !COLL.has(ch.c) || typeof ch.id !== "string" || !ID.test(ch.id)) { bad.push(k); continue; }
      const cur = getDoc.get(ch.c, ch.id) as any;
      // in chat ognuno scrive a nome suo e cancella solo i suoi messaggi (chi amministra può ripristinare una copia)
      if (ch.c === "chat" && !capo && cur && !cur.del && JSON.parse(cur.v).da !== user) { bad.push(k); continue; }
      if (ch.del === true) {
        if (!cur || !cur.del) { const f = ch.c === "chat" && cur ? JSON.parse(cur.v).foto : ""; if (f) db.query("INSERT OR REPLACE INTO foto_via(f,ts) VALUES(?,?)").run(f, now); putDoc.run(ch.c, ch.id, ++SEQ, null, 1, user, now); wrote++; }
        ok.push(k); continue;
      }
      const p = ch.p;
      if (!p || typeof p !== "object" || Array.isArray(p)) { bad.push(k); continue; }
      let v: any;
      if (cur && !cur.del) v = { ...JSON.parse(cur.v), ...p };
      else if (cur && cur.del && ch.full !== true) { ok.push(k); continue; } // eliminato da un altro dispositivo: vince l'eliminazione
      else v = { ...p };
      v.id = ch.id; v.by = user; if (ch.c === "chat" && !capo) v.da = user;
      if (ch.c === "config" && ch.id === "cfg") brandConfig(v);
      if (ch.c === "chat" && "vocale" in v) { v.vocale = vocePulita(v.vocale); if (!v.vocale) delete v.vocale; }
      const str = JSON.stringify(v);
      if (str.length > 2_000_000) { bad.push(k); continue; }
      if (cur && !cur.del && cur.v === str) { ok.push(k); continue; }
      putDoc.run(ch.c, ch.id, ++SEQ, str, 0, user, now); wrote++; ok.push(k);
    }
  })();
  if (wrote) notify();
  return { ok, bad, wrote };
}

async function sync(req: Request, s: any) {
  const raw = await req.text();
  if (raw.length > 12_000_000) return json({ error: "Troppi dati in una volta" }, 413);
  let b: any; try { b = JSON.parse(raw); } catch { return json({ error: "Dati non validi" }, 400); }
  const changes = Array.isArray(b.changes) ? b.changes : [];
  if (changes.length > 2000) return json({ error: "Troppe modifiche in una volta" }, 413);
  let from = Number.isSafeInteger(b.since) && b.since >= 0 ? b.since : 0;
  let reset = false;
  if (b.epoch !== EPOCH || from > SEQ) { from = 0; reset = true; }
  const res = applyChanges(changes, s.user, s.ruolo === "admin");
  const LIMIT = 2500;
  const rows = since.all(from, LIMIT) as any[];
  const more = rows.length === LIMIT;
  const docs = rows.map((r) => ({ c: r.c, id: r.id, seq: r.seq, del: !!r.del, v: r.del ? null : JSON.parse(r.v), by: r.by, ts: r.ts }));
  return json({
    epoch: EPOCH, reset, more, seq: more ? rows[rows.length - 1].seq : SEQ, docs,
    ok: res.ok, bad: res.bad, now: Date.now(), versione: VERSION,
    profili: users().map(pubUser), presenza: presence(), io: s.user, controlli: checks.updates(b.lastCheck),
  });
}

/* ---------------- foto ---------------- */
function sniff(b: Uint8Array) {
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "jpg";
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return "png";
  if (b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 && b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50) return "webp";
  return "";
}
async function upload(req: Request) {
  const ct = req.headers.get("content-type") || "";
  let bytes: Uint8Array;
  if (ct.startsWith("application/json")) {
    const b: any = await req.json().catch(() => ({}));
    const m = /^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$/.exec(String(b.data || ""));
    if (!m) return json({ error: "Immagine non valida" }, 400);
    bytes = Uint8Array.from(Buffer.from(m[2], "base64"));
  } else bytes = new Uint8Array(await req.arrayBuffer());
  if (bytes.length > 6_000_000) return json({ error: "Immagine troppo grande" }, 413);
  const ext = sniff(bytes);
  if (!ext) return json({ error: "Formato non supportato" }, 415);
  const name = randomBytes(16).toString("hex") + "." + ext;
  await Bun.write(join(MEDIA, name), bytes);
  return json({ url: "/media/" + name });
}

/* ---------------- messaggi vocali: li sente solo chi ha un profilo ---------------- */
async function salvaVocale(req: Request, user: string) {
  if (Number(req.headers.get("content-length") || 0) > VOCE_MAX) return json({ error: "Il vocale è troppo lungo." }, 413);
  try { return json(VOC.salva(new Uint8Array(await req.arrayBuffer()), user)); } catch (e: any) { if (!e.stato) console.error("vocale", e); return json({ error: e.stato ? e.message : "Il vocale non si è salvato. Riprova." }, e.stato || 500); }
}
function daiVocale(id: string) { const v = VOC.leggi(id); return v ? new Response(v.b, { headers: { ...SEC, ...testata(v) } }) : json({ error: "Questo vocale non c’è più" }, 404); }
// un messaggio eliminato si può ancora annullare: il suo vocale se ne va dopo un giorno
const pulisciVocali = () => { try { VOC.pulisci(new Set((db.query("SELECT v FROM docs WHERE c='chat' AND del=0 AND v LIKE '%\"vocale\"%'").all() as any[]).map((r) => JSON.parse(r.v).vocale?.id).filter(Boolean))); } catch (e) { console.error("vocali", e); } };
// lo stesso per la sua foto: dopo un giorno si toglie dal disco, se nel frattempo nessuno la usa
const pulisciFoto = () => { try { const v = db.query("SELECT f FROM foto_via WHERE ts<?").all(Date.now() - DAY) as any[]; viaFoto(v.map((x) => x.f)); for (const x of v) db.query("DELETE FROM foto_via WHERE f=?").run(x.f); } catch (e) { console.error("foto", e); } };
const pulisciChat = () => { pulisciVocali(); pulisciFoto(); };
setTimeout(pulisciChat, Number(Bun.env.PULISCI_DOPO) || 60000); setInterval(pulisciChat, 6 * 3600000);

/* ---------------- date (fuso di Roma) ---------------- */
const fmtDay = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Rome", year: "numeric", month: "2-digit", day: "2-digit" });
const romeDay = (d: Date | number) => fmtDay.format(new Date(d));
const addDays = (k: string, n: number) => { const d = new Date(k + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };

/* ---------------- riepilogo per il report delle 12 ore ---------------- */
function allOf(c: string) { return (db.query("SELECT v FROM docs WHERE c=? AND del=0").all(c) as any[]).map((r) => JSON.parse(r.v)); }
function stato() {
  const oggi = romeDay(Date.now()), domani = addDays(oggi, 1);
  const an = allOf("animali"), app = allOf("appuntamenti"), ven = allOf("vendite"), ord = allOf("ordini");
  const prod = allOf("prodotti"), promo = allOf("promo"), chat = allOf("chat"), lett = allOf("letture"), cfg = allOf("config").find((x) => x.id === "cfg") || {};
  const nome = (id: string) => an.find((a) => a.id === id)?.nome || "";
  const giorno = (d: string) => app.filter((a) => a.data === d).sort((a, b) => String(a.ora).localeCompare(String(b.ora))).map((a) => ({
    ora: a.ora, tipo: a.tipo || "toelettatura", animale: nome(a.animale) || a.nomeLibero || "Cliente", servizio: a.servizio || "", durata: +a.durata || 0,
    prezzo: +a.prezzo || 0, stato: a.stato || "prenotato", operatore: a.operatore || "",
  }));
  const pag = (v: any) => +v.pagato || 0;
  const dayOf = (v: any) => romeDay(new Date(v.data || 0));
  const mese = oggi.slice(0, 7), anno = oggi.slice(0, 4), d7 = addDays(oggi, -6);
  const sum = (f: (v: any) => boolean) => Math.round(ven.filter(f).reduce((s, v) => s + pag(v), 0) * 100) / 100;
  const daSaldare = ven.map((v) => Math.max(0, (+v.totale || 0) - pag(v))).filter((x) => x > 0);
  const soglia = +cfg.soglia || 85000;
  const incAnno = sum((v) => dayOf(v).startsWith(anno));
  // due partite IVA forfettarie (una a testa): ogni scontrino conta per chi incassa, poi per l'operatore dell'appuntamento, poi per chi l'ha registrato
  const regime = cfg.regime === "uno" ? "uno" : "due";
  const opApp = new Map(app.map((a) => [a.id, a.operatore || ""]));
  const opDi = (v: any) => v.operatore || opApp.get(v.app) || users().find((u) => u.id === v.by)?.nome || "Da assegnare";
  const perIva: Record<string, { incassato: number; percentuale: number }> = {};
  if (regime === "due") for (const v of ven) if (dayOf(v).startsWith(anno)) {
    const k = opDi(v), x = perIva[k] || (perIva[k] = { incassato: 0, percentuale: 0 });
    x.incassato = Math.round((x.incassato + pag(v)) * 100) / 100; x.percentuale = Math.round((x.incassato / soglia) * 1000) / 10;
  }
  const pcSoglia = regime === "due" ? Math.max(0, ...Object.values(perIva).map((x) => x.percentuale)) : Math.round((incAnno / soglia) * 1000) / 10;
  const t12 = Date.now() - 12 * 3600000;
  const msg12 = chat.filter((m) => Date.parse(m.ts || "") >= t12);
  const nonLetti: Record<string, number> = {};
  for (const u of users()) {
    const l = lett.find((x) => x.id === u.id)?.chat || "";
    nonLetti[u.nome] = chat.filter((m) => m.da !== u.id && String(m.ts || "") > l).length;
  }
  const pres = presence();
  const act = db.query("SELECT by, COUNT(*) AS n FROM docs WHERE ts >= ? GROUP BY by").all(t12) as any[];
  const attivi = promo.filter((p) => p.attiva !== false && (!p.dal || p.dal <= oggi) && (!p.al || p.al >= oggi));
  let dbSize = 0; try { dbSize = statSync(join(DATA, "grooming.sqlite")).size; } catch {}
  return {
    app: "Dama Zampa", versione: VERSION, avviato: new Date(STARTED).toISOString(), ora: new Date().toISOString(), oggi, domani,
    agendaOggi: giorno(oggi), agendaDomani: giorno(domani),
    incassi: { oggi: sum((v) => dayOf(v) === oggi), ultimi7giorni: sum((v) => dayOf(v) >= d7), mese: sum((v) => dayOf(v).startsWith(mese)), anno: incAnno, regimeForfettario: regime === "due" ? "due partite IVA, soglia a testa" : "una partita IVA", sogliaForfettario: soglia, percentualeSoglia: pcSoglia, perPartitaIva: perIva },
    daSaldare: { totale: Math.round(daSaldare.reduce((s, x) => s + x, 0) * 100) / 100, conti: daSaldare.length },
    ordini: { daOrdinare: ord.filter((o) => (o.stato || "da ordinare") === "da ordinare").map((o) => o.nome), inArrivo: ord.filter((o) => o.stato === "ordinato").map((o) => o.nome) },
    prodottiSottoScorta: prod.filter((p) => p.attivo !== false && p.scortaMin != null && p.scortaMin !== "" && +p.scorta <= +p.scortaMin).map((p) => `${p.nome} (${+p.scorta || 0})`),
    promoAttive: attivi.map((p) => p.titolo),
    chat: { messaggiUltime12h: msg12.length, nonLetti },
    utenti: users().map((u) => ({ nome: u.nome, ultimoAccesso: pres[u.id]?.seen ? new Date(pres[u.id].seen).toISOString() : null, online: !!pres[u.id]?.live })),
    modificheUltime12h: Object.fromEntries(act.map((r) => [users().find((u) => u.id === r.by)?.nome || r.by || "?", r.n])),
    archivio: { animali: an.length, appuntamenti: app.length, vendite: ven.length, prodotti: prod.length, promo: promo.length, messaggi: chat.length },
    dbKB: Math.round(dbSize / 1024),
  };
}

/* ---------------- backup automatici ---------------- */
function backup(adesso = false) {
  try {
    const name = `grooming-${romeDay(Date.now())}.sqlite`;
    const path = join(BACKUP, name);
    if (adesso && existsSync(path)) unlinkSync(path);
    if (!existsSync(path)) db.exec(`VACUUM INTO '${path.replaceAll("'", "''")}'`);
    const files = readdirSync(BACKUP).filter((f) => f.startsWith("grooming-") && f.endsWith(".sqlite")).sort();
    while (files.length > 14) unlinkSync(join(BACKUP, files.shift()!));
    return name;
  } catch (e) { console.error("Backup non riuscito", e); if (adesso) throw e; }
}
backup();
setInterval(() => backup(), 3 * 3600000);
setInterval(() => { try { db.query("DELETE FROM attempts WHERE reset < ?").run(Date.now()); db.query("DELETE FROM sessions WHERE exp < ?").run(Date.now()); } catch {} }, 3600000);

/* ---------------- attrezzi del salone, inviti e Centrale delle app ---------------- */
const MAX_PROFILI = 20;
const CAS = cassetta(db, Object.fromEntries(["attesa", "uscite", "buoni", "pacchetti", "attrezzi", "vaccini", "domicilio", "fornitori", "recensioni", "contatti", "whatsapp"].map((k) => [k, "c" as const])));
let errori: number[] = [];
const codiceInvito = () => { const a = "ABCDEFGHJKMNPQRSTUVWXYZ23456789", b = randomBytes(8); return [...b].map((x) => a[x % a.length]).join(""); };
const pulito = (c: any) => String(c || "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 20);
function mioCartellino() { // solo numeri
  const n = (q: string, ...p: any[]) => Number((db.query(q).get(...p) as any)?.n || 0), g = Date.now() - 86400000, copie = readdirSync(BACKUP).filter((f) => f.startsWith("grooming-") && f.endsWith(".sqlite")).sort();
  errori = errori.filter((x) => x > g);
  const c = (k: string) => n("SELECT COUNT(*) AS n FROM docs WHERE c=? AND del=0", k);
  return { app: "zampa", versione: RELEASE, avviato: STARTED, indirizzo: I.indirizzi().vero, archivio: n("SELECT 1 AS n") === 1, sincronia: 10, profili: users().length, maxProfili: MAX_PROFILI, attivi24h: n("SELECT COUNT(DISTINCT user) AS n FROM sessions WHERE seen>?", g), ultimaAttivita: n("SELECT MAX(ts) AS n FROM docs"),
    fa: [["Animali in archivio", c("animali")], ["Appuntamenti", c("appuntamenti")], ["Vendite registrate", c("vendite")], ["Modifiche nelle ultime 24 ore", n("SELECT COUNT(*) AS n FROM docs WHERE ts>?", g)], ["Voci negli attrezzi", CAS.conta()], ["Richieste sospette fermate, 24 ore", SCUDO.conto().fermate]], errori24h: errori.length, ultimaCopia: copie.at(-1) || null, copie: copie.length,
    accessiNo24h: SCUDO.conto().accessiNo24h, bloccati24h: SCUDO.conto().bloccati24h, scudo: SCUDO.conto() };
}
/** per l'app Dama Group: che cosa succede oggi e che cosa c'è da fare. Solo numeri, mai nomi, telefoni o incassi. */
function perGruppo() {
  const oggi = romeDay(Date.now()), domani = addDays(oggi, 1), app = allOf("appuntamenti").filter((a) => a.stato !== "noshow"), ord = allOf("ordini"), prod = allOf("prodotti");
  const giorno = (d: string, t?: string) => app.filter((a) => a.data === d && (!t || (a.tipo === "addestramento" ? "addestramento" : "toelettatura") === t)).length, dalle = (c: string) => allOf(c).filter((x) => x.data && romeDay(new Date(x.data)) === oggi).length;
  const daOrdinare = ord.filter((o) => (o.stato || "da ordinare") === "da ordinare").length, scorta = prod.filter((p) => p.attivo !== false && p.scortaMin != null && p.scortaMin !== "" && +p.scorta <= +p.scortaMin).length;
  const chat = allOf("chat").filter((m) => m.ts && romeDay(new Date(m.ts)) === oggi).length;
  return { ...mioCartellino(), oggi: [["Toelettature di oggi", giorno(oggi, "toelettatura")], ["Lezioni di oggi", giorno(oggi, "addestramento")], ["Appuntamenti di domani", giorno(domani)], ["Scontrini di oggi", dalle("vendite")], ["Messaggi del team oggi", chat]],
    fare: [["Prodotti da ordinare", daOrdinare, "/#ordini"], ["Prodotti sotto scorta", scorta, "/#listino"]].filter((x) => (x[1] as number) > 0) };
}
/** via tutto quello che riguarda una persona. Il lavoro del salone resta, senza il suo nome utente; gli incassi tengono l'operatore perché serve ai conti. */
/** toglie dal disco le foto che nessuno usa più */
function viaFoto(vie: string[]) {
  for (const x of vie) { const f = /^\/media\/([a-f0-9]{32}\.(?:jpg|png|webp))$/.exec(x || "")?.[1]; if (f && !db.query("SELECT 1 FROM docs WHERE del=0 AND v LIKE ? LIMIT 1").get(`%${f}%`) && !db.query("SELECT 1 FROM users WHERE avatar=?").get(x)) try { unlinkSync(join(MEDIA, f)); } catch {} }
}
function dimenticaPersona(u: any) {
  const now = Date.now(), vie: string[] = [u.avatar], voci: string[] = [];
  db.transaction(() => {
    for (const r of db.query("SELECT c,id,v FROM docs WHERE del=0 AND (c='chat' OR (c='letture' AND id=?))").all(u.id) as any[]) {
      const v = JSON.parse(r.v); if (r.c === "chat" && v.da !== u.id) continue; vie.push(v.foto); if (v.vocale?.id) voci.push(v.vocale.id);
      putDoc.run(r.c, r.id, ++SEQ, null, 1, "", now);
    }
    for (const r of db.query("SELECT c,id,v,ts FROM docs WHERE del=0 AND by=?").all(u.id) as any[]) { const v = JSON.parse(r.v); v.by = ""; putDoc.run(r.c, r.id, ++SEQ, JSON.stringify(v), 0, "", r.ts); }
    db.query("UPDATE docs SET by='' WHERE by=?").run(u.id); CAS.cancella(u.id); db.query("UPDATE cassetta SET uid='', da='' WHERE uid=?").run(u.id);
    for (const t of ["sessions", "telefoni"]) db.query(`DELETE FROM ${t} WHERE user=?`).run(u.id); db.query("DELETE FROM inviti WHERE da=?").run(u.id); db.query("DELETE FROM attempts WHERE k IN (?,?)").run("u:" + u.id, "ug:" + u.id);
    db.query("DELETE FROM users WHERE id=?").run(u.id);
    if (u.ruolo === "admin" && !users().some((x) => x.ruolo === "admin")) db.query("UPDATE users SET ruolo='admin' WHERE id=?").run(users()[0]?.id ?? ""); // il salone non resta mai senza chi lo amministra: tocca a chi è nel team da più tempo
  })();
  G.dimentica(u.id); I.dimentica(u.id); LEG.dimentica(u.id); viaFoto(vie); for (const x of voci) VOC.togli(x);
  squadra();
}

/* ---------------- file dell'app e versione ---------------- */
const PUB = join(ROOT, "public");
const TYPES: Record<string, string> = { ".m4a": "audio/mp4", ".webp": "image/webp", ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".svg": "image/svg+xml", ".pdf": "application/pdf", ".json": "application/json", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".woff2": "font/woff2", ".ico": "image/x-icon" };
const indexSrc = await Bun.file(join(ROOT, "index.html")).text();
const swSrc = await Bun.file(join(ROOT, "sw.js")).text();
const manifest = await Bun.file(join(ROOT, "manifest.json")).text();
try { JSON.parse(manifest); } catch (e) { console.error("ERRORE: manifest.json non valido: il telefono non aggiorna nome e icona dell'app", e); }
const serverSrc = (await Promise.all([import.meta.path, ...["maintenance.ts", "gruppo.js", "gruppo.mjs", "gruppo.svg", "gruppo-testi.mjs", "scudo.mjs", "vocali.mjs", "insieme.mjs", "legame.mjs", "collegata.ts"].map((f) => join(ROOT, f))].map((f) => Bun.file(f).text()))).join("");
const pubFiles = existsSync(PUB) ? readdirSync(PUB) : [];
const VERSION = sha(indexSrc + swSrc + manifest + serverSrc + pubFiles.map((f) => f + ":" + (/\.(js|css)$/.test(f) ? sha(readFileSync(join(PUB, f), "utf8")) : statSync(join(PUB, f)).size)).join("|")).slice(0, 12);
const HTML = indexSrc.replaceAll("__VERSION__", VERSION).replaceAll("__RELEASE__", RELEASE);
const HTML_GZ = gzipSync(HTML, { level: 9 }), HTML_BR = brotliCompressSync(HTML);
const SW = swSrc.replaceAll("__VERSION__", VERSION);
const checks = maintenance({
  db, get: metaGet, set: metaSet, version: VERSION, assets: PUB, html: HTML, manifest, backups: BACKUP, day: romeDay,
  publish: () => {
    const message = enc.encode("event: manutenzione\ndata: pronto\n\n");
    for (const [stream] of listeners) {
      try { stream.enqueue(message); } catch { listeners.delete(stream); }
    }
  }
});
checks.run();

// nella pagina girano solo gli script dell'app: quelli interni si riconoscono dalla loro impronta
const IMPRONTE = [...HTML.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => `'sha256-${createHash("sha256").update(m[1]).digest("base64")}'`).join(" ");
const SEC: Record<string, string> = {
  "X-Content-Type-Options": "nosniff", "Referrer-Policy": "no-referrer", "X-Frame-Options": "SAMEORIGIN", "Permissions-Policy": "camera=(self), microphone=(self), geolocation=()",
  "Strict-Transport-Security": "max-age=31536000", "Cross-Origin-Opener-Policy": "same-origin", "X-Robots-Tag": "noindex, nofollow",
  "Content-Security-Policy": `default-src 'self'; script-src 'self' ${IMPRONTE}; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' data: blob:; font-src 'self'; connect-src 'self'; worker-src 'self'; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'self'`,
};
const NOSTORE = { ...SEC, "Cache-Control": "no-store, max-age=0, must-revalidate" };
function json(o: any, status = 200) { return Response.json(o, { status, headers: NOSTORE }); }
function conBiscotto(r: Response, b: string) { r.headers.append("Set-Cookie", b); return r; }
function file(path: string, cache: string) {
  const f = Bun.file(path);
  return new Response(f, { headers: { ...SEC, "Content-Type": TYPES[extname(path).toLowerCase()] || "application/octet-stream", "Cache-Control": cache } });
}

/* ---------------- profilo, PIN dimenticato, telefoni collegati, indirizzi (insieme.mjs è lo stesso file in tutte le app Dama) ---------------- */
const I = insieme({
  db, email: Bun.env.RESET_EMAIL, indirizzo: Bun.env.INDIRIZZO,
  nome: (uid: string) => (db.query("SELECT nome FROM users WHERE id=?").get(uid) as any)?.nome || "",
  trova: (t: string) => { const n = t.trim().toLowerCase(), x = users().filter((u) => u.nome.toLowerCase() === n || u.id === n); return x.length === 1 ? x[0].id : ""; },
  valido: (pin: string) => pinNuovo(pin),
  imposta: async (uid: string, pin: string) => {
    db.query("UPDATE users SET pin=? WHERE id=?").run(await Bun.password.hash(pin), uid);
    for (const s of db.query("SELECT h FROM sessions WHERE user=?").all(uid) as any[]) chiudiSessione(s.h);
    db.query("DELETE FROM attempts WHERE k IN (?,?)").run("u:" + uid, "ug:" + uid);
  },
  sessioni: (uid: string) => (db.query("SELECT h, device, creato, seen FROM sessions WHERE user=? AND exp>?").all(uid, Date.now()) as any[]).map((s) => ({ h: s.h, nome: String(s.device || "").replace(/ · app$/, ""), creata: s.creato, vista: s.seen })),
  chiudi: chiudiSessione,
  avvisa: () => { const capi = new Set(users().filter((u) => u.ruolo === "admin").map((u) => u.id)); dillo((x) => capi.has(x.user), "richiesta"); },
  avvisaLui: (uid: string) => dillo((x) => x.user === uid, "accesso"),
});
// se resta fuori proprio chi amministra: RIENTRO_HASH = impronta sha256 di un codice di 8 caratteri (vale 2 giorni, una volta sola)
{ const a = users().find((u) => u.ruolo === "admin"); if (a && Bun.env.RIENTRO_HASH && I.emergenza(a.id, Bun.env.RIENTRO_HASH)) console.log("Codice di rientro pronto per", a.nome); }

/* ---------------- API ---------------- */
async function api(req: Request, url: URL, srv: any): Promise<Response> {
  const p = url.pathname, m = req.method;

  if (p === "/api/insieme" || p.startsWith("/api/insieme/")) {
    if (Number(req.headers.get("content-length") || 0) > 20000) return json({ error: "Troppi dati insieme" }, 413);
    const s = session(req, url);
    try {
      const r = await I.rispondi(p, m, m === "POST" ? await req.json().catch(() => ({})) : null, s && { uid: s.user, h: s.h, capo: s.ruolo === "admin" }, clientIp(req, srv), req.headers.get("host") || "");
      return r ? json(r) : json({ error: "Non trovato" }, 404);
    } catch (e: any) { if (!e.stato) throw e; return json({ error: e.message }, e.stato); }
  }

  if (p === "/api/legame" || p.startsWith("/api/legame/")) { // Stelvio, con i permessi che gli ha dato chi amministra
    if (Number(req.headers.get("content-length") || 0) > 20000) return json({ error: "Troppi dati insieme" }, 413);
    const s = session(req, url);
    try { const r = await LEG.rispondi(p, m, m === "POST" ? await req.json().catch(() => ({})) : null, s && { uid: s.user }, (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "")); return r ? json(r) : json({ error: "Non trovato" }, 404); }
    catch (e: any) { if (!e.stato) throw e; return json({ error: e.message }, e.stato); }
  }

  if (p === "/api/pubblico" && m === "GET") {
    const cfg = allOf("config").find((x) => x.id === "cfg") || {};
    return json({ profili: users().map(pubUser), marchio: { nome: brandText(cfg.nomeAttivita || "Dama Zampa"), logo: "", tema: cfg.tema || "" }, versione: VERSION });
  }

  if (p === "/api/login" && m === "POST") {
    const ip = clientIp(req, srv);
    const b: any = await req.json().catch(() => ({}));
    const uid = typeof b.user === "string" && ID.test(b.user) ? b.user : "";
    const tel = segnoTelefono(req), noto = uid && telefonoDi(tel, uid) ? "t:" + tel : "";
    if (noto ? blocked(noto, 8) : blocked("ip:" + ip, 8) || (uid && blocked("u:" + uid, 20))) return json({ error: "Troppi tentativi: riprova tra 15 minuti" }, 429);
    if (!noto && uid && blocked("ug:" + uid, 60)) return json({ error: "Troppi PIN sbagliati su questo profilo: entra da un telefono già usato, o riprova domani" }, 429);
    const u = uid ? (db.query("SELECT * FROM users WHERE id=?").get(uid) as any) : null;
    const ok = !!u && validPin(b.pin) && (await Bun.password.verify(b.pin, u.pin));
    if (!ok) { if (noto) failed(noto); else { failed("ip:" + ip); if (u) { failed("u:" + uid); failed("ug:" + uid, 1440); } } return json({ error: "PIN non corretto" }, 401); }
    db.query("DELETE FROM attempts WHERE k IN (?,?)").run("ip:" + ip, noto);
    return conBiscotto(json({ token: nuovaSessione(req, u.id, b), user: pubUser(u), epoch: EPOCH }), ricordaTelefono(req, u.id));
  }

  if (p === "/api/registra" && m === "POST") { // persona nuova, con il codice d'invito
    const ip = clientIp(req, srv), b: any = await req.json().catch(() => ({}));
    if (blocked("inv:" + ip, 8) || blocked("inv:*", 400)) return json({ error: "Troppi tentativi: riprova tra 15 minuti" }, 429);
    const h = sha(pulito(b.codice)), i = db.query("SELECT * FROM inviti WHERE h=? AND scade>?").get(h, Date.now()) as any;
    if (!i) { failed("inv:" + ip); failed("inv:*"); return json({ error: "Codice d'invito non valido o scaduto" }, 401); }
    const nome = typeof b.nome === "string" ? b.nome.trim().slice(0, 40) : "";
    if (!nome) return json({ error: "Scrivi il nome" }, 400);
    if (users().some((u) => u.nome.toLowerCase() === nome.toLowerCase())) return json({ error: "C'è già un profilo con questo nome" }, 409);
    const no = pinNuovo(b.pin); if (no) return json({ error: no }, 400);
    if (users().length >= MAX_PROFILI) return json({ error: `Ci sono già ${MAX_PROFILI} profili` }, 409);
    const hash = await Bun.password.hash(b.pin);
    if (!db.query("DELETE FROM inviti WHERE h=? RETURNING h").get(h)) return json({ error: "Codice già usato" }, 409);
    const id = nuovoUtente(nome, hash, i.ruolo), token = nuovaSessione(req, id, b);
    squadra();
    return conBiscotto(json({ token, user: pubUser(db.query("SELECT * FROM users WHERE id=?").get(id)), epoch: EPOCH }), ricordaTelefono(req, id));
  }

  const s = session(req, url);
  if (!s) return json({ error: "Sessione scaduta: accedi di nuovo" }, 401);
  const capo = s.ruolo === "admin";
  I.passa(req.headers.get("host") || ""); // un dominio nuovo si riconosce da solo, quello di prima continua a valere
  if (p === "/api/cassetta") {
    const u = { id: s.user, nome: s.nome, capo };
    if (m === "GET") return json(CAS.leggi(u, Number(url.searchParams.get("da") || 0)));
    if (Number(req.headers.get("content-length") || 0) > 900000) return json({ error: "Troppi dati insieme" }, 413);
    try { return json(CAS.scrivi(u, await req.json().catch(() => ({})))); } catch (e: any) { return json({ error: e.message }, 400); }
  }
  if (p === "/api/invito" && m === "POST") {
    if (!capo) return json({ error: "Solo un amministratore può invitare" }, 403);
    if (users().length >= MAX_PROFILI) return json({ error: `Ci sono già ${MAX_PROFILI} profili` }, 409);
    const b: any = await req.json().catch(() => ({})), c = codiceInvito();
    db.query("DELETE FROM inviti WHERE scade<?").run(Date.now());
    db.query("INSERT INTO inviti(h,ruolo,scade,da) VALUES(?,?,?,?)").run(sha(c), b.ruolo === "admin" ? "admin" : "operatore", Date.now() + 7 * DAY, s.user);
    return json({ codice: c.slice(0, 4) + "-" + c.slice(4), giorni: 7, posti: MAX_PROFILI - users().length });
  }

  if (p === "/api/events" && m === "GET") return events(s.user, s.h);
  if (p === "/api/sync" && m === "POST") return sync(req, s);
  if (p === "/api/media" && m === "POST") return upload(req);
  if (p === "/api/vocale" && m === "POST") return salvaVocale(req, s.user);
  if (p.startsWith("/api/vocale/") && m === "GET") return daiVocale(p.slice(12));
  if (p === "/api/evcookie" && m === "POST") {
    // il canale in tempo reale (EventSource) non può mandare l'intestazione Authorization: usa un cookie solo per /api/events
    const token = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
    const secure = (req.headers.get("x-forwarded-proto") || url.protocol.replace(":", "")) === "https" ? "; Secure" : "";
    const r = new Response(JSON.stringify({ ok: true }), { headers: { ...NOSTORE, "Content-Type": "application/json", "Set-Cookie": `dg_s=${token}; Path=/api/events; HttpOnly; SameSite=Strict; Max-Age=${SESSION_DAYS * 86400}${secure}` } });
    return telefonoDi(segnoTelefono(req), s.user) ? r : conBiscotto(r, ricordaTelefono(req, s.user)); // anche chi era già dentro prima della 10.6
  }
  if (p === "/api/logout" && m === "POST") {
    chiudiSessione(s.h);
    return new Response(JSON.stringify({ ok: true }), { headers: { ...NOSTORE, "Content-Type": "application/json", "Set-Cookie": "dg_s=; Path=/api/events; HttpOnly; SameSite=Strict; Max-Age=0" } });
  }
  if (p === "/api/me" && m === "GET") return json({ user: pubUser(db.query("SELECT * FROM users WHERE id=?").get(s.user)), epoch: EPOCH, versione: VERSION });

  if (p === "/api/profilo" && m === "POST") {
    const b: any = await req.json().catch(() => ({}));
    const id = typeof b.id === "string" && ID.test(b.id) ? b.id : s.user;
    const u = db.query("SELECT * FROM users WHERE id=?").get(id) as any;
    if (!u) return json({ error: "Profilo non trovato" }, 404);
    if (id !== s.user && !capo) return json({ error: "Puoi cambiare solo il tuo profilo" }, 403);
    const nome = typeof b.nome === "string" && b.nome.trim() ? b.nome.trim().slice(0, 40) : u.nome;
    const avatar = typeof b.avatar === "string" && (/^(sinistra|destra|iniziali)$/.test(b.avatar) || /^\/media\/[a-f0-9]{32}\.(jpg|png|webp)$/.test(b.avatar)) ? b.avatar : u.avatar;
    const colore = typeof b.colore === "string" && /^#[0-9a-fA-F]{6}$/.test(b.colore) ? b.colore : u.colore;
    db.query("UPDATE users SET nome=?, avatar=?, colore=? WHERE id=?").run(nome, avatar, colore, id);
    if (avatar !== u.avatar) viaFoto([u.avatar]); // la foto di prima non serve più a nessuno
    squadra();
    return json({ profili: users().map(pubUser) });
  }

  if (p === "/api/pin" && m === "POST") {
    const b: any = await req.json().catch(() => ({}));
    const id = typeof b.id === "string" && ID.test(b.id) ? b.id : s.user;
    const u = db.query("SELECT * FROM users WHERE id=?").get(id) as any;
    if (!u) return json({ error: "Profilo non trovato" }, 404);
    if (id !== s.user && !capo) return json({ error: "Puoi cambiare solo il tuo PIN" }, 403);
    const no = pinNuovo(b.nuovo); if (no) return json({ error: no }, 400);
    if (id === s.user) {
      const ip = clientIp(req, srv);
      if (blocked("pin:" + ip, 8)) return json({ error: "Troppi tentativi: riprova tra 15 minuti" }, 429);
      if (!validPin(b.vecchio) || !(await Bun.password.verify(b.vecchio, u.pin))) { failed("pin:" + ip); return json({ error: "Il PIN attuale non è corretto" }, 401); }
    }
    db.query("UPDATE users SET pin=? WHERE id=?").run(await Bun.password.hash(b.nuovo), id);
    for (const x of db.query("SELECT h FROM sessions WHERE user=? AND h<>?").all(id, s.h) as any[]) chiudiSessione(x.h); // gli altri telefoni entrano col PIN nuovo
    return json({ ok: true });
  }

  if (p === "/api/elimina" && m === "POST") { // la persona cancella da sola il suo account
    const b: any = await req.json().catch(() => ({})), u = db.query("SELECT * FROM users WHERE id=?").get(s.user) as any, k = "pin:" + clientIp(req, srv);
    if (blocked(k, 8)) return json({ error: "Troppi tentativi: riprova tra 15 minuti" }, 429);
    if (!validPin(b.pin) || !(await Bun.password.verify(b.pin, u.pin))) { failed(k); return json({ error: "Il PIN non è corretto" }, 401); }
    if (users().length <= 1) return json({ error: "Sei l'unica persona del team: prima invita qualcuno, così i dati del salone non restano senza nessuno. Se invece vuoi chiudere tutto, scrivilo in «Segnala o chiedi aiuto»: cancelliamo l'archivio entro 30 giorni." }, 409);
    dimenticaPersona(u);
    return conBiscotto(conBiscotto(json({ ok: true }), "dg_s=; Path=/api/events; HttpOnly; SameSite=Strict; Max-Age=0"), "dz_tel=; Path=/api; HttpOnly; SameSite=Strict; Max-Age=0");
  }

  if (p === "/api/utenti" && m === "POST") {
    if (s.ruolo !== "admin") return json({ error: "Solo un amministratore può farlo" }, 403);
    const b: any = await req.json().catch(() => ({}));
    if (b.azione === "crea") {
      const nome = typeof b.nome === "string" ? b.nome.trim().slice(0, 40) : "";
      if (!nome) return json({ error: "Scrivi il nome" }, 400);
      const no = pinNuovo(b.pin); if (no) return json({ error: no }, 400);
      if (users().length >= MAX_PROFILI) return json({ error: `Massimo ${MAX_PROFILI} profili` }, 409);
      nuovoUtente(nome, await Bun.password.hash(b.pin), b.ruolo === "admin" ? "admin" : "operatore");
      squadra();
      return json({ profili: users().map(pubUser) });
    }
    if (b.azione === "elimina") {
      const id = typeof b.id === "string" && ID.test(b.id) ? b.id : "";
      if (!id || id === s.user) return json({ error: "Non puoi eliminare il tuo profilo" }, 400);
      if (users().length <= 1) return json({ error: "Serve almeno un profilo" }, 400);
      const u = db.query("SELECT * FROM users WHERE id=?").get(id) as any; if (u) dimenticaPersona(u);
      return json({ profili: users().map(pubUser) });
    }
    return json({ error: "Azione non valida" }, 400);
  }

  if (p === "/api/backup" && m === "GET") {
    if (!capo) return json({ error: "Il backup lo scarica solo un amministratore" }, 403);
    const out: Record<string, Record<string, any>> = {};
    for (const r of db.query("SELECT c, id, v FROM docs WHERE del=0").all() as any[]) (out[r.c] ||= {})[r.id] = JSON.parse(r.v);
    return new Response(JSON.stringify({ app: "Dama Zampa", creato: new Date().toISOString(), versione: VERSION, dati: out }), {
      headers: { ...NOSTORE, "Content-Type": "application/json; charset=utf-8", "Content-Disposition": `attachment; filename="dama-zampa-backup-${romeDay(Date.now())}.json"` },
    });
  }

  return json({ error: "Non trovato" }, 404);
}

/* ---------------- server ---------------- */
// lo scudo ferma chi manda troppe richieste; chi è già entrato ha un conto tutto suo e continua a lavorare
const CHIAVE = sha(Bun.env.CENTRALE_KEY || randomBytes(16).toString("hex")), CHIAVE_G = sha(Bun.env.GRUPPO_KEY || randomBytes(16).toString("hex"));
const SCUDO = scudo({
  nome: "Dama Zampa", flussi: /^\/api\/events$/, pesanti: /^\/api\/(login|registra|pin|utenti|elimina|insieme\/(dimenticato|nuovo)|legame\/(collega|permessi))$/,
  corpi: [[/^\/api\/sync$/, 12_000_000], [/^\/api\/media$/, 8_300_000], [/^\/api\/cassetta$/, 900_000], [/^\/api\/vocale$/, 2_700_000], [/./, 200_000]],
  gettone: (h: any, via: string) => (h("authorization") || "").replace(/^Bearer\s+/i, "") || (via === "/api/events" && /(?:^|;\s*)dg_s=([a-f0-9]{64})/.exec(h("cookie") || "")?.[1]) || "",
  persona: (g: string) => sha(g) === CHIAVE ? "centrale" : sha(g) === CHIAVE_G ? "gruppo" : (db.query("SELECT user FROM sessions WHERE h=? AND exp>?").get(sha(g), Date.now()) as any)?.user || LEG.persona(g),
});
// Stelvio, l'assistente: vede o fa solo quello che chi amministra gli permette (collegata.ts, legame.mjs)
const LEG = collegata({
  db, tutti: allOf, giornoDi: romeDay, piu: addDays, utente: (uid) => users().find((u) => u.id === uid), salva: (c, id, p, uid) => applyChanges([{ k: "stelvio", c, id, p, full: true }], uid).ok.length === 1,
  verifica: async (uid, pin) => { const u = users().find((x) => x.id === uid); return !!u && validPin(pin) && (await Bun.password.verify(pin, u.pin)); },
});
// Dama Group: di chi è l'app, privacy, condizioni, segnalazioni, persone bloccate, avvisi e collegamento con l'app che le gestisce tutte
const G = gruppo({ app: "zampa", nome: "Dama Zampa", db, chiave: Bun.env.GRUPPO_KEY || "", cartella: DATA, archivi: [join(DATA, "grooming.sqlite")], scudo: SCUDO, dati: perGruppo, copia: () => backup(true), novita: novitaGruppo, testi: TESTI });
// Agenti: quattro persone nei loro uffici. agenti.mjs è lo stesso in tutte le app Dama, agenti-squadra.mjs è di questa
const cambiaAg = (c: any, chi: string) => { const r = applyChanges([c], "agente:" + chi, true); if (r.bad.length) throw Object.assign(new Error("Non riesco a salvarlo"), { stato: 409 }); };
const AGENTI: any = agenti({ db, app: "zampa", nome: "Dama Zampa", colore: ["#a8ff00", "#0c0d0b"], gruppo: Bun.env.GRUPPO_KEY || "", chiave: () => Bun.env.GEMINI_API_KEY || "", squadra: squadraAgenti({ tutte: allOf, scrivi: (c: string, id: string, p: any, chi: string) => cambiaAg({ k: id, c, id, p, full: true }, chi), togli: (c: string, id: string, chi: string) => cambiaAg({ k: id, c, id, del: true }, chi) }) });
const server = Bun.serve({
  port: PORT,
  idleTimeout: 120,
  maxRequestBodySize: 12_500_000,
  fetch: SCUDO.bun(async (req: Request, srv: any) => {
    const url = new URL(req.url);
    const p = url.pathname;
    try {
      if (p === "/health") return json({ ok: true, release: RELEASE, versione: VERSION, seq: SEQ, avviato: new Date(STARTED).toISOString() });
      if (p === "/version.json") return json({ version: VERSION });
      if (p === "/api/stato") {
        const key = Bun.env.STATUS_KEY || "";
        const k = url.searchParams.get("k") || "";
        if (!key || k.length !== key.length || !timingSafeEqual(Buffer.from(k), Buffer.from(key))) return json({ error: "Chiave non valida" }, 401);
        return json(stato());
      }
      if (p === "/api/centrale") return await cartellino(req, Bun.env.CENTRALE_KEY, mioCartellino, () => backup(true));
      if (G.mia(p)) { const s = p.startsWith("/api/") ? session(req, url) : null, r = await G.bun(req, { chi: s && { uid: s.user, nome: s.nome }, ip: clientIp(req, srv), sec: SEC }); if (r) return r; }
      if (p === "/api/agenti" || p.startsWith("/api/agenti/")) { const s = p === "/api/agenti/gruppo" ? null : session(req, url), r = await AGENTI.rispondi({ metodo: req.method, via: p, ip: clientIp(req, srv), cerca: url.searchParams, corpo: () => req.json(), chi: s && { uid: s.user, nome: s.nome, capo: s.ruolo === "admin" }, testa: (n: string) => req.headers.get(n) || "" }); return json(r.corpo.errore ? { ...r.corpo, error: r.corpo.errore } : r.corpo, r.stato); }
      if (/^\/agenti\/[a-z-]{3,24}\.webp$/.test(p) && existsSync(join(PUB, p))) return file(join(PUB, p), "public, max-age=2592000");
      if (p.startsWith("/api/")) return await api(req, url, srv);
      if (p === "/" || p === "/index.html") { // la pagina parte già compressa: arriva prima sul telefono e una raffica di richieste costa un quarto
        const a = req.headers.get("accept-encoding") || "", z = /\bbr\b/.test(a) ? "br" : /\bgzip\b/.test(a) ? "gzip" : "";
        return new Response(z === "br" ? HTML_BR : z ? HTML_GZ : HTML, { headers: { ...NOSTORE, "Content-Type": "text/html; charset=utf-8", Vary: "Accept-Encoding", ...(z ? { "Content-Encoding": z } : {}) } });
      }
      if (p === "/sw.js") return new Response(SW, { headers: { ...NOSTORE, "Content-Type": "text/javascript; charset=utf-8", "Service-Worker-Allowed": "/" } });
      if (p === "/manifest.json") return new Response(manifest, { headers: { ...NOSTORE, "Content-Type": "application/manifest+json" } });
      if (p === "/logo.webp") return file(join(PUB, "zampa-logo.webp"), "public, max-age=3600");
      if (p === "/favicon.ico" || p === "/favicon.png") return file(join(PUB, "zampa-favicon.png"), "public, max-age=86400");
      if (p === "/apple-touch-icon.png" || p === "/apple-touch-icon-precomposed.png") return file(join(PUB, "zampa-apple-touch-icon.png"), "public, max-age=86400");
      if (p.startsWith("/public/")) {
        const name = p.slice(8);
        if (!/^[A-Za-z0-9_.\-]+$/.test(name) || !pubFiles.includes(name)) return new Response("Non trovato", { status: 404, headers: SEC });
        return file(join(PUB, name), "public, max-age=86400");
      }
      if (p.startsWith("/media/")) {
        const name = p.slice(7);
        if (!/^[a-f0-9]{32}\.(jpg|png|webp)$/.test(name) || !existsSync(join(MEDIA, name))) return new Response("Non trovato", { status: 404, headers: SEC });
        return file(join(MEDIA, name), "public, max-age=31536000, immutable");
      }
      return new Response("Non trovato", { status: 404, headers: SEC });
    } catch (e) {
      errori.push(Date.now()); console.error("Errore", p, e);
      return json({ error: "Errore del server" }, 500);
    }
  }),
});
console.log(`Dama Zampa ${VERSION} su :${server.port} · dati in ${DATA} · seq ${SEQ}`);
