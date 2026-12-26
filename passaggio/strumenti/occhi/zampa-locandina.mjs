import fs from "fs"; import { apri, pausa, RAD } from "./comune.mjs"; const D = RAD + "foto/zampa-lime/";
for (const [W, H, t] of [[320, 568, "light"], [390, 844, "dark"], [1280, 800, "light"]]) {
  const p = await apri({ w: W, h: H, stato: JSON.parse(fs.readFileSync(RAD + "stati/zampa.json")) }); await p.emulateMedia({ colorScheme: t }); await p.goto("http://localhost:4501/#listino"); await pausa(1800);
  await p.evaluate(() => document.querySelector('[data-v="cura"]')?.click()); await pausa(900);
  const l = p.locator(".locandina"); await l.scrollIntoViewIfNeeded(); await pausa(700);
  console.log(W, JSON.stringify(await p.evaluate(() => { const q = document.querySelector(".locandina"), r = q.getBoundingClientRect(), a = q.querySelector("a").getBoundingClientRect(); return { larghezza: r.width | 0, fuori: document.documentElement.scrollWidth - innerWidth, testo: q.innerText.replace(/\n+/g, " / "), pulsante: [a.width | 0, a.height | 0], img: q.querySelector("img").naturalWidth, errori: [] }; })), p.err);
  await p.screenshot({ path: `${D}loc-${W}.png` });
}
process.exit(0);
