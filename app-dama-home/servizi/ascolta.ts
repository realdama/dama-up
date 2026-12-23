// Voce: trasforma in testo quello che si dice al telefono. Gira qui, con whisper.cpp: nessun costo e niente audio conservato.
import { existsSync } from "node:fs";
import { mkdtemp, rm } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { env, Errore } from "./base";
const BIN = env.WHISPER || "/usr/local/bin/whisper-cli", MOD = env.WHISPER_MODELLO || "/opt/whisper/ggml-small-q5_1.bin";
const c_e = existsSync(BIN) && existsSync(MOD); export const orecchio = () => c_e;
const FRASI = "Accendi la luce del salotto. Spegni tutto. Metti il termo a 20 gradi. Alza le tapparelle. Aggiungi latte alla spesa. Apri Netflix sulla Fire TV. Che temperatura c'è in camera?";
let fila: Promise<any> = Promise.resolve();
export function ascolta(b: Uint8Array) { const p = fila.then(() => fai(b)); fila = p.catch(() => {}); return p; }
async function gira(cmd: string[], ms: number) { const x = Bun.spawn(cmd, { stdout: "pipe", stderr: "ignore" }); const t = setTimeout(() => x.kill(), ms); const o = await new Response(x.stdout).text(); clearTimeout(t); return { ok: (await x.exited) === 0, o }; }
async function fai(b: Uint8Array): Promise<string> {
  if (!orecchio()) throw new Errore("La voce non è disponibile in questo momento: scrivi pure.", 503); if (b.length < 1200) throw new Errore("Non ho sentito niente: tieni premuto e parla.");
  const d = await mkdtemp(join(tmpdir(), "dh-voce-"));
  try {
    await Bun.write(join(d, "a"), b); const w = join(d, "a.wav");
    if (!(await gira(["ffmpeg", "-v", "error", "-y", "-t", "30", "-i", join(d, "a"), "-ar", "16000", "-ac", "1", "-af", "highpass=f=80,dynaudnorm", w], 20_000)).ok) throw new Errore("Non riesco a leggere l'audio: riprova.");
    const sec = Bun.file(w).size / 32000, r = await gira([BIN, "-m", MOD, "-f", w, "-l", "it", "-t", String(Math.min(8, navigator.hardwareConcurrency || 4)), "-np", "-nt", "-sns", "--prompt", FRASI, ...(sec <= 14 ? ["-ac", "768"] : [])], 60_000);
    const t = r.o.replace(/\[[^\]]*\]|\([^)]*\)/g, "").replace(/\s+/g, " ").trim();
    if (!r.ok || !t || /sottotitoli|amara\.org/i.test(t)) throw new Errore("Non ho capito: riprova parlando più vicino al telefono."); return t.slice(0, 500);
  } finally { await rm(d, { recursive: true, force: true }); }
}
