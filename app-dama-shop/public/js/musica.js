/* Dama Group · MUSICA ROCK automatica, suonata dal telefono mentre si usa l'app (Web Audio): niente file, niente rete,
   niente canzoni di altri. Chitarre distorte con accordi di quinta, basso e batteria; quattro stili e brani sempre nuovi,
   composti al momento da giri di accordi e ritmi rock. Parte al primo tocco (prima i browser non lasciano suonare),
   si ferma quando l'app va in secondo piano e si spegne con il tasto ♪. Stesso file per tutte le app di Dama Group:
     DamaMusica.prepara({ app: "desilog", tasto: "#musica-tasto", dice: (testo) => {} });
     DamaMusica.riff("inizio") / riff("fine")   // inizio e fine turno
     DamaMusica.pausa(true) / pausa(false)      // tace senza spegnersi: mentre si registra o si detta ci pensa da sola (Insieme.microfono)
   Su iPhone la musica rispetta il tasto silenzioso e si mescola con l'altro audio (sessione audio «ambient»). */
(() => {
  "use strict";
  if (window.DamaMusica) return;
  const CHIAVE = "dama.musica", PREDEFINITE = { si: true, vol: 0.32, stile: "auto", riff: true };
  /* giri di accordi in semitoni dalla tonica (0 = I, 3 = IIIb, 5 = IV, 7 = V, 8 = VIb, 10 = VIIb); per la ballata con il modo (m/M) */
  const STILI = {
    classico: { nome: "Rock classico", bpm: 118, swing: 0.5, spinta: 7, toniche: [40, 45, 43, 38],
      strofe: [[0, 10, 5, 0], [0, 0, 10, 5], [0, 3, 5, 5], [0, 8, 10, 0]], ritornelli: [[5, 0, 7, 0], [8, 10, 0, 0], [0, 10, 5, 7]], ponti: [[3, 5, 3, 7], [8, 7, 5, 7]],
      chit: { strofa: "otto", rit: "spinta", ponte: "lunga", intro: "lunga" }, batt: { strofa: "rock", rit: "rockPieno", ponte: "rockTom", intro: "rock" }, basso: "otto" },
    hard: { nome: "Hard rock", bpm: 148, swing: 0.5, spinta: 13, toniche: [40, 38, 45],
      strofe: [[0, 0, 1, 0], [0, 0, 3, 5], [0, 3, 0, 10]], ritornelli: [[8, 10, 0, 0], [5, 3, 0, 10], [0, 8, 10, 10]], ponti: [[1, 1, 3, 5], [8, 8, 10, 7]],
      chit: { strofa: "galoppo", rit: "muro", ponte: "muro", intro: "galoppo" }, batt: { strofa: "hard", rit: "hardPieno", ponte: "rockTom", intro: "hard" }, basso: "galoppo" },
    blues: { nome: "Blues shuffle", bpm: 96, swing: 0.67, spinta: 9, toniche: [45, 40, 43],
      strofe: [[0, 0, 0, 0, 5, 5, 0, 0, 7, 5, 0, 7], [0, 5, 0, 0, 5, 5, 0, 0, 7, 5, 0, 7]], ritornelli: [[0, 0, 0, 0, 5, 5, 0, 0, 7, 5, 0, 7]], ponti: [[5, 5, 0, 0], [7, 5, 0, 7]],
      chit: { strofa: "boogie", rit: "boogieSu", ponte: "spinta", intro: "boogie" }, batt: { strofa: "shuffle", rit: "shufflePieno", ponte: "shuffle", intro: "shuffle" }, basso: "cammina" },
    ballata: { nome: "Ballata rock", bpm: 76, swing: 0.5, spinta: 4, toniche: [45, 40], minore: true,
      strofe: [[[0, "m"], [8, "M"], [3, "M"], [10, "M"]], [[0, "m"], [3, "M"], [10, "M"], [8, "M"]]], ritornelli: [[[8, "M"], [10, "M"], [0, "m"], [0, "m"]], [[3, "M"], [10, "M"], [8, "M"], [7, "M"]]], ponti: [[[5, "m"], [7, "m"], [8, "M"], [10, "M"]]],
      chit: { strofa: "arpeggio", rit: "lunga", ponte: "arpeggio", intro: "arpeggio" }, batt: { strofa: "lenta", rit: "lentaPiena", ponte: "lenta", intro: "nulla" }, basso: "lungo" },
  };
  /* ritmi su 16 sedicesimi: [passo, durata in passi, tipo (m = stoppato, a = accento, l = lasciato suonare, p = pulito), intervalli] */
  const Q = [0, 7, 12], CHIT = {
    otto: () => [[0, 2, "a"], [2, 2, "m"], [4, 2, "m"], [6, 2, "m"], [8, 2, "a"], [10, 2, "m"], [12, 2, "m"], [14, 2, "m"]],
    spinta: () => [[0, 3, "a"], [3, 3, "a"], [6, 2, "a"], [8, 6, "l"], [14, 2, "m"]],
    lunga: () => [[0, 8, "l"], [8, 8, "l"]],
    galoppo: () => [[0, 1, "m"], [1, 1, "m"], [2, 2, "m"], [4, 1, "m"], [5, 1, "m"], [6, 2, "a"], [8, 1, "m"], [9, 1, "m"], [10, 2, "m"], [12, 1, "m"], [13, 1, "m"], [14, 2, "a"]],
    muro: () => [[0, 8, "l"], [8, 4, "a"], [12, 4, "a"]],
    boogie: () => [[0, 2, "a", [0, 7, 12]], [2, 2, "m", [0, 7]], [4, 2, "a", [0, 9, 12]], [6, 2, "m", [0, 9]], [8, 2, "a", [0, 7, 12]], [10, 2, "m", [0, 7]], [12, 2, "a", [0, 9, 12]], [14, 2, "m", [0, 10]]],
    boogieSu: () => [[0, 2, "a", [0, 7, 12]], [2, 2, "a", [0, 7]], [4, 2, "a", [0, 9, 12]], [6, 2, "a", [0, 9]], [8, 2, "a", [0, 7, 12]], [10, 2, "a", [0, 7]], [12, 2, "a", [0, 10, 12]], [14, 2, "a", [0, 9]]],
    arpeggio: (m) => { const T = m === "m" ? 3 : 4; return [0, 7, 12, T + 12, 19, T + 12, 12, 7].map((x, i) => [i * 2, 4, "p", [x]]); },
  };
  const BASSO = {
    otto: () => [0, 2, 4, 6, 8, 10, 12, 14].map((s) => [s, 2, 0]),
    galoppo: () => [[0, 1, 0], [1, 1, 0], [2, 2, 0], [4, 1, 0], [5, 1, 0], [6, 2, 0], [8, 1, 0], [9, 1, 0], [10, 2, 0], [12, 1, 0], [13, 1, 0], [14, 2, 12]],
    cammina: () => [0, 4, 7, 9, 10, 9, 7, 4].map((x, i) => [i * 2, 2, x]),
    lungo: () => [[0, 6, 0], [6, 2, 0], [8, 8, 0]],
  };
  /* batteria: k cassa, s rullante, h charleston, o charleston aperto, t1/t2 tom */
  const B = (k, s, h, extra = []) => [...k.map((x) => [x, "k"]), ...s.map((x) => [x, "s"]), ...h.map((x) => [x, "h"]), ...extra];
  const OTTAVI = [0, 2, 4, 6, 8, 10, 12, 14], QUARTI = [0, 4, 8, 12];
  const BATT = {
    nulla: () => [], rock: () => B([0, 8], [4, 12], OTTAVI), rockPieno: () => B([0, 6, 8, 10], [4, 12], OTTAVI, [[14, "o"]]), rockTom: () => B([0, 8], [4, 12], QUARTI, [[10, "t1"], [14, "t2"]]),
    hard: () => B([0, 2, 8, 10], [4, 12], OTTAVI), hardPieno: () => B([0, 3, 6, 8, 11, 14], [4, 12], OTTAVI, [[14, "o"]]),
    shuffle: () => B([0, 8], [4, 12], OTTAVI), shufflePieno: () => B([0, 6, 8, 14], [4, 12], OTTAVI, [[6, "o"]]),
    lenta: () => B([0, 10], [8], QUARTI), lentaPiena: () => B([0, 6, 10], [4, 12], OTTAVI),
  };
  const RIEMPI = [[12, "s"], [13, "s"], [14, "t1"], [15, "t2"]];

  let A = null, maestro, comp, analisi, chitL, chitP, chitR, batt, battR, bas, riffBus, rumore, timer = 0, brano = null, passo = 0, tPasso = 0, suona = false, sbloccata = false, opz = {}, seme = (Date.now() % 100000) | 0;
  const ascolta = new Set(), avvisa = () => ascolta.forEach((f) => { try { f(stato()); } catch {} });
  const leggi = () => { try { return { ...PREDEFINITE, ...JSON.parse(localStorage.getItem(CHIAVE) || "{}") }; } catch { return { ...PREDEFINITE }; } };
  let I = leggi();
  const salva = () => { try { localStorage.setItem(CHIAVE, JSON.stringify(I)); } catch {} };
  const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
  const rng = (a) => () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

  function curva(k) { const n = 2048, c = new Float32Array(n), d = Math.tanh(k); for (let i = 0; i < n; i++) { const x = (i / (n - 1)) * 2 - 1; c[i] = Math.tanh(k * x) / d; } return c; }
  function catenaChitarra(spinta, verso, uscita) {
    const ing = A.createGain(), dist = A.createWaveShaper(), cassa = A.createBiquadFilter(), medi = A.createBiquadFilter(), bassi = A.createBiquadFilter(), usc = A.createGain();
    const pres = A.createBiquadFilter();
    dist.curve = curva(spinta); dist.oversample = "2x"; cassa.type = "lowpass"; cassa.frequency.value = 5600; cassa.Q.value = 0.7;
    medi.type = "peaking"; medi.frequency.value = 1100; medi.gain.value = 3; medi.Q.value = 0.8; pres.type = "peaking"; pres.frequency.value = 2600; pres.gain.value = 3.5; pres.Q.value = 1;
    bassi.type = "highpass"; bassi.frequency.value = 120;
    ing.connect(dist); dist.connect(cassa); cassa.connect(medi); medi.connect(pres); pres.connect(bassi); bassi.connect(usc);
    // doppia chitarra: una a sinistra, l'altra un po' in ritardo a destra
    const sx = A.createStereoPanner ? A.createStereoPanner() : null, dx = A.createStereoPanner ? A.createStereoPanner() : null, rit = A.createDelay(0.05);
    rit.delayTime.value = 0.014; usc.gain.value = 0.55 * verso;
    if (sx && dx) { sx.pan.value = -0.55; dx.pan.value = 0.55; usc.connect(sx); usc.connect(rit); rit.connect(dx); sx.connect(uscita); dx.connect(uscita); } else usc.connect(uscita);
    return { ing, dist };
  }
  function crea() {
    if (A) return true;
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return false;
    try { if (navigator.audioSession) navigator.audioSession.type = "ambient"; } catch {}
    A = new C({ latencyHint: "playback" });
    maestro = A.createGain(); maestro.gain.value = I.vol; comp = A.createDynamicsCompressor();
    comp.threshold.value = -16; comp.knee.value = 8; comp.ratio.value = 4; comp.attack.value = 0.004; comp.release.value = 0.2;
    analisi = A.createAnalyser(); analisi.fftSize = 64; analisi.smoothingTimeConstant = 0.75;
    const sotto = A.createBiquadFilter(); sotto.type = "highpass"; sotto.frequency.value = 50; sotto.Q.value = 0.7;
    maestro.connect(sotto); sotto.connect(comp); comp.connect(analisi); analisi.connect(A.destination);
    chitL = catenaChitarra(7, 1, maestro); chitP = catenaChitarra(1.6, 1.25, maestro);
    // i riff di inizio e fine turno hanno una strada loro: si sentono anche quando la musica di sottofondo si abbassa
    riffBus = A.createGain(); riffBus.connect(comp); chitR = catenaChitarra(9, 1, riffBus); battR = A.createGain(); battR.gain.value = 0.85; battR.connect(riffBus);
    batt = A.createGain(); batt.gain.value = 0.85; batt.connect(maestro); bas = A.createGain(); bas.gain.value = 0.24; bas.connect(maestro);
    rumore = A.createBuffer(1, A.sampleRate, A.sampleRate); const d = rumore.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return true;
  }

  /* ---------------- strumenti ---------------- */
  function chitarra(t, radice, iv, dur, tipo, forza, dest) {
    const pulito = tipo === "p", f = A.createBiquadFilter(), g = A.createGain(), v = forza * (tipo === "a" ? 1 : tipo === "m" ? 0.95 : 0.9) * 0.3;
    f.type = "lowpass"; f.frequency.value = tipo === "m" ? 1900 : pulito ? 2400 : 5200; f.Q.value = 0.9;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + 0.006);
    const fine = tipo === "m" ? t + Math.min(dur, 0.16) : t + dur;
    if (tipo === "m") g.gain.exponentialRampToValueAtTime(0.0005, fine);
    else { g.gain.setTargetAtTime(v * 0.6, t + 0.03, pulito ? 0.4 : 0.25); g.gain.setTargetAtTime(0.0001, fine, 0.06); }
    f.connect(g); g.connect(dest || (pulito ? chitP : chitL).ing);
    const voci = iv.length === 1 ? [[iv[0], -4], [iv[0], 4]] : [[iv[0], -7], [iv[0], 7], ...iv.slice(1).map((x) => [x, 0])];
    for (const [x, det] of voci) { const o = A.createOscillator(); o.type = "sawtooth"; o.frequency.value = hz(radice + x); o.detune.value = det; o.connect(f); o.start(t); o.stop(fine + 0.35); }
  }
  function basso(t, midi, dur, forza) {
    const o = A.createOscillator(), o2 = A.createOscillator(), f = A.createBiquadFilter(), g = A.createGain();
    o.type = "triangle"; o2.type = "sawtooth"; o.frequency.value = o2.frequency.value = hz(midi); f.type = "lowpass"; f.Q.value = 1.2;
    f.frequency.setValueAtTime(1500, t); f.frequency.exponentialRampToValueAtTime(520, t + Math.max(0.08, dur));
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.42 * forza, t + 0.008); g.gain.setTargetAtTime(0.0001, t + dur * 0.9, 0.05);
    const g2 = A.createGain(); g2.gain.value = 0.8; o.connect(f); o2.connect(g2); g2.connect(f); f.connect(g); g.connect(bas);
    o.start(t); o2.start(t); o.stop(t + dur + 0.3); o2.stop(t + dur + 0.3);
  }
  function soffio(t, dur, tipoF, freq, q, v, dest = batt) {
    const s = A.createBufferSource(), f = A.createBiquadFilter(), g = A.createGain(); s.buffer = rumore; f.type = tipoF; f.frequency.value = freq; f.Q.value = q;
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0005, t + dur); s.connect(f); f.connect(g); g.connect(dest); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.05);
  }
  function tono(t, f0, f1, dur, v, tipo = "sine", dest = batt) {
    const o = A.createOscillator(), g = A.createGain(); o.type = tipo; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur * 0.6);
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0005, t + dur); o.connect(g); g.connect(dest); o.start(t); o.stop(t + dur + 0.05);
  }
  const COLPO = {
    k: (t, v, d = batt) => { tono(t, 150, 55, 0.3, 0.72 * v, "sine", d); soffio(t, 0.018, "bandpass", 3200, 1.2, 0.5 * v, d); },
    s: (t, v) => { soffio(t, 0.2, "bandpass", 1900, 0.8, 0.9 * v); tono(t, 230, 175, 0.1, 0.4 * v, "triangle"); },
    h: (t, v) => soffio(t, 0.035, "highpass", 7600, 0.7, 0.09 * v),
    o: (t, v) => soffio(t, 0.22, "highpass", 7200, 0.7, 0.08 * v),
    c: (t, v, d = batt) => { soffio(t, 1.5, "highpass", 4800, 0.5, 0.32 * v, d); soffio(t, 0.9, "bandpass", 6800, 1.5, 0.12 * v, d); },
    t1: (t, v) => tono(t, 190, 120, 0.3, 0.65 * v), t2: (t, v) => tono(t, 130, 85, 0.34, 0.7 * v),
  };

  /* ---------------- il compositore ---------------- */
  function componi() {
    const R = rng(seme++), scegli = (l) => l[Math.floor(R() * l.length)], chiave = I.stile !== "auto" && STILI[I.stile] ? I.stile : scegli(Object.keys(STILI)), S = STILI[chiave];
    const tonica = scegli(S.toniche), bpm = S.bpm + Math.round((R() - 0.5) * 8), battute = [];
    const strofa = scegli(S.strofe), rit = scegli(S.ritornelli), ponte = scegli(S.ponti);
    const metti = (prog, sez, volte, forza, cosa = sez) => {
      for (let v = 0; v < volte; v++) prog.forEach((g, i) => {
        const [x, modo] = Array.isArray(g) ? g : [g, "5"]; let r = tonica + x; while (r > 50) r -= 12; while (r < 38) r += 12;
        battute.push({ r, modo, sez, chit: S.chit[cosa], batt: S.batt[cosa], forza, crash: v === 0 && i === 0 && sez !== "intro", riempi: v === volte - 1 && i === prog.length - 1 });
      });
    };
    if (chiave === "blues") { metti(strofa.slice(8), "intro", 1, 0.75); metti(strofa, "strofa", 1, 0.8); metti(rit, "rit", 1, 1); metti(strofa, "strofa", 1, 0.85); metti(ponte, "ponte", 1, 0.8); metti(rit, "rit", 2, 1); }
    else { metti(strofa.slice(0, 2), "intro", 1, 0.7); metti(strofa, "strofa", 2, 0.8); metti(rit, "rit", 2, 1); metti(strofa, "strofa", 2, 0.85); metti(rit, "rit", 2, 1); metti(ponte, "ponte", 1, 0.75); metti(rit, "rit", 2, 1); }
    battute.push({ r: battute[0].r, modo: battute[0].modo, sez: "fine", chit: "lunga", batt: "nulla", forza: 1, crash: true, riempi: false, ultima: true });
    const NOMI = ["Do", "Do♯", "Re", "Mi♭", "Mi", "Fa", "Fa♯", "Sol", "La♭", "La", "Si♭", "Si"];
    return { stile: chiave, nome: S.nome, bpm, swing: S.swing, spinta: S.spinta, battute, tono: NOMI[tonica % 12] + (S.minore ? " minore" : "") };
  }
  function nuovoBrano() { brano = componi(); passo = 0; try { chitL.dist.curve = curva(brano.spinta); } catch {} avvisa(); }
  const sedic = () => 60 / brano.bpm / 4;
  function durata(s) { if (brano.swing === 0.5) return sedic(); const ottavo = 60 / brano.bpm / 2, primo = ottavo * 2 * brano.swing; return (s % 4 < 2 ? primo : ottavo * 2 - primo) / 2; }
  function suonaPasso(b, s, t) {
    const d = sedic();
    if (s === 0 && b.crash) COLPO.c(t, b.forza);
    if (b.ultima) { if (s === 0) { chitarra(t, b.r, Q, d * 14, "l", 1); basso(t, b.r - 12 < 33 ? b.r : b.r - 12, d * 12, 1); COLPO.k(t, 1); } return; }
    for (const [p, l, tipo, iv] of CHIT[b.chit](b.modo)) if (p === s) chitarra(t, b.r, iv || Q, l * d * 0.96, tipo, b.forza);
    if (b.sez !== "intro" || brano.stile === "blues") for (const [p, l, x] of BASSO[STILI[brano.stile].basso]()) if (p === s) { let m = b.r - 12 + x; if (m < 33) m += 12; basso(t, m, l * d * 0.92, b.forza); }
    const ritmo = b.sez === "intro" && brano.stile !== "blues" && brano.stile !== "ballata" ? [] : BATT[b.batt]();
    for (const [p, x] of b.riempi ? [...ritmo.filter(([p]) => p < 12), ...RIEMPI] : ritmo) if (p === s) COLPO[x](t, x === "h" || x === "o" ? b.forza * (s % 4 === 0 ? 1 : 0.7) : b.forza);
  }
  function pianifica() {
    if (!A || !suona) return; const fino = A.currentTime + 0.2;
    if (tPasso < A.currentTime - 0.25) tPasso = A.currentTime + 0.05; // tornati da una pausa: si riparte da adesso
    while (tPasso < fino) {
      const bi = Math.floor(passo / 16), s = passo % 16;
      if (!brano || bi >= brano.battute.length) { nuovoBrano(); tPasso += 0.4; continue; }
      try { suonaPasso(brano.battute[bi], s, tPasso); } catch {}
      tPasso += durata(s); passo++;
    }
  }

  /* ---------------- comandi ---------------- */
  async function parti() {
    if (zitta) { riprende = true; return false; } if (!crea()) return false;
    try { if (A.state !== "running") await A.resume(); } catch {}
    if (A.state !== "running") return false;
    if (!suona) { suona = true; if (!brano) nuovoBrano(); tPasso = A.currentTime + 0.08; clearInterval(timer); timer = setInterval(pianifica, 30); pianifica(); avvisa(); }
    return true;
  }
  function ferma() { suona = false; clearInterval(timer); timer = 0; if (A) { const t = A.currentTime; maestro.gain.cancelScheduledValues(t); maestro.gain.setValueAtTime(maestro.gain.value, t); maestro.gain.linearRampToValueAtTime(0.0001, t + 0.25); setTimeout(() => { if (!suona && A && A.state === "running") A.suspend().catch(() => {}); if (maestro) maestro.gain.value = I.vol; }, 320); } avvisa(); }
  let zitta = false, riprende = false;
  function pausa(si) { si = !!si; if (si === zitta) return; zitta = si; if (si) { riprende = suona; if (suona) ferma(); } else if (riprende) { riprende = false; if (I.si) parti(); } }
  function stato() { return { si: I.si, suona, stile: I.stile, vol: I.vol, riff: I.riff, nome: brano?.nome || "", bpm: brano?.bpm || 0, tono: brano?.tono || "", stili: Object.fromEntries(Object.entries(STILI).map(([k, v]) => [k, v.nome])) }; }
  function accendi() { I.si = true; salva(); return parti(); }
  function spegni() { I.si = false; riprende = false; salva(); ferma(); }
  function commuta() { if (suona) spegni(); else accendi(); }
  function imposta(x) {
    Object.assign(I, x); salva();
    if ("vol" in x && maestro) maestro.gain.setTargetAtTime(Math.max(0.0001, I.vol), A.currentTime, 0.05);
    if ("stile" in x && suona) salta(); else avvisa();
  }
  function salta() { if (!A) return; nuovoBrano(); tPasso = A.currentTime + 0.1; }
  async function riff(tipo) {
    if (!I.riff || zitta || !crea()) return; try { if (A.state !== "running") await A.resume(); } catch {}
    if (A.state !== "running") return;
    const t = A.currentTime + 0.05, d = 0.13, su = tipo !== "fine", note = su ? [40, 43, 45, 47, 52] : [52, 50, 47, 43, 40];
    if (suona) { maestro.gain.setTargetAtTime(I.vol * 0.3, A.currentTime, 0.05); maestro.gain.setTargetAtTime(I.vol, t + 2.6, 0.3); }
    riffBus.gain.value = Math.max(0.22, I.vol);
    note.forEach((m, i) => { const ultima = i === note.length - 1; chitarra(t + i * d * 2, m, Q, ultima ? 1.8 : d * 1.8, ultima ? "l" : "a", 1, chitR.ing); });
    COLPO.k(t + 8 * d, 1, battR); COLPO.c(t + 8 * d, 1, battR); if (!suona) setTimeout(() => { if (!suona && A?.state === "running") A.suspend().catch(() => {}); }, 3500);
  }
  function livelli(n = 12) { if (!analisi || !suona) return new Array(n).fill(0); const b = new Uint8Array(analisi.frequencyBinCount); analisi.getByteFrequencyData(b); return Array.from({ length: n }, (_, i) => b[Math.min(b.length - 1, 1 + Math.floor((i * (b.length - 2)) / n))] / 255); }

  /* ---------------- tasto ♪ e primo tocco ---------------- */
  const NOTA = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>';
  function disegnaTasto() {
    const b = opz.tasto && document.querySelector(opz.tasto); if (!b) return;
    b.innerHTML = NOTA + (suona ? "" : '<path d="M3 3l18 18"/>') + "</svg>"; b.setAttribute("aria-pressed", String(suona)); b.classList.toggle("suona", suona);
    b.setAttribute("aria-label", suona ? `Musica rock accesa${brano ? ": " + brano.nome : ""}. Tocca per spegnerla` : "Musica rock spenta. Tocca per accenderla"); b.hidden = false;
  }
  function primoTocco(x) {
    if (sbloccata || (opz.tasto && x?.target?.closest?.(opz.tasto))) return;
    if (!I.si && !I.riff) return; if (!crea()) { sbloccata = true; return; }
    (I.si ? parti() : A.resume().then(() => A.state === "running")).then((ok) => {
      if (!ok && A.state !== "running") return; sbloccata = true;
      if (!I.si) { A.suspend().catch(() => {}); return; }
      let detto = "1"; try { detto = localStorage.getItem(CHIAVE + ".detto"); localStorage.setItem(CHIAVE + ".detto", "1"); } catch {}
      if (!detto) opz.dice?.("Musica rock accesa: tocca ♪ in alto per spegnerla");
    }).catch(() => {});
  }
  function prepara(o = {}) {
    opz = o; ascolta.add(disegnaTasto); disegnaTasto();
    const ins = window.Insieme, mic = ins?.microfono; if (mic) ins.microfono = (si) => { pausa(si); return mic(si); };
    const b = o.tasto && document.querySelector(o.tasto); if (b) b.addEventListener("click", (x) => { x.stopPropagation(); sbloccata = true; commuta(); });
    for (const ev of ["pointerdown", "touchend", "click", "keydown"]) addEventListener(ev, primoTocco, { capture: true, passive: true });
    document.addEventListener("visibilitychange", () => {
      if (!A) return;
      if (document.hidden) { clearInterval(timer); timer = 0; A.suspend().catch(() => {}); }
      else if (suona) A.resume().then(() => { tPasso = A.currentTime + 0.08; clearInterval(timer); timer = setInterval(pianifica, 30); }).catch(() => {});
    });
  }
  window.DamaMusica = { prepara, accendi, spegni, commuta, imposta, salta, pausa, riff, stato, livelli, suCambio: (f) => { ascolta.add(f); return () => ascolta.delete(f); } };
})();
