// zampa-lime2.mjs: menu Altro, finestra Colori, foglio Installa, avviso, spento
import fs from "fs"; import { apri, pausa, chiudiTutto, RAD } from "./comune.mjs"; const st = JSON.parse(fs.readFileSync(RAD + "stati/zampa.json")), D = RAD + "foto/zampa-lime/", U = "http://localhost:4501/";
await Promise.all([[390, 844, true], [320, 568, false], [1280, 800, true]].map(async ([w, h, scuro]) => { const p = await apri({ w, h, stato: st, scuro, ...(w === 320 ? { sopra: 20, sotto: 0 } : {}) }); const foto = (n) => p.screenshot({ path: `${D}${w}-b${n}.png` });
  await p.goto(U + "#oggi"); await pausa(1600); if (w < 900) { await p.evaluate(() => document.querySelector(".mob [data-a=more],.mob a:last-child")?.click()); await pausa(500); await foto("1-altro"); await p.keyboard.press("Escape"); await p.evaluate(() => document.querySelector("#more")?.classList.remove("open")); }
  await p.evaluate(() => Colori.apri()); await pausa(700); await foto("2-colori"); await p.keyboard.press("Escape"); await pausa(300);
  await p.evaluate(() => Installa.apri()); await pausa(900); await foto("3-installa"); await p.evaluate(() => Installa.chiudi?.()); await p.keyboard.press("Escape"); await pausa(400);
  await p.goto(U + "#impostazioni"); await pausa(900); await foto("4-personalizza"); console.log(w, JSON.stringify(p.err)); })); await chiudiTutto(); process.exit(0);
