// Dama Home · porta d'ingresso. Ogni famiglia ha il suo server (casa.ts) e il suo archivio, separati dagli altri: qui si smista e basta.
import { Database } from "bun:sqlite";
import { createHash, randomBytes, randomInt, timingSafeEqual } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, unlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import * as webpush from "web-push";
import { gruppo } from "./gruppo.mjs";
import { TESTI } from "./gruppo-testi.mjs";
import { indirizzo, scudo } from "./scudo.mjs";
const env = process.env as Record<string, string | undefined>, PORTA = Number(env.PORT || 3000), SU_RAILWAY = !!(env.RAILWAY_ENVIRONMENT_NAME || env.RAILWAY_PROJECT_ID);
const RADICE = env.DATA_DIR || (existsSync("/data") ? "/data" : join(import.meta.dir, ".dati"));
if (SU_RAILWAY && !env.DATA_DIR && !existsSync("/data")) { console.error("Manca il volume /data: non parto per non perdere i dati."); process.exit(1); }
mkdirSync(RADICE, { recursive: true });
const ELENCO = join(RADICE, "famiglie.json"), MAX = 10, sha = (s: string) => createHash("sha256").update(s).digest("hex");
type Fam = { id: string; nome: string; creata: number; ferma?: boolean; codice?: string };
type Dati = { famiglie: Fam[]; vapid?: { pub: string; priv: string } };
const dati: Dati = (() => { try { return { famiglie: [], ...JSON.parse(readFileSync(ELENCO, "utf8")) }; } catch { return { famiglie: [] }; } })();
const salva = () => { writeFileSync(ELENCO + ".tmp", JSON.stringify(dati, null, 1), { mode: 0o600 }); renameSync(ELENCO + ".tmp", ELENCO); };
// una chiave sola per le notifiche: sullo stesso telefono possono convivere più famiglie
if (!dati.vapid) { try { const f = join(RADICE, "dama-home", "home.sqlite"); if (existsSync(f)) { const db = new Database(f, { readonly: true }), v = JSON.parse((db.query("SELECT v FROM meta WHERE k='vapid'").get() as any)?.v || "null"); db.close(); if (v?.pub) dati.vapid = v; } } catch {} if (!dati.vapid) { const k = webpush.generateVAPIDKeys(); dati.vapid = { pub: k.publicKey, priv: k.privateKey }; } salva(); }

/* ---- scudo contro gli attacchi (Dama Shield): sta qui davanti, prima di tutte le case ---- */
const GIORNO = 86400_000, cartella = (id: string) => (id ? join(RADICE, "famiglie", id) : RADICE), archivi = new Map<string, Database>();
const uguali = (a: string, b?: string) => !!b && b.length >= 20 && timingSafeEqual(createHash("sha256").update(a).digest(), createHash("sha256").update(b).digest());
/** di quale famiglia è la richiesta: lo dice la strada /f/<id>/, oppure il biscotto «casa» */
const famDi = (via: string, biscotti: string) => { const m = /^\/f\/([a-z0-9]{4,10})(?:\/|$)/.exec(via), id = m ? m[1] : /(?:^|;\s*)casa=([a-z0-9]{4,10})/.exec(biscotti)?.[1] || ""; return id === "casa" || (!m && !case_.has(id)) ? "" : id; };
/** l'archivio di una casa, solo da leggere */
function archivio(id: string) { let d = archivi.get(id); if (!d) { const f = join(cartella(id), "dama-home", "home.sqlite"); if (!existsSync(f)) return null; d = new Database(f, { readonly: true }); d.exec("PRAGMA busy_timeout=300"); archivi.set(id, d); } return d; }
/** la chiave che la prima casa ha dato a Stelvio: per lo scudo non è uno sconosciuto. Che cosa può fare lo decide la casa */
const stelvio = (g: string) => { try { return /^[a-f0-9]{64}$/.test(g) && !!archivio("")?.query("SELECT 1 FROM lg_legami WHERE id='stelvio' AND impronta=?").get(sha(g)); } catch { return false; } };
const chiudiArchivio = (id: string) => { try { archivi.get(id)?.close(); } catch {} archivi.delete(id); };
const rx = (s: string) => new RegExp("^(?:/f/[a-z0-9]{4,10})?" + s);
const SCUDO = scudo({
  nome: "Dama Home", api: rx("/(api|ponte|alexa|ganci)/"), flussi: rx("/api/flusso$"), pesanti: rx("/(api/(entra|iscriviti|elimina|io|insieme(/.*)?|legame/(collega|permessi))|alexa/entra)$"),
  corpi: [[rx("/api/(carica|ascolta)$"), 9_100_000], [rx("/(ponte|ganci)/"), 310_000], [/./, 400_000]],
  gettone: (leggi: (n: string) => string | null, via: string) => {
    if (/^\/api\/(gruppo|centrale|legame\/(io|leggi|fai|addio))$/.test(via)) return "k:" + (leggi("authorization") || "").replace(/^Bearer\s+/i, "").slice(0, 200);
    const b = leggi("cookie") || "", id = famDi(via, b), t = new RegExp(`(?:^|;\\s*)dh${id ? "_" + id : ""}=([A-Za-z0-9_-]{30,80})`).exec(b)?.[1]; return t ? `${id}:${t}` : "";
  },
  persona: (g: string) => {
    if (g.startsWith("k:")) return uguali(g.slice(2), env.GRUPPO_KEY) ? "gruppo" : uguali(g.slice(2), env.CENTRALE_KEY) ? "centrale" : stelvio(g.slice(2)) ? "stelvio" : null;
    const i = g.indexOf(":"), id = g.slice(0, i); try { const r: any = archivio(id)?.query("SELECT s.uid FROM sessioni s JOIN utenti u ON u.id=s.uid WHERE s.h=? AND s.scade>? AND u.attivo=1").get(sha(g.slice(i + 1)), Date.now()); return r ? id + "/" + r.uid : null; } catch { chiudiArchivio(id); return null; }
  },
});

/* ---- Dama Group: segnalazioni, persone bloccate, permesso per l'AI, avvisi e dati della società. Un archivio solo, che le case leggono e basta ---- */
const FILE_GRUPPO = join(RADICE, "gruppo.sqlite"), COPIE_GRUPPO = join(RADICE, "gruppo-copie"), CESTINO = join(RADICE, "cestino"), SEGRETO = randomBytes(24).toString("hex");
const dbg = new Database(FILE_GRUPPO, { create: true }); dbg.exec("PRAGMA journal_mode=WAL; PRAGMA synchronous=NORMAL; PRAGMA busy_timeout=5000");
const SIC = { "X-Frame-Options": "DENY", "Strict-Transport-Security": "max-age=31536000", "Cross-Origin-Opener-Policy": "same-origin", "Permissions-Policy": "geolocation=(), microphone=(), camera=()" };
const G = gruppo({ app: "home", nome: "Dama Home", db: dbg, chiave: env.GRUPPO_KEY || "", cartella: RADICE, archivi: [FILE_GRUPPO, join(RADICE, "dama-home", "home.sqlite")], scudo: SCUDO, testi: TESTI, dati: cartellino, copia, riavvia: () => ferma(1),
  novita: () => { for (const id of case_.keys()) dentro(id, "novita", {}); }, avvisaLui: async (uid: string, titolo: string, testo: string) => { for (const id of case_.keys()) if ((await dentro(id, "avviso", { uid, titolo, testo }))?.trovato) return; } });
/** parla con una casa dalla porta di servizio: da fuori non ci si arriva */
async function dentro(id: string, cosa: string, corpo?: any): Promise<any> { const c = case_.get(id); if (!c || !(await c.pronta)) return null; return fetch(`http://127.0.0.1:${c.porta}/interno/${cosa}`, { method: corpo ? "POST" : "GET", headers: { "x-interno": SEGRETO }, body: corpo && JSON.stringify(corpo), signal: AbortSignal.timeout(60_000) }).then((r) => (r.ok ? r.json() : null)).catch(() => null); }
async function cartellino() {
  const c = await dentro("", "cartellino"); if (!c) throw new Error("La casa principale non risponde"); const s = SCUDO.conto(), n = dati.famiglie.filter((f) => !f.ferma).length;
  return { ...c, fa: [...c.fa, ...(n ? [["Altre famiglie", n]] : []), ["Richieste sospette fermate, 24 ore", s.fermate]], accessiNo24h: s.accessiNo24h, bloccati24h: s.bloccati24h, scudo: s };
}
const oggi = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Rome" }).format(Date.now());
function copiaGruppo(adesso = false) { mkdirSync(COPIE_GRUPPO, { recursive: true }); const f = join(COPIE_GRUPPO, `gruppo-${oggi()}.sqlite`); if (adesso && existsSync(f)) unlinkSync(f); if (!existsSync(f)) dbg.exec(`VACUUM INTO '${f.replaceAll("'", "''")}'`); const l = readdirSync(COPIE_GRUPPO).filter((x) => /^gruppo-.*\.sqlite$/.test(x)).sort(); while (l.length > 14) unlinkSync(join(COPIE_GRUPPO, l.shift()!)); }
async function copia() { copiaGruppo(true); let ultima = null; for (const id of case_.keys()) { const r = await dentro(id, "copia", {}); if (!id) ultima = r?.copia || null; } if (!ultima) throw new Error("La copia non è riuscita"); return ultima; }
/** le copie di Dama Group e il cestino delle case eliminate: ogni sei ore, al massimo due settimane indietro */
function pulizie() { try { copiaGruppo(); if (existsSync(CESTINO)) for (const x of readdirSync(CESTINO)) if (Number(x.split("-").pop()) < Date.now() - 14 * GIORNO) rmSync(join(CESTINO, x), { recursive: true, force: true }); } catch (e: any) { console.error("pulizie", String(e?.message || e).slice(0, 160)); } }

/* ---- un processo per famiglia ---- */
type Casa = { porta: number; proc: any; chiusa: boolean; giri: number; pronta: Promise<boolean> };
const case_ = new Map<string, Casa>(); let spengo = false;
const portaLibera = () => { const s = Bun.serve({ port: 0, hostname: "127.0.0.1", fetch: () => new Response("") }), p = s.port!; s.stop(true); return p; };
function accendi(id: string, fam?: Fam): Casa {
  const vecchia = case_.get(id), c: Casa = { porta: portaLibera(), proc: null, chiusa: false, giri: vecchia?.giri || 0, pronta: Promise.resolve(false) };
  const e: Record<string, string | undefined> = { ...env, PORT: String(c.porta), INDIRIZZO_RETE: "127.0.0.1", INTERNO: SEGRETO, GRUPPO_DB: FILE_GRUPPO, VAPID_PUB: dati.vapid!.pub, VAPID_PRIV: dati.vapid!.priv };
  if (fam) { Object.assign(e, { FAMIGLIA: id, NOME_CASA: fam.nome, DATA_DIR: join(RADICE, "famiglie", id), CODICE_CASA_HASH: fam.codice, CHIAVE_CASA: env.CHIAVE_CASA ? sha(env.CHIAVE_CASA + ":" + id) : undefined }); delete e.GESTORE; delete e.STATUS_KEY; delete e.CENTRALE_KEY; mkdirSync(e.DATA_DIR!, { recursive: true }); }
  else e.GESTORE = "1"; delete e.GRUPPO_KEY;
  for (const k of Object.keys(e)) if (e[k] === undefined) delete e[k];
  const nato = Date.now(); c.proc = Bun.spawn([process.execPath, join(import.meta.dir, "casa.ts")], { cwd: import.meta.dir, env: e as any, stdin: "ignore", stdout: "inherit", stderr: "inherit" });
  c.proc.exited.then((cod: number) => { if (spengo || c.chiusa || case_.get(id) !== c) return; c.giri = Date.now() - nato > 60_000 ? 0 : c.giri + 1; console.error(`La casa «${fam?.nome || "principale"}» si è fermata (${cod}): riparte.`); setTimeout(() => { if (case_.get(id) === c && !spengo) accendi(id, fam); }, Math.min(30_000, 700 * 2 ** c.giri)); });
  c.pronta = (async () => { for (let i = 0; i < 120; i++) { if (c.proc.exitCode != null) return false; try { if ((await fetch(`http://127.0.0.1:${c.porta}/health`, { signal: AbortSignal.timeout(1500) })).ok) return true; } catch {} await Bun.sleep(150); } return false; })();
  case_.set(id, c); return c;
}
function spegni(id: string) { const c = case_.get(id); if (!c) return; c.chiusa = true; case_.delete(id); try { c.proc.kill("SIGTERM"); } catch {} }
accendi("");
for (const f of dati.famiglie) if (!f.ferma) accendi(f.id, f);

const json = (o: any, s = 200, h: any = {}) => new Response(JSON.stringify(o), { status: s, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff", ...h } });
async function manda(req: Request, id: string, via: string, ip: string): Promise<Response> {
  const c = case_.get(id); if (!c) return json({ errore: "Questa famiglia non è attiva." }, 404);
  if (!(await c.pronta)) { const d = case_.get(id); if (!d || d === c || !(await d.pronta)) return json({ errore: "La casa si sta accendendo: riprova tra qualche secondo." }, 503); return manda(req, id, via, ip); }
  const h = new Headers(req.headers); for (const k of ["host", "connection", "x-forwarded-for", "x-interno"]) h.delete(k); h.set("x-real-ip", ip); h.set("x-indirizzo", req.headers.get("host") || ""); // la casa impara da qui un dominio nuovo
  try {
    const r = await fetch(`http://127.0.0.1:${c.porta}${via}`, { method: req.method, headers: h, body: req.method === "GET" || req.method === "HEAD" ? undefined : req.body, redirect: "manual", signal: req.signal, decompress: false, timeout: false, duplex: "half" } as any);
    const o = new Headers(r.headers); o.delete("connection"); o.delete("transfer-encoding"); return new Response(r.body, { status: r.status, headers: o });
  } catch (e: any) { if (req.signal.aborted) return new Response(null, { status: 499 }); console.error("porta", via.split("?")[0], String(e?.message || e).slice(0, 120)); return json({ errore: "La casa non ha risposto: riprova tra poco." }, 502); }
}
const interno = async (id: string, via: string, cookie = "") => { const c = case_.get(id); if (!c || !(await c.pronta)) return null; return fetch(`http://127.0.0.1:${c.porta}${via}`, { headers: { cookie } }).then((r) => r.json()).catch(() => null) as any; };

/* ---- le altre famiglie: le crea chi gestisce la prima ---- */
const ALF = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789", codice = () => Array.from({ length: 8 }, () => ALF[randomInt(ALF.length)]).join("");
const origine = async () => { if (env.ORIGINE) return env.ORIGINE; const d = (await dentro("", "cartellino"))?.indirizzo || env.RAILWAY_PUBLIC_DOMAIN; return d ? `https://${d}` : `http://localhost:${PORTA}`; };
async function famiglie(req: Request): Promise<Response> {
  const io = (await interno("", "/api/inizio", req.headers.get("cookie") || ""))?.io; if (io?.ruolo !== "capo") return json({ errore: "Le altre famiglie le crea solo chi gestisce Dama Home." }, 403);
  const vista = async () => ({ max: MAX, famiglie: await Promise.all(dati.famiglie.map(async (f) => { const i = f.ferma ? null : await interno(f.id, "/api/inizio"); return { id: f.id, nome: i && !i.primo ? i.nome : f.nome, creata: f.creata, ferma: !!f.ferma, attesa: !!i?.primo, accesa: !!i }; })) });
  if (req.method === "GET") return json(await vista());
  if (req.method !== "POST" || req.headers.get("x-dama") !== "1") return json({ errore: "Richiesta non valida." }, 403);
  const b: any = await req.json().catch(() => ({})), f = dati.famiglie.find((x) => x.id === b.id), k = codice(), base = await origine(), link = (id: string) => ({ codice: k.slice(0, 4) + "-" + k.slice(4), link: `${base}/f/${id}/#invito/${k}` });
  if (b.azione === "crea") {
    const nome = String(b.nome || "").trim().slice(0, 40); if (nome.length < 2) return json({ errore: "Scrivi il nome della famiglia." }, 400); if (dati.famiglie.length >= MAX) return json({ errore: `Puoi creare al massimo ${MAX} famiglie.` }, 409);
    const n: Fam = { id: Array.from({ length: 6 }, () => "abcdefghjkmnpqrstuvwxyz23456789"[randomInt(31)]).join(""), nome, creata: Date.now(), codice: sha(k) }; dati.famiglie.push(n); salva(); if (!(await accendi(n.id, n).pronta)) return json({ errore: "La nuova famiglia non è partita: riprova." }, 503); return json({ ...(await vista()), nuova: { id: n.id, nome, ...link(n.id) } });
  }
  if (!f) return json({ errore: "Famiglia non trovata." }, 404);
  if (b.azione === "codice") { if (!(await interno(f.id, "/api/inizio"))?.primo) return json({ errore: "Questa famiglia ha già il suo capofamiglia: gli inviti li fa lui." }, 409); f.codice = sha(k); salva(); spegni(f.id); await accendi(f.id, f).pronta; return json({ ...(await vista()), nuova: { id: f.id, nome: f.nome, ...link(f.id) } }); }
  if (b.azione === "ferma") { f.ferma = true; salva(); spegni(f.id); return json(await vista()); }
  if (b.azione === "riapri") { delete f.ferma; salva(); await accendi(f.id, f).pronta; return json(await vista()); }
  return json({ errore: "Azione non prevista." }, 400);
}
const biscotto = (v: string, eta: number) => `casa=${v}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${eta}${SU_RAILWAY ? "; Secure" : ""}`;

/* ---- una persona elimina il suo account: la casa cancella i suoi dati; se era l'ultima di casa, va nel cestino la casa intera ---- */
async function elimina(req: Request, id: string, ip: string): Promise<Response> {
  const io = (await interno(id, "/api/inizio", req.headers.get("cookie") || ""))?.io, r = await manda(req, id, "/api/elimina", ip); if (r.status !== 200 || !io) return r;
  const j: any = await r.clone().json().catch(() => ({})), via = [io.id]; if (j.casa) { try { via.push(...(archivio(id)?.query("SELECT id FROM utenti").all() as any[]).map((x) => x.id)); } catch {} await buttaCasa(id); }
  for (const uid of new Set(via)) G.dimentica(uid); return r;
}
async function buttaCasa(id: string) {
  const c = case_.get(id); spegni(id); if (c) await Promise.race([c.proc.exited, Bun.sleep(5000)]); chiudiArchivio(id); mkdirSync(CESTINO, { recursive: true });
  const qui = id ? cartella(id) : join(RADICE, "dama-home"); if (existsSync(qui)) renameSync(qui, join(CESTINO, `${id || "casa"}-${Date.now()}`));
  if (id) { dati.famiglie = dati.famiglie.filter((f) => f.id !== id); salva(); } else await accendi("").pronta; console.log(`Una casa è stata eliminata da chi ci abitava (${id || "principale"}): resta nel cestino due settimane.`);
}

/** Dama Group: qui serve sapere chi è entrato, e lo dice la sua casa */
async function diGruppo(req: Request, p: string, id: string, ip: string) {
  let chi = null; if (p.startsWith("/api/gruppo/")) { const i = await interno(id, "/api/inizio", req.headers.get("cookie") || ""); if (!i) return json({ errore: "La casa si sta accendendo: riprova tra qualche secondo." }, 503); chi = i.io && { uid: i.io.id, nome: i.io.nome }; }
  return G.bun(req, { chi, ip, sec: SIC });
}
Bun.serve({
  port: PORTA, hostname: "0.0.0.0", idleTimeout: 255, maxRequestBodySize: 10_000_000,
  fetch: SCUDO.bun(async (req: Request, srv: any) => {
    const u = new URL(req.url), m = /^\/f\/([a-z0-9]{4,10})(\/.*)?$/.exec(u.pathname), p = m ? m[2] || "/" : u.pathname, id = famDi(u.pathname, req.headers.get("cookie") || ""), ip = indirizzo((n: string) => req.headers.get(n), srv.requestIP(req)?.address);
    if (m && id && !case_.has(id)) return new Response("Questa famiglia non esiste più.", { status: 404, headers: { "Content-Type": "text/plain; charset=utf-8" } });
    if (m && p === "/") return new Response(null, { status: 302, headers: { Location: "/", "Set-Cookie": biscotto(id, id ? 31536000 : 0), "Cache-Control": "no-store" } });
    if (p.startsWith("/interno/")) return json({ errore: "Non trovato" }, 404);
    if (!m && G.mia(p)) { const r = await diGruppo(req, p, id, ip); if (r) return r; }
    if (p === "/api/elimina" && req.method === "POST") return elimina(req, id, ip);
    if (!m && p === "/api/famiglie") return famiglie(req);
    if (/^\/(health|version\.json|api\/centrale|api\/resoconto)$/.test(p) && !m) { // questi parlano sempre della prima casa
      const r = await manda(req, "", p + u.search, ip); if (p !== "/api/centrale" || req.method !== "GET" || r.status !== 200) return r;
      const c = SCUDO.conto(), j: any = await r.json(); return json({ ...j, ...(j.fa ? { fa: [...j.fa, ["Richieste sospette fermate, 24 ore", c.fermate]] } : {}), accessiNo24h: c.accessiNo24h, bloccati24h: c.bloccati24h, scudo: c });
    }
    return manda(req, id, p + u.search, ip);
  }),
});
pulizie(); setInterval(pulizie, 6 * 3600_000);
async function ferma(codice: number) { if (spengo) return; spengo = true; for (const c of case_.values()) try { c.proc.kill("SIGTERM"); } catch {} await Promise.race([Promise.all([...case_.values()].map((c) => c.proc.exited)), Bun.sleep(4000)]); try { dbg.exec("PRAGMA wal_checkpoint(TRUNCATE)"); dbg.close(); } catch {} process.exit(codice); }
for (const s of ["SIGTERM", "SIGINT"] as const) process.on(s, () => ferma(0));
console.log(`Dama Home · porta :${PORTA} · famiglie ${dati.famiglie.length + 1}`);
