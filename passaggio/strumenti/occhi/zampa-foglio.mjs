// i due fogli dei prezzi alla grandezza vera
import fs from "fs"; import { apri, pausa, chiudiTutto, RAD } from "./comune.mjs"; const st = JSON.parse(fs.readFileSync(RAD + "stati/zampa.json"));
const p = await apri({ w: 390, h: 844, stato: st }); await p.goto("http://localhost:4501/#listino"); await pausa(1800);
for (const v of ["cura", "lezioni"]) { await p.evaluate((v) => document.querySelector(`.tabs [data-v="${v}"]`)?.click(), v); await pausa(1500); const u = await p.evaluate(() => { const c = document.querySelector("#main canvas"); return c ? c.toDataURL("image/png") : [...document.querySelectorAll("#main img")].map((i) => i.src.slice(0, 60)).join(" "); }); if (u.startsWith("data:")) fs.writeFileSync(RAD + `foto/zampa-lime/foglio-${v}.png`, Buffer.from(u.split(",")[1], "base64")); else console.log(v, u); }
console.log(p.err); await chiudiTutto(); process.exit(0);
