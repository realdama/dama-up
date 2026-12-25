// Prove di DamaLog 1.3: controlli dei mezzi con note, danni e «sistemata», problemi con lo stato, incidenti riservati con foto,
// avvisi giusti a chi gestisce e a chi segnala, profili creati da chi gestisce con il PIN provvisorio. bun test prove/controlli.test.js
import { afterAll, beforeAll, expect, test } from "bun:test";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createHash } from "node:crypto";

const PORTA = 3700 + Math.floor(Math.random() * 200), BASE = `http://127.0.0.1:${PORTA}`, DIR = mkdtempSync(join(tmpdir(), "damalog-c-"));
let srv;
beforeAll(async () => {
  srv = Bun.spawn(["bun", join(import.meta.dir, "../server.ts")], { env: { ...process.env, PORT: String(PORTA), DATA_DIR: DIR, ATTIVAZIONE_HASH: createHash("sha256").update("CODICE123").digest("hex"), RONDA_OGNI_MS: "400" }, stdout: "ignore", stderr: "ignore" });
  for (let i = 0; i < 60; i++) { try { if ((await fetch(BASE + "/health")).ok) return; } catch {} await Bun.sleep(100); }
  throw new Error("server non partito");
});
afterAll(() => { srv?.kill(); rmSync(DIR, { recursive: true, force: true }); });
function cliente() {
  let cookie = "";
  return async (metodo, via, corpo, tipo = "application/json") => {
    const r = await fetch(BASE + via, { method: metodo, headers: { "X-Dama": "1", "Content-Type": tipo, ...(cookie ? { Cookie: cookie } : {}) }, body: corpo ? (tipo === "application/json" ? JSON.stringify(corpo) : corpo) : undefined });
    const c = r.headers.get("set-cookie"); if (c) cookie = c.split(";")[0]; return { stato: r.status, dati: await r.json().catch(() => ({})) };
  };
}
const capo = cliente(), luca = cliente(), marco = cliente(); let uLuca = "", uMarco = "", pinLuca = "";
const manda = async (chi, ...docs) => { const r = await chi("POST", "/api/sync", { docs: docs.map((d) => ({ agg: Date.now(), ...d })) }); await Bun.sleep(3); return r; };
const leggi = async (chi, id) => (await chi("GET", "/api/sync?da=0")).dati.docs.find((d) => d.id === id);
const avvisi = async (chi) => (await chi("GET", "/api/avvisi")).dati.avvisi;
const attendi = async (fn, ms = 6000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await fn()) return true; await Bun.sleep(150); } return false; };
const JPEG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, ...Array(200).fill(7)]);

test("chi gestisce crea i profili: PIN provvisorio, poi ognuno sceglie il suo", async () => {
  expect((await capo("POST", "/api/attiva", { codice: "codice-123", nome: "Manuel", pin: "482916" })).stato).toBe(200);
  const r = await capo("POST", "/api/profili", { nome: "Luca", ruolo: "membro" }); expect(r.stato).toBe(200); expect(r.dati.pin).toMatch(/^\d{6}$/); expect(r.dati.profilo.provvisorio).toBe(true); expect(r.dati.profilo.ruolo).toBe("membro"); pinLuca = r.dati.pin; uLuca = r.dati.profilo.id;
  expect((await capo("POST", "/api/profili", { nome: "luca" })).stato).toBe(409); expect((await capo("POST", "/api/profili", { nome: "L" })).stato).toBe(400); expect((await capo("POST", "/api/profili", { nome: "Anna", pin: "111111" })).stato).toBe(400);
  const e = await luca("POST", "/api/entra", { nome: "Luca", pin: pinLuca }); expect(e.dati.io.provvisorio).toBe(true);
  expect((await luca("POST", "/api/profili", { nome: "Amico" })).stato).toBe(403);
  expect((await luca("POST", "/api/pin", { nuovo: pinLuca })).stato).toBe(400); expect((await luca("POST", "/api/pin", { nuovo: "123456" })).stato).toBe(400);
  expect((await luca("POST", "/api/pin", { nuovo: "739154" })).stato).toBe(200); expect((await luca("GET", "/api/io")).dati.io.provvisorio).toBe(false);
  expect((await luca("POST", "/api/pin", { nuovo: "739155" })).stato).toBe(401); // da adesso serve il PIN attuale
  expect((await cliente()("POST", "/api/entra", { nome: "Luca", pin: pinLuca })).stato).toBe(401);
  const m = await capo("POST", "/api/profili", { nome: "Marco", ruolo: "membro", pin: "618273" }); uMarco = m.dati.profilo.id; expect((await marco("POST", "/api/entra", { nome: "marco", pin: "618273" })).stato).toBe(200); await marco("POST", "/api/pin", { nuovo: "618274" });
});
test("PIN dimenticato: chi gestisce ne prepara uno, ma non per chi gestisce", async () => {
  const io = (await capo("GET", "/api/io")).dati.io.id; expect((await capo("POST", "/api/profili/" + io, { pinNuovo: true })).stato).toBe(403); expect((await luca("POST", "/api/profili/" + uMarco, { pinNuovo: true })).stato).toBe(403);
  const r = await capo("POST", "/api/profili/" + uMarco, { pinNuovo: true }); expect(r.dati.pin).toMatch(/^\d{6}$/); expect((await marco("GET", "/api/sync?da=0")).stato).toBe(401);
  expect((await marco("POST", "/api/entra", { nome: "Marco", pin: r.dati.pin })).dati.io.provvisorio).toBe(true); expect((await marco("POST", "/api/pin", { nuovo: "618275" })).stato).toBe(200);
});
test("controllo: voci, note, danni, chi gestisce segna «sistemata»", async () => {
  await manda(capo, { id: "mez-uno", tipo: "mezzo", dati: { nome: "Iveco", targa: "AB123CD", tipo: "furgone", frigo: true, assicurazione: "Compagnia prova", polizza: "P-1", soccorso: "800 000000" } });
  expect((await leggi(luca, "mez-uno")).dati.soccorso).toBe("800 000000");
  const uno = { ora: Date.now() - 60000, mezzo: "mez-uno", tipo: "partenza", modo: "veloce", voci: { luci: "ok", gomme: "no", inventata: "no", olio: "" }, nv: { gomme: "Anteriore destra bassa", luci: "non serve" }, sistemate: { gomme: 5 }, partire: "no", km: 1000, carburante: 4, gradi: 1.5, danni: [{ x: 120, y: 200, t: "botta", n: "Porta" }, { x: 5000, y: -4, t: "boh" }], foto: [] };
  expect((await manda(luca, { id: "con-uno", tipo: "controllo", dati: uno })).dati.rifiutati).toEqual([]);
  const d = (await leggi(marco, "con-uno")).dati; expect(d.voci).toEqual({ luci: "ok", gomme: "no" }); expect(d.nv).toEqual({ gomme: "Anteriore destra bassa" }); expect(d.sistemate).toEqual({}); expect(d.partire).toBe("no"); expect(d.danni[0].t).toBe("botta"); expect(d.danni[1].t).toBe("graffio"); expect(d.danni.every((p) => p.x >= 0 && p.x <= 1000 && p.y >= 0 && p.y <= 1000)).toBe(true); expect(d.carburante).toBe(4); expect(d.gradi).toBe(1.5);
  const a = (await avvisi(capo)).find((x) => x.titolo === "URGENTE · Il mezzo resta fermo"); expect(a.testo).toContain("Gomme (Anteriore destra bassa)"); expect(a.link).toBe("#mezzo?id=mez-uno");
  expect((await manda(marco, { id: "con-uno", tipo: "controllo", dati: uno })).dati.rifiutati.length).toBe(1);
  await manda(capo, { id: "con-uno", tipo: "controllo", dati: { ...d, sistemate: { gomme: Date.now() } } }); expect((await leggi(luca, "con-uno")).dati.sistemate.gomme).toBeGreaterThan(1e12);
  await manda(luca, { id: "con-uno", tipo: "controllo", dati: { ...d, sistemate: {} } }); expect((await leggi(luca, "con-uno")).dati.sistemate.gomme).toBeGreaterThan(1e12);
  expect((await manda(luca, { id: "con-vuoto", tipo: "controllo", dati: { mezzo: "mez-uno", voci: {} } })).dati.rifiutati[0].errore).toContain("almeno una voce");
  // un danno in più rispetto al controllo prima: chi gestisce lo sa; se non c'è niente di nuovo, silenzio
  const prima = (await avvisi(capo)).length; await manda(luca, { id: "con-due", tipo: "controllo", dati: { ...uno, ora: Date.now(), voci: { luci: "ok" }, partire: "si", danni: d.danni } }); expect((await avvisi(capo)).length).toBe(prima);
  await manda(luca, { id: "con-tre", tipo: "controllo", dati: { ...uno, ora: Date.now() + 1000, voci: { luci: "ok" }, partire: "si", danni: [...d.danni, { x: 300, y: 300, t: "graffio" }] } }); expect((await avvisi(capo))[0].testo).toContain("un danno nuovo");
});
test("i controlli di prima, senza i campi nuovi, si salvano ancora", async () => {
  expect((await manda(luca, { id: "con-vecchio", tipo: "controllo", dati: { ora: Date.now() - 9e7, mezzo: "mez-uno", voci: { luci: "ok", gomme: "ok" }, km: 900, note: "", foto: [] } })).dati.rifiutati).toEqual([]);
  const d = (await leggi(luca, "con-vecchio")).dati; expect(d.tipo).toBe("partenza"); expect(d.partire).toBe("si"); expect(d.danni).toEqual([]); await manda(luca, { id: "con-vecchio2", tipo: "controllo", dati: { ora: Date.now() - 8e7, mezzo: "mez-uno", voci: { gomme: "no" }, note: "Lisce" } }); expect((await leggi(luca, "con-vecchio2")).dati.partire).toBe("attenzione"); expect(d.carburante).toBe(null);
});
test("problema: chi segnala sa quando se ne occupano e quando è risolto", async () => {
  await manda(luca, { id: "pro-uno", tipo: "problema", dati: { tipo: "gomma", gravita: "alta", serve: ["soccorso", "chiamatemi", "falso"], cammina: "no", mezzo: "mez-uno", testo: "Forata sul Raccordo", stato: "preso", presoDa: uLuca } });
  const d = (await leggi(marco, "pro-uno")).dati; expect(d.stato).toBe("aperto"); expect(d.presoDa).toBe(""); expect(d.serve).toEqual(["soccorso", "chiamatemi"]);
  const a = (await avvisi(capo))[0]; expect(a.titolo).toBe("URGENTE · Gomma forata"); expect(a.testo).toContain("Serve: soccorso stradale, chiamatemi."); expect(a.testo).toContain("Il mezzo è fermo.");
  await manda(capo, { id: "pro-uno", tipo: "problema", dati: { ...d, stato: "preso", presoIl: Date.now(), risposta: "Arriva Marco" } }); expect((await avvisi(luca))[0].titolo).toBe("Ci stiamo pensando"); expect((await avvisi(luca))[0].testo).toContain("Arriva Marco");
  expect((await manda(marco, { id: "pro-uno", tipo: "problema", dati: { ...d, testo: "x" } })).dati.rifiutati.length).toBe(1);
  await manda(luca, { id: "pro-uno", tipo: "problema", dati: { ...d, testo: "Forata, ruota cambiata", stato: "aperto", risposta: "" } }); const e = (await leggi(luca, "pro-uno")).dati; expect(e.stato).toBe("preso"); expect(e.risposta).toBe("Arriva Marco"); expect(e.testo).toContain("cambiata");
  await manda(capo, { id: "pro-uno", tipo: "problema", dati: { ...e, stato: "risolto" } }); expect((await avvisi(luca))[0].titolo).toBe("Problema risolto");
});
test("incidente: lo vedono solo chi c'era e chi gestisce, foto comprese", async () => {
  const f = "abcdefghij0123456789abcdef"; expect((await luca("POST", "/api/allegati/" + f, JPEG, "image/jpeg")).stato).toBe(200);
  const base = { ora: Date.now(), tipo: "tamponamento", luogo: "Via di Porta Medaglia, Roma", mezzo: "mez-uno", feriti: "no", altri: [{ targa: "zz 999 yy", conducente: "Conducente di prova", telefono: "000" }], testimoni: [{ nome: "Testimone di prova" }], modulo: "entrambi", danni: [{ x: 10, y: 10, t: "rotto" }], foto: [{ id: f, k: "scena" }, { id: "../x", k: "scena" }], stato: "chiuso", numero: "123", importo: 5000 };
  expect((await manda(luca, { id: "inc-uno", tipo: "incidente", dati: base })).dati.rifiutati).toEqual([]);
  const d = (await leggi(luca, "inc-uno")).dati; expect(d.stato).toBe("aperto"); expect(d.numero).toBe(""); expect(d.importo).toBe(0); expect(d.altri[0].targa).toBe("ZZ999YY"); expect(d.foto).toEqual([{ id: f, k: "scena" }]);
  expect(await leggi(marco, "inc-uno")).toBeUndefined(); expect((await leggi(capo, "inc-uno")).dati.tipo).toBe("tamponamento");
  expect((await marco("GET", "/allegati/" + f)).stato).toBe(404); const g = await luca("GET", "/allegati/" + f); expect(g.stato).toBe(200); expect((await capo("GET", "/allegati/" + f)).stato).toBe(200);
  const a = (await avvisi(capo)).find((x) => x.titolo === "URGENTE · Incidente"); expect(a.testo).toContain("Tamponamento, Via di Porta Medaglia"); expect(a.link).toBe("#incidente?id=inc-uno");
  await manda(luca, { id: "inc-uno", tipo: "incidente", dati: { ...d, feriti: "lievi", nFeriti: 1 } }); expect((await avvisi(capo)).find((x) => x.titolo === "URGENTE · Ci sono feriti").testo).toContain("Feriti leggeri (1)");
  expect((await manda(marco, { id: "inc-uno", tipo: "incidente", dati: base })).dati.rifiutati.length).toBe(1); expect((await manda(luca, { id: "inc-uno", tipo: "incidente", via: true })).dati.rifiutati[0].errore).toContain("solo chi gestisce");
});
test("incidente: la pratica la segue chi gestisce; chiusa, chi guida non la cambia più", async () => {
  const d = (await leggi(capo, "inc-uno")).dati; await manda(capo, { id: "inc-uno", tipo: "incidente", dati: { ...d, stato: "assicurazione", numero: "S-77", importo: 120000, note: "Mandato tutto" } });
  expect((await avvisi(luca))[0].testo).toContain("mandato all’assicurazione"); await manda(luca, { id: "inc-uno", tipo: "incidente", dati: { ...d, testo: "Ero fermo al semaforo", numero: "" } });
  const e = (await leggi(luca, "inc-uno")).dati; expect(e.numero).toBe("S-77"); expect(e.importo).toBe(120000); expect(e.testo).toContain("semaforo");
  await manda(capo, { id: "inc-uno", tipo: "incidente", dati: { ...e, stato: "chiuso" } }); expect((await manda(luca, { id: "inc-uno", tipo: "incidente", dati: { ...e, testo: "Cambio dopo" } })).dati.rifiutati[0].errore).toContain("chiusa");
  expect((await manda(capo, { id: "inc-uno", tipo: "incidente", via: true })).dati.rifiutati).toEqual([]);
});
test("promemoria dell'assicurazione: entro 3 giorni, una volta sola", async () => {
  await manda(luca, { id: "inc-ieri", tipo: "incidente", dati: { ora: Date.now() - 30 * 36e5, tipo: "manovra", mezzo: "mez-uno", feriti: "no" } }, { id: "inc-quasi", tipo: "incidente", dati: { ora: Date.now() - 30 * 36e5, tipo: "quasi", feriti: "no" } });
  const quanti = async () => (await avvisi(capo)).filter((x) => x.titolo === "Avvisa l’assicurazione").length; expect(await attendi(async () => (await quanti()) === 1)).toBe(true); await Bun.sleep(1200); expect(await quanti()).toBe(1);
});
