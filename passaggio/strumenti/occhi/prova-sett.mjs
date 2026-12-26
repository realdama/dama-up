import fs from "fs"; import { apri, pausa, chiudiTutto, RAD } from "./comune.mjs";
const p = await apri({ w: 390, h: 844, stato: JSON.parse(fs.readFileSync(RAD + "stati/zampa.json")) }); await p.goto("http://localhost:4501/#agenda"); await pausa(2000); await p.click('[data-a=vista][data-v=settimana]'); await pausa(400);
console.log(await p.evaluate(() => { const c = document.querySelector(".calbox"), s = getComputedStyle(c); return { ox: s.overflowX, sw: c.scrollWidth, cw: c.clientWidth }; })); await chiudiTutto();
