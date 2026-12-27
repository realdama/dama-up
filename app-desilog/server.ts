/* DamaLog: la logistica, un'app di Dama Group. Mezzi, giri con tappe da clienti e fornitori, turni con inizio e fine,
   tempi di guida e pause, rifornimenti, spese, controlli dei mezzi, temperature del vano frigo, piano dei turni, ferie, bacheca.
   Ogni cosa è un «documento» con un numero di sequenza: il telefono chiede solo quello che è cambiato e lavora anche senza rete.
   Chi gestisce vede e modifica tutto. Ogni autista ha il suo profilo, non amministratore: vede i dati comuni (clienti,
   fornitori, mezzi, piano dei turni, controlli, problemi, bacheca) e i suoi (giri assegnati, turni, rifornimenti, spese, incidenti).
   Preventivi e tariffe sono solo di chi gestisce: i dati da internet (indirizzi, km, gasolio, meteo, partite IVA) li chiede
   il server (dati.ts). Chi gestisce può dare a Dama Work una chiave di sola lettura per leggere turni e ore.
   Direzione: ognuno scrive alla direzione (messaggi per argomento) e riceve i suoi documenti (buste paga, CU, contratti):
   un documento lo vedono solo la persona a cui è destinato e chi gestisce, anche il file (controllo su ogni download). */
import { join } from "node:path";
import { existsSync } from "node:fs";
import { randomBytes, createHash } from "node:crypto";
import { base, riga, testo, sbaglio, no, type Chi } from "./base.ts";
import { conta, durata, LIMITI, STATI, orario as orarioLavoro, ORARIO, pezzi } from "./public/js/tempi.js";
import { SCADENZE, VOCI, TIPI_CONTROLLO, PARTIRE, DANNI, SERVE, CAMMINA, STATI_PROBLEMA, INCIDENTI, FERITI, AUTORITA, MODULO_BLU, MERCE, STATI_INCIDENTE, FOTO_INCIDENTE, MOTIVI, PROBLEMI, RICHIESTE, PIANO, SPESE, CARBURANTI, PAGAMENTI, TIPI_MEZZO, TIPI_TAPPA, TIPI_CLIENTE, STATI_PREV, MODI_PREZZO, CLASSI, RITORNI, EXTRA, IVA, FREDDO, ARGOMENTI, CATEGORIE_DOC } from "./public/js/voci.js";
import { scadenzaPrev } from "./public/js/calcolo.js";
import { dati } from "./dati.ts";
import { agenti } from "./agenti.mjs"; import { squadra } from "./agenti-squadra.mjs";

process.env.TZ ||= "Europe/Rome";
const VERSIONE = "1.4.3";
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
  sigla: "damalog", gruppoChiave: process.env.GRUPPO_KEY, gruppoHash: process.env.GRUPPO_HASH,
  bella: () => {
    const n = (q: string, ...v: any[]) => Number(uno<{ n: number }>("SELECT COUNT(*) AS n FROM doc WHERE via=0 AND " + q, ...v)?.n || 0), g = oggiRoma();
    const mezzi = Number(uno<{ n: number }>("SELECT COUNT(DISTINCT json_extract(dati,'$.mezzo')) AS n FROM doc WHERE via=0 AND tipo='turno' AND json_extract(dati,'$.fine')=0 AND json_extract(dati,'$.mezzo')<>''")?.n || 0);
    return {
      fa: [["Giri di oggi", n("tipo='giro' AND json_extract(dati,'$.data')=?", g)], ["Consegne di oggi", n("tipo='esito' AND json_extract(dati,'$.stato')='fatto' AND json_extract(dati,'$.ora')>=?", Date.parse(g + "T00:00:00"))], ["Persone in turno", n("tipo='turno' AND json_extract(dati,'$.fine')=0")]],
      oggi: [["Mezzi fuori", mezzi]],
      fare: [["Problemi aperti", n("tipo='problema' AND json_extract(dati,'$.stato')<>'risolto'"), "/#problemi"], ["Richieste da rispondere", n("tipo='richiesta' AND json_extract(dati,'$.stato')='attesa'"), "/#richieste"]],
    };
  },
  tolto: (uid) => { fai("DELETE FROM tolti WHERE uid=?", uid); fai("DELETE FROM visti WHERE uid=?", uid); },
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
const TIPI = ["cliente", "mezzo", "giro", "esito", "turno", "piano", "richiesta", "rifornimento", "spesa", "controllo", "problema", "temperatura", "bacheca", "preventivo", "tariffe", "messaggio", "documento", "direzione", "incidente"];
const ID_DIREZIONE = "direzione-contatti", ID_TARIFFE = "tariffe-ditta";
const COMUNI = ["cliente", "mezzo", "piano", "controllo", "problema", "bacheca", "direzione"]; // li vedono tutti i profili
const TIPI_FILE = ["application/pdf", "image/jpeg", "image/png", "image/webp"];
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
/** i punti segnati sul disegno del mezzo: posizione da 0 a 1000, tipo di danno, nota e giorno in cui è stato visto la prima volta */
const punti = (x: any, n = 30) => (Array.isArray(x) ? x : []).slice(0, n).filter((p: any) => Number.isFinite(+p?.x) && Number.isFinite(+p?.y)).map((p: any) => ({ x: intero(p.x, 0, 1000), y: intero(p.y, 0, 1000), t: scelta(p.t, chiavi(DANNI), "graffio"), n: riga(p.n, 60), g: giorno(p.g) || oggiRoma() }));
const mese = (x: any) => (typeof x === "string" && /^\d{4}-(0[1-9]|1[0-2])$/.test(x) ? x : "");

function pulisci(tipo: string, d: any): any {
  if (!d || typeof d !== "object") no(400, "Dati mancanti");
  switch (tipo) {
    case "cliente": return { nome: riga(d.nome, 60) || no(400, "Scrivi il nome"), tipo: scelta(d.tipo, chiavi(TIPI_CLIENTE), "cliente"), indirizzo: riga(d.indirizzo, 120), citta: riga(d.citta, 60), cap: riga(d.cap, 10), provincia: riga(d.provincia, 4).toUpperCase(), telefono: riga(d.telefono, 30), email: riga(d.email, 80), referente: riga(d.referente, 60), orari: riga(d.orari, 80), piva: riga(d.piva, 20), note: testo(d.note, 400), pos: posizione(d.pos) };
    case "mezzo": {
      let tmin = numero(d.tmin, -30, 25, 1) ?? 0, tmax = numero(d.tmax, -30, 25, 1) ?? 4; if (tmin > tmax) [tmin, tmax] = [tmax, tmin];
      return { nome: riga(d.nome, 40) || no(400, "Scrivi il nome del mezzo"), targa: targa(d.targa), tipo: scelta(d.tipo, chiavi(TIPI_MEZZO), "furgone"), frigo: !!d.frigo, tmin, tmax, km: intero(d.km, 0, 5e6), tagliandoKm: intero(d.tagliandoKm, 0, 5e6), portata: intero(d.portata, 0, 60000), scadenze: Object.fromEntries(chiavi(SCADENZE).map((k) => [k, giorno(d.scadenze?.[k])])), freddo: d.frigo ? scelta(d.freddo, chiavi(FREDDO), "" as any) : "", assicurazione: riga(d.assicurazione, 60), polizza: riga(d.polizza, 40), soccorso: riga(d.soccorso, 30), note: testo(d.note, 300), attivo: d.attivo !== false };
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
      const tipo = scelta(d.tipo, chiavi(RICHIESTE), "ferie"), con = tipo === "scambio" ? uidOk(d.con) || no(400, "Scegli il collega per lo scambio") : "";
      return { tipo, dal, al, dalle: orario(d.dalle), alle: orario(d.alle), con, nota: testo(d.nota, 300), stato: scelta(d.stato, ["attesa", "approvata", "rifiutata", "annullata"] as const, "attesa"), risposta: testo(d.risposta, 300) };
    }
    case "rifornimento": {
      const litri = numero(d.litri, 0, 3000, 2) || 0, importo = cent(d.importo, 1e7); if (!litri && !importo) no(400, "Scrivi i litri o l’importo");
      return { data: giorno(d.data) || no(400, "Data non valida"), mezzo: rif(d.mezzo), tipo: scelta(d.tipo, chiavi(CARBURANTI), "gasolio"), litri, importo, km: intero(d.km, 0, 5e6), pieno: !!d.pieno, luogo: riga(d.luogo, 60), pagamento: scelta(d.pagamento, chiavi(PAGAMENTI), "carta"), foto: foto(d.foto, 2) };
    }
    case "spesa": { const importo = cent(d.importo, 1e7); if (!importo) no(400, "Scrivi l’importo"); return { data: giorno(d.data) || no(400, "Data non valida"), tipo: scelta(d.tipo, chiavi(SPESE), "altro"), importo, mezzo: rif(d.mezzo), giro: rif(d.giro), nota: riga(d.nota, 120), pagamento: scelta(d.pagamento, chiavi(PAGAMENTI), "carta"), foto: foto(d.foto, 2) }; }
    case "controllo": {
      const voci = Object.fromEntries(chiavi(VOCI).map((k) => [k, scelta(d.voci?.[k], ["ok", "no", "na"] as const, "" as any)]).filter(([, v]) => v)), male = chiavi(voci).filter((k) => voci[k] === "no");
      if (!chiavi(voci).length) no(400, "Segna almeno una voce del controllo");
      return {
        ora: istante(d.ora, Date.now()), tipo: scelta(d.tipo, chiavi(TIPI_CONTROLLO), "partenza"), modo: scelta(d.modo, ["veloce", "completo"] as const, "veloce"), mezzo: rif(d.mezzo) || no(400, "Scegli il mezzo"), voci,
        nv: Object.fromEntries(male.map((k) => [k, riga(d.nv?.[k], 120)]).filter(([, v]) => v)), sistemate: Object.fromEntries(male.map((k) => [k, istante(d.sistemate?.[k])]).filter(([, v]) => v)),
        km: intero(d.km, 0, 5e6), carburante: numero(d.carburante, 0, 8, 0), gradi: numero(d.gradi, -40, 40, 1), partire: scelta(d.partire, chiavi(PARTIRE), male.length ? "attenzione" : "si"),
        danni: punti(d.danni), note: testo(d.note, 300), foto: foto(d.foto, 8), firma: allegato(d.firma),
      };
    }
    case "problema": return { ora: istante(d.ora, Date.now()), tipo: scelta(d.tipo, chiavi(PROBLEMI), "altro"), gravita: scelta(d.gravita, ["bassa", "media", "alta"] as const, "media"), serve: [...new Set((Array.isArray(d.serve) ? d.serve : []).filter((x: any) => x in SERVE))].slice(0, 7), cammina: scelta(d.cammina, chiavi(CAMMINA), "" as any), mezzo: rif(d.mezzo), giro: rif(d.giro), testo: testo(d.testo, 500) || no(400, "Descrivi il problema"), foto: foto(d.foto, 6), pos: posizione(d.pos), stato: scelta(d.stato, chiavi(STATI_PROBLEMA), "aperto"), presoDa: d.presoDa ? uidOk(d.presoDa) : "", presoIl: istante(d.presoIl), risposta: testo(d.risposta, 300) };
    case "incidente": return {
      ora: istante(d.ora, Date.now()), tipo: scelta(d.tipo, chiavi(INCIDENTI), "altro"), luogo: riga(d.luogo, 140), pos: posizione(d.pos), mezzo: rif(d.mezzo), giro: rif(d.giro), testo: testo(d.testo, 1500),
      feriti: scelta(d.feriti, chiavi(FERITI), "no"), nFeriti: intero(d.nFeriti, 0, 99), autorita: scelta(d.autorita, chiavi(AUTORITA), "nessuna"), verbale: riga(d.verbale, 60),
      altri: (Array.isArray(d.altri) ? d.altri : []).slice(0, 4).map((x: any) => ({ targa: targa(x?.targa), veicolo: riga(x?.veicolo, 60), conducente: riga(x?.conducente, 60), telefono: riga(x?.telefono, 30), assicurazione: riga(x?.assicurazione, 60), polizza: riga(x?.polizza, 40), danni: riga(x?.danni, 200) })),
      testimoni: (Array.isArray(d.testimoni) ? d.testimoni : []).slice(0, 3).map((x: any) => ({ nome: riga(x?.nome, 60), telefono: riga(x?.telefono, 30) })),
      modulo: scelta(d.modulo, chiavi(MODULO_BLU), "" as any), danni: punti(d.danni), danniTesto: testo(d.danniTesto, 500), cammina: scelta(d.cammina, chiavi(CAMMINA), "" as any), carro: !!d.carro, merce: scelta(d.merce, chiavi(MERCE), "" as any), merceTesto: testo(d.merceTesto, 300),
      foto: (Array.isArray(d.foto) ? d.foto : []).map((x: any) => ({ id: allegato(x?.id), k: scelta(x?.k, chiavi(FOTO_INCIDENTE), "scena") })).filter((x: any) => x.id).slice(0, 16), firma: allegato(d.firma),
      stato: scelta(d.stato, chiavi(STATI_INCIDENTE), "aperto"), numero: riga(d.numero, 40), importo: cent(d.importo, 1e9), note: testo(d.note, 1000),
    };
    case "temperatura": { const g = numero(d.gradi, -40, 40, 1); if (g === null) no(400, "Scrivi i gradi"); return { ora: istante(d.ora, Date.now()), mezzo: rif(d.mezzo) || no(400, "Scegli il mezzo"), giro: rif(d.giro), gradi: g, nota: riga(d.nota, 100) }; }
    case "bacheca": return { titolo: riga(d.titolo, 80) || no(400, "Scrivi il titolo"), testo: testo(d.testo, 800), importante: !!d.importante, scade: giorno(d.scade) };
    case "preventivo": {
      const tappe = (Array.isArray(d.tappe) ? d.tappe : []).slice(0, 25).map((t: any) => ({ nome: riga(t?.nome, 140), lat: numero(t?.lat, -90, 90, 5), lon: numero(t?.lon, -180, 180, 5), cliente: rif(t?.cliente), provincia: riga(t?.provincia, 2).toUpperCase() })).filter((t: any) => t.nome || t.lat !== null);
      const tratto = (x: any) => (x && typeof x === "object" ? { km: numero(x.km, 0, 30000, 1) ?? 0, minuti: intero(x.minuti, 0, 60 * 24 * 30), kmPedaggio: numero(x.kmPedaggio, 0, 30000, 1) ?? 0, kmTraghetto: numero(x.kmTraghetto, 0, 30000, 1) ?? 0 } : null);
      const P = d.percorso && typeof d.percorso === "object" ? d.percorso : {}, m = d.merce && typeof d.merce === "object" ? d.merce : {};
      const linea = (Array.isArray(P.linea) ? P.linea : []).slice(0, 200).map((x: any) => [numero(x?.[0], -90, 90, 4), numero(x?.[1], -180, 180, 4)]).filter((x: any) => x[0] !== null && x[1] !== null);
      const extra = (Array.isArray(d.extra) ? d.extra : []).slice(0, 20).map((x: any) => ({ tipo: scelta(x?.tipo, chiavi(EXTRA), "altro"), qta: numero(x?.qta, 0, 9999, 2) ?? 1, importo: numero(x?.importo, 0, 1e6, 2), descrizione: riga(x?.descrizione, 60) }));
      const mt = d.meteo && typeof d.meteo === "object" ? { min: numero(d.meteo.min, -60, 60, 0), max: numero(d.meteo.max, -60, 60, 0), cielo: riga(d.meteo.cielo, 40), avvisi: (Array.isArray(d.meteo.avvisi) ? d.meteo.avvisi : []).slice(0, 6).map((x: any) => riga(x, 120)) } : null;
      return {
        numero: riga(d.numero, 20), data: giorno(d.data) || oggiRoma(), validita: intero(d.validita, 1, 365, 15), stato: scelta(d.stato, chiavi(STATI_PREV), "bozza"),
        cliente: rif(d.cliente), clienteNome: riga(d.clienteNome, 80) || no(400, "Scrivi il nome del cliente"), piva: riga(d.piva, 20), indirizzoCliente: riga(d.indirizzoCliente, 200), email: riga(d.email, 80), telefono: riga(d.telefono, 30), referente: riga(d.referente, 60),
        tappe, ritorno: scelta(d.ritorno, chiavi(RITORNI), "no"), percRitorno: intero(d.percRitorno, 0, 100, 100),
        percorso: { ...(tratto(P) || {}), rit: tratto(P.rit), linea, strade: (Array.isArray(P.strade) ? P.strade : []).slice(0, 8).map((x: any) => riga(x, 12)), fonte: scelta(P.fonte, ["osrm", "stima", "manuale", ""] as const, "") },
        viaggio: giorno(d.viaggio), partenza: orario(d.partenza), mezzo: rif(d.mezzo), tipoMezzo: scelta(d.tipoMezzo, chiavi(TIPI_MEZZO), "camion"), classe: scelta(String(d.classe), chiavi(CLASSI), "B"),
        consumo: numero(d.consumo, 0.5, 40, 2), gasolio: numero(d.gasolio, 0.5, 5, 3), gasolioFonte: riga(d.gasolioFonte, 120),
        merce: { descrizione: riga(m.descrizione, 120), colli: intero(m.colli, 0, 99999), pallet: intero(m.pallet, 0, 999), kg: intero(m.kg, 0, 100000), m3: numero(m.m3, 0, 999, 1), frigo: !!m.frigo, gradi: numero(m.gradi, -30, 25, 1), freddo: m.frigo ? scelta(m.freddo, chiavi(FREDDO), "" as any) : "" },
        modo: scelta(d.modo, chiavi(MODI_PREZZO), "costi"), perKm: numero(d.perKm, 0, 100, 3), perPallet: numero(d.perPallet, 0, 10000, 2), forfait: numero(d.forfait, 0, 1e7, 2), margine: numero(d.margine, -50, 500, 1), sconto: numero(d.sconto, 0, 100, 1), minimo: numero(d.minimo, 0, 1e6, 2),
        extra, iva: scelta(String(d.iva), chiavi(IVA), "22"), clausola: !!d.clausola, soglia: numero(d.soglia, 1, 50, 1) ?? 5, meteo: mt, note: testo(d.note, 800), condizioni: testo(d.condizioni, 2000),
        totale: numero(d.totale, 0, 1e8, 2) ?? 0, imponibile: numero(d.imponibile, 0, 1e8, 2) ?? 0, costo: numero(d.costo, 0, 1e8, 2) ?? 0, km: numero(d.km, 0, 60000, 1) ?? 0, giro: rif(d.giro), inviato: istante(d.inviato), deciso: istante(d.deciso),
      };
    }
    case "tariffe": {
      const eur = (x: any, max: number, dec = 2) => numero(x, 0, max, dec), ped = d.pedaggi || {}, ex = d.extra || {}, dt = d.ditta || {};
      return {
        costoOra: eur(d.costoOra, 500), fissoGiorno: eur(d.fissoGiorno, 10000), usuraKm: eur(d.usuraKm, 10, 3), margine: numero(d.margine, -50, 500, 1), iva: scelta(String(d.iva), chiavi(IVA), "22"), validita: intero(d.validita, 1, 365, 15),
        perKm: eur(d.perKm, 100, 3), perPallet: eur(d.perPallet, 10000), minimo: eur(d.minimo, 1e6), frigoOra: eur(d.frigoOra, 200), caricoMin: intero(d.caricoMin, 0, 600, 30), trasferta: eur(d.trasferta, 2000), rimborsoAccise: eur(d.rimborsoAccise, 2000), clausolaSoglia: numero(d.clausolaSoglia, 1, 50, 1),
        orarioSettimanale: numero(d.orarioSettimanale, 1, 80, 1), minimoAutisti: intero(d.minimoAutisti, 0, 200, 0),
        pedaggi: Object.fromEntries(chiavi(CLASSI).map((k) => [k, eur(ped[k], 5, 3)])), extra: Object.fromEntries(chiavi(EXTRA).map((k) => [k, eur(ex[k], 100000)])),
        ditta: { nome: riga(dt.nome, 80), indirizzo: riga(dt.indirizzo, 160), piva: riga(dt.piva, 20), telefono: riga(dt.telefono, 30), email: riga(dt.email, 80), iban: riga(dt.iban, 40).toUpperCase().replace(/\s/g, "") },
        condizioni: testo(d.condizioni, 2000),
        listini: (Array.isArray(d.listini) ? d.listini : []).slice(0, 300).map((l: any) => ({ cliente: rif(l?.cliente), perKm: eur(l?.perKm, 100, 3), perPallet: eur(l?.perPallet, 10000), sconto: numero(l?.sconto, 0, 100, 1) })).filter((l: any) => l.cliente),
      };
    }
    case "messaggio": return { persona: uidOk(d.persona) || no(400, "Manca la persona della conversazione"), argomento: scelta(d.argomento, chiavi(ARGOMENTI), "altro"), testo: testo(d.testo, 2000) || no(400, "Scrivi il messaggio"), foto: foto(d.foto, 3) };
    case "documento": return {
      persona: d.persona ? uidOk(d.persona) || no(400, "Persona non trovata") : "", categoria: scelta(d.categoria, chiavi(CATEGORIE_DOC), "altro"), mese: mese(d.mese), titolo: riga(d.titolo, 80) || no(400, "Scrivi il titolo"),
      allegato: allegato(d.allegato) || no(400, "Manca il file"), nomeFile: riga(d.nomeFile, 80), tipoFile: scelta(d.tipoFile, TIPI_FILE as any, "application/pdf"), byte: intero(d.byte, 0, 10_000_000), nota: testo(d.nota, 400),
    };
    case "direzione": {
      const s = d.sede && typeof d.sede === "object" ? d.sede : {}, lat = numero(s.lat, -90, 90, 5), lon = numero(s.lon, -180, 180, 5);
      return { nome: riga(d.nome, 60), email: riga(d.email, 80), emailPaghe: riga(d.emailPaghe, 80), telefono: riga(d.telefono, 30), cellulare: riga(d.cellulare, 30), whatsapp: riga(d.whatsapp, 30), orari: riga(d.orari, 120), indirizzo: riga(d.indirizzo, 160), nota: testo(d.nota, 400), sede: lat !== null && lon !== null ? { nome: riga(s.nome, 80) || "Sede", lat, lon } : null };
    }
  }
  return no(400, "Tipo sconosciuto");
}

/** chi può scrivere che cosa. Chi gestisce: tutto. Gli autisti: i dati propri, i clienti e i giri assegnati a loro. */
function puoi(c: Chi, tipo: string, prima: Riga | null, x: any) {
  if (tipo === "richiesta" && !x.via && x.dati?.con && x.dati.con === (prima?.autore || c.id)) no(400, "Lo scambio si fa con un collega");
  if ((tipo === "direzione" && x.id !== ID_DIREZIONE) || (tipo === "tariffe" && x.id !== ID_TARIFFE)) no(400, "Documento non valido");
  if (c.ruolo === "capo") return;
  const mio = !prima || prima.autore === c.id;
  switch (tipo) {
    case "cliente": if (x.via) no(403, "Clienti e fornitori li può eliminare solo chi gestisce"); return;
    case "mezzo": no(403, "I mezzi li aggiunge e modifica chi gestisce"); return;
    case "piano": no(403, "Il piano dei turni lo prepara chi gestisce"); return;
    case "bacheca": no(403, "La bacheca la scrive chi gestisce"); return;
    case "preventivo": case "tariffe": no(403, "Preventivi e tariffe sono solo per chi gestisce"); return;
    case "direzione": no(403, "I recapiti della direzione li scrive chi gestisce"); return;
    case "documento": no(403, "I documenti li carica la direzione"); return;
    case "messaggio":
      if (!mio) no(403, "Questo messaggio l’ha scritto la direzione");
      if (!x.via && x.dati && typeof x.dati === "object") x.dati.persona = c.id; // si scrive solo nella propria conversazione
      return;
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
    // un incidente lo scrive e lo completa chi c'era; la pratica con l'assicurazione la segue chi gestisce
    case "incidente": {
      if (!mio) no(403, "Questo incidente è di un altro profilo"); if (x.via) no(403, "Un incidente lo può eliminare solo chi gestisce");
      const p = prima ? JSON.parse(prima.dati) : null; if (p?.stato === "chiuso") no(403, "La pratica è chiusa: per cambiarla chiedi a chi gestisce");
      if (x.dati && typeof x.dati === "object") Object.assign(x.dati, { stato: p?.stato || "aperto", numero: p?.numero || "", importo: p?.importo || 0, note: p?.note || "" });
      return;
    }
    case "controllo": if (!mio) no(403, "Questo controllo è di un altro profilo"); if (!x.via && x.dati && typeof x.dati === "object") x.dati.sistemate = prima ? JSON.parse(prima.dati).sistemate || {} : {}; return;
    case "problema": {
      if (!mio) no(403, "Questa segnalazione è di un altro profilo"); const p = prima ? JSON.parse(prima.dati) : null;
      if (!x.via && x.dati && typeof x.dati === "object") Object.assign(x.dati, { stato: x.dati.stato === "risolto" ? "risolto" : p?.stato || "aperto", presoDa: p?.presoDa || "", presoIl: p?.presoIl || 0, risposta: p?.risposta || "" });
      return;
    }
    case "turno": if (!mio) no(403, "Questo turno è di un altro profilo"); if (x.via) no(403, "Per togliere un turno chiedi a chi gestisce"); return;
    default: if (!mio) no(403, "Questo è di un altro profilo");
  }
}
const giroDi = (id: string) => uno<{ autore: string; per: string; dati: string }>("SELECT autore, per, dati FROM doc WHERE id=? AND tipo='giro' AND via=0", id);
function perDi(tipo: string, d: any) { if (tipo === "giro") return d.autista || ""; if (tipo === "esito") return giroDi(d.giro)?.per || ""; if (tipo === "piano" || tipo === "messaggio" || tipo === "documento") return d.persona || ""; if (tipo === "richiesta") return d.con || ""; return ""; }

/* ---------------- avvisi automatici ---------------- */
const prendi = (k: string) => { if (uno("SELECT 1 FROM promemoria WHERE k=?", k)) return false; fai("INSERT INTO promemoria(k,quando) VALUES(?,?)", k, Date.now()); return true; };
const nome = (u: string) => B.utente(u)?.nome || "Qualcuno";
const datoDi = (id: string, tipo: string) => { const r = id ? uno<{ dati: string }>("SELECT dati FROM doc WHERE id=? AND tipo=? AND via=0", id, tipo) : null; return r ? JSON.parse(r.dati) : null; };
const mezzoNome = (id: string) => { const m = datoDi(id, "mezzo"); return m ? ` · ${m.nome}${m.targa ? " " + m.targa : ""}` : ""; };
const dataIt = (g: string) => new Date(g + "T12:00:00Z").toLocaleDateString("it-IT", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });
const oraIt = (t: number) => new Date(t).toLocaleTimeString("it-IT", { hour: "2-digit", minute: "2-digit", timeZone: ROMA });
const meseIt = (m: string) => new Date(m + "-15T12:00:00Z").toLocaleDateString("it-IT", { month: "long", year: "numeric", timeZone: "UTC" });
const oggiRoma = () => new Date().toLocaleDateString("sv-SE", { timeZone: ROMA });
const giorniTra = (da: string, a: string) => Math.round((Date.parse(a + "T12:00:00Z") - Date.parse(da + "T12:00:00Z")) / GIORNO);
const periodo = (d: any) => (d.al && d.al !== d.dal ? `dal ${dataIt(d.dal)} al ${dataIt(d.al)}` : dataIt(d.dal));
const gradi = (g: number) => `${String(g).replace(".", ",")} °C`;
const spostaG = (g: string, n: number) => { const d = new Date(g + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const oraDiRoma = () => +new Intl.DateTimeFormat("en-GB", { timeZone: ROMA, hour: "numeric", hourCycle: "h23" }).format(new Date());
/** scambio approvato: i turni del piano dei due colleghi in quei giorni passano dall'uno all'altro */
function scambiaPiano(a: string, b: string, dal: string, al: string) {
  let n = 0;
  for (const r of tutti<{ id: string; dati: string }>("SELECT id, dati FROM doc WHERE tipo='piano' AND via=0 AND json_extract(dati,'$.data') BETWEEN ? AND ? AND json_extract(dati,'$.persona') IN (?,?)", dal, al, a, b)) {
    const d = JSON.parse(r.dati); d.persona = d.persona === a ? b : a; fai("UPDATE doc SET dati=?, per=?, agg=?, seq=? WHERE id=?", JSON.stringify(d), d.persona, Date.now(), ++SEQ, r.id); n++;
  }
  return n;
}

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
    case "problema": {
      const t = PROBLEMI[d.tipo as keyof typeof PROBLEMI], serve = (d.serve || []).filter((k: string) => k !== "informare").map((k: string) => SERVE[k as keyof typeof SERVE].toLowerCase()).join(", ");
      if (!vecchio) B.avvisaCapi(`${d.gravita === "alta" ? "URGENTE · " : ""}${t}`, `${nome(autore)}${mezzoNome(d.mezzo)}: ${d.testo}${serve ? ` Serve: ${serve}.` : ""}${d.cammina === "no" ? " Il mezzo è fermo." : ""}`, "#problemi");
      else if (autore !== c.id && vecchio.stato !== d.stato && d.stato === "preso") B.avvisa(autore, "Ci stiamo pensando", `${t}: ${nome(c.id)} se ne sta occupando.${d.risposta ? " " + d.risposta : ""}`, "#problemi");
      else if (autore !== c.id && vecchio.stato !== "risolto" && d.stato === "risolto") B.avvisa(autore, "Problema risolto", `${t}${d.risposta ? ": " + d.risposta : ""}`, "#problemi");
      break;
    }
    case "incidente": {
      const t = INCIDENTI[d.tipo as keyof typeof INCIDENTI], peso: Record<string, number> = { no: 0, lievi: 1, gravi: 2 }, feriti = d.feriti === "no" ? "" : ` ${FERITI[d.feriti as keyof typeof FERITI]}${d.nFeriti ? " (" + d.nFeriti + ")" : ""}.`;
      if (!vecchio) B.avvisaCapi("URGENTE · Incidente", `${nome(autore)}${mezzoNome(d.mezzo)}: ${t}${d.luogo ? ", " + d.luogo : ""}.${feriti}`, "#incidente?id=" + id);
      else if (peso[d.feriti] > (peso[vecchio.feriti] || 0)) B.avvisaCapi("URGENTE · Ci sono feriti", `${nome(autore)}${mezzoNome(d.mezzo)}:${feriti}`, "#incidente?id=" + id);
      if (vecchio && vecchio.stato !== d.stato && autore !== c.id) B.avvisa(autore, "Il tuo incidente", `${t}: ${STATI_INCIDENTE[d.stato as keyof typeof STATI_INCIDENTE].toLowerCase()}.`, "#incidente?id=" + id);
      break;
    }
    case "controllo": {
      if (vecchio) break; const male = chiavi(d.voci).filter((k) => d.voci[k] === "no").map((k) => VOCI[k as keyof typeof VOCI] + (d.nv?.[k] ? ` (${d.nv[k]})` : ""));
      const prec = uno<{ dati: string }>("SELECT dati FROM doc WHERE tipo='controllo' AND via=0 AND id<>? AND json_extract(dati,'$.mezzo')=? AND json_extract(dati,'$.ora')<=? AND json_extract(dati,'$.danni') IS NOT NULL ORDER BY json_extract(dati,'$.ora') DESC LIMIT 1", id, d.mezzo, d.ora);
      const primaDanni: any[] = prec ? JSON.parse(prec.dati).danni : [], nuovi = prec ? d.danni.filter((p: any) => !primaDanni.some((q) => q.x === p.x && q.y === p.y)).length : 0;
      if (male.length || nuovi || d.partire === "no") B.avvisaCapi(d.partire === "no" ? "URGENTE · Il mezzo resta fermo" : "Controllo del mezzo", `${nome(autore)}${mezzoNome(d.mezzo)}: ${[male.length ? "da sistemare " + male.join(", ") : "", nuovi ? (nuovi === 1 ? "un danno nuovo" : nuovi + " danni nuovi") + " sulla carrozzeria" : ""].filter(Boolean).join("; ") || d.note || "da vedere"}.`, "#mezzo?id=" + d.mezzo);
      break;
    }
    case "temperatura": { const m = datoDi(d.mezzo, "mezzo"); if (!vecchio && m?.frigo && (d.gradi > m.tmax || d.gradi < m.tmin)) { const x = `${m.nome}: ${gradi(d.gradi)}, deve stare tra ${gradi(m.tmin)} e ${gradi(m.tmax)}.`; B.avvisaCapi("Temperatura fuori dai limiti", `${nome(autore)} · ${x}`, "#temperature"); } break; }
    case "piano": if (d.persona && d.persona !== c.id && prendi(`piano:${d.persona}:${d.data}:${Math.floor(Date.now() / (10 * MIN))}`)) B.avvisa(d.persona, vecchio ? "Turno cambiato" : "Nuovo turno in calendario", `${dataIt(d.data)}: ${PIANO[d.tipo as keyof typeof PIANO]}${d.dalle ? ` ${d.dalle}–${d.alle}` : ""}${mezzoNome(d.mezzo)}`, "#piano"); break;
    case "richiesta":
      if (!vecchio) {
        B.avvisaCapi("Nuova richiesta", `${nome(autore)}: ${RICHIESTE[d.tipo as keyof typeof RICHIESTE]}${d.con ? " con " + nome(d.con) : ""} ${periodo(d)}`, "#richieste");
        if (d.tipo === "scambio" && d.con && d.con !== c.id) B.avvisa(d.con, "Scambio di turno", `${nome(autore)} vorrebbe scambiare il turno con te ${periodo(d)}. Decide chi gestisce.`, "#richieste");
      } else if (vecchio.stato === "attesa" && (d.stato === "approvata" || d.stato === "rifiutata")) {
        if (autore !== c.id) B.avvisa(autore, d.stato === "approvata" ? "Richiesta approvata" : "Richiesta non approvata", `${RICHIESTE[d.tipo as keyof typeof RICHIESTE]} ${periodo(d)}${d.risposta ? " — " + d.risposta : ""}`, "#richieste");
        if (d.tipo === "scambio" && d.con) {
          const n = d.stato === "approvata" ? scambiaPiano(autore, d.con, d.dal, d.al || d.dal) : 0;
          if (d.stato === "approvata") B.registra(c.id, "scambio-turni", `${nome(autore)} ↔ ${nome(d.con)} ${d.dal}…${d.al || d.dal}: ${n}`);
          if (d.con !== c.id) B.avvisa(d.con, d.stato === "approvata" ? "Turno scambiato" : "Scambio non approvato", d.stato === "approvata" ? `Con ${nome(autore)} ${periodo(d)}: ${n ? "il piano dei turni è già aggiornato" : "nel piano non c’erano turni da scambiare"}.` : `Lo scambio con ${nome(autore)} ${periodo(d)} non è stato approvato.`, d.stato === "approvata" ? "#piano" : "#richieste");
        }
      }
      break;
    case "bacheca": if (!vecchio) for (const u of tutti<{ id: string }>("SELECT id FROM utenti WHERE id<>?", c.id)) B.avvisa(u.id, (d.importante ? "Importante: " : "") + d.titolo, d.testo || "Nuovo messaggio in bacheca", "#bacheca"); break;
    case "turno": if (vecchio?.fine && (vecchio.fine !== d.fine || vecchio.inizio !== d.inizio)) B.registra(c.id, "turno-modificato", `${nome(autore)}: ${oraIt(d.inizio)}–${d.fine ? oraIt(d.fine) : "aperto"}`); break;
    case "messaggio": {
      if (vecchio) break; const corto = d.testo.length > 140 ? d.testo.slice(0, 137) + "…" : d.testo;
      if (autore === d.persona) B.avvisaCapi(`Messaggio da ${nome(autore)}`, `${ARGOMENTI[d.argomento as keyof typeof ARGOMENTI]}: ${corto}`, "#direzione?con=" + d.persona);
      else if (d.persona !== c.id) B.avvisa(d.persona, "Messaggio dalla direzione", corto, "#direzione");
      break;
    }
    case "documento": {
      if (vecchio && vecchio.allegato === d.allegato && vecchio.persona === d.persona) break;
      const t = `${CATEGORIE_DOC[d.categoria as keyof typeof CATEGORIE_DOC]}${d.mese ? " di " + meseIt(d.mese) : ""}`;
      for (const u of d.persona ? [d.persona] : tutti<{ id: string }>("SELECT id FROM utenti").map((r) => r.id)) if (u !== c.id) B.avvisa(u, "Nuovo documento per te", `${t}: aprilo in DamaLog, sezione Direzione.`, "#direzione?tab=documenti");
      B.registra(c.id, "documento-caricato", `${t} → ${d.persona ? nome(d.persona) : "tutti"}`);
      break;
    }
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
  // incidenti ancora da seguire: l'avviso all'assicurazione va dato entro 3 giorni (art. 1913 del codice civile)
  for (const r of tutti<{ id: string; dati: string }>("SELECT id, dati FROM doc WHERE tipo='incidente' AND via=0 AND json_extract(dati,'$.stato')='aperto'")) {
    const d = JSON.parse(r.dati), ore = (Date.now() - d.ora) / ORA; if (d.tipo === "quasi" || ore < 20 || ore > 30 * 24) continue;
    if (prendi(`sinistro:${r.id}:${ore < 72 ? "presto" : "tardi"}`)) B.avvisaCapi(ore < 72 ? "Avvisa l’assicurazione" : "Incidente ancora da seguire", `${INCIDENTI[d.tipo as keyof typeof INCIDENTI]} del ${dataIt(new Date(d.ora).toLocaleDateString("sv-SE", { timeZone: ROMA }))}${mezzoNome(d.mezzo)}: ${ore < 72 ? "l’avviso va dato entro 3 giorni" : "sono passati più di 3 giorni"}. Quando è fatto, cambia lo stato nella scheda.`, "#incidente?id=" + r.id);
  }
  // la sera prima: promemoria del turno di domani
  if (oraDiRoma() >= ORA_PROMEMORIA) {
    const domani = spostaG(oggi, 1);
    for (const r of tutti<{ id: string; dati: string }>("SELECT id, dati FROM doc WHERE tipo='piano' AND via=0 AND json_extract(dati,'$.data')=?", domani)) {
      const d = JSON.parse(r.dati); if (!["turno", "formazione"].includes(d.tipo) || !d.persona) continue;
      if (prendi(`domani:${r.id}:${d.data}:${d.dalle}`)) B.avvisa(d.persona, `Domani: ${PIANO[d.tipo as keyof typeof PIANO]}${d.dalle ? ` ${d.dalle}–${d.alle}` : ""}`, `${dataIt(d.data)}${mezzoNome(d.mezzo)}${d.nota ? " · " + d.nota : ""}`, "#piano");
    }
  }
  // preventivi inviati che stanno per scadere: si sente il cliente prima
  for (const r of tutti<{ id: string; dati: string }>("SELECT id, dati FROM doc WHERE tipo='preventivo' AND via=0 AND json_extract(dati,'$.stato')='inviato'")) {
    const d = JSON.parse(r.dati), s = scadenzaPrev(d), n = s ? giorniTra(oggi, s) : -1;
    if (n >= 0 && n <= 2 && prendi(`prev:${r.id}:${s}`)) B.avvisaCapi("Preventivo in scadenza", `${d.numero || "Preventivo"} per ${d.clienteNome}: ${n === 0 ? "scade oggi" : `scade ${dataIt(s)}`}. Senti il cliente.`, "#preventivo?id=" + r.id);
  }
  fai("DELETE FROM promemoria WHERE quando<?", Date.now() - 400 * GIORNO);
  fai("DELETE FROM tolti WHERE seq < (SELECT COALESCE(MAX(seq),0) - 200000 FROM doc)");
  // foto caricate ma mai usate in un documento (per esempio una consegna annullata): via dopo 7 giorni
  fai("DELETE FROM allegati WHERE quando<? AND NOT EXISTS (SELECT 1 FROM doc WHERE via=0 AND instr(doc.dati, allegati.id) > 0)", Date.now() - 7 * GIORNO);
}
/** ogni 5 minuti: guida senza pausa (Reg. 561/2006), lavoro senza pausa e lavoro notturno (D.Lgs. 234/2007), turni del piano non iniziati */
function sorveglia() {
  const ora = Date.now();
  for (const r of tutti<{ id: string; autore: string; dati: string }>("SELECT id, autore, dati FROM doc WHERE tipo='turno' AND via=0 AND json_extract(dati,'$.fine')=0")) {
    const d = JSON.parse(r.dati), t = conta(d.eventi, 0), o = orarioLavoro(d.eventi, 0);
    if (t.stato === "guida") {
      if (t.blocco >= LIMITI.blocco && prendi(`g430:${r.id}:${t.inizioBlocco}`)) B.avvisa(r.autore, "Pausa obbligatoria", `Hai guidato ${durata(t.blocco)} di fila: fermati per ${durata(t.pausaServe)}.`, "#turno");
      else if (t.blocco >= LIMITI.blocco - 15 * MIN && prendi(`g415:${r.id}:${t.inizioBlocco}`)) B.avvisa(r.autore, "Tra poco serve una pausa", `Hai guidato ${durata(t.blocco)}: entro ${durata(t.manca)} fermati per ${durata(t.pausaServe)}.`, "#turno");
      if (t.guida >= LIMITI.giorno && prendi(`g9h:${r.id}`)) B.avvisa(r.autore, "9 ore di guida", "Oggi hai già guidato 9 ore: si arriva a 10 al massimo due volte a settimana.", "#turno");
    }
    if (t.stato === "guida" || t.stato === "lavoro") {
      if (o.fila >= ORARIO.fila && prendi(`o6:${r.id}:${o.inizioFila}`)) B.avvisa(r.autore, "Pausa per l’orario di lavoro", `Lavori da ${durata(o.fila)} senza pause: fermati almeno 15 minuti (D.Lgs. 234/2007).`, "#turno");
      else if (o.fila >= ORARIO.fila - 15 * MIN && prendi(`o545:${r.id}:${o.inizioFila}`)) B.avvisa(r.autore, "Tra poco una pausa", `Lavori da ${durata(o.fila)} di fila: entro ${durata(o.prossimaPausa)} serve una pausa di almeno 15 minuti.`, "#turno");
      if (o.notte > 0 && o.lavoro >= ORARIO.notte - 30 * MIN && prendi(`on10:${r.id}`)) B.avvisa(r.autore, "Lavoro notturno: al massimo 10 ore", `Oggi hai lavorato anche di notte: il limite è 10 ore di lavoro e sei a ${durata(o.lavoro)}.`, "#turno");
    }
  }
  // turni del piano di oggi non ancora iniziati: prima si ricorda all'autista, dopo 15 minuti si avvisa chi gestisce
  for (const r of tutti<{ id: string; dati: string }>("SELECT id, dati FROM doc WHERE tipo='piano' AND via=0 AND json_extract(dati,'$.data')=?", oggiRoma())) {
    const d = JSON.parse(r.dati); if (d.tipo !== "turno" || !d.dalle || !d.persona || !B.utente(d.persona)) continue;
    const inizio = Date.parse(`${d.data}T${d.dalle}:00`), ritardo = ora - inizio; if (!Number.isFinite(inizio) || ritardo < 5 * MIN || ritardo > 4 * ORA) continue;
    if (uno("SELECT 1 FROM doc WHERE tipo='turno' AND via=0 AND autore=? AND (json_extract(dati,'$.fine')=0 OR json_extract(dati,'$.inizio')>=?)", d.persona, inizio - 3 * ORA)) continue;
    if (prendi(`rit-io:${r.id}:${d.data}`)) B.avvisa(d.persona, "Il turno è iniziato?", `Era previsto alle ${d.dalle}: se sei già al lavoro tocca «Inizia turno».`, "#turno");
    if (ritardo >= 15 * MIN && prendi(`rit:${r.id}:${d.data}`)) B.avvisaCapi("Turno non ancora iniziato", `${nome(d.persona)} doveva iniziare alle ${d.dalle}${mezzoNome(d.mezzo)}: in DamaLog il turno non è partito.`, "#piano");
  }
}
const ORA_PROMEMORIA = Math.max(0, Math.min(23, Number(process.env.PROMEMORIA_ORA ?? 18))); // le prove la mettono a 0
const OGNI_RONDA = Math.max(1000, Number(process.env.RONDA_OGNI_MS) || ORA), OGNI_GUARDIA = Math.max(1000, Number(process.env.SORVEGLIA_OGNI_MS) || 5 * MIN); // le prove li accorciano
setTimeout(() => { try { ronda(); } catch (e) { console.error(e); } }, Math.min(20_000, OGNI_RONDA)); setInterval(() => { try { ronda(); } catch (e) { console.error(e); } }, OGNI_RONDA);
setInterval(() => { try { sorveglia(); } catch (e) { console.error(e); } }, OGNI_GUARDIA);

/* ---------------- foto, firme e documenti (PDF) ---------------- */
db.exec("CREATE TABLE IF NOT EXISTS visti(doc TEXT NOT NULL, uid TEXT NOT NULL, quando INTEGER NOT NULL, PRIMARY KEY(doc, uid))");
const fotoContate = new Map<string, { n: number; t: number }>();
const troppeFoto = (uid: string) => { const t = Date.now(); let x = fotoContate.get(uid); if (!x || x.t < t) { x = { n: 0, t: t + ORA }; fotoContate.set(uid, x); } return ++x.n > 400; };
const testa = (b: Uint8Array, a: number, n: number) => String.fromCharCode(...b.slice(a, a + n));
const magia = (b: Uint8Array, tipo: string) => (tipo === "image/jpeg" ? b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff : tipo === "image/png" ? b[0] === 0x89 && testa(b, 1, 3) === "PNG" : tipo === "image/webp" ? testa(b, 0, 4) === "RIFF" && testa(b, 8, 4) === "WEBP" : tipo === "application/pdf" ? testa(b, 0, 5) === "%PDF-" : false);
const MAX_FOTO = 900_000, MAX_PDF = 5_000_000;
/** i documenti della direzione che usano questo file: se ce n'è uno, il file lo scaricano solo la persona a cui è destinato e chi gestisce */
const docDelFile = (id: string) => tutti<{ id: string; per: string; dati: string }>("SELECT id, per, dati FROM doc WHERE tipo='documento' AND via=0 AND json_extract(dati,'$.allegato')=?", id);
const nomeFile = (n: string, tipo: string) => (n.replace(/[^\w.\- ]+/g, "_").slice(0, 70) || "documento") + (tipo === "application/pdf" && !/\.pdf$/i.test(n) ? ".pdf" : "");
async function allegati(req: Request, via: string): Promise<Response | null> {
  const lettura = via.match(/^\/allegati\/([a-z0-9]{20,40})$/);
  if (lettura && req.method === "GET") {
    const c = B.chi(req); if (!c) return json({ errore: "Entra per vedere il file" }, 401);
    const r = uno<{ tipo: string; dati: Uint8Array; autore: string }>("SELECT tipo, dati, autore FROM allegati WHERE id=?", lettura[1]); if (!r) return json({ errore: "File non trovato" }, 404);
    const docs = docDelFile(lettura[1]), privato = docs.length > 0 || r.tipo === "application/pdf", capo = c.ruolo === "capo";
    const mio = docs.find((d) => d.per === c.id) || docs.find((d) => d.per === "");
    if (privato && !capo && !mio && r.autore !== c.id) return json({ errore: "File non trovato" }, 404); // a chi non tocca non diciamo neppure che esiste
    // le foto di un incidente (targhe, documenti, persone) le vedono solo chi l'ha segnalato e chi gestisce
    if (!capo && r.autore !== c.id && uno("SELECT 1 FROM doc WHERE tipo='incidente' AND via=0 AND autore<>? AND instr(dati, ?)>0", c.id, lettura[1])) return json({ errore: "File non trovato" }, 404);
    if (mio && !capo) { fai("INSERT OR IGNORE INTO visti(doc,uid,quando) VALUES(?,?,?)", mio.id, c.id, Date.now()); }
    const h: Record<string, string> = { ...B.SICURE, "Content-Type": r.tipo, "Cache-Control": privato ? "private, no-store" : "private, max-age=31536000, immutable" };
    if (privato) { const d0 = docs[0] ? JSON.parse(docs[0].dati) : null; h["Content-Disposition"] = `inline; filename="${nomeFile(d0?.nomeFile || d0?.titolo || "documento", r.tipo)}"`; }
    return new Response(r.dati, { headers: h });
  }
  const carica = via.match(/^\/api\/allegati\/([a-z0-9]{20,40})$/);
  if (carica && req.method === "POST") {
    const c = B.serveChi(req), tipo = (req.headers.get("content-type") || "").split(";")[0].trim();
    if (!TIPI_FILE.includes(tipo)) no(415, "Si possono caricare solo foto e PDF");
    if (tipo === "application/pdf" && c.ruolo !== "capo") no(403, "I PDF li carica la direzione");
    const max = tipo === "application/pdf" ? MAX_PDF : MAX_FOTO, n = Number(req.headers.get("content-length") || 0); if (n > max) no(413, "File troppo grande");
    const b = new Uint8Array(await req.arrayBuffer()); if (b.length > max) no(413, tipo === "application/pdf" ? "PDF troppo grande: al massimo 5 MB" : "Foto troppo grande"); if (b.length < 64 || !magia(b, tipo)) no(400, "File non valido");
    const c2 = uno<{ autore: string }>("SELECT autore FROM allegati WHERE id=?", carica[1]); if (c2) return c2.autore === c.id ? json({ ok: true }) : json({ errore: "File già caricato da un altro profilo" }, 409);
    if (troppeFoto(c.id)) no(429, "Troppi file in poco tempo: riprova tra un po’");
    fai("INSERT INTO allegati(id,autore,tipo,dati,byte,quando) VALUES(?,?,?,?,?,?)", carica[1], c.id, tipo, b, b.length, Date.now());
    return json({ ok: true });
  }
  if (via === "/api/documenti/visti" && req.method === "GET") { B.serveCapo(req); return json({ visti: tutti("SELECT v.doc, v.uid, v.quando FROM visti v JOIN doc d ON d.id=v.doc AND d.via=0 ORDER BY v.quando DESC LIMIT 2000") }); }
  return null;
}

/* ---------------- collegamento con Dama Work: chiave di sola lettura per turni e piano ---------------- */
db.exec("CREATE TABLE IF NOT EXISTS chiavi(id TEXT PRIMARY KEY, nome TEXT NOT NULL, hash TEXT NOT NULL UNIQUE, creata INTEGER NOT NULL, usata INTEGER NOT NULL DEFAULT 0)");
const sha = (t: string) => createHash("sha256").update(t).digest("hex");
const ORIGINI = (process.env.INTEGRAZIONI_ORIGINI || "https://dama-work-production.up.railway.app").split(",").map((x) => x.trim()).filter(Boolean);
const ore = (ms: number) => Math.round((ms / ORA) * 100) / 100;
async function integrazioni(req: Request, via: string): Promise<Response | null> {
  if (via !== "/api/integrazioni" && !via.startsWith("/api/integrazioni/")) return null;
  const m = req.method;
  if (via === "/api/integrazioni/turni") {
    const o = req.headers.get("origin") || "", cors: Record<string, string> = ORIGINI.includes(o) ? { "Access-Control-Allow-Origin": o, "Access-Control-Allow-Headers": "Authorization", "Access-Control-Allow-Methods": "GET", Vary: "Origin" } : {};
    if (m === "OPTIONS") return new Response(null, { status: 204, headers: cors });
    if (m !== "GET") return null;
    const tok = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "").trim(), k = tok.length >= 30 && tok.length <= 100 ? uno<{ id: string; nome: string }>("SELECT id, nome FROM chiavi WHERE hash=?", sha(tok)) : null;
    if (!k) return json({ errore: "Chiave mancante o non valida" }, 401, cors);
    fai("UPDATE chiavi SET usata=? WHERE id=?", Date.now(), k.id);
    const q = new URL(req.url).searchParams, oggi = oggiRoma(), da = giorno(q.get("da")) || spostaG(oggi, -31), a = giorno(q.get("a")) || oggi;
    if (a < da || giorniTra(da, a) > 93) no(400, "Periodo non valido: al massimo 93 giorni");
    const t0 = Date.parse(da + "T00:00:00"), t1 = Date.parse(spostaG(a, 1) + "T00:00:00"), adesso = Date.now();
    const turni = tutti<{ autore: string; dati: string }>("SELECT autore, dati FROM doc WHERE tipo='turno' AND via=0 AND json_extract(dati,'$.inizio')>=? AND json_extract(dati,'$.inizio')<? ORDER BY json_extract(dati,'$.inizio')", t0, t1).map((r) => {
      const d = JSON.parse(r.dati), c = conta(d.eventi, d.fine, adesso), o = orarioLavoro(d.eventi, d.fine, adesso), m2 = datoDi(d.mezzo, "mezzo");
      return { persona: r.autore, nome: nome(r.autore), inizio: new Date(d.inizio).toISOString(), fine: d.fine ? new Date(d.fine).toISOString() : null, aperto: !d.fine, ore: { turno: ore((d.fine || adesso) - d.inizio), lavoro: ore(o.lavoro), guida: ore(c.guida), altroLavoro: ore(c.lavoro), pause: ore(c.pausa), disponibilita: ore(c.disponibile), notturne: ore(o.notte) }, soste: pezzi(d.eventi, d.fine, adesso).filter((x: any) => x.s === "pausa" || x.s === "disponibile").map((x: any) => [new Date(x.a).toISOString(), new Date(x.b).toISOString(), x.s]), km: d.kmFine && d.kmInizio ? d.kmFine - d.kmInizio : null, mezzo: m2 ? `${m2.nome}${m2.targa ? " " + m2.targa : ""}` : "", manuale: !!d.manuale };
    });
    const piano = tutti<{ dati: string }>("SELECT dati FROM doc WHERE tipo='piano' AND via=0 AND json_extract(dati,'$.data') BETWEEN ? AND ? ORDER BY json_extract(dati,'$.data')", da, a).map((r) => { const d = JSON.parse(r.dati); return { persona: d.persona, nome: nome(d.persona), data: d.data, tipo: d.tipo, dalle: d.dalle, alle: d.alle }; });
    return json({ app: "DamaLog", versione: VERSIONE, da, a, persone: tutti<{ id: string; nome: string }>("SELECT id, nome FROM utenti ORDER BY nome"), turni, piano, nota: "Ore in ore decimali. Lavoro = guida + altro lavoro (D.Lgs. 234/2007). Sola lettura." }, 200, cors);
  }
  const c = B.serveCapo(req);
  if (via === "/api/integrazioni" && m === "GET") return json({ chiavi: tutti("SELECT id, nome, creata, usata FROM chiavi ORDER BY creata DESC") });
  if (via === "/api/integrazioni" && m === "POST") {
    const b = await B.corpo(req), n2 = riga(b.nome, 40) || "Dama Work";
    if (uno<{ n: number }>("SELECT COUNT(*) AS n FROM chiavi")!.n >= 10) no(409, "Ci sono già 10 chiavi: togline una");
    const chiave = "dl_" + randomBytes(24).toString("base64url"), idk = randomBytes(6).toString("hex");
    fai("INSERT INTO chiavi(id,nome,hash,creata) VALUES(?,?,?,?)", idk, n2, sha(chiave), Date.now()); B.registra(c.id, "chiave-creata", n2);
    return json({ id: idk, nome: n2, chiave });
  }
  const md = via.match(/^\/api\/integrazioni\/([a-f0-9]{12})$/);
  if (md && m === "DELETE") { fai("DELETE FROM chiavi WHERE id=?", md[1]); B.registra(c.id, "chiave-tolta", md[1]); return json({ ok: true }); }
  return null;
}
const internet = dati(B);

/** scrive (o toglie) un documento già controllato: la usano la sincronizzazione dei telefoni e gli agenti */
function mettiDoc(c: Chi, x: any, prima: Riga | null | undefined, agg: number, dopo: (() => void)[]) {
  const autore = prima?.autore || c.id, s = ++SEQ;
  if (x.via) { if (!prima) { SEQ--; return; } fai("UPDATE doc SET dati='{}', agg=?, seq=?, via=1 WHERE id=?", agg, s, x.id); B.registra(c.id, "tolto:" + x.tipo, x.id); return; }
  const dati = pulisci(x.tipo, x.dati), per = perDi(x.tipo, dati);
  fai("INSERT INTO doc(id,tipo,autore,per,dati,agg,seq,via) VALUES(?,?,?,?,?,?,?,0) ON CONFLICT(id) DO UPDATE SET dati=excluded.dati, per=excluded.per, agg=excluded.agg, seq=excluded.seq, via=0", x.id, x.tipo, autore, per, JSON.stringify(dati), agg, s);
  if (prima && prima.per && prima.per !== per && !COMUNI.includes(x.tipo)) fai("INSERT INTO tolti(uid,id,seq) VALUES(?,?,?)", prima.per, x.id, s);
  if (x.tipo === "documento" && prima && !prima.via && prima.per === "" && per) for (const u of tutti<{ id: string }>("SELECT id FROM utenti WHERE id<>?", per)) fai("INSERT INTO tolti(uid,id,seq) VALUES(?,?,?)", u.id, x.id, s); // era per tutti, ora per una persona sola
  if (x.tipo === "giro" && prima && prima.per !== per) for (const e of tutti<{ id: string; per: string }>("SELECT id, per FROM doc WHERE tipo='esito' AND json_extract(dati,'$.giro')=?", x.id)) { const s2 = ++SEQ; fai("UPDATE doc SET per=?, seq=? WHERE id=?", per, s2, e.id); if (e.per && e.per !== per) fai("INSERT INTO tolti(uid,id,seq) VALUES(?,?,?)", e.per, e.id, s2); }
  const vecchio = prima && !prima.via ? JSON.parse(prima.dati) : null, perPrima = prima?.per || "";
  dopo.push(() => reagisci(c, x.tipo, x.id, dati, vecchio, autore, per, perPrima));
}

/* ---------------- sincronizzazione ---------------- */
async function sync(req: Request, via: string): Promise<Response | null> {
  if (via !== "/api/sync") return null;
  const c = B.serveChi(req), capo = c.ruolo === "capo";
  const filtro = capo ? "1=1" : `(tipo IN (${COMUNI.map(() => "?").join(",")}) OR autore=? OR per=? OR (tipo='documento' AND per=''))`, arg = capo ? [] : [...COMUNI, c.id, c.id];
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
        mettiDoc(c, x, prima, agg, dopo);
      } catch (e: any) { rifiutati.push({ id: String(x?.id || "").slice(0, 40), errore: String(e?.message || e).slice(0, 160) }); }
    }
  })();
  for (const f of dopo) try { f(); } catch (e) { console.error(e); }
  if (rifiutati.length >= 20) B.anomalia("sync-rifiutati", `${rifiutati.length} documenti rifiutati in una volta da un profilo`, "info");
  return json({ seq: SEQ, rifiutati });
}

/* ---------------- uffici degli agenti: agenti.mjs è lo stesso in tutte le app Dama, agenti-squadra.mjs è di questa ---------------- */
function cambiaAg(x: { id: string; tipo: string; dati?: any; via?: boolean }, nome: string) {
  const dopo: (() => void)[] = [], capi = uno<{ id: string }>("SELECT id FROM utenti WHERE ruolo='capo' ORDER BY creato LIMIT 1")?.id || ""; // chi firma i documenti nuovi: chi gestisce
  db.transaction(() => mettiDoc({ id: capi, nome, ruolo: "capo" } as Chi, x, uno<Riga>("SELECT autore, per, agg, tipo, via, dati FROM doc WHERE id=?", x.id), Date.now(), dopo))();
  for (const f of dopo) try { f(); } catch (e) { console.error(e); } B.registra("", "agente " + nome + (x.via ? ": tolto " : ": ") + x.tipo, x.id); return x.id;
}
const AGENTI: any = agenti({ db, app: "damalog", nome: "DamaLog Logistics", colore: ["#ccff00", "#0a0c00"], gruppo: process.env.GRUPPO_KEY || "", gruppoHash: process.env.GRUPPO_HASH || "", chiave: () => process.env.GEMINI_API_KEY || "", avvisa: (t: string, x: string, dove: string) => B.avvisaCapi(t, x, dove), squadra: squadra({
  docs: (tipo: string) => tutti<any>("SELECT id, autore, per, dati FROM doc WHERE tipo=? AND via=0", tipo).map((r) => ({ ...JSON.parse(r.dati), id: r.id, autore: r.autore, per: r.per })), persone: () => tutti<any>("SELECT id, nome, ruolo FROM utenti"),
  scrivi: (id: string | null, tipo: string, d: any, nome: string) => cambiaAg({ id: id || "ag-" + randomBytes(8).toString("hex"), tipo, dati: d }, nome), togli: (id: string, nome: string) => { const r = uno<Riga>("SELECT tipo FROM doc WHERE id=? AND via=0", id); if (r) cambiaAg({ id, tipo: r.tipo, via: true }, nome); },
  avvisa: (uid: string, titolo: string, corpo: string, link: string) => B.avvisa(uid, titolo, corpo, link), conta, orario: orarioLavoro, scadenzaPrev, SCADENZE, MOTIVI, PROBLEMI, RICHIESTE, VOCI }) });
async function uffici(req: Request, via: string, ip: string): Promise<Response | null> {
  if (via !== "/api/agenti" && !via.startsWith("/api/agenti/")) return null; const c = via === "/api/agenti/gruppo" ? null : B.serveCapo(req); // Dama Group entra con la sua chiave, controllata dal motore
  const r = await AGENTI.rispondi({ metodo: req.method, via, ip, cerca: new URL(req.url).searchParams, corpo: () => B.corpo(req, 60_000), chi: c && { uid: c.id, nome: c.nome, capo: true }, testa: (n: string) => req.headers.get(n) }); return json(r.corpo, r.stato);
}

const servi = (hostname: string) => Bun.serve({
  port: Number(process.env.PORT || 3000), hostname, maxRequestBodySize: 5_300_000, idleTimeout: 30,
  async fetch(req, server) {
    const via = new URL(req.url).pathname, ip = B.ipDi(req, server);
    try {
      const f = B.freno(req, ip, via.startsWith("/api/")); if (f) return f;
      // la via di Dama Work usa la sua chiave, non la sessione: va prima delle vie che chiedono di essere entrati
      if (via === "/api/agenti/gruppo") { const r = await uffici(req, via, ip); if (r) return r; } // Dama Group: come sopra, ha la sua chiave
      if (via === "/api/integrazioni/turni") { const r = await integrazioni(req, via); if (r) return r; }
      return (await B.comuni(req, via, ip)) || (await uffici(req, via, ip)) || (await sync(req, via)) || (await allegati(req, via)) || (await internet(req, via)) || (await integrazioni(req, via)) || B.statico(req, via) || (via.startsWith("/api/") || via.startsWith("/allegati/") ? json({ errore: "Non trovato" }, 404) : B.statico(req, "/index.html")!);
    } catch (e) { return sbaglio(e, json, new URL(req.url).pathname); }
  },
  error(e) { console.error(e); return new Response("Errore", { status: 500 }); },
});
try { servi("::"); } catch { servi("0.0.0.0"); } // «::» risponde anche dalla rete privata di Railway, da dove arriva porta.ts
console.log(`DamaLog ${VERSIONE} pronta · dati in ${DATI}${process.env.ATTIVAZIONE_HASH ? "" : " · manca ATTIVAZIONE_HASH: il primo profilo non si può creare"}`);
