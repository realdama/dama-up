/* DamaLog: la logistica, un'app di Dama Group. Mezzi, giri con tappe da clienti e fornitori, turni con inizio e fine,
   tempi di guida e pause, rifornimenti, spese, controlli dei mezzi, temperature del vano frigo, piano dei turni, ferie, bacheca.
   Ogni cosa è un «documento» con un numero di sequenza: il telefono chiede solo quello che è cambiato e lavora anche senza rete.
   Chi gestisce vede e modifica tutto. Ogni autista ha il suo profilo, non amministratore: vede i dati comuni (clienti,
   fornitori, mezzi, piano dei turni, controlli, problemi, bacheca) e i suoi (giri assegnati, turni, rifornimenti, spese). */
import { join } from "node:path";
import { existsSync } from "node:fs";
import { randomBytes } from "node:crypto";
import { base, riga, testo, sbaglio, no, type Chi } from "./base.ts";
import { conta, durata, LIMITI, STATI } from "./public/js/tempi.js";
import { SCADENZE, VOCI, MOTIVI, PROBLEMI, RICHIESTE, PIANO, SPESE, CARBURANTI, PAGAMENTI, TIPI_MEZZO, TIPI_TAPPA, TIPI_CLIENTE } from "./public/js/voci.js";

process.env.TZ ||= "Europe/Rome";
const VERSIONE = "1.1.0";
const DATI = process.env.DATA_DIR || "/data";
if (!process.env.DATA_DIR && !existsSync("/data") && process.env.NODE_ENV === "production") { console.error("Manca il volume /data: senza, i dati sparirebbero. Il server non parte."); process.exit(1); }
const SHIELD = process.env.SHIELD_URL || "https://dama-shield.up.railway.app";
const CHIAVE_SHIELD = process.env.SHIELD_KEY || process.env.CENTRALE_KEY || "";
const MIN = 60_000, ORA = 60 * MIN, GIORNO = 24 * ORA, ROMA = "Europe/Rome";

const B = base({
  app: "desilog", nome: "DamaLog", versione: VERSIONE, dataDir: DATI, pubblico: join(import.meta.dir, "public"), cookie: "dl_s", maxProfili: 80,
  csp: `default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self' ${SHIELD}; worker-src 'self'; manifest-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'; object-src 'none'; upgrade-insecure-requests`,
  permessi: "camera=(self), microphone=(), geolocation=(self), payment=(), usb=(), interest-cohort=()",
  attivazioneHash: process.env.ATTIVAZIONE_HASH, email: process.env.RESET_EMAIL, centraleKey: process.env.CENTRALE_KEY, vapidMail: "mailto:damalog@damagroup.app",
  numeri: () => ({
    ...Object.fromEntries(B.tutti<{ tipo: string; n: number }>("SELECT tipo, COUNT(*) AS n FROM doc WHERE via=0 GROUP BY tipo").map((r) => ["doc_" + r.tipo, r.n])),
    turni_aperti: B.uno<{ n: number }>("SELECT COUNT(*) AS n FROM doc WHERE tipo='turno' AND via=0 AND json_extract(dati,'$.fine')=0")!.n,
    allegati: B.uno<{ n: number }>("SELECT COUNT(*) AS n FROM allegati")!.n,
    allegati_mb: Math.round((B.uno<{ b: number }>("SELECT COALESCE(SUM(byte),0) AS b FROM allegati")!.b / 1048576) * 10) / 10,
  }),
  anomalia: (tipo, dettagli, livello) => { if (!CHIAVE_SHIELD) return; fetch(SHIELD + "/api/shield/anomalia", { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + CHIAVE_SHIELD }, body: JSON.stringify({ app: "DamaLog", tipo, dettagli, livello }), signal: AbortSignal.timeout(6000) }).catch(() => {}); },
});
const { db, uno, tutti, fai, json } = B;
db.exec("CREATE TABLE IF NOT EXISTS doc(id TEXT PRIMARY KEY, tipo TEXT NOT NULL, autore TEXT NOT NULL, per TEXT NOT NULL DEFAULT '', dati TEXT NOT NULL, agg INTEGER NOT NULL, seq INTEGER NOT NULL, via INTEGER NOT NULL DEFAULT 0)");
for (const q of ["doc_seq ON doc(seq)", "doc_tipo ON doc(tipo, via)", "doc_per ON doc(per)", "doc_autore ON doc(autore)"]) db.exec("CREATE INDEX IF NOT EXISTS " + q);
db.exec("CREATE TABLE IF NOT EXISTS tolti(uid TEXT NOT NULL, id TEXT NOT NULL, seq INTEGER NOT NULL)"); db.exec("CREATE INDEX IF NOT EXISTS tolti_uid ON tolti(uid, seq)");
db.exec("CREATE TABLE IF NOT EXISTS allegati(id TEXT PRIMARY KEY, autore TEXT NOT NULL, tipo TEXT NOT NULL, dati BLOB NOT NULL, byte INTEGER NOT NULL, quando INTEGER NOT NULL)");
db.exec("CREATE TABLE IF NOT EXISTS promemoria(k TEXT PRIMARY KEY, quando INTEGER NOT NULL)");
let SEQ = uno<{ s: number }>("SELECT MAX(COALESCE((SELECT MAX(seq) FROM doc),0), COALESCE((SELECT MAX(seq) FROM tolti),0)) AS s")!.s;

/* ---------------- controlli sui dati ---------------- */
type Riga = { autore: string; per: string; agg: number; tipo: string; via: number; dati: string };
const TIPI = ["cliente", "mezzo", "giro", "esito", "turno", "piano", "richiesta", "rifornimento", "spesa", "controllo", "problema", "temperatura", "bacheca"];
const COMUNI = ["cliente", "mezzo", "piano", "controllo", "problema", "bacheca"]; // li vedono tutti i profili
const chiavi = (o: object) => Object.keys(o);
const giorno = (x: any) => (typeof x === "string" && /^\d{4}-\d{2}-\d{2}$/.test(x) && !isNaN(Date.parse(x + "T12:00:00Z")) ? x : "");
const orario = (x: any) => (typeof x === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(x) ? x : "");
const istante = (x: any, vuoto = 0) => { const n = Math.round(Number(x)); return Number.isFinite(n) && n > 1.5e12 && n < Date.now() + 2 * GIORNO ? n : vuoto; };
const intero = (x: any, min: number, max: number, d = 0) => { const n = Math.round(Number(x)); return Number.isFinite(n) ? Math.max(min, Math.min(max, n)) : d; };
const numero = (x: any, min: number, max: number, dec = 1) => { if (x === "" || x === null || x === undefined) return null; const n = Number(x); if (!Number.isFinite(n)) return null; const p = 10 ** dec; return Math.round(Math.max(min, Math.min(max, n)) * p) / p; };
const scelta = <T extends string>(x: any, l: readonly T[], d: T): T => (l.includes(x) ? x : d);
const idOk = (x: any) => typeof x === "string" && /^[a-z0-9-]{3,40}$/.test(x);
const rif = (x: any) => (idOk(x) ? x : "");
const uidOk = (x: any) => (typeof x === "string" && /^[a-f0-9]{16}$/.test(x) && B.utente(x) ? x : "");
const allegato = (x: any) => (typeof x === "string" && /^[a-z0-9]{20,40}$/.test(x) ? x : "");
const foto = (x: any, n = 4) => (Array.isArray(x) ? x.map(allegato).filter(Boolean).slice(0, n) : []);
const posizione = (x: any) => (x && Number.isFinite(+x.lat) && Number.isFinite(+x.lon) && Math.abs(+x.lat) <= 90 && Math.abs(+x.lon) <= 180 ? { lat: Math.round(+x.lat * 1e5) / 1e5, lon: Math.round(+x.lon * 1e5) / 1e5 } : null);
const cent = (x: any, max = 1e9) => intero(x, 0, max, 0);
const targa = (x: any) => String(x ?? "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 10);
const idTappa = (x: any) => (typeof x === "string" && /^[a-z0-9]{4,16}$/.test(x) ? x : "");

function pulisci(tipo: string, d: any): any {
  if (!d || typeof d !== "object") no(400, "Dati mancanti");
  switch (tipo) {
    case "cliente": return { nome: riga(d.nome, 60) || no(400, "Scrivi il nome"), tipo: scelta(d.tipo, chiavi(TIPI_CLIENTE), "cliente"), indirizzo: riga(d.indirizzo, 120), citta: riga(d.citta, 60), cap: riga(d.cap, 10), provincia: riga(d.provincia, 4).toUpperCase(), telefono: riga(d.telefono, 30), email: riga(d.email, 80), referente: riga(d.referente, 60), orari: riga(d.orari, 80), piva: riga(d.piva, 20), note: testo(d.note, 400), pos: posizione(d.pos) };
    case "mezzo": {
      let tmin = numero(d.tmin, -30, 25, 1) ?? 0, tmax = numero(d.tmax, -30, 25, 1) ?? 4; if (tmin > tmax) [tmin, tmax] = [tmax, tmin];
      return { nome: riga(d.nome, 40) || no(400, "Scrivi il nome del mezzo"), targa: targa(d.targa), tipo: scelta(d.tipo, chiavi(TIPI_MEZZO), "furgone"), frigo: !!d.frigo, tmin, tmax, km: intero(d.km, 0, 5e6), tagliandoKm: intero(d.tagliandoKm, 0, 5e6), portata: intero(d.portata, 0, 60000), scadenze: Object.fromEntries(chiavi(SCADENZE).map((k) => [k, giorno(d.scadenze?.[k])])), note: testo(d.note, 300), attivo: d.attivo !== false };
    }
    case "giro": {
      const visti = new Set<string>();
      const tappe = (Array.isArray(d.tappe) ? d.tappe : []).slice(0, 120).map((t: any) => {
        let k = idTappa(t?.id); while (!k || visti.has(k)) k = randomBytes(5).toString("hex"); visti.add(k);
        return { id: k, cliente: rif(t?.cliente), tipo: scelta(t?.tipo, chiavi(TIPI_TAPPA), "consegna"), dalle: orario(t?.dalle), alle: orario(t?.alle), colli: intero(t?.colli, 0, 9999), pallet: intero(t?.pallet, 0, 99), kg: intero(t?.kg, 0, 60000), merce: riga(t?.merce, 120), ddt: riga(t?.ddt, 30), incasso: cent(t?.incasso, 1e8), note: testo(t?.note, 300) };
      });
      return { nome: riga(d.nome, 60) || "Giro", data: giorno(d.data) || no(400, "Data del giro non valida"), autista: d.autista ? uidOk(d.autista) : "", mezzo: rif(d.mezzo), partenza: orario(d.partenza), note: testo(d.note, 400), tappe };
    }
    case "esito": return { giro: rif(d.giro) || no(400, "Giro mancante"), tappa: idTappa(d.tappa) || no(400, "Tappa mancante"), stato: scelta(d.stato, ["fatto", "problema"] as const, "fatto"), motivo: scelta(d.motivo, chiavi(MOTIVI), ""), ora: istante(d.ora, Date.now()), nome: riga(d.nome, 60), note: testo(d.note, 300), firma: allegato(d.firma), foto: foto(d.foto), incassato: cent(d.incassato, 1e8), pos: posizione(d.pos), gradi: numero(d.gradi, -40, 40, 1) };
    case "turno": {
      const inizio = istante(d.inizio) || no(400, "Ora di inizio non valida"), fine = d.fine ? istante(d.fine) || no(400, "Ora di fine non valida") : 0;
      if (fine && fine < inizio) no(400, "La fine del turno è prima dell’inizio"); if (fine && fine - inizio > 24 * ORA) no(400, "Un turno non può durare più di 24 ore");
      const eventi = (Array.isArray(d.eventi) ? d.eventi : []).slice(0, 400).map((e: any) => ({ t: istante(e?.t), s: scelta(e?.s, chiavi(STATI), "" as any) })).filter((e: any) => e.t && e.s && e.t >= inizio - MIN && (!fine || e.t <= fine)).sort((a: any, b: any) => a.t - b.t);
      if (!eventi.length) eventi.push({ t: inizio, s: "lavoro" });
      const kmInizio = intero(d.kmInizio, 0, 5e6), kmFine = intero(d.kmFine, 0, 5e6); if (kmInizio && kmFine && kmFine < kmInizio) no(400, "I km di fine sono meno di quelli di inizio");
      return { inizio, fine, mezzo: rif(d.mezzo), giro: rif(d.giro), kmInizio, kmFine, eventi, note: testo(d.note, 300), posInizio: posizione(d.posInizio), posFine: posizione(d.posFine), manuale: !!d.manuale };
    }
    case "piano": return { data: giorno(d.data) || no(400, "Data non valida"), persona: uidOk(d.persona) || no(400, "Scegli la persona"), tipo: scelta(d.tipo, chiavi(PIANO), "turno"), dalle: orario(d.dalle), alle: orario(d.alle), mezzo: rif(d.mezzo), giro: rif(d.giro), nota: riga(d.nota, 100) };
    case "richiesta": {
      const dal = giorno(d.dal) || no(400, "Data non valida"), al = giorno(d.al) || dal; if (al < dal) no(400, "La fine è prima dell’inizio");
      return { tipo: scelta(d.tipo, chiavi(RICHIESTE), "ferie"), dal, al, dalle: orario(d.dalle), alle: orario(d.alle), nota: testo(d.nota, 300), stato: scelta(d.stato, ["attesa", "approvata", "rifiutata", "annullata"] as const, "attesa"), risposta: testo(d.risposta, 300) };
    }
    case "rifornimento": {
      const litri = numero(d.litri, 0, 3000, 2) || 0, importo = cent(d.importo, 1e7); if (!litri && !importo) no(400, "Scrivi i litri o l’importo");
      return { data: giorno(d.data) || no(400, "Data non valida"), mezzo: rif(d.mezzo), tipo: scelta(d.tipo, chiavi(CARBURANTI), "gasolio"), litri, importo, km: intero(d.km, 0, 5e6), pieno: !!d.pieno, luogo: riga(d.luogo, 60), pagamento: scelta(d.pagamento, chiavi(PAGAMENTI), "carta"), foto: foto(d.foto, 2) };
    }
    case "spesa": { const importo = cent(d.importo, 1e7); if (!importo) no(400, "Scrivi l’importo"); return { data: giorno(d.data) || no(400, "Data non valida"), tipo: scelta(d.tipo, chiavi(SPESE), "altro"), importo, mezzo: rif(d.mezzo), giro: rif(d.giro), nota: riga(d.nota, 120), pagamento: scelta(d.pagamento, chiavi(PAGAMENTI), "carta"), foto: foto(d.foto, 2) }; }
    case "controllo": return { ora: istante(d.ora, Date.now()), mezzo: rif(d.mezzo) || no(400, "Scegli il mezzo"), voci: Object.fromEntries(chiavi(VOCI).map((k) => [k, scelta(d.voci?.[k], ["ok", "no", "na"] as const, "" as any)])), km: intero(d.km, 0, 5e6), note: testo(d.note, 300), foto: foto(d.foto) };
    case "problema": return { ora: istante(d.ora, Date.now()), tipo: scelta(d.tipo, chiavi(PROBLEMI), "altro"), gravita: scelta(d.gravita, ["bassa", "media", "alta"] as const, "media"), mezzo: rif(d.mezzo), giro: rif(d.giro), testo: testo(d.testo, 500) || no(400, "Descrivi il problema"), foto: foto(d.foto), pos: posizione(d.pos), stato: scelta(d.stato, ["aperto", "risolto"] as const, "aperto"), risposta: testo(d.risposta, 300) };
    case "temperatura": { const g = numero(d.gradi, -40, 40, 1); if (g === null) no(400, "Scrivi i gradi"); return { ora: istante(d.ora, Date.now()), mezzo: rif(d.mezzo) || no(400, "Scegli il mezzo"), giro: rif(d.giro), gradi: g, nota: riga(d.nota, 100) }; }
    case "bacheca": return { titolo: riga(d.titolo, 80) || no(400, "Scrivi il titolo"), testo: testo(d.testo, 800), importante: !!d.importante, scade: giorno(d.scade) };
  }
  return no(400, "Tipo sconosciuto");
}

/** chi può scrivere che cosa. Chi gestisce: tutto. Gli autisti: i dati propri, i clienti e i giri assegnati a loro. */
function puoi(c: Chi, tipo: string, prima: Riga | null, x: any) {
  if (c.ruolo === "capo") return;
  const mio = !prima || prima.autore === c.id;
  switch (tipo) {
    case "cliente": if (x.via) no(403, "Clienti e fornitori li può eliminare solo chi gestisce"); return;
    case "mezzo": no(403, "I mezzi li aggiunge e modifica chi gestisce"); return;
    case "piano": no(403, "Il piano dei turni lo prepara chi gestisce"); return;
    case "bacheca": no(403, "La bacheca la scrive chi gestisce"); return;
    case "giro":
      if (prima && prima.autore !== c.id && prima.per !== c.id) no(403, "Questo giro è di un altro autista");
      if (x.via && !mio) no(403, "Questo giro lo può togliere solo chi gestisce");
      if (!x.via && x.dati && typeof x.dati === "object") x.dati.autista = c.id; // un autista assegna i giri solo a sé
      return;
    case "esito": {
      if (!mio) no(403, "Questa consegna l’ha segnata un altro autista");
      const g = uno<{ autore: string; per: string }>("SELECT autore, per FROM doc WHERE id=? AND tipo='giro' AND via=0", x.dati?.giro);
      if (!x.via && (!g || (g.autore !== c.id && g.per !== c.id))) no(403, "Questo giro non è tuo");
      return;
    }
    case "richiesta": {
      if (!mio) no(403, "Questa richiesta è di un altro profilo");
      if (prima) { const p = JSON.parse(prima.dati); if (p.stato === "approvata" || p.stato === "rifiutata") no(403, "La richiesta ha già avuto una risposta"); }
      if (!x.via && !["attesa", "annullata", undefined].includes(x.dati?.stato)) no(403, "La richiesta la approva chi gestisce");
      if (!x.via && x.dati) x.dati.risposta = "";
      return;
    }
    case "turno": if (!mio) no(403, "Questo turno è di un altro profilo"); if (x.via) no(403, "Per togliere un turno chiedi a chi gestisce"); return;
    default: if (!mio) no(403, "Questo è di un altro profilo");
  }
}
const giroDi = (id: string) => uno<{ autore: string; per: string; dati: string }>("SELECT autore, per, dati FROM doc WHERE id=? AND tipo='giro' AND via=0", id);
function perDi(tipo: string, d: any) { if (tipo === "giro") return d.autista || ""; if (tipo === "esito") return giroDi(d.giro)?.per || ""; if (tipo === "piano") return d.persona || ""; return ""; }

/* ---------------- avvisi automatici ---------------- */
const prendi = (k: string) => { if (uno("SELECT 1 FROM promemoria WHERE k=?", k)) return false; fai("INSERT INTO promemoria(k,quando) VALUES(?,?)", k, Date.now()); return true; };
const nome = (u: string) => B.utente(u)?.nome || "Qualcuno";
const datoDi = (id: string, tipo: string) => { const r = id ? uno<{ dati: string }>("SELECT dati FROM doc WHERE id=? AND tipo=? AND via=0", id, tipo) : null; return r ? JSON.parse(r.dati) : null; };
const mezzoNome = (id: string) => { const m = datoDi(id, "mezzo"); return m ? ` · ${m.nome}${m.targa ? " " + m.targa : ""}` : ""; };
const dataIt = (g: string) => new Date(g + "T12:00:00Z").toLocaleDateString("it-IT", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });
const oraIt = (t: number) => new Date(t).toLocaleTimeString("it-IT", { hour: "2-digit", minute: "2-digit", timeZone: ROMA });
const oggiRoma = () => new Date().toLocaleDateString("sv-SE", { timeZone: ROMA });
const giorniTra = (da: string, a: string) => Math.round((Date.parse(a + "T12:00:00Z") - Date.parse(da + "T12:00:00Z")) / GIORNO);
const periodo = (d: any) => (d.al && d.al !== d.dal ? `dal ${dataIt(d.dal)} al ${dataIt(d.al)}` : dataIt(d.dal));
const gradi = (g: number) => `${String(g).replace(".", ",")} °C`;

function reagisci(c: Chi, tipo: string, id: string, d: any, vecchio: any, autore: string, per: string, perPrima: string) {
  switch (tipo) {
    case "giro":
      if (per && per !== c.id && per !== perPrima) B.avvisa(per, "Nuovo giro per te", `${d.nome} · ${dataIt(d.data)} · ${d.tappe.length} ${d.tappe.length === 1 ? "tappa" : "tappe"}${mezzoNome(d.mezzo)}`, "#giro?id=" + id);
      else if (per && per !== c.id && vecchio && prendi(`giro-agg:${id}:${Math.floor(Date.now() / (15 * MIN))}`)) B.avvisa(per, "Giro aggiornato", `${d.nome} · ${dataIt(d.data)}: ora ${d.tappe.length} ${d.tappe.length === 1 ? "tappa" : "tappe"}.`, "#giro?id=" + id);
      break;
    case "esito": {
      const g = giroDi(d.giro); if (!g) break; const gd = JSON.parse(g.dati), t = gd.tappe.find((x: any) => x.id === d.tappa), cl = t ? datoDi(t.cliente, "cliente")?.nome || "una tappa" : "una tappa";
      if (d.stato === "problema" && vecchio?.stato !== "problema") B.avvisaCapi("Problema a una tappa", `${nome(autore)} · ${cl}: ${MOTIVI[d.motivo as keyof typeof MOTIVI] || "problema"}${d.note ? " — " + d.note : ""}`, "#giro?id=" + d.giro);
      const esiti = tutti<{ dati: string }>("SELECT dati FROM doc WHERE tipo='esito' AND via=0 AND json_extract(dati,'$.giro')=?", d.giro).map((r) => JSON.parse(r.dati));
      const fatte = new Set(esiti.map((e) => e.tappa));
      if (gd.tappe.length && gd.tappe.every((x: any) => fatte.has(x.id)) && prendi(`giro-fine:${d.giro}`)) { const ok = esiti.filter((e) => e.stato === "fatto").length; B.avvisaCapi("Giro finito", `${gd.nome}: ${ok} su ${gd.tappe.length} tappe fatte (${nome(autore)}).`, "#giro?id=" + d.giro); }
      break;
    }
    case "problema":
      if (!vecchio) B.avvisaCapi(`${d.gravita === "alta" ? "URGENTE · " : ""}${PROBLEMI[d.tipo as keyof typeof PROBLEMI]}`, `${nome(autore)}${mezzoNome(d.mezzo)}: ${d.testo}`, "#problemi");
      else if (vecchio.stato !== "risolto" && d.stato === "risolto" && autore !== c.id) B.avvisa(autore, "Problema risolto", `${PROBLEMI[d.tipo as keyof typeof PROBLEMI]}${d.risposta ? ": " + d.risposta : ""}`, "#problemi");
      break;
    case "controllo": { const male = Object.entries(d.voci).filter(([, v]) => v === "no").map(([k]) => VOCI[k as keyof typeof VOCI]); if (male.length && !vecchio) B.avvisaCapi("Controllo del mezzo", `${nome(autore)}${mezzoNome(d.mezzo)}: da sistemare ${male.join(", ")}.`, "#mezzo?id=" + d.mezzo); break; }
    case "temperatura": { const m = datoDi(d.mezzo, "mezzo"); if (!vecchio && m?.frigo && (d.gradi > m.tmax || d.gradi < m.tmin)) { const x = `${m.nome}: ${gradi(d.gradi)}, deve stare tra ${gradi(m.tmin)} e ${gradi(m.tmax)}.`; B.avvisaCapi("Temperatura fuori dai limiti", `${nome(autore)} · ${x}`, "#temperature"); } break; }
    case "piano": if (d.persona && d.persona !== c.id && prendi(`piano:${d.persona}:${d.data}:${Math.floor(Date.now() / (10 * MIN))}`)) B.avvisa(d.persona, vecchio ? "Turno cambiato" : "Nuovo turno in calendario", `${dataIt(d.data)}: ${PIANO[d.tipo as keyof typeof PIANO]}${d.dalle ? ` ${d.dalle}–${d.alle}` : ""}${mezzoNome(d.mezzo)}`, "#piano"); break;
    case "richiesta":
      if (!vecchio) B.avvisaCapi("Nuova richiesta", `${nome(autore)}: ${RICHIESTE[d.tipo as keyof typeof RICHIESTE]} ${periodo(d)}`, "#richieste");
      else if (vecchio.stato === "attesa" && (d.stato === "approvata" || d.stato === "rifiutata") && autore !== c.id) B.avvisa(autore, d.stato === "approvata" ? "Richiesta approvata" : "Richiesta non approvata", `${RICHIESTE[d.tipo as keyof typeof RICHIESTE]} ${periodo(d)}${d.risposta ? " — " + d.risposta : ""}`, "#richieste");
      break;
    case "bacheca": if (!vecchio) for (const u of tutti<{ id: string }>("SELECT id FROM utenti WHERE id<>?", c.id)) B.avvisa(u.id, (d.importante ? "Importante: " : "") + d.titolo, d.testo || "Nuovo messaggio in bacheca", "#bacheca"); break;
    case "turno": if (vecchio?.fine && (vecchio.fine !== d.fine || vecchio.inizio !== d.inizio)) B.registra(c.id, "turno-modificato", `${nome(autore)}: ${oraIt(d.inizio)}–${d.fine ? oraIt(d.fine) : "aperto"}`); break;
  }
}

/** ogni ora: scadenze dei mezzi, tagliandi, turni rimasti aperti, pulizia */
function ronda() {
  const oggi = oggiRoma();
  for (const r of tutti<{ id: string; dati: string }>("SELECT id, dati FROM doc WHERE tipo='mezzo' AND via=0")) {
    const m = JSON.parse(r.dati); if (m.attivo === false) continue; const chi = `${m.nome}${m.targa ? " (" + m.targa + ")" : ""}`;
    for (const [k, g] of Object.entries(m.scadenze || {}) as [string, string][]) {
      if (!g) continue; const n = giorniTra(oggi, g), soglia = n < 0 ? "scaduta" : n <= 1 ? "1" : n <= 7 ? "7" : n <= 30 ? "30" : ""; if (!soglia) continue;
      if (prendi(`scad:${r.id}:${k}:${g}:${soglia}`)) B.avvisaCapi(n < 0 ? "Scadenza superata" : "Scadenza di un mezzo", `${chi}: ${SCADENZE[k as keyof typeof SCADENZE]} ${n < 0 ? "scaduta il " + dataIt(g) : n === 0 ? "scade oggi" : `scade ${dataIt(g)} (tra ${n} ${n === 1 ? "giorno" : "giorni"})`}.`, "#mezzo?id=" + r.id);
    }
    if (m.tagliandoKm) {
      const km = Math.max(m.km || 0, ...tutti<{ k: number }>("SELECT MAX(json_extract(dati,'$.kmFine'), json_extract(dati,'$.kmInizio')) AS k FROM doc WHERE tipo='turno' AND via=0 AND json_extract(dati,'$.mezzo')=?", r.id).map((x) => x.k || 0), ...tutti<{ k: number }>("SELECT json_extract(dati,'$.km') AS k FROM doc WHERE tipo='rifornimento' AND via=0 AND json_extract(dati,'$.mezzo')=?", r.id).map((x) => x.k || 0));
      if (km >= m.tagliandoKm - 1000 && prendi(`tagl:${r.id}:${m.tagliandoKm}`)) B.avvisaCapi("Tagliando vicino", `${chi}: ${km.toLocaleString("it-IT")} km, il tagliando è a ${m.tagliandoKm.toLocaleString("it-IT")} km.`, "#mezzo?id=" + r.id);
    }
  }
  for (const r of tutti<{ id: string; autore: string; dati: string }>("SELECT id, autore, dati FROM doc WHERE tipo='turno' AND via=0 AND json_extract(dati,'$.fine')=0")) {
    const d = JSON.parse(r.dati), ore = (Date.now() - d.inizio) / ORA;
    if (ore >= 12 && prendi(`aperto12:${r.id}`)) B.avvisa(r.autore, "Turno ancora aperto", `Hai iniziato alle ${oraIt(d.inizio)}: se hai finito, chiudi il turno.`, "#turno");
    if (ore >= 16 && prendi(`aperto16:${r.id}`)) B.avvisaCapi("Turno aperto da tanto", `${nome(r.autore)} ha un turno aperto dalle ${oraIt(d.inizio)} (${durata(Date.now() - d.inizio)}).`, "#riepilogo");
  }
  fai("DELETE FROM promemoria WHERE quando<?", Date.now() - 400 * GIORNO);
  fai("DELETE FROM tolti WHERE seq < (SELECT COALESCE(MAX(seq),0) - 200000 FROM doc)");
  // foto caricate ma mai usate in un documento (per esempio una consegna annullata): via dopo 7 giorni
  fai("DELETE FROM allegati WHERE quando<? AND NOT EXISTS (SELECT 1 FROM doc WHERE via=0 AND instr(doc.dati, allegati.id) > 0)", Date.now() - 7 * GIORNO);
}
/** ogni 5 minuti: chi sta guidando da tanto senza la pausa */
function sorveglia() {
  for (const r of tutti<{ id: string; autore: string; dati: string }>("SELECT id, autore, dati FROM doc WHERE tipo='turno' AND via=0 AND json_extract(dati,'$.fine')=0")) {
    const d = JSON.parse(r.dati), t = conta(d.eventi, 0); if (t.stato !== "guida") continue;
    if (t.blocco >= LIMITI.blocco && prendi(`g430:${r.id}:${t.inizioBlocco}`)) B.avvisa(r.autore, "Pausa obbligatoria", `Hai guidato ${durata(t.blocco)} di fila: fermati per ${durata(t.pausaServe)}.`, "#turno");
    else if (t.blocco >= LIMITI.blocco - 15 * MIN && prendi(`g415:${r.id}:${t.inizioBlocco}`)) B.avvisa(r.autore, "Tra poco serve una pausa", `Hai guidato ${durata(t.blocco)}: entro ${durata(t.manca)} fermati per ${durata(t.pausaServe)}.`, "#turno");
    if (t.guida >= LIMITI.giorno && prendi(`g9h:${r.id}`)) B.avvisa(r.autore, "9 ore di guida", "Oggi hai già guidato 9 ore: si arriva a 10 al massimo due volte a settimana.", "#turno");
  }
}
const OGNI_RONDA = Math.max(1000, Number(process.env.RONDA_OGNI_MS) || ORA), OGNI_GUARDIA = Math.max(1000, Number(process.env.SORVEGLIA_OGNI_MS) || 5 * MIN); // le prove li accorciano
setTimeout(() => { try { ronda(); } catch (e) { console.error(e); } }, Math.min(20_000, OGNI_RONDA)); setInterval(() => { try { ronda(); } catch (e) { console.error(e); } }, OGNI_RONDA);
setInterval(() => { try { sorveglia(); } catch (e) { console.error(e); } }, OGNI_GUARDIA);

/* ---------------- foto e firme delle consegne ---------------- */
const fotoContate = new Map<string, { n: number; t: number }>();
const troppeFoto = (uid: string) => { const t = Date.now(); let x = fotoContate.get(uid); if (!x || x.t < t) { x = { n: 0, t: t + ORA }; fotoContate.set(uid, x); } return ++x.n > 400; };
const magia = (b: Uint8Array, tipo: string) => (tipo === "image/jpeg" ? b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff : tipo === "image/png" ? b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47 : tipo === "image/webp" ? String.fromCharCode(...b.slice(0, 4)) === "RIFF" && String.fromCharCode(...b.slice(8, 12)) === "WEBP" : false);
async function allegati(req: Request, via: string): Promise<Response | null> {
  const lettura = via.match(/^\/allegati\/([a-z0-9]{20,40})$/);
  if (lettura && req.method === "GET") {
    if (!B.chi(req)) return json({ errore: "Entra per vedere la foto" }, 401);
    const r = uno<{ tipo: string; dati: Uint8Array }>("SELECT tipo, dati FROM allegati WHERE id=?", lettura[1]); if (!r) return json({ errore: "Foto non trovata" }, 404);
    return new Response(r.dati, { headers: { ...B.SICURE, "Content-Type": r.tipo, "Cache-Control": "private, max-age=31536000, immutable" } });
  }
  const carica = via.match(/^\/api\/allegati\/([a-z0-9]{20,40})$/);
  if (carica && req.method === "POST") {
    const c = B.serveChi(req), tipo = (req.headers.get("content-type") || "").split(";")[0].trim();
    if (!["image/jpeg", "image/png", "image/webp"].includes(tipo)) no(415, "Si possono caricare solo foto");
    const b = new Uint8Array(await req.arrayBuffer()); if (b.length > 900_000) no(413, "Foto troppo grande"); if (b.length < 64 || !magia(b, tipo)) no(400, "File non valido");
    const c2 = uno<{ autore: string }>("SELECT autore FROM allegati WHERE id=?", carica[1]); if (c2) return c2.autore === c.id ? json({ ok: true }) : json({ errore: "Foto già caricata da un altro profilo" }, 409);
    if (troppeFoto(c.id)) no(429, "Troppe foto in poco tempo: riprova tra un po’");
    fai("INSERT INTO allegati(id,autore,tipo,dati,byte,quando) VALUES(?,?,?,?,?,?)", carica[1], c.id, tipo, b, b.length, Date.now());
    return json({ ok: true });
  }
  return null;
}

/* ---------------- sincronizzazione ---------------- */
async function sync(req: Request, via: string): Promise<Response | null> {
  if (via !== "/api/sync") return null;
  const c = B.serveChi(req), capo = c.ruolo === "capo";
  const filtro = capo ? "1=1" : `(tipo IN (${COMUNI.map(() => "?").join(",")}) OR autore=? OR per=?)`, arg = capo ? [] : [...COMUNI, c.id, c.id];
  if (req.method === "GET") {
    const da = Math.max(0, Math.round(Number(new URL(req.url).searchParams.get("da")) || 0)), LIM = 2000;
    const righe = tutti<any>(`SELECT id, tipo, autore, per, dati, agg, seq, via FROM doc WHERE seq>? AND ${filtro}${da === 0 ? " AND via=0" : ""} ORDER BY seq LIMIT ${LIM}`, da, ...arg);
    const pieno = righe.length === LIM, fino = pieno ? righe[righe.length - 1].seq : SEQ;
    const tolti = capo || da === 0 ? [] : tutti<{ id: string }>("SELECT id FROM tolti WHERE uid=? AND seq>? AND seq<=?", c.id, da, fino).map((r) => r.id);
    return json({ seq: fino, fine: !pieno, ruolo: c.ruolo, docs: righe.map((r) => ({ id: r.id, tipo: r.tipo, autore: r.autore, per: r.per, agg: r.agg, seq: r.seq, via: !!r.via, dati: r.via ? null : JSON.parse(r.dati) })), tolti });
  }
  if (req.method !== "POST") return null;
  const b = await B.corpo(req, 900_000), docs = Array.isArray(b.docs) ? b.docs.slice(0, 300) : [], rifiutati: any[] = [], dopo: (() => void)[] = [];
  db.transaction(() => {
    for (const x of docs) {
      try {
        if (!x || !idOk(x.id) || !TIPI.includes(x.tipo)) no(400, "Documento non valido");
        const agg = Math.min(Date.now() + 60_000, Math.max(0, Math.round(Number(x.agg) || Date.now())));
        const prima = uno<Riga>("SELECT autore, per, agg, tipo, via, dati FROM doc WHERE id=?", x.id);
        if (prima && prima.tipo !== x.tipo) no(400, "Documento non valido");
        puoi(c, x.tipo, prima, x);
        if (prima && prima.agg > agg) continue; // c'è già una modifica più recente: il telefono la riceverà
        const autore = prima?.autore || c.id, s = ++SEQ;
        if (x.via) { if (!prima) { SEQ--; continue; } fai("UPDATE doc SET dati='{}', agg=?, seq=?, via=1 WHERE id=?", agg, s, x.id); B.registra(c.id, "tolto:" + x.tipo, x.id); continue; }
        const dati = pulisci(x.tipo, x.dati), per = perDi(x.tipo, dati);
        fai("INSERT INTO doc(id,tipo,autore,per,dati,agg,seq,via) VALUES(?,?,?,?,?,?,?,0) ON CONFLICT(id) DO UPDATE SET dati=excluded.dati, per=excluded.per, agg=excluded.agg, seq=excluded.seq, via=0", x.id, x.tipo, autore, per, JSON.stringify(dati), agg, s);
        if (prima && prima.per && prima.per !== per && !COMUNI.includes(x.tipo)) fai("INSERT INTO tolti(uid,id,seq) VALUES(?,?,?)", prima.per, x.id, s);
        if (x.tipo === "giro" && prima && prima.per !== per) for (const e of tutti<{ id: string; per: string }>("SELECT id, per FROM doc WHERE tipo='esito' AND json_extract(dati,'$.giro')=?", x.id)) { const s2 = ++SEQ; fai("UPDATE doc SET per=?, seq=? WHERE id=?", per, s2, e.id); if (e.per && e.per !== per) fai("INSERT INTO tolti(uid,id,seq) VALUES(?,?,?)", e.per, e.id, s2); }
        const vecchio = prima && !prima.via ? JSON.parse(prima.dati) : null, perPrima = prima?.per || "";
        dopo.push(() => reagisci(c, x.tipo, x.id, dati, vecchio, autore, per, perPrima));
      } catch (e: any) { rifiutati.push({ id: String(x?.id || "").slice(0, 40), errore: String(e?.message || e).slice(0, 160) }); }
    }
  })();
  for (const f of dopo) try { f(); } catch (e) { console.error(e); }
  if (rifiutati.length >= 20) B.anomalia("sync-rifiutati", `${rifiutati.length} documenti rifiutati in una volta da un profilo`, "info");
  return json({ seq: SEQ, rifiutati });
}

const servi = (hostname: string) => Bun.serve({
  port: Number(process.env.PORT || 3000), hostname, maxRequestBodySize: 1_200_000, idleTimeout: 30,
  async fetch(req, server) {
    const via = new URL(req.url).pathname, ip = B.ipDi(req, server);
    try {
      const f = B.freno(req, ip, via.startsWith("/api/")); if (f) return f;
      return (await B.comuni(req, via, ip)) || (await sync(req, via)) || (await allegati(req, via)) || B.statico(req, via) || (via.startsWith("/api/") || via.startsWith("/allegati/") ? json({ errore: "Non trovato" }, 404) : B.statico(req, "/index.html")!);
    } catch (e) { return sbaglio(e, json, new URL(req.url).pathname); }
  },
  error(e) { console.error(e); return new Response("Errore", { status: 500 }); },
});
try { servi("::"); } catch { servi("0.0.0.0"); } // «::» risponde anche dalla rete privata di Railway, da dove arriva porta.ts
console.log(`DamaLog ${VERSIONE} pronta · dati in ${DATI}${process.env.ATTIVAZIONE_HASH ? "" : " · manca ATTIVAZIONE_HASH: il primo profilo non si può creare"}`);
