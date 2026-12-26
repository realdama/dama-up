// svg2png.mjs <file.svg> <uscita.png> <larghezza> [sfondo]
import fs from "fs"; import { browser, chiudiTutto } from "./comune.mjs"; const [f, o, w, bg] = process.argv.slice(2), s = fs.readFileSync(f, "utf8"), vb = /viewBox="([^"]+)"/.exec(s)[1].split(/[ ,]+/).map(Number), W = +w, H = Math.round(W * vb[3] / vb[2]);
const c = await (await browser()).newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1 }), p = await c.newPage(); await p.setContent(`<style>*{margin:0}body{background:${bg || "transparent"}}svg{width:${W}px;height:${H}px;display:block}</style>` + s.replace(/<\?xml[^>]*>/, "")); await p.waitForTimeout(150);
await p.screenshot({ path: o, omitBackground: !bg }); await chiudiTutto(); process.exit(0);
