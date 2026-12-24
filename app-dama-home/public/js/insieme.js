/* Parte comune delle app Dama: lo stesso file in tutte le app. Va caricato dopo colori.js, di cui usa finestra e colori.
   Profilo con foto, musica e suoni al tocco, PIN o password dimenticati, telefoni collegati, sicurezza.
   L'app dice solo come si chiama, dove salvare e chi è entrato. I pulsanti si collegano da soli con data-insieme="…". */
(() => {
  const e = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  let C = null, S = null, W = null, vista = "", dati = {}, foto = null, giro = 0;
  const chiave = (k) => `insieme.${C.app}.${k}`;
  const leggi = (k) => { try { return localStorage.getItem(chiave(k)); } catch { return null; } };
  const scrivi = (k, v) => { try { localStorage.setItem(chiave(k), v); } catch {} };
  const pin = () => (C.segreto === "password" ? "password" : "PIN"), nuovoS = () => (C.segreto === "password" ? "nuova" : "nuovo"), ilS = () => (C.segreto === "password" ? "la password" : "il PIN");
  const quando = (t) => { const d = new Date(t), m = Math.round((Date.now() - t) / 6e4), g = (x) => new Date(x).setHours(0, 0, 0, 0), n = Math.round((g(Date.now()) - g(t)) / 864e5), h = d.toLocaleTimeString("it-IT", { hour: "2-digit", minute: "2-digit" }); return m < 3 ? "adesso" : !n ? "oggi alle " + h : n === 1 ? "ieri alle " + h : n < 7 ? `${n} giorni fa` : d.toLocaleDateString("it-IT", { day: "numeric", month: "long" }); };
  const DIS = {
    camera: '<path d="M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13.5" r="3.6"/>', note: '<path d="M9 18V6l11-2v12"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>', dito: '<path d="M9 11V5a2 2 0 0 1 4 0v5l5 1.3a2.4 2.4 0 0 1 1.8 2.8l-.9 4.4A3 3 0 0 1 16 21h-3.6a3 3 0 0 1-2.4-1.2L6 14.5a1.7 1.7 0 0 1 2.6-2.1z"/>', colori: '<path d="M12 3a9 9 0 1 0 0 18c1.5 0 2-1 1.5-2.2-.6-1.5.4-2.8 2-2.8H18a3 3 0 0 0 3-3c0-5.5-4-10-9-10z"/><circle cx="7.5" cy="12" r="1"/><circle cx="10" cy="7.7" r="1"/><circle cx="15" cy="7.7" r="1"/>',
    tel: '<rect x="6" y="2.5" width="12" height="19" rx="2.5"/><path d="M10.5 18.5h3"/>', chiave: '<circle cx="8" cy="15" r="4.5"/><path d="M11.3 11.7 20 3m-3.5 3.5 3 3M14 9l2 2"/>', scudo: '<path d="M12 3 5 5.5V11c0 5 3 8.3 7 10 4-1.7 7-5 7-10V5.5z"/><path d="m9 11.7 2.2 2.3L15.3 9.5"/>', posta: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3.5 7 8.5 6.5L20.5 7"/>', persona: '<circle cx="12" cy="8" r="4"/><path d="M4.5 21c.6-4.5 3.5-7 7.5-7s6.9 2.5 7.5 7"/>',
    suona: '<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z"/><path d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a7.8 7.8 0 0 1 0 11"/>', tace: '<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z"/><path d="m16 9.5 5 5m0-5-5 5"/>', esci: '<path d="M14 4H6a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h8M10 12h11m-4-4 4 4-4 4"/>', altro: '<path d="M4 7h16M4 12h16M4 17h10"/>',
  };
  /* gli indirizzi veri li dice il server: se se ne aggiunge uno si riconosce da solo, e quello di prima continua a valere */
  const noti = () => { try { const v = JSON.parse(leggi("indirizzi")); return Array.isArray(v?.tutti) && v.tutti.length ? v : null; } catch { return null; } };
  const segnaIndirizzi = (v) => { if (Array.isArray(v?.tutti) && v.tutti.length) scrivi("indirizzi", JSON.stringify({ vero: String(v.vero || ""), tutti: v.tutti.map(String).slice(0, 8) })); };
  const indirizzo = () => noti()?.vero || C.indirizzo;
  const ic = (n, s = 24) => `<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${DIS[n] || DIS.altro}</svg>`;
  const iniziali = (n) => String(n || "").trim().split(/\s+/).slice(0, 2).map((x) => [...x][0] || "").join("").toUpperCase() || "?";
  const cerchio = (u) => (u?.foto ? `<img src="${e(u.foto)}" alt="" decoding="sync">` : `<b>${e(u?.iniziali || iniziali(u?.nome))}</b>`);

  /* ================= suoni al tocco: brevi, piano, fatti al momento (nessun file da scaricare) ================= */
  let ctx = null, uscita = null, ultimo = 0, giraMusica = null, brano = null, spento = 0, zitta = false;
  // [da Hz, a Hz, parte, dura, forza, onda]
  const NOTE = { tocco: [[540, 780, 0, 0.05, 0.2]], vai: [[620, 660, 0, 0.045, 0.16], [930, 990, 0.045, 0.07, 0.15]], si: [[660, 680, 0, 0.05, 0.16], [990, 1010, 0.06, 0.09, 0.16]], no: [[560, 400, 0, 0.08, 0.17]], via: [[320, 150, 0, 0.13, 0.2, "triangle"]], fatto: [[523, 523, 0, 0.08, 0.14], [659, 659, 0.07, 0.08, 0.14], [784, 784, 0.14, 0.18, 0.15]] };
  const vuole = (k) => leggi(k) !== "no"; // accesi da soli, finché non li spegni tu
  const muto = () => zitta || !!C.muto?.();
  const toccoSi = () => (C.tocchi?.acceso ? !!C.tocchi.acceso() : vuole("tocco"));
  const musicaSi = () => (C.musica?.acceso ? !!C.musica.acceso() : vuole("musica"));
  function apriAudio(voluto) {
    try {
      const T = window.AudioContext || window.webkitAudioContext; if (!T) return null;
      if (!ctx) { ctx = new T({ latencyHint: "interactive" }); uscita = ctx.createGain(); uscita.gain.value = 0.55; uscita.connect(ctx.destination); }
      // da solo rispetta il tasto del silenzioso e la musica di altre app; se tocchi tu «Musica», si sente comunque
      if (navigator.audioSession && (voluto || navigator.audioSession.type === "auto")) try { navigator.audioSession.type = voluto ? "playback" : "ambient"; } catch {}
      if (ctx.state !== "running") ctx.resume().catch(() => {}); return ctx;
    } catch { return null; }
  }
  function suona(nome) {
    if (!toccoSi() || muto() || document.hidden) return; if (C.tocchi?.suona) return void C.tocchi.suona(nome); const c = apriAudio(); if (!c || !NOTE[nome]) return;
    const via = () => { const t0 = c.currentTime + 0.004; for (const [a, b, da, dura, forza, onda] of NOTE[nome]) { const o = c.createOscillator(), g = c.createGain(), t = t0 + da; o.type = onda || "sine"; o.frequency.setValueAtTime(a, t); o.frequency.exponentialRampToValueAtTime(b, t + dura); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(forza, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + dura + 0.05); o.connect(g); g.connect(uscita); o.start(t); o.stop(t + dura + 0.07); } };
    if (c.state === "running") via(); else c.resume().then(via).catch(() => {});
  }
  const TOCCABILI = "button,a[href],[role=button],[role=tab],[role=switch],[role=radio],summary,select,input[type=checkbox],input[type=radio],[data-tocco]";
  function daSuonare(x) {
    const el = x.composedPath?.()[0]?.closest?.(TOCCABILI); if (!el || el.disabled || el.getAttribute("aria-disabled") === "true") return "";
    if (el.dataset.tocco) return el.dataset.tocco; const n = (el.getAttribute("aria-label") || el.textContent || "").trim();
    if (el.type === "checkbox") return el.checked ? "si" : "no"; if ("x" in el.dataset || /^(chiudi|annulla|indietro|✕|×)/i.test(n)) return "no"; if (/^(elimina|cancella|togli|scollega|svuota)\b/i.test(n)) return "via";
    if (el.closest("nav,[role=tablist]") || el.type === "submit") return "vai"; return "tocco";
  }
  /* musica: l'app può averne una sua (musica.acceso e musica.metti) o dare solo un file (musica.file) */
  async function partiMusica(voluto) {
    if (!C.musica?.file || giraMusica || !vuole("musica") || document.hidden || muto()) return; const c = apriAudio(voluto); if (!c) return; const segno = (giraMusica = {});
    try {
      brano = brano || fetch(C.musica.file).then((r) => { if (!r.ok) throw Error("audio"); return r.arrayBuffer(); }).then((b) => new Promise((ok, no) => { const p = c.decodeAudioData(b, ok, no); p?.then?.(ok, no); })); const b = await brano;
      if (giraMusica !== segno) return; const s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.loop = true; if (C.musica.fine) { s.loopStart = C.musica.inizio || 0; s.loopEnd = C.musica.fine; }
      g.gain.value = 0; g.gain.linearRampToValueAtTime(C.musica.volume ?? 0.4, c.currentTime + 1.2); s.connect(g); g.connect(c.destination); s.start(0, C.musica.inizio || 0); Object.assign(segno, { s, g });
    } catch { brano = null; if (giraMusica === segno) giraMusica = null; }
  }
  function fermaMusica() { const m = giraMusica; giraMusica = null; if (m?.s) try { m.g.gain.cancelScheduledValues(ctx.currentTime); m.g.gain.setTargetAtTime(0, ctx.currentTime, 0.05); m.s.stop(ctx.currentTime + 0.3); } catch {} }
  /** mentre si registra o si detta: niente musica né suoni, e l'iPhone lascia libero il microfono */
  function microfono(si) { zitta = !!si; if (si) fermaMusica(); try { if (navigator.audioSession) navigator.audioSession.type = si || !ctx ? "auto" : "ambient"; } catch {} if (!si && ctx) partiMusica(); }
  function mettiMusica(si) { scrivi("musica", si ? "si" : "no"); if (C.musica?.metti) C.musica.metti(si); else if (si) partiMusica(true); else fermaMusica(); }
  function mettiTocco(si) { scrivi("tocco", si ? "si" : "no"); C.tocchi?.metti?.(si); }
  const audioSi = () => (!!C.musica && musicaSi()) || toccoSi();
  /** il pulsante unico: un tocco e l'app sta zitta, un altro e torna tutto */
  function audio(si) { if (C.musica) mettiMusica(si); mettiTocco(si); segnaAudio(); if (si) suona("si"); }
  function segnaAudio() { const si = audioSi(); for (const b of document.querySelectorAll('[data-insieme="audio"]')) { b.setAttribute("aria-pressed", String(si)); b.setAttribute("aria-label", si ? "Spegni musica e suoni" : "Accendi musica e suoni"); b.title = si ? "Musica e suoni accesi" : "Musica e suoni spenti"; const i = b.querySelector(".ins-ic") || b; i.innerHTML = ic(si ? "suona" : "tace", 24); } }

  /* ================= la finestra ================= */
  const STILE = `.su{display:grid;place-items:center;flex:none;width:46px;height:46px;border-radius:50%;border:3px solid var(--k);background:#fff;color:#0b1020;padding:0}.su[hidden]{display:none}.su svg{transform:rotate(180deg)}
p{margin:0 0 12px;line-height:1.45}.t2{color:var(--x-testo2)}
.io{display:flex;align-items:center;gap:16px;margin:4px 0 18px}.av{position:relative;flex:none;width:104px;height:104px;border-radius:50%;border:4px solid var(--k);background:var(--x-av,var(--x-main));color:var(--x-sav,var(--x-su-main));padding:0;box-shadow:4px 5px 0 var(--k)}.av b{font:400 42px/1 TITOLO,FONT,sans-serif}.av img{width:100%;height:100%;object-fit:cover;border-radius:50%;display:block}.av i{position:absolute;right:-6px;bottom:-4px;width:42px;height:42px;border-radius:50%;border:3px solid var(--k);background:var(--x-sole);color:var(--x-su-sole);display:grid;place-items:center}
.io div{min-width:0}.io strong{display:block;font:400 28px/1.1 TITOLO,FONT,sans-serif;letter-spacing:.02em;overflow-wrap:anywhere}.io span{display:block;color:var(--x-testo2);margin:3px 0 9px}
.b{display:inline-flex;align-items:center;justify-content:center;gap:9px;min-height:48px;padding:9px 16px;border:3px solid var(--k);border-radius:14px;background:#fff;color:#0b1020;font-weight:700;line-height:1.15;text-decoration:none;text-align:center;box-shadow:3px 4px 0 var(--k);touch-action:manipulation;cursor:pointer}.b.p{background:var(--x-main);color:var(--x-su-main);width:100%;min-height:54px;font-size:18px}.b.g{background:var(--x-sole);color:var(--x-su-sole)}.b.r{background:#b3142f;color:#fff}.b:disabled{opacity:.55}.b.w{width:100%}.fila{display:flex;flex-wrap:wrap;gap:10px;margin:14px 0 0}.fila .b{flex:1 1 140px}.fila.col{display:grid}
.l>button,.l>a{display:flex;align-items:center;gap:12px;width:100%;min-height:62px;padding:9px 14px;border:0;background:none;text-align:left;text-decoration:none;color:inherit}.l>*+button,.l>*+a,.l>*+label{border-top:2.5px solid var(--k)}.l svg{flex:none}.l .f{margin-left:auto;width:11px;height:11px;flex:none;border:solid var(--x-testo);border-width:3px 3px 0 0;transform:rotate(45deg);margin-right:4px}.l em{flex:none;font-style:normal;font-weight:800;background:#d3173c;color:#fff;border:2.5px solid var(--k);border-radius:99px;min-width:30px;text-align:center;padding:1px 7px}
input.i{appearance:none;-webkit-appearance:none;flex:none;width:62px;height:36px;border:3px solid var(--k);border-radius:99px;background:#fff;margin:0;position:relative;cursor:pointer;transition:background .15s}input.i::before{content:"";position:absolute;left:3px;top:3px;width:24px;height:24px;border-radius:50%;background:#0b1020;transition:transform .15s}input.i:checked{background:#3ddc84}input.i:checked::before{transform:translateX(26px)}
form{display:block;margin:0}.k{display:block;margin:0 0 14px;font-weight:700}.k input,.k select{display:block;width:100%;margin-top:6px;min-height:54px;border:3px solid var(--k);border-radius:14px;background:#fff;color:#0b1020;font-size:18px;font-weight:600;padding:8px 14px;appearance:none;-webkit-appearance:none}.k select{padding-right:44px;background:#fff url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%230b1020' stroke-width='3.4' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m5 9 7 7 7-7'/%3E%3C/svg%3E") right 14px center/20px 20px no-repeat}.k input.cod{font:700 25px/1 ui-monospace,Menlo,monospace;letter-spacing:.12em;text-transform:uppercase;text-align:center}.k small{display:block;font-weight:500;color:var(--x-testo2);margin-top:5px}
.er{min-height:1.4em;margin:10px 0 0;font-weight:700;color:var(--x-rosso);text-align:center}.er:empty{min-height:0;margin:0}
.q{border:3px solid var(--k);border-radius:18px;background:var(--x-piano);box-shadow:4px 5px 0 var(--k);padding:14px;margin:0 0 16px}.q strong{font-size:19px;overflow-wrap:anywhere}.q p{margin:3px 0 0;overflow-wrap:anywhere}.att{display:block;margin:11px 0 0;padding:9px 12px;border:2.5px solid var(--k);border-radius:12px;background:var(--x-sole);color:var(--x-su-sole);font-weight:700;line-height:1.3}.att.r{background:#b3142f;color:#fff}.att.v{background:#3ddc84;color:#0b1020}.cd{margin:12px 0 0;padding:11px;border:3px dashed var(--k);border-radius:14px;background:#fff;color:#0b1020;text-align:center;font:700 29px/1.1 ui-monospace,Menlo,monospace;letter-spacing:.1em;user-select:all;-webkit-user-select:all}
ol,ul{margin:0;padding:0;list-style:none;display:grid;gap:12px}li{display:flex;gap:12px;align-items:flex-start;border:3px solid var(--k);border-radius:16px;background:var(--x-piano);box-shadow:3px 4px 0 var(--k);padding:12px 14px;line-height:1.4}li svg{flex:none;margin-top:1px}li b{overflow-wrap:anywhere}
.rit{position:relative;width:min(100%,360px);aspect-ratio:1;margin:0 auto 14px;border:4px solid var(--k);border-radius:22px;overflow:hidden;background:#0b1020;touch-action:none;cursor:grab}.rit canvas{width:100%;height:100%;display:block}.rit i{position:absolute;inset:0;border-radius:50%;box-shadow:0 0 0 999px #05071999;outline:3px solid #fff;outline-offset:-3px;pointer-events:none}input[type=range]{width:100%;height:44px;margin:0 0 10px;accent-color:var(--x-main)}
.dest{font-size:21px;font-weight:800;overflow-wrap:anywhere;text-align:center;margin:4px 0 14px}`;
  const $ = (s) => W.R.querySelector(s);
  function mostra(v, d = {}, piano) {
    if (!W) { W = Colori.finestra("insieme-dama", "Profilo", STILE); W.R.querySelector("header").insertAdjacentHTML("afterbegin", `<button type="button" class="su" data-su aria-label="Indietro">${'<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg>'}</button>`); W.R.addEventListener("click", tocca); W.R.addEventListener("submit", manda); W.R.addEventListener("change", cambiato); W.R.addEventListener("input", (x) => x.target.dataset.z !== undefined && zooma(+x.target.value)); W.D.addEventListener("close", () => { foto?.libera?.(); foto = null; C.chiuso?.(); }); }
    vista = v; dati = d; const [t, corpo, prima] = VISTE[v](d); W.R.querySelector("h2").textContent = t; W.D.setAttribute("aria-label", t); const su = $("[data-su]"); su.hidden = !prima; su.dataset.su = prima || "";
    const y = W.main.scrollTop; W.main.innerHTML = corpo; if (piano) W.main.scrollTop = y; else W.apri(); if (v === "ritaglio") dipingi();
  }
  const freccia = '<i class="f"></i>', voce = (i, t, s, d, n) => `<button type="button" ${d}>${ic(i)}<span>${t}${s ? `<small>${s}</small>` : ""}</span>${n ? `<em>${n}</em>` : ""}${freccia}</button>`;
  const interruttore = (i, t, s, k, si) => `<label>${ic(i)}<span>${t}${s ? `<small>${s}</small>` : ""}</span><input class="i" type="checkbox" role="switch" data-i="${k}"${si ? " checked" : ""}></label>`;
  const campo = (n, l, a, s = "") => `<label class="k">${l}<input name="${n}" required ${a}>${s ? `<small>${s}</small>` : ""}</label>`;
  const campoS = (n, l, comp) => campo(n, l, `type="password" autocomplete="${comp}" ${C.segreto === "password" ? 'minlength="8" maxlength="200"' : 'inputmode="numeric" pattern="[0-9]{6}" maxlength="6"'}`);
  const dimenticati = () => (C.segreto === "password" ? "Password dimenticate" : "PIN dimenticati"), richieste = () => S?.richieste || [], nTel = () => S?.telefoni?.length || 0;
  const altri = () => (noti()?.tutti || []).filter((h) => h !== indirizzo()).slice(0, 3);
  const VISTE = {
    profilo() {
      const u = C.io() || {}, righe = C.righe?.() || [], n = richieste().length;
      const riga = (r, i) => voce(r.ic || "altro", e(r.t), r.s ? e(r.s) : "", `data-r="${i}"`);
      return ["Profilo", `<div class="io"><button type="button" class="av" data-v="foto" aria-label="${u.foto ? "Cambia la foto" : "Metti la tua foto"}"${u.colore ? ` style="--x-av:${e(u.colore)};--x-sav:${Colori.conti.su(u.colore)}"` : ""}>${cerchio(u)}<i>${ic("camera", 22)}</i></button><div><strong>${e(u.nome)}</strong><span>${e(u.ruolo || "")}</span><button type="button" class="b g" data-v="foto">${u.foto ? "Cambia foto" : "Metti la tua foto"}</button></div></div>
${righe.length ? `<div class="l">${righe.map(riga).join("")}</div>` : ""}<h3>Suoni e colori</h3><div class="l">${C.musica ? interruttore("note", "Musica", "Parte da sola al primo tocco", "musica", musicaSi()) : ""}${interruttore("dito", "Suoni al tocco", "", "tocco", toccoSi())}${C.colori === false ? "" : voce("colori", "Colori", "Scegli quelli che ti piacciono", "data-colori")}</div>
<h3>Sicurezza</h3><div class="l">${richieste().length || S?.richieste ? voce("posta", dimenticati(), n ? (n === 1 ? "Una persona aspetta" : n + " persone aspettano") : "Nessuna richiesta", 'data-v="richieste"', n) : ""}${voce("tel", "Telefoni collegati", nTel() > 1 ? `${nTel()} con il tuo profilo` : "Solo questo", 'data-v="telefoni"')}${C.cambia ? voce("chiave", `Cambia ${ilS()}`, "", 'data-v="cambia"') : ""}${voce("scudo", "Riconosci l’app vera", "Per non farti imbrogliare", 'data-v="vera"')}</div>
${C.esci ? `<div class="fila"><button type="button" class="b w" data-esci>${ic("esci")}Esci da questo telefono</button></div>` : ""}`, ""];
    },
    foto() {
      const u = C.io() || {};
      return ["La tua foto", `<div class="io" style="flex-direction:column;text-align:center"><div class="av" style="width:190px;height:190px;display:grid;place-items:center;${u.colore ? `--x-av:${e(u.colore)};--x-sav:${Colori.conti.su(u.colore)}` : ""}">${cerchio(u)}</div></div><button type="button" class="b p" data-scegli>${ic("camera")}${u.foto ? "Scegli un’altra foto" : "Scegli o scatta una foto"}</button>${u.foto ? '<div class="fila"><button type="button" class="b w" data-togli-foto>Togli la foto</button></div>' : ""}<input type="file" accept="image/*" hidden data-file><p class="er" role="alert"></p><p class="t2" style="margin-top:14px">La vedono le persone che usano ${e(C.nome)}.</p>`, "profilo"];
    },
    ritaglio: () => ["Sistema la foto", `<p class="t2" style="text-align:center">Spostala con il dito, ingrandiscila con la barra.</p><div class="rit"><canvas width="720" height="720"></canvas><i></i></div><input type="range" min="1" max="4" step="0.01" value="${foto?.z || 1}" data-z aria-label="Ingrandisci"><button type="button" class="b p" data-usa>Usa questa foto</button><p class="er" role="alert"></p>`, "foto"],
    telefoni() {
      const T = S?.telefoni || [];
      return ["Telefoni collegati", `<p>Qui il tuo profilo è aperto adesso. Se non ne riconosci uno, scollegalo e cambia ${ilS()}.</p>${T.map((t) => `<div class="q"><strong>${e(t.nome)}</strong><p class="t2">${t.questo ? "Lo stai usando adesso" : "Ultima volta: " + quando(t.vista)}</p>${t.questo ? "" : `<div class="fila"><button type="button" class="b w" data-stacca="${e(t.id)}">Scollega</button></div>`}</div>`).join("")}${T.length > 2 ? '<button type="button" class="b r w" data-stacca="altri">Scollega tutti gli altri</button>' : ""}<p class="er" role="alert"></p>`, "profilo"];
    },
    cambia: () => [`Cambia ${ilS()}`, `<form data-f="cambia" autocomplete="off">${campoS("v", C.segreto === "password" ? "Password di adesso" : "PIN di adesso", "current-password")}${campoS("n", `${C.segreto === "password" ? "Password nuova" : "PIN nuovo"}`, "new-password")}${campoS("r", "Scrivi di nuovo quello nuovo".replace("quello nuovo", C.segreto === "password" ? "la password nuova" : "il PIN nuovo"), "new-password")}<button class="b p">Salva</button><p class="er" role="alert"></p></form><p class="t2" style="margin-top:12px">Gli altri telefoni dovranno entrare di nuovo.</p>`, "profilo"],
    vera: (d) => ["L’app vera", `<ul>${[["scudo", `L’indirizzo giusto è <b>${e(indirizzo())}</b>${altri().length ? `. Vale anche ${altri().map((h) => `<b>${e(h)}</b>`).join(" e ")}` : ""}. Guardalo prima di scrivere ${ilS()}.`], ["chiave", `Nessuno ti chiede mai ${ilS()} o un codice, né al telefono né su WhatsApp né per email. Nemmeno chi gestisce l’app.`], ...(S?.email || dati.email || C.email ? [["posta", `Le istruzioni per rientrare arrivano solo da <b>${e(S?.email || d.email || C.email)}</b>.`]] : []), ["tel", "Apri l’app dalla sua icona. Se un messaggio ti manda un link strano, non toccarlo."]].map(([i, t]) => `<li>${ic(i)}<span>${t}</span></li>`).join("")}</ul>`, C.io() ? "profilo" : d.da || ""],
    dimenticato: (d) => [C.segreto === "password" ? "Password dimenticata" : "PIN dimenticato", `<p>Scrivi chi sei e la tua email: chi gestisce l’app ti manda le istruzioni per rientrare.</p><form data-f="chiedi">${C.persone?.()?.length ? `<label class="k">Chi sei<select name="chi" required><option value="">Scegli il tuo nome</option>${C.persone().map((p) => `<option${d.chi === p ? " selected" : ""}>${e(p)}</option>`).join("")}</select></label>` : campo("chi", C.chi || "Il tuo nome", `type="text" autocomplete="username" autocapitalize="none" spellcheck="false" maxlength="60" value="${e(d.chi || "")}"`)}${campo("email", "La tua email", `type="email" autocomplete="email" autocapitalize="none" spellcheck="false" maxlength="120" value="${e(d.email || "")}"`)}<button class="b p">Chiedi le istruzioni</button><p class="er" role="alert"></p></form><div class="fila"><button type="button" class="b w" data-v="codice">Ho già il codice</button></div>`, ""],
    inviata: (d) => ["Richiesta inviata", `<ul><li>${ic("posta")}<span>Le istruzioni arrivano a <b>${e(d.a)}</b>${d.email ? `. Le manda solo <b>${e(d.email)}</b>` : ""}.</span></li><li>${ic("scudo")}<span>Dentro c’è un codice. Non darlo a nessuno.</span></li></ul><div class="fila col">${d.email ? `<a class="b p" data-sicuro href="${e(posta(d.email, `${C.nome}: ${pin()} dimenticat${C.segreto === "password" ? "a" : "o"}`, `Ciao,\nsono ${d.chi} e non riesco a entrare in ${C.nome}.\nMandami le istruzioni a ${d.a}\n\nGrazie`))}">${ic("posta")}Avvisa anche per email</a>` : ""}<button type="button" class="b w" data-v="codice">Ho il codice</button></div>`, "dimenticato"],
    codice: () => ["Rientra", `<form data-f="nuovo" autocomplete="off">${campo("codice", "Codice ricevuto per email", 'class="cod" type="text" autocomplete="one-time-code" autocapitalize="characters" spellcheck="false" maxlength="11" placeholder="ABCD-EFGH"')}${campoS("n", C.segreto === "password" ? "Scegli la password nuova" : "Scegli il PIN nuovo", "new-password")}${campoS("r", C.segreto === "password" ? "Scrivila di nuovo" : "Scrivilo di nuovo", "new-password")}<button class="b p">Salva ed entra</button><p class="er" role="alert"></p></form>`, C.io() ? "" : "dimenticato"],
    fatto: (d) => ["Fatto", `<ul><li>${ic("scudo")}<span>${C.segreto === "password" ? "La password nuova è salvata" : "Il PIN nuovo è salvato"}${d.nome ? `, ${e(d.nome)}` : ""}. Adesso entra.</span></li>${d.utente ? `<li>${ic("persona")}<span>Il tuo nome utente è <b>${e(d.utente)}</b>.</span></li>` : ""}</ul><div class="fila"><button type="button" class="b p" data-x>Entra</button></div>`, ""],
    richieste() {
      const R = richieste();
      return [dimenticati(), R.length ? R.map((r) => `<div class="q" data-req="${e(r.id)}"><strong>${e(r.nome || r.chi)}</strong><p>${e(r.email)}</p><p class="t2">${quando(r.creato)}${r.nome && r.nome.toLowerCase() !== r.chi.toLowerCase() ? ` · ha scritto «${e(r.chi)}»` : ""}</p>${r.nome ? "" : `<label class="k" style="margin:12px 0 0">Di chi è?<select data-di><option value="">Scegli il profilo</option>${(C.profili?.() || []).map((p) => `<option value="${e(p.id)}">${e(p.nome)}</option>`).join("")}</select></label>`}
<span class="att${r.solita < 0 ? " r" : r.solita ? " v" : ""}">${r.solita < 0 ? "Email diversa dall’ultima volta: chiama prima di mandare il codice." : r.solita ? "È la stessa email dell’ultima volta." : "Prima senti a voce la persona: deve confermarti che è stata lei."}</span>${dati.id === r.id && dati.codice ? istruzioni(r, dati) : `<div class="fila"><button type="button" class="b g" data-codice="${e(r.id)}">${r.scade ? "Fai un codice nuovo" : "Prepara le istruzioni"}</button><button type="button" class="b" data-via="${e(r.id)}">Elimina</button></div>${r.scade ? `<p class="t2" style="margin-top:9px">Ha già un codice, vale fino a ${quandoScade(r.scade)}.</p>` : ""}`}<p class="er" role="alert"></p></div>`).join("") : `<p>Nessuna richiesta. Quando qualcuno dimentica ${ilS()}, la trovi qui.</p>`, "profilo"];
    },
    accesso: (d) => ["Nuovo accesso", `<p>Il tuo profilo è stato aperto da un altro dispositivo.</p><div class="q"><strong>${e(d.nome)}</strong><p class="t2">${quando(d.quando)}</p></div><p>Sei tu?</p><div class="fila"><button type="button" class="b g" data-mio="${e(d.id)}">Sì, sono io</button><button type="button" class="b r" data-intruso="${e(d.sessione)}">No, scollegalo</button></div><p class="er" role="alert"></p>`, ""],
    fuori: (d) => ["Esci dall’app", `<p>Questo link apre un altro sito:</p><p class="dest">${e(d.host)}</p>${/xn--/.test(d.host) ? '<span class="att r" style="margin-bottom:14px">Il nome usa lettere strane che imitano quelle vere: meglio non aprirlo.</span>' : ""}<p>Non scrivere lì ${ilS()} di ${e(C.nome)}.</p><div class="fila"><a class="b g" data-sicuro data-x href="${e(d.url)}" target="_blank" rel="noopener noreferrer">Apri il sito</a><button type="button" class="b" data-x>Resta qui</button></div>`, ""],
  };
  const quandoScade = (t) => new Date(t).toLocaleDateString("it-IT", { weekday: "long", day: "numeric", month: "long" });
  const posta = (a, t, x) => `mailto:${encodeURIComponent(a).replace("%40", "@")}?subject=${encodeURIComponent(t)}&body=${encodeURIComponent(x)}`;
  const telefonino = /iPhone|iPad|Android/.test(navigator.userAgent);
  function istruzioni(r, d) {
    const t = `${C.nome}: come rientrare`, x = `Ciao ${d.nome},\n\necco come scegliere ${C.segreto === "password" ? "la password nuova" : "il PIN nuovo"} di ${C.nome}:\n\n1. Apri l'app dalla sua icona, oppure vai su ${indirizzo()}\n2. Tocca «${C.segreto === "password" ? "Password dimenticata?" : "PIN dimenticato?"}» e poi «Ho già il codice»\n3. Scrivi il codice ${d.codice}\n4. Scegli ${C.segreto === "password" ? "la password nuova" : "il PIN nuovo"}${d.utente ? `\n\nIl tuo nome utente è: ${d.utente}` : ""}\n\nIl codice vale fino a ${quandoScade(d.scade)} e si usa una volta sola. Non darlo a nessuno: nessuno te lo chiederà mai.\nSe non l'hai chiesto tu, non fare niente e avvisami.\n\n${C.io()?.nome || ""}`.trim(); testoMail = x;
    const gm = telefonino ? `googlegmail:///co?to=${encodeURIComponent(r.email)}&subject=${encodeURIComponent(t)}&body=${encodeURIComponent(x)}` : `https://mail.google.com/mail/?${S.email ? `authuser=${encodeURIComponent(S.email)}&` : ""}view=cm&fs=1&to=${encodeURIComponent(r.email)}&su=${encodeURIComponent(t)}&body=${encodeURIComponent(x)}`;
    return `<div class="cd">${e(d.codice)}</div><p class="t2" style="margin-top:9px">L’email è già scritta: controlla che parta da ${S.email ? `<b>${e(S.email)}</b>` : "la tua posta"} e tocca Invia.</p><div class="fila"><a class="b g" data-sicuro href="${e(gm)}"${telefonino ? "" : ' target="_blank" rel="noopener noreferrer"'}>${ic("posta")}Apri in Gmail</a><a class="b" data-sicuro href="${e(posta(r.email, t, x))}">Apri in Mail</a><button type="button" class="b" data-copia>Copia il testo</button></div>`;
  }
  let testoMail = "";

  /* ================= foto: si sposta e si ingrandisce prima di salvarla ================= */
  async function apriFoto(file) {
    const er = $(".er"); er.textContent = ""; try {
      if (file.size > 40e6) throw Error("Foto troppo pesante: scegline un’altra"); let b, libera = () => {};
      try { b = await createImageBitmap(file, { imageOrientation: "from-image" }); libera = () => b.close?.(); } catch { b = await new Promise((ok, no) => { const i = new Image(), u = URL.createObjectURL(file); libera = () => URL.revokeObjectURL(u); i.onload = () => ok(i); i.onerror = () => no(Error("Questa foto non si apre: provane un’altra")); i.src = u; }); }
      const w = b.width || b.naturalWidth, h = b.height || b.naturalHeight; if (!w || !h) throw Error("Questa foto non si apre: provane un’altra"); foto?.libera?.(); foto = { b, w, h, z: 1, x: w / 2, y: h / 2, libera }; mostra("ritaglio"); prendi();
    } catch (x) { $(".er").textContent = x.message; }
  }
  const lato = () => Math.min(foto.w, foto.h) / foto.z; // quanta foto si vede, in punti della foto
  function ferma() { const m = lato() / 2; foto.x = Math.min(foto.w - m, Math.max(m, foto.x)); foto.y = Math.min(foto.h - m, Math.max(m, foto.y)); }
  function dipingi(c = $(".rit canvas")) { if (!foto || !c) return; ferma(); const l = lato(), g = c.getContext("2d"); g.imageSmoothingQuality = "high"; g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(foto.b, foto.x - l / 2, foto.y - l / 2, l, l, 0, 0, c.width, c.height); }
  function zooma(z) { if (!foto) return; foto.z = Math.min(4, Math.max(1, z)); dipingi(); }
  function prendi() {
    const q = $(".rit"), dita = new Map(); let passo = 0;
    const giu = (x) => { q.setPointerCapture?.(x.pointerId); dita.set(x.pointerId, [x.clientX, x.clientY]); passo = 0; }, su = (x) => { dita.delete(x.pointerId); passo = 0; };
    q.addEventListener("pointerdown", giu); for (const t of ["pointerup", "pointercancel"]) q.addEventListener(t, su);
    q.addEventListener("pointermove", (x) => {
      const p = dita.get(x.pointerId); if (!p || !foto) return; const k = lato() / q.clientWidth, n = [x.clientX, x.clientY];
      if (dita.size === 1) { foto.x -= (n[0] - p[0]) * k; foto.y -= (n[1] - p[1]) * k; } dita.set(x.pointerId, n);
      if (dita.size === 2) { const [a, b] = [...dita.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (passo) { foto.z = Math.min(4, Math.max(1, (foto.z * d) / passo)); $("[data-z]").value = foto.z; } passo = d; } dipingi();
    });
  }
  async function usaFoto() {
    const c = document.createElement("canvas"); c.width = c.height = 512; dipingi(c); let q = 0.86, b;
    do { b = await new Promise((r) => c.toBlob(r, "image/jpeg", q)); q -= 0.12; } while (b && b.size > 180e3 && q > 0.4); if (!b) throw Error("Non riesco a preparare la foto: provane un’altra");
    const u = await new Promise((r) => { const f = new FileReader(); f.onload = () => r(f.result); f.readAsDataURL(b); }); await C.foto.salva(b, u);
  }

  /* ================= tocchi dentro la finestra ================= */
  const prova = async (b, f, dove) => { const er = dove || $(".er"); if (b.disabled) return; b.disabled = true; if (er) er.textContent = ""; try { await f(); } catch (x) { const n = dove?.isConnected ? dove : $(".er"); if (n) n.textContent = x.message || "Non ha funzionato: riprova"; } finally { b.disabled = false; } };
  async function tocca(x) {
    const b = x.target.closest("button,a"); if (!b) return; const d = b.dataset, box = b.closest(".q")?.querySelector(".er");
    if (d.su) return mostra(d.su); if (d.v) { mostra(d.v, d.v === "codice" ? dati : {}); if (["telefoni", "richieste"].includes(d.v)) aggiorna(); return; } if ("colori" in d) { W.chiudi(); return Colori.apri(); } if (d.r) { const r = C.righe()[+d.r]; W.chiudi(); return r.fai(); }
    if ("scegli" in d) return $("[data-file]").click(); if ("esci" in d) { W.chiudi(); return C.esci(); }
    if ("usa" in d) return prova(b, async () => { b.textContent = "Salvo…"; try { await usaFoto(); suona("fatto"); disegna(); mostra("profilo"); } finally { b.textContent = "Usa questa foto"; } });
    if ("togliFoto" in d) return prova(b, async () => { await C.foto.togli(); disegna(); mostra("foto"); });
    if (d.stacca) return prova(b, async () => { await C.api("POST", "/api/insieme/scollega", { id: d.stacca }); await aggiorna(); mostra("telefoni", {}, true); });
    if (d.codice) return prova(b, async () => { const di = b.closest(".q").querySelector("[data-di]"); if (di && !di.value) throw Error("Scegli di chi è la richiesta"); const r = await C.api("POST", "/api/insieme/codice", { id: d.codice, uid: di?.value }); await aggiorna(); mostra("richieste", { id: d.codice, ...r }, true); }, box);
    if (d.via) return prova(b, async () => { await C.api("POST", "/api/insieme/togli", { id: d.via }); await aggiorna(); mostra("richieste", {}, true); }, box);
    if ("copia" in d) return prova(b, async () => { await navigator.clipboard.writeText(testoMail); b.textContent = "Copiato"; }, box);
    if (d.mio) return prova(b, async () => { await C.api("POST", "/api/insieme/visto", { id: d.mio }); S.accessi = S.accessi.filter((a) => a.id !== d.mio); W.chiudi(); });
    if (d.intruso) return prova(b, async () => { await C.api("POST", "/api/insieme/scollega", { id: d.intruso }); await aggiorna(); mostra(C.cambia ? "cambia" : "telefoni"); });
  }
  async function manda(x) {
    x.preventDefault(); const f = x.target, b = f.querySelector("button"), v = Object.fromEntries(new FormData(f)), er = f.querySelector(".er"); if (v.r !== undefined && v.n !== v.r) { er.textContent = C.segreto === "password" ? "Le due password nuove non sono uguali" : "I due PIN nuovi non sono uguali"; return; }
    await prova(b, async () => {
      if (f.dataset.f === "chiedi") { const r = await C.api("POST", "/api/insieme/dimenticato", { chi: v.chi, email: v.email }); mostra("inviata", { chi: v.chi, a: v.email.trim(), email: r.email }); }
      else if (f.dataset.f === "nuovo") { const r = await C.api("POST", "/api/insieme/nuovo", { codice: v.codice, segreto: v.n }); suona("fatto"); mostra("fatto", r); C.rientrato?.(r); }
      else if (f.dataset.f === "cambia") { await C.cambia(v.v, v.n); suona("fatto"); await aggiorna(); mostra("profilo"); C.dice?.(C.segreto === "password" ? "Password cambiata" : "PIN cambiato"); }
    }, er);
  }
  function cambiato(x) { const d = x.target.dataset; if (d.i === "musica") { mettiMusica(x.target.checked); segnaAudio(); } else if (d.i === "tocco") { mettiTocco(x.target.checked); segnaAudio(); if (x.target.checked) suona("si"); } else if ("file" in d && x.target.files[0]) apriFoto(x.target.files[0]); }

  /* ================= sulla pagina ================= */
  /** l'avatar da toccare nella testata: <button class="ins-av" data-insieme="profilo"></button> */
  function disegna() { const u = C.io(); for (const b of document.querySelectorAll(".ins-av")) { const h = u ? cerchio(u) : "", n = richieste().length + (S?.accessi?.length || 0); if (b.dataset.h !== h) { b.dataset.h = h; b.innerHTML = h; } b.toggleAttribute("data-n", !!u && n > 0); if (n) b.dataset.n = n; b.setAttribute("aria-label", n ? `Profilo, ${n} da vedere` : "Profilo"); if (u?.colore && !u.foto) { b.style.setProperty("--ins-c", u.colore); b.style.setProperty("--ins-s", Colori.conti.su(u.colore)); } else { b.style.removeProperty("--ins-c"); b.style.removeProperty("--ins-s"); } } segnaAudio(); }
  const FOGLIO = `.ins-av{position:relative;flex:none;width:44px;height:44px;padding:0;border:3px solid var(--k,#0b1020);border-radius:50%;background:var(--ins-c,var(--main,#ff7a1a));color:var(--ins-s,var(--su-main,#0b1020));display:inline-grid;place-items:center;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent}.ins-av img{width:100%;height:100%;border-radius:50%;object-fit:cover;display:block}.ins-av b{font-size:17px;line-height:1;font-weight:700}.ins-av[data-n]::after{content:attr(data-n);position:absolute;top:-8px;right:-8px;min-width:22px;height:22px;padding:0 5px;box-sizing:border-box;border-radius:99px;border:2.5px solid var(--k,#0b1020);background:#d3173c;color:#fff;font:800 13px/17px system-ui,sans-serif}
.ins-au{flex:none;width:44px;height:44px;padding:0;border:3px solid var(--k,#0b1020);border-radius:50%;background:#fff;color:#0b1020;display:inline-grid;place-items:center;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent}.ins-au[aria-pressed=false]{background:#d5d8e3;color:#4a5068}.ins-av:active,.ins-au:active{transform:translateY(2px)}.ins-av:focus-visible,.ins-au:focus-visible{outline:3px solid #38c6f4;outline-offset:2px}
.ins-piede{display:flex;flex-wrap:wrap;justify-content:center;gap:4px 18px;margin:14px auto 0;max-width:420px}.ins-piede button{border:0;background:none;color:inherit;font:inherit;font-weight:700;min-height:44px;padding:6px 8px;text-decoration:underline;text-underline-offset:4px;text-decoration-thickness:2px;cursor:pointer;touch-action:manipulation}
.ins-falsa{position:fixed;inset:0;z-index:2147483000;overflow:auto;background:#b3142f;color:#fff;font:600 20px/1.45 system-ui,sans-serif;padding:calc(40px + env(safe-area-inset-top,0px)) 24px 40px;text-align:center}.ins-falsa h1{font-size:32px;line-height:1.15;margin:0 0 16px;color:#fff}.ins-falsa a{display:inline-block;margin:18px 0;padding:14px 22px;border-radius:14px;background:#fff;color:#0b1020;font-weight:800;text-decoration:none}.ins-falsa button{display:block;margin:26px auto 0;border:0;background:none;color:#fff;font:inherit;font-size:16px;text-decoration:underline;min-height:44px}`;
  function stile() { try { const s = new CSSStyleSheet(); s.replaceSync(FOGLIO); document.adoptedStyleSheets = [...document.adoptedStyleSheets, s]; } catch { const s = document.createElement("style"); s.textContent = FOGLIO; document.head.append(s); } }
  /** se la pagina sta su un indirizzo che il server non riconosce, prima di tutto si avvisa. Senza rete si riprova quando torna */
  async function vera() {
    const h = location.hostname, casa = h === C.indirizzo || /^(localhost|127\.0\.0\.1|\[::1\])$/.test(h) || (C.ospiti || []).includes(h) || leggi("ospite") === h; let r, j = null;
    try { r = await fetch("/api/insieme/indirizzi", { cache: "no-store" }); } catch { addEventListener("online", vera, { once: true }); return; } try { if (r.ok) j = await r.json(); } catch {} segnaIndirizzi(j); if (casa || j?.tutti?.includes?.(h) || document.querySelector(".ins-falsa")) return;
    const d = document.createElement("div"); d.className = "ins-falsa"; d.setAttribute("role", "alertdialog"); d.innerHTML = `<h1>Attenzione: questa non è ${e(C.nome)}</h1><p>L’indirizzo vero è <b>${e(C.indirizzo)}</b>, questo invece è <b>${e(h)}</b>.</p><p>Non scrivere qui ${ilS()}.</p><a href="https://${e(C.indirizzo)}" rel="noreferrer">Apri l’app vera</a><button type="button">So cosa faccio, continua</button>`; d.querySelector("button").onclick = () => { scrivi("ospite", h); d.remove(); }; document.body.append(d);
  }
  const FIDATI = /(^|\.)(wa\.me|whatsapp\.com|google\.com|google\.it|goo\.gl|apple\.com|paypal\.me|paypal\.com|claude\.ai|chatgpt\.com|t\.me|railway\.com|railway\.app|openstreetmap\.org)$/;
  function linkFuori(x) {
    const a = x.composedPath?.().find((n) => n.tagName === "A" && n.href); if (!a || "sicuro" in a.dataset || x.defaultPrevented) return; let u; try { u = new URL(a.href, location.href); } catch { return; }
    if (!/^https?:$/.test(u.protocol) || u.host === location.host || a.hasAttribute("download") || (u.protocol === "https:" && FIDATI.test(u.hostname) && !(/\.railway\.app$/.test(u.hostname) && !(C.sorelle || []).includes(u.hostname))) || (C.fidati || []).includes(u.hostname)) return;
    x.preventDefault(); x.stopPropagation(); mostra("fuori", { host: u.hostname, url: u.href });
  }
  async function aggiorna() { if (!C.io()) { S = null; disegna(); return; } try { S = await C.api("GET", "/api/insieme"); } catch { return; } segnaIndirizzi(S.indirizzi); disegna(); if (W?.D.open) { if (["profilo", "telefoni"].includes(vista) || (vista === "richieste" && !dati.codice && !W.R.activeElement?.matches("select"))) mostra(vista, dati, true); } else if (S.accessi?.length && !document.querySelector("dialog[open]") && !muto() && !C.occupato?.()) mostra("accesso", S.accessi[0]); }

  window.Insieme = {
    /** subito, nella pagina: chi è l'app e che cosa sa fare */
    prepara(c) {
      C = c; if (!leggi("tel")) scrivi("tel", Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, "0")).join("")); stile();
      addEventListener("click", linkFuori, true);
      addEventListener("click", (x) => {
        const b = x.composedPath?.().find((n) => n.dataset?.insieme), t = Date.now();
        if (b?.dataset.insieme !== "audio") { const n = daSuonare(x); if (n && t - ultimo > 45) { ultimo = t; suona(n); } if (C.musica?.file) partiMusica(); }
        if (!b) return; x.preventDefault(); const k = b.dataset.insieme; if (k === "audio") audio(!audioSi()); else if (k === "colori") Colori.apri(); else if (k === "profilo" && !C.io()) return; else if (VISTE[k]) { mostra(k, k === "dimenticato" ? { chi: b.dataset.chi || "" } : k === "vera" ? { da: "" } : {}); if (["profilo", "telefoni", "richieste"].includes(k)) aggiorna(); }
      }, true);
      document.addEventListener("visibilitychange", () => { if (document.hidden) { fermaMusica(); spento = Date.now(); ctx?.suspend?.().catch(() => {}); } else { if (ctx) ctx.resume().catch(() => {}); if (C.musica?.file && ctx) partiMusica(); if (Date.now() - spento > 2e4) aggiorna(); } });
      const via = () => { vera(); disegna(); }; if (document.body) via(); else addEventListener("DOMContentLoaded", via); return this;
    },
    /** quando si sa chi è entrato (e a ogni accesso o uscita) */
    entrato() { clearInterval(giro); disegna(); if (C.io()) { aggiorna(); giro = setInterval(() => document.hidden || aggiorna(), 9e4); } else { S = null; if (W?.D.open && ["profilo", "foto", "ritaglio", "telefoni", "cambia", "richieste", "accesso"].includes(vista)) W.chiudi(); } return this; }, // chi è stato scollegato da lontano non resta con le sue finestre aperte
    /** l'indirizzo da scrivere quando si condivide l'app: il dominio tuo, se c'è */
    get indirizzo() { return indirizzo(); },
    /** da mandare con l'accesso: serve a riconoscere un telefono già usato */
    get telefono() { return leggi("tel") || ""; },
    /** sotto il PIN, nella pagina d'ingresso */
    piede: (chi = "") => `<div class="ins-piede"><button type="button" data-insieme="dimenticato"${chi ? ` data-chi="${e(chi)}"` : ""}>${C.segreto === "password" ? "Password dimenticata?" : "PIN dimenticato?"}</button><button type="button" data-insieme="vera">È l’app vera?</button></div>`,
    apri: mostra, aggiorna, disegna, suona, microfono, get muto() { return muto(); }, musica: { acceso: musicaSi, ferma: fermaMusica, riparti: () => partiMusica() }, get stato() { return S; }, get audio() { return audioSi(); }, metti: audio,
  };
})();
