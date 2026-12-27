// Prove delle funzioni nuove di DamaLog 1.2: dati da internet (con un finto server al posto di OpenStreetMap, OSRM, MIMIT,
// MET Norway e VIES), preventivi e tariffe, Direzione (recapiti, messaggi, documenti e buste paga protette), chiavi per
// Dama Work, scambio di turni, avvisi del D.Lgs. 234/2007, promemoria del turno di domani, catena del freddo, /health.
// bun test prove/
import { afterAll, beforeAll, expect, test } from "bun:test";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createHash } from "node:crypto";

const PORTA = 3700 + Math.floor(Math.random() * 200), BASE = `http://127.0.0.1:${PORTA}`, DIR = mkdtempSync(join(tmpdir(), "desilog-nuove-"));
const oggi = new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Rome" });
const [gg, mm, aaaa] = [oggi.slice(8, 10), oggi.slice(5, 7), oggi.slice(0, 4)];
const domani = (() => { const d = new Date(oggi + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + 1); return d.toISOString().slice(0, 10); })();

/* ---------- il finto internet ---------- */
const chieste = [];
const finto = Bun.serve({
  port: 0,
  fetch(req) {
    const u = new URL(req.url); chieste.push(u.pathname + u.search);
    if (u.pathname === "/search") return Response.json([{ lat: "41.95120", lon: "12.65030", name: "Centro Agroalimentare Roma", display_name: "Centro Agroalimentare Roma, Via Tenuta del Cavaliere, Guidonia Montecelio, Roma, Lazio, 00012, Italia", address: { road: "Via Tenuta del Cavaliere", house_number: "1", town: "Guidonia Montecelio", postcode: "00012", "ISO3166-2-lvl6": "IT-RM" } }]);
    if (u.pathname.startsWith("/route/v1/driving/")) return Response.json({ code: "Ok", routes: [{ distance: 210000, duration: 8400, geometry: { coordinates: [[9.19, 45.46], [10.1, 45.0], [11.34, 44.49]] }, legs: [{ distance: 210000, duration: 8400, steps: [
      { distance: 10000, mode: "driving", geometry: { coordinates: [[9.19, 45.46], [9.25, 45.4]] }, intersections: [{ location: [9.19, 45.46], classes: [] }] },
      { distance: 200000, mode: "driving", ref: "A1", geometry: { coordinates: [[9.25, 45.4], [11.34, 44.49]] }, intersections: [{ location: [9.25, 45.4], classes: ["motorway", "toll"] }] }] }] }] });
    if (u.pathname === "/prezzo_alle_8.csv") return new Response(`Estrazione del ${oggi}\nidImpianto|descCarburante|prezzo|isSelf|dtComu\n` + Array.from({ length: 80 }, (_, i) => `${1000 + i}|Gasolio|${(1.62 + (i % 10) / 100).toFixed(3)}|${i % 2}|${gg}/${mm}/${aaaa} 07:00:00`).join("\n"));
    if (u.pathname === "/anagrafica_impianti_attivi.csv") return new Response(`Estrazione del ${oggi}\nidImpianto|Gestore|Bandiera|Tipo Impianto|Nome Impianto|Indirizzo|Comune|Provincia|Latitudine|Longitudine\n` + Array.from({ length: 80 }, (_, i) => `${1000 + i}|G|B|Stradale|N|Via|Comune|${i < 40 ? "RM" : "MI"}|41.9|12.5`).join("\n"));
    if (u.pathname === "/compact") return Response.json({ properties: { timeseries: [9, 12, 15].map((h) => ({ time: `${oggi}T${h}:00:00Z`, data: { instant: { details: { air_temperature: h, wind_speed: 4 } }, next_1_hours: { summary: { symbol_code: "rain" }, details: { precipitation_amount: 1 } } } })) } });
    if (u.pathname.startsWith("/ms/IT/vat/")) return Response.json({ isValid: true, name: "DITTA DI PROVA SRL", address: "VIA ROMA 1\n00100 ROMA RM" });
    return new Response("no", { status: 404 });
  },
});
const F = `http://127.0.0.1:${finto.port}`;

let srv;
beforeAll(async () => {
  srv = Bun.spawn(["bun", join(import.meta.dir, "../server.ts")], { env: { ...process.env, PORT: String(PORTA), DATA_DIR: DIR, ATTIVAZIONE_HASH: createHash("sha256").update("CODICE123").digest("hex"), RONDA_OGNI_MS: "1500", SORVEGLIA_OGNI_MS: "1500", PROMEMORIA_ORA: "0", SHIELD_KEY: "", CENTRALE_KEY: "", NOMINATIM_URL: F, PERCORSO_URL: F, MIMIT_URL: F, METEO_URL: F, VIES_URL: F, INTEGRAZIONI_ORIGINI: "https://dama-work.example" }, stdout: "ignore", stderr: "inherit" });
  for (let i = 0; i < 60; i++) { try { if ((await fetch(BASE + "/health")).ok) return; } catch {} await Bun.sleep(100); }
  throw new Error("server non partito");
});
afterAll(() => { srv?.kill(); finto.stop(true); rmSync(DIR, { recursive: true, force: true }); });

function cliente() {
  let cookie = "";
  const f = async (metodo, via, corpo, extra = {}) => {
    const r = await fetch(BASE + via, { method: metodo, headers: { "X-Dama": "1", "Content-Type": "application/json", ...(cookie ? { Cookie: cookie } : {}), ...extra }, body: corpo ? JSON.stringify(corpo) : undefined });
    const c = r.headers.get("set-cookie"); if (c) cookie = c.split(";")[0];
    return { stato: r.status, dati: await r.json().catch(() => ({})) };
  };
  f.cookie = () => cookie; return f;
}
const capo = cliente(), anna = cliente(), bruno = cliente(), estraneo = cliente();
let uAnna = "", uBruno = "", uCapo = "";
const manda = (chi, ...docs) => chi("POST", "/api/sync", { docs: docs.map((d) => ({ agg: Date.now(), ...d })) });
const tutti = async (chi) => (await chi("GET", "/api/sync?da=0")).dati.docs;
const avvisi = async (chi) => (await chi("GET", "/api/avvisi")).dati.avvisi.map((a) => a.titolo);
const attendi = async (fn, ms = 7000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await fn()) return true; await Bun.sleep(200); } return false; };
const carica = (chi, id, corpo, tipo) => fetch(BASE + "/api/allegati/" + id, { method: "POST", headers: { "X-Dama": "1", "Content-Type": tipo, Cookie: chi.cookie() }, body: corpo });
const scarica = (chi, id) => fetch(BASE + "/allegati/" + id, { headers: chi ? { Cookie: chi.cookie() } : {} });
const PDF = new TextEncoder().encode("%PDF-1.4\n1 0 obj << /Type /Catalog >> endobj\ntrailer << /Root 1 0 R >>\n%%EOF\n" + " ".repeat(64));

test("attivazione e due persone della squadra", async () => {
  const r = await capo("POST", "/api/attiva", { codice: "codice-123", nome: "Direzione", pin: "482916" }); expect(r.stato).toBe(200); uCapo = r.dati.io.id;
  for (const [chi, nome, pin] of [[anna, "Anna Verdi", "739154"], [bruno, "Bruno Neri", "618273"]]) {
    const inv = await capo("POST", "/api/inviti", { ruolo: "membro" }); const x = await chi("POST", "/api/inviti/usa", { codice: inv.dati.codice, nome, pin }); expect(x.stato).toBe(200);
    if (nome.startsWith("Anna")) uAnna = x.dati.io.id; else uBruno = x.dati.io.id;
  }
});

test("/health dà solo numeri per la Centrale", async () => {
  const h = await (await fetch(BASE + "/health")).json();
  expect(h.ok).toBe(true); expect(h.app).toBe("desilog"); expect(h.release).toBe("1.4.3"); expect(typeof h.avviato).toBe("number"); expect(h.archivio).toBe(true);
  expect(typeof h.errori24h).toBe("number"); expect(typeof h.copie).toBe("number"); expect(typeof h.ultimaCopia).toBe("number");
  expect(Object.keys(h).sort()).toEqual(["app", "archivio", "avviato", "copie", "errori24h", "ok", "release", "ultimaCopia"]);
});

test("dati da internet: indirizzo, percorso con pedaggi, gasolio di oggi, meteo e partita IVA", async () => {
  expect((await estraneo("GET", "/api/dati/luogo?q=Roma")).stato).toBe(401);
  const l = await capo("GET", "/api/dati/luogo?q=" + encodeURIComponent("Via Tenuta del Cavaliere 1, Guidonia"));
  expect(l.stato).toBe(200); expect(l.dati.risultati[0].lat).toBe(41.9512); expect(l.dati.risultati[0].provincia).toBe("RM"); expect(l.dati.risultati[0].nome).toContain("Centro Agroalimentare Roma");
  expect(chieste.find((x) => x.startsWith("/search")).includes("countrycodes=")).toBe(true);
  await anna("GET", "/api/dati/luogo?mondo=1&q=Tokyo"); expect(chieste.filter((x) => x.startsWith("/search")).pop().includes("countrycodes")).toBe(false);
  const p = await capo("GET", "/api/dati/percorso?p=45.4642,9.19;44.4949,11.3426");
  expect(p.stato).toBe(200); expect(p.dati.km).toBe(210); expect(p.dati.tratti[0].kmPedaggio).toBe(200); expect(p.dati.strade).toContain("A1"); expect(p.dati.linea.length).toBeGreaterThan(1);
  const n = chieste.length; await capo("GET", "/api/dati/percorso?p=45.4642,9.19;44.4949,11.3426"); expect(chieste.length).toBe(n); // dalla cache: non si chiede due volte
  const g = await capo("GET", "/api/dati/gasolio?prov=RM");
  expect(g.stato).toBe(200); expect(g.dati.nazionale.n).toBe(80); expect(g.dati.nazionale.self).toBeGreaterThan(1.6); expect(g.dati.provincia.sigla).toBe("RM"); expect(g.dati.data).toBe(oggi);
  const m = await capo("GET", `/api/dati/meteo?lat=41.9&lon=12.5&giorno=${oggi}`); expect(m.stato).toBe(200); expect(m.dati.cielo).toBe("Pioggia");
  const v = await capo("GET", "/api/dati/piva?n=IT00000010009"); expect(v.dati.valida).toBe(true); expect(v.dati.nome).toBe("DITTA DI PROVA SRL"); expect(v.dati.indirizzo).toBe("VIA ROMA 1, 00100 ROMA RM");
  expect((await capo("GET", "/api/dati/piva?n=IT12345678901")).dati.valida).toBe(false); // cifra di controllo sbagliata: non si chiede neppure al VIES
});

test("preventivi e tariffe: solo chi gestisce; la merce del freddo resta", async () => {
  const prev = { id: "prv-prova-0001", tipo: "preventivo", dati: { numero: "PRV-2026-0001", clienteNome: "Pescheria Rossi", tappe: [{ nome: "Roma", lat: 41.9, lon: 12.5 }, { nome: "Milano", lat: 45.46, lon: 9.19 }], merce: { frigo: true, gradi: 1, freddo: "pesce" }, totale: 1200 } };
  expect((await manda(capo, prev)).dati.rifiutati).toEqual([]);
  expect((await manda(anna, { ...prev, id: "prv-anna-0001" })).dati.rifiutati[0].errore).toContain("solo per chi gestisce");
  expect((await tutti(anna)).some((d) => d.tipo === "preventivo" || d.tipo === "tariffe")).toBe(false);
  expect((await manda(capo, { id: "tariffe-altre", tipo: "tariffe", dati: {} })).dati.rifiutati.length).toBe(1);
  expect((await manda(capo, { id: "tariffe-ditta", tipo: "tariffe", dati: { costoOra: 25, orarioSettimanale: 39, minimoAutisti: 2 } })).dati.rifiutati).toEqual([]);
  const d = (await tutti(capo)).find((x) => x.id === "prv-prova-0001"); expect(d.dati.merce.freddo).toBe("pesce");
  expect((await manda(capo, { id: "mez-frigo-pesce", tipo: "mezzo", dati: { nome: "Frigo pesce", frigo: true, tmin: 0, tmax: 2, freddo: "pesce" } })).dati.rifiutati).toEqual([]);
  expect((await tutti(anna)).find((x) => x.id === "mez-frigo-pesce").dati.freddo).toBe("pesce");
  expect((await manda(capo, { id: "cli-car", tipo: "cliente", dati: { nome: "CAR · Centro Agroalimentare Roma", tipo: "piattaforma", indirizzo: "Via Tenuta del Cavaliere 1", citta: "Guidonia Montecelio", cap: "00012", provincia: "RM", pos: { lat: 41.9512, lon: 12.6503 } } })).dati.rifiutati).toEqual([]);
  expect((await tutti(bruno)).find((x) => x.id === "cli-car").dati.tipo).toBe("piattaforma");
});

test("recapiti della direzione: li scrive chi gestisce, li vedono tutti", async () => {
  const dir = { id: "direzione-contatti", tipo: "direzione", dati: { nome: "Direzione", telefono: "06 1234567", cellulare: "333 1234567", whatsapp: "", email: "direzione@example.it", emailPaghe: "paghe@example.it", orari: "lun-ven 8-17", sede: { nome: "Santa Palomba", lat: 41.7034, lon: 12.5709 } } };
  expect((await manda(anna, dir)).dati.rifiutati[0].errore).toContain("chi gestisce");
  expect((await manda(capo, { ...dir, id: "direzione-altra" })).dati.rifiutati.length).toBe(1);
  expect((await manda(capo, dir)).dati.rifiutati).toEqual([]);
  const v = (await tutti(bruno)).find((x) => x.id === "direzione-contatti"); expect(v.dati.cellulare).toBe("333 1234567"); expect(v.dati.sede.lat).toBe(41.7034);
});

test("messaggi alla direzione: ognuno vede solo la sua conversazione", async () => {
  // Anna prova a scrivere nella conversazione di Bruno: il server la rimette nella sua
  expect((await manda(anna, { id: "mes-anna-0001", tipo: "messaggio", dati: { persona: uBruno, argomento: "paghe", testo: "Nella busta di novembre mancano gli straordinari" } })).dati.rifiutati).toEqual([]);
  expect((await tutti(anna)).find((x) => x.id === "mes-anna-0001").dati.persona).toBe(uAnna);
  expect((await tutti(bruno)).some((x) => x.tipo === "messaggio")).toBe(false);
  expect(await attendi(async () => (await avvisi(capo)).includes("Messaggio da Anna Verdi"))).toBe(true);
  expect((await manda(capo, { id: "mes-dir-0001", tipo: "messaggio", dati: { persona: uAnna, argomento: "paghe", testo: "Controllo con il consulente e ti rispondo entro venerdì" } })).dati.rifiutati).toEqual([]);
  expect((await tutti(anna)).filter((x) => x.tipo === "messaggio").length).toBe(2);
  expect((await tutti(bruno)).some((x) => x.tipo === "messaggio")).toBe(false);
  expect(await attendi(async () => (await avvisi(anna)).includes("Messaggio dalla direzione"))).toBe(true);
  expect((await manda(anna, { id: "mes-dir-0001", tipo: "messaggio", dati: { persona: uAnna, argomento: "paghe", testo: "cambiato" } })).dati.rifiutati[0].errore).toContain("direzione");
  expect((await manda(anna, { id: "mes-vuoto", tipo: "messaggio", dati: { persona: uAnna, testo: "  " } })).dati.rifiutati.length).toBe(1);
});

test("buste paga: il PDF lo carica la direzione e lo scarica solo la persona giusta", async () => {
  const idF = "busta" + "a1b2c3d4e5".repeat(2);
  expect((await carica(anna, "anna" + "x".repeat(22), PDF, "application/pdf")).status).toBe(403);
  expect((await carica(capo, "falso" + "y".repeat(21), new TextEncoder().encode("<html>" + " ".repeat(80)), "application/pdf")).status).toBe(400);
  expect((await carica(capo, idF, PDF, "application/pdf")).status).toBe(200);
  expect((await scarica(anna, idF)).status).toBe(404); // non ancora assegnato: solo chi l'ha caricato
  const busta = { id: "doc-busta-anna-11", tipo: "documento", dati: { persona: uAnna, categoria: "busta", mese: "2026-11", titolo: "Busta paga di novembre 2026", allegato: idF, nomeFile: "Verdi Anna 11-2026.pdf", tipoFile: "application/pdf", byte: PDF.length } };
  expect((await manda(anna, { ...busta, id: "doc-finto-anna" })).dati.rifiutati[0].errore).toContain("direzione");
  expect((await manda(capo, busta)).dati.rifiutati).toEqual([]);
  expect((await tutti(anna)).some((x) => x.id === busta.id)).toBe(true);
  expect((await tutti(bruno)).some((x) => x.id === busta.id)).toBe(false);
  const a = await scarica(anna, idF); expect(a.status).toBe(200); expect(a.headers.get("content-type")).toBe("application/pdf"); expect(a.headers.get("cache-control")).toContain("no-store"); expect(a.headers.get("content-disposition")).toContain("Verdi Anna 11-2026.pdf");
  expect((await scarica(bruno, idF)).status).toBe(404);
  expect((await scarica(null, idF)).status).toBe(401);
  expect((await scarica(capo, idF)).status).toBe(200);
  const visti = (await capo("GET", "/api/documenti/visti")).dati.visti; expect(visti.some((v) => v.doc === busta.id && v.uid === uAnna)).toBe(true);
  expect((await anna("GET", "/api/documenti/visti")).stato).toBe(403);
  expect(await attendi(async () => (await avvisi(anna)).includes("Nuovo documento per te"))).toBe(true);
  expect((await avvisi(bruno)).includes("Nuovo documento per te")).toBe(false);
});

test("documento per tutti, poi per una persona sola: agli altri sparisce", async () => {
  const idF = "circ" + "0123456789".repeat(2) + "zz";
  expect((await carica(capo, idF, PDF, "application/pdf")).status).toBe(200);
  const c = { id: "doc-circolare-1", tipo: "documento", dati: { persona: "", categoria: "comunicazione", titolo: "Regolamento ferie 2027", allegato: idF, nomeFile: "ferie.pdf", tipoFile: "application/pdf" } };
  expect((await manda(capo, c)).dati.rifiutati).toEqual([]);
  expect((await tutti(anna)).some((x) => x.id === c.id)).toBe(true); expect((await tutti(bruno)).some((x) => x.id === c.id)).toBe(true);
  expect((await scarica(bruno, idF)).status).toBe(200);
  const seq = (await bruno("GET", "/api/sync?da=0")).dati.seq;
  expect((await manda(capo, { ...c, dati: { ...c.dati, persona: uAnna } })).dati.rifiutati).toEqual([]);
  const dopo = await bruno("GET", "/api/sync?da=" + seq); expect(dopo.dati.tolti).toContain(c.id);
  expect((await scarica(bruno, idF)).status).toBe(404);
  expect((await scarica(anna, idF)).status).toBe(200);
});

test("chiave per Dama Work: sola lettura di turni e piano, si toglie", async () => {
  expect((await anna("GET", "/api/integrazioni")).stato).toBe(403);
  const k = await capo("POST", "/api/integrazioni", { nome: "Dama Work" }); expect(k.stato).toBe(200); expect(k.dati.chiave).toMatch(/^dl_/);
  const leggi = (chiave, origine) => fetch(BASE + "/api/integrazioni/turni", { headers: { Authorization: "Bearer " + chiave, ...(origine ? { Origin: origine } : {}) } });
  const r = await leggi(k.dati.chiave, "https://dama-work.example"); expect(r.status).toBe(200); expect(r.headers.get("access-control-allow-origin")).toBe("https://dama-work.example");
  const j = await r.json(); expect(j.persone.map((p) => p.nome)).toContain("Anna Verdi"); expect(Array.isArray(j.turni)).toBe(true); expect(j.turni.every((x) => Array.isArray(x.soste))).toBe(true);
  expect((await leggi(k.dati.chiave, "https://sito-cattivo.example")).headers.get("access-control-allow-origin")).toBe(null);
  expect((await leggi("dl_" + "x".repeat(32))).status).toBe(401);
  expect((await capo("GET", "/api/integrazioni")).dati.chiavi[0].usata).toBeGreaterThan(0);
  expect((await capo("DELETE", "/api/integrazioni/" + k.dati.id)).stato).toBe(200);
  expect((await leggi(k.dati.chiave)).status).toBe(401);
});

test("scambio di turno approvato: il piano passa da Anna a Bruno e viceversa", async () => {
  expect((await manda(capo, { id: "pia-anna-d", tipo: "piano", dati: { data: domani, persona: uAnna, tipo: "turno", dalle: "06:00", alle: "14:00" } }, { id: "pia-bruno-d", tipo: "piano", dati: { data: domani, persona: uBruno, tipo: "turno", dalle: "14:00", alle: "22:00" } })).dati.rifiutati).toEqual([]);
  expect((await manda(anna, { id: "ric-scambio-1", tipo: "richiesta", dati: { tipo: "scambio", dal: domani, al: domani, con: uAnna } })).dati.rifiutati[0].errore).toContain("collega");
  expect((await manda(anna, { id: "ric-scambio-1", tipo: "richiesta", dati: { tipo: "scambio", dal: domani, al: domani, con: uBruno } })).dati.rifiutati).toEqual([]);
  expect(await attendi(async () => (await avvisi(bruno)).includes("Scambio di turno"))).toBe(true);
  const r = (await tutti(capo)).find((x) => x.id === "ric-scambio-1");
  expect((await manda(capo, { id: r.id, tipo: "richiesta", dati: { ...r.dati, stato: "approvata" } })).dati.rifiutati).toEqual([]);
  const p = await tutti(capo); expect(p.find((x) => x.id === "pia-anna-d").dati.persona).toBe(uBruno); expect(p.find((x) => x.id === "pia-bruno-d").dati.persona).toBe(uAnna);
  expect(await attendi(async () => (await avvisi(bruno)).includes("Turno scambiato"))).toBe(true);
});

test("la sera prima arriva il promemoria del turno di domani", async () => {
  expect(await attendi(async () => (await avvisi(anna)).some((t) => t.startsWith("Domani: Turno")))).toBe(true);
});

test("D.Lgs. 234/2007: dopo 6 ore di lavoro di fila arriva l'avviso di pausa", async () => {
  const t0 = Date.now() - (6 * 60 + 5) * 60_000;
  expect((await manda(bruno, { id: "tur-bruno-6h", tipo: "turno", dati: { inizio: t0, fine: 0, eventi: [{ t: t0, s: "lavoro" }] } })).dati.rifiutati).toEqual([]);
  expect(await attendi(async () => (await avvisi(bruno)).includes("Pausa per l’orario di lavoro"))).toBe(true);
});
