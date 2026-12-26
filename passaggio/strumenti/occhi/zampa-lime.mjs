// ingresso (profili, PIN, invito) e Oggi di Dama Zampa a piu' misure: node zampa-lime.mjs <cartella>
import fs from "fs"; import { createRequire } from "module"; const { chromium } = createRequire("/opt/node22/lib/node_modules/")("playwright");
const D = process.argv[2] || "foto/zampa-lime/"; fs.mkdirSync(D, { recursive: true });
const st = JSON.parse(fs.readFileSync("stati/zampa.json")); const b = await chromium.launch(); const U = "http://localhost:4501/";
const misure = [["390", 390, 844, 62, 34, "dark"], ["320", 320, 568, 20, 0, "light"], ["1280", 1280, 800, 0, 0, "dark"]];
await Promise.all(misure.map(async ([n, w, h, su, giu, s]) => {
  const err = [];
  const c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1.5, colorScheme: s, isMobile: w < 900, hasTouch: w < 900, serviceWorkers: "block" }), p = await c.newPage(); p.on("pageerror", (e) => err.push(e.message)); p.on("console", (m) => m.type() === "error" && err.push(m.text()));
  const cdp = await c.newCDPSession(p); if (su) await cdp.send("Emulation.setSafeAreaInsetsOverride", { insets: { top: su, bottom: giu } }).catch(() => {});
  await p.goto(U); await p.waitForSelector(".pcard"); await p.waitForTimeout(700); await p.screenshot({ path: `${D}${n}-1-profili.png` });
  const alto = await p.evaluate(() => { const l = document.querySelector("#login"); return [l.scrollHeight, l.clientHeight, l.scrollWidth, l.clientWidth]; });
  await p.click(".pcard"); await p.waitForTimeout(350); await p.click("[data-pk='1']"); await p.click("[data-pk='1']"); await p.waitForTimeout(150); await p.screenshot({ path: `${D}${n}-2-pin.png` });
  const alto2 = await p.evaluate(() => { const l = document.querySelector("#login"); return [l.scrollHeight, l.clientHeight, l.scrollWidth, l.clientWidth]; });
  await p.click("[data-lback]"); await p.waitForTimeout(150); await p.click("[data-linvito]"); await p.waitForTimeout(250); await p.screenshot({ path: `${D}${n}-3-invito.png` });
  await c.close();
  const c2 = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1.5, colorScheme: s, isMobile: w < 900, hasTouch: w < 900, serviceWorkers: "block", storageState: st }), q = await c2.newPage(); q.on("pageerror", (e) => err.push(e.message));
  const cdp2 = await c2.newCDPSession(q); if (su) await cdp2.send("Emulation.setSafeAreaInsetsOverride", { insets: { top: su, bottom: giu } }).catch(() => {});
  await q.goto(U + "#oggi"); await q.waitForSelector(".hero"); await q.waitForTimeout(1300); await q.screenshot({ path: `${D}${n}-4-oggi.png` });
  await q.evaluate(() => { location.hash = "addestramento"; }); await q.waitForTimeout(800); await q.screenshot({ path: `${D}${n}-5-addestramento.png` });
  console.log(n, "profili", alto.join("/"), "pin", alto2.join("/"), "errori", err); await c2.close();
}));
await b.close();
