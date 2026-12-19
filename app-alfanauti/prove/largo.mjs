// trova gli elementi che escono dallo schermo
import { createRequire } from "node:module"; const { chromium } = createRequire("/opt/npm-tools/node_modules/")("playwright");
const b = await chromium.launch({ executablePath: "/usr/bin/google-chrome", args: ["--no-sandbox"] });
const c = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, locale: "it-IT" }); const p = await c.newPage();
for (const r of process.argv.slice(2)) { await p.goto("about:blank"); await p.goto("http://localhost:4310/" + r); await p.waitForTimeout(1500);
  console.log(r, await p.evaluate(() => { const L = innerWidth, o = []; for (const e of document.querySelectorAll("body *")) { const q = e.getBoundingClientRect(); if (q.right > L + 1 && q.width > 0) { let x = e, ok = false; while ((x = x.parentElement)) { const s = getComputedStyle(x); if (/(auto|scroll|hidden|clip)/.test(s.overflowX)) { ok = x !== document.body; if (ok) break; } } if (!ok) o.push(`${e.tagName}.${e.className?.baseVal ?? e.className} ${Math.round(q.left)}-${Math.round(q.right)}`); } } return [document.documentElement.scrollWidth, ...o.slice(0, 8)].join("\n  "); })); }
await b.close();
