// Dama Group: la sede di tutte le app. Server Bun + SQLite; i dati stanno nel volume /data.
// Qui si entra con un profilo e un PIN. Le app si controllano con la chiave GRUPPO_KEY: arrivano numeri, mai dati personali.
import { Database } from "bun:sqlite";
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, unlinkSync } from "node:fs";
import { extname, join } from "node:path";
import { centro, giorno, APP, type App } from "./centro.ts";
import { notifiche } from "./notifiche.ts";
import { apparecchio, emailOk, insieme, pinDebole } from "./insieme.mjs";
import { gruppo } from "./gruppo.mjs";
import { agenti } from "./agenti.mjs";
import { squadra } from "./agenti-squadra.mjs";
import { indirizzo, scudo } from "./scudo.mjs";
import { social } from "./social.ts";
import { STORE } from "./store.ts";

const RELEASE = "1.3", ROOT = import.meta.dir, PUB = join(ROOT, "public"), env = Bun.env, PORT = Number(env.PORT || 3000);
const ON_RAILWAY = !!(env.RAILWAY_ENVIRONMENT_NAME || env.RAILWAY_PROJECT_ID);
if (ON_RAILWAY && !env.DATA_DIR && !existsSync("/data")) { console.error("ERRORE: manca il volume /data. Senza volume i dati sparirebbero a ogni aggiornamento: mi fermo."); process.exit(1); }
const DATA = env.DATA_DIR || (existsSync("/data") ? "/data" : join(ROOT, ".data")), COPIE = join(DATA, "copie"), FILE = join(DATA, "gruppo.sqlite"); for (const d of [DATA, COPIE]) mkdirSync(d, { recursive: true });
const MIN = 60_000, ORA = 60 * MIN, GIORNO = 24 * ORA, SESSIONE = 400 * GIORNO, AVVIATO = Date.now(), MAX_PERSONE = 20;
const sha = (s: string) => createHash("sha256").update(s).digest("hex"), uguali = (a: string, b: string) => timingSafeEqual(createHash("sha256").update(a).digest(), createHash("sha256").update(b).digest());

/* ---------------- archivio ---------------- */
const db = new Database(FILE, { create: true });
db.exec(`PRAGMA journal_mode=WAL; PRAGMA synchronous=NORMAL; PRAGMA busy_timeout=5000;
CREATE TABLE IF NOT EXISTS meta(k TEXT PRIMARY KEY, v TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS persone(id TEXT PRIMARY KEY, nome TEXT NOT NULL, chiave TEXT NOT NULL UNIQUE, ruolo TEXT NOT NULL, pin TEXT NOT NULL, colore TEXT NOT NULL DEFAULT '', pref TEXT NOT NULL DEFAULT '{}', creato INTEGER NOT NULL, visto INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS sessioni(h TEXT PRIMARY KEY, persona TEXT NOT NULL, nome TEXT NOT NULL, creata INTEGER NOT NULL, vista INTEGER NOT NULL, scade INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS inviti(h TEXT PRIMARY KEY, nome TEXT NOT NULL, ruolo TEXT NOT NULL, da TEXT NOT NULL, creato INTEGER NOT NULL, scade INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS tentativi(k TEXT PRIMARY KEY, n INTEGER NOT NULL, reset INTEGER NOT NULL);`);
const uno = (q: string, ...a: any[]) => db.query(q).get(...a) as any, tutti = (q: string, ...a: any[]) => db.query(q).all(...a) as any[], fai = (q: string, ...a: any[]) => db.query(q).run(...a);
const metaGet = (k: string) => uno("SELECT v FROM meta WHERE k=?", k)?.v as string | undefined, metaSet = (k: string, v: string) => fai("INSERT INTO meta(k,v) VALUES(?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v", k, v);
const leggi = (k: string, d: any) => { const v = metaGet(k); if (v === undefined) return d; try { return JSON.parse(v); } catch { return d; } }, scrivi = (k: string, v: any) => metaSet(k, JSON.stringify(v));
class Stop extends Error { constructor(t: string, public stato = 400) { super(t); } }
const no = (t: string, s = 400): never => { throw new Stop(t, s); };
const riga = (x: any, max: number) => String(x ?? "").replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, " ").replace(/\s+/g, " ").trim().slice(0, max);
const testo = (x: any, max: number) => String(x ?? "").replace(/\r\n?/g, "\n").replace(/[\u0000-\u0009\u000b-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, " ").replace(/\n{3,}/g, "\n\n").trim().slice(0, max);
const chiaveNome = (n: string) => n.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

const troppi = (k: string, max: number) => { const r = uno("SELECT n,reset FROM tentativi WHERE k=?", k); return !!r && r.reset > Date.now() && r.n >= max; };
const conta = (k: string, ms: number) => { const t = Date.now(), r = uno("SELECT reset FROM tentativi WHERE k=?", k); if (!r || r.reset <= t) fai("INSERT INTO tentativi(k,n,reset) VALUES(?,1,?) ON CONFLICT(k) DO UPDATE SET n=1, reset=excluded.reset", k, t + ms); else fai("UPDATE tentativi SET n=n+1 WHERE k=?", k); };
const freno = (k: string, max: number, ms: number, t = "Troppe richieste insieme: riprova tra poco") => { if (troppi(k, max)) no(t, 429); conta(k, ms); };

/* ---------------- persone e accessi ---------------- */
type Io = { id: string; nome: string; ruolo: string; colore: string; pref: any; h: string };
const RUOLI: Record<string, string> = { capo: "Responsabile", socio: "Gestisce le app", ospite: "Guarda e basta" };
const persona = (id: string) => uno("SELECT * FROM persone WHERE id=?", id), capi = () => uno("SELECT COUNT(*) AS n FROM persone WHERE ruolo='capo'").n as number, quante = () => uno("SELECT COUNT(*) AS n FROM persone").n as number;
const biscotto = (req: Request) => /(?:^|;\s*)dgr=([a-f0-9]{64})/.exec(req.headers.get("cookie") || "")?.[1] || "";
function chi(req: Request): Io | null {
  const g = biscotto(req); if (!g) return null; const h = sha(g), t = Date.now(), s = uno("SELECT s.h, s.vista, p.* FROM sessioni s JOIN persone p ON p.id=s.persona WHERE s.h=? AND s.scade>?", h, t); if (!s) return null;
  if (t - s.vista > MIN) { fai("UPDATE sessioni SET vista=?, scade=? WHERE h=?", t, t + SESSIONE, h); fai("UPDATE persone SET visto=? WHERE id=?", t, s.id); }
  let pref = {}; try { pref = JSON.parse(s.pref); } catch {} return { id: s.id, nome: s.nome, ruolo: s.ruolo, colore: s.colore, pref, h };
}
const biscottoNuovo = (g: string, eta: number) => `dgr=${g}; Path=/; Max-Age=${eta}; HttpOnly; SameSite=Strict${ON_RAILWAY ? "; Secure" : ""}`;
function apriSessione(id: string, req: Request, tel: string) {
  const g = randomBytes(32).toString("hex"), h = sha(g), t = Date.now(), nome = apparecchio(req.headers.get("user-agent") || ""); fai("INSERT INTO sessioni(h,persona,nome,creata,vista,scade) VALUES(?,?,?,?,?,?)", h, id, nome, t, t, t + SESSIONE); fai("UPDATE persone SET visto=? WHERE id=?", t, id);
  for (const x of tutti("SELECT h FROM sessioni WHERE persona=? ORDER BY vista DESC", id).slice(12)) fai("DELETE FROM sessioni WHERE h=?", x.h); I.accesso(id, h, nome, tel); return biscottoNuovo(g, SESSIONE / 1000);
}
const improntaPin = (p: string) => Bun.password.hash(p, { algorithm: "argon2id", memoryCost: 19456, timeCost: 2 });
const pinOk = (p: any) => (!/^\d{6}$/.test(String(p ?? "")) ? "Il PIN deve avere 6 cifre" : pinDebole(String(p)) ? "Questo PIN è troppo facile da indovinare: scegline un altro" : "");
async function nuovaPersona(nome: any, pin: any, ruolo: string) {
  const n = riga(nome, 40), k = chiaveNome(n), m = pinOk(pin); if (k.length < 2) no("Scrivi il tuo nome"); if (m) no(m); if (uno("SELECT 1 FROM persone WHERE chiave=?", k)) no("C’è già una persona con questo nome: aggiungi il cognome"); if (quante() >= MAX_PERSONE) no("Ci sono già 20 persone");
  const id = randomBytes(8).toString("hex"), t = Date.now(), h = await improntaPin(String(pin)); fai("INSERT INTO persone(id,nome,chiave,ruolo,pin,creato,visto) VALUES(?,?,?,?,?,?,?)", id, n, k, ruolo, h, t, t); return id;
}
/** PIN nuovo: gli altri telefoni escono e i tentativi sbagliati di prima non contano più */
async function mettiPin(id: string, p: string) { const h = await improntaPin(p); fai("UPDATE persone SET pin=? WHERE id=?", h, id); fai("DELETE FROM sessioni WHERE persona=?", id); fai("DELETE FROM tentativi WHERE k LIKE ?", "pin:%:" + id); }
const trovaPersona = (x: string) => { const k = chiaveNome(x); if (!k) return ""; const u = uno("SELECT id FROM persone WHERE chiave=?", k); if (u) return u.id as string; const l = tutti("SELECT id,chiave FROM persone").filter((p) => p.chiave.split(" ")[0] === k); return l.length === 1 ? (l[0].id as string) : ""; };
/** la prima volta (o se il responsabile resta fuori) si entra con il codice scritto nella variabile ATTIVA: ogni codice vale una volta sola */
const codiceAttiva = () => { const c = String(env.ATTIVA || "").toUpperCase().replace(/[^A-Z0-9]/g, ""); return c.length >= 12 && leggi("attive", []).indexOf(sha(c)) < 0 ? c : ""; };

const I = insieme({
  db, email: env.RESET_EMAIL || "", trova: trovaPersona, nome: (id: string) => persona(id)?.nome || "", valido: (p: string) => pinOk(p),
  imposta: mettiPin,
  sessioni: (id: string) => tutti("SELECT h,nome,creata,vista FROM sessioni WHERE persona=? AND scade>?", id, Date.now()), chiudi: (h: string) => { fai("DELETE FROM sessioni WHERE h=?", h); },
  avvisa: (t: string, x: string) => avvisa(2, t, x, "/#persone", (p) => p.ruolo === "capo"), avvisaLui: (id: string, t: string, x: string) => PUSH.a([id], { titolo: t, testo: x, url: "/#io", tag: "accesso" }),
});

/* ---------------- avvisi sul telefono ---------------- */
const PUSH = notifiche(db, metaGet, metaSet, () => "https://" + (env.RAILWAY_PUBLIC_DOMAIN || "dama-group.up.railway.app"));
const vuole = (p: any, k: string) => { try { return JSON.parse(p.pref)?.avvisi?.[k] !== false; } catch { return true; } };
function avvisa(livello: number, titolo: string, x: string, url: string, filtro: (p: any) => boolean = () => true) {
  const l = tutti("SELECT id,ruolo,pref FROM persone").filter((p) => filtro(p) && vuole(p, url === "/#segnalazioni" ? "segnalazioni" : livello >= 3 ? "gravi" : "altre")).map((p) => p.id); if (l.length) PUSH.a(l, { titolo, testo: x, url, tag: url }).catch((e) => console.error("avvisi", e));
}

/* ---------------- telefoni aperti ---------------- */
let V = 1; const ascolto = new Map<ReadableStreamDefaultController, string>(), enc = new TextEncoder();
const manda = (t: string) => { for (const c of ascolto.keys()) try { c.enqueue(enc.encode(t)); } catch { ascolto.delete(c); } };
const cambia = () => { V++; manda(`data: ${V}\n\n`); };

const ELENCO: App[] | undefined = env.APP_PROVA ? JSON.parse(env.APP_PROVA) : undefined; // solo nelle prove in locale
const CENTRO = centro({ db, leggi, scrivi, chiave: env.GRUPPO_KEY || "", avvisa, cambia, elenco: ELENCO, ogni: Number(env.GIRO_PROVA) || undefined });

/* ---------------- social: il calendario di Dama, lo stesso di Stelvio se le due app sono collegate ---------------- */
/** il responsabile collegato riceve già l'avviso da Stelvio: qui resta spento finché non lo accende */
const vuoleSocial = (p: any) => { let x; try { x = JSON.parse(p.pref)?.avvisi?.social; } catch {} return x ?? !(p.ruolo === "capo" && SOCIAL.collegata()); };
const SOCIAL = social({ db, cartella: DATA, cambia, avvisa: (_, t, x, url) => { const l = tutti("SELECT id,ruolo,pref FROM persone").filter(vuoleSocial).map((p) => p.id); if (l.length) PUSH.a(l, { titolo: t, testo: x, url, tag: url }).catch((e) => console.error("avvisi", e)); } });
const chiSocial = (u: Io) => ({ spazio: SOCIAL.COMUNE, nome: u.nome, scrive: u.ruolo !== "ospite", capo: u.ruolo === "capo" }), foto = (b: Uint8Array) => new Response(b, { headers: { ...SEC, "Content-Type": "image/jpeg", "Cache-Control": "private, max-age=31536000, immutable" } });

/* ---------------- agenti: i quattro di Dama Group e, con la chiave comune, gli uffici delle altre app ---------------- */
/** i dati delle altre app passano e basta: qui restano solo i lavori degli agenti di Dama Group, senza testi né nomi di chi scrive */
const UFFICI: { id: string; nome: string; url: string }[] = env.UFFICI_PROVA ? JSON.parse(env.UFFICI_PROVA) : [{ id: "zampa", nome: "Dama Zampa", url: "https://app-production-4073aa21.up.railway.app" }, { id: "seatrade", nome: "Dama Sea Trade", url: "https://dama-sea-trade.up.railway.app" }, { id: "damalog", nome: "DamaLog Logistics", url: "https://damalog.up.railway.app" }];
const socialAg = (via: string, metodo: string, b: any, nome = "Agenti") => SOCIAL.api(via, metodo, new URLSearchParams(), b, { spazio: SOCIAL.COMUNE, nome, scrive: true, capo: true }) as Promise<any>;
const AGENTI: any = agenti({
  db, app: "gruppo", nome: "Dama Group", dove: "#agenti", cambia: () => cambia(), gruppo: env.GRUPPO_KEY || "", chiave: () => env.GEMINI_API_KEY || "", altre: () => UFFICI, avvisa: (t: string, x: string, dove: string) => avvisa(2, t, x, "/" + dove, (p) => p.ruolo === "capo"),
  squadra: squadra({
    vista: () => CENTRO.vista(), azione: (app: string, cosa: string, nome: string, minuti: number) => CENTRO.azione(app, cosa, nome, minuti), rispondi: (b: any, nome: string) => DENTRO.segnalazione(b, { u: { ruolo: "capo", nome } } as any),
    segnalazioni: async () => [...((await CENTRO.segnalazioni()) as any).segnalazioni, ...tutti("SELECT id,tipo,quando,chiusa,risposto FROM gr_segnalazioni ORDER BY quando DESC LIMIT 100").map((x) => ({ ...x, app: "gruppo" }))],
    piani: async () => (await AGENTI.rispondi({ metodo: "GET", via: "/api/agenti/piani", cerca: new URLSearchParams(), corpo: async () => ({}), chi: { uid: "agenti", nome: "Agenti", capo: true } })).corpo.piani.filter((p: any) => !p.qui && !p.spento),
    social: { righe: async () => (await socialAg("", "GET", null)).righe.filter((r: any) => !r.del), salva: (tipo: string, id: string, d: any, nome: string) => socialAg("salva", "POST", { tipo, id, dati: d }, nome), elimina: (id: string, nome: string) => socialAg("elimina", "POST", { id }, nome), riassunto: () => SOCIAL.riassunto(SOCIAL.COMUNE), andamento: () => SOCIAL.andamento(SOCIAL.COMUNE) },
  }),
});

/* ---------------- scudo e pagine pubbliche ---------------- */
const SCUDO = scudo({
  nome: "Dama Group", flussi: /^\/api\/flusso$/, pesanti: /^\/api\/(entra|attiva|invito|pin|elimina|insieme\/nuovo)$/, corpi: [[/^\/api\/foto$/, 500_000], [/^\/api\/social\/(scambio\/)?foto$/, 1_600_000], [/^\/api\/social\/scambio$/, 900_000], [/./, 60_000]], uno: { scorta: 700, alSecondo: 15 }, tutti: { scorta: 5000, alSecondo: 120 },
  gettone: (h: any) => /(?:^|;\s*)dgr=([a-f0-9]{64})/.exec(h("cookie") || "")?.[1] || "", persona: (g: string) => uno("SELECT persona FROM sessioni WHERE h=? AND scade>?", sha(g), Date.now())?.persona,
  avvisa: (x: any) => avvisa(2, "Lo scudo di Dama Group sta lavorando", `Fermate ${x.fermate} richieste in un minuto.`, "/#sicurezza"),
});
function copia(adesso = false) {
  const f = join(COPIE, `gruppo-${giorno(Date.now())}.sqlite`); try { if (adesso && existsSync(f)) unlinkSync(f); if (!existsSync(f)) db.exec(`VACUUM INTO '${f.replaceAll("'", "''")}'`); const l = copie(); while (l.length > 14) unlinkSync(join(COPIE, l.shift()!)); return l.at(-1); } catch (e) { console.error("copia", e); if (adesso) throw e; }
}
const copie = () => readdirSync(COPIE).filter((x) => /^gruppo-.*\.sqlite$/.test(x)).sort();
let errori: number[] = [];
function cartellino() { // solo numeri
  const g = Date.now() - GIORNO, l = copie(); errori = errori.filter((x) => x > g);
  return { versione: RELEASE, avviato: AVVIATO, archivio: uno("SELECT 1 AS n").n === 1, sincronia: 60, profili: quante(), maxProfili: MAX_PERSONE, attivi24h: uno("SELECT COUNT(*) AS n FROM persone WHERE visto>?", g).n, ultimaAttivita: uno("SELECT MAX(visto) AS n FROM persone").n || 0, fa: [["App controllate", CENTRO.elenco().length], ["Anomalie aperte", uno("SELECT COUNT(*) AS n FROM anomalie WHERE al=0").n], ["Controlli nelle ultime 24 ore", uno("SELECT COALESCE(SUM(n),0) AS n FROM controlli WHERE ora>?", Math.floor(g / ORA)).n], ["Telefoni con le notifiche", PUSH.conta()]], errori24h: errori.length, ultimaCopia: l.at(-1) || null, copie: l.length };
}
/** numeri senza segreti, per chi controlla da fuori che tutto vada */
function salute() { const c = cartellino(); return { archivio: c.archivio, errori24h: errori.length, copie: copie().length, ultimaCopia: c.ultimaCopia ? Math.round(statSync(join(COPIE, c.ultimaCopia)).mtimeMs) : 0 }; }
const G = gruppo({
  app: "gruppo", nome: "Dama Group", db, chiave: env.GRUPPO_KEY || "", cartella: DATA, archivi: [FILE], scudo: SCUDO, dati: cartellino, copia: async () => copia(true), avvisa: (t: string, x: string) => avvisa(2, t, x, "/#segnalazioni"), novita: cambia,
  testi: {
    raccoglie: [["Profilo", "il nome, il ruolo, il PIN (salvato solo come impronta) e la foto, se la metti"], ["Accessi", "da quali telefoni sei entrato e quando, per la tua sicurezza"], ["Notifiche", "l’indirizzo tecnico che serve a mandare gli avvisi al tuo telefono, solo se le accendi"], ["Social", "i post, le foto, i profili e le risposte che prepari, con il nome di chi li ha scritti"], ["Uffici", "le cose che preparano gli agenti di Dama Group, le risposte del responsabile e la conversazione con loro, che si può cancellare. Quello che si legge negli uffici delle altre app resta in quelle app"], ["Numeri delle app", "quante persone le usano, quante cose contengono, se sono accese: mai i dati di chi le usa"], ["Segnalazioni", "quello che una persona scrive a Dama Group da una delle app; resta nell’archivio di quella app"]],
    vede: "Li vedono solo le persone che hai invitato in Dama Group. Il responsabile vede anche chi è entrato e può togliere un profilo.",
    terzi: [["Notifiche", "gli avvisi passano da Apple, Google, Mozilla o Microsoft, secondo il tuo telefono; il testo viaggia cifrato"], ["Google Gemini", "solo se il responsabile accende l’intelligenza artificiale in «Uffici»: quello che scrive agli agenti e i dati che servono per rispondere. I nomi salvati nell’app, i telefoni e le email diventano sigle prima di partire"]],
    durata: "Il profilo resta finché non lo elimini. Gli accessi si cancellano dopo un anno senza uso, la storia delle app dopo quattro mesi, i numeri giornalieri dopo due anni. Le copie di sicurezza durano 14 giorni.", elimina: "Gruppo, poi il tuo profilo, e tocca «Elimina il mio account»",
    profilo: "Si entra solo su invito. Tieni il PIN per te: quello che si fa con il tuo profilo risulta fatto da te.", attenzione: ["Da qui si possono riavviare le app e mandare avvisi a chi le usa: usa questi comandi solo quando servono."],
  },
});

/* ---------------- quello che vede ogni persona ---------------- */
const societa = () => leggi("societa", { versione: "", dati: {} });
function dati(u: Io) {
  const capo = u.ruolo === "capo", foto = I.foto();
  return {
    v: V, release: RELEASE, versione: VERSIONE, io: { id: u.id, nome: u.nome, ruolo: u.ruolo, colore: u.colore, pref: u.pref, foto: foto[u.id] || "" }, ...CENTRO.vista(), store: { app: STORE, fatti: leggi("store", {}) }, societa: societa().dati, social: { ...SOCIAL.riassunto(SOCIAL.COMUNE), collegata: SOCIAL.collegata() }, uffici: capo ? ((r) => r.attesa + r.altre)(AGENTI.riassunto()) : 0,
    persone: tutti("SELECT id,nome,ruolo,colore,creato,visto FROM persone ORDER BY creato").map((p) => ({ ...p, foto: foto[p.id] || "", push: PUSH.ha(p.id) })), inviti: capo ? tutti("SELECT h,nome,ruolo,scade FROM inviti WHERE scade>? ORDER BY creato", Date.now()).map((x) => ({ ...x, h: x.h.slice(0, 16) })) : [],
    gruppo: { scudo: SCUDO.conto(), copie: copie().length, ultimaCopia: copie().at(-1) || "", avviato: AVVIATO, telefoni: PUSH.conta() }, notifiche: PUSH.ha(u.id),
  };
}

/* ---------------- richieste ---------------- */
const json = (o: any, s = 200, h: Record<string, string> = {}) => new Response(JSON.stringify(o), { status: s, headers: { ...SEC, "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...h } });
const CAMPI: Record<string, number> = { nome: 80, titolare: 120, piva: 40, indirizzo: 160, email: 120, telefono: 40, sito: 160 };
type Q = { req: Request; ip: string; u: Io };
const capo = (u: Io) => { if (u.ruolo !== "capo") no("Questo lo può fare solo il responsabile", 403); }, agisce = (u: Io) => { if (u.ruolo === "ospite") no("Il tuo profilo può solo guardare", 403); };

const FUORI: Record<string, (b: any, q: { req: Request; ip: string }) => Promise<Response> | Response> = {
  async entra(b, { req, ip }) {
    const id = trovaPersona(riga(b.nome, 60)), tel = String(b.tel || ""), noto = id && /^[a-z0-9]{8,40}$/i.test(tel) && uno("SELECT 1 FROM in_telefoni WHERE uid=? AND tel=?", id, sha(tel).slice(0, 24)), k = noto ? `pin:tel${sha(tel).slice(0, 12)}:${id}` : `pin:rete:${id || "?"}`;
    if (troppi("ip:" + ip, 12) || troppi(k, noto ? 8 : 10)) no("Troppi tentativi sbagliati: riprova tra 15 minuti", 429);
    const p = id && persona(id), ok = await Bun.password.verify(String(b.pin ?? "").slice(0, 20), p?.pin || FINTO).catch(() => false);
    if (!p || !ok) { conta("ip:" + ip, 15 * MIN); conta(k, noto ? 15 * MIN : ORA); if (p && uno("SELECT n FROM tentativi WHERE k=?", k)?.n === 6) PUSH.a([id], { titolo: "Tentativi di accesso al tuo profilo", testo: "Qualcuno sta sbagliando il tuo PIN. Se non sei tu, cambialo.", url: "/#io", tag: "tentativi" }).catch(() => {}); no("Nome o PIN sbagliato", 401); }
    fai("DELETE FROM tentativi WHERE k=? OR k=?", "ip:" + ip, k); return json({ ok: true, nome: p.nome }, 200, { "Set-Cookie": apriSessione(id, req, tel) });
  },
  async attiva(b, { req, ip }) {
    freno("att:" + ip, 10, ORA, "Troppi tentativi: riprova tra un’ora"); const c = codiceAttiva(), x = String(b.codice || "").toUpperCase().replace(/[^A-Z0-9]/g, ""); if (!c || !x || !uguali(c, x)) no("Codice sbagliato o già usato", 401);
    const gia = trovaPersona(riga(b.nome, 60)); let id = gia && persona(gia)?.ruolo === "capo" ? gia : ""; // stesso nome: il responsabile era rimasto fuori e sceglie un PIN nuovo
    if (id) { const m = pinOk(b.pin); if (m) no(m); await mettiPin(id, String(b.pin)); } else id = await nuovaPersona(b.nome, b.pin, "capo");
    scrivi("attive", [...leggi("attive", []), sha(c)]); CENTRO.segna("gruppo", "comando", "Dama Group attivata", persona(id).nome); cambia(); return json({ ok: true, nome: persona(id).nome }, 200, { "Set-Cookie": apriSessione(id, req, String(b.tel || "")) });
  },
  async invito(b, { req, ip }) {
    freno("inv:" + ip, 12, ORA, "Troppi tentativi: riprova tra un’ora"); const x = uno("SELECT * FROM inviti WHERE h=? AND scade>?", sha(String(b.codice || "")), Date.now()); if (!x) no("Questo invito non vale più: fattene mandare un altro", 401);
    if (b.guarda) { fai("UPDATE tentativi SET n=n-1 WHERE k=?", "inv:" + ip); return json({ ok: true, nome: x.nome, ruolo: RUOLI[x.ruolo] }); }
    const id = await nuovaPersona(b.nome || x.nome, b.pin, x.ruolo); fai("DELETE FROM inviti WHERE h=?", x.h); CENTRO.segna("gruppo", "comando", `${persona(id).nome} è entrato in Dama Group`, x.da); cambia(); return json({ ok: true, nome: persona(id).nome }, 200, { "Set-Cookie": apriSessione(id, req, String(b.tel || "")) });
  },
};
let FINTO = await improntaPin(String(100000 + (randomBytes(4).readUInt32BE() % 900000))); // si controlla sempre un PIN: così il tempo di risposta non dice se il nome esiste

const DENTRO: Record<string, (b: any, q: Q) => any> = {
  esci(_, { u }) { fai("DELETE FROM sessioni WHERE h=?", u.h); return json({ ok: true }, 200, { "Set-Cookie": biscottoNuovo("0".repeat(64), 0) }); },
  async pin(b, { u, ip }) {
    if (troppi("cambio:" + u.id, 8)) no("Troppi tentativi: riprova tra 15 minuti", 429); if (!(await Bun.password.verify(String(b.vecchio ?? ""), persona(u.id).pin).catch(() => false))) { conta("cambio:" + u.id, 15 * MIN); no("Il PIN di adesso è sbagliato", 401); }
    const m = pinOk(b.nuovo); if (m) no(m); fai("UPDATE persone SET pin=? WHERE id=?", await improntaPin(String(b.nuovo)), u.id); fai("DELETE FROM sessioni WHERE persona=? AND h<>?", u.id, u.h); void ip;
  },
  nome(b, { u }) { const n = riga(b.nome, 40), k = chiaveNome(n); if (k.length < 2) no("Scrivi il nome"); if (uno("SELECT 1 FROM persone WHERE chiave=? AND id<>?", k, u.id)) no("C’è già una persona con questo nome"); fai("UPDATE persone SET nome=?, chiave=? WHERE id=?", n, k, u.id); },
  preferenze(b, { u }) {
    const p: any = { ...u.pref }; if (b.colori && typeof b.colori === "object") { const s = JSON.stringify(b.colori); if (s.length < 3000) p.colori = b.colori; } if (b.avvisi && typeof b.avvisi === "object") p.avvisi = { ...p.avvisi, ...Object.fromEntries(["gravi", "altre", "segnalazioni", "mattina", "social"].filter((k) => typeof b.avvisi[k] === "boolean").map((k) => [k, b.avvisi[k]])) };
    fai("UPDATE persone SET pref=? WHERE id=?", JSON.stringify(p), u.id);
  },
  async elimina(b, { u }) {
    if (troppi("cambio:" + u.id, 8)) no("Troppi tentativi: riprova tra 15 minuti", 429); if (!(await Bun.password.verify(String(b.segreto ?? ""), persona(u.id).pin).catch(() => false))) { conta("cambio:" + u.id, 15 * MIN); no("PIN sbagliato", 401); }
    if (u.ruolo === "capo" && capi() === 1 && quante() > 1) no("Sei l’unico responsabile: prima dai questo ruolo a un’altra persona"); cancella(u.id); return json({ ok: true }, 200, { "Set-Cookie": biscottoNuovo("0".repeat(64), 0) });
  },
  push(b, { u }) { try { PUSH.iscrivi(u.id, b); } catch (e: any) { no(e.message); } }, "push/togli"(b, { u }) { PUSH.togli(u.id, b.endpoint); },
  async "push/prova"(_, { u }) { freno("pp:" + u.id, 6, 10 * MIN); const n = await PUSH.a([u.id], { titolo: "Dama Group", testo: "Gli avvisi arrivano su questo telefono.", url: "/#avvisi", tag: "prova" }); return { mandate: n }; },
  async controlla(_, { u }) { freno("giro:" + u.id, 12, MIN); await CENTRO.giro(); },
  async azione(b, { u }) { agisce(u); freno("az:" + u.id, 30, 10 * MIN); return await CENTRO.azione(String(b.app || ""), String(b.azione || ""), u.nome, Math.min(Math.max(Number(b.minuti) || 0, 0), 7 * 24 * 60)); },
  visto(b) { CENTRO.visto(Number(b.id) || 0); },
  async segnalazione(b, { u }) { agisce(u); if (b.app === "gruppo") { const r = await G.rispondi({ via: "/api/gruppo", metodo: "POST", testa: () => "Bearer " + (env.GRUPPO_KEY || ""), corpo: async () => JSON.stringify({ azione: "segnalazione", id: b.id, risposta: b.risposta, chiudi: b.chiudi, cancella: b.cancella }) }); if (r!.s !== 200) no("Non sono riuscito a salvare"); return {}; } return await CENTRO.rispondi(b, u.nome); },
  async societa(b, { u }) {
    capo(u); const d: any = {}; for (const [k, m] of Object.entries(CAMPI)) { const x = riga(b[k], m); if (x) d[k] = x; } if (d.email && !emailOk(d.email)) no("L’email non è scritta bene"); if (d.sito && !/^https:\/\/[^\s]+\.[a-z]{2,}/i.test(d.sito)) { d.sito = "https://" + d.sito.replace(/^https?:\/\//, ""); if (!/^https:\/\/[^\s]+\.[a-z]{2,}/i.test(d.sito)) no("Il sito non è scritto bene"); }
    const versione = Date.now().toString(36); scrivi("societa", { versione, dati: d }); await G.rispondi({ via: "/api/gruppo", metodo: "POST", testa: () => "Bearer " + (env.GRUPPO_KEY || ""), corpo: async () => JSON.stringify({ azione: "societa", dati: d, versione }) }); CENTRO.segna("gruppo", "comando", "Dati della società aggiornati", u.nome); CENTRO.allineaTutte();
  },
  async annuncio(b, { u }) {
    agisce(u); const t = testo(b.testo, 400), tit = riga(b.titolo, 80), app = (Array.isArray(b.app) ? b.app : []).map(String).filter((x: string) => APP_ID().includes(x)); if (!t) no("Scrivi il testo dell’avviso"); if (!app.length) no("Scegli almeno un’app"); const ore = Math.min(Math.max(Number(b.ore) || 24, 1), 60 * 24);
    const l = CENTRO.annunci().map((x) => ({ ...x, app: x.app.filter((k: string) => !app.includes(k)) })).filter((x) => x.app.length); l.unshift({ id: randomBytes(5).toString("hex"), titolo: tit, testo: t, tono: b.tono === "importante" ? "importante" : "info", app, dal: Date.now(), fino: Date.now() + ore * ORA, da: u.nome }); scrivi("annunci", l.slice(0, 20)); CENTRO.segna("gruppo", "comando", `Avviso mandato a ${app.length === 1 ? "un’app" : app.length + " app"}`, u.nome); await CENTRO.allineaTutte();
  },
  async "annuncio/togli"(b, { u }) { agisce(u); scrivi("annunci", CENTRO.annunci().filter((x) => x.id !== String(b.id))); await CENTRO.allineaTutte(); },
  async "app/aggiungi"(b, { u }) { capo(u); freno("agg:" + u.id, 20, ORA); await CENTRO.aggiungi(b, u.nome); }, "app/togli"(b, { u }) { capo(u); CENTRO.togli(String(b.id || ""), u.nome); },
  "persone/invita"(b, { u }) { capo(u); const n = riga(b.nome, 40); if (chiaveNome(n).length < 2) no("Scrivi il nome"); if (uno("SELECT 1 FROM persone WHERE chiave=?", chiaveNome(n))) no("C’è già una persona con questo nome"); if (uno("SELECT COUNT(*) AS n FROM inviti WHERE scade>?", Date.now()).n >= 20) no("Ci sono già 20 inviti aperti"); const c = randomBytes(18).toString("base64url"), scade = Date.now() + 3 * GIORNO; fai("INSERT INTO inviti(h,nome,ruolo,da,creato,scade) VALUES(?,?,?,?,?,?)", sha(c), n, b.ruolo in RUOLI ? b.ruolo : "ospite", u.nome, Date.now(), scade); return { codice: c, scade, nome: n }; },
  "invito/togli"(b, { u }) { capo(u); fai("DELETE FROM inviti WHERE substr(h,1,16)=?", String(b.h || "")); },
  "persone/ruolo"(b, { u }) { capo(u); const p = persona(String(b.id || "")); if (!p || !(b.ruolo in RUOLI)) no("Persona non trovata", 404); if (p.ruolo === "capo" && b.ruolo !== "capo" && capi() === 1) no("Serve almeno un responsabile"); fai("UPDATE persone SET ruolo=? WHERE id=?", b.ruolo, p.id); },
  "persone/togli"(b, { u }) { capo(u); const p = persona(String(b.id || "")); if (!p) no("Persona non trovata", 404); if (p.id === u.id) no("Per togliere te stesso usa «Elimina il mio account»"); cancella(p.id); CENTRO.segna("gruppo", "comando", `${p.nome} non è più in Dama Group`, u.nome); },
  store(b, { u }) { agisce(u); const f = leggi("store", {}), k = `${String(b.app || "").slice(0, 20)}.${String(b.voce || "").slice(0, 20)}`; if (!/^[a-z]+\.[a-z0-9-]+$/.test(k)) no("Voce sconosciuta"); if (b.fatto) f[k] = Date.now(); else delete f[k]; scrivi("store", f); },
  copia(_, { u }) { agisce(u); copia(true); CENTRO.segna("gruppo", "comando", "Copia di Dama Group fatta", u.nome); },
};
const APP_ID = () => CENTRO.elenco().filter((a) => !a.altra).map((a) => a.id);
function cancella(id: string) { for (const q of ["DELETE FROM persone WHERE id=?", "DELETE FROM sessioni WHERE persona=?"]) fai(q, id); PUSH.cancella(id); I.dimentica(id); G.dimentica(id); if (!quante()) fai("DELETE FROM inviti"); cambia(); }

/** le modifiche arrivano solo dalle pagine dell'app */
function stessaPagina(req: Request, url: URL) { const or = req.headers.get("origin"), sf = req.headers.get("sec-fetch-site"); if ((or && new URL(or).host !== (req.headers.get("x-forwarded-host") || req.headers.get("host") || url.host)) || (sf && sf !== "same-origin")) no("Richiesta non valida", 403); }
async function api(req: Request, url: URL, ip: string, srv: any): Promise<Response> {
  const p = url.pathname.slice(5), u = chi(req);
  if (p === "agenti" || (p.startsWith("agenti/") && p !== "agenti/gruppo")) { // gli uffici: li apre solo il responsabile, perché dentro ci sono anche i clienti delle altre app
    if (req.method === "POST") stessaPagina(req, url); if (u) freno("ag:" + u.id, 400, 10 * MIN); const r = await AGENTI.rispondi({ metodo: req.method, via: url.pathname, cerca: url.searchParams, corpo: () => req.json().catch(() => ({})), chi: u && { uid: u.id, nome: u.nome, capo: u.ruolo === "capo" } }); return json(r.corpo, r.stato);
  }
  if (p === "social" || p.startsWith("social/")) { // le vie dello scambio arrivano da Stelvio con la sua chiave, le altre da chi è entrato
    const via = p.slice(7), corpo = () => (/foto$/.test(via) ? req.arrayBuffer() : req.json().catch(() => ({}))); if (via === "accoppia") freno("soc:" + ip, 12, 15 * MIN);
    const f = await SOCIAL.daFuori(via, req.method, req.headers.get("authorization") || "", corpo); if (f) return f instanceof Uint8Array ? foto(f) : json(f);
    if (!u) return no("Entra per continuare", 401); if (req.method === "POST") stessaPagina(req, url); else if (req.method !== "GET") no("Metodo non previsto", 405);
    const r = await SOCIAL.api(via, req.method, url.searchParams, req.method === "POST" ? (via === "foto" ? new Uint8Array(await req.arrayBuffer()) : await corpo()) : null, chiSocial(u)); return r instanceof Uint8Array ? foto(r) : json(r);
  }
  if (req.method === "GET") {
    if (p === "io") return json(u ? { io: { id: u.id, nome: u.nome } } : { io: null, nuova: !quante(), attiva: !!codiceAttiva(), versione: VERSIONE });
    if (p === "stato") { if (!env.STATUS_KEY || !uguali(url.searchParams.get("k") || "", env.STATUS_KEY)) no("Non trovato", 404); const v = CENTRO.vista(); return json({ app: "Dama Group", ok: true, ...cartellino(), app_online: v.app.filter((a) => a.ok).length, app_totali: v.app.length, anomalie: v.anomalie.map((a) => `${a.app}: ${a.testo}`), scudo: v.scudo }); }
    if (!u) return no("Entra per continuare", 401);
    if (p === "dati") { const et = `W/"${V}-${VERSIONE}-${u.id}-${Math.floor(Date.now() / MIN)}"`; if (req.headers.get("if-none-match") === et) return new Response(null, { status: 304, headers: { ...SEC, ETag: et } }); return json(dati(u), 200, { ETag: et, "Cache-Control": "private, no-cache", Vary: "Cookie" }); }
    if (p === "flusso") {
      srv.timeout(req, 0); let c: ReadableStreamDefaultController, t: any;
      return new Response(new ReadableStream({ start(k) { c = k; ascolto.set(k, u.id); k.enqueue(enc.encode(`retry: 4000\nevent: ciao\ndata: ${VERSIONE}\n\ndata: ${V}\n\n`)); t = setInterval(() => { try { k.enqueue(enc.encode(": ping\n\n")); } catch { clearInterval(t); ascolto.delete(k); } }, 20000); }, cancel() { clearInterval(t); ascolto.delete(c); } }), { headers: { ...SEC, "Content-Type": "text/event-stream; charset=utf-8", "Cache-Control": "no-cache, no-transform", "X-Accel-Buffering": "no" } });
    }
    if (p === "storia") { const a = String(url.searchParams.get("app") || ""), g = Math.min(Math.max(Number(url.searchParams.get("giorni")) || 30, 2), 120); if (!CENTRO.elenco().some((x) => x.id === a)) no("App non trovata", 404); return json(CENTRO.storia(a, g)); }
    if (p === "storie") { const g = Math.min(Math.max(Number(url.searchParams.get("giorni")) || 30, 2), 120); return json({ storie: Object.fromEntries(CENTRO.elenco().map((x) => [x.id, CENTRO.storia(x.id, g)])) }); }
    if (p === "passate") return json({ anomalie: CENTRO.passate() });
    if (p === "segnalazioni") { if (u.ruolo === "ospite") no("Il tuo profilo non le può vedere", 403); freno("seg:" + u.id, 40, MIN); const r: any = await CENTRO.segnalazioni(), mie = tutti("SELECT id,nome,tipo,testo,contatto,dove,cosa,quando,chiusa,risposta,risposto,letta,uid<>'' AS dentro FROM gr_segnalazioni ORDER BY quando DESC LIMIT 100").map((x) => ({ ...x, app: "gruppo" })); r.segnalazioni = [...r.segnalazioni, ...mie].sort((a: any, b: any) => (a.chiusa > 0 ? 1 : 0) - (b.chiusa > 0 ? 1 : 0) || b.quando - a.quando); return json(r); }
    if (p === "push") return json({ chiave: PUSH.chiave, si: PUSH.ha(u.id) });
    if (p === "insieme") return json(await I.rispondi(url.pathname, "GET", null, { uid: u.id, h: u.h, capo: u.ruolo === "capo" }, ip));
    return no("Non trovato", 404);
  }
  if (req.method !== "POST") return no("Metodo non previsto", 405);
  stessaPagina(req, url);
  if (p === "foto") { if (!u) return no("Entra per continuare", 401); freno("foto:" + u.id, 30, ORA); const b = await req.arrayBuffer(); try { b.byteLength ? I.mettiFoto(u.id, b) : I.togliFoto(u.id); } catch (e: any) { no(e.message, e.stato || 400); } cambia(); return json({ ok: true, foto: I.fotoDi(u.id) }); }
  if (!/^application\/json\b/i.test(req.headers.get("content-type") || "")) no("Richiesta non valida", 415);
  const t = await req.text(); if (t.length > 60_000) no("Troppi dati", 413); let b: any; try { b = JSON.parse(t || "{}"); } catch { no("Dati non validi"); } if (!b || typeof b !== "object" || Array.isArray(b)) b = {};
  if (p.startsWith("insieme/")) { const r = await I.rispondi(url.pathname, "POST", b, u && { uid: u.id, h: u.h, capo: u.ruolo === "capo" }, ip); if (r) { cambia(); return json(r); } return no("Non trovato", 404); }
  if (Object.hasOwn(FUORI, p)) return await FUORI[p](b, { req, ip });
  if (!Object.hasOwn(DENTRO, p)) return no("Non trovato", 404); if (!u) return no("Entra per continuare", 401);
  const r = await DENTRO[p](b, { req, ip, u }); if (r instanceof Response) return r; cambia(); return json({ ok: true, ...(r || {}) });
}

/* ---------------- file dell'app ---------------- */
const TIPI: Record<string, string> = { ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".html": "text/html; charset=utf-8", ".json": "application/manifest+json", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".jpg": "image/jpeg", ".woff2": "font/woff2", ".m4a": "audio/mp4", ".txt": "text/plain; charset=utf-8" };
const elencaFile = (d: string): string[] => readdirSync(d, { withFileTypes: true }).flatMap((x) => (x.isDirectory() ? elencaFile(join(d, x.name)) : [join(d, x.name)]));
const grezzi = elencaFile(PUB).map((f) => [f.slice(PUB.length).replaceAll("\\", "/"), readFileSync(f)] as const), VERSIONE = sha(grezzi.map(([n, b]) => n + sha(b.toString("latin1"))).join() + RELEASE).slice(0, 12);
const SEC: Record<string, string> = {
  "Content-Security-Policy": "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self'; manifest-src 'self'; worker-src 'self'; media-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'",
  "Strict-Transport-Security": "max-age=31536000; includeSubDomains", "X-Content-Type-Options": "nosniff", "X-Frame-Options": "DENY", "Referrer-Policy": "strict-origin-when-cross-origin", "Cross-Origin-Opener-Policy": "same-origin", "Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=(), usb=()", "X-Robots-Tag": "noindex, nofollow",
};
const FILES = new Map(grezzi.map(([n, b]) => {
  const est = extname(n), testuale = /\.(js|css|html|json|svg|txt)$/.test(n); let dato: any = b; if (/\.(js|css|html|json)$/.test(n)) dato = Buffer.from(b.toString("utf8").replaceAll("__VERSIONE__", VERSIONE).replaceAll("__FILE__", JSON.stringify(grezzi.map(([x]) => x).filter((x) => !/^\/(index\.html|sw\.js|img\/(condividi|marchio\/(?!riga|verticale\.webp))|agenti\/)/.test(x)).map((x) => (/\.(js|css|json)$/.test(x) ? `${x}?v=${VERSIONE}` : x)))));
  return [n, { dato, gz: testuale ? Bun.gzipSync(dato, { level: 9 }) : null, tipo: TIPI[est] || "application/octet-stream", et: `"${sha(dato.toString("latin1")).slice(0, 16)}"` }];
}));
function servi(req: Request, via: string) {
  const f = FILES.get(via); if (!f) return null; const fisso = /[?&]v=/.test(req.url) || /\.(woff2|webp|png|jpg|m4a)$/.test(via), h: Record<string, string> = { ...SEC, "Content-Type": f.tipo, ETag: f.et, "Cache-Control": via === "/sw.js" || via === "/index.html" ? "no-cache" : fisso ? "public, max-age=31536000, immutable" : "no-cache", ...(via === "/sw.js" ? { "Service-Worker-Allowed": "/" } : {}) };
  if (req.headers.get("if-none-match") === f.et) return new Response(null, { status: 304, headers: h }); const gz = f.gz && /\bgzip\b/.test(req.headers.get("accept-encoding") || ""); if (gz) Object.assign(h, { "Content-Encoding": "gzip", Vary: "Accept-Encoding" }); return new Response(req.method === "HEAD" ? null : gz ? f.gz : f.dato, { headers: h });
}

const server = Bun.serve({
  port: PORT, idleTimeout: 120, maxRequestBodySize: 2_000_000,
  fetch: SCUDO.bun(async (req: Request, srv: any) => {
    const url = new URL(req.url), p = url.pathname, ip = indirizzo((n: string) => req.headers.get(n), srv.requestIP(req)?.address); I.passa(req.headers.get("host"));
    try {
      if (p === "/health") return json({ ok: true, app: "Dama Group", release: RELEASE, versione: VERSIONE, avviato: new Date(AVVIATO).toISOString(), ...salute() });
      if (p === "/version.json") return json({ versione: VERSIONE }); if (p === "/api/insieme/indirizzi" && req.method === "GET") return json(I.indirizzi());
      if (G.mia(p)) { const u = p.startsWith("/api/") ? chi(req) : null, r = await G.bun(req, { chi: u && { uid: u.id, nome: u.nome }, ip, sec: SEC }); if (r) return r; }
      if (p.startsWith("/api/")) return await api(req, url, ip, srv);
      if (p.startsWith("/foto/")) { const f = chi(req) && I.leggiFoto(p); return f ? new Response(f, { headers: { ...SEC, "Content-Type": "image/jpeg", "Cache-Control": "private, max-age=31536000, immutable" } }) : new Response("Foto non trovata", { status: 404, headers: SEC }); }
      if (req.method !== "GET" && req.method !== "HEAD") return json({ errore: "Metodo non previsto" }, 405);
      if (p !== "/" && p !== "/index.html") { let v = p; try { v = decodeURIComponent(p); } catch {} const f = servi(req, v); if (f) return f; return new Response("Pagina non trovata", { status: 404, headers: { ...SEC, "Content-Type": "text/plain; charset=utf-8" } }); }
      return servi(req, "/index.html")!;
    } catch (e: any) {
      if (e instanceof Stop || e?.stato) return json({ errore: e.message }, e.stato || 400); if (e?.constructor === Error && p.startsWith("/api/")) return json({ errore: e.message }, 400);
      console.error("Errore", p, e); errori.push(Date.now()); return json({ errore: "Qualcosa non ha funzionato. Riprova." }, 500);
    }
  }),
});

/* ---------------- lavori di ogni giorno ---------------- */
copia(); setInterval(() => copia(), 3 * ORA);
setInterval(() => { const t = Date.now(); fai("DELETE FROM tentativi WHERE reset<?", t); fai("DELETE FROM sessioni WHERE scade<?", t); fai("DELETE FROM inviti WHERE scade<?", t); }, ORA);
/** alle 8:30 un riassunto a chi lo vuole */
const oraRoma = new Intl.DateTimeFormat("it-IT", { timeZone: "Europe/Rome", hour: "2-digit", minute: "2-digit", hour12: false });
function mattina() {
  const t = Date.now(), g = giorno(t), [h, m] = oraRoma.format(t).split(":").map(Number); if (h !== 8 || m < 30 || metaGet("mattina") === g) return; metaSet("mattina", g);
  const s = SOCIAL.riassunto(SOCIAL.COMUNE), v = CENTRO.vista(), su = v.app.filter((a) => a.ok).length, gravi = v.anomalie.filter((a) => a.livello >= 2).length, fare = v.fare.reduce((n, x) => n + x.n, 0);
  const l = tutti("SELECT id,pref FROM persone").filter((p) => vuole(p, "mattina")).map((p) => p.id); if (l.length) PUSH.a(l, { titolo: su === v.app.length ? "Buongiorno: tutte le app sono online" : `Buongiorno: ${su} app su ${v.app.length} sono online`, testo: [gravi ? (gravi === 1 ? "C’è un’anomalia da guardare" : `Ci sono ${gravi} anomalie da guardare`) : "Nessuna anomalia", fare ? (fare === 1 ? "una cosa da fare" : `${fare} cose da fare`) : "", s.oggi + s.ritardo ? (s.oggi + s.ritardo === 1 ? "un post da pubblicare" : `${s.oggi + s.ritardo} post da pubblicare`) : ""].filter(Boolean).join(", ") + ".", url: "/", tag: "mattina" }).catch(() => {});
}
setInterval(mattina, MIN);
CENTRO.avvia(); SOCIAL.avvia();
console.info(`Dama Group ${RELEASE} (${VERSIONE}) su :${server.port} · dati in ${DATA} · ${quante()} persone · chiave del gruppo: ${env.GRUPPO_KEY ? "sì, impronta " + sha(env.GRUPPO_KEY) : "no"}`); // l'impronta serve a collegare un'app nuova (GRUPPO_HASH) senza copiare la chiave
for (const s of ["SIGTERM", "SIGINT"] as const) process.on(s, () => { try { db.exec("PRAGMA wal_checkpoint(TRUNCATE)"); db.close(); } catch {} process.exit(0); });
