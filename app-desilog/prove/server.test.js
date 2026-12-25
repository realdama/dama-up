// Prove del server di DamaLog: attivazione, inviti, permessi (chi gestisce / autisti), giri assegnati, esiti, cambio di autista,
// turni, richieste, avvisi automatici, foto, ultima modifica che vince, Centrale. bun test prove/
import { afterAll, beforeAll, expect, test } from "bun:test";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createHash } from "node:crypto";

const PORTA = 3300 + Math.floor(Math.random() * 300), BASE = `http://127.0.0.1:${PORTA}`, DIR = mkdtempSync(join(tmpdir(), "desilog-"));
let srv;
beforeAll(async () => {
  srv = Bun.spawn(["bun", join(import.meta.dir, "../server.ts")], { env: { ...process.env, PORT: String(PORTA), DATA_DIR: DIR, ATTIVAZIONE_HASH: createHash("sha256").update("CODICE123").digest("hex"), CENTRALE_KEY: "chiave-centrale-di-prova-1234567890", RONDA_OGNI_MS: "1500", SORVEGLIA_OGNI_MS: "1500", SHIELD_KEY: "" }, stdout: "ignore", stderr: "inherit" });
  for (let i = 0; i < 60; i++) { try { if ((await fetch(BASE + "/health")).ok) return; } catch {} await Bun.sleep(100); }
  throw new Error("server non partito");
});
afterAll(() => { srv?.kill(); rmSync(DIR, { recursive: true, force: true }); });

function cliente() {
  let cookie = "";
  const f = async (metodo, via, corpo, extra = {}) => {
    const r = await fetch(BASE + via, { method: metodo, headers: { "X-Dama": "1", "Content-Type": "application/json", ...(cookie ? { Cookie: cookie } : {}), ...extra }, body: corpo ? JSON.stringify(corpo) : undefined });
    const c = r.headers.get("set-cookie"); if (c) cookie = c.split(";")[0];
    return { stato: r.status, dati: await r.json().catch(() => ({})) };
  };
  f.cookie = () => cookie; return f;
}
const capo = cliente(), luca = cliente(), marco = cliente(), estraneo = cliente();
let uLuca = "", uMarco = "";
const oggi = new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Rome" });
const ora = () => Date.now();
const manda = (chi, ...docs) => chi("POST", "/api/sync", { docs: docs.map((d) => ({ agg: ora(), ...d })) });
const ids = (r) => r.dati.docs.map((d) => d.id).sort();
const avvisi = async (chi) => (await chi("GET", "/api/avvisi")).dati.avvisi.map((a) => a.titolo);
const attendi = async (fn, ms = 6000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await fn()) return true; await Bun.sleep(200); } return false; };

test("si attiva solo con il codice giusto; intestazioni di sicurezza", async () => {
  expect((await capo("GET", "/api/io")).dati.attiva).toBe(true);
  expect((await capo("POST", "/api/attiva", { codice: "SBAGLIATO", nome: "Manuel", pin: "482916" })).stato).toBe(401);
  const r = await capo("POST", "/api/attiva", { codice: "codice-123", nome: "Manuel", pin: "482916" }); expect(r.stato).toBe(200); expect(r.dati.io.ruolo).toBe("capo");
  const p = await fetch(BASE + "/"); expect(p.headers.get("content-security-policy")).toContain("script-src 'self'"); expect(p.headers.get("permissions-policy")).toContain("geolocation=(self)"); expect(p.headers.get("x-frame-options")).toBe("DENY");
  expect((await fetch(BASE + "/api/sync", { method: "POST", headers: { "Content-Type": "application/json", Origin: "https://sito-cattivo.example" }, body: "{}" })).status).toBe(403);
  expect((await estraneo("GET", "/api/sync?da=0")).stato).toBe(401);
});
test("inviti per due autisti", async () => {
  for (const [chi, nome, pin] of [[luca, "Luca", "739154"], [marco, "Marco", "618273"]]) {
    const inv = await capo("POST", "/api/inviti", { ruolo: "membro" }); const r = await chi("POST", "/api/inviti/usa", { codice: inv.dati.codice, nome, pin }); expect(r.stato).toBe(200); expect(r.dati.io.ruolo).toBe("membro");
    if (nome === "Luca") uLuca = r.dati.io.id; else uMarco = r.dati.io.id;
  }
  expect((await luca("POST", "/api/inviti", { ruolo: "membro" })).stato).toBe(403);
});
test("mezzi, piano e bacheca: solo chi gestisce; clienti: tutti, ma non li eliminano", async () => {
  const r = await manda(capo, { id: "mez-frigo1", tipo: "mezzo", dati: { nome: "Iveco frigo", targa: "ab 123 cd", tipo: "frigo", frigo: true, tmin: 0, tmax: 4, km: 180000, scadenze: { revisione: "2020-01-10", assicurazione: "" } } },
    { id: "cli-mercato", tipo: "cliente", dati: { nome: "Mercato ittico", tipo: "cliente", citta: "Palermo", telefono: "091 123456" } },
    { id: "cli-porto", tipo: "cliente", dati: { nome: "Pescheria del porto", tipo: "entrambi", citta: "Mazara del Vallo" } });
  expect(r.dati.rifiutati).toEqual([]);
  const s = await capo("GET", "/api/sync?da=0"); expect(s.dati.docs.find((d) => d.id === "mez-frigo1").dati.targa).toBe("AB123CD");
  const m = await manda(luca, { id: "mez-mio", tipo: "mezzo", dati: { nome: "Furgone" } }, { id: "pia-x", tipo: "piano", dati: { data: oggi, persona: uLuca, tipo: "turno" } }, { id: "bac-x", tipo: "bacheca", dati: { titolo: "Ciao" } }, { id: "cli-nuovo", tipo: "cliente", dati: { nome: "Ristorante Da Nino", tipo: "cliente" } });
  expect(m.dati.rifiutati.map((x) => x.id).sort()).toEqual(["bac-x", "mez-mio", "pia-x"]);
  expect((await manda(luca, { id: "cli-mercato", tipo: "cliente", dati: { nome: "Mercato ittico di Palermo", tipo: "cliente" } })).dati.rifiutati).toEqual([]);
  expect((await manda(luca, { id: "cli-mercato", tipo: "cliente", via: true })).dati.rifiutati[0].errore).toContain("chi gestisce");
});
test("il giro assegnato lo vede solo il suo autista, che riceve l’avviso", async () => {
  const r = await manda(capo, { id: "gir-palermo01", tipo: "giro", dati: { nome: "Giro Palermo", data: oggi, autista: uLuca, mezzo: "mez-frigo1", partenza: "05:30", tappe: [{ id: "t1aaaa", cliente: "cli-mercato", tipo: "consegna", colli: 12, incasso: 15000 }, { id: "t2bbbb", cliente: "cli-porto", tipo: "ritiro" }] } });
  expect(r.dati.rifiutati).toEqual([]);
  expect(ids(await luca("GET", "/api/sync?da=0"))).toContain("gir-palermo01");
  expect(ids(await marco("GET", "/api/sync?da=0"))).not.toContain("gir-palermo01");
  expect(await avvisi(luca)).toContain("Nuovo giro per te");
});
test("un autista non segna consegne sui giri degli altri; chi gestisce sa dei problemi e del giro finito", async () => {
  expect((await manda(marco, { id: "esi-palermo01-t1aaaa", tipo: "esito", dati: { giro: "gir-palermo01", tappa: "t1aaaa", stato: "fatto" } })).dati.rifiutati[0].errore).toContain("non è tuo");
  expect((await manda(luca, { id: "esi-palermo01-t1aaaa", tipo: "esito", dati: { giro: "gir-palermo01", tappa: "t1aaaa", stato: "fatto", nome: "Sig. Rizzo", incassato: 15000 } })).dati.rifiutati).toEqual([]);
  expect((await manda(luca, { id: "esi-palermo01-t2bbbb", tipo: "esito", dati: { giro: "gir-palermo01", tappa: "t2bbbb", stato: "problema", motivo: "chiuso", note: "Saracinesca abbassata" } })).dati.rifiutati).toEqual([]);
  const a = await avvisi(capo); expect(a).toContain("Problema a una tappa"); expect(a).toContain("Giro finito");
});
test("un autista prepara giri solo per sé", async () => {
  await manda(luca, { id: "gir-lucaextra", tipo: "giro", dati: { nome: "Ritiro extra", data: oggi, autista: uMarco, tappe: [] } });
  const g = (await capo("GET", "/api/sync?da=0")).dati.docs.find((d) => d.id === "gir-lucaextra"); expect(g.dati.autista).toBe(uLuca);
});
test("cambio di autista: il giro e le sue consegne passano a Marco e spariscono a Luca", async () => {
  const prima = await luca("GET", "/api/sync?da=0");
  await manda(capo, { id: "gir-palermo01", tipo: "giro", dati: { nome: "Giro Palermo", data: oggi, autista: uMarco, mezzo: "mez-frigo1", tappe: [{ id: "t1aaaa", cliente: "cli-mercato" }, { id: "t2bbbb", cliente: "cli-porto", tipo: "ritiro" }] } });
  const dopo = await luca("GET", "/api/sync?da=" + prima.dati.seq); expect(dopo.dati.tolti).toContain("gir-palermo01");
  const m = ids(await marco("GET", "/api/sync?da=0")); expect(m).toContain("gir-palermo01"); expect(m).toContain("esi-palermo01-t2bbbb");
  expect(ids(await luca("GET", "/api/sync?da=0"))).toContain("esi-palermo01-t1aaaa"); // la consegna che ha firmato lui la vede ancora (è sua)
  expect(await avvisi(marco)).toContain("Nuovo giro per te");
});
test("turni: ognuno il suo; non si cancellano da soli; orari controllati", async () => {
  const t0 = ora() - 3 * 3600_000;
  expect((await manda(luca, { id: "tur-luca1", tipo: "turno", dati: { inizio: t0, fine: 0, mezzo: "mez-frigo1", kmInizio: 180100, eventi: [{ t: t0, s: "lavoro" }, { t: t0 + 600_000, s: "guida" }] } })).dati.rifiutati).toEqual([]);
  expect((await manda(marco, { id: "tur-luca1", tipo: "turno", dati: { inizio: t0, fine: ora() } })).dati.rifiutati[0].errore).toContain("altro profilo");
  expect((await manda(luca, { id: "tur-luca1", tipo: "turno", via: true })).dati.rifiutati[0].errore).toContain("chi gestisce");
  expect((await manda(luca, { id: "tur-male", tipo: "turno", dati: { inizio: ora(), fine: ora() - 3600_000 } })).dati.rifiutati[0].errore).toContain("prima dell");
  expect((await manda(luca, { id: "tur-luca1", tipo: "turno", dati: { inizio: t0, fine: ora(), kmInizio: 180100, kmFine: 180000, eventi: [{ t: t0, s: "lavoro" }] } })).dati.rifiutati[0].errore).toContain("km");
  expect(ids(await marco("GET", "/api/sync?da=0"))).not.toContain("tur-luca1");
  expect(ids(await capo("GET", "/api/sync?da=0"))).toContain("tur-luca1");
});
test("guida di 5 ore senza pausa: avviso di pausa obbligatoria", async () => {
  const t0 = ora() - 5 * 3600_000;
  await manda(marco, { id: "tur-marco1", tipo: "turno", dati: { inizio: t0, fine: 0, eventi: [{ t: t0, s: "guida" }] } });
  expect(await attendi(async () => (await avvisi(marco)).includes("Pausa obbligatoria"))).toBe(true);
});
test("scadenza superata e turno aperto: avvisi della ronda", async () => {
  expect(await attendi(async () => (await avvisi(capo)).includes("Scadenza superata"))).toBe(true);
});
test("richieste: l’autista non si approva da solo; la risposta gli arriva", async () => {
  expect((await manda(luca, { id: "ric-ferie1", tipo: "richiesta", dati: { tipo: "ferie", dal: "2027-01-10", al: "2027-01-15", stato: "approvata" } })).dati.rifiutati[0].errore).toContain("chi gestisce");
  expect((await manda(luca, { id: "ric-ferie1", tipo: "richiesta", dati: { tipo: "ferie", dal: "2027-01-10", al: "2027-01-15", nota: "Matrimonio" } })).dati.rifiutati).toEqual([]);
  expect(await avvisi(capo)).toContain("Nuova richiesta");
  await manda(capo, { id: "ric-ferie1", tipo: "richiesta", dati: { tipo: "ferie", dal: "2027-01-10", al: "2027-01-15", nota: "Matrimonio", stato: "approvata", risposta: "Auguri!" } });
  expect(await avvisi(luca)).toContain("Richiesta approvata");
  expect((await manda(luca, { id: "ric-ferie1", tipo: "richiesta", dati: { tipo: "ferie", dal: "2027-01-01", al: "2027-01-31" } })).dati.rifiutati[0].errore).toContain("risposta");
});
test("temperatura fuori dai limiti e controllo con un guasto: avvisi a chi gestisce", async () => {
  await manda(luca, { id: "tem-1", tipo: "temperatura", dati: { mezzo: "mez-frigo1", gradi: 7.5 } }, { id: "con-1", tipo: "controllo", dati: { mezzo: "mez-frigo1", voci: { luci: "ok", gomme: "no", freni: "ok" }, note: "Gomma anteriore liscia" } });
  const a = await avvisi(capo); expect(a).toContain("Temperatura fuori dai limiti"); expect(a).toContain("Controllo del mezzo");
});
test("piano dei turni e bacheca: avvisi alle persone", async () => {
  await manda(capo, { id: "pia-luca-dom", tipo: "piano", dati: { data: oggi, persona: uLuca, tipo: "turno", dalle: "05:00", alle: "13:00", mezzo: "mez-frigo1" } }, { id: "bac-1", tipo: "bacheca", dati: { titolo: "Chiusura per festività", testo: "Il 26 dicembre si riposa", importante: true } });
  expect(await avvisi(luca)).toContain("Nuovo turno in calendario"); expect((await avvisi(marco)).some((t) => t.includes("Chiusura per festività"))).toBe(true);
  expect(ids(await marco("GET", "/api/sync?da=0"))).toContain("pia-luca-dom"); // il piano lo vede tutta la squadra
});
test("vince la modifica più recente", async () => {
  const t = ora();
  await manda(capo, { id: "cli-porto", tipo: "cliente", agg: t, dati: { nome: "Pescheria del porto", tipo: "entrambi", note: "nuova" } });
  await manda(luca, { id: "cli-porto", tipo: "cliente", agg: t - 60_000, dati: { nome: "Vecchio nome", tipo: "cliente" } });
  expect((await capo("GET", "/api/sync?da=0")).dati.docs.find((d) => d.id === "cli-porto").dati.note).toBe("nuova");
});
test("foto e firme: si caricano solo immagini vere e si vedono solo da dentro", async () => {
  const jpg = new Uint8Array(200); jpg.set([0xff, 0xd8, 0xff, 0xe0]); const id = "a".repeat(10) + "b".repeat(16);
  const su = (corpo, tipo, chi = luca, x = id) => fetch(BASE + "/api/allegati/" + x, { method: "POST", headers: { "X-Dama": "1", "Content-Type": tipo, Cookie: chi.cookie() }, body: corpo });
  expect((await su(jpg, "image/jpeg")).status).toBe(200);
  expect((await su(jpg, "image/png", luca, "c".repeat(26))).status).toBe(400);
  expect((await su(new TextEncoder().encode("<script>"), "text/html", luca, "d".repeat(26))).status).toBe(415);
  expect((await su(jpg, "image/jpeg", marco)).status).toBe(409);
  const g = await fetch(BASE + "/allegati/" + id, { headers: { Cookie: marco.cookie() } }); expect(g.status).toBe(200); expect(g.headers.get("content-type")).toBe("image/jpeg");
  expect((await fetch(BASE + "/allegati/" + id)).status).toBe(401);
});
test("la Centrale vede solo numeri, con la chiave", async () => {
  expect((await fetch(BASE + "/api/centrale")).status).toBe(404);
  const j = await (await fetch(BASE + "/api/centrale", { headers: { Authorization: "Bearer chiave-centrale-di-prova-1234567890" } })).json();
  expect(j.ok).toBe(true); expect(Array.isArray(j.errori)).toBe(true); expect(j.profili).toBe(3); expect(j.doc_giro).toBe(2); expect(j.turni_aperti).toBe(2); expect(JSON.stringify(j)).not.toContain("Rizzo");
});
