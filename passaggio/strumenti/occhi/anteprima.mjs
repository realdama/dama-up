// tre schermate per app, nitide, per l'utente: anteprima.mjs <app>
import fs from "fs"; import { apri, pausa, chiudiTutto, RAD } from "./comune.mjs"; const app = process.argv[2], st = (n) => JSON.parse(fs.readFileSync(`${RAD}stati/${n}.json`));
const A = { alfa: ["http://localhost:4502/", null, ["", "tessera", "garage"], "/"], home: ["http://localhost:4504/", "home", ["casa", "gestione", "dispositivi"], ""], work: ["http://localhost:4505/", null, ["oggi", "chat", "gruppo"], ""], stelvio: ["http://localhost:4503/", "stelvio", ["oggi", "impostazioni", "centrale"], ""] }[app];
const p = await apri({ w: 390, h: 844, stato: A[1] ? st(A[1]) : undefined }), D = RAD + "foto/anteprima/"; fs.mkdirSync(D, { recursive: true });
if (app === "work") { await p.goto(A[0]); await p.waitForSelector(".tasti"); for (const d of "123456") { await p.locator(".tasti button", { hasText: new RegExp("^" + d + "$") }).first().click(); await pausa(50); } await p.waitForSelector("#vista"); }
if (app === "alfa") await p.request.post(A[0] + "api/accesso", { data: { email: "dama@prova.it", password: "prova-1234" } });
await p.goto(A[0]); await pausa(3800); const via = () => p.evaluate(() => document.querySelector("#sheet.on [data-act=close]")?.click()); if (app === "stelvio") { await pausa(800); await via(); await pausa(500); }
for (const [i, v] of A[2].entries()) { await p.evaluate((v) => { location.hash = v; }, A[3] + v); await pausa(1300); if (app === "stelvio") { await via(); await pausa(400); if (v === "impostazioni") { await p.evaluate(() => { const e = document.querySelector(".st-mix"); scrollTo({ top: e.getBoundingClientRect().top + scrollY - 330, behavior: "instant" }); }); await pausa(400); } } await p.screenshot({ path: `${D}${app}-${i}.png` }); }
await chiudiTutto(); process.exit(0);
