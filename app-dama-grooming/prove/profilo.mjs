// Prove del profilo (insieme.mjs): PIN dimenticato, telefoni collegati, PIN facili, foto, indirizzi. Archivio finto, porta sua: bun prove/profilo.mjs
import { spawn } from "node:child_process"; import { mkdtempSync, rmSync, existsSync } from "node:fs"; import { tmpdir } from "node:os"; import { join } from "node:path"; import http from "node:http";
const porta = 4871, B = `http://localhost:${porta}`, D = mkdtempSync(join(tmpdir(), "dz-profilo-")); let ok = 0, ko = 0; const v = (n, c, x) => { if (c) ok++; else { ko++; console.log("NO", n, x === undefined ? "" : JSON.stringify(x).slice(0, 300)); } };
const seme = JSON.stringify([{ id: "uno", nome: "Capo Uno", pin: await Bun.password.hash("111111"), avatar: "sinistra" }]); // il PIN di partenza lo mette chi installa: quelli facili sono vietati solo dopo
const srv = spawn("bun", ["server.ts"], { cwd: join(import.meta.dir, ".."), env: { PATH: process.env.PATH, HOME: process.env.HOME, PORT: String(porta), DATA_DIR: D, DG_SEED_USERS: seme, RESET_EMAIL: "assistenza@esempio.it", CENTRALE_KEY: "chiave-di-prova-lunga-abbastanza" }, stdio: ["ignore", "ignore", "inherit"] });
process.on("exit", () => { srv.kill(); rmSync(D, { recursive: true, force: true }); });
for (let i = 0; i < 80 && !(await fetch(B + "/health").catch(() => 0)).ok; i++) await Bun.sleep(80);
const IPH = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1", MAC = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Safari/605.1.15";
async function api(via, corpo, tk, ip = "10.1.0.1", ua = IPH) {
  const r = await fetch(B + "/api/" + via, { method: corpo === undefined ? "GET" : "POST", headers: { "user-agent": ua, "x-real-ip": ip, ...(tk ? { authorization: "Bearer " + tk } : {}), ...(corpo === undefined ? {} : { "content-type": "application/json" }) }, body: corpo === undefined ? undefined : JSON.stringify(corpo) });
  return { s: r.status, ...(await r.json().catch(() => ({}))) };
}
const entra = (user, pin, tel, ip, ua) => api("login", { user, pin, tel, device: "x" }, null, ip, ua), io = (tk) => api("insieme", undefined, tk);

/* accessi e telefoni */
const a = await entra("uno", "111111", "telefonouno01"); v("entra", a.s === 200 && a.token, a); let s = await io(a.token);
v("telefono in elenco", s.telefoni?.length === 1 && s.telefoni[0].questo && s.telefoni[0].nome === "iPhone", s); v("email di chi aiuta", s.email === "assistenza@esempio.it"); v("chi amministra vede le richieste", Array.isArray(s.richieste)); v("primo accesso: nessun avviso", !s.accessi.length);
// il telefono aperto riceve l'avviso subito
const ck = (await fetch(B + "/api/evcookie", { method: "POST", headers: { authorization: "Bearer " + a.token } })).headers.getSetCookie().find((x) => x.startsWith("dg_s=")).split(";")[0], flusso = await fetch(B + "/api/events", { headers: { cookie: ck } }), lett = flusso.body.getReader(); let sentito = "", chiuso = false;
(async () => { for (;;) { const { done, value } = await lett.read(); if (done) { chiuso = true; break; } sentito += new TextDecoder().decode(value); } })().catch(() => { chiuso = true; });
const arriva = async (t) => { for (let i = 0; i < 40 && !sentito.includes(t); i++) await Bun.sleep(25); return sentito.includes(t); };
const b = await entra("uno", "111111", "computerdue02", "10.1.0.2", MAC); v("avviso in tempo reale", await arriva("event: insieme\ndata: accesso")); s = await io(a.token); v("accesso nuovo segnalato", s.accessi.length === 1 && s.accessi[0].nome.startsWith("Mac"), s.accessi);
await api("insieme/visto", { id: s.accessi[0].id }, a.token); v("visto", !(await io(a.token)).accessi.length); const b2 = await entra("uno", "111111", "computerdue02", "10.1.0.2", MAC); v("stesso computer: niente avviso", !(await io(a.token)).accessi.length);
const inv = async (ruolo = "operatore") => (await api("invito", { ruolo }, a.token)).codice;

/* PIN troppo facili */
let c = await inv(); v("profilo nuovo con PIN facile", /facile/.test((await api("registra", { codice: c, nome: "Lucia", pin: "123456" }, null, "10.1.1.1")).error || "")); const l = await api("registra", { codice: c, nome: "Lucia", pin: "739154", tel: "telefonolucia" }, null, "10.1.1.1"); v("con un PIN buono il codice vale ancora", l.s === 200, l);
v("creato da chi amministra: PIN facile no", (await api("utenti", { azione: "crea", nome: "Terza", pin: "000000" }, a.token)).s === 400); v("cambio con PIN facile no", /facile/.test((await api("pin", { vecchio: "739154", nuovo: "121212" }, l.token, "10.1.1.1")).error || "")); v("PIN di adesso sbagliato", (await api("pin", { vecchio: "739150", nuovo: "604182" }, l.token, "10.1.1.1")).s === 401);
const l2 = await entra("lucia", "739154", "tabletlucia", "10.1.1.2"); v("cambio PIN", (await api("pin", { vecchio: "739154", nuovo: "604182" }, l.token, "10.1.1.1")).s === 200); v("questo telefono resta dentro, l'altro no", (await io(l.token)).s === 200 && (await io(l2.token)).s === 401);

/* foto: quella di prima si toglie dal disco */
const png = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 13, 10, 26, 10]), Buffer.alloc(400, 5)]).toString("base64"), f1 = await api("media", { data: "data:image/png;base64," + png }, l.token), f2 = await api("media", { data: "data:image/png;base64," + png }, l.token);
await api("profilo", { avatar: f1.url }, l.token); v("foto visibile", (await fetch(B + f1.url)).status === 200); const pr = await api("profilo", { avatar: f2.url }, l.token); v("foto nuova", pr.profili.find((x) => x.id === "lucia").avatar === f2.url && (await fetch(B + f1.url)).status === 404); await api("profilo", { avatar: "iniziali" }, l.token); v("foto tolta", !existsSync(join(D, "media", f2.url.slice(7))));

/* PIN dimenticato */
v("Lucia non vede le richieste", (await io(l.token)).richieste === undefined); const q = await api("insieme/dimenticato", { chi: "Lucia", email: "lucia.prova@esempio.it" }, null, "10.1.2.1"), q2 = await api("insieme/dimenticato", { chi: "Nessuno", email: "altro@esempio.it" }, null, "10.1.2.2"); v("stessa risposta per tutti", q.s === 200 && JSON.stringify(q) === JSON.stringify(q2), [q, q2]);
v("la richiesta arriva subito a chi amministra", await arriva("event: insieme\ndata: richiesta")); s = await io(a.token); const r = s.richieste.find((x) => x.email.startsWith("lucia")); v("riconosciuta", r?.uid === "lucia" && s.richieste.length === 2, s.richieste); v("email scritta male", (await api("insieme/dimenticato", { chi: "Lucia", email: "lucia@" }, null, "10.1.2.3")).s === 400);
v("il codice lo fa solo chi amministra", (await api("insieme/codice", { id: r.id }, l.token)).s === 403); const k = await api("insieme/codice", { id: r.id }, a.token); v("codice", /^[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(k.codice || "") && k.nome === "Lucia", k);
v("PIN facile col codice", (await api("insieme/nuovo", { codice: k.codice, segreto: "654321" }, null, "10.1.2.4")).s === 400); const n = await api("insieme/nuovo", { codice: k.codice.toLowerCase(), segreto: "570263" }, null, "10.1.2.4"); v("PIN nuovo", n.s === 200 && n.uid === "lucia", n);
v("accessi di prima chiusi", (await io(l.token)).s === 401); v("codice una volta sola", (await api("insieme/nuovo", { codice: k.codice, segreto: "570264" }, null, "10.1.2.5")).s === 401); v("entra col PIN nuovo", (await entra("lucia", "570263", "telefonolucia", "10.1.1.1")).s === 200 && (await entra("lucia", "604182", "x", "10.1.2.6")).s === 401);

/* scollegare da lontano */
v("scollega gli altri", (await api("insieme/scollega", { id: "altri" }, a.token)).scollegati === 2); v("il computer è fuori", (await io(b.token)).s === 401 && (await io(b2.token)).s === 401 && (await io(a.token)).s === 200);
v("uscire chiude anche il collegamento", (await api("logout", {}, a.token)).s === 200 && (await (async () => { for (let i = 0; i < 40 && !chiuso; i++) await Bun.sleep(25); return chiuso; })()) && sentito.includes("data: fuori"));

/* indirizzi: un dominio nuovo si riconosce da solo, quello di prima resta */
const da = (host, via = "/api/insieme/indirizzi", h = {}) => new Promise((si, no) => { const x = http.request({ host: "127.0.0.1", port: porta, path: via, headers: { Host: host, ...h } }, (y) => { let t = ""; y.on("data", (d) => (t += d)); y.on("end", () => { let j = null; try { j = JSON.parse(t); } catch {} si({ s: y.statusCode, j }); }); }); x.on("error", no); x.end(); });
await da("prova-casa.up.railway.app"); let i = (await da("app.nuovodominio.it")).j; v("dominio nuovo", i.vero === "app.nuovodominio.it" && i.tutti.includes("prova-casa.up.railway.app"), i); v("si apre anche dal vecchio", (await da("prova-casa.up.railway.app", "/")).s === 200);
const cart = await (await fetch(B + "/api/centrale", { headers: { authorization: "Bearer chiave-di-prova-lunga-abbastanza" } })).json(); v("la Centrale sa l'indirizzo", cart.indirizzo === "app.nuovodominio.it", cart.indirizzo);

/* varie */
v("senza accesso", (await api("insieme")).s === 401); v("via sconosciuta", (await api("insieme/boh", {})).s === 404); v("corpo enorme", (await api("insieme/dimenticato", { chi: "x".repeat(30000), email: "a@b.it" }, null, "10.1.3.1")).s === 413);
let u; for (let j = 0; j < 9; j++) u = await api("insieme/nuovo", { codice: "ABCD-EFG" + "HJKMNPQRS"[j], segreto: "904173" }, null, "10.1.4.1"); v("freno sui codici", u.s === 429, u);
const a3 = await entra("uno", "111111", "telefonouno01"), g = await api("invito", {}, a3.token), m = await api("registra", { codice: g.codice, nome: "Marta", pin: "482913", tel: "telefonomarta" }, null, "10.1.5.1"); await api("insieme/dimenticato", { chi: "Marta", email: "marta@esempio.it" }, null, "10.1.5.2"); await api("elimina", { pin: "482913" }, m.token, "10.1.5.1"); v("account eliminato: via anche le richieste", !(await io(a3.token)).richieste.some((x) => x.email === "marta@esempio.it"));
console.log(`${ok} riuscite, ${ko} no`); process.exit(ko ? 1 : 0);
