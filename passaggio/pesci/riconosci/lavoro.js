/* Riconoscimento del pesce sul telefono, senza internet dopo il primo scarico.
   DINOv2-small (Meta, Apache 2.0) legge la foto; testa.json (addestrata da noi) sceglie la specie. */
import * as ort from './ort.wasm.min.mjs';
const LATO = 336, M = [.485, .456, .406], D = [.229, .224, .225], CASSA = 'pesce-occhio-1';
const FILE = { wasm: ['ort-wasm-simd-threaded.wasm', 14848852], rete: ['dino.bin', 24446700] };
let pronto = null;
async function prendi(chi, dire) {
  const [nome, peso] = FILE[chi], u = new URL(nome, import.meta.url).href;
  const c = self.caches ? await caches.open(CASSA).catch(() => null) : null, gia = c && await c.match(u).catch(() => null);
  if (gia) { const b = await gia.arrayBuffer(); if (b.byteLength === peso) { dire(peso); return b; } await c.delete(u).catch(() => {}); }
  const r = await fetch(u); if (!r.ok || !r.body) throw new Error('rete');
  const out = new Uint8Array(peso), l = r.body.getReader(); let n = 0;
  for (;;) { const { done, value } = await l.read(); if (done) break; if (n + value.length > peso) throw new Error('file'); out.set(value, n); n += value.length; dire(n); }
  if (n !== peso) throw new Error('file');
  if (c) await c.put(u, new Response(out, { headers: { 'Content-Type': 'application/octet-stream' } })).catch(() => {});
  return out.buffer;
}
async function prepara() {
  const tot = FILE.wasm[1] + FILE.rete[1], fatto = { wasm: 0, rete: 0 }; let ult = 0;
  const dire = chi => n => { fatto[chi] = n; const p = (fatto.wasm + fatto.rete) / tot; if (p - ult > .02 || p === 1) { ult = p; postMessage({ avanza: p }); } };
  const [t, w, m] = await Promise.all([fetch(new URL('testa.json', import.meta.url)).then(r => { if (!r.ok) throw new Error('rete'); return r.json(); }), prendi('wasm', dire('wasm')), prendi('rete', dire('rete'))]);
  ort.env.wasm.numThreads = 1; ort.env.wasm.proxy = false; ort.env.wasm.wasmBinary = w; ort.env.wasm.wasmPaths = { mjs: new URL('ort-wasm-simd-threaded.mjs', import.meta.url).href };
  const s = await ort.InferenceSession.create(new Uint8Array(m), { executionProviders: ['wasm'], graphOptimizationLevel: 'all' });
  const b = atob(t.w), W = new Int8Array(b.length); for (let i = 0; i < b.length; i++) W[i] = b.charCodeAt(i) << 24 >> 24;
  return { s, t, W, n: W.length / t.specie.length };
}
/* taglia il quadrato al centro (come nell'addestramento) e rimpicciolisce a passi, per non perdere i dettagli */
async function pixel(foto) {
  const im = await createImageBitmap(foto, { imageOrientation: 'from-image' }), q = Math.min(im.width, im.height) / 1.1;
  let da = im, x = (im.width - q) / 2, y = (im.height - q) / 2, l = q;
  while (l > LATO * 2) { const m = Math.round(l / 2), t = new OffscreenCanvas(m, m), g = t.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(da, x, y, l, l, 0, 0, m, m); da = t; x = y = 0; l = m; }
  const c = new OffscreenCanvas(LATO, LATO), g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high'; g.drawImage(da, x, y, l, l, 0, 0, LATO, LATO); im.close();
  const d = g.getImageData(0, 0, LATO, LATO).data, N = LATO * LATO, v = new Float32Array(3 * N);
  for (let i = 0; i < N; i++) for (let k = 0; k < 3; k++) v[k * N + i] = (d[i * 4 + k] / 255 - M[k]) / D[k];
  return v;
}
async function guarda(foto) {
  const { s, t, W, n } = await (pronto ||= prepara().catch(e => { pronto = null; throw e; })), v = await pixel(foto), h = n / 2;
  const r = await s.run({ [s.inputNames[0]]: new ort.Tensor('float32', v, [1, 3, LATO, LATO]) }), o = r[s.outputNames[0]], z = o.data, pezzi = o.dims[1], f = new Float32Array(n);
  for (let i = 0; i < h; i++) f[i] = z[i];
  for (let p = 1; p < pezzi; p++) for (let i = 0; i < h; i++) f[h + i] += z[p * h + i] / (pezzi - 1);
  let q = 0; for (const x of f) q += x * x; q = Math.sqrt(q) + 1e-9;
  const L = t.specie.map((_, c) => { let a = 0; for (let i = 0; i < n; i++) a += f[i] * W[c * n + i]; return (a / q * t.s[c] + t.b[c]) * t.t; }), mx = Math.max(...L), e = L.map(a => Math.exp(a - mx)), som = e.reduce((a, b) => a + b, 0);
  return t.specie.map((k, i) => ({ k, p: e[i] / som })).sort((a, b) => b.p - a.p).slice(0, 5);
}
onmessage = async e => { const { id, foto } = e.data; try { const t = performance.now(), prime = foto ? await guarda(foto) : (await (pronto ||= prepara().catch(x => { pronto = null; throw x; })), null); postMessage({ id, prime, ms: Math.round(performance.now() - t) }); } catch (x) { postMessage({ id, errore: String(x && x.message || x) }); } };
