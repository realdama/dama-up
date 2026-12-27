// Le otto app finte per le prove: rispondono come quelle vere, con numeri inventati. Uso: bun prove/finte.mjs  (porte 4611-4618, oppure da BASE in poi, nell'ordine di APP)
import { Database } from "bun:sqlite"; import { gruppo } from "../gruppo.mjs"; import { scudo } from "../scudo.mjs"; import { agenti } from "../agenti.mjs"; import { createHash } from "node:crypto";
const CHIAVE = process.env.GRUPPO_KEY || "chiave-di-prova-lunga-abbastanza-1234567890";
const oggi = new Date().toLocaleDateString("sv-SE"), F = {
  seatrade: ["Dama Sea Trade", "1.1", 6, 3, [["Ordini aperti", 14], ["Aste in corso", 2], ["Clienti", 86], ["Articoli a listino", 312]], [["Consegne di oggi", 9]], []],
  damalog: ["DamaLog", "1.4.2", 12, 8, [["Giri di oggi", 5], ["Consegne di oggi", 74], ["Persone in turno", 6]], [["Mezzi fuori", 4]], []],
  zampa: ["Dama Zampa", "10.5", 2, 2, [["Animali in archivio", 128], ["Appuntamenti", 342], ["Vendite registrate", 57], ["Modifiche nelle ultime 24 ore", 19]], [["Appuntamenti di oggi", 6], ["Incasso di oggi", "184 €"]], [["Richieste di appuntamento", 2, "/#agenda"]]],
  work: ["Dama Work", "11.0", 9, 7, [["Schede", 9], ["Turni di questo mese", 141], ["Ore di questo mese", 1088]], [["Al lavoro adesso", 5]], []],
  shield: ["Dama Shield", "1.2", 3, 2, [["Controlli fatti", 231], ["Truffe riconosciute", 17]], [["Controlli di oggi", 4]], []],
  stelvio: ["Stelvio", "10.5", 2, 1, [["Elementi salvati", 76], ["Messaggi in chat, 24 ore", 12]], [["Impegni di oggi", 3]], []],
  home: ["Dama Home", "11.3", 4, 3, [["Dispositivi collegati", 23], ["Automazioni attive", 7], ["Cose successe in casa, 24 ore", 212]], [["Luci accese", 4]], []],
  alfanauti: ["Alfanauti Club", "10.3", 41, 27, [["Soci con tessera attiva", 63], ["Voci in Officina e club", 88], ["Collegati adesso", 4]], [["Prossima tappa, posti presi", 18]], [["Richieste da vedere", 3, "/#/plancia"], ["Messaggi da leggere", 1, "/#/plancia/messaggi"]]],
};
/** gli uffici di Dama Zampa, con un agente solo e un cliente inventato: le altre app finte non li hanno ancora */
const UFFICI = agenti({ db: new Database(":memory:"), app: "zampa", nome: "Dama Zampa", colore: ["#7ac943", "#0b1020"], gruppo: CHIAVE, squadra: { agenti: [{ id: "giada", nome: "Giada", ruolo: "Segreteria", volto: "giada", ufficio: "reception", dalle: "00:00", alle: "23:59", giorni: [0, 1, 2, 3, 4, 5, 6], compiti: ["promemoria"] }], persone: () => [], trova: () => null, azioni: { segna: () => ({ testo: "Segnato" }) }, domande: [{ se: /quanti/, esempio: "Quanti appuntamenti?", dice: () => "Ne ho 6." }],
  compiti: { promemoria: { nome: "Promemoria di domani", spiega: "Prova", modi: ["chiede", "spento"], modo: "chiede", ogni: 1, breve: ["promemoria pronto", "promemoria pronti"], fai: () => [{ chiave: "p1", titolo: "Rocky, domani alle 10:00", testo: "Ciao, ti aspettiamo domani.", azione: { tipo: "fai", cosa: "segna", dati: {}, bottone: "Segna" } }] } } } }); setTimeout(() => UFFICI.giro(), 200);
const stato = { giu: new Set(), errori: {}, copia: {}, riavvii: [] }; let porta = +(process.env.BASE || 4611);
for (const [id, [nome, v, profili, attivi, fa, og, fare]] of Object.entries(F)) {
  const db = new Database(":memory:"), avviato = Date.now() - 3 * 864e5, S = scudo({ nome, gettone: () => "", persona: () => null, avvisa() {} });
  const G = gruppo({ app: id, nome, db, ...(id === "damalog" || id === "shield" ? { impronta: createHash("sha256").update(CHIAVE).digest("hex") } : { chiave: CHIAVE }), scudo: S, archivi: [], dati: () => ({ versione: v, avviato, profili, maxProfili: 60, attivi24h: attivi, ultimaAttivita: Date.now() - 6e5, fa, oggi: og, fare, errori24h: stato.errori[id] || 0, ultimaCopia: `${id}-${stato.copia[id] || oggi}.sqlite`, copie: 14, archivio: true }), copia: async () => { stato.copia[id] = oggi; }, riavvia: () => { stato.riavvii.push(id); }, avvisa() {}, testi: {} });
  Bun.serve({ port: porta++, async fetch(req, srv) {
    const u = new URL(req.url); if (u.pathname === "/prova") { const q = u.searchParams; if (q.has("giu")) q.get("giu") === "1" ? stato.giu.add(id) : stato.giu.delete(id); if (q.has("errori")) stato.errori[id] = +q.get("errori"); if (q.has("copia")) stato.copia[id] = q.get("copia"); if (q.has("segnala")) G.segnala({ tipo: "problema", testo: q.get("segnala"), contatto: "prova@example.com", dove: "#oggi" }, { uid: "u1", nome: "Persona di prova" }, "10.0.0.9"); return Response.json({ riavvii: stato.riavvii }); }
    if (stato.giu.has(id)) return new Response("ferma", { status: 503 }); if (u.pathname === "/health") return Response.json({ ok: true, app: nome, release: v }); if (id === "zampa" && u.pathname === "/api/agenti/gruppo") { const o = await UFFICI.rispondi({ metodo: req.method, via: u.pathname, cerca: u.searchParams, corpo: () => req.json(), chi: null, testa: (n) => req.headers.get(n) }); return Response.json(o.corpo, { status: o.stato }); } if (G.mia(u.pathname)) { const r = await G.bun(req, { chi: null, ip: srv.requestIP(req)?.address, sec: {} }); if (r) return r; } return new Response(nome);
  } });
}
console.log("finte pronte", CHIAVE.length);
