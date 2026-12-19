// fotografa una lista di pagine per intero, a pezzi affiancati: node pagine.mjs <file.png> <larghezza> rotta rotta …
import { createRequire } from "node:module"; const { chromium } = createRequire("/opt/npm-tools/node_modules/")("playwright"); import { writeFileSync, existsSync, readFileSync } from "node:fs";
const [file, w, ...R] = process.argv.slice(2), tel = +w < 600;
const b = await chromium.launch({ executablePath: "/usr/bin/google-chrome", args: ["--no-sandbox"] });
const c = await b.newContext({ viewport: { width: +w, height: tel ? 844 : 900 }, deviceScaleFactor: 1, isMobile: tel, hasTouch: tel, locale: "it-IT", timezoneId: "Europe/Rome", ...(existsSync("/tmp/alfa-stato.json") && process.env.UTENTE ? { storageState: JSON.parse(readFileSync("/tmp/alfa-stato.json"))[process.env.UTENTE] } : {}) });
const p = await c.newPage(); p.on("pageerror", (e) => console.log("ERRORE", e.message, (e.stack || "").split("\n").slice(1, 3).join(" "))); p.on("console", (m) => m.type() === "error" && console.log("CONSOLE", m.text()));
const img = []; for (const r of R) { await p.goto("about:blank"); await p.goto("http://localhost:4310/" + r); await p.waitForTimeout(r === "#/" ? 5200 : 1300); const h = await p.evaluate(() => document.documentElement.scrollHeight);
  await p.evaluate(async () => { for (let y = 0; y < document.documentElement.scrollHeight; y += 600) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 60)); } scrollTo(0, 0); }); await p.waitForTimeout(250);
  const f = `/tmp/pz-${img.length}.png`; await p.screenshot({ path: f, fullPage: true }); img.push([f, h, r]); console.log(r, h); }
await b.close(); writeFileSync("/tmp/pz.json", JSON.stringify({ file, w: +w, img }));
