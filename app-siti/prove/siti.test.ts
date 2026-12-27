/* Prove dei siti: un server vero su una porta libera, con un archivio nuovo. Si lancia con `bun run prova`. */
import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { createHash } from "node:crypto";
import { mkdtempSync, readdirSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const RADICE = join(import.meta.dir, ".."), P = 5700 + Math.floor(Math.random() * 300), H = `http://localhost:${P}`, CHIAVE = "chiave-di-prova-del-gruppo";
const LETTORE = "Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X) Safari/605.1.15";
let s: any, giro = 1;
const prendi = (via: string, o: RequestInit & { headers?: Record<string, string> } = {}) => fetch(H + via, { redirect: "manual", ...o, headers: { "user-agent": LETTORE, "x-real-ip": `10.9.${giro}.4`, ...(o.headers || {}) } });
const scrivi = (campi: Record<string, string>, testate: Record<string, string> = {}) => { giro++; return prendi("/scrivi", { method: "POST", body: new URLSearchParams(campi), headers: { accept: "application/json", ...testate } }); };
/** quello che legge Dama Group: i messaggi aperti e le pagine viste in sette giorni */
const gruppo = async () => { const r = await prendi("/api/gruppo", { headers: { authorization: "Bearer " + CHIAVE } }), j: any = await r.json(); if (!j.segnalazioni) throw new Error(r.status + " " + JSON.stringify(j).slice(0, 200)); return { ...j, messaggi: j.segnalazioni.aperte, viste: j.fa[1][1] }; };

beforeAll(async () => {
  s = Bun.spawn(["bun", "server.ts"], { cwd: RADICE, env: { ...process.env, NODE_ENV: "test", DATA_DIR: mkdtempSync(join(tmpdir(), "siti-")), PORT: String(P), GRUPPO_HASH: createHash("sha256").update(CHIAVE).digest("hex"), DOMINI: '{"zampa.prova.example":"/zampa"}', URL_DAMESSENCE: "https://damessence.example", URL_ILOVEBAGS: "https://borse.example", URL_SHOP: "https://shop.example" }, stdout: "ignore", stderr: "pipe" });
  for (let i = 0; i < 80; i++) { try { if ((await fetch(H + "/health")).ok) break; } catch {} await Bun.sleep(80); }
});
afterAll(() => s.kill());

const PAGINE = ["/", "/zampa", "/zampa/listino", "/sea-trade", "/sea-trade/pesci", "/sea-trade/pesci/lampuga", "/sea-trade/fresco", "/sea-trade/foto", "/damalog", "/work", "/privacy", "/condizioni"];

describe("le pagine", () => {
  for (const via of PAGINE) test(via, async () => {
    const r = await prendi(via), t = await r.text(); expect(r.status).toBe(200); expect(r.headers.get("content-type")).toContain("text/html");
    expect(r.headers.get("content-security-policy")).toContain("default-src 'self'"); expect(r.headers.get("set-cookie")).toBeNull();
    expect((t.match(/<h1[ >]/g) || []).length).toBe(1); expect(t).toContain('<html lang="it"'); expect(t).not.toMatch(/undefined|NaN|\[object|>null</); expect(t.match(/<title>([^<]{8,90})<\/title>/)).not.toBeNull();
    expect(t).not.toMatch(/<script(?![^>]*(src=|application\/))/); expect(t).toContain("Dama Group");
    for (const [, tag] of t.matchAll(/<(img [^>]*)>/g)) { expect(tag).toContain("alt="); expect(tag).toMatch(/width="\d+"/); expect(tag).toMatch(/height="\d+"/); }
  });
  test("ogni indirizzo, foto, stile e programma nominato nelle pagine esiste", async () => {
    const visti = new Set<string>(), rotti: string[] = []; let fila = [...PAGINE, "/sitemap.xml"];
    while (fila.length) {
      const nuovi: string[] = [];
      await Promise.all(fila.map(async (via) => {
        const r = await prendi(via, { headers: { "x-real-ip": `10.8.${Math.floor(Math.random() * 250)}.${Math.floor(Math.random() * 250)}` } }); if (r.status >= 400) { rotti.push(r.status + " " + via); return; }
        const tipo = r.headers.get("content-type") || ""; if (!/html|css/.test(tipo)) { await r.arrayBuffer(); return; } const t = await r.text();
        const l = [...t.matchAll(/(?:href|src|action|content)="(\/[^"#?]*)/g), ...t.matchAll(/url\("?(\/[^")]+)/g)].map((x) => x[1]);
        for (const x of l) if (x !== "/scrivi" && !visti.has(x)) { visti.add(x); nuovi.push(x); }
      })); fila = nuovi;
    }
    expect(rotti).toEqual([]); expect(visti.size).toBeGreaterThan(400); await Bun.sleep(1100); // centinaia di richieste in un secondo: dopo, il freno si riposa
  }, 60_000);
  test("la mappa del sito porta tutte le specie", async () => { const t = await (await prendi("/sitemap.xml")).text(); expect((t.match(/\/sea-trade\/pesci\//g) || []).length).toBe(173); });
  test("pagina che non c'è, barre in più e indirizzi vecchi", async () => {
    const a = await prendi("/non-esiste"); expect(a.status).toBe(404); expect(await a.text()).toContain("Qui non c’è niente"); expect((await prendi("/sea-trade/pesci/drago")).status).toBe(404);
    const b = await prendi("/zampa/"); expect(b.status).toBe(301); expect(b.headers.get("location")).toEndWith("/zampa"); const c = await prendi("/dama-work"); expect(c.status).toBe(301); expect(c.headers.get("location")).toBe("/work");
    expect((await prendi("/../server.ts")).status).toBe(404); expect((await prendi("/dati/listino.json")).status).toBe(404); expect((await prendi("/%2e%2e/server.ts")).status).toBe(404);
  });
  test("un dominio suo porta alla sua pagina", async () => { const r = await prendi("/", { headers: { host: "zampa.prova.example" } }); expect(r.status).toBe(302); expect(r.headers.get("location")).toBe("/zampa"); });
  test("i marchi senza indirizzo non compaiono", async () => { const t = await (await prendi("/")).text(); expect(t).toContain("Dodici marchi"); expect(t).toContain("https://damessence.example"); expect(t).not.toContain("Dama Wallet"); });
});

describe("Dama Zampa", () => {
  const L = JSON.parse(readFileSync(join(RADICE, "dati/listino.json"), "utf8"));
  test("cento razze, venti per taglia, senza doppioni", () => { const r = L.taglie.flatMap((t: any) => t.razze); expect(L.taglie.length).toBe(5); for (const t of L.taglie) expect(t.razze.length).toBe(20); expect(new Set(r).size).toBe(100); });
  test("i prezzi della tabella sono quelli della locandina", async () => {
    const t = await (await prendi("/zampa/listino")).text(), righe = [...t.matchAll(/<tr><th scope="row">(Raso|Medio|Lungo)<\/th><td>(\d+)\s*€<\/td><td>(\d+)\s*€<\/td>/g)].map((x) => [x[1], +x[2], +x[3]]);
    expect(righe.length).toBe(15); righe.forEach(([, a, b]: any, i) => { const taglia = Math.floor(i / 3), pelo = i % 3; expect(a).toBe(10 * (taglia + 1) + 10 * pelo); expect(b).toBe(a + 10); }); for (const x of L.taglie.flatMap((q: any) => q.razze)) expect(t).toContain(String(x).replace(/'/g, "&#39;"));
  });
  test("niente parole né colori tolti dall'utente", async () => { const t = (await (await prendi("/zampa")).text() + (await (await prendi("/zampa/listino")).text())).toLowerCase(); expect(t).not.toContain("pet therapy"); expect(t).not.toContain("cani e gatti"); expect(readFileSync(join(RADICE, "public/css/zampa.css"), "utf8").toLowerCase()).not.toMatch(/orange|#ff6d00|#ff7|#ff8[0-9a-f]00|#f60/); });
});

describe("Dama Sea Trade", () => {
  test("ogni foto porta autore e licenza libera", () => { const { pesci } = JSON.parse(readFileSync(join(RADICE, "dati/pesci.json"), "utf8")); let n = 0; for (const p of pesci) for (const f of p.foto) { n++; expect(f.chi.length).toBeGreaterThan(0); expect(["CC0", "CC BY", "CC BY-SA"]).toContain(f.lic); expect(f.w).toBeGreaterThan(0); } expect(n).toBe(413); });
  test("la ricerca trova con il nome di casa", async () => { const l = await (await prendi("/sea-trade/pesci.json")).json(); expect(l.length).toBe(173); expect(l.find((x: any) => /capone/i.test(x[2]))[0]).toBe("lampuga"); const t = await (await prendi("/sea-trade/pesci?q=%3Cscript%3E")).text(); expect(t).not.toContain('value="<script>'); });
  test("il controllo di freschezza ha domande per ogni famiglia", async () => { const t = await (await prendi("/sea-trade/fresco")).text(), vie = [...new Set([...t.matchAll(/\/sea-trade\/fresco\?tipo=([\w-]+)/g)].map((x) => x[1]))]; expect(vie.length).toBeGreaterThanOrEqual(6); for (const v of vie) { const q = await (await prendi("/sea-trade/fresco?tipo=" + v)).text(); expect((q.match(/<fieldset/g) || []).length).toBeGreaterThanOrEqual(4); } });
});

describe("Dama Work", () => {
  const T = readFileSync(join(RADICE, "public/js/work.js"), "utf8"), leggi = new Function(T.slice(T.indexOf("export function leggi")).split("\nconst chat")[0].replace("export function leggi", "return function leggi"))();
  test("legge gli orari come li scrive la gente", () => {
    expect(leggi("Luca 8-12 13-17")).toEqual({ chi: "Luca", quando: "8:00-12:00, 13:00-17:00", min: 480 }); expect(leggi("Marta 7:30/15").min).toBe(450); expect(leggi("Gianni 9-13 e 15-19.30").min).toBe(510); expect(leggi("Anna Maria: 22-6").min).toBe(480); expect(leggi("Sara riposo")).toEqual({ chi: "Sara", quando: "riposo", min: 0 });
    expect(leggi("Paolo dalle 8 alle 14").min).toBe(360); expect(leggi("ciao a tutti")).toBeNull(); expect(leggi("Luca 99-120")).toBeNull(); expect(leggi("")).toBeNull();
  });
});

describe("chi scrive", () => {
  const BUONO = { da: "zampa", nome: "Anna Prova", contatto: "anna@prova.example", cosa: "Toelettatura", cane: "Beagle, pelo raso, Pack A", testo: "Sabato mattina?" };
  test("il messaggio arriva a Dama Group", async () => {
    const prima = (await gruppo()).messaggi; const r = await scrivi(BUONO); expect(r.status).toBe(200); expect((await r.json()).ok).toBe(true); expect((await gruppo()).messaggi).toBe(prima + 1);
    const g: any = await (await prendi("/api/gruppo?segnalazioni=1", { headers: { authorization: "Bearer " + CHIAVE } })).json(), t = JSON.stringify(g); expect(t).toContain("Sito Dama Zampa"); expect(t).toContain("Beagle, pelo raso, Pack A"); expect(t).toContain("anna@prova.example");
  });
  test("senza nome, senza contatto o con un contatto sbagliato non parte", async () => { for (const x of [{ nome: "" }, { contatto: "" }, { contatto: "boh" }]) { const r = await scrivi({ ...BUONO, ...x }); expect(r.status).toBe(400); expect((await r.json()).errore.length).toBeGreaterThan(10); } });
  test("la trappola per i robot non salva niente e non lo dice", async () => { const prima = (await gruppo()).messaggi; const r = await scrivi({ ...BUONO, sito: "http://spam.example" }); expect(r.status).toBe(200); expect((await gruppo()).messaggi).toBe(prima); });
  test("da un altro sito viene rifiutato", async () => { expect((await scrivi(BUONO, { origin: "https://altro.example" })).status).toBe(403); expect((await scrivi(BUONO, { origin: H })).status).toBe(200); });
  test("troppo lungo e troppi di fila", async () => { expect((await scrivi({ ...BUONO, testo: "x".repeat(9000) })).status).toBe(413); let ultimo = 0; giro++; for (let i = 0; i < 9; i++) ultimo = (await prendi("/scrivi", { method: "POST", body: new URLSearchParams(BUONO), headers: { accept: "application/json" } })).status; expect(ultimo).toBe(429); });
  test("funziona anche senza JavaScript", async () => { const r = await scrivi({ ...BUONO, da: "work" }, { accept: "text/html" }); expect(r.status).toBe(200); const t = await r.text(); expect(t).toContain("Messaggio arrivato"); expect(t).toContain("/work#scrivi"); const q = await scrivi({ ...BUONO, contatto: "" }, { accept: "text/html" }); expect(q.status).toBe(400); expect(await q.text()).toContain("Manca qualcosa"); });
  test("il testo di chi scrive non diventa codice", async () => { const r = await scrivi({ ...BUONO, contatto: "<img src=x>" }, { accept: "text/html" }); expect(await r.text()).not.toContain("<img src=x>"); });
});

describe("numeri e chiavi", () => {
  test("le visite si contano, i robot no", async () => {
    const a = (await gruppo()).viste; for (let i = 0; i < 3; i++) await prendi("/work"); await prendi("/work", { headers: { "user-agent": "Googlebot/2.1" } }); expect((await gruppo()).viste).toBe(a + 3);
  });
  test("senza chiave il gruppo non legge niente", async () => { expect((await prendi("/api/gruppo")).status).toBeGreaterThanOrEqual(401); expect((await prendi("/api/gruppo", { headers: { authorization: "Bearer sbagliata" } })).status).toBeGreaterThanOrEqual(401); });
  test("le porte dei profili sono chiuse", async () => { for (const v of ["/api/io", "/api/entra", "/api/attiva", "/api/copia", "/api/profili"]) expect((await prendi(v, { method: "POST", headers: { "x-dama": "1" } })).status).toBeGreaterThanOrEqual(400); });
  test("salute e versione", async () => { const h = await (await prendi("/health")).json(); expect(h.ok).toBe(true); expect(h.archivio).toBe(true); expect((await (await prendi("/version.json")).json()).versione || "").toBeTruthy(); });
  test("i fogli di stile rispettano le regole di casa", () => { for (const f of readdirSync(join(RADICE, "public/css"))) { const t = readFileSync(join(RADICE, "public/css", f), "utf8"); expect([f, t.startsWith("/* Hallmark"), /transition:\s*all|100vw|overflow-x:\s*hidden/.test(t)]).toEqual([f, true, false]); } });
});
