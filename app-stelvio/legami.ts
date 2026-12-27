// Stelvio · App collegate: le altre app Dama dentro Stelvio, solo con i permessi che chi gestisce Stelvio ha dato lì, dal suo profilo e con il suo PIN.
// Dall'altra parte c'è legame.mjs, lo stesso file in tutte le app. Qui stanno le chiavi (mai nelle copie, mai su un telefono) e, solo in memoria, quello che le app fanno vedere.
// Tutto questo lo vede e lo usa soltanto chi gestisce Stelvio: gli altri utenti non sanno nemmeno che c'è.
import { createHash, randomBytes, randomUUID, timingSafeEqual } from "node:crypto";

export type App = { id: string; nome: string; url: string; icona: string };
type Legato = { app: string; uid: string; token: string; permessi: string; creato: number; avvisi: number };
type Attesa = { uid: string; codice: string; token: string; scade: number; prove: number; male?: boolean };
type Riga = { id: string; ic: string; t: string; s: string; giorno?: string; ora?: string; fine?: string; tono?: string; tasto?: { a: string; v: any; si?: boolean; t?: string } };
type Vista = { nome: string; parole: string; conta: string[]; frase: string; totale: string; fare: number; numeri: [string, string | number][]; righe: Riga[]; errore?: boolean };
type Quando = { data?: string; ora?: string; resto: string };
type Esito = { testo: string; azioni: string[] };

const MIN = 60_000, GIORNO = 24 * 60 * MIN, LETTERE = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"; // le stesse di insieme.mjs: niente I, L, O, 0 e 1
const sha = (s: string) => createHash("sha256").update(s).digest("hex");
const no = (testo: string, stato = 400): never => { throw Object.assign(new Error(testo), { stato }); };
const nuovoCodice = () => { let c = ""; while (c.length < 8) for (const b of randomBytes(16)) if (b < 248 && c.length < 8) c += LETTERE[b % 31]; return c; };
const uguali = (a: string, b: string) => timingSafeEqual(Buffer.from(sha(a)), Buffer.from(sha(b)));
const aspetta = (ms: number) => new Promise((ok) => setTimeout(ok, ms));
const maiusc = (s: string) => (s ? s[0].toUpperCase() + s.slice(1) : s);
const elenco = (l: string[], altri = 0) => l.join(", ") + (altri > 0 ? ` e ${altri === 1 ? "un altro" : "altri " + altri}` : "");

/* come si chiamano le app quando se ne parla. «nome» = la si nomina proprio; «cose» = si parla di cose sue, e vale solo se è collegata */
const PAROLE: Record<string, { nome: RegExp; cose: RegExp }> = {
  zampa: { nome: /\b(?:dama )?zampa\b/, cose: /\b(?:salone|toelett\w*|tolett\w*|addestrament\w+|incass\w+)\b/ },
  ore: { nome: /\bdama (?:work|ore)\b/, cose: /\b(?:turn[oi]|ast[ae]|lott[oi]|mercat[oi] ittic[oi]|lavora(?:no)?|al lavoro|timbrat[oaie])\b/ },
  home: { nome: /\bdama home\b/, cose: /\b(?:(?:a|in|di|la|della|per) casa|faccend[ae]|luc[ei]|tapparell[ae]|termosifon[ei]|condizionator[ei]|scen[ae])\b/ },
  alfanauti: { nome: /\balfanauti\b/, cose: /\b(?:club|tapp[ae]|radun[oi]|tesserat[oi]|soci|iscrizion[ei])\b/ },
  seatrade: { nome: /\bsea ?trade\b/, cose: /^$/ }, desilog: { nome: /\bdama ?log\b/, cose: /^$/ }, gruppo: { nome: /\bdama group\b/, cose: /^$/ }, shield: { nome: /\bdama shield\b/, cose: /^$/ },
};
const DOMANDA = /^(?:e |ma )?(?:che|cosa|cos'e|chi|qual[ei]?|quant[ieoa]|quando|come|dove|c'e|ci sono|dimmi|fammi|mostrami|leggimi|elencami|a che|ho|abbiamo|novita|situazione)\b|\?\s*$/;
const GENERALE = /\b(?:che succede|cosa (?:c'e|succede|ho|abbiamo|devo|fanno)|com'e|come va|come siamo|novita|situazione|a posto|c'e (?:qualcuno|qualcosa|niente)|tutto (?:ok|bene|spento|chiuso))\b/;
const VUOTE = new Set("che chi cosa come quando quanto quanti quante quale quali dove per con del della delle dello dei degli nel nella nei alla alle allo agli una uno gli sono sta stanno viene arriva oggi domani dopodomani ora ore giorno devo posso puoi hai abbiamo dimmi fammi vedere app dama il la lo le un mio mia miei mie tra fra poi ancora adesso di da in su al ai ho ha mi ti ci si se ne ma ed ad non piu".split(" "));

export function legami(o: {
  db: any; app: () => App[]; casa: (id: string) => string; capo: (uid: string) => boolean;
  avvisa: (uid: string, titolo: string, testo: string, url: string, tag?: string) => void; suona: (uid: string, titolo: string, testo: string, url: string, tag: string) => any; unaVolta: (k: string) => boolean;
  oggi: () => string; piu: (giorno: string, n: number) => string; istante: (giorno: string, ora: string) => number; quandoIt: (giorno: string, ora?: string) => string;
  fold: (s: string) => string; estraiQuando: (s: string) => Quando; T: (uid: string, lei: string, tu: string) => string; prova?: Record<string, string>;
}) {
  const { db } = o;
  db.exec(`CREATE TABLE IF NOT EXISTS legami(app TEXT PRIMARY KEY, uid TEXT NOT NULL, token TEXT NOT NULL, permessi TEXT NOT NULL, creato INTEGER NOT NULL, avvisi INTEGER NOT NULL DEFAULT 0);
  CREATE TABLE IF NOT EXISTS legami_addii(token TEXT PRIMARY KEY, app TEXT NOT NULL, ts INTEGER NOT NULL);`);
  const attese = new Map<string, Attesa>(), dati = new Map<string, { quando: number; j: any }>(), guasti = new Map<string, number>(), cadute = new Map<string, number>(), pronte = new Map<string, { si: boolean; ts: number }>(), corso = new Map<string, Promise<void>>(), freno = new Map<string, { n: number; fino: number }>();
  const candidate = () => o.app().filter((a) => a.id !== "stelvio"), appDi = (id: string) => candidate().find((a) => a.id === id), base = (a: App) => o.prova?.[a.id] || a.url;
  const legato = (id: string) => db.query("SELECT * FROM legami WHERE app=?").get(id) as Legato | null;
  const miei = (uid: string) => (o.capo(uid) ? (db.query("SELECT * FROM legami WHERE uid=? ORDER BY creato").all(uid) as Legato[]) : []);
  const mio = (uid: string, id: string) => miei(uid).find((l) => l.app === id) || null;
  const permessi = (l: Legato): string[] => { try { return JSON.parse(l.permessi); } catch { return []; } };
  const troppe = (k: string, max: number, ms = 15 * MIN) => { const t = Date.now(), r = freno.get(k); if (freno.size > 3000) for (const [x, y] of freno) if (y.fino < t) freno.delete(x); if (!r || r.fino < t) { freno.set(k, { n: 1, fino: t + ms }); return false; } return ++r.n > max; };

  /* ---------- parlare con un'app: sempre al suo indirizzo ufficiale, mai dove ci manda qualcun altro ---------- */
  async function chiama(a: App, via: string, token = "", corpo?: any, ms = 9000): Promise<{ s: number; j: any }> {
    const r = await fetch(base(a) + "/api/legame/" + via, { method: corpo ? "POST" : "GET", redirect: "manual", signal: AbortSignal.timeout(ms), body: corpo && JSON.stringify(corpo),
      headers: { Accept: "application/json", "User-Agent": "Stelvio", ...(token && { Authorization: "Bearer " + token }), ...(corpo && { "Content-Type": "application/json", "X-Dama": "1" }) } });
    const t = await r.text(); let j: any = null; if (t.length < 800_000) try { j = JSON.parse(t); } catch {} return { s: r.status, j };
  }
  /** l'app sa già farsi collegare? (quelle nuove si accendono da sole appena hanno il loro pezzo) */
  async function guardaPronta(a: App) {
    const p = pronte.get(a.id); if (p && Date.now() - p.ts < (p.si ? 6 * 60 * MIN : 5 * MIN)) return; pronte.set(a.id, { si: !!p?.si, ts: Date.now() });
    try { const r = await chiama(a, "pronta", "", undefined, 6000); pronte.set(a.id, { si: r.s === 200 && r.j?.legame === 1, ts: Date.now() }); } catch {}
  }
  function togli(id: string) { db.query("DELETE FROM legami WHERE app=?").run(id); for (const m of [dati, guasti, cadute]) m.delete(id); }
  /** l'app non riconosce più la chiave: da subito non si mostra più niente; se lo ripete dopo un po' (non era un inciampo) il collegamento si toglie e lo si dice */
  function caduta(l: Legato) {
    const t = cadute.get(l.app), a = appDi(l.app); dati.delete(l.app); if (!t) { cadute.set(l.app, Date.now()); return; } if (Date.now() - t < (o.prova ? 1500 : 45_000)) return;
    togli(l.app); o.avvisa(l.uid, `${a?.icona || "🔗"} ${a?.nome || l.app} non è più collegata`, o.T(l.uid, "L’ha scollegata lei, oppure i suoi permessi in quell’app sono cambiati. Può ricollegarla da Altro, App collegate.", "L’hai scollegata tu, oppure i tuoi permessi in quell’app sono cambiati. Puoi ricollegarla da Altro, App collegate."), "/#collegate");
  }
  function metti(l: Legato, j: any) {
    if (legato(l.app)?.token !== l.token) return; // scollegata o ricollegata mentre rispondeva
    dati.set(l.app, { quando: Date.now(), j }); guasti.delete(l.app); cadute.delete(l.app); const p = JSON.stringify(Array.isArray(j.permessi) ? j.permessi.map(String).slice(0, 30) : []); if (p !== l.permessi) db.query("UPDATE legami SET permessi=? WHERE app=? AND token=?").run(p, l.app, l.token);
  }
  async function prendi(l: Legato) {
    const a = appDi(l.app); if (!a) return;
    try { const r = await chiama(a, "leggi", l.token); if (r.s === 401) return caduta(l); if (r.s !== 200 || !r.j?.ok) throw new Error("risposta " + r.s); metti(l, r.j); } catch { guasti.set(l.app, Date.now()); }
  }
  function fresca(l: Legato, max: number): Promise<void> {
    const d = dati.get(l.app), g = guasti.get(l.app); if ((d && Date.now() - d.quando < max) || (g && Date.now() - g < 10_000)) return Promise.resolve();
    let p = corso.get(l.app); if (!p) { p = prendi(l).finally(() => corso.delete(l.app)); corso.set(l.app, p); } return p;
  }
  /** dati freschi di tutte le app di questa persona, senza far aspettare troppo se una è lenta */
  const fresche = (uid: string, max = MIN, attesa = 2500) => Promise.race([Promise.all(miei(uid).map((l) => fresca(l, max))), aspetta(attesa)]);

  /* ---------- collegare e scollegare ---------- */
  function inizia(uid: string, id: string) {
    const a = appDi(id); if (!a || !pronte.get(id)?.si) no("Questa app non si può ancora collegare"); if (troppe("inizia:" + uid, 30)) no("Troppi codici: riprova tra un quarto d’ora", 429);
    attese.set(id, { uid, codice: nuovoCodice(), token: randomBytes(32).toString("hex"), scade: Date.now() + 10 * MIN, prove: 0 });
  }
  /** l'altra app porta il codice che ha scritto la persona. Riceve solo l'impronta della chiave: da sola non serve a niente */
  function scambia(ip: string, b: any) {
    const id = String(b?.app || ""), w = attese.get(id), cod = String(b?.codice || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
    if (troppe("scambia:" + ip, 25)) no("Troppi tentativi: riprova tra un quarto d’ora", 429);
    if (!w || !w.codice || w.scade < Date.now()) no("Il codice è scaduto: in Stelvio tocca di nuovo «Collega»", 404);
    if (!uguali(cod, w!.codice)) { if (++w!.prove >= 10) attese.delete(id); no("Il codice non è giusto: controllalo in Stelvio", 404); }
    w!.codice = ""; controlla(appDi(id)!, w!); return { impronta: sha(w!.token), nome: "Stelvio" };
  }
  /** la chiave vale solo quando l'app, al suo indirizzo ufficiale, la riconosce */
  async function controlla(a: App, w: Attesa) {
    for (const ms of [500, 1000, 2000, 4000, 8000, 15_000]) {
      await aspetta(ms); if (attese.get(a.id) !== w) return;
      try {
        const r = await chiama(a, "io", w.token); if (r.s !== 200 || !r.j?.ok) continue;
        const l: Legato = { app: a.id, uid: w.uid, token: w.token, permessi: JSON.stringify((r.j.permessi || []).map(String)), creato: Date.now(), avvisi: a.id === "zampa" ? 1 : 0 }; // Dama Zampa non ha notifiche sue: prima di un appuntamento avvisa Stelvio
        db.query("INSERT INTO legami(app,uid,token,permessi,creato,avvisi) VALUES(?,?,?,?,?,?) ON CONFLICT(app) DO UPDATE SET uid=excluded.uid, token=excluded.token, permessi=excluded.permessi, creato=excluded.creato").run(l.app, l.uid, l.token, l.permessi, l.creato, l.avvisi);
        attese.delete(a.id); for (const m of [dati, guasti, cadute]) m.delete(a.id); await fresca(l, 0); o.avvisa(l.uid, `${a.icona} ${a.nome} è collegata`, `Da adesso Stelvio usa i permessi che ${o.T(l.uid, "ha", "hai")} scelto. Per cambiarli: ${a.nome}, Profilo, App collegate.`, "/#collegate"); return;
      } catch {}
    }
    if (attese.get(a.id) === w) w.male = true;
  }
  function saluta(id: string, token: string) { db.query("INSERT OR REPLACE INTO legami_addii(token,app,ts) VALUES(?,?,?)").run(token, id, Date.now()); return addii(); }
  /** l'app deve sapere che è finita: se adesso non risponde si riprova più tardi */
  async function addii() {
    for (const x of db.query("SELECT * FROM legami_addii").all() as any[]) {
      const a = appDi(x.app); let via = !a || Date.now() - x.ts > 7 * GIORNO; if (!via) try { const r = await chiama(a!, "addio", x.token, {}); via = r.s === 200 || r.s === 401 || r.s === 404; } catch {}
      if (via) db.query("DELETE FROM legami_addii WHERE token=?").run(x.token);
    }
  }
  function scollega(uid: string, id: string) { const l = mio(uid, id); attese.delete(id); if (!l) return; togli(id); saluta(id, l.token).catch(() => {}); }

  /** chiede a un'app di fare una cosa; se la risposta si perde la si richiede con lo stesso numero, e l'app non la fa due volte */
  async function fai(uid: string, id: string, azione: string, valori: any): Promise<string> {
    const l = mio(uid, id), a = appDi(id); if (!l || !a) no("Questa app non è collegata"); const volta = randomUUID(); let r: { s: number; j: any } | null = null;
    for (let k = 0; k < 2 && !r; k++) try { r = await chiama(a!, "fai", l!.token, { azione, valori, volta }, 12_000); } catch {}
    if (!r) no(`${a!.nome} non risponde: riprova tra poco`); if (r!.s === 401) { caduta(l!); no(`${a!.nome} non è più collegata`); }
    if (r!.s !== 200 || !r!.j?.ok) no(String(r!.j?.errore || r!.j?.error || `${a!.nome} non ci è riuscita`).slice(0, 200)); metti(l!, r!.j); return String(r!.j.detto || "Fatto").slice(0, 300);
  }

  /* ---------- quello che si vede ---------- */
  const viste = (id: string): [string, Vista][] => Object.entries(dati.get(id)?.j?.viste || {}) as any;
  const delGiorno = (v: Vista, g: string) => v.righe.filter((r) => r.giorno === g).sort((x, y) => (x.ora || "").localeCompare(y.ora || ""));
  /** «4 appuntamenti, il primo alle 9:00»: solo numeri e ore, nessun nome */
  function quante(v: Vista, g: string) { const l = delGiorno(v, g), h = l.find((r) => r.ora)?.ora; return l.length && v.conta?.length ? `${l.length === 1 ? "1 " + v.conta[0] : l.length + " " + v.conta[1]}${h ? (l.length === 1 ? ` alle ${h}` : `, si comincia alle ${h}`) : ""}` : ""; }
  /** la riga di un'app per un giorno: prima le cose con la data, poi quelle che aspettano */
  function inBreve(id: string, g: string, conNomi = true) {
    const p: string[] = []; for (const [, v] of viste(id)) { const n = quante(v, g); if (n) p.push(n); else if (!v.conta?.length && (conNomi ? v.fare || !p.length : v.totale)) p.push(conNomi ? v.frase : v.totale); } return p.filter(Boolean).map((x) => x.replace(/\.$/, "")).join(" · ");
  }
  function vista(uid: string) {
    const t = Date.now();
    return { oggi: o.oggi(), app: candidate().map((a) => {
      const l = mio(uid, a.id), d = l && dati.get(a.id), w = attese.get(a.id), mia = w && w.uid === uid && (w.scade > t || !w.codice) ? w : null;
      return { id: a.id, nome: a.nome, icona: a.icona, url: o.casa(a.id), pronta: !!pronte.get(a.id)?.si || !!l, collegata: !!l, ...(mia && { attesa: mia.male ? "male" : mia.codice ? "codice" : "controllo", ...(mia.codice && { codice: mia.codice.slice(0, 4) + "-" + mia.codice.slice(4), scade: mia.scade }) }),
        ...(l && { permessi: permessi(l), avvisi: !!l.avvisi, creato: l.creato, stato: cadute.has(a.id) ? "caduta" : d ? "ok" : guasti.has(a.id) ? "guasta" : "attesa", vecchia: !!d && t - d.quando > 5 * MIN, quando: d?.quando || 0, breve: inBreve(a.id, o.oggi()), fare: viste(a.id).reduce((n, [, v]) => n + v.fare, 0), viste: d?.j?.viste || {}, azioni: d?.j?.azioni || [] }) };
    }) };
  }

  /* ---------- in chat, con la voce e con Siri: tutto qui, senza intelligenze artificiali esterne ---------- */
  const collegate = (uid: string) => miei(uid).filter((l) => dati.has(l.app)).map((l) => appDi(l.app)!).filter(Boolean);
  const voceRiga = (r: Riga, conGiorno = false) => `${conGiorno && r.giorno ? o.quandoIt(r.giorno, r.ora) + " " : r.ora ? r.ora + " " : ""}${r.t}${r.s && !conGiorno ? ` (${r.s})` : ""}`;
  /** le parole che contano di una frase: «accendi la luce del salotto» => luce, salotto */
  const parole = (s: string) => o.fold(s).replace(/[^a-z0-9 ]+/g, " ").split(" ").filter((x) => x.length > 1 && !VUOTE.has(x));
  const radice = (x: string) => x.replace(/[aeiou]+$/, ""); // luce/luci, appuntamento/appuntamenti

  function racconta(uid: string, a: App, testo: string, giorno?: string): Esito {
    const V = viste(a.id), ps = parole(testo).map(radice), g = giorno || o.oggi(); if (!V.length) return { testo: `In ${a.nome} ${o.T(uid, "non mi ha dato", "non mi hai dato")} il permesso di vedere niente.`, azioni: [] };
    const chieste = V.filter(([, v]) => parole(v.parole).some((x) => ps.includes(radice(x)))), quali = chieste.length ? chieste : V, frasi: string[] = [];
    for (const [, v] of quali) {
      if (v.errore) { frasi.push(`${v.nome}: adesso non riesco a leggere`); continue; }
      if (v.conta?.length) {
        const l = delGiorno(v, g), q = o.quandoIt(g); if (l.length) { frasi.push(`${maiusc(q)} ${l.length === 1 ? "c’è 1 " + v.conta[0] : `ci sono ${l.length} ${v.conta[1]}`}: ${elenco(l.slice(0, 6).map((r) => voceRiga(r)), l.length - 6)}`); continue; }
        const dopo = v.righe.filter((r) => r.giorno && r.giorno > g).sort((x, y) => (x.giorno! + (x.ora || "")).localeCompare(y.giorno! + (y.ora || "")))[0]; if (chieste.length || quali.length === 1) frasi.push(`${maiusc(q)} niente ${v.conta[1]}${dopo ? `. Poi ${voceRiga(dopo, true)}` : ""}`); else if (dopo && v.frase && g === o.oggi()) frasi.push(v.frase); continue;
      }
      if (v.frase) frasi.push(quali.length > 1 ? `${v.nome}: ${v.frase.replace(/^(?:Oggi|Domani|Niente|Nessun[oa]?|Tutt[oi]|Da|In|Il|La|Le|I) /, (x) => x.toLowerCase())}` : v.frase);
      if (chieste.length && v.righe.length) { const l = v.righe.slice(0, 6); frasi.push(elenco(l.map((r) => `${r.t}${r.s ? ` (${r.s})` : ""}`), v.righe.length - 6)); }
      if (!v.frase && v.numeri.length) frasi.push(v.numeri.map(([k, n]) => `${k}: ${n}`).join(", "));
    }
    return { testo: `${a.nome}. ${frasi.length ? frasi.map((x) => x.replace(/\.$/, "")).join(". ") + "." : "Niente di nuovo."}`, azioni: [] };
  }

  /** «accendi la luce del salotto», «avvia la scena Cinema», «spegni tutte le luci»: i tasti che le app hanno messo nelle loro righe */
  async function comando(uid: string, t: string): Promise<Esito | null> {
    const m = /^(?:per favore )?(accendi|spegni|attiva|disattiva|avvia|fai partire|metti|apri|chiudi|alza|abbassa|sblocca)(?:mi)?\s+(.{2,80})$/.exec(t); if (!m) return null;
    const verbo = m[1], casa = collegate(uid).find((a) => a.id === "home"); if (!casa) return null;
    const cerco = parole(m[2]).filter((x) => !["modalita", "scena", "casa", "modo"].includes(x)).map(radice); if (!cerco.length) return null;
    if (verbo === "spegni" && /\bluci\b/.test(m[2]) && cerco.length === 1) cerco.push("tutt"); // «spegni le luci» vuol dire tutte
    if (/^(?:apri|sblocca)$/.test(verbo) && /\b(?:cancell\w+|porta|portone|serratur\w+|garage|box)\b/.test(m[2])) return { testo: "Porte, cancelli e serrature si aprono solo da Dama Home, con la conferma sul telefono.", azioni: [] };
    const va = (k: { si?: boolean; t?: string }) => { if (typeof k.si === "boolean") return /^(?:accendi|spegni|attiva|disattiva)$/.test(verbo); const s = o.fold(k.t || ""); const v = ({ apri: "alza", chiudi: "abbassa" } as Record<string, string>)[verbo] || verbo; return /^(?:accendi|spegni|apri|chiudi|alza|abbassa)\b/.test(s) ? s.startsWith(verbo) || s.startsWith(v) : /^(?:accendi|attiva|avvia|fai partire|metti)$/.test(verbo); }; // «abbassa la musica» non deve far partire la scena Musica
    const tasti = viste("home").flatMap(([, v]) => v.righe).filter((r) => r.tasto && va(r.tasto));
    const voti = tasti.map((r) => { const nome = parole(r.t).map(radice), tutto = [...nome, ...parole(r.s).map(radice)]; return { r, si: cerco.every((x) => tutto.includes(x)), esatto: nome.length > 0 && nome.every((x) => cerco.includes(x)) }; }).filter((x) => x.si);
    const buoni = voti.some((x) => x.esatto) ? voti.filter((x) => x.esatto) : voti; if (!buoni.length) return null;
    if (buoni.length > 1) return { testo: `Ne trovo più di una: ${elenco(buoni.slice(0, 5).map((x) => x.r.t + (x.r.s ? ` (${x.r.s})` : "")))}. Quale?`, azioni: [] };
    const r = buoni[0].r, k = r.tasto!; if (typeof k.si === "boolean" && k.si === /^(?:accendi|attiva)$/.test(verbo)) return { testo: `${r.t}: è già ${k.si ? "acceso" : "spento"}.`, azioni: [] };
    const detto = await fai(uid, "home", k.a, k.v); return { testo: detto + ".", azioni: ["🏠 " + detto] };
  }

  /** «segna al salone Luna domani alle 10», «aggiungi latte alla spesa di casa», «aggiungi shampoo agli ordini di Zampa» */
  async function scrivi(uid: string, testo: string): Promise<Esito | null> {
    const m = /^(?:segna(?:mi)?|fissa(?:mi)?|prenota|aggiungi|metti|crea|scrivi)\s+(.+)$/is.exec(testo.trim()); if (!m) return null; const low = o.fold(m[1]), puo = (id: string, az: string) => (dati.get(id)?.j?.azioni || []).some((x: any) => x.id === az), ha = (id: string) => collegate(uid).some((a) => a.id === id);
    const togliParole = (re: RegExp) => { const x = re.exec(low); return x ? (m[1].slice(0, x.index) + " " + m[1].slice(x.index + x[0].length)).replace(/\s+/g, " ").trim() : m[1]; };
    const manca = (nome: string) => ({ testo: `Per farlo mi serve un permesso in più: ${o.T(uid, "me lo dia", "dammelo")} da ${nome}, Profilo, App collegate.`, azioni: [] });
    const ordini = /\s*(?:agli|negli|tra gli|alla lista degli|nella lista degli)\s+ordini(?:\s+(?:di|del|della|per)\s+(?:dama zampa|zampa|salone))?|\s*(?:tra le cose|alle cose|cose)\s+da ordinare(?:\s+(?:a|al|per|di)\s+(?:dama zampa|zampa|salone))?/;
    if (ordini.test(low) && ha("zampa")) { if (!puo("zampa", "ordine")) return manca("Dama Zampa"); const d = await fai(uid, "zampa", "ordine", { nome: maiusc(togliParole(ordini)) }); return { testo: d + ".", azioni: ["🐾 " + d] }; }
    const spesa = /\s*(?:alla|nella|sulla)\s+(?:lista della\s+)?spesa\s+(?:di casa|di dama home|in dama home|su dama home|della famiglia)|\s*(?:su|in)\s+dama home\s+(?:alla|nella)\s+spesa/;
    if (spesa.test(low) && ha("home")) { if (!puo("home", "spesa")) return manca("Dama Home"); const d = await fai(uid, "home", "spesa", { cosa: togliParole(spesa) }); return { testo: d + ".", azioni: ["🏠 " + d] }; }
    const salone = /\s*\b(?:al salone|in salone|nel salone|a zampa|a dama zampa|su zampa|su dama zampa|in dama zampa)\b/;
    if (salone.test(low) && ha("zampa")) {
      if (!puo("zampa", "appuntamento")) return manca("Dama Zampa");
      const q = o.estraiQuando(togliParole(salone).replace(/^(?:un\s+)?(?:appuntamento|lezione|toelettatura|addestramento)\s*(?:con|per|a|di)?\s*/i, "")), tipo = /\b(?:addestrament|lezion)/.test(low) ? "addestramento" : "toelettatura";
      if (!q.resto || !q.data || !q.ora) return { testo: `Per segnarlo mi servono nome, giorno e ora. Per esempio: «segna al salone Luna domani alle 10».`, azioni: [] };
      const d = await fai(uid, "zampa", "appuntamento", { nome: maiusc(q.resto), giorno: q.data, ora: q.ora, tipo }); return { testo: d + ".", azioni: ["🐾 " + d] };
    }
    return null;
  }

  /** «quando viene Luna?»: il nome si cerca tra le righe delle app collegate */
  function cerca(uid: string, testo: string): Esito | null {
    const low = o.fold(testo).trim(); if (!/^(?:e )?(?:quando|a che ora|che giorno)\b/.test(low)) return null; const ps = parole(low); if (!ps.length) return null;
    const l = collegate(uid).flatMap((a) => viste(a.id).flatMap(([, v]) => v.righe.filter((r) => r.giorno && r.giorno >= o.oggi() && ps.some((x) => o.fold(r.t).split(/[^a-z0-9]+/).includes(x))).map((r) => ({ a, r })))).sort((x, y) => (x.r.giorno! + (x.r.ora || "")).localeCompare(y.r.giorno! + (y.r.ora || ""))).slice(0, 3);
    return l.length ? { testo: l.map(({ a, r }) => `${maiusc(o.quandoIt(r.giorno!, r.ora))}: ${r.t} (${a.nome})`).join(". ") + ".", azioni: [] } : null;
  }

  async function chat(uid: string, testo: string): Promise<Esito | null> {
    if (!miei(uid).length) { if (!o.capo(uid)) return null; const low = o.fold(testo); return DOMANDA.test(low) && /\bapp collegate\b/.test(low) ? { testo: o.T(uid, "Non ha ancora collegato nessuna app. Apra Altro, App collegate.", "Non hai ancora collegato nessuna app. Apri Altro, App collegate."), azioni: [] } : null; }
    const pulito = testo.trim().replace(/^(?:ehi |ciao |ok )?stelvio[,:!]?\s*/i, "").replace(/^(?:per favore|per piacere|senti|scusa),?\s*/i, ""), low = o.fold(pulito).replace(/[.!]+$/, "").trim();
    const ordine = /^(?:per favore )?(?:accendi|spegni|attiva|disattiva|avvia|fai partire|metti|apri|chiudi|alza|abbassa|sblocca|segna|segnami|fissa|fissami|prenota|aggiungi|crea|scrivi)\b/.test(low), nomi = Object.entries(PAROLE).filter(([, p]) => p.nome.test(low)).map(([id]) => id), cose = Object.entries(PAROLE).filter(([, p]) => p.cose.test(low)).map(([id]) => id), tutte = /\b(?:(?:mie|tutte le|altre) app|app collegate|novita (?:dalle|delle) app)\b/.test(low);
    if (!ordine && !(DOMANDA.test(low) && (nomi.length || cose.length || tutte))) return null; // non riguarda le app: non si fa aspettare nessuno
    await fresche(uid, ordine ? 10_000 : MIN);
    try { const fatto = (await comando(uid, low)) || (await scrivi(uid, pulito.replace(/[.!]+$/, ""))); if (fatto) return fatto; } catch (e: any) { if (!e.stato) throw e; return { testo: e.message + ".", azioni: [] }; }
    if (/\b(?:ricordami|promemoria|annota|appunta)\b/.test(low) || !DOMANDA.test(low)) return null;
    const g = o.estraiQuando(pulito).data, mie = collegate(uid);
    if (tutte) return { testo: mie.length ? mie.map((a) => `${a.nome}: ${inBreve(a.id, g || o.oggi()) || "niente di nuovo"}`).join(". ") + "." : "Le app collegate adesso non rispondono: riprova tra poco.", azioni: [] };
    const ps = parole(low).map(radice), diSue = (id: string) => GENERALE.test(low) || viste(id).some(([, v]) => parole(v.parole).some((x) => ps.includes(radice(x)))), una = mie.find((a) => nomi.includes(a.id)) || (!nomi.length ? mie.find((a) => cose.includes(a.id) && diSue(a.id)) : undefined); if (una) return racconta(uid, una, low, g);
    const persa = nomi.length ? appDi(nomi[0]) : null; if (persa) return { testo: miei(uid).some((l) => l.app === persa.id) ? `${persa.nome} adesso non risponde: riprova tra poco.` : `${persa.nome} non è collegata a Stelvio. ${o.T(uid, "La colleghi", "Collegala")} da Altro, App collegate.`, azioni: [] };
    return null;
  }

  /** per il bollettino: una riga per app, di quel giorno */
  const bollettino = (uid: string, g: string) => collegate(uid).map((a) => { const x = inBreve(a.id, g); return x ? `${a.icona} ${a.nome}: ${x}` : ""; }).filter(Boolean);
  /** dopo «cosa ho oggi?»: quello che c'è nelle app quel giorno, se c'è */
  const aggiunta = (uid: string, g: string) => collegate(uid).map((a) => { const x = viste(a.id).map(([, v]) => quante(v, g)).filter(Boolean).join(" e "); return x ? `${a.nome}: ${x}` : ""; }).filter(Boolean).join(". ");
  /** per l'intelligenza artificiale esterna, se la persona l'ha permessa: solo totali, mai i nomi di clienti, soci o familiari */
  const contesto = (uid: string) => { const l = collegate(uid).map((a) => { const x = inBreve(a.id, o.oggi(), false); return x ? `- ${a.nome}, oggi: ${x}` : ""; }).filter(Boolean); return l.length ? ["", "Dalle app collegate (solo totali; per i dettagli l'utente può chiedere «cosa c'è oggi al salone?» o aprire App collegate):", ...l] : []; };

  /** ogni mezzo minuto: tiene freschi i dati e, dove l'ha chiesto, avvisa mezz'ora prima delle cose di oggi */
  let ultimo = 0, girando = false;
  async function giro() { if (girando) return; girando = true; try { await passo(); } finally { girando = false; } }
  async function passo() {
    for (const [id, w] of attese) if (w.scade < Date.now() - MIN) attese.delete(id);
    if (Date.now() - ultimo > 2 * MIN) { ultimo = Date.now(); await addii(); for (const l of db.query("SELECT * FROM legami").all() as Legato[]) { if (o.capo(l.uid)) await fresca(l, 90_000); } } else for (const id of cadute.keys()) { const l = legato(id); if (l) await fresca(l, 0); }
    const g = o.oggi(), t = Date.now();
    for (const l of db.query("SELECT * FROM legami WHERE avvisi=1").all() as Legato[]) { const a = appDi(l.app); if (a && o.capo(l.uid)) for (const [, v] of viste(l.app)) for (const r of delGiorno(v, g)) { if (!r.ora || !r.id) continue; const manca = Math.round((o.istante(g, r.ora) - t) / MIN); if (manca > 0 && manca <= 30 && o.unaVolta(`legami:${l.app}:${r.id}:${g}:${r.ora}`)) await o.suona(l.uid, `${a.icona} ${r.t}`, `Tra ${manca} ${manca === 1 ? "minuto" : "minuti"} (${r.ora}) · ${a.nome}`, "/#collegate", "lg-" + l.app + r.id); } }
  }

  /** chi = chi è entrato in Stelvio (null = un'altra app che bussa) */
  async function api(via: string, metodo: string, b: any, chi: { uid: string; capo: boolean } | null, ip: string, se = ""): Promise<any> {
    const manda = metodo === "POST";
    if (via === "scambia" && manda) return scambia(ip, b);
    if (via === "cambiato" && manda) { const l = legato(String(b?.app || "")); if (l && !troppe("cambiato:" + l.app, 20, MIN)) setTimeout(() => fresca(l, 0).catch(() => {}), 300); return { ok: true }; } // chiunque può bussare: si va solo a riguardare dall'app vera
    if (!chi) no("Sessione scaduta: entri di nuovo", 401); if (!chi!.capo) no("Questa pagina la vede solo chi gestisce Stelvio", 403); const uid = chi!.uid, id = String(b?.app || "");
    if (via === "" && !manda) { await Promise.race([Promise.all([...miei(uid).map((l) => fresca(l, 15_000)), ...candidate().filter((a) => !mio(uid, a.id)).map(guardaPronta)]), aspetta(2500)]); const v = vista(uid), segno = sha(JSON.stringify(v)).slice(0, 16); return se === segno ? { uguale: true } : { segno, ...v }; }
    if (!manda) return null;
    if (via === "inizia") { inizia(uid, id); return vista(uid); } if (via === "annulla") { attese.delete(id); return vista(uid); } if (via === "scollega") { scollega(uid, id); return vista(uid); }
    if (via === "avvisi") { if (!mio(uid, id)) no("Questa app non è collegata"); db.query("UPDATE legami SET avvisi=? WHERE app=? AND uid=?").run(b.si === true ? 1 : 0, id, uid); return vista(uid); }
    if (via === "fai") { if (troppe("fai:" + uid, 60, MIN)) no("Troppe cose insieme: aspetta un minuto", 429); const detto = await fai(uid, id, String(b.azione || ""), b.valori && typeof b.valori === "object" ? b.valori : {}); return { detto, ...vista(uid) }; }
    return null;
  }
  return { api, chat, cerca, giro, fresche, bollettino, aggiunta, contesto, conta: () => (db.query("SELECT COUNT(*) AS n FROM legami").get() as any).n as number, dimentica(uid: string) { for (const l of db.query("SELECT * FROM legami WHERE uid=?").all(uid) as Legato[]) { togli(l.app); saluta(l.app, l.token).catch(() => {}); } for (const [id, w] of attese) if (w.uid === uid) attese.delete(id); } };
}
