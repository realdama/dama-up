// Voce di Stelvio sul server: lo stesso motore e le stesse voci del telefono (Pocket TTS italiano, Kyutai, CC-BY-4.0).
// Si accende alla prima richiesta e si spegne da solo dopo dieci minuti di riposo, così non occupa memoria per niente.
import { PhononTTS } from "phonon-tts";
import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const DIR = Bun.env.VOCE_DIR || "/opt/voce/telefono", RIPOSO = 10 * 60_000;
export const vocePronta = existsSync(join(DIR, "modello.gguf"));
let motore: Promise<any> | null = null, voci = new Set<string>(), timer: any = 0, attive = 0;

const url = (f: string) => pathToFileURL(join(DIR, f)).href;
function accendi() {
  clearTimeout(timer);
  return (motore ||= PhononTTS.load({
    lang: "it", quant: "q8", cache: false, device: "cpu", threads: 1,
    model: { weights: { q8: url("modello.gguf") }, tokenizer: url("tokenizer.json"), config: url("config.json"), voices: {} },
  } as any).catch((e: any) => { motore = null; throw e; }));
}
function riposa() { clearTimeout(timer); timer = setTimeout(async () => { if (attive) return riposa(); const m = motore; motore = null; voci = new Set(); try { (await m)?.dispose(); } catch {} }, RIPOSO); }

// lo stato della voce è in mezza precisione: il motore lo vuole a 32 bit
function stato(id: string) {
  const b = readFileSync(join(DIR, `voce-${id}.bin`)), n = Number(b.readBigUInt64LE(0)), h = JSON.parse(b.subarray(8, 8 + n).toString()), nuovo: any = {};
  let pos = 0; for (const k in h) { const l = (h[k].data_offsets[1] - h[k].data_offsets[0]) * 2; nuovo[k] = { dtype: "F32", shape: h[k].shape, data_offsets: [pos, pos + l] }; pos += l; }
  let s = JSON.stringify(nuovo); s += " ".repeat((8 - (s.length % 8)) % 8);
  const out = Buffer.alloc(8 + s.length + pos); out.writeBigUInt64LE(BigInt(s.length), 0); out.write(s, 8);
  const f = new Float32Array(out.buffer, out.byteOffset + 8 + s.length, pos / 4);
  for (let i = 0, o = 8 + n; i < f.length; i++, o += 2) { const x = b.readUInt16LE(o), e = (x >> 10) & 31, m = x & 1023; f[i] = (x & 32768 ? -1 : 1) * (e ? (1 + m / 1024) * 2 ** (e - 15) : m * 2 ** -24); }
  return new Uint8Array(out.buffer, out.byteOffset, out.byteLength);
}

/** Campioni a 24 kHz, un pezzo da 80 ms alla volta. Chi smette di ascoltare ferma anche il calcolo. */
export async function* flusso(testo: string, voce: string, signal?: AbortSignal): AsyncGenerator<Float32Array> {
  attive++;
  try {
    const m = await accendi();
    if (!voci.has(voce)) { await m.addVoice(voce, stato(voce)); voci.add(voce); }
    const s = m.stream(testo, { voice: voce, temperature: 0.3, seed: 7, signal }); s.done.catch(() => {});
    for await (const pcm of s) yield pcm as Float32Array;
  } catch (e: any) {
    if (e?.name !== "AbortError" && !signal?.aborted) { const m = motore; motore = null; voci = new Set(); try { (await m)?.dispose(); } catch {} throw e; }
  } finally { attive--; riposa(); }
}
export function a16bit(f: Float32Array) { const o = new Int16Array(f.length); for (let i = 0; i < f.length; i++) o[i] = Math.max(-32768, Math.min(32767, Math.round(f[i] * 32767))); return new Uint8Array(o.buffer); }
/** Tutto l'audio insieme, in un file WAV (per Siri e per le app non ancora aggiornate). */
export async function wav(testo: string, voce: string, volume = 1) {
  const p: Float32Array[] = []; let n = 0; for await (const x of flusso(testo, voce)) { p.push(x); n += x.length; }
  const b = new Float32Array(n + 2400); let k = 0; for (const x of p) { for (let i = 0; i < x.length; i++) b[k + i] = x[i] * volume; k += x.length; }
  const h = Buffer.alloc(44), d = a16bit(b); h.write("RIFF", 0); h.writeUInt32LE(36 + d.length, 4); h.write("WAVEfmt ", 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22); h.writeUInt32LE(24000, 24); h.writeUInt32LE(48000, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34); h.write("data", 36); h.writeUInt32LE(d.length, 40);
  return Buffer.concat([h, d]);
}
