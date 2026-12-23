/* prove della parte comune del server: gira con Node (node:sqlite) e con Bun (bun:sqlite) */
import { insieme, emailOk, pinDebole, apparecchio } from "../insieme.mjs";
const db = globalThis.Bun ? new (await import("bun:sqlite")).Database(":memory:") : new (await import("node:sqlite")).DatabaseSync(":memory:");
let ok = 0, male = 0; const v = (n, x) => { if (x) ok++; else { male++; console.log("NO  " + n); } };
const errore = async (f) => { try { await f(); return ""; } catch (e) { return `${e.stato}|${e.message}`; } };

const P = { m: "Manuel", c: "Christian", d: "Dina" }, PIN = {}, avvisi = [], suoi = []; let sess = [];
const I = insieme({ db, email: "Assistenza@Esempio.it ", trova: (t) => Object.keys(P).find((k) => P[k].toLowerCase() === t.toLowerCase()) || "", nome: (id) => P[id] || "", valido: (s) => (/^\d{6}$/.test(s) ? (pinDebole(s) ? "PIN troppo facile" : "") : "Il PIN ha 6 cifre"), imposta: async (id, s) => { PIN[id] = s; sess = sess.filter((x) => x.u !== id); }, sessioni: (u) => sess.filter((x) => x.u === u), chiudi: (h) => (sess = sess.filter((x) => x.h !== h)), avvisa: (...a) => avvisi.push(a), avvisaLui: (...a) => suoi.push(a) });
const capo = { uid: "m", h: "hm", capo: true }, lei = { uid: "c", h: "hc", capo: false };
sess = [{ u: "m", h: "hm", nome: "iPhone", creata: 1, vista: 9 }, { u: "c", h: "hc", nome: "iPhone", creata: 1, vista: 5 }];

v("email pulita", I.email === "assistenza@esempio.it");
for (const x of ["a@b.it", "Nome.Cognome+x@sotto.dominio.com"]) v("email buona " + x, emailOk(x));
for (const x of ["", "a", "a@b", "a@@b.it", "a b@c.it", "a@b..it", "a@b.it,c@d.it", "a@b.it\nBcc:x@y.it", "<a@b.it>", "a@-b.it", "à@b.it", "x".repeat(120) + "@a.it"]) v("email cattiva " + JSON.stringify(x), !emailOk(x));
for (const x of ["111111", "123456", "654321", "890123", "121212", "123123", "112233", "000000"]) v("pin debole " + x, pinDebole(x));
for (const x of ["482913", "190587", "730264"]) v("pin buono " + x, !pinDebole(x));
v("iPhone", apparecchio("Mozilla/5.0 (iPhone; CPU iPhone OS 26_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.1 Mobile/15E148 Safari/604.1") === "iPhone");
v("Android", apparecchio("Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36") === "Telefono Android · Chrome");
v("Mac", apparecchio("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26 Safari/605.1.15") === "Mac · Safari"); v("vuoto", apparecchio(undefined) === "Dispositivo");

const chiama = (via, corpo, chi, ip = "1.1.1.1", m = "POST") => I.rispondi("/api/insieme" + via, m, corpo, chi, ip);
// richiesta
const a = await chiama("/dimenticato", { chi: " christian ", email: "Chri@Posta.it" }, null), z = await chiama("/dimenticato", { chi: "Nessuno", email: "x@posta.it" }, null);
v("stessa risposta che il profilo esista o no", JSON.stringify(a) === JSON.stringify(z) && a.ok && a.email === I.email);
v("avviso a chi gestisce", avvisi.length === 2 && avvisi[0][1].startsWith("Christian"));
await chiama("/dimenticato", { chi: "Christian", email: "chri@posta.it" }, null); v("doppia richiesta unita, un solo avviso", avvisi.length === 2 && I.richieste().length === 2);
v("email sbagliata", (await errore(() => chiama("/dimenticato", { chi: "Dina", email: "boh" }, null))).startsWith("400|"));
await errore(() => chiama("/dimenticato", { chi: "Dina", email: "d@p.it" }, null)); await errore(() => chiama("/dimenticato", { chi: "Dina", email: "d2@p.it" }, null));
v("freno per indirizzo", (await errore(() => chiama("/dimenticato", { chi: "Dina", email: "d3@p.it" }, null))).startsWith("429|"));
// permessi
v("senza accesso niente stato", (await errore(() => chiama("", null, null, "2", "GET"))).startsWith("401|"));
v("chi non gestisce non vede le richieste", !("richieste" in (await chiama("", null, lei, "2", "GET"))));
for (const x of ["/codice", "/togli"]) { v("vietato a chi non gestisce " + x, (await errore(() => chiama(x, { id: "x" }, lei))).startsWith("403|")); v("vietato senza accesso " + x, (await errore(() => chiama(x, { id: "x" }, null))).startsWith("401|")); }
// codice
const st = await chiama("", null, capo, "2", "GET"), rc = st.richieste.find((r) => r.nome === "Christian"), rn = st.richieste.find((r) => r.chi === "Nessuno");
v("la richiesta trova il profilo", rc.uid === "c" && rc.email === "chri@posta.it" && rn.uid === "");
v("profilo da scegliere", (await errore(() => chiama("/codice", { id: rn.id }, capo))).startsWith("400|"));
const k = await chiama("/codice", { id: rc.id }, capo); v("codice leggibile", /^[A-Z2-9]{4}-[A-Z2-9]{4}$/.test(k.codice) && k.email === "chri@posta.it" && k.nome === "Christian");
v("nell'archivio solo l'impronta", !JSON.stringify(db.prepare("SELECT * FROM in_richieste").all()).includes(k.codice.replace("-", "")));
v("il codice non torna più nell'elenco", !JSON.stringify(I.richieste()).includes(k.codice.slice(0, 4)));
// PIN nuovo
v("codice sbagliato", (await errore(() => chiama("/nuovo", { codice: "AAAA-AAAA", segreto: "482913" }, null, "5"))).startsWith("401|"));
v("PIN facile rifiutato, codice ancora buono", (await errore(() => chiama("/nuovo", { codice: k.codice, segreto: "123456" }, null, "5"))) === "400|PIN troppo facile");
const due = await Promise.all([1, 2].map(() => errore(() => chiama("/nuovo", { codice: k.codice.toLowerCase().replace("-", " "), segreto: "482913" }, null, "5"))));
v("codice usato una volta sola anche con due richieste insieme", due.filter((x) => !x).length === 1 && PIN.c === "482913");
v("sessioni chiuse", !sess.some((s) => s.u === "c")); v("richiesta sparita", !I.richieste().some((r) => r.uid === "c")); v("riuso rifiutato", (await errore(() => chiama("/nuovo", { codice: k.codice, segreto: "730264" }, null, "5"))).startsWith("401|"));
for (let i = 0; i < 9; i++) await errore(() => chiama("/nuovo", { codice: "BBBBBBB" + i, segreto: "482913" }, null, "6")); v("freno sui codici", (await errore(() => chiama("/nuovo", { codice: "CCCCCCCC", segreto: "482913" }, null, "6"))).startsWith("429|"));
await chiama("/dimenticato", { chi: "Christian", email: "altro@posta.it" }, null, "9"); v("email diversa dal solito segnalata", I.richieste().find((r) => r.uid === "c").solita === -1);
await chiama("/dimenticato", { chi: "Christian", email: "chri@posta.it" }, null, "9"); v("email solita riconosciuta", I.richieste().find((r) => r.email === "chri@posta.it").solita === 1);
const k2 = await chiama("/codice", { id: I.richieste().find((r) => r.email === "chri@posta.it").id }, capo); db.prepare("UPDATE in_richieste SET scade=1 WHERE codice<>''").run(); v("codice scaduto", (await errore(() => chiama("/nuovo", { codice: k2.codice, segreto: "730264" }, null, "10"))).startsWith("401|"));
// con un codice buono non si provano tanti PIN per scoprire quelli usati da altri
await chiama("/dimenticato", { chi: "Christian", email: "tanti@posta.it" }, null, "71"); const k3 = await chiama("/codice", { id: I.richieste().find((r) => r.email === "tanti@posta.it").id }, capo), no3 = [];
for (let i = 0; i < 10; i++) no3.push(await errore(() => chiama("/nuovo", { codice: k3.codice, segreto: "123456" }, null, "8" + i)));
v("dopo 10 PIN rifiutati il codice non vale più", no3.every((x) => x.startsWith("400|")) && (await errore(() => chiama("/nuovo", { codice: k3.codice, segreto: "482913" }, null, "99"))).startsWith("401|"));
await chiama("/togli", { id: rn.id }, capo); v("richiesta tolta", !I.richieste().some((r) => r.id === rn.id));
// telefoni
sess.push({ u: "c", h: "h1", nome: "iPhone", creata: 1, vista: 1 }); v("primo telefono: nessun avviso", I.accesso("c", "h1", "iPhone", "telefonouno") === false);
sess.push({ u: "c", h: "h2", nome: "Mac · Safari", creata: 2, vista: 2 }); v("telefono nuovo: avviso", I.accesso("c", "h2", "Mac · Safari", "telefonodue") === true && suoi.length === 1);
sess.push({ u: "c", h: "h3", nome: "iPhone", creata: 3, vista: 3 }); v("telefono già visto: niente avviso", I.accesso("c", "h3", "iPhone", "telefonouno") === false);
const s1 = I.stato("c", "h1", false); v("l'avviso arriva agli altri telefoni", s1.accessi.length === 1 && I.stato("c", "h2", false).accessi.length === 0);
v("telefoni in ordine, quello in uso primo", s1.telefoni.length === 3 && s1.telefoni[0].questo && s1.telefoni[1].vista === 3); v("niente impronte vere", !JSON.stringify(s1).includes("h2"));
v("non si scollega il telefono di un altro", (await chiama("/scollega", { id: s1.telefoni[1].id }, capo)).scollegati === 0);
await chiama("/scollega", { id: s1.accessi[0].sessione }, { uid: "c", h: "h1" }); v("scollegato quello nuovo, avviso chiuso", !sess.some((s) => s.h === "h2") && !I.stato("c", "h1").accessi.length);
await chiama("/scollega", { id: "altri" }, { uid: "c", h: "h1" }); v("scollega tutti gli altri", sess.filter((s) => s.u === "c").length === 1);
// foto
const foto = new Uint8Array(900).fill(7); foto.set([0xff, 0xd8, 0xff]); const u1 = I.mettiFoto("c", foto), u2 = I.mettiFoto("c", foto);
v("foto salvata, indirizzo nuovo ogni volta", /^\/foto\/[a-f0-9]{32}\.jpg$/.test(u1) && u1 !== u2 && !I.leggiFoto(u1) && I.leggiFoto(u2).length === 900 && I.fotoDi("c") === u2 && I.foto().c === u2);
v("solo foto vere", (await errore(() => I.mettiFoto("c", new TextEncoder().encode("<svg onload=alert(1)>".repeat(20))))).startsWith("400|")); v("foto troppo grande", (await errore(() => I.mettiFoto("c", new Uint8Array(500e3)))).startsWith("413|"));
v("via strana", I.leggiFoto("/foto/../../etc/passwd") === null); I.togliFoto("c"); v("foto tolta", I.fotoDi("c") === "");
I.mettiFoto("c", foto); I.dimentica("c"); v("profilo eliminato: non resta niente", !["in_richieste", "in_email", "in_telefoni", "in_accessi", "in_foto"].some((t) => db.prepare(`SELECT 1 AS x FROM ${t} WHERE uid='c'`).get()));
v("vie non sue", (await I.rispondi("/api/altro", "GET", null, null, "1")) === null && (await chiama("/boh", {}, capo)) === null);
console.log(`${globalThis.Bun ? "Bun" : "Node"}: ${ok} bene, ${male} male`); process.exit(male ? 1 : 0);
