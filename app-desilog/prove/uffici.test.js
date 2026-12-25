// Prove degli uffici di DamaLog: chi entra, che cosa preparano gli agenti, che cosa cambia nei dati quando si approva, chiave di Dama Group. bun test prove/uffici.test.js
import { afterAll, beforeAll, expect, test } from "bun:test";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createHash } from "node:crypto";
const PORTA = 3650 + Math.floor(Math.random() * 250), BASE = `http://127.0.0.1:${PORTA}`, DIR = mkdtempSync(join(tmpdir(), "damalog-uffici-")), CHIAVE = "chiave-di-gruppo-di-prova-123456789";
let srv;
beforeAll(async () => {
  srv = Bun.spawn(["bun", join(import.meta.dir, "../server.ts")], { env: { ...process.env, GEMINI_API_KEY: "", PORT: String(PORTA), DATA_DIR: DIR, ATTIVAZIONE_HASH: createHash("sha256").update("CODICE123").digest("hex"), GRUPPO_KEY: CHIAVE }, stdout: "ignore", stderr: "inherit" });
  for (let i = 0; i < 60; i++) { try { if ((await fetch(BASE + "/health")).ok) return; } catch {} await Bun.sleep(100); } throw new Error("server non partito");
});
afterAll(() => { srv?.kill(); rmSync(DIR, { recursive: true, force: true }); });
const cliente = () => { let cookie = ""; return async (metodo, via, corpo, extra = {}) => { const r = await fetch(BASE + via, { method: metodo, headers: { "X-Dama": "1", "Content-Type": "application/json", ...(cookie ? { Cookie: cookie } : {}), ...extra }, body: corpo ? JSON.stringify(corpo) : undefined }), c = r.headers.get("set-cookie"); if (c) cookie = c.split(";")[0]; return { stato: r.status, dati: await r.json().catch(() => ({})) }; }; };
const capo = cliente(), luca = cliente(), nessuno = cliente(), giorno = (n) => new Date(Date.now() + n * 864e5).toLocaleDateString("sv-SE", { timeZone: "Europe/Rome" });
const manda = (chi, ...docs) => chi("POST", "/api/sync", { docs: docs.map((d) => ({ agg: Date.now(), ...d })) }), docs = async (chi) => (await chi("GET", "/api/sync?da=0")).dati.docs, uno = async (chi, id) => (await docs(chi)).find((d) => d.id === id), avvisi = async (chi) => (await chi("GET", "/api/avvisi")).dati.avvisi.map((a) => a.titolo);
let uLuca = "", uCapo = "";

test("si preparano chi gestisce, un autista e dati inventati", async () => {
  uCapo = (await capo("POST", "/api/attiva", { codice: "codice-123", nome: "Capo Prova", pin: "482916" })).dati.io.id; const inv = (await capo("POST", "/api/inviti", { ruolo: "membro" })).dati.codice, r = await luca("POST", "/api/inviti/usa", { codice: inv, nome: "Luca Prova", pin: "716253" }); uLuca = r.dati.io?.id || ""; expect(uLuca).not.toBe("");
  const s = await manda(capo, { id: "cl-uno", tipo: "cliente", dati: { nome: "Pescheria Prova", referente: "Anna", telefono: "333 1112223", tipo: "cliente", citta: "Roma" } }, { id: "me-uno", tipo: "mezzo", dati: { nome: "Daily 1", targa: "AA000AA", frigo: true, tmin: 0, tmax: 2, km: 1000, scadenze: { revisione: giorno(6) }, attivo: true } },
    { id: "gi-uno", tipo: "giro", dati: { nome: "Roma Nord", data: giorno(1), autista: "", mezzo: "", partenza: "05:00", tappe: [{ id: "t1a1", cliente: "cl-uno", tipo: "consegna", dalle: "06:00", alle: "08:00", merce: "spigole" }] } }, { id: "pi-uno", tipo: "piano", dati: { data: giorno(1), persona: uLuca, tipo: "turno", dalle: "05:00", alle: "13:00", mezzo: "me-uno" } });
  expect(s.dati.rifiutati).toEqual([]); const l = await manda(luca, { id: "ri-uno", tipo: "richiesta", dati: { tipo: "ferie", dal: giorno(20), al: giorno(21) } }, { id: "te-uno", tipo: "temperatura", dati: { mezzo: "me-uno", gradi: 6.5, ora: Date.now() } }); expect(l.dati.rifiutati).toEqual([]);
});
test("li apre solo chi gestisce", async () => { expect((await nessuno("GET", "/api/agenti")).stato).toBe(401); expect((await luca("GET", "/api/agenti")).stato).toBe(403); expect((await luca("POST", "/api/agenti/lavora", {})).stato).toBe(403); const r = await capo("GET", "/api/agenti"); expect(r.dati.agenti.map((a) => a.id)).toEqual(["bruno", "greta", "dario", "ines"]); expect(r.dati.nome).toBe("DamaLog Logistics"); });
test("il giro senza autista: Bruno lo propone, si approva, i dati cambiano e l’autista riceve l’avviso", async () => {
  await capo("POST", "/api/agenti/salva", { id: "bruno", modi: { assegna: "chiede" } }); await capo("POST", "/api/agenti/lavora", {}); const c = (await capo("GET", "/api/agenti/uno?id=bruno")).dati.cose.find((x) => x.compito === "assegna"); expect(c).toBeTruthy(); const prima = await uno(capo, "gi-uno"); expect(prima.dati.autista).toBe("");
  const s = await capo("POST", "/api/agenti/cosa", { id: c.id, si: true }); expect(s.stato).toBe(200); const dopo = await uno(capo, "gi-uno"); expect(dopo.dati.autista).toBe(uLuca); expect(dopo.per).toBe(uLuca); expect(dopo.seq).toBeGreaterThan(prima.seq); expect(dopo.dati.tappe).toEqual(prima.dati.tappe); expect((await uno(luca, "gi-uno"))?.id).toBe("gi-uno"); expect(await avvisi(luca)).toContain("Nuovo giro per te");
  const a = await capo("POST", "/api/agenti/annulla", { id: c.id }); expect(a.stato).toBe(200); expect((await uno(capo, "gi-uno")).dati.autista).toBe(""); const t = await luca("GET", "/api/sync?da=" + dopo.seq); expect(t.dati.tolti).toContain("gi-uno");
});
test("le ferie: Ines prepara la risposta, approvarla avvisa chi le ha chieste", async () => {
  const c = (await capo("GET", "/api/agenti/uno?id=ines")).dati.cose.find((x) => x.compito === "richieste"); expect(c).toBeTruthy(); expect((await capo("POST", "/api/agenti/cosa", { id: c.id, si: true, testo: "Va bene, buone ferie" })).stato).toBe(200); const r = await uno(luca, "ri-uno"); expect(r.dati.stato).toBe("approvata"); expect(r.dati.risposta).toBe("Va bene, buone ferie"); expect((await avvisi(luca)).join(" ")).toMatch(/approvat/i); expect(r.autore).toBe(uLuca);
});
test("il freddo: Greta vede la temperatura fuori limite", async () => { const g = (await capo("GET", "/api/agenti/uno?id=greta")).dati; expect(JSON.stringify(g.cose)).toMatch(/6,5/); });
test("le modifiche degli agenti restano nel registro con il loro nome", async () => { const r = (await capo("GET", "/api/registro")).dati.registro.map((x) => x.azione); expect(r).toContain("agente Bruno: giro"); expect(r).toContain("agente Ines: richiesta"); });
test("Dama Group entra solo con la sua chiave", async () => { const f = (k) => fetch(BASE + "/api/agenti/gruppo", { method: "POST", headers: { "Content-Type": "application/json", "X-Dama": "1", Authorization: "Bearer " + k }, body: JSON.stringify({ metodo: "GET", via: "" }) }); expect((await f("sbagliata-sbagliata-sbagliata-1234")).status).toBe(404); const r = await f(CHIAVE); expect(r.status).toBe(200); expect((await r.json()).agenti.length).toBe(4); });
test("pagina, modulo e immagini", async () => { const h = await (await fetch(BASE + "/")).text(); expect(h).toContain('id="v-agenti"'); expect(h).toContain("/js/agenti.js"); for (const f of ["/js/agenti.js", "/js/v-uffici.js", "/agenti/v-bruno.webp", "/agenti/u-sala.webp"]) { const r = await fetch(BASE + f); expect(r.status).toBe(200); expect(r.headers.get("content-type")).toMatch(/javascript|webp/); } });
