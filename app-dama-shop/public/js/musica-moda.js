/* I love Bags · MUSICA POP DA PASSERELLA: quattro brani originali di Dama Group (li scrive e li suona strumenti/musica-moda.py,
   nessuna canzone di altri). Il telefono li riproduce soltanto: suonano bene e non scaldano la batteria. Partono al primo tocco
   (prima i browser non lasciano suonare), uno dopo l'altro; si fermano quando l'app va in secondo piano e si spengono con ♪.
   Stessi comandi di musica.js, quella rock delle altre app di Dama Group:
     DamaMusica.prepara({ app: "ilovebags", tasto: "#musica-tasto", dice: (testo) => {} });
   Su iPhone la musica che parte da sola rispetta il tasto silenzioso; se la accendi tu con ♪ si sente comunque. */
(() => {
  "use strict";
  if (window.DamaMusica) return;
  const CHIAVE = "dama.musica", PREDEFINITE = { si: true, vol: 0.7, stile: "auto", riff: true }, V = (document.currentScript?.src.match(/\?v=[\w.]+/) || [""])[0], DOVE = "/m/ilovebags/musica/";
  /* bpm: le borse appese dondolano a tempo; note: le campanelle dei tocchi suonano nella tonalità del brano */
  const BRANI = {
    passerella: { nome: "Passerella", bpm: 122, note: [69, 72, 76, 79, 84] }, vetrina: { nome: "Vetrina", bpm: 116, note: [67, 71, 74, 79, 83] },
    aperitivo: { nome: "Aperitivo", bpm: 104, note: [66, 69, 74, 78, 81] }, copertina: { nome: "Copertina", bpm: 126, note: [69, 73, 76, 81, 85] },
  }, NOMI = Object.keys(BRANI), iphone = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

  let a = null, brano = "", giro = Math.floor(Math.random() * NOMI.length), suona = false, sbloccata = false, zitta = false, riprende = false, opz = {}, A = null, sfuma = 0, male = 0;
  const ascolta = new Set(), avvisa = () => ascolta.forEach((f) => { try { f(stato()); } catch {} });
  const leggi = () => { try { return { ...PREDEFINITE, ...JSON.parse(localStorage.getItem(CHIAVE) || "{}") }; } catch { return { ...PREDEFINITE }; } };
  let I = leggi(); if (!(I.vol >= 0.05)) I.vol = PREDEFINITE.vol;
  const salva = () => { try { localStorage.setItem(CHIAVE, JSON.stringify(I)); } catch {} }, sessione = (t) => { try { if (navigator.audioSession) navigator.audioSession.type = t; } catch {} };

  /* ---------------- il giradischi ---------------- */
  function metti(k) { brano = k; a.src = DOVE + k + ".m4a" + V; try { if (navigator.mediaSession && window.MediaMetadata) navigator.mediaSession.metadata = new MediaMetadata({ title: BRANI[k].nome, artist: "I love Bags", album: "Dama Group", artwork: [{ src: "/m/ilovebags/icona-512.png" + V, sizes: "512x512", type: "image/png" }] }); } catch {} }
  const prossimo = () => (I.stile !== "auto" && BRANI[I.stile] ? I.stile : NOMI[giro++ % NOMI.length]);
  function crea() {
    if (a) return; a = new Audio(); a.preload = "none"; a.setAttribute("playsinline", ""); metti(prossimo());
    a.addEventListener("ended", () => { male = 0; metti(prossimo()); if (suona) a.play().catch(() => ferma()); segna(); avvisa(); });
    a.addEventListener("error", () => { if (!suona) return; if (++male > 2 || I.stile !== "auto") return ferma(); metti(prossimo()); a.play().catch(() => ferma()); });
  }
  /** il volume sale e scende piano; su iPhone lo comandano solo i tasti del telefono, e va bene così */
  function volume(fine, ms, poi) { clearInterval(sfuma); const da = a.volume, t0 = Date.now(); if (!ms || iphone) { try { a.volume = fine; } catch {} poi?.(); return; } sfuma = setInterval(() => { const q = Math.min(1, (Date.now() - t0) / ms); a.volume = da + (fine - da) * q; if (q >= 1) { clearInterval(sfuma); poi?.(); } }, 30); }
  function segna() { const d = document.documentElement; d.classList.toggle("balla", suona && !document.hidden); if (brano) d.style.setProperty("--battito", (120 / BRANI[brano].bpm).toFixed(3) + "s"); }
  async function parti() {
    if (zitta) { riprende = true; return false; } crea(); if (suona && !a.paused) return true; clearInterval(sfuma); if (!iphone) a.volume = 0.02;
    try { await a.play(); } catch { return false; } suona = true; volume(I.vol, 700); segna(); avvisa(); return true;
  }
  function ferma() { const era = suona; suona = false; segna(); if (a && era) volume(0, 260, () => { if (!suona) a.pause(); }); avvisa(); }

  /* ---------------- i tocchi: due campanelle nella tonalità del brano ---------------- */
  const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
  function campana(t, m, v) { const c = A.createOscillator(), q = A.createOscillator(), iq = A.createGain(), g = A.createGain(); c.frequency.value = hz(m); q.frequency.value = hz(m) * 2.01; iq.gain.setValueAtTime(hz(m) * 1.8, t); iq.gain.exponentialRampToValueAtTime(1, t + 0.2); q.connect(iq); iq.connect(c.frequency); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0004, t + 0.55); c.connect(g); g.connect(A.destination); c.start(t); q.start(t); c.stop(t + 0.6); q.stop(t + 0.6); }
  const FIGURE = { cuore: [[2, 0], [4, 0.09]], via: [[2, 0], [0, 0.1]], carrello: [[0, 0], [2, 0.07], [3, 0.14]], festa: [[0, 0], [1, 0.08], [2, 0.16], [3, 0.24], [4, 0.34], [3, 0.5], [4, 0.6]] };
  async function riff(tipo) {
    if (!I.riff || !I.si || zitta) return; const C = window.AudioContext || window.webkitAudioContext; if (!C) return; try { A ||= new C(); if (A.state !== "running") await A.resume(); } catch { return; } if (A.state !== "running") return;
    const n = BRANI[brano || "passerella"].note, t = A.currentTime + 0.02; for (const [i, q] of FIGURE[tipo] || FIGURE.festa) campana(t + q, n[i] + 12, 0.075); clearTimeout(riff.t); riff.t = setTimeout(() => A?.state === "running" && A.suspend().catch(() => {}), 2200);
  }

  /* ---------------- comandi ---------------- */
  function pausa(si) { si = !!si; if (si === zitta) return; zitta = si; if (si) { riprende = suona; if (suona) ferma(); } else if (riprende) { riprende = false; if (I.si) parti(); } }
  function stato() { const b = BRANI[brano]; return { si: I.si, suona, stile: I.stile, vol: I.vol, riff: I.riff, nome: b?.nome || "", bpm: b?.bpm || 0, tono: "", stili: Object.fromEntries(NOMI.map((k) => [k, BRANI[k].nome])) }; }
  function accendi() { I.si = true; salva(); avvisa(); return parti(); }
  function spegni() { I.si = false; riprende = false; salva(); ferma(); }
  function commuta() { if (suona) spegni(); else { sessione("playback"); accendi(); } }
  function salta() { crea(); let k = prossimo(); if (k === brano && I.stile === "auto") k = prossimo(); metti(k); if (suona) a.play().catch(() => ferma()); segna(); avvisa(); return BRANI[k].nome; }
  function imposta(x) { Object.assign(I, x); salva(); if ("vol" in x && a && suona) volume(I.vol, 120); if ("stile" in x && a && brano !== I.stile) salta(); else avvisa(); }
  /** per chi disegna le barrette: salgono e scendono a tempo */
  function livelli(n = 12) { if (!suona || !a) return new Array(n).fill(0); const b = (a.currentTime * BRANI[brano].bpm) / 60, q = b % 1; return Array.from({ length: n }, (_, i) => Math.max(0.08, (1 - q) * (0.9 - 0.5 * (i / n)) * (0.75 + 0.25 * Math.sin(i * 1.7 + Math.floor(b) * 2.1)))); }

  /* ---------------- tasto ♪ e primo tocco ---------------- */
  const NOTA = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>';
  function disegnaTasto() { const b = opz.tasto && document.querySelector(opz.tasto); if (!b) return; b.innerHTML = NOTA + (suona ? "" : '<path d="M3 3l18 18"/>') + "</svg>"; b.setAttribute("aria-pressed", String(suona)); b.classList.toggle("suona", suona); b.setAttribute("aria-label", suona ? `Musica accesa: ${BRANI[brano].nome}. Tocca per spegnerla` : "Musica spenta. Tocca per accenderla"); b.hidden = false; }
  function primoTocco(x) {
    if (sbloccata || !I.si || zitta || navigator.connection?.saveData || (opz.tasto && x?.target?.closest?.(opz.tasto))) return;
    sessione("ambient"); parti().then((ok) => {
      if (!ok || sbloccata) return; sbloccata = true; let detto = "1"; try { detto = localStorage.getItem(CHIAVE + ".detto"); localStorage.setItem(CHIAVE + ".detto", "1"); } catch {}
      if (!detto) opz.dice?.(iphone ? "Musica accesa: si spegne con ♪. Non la senti? Togli il silenzioso" : "Musica accesa: tocca ♪ in alto per spegnerla");
    });
  }
  function prepara(o = {}) {
    opz = o; ascolta.add(disegnaTasto); disegnaTasto(); const ins = window.Insieme, mic = ins?.microfono; if (mic) ins.microfono = (si) => { pausa(si); return mic(si); };
    const b = o.tasto && document.querySelector(o.tasto); if (b) b.addEventListener("click", (x) => { x.stopPropagation(); sbloccata = true; commuta(); });
    for (const ev of ["pointerdown", "touchend", "click", "keydown"]) addEventListener(ev, primoTocco, { capture: true, passive: true });
    document.addEventListener("visibilitychange", () => { if (!a || !suona) return; if (document.hidden) { clearInterval(sfuma); a.pause(); } else a.play().then(() => volume(I.vol, 300)).catch(() => { suona = false; sbloccata = false; avvisa(); }); segna(); });
  }
  window.DamaMusica = { prepara, accendi, spegni, commuta, imposta, salta, pausa, riff, stato, livelli, suCambio: (f) => { ascolta.add(f); return () => ascolta.delete(f); } };
})();
