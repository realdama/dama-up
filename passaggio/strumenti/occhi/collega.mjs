// pagina del link tessera di Alfanauti nei quattro casi: fuori, fuori con codice, presidente, socio
import fs from "fs"; import { apri, pausa, chiudiTutto, esamina, browser, RAD } from "./comune.mjs"; await browser();
const D = RAD + "foto/collega/"; fs.rmSync(D, { recursive: true, force: true }); fs.mkdirSync(D, { recursive: true });
const via = [["1-fuori", null, "#/collega"], ["2-fuori-codice", null, "#/collega/ABCD-EFGH"], ["3-presidente", "dama@prova.it", "#/collega/ABCD-EFGH"], ["4-socio", "luca@prova.it", "#/collega/ABCD-EFGH"]];
await Promise.all(via.map(async ([n, email, h]) => { const p = await apri({ w: 390, h: 844 }); if (email) { const r = await p.request.post("http://localhost:4502/api/accesso", { data: { email, password: "prova-1234" } }); if (r.status() !== 200) console.log(n, "accesso", r.status()); } await p.goto("http://localhost:4502/" + h); await pausa(3300); const r = await esamina(p, D + n, { foto: true }); console.log(n, r.filter((q) => !/ritaglio|tasto piccolo/.test(q[0])).map((q) => q.slice(0, 3).join(" ")).join(" | ").slice(0, 300), p.err.join(" ").slice(0, 200)); }));
await chiudiTutto(); process.exit(0);
