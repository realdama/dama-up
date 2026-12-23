// Dama Home · porta d'ingresso. Ogni famiglia ha il suo server (casa.ts) e il suo archivio, separati dagli altri: qui si smista e basta.
import { Database } from "bun:sqlite";
import { createHash, randomInt } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import * as webpush from "web-push";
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

/* ---- un processo per famiglia ---- */
type Casa = { porta: number; proc: any; chiusa: boolean; giri: number; pronta: Promise<boolean> };
const case_ = new Map<string, Casa>(); let spengo = false;
const portaLibera = () => { const s = Bun.serve({ port: 0, hostname: "127.0.0.1", fetch: () => new Response("") }), p = s.port!; s.stop(true); return p; };
function accendi(id: string, fam?: Fam): Casa {
  const vecchia = case_.get(id), c: Casa = { porta: portaLibera(), proc: null, chiusa: false, giri: vecchia?.giri || 0, pronta: Promise.resolve(false) };
  const e: Record<string, string | undefined> = { ...env, PORT: String(c.porta), INDIRIZZO_RETE: "127.0.0.1", VAPID_PUB: dati.vapid!.pub, VAPID_PRIV: dati.vapid!.priv };
  if (fam) { Object.assign(e, { FAMIGLIA: id, NOME_CASA: fam.nome, DATA_DIR: join(RADICE, "famiglie", id), CODICE_CASA_HASH: fam.codice, CHIAVE_CASA: env.CHIAVE_CASA ? sha(env.CHIAVE_CASA + ":" + id) : undefined }); delete e.GESTORE; delete e.STATUS_KEY; delete e.CENTRALE_KEY; mkdirSync(e.DATA_DIR!, { recursive: true }); }
  else e.GESTORE = "1";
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
async function manda(req: Request, id: string, via: string): Promise<Response> {
  const c = case_.get(id); if (!c) return json({ errore: "Questa famiglia non è attiva." }, 404);
  if (!(await c.pronta)) { const d = case_.get(id); if (!d || d === c || !(await d.pronta)) return json({ errore: "La casa si sta accendendo: riprova tra qualche secondo." }, 503); return manda(req, id, via); }
  const h = new Headers(req.headers); h.delete("host"); h.delete("connection");
  try {
    const r = await fetch(`http://127.0.0.1:${c.porta}${via}`, { method: req.method, headers: h, body: req.method === "GET" || req.method === "HEAD" ? undefined : req.body, redirect: "manual", signal: req.signal, decompress: false, timeout: false, duplex: "half" } as any);
    const o = new Headers(r.headers); o.delete("connection"); o.delete("transfer-encoding"); return new Response(r.body, { status: r.status, headers: o });
  } catch (e: any) { if (req.signal.aborted) return new Response(null, { status: 499 }); console.error("porta", via.split("?")[0], String(e?.message || e).slice(0, 120)); return json({ errore: "La casa non ha risposto: riprova tra poco." }, 502); }
}
const interno = async (id: string, via: string, cookie = "") => { const c = case_.get(id); if (!c || !(await c.pronta)) return null; return fetch(`http://127.0.0.1:${c.porta}${via}`, { headers: { cookie } }).then((r) => r.json()).catch(() => null) as any; };

/* ---- le altre famiglie: le crea chi gestisce la prima ---- */
const ALF = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789", codice = () => Array.from({ length: 8 }, () => ALF[randomInt(ALF.length)]).join("");
const origine = () => env.ORIGINE || (env.RAILWAY_PUBLIC_DOMAIN ? `https://${env.RAILWAY_PUBLIC_DOMAIN}` : `http://localhost:${PORTA}`);
async function famiglie(req: Request): Promise<Response> {
  const io = (await interno("", "/api/inizio", req.headers.get("cookie") || ""))?.io; if (io?.ruolo !== "capo") return json({ errore: "Le altre famiglie le crea solo chi gestisce Dama Home." }, 403);
  const vista = async () => ({ max: MAX, famiglie: await Promise.all(dati.famiglie.map(async (f) => { const i = f.ferma ? null : await interno(f.id, "/api/inizio"); return { id: f.id, nome: i && !i.primo ? i.nome : f.nome, creata: f.creata, ferma: !!f.ferma, attesa: !!i?.primo, accesa: !!i }; })) });
  if (req.method === "GET") return json(await vista());
  if (req.method !== "POST" || req.headers.get("x-dama") !== "1") return json({ errore: "Richiesta non valida." }, 403);
  const b: any = await req.json().catch(() => ({})), f = dati.famiglie.find((x) => x.id === b.id), k = codice(), link = (id: string) => ({ codice: k.slice(0, 4) + "-" + k.slice(4), link: `${origine()}/f/${id}/#invito/${k}` });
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
Bun.serve({
  port: PORTA, hostname: "0.0.0.0", idleTimeout: 255, maxRequestBodySize: 10_000_000,
  async fetch(req) {
    const u = new URL(req.url), m = /^\/f\/([a-z0-9]{4,10})(\/.*)?$/.exec(u.pathname);
    if (m) {
      const id = m[1], casa = id === "casa"; if (!casa && !case_.has(id)) return new Response("Questa famiglia non esiste più.", { status: 404, headers: { "Content-Type": "text/plain; charset=utf-8" } });
      if (!m[2] || m[2] === "/") return new Response(null, { status: 302, headers: { Location: "/", "Set-Cookie": biscotto(casa ? "" : id, casa ? 0 : 31536000), "Cache-Control": "no-store" } });
      return manda(req, casa ? "" : id, m[2] + u.search);
    }
    if (u.pathname === "/api/famiglie") return famiglie(req);
    const id = /(?:^|;\s*)casa=([a-z0-9]{4,10})/.exec(req.headers.get("cookie") || "")?.[1] || "";
    const fuori = /^\/(health|version\.json|api\/centrale|api\/resoconto)$/.test(u.pathname); // questi parlano sempre della prima casa
    return manda(req, !fuori && case_.has(id) ? id : "", u.pathname + u.search);
  },
});
for (const s of ["SIGTERM", "SIGINT"] as const) process.on(s, async () => { spengo = true; for (const c of case_.values()) try { c.proc.kill("SIGTERM"); } catch {} await Promise.race([Promise.all([...case_.values()].map((c) => c.proc.exited)), Bun.sleep(4000)]); process.exit(0); });
console.log(`Dama Home · porta :${PORTA} · famiglie ${dati.famiglie.length + 1}`);
