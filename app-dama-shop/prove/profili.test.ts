/* Prove dei profili di chi compra: nascono, entrano da altri telefoni, tengono cuori e ordini, e nessuno entra in quello di un altro. */
import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { MARCHE } from "../marche.ts";
import { accendi, CLIENTE, CODICE, DITTA, LEGGE, spegniTutti, type Vaso } from "./aiuto.ts";
afterAll(spegniTutti);

for (const k of ["ilovebags", "damessence", "shop"]) describe(`profili ${MARCHE[k].nome}`, () => {
  let N: Awaited<ReturnType<typeof accendi>>; const M = MARCHE[k], capo: Vaso = {}, uno: Vaso = {}, due: Vaso = {}, tre: Vaso = {}; let scorta = "", vivo = "", tessera = ""; const K1 = M.prodotti[0].k, K2 = M.prodotti[1].k;
  const P = (via: string, corpo: any = {}, vaso = uno, testate = {}) => N.chiama("POST", "/api/profilo/" + via, corpo, vaso, testate), io = async (vaso = uno) => (await N.chiama("GET", "/api/cliente", undefined, vaso)).j.cliente, rete = (n: number) => ({ "x-real-ip": `10.9.${n}.1` });
  const NUOVO = { nome: "Anna", email: "Anna@Prova.example", password: "borse rosa 27", figura: K2, novita: true };
  const ordina = async (vaso: Vaso, chi = CLIENTE) => { const righe = [{ k: vivo, n: 1 }], c = (await N.chiama("POST", "/api/carrello", { righe, consegna: "spedizione", pagamento: "bonifico" }, vaso)).j.conto; return N.chiama("POST", "/api/ordini", { cliente: chi, accetto: true, totale: c.totale, consegna: "spedizione", pagamento: "bonifico", righe }, vaso); };
  beforeAll(async () => {
    N = await accendi(k); await N.chiama("POST", "/api/attiva", { codice: CODICE, nome: "Capo Prova", pin: "481516" }, capo);
    const t = (await N.chiama("GET", "/api/g/tutto", undefined, capo)).j, p = t.prodotti.find((x: any) => !x.sembraCibo && x.tipo !== "buono"); vivo = p.k;
    await N.chiama("POST", "/api/g/prodotto", { prodotto: { ...p, ...LEGGE, stato: "vendita", scorte: 50, prezzo: 2400 } }, capo); await N.chiama("POST", "/api/g/negozio", { negozio: DITTA }, capo); expect((await N.chiama("POST", "/api/g/apri", { si: true }, capo)).s).toBe(200);
  });
  afterAll(() => N.spegni());

  test("la pagina c’è, in barra si chiama Profilo, e senza entrare non si vede niente", async () => {
    const p = await N.chiama("GET", "/io"); expect(p.s).toBe(200); expect(p.t).toContain("Il tuo profilo"); expect(p.t).toContain("<span>Profilo</span>"); expect(p.t).toContain('content="noindex"'); expect((await N.chiama("GET", "/")).t).toContain("Crea il tuo profilo");
    for (const v of ["", "/foto", "/dati"]) expect((await N.chiama("GET", "/api/profilo" + v)).s).toBe(401); for (const v of ["dati", "password", "codice", "email", "elimina", "lista", "telefono", "unisci", "tessera", "esci", "foto"]) expect((await P(v, {}, {})).s).toBe(401);
    expect((await N.chiama("POST", "/api/profilo/crea", NUOVO, {}, { "x-dama": "" })).s).toBe(403); expect((await N.chiama("POST", "/api/profilo/crea", NUOVO, {}, { origin: "https://altro.example" })).s).toBe(403);
  });
  test("non nasce con dati sbagliati o una password che si indovina", async () => {
    const v: Vaso = {}; for (const [x, dice] of [[{ nome: "A" }, "chiami"], [{ email: "anna" }, "email"], [{ email: "a@mailinator.com" }, "vera"], [{ password: "corta" }, "8 caratteri"], [{ password: "12345678" }, "indovina"], [{ password: "ilovebags" }, "indovina"], [{ password: "Anna2027" }, "indovina"], [{ password: "aaaaaaaaaa" }, "indovina"]] as const) { const r = await P("crea", { ...NUOVO, ...x }, v, rete(1)); expect(r.s).toBe(400); expect(r.j.errore).toContain(dice); }
    const robot = await P("crea", { ...NUOVO, sito: "http://x" }, v, rete(1)); expect(robot.s).toBe(200); expect(robot.j.cliente).toBeUndefined(); expect(v.cli).toBeUndefined();
  });
  test("nasce dalla tessera di quel telefono: tiene preferiti, cuori e ordini", async () => {
    await N.chiama("POST", "/api/cliente", { azione: "preferito", k: K1, si: true }, uno); const prima = await io(), vecchio = uno.cli; expect(prima.profilo).toBeNull(); await ordina(uno); await N.chiama("POST", "/api/g/tessera", { tessera: prima.tessera, punti: 30 }, capo);
    const r = await P("crea", NUOVO); expect(r.s).toBe(200); scorta = r.j.codice; expect(scorta).toMatch(/^[A-Z2-9]{4}-[A-Z2-9]{4}-[A-Z2-9]{4}$/); const c = r.j.cliente; tessera = c.tessera;
    expect(c).toMatchObject({ tessera: prima.tessera, nome: "Anna", punti: 30, preferiti: [K1] }); expect(c.ordini).toHaveLength(1); expect(c.profilo).toMatchObject({ email: "anna@prova.example", novita: true, provvisoria: false, altra: null }); expect(c.profilo.volto).toMatchObject({ foto: false, figura: K2 }); expect(JSON.stringify(c)).not.toContain("argon2");
    expect(uno.cli).not.toBe(vecchio); expect(await io({ cli: vecchio })).toBeNull(); expect((await P("crea", { ...NUOVO, email: "altra@prova.example" })).s).toBe(409);
  });
  test("la stessa email non fa due profili, e un ordine con quella email non entra nel profilo", async () => {
    expect((await P("crea", { ...NUOVO, email: "ANNA@prova.example" }, {})).s).toBe(409); const altro: Vaso = {}; await ordina(altro, { ...CLIENTE, email: "anna@prova.example" }); expect((await io()).ordini).toHaveLength(1);
    const t = (await io(altro)).tessera; expect((await N.chiama("POST", "/api/cliente", { azione: "recupera", tessera, email: "anna@prova.example" }, {})).s).toBe(409); expect(t).not.toBe(tessera);
  });
  test("da un altro telefono si entra con email e password; una tessera con dei cuori si unisce solo se dici sì", async () => {
    await N.chiama("POST", "/api/cliente", { azione: "preferito", k: K2, si: true }, due); await N.chiama("POST", "/api/g/tessera", { tessera: (await io(due)).tessera, punti: 12 }, capo);
    const male = await P("entra", { email: NUOVO.email, password: "sbagliata 1" }, due), ignota = await P("entra", { email: "nessuno@prova.example", password: "sbagliata 1" }, due); expect([male.s, ignota.s]).toEqual([401, 401]); expect(male.j.errore).toBe(ignota.j.errore);
    const r = await P("entra", { email: NUOVO.email, password: NUOVO.password }, due); expect(r.s).toBe(200); expect(r.j.cliente).toMatchObject({ tessera, punti: 30, preferiti: [K1] }); expect(r.j.cliente.profilo.altra).toEqual({ punti: 12, ordini: 0 });
    const u = (await P("unisci", { si: true }, due)).j.cliente; expect(u.punti).toBe(42); expect(u.preferiti.sort()).toEqual([K1, K2].sort()); expect(u.profilo.altra).toBeNull(); expect((await io(uno)).punti).toBe(42);
    await N.chiama("POST", "/api/cliente", { azione: "preferito", k: K2, si: true }, tre); expect((await P("entra", { email: NUOVO.email, password: NUOVO.password }, tre)).j.cliente.profilo.altra).toBeNull();
  });
  test("faccia, foto, stile, dati e lista dei preferiti", async () => {
    const jpg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, ...new Array(400).fill(7)]); expect((await N.chiama("POST", "/api/profilo/foto", new Uint8Array(500).fill(60), uno)).s).toBe(400); const r = await N.chiama("POST", "/api/profilo/foto", jpg, uno); expect(r.s).toBe(200); const v = r.j.cliente.profilo.volto; expect(v.foto).toBe(true);
    const f = await N.chiama("GET", v.img, undefined, uno); expect(f.h.get("content-type")).toBe("image/jpeg"); expect(f.h.get("cache-control")).toContain("private"); expect((await N.chiama("GET", "/api/profilo/foto", undefined, {})).s).toBe(401);
    const s = M.quiz.domande[0].r[0][1], d = await P("dati", { nome: "Anna B", telefono: "333 1234567", stile: [s, "inventato"], figura: K1, indirizzo: { nome: "Anna Prova", indirizzo: "Via Roma 12", cap: "20121", citta: "Milano", prov: "mi" } }); expect(d.s).toBe(200);
    expect(d.j.cliente).toMatchObject({ nome: "Anna B", indirizzo: { nome: "Anna Prova", cap: "20121", prov: "MI", email: "anna@prova.example", telefono: "333 1234567" } }); expect(d.j.cliente.profilo).toMatchObject({ stile: [s], volto: { foto: false, figura: K1 } }); expect((await P("dati", { indirizzo: { cap: "12" } })).s).toBe(400); expect((await P("dati", { nome: " " })).s).toBe(400);
    const l = (await P("lista", { si: true })).j.cliente.profilo.lista, pag = await N.chiama("GET", "/lista/" + l); expect(pag.s).toBe(200); expect(pag.t).toContain("Anna B"); expect(pag.t).toContain(M.prodotti[0].nome); expect(pag.t).not.toContain("anna@prova"); expect(pag.t).toContain('content="noindex"'); await P("lista", { si: false }); expect((await N.chiama("GET", "/lista/" + l)).s).toBe(404);
  });
  test("l’ordine fatto dal profilo ci entra, e non cambia nome né email del profilo", async () => {
    await ordina(uno, { ...CLIENTE, nome: "Zia Prova", email: "zia@prova.example" }); const c = await io(due); expect(c.ordini).toHaveLength(2); expect(c.nome).toBe("Anna B"); expect(c.profilo.email).toBe("anna@prova.example");
    const e = await N.chiama("GET", "/api/profilo/dati", undefined, due); expect(e.h.get("content-disposition")).toContain("i-miei-dati"); expect(e.j.ordini).toHaveLength(2); expect(e.j.profilo.email).toBe("anna@prova.example"); expect(e.t).not.toMatch(/argon2|"pass"|recupero/);
  });
  test("telefoni: si vedono, se ne toglie uno, si esce dagli altri", async () => {
    const t = (await N.chiama("GET", "/api/profilo", undefined, uno)).j; expect(t.telefoni).toHaveLength(3); expect(t.telefoni.filter((x: any) => x.questo)).toHaveLength(1); expect(t.notizie.length).toBeGreaterThan(0); const altro = t.telefoni.find((x: any) => !x.questo);
    await P("telefono", { id: altro.id }); expect((await N.chiama("GET", "/api/profilo", undefined, uno)).j.telefoni).toHaveLength(2); const mio = t.telefoni.find((x: any) => x.questo); await P("telefono", { id: mio.id }); expect(await io(uno)).not.toBeNull(); await P("telefono", { tutti: true }); expect(await io(due)).toBeNull(); expect(await io(tre)).toBeNull(); expect(await io(uno)).not.toBeNull();
  });
  test("password: si cambia sapendo la vecchia, e con il codice di scorta se l’hai persa", async () => {
    expect((await P("password", { vecchia: "sbagliata 1", nuova: "tacchi e borse 9" })).s).toBe(401); expect((await P("password", { vecchia: NUOVO.password, nuova: NUOVO.password })).s).toBe(400); expect((await P("password", { vecchia: NUOVO.password, nuova: "tacchi e borse 9" })).s).toBe(200);
    expect((await P("entra", { email: NUOVO.email, password: NUOVO.password }, {}, rete(2))).s).toBe(401); expect((await P("nuova", { email: NUOVO.email, codice: "AAAA-BBBB-CCCC", password: "nuova nuova 1" }, {}, rete(2))).s).toBe(401); expect((await P("recupera", { email: NUOVO.email }, {}, rete(2))).j).toEqual({ posta: false });
    const r = await P("nuova", { email: NUOVO.email, codice: scorta.toLowerCase(), password: "nuova nuova 1" }, due, rete(2)); expect(r.s).toBe(200); expect(r.j.codice).not.toBe(scorta); expect(r.j.cliente.tessera).toBe(tessera); expect(await io(uno)).toBeNull();
    expect((await P("nuova", { email: NUOVO.email, codice: scorta, password: "ancora nuova 2" }, {}, rete(3))).s).toBe(401); scorta = (await P("codice", { password: "nuova nuova 1" }, due)).j.codice; expect(scorta).toMatch(/^[A-Z2-9-]{14}$/); expect((await P("email", { email: "anna2@prova.example", password: "nuova nuova 1" }, due)).j.cliente.profilo.email).toBe("anna2@prova.example");
  });
  test("chi prova tante password si ferma, e il profilo resta aperto a chi ha il codice", async () => {
    let ultima: any; for (let i = 0; i < 9; i++) ultima = await P("entra", { email: "anna2@prova.example", password: "prova numero " + i }, {}, rete(4)); expect(ultima.s).toBe(429); expect((await P("entra", { email: "anna2@prova.example", password: "nuova nuova 1" }, {}, rete(4))).s).toBe(429); expect((await P("entra", { email: "anna2@prova.example", password: "nuova nuova 1" }, tre, rete(5))).s).toBe(200);
  });
  test("in gestione: elenco, password provvisoria solo dal responsabile, novità solo a chi le vuole", async () => {
    const inv = (await N.chiama("POST", "/api/inviti", { ruolo: "membro" }, capo)).j, banco: Vaso = {}; await N.chiama("POST", "/api/inviti/usa", { codice: inv.codice || inv.invito?.codice, nome: "Banco Prova", pin: "271828" }, banco);
    const l = (await N.chiama("GET", "/api/g/clienti?cerca=anna", undefined, capo)).j, x = l.clienti.find((y: any) => y.tessera === tessera); expect(x).toMatchObject({ profilo: true, email: "anna2@prova.example", ordini: 2 }); expect(l.conti.profili).toBe(1); expect((await N.chiama("GET", "/api/g/clienti", undefined, {})).s).toBe(401); const dalBanco = (await N.chiama("GET", "/api/g/clienti", undefined, banco)).j.clienti; expect(dalBanco.length).toBeGreaterThan(0); expect(dalBanco.every((y: any) => y.email === "")).toBe(true);
    for (const [v, b] of [["cliente", { id: x.id, azione: "password" }], ["cliente", { id: x.id, azione: "elimina" }], ["novita", { titolo: "Ciao", testo: "Novità" }]] as const) expect((await N.chiama("POST", "/api/g/" + v, b, banco)).s).toBe(403);
    const p = (await N.chiama("POST", "/api/g/cliente", { id: x.id, azione: "password" }, capo)).j.password; expect(p).toMatch(/^[A-Z2-9]{10}$/); expect(await io(due)).toBeNull(); const r = await P("entra", { email: "anna2@prova.example", password: p }, due, rete(6)); expect(r.j.cliente.profilo.provvisoria).toBe(true); expect((await P("password", { nuova: "scelta da me 5" }, due)).j.cliente.profilo.provvisoria).toBe(false);
    expect((await N.chiama("POST", "/api/g/novita", { titolo: "Nuovi arrivi", testo: "Tre modelli nuovi in vetrina.", link: "/negozio" }, capo)).j.quanti).toBe(1); expect((await io(due)).nuovi).toBeGreaterThan(0); expect((await N.chiama("GET", "/api/profilo", undefined, due)).j.notizie[0]).toMatchObject({ titolo: "Nuovi arrivi", link: "/negozio" }); expect((await io(due)).nuovi).toBe(0); await P("dati", { novita: false }, due); expect((await N.chiama("POST", "/api/g/novita", { titolo: "Ancora", testo: "Altre novità." }, capo)).j.quanti).toBe(0);
  });
  test("si esce, e chi vuole cancella tutto con la password", async () => {
    await P("esci", {}, due); expect(due.cli).toBeUndefined(); await P("entra", { email: "anna2@prova.example", password: "scelta da me 5" }, due, rete(7)); expect((await N.chiama("POST", "/api/cliente", { azione: "elimina" }, due)).s).toBe(403); expect((await P("elimina", { password: "sbagliata 1" }, due)).s).toBe(401); expect((await P("elimina", { password: "scelta da me 5" }, due)).s).toBe(200);
    expect(await io(due)).toBeNull(); expect((await P("entra", { email: "anna2@prova.example", password: "scelta da me 5" }, {}, rete(8))).s).toBe(401); const g = (await N.chiama("GET", "/api/g/tutto", undefined, capo)).j; expect(g.numeri.profili).toBe(0); expect(g.ordini.length).toBe(3); // gli ordini restano: li chiede la legge
  });
});
