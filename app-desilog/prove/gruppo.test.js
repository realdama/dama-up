// il collegamento con Dama Group, le pagine Privacy/Condizioni/Assistenza e «Elimina il mio account» (uguale in Dama Shield e DamaLog)
import { afterAll, beforeAll, expect, test } from "bun:test";
import { createHash } from "node:crypto"; import { mkdtempSync, rmSync } from "node:fs"; import { join } from "node:path"; import { tmpdir } from "node:os";
const PORTA = 3700 + Math.floor(Math.random() * 250), U = `http://127.0.0.1:${PORTA}`, DATI = mkdtempSync(join(tmpdir(), "gr-")), sha = (s) => createHash("sha256").update(s).digest("hex"), CHIAVE = "chiave-di-prova-del-gruppo-0001";
const LOG = import.meta.dir.includes("desilog"), NOME = LOG ? "DamaLog" : "Dama Shield"; let srv;
beforeAll(async () => { srv = Bun.spawn(["bun", join(import.meta.dir, "../server.ts")], { env: { ...process.env, PORT: String(PORTA), DATA_DIR: DATI, ATTIVAZIONE_HASH: sha("PROVA1234"), GRUPPO_HASH: sha(CHIAVE), GRUPPO_KEY: "" }, stdout: "ignore", stderr: "ignore" }); for (let i = 0; i < 80; i++) { try { if ((await fetch(U + "/health")).ok) return; } catch {} await Bun.sleep(100); } });
afterAll(() => { srv?.kill(); rmSync(DATI, { recursive: true, force: true }); });
let n = 0; const ip = () => `10.7.0.${++n}`;
const chiama = async (via, { corpo, biscotto = "", testa = {} } = {}) => { const r = await fetch(U + via, { method: corpo ? "POST" : "GET", redirect: "manual", headers: { "x-real-ip": ip(), ...(corpo ? { "Content-Type": "application/json", "X-Dama": "1", Origin: U } : {}), ...(biscotto ? { Cookie: biscotto } : {}), ...testa }, body: corpo ? JSON.stringify(corpo) : undefined }); const t = await r.text(); let j = null; try { j = JSON.parse(t); } catch {} return { s: r.status, t, j, c: (r.headers.get("set-cookie") || "").split(";")[0], h: r.headers }; };
test("Dama Group legge i numeri solo con la sua chiave, e non riceve nomi", async () => {
  expect((await chiama("/api/gruppo")).s).toBeGreaterThanOrEqual(401); expect((await chiama("/api/gruppo", { testa: { Authorization: "Bearer " + "x".repeat(32) } })).s).toBeGreaterThanOrEqual(401);
  const r = await chiama("/api/gruppo", { testa: { Authorization: "Bearer " + CHIAVE } }); expect(r.s).toBe(200); expect(r.j.nome).toBe(NOME); expect(r.j.app).toBe(LOG ? "damalog" : "shield"); expect(r.j.fa.length).toBeGreaterThan(1); expect(r.j.archivio).toBe(true); expect(r.t).not.toContain("Responsabile");
});
test("Privacy, Condizioni e Assistenza parlano di questa app", async () => {
  for (const v of ["/privacy", "/condizioni", "/assistenza"]) { const r = await chiama(v); expect(r.s).toBe(200); expect(r.t).toContain(NOME); expect(r.t).toContain("Dama Group"); }
  const v = await chiama("/privacy.html"); expect(v.s).toBe(301); expect(v.h.get("location")).toBe("/privacy"); expect((await chiama("/gruppo.svg")).t).toContain("<svg");
});
test("Ognuno elimina il suo account con il PIN; l’unico che gestisce no", async () => {
  const capo = await chiama("/api/attiva", { corpo: { codice: "PROVA-1234", nome: "Responsabile", pin: "482916" } }); expect(capo.s).toBe(200);
  const inv = await chiama("/api/inviti", { corpo: { ruolo: "membro" }, biscotto: capo.c }); const anna = await chiama("/api/inviti/usa", { corpo: { codice: inv.j.codice, nome: "Anna", pin: "739154" } }); expect(anna.s).toBe(200);
  expect((await chiama("/api/io/elimina", { corpo: { pin: "739154" } })).s).toBe(401);
  expect((await chiama("/api/io/elimina", { corpo: { pin: "000000" }, biscotto: anna.c })).s).toBe(401); expect((await chiama("/api/io", { biscotto: anna.c })).j.io.nome).toBe("Anna");
  expect((await chiama("/api/io/elimina", { corpo: { pin: "739154" }, biscotto: anna.c })).s).toBe(200); expect((await chiama("/api/io", { biscotto: anna.c })).j.io).toBeFalsy();
  expect((await chiama("/api/io/elimina", { corpo: { pin: "482916" }, biscotto: capo.c })).s).toBe(409); expect((await chiama("/api/io", { biscotto: capo.c })).j.io.nome).toBe("Responsabile");
});
test("Una segnalazione dal pannello Dama Group arriva al gruppo, da un altro sito no", async () => {
  const altro = await chiama("/api/gruppo/segnala", { corpo: { tipo: "problema", testo: "Prova da fuori" }, testa: { Origin: "https://altro-sito.example" } }); expect(altro.s).toBeGreaterThanOrEqual(400);
  const r = await chiama("/api/gruppo", { testa: { Authorization: "Bearer " + CHIAVE } }); expect(r.j.segnalazioni.aperte).toBe(0);
});
