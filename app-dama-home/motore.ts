// Dama Home · motore: tiene insieme i servizi, i dispositivi, le scene, le automazioni e la guardia
import { join } from "node:path";
import { existsSync, writeFileSync, statSync } from "node:fs";
import * as webpush from "web-push";
import { attendi, cambiato, cifra, conta, consumo, DATI, db, decifra, env, Errore, evento, fai, GIORNO, giornoRoma, invia, J, meta, metaJ, MIN, minuti, nuovoId, ORA, oraRoma, passo, qualcunoGuarda, scrivi, settimanaRoma, SU_RAILWAY, tutte, una } from "./servizi/base";
import { CanaleTuya, comandiTuya, descriviTuya, statoTuya, Tuya } from "./servizi/tuya";
import { descriviImou, Imou, LETTURE, messaggioImou, statoImou } from "./servizi/imou";
import { comandiST, creaAppST, descriviST, paginaPermesso, scambia, SmartThings } from "./servizi/smartthings";
import { CloudEdge, descriviCE, spegniCloudEdge } from "./servizi/cloudedge";
import { annuncia, routine } from "./servizi/alexa";
import { dispositiviProva, comandaProva, battitoProva } from "./servizi/prova";
import type { Disp } from "./servizi/tipi";

export const NOMI_SERVIZI: Record<string, string> = { smartlife: "Smart Life", klarstein: "Klarstein", imou: "Imou Life", smartthings: "SmartThings", cloudedge: "CloudEdge", alexa: "Alexa", prova: "Casa di prova" };
export const origine = () => { const d = env.RAILWAY_PUBLIC_DOMAIN; return env.ORIGINE || (d ? `https://${d}` : `http://localhost:${env.PORT || 3000}`); };

/* ================= impostazioni della casa ================= */
export const casa = () => ({ nome: "Casa", citta: "", lat: null as number | null, lon: null as number | null, prezzo: 0.28, ...metaJ("casa", {} as any) });
export const modo = () => meta("modo", "casa");
export const MODI: Record<string, string> = { casa: "In casa", notte: "Notte", fuori: "Fuori casa", vacanza: "Vacanza" };

/* ================= dispositivi ================= */
export function disp(r: any) {
  return { id: r.id, servizio: r.servizio, rif: r.rif, nome: r.nomeMio || r.nome, marca: r.marca, tipo: r.tipoMio || r.tipo, stanza: r.stanzaMia ?? r.stanza ?? "", online: !!r.online, stato: J<any>(r.stato, {}), comandi: J<any[]>(r.comandi, []), preferito: !!r.preferito, nascosto: !!r.nascosto, guardia: !!r.guardia, visto: r.visto, cambiato: r.cambiato };
}
export type D = ReturnType<typeof disp>;
export const dispositivi = (anche = false) => tutte("SELECT * FROM dispositivi " + (anche ? "" : "WHERE nascosto=0 ") + "ORDER BY ordine, COALESCE(nomeMio,nome) COLLATE NOCASE").map(disp);
export const dispositivo = (id: string) => { const r = una("SELECT * FROM dispositivi WHERE id=?", id); return r ? disp(r) : null; };
const mappaDi = (id: string) => J<any>(una("SELECT mappa FROM dispositivi WHERE id=?", id)?.mappa, {});

function salvaDisp(l: Disp[], servizio: string, completo = true) {
  const ora = Date.now(); let nuovi = 0;
  db.transaction(() => {
    for (const d of l) {
      const v = una("SELECT * FROM dispositivi WHERE id=?", d.id);
      if (!v) {
        nuovi++;
        fai("INSERT INTO dispositivi(id,servizio,rif,nome,marca,tipo,stanza,online,stato,comandi,mappa,preferito,guardia,visto,cambiato) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)", d.id, d.servizio, d.rif, d.nome, d.marca, d.tipo, d.stanza || "", d.online ? 1 : 0, JSON.stringify(d.stato), JSON.stringify(d.comandi), JSON.stringify(d.mappa), 0, /telecamera|citofono/.test(d.tipo) || d.stato.aperto != null || d.stato.movimento != null ? 1 : 0, ora, ora);
        if (d.stanza) fai("INSERT OR IGNORE INTO stanze(nome,ordine) VALUES(?,(SELECT COUNT(*) FROM stanze))", d.stanza);
      } else {
        fai("UPDATE dispositivi SET nome=?,marca=?,tipo=?,stanza=?,comandi=?,mappa=?,visto=? WHERE id=?", d.nome, d.marca, d.tipo, d.stanza || v.stanza || "", JSON.stringify(d.comandi), JSON.stringify(d.mappa), ora, d.id);
        aggiorna(d.id, d.stato, d.online);
      }
    }
    if (completo) fai("DELETE FROM dispositivi WHERE servizio=? AND visto<?", servizio, ora - 3 * GIORNO);
  })();
  if (nuovi) cambiato();
  return nuovi;
}
/** Tolleranza dopo un comando: per qualche secondo il servizio può ancora rispondere con lo stato vecchio. */
const appenaMandati = new Map<string, { v: any; t: number }>();
export function aggiorna(id: string, nuovo: Record<string, any>, online?: boolean) {
  const r = una("SELECT * FROM dispositivi WHERE id=?", id); if (!r) return;
  const s = J<any>(r.stato, {}), prima = { ...s }; let mosso = false;
  for (const [k, v] of Object.entries(nuovo)) {
    if (v === undefined) continue;
    const m = appenaMandati.get(id + "|" + k);
    if (m && Date.now() - m.t < 9000 && JSON.stringify(m.v) !== JSON.stringify(v)) continue;
    if (JSON.stringify(s[k]) !== JSON.stringify(v)) { s[k] = v; mosso = true; }
  }
  const on = online ?? !!r.online, ora = Date.now();
  if (!mosso && on === !!r.online) return;
  fai("UPDATE dispositivi SET stato=?, online=?, cambiato=? WHERE id=?", JSON.stringify(s), on ? 1 : 0, ora, id);
  for (const k of ["temp", "umidita", "potenza"]) if (typeof s[k] === "number") misura(id, k, s[k]);
  cambiato();
  const d = disp({ ...r, stato: JSON.stringify(s), online: on ? 1 : 0 });
  if (mosso) queueMicrotask(() => reagisci(d, prima, s));
}
function misura(dev: string, k: string, v: number) {
  const o = Math.floor(Date.now() / ORA);
  fai("INSERT INTO storico(dev,k,ora,somma,n,minimo,massimo) VALUES(?,?,?,?,1,?,?) ON CONFLICT(dev,k,ora) DO UPDATE SET somma=somma+excluded.somma,n=n+1,minimo=MIN(minimo,excluded.minimo),massimo=MAX(massimo,excluded.massimo)", dev, k, o, v, v, v);
}

/* ================= notifiche sul telefono ================= */
export function chiaviPush() {
  let v = metaJ<any>("vapid", null as any);
  if (!v?.pub) { const k = webpush.generateVAPIDKeys(); v = { pub: k.publicKey, priv: k.privateKey }; scrivi("vapid", v); }
  return v as { pub: string; priv: string };
}
export async function notifica(titolo: string, testo: string, o: { url?: string; tag?: string; uid?: string; urgente?: boolean } = {}) {
  const l = o.uid ? tutte("SELECT * FROM push WHERE uid=?", o.uid) : tutte("SELECT p.* FROM push p JOIN utenti u ON u.id=p.uid WHERE u.attivo=1 AND u.ruolo<>'ospite'");
  const v = chiaviPush(); let ok = 0;
  await Promise.all(l.map(async (s) => {
    try {
      const d: any = webpush.generateRequestDetails({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, JSON.stringify({ title: titolo.slice(0, 90), body: testo.slice(0, 280), url: o.url || "/", tag: o.tag || "" }), { vapidDetails: { subject: origine().replace(/^http:.*/, "https://dama-home.up.railway.app"), publicKey: v.pub, privateKey: v.priv }, TTL: 6 * 3600, urgency: "high" });
      const r = await fetch(d.endpoint, { method: "POST", headers: d.headers, body: d.body, signal: AbortSignal.timeout(15000) });
      if (r.ok) ok++; else if (r.status === 404 || r.status === 410) fai("DELETE FROM push WHERE endpoint=?", s.endpoint);
    } catch (e: any) { console.warn("Notifica non inviata", String(e?.message || e).slice(0, 120)); }
  }));
  return ok;
}

/* ================= account collegati ================= */
type Serv = { obj: any; canale?: CanaleTuya | null; prossimo: number; occupato: boolean; errori: number; ultimo_giro?: number };
const vivi: Record<string, Serv> = {};
export const datiServizio = (id: string) => decifra(una("SELECT dati FROM servizi WHERE id=?", id)?.dati);
export function salvaServizio(id: string, dati: any, stato = "ok", messaggio = "", info: any = null) {
  fai("INSERT INTO servizi(id,dati,stato,messaggio,ultimo,info) VALUES(?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET dati=excluded.dati,stato=excluded.stato,messaggio=excluded.messaggio,ultimo=excluded.ultimo,info=COALESCE(excluded.info,info)", id, cifra(dati), stato, messaggio, Date.now(), info ? JSON.stringify(info) : null);
  cambiato();
}
function segna(id: string, stato: string, messaggio = "") {
  const r = una("SELECT stato,messaggio FROM servizi WHERE id=?", id); if (!r) return;
  fai("UPDATE servizi SET stato=?,messaggio=?,ultimo=CASE WHEN ?='ok' THEN ? ELSE ultimo END WHERE id=?", stato, messaggio, stato, Date.now(), id);
  if (r.stato !== stato || r.messaggio !== messaggio) {
    cambiato();
    if (stato === "errore" && r.stato === "ok") { evento("sistema", `${NOMI_SERVIZI[id]} non risponde`, messaggio); if (!/momento/.test(messaggio)) notifica(`${NOMI_SERVIZI[id]} da controllare`, messaggio, { url: "/#account", tag: "servizio-" + id }); }
  }
}
export function elencoServizi() {
  const m = Object.fromEntries(tutte("SELECT id,stato,messaggio,ultimo,info FROM servizi").map((r) => [r.id, r]));
  const conta1 = (q: string, ...p: any[]) => una<{ n: number }>("SELECT COUNT(*) n FROM dispositivi WHERE " + q, ...p)!.n;
  return ["smartlife", "klarstein", "imou", "smartthings", "cloudedge", "alexa"].map((id) => {
    const r = m[id === "klarstein" ? "smartlife" : id], c = consumo(id), inf = J<any>(r?.info, {});
    return { id, nome: NOMI_SERVIZI[id], collegato: !!r && r.stato !== "attesa", stato: r?.stato || "no", messaggio: r?.messaggio || "", ultimo: r?.ultimo || 0,
      dispositivi: id === "klarstein" ? conta1("servizio='smartlife' AND marca='Klarstein'") : id === "smartlife" ? conta1("servizio='smartlife' AND marca<>'Klarstein'") : conta1("servizio=?", id),
      chiamate: c.tetto && r ? { usate: c.usate, tetto: c.tetto } : null, tempoReale: id === "smartlife" || id === "klarstein" ? !!vivi.smartlife?.canale?.vivo : id === "imou" ? !!inf.avvisi : false, annunci: id === "alexa" ? !!inf.annunci : undefined, voce: id === "alexa" ? !!inf.voce : undefined };
  });
}
export async function accendiServizio(id: string) {
  const c = datiServizio(id); if (!c) return;
  vivi[id]?.canale?.chiudi();
  const s: Serv = { obj: null, prossimo: 0, occupato: false, errori: 0 };
  if (id === "smartlife") { s.obj = new Tuya(c.id, c.segreto, c.regione); s.canale = new CanaleTuya(c.id, c.segreto, c.regione, eventoTuya, () => cambiato()); }
  else if (id === "imou") s.obj = new Imou(c.id, c.segreto, c.regione);
  else if (id === "smartthings") { if (!c.accesso) return; s.obj = new SmartThings(c, (x) => salvaServizio("smartthings", x)); }
  else if (id === "cloudedge") s.obj = new CloudEdge(c);
  else return;
  vivi[id] = s;
}
export async function spegniServizio(id: string) {
  if (id === "imou" && vivi.imou) await vivi.imou.obj.avvisi(null).catch(() => {});
  vivi[id]?.canale?.chiudi(); delete vivi[id];
  if (id === "cloudedge") spegniCloudEdge();
  fai("DELETE FROM servizi WHERE id=?", id); fai("DELETE FROM dispositivi WHERE servizio=?", id); fai("DELETE FROM scene WHERE origine=?", id);
  evento("sistema", `${NOMI_SERVIZI[id]} scollegato`);
}
/** Collega un account: prova subito le chiavi, e le salva solo se funzionano. */
export async function collega(id: string, b: any) {
  const pul = (x: any) => String(x || "").trim();
  if (id === "smartlife") {
    const c = { id: pul(b.id), segreto: pul(b.segreto), regione: pul(b.regione) || "eu" };
    if (c.id.length < 10 || c.segreto.length < 20) throw new Errore("Controlla Access ID e Access Secret: vanno copiati per intero.");
    const t = new Tuya(c.id, c.segreto, c.regione), l = await t.elenco();
    salvaServizio(id, c); await accendiServizio(id); await leggiTuya(vivi.smartlife, l);
    if (!l.length) throw new Errore("Le chiavi sono giuste, ma non vedo dispositivi. Nel progetto Tuya apri «Devices», poi «Link App Account», e inquadra il codice QR con l'app Smart Life.", 422, { quasi: true });
  } else if (id === "imou") {
    const c = { id: pul(b.id), segreto: pul(b.segreto), regione: pul(b.regione) || "fk", gancio: nuovoId() + nuovoId() };
    if (c.id.length < 6 || c.segreto.length < 10) throw new Errore("Controlla App ID e App Secret: vanno copiati per intero.");
    const im = new Imou(c.id, c.segreto, c.regione), l = await im.elenco();
    salvaServizio(id, c); await accendiServizio(id);
    if (SU_RAILWAY || env.IMOU_API) await im.avvisi(`${origine()}/ganci/imou/${c.gancio}`).then(() => fai("UPDATE servizi SET info=? WHERE id='imou'", JSON.stringify({ avvisi: true }))).catch((e: any) => console.warn("Avvisi Imou non attivati:", e.message));
    await leggiImou(vivi.imou, l, true);
    if (!l.length) throw new Errore("Le chiavi sono giuste, ma su questo account Imou non ci sono dispositivi.", 422, { quasi: true });
  } else if (id === "cloudedge") {
    const c = { email: pul(b.email), password: String(b.password || ""), paese: "IT" };
    if (!/^\S+@\S+\.\S+$/.test(c.email) || c.password.length < 4) throw new Errore("Scrivi email e password dell'account CloudEdge.");
    const ce = new CloudEdge(c); await ce.accedi();
    salvaServizio(id, c); await accendiServizio(id); await leggiCE(vivi.cloudedge);
  } else if (id === "smartthings") {
    const pat = pul(b.codice); if (!/^[0-9a-f-]{30,60}$/i.test(pat)) throw new Errore("Il codice di SmartThings è una fila di lettere e numeri con i trattini: copialo per intero.");
    const ritorno = `${origine()}/ganci/smartthings`, a = await creaAppST(pat, ritorno), attesa = nuovoId() + nuovoId();
    salvaServizio(id, { ...a, attesa, ritorno }, "attesa", "Manca l'ultimo passo: dai il permesso sulla pagina di Samsung.");
    return { vai: paginaPermesso(a.clientId, ritorno, attesa) };
  } else if (id === "alexa") {
    const c = { ...(datiServizio("alexa") || {}), token: pul(b.token), altoparlante: pul(b.altoparlante), routine: Array.isArray(b.routine) ? b.routine.slice(0, 20) : [] };
    if (!c.token || !c.altoparlante) throw new Errore("Servono il token e il nome dell'altoparlante di Voice Monkey.");
    await annuncia(c, "Ciao, sono Dama Home. Alexa è collegata.");
    const inf = J<any>(una("SELECT info FROM servizi WHERE id='alexa'")?.info, {});
    salvaServizio(id, c, "ok", "", { ...inf, annunci: true });
  } else throw new Errore("Servizio sconosciuto.");
  evento("sistema", `${NOMI_SERVIZI[id]} collegato`);
  fine_prova();
  return { ok: true };
}
/** Quando arriva il primo account vero, la casa di prova se ne va da sola. */
function fine_prova() { if (meta("prova") === "1") { togliProva(); evento("sistema", "Casa di prova tolta", "Ora ci sono i tuoi dispositivi veri."); } }
export async function ritornoST(codice: string, stato: string) {
  const c = datiServizio("smartthings");
  if (!c?.attesa || c.attesa !== stato) throw new Errore("Questo collegamento è scaduto: ripeti il collegamento dall'app.");
  const t = await scambia(c, { grant_type: "authorization_code", code: codice, redirect_uri: c.ritorno });
  delete c.attesa; salvaServizio("smartthings", { ...c, ...t }); await accendiServizio("smartthings");
  await leggiST(vivi.smartthings, true); evento("sistema", "SmartThings collegato"); fine_prova();
}

/* ================= lettura dei servizi ================= */
async function leggiTuya(s: Serv, gia?: any[]) {
  const t = s.obj as Tuya, l = gia || (await t.elenco()), noti = new Map(tutte("SELECT id,mappa FROM dispositivi WHERE servizio='smartlife'").map((r) => [r.id, r.mappa]));
  const nuovi = l.filter((d) => !noti.has("smartlife:" + d.id) || Date.now() - Number(meta("spec:" + d.id, "0")) > 7 * GIORNO);
  if (nuovi.length) {
    let stanze: Record<string, string> = {};
    const case_ = [...new Set(l.map((d) => d.owner_id).filter(Boolean))].slice(0, 3) as string[];
    for (const c of case_) { stanze = { ...stanze, ...(await t.stanze(String(c)).catch(() => ({}))) }; await sceneTuya(t, String(c)).catch(() => {}); }
    const pronti: Disp[] = [];
    for (let i = 0; i < nuovi.length; i += 4) await Promise.all(nuovi.slice(i, i + 4).map(async (d) => {
      const spec = await t.specifiche(d.id).catch((e) => { if (e.dati?.rete) throw e; return { category: d.category, functions: [], status: [] }; });
      const x = descriviTuya(d, spec); scrivi("spec:" + d.id, String(Date.now()));
      pronti.push({ id: "smartlife:" + d.id, servizio: "smartlife", rif: d.id, nome: d.name, online: !!d.online, stanza: stanze[d.id] || "", ...x, stato: statoTuya(d.status, x.mappa) });
    }));
    salvaDisp(pronti, "smartlife", false);
  }
  const ora = Date.now();
  for (const d of l) { const id = "smartlife:" + d.id; if (noti.has(id)) { aggiorna(id, statoTuya(d.status, J(noti.get(id), {})), !!d.online); fai("UPDATE dispositivi SET visto=?, nome=? WHERE id=?", ora, d.name, id); } }
  fai("DELETE FROM dispositivi WHERE servizio='smartlife' AND visto<?", ora - 3 * GIORNO);
}
async function sceneTuya(t: Tuya, casaId: string) {
  for (const s of await t.scene(casaId)) fai("INSERT INTO scene(id,nome,icona,azioni,origine,rif,preferita,ordine) VALUES(?,?,?,?,?,?,0,50) ON CONFLICT(id) DO UPDATE SET nome=excluded.nome", "sl:" + s.scene_id, s.name, "scena", "[]", "smartlife", JSON.stringify({ casa: casaId, scena: s.scene_id }));
}
function eventoTuya(m: any) {
  const b = m.bizData || m, id = "smartlife:" + (b.devId || m.devId);
  const cod = b.properties || m.status || b.status;
  if (Array.isArray(cod)) { const mp = mappaDi(id); aggiorna(id, statoTuya(cod.map((x: any) => ({ code: x.code, value: x.value })), mp), true); if (cod.some((x: any) => /doorbell_(active|pic|ring)|alarm_message/.test(x.code) && /doorbell/.test(x.code))) campanello(id); return; }
  if (/online/i.test(m.bizCode || "")) aggiorna(id, {}, true); else if (/offline/i.test(m.bizCode || "")) aggiorna(id, {}, false);
  else if (/bind|add|delete/i.test(m.bizCode || "") && vivi.smartlife) vivi.smartlife.prossimo = Date.now() + 5000;
}
async function leggiImou(s: Serv, gia?: any[], tutto = false) {
  const im = s.obj as Imou, l = (gia || (await im.elenco())).flatMap(descriviImou);
  const vecchi = new Set(tutte("SELECT id FROM dispositivi WHERE servizio='imou'").map((r) => r.id));
  salvaDisp(l, "imou");
  for (const d of l) if (d.online && (tutto || !vecchi.has(d.id) || Date.now() - Number(meta("letto:" + d.id, "0")) > 6 * ORA)) await leggiUnoImou(d.id, d.mappa).catch(() => {});
}
async function leggiUnoImou(id: string, m: any) { const q = LETTURE(m); scrivi("letto:" + id, String(Date.now())); if (q.length) aggiorna(id, statoImou(await vivi.imou.obj.leggi(m, q), m)); }
async function leggiST(s: Serv, tutto = false) {
  const st = s.obj as SmartThings;
  if (tutto || Date.now() - Number(meta("st_stanze_t", "0")) > GIORNO) {
    scrivi("st_stanze", await st.stanze().catch(() => ({}))); scrivi("st_stanze_t", String(Date.now()));
    for (const x of await st.scene().catch(() => [])) fai("INSERT INTO scene(id,nome,icona,azioni,origine,rif,preferita,ordine) VALUES(?,?,?,?,?,?,0,60) ON CONFLICT(id) DO UPDATE SET nome=excluded.nome", "st:" + x.sceneId, x.sceneName, "scena", "[]", "smartthings", JSON.stringify({ scena: x.sceneId }));
  }
  const stanze = metaJ("st_stanze", {} as any);
  salvaDisp((await st.elenco()).map((d: any) => descriviST(d, stanze)).filter(Boolean) as Disp[], "smartthings");
}
async function leggiCE(s: Serv) { salvaDisp((await (s.obj as CloudEdge).elenco()).map(descriviCE), "cloudedge"); }

const LEGGI: Record<string, (s: Serv) => Promise<void>> = { smartlife: leggiTuya, imou: leggiImou, smartthings: leggiST, cloudedge: leggiCE };
function ogniQuanto(id: string, s: Serv) {
  if (id === "smartlife") return s.canale?.vivo ? passo(id, 60_000, 30 * MIN) : passo(id, 10_000, haSensori() ? 5 * MIN : 15 * MIN);
  if (id === "smartthings") return passo(id, 10_000, 3 * MIN);
  if (id === "imou") return passo(id, 60_000, 20 * MIN);
  return qualcunoGuarda() ? 60_000 : 20 * MIN;
}
const haSensori = () => !!una("SELECT 1 FROM dispositivi WHERE servizio='smartlife' AND tipo='sensore' LIMIT 1");
export async function giroServizi(subito?: string) {
  await Promise.all(Object.entries(vivi).map(async ([id, s]) => {
    if (subito && subito !== id) return;
    if (s.occupato || (!subito && Date.now() < s.prossimo)) return;
    s.occupato = true;
    try { await LEGGI[id](s); s.errori = 0; segna(id, "ok"); }
    catch (e: any) { s.errori++; if (s.errori > 1 || !e?.dati?.rete) segna(id, "errore", e instanceof Errore ? e.message : "Errore imprevisto: riprovo da solo."); if (!(e instanceof Errore)) console.error(id, e); if (subito) throw e; }
    finally { s.occupato = false; s.ultimo_giro = Date.now(); s.prossimo = Date.now() + (s.errori ? Math.min(30 * MIN, 15_000 * 2 ** Math.min(s.errori, 7)) : ogniQuanto(id, s)); }
  }));
}
/** Quando si apre l'app si riparte subito al ritmo veloce, senza aspettare il giro lento. */
export function sveglia() { for (const [id, s] of Object.entries(vivi)) if (!s.errori) s.prossimo = Math.min(s.prossimo, (s.ultimo_giro || 0) + ogniQuanto(id, s)); }

/* ================= comandi ================= */
const PERICOLO = (d: any, k: string, v: any) => (d.tipo === "serratura" && v === "unlock") || (d.tipo === "cancello" && ((k === "apri" && v === "open") || (k === "acceso" && v))) ? `Vuoi davvero aprire «${d.nome}»?` : d.tipo === "riscaldamento" && k === "acceso" && v && ["fuori", "vacanza"].includes(modo()) ? `Non c'è nessuno in casa. Vuoi accendere lo stesso «${d.nome}»?` : "";
export async function comanda(id: string, k: string, v: any, o: { chi?: string; conferma?: boolean; muto?: boolean } = {}) {
  const r = una("SELECT * FROM dispositivi WHERE id=?", id); if (!r) throw new Errore("Dispositivo non trovato.", 404);
  const d = disp(r), m = J<any>(r.mappa, {}), c = d.comandi.find((x) => x.k === k);
  if (!c) throw new Errore(`«${d.nome}» non ha questo comando.`);
  if (c.t === "cursore") { v = Number(v); if (!Number.isFinite(v)) throw new Errore("Valore non valido."); v = Math.max(c.min ?? 0, Math.min(c.max ?? 100, v)); }
  if (c.t === "interruttore") v = v === "cambia" ? !d.stato[k] : !!v;
  if ((c.t === "scelta" || c.t === "pulsanti") && !c.opz.some((x: any) => String(x.v) === String(v))) throw new Errore("Valore non previsto.");
  if (c.t === "colore") { v = { h: ((Math.round(Number(v?.h) || 0) % 360) + 360) % 360, s: Math.max(0, Math.min(100, Math.round(v?.s ?? 100))), v: Math.max(1, Math.min(100, Math.round(v?.v ?? 100))) }; }
  const p = PERICOLO(d, k, v); if (p && !o.conferma) throw new Errore(p, 428, { conferma: true });
  if (!d.online && d.servizio !== "cloudedge") throw new Errore(`«${d.nome}» è scollegato: controlla che sia acceso e che il Wi-Fi funzioni.`, 409);
  const tempo = ["ptz"].includes(k) || c.t === "pulsanti";
  if (!tempo) appenaMandati.set(id + "|" + k, { v, t: Date.now() });
  try {
    if (d.servizio === "smartlife") await vivi.smartlife.obj.comanda(d.rif, comandiTuya(k, v, m, d.stato));
    else if (d.servizio === "imou") {
      const im = vivi.imou.obj as Imou;
      if (k === "ptz") { if (v !== "ferma") await im.muovi(m, v); }
      else if (k === "sirena") await im.servizio(m, v === "suona" ? "detection.siren.start" : "detection.siren.stop", v === "suona" ? { clientLocalTime: new Date().toISOString().slice(0, 19) } : {});
      else await im.imposta(m, m.prop[k], v);
    } else if (d.servizio === "smartthings") await vivi.smartthings.obj.comanda(d.rif, comandiST(k, v, m, d.stato));
    else if (d.servizio === "cloudedge") await vivi.cloudedge.obj.comanda(m.sn, m.cod[k], v ? 1 : 0);
    else if (d.servizio === "prova") await comandaProva(d, k, v);
  } catch (e) { appenaMandati.delete(id + "|" + k); throw e instanceof TypeError ? new Errore("Il servizio non è collegato in questo momento.", 503) : e; }
  const s: any = {};
  if (!tempo) { s[k] = v; if (["luminosita", "colore", "bianco"].includes(k)) { s.acceso = true; appenaMandati.set(id + "|acceso", { v: true, t: Date.now() }); } if (k === "colore") s.modoLuce = "colour"; if (k === "bianco") s.modoLuce = "white"; }
  if (k === "apri") { if (v === "open") s.posizione = 100; if (v === "close") s.posizione = 0; if (d.tipo === "cancello") s.aperto = v === "open"; }
  if (k === "serratura") s.chiusa = v === "lock";
  aggiorna(id, s);
  if (!o.muto && k !== "ptz") evento("comando", `${d.nome}: ${inParole(c, v)}`, o.chi ? `Da ${o.chi}` : "", { dev: id });
  if (vivi[d.servizio] && !vivi[d.servizio].canale?.vivo) vivi[d.servizio].prossimo = Math.min(vivi[d.servizio].prossimo, Date.now() + (d.servizio === "imou" ? 60_000 : 10_000));
  return dispositivo(id)!;
}
export function inParole(c: any, v: any) {
  if (c.k === "acceso") return v ? "acceso" : "spento";
  if (c.t === "interruttore") return `${c.n.toLowerCase()} ${v ? "attivo" : "spento"}`;
  if (c.t === "colore") return "colore cambiato";
  if (c.t === "scelta" || c.t === "pulsanti") return (c.opz.find((x: any) => String(x.v) === String(v))?.n || String(v)).toLowerCase();
  return `${c.n.toLowerCase()} ${String(v).replace(".", ",")}${c.u || ""}`;
}

/* ================= scene ================= */
export const scena = (r: any) => ({ id: r.id, nome: r.nome, icona: r.icona, azioni: J<any[]>(r.azioni, []), origine: r.origine || "", preferita: !!r.preferita, usata: r.usata });
export const scene = () => tutte("SELECT * FROM scene ORDER BY ordine,nome COLLATE NOCASE").map(scena);
export async function esegui(azioni: any[], chi: string, contesto = ""): Promise<{ ok: number; errori: string[] }> {
  let ok = 0; const errori: string[] = [];
  const una_ = async (a: any) => {
    try {
      if (a.t === "dispositivo") await comanda(a.id, a.k, a.v, { chi, conferma: true, muto: true });
      else if (a.t === "gruppo") { const l = dispositivi().filter((d) => d.online && (a.tipo === "luci" ? d.tipo === "luce" : a.tipo === "clima" ? /clima|termostato|riscaldamento|ventilatore/.test(d.tipo) : /luce|presa|interruttore|clima|ventilatore|riscaldamento|tv|purificatore|umidificatore|deumidificatore/.test(d.tipo)) && (!a.stanza || d.stanza === a.stanza) && d.comandi.some((c) => c.k === "acceso") && !!d.stato.acceso !== !!a.v); await Promise.all(l.map((d) => comanda(d.id, "acceso", !!a.v, { chi, conferma: true, muto: true }).catch((e) => errori.push(e.message)))); }
      else if (a.t === "scena") await avviaScena(a.id, chi);
      else if (a.t === "modo") await cambiaModo(a.v, chi);
      else if (a.t === "notifica") { evento("avviso", a.titolo || "Dama Home", a.testo || contesto); await notifica(a.titolo || "Dama Home", a.testo || contesto); }
      else if (a.t === "alexa") await alexaDice(a.testo || contesto);
      else if (a.t === "routine") await alexaRoutine(a.id);
      else if (a.t === "attesa") await attendi(Math.min(120, Number(a.s) || 1) * 1000);
      ok++;
    } catch (e: any) { errori.push(e.message || "Errore"); }
  };
  let gruppo: any[] = [];
  for (const a of azioni) { if (a.t === "attesa") { await Promise.all(gruppo.map(una_)); gruppo = []; await una_(a); } else gruppo.push(a); }
  await Promise.all(gruppo.map(una_));
  return { ok, errori };
}
export async function avviaScena(id: string, chi: string) {
  const r = una("SELECT * FROM scene WHERE id=?", id); if (!r) throw new Errore("Scena non trovata.", 404);
  const s = scena(r), rif = J<any>(r.rif, null); let esito = { ok: 1, errori: [] as string[] };
  if (s.origine === "smartlife") await vivi.smartlife.obj.avviaScena(rif.casa, rif.scena);
  else if (s.origine === "smartthings") await vivi.smartthings.obj.avviaScena(rif.scena);
  else esito = await esegui(s.azioni, chi, s.nome);
  fai("UPDATE scene SET usata=? WHERE id=?", Date.now(), id);
  evento("scena", `Scena «${s.nome}»`, esito.errori.length ? `Avviata. Non riuscito: ${esito.errori[0]}` : `Avviata da ${chi}`);
  if (s.origine && vivi[s.origine]) vivi[s.origine].prossimo = Date.now() + 3000;
  return esito;
}
export async function cambiaModo(m: string, chi: string) {
  if (!MODI[m]) throw new Errore("Modalità sconosciuta.");
  if (modo() === m) return;
  scrivi("modo", m); scrivi("modo_da", String(Date.now())); evento("modo", `Casa in modalità «${MODI[m]}»`, `Da ${chi}`);
  const s = metaJ<any>("scene_modo", {})[m];
  if (s && una("SELECT 1 FROM scene WHERE id=?", s)) avviaScena(s, chi).catch(() => {});
  if (["fuori", "vacanza"].includes(m)) { const a = dispositivi().filter((d) => d.stato.aperto === true); if (a.length) notifica("Attenzione: qualcosa è aperto", a.map((d) => d.nome).join(", ")); }
}

/* ================= Alexa ================= */
export async function alexaDice(testo: string) { const c = datiServizio("alexa"); if (!c?.token) throw new Errore("Alexa non è collegata agli annunci: apri Account collegati, Alexa."); return annuncia(c, testo); }
export async function alexaRoutine(id: string) { const c = datiServizio("alexa"); if (!c?.token) throw new Errore("Alexa non è collegata alle routine: apri Account collegati, Alexa."); return routine(c, id); }

/* ================= reazioni: guardia, citofono, automazioni ================= */
const ultimiAvvisi = new Map<string, number>();
const nonTroppo = (k: string, ms: number) => { const t = ultimiAvvisi.get(k) || 0; if (Date.now() - t < ms) return false; ultimiAvvisi.set(k, Date.now()); return true; };
export const guardiaAttiva = () => ["fuori", "vacanza"].includes(modo()) || (modo() === "notte" && metaJ<any>("opzioni", {}).guardiaNotte !== false);
export function campanello(id: string) {
  const d = dispositivo(id); if (!d || !nonTroppo("camp:" + id, 15_000)) return;
  evento("campanello", `Suonano: ${d.nome}`, "Hanno suonato al citofono", { dev: id }); invia({ campanello: id, nome: d.nome });
  notifica("🔔 Suonano al citofono", d.nome, { url: "/#dispositivo/" + encodeURIComponent(id), tag: "citofono" });
  const o = metaJ<any>("opzioni", {}); if (o.alexaCitofono !== false && datiServizio("alexa")?.token) alexaDice(`Suonano al citofono: ${d.nome}`).catch(() => {});
  regolePer(d, "campanello", true);
}
export function avvisoTelecamera(id: string, tipo: string, testo: string) {
  const d = dispositivo(id); if (!d) return;
  if (tipo === "campanello") return campanello(id);
  aggiorna(id, { ultimoMovimento: Date.now() });
  if (nonTroppo(`ev:${id}:${tipo}`, 60_000)) evento(tipo, `${d.nome}: ${testo.toLowerCase()}`, "", { dev: id });
  if (tipo === "allarme" || (d.guardia && guardiaAttiva())) allarme(d, testo);
  regolePer(d, "movimento", true); if (tipo === "persona") regolePer(d, "persona", true);
}
function allarme(d: D, testo: string) {
  if (!nonTroppo("all:" + d.id, 2 * MIN)) return;
  evento("allarme", `${d.nome}: ${testo.toLowerCase()}`, `Casa in modalità «${MODI[modo()]}»`, { dev: d.id }); invia({ allarme: d.id, nome: d.nome, testo });
  notifica("🚨 " + testo, `${d.nome}${d.stanza ? " · " + d.stanza : ""}`, { url: "/#dispositivo/" + encodeURIComponent(d.id), tag: "allarme-" + d.id });
  const o = metaJ<any>("opzioni", {}); if (o.alexaAllarme && datiServizio("alexa")?.token) alexaDice(`Attenzione. ${testo}. ${d.nome}.`).catch(() => {});
}
function reagisci(d: D, prima: any, s: any) {
  if (s.suonato && s.suonato !== prima.suonato) campanello(d.id);
  for (const [k, t] of [["fumo", "Fumo rilevato"], ["gas", "Gas rilevato"], ["acqua", "Perdita d'acqua"]]) if (s[k] && !prima[k]) allarme(d, t);
  if (s.aperto && !prima.aperto) { if (nonTroppo("ap:" + d.id, 20_000)) evento("apertura", `${d.nome}: aperto`, "", { dev: d.id }); if (d.guardia && guardiaAttiva()) allarme(d, "Aperto mentre la casa è protetta"); }
  if (s.movimento && !prima.movimento && d.guardia && guardiaAttiva()) allarme(d, "Movimento in casa");
  if (typeof s.batteria === "number" && s.batteria <= 15 && (prima.batteria ?? 100) > 15) { evento("avviso", `${d.nome}: batteria scarica`, `È al ${s.batteria}%`, { dev: d.id }); notifica("Batteria scarica", `${d.nome} è al ${s.batteria}%`); }
  if (/run|lavaggio/i.test(prima.lavoro || "") && s.lavoro && !/run|pause/i.test(s.lavoro)) { evento("avviso", `${d.nome} ha finito`, "", { dev: d.id }); notifica("Ha finito", `${d.nome} ha finito il programma`); }
  for (const k of new Set([...Object.keys(s), ...Object.keys(prima)])) if (JSON.stringify(s[k]) !== JSON.stringify(prima[k])) regolePer(d, k, s[k], prima[k]);
}

/* ================= automazioni ================= */
export const regola = (r: any) => ({ id: r.id, nome: r.nome, attiva: !!r.attiva, quando: J<any>(r.quando, {}), se: J<any>(r.se, {}), azioni: J<any[]>(r.azioni, []), ultima: r.ultima });
export const regole = () => tutte("SELECT * FROM regole ORDER BY creata").map(regola);
function condizioni(se: any) {
  if (se?.modi?.length && !se.modi.includes(modo())) return false;
  if (se?.dalle && se?.alle) { const o = minuti(oraRoma()), a = minuti(se.dalle), b = minuti(se.alle); if (a <= b ? o < a || o >= b : o < a && o >= b) return false; }
  if (se?.buio) { const s = sole(); const o = Date.now(); if (s && o > s.alba && o < s.tramonto) return false; }
  return true;
}
async function scatta(r: ReturnType<typeof regola>, perche: string) {
  if (!condizioni(r.se)) return;
  fai("UPDATE regole SET ultima=? WHERE id=?", Date.now(), r.id);
  const e = await esegui(r.azioni, `l'automazione «${r.nome}»`, perche);
  evento("automazione", `Automazione «${r.nome}»`, e.errori.length ? `${perche}. Non riuscito: ${e.errori[0]}` : perche);
}
function regolePer(d: D, k: string, v: any, prima?: any) {
  for (const r of regole()) {
    const q = r.quando; if (!r.attiva || q.t !== "dispositivo" || q.id !== d.id || q.k !== k) continue;
    if (r.ultima && Date.now() - r.ultima < (q.pausa ?? 30) * 1000) continue;
    const vero = (x: any) => (q.op === ">" ? Number(x) > Number(q.v) : q.op === "<" ? Number(x) < Number(q.v) : String(x) === String(q.v));
    if (vero(v) && (prima === undefined || !vero(prima))) scatta(r, d.nome).catch(() => {});
  }
}
/** Alba e tramonto di oggi per la posizione della casa (formula NOAA). */
export function sole(t = Date.now(), c: { lat: number | null; lon: number | null } = casa()) {
  if (c.lat == null) return null;
  const R = Math.PI / 180, g = giornoRoma(t), base = Date.parse(g + "T12:00:00Z"), n = Math.floor((base - Date.UTC(+g.slice(0, 4), 0, 0)) / GIORNO), a = (2 * Math.PI / 365) * (n - 1);
  const eq = 229.18 * (0.000075 + 0.001868 * Math.cos(a) - 0.032077 * Math.sin(a) - 0.014615 * Math.cos(2 * a) - 0.040849 * Math.sin(2 * a));
  const de = 0.006918 - 0.399912 * Math.cos(a) + 0.070257 * Math.sin(a) - 0.006758 * Math.cos(2 * a) + 0.000907 * Math.sin(2 * a) - 0.002697 * Math.cos(3 * a) + 0.00148 * Math.sin(3 * a);
  const h = Math.acos(Math.max(-1, Math.min(1, Math.cos(90.833 * R) / (Math.cos(c.lat! * R) * Math.cos(de)) - Math.tan(c.lat! * R) * Math.tan(de)))) / R;
  const z = Date.parse(g + "T00:00:00Z");
  return { alba: z + (720 - 4 * (c.lon! + h) - eq) * MIN, tramonto: z + (720 - 4 * (c.lon! - h) - eq) * MIN };
}
function orologio() {
  const o = oraRoma(), g = giornoRoma(), w = settimanaRoma(), s = sole();
  for (const r of regole()) {
    const q = r.quando; if (!r.attiva) continue;
    let ora = "";
    if (q.t === "una") { if (Date.now() >= q.il) { fai("DELETE FROM regole WHERE id=?", r.id); if (Date.now() - q.il < ORA) scatta(r, "Come mi avevi chiesto").catch(() => {}); else cambiato(); } continue; }
    if (q.t === "orario") ora = q.ora; else if ((q.t === "alba" || q.t === "tramonto") && s) ora = oraRoma(s[q.t as "alba" | "tramonto"] + (Number(q.scarto) || 0) * MIN); else continue;
    if (ora !== o || (q.giorni?.length && !q.giorni.includes(w))) continue;
    const k = `scatto:${r.id}`; if (meta(k) === g + o) continue; scrivi(k, g + o);
    scatta(r, q.t === "orario" ? `Sono le ${o}` : q.t === "alba" ? "È l'alba" : "È il tramonto").catch(() => {});
  }
}
/** In vacanza accende e spegne qualche luce la sera, come se ci fosse qualcuno. */
function finta() {
  if (modo() !== "vacanza" || metaJ<any>("opzioni", {}).presenza === false) return;
  const s = sole(), t = Date.now(), o = minuti(oraRoma()); const sera = s ? t > s.tramonto && o < 23 * 60 + 40 : o > 18 * 60 && o < 23 * 60 + 40;
  if (t < Number(meta("finta_t", "0"))) return;
  scrivi("finta_t", String(t + (15 + Math.random() * 30) * MIN));
  const l = dispositivi().filter((d) => d.tipo === "luce" && d.online); if (!l.length) return;
  if (!sera) { const acc = metaJ<string[]>("finte", []); for (const id of acc) comanda(id, "acceso", false, { chi: "Vacanza" }).catch(() => {}); if (acc.length) scrivi("finte", []); return; }
  const d = l[Math.floor(Math.random() * l.length)], acc = new Set(metaJ<string[]>("finte", [])); d.stato.acceso ? acc.delete(d.id) : acc.add(d.id); scrivi("finte", [...acc]);
  comanda(d.id, "acceso", !d.stato.acceso, { chi: "Vacanza" }).catch(() => {});
}
/** Scadenze, faccende e manutenzioni: un promemoria la mattina. */
function promemoria() {
  const g = giornoRoma(); if (minuti(oraRoma()) < 8 * 60 + 30 || meta("promemoria") === g) return; scrivi("promemoria", g);
  const dom = giornoRoma(Date.now() + GIORNO), l = tutte("SELECT * FROM voci WHERE fatto=0 AND tipo IN ('scadenza','faccenda','manutenzione')").map((v) => ({ ...J<any>(v.dati, {}), tipo: v.tipo }));
  const oggi = l.filter((v) => v.data && v.data <= g), presto = l.filter((v) => v.data === dom && v.tipo === "scadenza");
  if (oggi.length) notifica("Da fare oggi in casa", oggi.map((v) => v.nome).slice(0, 5).join(", "), { url: "/#gestione" });
  if (presto.length) notifica("Scade domani", presto.map((v) => v.nome).join(", "), { url: "/#gestione/scadenza" });
}
/* consumo: potenza × tempo */
let ultimaEnergia = Date.now();
function energia() {
  const ora = Date.now(), h = Math.min(5 * MIN, ora - ultimaEnergia) / ORA; ultimaEnergia = ora;
  const o = Math.floor(ora / ORA);
  for (const d of dispositivi(true)) if (typeof d.stato.potenza === "number" && d.stato.potenza > 0 && d.online) fai("INSERT INTO storico(dev,k,ora,somma,n,minimo,massimo) VALUES(?,'wh',?,?,1,0,0) ON CONFLICT(dev,k,ora) DO UPDATE SET somma=somma+excluded.somma", d.id, o, d.stato.potenza * h);
}
export function grafico(k: string, dev: string | null, giorni: number) {
  const da = Math.floor(Date.now() / ORA) - giorni * 24 + 1;
  return dev ? tutte("SELECT ora, somma/n AS v, minimo, massimo, somma FROM storico WHERE dev=? AND k=? AND ora>=? ORDER BY ora", dev, k, da) : tutte("SELECT ora, SUM(somma) AS v FROM storico WHERE k=? AND ora>=? GROUP BY ora ORDER BY ora", k, da);
}

/* ================= telecamere ================= */
const FOTO = join(DATI, "foto");
export const fileFoto = (id: string) => join(FOTO, Buffer.from(id).toString("base64url") + ".jpg");
export const etaFoto = (id: string) => (existsSync(fileFoto(id)) ? Math.round(statSync(fileFoto(id)).mtimeMs) : 0);
export async function scattaFoto(id: string) {
  const d = dispositivo(id); if (!d) throw new Errore("Telecamera non trovata.", 404);
  if (d.servizio === "imou") { writeFileSync(fileFoto(id), await vivi.imou.obj.foto(mappaDi(id))); cambiato(); return etaFoto(id); }
  throw new Errore("Questa telecamera non manda foto su richiesta: apri la diretta.");
}
export async function diretta(id: string): Promise<{ url?: string; attesa?: boolean; nota?: string; prova?: boolean }> {
  const d = dispositivo(id); if (!d) throw new Errore("Telecamera non trovata.", 404);
  if (d.servizio === "prova") return { prova: true };
  if (d.stato.privacy) throw new Errore("La telecamera è in privacy: spegni la privacy per vederla.");
  if (d.servizio === "imou") return { url: await vivi.imou.obj.diretta(mappaDi(id)), nota: "Imou regala 2 GB di video al mese: la diretta si ferma da sola dopo 2 minuti." };
  if (d.servizio === "smartlife") { const u = await vivi.smartlife.obj.video(d.rif); if (!u) throw new Errore("Smart Life non ha dato l'indirizzo della diretta."); return { url: u }; }
  if (d.servizio === "cloudedge") { const r = await vivi.cloudedge.obj.diretta(d.rif); if (r.finita && !r.pronta) throw new Errore("La telecamera CloudEdge non ha risposto. Apri una volta la diretta nell'app CloudEdge e riprova.", 502); return r.pronta ? { url: `/api/ce/${encodeURIComponent(d.rif)}/index.m3u8` } : { attesa: true }; }
  throw new Errore("La diretta di questa telecamera non è disponibile.");
}
export const cartellaCE = async (sn: string) => (await vivi.cloudedge.obj.diretta(sn)).cartella as string;
export const gancioImou = (chiave: string, b: any) => {
  const c = datiServizio("imou"); if (!c || c.gancio !== chiave) return false;
  for (const x of Array.isArray(b) ? b : [b]) { const m = messaggioImou(x); if (!m) continue; const id = [`imou:${m.id}:${m.canale}`, `imou:${m.id}`].find((y) => dispositivo(y)); if (!id) continue; if (m.tipo === "stato") aggiorna(id, {}, m.online); else avvisoTelecamera(id, m.tipo, m.testo); }
  return true;
};

/* ================= casa di prova ================= */
export function mettiProva() {
  scrivi("prova", "1"); salvaDisp(dispositiviProva(), "prova");
  fai("UPDATE dispositivi SET preferito=1 WHERE servizio='prova' AND rif IN ('salotto-luce','cucina-luce','clima','presa')");
  evento("sistema", "Casa di prova aperta", "Sono dispositivi finti, per provare l'app.");
}
export function togliProva() { scrivi("prova", "0"); fai("DELETE FROM dispositivi WHERE servizio='prova'"); fai("DELETE FROM stanze WHERE nome NOT IN (SELECT COALESCE(stanzaMia,stanza) FROM dispositivi)"); cambiato(); }

/* ================= avvio ================= */
export async function avvia() {
  for (const r of tutte("SELECT id FROM servizi")) await accendiServizio(r.id).catch((e) => console.error(r.id, e.message));
  if (!una("SELECT 1 FROM scene LIMIT 1")) {
    const sc: [string, string, string, any[]][] = [
      ["buongiorno", "Buongiorno", "sole", [{ t: "modo", v: "casa" }]],
      ["esco", "Esco di casa", "porta", [{ t: "gruppo", tipo: "tutto", v: false }, { t: "modo", v: "fuori" }]],
      ["rientro", "Sono a casa", "casa", [{ t: "modo", v: "casa" }]],
      ["buonanotte", "Buonanotte", "luna", [{ t: "gruppo", tipo: "luci", v: false }, { t: "modo", v: "notte" }]],
      ["film", "Serata film", "film", []],
    ];
    sc.forEach(([id, n, i, a], o) => fai("INSERT INTO scene(id,nome,icona,azioni,origine,preferita,ordine) VALUES(?,?,?,?,'',?,?)", id, n, i, JSON.stringify(a), a.length ? 1 : 0, o));
  }
  const giro = async () => { try { await giroServizi(); } catch (e) { console.error("giro", e); } setTimeout(giro, 2000); };
  giro();
  setInterval(() => { try { orologio(); } catch (e) { console.error("orologio", e); } }, 10_000);
  setInterval(() => { try { finta(); promemoria(); energia(); if (meta("prova") === "1") for (const [id, s] of battitoProva(dispositivi(true).filter((d) => d.servizio === "prova"))) aggiorna(id, s); } catch (e) { console.error("minuto", e); } }, 60_000);
  setInterval(() => { fai("DELETE FROM storico WHERE ora<?", Math.floor(Date.now() / ORA) - 24 * 400); fai("DELETE FROM sessioni WHERE scade<?", Date.now()); fai("DELETE FROM inviti WHERE scade<?", Date.now()); fai("DELETE FROM alexa WHERE scade<?", Date.now()); }, 6 * ORA);
}
