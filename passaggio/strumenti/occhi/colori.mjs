// colori.mjs <app> <uscita.png> <pagina,pagina[@scroll]> : stesse pagine con sfondi diversi, una riga per variante (lette da varianti-<app>.json)
import fs from "fs"; import { apri, pausa, chiudiTutto, browser, RAD } from "./comune.mjs";
const [app, uscita, pag] = process.argv.slice(2), U = { home: "http://localhost:4504/", work: "http://localhost:4505/", stelvio: "http://localhost:4503/" }[app];
const V = JSON.parse(fs.readFileSync(`varianti-${app}.json`)), P = pag.split(","), foto = [];
const una = async (v) => { const p = await apri({ stato: app === "work" ? undefined : JSON.parse(fs.readFileSync(`${RAD}stati/${app}.json`)), scuro: !!v.scuro });
  await p.goto(U); if (app === "work") { await p.waitForSelector(".tasti"); for (const d of "123456") { await p.locator(".tasti button", { hasText: new RegExp("^" + d + "$") }).first().click(); await pausa(50); } await p.waitForSelector("#vista"); }
  await pausa(1800); await p.addStyleTag({ content: v.css }); const r = [];
  for (const x of P) { const [h, y = 0] = x.split("@"); await p.evaluate((h) => { location.hash = h; }, h); await pausa(700); await p.evaluate((y) => scrollTo(0, y), +y); await pausa(200); r.push((await p.screenshot()).toString("base64")); }
  await p.context().close(); return { nome: v.nome, r }; };
const R = await Promise.all(V.map(una)); const b = await browser(), q = await (await b.newContext({ viewport: { width: P.length * 300 + 20, height: 500 }, deviceScaleFactor: 1 })).newPage();
await q.setContent(`<body style="margin:8px;background:#777;font:700 15px sans-serif;color:#fff">` + R.map((v) => `<div style="margin:4px 0 2px">${v.nome}</div><div style="display:flex;gap:8px">${v.r.map((f) => `<img src="data:image/png;base64,${f}" style="width:290px">`).join("")}</div>`).join("")); await pausa(300);
await q.screenshot({ path: uscita, fullPage: true }); await chiudiTutto(); console.log("fatto", uscita);
