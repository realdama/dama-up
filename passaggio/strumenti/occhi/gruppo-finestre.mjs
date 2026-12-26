// Dama Group: tutte le finestre. gruppo-finestre.mjs <larghezza> [scuro] [parte=1|2]
import fs from "fs"; import { apri, pagina, esamina, scrivi, pausa, chiudiTutto, RAD } from "./comune.mjs";
const W = +(process.argv[2] || 390), scuro = process.argv.includes("scuro"), parte = process.argv.find((x) => x.startsWith("parte="))?.slice(6) || "", U = "http://localhost:4600/", D = `${RAD}foto/gruppo-fin-${W}${scuro ? "-scuro" : ""}${parte}/`;
fs.rmSync(D, { recursive: true, force: true }); fs.mkdirSync(D, { recursive: true });
const p = await apri({ w: W, h: W < 360 ? 568 : W < 380 ? 667 : W < 600 ? 844 : 900, scuro, sopra: W < 380 ? 20 : undefined, sotto: W < 380 ? 0 : undefined, stato: JSON.parse(fs.readFileSync(RAD + "stati/gruppo.json")), permessi: ["clipboard-read", "clipboard-write"] });
await p.goto(U); await pausa(1300); const vai = async (v) => { await p.evaluate((v) => { location.hash = v; }, v); await pausa(500); };
const chiudi = async () => { await p.evaluate(() => { document.querySelector("#foglio[open] [data-via]")?.click(); for (const d of document.querySelectorAll("*")) d.shadowRoot?.querySelector("dialog[open]")?.close(); }); await pausa(250); };
const foto = async (n, ombra = false) => { await pausa(420); const aperta = await p.evaluate(() => { if (document.querySelector("#foglio[open]")) return "foglio"; for (const d of document.querySelectorAll("*")) if (d.shadowRoot?.querySelector("dialog[open]")) return "ombra"; return ""; }); if (!aperta) { console.log("## " + n + ": NESSUNA FINESTRA"); await p.screenshot({ path: D + n + "-VUOTA.png" }); return; }
  let y = 0; for (let i = 0; i < 5; i++) { const [v, c, s] = await p.evaluate((y) => { const e = document.querySelector("#foglio[open] > div") || [...document.querySelectorAll("*")].map((d) => d.shadowRoot?.querySelector("dialog[open] main, dialog[open] .corpo")).find(Boolean); if (!e) return [0, 1, 1]; e.scrollTop = y; return [e.scrollTop, e.clientHeight, e.scrollHeight]; }, y); await pausa(120); scrivi(`${n} ${i}`, { n: 1, prob: (await esamina(p, D + n + "-" + i)).map((q) => [...q, i]) }, p); if (v + c >= s - 3) break; y = v + c - 60; } };
const tocca = async (sel) => { const r = await p.evaluate((sel) => { const e = document.querySelector(sel); if (!e) return false; e.click(); return true; }, sel); if (!r) console.log("NON TROVO", sel); await pausa(300); };
const G = {
  async 1() {
    await tocca("[data-foglio=tutte]"); await foto("tutte"); await chiudi(); await vai("app/zampa"); await tocca("[data-foglio=qr]"); await foto("qr"); await chiudi(); await tocca("[data-comando=riavvia]"); await foto("riavvia"); await chiudi(); await tocca("[data-foglio=scudo]"); await foto("scudo"); await chiudi();
    await vai("persone"); await tocca("[data-foglio=invita]"); await foto("invita"); await p.fill("#foglio [name=nome]", "Lucia"); await tocca("#foglio form button:not([type])"); await pausa(500); await foto("invito-pronto"); await chiudi(); await vai("gruppo"); await tocca("[data-foglio=aggiungi]"); await foto("aggiungi"); await chiudi();
    await vai("segnalazioni"); await pausa(500); await tocca("[data-rispondi]"); await foto("rispondi"); await chiudi();
  },
  async 2() {
    await vai("gruppo"); for (const v of ["proprieta", "privacy", "condizioni", "segnala", "mie", "elimina"]) { await p.evaluate((v) => window.Gruppo.apri(v), v); await pausa(v === "privacy" || v === "condizioni" ? 500 : 100); await foto("g-" + v); await chiudi(); }
    await tocca("[data-insieme=profilo]"); await foto("profilo"); await chiudi(); await p.evaluate(() => [...document.querySelectorAll(".riga")].find((x) => /Colori/.test(x.textContent))?.click()); await foto("colori"); await chiudi();
  },
};
for (const k of parte ? [parte] : ["1", "2"]) try { await G[k](); } catch (e) { console.log("ERRORE", e.message.slice(0, 300)); await p.screenshot({ path: D + "errore.png" }); }
await chiudiTutto(); process.exit(0);
