/* App collegate, lato server: lo stesso file in tutte le app Dama (va con Bun e con Node).
   Stelvio, l'assistente, qui può vedere o fare qualcosa solo con i permessi che gli dà, uno per uno, chi gestisce l'app: dal suo profilo e con il suo PIN.
   Come ci si collega
   1. In Stelvio chi lo gestisce tocca «Collega»: esce un codice che vale dieci minuti e una volta sola.
   2. Qui lo scrive, sceglie i permessi e conferma con il PIN (o la password).
   3. Questa app porta il codice a Stelvio, all'indirizzo scritto qui sotto, e riceve solo l'impronta della chiave. La chiave resta a Stelvio e non passa mai da un telefono.
   Da lì in poi, a ogni richiesta, si ricontrolla che chi l'ha collegato gestisca ancora l'app. Le cose fatte da Stelvio restano scritte nel diario.
   Le tabelle iniziano tutte per lg_. */
import { createHash, timingSafeEqual } from "node:crypto";

const MIN = 60e3, STELVIO = "https://stelvio-production.up.railway.app";
const sha = (s) => createHash("sha256").update(String(s)).digest("hex");
const no = (testo, stato = 400) => { throw Object.assign(new Error(testo), { stato }); };
const riga = (x, max) => String(x ?? "").replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, " ").replace(/\s+/g, " ").trim().slice(0, max);
const CHIAVE = /^[a-f0-9]{64}$/;
const codiceOk = (x) => { const c = String(x ?? "").toUpperCase().replace(/[^A-Z0-9]/g, ""); return /^[A-HJKMNP-Z2-9]{8}$/.test(c) ? c : ""; };
const giornoOk = (x) => { try { return /^\d{4}-\d\d-\d\d$/.test(x) && new Date(x + "T12:00:00Z").toISOString().slice(0, 10) === x; } catch { return false; } };
const oraOk = (x) => /^([01]\d|2[0-3]):[0-5]\d$/.test(x);
/** che cosa può contenere ogni campo di un'azione: il resto non passa ("" = manca o non va bene) */
const CAMPI = {
  testo: (x, f) => riga(x, f.max || 120), data: (x) => (giornoOk(x) ? x : ""), ora: (x) => (oraOk(x) ? x : ""), scelta: (x, f) => (f.voci.some(([v]) => v === x) ? x : ""), si: (x) => x === true,
  numero: (x, f) => { const n = x === "" || x == null ? NaN : Number(String(x).replace(",", ".")); return Number.isFinite(n) && n >= (f.min ?? 0) && n <= (f.max ?? 1e6) ? n : ""; },
};
/** quello che un permesso fa vedere, in una forma uguale per tutte le app: una frase, qualche numero, delle righe */
const pulita = (v) => ({
  frase: riga(v?.frase, 300), totale: riga(v?.totale, 200), fare: Math.min(999, Math.max(0, Math.round(Number(v?.fare) || 0))),
  numeri: (v?.numeri || []).slice(0, 8).map(([k, n]) => [riga(k, 40), typeof n === "number" ? n : riga(n, 40)]),
  righe: (v?.righe || []).slice(0, 200).map((r) => ({ id: riga(r.id, 60), ic: riga(r.ic, 8), t: riga(r.t, 120), s: riga(r.s, 160), ...(giornoOk(r.giorno) && { giorno: r.giorno }), ...(oraOk(r.ora) && { ora: r.ora }), ...(oraOk(r.fine) && { fine: r.fine }), ...(r.tono && { tono: riga(r.tono, 10) }),
    ...(r.tasto && { tasto: { a: riga(r.tasto.a, 30), v: r.tasto.v || {}, ...(typeof r.tasto.si === "boolean" ? { si: r.tasto.si } : { t: riga(r.tasto.t, 24) }) } }) })),
});

/**
 * c.app, c.nome  sigla e nome dell'app
 * c.db           archivio SQLite (Bun o Node: serve prepare ed exec)
 * c.segreto      "PIN" oppure "password"
 * c.capo         (uid) => gestisce ancora l'app?
 * c.chi          (uid) => il suo nome
 * c.verifica     async (uid, segreto) => il PIN o la password è giusto?
 * c.permessi     { sigla: { nome, spiega, tipo: "vedi" | "fai", parole, conta, leggi, azioni } }
 *                parole = come si chiama quando se ne parla in chat; conta = ["appuntamento", "appuntamenti"], se le righe hanno un giorno
 *                leggi  = (uid) => { frase, totale, fare, numeri: [[nome, quanto]], righe: [{ id, ic, t, s, giorno, ora, fine, tono, tasto }] }
 *                         frase può avere dei nomi; totale solo numeri, mai nomi: è l'unica cosa che Stelvio può dire a un'intelligenza artificiale esterna; fare = quante cose aspettano
 *                         tasto = { a: azione, v: valori, si: acceso adesso? } oppure { a, v, t: "scritta" }
 *                azioni = { sigla: { t, ic, campi: [{ k, t, tipo, voci, max, forse }], fai: async (valori, uid) => "che cosa ha fatto", muta } }; muta = non è un pulsante, la usano solo i tasti delle righe
 * c.cambiato     () => qualcosa è cambiato: l'app lo dica ai telefoni aperti (facoltativo)
 * c.stelvio      indirizzo di Stelvio, solo per le prove
 */
export function legame(c) {
  const { db } = c, uno = (q, ...a) => db.prepare(q).get(...a) ?? null, tutti = (q, ...a) => db.prepare(q).all(...a), fai = (q, ...a) => db.prepare(q).run(...a);
  db.exec("CREATE TABLE IF NOT EXISTS lg_legami(id TEXT PRIMARY KEY, uid TEXT NOT NULL, impronta TEXT NOT NULL, permessi TEXT NOT NULL, creato INTEGER NOT NULL, visto INTEGER NOT NULL DEFAULT 0)");
  db.exec("CREATE TABLE IF NOT EXISTS lg_diario(id INTEGER PRIMARY KEY AUTOINCREMENT, quando INTEGER NOT NULL, uid TEXT NOT NULL, cosa TEXT NOT NULL)");
  db.exec("CREATE TABLE IF NOT EXISTS lg_freno(k TEXT PRIMARY KEY, n INTEGER NOT NULL, reset INTEGER NOT NULL)");
  const P = c.permessi, SIGLE = Object.keys(P), sede = String(c.stelvio || STELVIO).replace(/\/+$/, ""), parola = c.segreto === "password";
  const troppi = (k, max) => { const r = uno("SELECT n, reset FROM lg_freno WHERE k=?", k); return !!r && r.reset > Date.now() && r.n >= max; };
  const conta = (k, ms) => { const t = Date.now(); fai("DELETE FROM lg_freno WHERE reset<?", t); fai("INSERT INTO lg_freno(k,n,reset) VALUES(?,1,?) ON CONFLICT(k) DO UPDATE SET n=n+1", k, t + ms); };
  const scrivi = (uid, cosa) => { fai("INSERT INTO lg_diario(quando,uid,cosa) VALUES(?,?,?)", Date.now(), uid, riga(cosa, 300)); fai("DELETE FROM lg_diario WHERE id NOT IN (SELECT id FROM lg_diario ORDER BY id DESC LIMIT 200)"); };
  /** dice a Stelvio «vieni a guardare»: niente di più, poi è lui che torna con la sua chiave */
  const avverti = () => { fetch(sede + "/api/legami/cambiato", { method: "POST", redirect: "error", headers: { "Content-Type": "application/json", "X-Stelvio": "1" }, body: JSON.stringify({ app: c.app }), signal: AbortSignal.timeout(8000) }).catch(() => {}); };
  const legato = () => { const r = uno("SELECT * FROM lg_legami WHERE id='stelvio'"); if (!r) return null; let p = []; try { p = JSON.parse(r.permessi); } catch {} return { ...r, permessi: SIGLE.filter((k) => p.includes(k)) }; };
  function chiudi(perche) { const l = legato(); if (!l) return; fai("DELETE FROM lg_legami"); scrivi(l.uid, perche); avverti(); c.cambiato?.(); }
  /** il collegamento, se è ancora buono: se chi l'ha dato non gestisce più l'app, cade da solo */
  function vivo() { const l = legato(); if (l && !c.capo(l.uid)) { chiudi("Stelvio scollegato: chi l’aveva collegato non gestisce più l’app"); return null; } return l; }
  const entra = (g) => { if (!CHIAVE.test(g || "")) return null; const l = vivo(); return l && timingSafeEqual(Buffer.from(sha(g)), Buffer.from(l.impronta)) ? l : null; };
  const elenco = () => SIGLE.map((k) => ({ id: k, nome: P[k].nome, spiega: P[k].spiega || "", tipo: P[k].tipo }));
  const scelti = (x) => SIGLE.filter((k) => Array.isArray(x) && x.includes(k));

  /* ---------- per chi gestisce l'app, dal suo telefono ---------- */
  function vista(uid) {
    if (!uid || !c.capo(uid)) return { puo: false };
    const l = vivo(), mia = l?.uid === uid;
    return { puo: true, permessi: elenco(), collegata: l && { mia, nome: riga(c.chi(l.uid), 60), permessi: l.permessi, creato: l.creato, visto: l.visto }, diario: mia ? tutti("SELECT quando, cosa FROM lg_diario WHERE uid=? ORDER BY id DESC LIMIT 20", uid) : [] };
  }
  async function conferma(uid, x) {
    const k = "segreto:" + uid; if (troppi(k, 6)) no("Troppi tentativi: riprova tra un quarto d’ora", 429);
    conta(k, 15 * MIN); // si conta prima di controllare: così non ne passano tanti insieme
    if (typeof x !== "string" || !x || x.length > 200 || !(await c.verifica(uid, x))) no(parola ? "La password non è giusta" : "Il PIN non è giusto");
    fai("DELETE FROM lg_freno WHERE k=?", k);
  }
  async function collega(uid, b) {
    const cod = codiceOk(b.codice), p = scelti(b.permessi), k = "codice:" + uid;
    if (!cod) no("Il codice ha 8 lettere e numeri: lo trovi in Stelvio, nella pagina App collegate");
    if (!p.length) no("Scegli almeno una cosa che Stelvio può vedere o fare");
    if (troppi(k, 10)) no("Troppi codici sbagliati: riprova tra un quarto d’ora", 429);
    await conferma(uid, b.segreto);
    let r, j = null;
    try { r = await fetch(sede + "/api/legami/scambia", { method: "POST", redirect: "error", headers: { "Content-Type": "application/json", "X-Stelvio": "1" }, body: JSON.stringify({ app: c.app, codice: cod, permessi: p }), signal: AbortSignal.timeout(12000) }); j = await r.json(); } catch { no("Stelvio non risponde: riprova tra poco"); }
    if (!r.ok || !CHIAVE.test(j?.impronta || "")) { if (r.status < 500) conta(k, 15 * MIN); no(riga(j?.error, 160) || "Stelvio non riconosce questo codice"); }
    fai("DELETE FROM lg_legami"); fai("INSERT INTO lg_legami(id,uid,impronta,permessi,creato) VALUES('stelvio',?,?,?,?)", uid, j.impronta, JSON.stringify(p), Date.now());
    scrivi(uid, "Stelvio collegato"); c.cambiato?.(); return vista(uid);
  }
  async function cambia(uid, b) {
    const l = vivo(), p = scelti(b.permessi); if (!l) no("Stelvio non è collegato"); if (l.uid !== uid) no("Può cambiare i permessi solo chi ha collegato Stelvio", 403);
    if (!p.length) no("Se non vuoi dargli niente, tocca «Scollega Stelvio»");
    const nuovi = p.filter((k) => !l.permessi.includes(k)), tolti = l.permessi.filter((k) => !p.includes(k)); if (nuovi.length) await conferma(uid, b.segreto); // per togliere non serve niente
    fai("UPDATE lg_legami SET permessi=? WHERE id='stelvio' AND impronta=?", JSON.stringify(p), l.impronta);
    if (nuovi.length) scrivi(uid, "Permessi dati: " + nuovi.map((k) => P[k].nome).join(", ")); if (tolti.length) scrivi(uid, "Permessi tolti: " + tolti.map((k) => P[k].nome).join(", "));
    avverti(); c.cambiato?.(); return vista(uid);
  }

  /* ---------- per Stelvio, con la sua chiave ---------- */
  const campi = (a, uid) => (typeof a.campi === "function" ? a.campi(uid) : a.campi) || [], puoi = (l, id) => l.permessi.find((x) => Object.hasOwn(P[x].azioni || {}, id));
  async function leggi(l) {
    const viste = {}, azioni = [];
    for (const k of l.permessi) {
      const come = { nome: P[k].nome, parole: P[k].parole || "", conta: P[k].conta || [] };
      if (P[k].leggi) try { viste[k] = { ...come, ...pulita(await P[k].leggi(l.uid)) }; } catch (x) { console.error("App collegate", k, x); viste[k] = { ...come, ...pulita({}), errore: true }; }
      for (const r of viste[k]?.righe || []) if (r.tasto && !puoi(l, r.tasto.a)) delete r.tasto; // niente pulsanti per quello che non può fare
      for (const [id, a] of Object.entries(P[k].azioni || {})) if (!a.muta) azioni.push({ id, t: a.t, ic: a.ic || "", campi: campi(a, l.uid) });
    }
    return { ok: true, app: c.app, nome: c.nome, chi: riga(c.chi(l.uid), 60), permessi: l.permessi, quando: Date.now(), viste, azioni };
  }
  const fatte = new Map(); // se la risposta si perde per strada e Stelvio richiede la stessa cosa, non si fa due volte
  function esegui(l, b) {
    const id = String(b.azione ?? ""), k = puoi(l, id), volta = riga(b.volta, 60); if (!k) no("Stelvio non ha questo permesso", 403);
    for (const [x, y] of fatte) if (y.quando < Date.now() - 10 * MIN) fatte.delete(x);
    if (volta && fatte.has(volta)) return fatte.get(volta).esito;
    if (troppi("fai", 40)) no("Troppe cose insieme: riprova tra un minuto", 429); conta("fai", MIN);
    const esito = (async () => {
      const a = P[k].azioni[id], v = {}; for (const f of campi(a, l.uid)) { v[f.k] = CAMPI[f.tipo](b.valori?.[f.k], f); if (v[f.k] === "" && !f.forse) no(`Manca: ${f.t}`); }
      const detto = riga(await a.fai(v, l.uid), 300); scrivi(l.uid, detto); c.cambiato?.(); return { detto, ...(await leggi(l)) };
    })();
    if (volta) { fatte.set(volta, { quando: Date.now(), esito }); esito.catch(() => fatte.delete(volta)); } return esito;
  }

  /** via = /api/legame…; chi = { uid } di chi è entrato nell'app, o null; gettone = quello che segue «Bearer», se c'è. Restituisce l'oggetto da mandare, null se la via non esiste, oppure lancia un errore con .stato */
  async function rispondi(via, metodo, corpo, chi, gettone) {
    const dove = via.slice(12), b = corpo && typeof corpo === "object" ? corpo : {}, manda = metodo === "POST";
    if (dove === "pronta" && !manda) return { legame: 1, app: c.app, nome: c.nome };
    if (["io", "leggi", "fai", "addio"].includes(dove)) {
      const l = entra(gettone); if (!l) no("Collegamento non valido", 401); if (manda !== (dove === "fai" || dove === "addio")) return null;
      if (Date.now() - l.visto > MIN) fai("UPDATE lg_legami SET visto=? WHERE id='stelvio'", Date.now());
      if (dove === "io") return { ok: true, app: c.app, nome: c.nome, permessi: l.permessi }; if (dove === "leggi") return leggi(l); if (dove === "fai") return esegui(l, b);
      chiudi("Stelvio scollegato da Stelvio"); return { ok: true };
    }
    if (!chi) no("Entra di nuovo", 401); if (dove === "" && !manda) return vista(chi.uid);
    if (!manda || !["collega", "permessi", "scollega"].includes(dove)) return null;
    if (!c.capo(chi.uid)) no("Può farlo solo chi gestisce l’app", 403);
    if (dove === "collega") return collega(chi.uid, b); if (dove === "permessi") return cambia(chi.uid, b);
    const l = vivo(); if (l && l.uid !== chi.uid) no("Può scollegarlo solo chi l’ha collegato", 403); chiudi("Stelvio scollegato da te"); return vista(chi.uid);
  }
  return {
    rispondi, vista,
    /** per lo scudo dell'app: la chiave di Stelvio non è uno sconosciuto che prova a entrare */
    persona: (g) => (entra(g) ? "stelvio" : null),
    /** profilo eliminato: via anche il collegamento che aveva dato e il suo diario */
    dimentica(uid) { if (legato()?.uid === uid) chiudi("Stelvio scollegato"); fai("DELETE FROM lg_diario WHERE uid=?", uid); fai("DELETE FROM lg_freno WHERE k IN (?,?)", "segreto:" + uid, "codice:" + uid); },
  };
}
