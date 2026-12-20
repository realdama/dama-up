// Prova di costruzione: ogni voce deve pronunciare una frase senza silenzi o valori impossibili.
import { flusso } from "./motore.ts";
import { readFileSync } from "node:fs";
const pac = JSON.parse(readFileSync((Bun.env.VOCE_DIR || "/opt/voce/telefono") + "/pacchetto.json", "utf8"));
for (const v of pac.voci) {
  const t = performance.now(); let n = 0, e = 0, max = 0;
  for await (const x of flusso("Eccomi. Sono pronto, da dove cominciamo?", v.id)) { n += x.length; for (const y of x) { e += y * y; max = Math.max(max, Math.abs(y)); } }
  const s = n / 24000, rms = Math.sqrt(e / n);
  console.log(v.id, s.toFixed(1) + " s", "rms", rms.toFixed(3), "picco", max.toFixed(2), "tempo", ((performance.now() - t) / 1000).toFixed(1) + " s");
  if (!(s > 1.2 && s < 9 && rms > 0.01 && Number.isFinite(max))) { console.error("Voce non valida:", v.id); process.exit(1); }
}
process.exit(0);
