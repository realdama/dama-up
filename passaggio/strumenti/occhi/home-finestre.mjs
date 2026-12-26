// finestre di Dama Home: home-finestre.mjs <larghezza> <gruppo> [scuro]   gruppi: dispositivi1, dispositivi2, editor, voci, persone
import fs from "fs"; import { apri, pagina, scrivi, pausa, chiudiTutto, RAD } from "./comune.mjs"; const [w = "390", G, sc] = process.argv.slice(2), W = +w, scuro = sc === "scuro";
const D = `${RAD}foto/home-fin-${W}${scuro ? "-scuro" : ""}-${G}/`; fs.rmSync(D, { recursive: true, force: true }); fs.mkdirSync(D, { recursive: true });
const p = await apri({ w: W, h: W < 360 ? 568 : W < 600 ? 844 : 900, scuro, stato: JSON.parse(fs.readFileSync(RAD + "stati/home.json")) }); p.on("dialog", (d) => d.dismiss().catch(() => {}));
await p.goto("http://localhost:4504/"); await pausa(1800); p.err.length = 0; const vai = async (v) => { await p.evaluate((v) => { location.hash = v; }, v); await pausa(450); };
const lunga = async (n) => { await pausa(420); const r = await pagina(p, D + n, { max: 5, scorri: ".f-corpo", alto: 70 }); scrivi("home " + n, r, p); };
const chiudi = async () => { await p.evaluate(() => document.querySelector("#foglio [data-a=chiudi]")?.click()); await pausa(200); };
const tocca = async (s, n = 0) => { await p.evaluate(([s, n]) => document.querySelectorAll(s)[n].click(), [s, n]); };
const disp = async (da, a) => { await vai("dispositivi"); const nomi = await p.evaluate(() => [...document.querySelectorAll(".pia .apri")].map((b) => b.getAttribute("aria-label").split(",")[0])); for (let i = da; i < Math.min(a, nomi.length); i++) { await tocca(".pia .apri", i); await p.evaluate(() => document.querySelectorAll("#foglio details").forEach((d) => { d.open = true; })); await lunga("disp-" + String(i).padStart(2, "0") + "-" + nomi[i].replace(/\W+/g, "_")); await chiudi(); } };
const F = {
  dispositivi1: () => disp(0, 6), dispositivi2: () => disp(6, 14),
  async editor() { await vai("scene"); await tocca("[data-a=nuova-scena]"); await p.evaluate(() => document.querySelector("[data-a=piu-azione]").click()); await lunga("scena"); await chiudi(); await vai("automazioni"); for (const k of ["tramonto", "porta", "caldo"]) { await tocca(`[data-a=idea][data-k=${k}]`); await p.evaluate(() => document.querySelectorAll("#foglio details").forEach((d) => { d.open = true; })); await lunga("regola-" + k); await chiudi(); } },
  async voci() { for (const k of ["nota", "ricordo", "faccenda", "scadenza", "contatto", "bacheca"]) { await vai("gestione/" + k); await tocca(`[data-a=nuova-voce]`); await lunga("voce-" + k); await chiudi(); } await vai("gestione/spesa"); await tocca("[data-a=voce]"); await lunga("voce-spesa"); await chiudi(); },
  async persone() { await vai("famiglia"); await tocca("[data-a=persona]", 1); await lunga("persona"); await chiudi(); await tocca("[data-a=invita-chi]"); await lunga("invita"); await chiudi(); await vai("impostazioni"); await tocca("[data-a=cambia-password]"); await lunga("password"); await chiudi(); await vai("messaggi/tutti"); await pausa(500); await tocca("[data-a=messaggio-mio]").catch(() => {}); await lunga("messaggio"); },
};
try { await F[G](); } catch (e) { console.log("ERRORE giro", e.message.slice(0, 300)); await p.screenshot({ path: D + "errore.png" }); }
await chiudiTutto(); process.exit(0);
