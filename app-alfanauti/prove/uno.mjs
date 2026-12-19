// foto rapide: node uno.mjs <larghezza> <altezza> <rotta> <file> [attesa ms] [scorri px]
import { createRequire } from "node:module"; const { chromium } = createRequire("/opt/npm-tools/node_modules/")("playwright");
const [w, h, rotta, file, ms = 5000, y = 0, pieno = ""] = process.argv.slice(2);
const b = await chromium.launch({ executablePath: "/usr/bin/google-chrome", args: ["--no-sandbox"] });
const c = await b.newContext({ viewport: { width: +w, height: +h }, deviceScaleFactor: +w < 600 ? 2 : 1, isMobile: +w < 600, hasTouch: +w < 600, locale: "it-IT", timezoneId: "Europe/Rome" });
const p = await c.newPage(); p.on("console", (m) => ["error", "warning"].includes(m.type()) && console.log("CONSOLE", m.type(), m.text())); p.on("pageerror", (e) => console.log("ERRORE", e.message, (e.stack || "").split("\n")[1]));
p.on("requestfailed", (r) => console.log("FALLITA", r.url(), r.failure()?.errorText)); p.on("response", (r) => r.status() >= 400 && console.log("HTTP", r.status(), r.url()));
await p.goto("http://localhost:4310" + rotta); await p.waitForTimeout(+ms); if (+y) { await p.evaluate((y) => scrollTo(0, y), +y); await p.waitForTimeout(1500); }
console.log("largo", await p.evaluate(() => [document.documentElement.scrollWidth, innerWidth, document.documentElement.scrollHeight].join(" ")));
await p.screenshot({ path: file, fullPage: !!pieno }); await b.close();
