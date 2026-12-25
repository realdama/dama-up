// La porta (indirizzo nuovo) davanti all'app vera: accesso, cookie, origine, foto, file dell'app, app spenta. bun test prove/
import { afterAll, beforeAll, expect, test } from "bun:test";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createHash } from "node:crypto";
const A = 3700 + Math.floor(Math.random() * 100), P = A + 200, DIR = mkdtempSync(join(tmpdir(), "damalog-porta-")), BASE = `http://127.0.0.1:${P}`, CASA = "damalog.up.railway.app"; let app, porta;
const su = async (u) => { for (let i = 0; i < 80; i++) { try { if ((await fetch(u)).ok) return; } catch {} await Bun.sleep(100); } throw new Error("non parte " + u); };
beforeAll(async () => {
  app = Bun.spawn(["bun", join(import.meta.dir, "../server.ts")], { env: { ...process.env, PORT: String(A), DATA_DIR: DIR, ATTIVAZIONE_HASH: createHash("sha256").update("CODICE123").digest("hex") }, stdout: "ignore", stderr: "ignore" });
  porta = Bun.spawn(["bun", join(import.meta.dir, "../porta.ts")], { env: { ...process.env, PORT: String(P), DOVE: `http://127.0.0.1:${A}` }, stdout: "ignore", stderr: "ignore" });
  await su(`http://127.0.0.1:${A}/health`); await su(BASE + "/health");
});
afterAll(() => { app?.kill(); porta?.kill(); rmSync(DIR, { recursive: true, force: true }); });
let cookie = "";
const f = (m, via, corpo, extra = {}) => fetch(BASE + via, { method: m, headers: { Host: CASA, Origin: "https://" + CASA, "X-Dama": "1", ...(corpo && !(corpo instanceof Uint8Array) ? { "Content-Type": "application/json" } : {}), ...(cookie ? { Cookie: cookie } : {}), ...extra }, body: corpo instanceof Uint8Array ? corpo : corpo ? JSON.stringify(corpo) : undefined });
test("si attiva e resta entrato attraverso la porta", async () => {
  const r = await f("POST", "/api/attiva", { codice: "CODICE123", nome: "Capo", pin: "739154" }); expect(r.status).toBe(200); cookie = r.headers.get("set-cookie").split(";")[0]; expect(cookie).toMatch(/^dl_s=[a-f0-9]{64}$/);
  expect((await (await f("GET", "/api/io")).json()).io.nome).toBe("Capo");
});
test("da un altro sito non si scrive", async () => { expect((await f("POST", "/api/io", {}, { Origin: "https://cattivo.example" })).status).toBe(403); });
test("pagine compresse e intestazioni di sicurezza intatte", async () => {
  const r = await f("GET", "/"); expect(r.status).toBe(200); expect(await r.text()).toContain("DamaLog Logistics"); expect(r.headers.get("content-security-policy")).toContain("default-src 'self'");
  const c = await f("GET", "/css/app.css"); expect((await c.text()).length).toBeGreaterThan(20000); const e = c.headers.get("etag"); expect((await f("GET", "/css/app.css", null, { "If-None-Match": e })).status).toBe(304);
});
test("le foto passano intere", async () => {
  const b = new Uint8Array(300_000).fill(7); b.set([0xff, 0xd8, 0xff]); const id = "a".repeat(26); expect((await f("POST", "/api/allegati/" + id, b, { "Content-Type": "image/jpeg" })).status).toBe(200);
  const r = await f("GET", "/allegati/" + id); expect(r.status).toBe(200); expect((await r.arrayBuffer()).byteLength).toBe(300_000);
});
test("il freno conta il telefono vero, non la porta", async () => {
  for (let i = 0; i < 13; i++) await f("POST", "/api/inviti/usa", { codice: "ZZZZ9999", nome: "Prova", pin: "739154" }, { "X-Real-IP": "203.0.113.9" });
  expect((await f("POST", "/api/inviti/usa", { codice: "ZZZZ9999", nome: "Prova", pin: "739154" }, { "X-Real-IP": "203.0.113.9" })).status).toBe(429);
  expect((await f("POST", "/api/inviti/usa", { codice: "ZZZZ9999", nome: "Prova", pin: "739154" }, { "X-Real-IP": "203.0.113.10" })).status).toBe(401);
});
test("se l'app si sta aggiornando lo dice chiaramente", async () => {
  app.kill(); await app.exited; const r = await f("GET", "/api/io"); expect(r.status).toBe(503); expect((await r.json()).errore).toContain("aggiornando"); const p = await f("GET", "/"); expect(p.status).toBe(503); expect(await p.text()).toContain("si sta aggiornando");
});
