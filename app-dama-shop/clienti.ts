/* Chi compra: la tessera senza password, legata a un telefono, e il profilo con email e password, uguale su tutti i suoi telefoni.
   Quando nasce un profilo la tessera di quel telefono diventa la sua: cuori, preferiti e ordini restano.
   Un ordine entra in un profilo solo se è stato fatto da lì o dalla tessera unita: mai perché qualcuno ha scritto la stessa email. */
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { id, no, riga } from "./base.ts";
import type { Marca } from "./marche.ts";

const MIN = 60_000, ORA = 60 * MIN, GIORNO = 24 * ORA, SESSIONE = 180 * GIORNO, PROFILO_FERMO = 3 * 365 * GIORNO;
const sha = (s: string) => createHash("sha256").update(s).digest("hex"), pulito = (x: unknown) => String(x ?? "").toUpperCase().replace(/[^A-Z0-9]/g, "");
const uguali = (a: string, b: string) => { const x = Buffer.from(a, "hex"), y = Buffer.from(b, "hex"); return x.length > 0 && x.length === y.length && timingSafeEqual(x, y); };
/* i valori consigliati da OWASP per argon2id: pesa abbastanza per chi prova milioni di password, poco per un server piccolo */
const FORTE = { algorithm: "argon2id", memoryCost: 19456, timeCost: 2 } as const;
const COMUNI = new Set("password password1 password12 password123 passw0rd 12345678 123456789 1234567890 0123456789 11111111 00000000 87654321 99999999 12341234 qwertyui qwerty12 qwerty123 qwertyuiop abcd1234 abc12345 1q2w3e4r iloveyou iloveyou1 ilovebags ilovebags1 ilovebags22 borsetta ciaociao ciaociao1 ciao1234 amoremio amoremio1 tiamotanto principessa stellina juventus juventus1 forzanapoli forzainter forzamilan forzaroma napoli1926 benvenuto francesco alessandro giuseppe francesca damagroup damessence damashop superman spiderman".split(" "));
function debole(p: string, email: string, nome: string) {
  if (p.length < 8) return "La password deve avere almeno 8 caratteri"; if (p.length > 200) return "La password è troppo lunga";
  const s = p.toLowerCase().replace(/\s+/g, ""), n = nome.toLowerCase().replace(/\s+/g, ""); return COMUNI.has(s) || new Set(s).size < 4 || s === email || s === email.split("@")[0] || (n && s.replace(/\d+$/, "") === n) ? "Questa password si indovina subito: scegline un’altra" : "";
}
const telefonoDi = (req: Request) => { const u = req.headers.get("user-agent") || ""; return /iPhone/.test(u) ? "iPhone" : /iPad/.test(u) ? "iPad" : /Android/.test(u) ? (/Mobile/.test(u) ? "Telefono Android" : "Tablet Android") : /Macintosh/.test(u) ? "Mac" : /Windows/.test(u) ? "Computer Windows" : "Altro apparecchio"; };

export function clienti(B: any, M: Marca, o: { imp: () => any; stati: Record<string, string>; prodotto: (k: string) => any; manda: (a: string, oggetto: string, testo: string) => Promise<boolean>; posta: boolean; emailOk: (x: unknown) => string; usaEGetta: RegExp; codice: (n: number) => string; anomalia: (t: string, d: string, l?: string) => void }) {
  const { db, uno, tutti, fai, json, corpo } = B;
  for (const q of [
    "clienti(id TEXT PRIMARY KEY, h TEXT NOT NULL UNIQUE, tessera TEXT NOT NULL UNIQUE, nome TEXT NOT NULL DEFAULT '', email TEXT NOT NULL DEFAULT '', punti INTEGER NOT NULL DEFAULT 0, dati TEXT NOT NULL DEFAULT '{}', creato INTEGER NOT NULL, visto INTEGER NOT NULL)",
    "punti(id INTEGER PRIMARY KEY AUTOINCREMENT, cid TEXT NOT NULL, quando INTEGER NOT NULL, n INTEGER NOT NULL, perche TEXT NOT NULL)",
    "cli_sessioni(h TEXT PRIMARY KEY, cid TEXT NOT NULL, nome TEXT NOT NULL DEFAULT '', creata INTEGER NOT NULL, vista INTEGER NOT NULL, altra TEXT NOT NULL DEFAULT '')",
    "cli_foto(cid TEXT PRIMARY KEY, dati BLOB NOT NULL, quando INTEGER NOT NULL)",
    "cli_codici(cid TEXT PRIMARY KEY, h TEXT NOT NULL, scade INTEGER NOT NULL, prove INTEGER NOT NULL DEFAULT 0)",
  ]) db.exec("CREATE TABLE IF NOT EXISTS " + q);
  const colonne = new Set(tutti("PRAGMA table_info(clienti)").map((x: any) => x.name));
  for (const [n, t] of [["accesso", "TEXT NOT NULL DEFAULT ''"], ["pass", "TEXT NOT NULL DEFAULT ''"], ["recupero", "TEXT NOT NULL DEFAULT ''"], ["provvisoria", "INTEGER NOT NULL DEFAULT 0"], ["profilo", "INTEGER NOT NULL DEFAULT 0"]]) if (!colonne.has(n)) db.exec(`ALTER TABLE clienti ADD COLUMN ${n} ${t}`);
  db.exec("CREATE INDEX IF NOT EXISTS punti_c ON punti(cid)"); db.exec("CREATE UNIQUE INDEX IF NOT EXISTS clienti_accesso ON clienti(accesso) WHERE accesso<>''"); db.exec("CREATE INDEX IF NOT EXISTS cli_sess_c ON cli_sessioni(cid)");

  const STILI = new Set(M.quiz.domande.flatMap((d) => d.r.map((r) => r[1]))), FIGURE = M.prodotti.filter((x) => !x.sembraCibo);
  const datiCl = (c: any) => JSON.parse(c.dati || "{}"), di = (cid: string) => uno("SELECT * FROM clienti WHERE id=?", cid), nOrdini = (cid: string) => uno("SELECT COUNT(*) AS n FROM ordini WHERE cid=?", cid).n as number;

  /* ---------------- chi è: dal biscotto del telefono ---------------- */
  const cookieDi = (req: Request) => (req.headers.get("cookie") || "").match(/(?:^|;\s*)cli=([a-f0-9]{48})/)?.[1] || "";
  const biscotto = (t: string) => `cli=${t}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${400 * 86400}`, NIENTE = "cli=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0";
  function cliente(req: Request) {
    const t = cookieDi(req); if (!t) return null; const h = sha(t), ora = Date.now(), s = uno("SELECT * FROM cli_sessioni WHERE h=?", h);
    if (s) { if (s.vista < ora - SESSIONE) { fai("DELETE FROM cli_sessioni WHERE h=?", h); return null; } const c = di(s.cid); if (!c) return null; if (s.vista < ora - ORA) { fai("UPDATE cli_sessioni SET vista=? WHERE h=?", ora, h); fai("UPDATE clienti SET visto=? WHERE id=?", ora, c.id); } c.sessione = s; return c; }
    const c = uno("SELECT * FROM clienti WHERE h=? AND accesso=''", h); if (c && c.visto < ora - ORA) fai("UPDATE clienti SET visto=? WHERE id=?", ora, c.id); return c;
  }
  function nuovoCliente() { const t = randomBytes(24).toString("hex"), c = id(8); fai("INSERT INTO clienti(id,h,tessera,creato,visto) VALUES(?,?,?,?,?)", c, sha(t), o.codice(8), Date.now(), Date.now()); return { c: di(c), t }; }
  const conCliente = (req: Request) => { const c = cliente(req); return c ? { c, h: {} as Record<string, string> } : (() => { const n = nuovoCliente(); return { c: n.c, h: { "Set-Cookie": biscotto(n.t) } as Record<string, string> }; })(); };
  const punti = (cid: string, n: number, perche: string) => { if (!cid || !n) return; fai("UPDATE clienti SET punti=MAX(0,punti+?) WHERE id=?", n, cid); fai("INSERT INTO punti(cid,quando,n,perche) VALUES(?,?,?,?)", cid, Date.now(), n, riga(perche, 80)); };
  const volto = (c: any, d: any) => { const f = uno("SELECT quando FROM cli_foto WHERE cid=?", c.id), p = FIGURE.find((x) => x.k === d.figura) || FIGURE[0]; return { img: f ? `/api/profilo/foto?v=${f.quando}` : `/m/${M.k}/p/${p.k}.webp`, tono: p.tono, foto: !!f, figura: p.k }; };
  function vistaCl(c: any) {
    const d = datiCl(c), i = o.imp(), a = c.sessione?.altra ? di(c.sessione.altra) : null;
    return { tessera: c.tessera, nome: c.nome, punti: c.punti, soglia: i.pedine.soglia, valore: i.pedine.valore, attive: i.pedine.attive, preferiti: d.preferiti || [], indirizzo: d.indirizzo || (c.accesso ? { email: c.accesso, telefono: d.telefono || "" } : null), avvisi: !!uno("SELECT 1 AS x FROM push WHERE uid=?", "c:" + c.id), nuovi: uno("SELECT COUNT(*) AS n FROM avvisi WHERE uid=? AND letto=0", "c:" + c.id).n,
      ordini: tutti("SELECT numero, t, quando, stato, totale FROM ordini WHERE cid=? ORDER BY quando DESC LIMIT 30", c.id).map((r: any) => ({ ...r, stato: o.stati[r.stato] })), mosse: tutti("SELECT quando, n, perche FROM punti WHERE cid=? ORDER BY id DESC LIMIT 20", c.id),
      profilo: c.accesso ? { email: c.accesso, dal: c.profilo, volto: volto(c, d), stile: d.stile || [], telefono: d.telefono || "", novita: !!d.novita, lista: d.lista || "", provvisoria: !!c.provvisoria, altra: a && !a.accesso ? { punti: a.punti, ordini: nOrdini(a.id) } : null } : null };
  }

  /* ---------------- prove e conti lunghi ---------------- */
  const prove = new Map<string, number[]>(), troppo = (k: string, max: number, ms: number) => { const t = Date.now(), l = (prove.get(k) || []).filter((x) => x > t - ms); l.push(t); prove.set(k, l.slice(-200)); if (prove.size > 8000) for (const x of [...prove.keys()].slice(0, 2000)) prove.delete(x); return l.length > max; };
  /* la password si controlla con un conto lungo apposta: due alla volta, così il server piccolo non si ferma */
  let fa = 0; const fila: (() => void)[] = []; async function calma<T>(f: () => Promise<T>): Promise<T> { if (fila.length > 40) no(503, "C’è tanta gente insieme: riprova tra un momento"); if (fa >= 2) await new Promise<void>((v) => { fila.push(v); }); fa++; try { return await f(); } finally { fa--; fila.shift()?.(); } }
  const FINTO = Bun.password.hashSync("finta-per-rispondere-sempre-nello-stesso-tempo", FORTE), chiudi = (p: string) => calma(() => Bun.password.hash(p, FORTE)), giusta = (p: unknown, c: any) => calma(() => Bun.password.verify(String(p ?? "").slice(0, 200) || " ", c?.pass || FINTO)).then((x) => x && !!c?.pass);
  const codiceNuovo = () => { const k = o.codice(12); return { k, scritto: k.match(/.{4}/g)!.join("-") }; };
  function apriSessione(cid: string, req: Request, altra = "") { const t = randomBytes(24).toString("hex"), ora = Date.now(); fai("INSERT INTO cli_sessioni(h,cid,nome,creata,vista,altra) VALUES(?,?,?,?,?,?)", sha(t), cid, telefonoDi(req), ora, ora, altra); for (const v of tutti("SELECT h FROM cli_sessioni WHERE cid=? ORDER BY vista DESC, creata DESC LIMIT -1 OFFSET 12", cid)) fai("DELETE FROM cli_sessioni WHERE h=?", v.h); return t; }

  /** due tessere diventano una: cuori, ordini, preferiti e avvisi passano alla seconda */
  function unisci(da: any, aId: string) {
    db.transaction(() => {
      const a = di(aId), d = datiCl(a), v = datiCl(da); d.preferiti = [...new Set([...(d.preferiti || []), ...(v.preferiti || [])])].slice(-60); if (!d.indirizzo && v.indirizzo) d.indirizzo = v.indirizzo;
      fai("UPDATE clienti SET punti=punti+?, dati=? WHERE id=?", da.punti, JSON.stringify(d), aId); for (const t of ["punti", "ordini"]) fai(`UPDATE ${t} SET cid=? WHERE cid=?`, aId, da.id); for (const t of ["push", "avvisi"]) fai(`UPDATE ${t} SET uid=? WHERE uid=?`, "c:" + aId, "c:" + da.id);
      fai("UPDATE cli_sessioni SET altra='' WHERE altra=?", da.id); fai("DELETE FROM clienti WHERE id=?", da.id);
    })();
  }
  /** la tessera rimasta su questo telefono: se è vuota si unisce da sola, se ha cuori o ordini lo decide chi entra (il telefono può essere di un altro) */
  function accogli(req: Request, c: any) { const p = cliente(req); if (!p) return ""; if (p.accesso) { if (p.sessione) fai("DELETE FROM cli_sessioni WHERE h=?", p.sessione.h); return ""; } if (!p.punti && !nOrdini(p.id)) { unisci(p, c.id); return ""; } return p.id as string; }
  /** via tutto quello che riguarda questa persona. Gli ordini restano per la legge sui documenti fiscali, senza più il legame */
  function cancella(c: any) {
    db.transaction(() => { fai("DELETE FROM clienti WHERE id=?", c.id); for (const t of ["punti", "cli_sessioni", "cli_foto", "cli_codici"]) fai(`DELETE FROM ${t} WHERE cid=?`, c.id); for (const t of ["push", "avvisi"]) fai(`DELETE FROM ${t} WHERE uid=?`, "c:" + c.id); fai("DELETE FROM avvisami WHERE email<>'' AND email IN (?,?)", c.email, c.accesso); fai("UPDATE ordini SET cid='' WHERE cid=?", c.id); })();
  }
  const tesseraDi = (b: any) => { const ts = pulito(riga(b.tessera, 24)), em = o.emailOk(b.email); return ts.length === 8 && em ? uno("SELECT * FROM clienti WHERE tessera=? AND (email=? OR accesso=?)", ts, em, em) : null; };
  const provaTessera = (ip: string) => { if (troppo("rec:" + ip, 6, ORA)) { o.anomalia("tessere-provate", "Troppi tentativi di recuperare una tessera"); no(429, "Troppi tentativi: riprova tra un’ora"); } };

  /* ---------------- le vie ---------------- */
  async function vie(req: Request, via: string, ip: string, mio: () => void): Promise<Response | null> {
    const m = req.method, scrive = m === "POST";
    if (via === "/api/cliente" && m === "GET") { const c = cliente(req); return json({ cliente: c ? vistaCl(c) : null, push: JSON.parse(B.conf("vapid")).publicKey, posta: o.posta }); }
    if (via === "/api/cliente" && scrive) {
      mio(); const b = await corpo(req, 6000);
      if (b.azione === "recupera") { provaTessera(ip); const c = tesseraDi(b) || no(404, "Tessera o email non corrispondono"); if (c.accesso) no(409, "Questa tessera ha un profilo: entra con email e password"); const t = randomBytes(24).toString("hex"); fai("UPDATE clienti SET h=?, visto=? WHERE id=?", sha(t), Date.now(), c.id); return json({ cliente: vistaCl(di(c.id)) }, 200, { "Set-Cookie": biscotto(t) }); }
      if (b.azione === "elimina") { const c = cliente(req); if (c?.accesso) no(403, "Per eliminare il profilo serve la password"); if (c) cancella(c); return json({ ok: true, cliente: null }, 200, { "Set-Cookie": NIENTE }); }
      if (troppo("cli:" + ip, 60, ORA)) no(429, "Riprova più tardi"); const { c, h } = conCliente(req), d = datiCl(c);
      if (b.azione === "preferito") { const k = String(b.k || ""); if (!o.prodotto(k)) no(400, "Prodotto sconosciuto"); const l = new Set<string>(d.preferiti || []); b.si ? l.add(k) : l.delete(k); d.preferiti = [...l].slice(-60); }
      else if (b.azione === "nome") fai("UPDATE clienti SET nome=? WHERE id=?", riga(b.nome, 24) || (c.accesso ? c.nome : ""), c.id);
      else if (b.azione === "avvisi") { const s = b.iscrizione; if (!s?.endpoint || !/^https:\/\//.test(s.endpoint) || JSON.stringify(s).length > 2000) no(400, "Avvisi non attivati"); fai("INSERT INTO push(endpoint,uid,dati,creato) VALUES(?,?,?,?) ON CONFLICT(endpoint) DO UPDATE SET uid=excluded.uid, dati=excluded.dati", s.endpoint, "c:" + c.id, JSON.stringify(s), Date.now()); }
      else if (b.azione === "avvisi-via") fai("DELETE FROM push WHERE uid=?", "c:" + c.id); else if (b.azione !== "tessera") no(400, "Azione sconosciuta");
      fai("UPDATE clienti SET dati=? WHERE id=?", JSON.stringify(d), c.id); return json({ cliente: vistaCl({ ...di(c.id), sessione: c.sessione }) }, 200, h);
    }
    if (!/^\/api\/profilo(\/|$)/.test(via)) return null;
    const q = via.slice(13), io = (): any => { const c = cliente(req); return c?.accesso ? c : no(401, "Entra nel tuo profilo"); }, risposta = (c: any, altro = {}, h = {}) => json({ cliente: vistaCl({ ...di(c.id), sessione: c.sessione && uno("SELECT * FROM cli_sessioni WHERE h=?", c.sessione.h) }), ...altro }, 200, h);
    if (m === "GET" && q === "") { const c = cliente(req) || no(401, "Entra nel tuo profilo"), notizie = tutti("SELECT titolo, testo, link, quando, letto FROM avvisi WHERE uid=? ORDER BY quando DESC LIMIT 12", "c:" + c.id); fai("UPDATE avvisi SET letto=1 WHERE uid=?", "c:" + c.id); return json({ notizie, telefoni: c.accesso ? tutti("SELECT h, nome, creata, vista FROM cli_sessioni WHERE cid=? ORDER BY vista DESC", c.id).map((s: any) => ({ id: s.h.slice(0, 12), nome: s.nome, creata: s.creata, vista: s.vista, questo: s.h === c.sessione?.h })) : [] }); }
    if (m === "GET" && q === "foto") { const c = io(), f = uno("SELECT dati FROM cli_foto WHERE cid=?", c.id); return f ? new Response(f.dati, { headers: { ...B.SICURE, "Content-Type": "image/jpeg", "Cache-Control": "private, max-age=3600" } }) : json({ errore: "Non trovata" }, 404); } // l'indirizzo cambia a ogni foto nuova
    if (m === "GET" && q === "dati") {
      const c = cliente(req) || no(401, "Entra nel tuo profilo"), d = datiCl(c), g = (t: number) => (t ? new Date(t).toISOString() : "");
      const tutto = { negozio: M.nome, esportato: g(Date.now()), profilo: { nome: c.nome, email: c.accesso || c.email, tessera: c.tessera, [M.pedine.nome]: c.punti, creato: g(c.creato), ultimaVisita: g(c.visto), telefono: d.telefono || "", indirizzo: d.indirizzo || null, stile: d.stile || [], novita: d.novita ? { dal: g(d.novita) } : null, preferiti: (d.preferiti || []).map((k: string) => o.prodotto(k)?.nome || k), foto: !!uno("SELECT 1 AS x FROM cli_foto WHERE cid=?", c.id) }, ordini: tutti("SELECT numero, quando, stato, totale, cliente, conto FROM ordini WHERE cid=? ORDER BY quando", c.id).map((r: any) => ({ numero: r.numero, quando: g(r.quando), stato: o.stati[r.stato], totale: r.totale / 100, consegna: JSON.parse(r.cliente), prodotti: JSON.parse(r.conto).righe.map((x: any) => `${x.n} ${x.nome}`) })), movimenti: tutti("SELECT quando, n, perche FROM punti WHERE cid=? ORDER BY id", c.id).map((r: any) => ({ ...r, quando: g(r.quando) })), avvisi: tutti("SELECT titolo, testo, quando FROM avvisi WHERE uid=? ORDER BY quando", "c:" + c.id).map((r: any) => ({ ...r, quando: g(r.quando) })), telefoni: tutti("SELECT nome, creata, vista FROM cli_sessioni WHERE cid=?", c.id).map((r: any) => ({ nome: r.nome, creata: g(r.creata), vista: g(r.vista) })) };
      return new Response(JSON.stringify(tutto, null, 2), { headers: { ...B.SICURE, "Content-Type": "application/json; charset=utf-8", "Content-Disposition": `attachment; filename="i-miei-dati-${M.k}.json"`, "Cache-Control": "no-store" } });
    }
    if (!scrive) return json({ errore: "Non trovato" }, 404); mio();
    if (q === "foto") { const c = io(); if (troppo("foto:" + c.id, 20, ORA)) no(429, "Riprova più tardi"); const d = new Uint8Array(await req.arrayBuffer()); if (d.length > 400_000) no(413, "La foto è troppo grande"); if (!(d[0] === 0xff && d[1] === 0xd8 && d[2] === 0xff && d.length > 200)) no(400, "Serve una foto JPEG"); fai("INSERT INTO cli_foto(cid,dati,quando) VALUES(?,?,?) ON CONFLICT(cid) DO UPDATE SET dati=excluded.dati, quando=excluded.quando", c.id, d, Date.now()); return risposta(c); }
    const b = await corpo(req, 8000);
    if (q === "crea") {
      if (b.sito) return json({ ok: true }); if (cliente(req)?.accesso) no(409, "Sei già nel tuo profilo"); if (troppo("crea:" + ip, 60, ORA)) no(429, "Troppi tentativi: riprova tra un’ora");
      const nome = riga(b.nome, 24), em = o.emailOk(b.email), p = String(b.password ?? ""); if (nome.length < 2) no(400, "Scrivi come ti chiami"); if (!em) no(400, "Controlla l’email"); if (o.usaEGetta.test(em)) no(400, "Serve un’email vera: è quella con cui rientri"); const male = debole(p, em, nome); if (male) no(400, male);
      const occupata = () => no(409, "Questa email ha già un profilo: entra con la tua password"); if (uno("SELECT 1 AS x FROM clienti WHERE accesso=?", em)) occupata(); if (troppo("creati:" + ip, 30, ORA)) { o.anomalia("profili-a-raffica", "Più di 30 profili in un’ora dallo stesso indirizzo"); no(429, "Da qui sono nati tanti profili: riprova più tardi"); }
      const pass = await chiudi(p), { k, scritto } = codiceNuovo(), c = conCliente(req).c, d = datiCl(c); if (FIGURE.some((x) => x.k === b.figura)) d.figura = b.figura; if (b.novita === true) d.novita = Date.now();
      try { fai("UPDATE clienti SET h=?, nome=?, email=?, accesso=?, pass=?, recupero=?, provvisoria=0, profilo=?, visto=?, dati=? WHERE id=?", "p:" + randomBytes(24).toString("hex"), nome, em, em, pass, sha(k), Date.now(), Date.now(), JSON.stringify(d), c.id); } catch (e: any) { if (/UNIQUE/.test(String(e?.message))) occupata(); throw e; }
      const t = apriSessione(c.id, req); return json({ cliente: vistaCl(di(c.id)), codice: scritto }, 200, { "Set-Cookie": biscotto(t) });
    }
    if (q === "entra") {
      const em = o.emailOk(b.email), ch = sha(em).slice(0, 16), qui = `ent:${ip}:${ch}`; if (!em) no(400, "Controlla l’email");
      if (troppo("ent:" + ip, 80, 15 * MIN) || troppo(qui, 8, 15 * MIN)) no(429, "Troppe prove: aspetta un quarto d’ora oppure usa il codice di scorta"); if (troppo("ent:" + ch, 40, ORA)) { o.anomalia("password-provate", "Più di 40 prove in un’ora sullo stesso profilo"); no(429, "Troppe prove su questo profilo: riprova tra un’ora oppure usa il codice di scorta"); }
      const c = uno("SELECT * FROM clienti WHERE accesso=?", em); if (!(await giusta(b.password, c))) no(401, "Email o password sbagliata"); if (c.provvisoria && c.provvisoria < Date.now()) no(401, "La password provvisoria è scaduta: chiedine un’altra in negozio");
      prove.delete(qui); prove.delete("ent:" + ch); const altra = accogli(req, c), t = apriSessione(c.id, req, altra); fai("UPDATE clienti SET visto=? WHERE id=?", Date.now(), c.id); return json({ cliente: vistaCl({ ...di(c.id), sessione: { altra } }) }, 200, { "Set-Cookie": biscotto(t) });
    }
    if (q === "recupera") { // il codice per email parte solo se il negozio ha un servizio di posta; la risposta è sempre la stessa, che il profilo ci sia o no
      if (!o.posta) return json({ posta: false }); const em = o.emailOk(b.email) || no(400, "Controlla l’email"); if (troppo("posta:" + ip, 8, ORA) || troppo("posta:" + sha(em), 3, ORA)) no(429, "Te l’abbiamo già mandato: guarda anche nella posta indesiderata");
      const c = uno("SELECT id, nome FROM clienti WHERE accesso=?", em); if (c) { const k = o.codice(8); fai("INSERT INTO cli_codici(cid,h,scade,prove) VALUES(?,?,?,0) ON CONFLICT(cid) DO UPDATE SET h=excluded.h, scade=excluded.scade, prove=0", c.id, sha(k), Date.now() + 30 * MIN); o.manda(em, `Il codice per rientrare in ${M.nome}`, `Ciao ${c.nome},\n\necco il codice per scegliere una password nuova: ${k.slice(0, 4)} ${k.slice(4)}\n\nVale 30 minuti. Se non l’hai chiesto tu, ignora questa email: la tua password resta quella di prima.\n\n${M.nome}`); } return json({ posta: true });
    }
    if (q === "nuova") {
      const em = o.emailOk(b.email) || no(400, "Controlla l’email"), k = pulito(b.codice), p = String(b.password ?? ""), ch = sha(em).slice(0, 16); if (troppo("nuova:" + ip, 12, ORA) || troppo("nuova:" + ch, 12, ORA)) { o.anomalia("codici-provati", "Troppi tentativi con il codice di scorta di un profilo"); no(429, "Troppi tentativi: riprova tra un’ora"); }
      const c = uno("SELECT * FROM clienti WHERE accesso=?", em), x = c && uno("SELECT * FROM cli_codici WHERE cid=?", c.id), daPosta = x && x.scade > Date.now() && x.prove < 6, h = sha(k); if (daPosta) fai("UPDATE cli_codici SET prove=prove+1 WHERE cid=?", c.id);
      if (!c || !((c.recupero && uguali(h, c.recupero)) || (daPosta && uguali(h, x.h)))) no(401, "Email o codice non corrispondono"); const male = debole(p, em, c.nome); if (male) no(400, male);
      const pass = await chiudi(p), { k: kn, scritto } = codiceNuovo(), altra = accogli(req, c); fai("UPDATE clienti SET pass=?, recupero=?, provvisoria=0, visto=? WHERE id=?", pass, sha(kn), Date.now(), c.id); fai("DELETE FROM cli_codici WHERE cid=?", c.id); fai("DELETE FROM cli_sessioni WHERE cid=?", c.id); for (const z of [`ent:${ip}:${ch}`, "ent:" + ch, "nuova:" + ch]) prove.delete(z);
      const t = apriSessione(c.id, req, altra); B.avvisa("c:" + c.id, "Password cambiata", "Hai scelto una password nuova con il codice. Se non sei stato tu, scrivici subito.", "/io"); return json({ cliente: vistaCl({ ...di(c.id), sessione: { altra } }), codice: scritto }, 200, { "Set-Cookie": biscotto(t) });
    }

    /* da qui in poi serve essere dentro */
    const c = io(), d = datiCl(c), salva = () => fai("UPDATE clienti SET dati=? WHERE id=?", JSON.stringify(d), c.id), password = async (p: unknown) => { if (troppo("pass:" + c.id, 10, 15 * MIN)) no(429, "Troppe prove: aspetta un quarto d’ora"); if (!(await giusta(p, c))) no(401, "La password non è giusta"); prove.delete("pass:" + c.id); };
    if (q === "esci") { if (b.tutti === true) { fai("DELETE FROM cli_sessioni WHERE cid=?", c.id); fai("DELETE FROM push WHERE uid=?", "c:" + c.id); } else { fai("DELETE FROM cli_sessioni WHERE h=?", c.sessione.h); if (b.endpoint) fai("DELETE FROM push WHERE endpoint=? AND uid=?", String(b.endpoint).slice(0, 600), "c:" + c.id); } return json({ cliente: null }, 200, { "Set-Cookie": NIENTE }); }
    if (troppo("prof:" + c.id, 200, ORA)) no(429, "Riprova più tardi");
    if (q === "dati") {
      if (b.nome !== undefined) { const n = riga(b.nome, 24); if (n.length < 2) no(400, "Scrivi come ti chiami"); fai("UPDATE clienti SET nome=? WHERE id=?", n, c.id); }
      if (b.telefono !== undefined) { const t = riga(b.telefono, 24); if (t && !/^\+?[\d ./-]{8,20}$/.test(t)) no(400, "Controlla il numero di telefono"); d.telefono = t; if (d.indirizzo) d.indirizzo.telefono = t || d.indirizzo.telefono; }
      if (b.indirizzo !== undefined) { const x = b.indirizzo || {}, n = { nome: riga(x.nome, 60), email: c.accesso, telefono: d.telefono || d.indirizzo?.telefono || "", indirizzo: riga(x.indirizzo, 120), cap: riga(x.cap, 5), citta: riga(x.citta, 60), prov: riga(x.prov, 2).toUpperCase(), note: "" }; if (n.cap && !/^\d{5}$/.test(n.cap)) no(400, "Il CAP ha cinque cifre"); if (n.prov && !/^[A-Z]{2}$/.test(n.prov)) no(400, "La provincia sono due lettere"); if (n.nome || n.indirizzo || n.cap || n.citta || n.prov) d.indirizzo = n; else delete d.indirizzo; }
      if (Array.isArray(b.stile)) d.stile = [...new Set(b.stile.map(String))].filter((x: any) => STILI.has(x)).slice(0, 12); if (typeof b.novita === "boolean") { if (b.novita) d.novita ||= Date.now(); else delete d.novita; }
      if (b.figura !== undefined && FIGURE.some((x) => x.k === b.figura)) { d.figura = b.figura; fai("DELETE FROM cli_foto WHERE cid=?", c.id); } salva(); return risposta(c);
    }
    if (q === "lista") { if (b.si === true) d.lista ||= o.codice(10); else delete d.lista; salva(); return risposta(c); }
    if (q === "unisci") { const a = c.sessione.altra && di(c.sessione.altra); if (b.si === true && a && !a.accesso) unisci(a, c.id); else fai("UPDATE cli_sessioni SET altra='' WHERE h=?", c.sessione.h); return risposta(c); }
    if (q === "tessera") { provaTessera(ip); const a = tesseraDi(b) || no(404, "Tessera o email non corrispondono"); if (a.id === c.id) no(409, "È già la tua tessera"); if (a.accesso) no(409, "Questa tessera appartiene a un altro profilo"); unisci(a, c.id); return risposta(c); }
    if (q === "telefono") { if (b.tutti === true) fai("DELETE FROM cli_sessioni WHERE cid=? AND h<>?", c.id, c.sessione.h); else if (/^[a-f0-9]{12}$/.test(String(b.id))) fai("DELETE FROM cli_sessioni WHERE cid=? AND h<>? AND substr(h,1,12)=?", c.id, c.sessione.h, String(b.id)); return risposta(c); }
    if (q === "password") { if (!c.provvisoria) await password(b.vecchia); const p = String(b.nuova ?? ""), male = debole(p, c.accesso, c.nome); if (male) no(400, male); if (await giusta(p, c)) no(400, "È uguale a quella di prima"); fai("UPDATE clienti SET pass=?, provvisoria=0 WHERE id=?", await chiudi(p), c.id); fai("DELETE FROM cli_sessioni WHERE cid=? AND h<>?", c.id, c.sessione.h); return risposta(c); }
    if (q === "codice") { await password(b.password); const { k, scritto } = codiceNuovo(); fai("UPDATE clienti SET recupero=? WHERE id=?", sha(k), c.id); return risposta(c, { codice: scritto }); }
    if (q === "email") { const em = o.emailOk(b.email) || no(400, "Controlla l’email"); if (o.usaEGetta.test(em)) no(400, "Serve un’email vera: è quella con cui rientri"); await password(b.password); try { fai("UPDATE clienti SET accesso=?, email=? WHERE id=?", em, em, c.id); } catch (e: any) { if (/UNIQUE/.test(String(e?.message))) no(409, "Questa email ha già un profilo"); throw e; } return risposta(c); }
    if (q === "elimina") { await password(b.password); cancella(c); return json({ cliente: null }, 200, { "Set-Cookie": NIENTE }); }
    return json({ errore: "Non trovato" }, 404);
  }

  /* ---------------- per chi lavora in negozio: «cliente» e «novita» sono solo del responsabile, lo controlla negozio.ts ---------------- */
  const conNovita = () => tutti("SELECT id FROM clienti WHERE accesso<>'' AND json_extract(dati,'$.novita') IS NOT NULL") as { id: string }[];
  const conti = () => ({ clienti: uno("SELECT COUNT(*) AS n FROM clienti").n, profili: uno("SELECT COUNT(*) AS n FROM clienti WHERE accesso<>''").n, novita: conNovita().length });
  function elenco(cerca: string, capo: boolean) {
    const s = "%" + cerca.toLowerCase().replace(/[%_]/g, "") + "%"; return tutti(`SELECT c.id, c.nome, c.tessera, c.punti, c.visto, c.accesso, c.email, (SELECT COUNT(*) FROM ordini r WHERE r.cid=c.id) AS ordini, (SELECT COALESCE(SUM(totale),0) FROM ordini r WHERE r.cid=c.id AND r.stato NOT IN ('annullato','reso')) AS speso FROM clienti c WHERE (c.accesso<>'' OR c.punti>0 OR c.nome<>'') AND (lower(c.nome) LIKE ? OR lower(c.tessera) LIKE ?${capo ? " OR c.accesso LIKE ? OR c.email LIKE ?" : ""}) ORDER BY (c.accesso<>'') DESC, c.visto DESC LIMIT 100`, ...(capo ? [s, s, s, s] : [s, s])).map(({ accesso, email, ...r }: any) => ({ ...r, profilo: !!accesso, email: capo ? accesso || email : "" }));
  }
  async function gestione(q: string, b: any, c: any): Promise<Response | null> {
    if (q === "clienti") return json({ clienti: elenco(riga(b.cerca, 60), c.ruolo === "capo"), conti: conti() });
    if (q === "cliente") { const x = di(String(b.id || "")) || no(404, "Cliente non trovato");
      if (b.azione === "password") { if (!x.accesso) no(409, "Questo cliente non ha un profilo"); const k = o.codice(10); fai("UPDATE clienti SET pass=?, provvisoria=? WHERE id=?", await chiudi(k), Date.now() + GIORNO, x.id); fai("DELETE FROM cli_sessioni WHERE cid=?", x.id); B.registra(c.id, "password provvisoria", x.tessera); B.avvisa("c:" + x.id, "Password provvisoria", "Il negozio ti ha dato una password provvisoria: al primo ingresso ne scegli una tua.", "/io"); return json({ password: k }); }
      if (b.azione === "elimina") { cancella(x); B.registra(c.id, "cliente eliminato", x.tessera); return json({ ok: true, conti: conti() }); } no(400, "Azione sconosciuta"); }
    if (q === "novita") { const titolo = riga(b.titolo, 80), t = riga(b.testo, 400), l = /^\/(?!\/)[a-z0-9/-]*$/.test(String(b.link || "")) ? String(b.link) : "/negozio"; if (titolo.length < 3 || t.length < 3) no(400, "Scrivi un titolo e una riga"); if (troppo("novita", 3, GIORNO)) no(429, "Al massimo tre al giorno: chi riceve troppi avvisi li spegne"); const chi = conNovita(); for (const x of chi) B.avvisa("c:" + x.id, titolo, t, l); B.registra(c.id, "novità mandata", titolo); return json({ quanti: chi.length }); }
    return null;
  }
  const lista = (k: string) => { if (!/^[A-Z2-9]{10}$/.test(k)) return null; const c = uno("SELECT nome, dati FROM clienti WHERE accesso<>'' AND json_extract(dati,'$.lista')=?", k); return c ? { nome: c.nome as string, preferiti: (datiCl(c).preferiti || []) as string[] } : null; };
  const pulisci = () => { const ora = Date.now(); fai("DELETE FROM clienti WHERE accesso='' AND visto<? AND punti=0 AND id NOT IN (SELECT cid FROM ordini)", ora - 365 * GIORNO); for (const c of tutti("SELECT * FROM clienti WHERE accesso<>'' AND visto<?", ora - PROFILO_FERMO)) cancella(c); fai("DELETE FROM cli_sessioni WHERE vista<?", ora - SESSIONE); fai("DELETE FROM cli_codici WHERE scade<?", ora); };
  return { cliente, conCliente, datiCl, punti, vistaCl, vie, gestione, conti, lista, pulisci, figure: FIGURE };
}
