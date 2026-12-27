// Dama Group · il centro: guarda tutte le app ogni minuto, tiene la storia dei numeri, trova le anomalie e manda i comandi.
// Dalle app arrivano solo numeri. Le segnalazioni (l'unica cosa con testi di persone) si leggono al momento e qui non si salvano.
import type { Database } from "bun:sqlite";

const MIN = 60_000, ORA = 60 * MIN, GIORNO = 24 * ORA, GIU = 3; // tre controlli andati male di fila prima dell'allarme: un aggiornamento non fa scattare nulla
export type App = { id: string; nome: string; url: string; cosa: string; colore: string; primo?: string; vie?: [string, string][]; altra?: boolean };
export type Info = { versione: string; avviato: number; profili: number; maxProfili: number; attivi: number; ultima: number; fa: [string, number | string][]; oggi: [string, number | string][]; fare: [string, number, string][]; errori: number; copia: string; copie: number; archivio: boolean; salute: any; scudo: any; segnalazioni: { aperte: number; ultima: number } | null; societa: string; avviso: string; collegata: boolean };
export type Esito = { ok: boolean; ms: number; ts: number; errore?: string; info: Info | null };
export type Anomalia = { codice: string; livello: 1 | 2 | 3; testo: string; consiglio: string; fai?: "riavvia" | "copia" | "segnalazioni" | "scudo" };

export const APP: App[] = [
  { id: "seatrade", nome: "Dama Sea Trade", url: "https://dama-sea-trade.up.railway.app", cosa: "Aste, ordini, listini e pesci", colore: "#0b4dff", primo: "Ordini aperti", vie: [["Oggi", "/#oggi"], ["Aste", "/#aste"], ["Ordini", "/#ordini"], ["Listino", "/#listino"], ["Che pesce è?", "/#pesci/foto"], ["Enciclopedia", "/#pesci"], ["Conti", "/#conti"]] },
  { id: "damalog", nome: "DamaLog", url: "https://damalog.up.railway.app", cosa: "Logistica: turni, giri, consegne", colore: "#ccff00", primo: "Giri di oggi", vie: [["Turno", "/#turno"], ["Giri", "/#giri"], ["Clienti", "/#clienti"], ["Mezzi", "/#mezzi"], ["Piano dei turni", "/#piano"], ["Preventivi", "/#preventivi"], ["Direzione", "/#direzione"]] },
  { id: "zampa", nome: "Dama Zampa", url: "https://app-production-4073aa21.up.railway.app", cosa: "Toelettatura e addestramento", colore: "#a8ff00", primo: "Appuntamenti", vie: [["Oggi", "/#oggi"], ["Agenda", "/#agenda"], ["Cassa", "/#cassa"], ["Animali", "/#animali"], ["Addestramento", "/#addestramento"], ["Listino", "/#listino"]] },
  { id: "work", nome: "Dama Work", url: "https://dama-work-production.up.railway.app", cosa: "Ore e schede della squadra", colore: "#ffd21f", primo: "Schede", vie: [["Oggi", "/#oggi"], ["Schede", "/#schede"], ["Conti", "/#conti"], ["Chat", "/#chat"], ["Gruppo WhatsApp", "/#gruppo"]] },
  { id: "shield", nome: "Dama Shield", url: "https://dama-shield.up.railway.app", cosa: "Link, messaggi, file e truffe", colore: "#2350ff", primo: "Controlli fatti", vie: [["Controlla", "/#controlla"], ["Le app Dama", "/#app"]] },
  { id: "stelvio", nome: "Stelvio", url: "https://stelvio-production.up.railway.app", cosa: "L’assistente personale", colore: "#8b5cff", primo: "Elementi salvati", vie: [["Oggi", "/#oggi"], ["Parla con Stelvio", "/#stelvio"], ["Agenda", "/#agenda"], ["Medicine", "/#medicine"], ["Permessi", "/#permessi"], ["Centrale", "/#centrale"]] },
  { id: "home", nome: "Dama Home", url: "https://dama-home.up.railway.app", cosa: "La casa: luci, telecamere, famiglia", colore: "#55cdf5", primo: "Dispositivi collegati", vie: [["Casa", "/#casa"], ["Telecamere", "/#telecamere"], ["Account", "/#account"], ["Automazioni", "/#automazioni"], ["Famiglia", "/#famiglia"], ["Energia", "/#energia"]] },
  { id: "alfanauti", nome: "Alfanauti Club", url: "https://alfanauti-club.up.railway.app", cosa: "Il club: tessere, raduni e soci", colore: "#c8102e", primo: "Soci con tessera attiva", vie: [["Plancia", "/#/plancia"], ["Soci", "/#/plancia/soci"], ["Tappe", "/#/tappe"], ["Messaggi", "/#/plancia/messaggi"], ["Ordini", "/#/plancia/ordini"], ["Bacheca", "/#/bacheca"]] },
];
/** le pagine pubbliche di Dama Group: non sono app, qui se ne tiene solo l'indirizzo */
export const SITI: { nome: string; url: string; cosa: string; icona: string }[] = [
  { nome: "Dama Store", url: "https://le-app-dama.up.railway.app", cosa: "Installa tutte le app, con i passi per ogni telefono", icona: "store" },
];

const giornoRoma = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Rome" });
export const giorno = (t: number) => giornoRoma.format(t);
const num = (x: any) => (Number.isFinite(Number(x)) ? Number(x) : 0);
const righe = (l: any, max: number) => (Array.isArray(l) ? l : []).filter((x) => Array.isArray(x) && x.length >= 2).slice(0, max).map(([a, b]: any[]) => [String(a).slice(0, 60), typeof b === "number" ? b : String(b).slice(0, 40)]) as [string, number | string][];
/** «3 minuti», «2 ore», «5 giorni» */
export function durata(ms: number) { const m = Math.max(1, Math.round(ms / MIN)); if (m < 60) return m === 1 ? "1 minuto" : `${m} minuti`; const h = Math.round(m / 60); if (h < 48) return h === 1 ? "1 ora" : `${h} ore`; return `${Math.round(h / 24)} giorni`; }

/** quello che manda un'app, controllato e messo in ordine: niente di quello che arriva finisce così com'è sulla pagina */
export function leggiInfo(j: any): Info {
  const m = /(\d{4}-\d{2}-\d{2})/.exec(String(j.ultimaCopia || "")), a = j.avviato ? new Date(j.avviato).getTime() : j.accesoDa ? Date.now() - num(j.accesoDa) * 1000 : 0, s = j.scudo && typeof j.scudo === "object" ? j.scudo : null, h = j.salute && typeof j.salute === "object" ? j.salute : null;
  return {
    versione: String(j.release || j.versione || j.v || "").slice(0, 20), avviato: Number.isFinite(a) ? a : 0, profili: num(j.profili), maxProfili: num(j.maxProfili), attivi: num(j.attivi24h), ultima: num(j.ultimaAttivita), fa: righe(j.fa, 14), oggi: righe(j.oggi, 8),
    fare: (Array.isArray(j.fare) ? j.fare : []).filter((x: any) => Array.isArray(x) && num(x[1]) > 0).slice(0, 8).map((x: any) => [String(x[0]).slice(0, 80), num(x[1]), /^\/[#/\w-]{0,60}$/.test(String(x[2] || "")) ? String(x[2]) : "/"]),
    errori: num(j.errori24h), copia: m ? m[1] : "", copie: num(j.copie), archivio: j.archivio !== false, salute: h ? { memoria: num(h.memoria), archivio: num(h.archivio), disco: h.disco ? { usato: num(h.disco.usato), totale: num(h.disco.totale) } : null } : null,
    scudo: s ? { fermate: num(s.fermate), bloccati: num(s.bloccati), forte: num(s.forte), inCorso: num(s.inCorso), flussi: num(s.flussi) } : null, segnalazioni: j.segnalazioni ? { aperte: num(j.segnalazioni.aperte), ultima: num(j.segnalazioni.ultima) } : null, societa: String(j.societa || "").slice(0, 40), avviso: String(j.avviso || "").slice(0, 40), collegata: j.gruppo === 1,
  };
}

/** le anomalie di un'app in questo momento: una funzione sola, senza archivio, così si prova da sola */
export function esamina(e: Esito, s: { giuDa: number; media: number; riavvii: number }, ora = Date.now()): Anomalia[] {
  const l: Anomalia[] = [], i = e.info;
  if (s.giuDa) return [{ codice: "giu", livello: 3, testo: `Non risponde da ${durata(ora - s.giuDa)}`, consiglio: "Di solito torna da sola. Se resta così per più di dieci minuti, scrivi a chi segue le app.", }];
  if (!i) return l;
  if (!i.archivio) l.push({ codice: "archivio", livello: 3, testo: "Non riesce a leggere il suo archivio", consiglio: "Riavviala: se non basta, serve un controllo.", fai: "riavvia" });
  if (i.salute?.disco?.totale && i.salute.disco.usato / i.salute.disco.totale > 0.88) l.push({ codice: "spazio", livello: i.salute.disco.usato / i.salute.disco.totale > 0.96 ? 3 : 2, testo: `Lo spazio è pieno al ${Math.round((i.salute.disco.usato / i.salute.disco.totale) * 100)}%`, consiglio: "Va allargato il disco su Railway prima che si riempia." });
  if (i.copia) { const g = Math.round((Date.parse(giorno(ora)) - Date.parse(i.copia)) / GIORNO); if (g >= 2) l.push({ codice: "copia", livello: 2, testo: `L’ultima copia di sicurezza è di ${g} giorni fa`, consiglio: "Fanne una adesso.", fai: "copia" }); }
  if (i.errori >= 12) l.push({ codice: "errori", livello: i.errori >= 80 ? 3 : 2, testo: `${i.errori} errori nelle ultime 24 ore`, consiglio: "L’app funziona, ma qualcosa va guardato." });
  if (s.riavvii >= 5) l.push({ codice: "riavvii", livello: 2, testo: `Si è riavviata ${s.riavvii} volte in 24 ore`, consiglio: "Se non sono aggiornamenti, c’è qualcosa da controllare." });
  if (s.media > 3000) l.push({ codice: "lenta", livello: 2, testo: `È lenta: risponde in ${(s.media / 1000).toFixed(1).replace(".", ",")} secondi`, consiglio: "Se continua, riavviala.", fai: "riavvia" });
  if (i.scudo && i.scudo.bloccati >= 8) l.push({ codice: "attacco", livello: 2, testo: `Lo scudo sta tenendo fuori ${i.scudo.bloccati} indirizzi`, consiglio: i.scudo.forte > ora ? "Lo scudo forte è già acceso." : "Se l’app è lenta, accendi lo scudo forte.", fai: i.scudo.forte > ora ? undefined : "scudo" });
  if (i.segnalazioni?.aperte) l.push({ codice: "segnalazioni", livello: 2, testo: i.segnalazioni.aperte === 1 ? "C’è una segnalazione da leggere" : `Ci sono ${i.segnalazioni.aperte} segnalazioni da leggere`, consiglio: "Rispondi o chiudila.", fai: "segnalazioni" });
  return l;
}
/** indirizzi che il server non deve mai aprire: solo siti pubblici in https */
export const privato = (u: URL) => u.protocol !== "https:" || !!u.port || !!u.username || !!u.password || !/\.[a-z]{2,}$/i.test(u.hostname) || /(\.internal|\.local|\.lan|\.home|\.arpa|localhost)$/i.test(u.hostname);

type Opz = { db: Database; leggi: (k: string, d: any) => any; scrivi: (k: string, v: any) => void; chiave: string; avvisa: (livello: number, titolo: string, testo: string, url: string) => void; cambia: () => void; elenco?: App[]; ogni?: number };
export function centro(o: Opz) {
  const { db } = o;
  db.exec(`CREATE TABLE IF NOT EXISTS controlli(app TEXT, ora INTEGER, n INTEGER, ok INTEGER, ms INTEGER, PRIMARY KEY(app,ora));
  CREATE TABLE IF NOT EXISTS numeri(app TEXT, giorno TEXT, k TEXT, v REAL, PRIMARY KEY(app,giorno,k));
  CREATE TABLE IF NOT EXISTS fatti(id INTEGER PRIMARY KEY AUTOINCREMENT, ts INTEGER, app TEXT, tipo TEXT, testo TEXT, chi TEXT NOT NULL DEFAULT '');
  CREATE TABLE IF NOT EXISTS anomalie(id INTEGER PRIMARY KEY AUTOINCREMENT, app TEXT, codice TEXT, livello INTEGER, testo TEXT, dal INTEGER, al INTEGER NOT NULL DEFAULT 0, vista INTEGER NOT NULL DEFAULT 0);
  CREATE INDEX IF NOT EXISTS anomalie_aperte ON anomalie(al, app);`);
  const uno = (q: string, ...a: any[]) => db.query(q).get(...a) as any, tutti = (q: string, ...a: any[]) => db.query(q).all(...a) as any[], fai = (q: string, ...a: any[]) => db.query(q).run(...a);
  const elenco = (): App[] => [...(o.elenco || APP), ...(o.leggi("altre", []) as App[]).map((a) => ({ ...a, altra: true }))];
  const adesso = new Map<string, Esito>(), male = new Map<string, number>(), medie = new Map<string, number[]>(), frena = new Map<string, number>(), anom = new Map<string, Anomalia[]>();
  const giu: Record<string, number> = o.leggi("giu", {}), viste: Record<string, { v: string; a: number; s: number; t: number }> = o.leggi("viste", {});
  for (const a of elenco()) { const u = o.leggi("ultimo:" + a.id, null) as Esito | null; if (u) adesso.set(a.id, u); }
  const segna = (app: string, tipo: string, testo: string, chi = "") => { fai("INSERT INTO fatti(ts,app,tipo,testo,chi) VALUES(?,?,?,?,?)", Date.now(), app, tipo, testo, chi); };
  const auth = { Authorization: "Bearer " + o.chiave, "User-Agent": "Dama-Group" };

  async function prendi(url: string, h: any = {}, ms = 12000) { const r = await fetch(url, { headers: h, redirect: "manual", signal: AbortSignal.timeout(ms) }); const t = (await r.text()).slice(0, 200_000); let j: any = null; try { j = JSON.parse(t); } catch {} return { s: r.status, j }; }
  async function guarda(a: App): Promise<Esito> {
    const t = performance.now(), fine = (x: Partial<Esito>): Esito => ({ ok: false, ms: Math.round(performance.now() - t), ts: Date.now(), info: null, ...x });
    try {
      if (a.altra) { const r = await prendi(a.url + "/"); return fine({ ok: r.s < 500, errore: r.s < 500 ? undefined : `Risponde con l’errore ${r.s}` }); }
      if (o.chiave) { const r = await prendi(a.url + "/api/gruppo", auth); if (r.s === 200 && r.j?.gruppo === 1) return fine({ ok: true, info: leggiInfo(r.j) }); }
      const t2 = performance.now(), h = await prendi(a.url + "/health"), e = fine({ ok: h.s === 200 && h.j?.ok !== false, errore: h.s === 200 ? undefined : `Risponde con l’errore ${h.s}`, info: h.j ? leggiInfo(h.j) : null }); e.ms = Math.round(performance.now() - t2); return e;
    } catch (x: any) { return fine({ errore: /timeout|timed/i.test(String(x)) ? "Non risponde entro 12 secondi" : "Non si riesce a raggiungerla" }); }
  }
  async function comanda(a: App, b: any, ms = 60_000) {
    const r = await fetch(a.url + "/api/gruppo", { method: "POST", headers: { ...auth, "Content-Type": "application/json" }, body: JSON.stringify(b), redirect: "manual", signal: AbortSignal.timeout(ms) }).catch(() => null), j: any = await r?.json().catch(() => null);
    if (!r?.ok || !j?.ok) throw new Error(r && r.status !== 404 && j?.errore ? String(j.errore).slice(0, 200) : `${a.nome} non ha risposto alla richiesta. Riprova tra un minuto.`); return j;
  }

  function registra(a: App, e: Esito) {
    const ora = Date.now(), h = Math.floor(ora / ORA), prima = adesso.get(a.id), nuovo = !prima; if (!e.ok && !e.info && prima?.info) e.info = prima.info; // da ferma si continuano a vedere gli ultimi numeri
    adesso.set(a.id, e); o.scrivi("ultimo:" + a.id, e);
    fai("INSERT INTO controlli(app,ora,n,ok,ms) VALUES(?,?,1,?,?) ON CONFLICT(app,ora) DO UPDATE SET n=n+1, ok=ok+excluded.ok, ms=ms+excluded.ms", a.id, h, e.ok ? 1 : 0, e.ok ? e.ms : 0);
    if (e.ok) {
      male.delete(a.id); const m = medie.get(a.id) || []; m.push(e.ms); if (m.length > 8) m.shift(); medie.set(a.id, m);
      if (giu[a.id]) { const d = durata(ora - giu[a.id]); delete giu[a.id]; o.scrivi("giu", giu); segna(a.id, "su", `Di nuovo online dopo ${d}`); o.avvisa(3, `${a.nome} è di nuovo online`, `È stata ferma ${d}.`, "/#app/" + a.id); }
    } else { const n = (male.get(a.id) || 0) + 1; male.set(a.id, n); if (n === GIU && !giu[a.id]) { giu[a.id] = ora - GIU * MIN; o.scrivi("giu", giu); segna(a.id, "giu", e.errore || "Non risponde"); } }
    const i = e.info, v = viste[a.id] || { v: "", a: 0, s: 0, t: 0 };
    if (e.ok && i) {
      if (v.v && i.versione && v.v !== i.versione) segna(a.id, "nuova", `Aggiornata alla versione ${i.versione}`); else if (v.a && i.avviato && i.avviato - v.a > 5000) segna(a.id, "riavvio", "Si è riavviata");
      if (i.segnalazioni && i.segnalazioni.ultima > v.s && i.segnalazioni.aperte) { if (!nuovo || v.t) o.avvisa(2, `Nuova segnalazione da ${a.nome}`, i.segnalazioni.aperte === 1 ? "C’è una segnalazione da leggere." : `Ce ne sono ${i.segnalazioni.aperte} da leggere.`, "/#segnalazioni"); segna(a.id, "segnalazione", "È arrivata una segnalazione"); }
      viste[a.id] = { v: i.versione || v.v, a: i.avviato || v.a, s: Math.max(v.s, i.segnalazioni?.ultima || 0), t: ora }; o.scrivi("viste", viste);
      const g = giorno(ora), metti = (k: string, x: any) => { if (typeof x === "number" && Number.isFinite(x)) fai("INSERT INTO numeri(app,giorno,k,v) VALUES(?,?,?,?) ON CONFLICT(app,giorno,k) DO UPDATE SET v=excluded.v", a.id, g, k, x); };
      if (i.collegata) { metti("Persone attive", i.attivi); metti("Profili", i.profili); metti("Errori", i.errori); if (i.scudo) metti("Richieste fermate", i.scudo.fermate); if (i.salute) { metti("Memoria (MB)", i.salute.memoria); metti("Archivio (MB)", i.salute.archivio); } for (const [k, x] of [...i.fa, ...i.oggi]) metti(k, x); }
    }
    // anomalie: si aprono, si aggiornano e si chiudono da sole
    const media = (medie.get(a.id) || []).length >= 5 ? medie.get(a.id)!.reduce((x, y) => x + y, 0) / medie.get(a.id)!.length : 0, riavvii = uno("SELECT COUNT(*) AS n FROM fatti WHERE app=? AND tipo='riavvio' AND ts>?", a.id, ora - GIORNO).n;
    const l = esamina(e, { giuDa: giu[a.id] || 0, media, riavvii }, ora), aperte = tutti("SELECT * FROM anomalie WHERE app=? AND al=0", a.id); anom.set(a.id, l);
    for (const x of aperte) if (!l.some((y) => y.codice === x.codice)) fai("UPDATE anomalie SET al=? WHERE id=?", ora, x.id);
    for (const y of l) { const x = aperte.find((z) => z.codice === y.codice);
      if (x) { if (x.testo !== y.testo || x.livello < y.livello) fai("UPDATE anomalie SET testo=?, livello=?, vista=CASE WHEN livello<? THEN 0 ELSE vista END WHERE id=?", y.testo, y.livello, y.livello, x.id); }
      else { fai("INSERT INTO anomalie(app,codice,livello,testo,dal) VALUES(?,?,?,?,?)", a.id, y.codice, y.livello, y.testo, ora); if (y.codice !== "segnalazioni") { segna(a.id, "anomalia", y.testo); if (y.livello >= 2) o.avvisa(y.livello, `${a.nome}: ${y.testo[0].toLowerCase()}${y.testo.slice(1)}`, y.consiglio, "/#app/" + a.id); } } }
  }
  /** dati della società e avvisi: se un'app non ha ancora l'ultima versione, gliela si manda */
  async function allinea(a: App, e: Esito) {
    if (!e.ok || !e.info?.collegata || a.altra) return; const s = o.leggi("societa", null), an = annuncioPer(a.id);
    try {
      if (s?.versione && e.info.societa !== s.versione) { await comanda(a, { azione: "societa", dati: s.dati, versione: s.versione }, 15_000); e.info.societa = s.versione; }
      if (an && e.info.avviso !== an.id) { await comanda(a, { azione: "avviso", id: an.id, titolo: an.titolo, testo: an.testo, tono: an.tono, fino: an.fino }, 15_000); e.info.avviso = an.id; }
      if (!an && e.info.avviso) { await comanda(a, { azione: "avviso-via" }, 15_000); e.info.avviso = ""; }
    } catch (x: any) { console.warn("allinea", a.id, x?.message); }
  }
  const annunci = () => (o.leggi("annunci", []) as any[]).filter((x) => x.fino > Date.now()), annuncioPer = (id: string) => annunci().find((x) => x.app.includes(id)) || null;

  let corso: Promise<void> | null = null;
  function giro() { return (corso ||= (async () => { await Promise.all(elenco().map(async (a) => { const e = await guarda(a); if (!elenco().some((x) => x.id === a.id)) return; registra(a, e); await allinea(a, e); })); o.cambia(); })().catch((e) => console.error("giro", e)).finally(() => { corso = null; })); }
  async function una(id: string) { const a = elenco().find((x) => x.id === id); if (a) { const e = await guarda(a); registra(a, e); await allinea(a, e); } o.cambia(); }

  function vista() {
    const ora = Date.now(), o24 = Math.floor(ora / ORA) - 23, o7 = Math.floor((ora - 7 * GIORNO) / ORA), ap = tutti("SELECT * FROM anomalie WHERE al=0 ORDER BY livello DESC, dal");
    const somma = (a: string, da: number) => uno("SELECT SUM(n) n, SUM(ok) ok, SUM(ms) ms FROM controlli WHERE app=? AND ora>=?", a, da);
    const app = elenco().map((a) => {
      const e = adesso.get(a.id), g = somma(a.id, o24), s = somma(a.id, o7), ore = new Map(tutti("SELECT ora,n,ok,ms FROM controlli WHERE app=? AND ora>=?", a.id, o24).map((r) => [r.ora, r])), pc = (x: any) => (x?.n ? Math.round((x.ok / x.n) * 1000) / 10 : null);
      return { ...a, ok: !!e?.ok && !giu[a.id], certa: !!e, incerta: !!e && !e.ok && !giu[a.id], giuDa: giu[a.id] || 0, ts: e?.ts || 0, ms: e?.ms || 0, errore: e?.ok ? "" : e?.errore || "", info: e?.info || null, collegata: !!e?.info?.collegata, media: g?.ok ? Math.round(g.ms / g.ok) : null, su24: pc(g), su7: pc(s), ore: Array.from({ length: 24 }, (_, i) => { const r = ore.get(o24 + i); return r ? Math.round((r.ok / r.n) * 100) : null; }), attivi7: tutti("SELECT giorno,v FROM numeri WHERE app=? AND k='Persone attive' ORDER BY giorno DESC LIMIT 7", a.id).reverse().map((r) => r.v) };
    });
    const consigli = (x: any) => anom.get(x.app)?.find((y) => y.codice === x.codice);
    return {
      ts: Math.max(0, ...[...adesso.values()].map((e) => e.ts)), chiave: !!o.chiave, app, siti: SITI,
      anomalie: ap.filter((x) => app.some((a) => a.id === x.app)).map((x) => ({ id: x.id, app: x.app, codice: x.codice, livello: x.livello, testo: x.testo, dal: x.dal, vista: !!x.vista, consiglio: consigli(x)?.consiglio || "", fai: consigli(x)?.fai || "" })),
      fare: app.flatMap((a) => (a.ok && a.info?.fare ? a.info.fare.map(([t, n, via]) => ({ app: a.id, testo: t, n, via })) : [])),
      fatti: tutti("SELECT ts,app,tipo,testo,chi FROM fatti ORDER BY id DESC LIMIT 60"), annunci: annunci(),
      scudo: { fermate: app.reduce((n, a) => n + (a.info?.scudo?.fermate || 0), 0), bloccati: app.reduce((n, a) => n + (a.info?.scudo?.bloccati || 0), 0), forti: app.filter((a) => (a.info?.scudo?.forte || 0) > ora).map((a) => a.id) },
    };
  }
  function storia(id: string, giorni: number) {
    const da = giorno(Date.now() - (giorni - 1) * GIORNO), k: Record<string, [string, number][]> = {}; for (const r of tutti("SELECT giorno,k,v FROM numeri WHERE app=? AND giorno>=? ORDER BY giorno", id, da)) (k[r.k] ||= []).push([r.giorno, r.v]);
    const t = tutti("SELECT ora,n,ok,ms FROM controlli WHERE app=? AND ora>=? ORDER BY ora", id, Math.floor((Date.now() - giorni * GIORNO) / ORA)), g = new Map<string, any>(); for (const r of t) { const d = giorno(r.ora * ORA), x = g.get(d) || { n: 0, ok: 0, ms: 0 }; x.n += r.n; x.ok += r.ok; x.ms += r.ms; g.set(d, x); }
    return { numeri: k, tempi: [...g].map(([d, x]) => [d, x.ok ? Math.round(x.ms / x.ok) : null]), online: [...g].map(([d, x]) => [d, Math.round((x.ok / x.n) * 1000) / 10]) };
  }

  /** un comando a un'app, o a tutte insieme (id = "tutte"): torna che cosa è andato e che cosa no */
  async function azione(id: string, cosa: string, chi: string, minuti = 0) {
    const l = elenco().filter((a) => !a.altra && (id === "tutte" || a.id === id)); if (!l.length) throw new Error("Per questa app puoi solo vedere se è online");
    if (id === "tutte" && cosa === "riavvia") throw new Error("Si riavviano una alla volta"); const NOMI: Record<string, string> = { copia: "Copia di sicurezza fatta", riavvia: "Riavviata", scudo: minuti ? `Scudo forte acceso per ${durata(minuti * MIN)}` : "Scudo forte spento" }; if (!NOMI[cosa]) throw new Error("Azione sconosciuta");
    const r = await Promise.all(l.map(async (a) => {
      try {
        if (!adesso.get(a.id)?.info?.collegata) throw new Error(`${a.nome} non è ancora collegata a Dama Group`);
        if (cosa === "riavvia") { if ((frena.get(a.id) || 0) > Date.now() - 10 * MIN) throw new Error("L’hai riavviata da poco: aspetta dieci minuti"); frena.set(a.id, Date.now()); }
        await comanda(a, cosa === "scudo" ? { azione: "scudo", fino: minuti ? Date.now() + minuti * MIN : 0 } : { azione: cosa }).catch((e) => { if (cosa === "riavvia") frena.delete(a.id); throw e; }); segna(a.id, "comando", NOMI[cosa], chi); return { app: a.id, nome: a.nome, ok: true };
      } catch (e: any) { return { app: a.id, nome: a.nome, ok: false, errore: e.message }; }
    }));
    if (cosa !== "riavvia") await Promise.all(l.map((a) => una(a.id).catch(() => {}))); o.cambia(); if (id !== "tutte" && !r[0].ok) throw new Error(r[0].errore); return { ok: r.every((x) => x.ok), app: r };
  }
  async function segnalazioni() {
    const l = elenco().filter((a) => !a.altra && adesso.get(a.id)?.info?.collegata), r = await Promise.all(l.map(async (a) => { try { const x = await prendi(a.url + "/api/gruppo?segnalazioni=1", auth); return (Array.isArray(x.j?.segnalazioni) ? x.j.segnalazioni : []).slice(0, 100).map((s: any) => ({ app: a.id, id: String(s.id), nome: String(s.nome || ""), tipo: String(s.tipo || "problema"), testo: String(s.testo || ""), contatto: String(s.contatto || ""), dove: String(s.dove || ""), cosa: String(s.cosa || ""), quando: num(s.quando), chiusa: num(s.chiusa), risposta: String(s.risposta || ""), risposto: num(s.risposto), letta: !!s.letta, dentro: !!s.dentro })); } catch { return null; } }));
    return { ok: r.every(Boolean), mancano: l.filter((_, i) => !r[i]).map((a) => a.nome), segnalazioni: r.filter(Boolean).flat().sort((a: any, b: any) => (a.chiusa > 0 ? 1 : 0) - (b.chiusa > 0 ? 1 : 0) || b.quando - a.quando) };
  }
  async function rispondi(b: any, chi: string) { const a = elenco().find((x) => x.id === b.app && !x.altra); if (!a) throw new Error("App non trovata"); await comanda(a, { azione: "segnalazione", id: String(b.id || ""), risposta: b.risposta, chiudi: b.chiudi, cancella: b.cancella }, 15_000); segna(a.id, "comando", b.cancella ? "Segnalazione cancellata" : b.risposta ? "Risposta a una segnalazione" : b.chiudi ? "Segnalazione chiusa" : "Segnalazione riaperta", chi); await una(a.id); return { ok: true }; }

  function aggiungi(b: any, chi: string) {
    const l = o.leggi("altre", []) as App[]; if (l.length >= 15) throw new Error("Ne hai già aggiunte 15"); let u: URL; try { u = new URL(/^https?:/i.test(String(b.url).trim()) ? String(b.url).trim() : "https://" + String(b.url).trim()); } catch { throw new Error("L’indirizzo non è valido"); }
    if (privato(u)) throw new Error("Serve un indirizzo pubblico che inizia con https"); if (elenco().some((x) => new URL(x.url).host === u.host)) throw new Error("C’è già"); const nome = String(b.nome || "").replace(/\s+/g, " ").trim().slice(0, 40); if (!nome) throw new Error("Scrivi il nome");
    const a: App = { id: "x" + crypto.randomUUID().slice(0, 8), nome, url: u.origin, cosa: u.hostname, colore: "#5b7cff" }; l.push(a); o.scrivi("altre", l); segna(a.id, "comando", `Aggiunta ${nome}`, chi); return una(a.id);
  }
  function togli(id: string, chi: string) { const l = o.leggi("altre", []) as App[], a = l.find((x) => x.id === id); if (!a) throw new Error("Questa app non si può togliere"); o.scrivi("altre", l.filter((x) => x.id !== id)); for (const t of ["controlli", "numeri", "anomalie", "fatti"]) fai(`DELETE FROM ${t} WHERE app=?`, id); fai("DELETE FROM meta WHERE k=?", "ultimo:" + id); adesso.delete(id); delete giu[id]; delete viste[id]; o.scrivi("giu", giu); o.scrivi("viste", viste); segna("gruppo", "comando", `Tolta ${a.nome}`, chi); o.cambia(); }
  function pulizia() { const t = Date.now(); fai("DELETE FROM controlli WHERE ora<?", Math.floor((t - 120 * GIORNO) / ORA)); fai("DELETE FROM fatti WHERE ts<?", t - 120 * GIORNO); fai("DELETE FROM anomalie WHERE al>0 AND al<?", t - 120 * GIORNO); fai("DELETE FROM numeri WHERE giorno<?", giorno(t - 800 * GIORNO)); }
  return {
    giro, una, vista, storia, azione, segnalazioni, rispondi, aggiungi, togli, segna, pulizia, elenco, annunci,
    visto: (id: number) => { fai("UPDATE anomalie SET vista=1 WHERE id=? OR ?=0", id, id); o.cambia(); },
    passate: () => tutti("SELECT app,codice,livello,testo,dal,al FROM anomalie WHERE al>0 ORDER BY al DESC LIMIT 60"),
    /** manda subito a tutte le app dati e avvisi nuovi */
    allineaTutte: async () => { await Promise.all(elenco().map((a) => { const e = adesso.get(a.id); return e ? allinea(a, e) : null; })); o.cambia(); },
    avvia() { setTimeout(giro, 1500); setInterval(giro, o.ogni || MIN); setInterval(pulizia, 6 * ORA); },
  };
}
