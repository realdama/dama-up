// Prova delle notifiche: un finto servizio push su :4399 controlla la firma VAPID e decifra come un telefono.
// Avvio: PUSH_PROVA=http://localhost:4399/ prove/avvia.sh 4330 <cartella vuota>, poi node prove/notifiche.mjs
import { createRequire } from "module"; const pw = createRequire(import.meta.url)("playwright");
import http from "node:http"; import { createECDH, createDecipheriv, hkdfSync, randomBytes, createPublicKey, verify } from "node:crypto";
const U = "http://localhost:4330", arrivate = []; let bene = 0, male = 0; const ok = (t, v, d = "") => { v ? bene++ : male++; console.log(v ? "  ok " : "  NO ", t, d); };
const telefoni = new Map(); // nome -> chiavi
const srv = http.createServer((req, res) => { const pz = []; req.on("data", (c) => pz.push(c)); req.on("end", () => {
  const nome = req.url.slice(1), t = telefoni.get(nome), x = Buffer.concat(pz);
  const [, jwt, k] = /^vapid t=([^,]+), k=(.+)$/.exec(req.headers.authorization || "") || [];
  const [h, p, s] = (jwt || "").split("."), pub = Buffer.from(k || "", "base64url");
  const chiave = createPublicKey({ key: { kty: "EC", crv: "P-256", x: pub.subarray(1, 33).toString("base64url"), y: pub.subarray(33, 65).toString("base64url") }, format: "jwk" });
  const firma = verify("sha256", Buffer.from(h + "." + p), { key: chiave, dsaEncoding: "ieee-p1363" }, Buffer.from(s, "base64url")), dati = JSON.parse(Buffer.from(p, "base64url"));
  const sale = x.subarray(0, 16), il = x[20], as = x.subarray(21, 21 + il), ct = x.subarray(21 + il), com = t.e.computeSecret(as);
  const ikm = Buffer.from(hkdfSync("sha256", com, t.auth, Buffer.concat([Buffer.from("WebPush: info\x00"), t.e.getPublicKey(), as]), 32));
  const d = createDecipheriv("aes-128-gcm", Buffer.from(hkdfSync("sha256", ikm, sale, Buffer.from("Content-Encoding: aes128gcm\x00"), 16)), Buffer.from(hkdfSync("sha256", ikm, sale, Buffer.from("Content-Encoding: nonce\x00"), 12)));
  d.setAuthTag(ct.subarray(-16)); const chiaro = Buffer.concat([d.update(ct.subarray(0, -16)), d.final()]);
  arrivate.push({ a: nome, firma, aud: dati.aud, enc: req.headers["content-encoding"], ...JSON.parse(chiaro.subarray(0, -1)) });
  res.writeHead(nome === "perso" ? 410 : 201); res.end(); }); }).listen(4399);
const telefono = (nome) => { const e = createECDH("prime256v1"); e.generateKeys(); const auth = randomBytes(16); telefoni.set(nome, { e, auth }); return { endpoint: "http://localhost:4399/" + nome, keys: { p256dh: e.getPublicKey().toString("base64url"), auth: auth.toString("base64url") } }; };
const aspetta = async (f, ms = 4000) => { const t = Date.now(); while (Date.now() - t < ms) { const r = arrivate.find(f); if (r) return r; await new Promise((r) => setTimeout(r, 100)); } return null; };
const api = (p, via, corpo) => p.evaluate(async ([v, c]) => { const r = await fetch("/api/" + v, c === undefined ? {} : { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(c) }); return { s: r.status, j: await r.json().catch(() => ({})) }; }, [via, corpo]);
const b = await pw.chromium.launch(); const errori = [];
const nuovo = async (n) => { const c = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }); const p = await c.newPage(); p.on("pageerror", (e) => errori.push(n + ": " + e.message)); return p; };
const iscrivi = async (p, nome, sopra, mail) => { await p.goto(U + "/#/accesso/nuovo"); await p.waitForSelector("form[data-modulo=iscrizione]"); await p.fill("[name=nome]", nome); await p.fill("[name=sopra]", sopra); await p.fill("[name=email]", mail); await p.fill("[name=password]", "prova-1234"); await p.check("[name=eta14]"); await p.check("[name=privacy]"); await p.click("form[data-modulo=iscrizione] button"); await p.waitForTimeout(1500); };
const P = await nuovo("Presidente"); await iscrivi(P, "Manuel Prova", "Dama", "dama@prova.it");
await P.goto(U + "/#/profilo"); await P.waitForSelector("form[data-modulo=presidente]"); await P.fill("[name=codice]", "PROVAPROVA99"); await P.click("form[data-modulo=presidente] button"); await P.waitForTimeout(1500);
const A = await nuovo("Socio"); await iscrivi(A, "Anna Prova", "Anna", "anna@prova.it");
const conf = (await api(A, "dati")).j.conf; ok("chiave pubblica nei dati", /^B[A-Za-z0-9_-]{86}$/.test(conf.push || ""), conf.push?.length);
ok("endpoint estraneo rifiutato", (await api(A, "notifiche/iscrivi", { sub: { ...telefono("x"), endpoint: "https://evil.example/x" } })).s === 400);
ok("chiavi sbagliate rifiutate", (await api(A, "notifiche/iscrivi", { sub: { endpoint: "http://localhost:4399/x", keys: { p256dh: "abc", auth: "def" } } })).s === 400);
const X = await nuovo("Passante"); await X.goto(U); ok("anonimo respinto", (await api(X, "notifiche/iscrivi", { sub: telefono("x") })).s === 401);
ok("socio iscritto", (await api(A, "notifiche/iscrivi", { sub: telefono("anna") })).s === 200);
ok("presidente iscritto", (await api(P, "notifiche/iscrivi", { sub: telefono("dama") })).s === 200);
const pr = await api(A, "notifiche/prova", {}); ok("prova", pr.s === 200 && pr.j.mandate === 1, JSON.stringify(pr.j));
const r0 = await aspetta((x) => x.a === "anna" && x.g === "prova"); ok("prova arrivata, firma VAPID valida, aes128gcm", r0 && r0.firma && r0.enc === "aes128gcm" && r0.aud === "http://localhost:4399", JSON.stringify(r0));
await api(P, "plancia/evento", { titolo: "Passo dello Stelvio", data: "2027-05-16", ora: "09:30", luogo: "Bormio" });
const r1 = await aspetta((x) => x.a === "anna" && x.t.startsWith("Nuova tappa")); ok("nuova tappa al socio", r1 && r1.t === "Nuova tappa: Passo dello Stelvio" && r1.b === "16 maggio alle 09:30 · Bormio" && r1.u === "/#/tappe", JSON.stringify(r1));
ok("chi crea la tappa non la riceve", !arrivate.some((x) => x.a === "dama" && x.t.startsWith("Nuova tappa")));
const ev = (await api(P, "dati")).j.eventi.find((e) => e.titolo === "Passo dello Stelvio");
await api(P, "plancia/evento", { id: ev.id, titolo: "Passo dello Stelvio", data: "2027-05-23", ora: "09:30", luogo: "Bormio" });
const r2 = await aspetta((x) => x.a === "anna" && x.t.startsWith("Cambio data")); ok("cambio data", r2 && r2.b.startsWith("23 maggio"), JSON.stringify(r2));
const n0 = arrivate.length; await api(P, "plancia/evento", { id: ev.id, titolo: "Passo dello Stelvio", data: "2027-05-23", ora: "09:30", luogo: "Bormio", testo: "Portate la giacca" }); await new Promise((r) => setTimeout(r, 800)); ok("modifica senza cambio data: nessuna notifica", arrivate.length === n0);
await api(P, "plancia/avviso", { titolo: "Cena di Natale", testo: "Ci vediamo il 28 alle 20 da Gino." });
const r3 = await aspetta((x) => x.a === "anna" && x.t === "Cena di Natale"); ok("avviso in bacheca", r3 && r3.u === "/#/bacheca", JSON.stringify(r3));
await api(P, "plancia/avviso", { titolo: "Solo soci", testo: "Riunione del consiglio.", soci: true }); await new Promise((r) => setTimeout(r, 800));
ok("avviso solo soci: non arriva a chi non ha tessera", !arrivate.some((x) => x.a === "anna" && x.t === "Solo soci"));
await api(A, "messaggio", { testo: "Ciao Presidente, vengo anche io" });
const r4 = await aspetta((x) => x.a === "dama" && x.t.startsWith("Messaggio da")); ok("messaggio del socio al Presidente", r4 && r4.t === "Messaggio da Anna" && r4.u.startsWith("/#/plancia/messaggi/"), JSON.stringify(r4));
const anna = (await api(A, "dati")).j.io.id; await api(P, "plancia/messaggio", { utente: anna, testo: "Perfetto, ti aspetto!" });
const r5 = await aspetta((x) => x.a === "anna" && x.t === "Messaggio dal Presidente"); ok("risposta del Presidente", r5 && r5.b === "Perfetto, ti aspetto!", JSON.stringify(r5));
// telefono disiscritto (410): il server lo dimentica
ok("telefono perso iscritto", (await api(A, "notifiche/iscrivi", { sub: telefono("perso") })).s === 200);
await api(P, "plancia/avviso", { titolo: "Giro in collina", testo: "Domenica." }); await aspetta((x) => x.a === "perso");
await new Promise((r) => setTimeout(r, 500)); const nP = arrivate.filter((x) => x.a === "perso").length;
await api(P, "plancia/avviso", { titolo: "Secondo giro", testo: "Domenica dopo." }); await aspetta((x) => x.a === "anna" && x.t === "Secondo giro"); await new Promise((r) => setTimeout(r, 500));
ok("dopo il 410 non gli manda più nulla", arrivate.filter((x) => x.a === "perso").length === nP, nP);
// pagina del profilo
await A.goto(U + "/#/profilo"); await A.waitForTimeout(1500); const box = await A.locator("[data-notifiche]").innerText(); ok("sezione notifiche nel profilo", box.includes("Notifiche sul telefono"), box.slice(0, 120));
ok("nessun errore di pagina", !errori.length, JSON.stringify(errori));
console.log(`Riuscite ${bene}, fallite ${male}`); await b.close(); srv.close();
