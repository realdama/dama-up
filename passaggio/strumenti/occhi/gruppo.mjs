// Dama Group: giro di tutte le schermate. gruppo.mjs <larghezza> [scuro] [solo=pagina,pagina]
import fs from "fs"; import { apri, pagina, scrivi, pausa, chiudiTutto, RAD } from "./comune.mjs";
const W = +(process.argv[2] || 390), scuro = process.argv.includes("scuro"), solo = process.argv.find((x) => x.startsWith("solo="))?.slice(5).split(","), U = "http://localhost:4600/", D = `${RAD}foto/gruppo-${W}${scuro ? "-scuro" : ""}/`, ST = RAD + "stati/gruppo.json";
fs.mkdirSync(D, { recursive: true }); const nuovo = !fs.existsSync(ST) || process.argv.includes("daccapo");
const p = await apri({ w: W, h: W < 360 ? 568 : W < 600 ? 844 : 900, scuro, stato: nuovo ? undefined : JSON.parse(fs.readFileSync(ST)) });
if (nuovo) {
  await p.goto(U + "#attiva=PROVA-PROVA-1234"); await pausa(900); let r = await pagina(p, D + "attiva", { max: 2 }); scrivi("attiva", r, p); await p.fill("[name=nome]", "Dama"); await p.fill("[name=pin]", "284613"); await p.fill("[name=pin2]", "284613"); await p.click("form .b.l"); await pausa(1500); await p.context().storageState({ path: ST }); console.log("dopo attivazione:", await p.evaluate(() => [location.hash, document.querySelector("h1")?.textContent]));
} else { await p.goto(U); await pausa(1500); }
const PAG = ["", "app/zampa", "app/work", "avvisi", "segnalazioni", "numeri", "gruppo", "notifiche", "societa", "annuncio", "persone", "link", "marchio", "store", "store/zampa", "sicurezza"];
for (const q of PAG) { const n = (q || "scacchiera").replace("/", "-"); if (solo && !solo.includes(n)) continue; await p.evaluate((q) => { location.hash = q; }, q); await pausa(q === "marchio" ? 1500 : 900); const r = await pagina(p, D + n, { max: 7, alto: W < 600 ? 131 : 72, basso: W < 600 ? 107 : 73 }); scrivi(n, r, p); }
await chiudiTutto(); process.exit(0);
