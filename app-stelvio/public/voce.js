/* Voce di Stelvio — sintesi neurale che gira sul telefono, anche senza rete.
   Motore: phonon-tts (Gradium, MIT/Apache-2.0) · Voci: Pocket TTS italiano (Kyutai, CC-BY-4.0).
   Il pacchetto si scarica una volta a pezzi, resta nella memoria dell'app e poi non serve più la rete. */
(() => {
"use strict";
const DISPENSA = "voce-stelvio-1", BASE = "/voce/", SR = 24000;
const ls = { get(k, d) { try { const v = localStorage.getItem("st_" + k); return v ? JSON.parse(v) : d } catch { return d } }, set(k, v) { try { localStorage.setItem("st_" + k, JSON.stringify(v)) } catch {} }, del(k) { try { localStorage.removeItem("st_" + k) } catch {} } };
const puo = () => typeof WebAssembly === "object" && typeof caches !== "undefined" && typeof Worker === "function" && typeof ReadableStream === "function";
const FILE_MOTORE = ["index.js", "client.js", "device.js", "fetch.js", "hub.js", "simd.js", "stt.js", "threads.js", "wav.js", "worker.js", "gpu/codec.js", "gpu/dispatch.js", "gpu/engine.js", "gpu/gguf.js", "gpu/kernels.js", "gpu/lm.js", "gpu/support.js", "gpu/weights.js", "wasm/phonon_tts.js", "wasm/phonon_tts_simd_bg.wasm"];
const FILE_FILI = ["wasm-threads/phonon_tts.js", "wasm-threads/phonon_tts_simd_bg.wasm"];

let pac = null, motore = null, vociPronte = new Set(), avvio = null, scarico = null, url = [], riposo = 0;
const ascolto = new Set();
const avvisa = () => { for (const f of ascolto) try { f() } catch {} };

/* ---------- pacchetto: cosa serve e cosa c'è già ---------- */
async function pacchetto(fresco) {
  if (pac && !fresco) return pac;
  try {
    const r = await fetch(BASE + "pacchetto.json", { cache: "no-store" });
    if (r.ok) { pac = await r.json(); ls.set("voce_pac", pac); return pac }
  } catch {}
  return pac = pac || ls.get("voce_pac", null);
}
const indirizzi = (p, nome) => p.file[nome].pezzi.map((h, i) => `${BASE}dati/${p.file[nome].id}/${i}`);
const daAvere = (p, voci) => [...p.base, ...voci.map(v => `voce-${v}.bin`)].filter(n => p.file[n]);
async function presenti() {
  const s = new Set();
  try { for (const r of await (await caches.open(DISPENSA)).keys()) s.add(new URL(r.url).pathname) } catch {}
  return s;
}
/** Voci scaricate per intero, e quanto manca alle altre. */
async function stato(voci) {
  const p = await pacchetto(), o = { possibile: puo(), voci: p ? p.voci : [], installate: [], byte: 0, totale: 0, inCorso: !!scarico, pronto: !!motore, errore: ls.get("voce_err", ""), memoria:ls.get("voce_spazio",false) };
  if (!p || !o.possibile) return o;
  const c = await presenti(), ha = n => indirizzi(p, n).every(u => c.has(u));
  const base = p.base.every(ha) && FILE_MOTORE.every(f => c.has(BASE + "motore/" + f));
  if (base) o.installate = p.voci.filter(v => ha(`voce-${v.id}.bin`)).map(v => v.id);
  for (const n of daAvere(p, voci || p.voci.map(v => v.id))) {
    o.totale += p.file[n].byte;
    indirizzi(p, n).forEach((u, i) => { if (c.has(u)) o.byte += Math.min(p.pezzo, p.file[n].byte - i * p.pezzo) });
  }
  return o;
}
const impronta = async b => crypto.subtle ? [...new Uint8Array(await crypto.subtle.digest("SHA-256", b))].map(x => x.toString(16).padStart(2, "0")).join("") : "";

/** Scarica quello che manca. Se cade la rete riparte dal punto giusto. */
function scarica(voci, avanzamento) {
  if (scarico) return scarico.fine;
  const ctrl = new AbortController(), sc = { ctrl, quota: 0 };
  sc.fine = (async () => {
    if (!puo()) throw new Error("Questo telefono non può usare la voce senza rete");
    const p = await pacchetto(true);
    if (!p) throw new Error("Serve internet per scaricare la voce");
    try { await navigator.storage?.persist?.() } catch {}
    const c = await caches.open(DISPENSA), gia = await presenti(), lista = [];
    let tot = 0, fatti = 0;
    const isolata = self.crossOriginIsolated === true;
    for (const f of isolata ? [...FILE_MOTORE, ...FILE_FILI] : FILE_MOTORE) if (!gia.has(BASE + "motore/" + f)) lista.push({ u: BASE + "motore/" + f, b: 0 });
    for (const n of daAvere(p, voci)) indirizzi(p, n).forEach((u, i) => {
      const b = Math.min(p.pezzo, p.file[n].byte - i * p.pezzo); tot += b;
      if (gia.has(u)) fatti += b; else lista.push({ u, b, h: p.file[n].pezzi[i] });
    });
    const libero = await spazio();
    if (libero !== null && libero < (tot - fatti) * 1.1 + 8e6){ls.set("voce_spazio",true);throw new Error(`Spazio insufficiente. Servono circa ${Math.ceil(((tot-fatti)*1.1+8e6)/1e6)} MB liberi.`)}
    const segna = () => { sc.quota = tot ? fatti / tot : 1; avanzamento?.({ quota: sc.quota, fatti, tot }); avvisa() };
    segna();
    const lavora = async () => {
      for (let x; (x = lista.shift());) {
        for (let giro = 0; ; giro++) {
          if (ctrl.signal.aborted) throw new DOMException("Interrotto", "AbortError");
          try {
            const r = await fetch(x.u, { signal: ctrl.signal, cache: "no-store", headers: { Authorization: "Bearer " + ls.get("token", "") } });
            if (r.status === 401) throw Object.assign(new Error("Accesso scaduto: rientra e riprova"), { fine: true });
            if (!r.ok) throw new Error("HTTP " + r.status);
            const tipo = r.headers.get("content-type") || "application/octet-stream", b = await r.arrayBuffer();
            if (x.b && b.byteLength !== x.b) throw new Error("pezzo incompleto");
            if (x.h) { const h = await impronta(b); if (h && h !== x.h) throw new Error("pezzo rovinato") }
            await c.put(x.u, new Response(b, { headers: { "Content-Type": tipo, "Content-Length": String(b.byteLength), "Cross-Origin-Embedder-Policy": "require-corp", "Cross-Origin-Opener-Policy": "same-origin", "Cross-Origin-Resource-Policy": "same-origin" } }));
            fatti += x.b; segna(); break;
          } catch (e) {
            if (ctrl.signal.aborted || e?.fine || e?.name === "QuotaExceededError") throw e;
            if (giro >= 4) throw new Error(navigator.onLine ? "Scaricamento interrotto: riprova, riparte da qui" : "Manca la rete: quando torna riparte da qui");
            await new Promise(ok => setTimeout(ok, 600 * 2 ** giro));
          }
        }
      }
    };
    const lavori = [lavora(), lavora(), lavora()];
    try { await Promise.all(lavori) }
    catch (err) {
      ctrl.abort(); await Promise.allSettled(lavori);
      if (err?.name==="QuotaExceededError" || /quota exceeded/i.test(String(err?.message))) {
        // Mantieni tutte le voci già installate. Non saturare la memoria riservata all'agenda e alla cache dell'app.
        const residue = (await c.keys()).filter(r=>!gia.has(new URL(r.url).pathname));
        await Promise.allSettled(residue.map(r=>c.delete(r)));
        ls.set("voce_spazio",true);
        throw new Error("Spazio del browser esaurito. Le voci online restano disponibili.");
      }
      throw err;
    }
    ls.del("voce_spazio");
    // toglie i pezzi di versioni vecchie
    const servono = new Set([...FILE_MOTORE, ...FILE_FILI].map(f => BASE + "motore/" + f));
    for (const n of Object.keys(p.file)) for (const u of indirizzi(p, n)) servono.add(u);
    for (const r of await c.keys()) if (!servono.has(new URL(r.url).pathname)) await c.delete(r);
  })().finally(() => { scarico = null; avvisa() });
  scarico = sc; avvisa();
  return sc.fine;
}
async function spazio() { try { const e = await navigator.storage.estimate(); return e.quota ? e.quota - (e.usage || 0) : null } catch { return null } }
async function rimuovi() { if(scarico) return; ls.del("voce_spazio"); spegni(); ls.del("voce_fili"); ls.del("voce_rit"); await caches.delete(DISPENSA); avvisa() }

/* ---------- motore ---------- */
async function unisci(nome) {
  const c = await caches.open(DISPENSA), b = [];
  for (const u of indirizzi(pac, nome)) { const r = await c.match(u); if (!r) throw new Error("Voce da scaricare di nuovo"); b.push(await r.blob()) }
  return new Blob(b, { type: "application/octet-stream" });
}
// mezza precisione → 32 bit, nel formato che il motore si aspetta
let TAB = null;
function mezza() {
  if (TAB) return TAB; TAB = new Float32Array(65536);
  for (let h = 0; h < 65536; h++) { const s = h & 32768 ? -1 : 1, e = h >> 10 & 31, m = h & 1023; TAB[h] = e === 0 ? s * m * 2 ** -24 : e === 31 ? (m ? NaN : s * Infinity) : s * (1 + m / 1024) * 2 ** (e - 15) }
  return TAB;
}
async function statoVoce(id) {
  const b = await (await unisci(`voce-${id}.bin`)).arrayBuffer(), n = Number(new DataView(b).getBigUint64(0, true));
  const h = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 8, n))), t = mezza(), nuovo = {};
  let pos = 0; for (const k in h) { const l = (h[k].data_offsets[1] - h[k].data_offsets[0]) * 2; nuovo[k] = { dtype: "F32", shape: h[k].shape, data_offsets: [pos, pos + l] }; pos += l }
  let s = JSON.stringify(nuovo); s += " ".repeat((8 - s.length % 8) % 8);
  const out = new Uint8Array(8 + s.length + pos); new DataView(out.buffer).setBigUint64(0, BigInt(s.length), true); out.set(new TextEncoder().encode(s), 8);
  const f = new Float32Array(out.buffer, 8 + s.length, pos / 4);
  for (const k in h) { const [a, z] = h[k].data_offsets, src = new Uint16Array(b.slice(8 + n + a, 8 + n + z)), o = a / 2; for (let i = 0; i < src.length; i++) f[o + i] = t[src[i]] }
  return out;
}
async function carica(fili) {
  const { PhononTTS } = await import(BASE + "motore/index.js");
  const u = []; for (const n of pac.base) { const x = URL.createObjectURL(await unisci(n)); u.push(x); url.push(x) }
  const w = BASE + "motore/wasm/phonon_tts_simd_bg.wasm", wt = BASE + "motore/wasm-threads/phonon_tts_simd_bg.wasm", A = x => new URL(x, location.href).href;
  try {
    return await PhononTTS.load({ lang: "it", quant: "q8", cache: false, device: "cpu", threads: fili, wasmUrl: A(w), simdWasmUrl: A(w), threadsWasmUrl: A(wt), threadsSimdWasmUrl: A(wt), model: { weights: { q8: u[0] }, tokenizer: u[1], config: u[2], voices: {} } });
  } finally { for (const x of u) URL.revokeObjectURL(x); url = [] }
}
async function misura(m, id) {
  const s = m.stream("Sono pronto, possiamo cominciare.", { voice: id, seed: 7 }); let n = 0; for await (const p of s) n += p.length;
  const st = await s.done; return { ritmo: (n / SR) / (st.totalMs / 1000), primo: Math.round(st.firstAudioMs || 0) };
}
/** Accende il motore con la voce chiesta. La prima volta prova se vanno meglio uno o due processori. */
function prepara(id) {
  clearTimeout(riposo);
  return avvio = (avvio || Promise.resolve()).catch(() => {}).then(async () => {
    if (!pac) await pacchetto();
    if (!pac) throw new Error("Voce non scaricata");
    if (motore?.morto) spegni();
    if (!motore) {
      const c = await presenti(), multi = self.crossOriginIsolated === true && FILE_FILI.every(f => c.has(BASE + "motore/" + f));
      let fili = multi ? ls.get("voce_fili", 0) : 1;
      if (fili) motore = await carica(fili);
      else { // calibrazione, una volta sola
        let uno = null, due = null;
        try { motore = await carica(2); await aggiungi(id); due = await misura(motore, id); due.fili = motore.threads } catch (e) { ls.set("voce_err", String(e?.message || e).slice(0, 160)) }
        if (!due || due.fili < 2 || due.ritmo < 2.2) {
          const m2 = await carica(1).catch(e => { if (!due) throw e; return null });
          if (m2) { const v = motore; motore = m2; vociPronte = new Set(); await aggiungi(id); uno = await misura(motore, id); if (due && due.ritmo > uno.ritmo * 1.08) { motore.dispose(); motore = v; vociPronte = new Set([id]) } else if (v) v.dispose() }
        }
        const r = uno && motore.threads < 2 ? uno : due; ls.set("voce_fili", motore.threads >= 2 ? 2 : 1); ls.set("voce_rit", r.ritmo); if (r) ls.del("voce_err");
        diario({ evento: "calibrazione", uno, due, fili: motore.threads });
      }
    }
    await aggiungi(id); avvisa();
    return motore;
  }).catch(e => { spegni(); ls.set("voce_err", String(e?.message || e).slice(0, 160)); diario({ evento: "errore", testo: String(e?.message || e).slice(0, 200) }); throw e });
}
async function aggiungi(id) { if (vociPronte.has(id)) return; await motore.addVoice(id, await statoVoce(id)); vociPronte.add(id) }
function spegni() { try { motore?.dispose() } catch {} motore = null; vociPronte = new Set(); for (const x of url) URL.revokeObjectURL(x); url = [] }
function riposa(ms) { clearTimeout(riposo); riposo = setTimeout(() => { if (!inCorso) spegni() }, ms) }
// solo dati tecnici (velocità ed eventuali errori): servono a capire se il telefono ce la fa
function diario(o) { try { const t = ls.get("token", ""); if (!t) return; fetch("/api/voce/diario", { method: "POST", headers: { "Content-Type": "application/json", "X-Stelvio": "1", Authorization: "Bearer " + t }, body: JSON.stringify(o) }).catch(() => {}) } catch {} }

/* ---------- elaborazione: velocità e tono senza effetto "robot" ---------- */
// WSOLA: cambia la durata sovrapponendo finestre allineate sull'onda
function stiratore(v) {
  if (Math.abs(v - 1) < .012) return { passa: x => x, resto: () => new Float32Array(0) };
  const N = 720, H = 360, S = 240, win = Float32Array.from({ length: N }, (_, i) => .5 - .5 * Math.cos(2 * Math.PI * i / N));
  let x = new Float32Array(0), base = 0, pos = 0, prec = -1, coda = new Float32Array(H), primo = true;
  const corr = (a, b) => { let s = 0, e = 1e-9; for (let i = 0; i < H; i += 3) { const p = x[a + i], q = x[b + i]; s += p * q; e += q * q } return s / Math.sqrt(e) };
  const giro = ultimo => {
    const out = [];
    for (;;) {
      const p = Math.round(pos) - base;
      if (p + S + N > x.length) { if (!ultimo || p + N > x.length) break }
      let q = p;
      if (prec >= 0) { // cerca l'inizio che continua meglio la finestra precedente
        const t = prec - base + H; let m = -1e9; const a = Math.max(0, p - S), z = Math.min(x.length - N, p + S);
        for (let k = a; k <= z; k += 4) { const c = corr(t, k); if (c > m) { m = c; q = k } }
        for (let k = Math.max(a, q - 3), f = Math.min(z, q + 3); k <= f; k++) { const c = corr(t, k); if (c > m) { m = c; q = k } }
      }
      const o = new Float32Array(H);
      for (let i = 0; i < H; i++) o[i] = primo ? x[q + i] : coda[i] + x[q + i] * win[i];
      for (let i = 0; i < H; i++) coda[i] = x[q + H + i] * win[H + i];
      primo = false; out.push(o); prec = q + base; pos += H * v;
    }
    const taglio = Math.min(x.length, Math.max(0, Math.min(Math.round(pos) - S, prec + H) - base));
    if (taglio > 4096) { x = x.slice(taglio); base += taglio }
    return unione(out);
  };
  return { passa(b) { const n = new Float32Array(x.length + b.length); n.set(x); n.set(b, x.length); x = n; return giro(false) }, resto() { return unione([giro(true), coda]) } };
}
function unione(a) { if (a.length === 1) return a[0]; let n = 0; for (const b of a) n += b.length; const o = new Float32Array(n); let k = 0; for (const b of a) { o.set(b, k); k += b.length } return o }
// ricampionatore continuo (sinc a 24 punti): niente scatti tra un pezzo e l'altro
function ricampiona(passo) {
  const T = 24, P = 512, taglio = Math.min(1, 1 / passo) * .95, tab = new Float32Array((P + 1) * T);
  for (let f = 0; f <= P; f++) { let s = 0; for (let i = 0; i < T; i++) { const d = i - T / 2 + 1 - f / P, y = d * taglio, w = .5 + .5 * Math.cos(Math.PI * d / (T / 2 + .5)); tab[f * T + i] = Math.abs(d) > T / 2 + .5 ? 0 : (y ? Math.sin(Math.PI * y) / (Math.PI * y) : 1) * w; s += tab[f * T + i] } for (let i = 0; i < T; i++) tab[f * T + i] /= s }
  let x = new Float32Array(T / 2), pos = T / 2 - 1;
  const giro = b => {
    const n = new Float32Array(x.length + b.length); n.set(x); n.set(b, x.length);
    const o = new Float32Array(Math.max(0, Math.ceil((n.length - T / 2 - pos) / passo))); let k = 0;
    for (; ; pos += passo) { const i0 = Math.floor(pos), a = i0 - T / 2 + 1; if (a + T > n.length) break; const r = Math.round((pos - i0) * P) * T; let s = 0; for (let i = 0; i < T; i++) s += n[a + i] * tab[r + i]; o[k++] = s }
    const via = Math.max(0, Math.floor(pos) - T / 2 + 1); x = n.slice(via); pos -= via; return o.subarray(0, k);
  };
  return { passa: giro, resto: () => giro(new Float32Array(T)) };
}

/* ---------- riproduzione ---------- */
// carattere della voce: equalizzazione, compressione leggera e ambiente
function catena(ctx, uscita, tipo) {
  const nodi = [], N = x => (nodi.push(x), x), ingresso = N(ctx.createGain()); let a = ingresso;
  const eq = (t, f, g, q) => { const b = N(ctx.createBiquadFilter()); b.type = t; b.frequency.value = f; if (g !== undefined) b.gain.value = g; if (q) b.Q.value = q; a.connect(b); a = b };
  if (tipo === "radio") { eq("highpass", 320, undefined, .8); eq("lowpass", 3300, undefined, .8); eq("peaking", 1600, 4, .9) }
  else { eq("highpass", 70, undefined, .7); eq("peaking", 260, tipo === "profonda" ? 1.5 : -1.5, .9); eq("peaking", 3400, 2, .8); eq("highshelf", 8200, 2.5) }
  const comp = N(ctx.createDynamicsCompressor()); comp.threshold.value = -20; comp.knee.value = 14; comp.ratio.value = 2.6; comp.attack.value = .006; comp.release.value = .16; a.connect(comp);
  const fine = N(ctx.createGain()); fine.gain.value = 1; comp.connect(fine); fine.connect(uscita);
  const bagnato = { naturale: .035, hud: .13, sala: .2, radio: .03, profonda: .05 }[tipo] ?? .035, lungo = { sala: .9, hud: .32 }[tipo] || .22;
  const ir = ctx.createBuffer(2, Math.ceil(ctx.sampleRate * lungo), ctx.sampleRate);
  for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let s = 91 + c * 37, lp = 0; for (let i = 0; i < d.length; i++) { s = s * 16807 % 2147483647; const r = s / 1073741823.5 - 1; lp += .42 * (r - lp); d[i] = lp * Math.exp(-5.2 * i / d.length) * (i < ctx.sampleRate * .004 ? 0 : 1) } }
  const rv = N(ctx.createConvolver()); rv.buffer = ir; const hp = N(ctx.createBiquadFilter()); hp.type = "highpass"; hp.frequency.value = 420; const rg = N(ctx.createGain()); rg.gain.value = bagnato; comp.connect(hp); hp.connect(rv); rv.connect(rg); rg.connect(uscita);
  if (tipo === "hud") { // raddoppio stretto, da casco
    const d = N(ctx.createDelay(.05)), l = N(ctx.createOscillator()), lg = N(ctx.createGain()), dg = N(ctx.createGain()); d.delayTime.value = .011; l.frequency.value = .7; lg.gain.value = .0011; l.connect(lg); lg.connect(d.delayTime); l.start(); dg.gain.value = .3; comp.connect(d); d.connect(dg); dg.connect(uscita); nodi.osc = l }
  return { ingresso, chiudi() { try { nodi.osc?.stop() } catch {} for (const n of nodi) try { n.disconnect() } catch {} } };
}
let inCorso = null;
/** Suona un flusso di campioni a 24 kHz; parte appena c'è abbastanza margine. */
function altoparlante(ctx, o) {
  const tono = 2 ** ((o.tono || 0) / 12), vel = Math.min(1.35, Math.max(.75, o.velocita || 1));
  const st = stiratore(vel / tono), rc = ricampiona(SR * tono / ctx.sampleRate);
  const gu = ctx.createGain(); gu.gain.value = (o.volume || 1); const an = ctx.createAnalyser(); an.fftSize = 512; gu.connect(an); an.connect(ctx.destination);
  const ct = catena(ctx, gu, o.effetto || "naturale"), nodi = new Set();
  let coda = [], inCoda = 0, t = 0, partito = false, t0 = performance.now(), prodotti = 0, chiuso = false, finito, ok; const attesa = new Promise(r => ok = r);
  const suona = () => {
    if (!inCoda) return; const b = unione(coda); coda = []; inCoda = 0;
    const buf = ctx.createBuffer(1, b.length, ctx.sampleRate); buf.getChannelData(0).set(b);
    const s = ctx.createBufferSource(); s.buffer = buf; s.connect(ct.ingresso); const ora = ctx.currentTime;
    if (t < ora + .03) t = ora + (partito ? .16 : .05); // se il telefono resta indietro, una pausa breve invece di uno scatto
    s.start(t); t += b.length / ctx.sampleRate; nodi.add(s); s.onended = () => { nodi.delete(s); if (finito && !nodi.size) fuori() };
    if (!partito) { partito = true; o.suInizio?.(an) }
  };
  const fuori = () => { if (chiuso) return; chiuso = true; setTimeout(() => { ct.chiudi(); gu.disconnect(); an.disconnect() }, 900); ok() };
  return {
    attesa, analisi: an,
    dai(pcm) {
      if (chiuso) return; prodotti += pcm.length; const x = rc.passa(st.passa(pcm)); if (x.length) { coda.push(x); inCoda += x.length }
      const audio = inCoda / ctx.sampleRate;
      if (!partito) { // margine d'avvio: calcolato sulla velocità vera di questo telefono
        const ritmo = (prodotti / SR / vel) / Math.max(.05, (performance.now() - t0) / 1000), stima = (o.caratteri || 60) / 13 / vel;
        if (audio < (ritmo > 1.25 ? .44 : Math.max(.5, stima * (1 - Math.min(1, ritmo) * .92) + .3))) return;
        suona();
      } else if (audio > .22) suona();
    },
    inizia() { t0 = performance.now() },
    chiudi() { const x = unione([rc.passa(st.resto()), rc.resto()]); coda.push(x); inCoda += x.length; finito = true; suona(); if (!nodi.size) fuori() },
    ferma() { if (chiuso) return; try { const n = ctx.currentTime; gu.gain.cancelScheduledValues(n); gu.gain.setValueAtTime(gu.gain.value, n); gu.gain.linearRampToValueAtTime(0, n + .05) } catch {} chiuso = true; setTimeout(() => { for (const s of nodi) { s.onended = null; try { s.stop() } catch {} } nodi.clear(); ct.chiudi(); gu.disconnect(); an.disconnect() }, 80); ok() },
  };
}

/* ---------- parla ---------- */
let lettura = 0;
function ferma() { lettura++; const x = inCorso; inCorso = null; if (x) { x.annulla?.(); x.alto?.ferma() } }
/** Legge un testo. o: {voce, velocita, tono, effetto, ctx, suInizio} → promessa che si chiude a fine lettura. */
async function parla(testo, o) {
  ferma(); const id = ++lettura, frase = Pronuncia(testo); if (!frase) return true;
  const m = await prepara(o.voce); if (id !== lettura) return false;
  const v = pac.voci.find(x => x.id === o.voce) || {}, alto = altoparlante(o.ctx, { ...o, velocita: (o.velocita || 1) * (v.ritmo || 1), volume: v.volume || 1, caratteri: frase.length });
  const flusso = m.stream(frase, { voice: o.voce, temperature: .3, seed: o.seme || 7 }); flusso.done.catch(() => {});
  inCorso = { alto, annulla: () => { try { flusso.cancel() } catch {} } }; alto.inizia();
  try { for await (const p of flusso) { if (id !== lettura) return false; alto.dai(p) } }
  catch (e) { if (id === lettura) { alto.ferma(); inCorso = null; spegni(); throw e } return false }
  if (id !== lettura) return false; alto.chiudi(); await alto.attesa; if (id === lettura) inCorso = null; riposa(document.hidden ? 1 : 240000);
  return id === lettura;
}
/** La stessa voce calcolata dal server: arriva a flusso, parte subito, non serve averla scaricata. */
async function daServer(testo, o) {
  ferma(); const id = ++lettura, frase = Pronuncia(testo); if (!frase) return true;
  const ctrl = new AbortController(), v = pac?.voci.find(x => x.id === o.voce) || {}; inCorso = { annulla: () => ctrl.abort() };
  const lim = setTimeout(() => ctrl.abort(), 12000);
  const r = await fetch("/api/voce/flusso", { method: "POST", signal: ctrl.signal, headers: { "Content-Type": "application/json", "X-Stelvio": "1", Authorization: "Bearer " + ls.get("token", "") }, body: JSON.stringify({ testo: frase, voce: o.voce }) }).finally(() => clearTimeout(lim));
  if (id !== lettura) return false; if (!r.ok || !r.body) throw new Error("Voce del server non disponibile");
  const alto = altoparlante(o.ctx, { ...o, velocita: (o.velocita || 1) * (v.ritmo || 1), volume: v.volume || 1, caratteri: frase.length }); inCorso.alto = alto; alto.inizia();
  const lett = r.body.getReader(); let resto = new Uint8Array(0);
  try {
    for (;;) {
      const { done, value } = await lett.read(); if (id !== lettura) return false; if (done) break;
      const b = new Uint8Array(resto.length + value.length); b.set(resto); b.set(value, resto.length); const n = b.length >> 1; if (!n) { resto = b; continue }
      const d = new DataView(b.buffer), f = new Float32Array(n); for (let i = 0; i < n; i++) f[i] = d.getInt16(i * 2, true) / 32768; resto = b.slice(n * 2); alto.dai(f);
    }
  } catch (e) { if (id === lettura) { alto.ferma(); inCorso = null; throw e } return false }
  alto.chiudi(); await alto.attesa; if (id === lettura) inCorso = null; return id === lettura;
}
document.addEventListener("visibilitychange", () => { if (document.hidden) { if (!inCorso && motore) riposa(45000) } else clearTimeout(riposo) });

// Anteprime synth offline. Frammenti a 24 kHz prodotti e verificati durante la costruzione.
async function anteprima(o) {
 ferma(); const id=++lettura;
 const r=await fetch("/public/prova-"+o.voce+".wav?v="+APP_VERSION);
 if(!r.ok)throw Error("Anteprima non presente");
 const b=await r.arrayBuffer();
 if(b.byteLength<4844 || new DataView(b).getUint32(0)!==0x52494646)throw Error("Campione incompleto");
 if(id!==lettura)return false;
 const a=altoparlante(o.ctx,o);inCorso={alto:a};a.inizia();
 const pcm=new Int16Array(b,44);
 for(let i=0;i<pcm.length;i+=1920)a.dai(Float32Array.from(pcm.subarray(i,i+1920),v=>v/32768));
 a.chiudi();await a.attesa;if(id===lettura)inCorso=null;return true;
}
window.Voce = { anteprima, puo, pacchetto, stato, scarica, rimuovi, prepara, parla, daServer, ferma, spegni, pronuncia: t => Pronuncia(t), altoparlante, catena, stiratore, ricampiona, parlando: () => !!inCorso, segue: f => (ascolto.add(f), () => ascolto.delete(f)), interrompi: () => scarico?.ctrl.abort(), quota: () => scarico ? scarico.quota : null, ritmo: () => ls.get("voce_rit", 0) };
})();
