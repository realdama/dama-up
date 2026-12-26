// Dama Home · gli animali di casa: scheda, giornata da spuntare, salute con le date, peso, spese e ricordi.
// Chi ha fatto una cosa si salva come codice della persona, mai come nome: se elimina il suo account qui non resta niente di suo.
import { cambiato, db, Errore, evento, fai, GIORNO, giornoRoma, J, minuti, nuovoId, oraRoma, prossima, tutte, una } from "./base";

db.exec(`CREATE TABLE IF NOT EXISTS animali(id TEXT PRIMARY KEY, dati TEXT, foto TEXT, ospiti INTEGER DEFAULT 0, creato INTEGER, cambiato INTEGER);
CREATE TABLE IF NOT EXISTS animali_righe(id TEXT PRIMARY KEY, animale TEXT, tipo TEXT, giorno TEXT DEFAULT '', dati TEXT, uid TEXT DEFAULT '', ts INTEGER);
CREATE INDEX IF NOT EXISTS i_anr ON animali_righe(animale,tipo,giorno);`);

const SPECIE = ["cane", "gatto", "coniglio", "uccello", "pesce", "roditore", "tartaruga", "cavallo", "altro"];
const GIRO = ["pappa", "acqua", "passeggiata", "pulizia", "medicina", "gioco", "spazzola", "altro"];
const CURE = ["vaccino", "antiparassitario", "farmaco", "visita", "toelettatura", "igiene", "altro"];
const SPESE = ["cibo", "veterinario", "farmaci", "toelettatura", "accessori", "altro"];
const OGNI = ["giorno", "settimana", "2settimane", "mese", "2mesi", "3mesi", "6mesi", "anno"];
const TINTE = ["#FFD23F", "#2EC4F1", "#FF7A93", "#3DDC84", "#B394FF", "#FF8A3D", "#FFB3D1", "#7FE0FF"];
const MAX = { animali: 30, giro: 40, cura: 120, peso: 600, spesa: 2000, diario: 600, documento: 60 } as Record<string, number>;

type U = { id: string; nome: string; ruolo: string };
type Riga = { id: string; animale: string; tipo: string; giorno: string; uid: string; ts: number; d: any };
/** le voci che possono avere una foto, e quelle con una data che non può essere nel futuro */
const CON_FOTO = ["diario", "documento"], PASSATE = ["peso", "spesa", "diario", "documento"];
const T = (v: any, max: number) => String(v ?? "").replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, " ").trim().slice(0, max);
const DATA = (v: any) => (/^\d{4}-\d\d-\d\d$/.test(v || "") && !Number.isNaN(Date.parse(v)) && new Date(v + "T00:00:00Z").toISOString().slice(0, 10) === v ? (v as string) : "");
const ORA = (v: any) => (/^([01]\d|2[0-3]):[0-5]\d$/.test(v || "") ? (v as string) : "");
const UNO = (v: any, l: string[], d = "") => (l.includes(v) ? (v as string) : d);
const NUM = (v: any) => Number(String(v ?? "").replace(/\s/g, "").replace(",", "."));
/** quanti giorni passano da a fino a b (può essere negativo) */
const tra = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / GIORNO);

const schedaDi = (a: any) => J<any>(a?.dati, {});
const righe = (q: string, ...p: any[]): Riga[] => tutte("SELECT * FROM animali_righe " + q, ...p).map((r) => ({ id: r.id, animale: r.animale, tipo: r.tipo, giorno: r.giorno || "", uid: r.uid || "", ts: r.ts, d: J<any>(r.dati, {}) }));
/** quelli che vivono in casa: di chi non c'è più resta la scheda, senza promemoria */
const vivi = (soloOspiti = false) => tutte("SELECT * FROM animali" + (soloOspiti ? " WHERE ospiti=1" : "") + " ORDER BY creato").map((a) => ({ id: a.id as string, ospiti: !!a.ospiti, d: schedaDi(a) })).filter((a) => a.d.stato !== "ricordo");

/* ---- quello che si può scrivere ---- */
function scheda(d: any) {
  const o: any = {}, testi: Record<string, number> = { nome: 40, razza: 60, colore: 80, segni: 300, cibo: 800, allergie: 500, carattere: 600, vetNome: 80, vetTel: 25, vetDove: 140, emergenzaTel: 25, toelettaNome: 60, toelettaTel: 25, polizza: 140, note: 1500 };
  for (const k in testi) if (k in d) o[k] = T(d[k], testi[k]);
  if ("specie" in d) o.specie = UNO(d.specie, SPECIE, "altro");
  if ("sesso" in d) o.sesso = UNO(d.sesso, ["m", "f"]);
  if ("nascita" in d) { o.nascita = DATA(d.nascita); if (o.nascita > giornoRoma()) throw new Errore("La data di nascita è nel futuro."); }
  if ("microchip" in d) o.microchip = T(d.microchip, 30).replace(/\D/g, "").slice(0, 15);
  if ("sterilizzato" in d) o.sterilizzato = !!d.sterilizzato && d.sterilizzato !== "0";
  if ("tinta" in d) o.tinta = UNO(d.tinta, TINTE, TINTE[0]);
  if ("stato" in d) o.stato = UNO(d.stato, ["ricordo"]);
  for (const k of ["vetTel", "emergenzaTel", "toelettaTel"]) if (o[k]) o[k] = o[k].replace(/[^\d+ ]/g, "").trim();
  return o;
}
function riga(tipo: string, d: any, prima: any = {}) {
  const o: any = { ...prima };
  if (tipo === "giro") {
    if ("nome" in d) o.nome = T(d.nome, 80); if ("genere" in d) o.genere = UNO(d.genere, GIRO, "altro"); if ("ora" in d) o.ora = ORA(d.ora); if ("avvisa" in d) o.avvisa = !!d.avvisa; if ("chi" in d) o.chi = T(d.chi, 40);
    if (!o.ora) o.avvisa = false; delete o.avvisato; if (!o.nome) throw new Errore("Scrivi che cosa c'è da fare.");
  } else if (tipo === "cura") {
    if ("nome" in d) o.nome = T(d.nome, 80); if ("genere" in d) o.genere = UNO(d.genere, CURE, "altro"); if ("ogni" in d) o.ogni = UNO(d.ogni, OGNI); if ("ora" in d) o.ora = ORA(d.ora); if ("note" in d) o.note = T(d.note, 400);
    delete o.avvisato; if (!o.nome) throw new Errore("Scrivi che cosa va fatto.");
  } else if (tipo === "peso") {
    if ("kg" in d) o.kg = Math.round(NUM(d.kg) * 1000) / 1000; if (!(o.kg > 0 && o.kg <= 2000)) throw new Errore("Scrivi il peso in numeri, per esempio 12,4.");
  } else if (tipo === "spesa") {
    if ("nome" in d) o.nome = T(d.nome, 80); if ("genere" in d) o.genere = UNO(d.genere, SPESE, "altro"); if ("importo" in d) o.importo = Math.round(NUM(d.importo) * 100) / 100;
    if (!(o.importo > 0 && o.importo <= 100000)) throw new Errore("Scrivi quanto hai speso, per esempio 24,90."); o.genere ||= "altro";
  } else if (tipo === "documento") {
    if ("nome" in d) o.nome = T(d.nome, 80); if ("foto" in d) o.foto = d.foto || ""; if (!o.foto) throw new Errore("Aggiungi la foto del documento."); o.nome ||= "Documento";
  } else { if ("testo" in d) o.testo = T(d.testo, 1000); if ("foto" in d) o.foto = d.foto || ""; if (!o.testo && !o.foto) throw new Errore("Scrivi qualcosa o aggiungi una foto."); }
  return o;
}

/* ---- quello che riceve l'app ---- */
export function animaliPer(u: U) {
  const osp = u.ruolo === "ospite", oggi = giornoRoma(), daMese = `${+oggi.slice(0, 4) - 1}${oggi.slice(4, 7)}`; // gli ultimi dodici mesi, questo compreso
  return tutte("SELECT * FROM animali" + (osp ? " WHERE ospiti=1" : "") + " ORDER BY creato").flatMap((a) => {
    const d = schedaDi(a), di = (tipo: string, ordine: string, quante: number) => righe(`WHERE animale=? AND tipo=? ORDER BY ${ordine} LIMIT ${quante}`, a.id, tipo).map((r) => ({ ...r.d, avvisato: undefined, id: r.id, giorno: r.giorno, uid: r.uid }));
    const giro = di("giro", "COALESCE(json_extract(dati,'$.ora'),'')='', json_extract(dati,'$.ora'), ts", 40), cure = di("cura", "giorno='', giorno, ts", 120);
    // chi lo tiene da ospite vede quello che serve per badargli: niente spese, ricordi, microchip e note
    if (osp) return d.stato === "ricordo" ? [] : [{ id: a.id, foto: a.foto || "", ospiti: true, ...Object.fromEntries(["nome", "specie", "razza", "sesso", "nascita", "tinta", "cibo", "allergie", "carattere", "vetNome", "vetTel", "vetDove", "emergenzaTel"].map((k) => [k, d[k]])), giro, cure: cure.filter((c) => !c.fatto && (c.genere === "farmaco" || c.ora)).map((c) => ({ ...c, storia: undefined })), pesi: [], spese: [], diario: [], documenti: [], mesi: [], generi: [] }];
    return [{ ...d, id: a.id, foto: a.foto || "", ospiti: !!a.ospiti, giro, cure, pesi: di("peso", "giorno DESC", 60), spese: di("spesa", "giorno DESC, ts DESC", 80), diario: di("diario", "giorno DESC, ts DESC", 40), documenti: di("documento", "ts DESC", 60),
      mesi: tutte("SELECT substr(giorno,1,7) m, ROUND(SUM(json_extract(dati,'$.importo')),2) s FROM animali_righe WHERE animale=? AND tipo='spesa' AND substr(giorno,1,7)>? GROUP BY m ORDER BY m", a.id, daMese),
      generi: tutte("SELECT json_extract(dati,'$.genere') k, ROUND(SUM(json_extract(dati,'$.importo')),2) s FROM animali_righe WHERE animale=? AND tipo='spesa' AND substr(giorno,1,4)=? GROUP BY k ORDER BY s DESC", a.id, oggi.slice(0, 4)) }];
  });
}
/** quante cose aspettano oggi: la giornata non ancora spuntata e la salute arrivata a scadenza */
export function daAccudire() {
  const g = giornoRoma(); let n = 0;
  for (const a of vivi()) for (const r of righe("WHERE animale=? AND tipo IN ('giro','cura')", a.id)) if (r.tipo === "giro" ? r.d.fatto?.g !== g : !r.d.fatto && r.giorno && r.giorno <= g) n++;
  return n;
}
export const copiaAnimali = () => tutte("SELECT * FROM animali ORDER BY creato").map((a) => ({ id: a.id, foto: a.foto, ospiti: !!a.ospiti, ...schedaDi(a), righe: righe("WHERE animale=? ORDER BY tipo,giorno", a.id).map(({ d, animale, uid, ...r }) => ({ ...r, ...d })) }));
/** quando una persona elimina il suo account: le cose degli animali restano alla famiglia, senza traccia di lei */
export function dimenticaNegliAnimali(uid: string) {
  fai("UPDATE animali_righe SET uid='' WHERE uid=?", uid);
  for (const r of righe("WHERE instr(dati,?)", uid)) { if (r.d.chi === uid) delete r.d.chi; if (r.d.fatto?.uid === uid) r.d.fatto.uid = ""; if (Array.isArray(r.d.storia)) for (const s of r.d.storia) if (s.uid === uid) s.uid = ""; fai("UPDATE animali_righe SET dati=? WHERE id=?", JSON.stringify(r.d), r.id); }
}

/* ---- strade dell'app: una per la scheda, una per tutto il resto ---- */
type Aiuti = { fotoOk: (f: any, gia?: string) => string; viaFoto: (f: string | null) => void; freno: (k: string, max: number) => void };
export function strade(A: Aiuti): Record<string, (c: { u: U; b: any }) => any> {
  const casa = (u: U) => { if (u.ruolo === "ospite") throw new Errore("Gli ospiti possono solo spuntare quello che fanno.", 403); };
  return {
    "POST animale": ({ u, b }) => {
      casa(u); A.freno("animale:" + u.id, 200);
      if (b.id) {
        const a = una("SELECT * FROM animali WHERE id=?", String(b.id)); if (!a) throw new Errore("Questa scheda non c'è più.", 404);
        if (b.elimina) {
          const foto = [a.foto, ...righe("WHERE animale=? AND tipo IN ('diario','documento')", a.id).map((r) => r.d.foto)];
          db.transaction(() => { fai("DELETE FROM animali_righe WHERE animale=?", a.id); fai("DELETE FROM animali WHERE id=?", a.id); })(); foto.forEach(A.viaFoto); cambiato(); return { ok: true };
        }
        const d = { ...schedaDi(a), ...scheda(b.dati || {}) }; if (!d.nome) throw new Errore("Come si chiama?");
        const foto = "foto" in b ? A.fotoOk(b.foto, a.foto) : a.foto || ""; if (a.foto && foto !== a.foto) A.viaFoto(a.foto);
        fai("UPDATE animali SET dati=?, foto=?, ospiti=?, cambiato=? WHERE id=?", JSON.stringify(d), foto, "ospiti" in b ? (b.ospiti ? 1 : 0) : a.ospiti, Date.now(), a.id); cambiato(); return { ok: true, id: a.id };
      }
      if (una<{ n: number }>("SELECT COUNT(*) n FROM animali")!.n >= MAX.animali) throw new Errore(`Ci sono già ${MAX.animali} schede: è il massimo.`, 409);
      const d = { specie: "altro", ...scheda(b.dati || {}) }; if (!d.nome) throw new Errore("Come si chiama?");
      d.tinta ||= TINTE[una<{ n: number }>("SELECT COUNT(*) n FROM animali")!.n % TINTE.length]; const id = nuovoId();
      fai("INSERT INTO animali(id,dati,foto,ospiti,creato,cambiato) VALUES(?,?,?,?,?,?)", id, JSON.stringify(d), b.foto ? A.fotoOk(b.foto) : "", b.ospiti ? 1 : 0, Date.now(), Date.now());
      evento("casa", `${d.nome} ha la sua scheda`, `Preparata da ${u.nome}`); return { ok: true, id };
    },
    "POST animale-riga": ({ u, b }) => {
      A.freno("animale-riga:" + u.id, 600);
      if (b.id) {
        const [r] = righe("WHERE id=?", String(b.id)), a = r && una("SELECT * FROM animali WHERE id=?", r.animale); if (!r || !a) throw new Errore("Questa voce non c'è più.", 404);
        if (u.ruolo === "ospite" && !(a.ospiti && ["giro", "cura"].includes(r.tipo) && ("fatto" in b || b.annulla) && !b.elimina && !b.dati && !b.costo)) throw a.ospiti ? new Errore("Gli ospiti possono solo spuntare quello che fanno.", 403) : new Errore("Questa voce non c'è più.", 404);
        if (b.elimina) { fai("DELETE FROM animali_righe WHERE id=?", r.id); if (CON_FOTO.includes(r.tipo)) A.viaFoto(r.d.foto); cambiato(); return { ok: true }; }
        if (b.annulla) return annulla(r, u);
        if ("fatto" in b) return segna(r, schedaDi(a).nome, u, b);
        const d = riga(r.tipo, b.dati || {}, r.d), g = "giorno" in b ? DATA(b.giorno) : r.giorno; if (PASSATE.includes(r.tipo) && (!g || g > giornoRoma())) throw new Errore("Controlla la data: è vuota o nel futuro.");
        if (CON_FOTO.includes(r.tipo) && "foto" in (b.dati || {})) { d.foto = A.fotoOk(d.foto, r.d.foto); if (r.d.foto && r.d.foto !== d.foto) A.viaFoto(r.d.foto); }
        if (r.tipo === "cura" && g !== r.giorno) delete d.fatto; giaPassata(r.tipo, g, d);
        fai("UPDATE animali_righe SET dati=?, giorno=? WHERE id=?", JSON.stringify(d), g, r.id); cambiato(); return { ok: true, id: r.id };
      }
      casa(u); const tipo = String(b.tipo), a = una("SELECT id FROM animali WHERE id=?", String(b.animale)); if (!a) throw new Errore("Questa scheda non c'è più.", 404); if (!(tipo in MAX) || tipo === "animali") throw new Errore("Tipo non valido.");
      if (una<{ n: number }>("SELECT COUNT(*) n FROM animali_righe WHERE animale=? AND tipo=?", a.id, tipo)!.n >= MAX[tipo]) throw new Errore("Qui ci sono già troppe voci: togline qualcuna.", 409);
      const d = riga(tipo, b.dati || {}); let g = DATA(b.giorno); if (tipo === "giro") g = ""; else if (tipo !== "cura") { g ||= giornoRoma(); if (g > giornoRoma()) throw new Errore("Questa data è nel futuro."); }
      if (CON_FOTO.includes(tipo)) d.foto = A.fotoOk(d.foto); giaPassata(tipo, g, d);
      if (tipo === "peso") return { ok: true, id: pesa(a.id, g, d, u.id) };
      return { ok: true, id: aggiungi(a.id, tipo, g, d, u.id) };
    },
  };
}
function aggiungi(animale: string, tipo: string, giorno: string, d: any, uid: string) { const id = nuovoId(); fai("INSERT INTO animali_righe(id,animale,tipo,giorno,dati,uid,ts) VALUES(?,?,?,?,?,?,?)", id, animale, tipo, giorno, JSON.stringify(d), uid, Date.now()); cambiato(); return id; }
/** un peso al giorno: se lo si scrive due volte vale l'ultimo */
function pesa(animale: string, g: string, d: any, uid: string) { const [gia] = righe("WHERE animale=? AND tipo='peso' AND giorno=?", animale, g); if (!gia) return aggiungi(animale, "peso", g, d, uid); fai("UPDATE animali_righe SET dati=?, uid=?, ts=? WHERE id=?", JSON.stringify(d), uid, Date.now(), gia.id); cambiato(); return gia.id; }
const SPESA_DI: Record<string, string> = { vaccino: "veterinario", visita: "veterinario", antiparassitario: "farmaci", farmaco: "farmaci", toelettatura: "toelettatura", igiene: "accessori" };
/** un orario che oggi è già passato non deve suonare appena lo si scrive */
function giaPassata(tipo: string, g: string, d: any) { const oggi = giornoRoma(); if (d.ora && d.ora <= oraRoma() && (tipo === "giro" || g === oggi)) d.avvisato = oggi + d.ora; }
/** Toglie l'ultima volta segnata per errore: la data torna quella di prima. */
function annulla(r: Riga, u: U) {
  if (r.tipo !== "cura") return segna(r, "", u, { fatto: false }); const [ultima, ...prima] = r.d.storia || []; if (!ultima) throw new Errore("Non c'è niente da annullare.");
  if (u.ruolo === "ospite" && ultima.uid !== u.id) throw new Errore("Puoi annullare solo quello che hai segnato tu.", 403);
  const d = { ...r.d, storia: prima }; delete d.fatto; delete d.avvisato; giaPassata("cura", ultima.era || r.giorno, d); fai("UPDATE animali_righe SET dati=?, giorno=? WHERE id=?", JSON.stringify(d), ultima.era || r.giorno, r.id); cambiato(); return { ok: true };
}
/** Spunta o toglie la spunta. Se due persone segnano la stessa cosa vale la prima: così nessuno dà la pappa due volte. */
function segna(r: Riga, nome: string, u: U, b: any) {
  const adesso = Date.now(), quando = Number(b.ts) > adesso - 3 * GIORNO && Number(b.ts) <= adesso ? Number(b.ts) : adesso, oggi = giornoRoma(), d = r.d;
  if (r.tipo === "giro") {
    const g = giornoRoma(quando);
    if (!b.fatto) { delete d.fatto; }
    else { if (d.fatto?.g === g && d.fatto.uid !== u.id) return { ok: true, gia: d.fatto }; if (!d.fatto || d.fatto.g <= g) d.fatto = { g, uid: u.id, ts: quando }; }
    fai("UPDATE animali_righe SET dati=? WHERE id=?", JSON.stringify(d), r.id); cambiato(); return { ok: true };
  }
  if (!b.fatto) { delete d.fatto; fai("UPDATE animali_righe SET dati=? WHERE id=?", JSON.stringify(d), r.id); cambiato(); return { ok: true }; }
  const g = DATA(b.giorno) || giornoRoma(quando); if (g > oggi) throw new Errore("Questa data è nel futuro.");
  if (d.ogni === "giorno" && d.storia?.[0]?.g === g && r.giorno > g) return { ok: true, prossima: r.giorno, gia: d.storia[0] };
  d.storia = [{ g, uid: u.id, era: r.giorno, ts: adesso, ...(b.note ? { note: T(b.note, 300) } : {}) }, ...(d.storia || [])].slice(0, 30); delete d.avvisato;
  const poi = d.ogni ? prossima(g, d.ogni) : ""; if (poi) delete d.fatto; else d.fatto = g; // la volta dopo si conta dal giorno in cui è stata fatta davvero
  fai("UPDATE animali_righe SET dati=?, giorno=? WHERE id=?", JSON.stringify(d), poi || r.giorno, r.id);
  const costo = Math.round(NUM(b.costo) * 100) / 100; if (costo > 0 && costo <= 100000) aggiungi(r.animale, "spesa", g, { nome: d.nome, genere: SPESA_DI[d.genere] || "altro", importo: costo }, u.id);
  if (d.ogni !== "giorno") evento("casa", `${nome}: ${d.nome}`, `Fatto. Segnato da ${u.nome}${poi ? `. Prossima volta: ${poi.split("-").reverse().join("/")}` : ""}`);
  cambiato(); return { ok: true, prossima: poi };
}

/* ---- avvisi ---- */
type Avviso = (titolo: string, testo: string, o: { url: string; tag: string; uid?: string }) => any;
const elenco = (l: string[]) => (l.length < 2 ? l[0] || "" : l.slice(0, -1).join(", ") + " e " + l.at(-1));
/** Una volta al giorno, la mattina: date della salute (una settimana prima, il giorno giusto, poi ogni tanto) e compleanni. */
export function mattina(avvisa: Avviso) {
  const g = giornoRoma(), nato = (x: string) => x.slice(5) === g.slice(5) || (x.slice(5) === "02-29" && g.slice(5) === "02-28" && new Date(Date.UTC(+g.slice(0, 4), 1, 29)).getUTCMonth() !== 1);
  for (const { id, d } of vivi()) {
    const oggi: string[] = [], domani: string[] = [], tardi: string[] = [], presto: string[] = [];
    for (const r of righe("WHERE animale=? AND tipo='cura' AND giorno<>''", id)) {
      if (r.d.fatto || (r.d.ora && r.d.genere === "farmaco")) continue; // le medicine con un orario avvisano da sole, all'ora giusta
      const n = tra(r.giorno, g), spesso = ["giorno", "settimana"].includes(r.d.ogni), nome = r.d.nome + (r.d.ora ? ` alle ${r.d.ora}` : "");
      if (!n) oggi.push(nome); else if (n === 2 || (n > 0 && n % 7 === 0)) tardi.push(r.d.nome); else if (n === -1 && r.d.ora) domani.push(nome); else if (n === -7 && !spesso) presto.push(r.d.nome);
    }
    const url = `/#animali/${id}/salute`;
    if (oggi.length) avvisa(`${d.nome}: oggi`, elenco(oggi), { url, tag: "salute-" + id });
    if (domani.length) avvisa(`${d.nome}: domani`, elenco(domani), { url, tag: "domani-" + id });
    if (tardi.length) avvisa(`${d.nome}: è in ritardo`, elenco(tardi), { url, tag: "ritardo-" + id });
    if (presto.length) avvisa(`${d.nome}: tra una settimana`, elenco(presto), { url, tag: "presto-" + id });
    if (d.nascita && d.nascita < g && nato(d.nascita)) { const n = +g.slice(0, 4) - +d.nascita.slice(0, 4); avvisa(`Oggi è il compleanno di ${d.nome}`, n === 1 ? "Compie un anno" : `Compie ${n} anni`, { url: `/#animali/${id}`, tag: "festa-" + id }); }
  }
}
/** Ogni pochi secondi: pappa, passeggiate e medicine al loro orario, solo se nessuno le ha già segnate. Visite e appuntamenti un'ora prima. */
export function allOra(avvisa: Avviso) {
  const g = giornoRoma(), adesso = minuti(oraRoma()); let uno = false;
  for (const { id, d: a } of vivi()) for (const r of righe("WHERE animale=? AND tipo IN ('giro','cura') AND json_extract(dati,'$.ora')<>''", id)) {
    const d = r.d, giro = r.tipo === "giro", quando = giro ? g : r.giorno, prima = giro || d.genere === "farmaco" ? 0 : 60, segno = quando + d.ora; if (giro ? !d.avvisa || d.fatto?.g === g : d.fatto || !quando || quando > g) continue;
    if (d.avvisato === segno || (quando === g && minuti(d.ora) - prima > adesso)) continue;
    d.avvisato = segno; fai("UPDATE animali_righe SET dati=? WHERE id=?", JSON.stringify(d), r.id); uno = true; const passati = adesso - minuti(d.ora), data = quando.split("-").reverse().join("/");
    if ((giro && passati > 90) || (prima && (quando < g || passati > 0))) continue; // il server era fermo: un avviso così in ritardo non serve
    const testo = giro ? `Sono le ${d.ora}. Quando è fatto, spuntalo: così lo sanno tutti.` : quando < g ? `Era per le ${d.ora} del ${data}` : prima ? `Oggi alle ${d.ora}${d.note ? ". " + d.note : ""}` : d.note || `Sono le ${d.ora}`;
    avvisa(`${a.nome}: ${d.nome}`, testo, { url: `/#animali/${id}${giro ? "" : "/salute"}`, tag: "animale-" + r.id, uid: d.chi && una("SELECT 1 FROM utenti WHERE id=? AND attivo=1", d.chi) ? d.chi : undefined });
  }
  return uno;
}

/* ---- la chat della casa: «ho dato la pappa a Rocky», «quando ha il vaccino?» ---- */
const COSE: [string, RegExp, string][] = [
  ["pappa", /\b(pappa|mangiare|mangiato|cibo|croccantin\w*|crocchett\w*|colazione|cena|pranzo|fieno|umido)\b/, "La pappa"], ["passeggiata", /\b(fuori|passeggiat\w*|passeggio|pipi|parco|uscit\w*|giretto)\b/, "La passeggiata"],
  ["acqua", /\bacqua\b/, "L'acqua"], ["pulizia", /\b(lettiera|gabbia|gabbietta|acquario|cuccia|sabbietta)\b/, "La pulizia"], ["medicina", /\b(medicin\w*|pastigli\w*|pillol\w*|gocce|antibiotic\w*|sciroppo)\b/, "La medicina"], ["spazzola", /\b(spazzol\w*|pettinat\w*)\b/, "La spazzola"],
];
const SALUTE: [string, RegExp][] = [["vaccino", /\bvaccin\w*\b/], ["antiparassitario", /\b(antiparassit\w*|pulci|zecche|filaria|vermifug\w*|sverminazion\w*|vermi)\b/], ["visita", /\b(visita|veterinari\w*|controllo|dottore)\b/], ["toelettatura", /\b(toelett\w*|tosatura|bagnetto|tosa\w*)\b/], ["farmaco", /\b(medicin\w*|pastigli\w*|pillol\w*|cura)\b/]];
const PAROLE: Record<string, RegExp> = { cane: /\b(cane|cagna|cagnolin\w|cucciol\w)\b/, gatto: /\b(gatt[oai]\w*|micio|micia)\b/, coniglio: /\bconigli\w*\b/, uccello: /\b(uccellin\w|canarin\w|pappagall\w*)\b/, pesce: /\bpesc[ei]\w*\b/, roditore: /\b(cricet\w|cavi[ae]|topolin\w)\b/, tartaruga: /\btartarug\w*\b/, cavallo: /\bcavall\w\b/, altro: /$^/ };
const kg = (x: number) => (x < 1 ? `${Math.round(x * 1000)} grammi` : `${String(Math.round(x * 100) / 100).replace(".", ",")} chili`);
const eta = (n: string, g: string) => { const m = (+g.slice(0, 4) - +n.slice(0, 4)) * 12 + (+g.slice(5, 7) - +n.slice(5, 7)) - (g.slice(8) < n.slice(8) ? 1 : 0), a = Math.floor(m / 12); return m < 1 ? "meno di un mese" : m < 12 ? `${m} ${m === 1 ? "mese" : "mesi"}` : `${a} ${a === 1 ? "anno" : "anni"}${m % 12 && a < 3 ? ` e ${m % 12} ${m % 12 === 1 ? "mese" : "mesi"}` : ""}`; };
export function parlaDiAnimali(frase: string, N: (s: string) => string, bella: (d: string) => string, u: U): null | { testo: string; azioni?: any[] } {
  const f = N(frase), F = ` ${f} `, g = giornoRoma(), osp = u.ruolo === "ospite", tutti = vivi(osp); if (!tutti.length || /\b(che tempo|meteo|piove\w*|pioggia)\b/.test(f)) return null;
  const giri = (id: string) => righe("WHERE animale=? AND tipo='giro'", id).sort((x, y) => (x.d.ora || "99").localeCompare(y.d.ora || "99"));
  const cosa = COSE.find(([, re]) => re.test(f)), dritto = /\b(lettiera|sabbietta|gabbi\w+|acquario|croccantin\w*|crocchett\w*)\b/.test(f);
  let l = tutti.filter((a) => N(a.d.nome) && F.includes(` ${N(a.d.nome)} `)); if (!l.length) l = tutti.filter((a) => PAROLE[a.d.specie]?.test(f)); if (!l.length && /\banimali\b/.test(f)) l = tutti;
  if (!l.length && cosa && dritto) { const c = tutti.filter((a) => giri(a.id).some((r) => r.d.genere === cosa[0])); if (c.length === 1) l = c; } // «ho pulito la lettiera»: ce l'ha solo il gatto
  if (!l.length) return null;
  const a = l[0], uno = l.length === 1, f_ = a.d.sesso === "f", chiede = /^(che|quant\w*|qual\w*|cosa|chi|quando|come|hai|avete|hanno|qualcuno)\b/.test(f) || /\?\s*$/.test(frase), vai = (d = "") => [{ t: "vai", a: uno ? `animali/${a.id}${d && "/" + d}` : "animali", n: uno ? `Apri ${a.d.nome}` : "Apri gli animali" }];
  const nome = (id: string) => (id && una("SELECT nome FROM utenti WHERE id=?", id)?.nome) || "";
  let x: RegExpMatchArray | null;
  // peso
  if (uno && !osp && !chiede && (x = f.match(/\b(?:pesa|peso|pesato)\b\D{0,14}(\d+(?:[.,]\d+)?) ?(kg|chil\w*|gr\w*|g|ett\w*)?\b/))) {
    const v = Math.round(NUM(x[1]) * (/^g/.test(x[2] || "") ? 0.001 : /^ett/.test(x[2] || "") ? 0.1 : 1) * 1000) / 1000;
    if (v > 0 && v <= 2000) { pesa(a.id, g, { kg: v }, u.id); return { testo: `Segnato: ${a.d.nome} pesa ${kg(v)}.`, azioni: vai("peso") }; }
  }
  if (uno && !osp && /\b(quanto pesa|peso)\b/.test(f)) { const [p] = righe("WHERE animale=? AND tipo='peso' ORDER BY giorno DESC LIMIT 1", a.id); return { testo: p ? `${a.d.nome} pesa ${kg(p.d.kg)}. L'ultimo peso è ${p.giorno === g ? "di oggi" : "del " + p.giorno.split("-").reverse().join("/")}.` : `Non ho ancora il peso di ${a.d.nome}. Dimmi per esempio: «${a.d.nome} pesa 12,4 chili».`, azioni: vai("peso") }; }
  // età
  if (uno && /\b(quanti (anni|mesi)|che eta|compleanno|compie|nat[oa])\b/.test(f)) return { testo: a.d.nascita ? `${a.d.nome} ha ${eta(a.d.nascita, g)}. È nat${f_ ? "a" : "o"} il ${a.d.nascita.split("-").reverse().join("/")}.` : `Non so ancora quando è nat${f_ ? "a" : "o"} ${a.d.nome}: scrivilo nella sua scheda.`, azioni: vai("scheda") };
  // la giornata. Si segna solo quello che dice chi l'ha fatto («ho dato la pappa»): «ha mangiato», senza punto di domanda, dalla voce può essere una domanda
  const fatto = !chiede && !/\b(non|stat[oa])\b/.test(f) && /\b(ho|abbiamo)\b.*\b(dat[oa]|portat[oaie]|fatt[oa]|pulit[oa]|cambiat[oa]|mess[oa]|spazzolat[oa]|pettinat[oa]|riempit[oa])\b|^(?!.*\b(ha|hanno|e)\b).*\b(dat[oa]|fatt[oa]|cambiat[oa]|pulit[oa])\b/.test(f);
  if (cosa && (fatto || chiede || /\b(ha|hanno|e|non)\b/.test(f)) && !/\b(quando (ha|deve|devo|dobbiamo|scade)|accend\w*|spegn\w*)\b/.test(f)) {
    const p: string[] = [];
    for (const y of l) {
      const v = giri(y.id).filter((r) => r.d.genere === cosa[0]); if (!v.length) { p.push(`Per ${y.d.nome} non c'è una voce così: aggiungila nella sua scheda.`); continue; }
      const no = v.filter((r) => r.d.fatto?.g !== g), si = v.filter((r) => r.d.fatto?.g === g), da = (r: Riga) => { const n = nome(r.d.fatto.uid); return `${r.d.nome.toLowerCase()} (${n ? n + ", " : ""}${oraRoma(r.d.fatto.ts)})`; };
      if (fatto && no.length) { const m = minuti(oraRoma()), via = (r: Riga) => (r.d.ora ? Math.abs(minuti(r.d.ora) - m) : 0), r = no.sort((q, w) => via(q) - via(w))[0]; segna(r, y.d.nome, u, { fatto: true }); p.push(`Segnato per ${y.d.nome}: ${r.d.nome.toLowerCase()}.`); }
      else p.push(`${y.d.nome}. ${[si.length && `${fatto ? "Era già tutto fatto" : "Già fatto"}: ${elenco(si.map(da))}.`, no.length && `Ancora da fare: ${elenco(no.map((r) => r.d.nome.toLowerCase() + (r.d.ora ? ` alle ${r.d.ora}` : "")))}.`].filter(Boolean).join(" ")}`);
    }
    return { testo: p.join("\n"), azioni: vai() };
  }
  if (osp) return null;
  // la salute
  const s = SALUTE.find(([, re]) => re.test(f)), scritte = (id: string) => righe("WHERE animale=? AND tipo='cura' AND giorno<>'' ORDER BY giorno", id).filter((r) => !r.d.fatto), detta = (r: Riga) => `${r.d.nome}, ${bella(r.giorno)}${r.giorno < g ? " (in ritardo)" : ""}`;
  if (s && (chiede || /\b(prossim\w*|scad\w*)\b/.test(f))) return { testo: l.map((y) => { const c = scritte(y.id).filter((r) => r.d.genere === s[0] || s[1].test(N(r.d.nome))); return c.length ? `${y.d.nome}: ${c.slice(0, 3).map(detta).join("; ")}.` : `Per ${y.d.nome} non c'è una data segnata.`; }).join("\n"), azioni: vai("salute") };
  if (/\b(come sta\w*|cosa (deve|devono|c e da) fare|da fare|oggi|prossime cose)\b/.test(f) && (chiede || f.split(" ").length < 6)) return { testo: l.map((y) => { const t = giri(y.id), no = t.filter((r) => r.d.fatto?.g !== g), c = scritte(y.id)[0]; return `${y.d.nome}. ${[no.length ? `Oggi manca: ${elenco(no.map((r) => r.d.nome.toLowerCase()))}.` : t.length ? "Oggi è tutto fatto." : "", c && `Prossima data: ${detta(c)}.`].filter(Boolean).join(" ") || "Niente in programma."}`; }).join("\n"), azioni: vai() };
  return null;
}
