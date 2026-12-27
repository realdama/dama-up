/* Scrive dati/pesci.json e dati/fresco.json partendo dall'enciclopedia di Dama Sea Trade.
   Uso: node strumenti/pesci.mjs <cartella public/js di app-dama-sea-trade>
   I prezzi restano nell'app: qui non si copiano. */
import { writeFileSync, existsSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const da = resolve(process.argv[2] || "../app-dama-sea-trade/public/js"), qui = new URL("..", import.meta.url).pathname;
const { PESCI, SEZ } = await import(pathToFileURL(join(da, "catalogo.js")));
const { SCHEDE, QUALITA } = await import(pathToFileURL(join(da, "schede.js")));

const pesci = PESCI.map((p) => {
  const s = SCHEDE[p.k]; if (!s) throw new Error("Senza scheda: " + p.k);
  const foto = p.foti.map((f) => { if (!existsSync(join(qui, "public", f.f))) throw new Error("Manca la foto " + f.f); return { f: f.f, chi: f.chi || "", lic: f.lic, oss: f.oss || 0, w: f.w, a: f.a }; });
  if (p.foto && !existsSync(join(qui, "public", p.foto))) throw new Error("Manca la carta " + p.foto);
  return { k: p.k, nome: p.nome, altri: p.altri || "", latino: p.latino, fao: p.fao || "", gruppo: p.gruppo, sez: p.sez, carta: p.foto || "", foto, r: s.r, x: s.x || [], q: s.q, t: s.t, z: s.z, c: s.c, u: s.u || "", n: s.n || "", s: s.s };
});
writeFileSync(join(qui, "dati/pesci.json"), JSON.stringify({ sez: SEZ, pesci }));
writeFileSync(join(qui, "dati/fresco.json"), JSON.stringify(QUALITA));
console.log(pesci.length, "pesci,", pesci.reduce((n, p) => n + p.foto.length, 0), "foto,", QUALITA.length, "controlli di freschezza");
