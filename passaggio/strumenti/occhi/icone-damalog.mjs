// icone dell'app DamaLog: stesso taglio di prima, logo nuovo
import fs from "fs"; import { browser, chiudiTutto } from "./comune.mjs";
const L = "/tmp/claude-0/s/866451060960/scratchpad/nuovi-loghi/damalog/", D = "/tmp/claude-0/s/866451060960/scratchpad/app/log/app-desilog/public/img/";
const svg = fs.readFileSync(L + "marchio.svg", "utf8").replace(/<\?xml[^>]*>/, ""), vb = /viewBox="([^"]+)"/.exec(svg)[1].split(/[ ,]+/).map(Number);
const cerchio = [...svg.matchAll(/<circle[^>]*\br="([\d.]+)"/g)].map((m) => +m[1]); const R = Math.max(...cerchio.filter((r) => r <= vb[2] / 2)); console.log("viewBox", vb, "raggio", R);
const b = await browser();
async function fai(nome, lato, diam, fondo) {
  const c = await b.newContext({ viewport: { width: lato, height: lato }, deviceScaleFactor: 1 }), p = await c.newPage(), w = diam * vb[2] / (2 * R);
  await p.setContent(`<style>*{margin:0}body{width:${lato}px;height:${lato}px;overflow:hidden;background:${fondo ? "radial-gradient(circle at 50% 42%, #11150e 0%, #090b08 45%, #000 78%)" : "transparent"}}svg{position:absolute;left:${(lato - w) / 2}px;top:${(lato - w * vb[3] / vb[2]) / 2}px;width:${w}px;height:${w * vb[3] / vb[2]}px}</style>` + svg); await p.waitForTimeout(200);
  await p.screenshot({ path: D + nome, omitBackground: !fondo }); await c.close();
}
for (const s of [1024, 512, 192]) await fai(`icona-${s}.png`, s, s * 928 / 1024, true);
await fai("icona-maschera-512.png", 512, 364, true); await fai("apple-touch-icon.png", 180, 160, true); await fai("favicon.png", 64, 63, false);
fs.copyFileSync(L + "marchio.svg", D + "marchio.svg"); fs.copyFileSync(L + "logo.svg", D + "logo.svg"); await chiudiTutto(); process.exit(0);
