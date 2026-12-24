/* Messaggi vocali delle app di Dama Group, lato telefono: lo stesso file in tutte le app.
     Vocali.inizia({ via: "/api/vocale", testa: () => ({ Authorization }), invia: async ({ id, sec, onda, testo }, dove) => {} })
     Vocali.tasto(classe, dove)  il pulsante col microfono, da mettere nel modulo della chat ("" se il telefono non può registrare)
     Vocali.registra(dove)       apre la barra e registra; quando si manda chiama invia(vocale, dove)
     Vocali.html(vocale, dopo)   il lettore da mettere dentro un messaggio
   Mentre si registra o si ascolta manda alla pagina l'evento «vocale» con true, poi false: l'app ferma e riprende la sua musica.
   La barra sta fuori dalla pagina dell'app: se arriva un messaggio mentre registri, non si perde niente. */
(() => {
  if (window.Vocali) return;
  const MAX = 120, TACCHE = 36, C = { via: "/api/vocale", testa: () => ({}), invia: null };
  const IC = {
    mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.500 11.500a6.500 6.500 0 0 0 13 0M12 18v3"/>',
    via: '<path d="M4 7h16M10 3.500h4M6.500 7l.8 12.500h9.400L17.500 7M10 11v5M14 11v5"/>', manda: '<path d="M4 12 20 4.500 14.500 20l-3-6.500Z"/>',
    suona: '<path d="M8 5.500v13l11-6.500Z" fill="currentColor"/>', ferma: '<path d="M8.500 5.500v13M15.500 5.500v13" stroke-width="3.600"/>',
  };
  const ic = (n) => `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC[n]}</svg>`;
  const tempo = (s) => Math.floor(s / 60) + ":" + String(Math.floor(s % 60)).padStart(2, "0"), $ = (s, b = document) => b.querySelector(s);
  const STILE = `§.voc button,§.voc-barra button{all:unset;box-sizing:border-box;cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation}§.voc button::before,§.voc button::after,§.voc-barra button::before,§.voc-barra button::after{content:none}
§.voc{display:grid;grid-template-columns:44px minmax(0,1fr) auto;align-items:center;gap:10px;width:var(--voc,min(264px,62vw));padding:2px 0;margin:0}
§.voc .voc-p{width:44px;height:44px;border-radius:50%;display:grid;place-items:center;background:#0b1020;color:#fff}§.voc .voc-p:active{transform:scale(.94)}
§.voc .voc-o{display:flex;align-items:center;gap:clamp(1px,.5vw,2px);height:44px;width:100%;overflow:hidden}§.voc-o i{display:block;flex:1;min-width:1px;max-width:5px;border-radius:3px;background:currentColor;opacity:.34}§.voc-o i.f{opacity:1}
§.voc .voc-d{display:grid;justify-items:end;gap:2px;font-size:13px;font-weight:700;font-variant-numeric:tabular-nums}§.voc .voc-v{font-size:13px;font-weight:800;padding:6px 9px;margin:-2px -4px -4px 0;border-radius:9px;background:#0b10201f}
§.voc.attesa .voc-p svg{animation:vocgira 1s linear infinite}@keyframes vocgira{to{transform:rotate(360deg)}}
§.voc-barra{position:fixed;z-index:2147483000;left:max(10px,env(safe-area-inset-left));right:max(10px,env(safe-area-inset-right));bottom:calc(env(safe-area-inset-bottom) + 12px);max-width:640px;margin:0 auto;box-sizing:border-box;background:#fff;color:#0b1020;border:3px solid #0b1020;border-radius:22px;box-shadow:4px 5px 0 #0b1020;padding:12px;font:600 16px/1.3 system-ui,-apple-system,sans-serif}
.voc-riga{display:grid;grid-template-columns:52px minmax(0,1fr) 52px;gap:12px;align-items:center}§.voc-barra button{width:52px;height:52px;border-radius:50%;border:3px solid #0b1020;display:grid;place-items:center;background:#fff;color:#0b1020}
§.voc-barra .voc-si{background:#0b1020;color:#fff}§.voc-barra button:disabled{opacity:.45;cursor:default}§.voc-barra button:focus-visible,§.voc button:focus-visible{outline:3px solid #ff7a1a;outline-offset:2px}
.voc-stato{display:grid;gap:4px;min-width:0}.voc-su{display:flex;align-items:center;gap:8px;font-variant-numeric:tabular-nums}§.voc-su b{font:800 18px/1.2 system-ui,-apple-system,sans-serif;color:inherit}.voc-punto{flex:none;width:12px;height:12px;border-radius:50%;background:#e5122e;animation:vocbatte 1.1s ease-in-out infinite}.voc-barra.pronto .voc-punto{animation:none;background:#0b8f4d}
@keyframes vocbatte{50%{opacity:.25}}.voc-vivo{display:flex;align-items:center;gap:2px;height:26px;overflow:hidden;justify-content:flex-end}.voc-vivo i{display:block;flex:none;width:3px;border-radius:3px;background:#0b1020}
§.voc-err{margin:10px 2px 0;color:#a3001b;font-size:15px}§.voc-err:empty{display:none}
form:has(>.voc-mic):has(textarea:placeholder-shown)>button:not(.voc-mic),form:has(>.voc-mic):not(:has(textarea:placeholder-shown))>.voc-mic{display:none!important}
@media (prefers-reduced-motion:reduce){.voc-punto,.voc.attesa .voc-p svg{animation:none!important}}`;
  const st = document.createElement("style"); st.textContent = STILE.replaceAll("§", "html:not(#v_):not(#v_) "); document.head.append(st); // più forte degli stili dei pulsanti delle app

  /* ---------- rete: i vocali si caricano e si ascoltano solo con l'accesso dell'app ---------- */
  async function rete(via, o = {}) {
    const c = new AbortController(), t = setTimeout(() => c.abort(), 60000);
    try {
      const r = await fetch(via, { ...o, cache: o.method ? "no-store" : "default", signal: c.signal, headers: { ...C.testa(), ...o.headers } });
      if (!r.ok) { const j = await r.json().catch(() => ({})); throw Object.assign(new Error(j.errore || j.error || "Il server non risponde. Riprova."), { stato: r.status }); }
      return o.method ? await r.json() : await r.blob();
    } catch (e) { if (e.stato) throw e; throw Object.assign(new Error(navigator.onLine ? "Il server non risponde: riprova tra poco. Il vocale è ancora qui." : "Sei senza connessione. Il vocale è ancora qui: riprova quando torna la rete."), { rete: true }); } finally { clearTimeout(t); }
  }

  /* ---------- registrare ---------- */
  const puo = () => !!(window.MediaRecorder && navigator.mediaDevices && navigator.mediaDevices.getUserMedia);
  // prima l'mp4, che si sente su iPhone e su Android; se il telefono non lo sa fare, quello che ha
  const formato = () => ["audio/mp4;codecs=mp4a.40.2", "audio/mp4", "audio/webm;codecs=opus", "audio/webm", "audio/ogg;codecs=opus"].find((x) => MediaRecorder.isTypeSupported(x)) || "";
  // 36 livelli da 0 a z: è il disegno dell'onda, viaggia con il messaggio
  const onda = (l) => { if (!l.length) return ""; const m = Math.max(0.02, ...l); return Array.from({ length: TACCHE }, (_, i) => { const a = Math.floor(i * l.length / TACCHE), b = Math.max(a + 1, Math.floor((i + 1) * l.length / TACCHE)); return Math.round(Math.min(1, Math.max(...l.slice(a, b)) / m) * 35).toString(36); }).join(""); };
  const DOMANDA = { NotAllowedError: "Il microfono è bloccato: aprilo per questa app nelle impostazioni del telefono, poi riprova.", NotFoundError: "Non trovo un microfono su questo apparecchio.", NotReadableError: "Il microfono è occupato da un’altra app o da una chiamata." };
  let R = null; // la registrazione in corso: una alla volta

  async function registra(dove = "") {
    if (R) return; ferma(); const prima = document.activeElement, r = (R = { fase: "chiede", liv: [], ms: 0, blob: null, dove, prima }), B = document.createElement("div"); r.B = B;
    B.className = "voc-barra"; B.setAttribute("role", "dialog"); B.setAttribute("aria-label", "Messaggio vocale");
    B.innerHTML = `<div class="voc-riga"><button type="button" class="voc-no" aria-label="Butta il vocale">${ic("via")}</button><div class="voc-stato"><div class="voc-su"><span class="voc-punto"></span><b class="voc-t">0:00</b><span class="voc-n">Un attimo…</span></div><div class="voc-vivo" aria-hidden="true"></div></div><button type="button" class="voc-si" aria-label="Manda il vocale" disabled>${ic("manda")}</button></div><p class="voc-err" role="alert"></p>`;
    document.body.append(B); $(".voc-no", B).onclick = () => chiudi(r); $(".voc-si", B).onclick = () => spedisci(r); B.onkeydown = (e) => { if (e.key === "Escape") { e.stopPropagation(); chiudi(r); } }; $(".voc-no", B).focus({ preventScroll: true });
    silenzio();
    try { r.flusso = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } }); }
    catch (e) { if (R === r) { nota(r, "Non posso registrare"); errore(r, DOMANDA[e.name] || "Il microfono non parte. Riprova."); r.fase = "male"; } return; }
    if (R !== r) return spegni(r); // ha chiuso mentre il telefono chiedeva il permesso
    try {
      const tipo = formato(), m = (r.m = new MediaRecorder(r.flusso, { ...(tipo && { mimeType: tipo }), audioBitsPerSecond: 40000 })), pezzi = [];
      m.ondataavailable = (e) => { if (e.data && e.data.size) pezzi.push(e.data); }; m.onerror = () => basta(r);
      m.onstop = () => { r.blob = new Blob(pezzi, { type: (m.mimeType || tipo || "audio/mp4").split(";")[0] }); spegni(r); r.finito && r.finito(); };
      r.flusso.getTracks().forEach((t) => { t.onended = () => basta(r); }); m.start(1000); r.da = performance.now(); r.fase = "registra"; nota(r, "Parla pure"); $(".voc-si", B).disabled = false; ascolta(r);
      r.giro = setInterval(() => { r.ms = performance.now() - r.da; $(".voc-t", B).textContent = tempo(r.ms / 1000); if (r.ms >= MAX * 1000) basta(r); else if (r.ms > (MAX - 15) * 1000) nota(r, "Ancora pochi secondi"); }, 200);
    } catch { spegni(r); r.fase = "male"; nota(r, "Non posso registrare"); errore(r, "Questo telefono non registra dall’app."); }
  }
  function ascolta(r) { // il disegno dell'onda; se non va, il vocale si registra lo stesso
    try {
      const A = window.AudioContext || window.webkitAudioContext; r.ac = new A(); const an = r.ac.createAnalyser(); an.fftSize = 1024; r.ac.createMediaStreamSource(r.flusso).connect(an); r.ac.resume && r.ac.resume().catch(() => {});
      const d = new Uint8Array(an.fftSize), V = $(".voc-vivo", r.B);
      r.orecchio = setInterval(() => { an.getByteTimeDomainData(d); let s = 0; for (const x of d) s += ((x - 128) / 128) ** 2; const l = Math.sqrt(s / d.length); r.liv.push(l); const i = document.createElement("i"); i.style.height = Math.max(3, Math.min(26, l * 130)) + "px"; V.append(i); if (V.childElementCount > 90) V.firstChild.remove(); }, 90);
    } catch {}
  }
  const nota = (r, t) => { $(".voc-n", r.B).textContent = t; }, errore = (r, t) => { $(".voc-err", r.B).textContent = t; };
  function spegni(r) { clearInterval(r.giro); clearInterval(r.orecchio); r.flusso && r.flusso.getTracks().forEach((t) => { t.onended = null; t.stop(); }); if (r.ac && r.ac.state !== "closed") r.ac.close().catch(() => {}); }
  /** smette di registrare e tiene il vocale pronto */
  function basta(r) { if (r.fase !== "registra") return r.fermato || Promise.resolve(); r.fase = "pronto"; r.ms = performance.now() - r.da; clearInterval(r.giro); r.B.classList.add("pronto"); nota(r, "Pronto da mandare"); return (r.fermato = new Promise((ok) => { r.finito = ok; try { r.m.stop(); } catch { spegni(r); ok(); } })); }
  function chiudi(r) { if (R !== r) return; R = null; if (r.fase === "registra") basta(r); else spegni(r); r.B.remove(); silenzio(); try { r.prima && r.prima.isConnected && r.prima.focus({ preventScroll: true }); } catch {} }
  async function spedisci(r) {
    if (r.manda) return; r.manda = true; const si = $(".voc-si", r.B); si.disabled = true; errore(r, ""); await basta(r); if (R !== r) return;
    if (r.ms < 700 || !r.blob || r.blob.size < 200) { nota(r, "Troppo corto"); errore(r, "Il vocale è troppo corto: buttalo e registralo di nuovo."); r.manda = false; return; }
    nota(r, "Lo mando…");
    try { const { id } = r.id ? r : await rete(C.via, { method: "POST", headers: { "Content-Type": r.blob.type }, body: r.blob }); r.id = id; pronti.set(id, URL.createObjectURL(r.blob)); const sec = Math.max(1, Math.round(r.ms / 1000)); await C.invia({ id, sec, onda: onda(r.liv), testo: `🎤 Messaggio vocale (${tempo(sec)})` }, r.dove); chiudi(r); }
    catch (e) { if (R !== r) return; r.manda = false; si.disabled = false; nota(r, "Non è partito"); errore(r, (e && e.message) || "Non è partito: controlla la connessione e riprova. Il vocale è ancora qui."); }
  }
  // se l'app va dietro o arriva una chiamata, quello che hai detto resta pronto
  document.addEventListener("visibilitychange", () => { if (document.hidden && R && R.fase === "registra") basta(R); });

  /* ---------- la musica dell'app si ferma, e riprende quando hai finito ---------- */
  let zitti = false, dopo = 0; const occupato = () => !!R || P.attesa || !!(A && !A.paused);
  const di = (si) => { if (zitti === si) return; zitti = si; try { window.Insieme && Insieme.microfono && Insieme.microfono(si); } catch {} try { if (si && navigator.audioSession) navigator.audioSession.type = "auto"; } catch {} dispatchEvent(new CustomEvent("vocale", { detail: si })); };
  function silenzio() { clearTimeout(dopo); if (occupato()) di(true); else dopo = setTimeout(() => { if (!occupato()) di(false); }, 700); }

  /* ---------- ascoltare ---------- */
  const pronti = new Map(), P = { id: "", sec: 0, passo: 1, attesa: false }; let A = null;
  const muto = () => { const n = 800, b = new ArrayBuffer(44 + n), v = new DataView(b), s = (o, t) => [...t].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0))); s(0, "RIFF"); v.setUint32(4, 36 + n, true); s(8, "WAVEfmt "); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, 8000, true); v.setUint32(28, 8000, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true); s(36, "data"); v.setUint32(40, n, true); new Uint8Array(b, 44).fill(128); return URL.createObjectURL(new Blob([b], { type: "audio/wav" })); };
  function lettore() {
    if (A) return A; A = new Audio(); A.preload = "auto"; A.muto = muto();
    A.ontimeupdate = disegna; A.onplay = A.onpause = () => { disegna(); silenzio(); }; A.onended = () => { if (A.src !== A.muto) { const id = P.id; P.id = ""; disegna(id); prossimo(id); silenzio(); } }; return A;
  }
  const quanto = (id) => (P.id === id && A && A.src !== A.muto ? Math.min(1, A.currentTime / (Number.isFinite(A.duration) && A.duration > 0 ? A.duration : P.sec || 1)) : 0), suona = (id) => P.id === id && A && !A.paused && A.src !== A.muto;
  function disegna(altro) { for (const id of new Set([P.id, typeof altro === "string" ? altro : ""])) if (id) for (const e of document.querySelectorAll(`[data-voc="${CSS.escape(id)}"]`)) {
    const q = quanto(id), s = suona(id), n = e.querySelectorAll(".voc-o i"); e.classList.toggle("attesa", P.id === id && P.attesa); const b = $(".voc-p", e); if (b.dataset.s !== String(s)) { b.dataset.s = String(s); b.innerHTML = ic(s ? "ferma" : "suona"); b.setAttribute("aria-label", s ? "Metti in pausa" : "Ascolta il vocale"); }
    n.forEach((x, i) => x.classList.toggle("f", q > 0 && i / n.length < q)); $(".voc-s", e).textContent = tempo(q > 0 ? q * e.dataset.sec : +e.dataset.sec); $(".voc-v", e).textContent = P.passo + "×";
  } }
  async function apri(id, sec, da = 0) {
    const a = lettore(); if (P.id === id && !P.attesa && a.src !== a.muto) { if (a.paused) { a.play().catch(() => {}); } else a.pause(); return; }
    const prima = P.id; P.id = id; P.sec = sec; P.attesa = !pronti.has(id); a.pause(); silenzio();
    if (P.attesa) { a.src = a.muto; a.play().catch(() => {}); } // su iPhone l'audio parte solo se comincia mentre tocchi
    disegna(prima);
    try { if (!pronti.has(id)) { const b = await rete(C.via + "/" + id); if (pronti.size > 60) { const [k, u] = pronti.entries().next().value; URL.revokeObjectURL(u); pronti.delete(k); } pronti.set(id, URL.createObjectURL(b)); } if (P.id !== id) return; P.attesa = false; a.src = pronti.get(id); a.playbackRate = a.defaultPlaybackRate = P.passo; await a.play(); if (da) a.currentTime = da * sec; }
    catch (e) { if (P.id !== id || (e && e.name === "AbortError")) return; P.attesa = false; P.id = ""; disegna(id); silenzio(); for (const x of document.querySelectorAll(`[data-voc="${CSS.escape(id)}"] .voc-s`)) x.textContent = e && e.stato === 404 ? "non c’è più" : "riprova"; }
  }
  // finito uno, parte quello dopo se non l'hai ancora sentito in questa apertura dell'app, come su WhatsApp
  const sentiti = new Set(); function prossimo(id) { sentiti.add(id); const l = [...document.querySelectorAll("[data-voc]")], i = l.findIndex((x) => x.dataset.voc === id), n = l[i + 1]; if (i >= 0 && n && !sentiti.has(n.dataset.voc) && n.dataset.dopo === "1") apri(n.dataset.voc, +n.dataset.sec); }
  const ferma = () => { if (A && !A.paused) A.pause(); };
  document.addEventListener("click", (e) => {
    const m = e.target.closest && e.target.closest("[data-voc-mic]"); if (m) { e.preventDefault(); registra(m.dataset.vocMic); return; }
    const b = e.target.closest && e.target.closest(".voc button"); if (!b) return; const v = b.closest("[data-voc]"); e.preventDefault(); e.stopPropagation(); const id = v.dataset.voc, sec = +v.dataset.sec;
    if (b.classList.contains("voc-v")) { P.passo = P.passo === 1 ? 1.5 : P.passo === 1.5 ? 2 : 1; if (A) A.playbackRate = A.defaultPlaybackRate = P.passo; document.querySelectorAll(".voc-v").forEach((x) => { x.textContent = P.passo + "×"; }); return; }
    if (b.classList.contains("voc-o")) { const q = e.detail ? Math.max(0, Math.min(0.98, (e.clientX - b.getBoundingClientRect().left) / b.offsetWidth)) : 0; if (P.id === id && A && !P.attesa) { A.currentTime = q * sec; if (A.paused) A.play().catch(() => {}); } else apri(id, sec, q); return; }
    apri(id, sec);
  }, true);
  /** il lettore, già nello stato giusto: le app ridisegnano la chat anche mentre ascolti. dopo: true = può partire da solo dopo quello prima */
  function html(v, dopo) {
    if (!v || !/^[a-f0-9]{32}\.(m4a|webm|ogg)$/.test(v.id)) return ""; const sec = Math.max(1, Math.min(125, +v.sec || 1)), l = /^[0-9a-z]+$/.test(v.onda || "") ? v.onda : "8".repeat(TACCHE), q = quanto(v.id), s = suona(v.id);
    return `<div class="voc${P.id === v.id && P.attesa ? " attesa" : ""}" data-voc="${v.id}" data-sec="${sec}" data-dopo="${dopo ? 1 : 0}"><button type="button" class="voc-p" data-s="${s}" aria-label="${s ? "Metti in pausa" : "Ascolta il vocale"}">${ic(s ? "ferma" : "suona")}</button><button type="button" class="voc-o" tabindex="-1" aria-label="Vai a un punto del vocale">${[...l].map((c, i) => `<i style="height:${Math.round(4 + parseInt(c, 36) / 35 * 26)}px"${q > 0 && i / l.length < q ? ' class="f"' : ""}></i>`).join("")}</button><span class="voc-d"><span class="voc-s">${tempo(q > 0 ? q * sec : sec)}</span><button type="button" class="voc-v" aria-label="Velocità">${P.passo}×</button></span></div>`;
  }
  window.Vocali = { versione: "1.0.0", MAX, inizia: (o) => Object.assign(C, o), puo, registra, html, ferma, icona: () => ic("mic"), tasto: (classe = "", dove = "") => (puo() ? `<button type="button" class="voc-mic ${classe}" data-voc-mic="${String(dove).replace(/[^\w-]/g, "")}" aria-label="Registra un messaggio vocale">${ic("mic")}</button>` : ""), inCorso: () => !!R };
})();
