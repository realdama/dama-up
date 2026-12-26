// la scheda del vecchio indirizzo: si apre senza l'avviso «link strano»? (gli indirizzi veri sono serviti dal server locale)
import { createRequire } from "node:module"; const { chromium } = createRequire(import.meta.url)("playwright");
const b = await chromium.launch(), c = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, serviceWorkers: "block" }), L = "http://127.0.0.1:4521";
await c.route(/https:\/\/(desilog|damalog)\.up\.railway\.app\//, async (r) => { const q = r.request(), u = new URL(q.url()); const x = await fetch(L + u.pathname + u.search, { method: q.method(), headers: { "x-dama": "1" }, body: q.postDataBuffer() || undefined, redirect: "manual" }); const h = Object.fromEntries(x.headers); delete h["content-encoding"]; delete h["content-length"]; await r.fulfill({ status: x.status, headers: h, body: Buffer.from(await x.arrayBuffer()) }); });
const p = await c.newPage(); p.on("pageerror", (e) => console.log("ERRORE", e.message));
await p.goto("https://desilog.up.railway.app/#entra"); await p.waitForTimeout(900);
console.log("scheda visibile", await p.locator("#casa-nuova").isVisible().catch(() => "?")); await p.screenshot({ path: process.argv[2] });
await p.click("#casa-nuova a.b"); await p.waitForTimeout(900); console.log("dopo il tocco:", p.url());
await b.close();
