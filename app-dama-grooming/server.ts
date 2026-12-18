// Dama Zampa (ex Dama Grooming) — server cloud (Bun + SQLite sul volume /data)
// Login con profili e PIN, sincronizzazione dei dati tra tutti i dispositivi,
// eventi in tempo reale, foto, backup automatici e riepilogo per il report delle 12 ore.
import { Database } from "bun:sqlite";
import { mkdirSync, existsSync, readdirSync, statSync, unlinkSync } from "node:fs";
import { join, extname } from "node:path";
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";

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
const STARTED = Date.now();
const DAY = 86400000;
const SESSION_DAYS = 180;

/* ---------------- database ---------------- */
const db = new Database(join(DATA, "grooming.sqlite"), { create: true });
db.exec(`PRAGMA journal_mode=WAL; PRAGMA synchronous=NORMAL; PRAGMA busy_timeout=5000;
CREATE TABLE IF NOT EXISTS docs(c TEXT NOT NULL, id TEXT NOT NULL, seq INTEGER NOT NULL, v TEXT, del INTEGER NOT NULL DEFAULT 0, by TEXT, ts INTEGER NOT NULL, PRIMARY KEY(c,id));
CREATE INDEX IF NOT EXISTS docs_seq ON docs(seq);
CREATE TABLE IF NOT EXISTS users(id TEXT PRIMARY KEY, nome TEXT NOT NULL, pin TEXT NOT NULL, avatar TEXT, colore TEXT, ruolo TEXT NOT NULL DEFAULT 'admin', ord INTEGER NOT NULL DEFAULT 0, creato INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS sessions(h TEXT PRIMARY KEY, user TEXT NOT NULL, exp INTEGER NOT NULL, device TEXT, creato INTEGER NOT NULL, seen INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS attempts(k TEXT PRIMARY KEY, n INTEGER NOT NULL, reset INTEGER NOT NULL);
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

const pubUser = (u: any) => ({ id: u.id, nome: u.nome, avatar: u.avatar || "", colore: u.colore || "", ruolo: u.ruolo });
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
function failed(k: string) {
  const now = Date.now();
  const r = db.query("SELECT n, reset FROM attempts WHERE k=?").get(k) as any;
  if (!r || r.reset <= now) db.query("INSERT INTO attempts(k,n,reset) VALUES(?,1,?) ON CONFLICT(k) DO UPDATE SET n=1, reset=excluded.reset").run(k, now + 15 * 60000);
  else db.query("UPDATE attempts SET n=n+1 WHERE k=?").run(k);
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

/* ---------------- tempo reale (SSE) ---------------- */
const enc = new TextEncoder();
const listeners = new Map<ReadableStreamDefaultController, string>();
function notify() {
  const msg = enc.encode(`data: ${SEQ}\n\n`);
  for (const [c] of listeners) { try { c.enqueue(msg); } catch { listeners.delete(c); } }
}
function events(user: string) {
  let ctrl: ReadableStreamDefaultController; let timer: any;
  const stream = new ReadableStream({
    start(c) {
      ctrl = c; listeners.set(c, user);
      c.enqueue(enc.encode(`retry: 4000\ndata: ${SEQ}\n\n`));
      timer = setInterval(() => { try { c.enqueue(enc.encode(`: ping\n\n`)); } catch { clearInterval(timer); listeners.delete(c); } }, 20000);
    },
    cancel() { clearInterval(timer); listeners.delete(ctrl); },
  });
  return new Response(stream, { headers: { "Content-Type": "text/event-stream; charset=utf-8", "Cache-Control": "no-cache, no-transform", "X-Accel-Buffering": "no", Connection: "keep-alive" } });
}
function presence() {
  const rows = db.query("SELECT user, MAX(seen) AS seen FROM sessions GROUP BY user").all() as any[];
  const live = new Set(listeners.values());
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
/* Una volta sola (segno nella tabella meta): il nome nuovo in TUTTI i dati salvati, chat compresa
   (configurazione, promo, prodotti, percorsi, schede, ordini, animali, appuntamenti, vendite, messaggi).
   Le migrazioni precedenti (brand_zampa_20261218 e _v2) avevano cambiato solo la configurazione e il tema;
   questa non tocca il tema, così resta quello scelto dopo. Un documento si riscrive solo se il testo cambia. */
function rebrandZampa() {
  const marker = "brand_zampa_20261218_v3";
  if (metaGet(marker)) return;
  try {
    let n = 0;
    db.transaction(() => {
      const rows = db.query("SELECT c, id, v FROM docs WHERE del=0 AND v IS NOT NULL AND c <> 'letture' ORDER BY seq").all() as any[];
      for (const r of rows) {
        let v: any; try { v = JSON.parse(r.v); } catch { continue; }
        if (!v || typeof v !== "object" || Array.isArray(v)) continue;
        const before = JSON.stringify(v);
        const str = JSON.stringify(brandAll(v));
        if (str !== before) { putDoc.run(r.c, r.id, ++SEQ, str, 0, "sistema", Date.now()); n++; }
      }
      metaSet(marker, new Date().toISOString());
    })();
    console.info(`Marchio Dama Zampa: ${n} documenti aggiornati con il nome nuovo`);
  } catch (e) {
    console.error("Marchio Dama Zampa: non applicato, dati invariati", e);
  }
}
rebrandZampa();

function applyChanges(changes: any[], user: string) {
  const now = Date.now();
  const ok: string[] = [], bad: string[] = [];
  let wrote = 0;
  db.transaction(() => {
    for (const ch of changes) {
      const k = typeof ch?.k === "string" ? ch.k.slice(0, 40) : "";
      if (!ch || !COLL.has(ch.c) || typeof ch.id !== "string" || !ID.test(ch.id)) { bad.push(k); continue; }
      const cur = getDoc.get(ch.c, ch.id) as any;
      if (ch.del === true) {
        if (!cur || !cur.del) { putDoc.run(ch.c, ch.id, ++SEQ, null, 1, user, now); wrote++; }
        ok.push(k); continue;
      }
      const p = ch.p;
      if (!p || typeof p !== "object" || Array.isArray(p)) { bad.push(k); continue; }
      let v: any;
      if (cur && !cur.del) v = { ...JSON.parse(cur.v), ...p };
      else if (cur && cur.del && ch.full !== true) { ok.push(k); continue; } // eliminato da un altro dispositivo: vince l'eliminazione
      else v = { ...p };
      v.id = ch.id; v.by = user;
      if (ch.c === "config" && ch.id === "cfg") brandConfig(v);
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
  const res = applyChanges(changes, s.user);
  const LIMIT = 2500;
  const rows = since.all(from, LIMIT) as any[];
  const more = rows.length === LIMIT;
  const docs = rows.map((r) => ({ c: r.c, id: r.id, seq: r.seq, del: !!r.del, v: r.del ? null : JSON.parse(r.v), by: r.by, ts: r.ts }));
  return json({
    epoch: EPOCH, reset, more, seq: more ? rows[rows.length - 1].seq : SEQ, docs,
    ok: res.ok, bad: res.bad, now: Date.now(), versione: VERSION,
    profili: users().map(pubUser), presenza: presence(), io: s.user,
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
function backup() {
  try {
    const name = `grooming-${romeDay(Date.now())}.sqlite`;
    const path = join(BACKUP, name);
    if (!existsSync(path)) db.exec(`VACUUM INTO '${path.replaceAll("'", "''")}'`);
    const files = readdirSync(BACKUP).filter((f) => f.startsWith("grooming-") && f.endsWith(".sqlite")).sort();
    while (files.length > 14) unlinkSync(join(BACKUP, files.shift()!));
  } catch (e) { console.error("Backup non riuscito", e); }
}
backup();
setInterval(backup, 3 * 3600000);
setInterval(() => { try { db.query("DELETE FROM attempts WHERE reset < ?").run(Date.now()); db.query("DELETE FROM sessions WHERE exp < ?").run(Date.now()); } catch {} }, 3600000);

/* ---------------- file dell'app e versione ---------------- */
const PUB = join(ROOT, "public");
const TYPES: Record<string, string> = { ".webp": "image/webp", ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".svg": "image/svg+xml", ".pdf": "application/pdf", ".json": "application/json", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".ico": "image/x-icon" };
const indexSrc = await Bun.file(join(ROOT, "index.html")).text();
const swSrc = await Bun.file(join(ROOT, "sw.js")).text();
const manifest = await Bun.file(join(ROOT, "manifest.json")).text();
try { JSON.parse(manifest); } catch (e) { console.error("ERRORE: manifest.json non valido: il telefono non aggiorna nome e icona dell'app", e); }
const serverSrc = await Bun.file(import.meta.path).text();
const pubFiles = existsSync(PUB) ? readdirSync(PUB) : [];
const VERSION = sha(indexSrc + swSrc + manifest + serverSrc + pubFiles.map((f) => f + ":" + statSync(join(PUB, f)).size).join("|")).slice(0, 12);
const HTML = indexSrc.replaceAll("__VERSION__", VERSION);
const SW = swSrc.replaceAll("__VERSION__", VERSION);

const SEC: Record<string, string> = { "X-Content-Type-Options": "nosniff", "Referrer-Policy": "no-referrer", "X-Frame-Options": "SAMEORIGIN", "Permissions-Policy": "camera=(self), microphone=(), geolocation=()" };
const NOSTORE = { ...SEC, "Cache-Control": "no-store, max-age=0, must-revalidate" };
function json(o: any, status = 200) { return Response.json(o, { status, headers: NOSTORE }); }
function file(path: string, cache: string) {
  const f = Bun.file(path);
  return new Response(f, { headers: { ...SEC, "Content-Type": TYPES[extname(path).toLowerCase()] || "application/octet-stream", "Cache-Control": cache } });
}

/* ---------------- API ---------------- */
async function api(req: Request, url: URL, srv: any): Promise<Response> {
  const p = url.pathname, m = req.method;

  if (p === "/api/pubblico" && m === "GET") {
    const cfg = allOf("config").find((x) => x.id === "cfg") || {};
    return json({ profili: users().map(pubUser), marchio: { nome: cfg.nomeAttivita || "Dama Zampa", logo: "", tema: cfg.tema || "" }, versione: VERSION });
  }

  if (p === "/api/login" && m === "POST") {
    const ip = clientIp(req, srv);
    const b: any = await req.json().catch(() => ({}));
    const uid = typeof b.user === "string" && ID.test(b.user) ? b.user : "";
    if (blocked("ip:" + ip, 8) || (uid && blocked("u:" + uid, 20))) return json({ error: "Troppi tentativi: riprova tra 15 minuti" }, 429);
    const u = uid ? (db.query("SELECT * FROM users WHERE id=?").get(uid) as any) : null;
    const ok = !!u && validPin(b.pin) && (await Bun.password.verify(b.pin, u.pin));
    if (!ok) { failed("ip:" + ip); if (uid) failed("u:" + uid); return json({ error: "PIN non corretto" }, 401); }
    db.query("DELETE FROM attempts WHERE k=? OR k=?").run("ip:" + ip, "u:" + uid);
    const token = randomBytes(32).toString("hex"), now = Date.now();
    db.query("INSERT INTO sessions(h,user,exp,device,creato,seen) VALUES(?,?,?,?,?,?)").run(sha(token), u.id, now + SESSION_DAYS * DAY, String(b.device || "").slice(0, 80), now, now);
    return json({ token, user: pubUser(u), epoch: EPOCH });
  }

  const s = session(req, url);
  if (!s) return json({ error: "Sessione scaduta: accedi di nuovo" }, 401);

  if (p === "/api/events" && m === "GET") return events(s.user);
  if (p === "/api/sync" && m === "POST") return sync(req, s);
  if (p === "/api/media" && m === "POST") return upload(req);
  if (p === "/api/evcookie" && m === "POST") {
    // il canale in tempo reale (EventSource) non può mandare l'intestazione Authorization: usa un cookie solo per /api/events
    const token = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
    const secure = (req.headers.get("x-forwarded-proto") || url.protocol.replace(":", "")) === "https" ? "; Secure" : "";
    return new Response(JSON.stringify({ ok: true }), { headers: { ...NOSTORE, "Content-Type": "application/json", "Set-Cookie": `dg_s=${token}; Path=/api/events; HttpOnly; SameSite=Strict; Max-Age=${SESSION_DAYS * 86400}${secure}` } });
  }
  if (p === "/api/logout" && m === "POST") {
    db.query("DELETE FROM sessions WHERE h=?").run(s.h);
    return new Response(JSON.stringify({ ok: true }), { headers: { ...NOSTORE, "Content-Type": "application/json", "Set-Cookie": "dg_s=; Path=/api/events; HttpOnly; SameSite=Strict; Max-Age=0" } });
  }
  if (p === "/api/me" && m === "GET") return json({ user: pubUser(db.query("SELECT * FROM users WHERE id=?").get(s.user)), epoch: EPOCH, versione: VERSION });

  if (p === "/api/profilo" && m === "POST") {
    const b: any = await req.json().catch(() => ({}));
    const id = typeof b.id === "string" && ID.test(b.id) ? b.id : s.user;
    const u = db.query("SELECT * FROM users WHERE id=?").get(id) as any;
    if (!u) return json({ error: "Profilo non trovato" }, 404);
    const nome = typeof b.nome === "string" && b.nome.trim() ? b.nome.trim().slice(0, 40) : u.nome;
    const avatar = typeof b.avatar === "string" && (/^(sinistra|destra|iniziali)$/.test(b.avatar) || /^\/media\/[a-f0-9]{32}\.(jpg|png|webp)$/.test(b.avatar)) ? b.avatar : u.avatar;
    const colore = typeof b.colore === "string" && /^#[0-9a-fA-F]{6}$/.test(b.colore) ? b.colore : u.colore;
    db.query("UPDATE users SET nome=?, avatar=?, colore=? WHERE id=?").run(nome, avatar, colore, id);
    notify();
    return json({ profili: users().map(pubUser) });
  }

  if (p === "/api/pin" && m === "POST") {
    const b: any = await req.json().catch(() => ({}));
    const id = typeof b.id === "string" && ID.test(b.id) ? b.id : s.user;
    const u = db.query("SELECT * FROM users WHERE id=?").get(id) as any;
    if (!u) return json({ error: "Profilo non trovato" }, 404);
    if (!validPin(b.nuovo)) return json({ error: "Il PIN deve avere 6 cifre" }, 400);
    if (id === s.user) {
      const ip = clientIp(req, srv);
      if (blocked("pin:" + ip, 8)) return json({ error: "Troppi tentativi: riprova tra 15 minuti" }, 429);
      if (!validPin(b.vecchio) || !(await Bun.password.verify(b.vecchio, u.pin))) { failed("pin:" + ip); return json({ error: "Il PIN attuale non è corretto" }, 401); }
    }
    db.query("UPDATE users SET pin=? WHERE id=?").run(await Bun.password.hash(b.nuovo), id);
    if (id !== s.user) db.query("DELETE FROM sessions WHERE user=?").run(id);
    return json({ ok: true });
  }

  if (p === "/api/utenti" && m === "POST") {
    if (s.ruolo !== "admin") return json({ error: "Solo un amministratore può farlo" }, 403);
    const b: any = await req.json().catch(() => ({}));
    if (b.azione === "crea") {
      const nome = typeof b.nome === "string" ? b.nome.trim().slice(0, 40) : "";
      if (!nome) return json({ error: "Scrivi il nome" }, 400);
      if (!validPin(b.pin)) return json({ error: "Il PIN deve avere 6 cifre" }, 400);
      if (users().length >= 12) return json({ error: "Massimo 12 profili" }, 409);
      let id = nome.toLowerCase().normalize("NFD").replace(/[^a-z0-9]+/g, "").slice(0, 24) || "utente";
      while (db.query("SELECT 1 FROM users WHERE id=?").get(id)) id += Math.floor(Math.random() * 10);
      db.query("INSERT INTO users(id,nome,pin,avatar,colore,ruolo,ord,creato) VALUES(?,?,?,?,?,?,?,?)").run(id, nome, await Bun.password.hash(b.pin), "iniziali", null, "admin", users().length, Date.now());
      notify();
      return json({ profili: users().map(pubUser) });
    }
    if (b.azione === "elimina") {
      const id = typeof b.id === "string" && ID.test(b.id) ? b.id : "";
      if (!id || id === s.user) return json({ error: "Non puoi eliminare il tuo profilo" }, 400);
      if (users().length <= 1) return json({ error: "Serve almeno un profilo" }, 400);
      db.query("DELETE FROM users WHERE id=?").run(id);
      db.query("DELETE FROM sessions WHERE user=?").run(id);
      notify();
      return json({ profili: users().map(pubUser) });
    }
    return json({ error: "Azione non valida" }, 400);
  }

  if (p === "/api/backup" && m === "GET") {
    const out: Record<string, Record<string, any>> = {};
    for (const r of db.query("SELECT c, id, v FROM docs WHERE del=0").all() as any[]) (out[r.c] ||= {})[r.id] = JSON.parse(r.v);
    return new Response(JSON.stringify({ app: "Dama Zampa", creato: new Date().toISOString(), versione: VERSION, dati: out }), {
      headers: { ...NOSTORE, "Content-Type": "application/json; charset=utf-8", "Content-Disposition": `attachment; filename="dama-zampa-backup-${romeDay(Date.now())}.json"` },
    });
  }

  return json({ error: "Non trovato" }, 404);
}

/* ---------------- server ---------------- */
const server = Bun.serve({
  port: PORT,
  idleTimeout: 120,
  async fetch(req, srv) {
    const url = new URL(req.url);
    const p = url.pathname;
    try {
      if (p === "/health") return json({ ok: true, versione: VERSION, seq: SEQ, avviato: new Date(STARTED).toISOString() });
      if (p === "/version.json") return json({ version: VERSION });
      if (p === "/api/stato") {
        const key = Bun.env.STATUS_KEY || "";
        const k = url.searchParams.get("k") || "";
        if (!key || k.length !== key.length || !timingSafeEqual(Buffer.from(k), Buffer.from(key))) return json({ error: "Chiave non valida" }, 401);
        return json(stato());
      }
      if (p.startsWith("/api/")) return await api(req, url, srv);
      if (p === "/" || p === "/index.html") return new Response(HTML, { headers: { ...NOSTORE, "Content-Type": "text/html; charset=utf-8" } });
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
      console.error("Errore", p, e);
      return json({ error: "Errore del server" }, 500);
    }
  },
});
console.log(`Dama Zampa ${VERSION} su :${server.port} · dati in ${DATA} · seq ${SEQ}`);
