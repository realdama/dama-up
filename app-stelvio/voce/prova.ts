// Prova di costruzione: ogni voce deve pronunciare una frase senza silenzi o valori impossibili.
import { wav } from "./motore.ts";
import { readFileSync } from "node:fs";
const pac = JSON.parse(readFileSync((Bun.env.VOCE_DIR || "/opt/voce/telefono") + "/pacchetto.json", "utf8"));
const campioni:Record<string,string>={stelvio:"Eccomi. Ho l’agenda sotto mano. Da dove cominciamo?",giulia:"Ciao, sono Giulia. Facciamo il punto sulla giornata?",giovanni:"Buongiorno. Partiamo dagli appuntamenti o dalle cose da fare?",alba:"Eccomi, sono Alba. Prendiamoci un minuto per organizzare la giornata.",leone:"Ci sono. Procediamo con calma, una cosa alla volta.",elena:"Ciao, sono Elena. Vuoi che ti legga i prossimi impegni?"};
if(pac.voci.length!==6)throw Error("Pacchetto vocale incompleto");
for (const v of pac.voci) {
  const t = performance.now(); let n = 0, e = 0, max = 0;
  const prova=await wav(campioni[v.id],v.id,v.volume||1);
  for(let i=44;i<prova.length;i+=2){const y=prova.readInt16LE(i)/32768;n++;e+=y*y;max=Math.max(max,Math.abs(y))}
  await Bun.write("public/prova-"+v.id+".wav",prova);
  const s = n / 24000, rms = Math.sqrt(e / n);
  console.log(v.id, s.toFixed(1) + " s", "rms", rms.toFixed(3), "picco", max.toFixed(2), "tempo", ((performance.now() - t) / 1000).toFixed(1) + " s");
  if (!(s > 1.2 && s < 9 && rms > 0.01 && Number.isFinite(max))) { console.error("Voce non valida:", v.id); process.exit(1); }
}
process.exit(0);
