// Prove del server di Dama Wallet: attivazione, accesso, inviti, sincronizzazione, carte intere bloccate, «solo io», budget, PIN sbagliati.
// bun test prove/   (avvia un server vero su una porta libera, con un archivio vuoto)
import { afterAll, beforeAll, expect, test } from "bun:test";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createHash } from "node:crypto";

const PORTA = 3200 + Math.floor(Math.random() * 300), BASE = `http://127.0.0.1:${PORTA}`, DIR = mkdtempSync(join(tmpdir(), "wallet-"));
let srv;
beforeAll(async () => {
  srv = Bun.spawn(["bun", join(import.meta.dir, "../server.ts")], { env: { ...process.env, PORT: String(PORTA), DATA_DIR: DIR, ATTIVAZIONE_HASH: createHash("sha256").update("CODICE123").digest("hex"), CENTRALE_KEY: "chiave-centrale-di-prova-1234567890" }, stdout: "ignore", stderr: "inherit" });
  for (let i = 0; i < 50; i++) { try { if ((await fetch(BASE + "/health")).ok) return; } catch {} await Bun.sleep(100); }
  throw new Error("server non partito");
});
afterAll(() => { srv?.kill(); rmSync(DIR, { recursive: true, force: true }); });

function cliente() {
  let cookie = "";
  return async (metodo, via, corpo, extra = {}) => {
    const r = await fetch(BASE + via, { method: metodo, headers: { "X-Dama": "1", "Content-Type": "application/json", ...(cookie ? { Cookie: cookie } : {}), ...extra }, body: corpo ? JSON.stringify(corpo) : undefined });
    const c = r.headers.get("set-cookie"); if (c) cookie = c.split(";")[0];
    return { stato: r.status, dati: await r.json().catch(() => ({})) };
  };
}
const capo = cliente(), figlio = cliente(), estraneo = cliente();

test("senza profili si attiva solo con il codice giusto", async () => {
  expect((await capo("GET", "/api/io")).dati.attiva).toBe(true);
  expect((await capo("POST", "/api/attiva", { codice: "SBAGLIATO", nome: "Manuel", pin: "482916" })).stato).toBe(401);
  expect((await capo("POST", "/api/attiva", { codice: "CODICE123", nome: "Manuel", pin: "123456" })).stato).toBe(400); // PIN troppo facile
  const r = await capo("POST", "/api/attiva", { codice: "codice-123", nome: "Manuel", pin: "482916" }); expect(r.stato).toBe(200); expect(r.dati.io.ruolo).toBe("capo");
  expect((await estraneo("POST", "/api/attiva", { codice: "CODICE123", nome: "Altro", pin: "482916" })).stato).toBe(409);
});
test("le richieste da un altro sito sono rifiutate", async () => {
  const r = await fetch(BASE + "/api/sync", { method: "POST", headers: { "Content-Type": "application/json", Origin: "https://sito-cattivo.example" }, body: "{}" }); expect(r.status).toBe(403);
  const s = await fetch(BASE + "/api/sync", { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" }); expect(s.status).toBe(403); // senza X-Dama
});
test("intestazioni di sicurezza sulla pagina", async () => {
  const r = await fetch(BASE + "/"); expect(r.headers.get("content-security-policy")).toContain("script-src 'self'"); expect(r.headers.get("x-frame-options")).toBe("DENY"); expect(r.headers.get("strict-transport-security")).toContain("max-age");
});
test("invito e profilo della famiglia", async () => {
  const inv = await capo("POST", "/api/inviti", { ruolo: "membro" }); expect(inv.dati.codice).toMatch(/^[A-Z0-9]{4}-[A-Z0-9]{4}$/);
  const r = await figlio("POST", "/api/inviti/usa", { codice: inv.dati.codice, nome: "Christian", pin: "739154" }); expect(r.stato).toBe(200); expect(r.dati.io.ruolo).toBe("membro");
  expect((await estraneo("POST", "/api/inviti/usa", { codice: inv.dati.codice, nome: "Terzo", pin: "739155" })).stato).toBe(401); // vale una volta sola
  expect((await figlio("POST", "/api/inviti", { ruolo: "membro" })).stato).toBe(403);
});
test("sincronizzazione, carte intere bloccate, «solo io»", async () => {
  const r = await capo("POST", "/api/sync", { docs: [
    { id: "con-banca", tipo: "conto", vis: "famiglia", agg: Date.now(), dati: { nome: "Banca", tipo: "debito", ultime4: "4242", scadenza: "08/29", colore: "#16a34a", iniziale: 100000 } },
    { id: "con-rubata", tipo: "conto", vis: "famiglia", agg: Date.now(), dati: { nome: "Carta 4111 1111 1111 1111", tipo: "credito" } },
    { id: "mov-segreto", tipo: "movimento", vis: "io", agg: Date.now(), dati: { tipo: "uscita", importo: 4999, data: "2026-12-20", categoria: "cat-regali", conto: "con-banca", nota: "Regalo per Christian" } },
    { id: "mov-spesa", tipo: "movimento", vis: "famiglia", agg: Date.now(), dati: { tipo: "uscita", importo: 2350, data: "2026-12-21", categoria: "cat-spesa", conto: "con-banca", nota: "Mercato" } },
    { id: "bud-x", tipo: "budget", vis: "famiglia", agg: Date.now(), dati: { categoria: "cat-spesa", limite: 0 } },
  ] });
  expect(r.stato).toBe(200); expect(r.dati.rifiutati.map((x) => x.id).sort()).toEqual(["bud-x", "con-rubata"]);
  expect(r.dati.rifiutati.find((x) => x.id === "con-rubata").errore).toContain("ultime 4 cifre");
  const io = await capo("GET", "/api/sync?da=0"), lui = await figlio("GET", "/api/sync?da=0");
  expect(io.dati.docs.map((d) => d.id).sort()).toEqual(["con-banca", "mov-segreto", "mov-spesa"]);
  expect(lui.dati.docs.map((d) => d.id).sort()).toEqual(["con-banca", "mov-spesa"]);
  expect((await figlio("POST", "/api/sync", { docs: [{ id: "mov-segreto", tipo: "movimento", vis: "famiglia", agg: Date.now(), dati: { tipo: "uscita", importo: 1, data: "2026-12-20" } }] })).dati.rifiutati[0].errore).toContain("altro profilo");
  const dopo = await figlio("GET", "/api/sync?da=" + lui.dati.seq); expect(dopo.dati.docs.length).toBe(0); // niente di nuovo
});
test("budget: avviso quando si supera l’80%", async () => {
  const oggi = new Date().toISOString().slice(0, 10);
  await capo("POST", "/api/sync", { docs: [{ id: "bud-spesa", tipo: "budget", vis: "famiglia", agg: Date.now(), dati: { categoria: "cat-casa", limite: 10000, mese: "*" } }, { id: "mov-casa", tipo: "movimento", vis: "famiglia", agg: Date.now(), dati: { tipo: "uscita", importo: 8500, data: oggi, categoria: "cat-casa", conto: "con-banca" } }] });
  const a = await figlio("GET", "/api/avvisi"); expect(a.dati.avvisi.some((x) => x.titolo === "Budget quasi finito")).toBe(true);
});
test("PIN sbagliato 5 volte: profilo bloccato", async () => {
  const t = cliente(); for (let i = 0; i < 5; i++) expect((await t("POST", "/api/entra", { nome: "Christian", pin: "000111" })).stato).toBe(401);
  expect((await t("POST", "/api/entra", { nome: "Christian", pin: "739154" })).stato).toBe(429);
});
test("la Centrale vede solo numeri, con la chiave", async () => {
  expect((await fetch(BASE + "/api/centrale")).status).toBe(404);
  const r = await fetch(BASE + "/api/centrale", { headers: { Authorization: "Bearer chiave-centrale-di-prova-1234567890" } }); const j = await r.json();
  expect(j.ok).toBe(true); expect(j.profili).toBe(2); expect(j.doc_movimento).toBe(3); expect(JSON.stringify(j)).not.toContain("Regalo");
});
