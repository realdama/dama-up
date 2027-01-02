/* Prove dei tre negozi: ogni prova accende un server vero su una porta libera, con un archivio nuovo.
   Si lancia con `bun run prova`. Nessun dato vero: nomi, codici e IBAN sono inventati per la prova. */
import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { createHash, createHmac } from "node:crypto";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { MARCHE } from "../marche.ts";
import { centesimi, leggiElenco } from "../negozio.ts";

const CODICE = "PROVAPROVA234567", FIRMA = "whsec_prova_finta", RADICE = join(import.meta.dir, "..");
type Vaso = Record<string, string>;
let porta = 5200 + Math.floor(Math.random() * 400), giro = 1; const accesi: any[] = [];

async function accendi(marca: string, extra: Record<string, string> = {}) {
  const P = porta++, dati = mkdtempSync(join(tmpdir(), "negozio-")), H = `http://localhost:${P}`;
  const s = Bun.spawn(["bun", "server.ts"], { cwd: RADICE, env: { ...process.env, NODE_ENV: "test", MARCA: marca, DATA_DIR: dati, PORT: String(P), ATTIVAZIONE_HASH: createHash("sha256").update(CODICE).digest("hex"), ...extra }, stdout: "ignore", stderr: "pipe" }); accesi.push(s);
  for (let i = 0; i < 80; i++) { try { if ((await fetch(H + "/health")).ok) break; } catch {} await Bun.sleep(80); }
  const ip = `10.1.${giro++}.7`;
  /** una richiesta come la fa la pagina: con i biscotti del suo vaso */
  const chiama = async (metodo: string, via: string, corpo?: any, vaso: Vaso = {}, testate: Record<string, string> = {}) => {
    const r = await fetch(H + via, { method: metodo, redirect: "manual", headers: { "x-dama": "1", "x-real-ip": ip, ...(corpo && !(corpo instanceof Uint8Array) ? { "Content-Type": "application/json" } : {}), cookie: Object.entries(vaso).map(([k, v]) => `${k}=${v}`).join("; "), ...testate }, body: corpo === undefined ? undefined : corpo instanceof Uint8Array ? corpo : JSON.stringify(corpo) });
    for (const c of r.headers.getSetCookie()) { const [k, v] = c.split(";")[0].split(/=(.*)/s); if (/Max-Age=0/.test(c)) delete vaso[k]; else vaso[k] = v; }
    const t = await r.text(); let j: any = null; try { j = JSON.parse(t); } catch {} return { s: r.status, j, t, h: r.headers };
  };
  return { H, chiama, spegni: () => s.kill() };
}
afterAll(() => { for (const s of accesi) s.kill(); });

const DITTA = { annuncio: "", societa: { nome: "Prova Srl", piva: "01234567890", rea: "PR-1", indirizzo: "Via Prova 1, 20100 Milano", email: "clienti@prova.example", telefono: "0200000000", responsabile: "Prova Srl, Via Prova 1, Milano" }, spedizione: { attiva: true, costo: 590, gratisDa: 4900, tempi: "2-4 giorni", ritiro: true, ritiroDove: "Via Prova 1" }, pagamenti: { bonifico: true, intestatario: "Prova Srl", iban: "IT60X0542811101000000123456", contrassegno: true, contrassegnoCosto: 300 }, pedine: { attive: true, soglia: 10, valore: 500 }, social: {}, creaPrezzo: 890, cofanettoSconto: 10 };
const CLIENTE = { nome: "Anna Prova", email: "anna@prova.example", telefono: "3331234567", indirizzo: "Via Roma 12", cap: "20121", citta: "Milano", prov: "mi", note: "" };
const LEGGE = { inci: "SODIUM BICARBONATE, CITRIC ACID, PARFUM", pao: "12 mesi", paese: "Italia", cpnp: true, peso: "180 g", materiale: "Cotone", misure: "28 × 19 cm", avvertenze: "Tenere lontano dai bambini.", formaOk: true };

for (const k of ["damessence", "ilovebags", "shop"]) describe(MARCHE[k].nome, () => {
  let N: Awaited<ReturnType<typeof accendi>>; const capo: Vaso = {}, cliente: Vaso = {}, M = MARCHE[k]; let id = "", tOrdine = "", tutto: any;
  const g = async () => (tutto = (await N.chiama("GET", "/api/g/tutto", undefined, capo)).j);
  const preventivo = async (x: any, vaso = cliente) => (await N.chiama("POST", "/api/carrello", x, vaso)).j.conto;
  const ordina = async (x: any, vaso = cliente, chi: any = CLIENTE) => { const c = await preventivo(x, vaso); return N.chiama("POST", "/api/ordini", { cliente: chi, accetto: true, totale: c.totale, consegna: "spedizione", pagamento: "bonifico", ...x }, vaso); };
  beforeAll(async () => { N = await accendi(k, { STRIPE_WEBHOOK: FIRMA }); });
  afterAll(() => N.spegni());

  test("le pagine ci sono tutte e hanno titolo, lingua e sicurezza", async () => {
    const vie = ["/", "/negozio", "/quiz", "/carrello", "/io", "/aiuto", "/storia", "/sicuro", "/negozi", "/recesso", "/vendita", "/gestione", "/privacy", "/condizioni", "/assistenza", ...M.categorie.map((c) => "/negozio/" + c.k), ...M.prodotti.map((p) => "/p/" + p.slug), ...(M.crea ? ["/crea"] : []), ...(M.cofanetto ? ["/cofanetto"] : [])];
    for (const v of vie) { const r = await N.chiama("GET", v, undefined, {}, { Accept: "text/html" }); expect([v, r.s]).toEqual([v, 200]); expect(r.t).toContain('lang="it"'); expect(r.t).toMatch(/<title>[^<]{4,}<\/title>/); expect((r.t.match(/<h1[\s>]/g) || []).length).toBeLessThanOrEqual(1); expect(r.h.get("content-security-policy")).toMatch(/default-src '(self|none)'/); expect(r.h.get("x-content-type-options")).toBe("nosniff"); }
    expect((await N.chiama("GET", "/non-esiste", undefined, {}, { Accept: "text/html" })).s).toBe(404); expect((await N.chiama("GET", "/p/non-esiste", undefined, {}, { Accept: "text/html" })).s).toBe(404);
  });
  test("si installa: scheda dell’app, icone, lavoratore senza rete", async () => {
    const m = (await N.chiama("GET", "/manifest.webmanifest")).j; expect(m.name).toBe(M.nome); expect(m.display).toBe("standalone"); expect(m.icons.length).toBeGreaterThanOrEqual(2);
    const s = await N.chiama("GET", "/sw.js"); expect(s.s).toBe(200); expect(s.t).not.toContain("__"); expect(s.t).toContain(k); expect(s.h.get("cache-control")).toBe("no-cache"); expect((await N.chiama("GET", "/sitemap.xml")).t).toContain("/p/"); expect((await N.chiama("GET", "/robots.txt")).t).toContain("/gestione");
  });
  test("la musica: pop da passerella per I love Bags, rock per gli altri, e i brani si scaricano a pezzi", async () => {
    const casa = (await N.chiama("GET", "/")).t, gest = (await N.chiama("GET", "/gestione")).t, sw = (await N.chiama("GET", "/sw.js")).t, file = k === "ilovebags" ? "musica-moda.js" : "musica.js";
    for (const t of [casa, gest, sw]) expect(t).toContain(`/js/${file}`); expect(sw).not.toContain("__"); expect((await N.chiama("GET", "/js/" + file)).s).toBe(200);
    for (const b of ["passerella", "vetrina", "aperitivo", "copertina"]) { const v = `/m/ilovebags/musica/${b}.m4a`, r = await N.chiama("GET", v, undefined, {}, { range: "bytes=0-1" }); expect(r.s).toBe(206); expect(r.h.get("content-type")).toBe("audio/mp4"); expect(r.h.get("content-range")).toMatch(/^bytes 0-1\/\d{7}$/); }
    expect((await N.chiama("GET", "/m/ilovebags/musica/passerella.m4a", undefined, {}, { range: "bytes=99999999-" })).s).toBe(416); expect((await N.chiama("GET", "/m/ilovebags/musica/altro.m4a")).s).toBe(404);
  });
  test("chiuso: si guarda ma non si compra, e si può lasciare l’email una volta", async () => {
    const c = await preventivo({ righe: [{ k: M.prodotti[0].k, n: 1 }], consegna: "spedizione" }, {}); expect(c.righe[0].errore).toBeTruthy();
    expect((await N.chiama("POST", "/api/ordini", { cliente: CLIENTE, righe: [{ k: M.prodotti[0].k, n: 1 }], accetto: true, pagamento: "bonifico" }, {})).s).toBe(409);
    for (const e of ["uno@prova.example", "uno@prova.example"]) expect((await N.chiama("POST", "/api/avvisami", { email: e })).s).toBe(200); expect((await N.chiama("POST", "/api/avvisami", { email: "non-è-una-email" })).s).toBe(400);
  });
  test("la gestione è chiusa a chi non ha il PIN", async () => {
    for (const [m, v] of [["GET", "/api/g/tutto"], ["GET", "/api/g/ordini.csv"], ["POST", "/api/g/negozio"], ["POST", "/api/g/apri"], ["POST", "/api/g/prodotto"], ["POST", "/api/g/ordine"], ["POST", "/api/g/sconto"], ["POST", "/api/g/tessera"], ["POST", "/api/g/foto?k=x"]]) expect([v, (await N.chiama(m, v, m === "POST" ? {} : undefined, {})).s]).toEqual([v, 401]);
    expect((await N.chiama("POST", "/api/attiva", { codice: "SBAGLIATO2345678", nome: "Intruso", pin: "482915" }, {})).s).toBeGreaterThanOrEqual(400);
  });
  test("si accende una volta sola con il codice", async () => {
    const r = await N.chiama("POST", "/api/attiva", { codice: CODICE, nome: "Capo Prova", pin: "482915" }, capo); expect(r.s).toBe(200); expect(r.j.io.ruolo).toBe("capo"); expect((await N.chiama("POST", "/api/attiva", { codice: CODICE, nome: "Altro", pin: "482915" }, {})).s).toBeGreaterThanOrEqual(400);
    await g(); expect(tutto.negozio.aperto).toBe(false); expect(tutto.manca.length).toBeGreaterThan(4); expect((await N.chiama("POST", "/api/g/apri", { si: true }, capo)).s).toBe(409); expect(tutto.attesa.length).toBe(1);
  });
  test("le impostazioni rifiutano un IBAN sbagliato e poi si salvano", async () => {
    expect((await N.chiama("POST", "/api/g/negozio", { negozio: { ...DITTA, pagamenti: { ...DITTA.pagamenti, iban: "IT60X0542811101000000123457" } } }, capo)).s).toBe(400); expect((await N.chiama("POST", "/api/g/negozio", { negozio: { ...DITTA, pagamenti: { ...DITTA.pagamenti, paypal: true, paypalLink: "https://truffa.example/me" } } }, capo)).s).toBe(400);
    const r = await N.chiama("POST", "/api/g/negozio", { negozio: DITTA, creaVendita: true }, capo); expect(r.s).toBe(200); expect(r.j.manca.map((x: any) => x[1])).toEqual(["prodotti"]);
  });
  test("un prodotto si vende solo con i dati di legge", async () => {
    const p = tutto.prodotti[0]; let r = await N.chiama("POST", "/api/g/prodotto", { prodotto: { ...p, stato: "vendita" } }, capo); expect(r.s).toBe(200); expect(r.j.prodotto.vendibile).toBe(false); expect(r.j.avviso).toContain("Prima di venderlo serve");
    for (const x of tutto.prodotti.slice(0, 5)) { r = await N.chiama("POST", "/api/g/prodotto", { prodotto: { ...x, ...LEGGE, stato: "vendita", scorte: 10 } }, capo); expect([x.k, r.j.prodotto.manca.obblighi]).toEqual([x.k, []]); expect(r.j.prodotto.vendibile).toBe(true); }
    expect((await N.chiama("POST", "/api/g/apri", { si: true }, capo)).s).toBe(200); expect((await g()).negozio.aperto).toBe(true);
  });
  test("i conti li fa il server: sconti, spedizione, pagamento alla consegna", async () => {
    const p = tutto.prodotti[0]; let c = await preventivo({ righe: [{ k: p.k, n: 2 }], consegna: "spedizione", pagamento: "contrassegno" }); expect(c.subtotale).toBe(p.prezzo * 2); expect(c.spedizione).toBe(p.prezzo * 2 >= 4900 ? 0 : 590); expect(c.contrassegno).toBe(300); expect(c.totale).toBe(c.subtotale + c.spedizione + 300);
    c = await preventivo({ righe: [{ k: p.k, n: 1 }], consegna: "ritiro", pagamento: "ritiro" }); expect(c.totale).toBe(p.prezzo); expect((await N.chiama("POST", "/api/g/sconto", { codice: "prova10", tipo: "percento", valore: 10, massimo: 1 }, capo)).s).toBe(200);
    c = await preventivo({ righe: [{ k: p.k, n: 1 }], codice: " Prova10 ", consegna: "ritiro" }); expect(c.sconto).toBe(Math.round(p.prezzo / 10)); c = await preventivo({ righe: [{ k: p.k, n: 1 }], codice: "INVENTATO", consegna: "ritiro" }); expect(c.errori[0]).toContain("non esiste");
    c = await preventivo({ righe: [{ k: p.k, n: 9999 }, { k: p.k, n: -4 }, { k: "zz", n: 1 }] }); expect(c.righe.every((r: any) => r.n >= 1 && r.n <= 99)).toBe(true); expect(c.righe[0].errore).toBeTruthy();
  });
  test("non si può barare sul totale né saltare le condizioni", async () => {
    const x = { righe: [{ k: tutto.prodotti[0].k, n: 1, prezzo: 1 }], cliente: CLIENTE, consegna: "spedizione", pagamento: "bonifico" }; expect((await N.chiama("POST", "/api/ordini", { ...x, accetto: true, totale: 1 }, {})).s).toBe(409); expect((await N.chiama("POST", "/api/ordini", { ...x, totale: 1 }, {})).s).toBe(400);
    for (const [c, v] of [["cap", "20"], ["prov", "Milano"], ["telefono", "123"], ["email", "no"], ["nome", "A"], ["indirizzo", "Via senza numero"]]) if (!(c === "prov")) expect([c, (await N.chiama("POST", "/api/ordini", { ...x, accetto: true, totale: 0, cliente: { ...CLIENTE, [c]: v } }, {})).s]).toEqual([c, 400]);
  });
  test("l’ordine arriva, scala le scorte e ha la sua pagina", async () => {
    const p = tutto.prodotti[0], r = await ordina({ righe: [{ k: p.k, n: 2 }], codice: "PROVA10" }); expect(r.s).toBe(200); expect(r.j.numero).toMatch(new RegExp(`^${M.prefisso}-\\d\\d-0001$`)); tOrdine = r.j.vai.match(/[a-f0-9]{32}/)[0];
    await g(); expect(tutto.prodotti.find((x: any) => x.k === p.k).scorte).toBe(8); id = tutto.ordini[0].id; expect(tutto.ordini[0].cliente.prov).toBe("MI"); expect(tutto.numeri.daPagare).toBe(1); const pag = await N.chiama("GET", "/ordine/" + tOrdine, undefined, {}, { Accept: "text/html" }); expect(pag.s).toBe(200); expect(pag.t).toContain(r.j.numero); expect(pag.t).toContain("IT60"); expect(pag.t).toMatch(/noindex/); expect((await N.chiama("GET", "/ordine/" + "0".repeat(32), undefined, {}, { Accept: "text/html" })).s).toBe(404);
    expect((await ordina({ righe: [{ k: p.k, n: 1 }], codice: "PROVA10" })).s).toBe(409); // il codice valeva una volta sola
  });
  test("pagato: arrivano i punti e si possono usare", async () => {
    let r = await N.chiama("POST", "/api/g/ordine", { id, pagato: true }, capo); expect(r.j.ordine.stato).toBe("pagato"); const tot = r.j.ordine.totale; await N.chiama("POST", "/api/g/ordine", { id, pagato: true }, capo);
    const me = (await N.chiama("GET", "/api/cliente", undefined, cliente)).j.cliente; expect(me.punti).toBe(Math.floor(tot / 100)); expect(me.tessera).toMatch(/^[A-Z0-9]{8}$/); expect(me.indirizzo.citta).toBe("Milano");
    const c = await preventivo({ righe: [{ k: tutto.prodotti[1].k, n: 1 }], consegna: "ritiro", dama: true }); expect(c.pedine).toBe(Math.min(500, c.subtotale)); expect((await preventivo({ righe: [{ k: tutto.prodotti[1].k, n: 1 }], consegna: "ritiro", dama: true }, {})).pedine).toBe(0);
    r = await N.chiama("POST", "/api/g/tessera", { tessera: `https://x.example/io?t=${me.tessera}`, punti: 7 }, capo); expect(r.j.cliente.punti).toBe(me.punti + 7); expect((await N.chiama("POST", "/api/g/tessera", { tessera: "ZZZZZZZZ" }, capo)).s).toBe(404);
  });
  test("spedito con un link pulito, poi consegnato, poi la recensione", async () => {
    const p = tutto.prodotti[0].k; expect((await N.chiama("POST", `/api/ordini/${tOrdine}/recensione`, { k: p, voto: 5 }, cliente)).s).toBe(409); await N.chiama("POST", "/api/g/ordine", { id, stato: "preparo" }, capo);
    let r = await N.chiama("POST", "/api/g/ordine", { id, stato: "spedito", corriere: "Poste", codice: "ABC123", link: "javascript:alert(1)" }, capo); expect(r.j.ordine.spedito.link).toBe(""); expect(r.j.ordine.storia.at(-1)[2]).toBe("Poste ABC123"); r = await N.chiama("POST", "/api/g/ordine", { id, stato: "consegnato" }, capo); expect(r.j.ordine.finoRecesso).toBeGreaterThan(Date.now() + 13 * 864e5);
    expect((await N.chiama("POST", `/api/ordini/${tOrdine}/recensione`, { k: "p99", voto: 5 }, cliente)).s).toBe(400); expect((await N.chiama("POST", `/api/ordini/${tOrdine}/recensione`, { k: p, voto: 4, testo: "Bello <script>alert(1)</script>" }, cliente)).s).toBe(200);
    await g(); expect(tutto.numeri.recensioni).toBe(1); const via = "/p/" + tutto.prodotti[0].slug; expect((await N.chiama("GET", via, undefined, {}, { Accept: "text/html" })).t).not.toContain("Bello"); await N.chiama("POST", "/api/g/recensione", { id: tutto.recensioni[0].id, stato: "online", risposta: "Grazie!" }, capo); const t = (await N.chiama("GET", via, undefined, {}, { Accept: "text/html" })).t; expect(t).toContain("Bello"); expect(t).not.toContain("<script>alert"); expect(t).toContain("Grazie!");
  });
  test("recesso online in due passi, con la ricevuta (art. 54-bis del Codice del consumo)", async () => {
    const via = `/api/ordini/${tOrdine}/recesso`; let r = await N.chiama("POST", via, { nome: "Anna Prova", email: CLIENTE.email }, cliente); expect(r.j.riepilogo.numero).toContain(M.prefisso); await g(); expect(tutto.numeri.recessi).toBe(0);
    r = await N.chiama("POST", via, { nome: "Anna Prova", email: CLIENTE.email, conferma: true }, cliente); expect(r.j.ricevuta).toContain("RICEVUTA DEL RECESSO"); expect(r.j.ricevuta).toContain("Prova Srl"); expect((await N.chiama("POST", via, { nome: "Anna Prova", email: CLIENTE.email, conferma: true }, cliente)).s).toBe(409);
    await g(); expect(tutto.numeri.recessi).toBe(1); const prima = tutto.prodotti[0].scorte; r = await N.chiama("POST", "/api/g/ordine", { id, stato: "reso" }, capo); expect(r.j.ordine.recessi[0].stato).toBe("chiuso"); await g(); expect(tutto.prodotti[0].scorte).toBe(prima + 2); expect((await N.chiama("POST", "/api/g/ordine", { id, stato: "spedito" }, capo)).s).toBe(409); expect((await N.chiama("POST", via, { nome: "Anna Prova", email: CLIENTE.email }, cliente)).s).toBe(409);
    expect((await N.chiama("GET", "/api/cliente", undefined, cliente)).j.cliente.punti).toBe(7); // i punti dell'ordine reso tornano indietro
  });
  test("chi lavora qui non tocca soldi e impostazioni", async () => {
    const inv = (await N.chiama("POST", "/api/inviti", { ruolo: "membro" }, capo)).j.codice, altro: Vaso = {}; expect((await N.chiama("POST", "/api/inviti/usa", { codice: inv, nome: "Banco Prova", pin: "739164" }, altro)).s).toBe(200); expect((await N.chiama("GET", "/api/g/tutto", undefined, altro)).j.attesa).toEqual([]);
    for (const [m, v, b] of [["POST", "/api/g/negozio", { negozio: DITTA }], ["POST", "/api/g/apri", { si: false }], ["POST", "/api/g/sconto", { codice: "REGALO", valore: 100 }], ["POST", "/api/g/prodotto/elimina", { k: tutto.prodotti[0].k }], ["POST", "/api/g/sede", { sede: { nome: "Finto", citta: "Roma" } }], ["GET", "/api/g/ordini.csv", undefined], ["POST", "/api/inviti", { ruolo: "capo" }]] as [string, string, any][]) expect([v, (await N.chiama(m, v, b, altro)).s]).toEqual([v, 403]);
    expect((await N.chiama("POST", "/api/g/ordine", { id, nota: "visto" }, altro)).j.ordine.nota).toBe("visto"); expect((await N.chiama("POST", "/api/inviti/usa", { codice: inv, nome: "Terzo", pin: "739164" }, {})).s).toBeGreaterThanOrEqual(400);
  });
  test("foto vere: solo immagini, e si vedono nel negozio", async () => {
    const p = tutto.prodotti[0], jpg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, ...Array(60).fill(1)]); expect((await N.chiama("POST", `/api/g/foto?k=${p.k}`, new TextEncoder().encode("<svg onload=alert(1)>"), capo, { "Content-Type": "image/jpeg" })).s).toBe(400);
    const r = await N.chiama("POST", `/api/g/foto?k=${p.k}`, jpg, capo, { "Content-Type": "image/jpeg" }); expect(r.s).toBe(200); const f = r.j.prodotto.foto[0]; const v = await fetch(`${N.H}/foto/${f}`); expect(v.headers.get("content-type")).toBe("image/jpeg"); expect((await N.chiama("GET", "/p/" + p.slug, undefined, {}, { Accept: "text/html" })).t).toContain(f); await N.chiama("POST", "/api/g/prodotto", { prodotto: { ...r.j.prodotto, foto: [] } }, capo); expect((await fetch(`${N.H}/foto/${f}`)).status).toBe(404);
  });
  test("messaggi, sedi e tabella degli ordini", async () => {
    expect((await N.chiama("POST", "/api/messaggi", { nome: "Anna", contatto: "anna@prova.example", testo: "Avete il fucsia?" })).s).toBe(200); expect((await N.chiama("POST", "/api/messaggi", { nome: "Robot", contatto: "x@y.example", testo: "Compra questo", sito: "http://spam.example" })).s).toBe(200); await g(); expect(tutto.messaggi.length).toBe(1);
    expect((await N.chiama("POST", "/api/g/sede", { sede: { id: '"><img src=x>', nome: "Prova", citta: "Milano" } }, capo)).j.sedi[0].id).toMatch(/^[a-f0-9]+$/); expect((await N.chiama("GET", "/negozi", undefined, {}, { Accept: "text/html" })).t).toContain("Milano"); const c = await N.chiama("GET", "/api/g/ordini.csv", undefined, capo); expect(c.t).toContain("Anna Prova"); expect(c.h.get("cache-control")).toBe("no-store");
  });
  test("codici articolo: uno per prodotto, si vedono, si cercano e finiscono nell’ordine", async () => {
    await g(); const [p, q] = tutto.prodotti.filter((x: any) => x.vendibile), r = await N.chiama("POST", "/api/g/prodotto", { prodotto: { ...p, codice: " ilb-9 rosa " } }, capo); expect(r.j.prodotto.codice).toBe("ILB-9 ROSA");
    const altro = q || tutto.prodotti.find((x: any) => x.k !== p.k), doppio = await N.chiama("POST", "/api/g/prodotto", { prodotto: { ...altro, codice: "ilb-9 rosa" } }, capo); expect(doppio.s).toBe(409); expect(doppio.j.errore).toContain(p.nome); expect((await N.chiama("POST", "/api/g/prodotto", { prodotto: r.j.prodotto }, capo)).s).toBe(200);
    const pagina = (await N.chiama("GET", "/p/" + r.j.prodotto.slug, undefined, {}, { Accept: "text/html" })).t; expect(pagina).toContain("<dt>Codice</dt><dd>ILB-9 ROSA</dd>"); expect((await N.chiama("GET", "/negozio", undefined, {}, { Accept: "text/html" })).t).toContain("ilb-9 rosa");
    const o = await ordina({ righe: [{ k: p.k, n: 1 }] }); expect(o.s).toBe(200); await g(); expect(tutto.ordini[0].conto.righe[0].codice).toBe("ILB-9 ROSA"); expect((await N.chiama("GET", "/api/g/ordini.csv", undefined, capo)).t).toContain("(ILB-9 ROSA)");
  });
  test("tanti codici insieme: prima la prova, poi si carica; chi c’è già si aggiorna", async () => {
    await g(); const prima = tutto.prodotti.length, elenco = ["Codice;Nome;Prezzo;Quantità;Colore", "zz-1;Prova rossa;\"1.089,50\";4;Rosso", "ZZ-2;Prova blu;89;;", "zz-1;Ripetuta;10;1;", ";Senza codice;10;1;", "ZZ-3;;;;", "ILB-9 ROSA;;55,5;7;"].join("\r\n");
    const v = await N.chiama("POST", "/api/g/codici", { elenco, cat: M.categorie[1].k, prova: true }, capo); expect(v.s).toBe(200); expect(v.j.conto).toEqual({ nuovi: 3, cambiati: 1, saltati: 2 }); expect(v.j.righe[0].prezzo).toBe(108950); await g(); expect(tutto.prodotti.length).toBe(prima);
    const r = await N.chiama("POST", "/api/g/codici", { elenco, cat: M.categorie[1].k }, capo); expect(r.s).toBe(200); expect(r.j.prodotti.length).toBe(prima + 3); const di = (c: string) => r.j.prodotti.find((x: any) => x.codice === c);
    expect(di("ZZ-1")).toMatchObject({ nome: "Prova rossa", prezzo: 108950, scorte: 4, stato: "presto", cat: M.categorie[1].k, tag: ["rosso"], vendibile: false }); expect(di("ZZ-2")).toMatchObject({ prezzo: 8900, scorte: null, stato: "presto" }); expect(di("ZZ-3").stato).toBe("nascosto"); expect(di("ILB-9 ROSA")).toMatchObject({ prezzo: 5550, scorte: 7 }); expect(di("ILB-9 ROSA").testo).toBe(tutto.prodotti.find((x: any) => x.codice === "ILB-9 ROSA").testo);
    const pagina = await N.chiama("GET", "/p/" + di("ZZ-1").slug, undefined, {}, { Accept: "text/html" }); expect(pagina.s).toBe(200); expect(pagina.t).toContain("/p/senza.webp"); expect((await N.chiama("GET", "/negozio", undefined, {}, { Accept: "text/html" })).t).not.toContain("ZZ-3"); expect((await fetch(`${N.H}/m/${k}/p/senza.webp`)).status).toBe(200);
    expect((await N.chiama("POST", "/api/g/codici", { elenco, prova: true }, {})).s).toBe(401); expect((await N.chiama("POST", "/api/g/codici", { elenco: "  " }, capo)).s).toBe(400); const due = await N.chiama("POST", "/api/g/codici", { elenco }, capo); expect(due.j.conto).toEqual({ nuovi: 0, cambiati: 4, saltati: 2 }); expect(due.j.prodotti.length).toBe(prima + 3);
  });
  test("gli esempi si nascondono tutti insieme e si possono rimettere", async () => {
    await g(); const es = tutto.prodotti.filter((x: any) => x.esempio && x.stato === "presto"), mio: Vaso = {}; expect(es.length).toBeGreaterThan(0); expect((await N.chiama("POST", "/api/g/esempi", { nascondi: true }, mio)).s).toBe(401);
    const r = await N.chiama("POST", "/api/g/esempi", { nascondi: true }, capo); expect(r.j.quanti).toBe(es.length); expect(r.j.prodotti.filter((x: any) => x.esempio && x.stato === "presto").length).toBe(0); expect(r.j.prodotti.find((x: any) => x.codice === "ZZ-1").stato).toBe("presto"); expect((await N.chiama("GET", "/p/" + es[0].slug, undefined, {}, { Accept: "text/html" })).s).toBe(404);
    const casa = (await N.chiama("GET", "/", undefined, {}, { Accept: "text/html" })).t; expect(casa).toContain(`/p/${r.j.prodotti.find((x: any) => x.codice === "ZZ-1").slug}`); expect(casa).not.toContain(`href="/p/${es[0].slug}"`); expect(casa).not.toMatch(/undefined|NaN|\[object/);
    expect((await N.chiama("POST", "/api/g/esempi", { nascondi: false }, capo)).j.quanti).toBeGreaterThanOrEqual(es.length); expect((await N.chiama("GET", "/p/" + es[0].slug, undefined, {}, { Accept: "text/html" })).s).toBe(200);
  });
  test("carta: conta solo la notizia firmata da Stripe", async () => {
    const r = await ordina({ righe: [{ k: tutto.prodotti[2].k, n: 1 }] }); expect(r.s).toBe(200); await g(); const o = tutto.ordini[0], corpo = JSON.stringify({ type: "checkout.session.completed", data: { object: { payment_status: "paid", amount_total: o.totale, currency: "eur", metadata: { ordine: o.id } } } }), t = Math.floor(Date.now() / 1000);
    const manda = (firma: string, b = corpo) => fetch(N.H + "/api/pagamenti/stripe", { method: "POST", headers: { "stripe-signature": firma, "x-real-ip": "10.9.9.9" }, body: b }), segno = (b: string, q = t) => `t=${q},v1=${createHmac("sha256", FIRMA).update(`${q}.${b}`).digest("hex")}`;
    expect((await manda(`t=${t},v1=${"0".repeat(64)}`)).status).toBe(400); expect((await manda(segno(corpo, t - 4000))).status).toBe(400); const meno = corpo.replace(`"amount_total":${o.totale}`, '"amount_total":1'); expect((await manda(segno(meno), meno)).status).toBe(200); await g(); expect(tutto.ordini[0].pagato).toBe(0); expect((await manda(segno(corpo))).status).toBe(200); await g(); expect(tutto.ordini[0].pagato).toBe(1); expect(tutto.ordini[0].stato).toBe("pagato");
  });
  test("il cliente può portare via la tessera o cancellare tutto", async () => {
    const me = (await N.chiama("GET", "/api/cliente", undefined, cliente)).j.cliente, nuovo: Vaso = {}; expect((await N.chiama("POST", "/api/cliente", { azione: "recupera", tessera: me.tessera, email: "sbagliata@prova.example" }, nuovo)).s).toBe(404); expect((await N.chiama("POST", "/api/cliente", { azione: "recupera", tessera: me.tessera, email: CLIENTE.email }, nuovo)).j.cliente.tessera).toBe(me.tessera); expect((await N.chiama("GET", "/api/cliente", undefined, cliente)).j.cliente).toBe(null);
    expect((await N.chiama("POST", "/api/cliente", { azione: "elimina" }, nuovo)).j.cliente).toBe(null); expect((await N.chiama("GET", "/api/cliente", undefined, nuovo)).j.cliente).toBe(null); expect((await N.chiama("POST", "/api/cliente", { azione: "elimina" }, {}, { "x-dama": "0" })).s).toBe(403); expect((await N.chiama("POST", "/api/cliente", { azione: "elimina" }, {}, { origin: "https://altro.example" })).s).toBe(403);
  });
});

describe("elenco incollato: si capisce come lo scrive una persona", () => {
  test("separatori, prezzi e righe strane", () => {
    const r = (t: string) => leggiElenco(t).map((x) => [x.codice, x.nome, x.prezzo, x.scorte]);
    expect(r("ILB-1; Borsa rossa; 79,00; 4\nILB-2; Borsa blu; € 1.250,00; 1 pz")).toEqual([["ILB-1", "Borsa rossa", 7900, 4], ["ILB-2", "Borsa blu", 125000, 1]]);
    expect(r("ILB-1\tBorsa, con tracolla\t79\t4")).toEqual([["ILB-1", "Borsa, con tracolla", 7900, 4]]); expect(r("ILB-1, Borsa rossa, 79,00, 4")).toEqual([["ILB-1", "Borsa rossa", 7900, 4]]); expect(r("ILB-1, Borsa rossa, 79.5, 4")).toEqual([["ILB-1", "Borsa rossa", 7950, 4]]);
    expect(r("ILB-1\n\nilb-2\n")).toEqual([["ILB-1", "", null, null], ["ILB-2", "", null, null]]); expect(r("Modello | Codice | Prezzo\nPochette | P 10 | 1.250")).toEqual([["P 10", "Pochette", 125000, null]]); expect(leggiElenco("").length).toBe(0);
    expect(["89", "89,5", "89.50", "1.250", "1.250,00", "1,250.00", "€ 12", "gratis", "", null].map(centesimi)).toEqual([8900, 8950, 8950, 125000, 125000, 125000, 1200, null, null, null]);
  });
});
describe("le cose che ha un negozio solo", () => {
  test("Damessence: bomba creata, cofanetto e buoni", async () => {
    const N = await accendi("damessence"), capo: Vaso = {}, me: Vaso = {}, M = MARCHE.damessence; await N.chiama("POST", "/api/attiva", { codice: CODICE, nome: "Capo Prova", pin: "482915" }, capo); await N.chiama("POST", "/api/g/negozio", { negozio: DITTA, creaVendita: true }, capo); const P = (await N.chiama("GET", "/api/g/tutto", undefined, capo)).j.prodotti, B = P.filter((p: any) => p.cat === "bombe").slice(0, 4); expect(B.length).toBe(4); for (const x of B) await N.chiama("POST", "/api/g/prodotto", { prodotto: { ...x, ...LEGGE, stato: "vendita", scorte: 3 } }, capo); expect((await N.chiama("POST", "/api/g/apri", { si: true }, capo)).s).toBe(200);
    const crea = { k: "crea", n: 1, fatta: { c1: M.crea!.colori[0][2], c2: M.crea!.colori[1][2], pr: M.crea!.profumi[0][0], so: M.crea!.sopra[0][0], nome: "Per <b>Anna</b>" } }, cof = { k: "cofanetto", n: 1, fatta: { pezzi: B.map((x: any) => x.k), biglietto: "Auguri!" } }; let c = (await N.chiama("POST", "/api/carrello", { righe: [crea, cof], consegna: "ritiro" }, me)).j.conto; expect(c.righe.length).toBe(2); expect(c.righe.some((r: any) => r.errore)).toBe(false); expect(c.righe[1].prezzo).toBe(Math.round(B.reduce((s: number, x: any) => s + x.prezzo, 0) * 0.9));
    expect((await N.chiama("POST", "/api/carrello", { righe: [{ ...cof, fatta: { pezzi: ["p01"] } }, { ...crea, fatta: { c1: "rosso" } }] }, me)).j.conto.errori.length).toBe(2); const r = await N.chiama("POST", "/api/ordini", { cliente: CLIENTE, accetto: true, totale: c.totale, consegna: "ritiro", pagamento: "ritiro", righe: [crea, cof] }, me); expect(r.s).toBe(200); const t = (await N.chiama("GET", "/api/g/tutto", undefined, capo)).j; expect(t.prodotti.filter((p: any) => p.cat === "bombe").slice(0, 4).map((p: any) => p.scorte)).toEqual([2, 2, 2, 2]); expect((await N.chiama("GET", r.j.vai, undefined, me, { Accept: "text/html" })).t).not.toContain("<b>Anna</b>"); N.spegni();
  });
  test("buono regalo: si compra, diventa un codice, si spende a pezzi e torna se annulli", async () => {
    const N = await accendi("shop"), capo: Vaso = {}, me: Vaso = {}; await N.chiama("POST", "/api/attiva", { codice: CODICE, nome: "Capo Prova", pin: "482915" }, capo); await N.chiama("POST", "/api/g/negozio", { negozio: { ...DITTA, pedine: { attive: false, soglia: 10, valore: 0 } } }, capo); const cat = MARCHE.shop.categorie[0].k, P = (await N.chiama("POST", "/api/g/prodotto", { prodotto: { nome: "Buono da 50", cat, tipo: "buono", prezzo: 5000, stato: "vendita" } }, capo)).j.prodotto, Q = (await N.chiama("POST", "/api/g/prodotto", { prodotto: { nome: "Cosa da venti", cat, tipo: "oggetto", materiale: "Legno", prezzo: 2000, stato: "vendita" } }, capo)).j.prodotto; expect(P.vendibile && Q.vendibile).toBe(true); await N.chiama("POST", "/api/g/apri", { si: true }, capo);
    const fa = async (x: any) => { const c = (await N.chiama("POST", "/api/carrello", x, me)).j.conto; return N.chiama("POST", "/api/ordini", { cliente: CLIENTE, accetto: true, totale: c.totale, pagamento: "bonifico", consegna: "spedizione", ...x }, me); }, T = async () => (await N.chiama("GET", "/api/g/tutto", undefined, capo)).j; let r = await fa({ righe: [{ k: P.k, n: 1 }] }); expect(r.s).toBe(200); let t = await T(); expect(t.ordini[0].conto.spedizione).toBe(0); expect(t.sconti.length).toBe(0); const o1 = t.ordini[0].id; const cod = (await N.chiama("POST", "/api/g/ordine", { id: o1, pagato: true }, capo)).j.ordine.buoni[0].codice;
    r = await fa({ righe: [{ k: Q.k, n: 1 }], codice: cod, consegna: "ritiro", pagamento: "ritiro" }); expect(r.s).toBe(200); t = await T(); expect(t.ordini[0].totale).toBe(0); expect(t.ordini[0].stato).toBe("pagato"); expect(t.sconti[0].valore).toBe(3000); await N.chiama("POST", "/api/g/ordine", { id: t.ordini[0].id, stato: "annullato" }, capo); expect((await T()).sconti[0].valore).toBe(5000); N.spegni();
  });
});
