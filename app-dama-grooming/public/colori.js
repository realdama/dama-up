/* Colori delle app Dama: lo stesso file in tutte le app.
   Tavolozze pronte, tre colori a scelta (sfondo, principale, evidenza) e un colore per ogni scheda.
   Il testo diventa da solo chiaro o scuro, così si legge sempre. L'app dice solo i nomi delle sue variabili e dove salvare. */
(() => {
  /* ---- colore: conti in OKLCH, dove «più chiaro» vuol dire davvero più chiaro ---- */
  const lin = (c) => ((c /= 255) <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  const gam = (c) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);
  const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const lch = (h) => {
    const [r, g, b] = rgb(h).map(lin), l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
    const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
    return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, Math.hypot(A, B), Math.atan2(B, A)];
  };
  const grezzo = (L, C, H) => {
    const a = C * Math.cos(H), b = C * Math.sin(H), l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3, m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3, s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
    return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s];
  };
  const fa = (L, C, H) => {
    L = Math.min(1, Math.max(0, L)); let v = grezzo(L, C, H), g = 0; // se il colore non esiste sullo schermo, meno acceso ma stessa luce
    while (v.some((x) => x < -0.0005 || x > 1.0005) && g++ < 40) v = grezzo(L, (C *= 0.94), H);
    return "#" + v.map((x) => Math.round(255 * gam(Math.min(1, Math.max(0, x)))).toString(16).padStart(2, "0")).join("");
  };
  const luce = (h) => { const [r, g, b] = rgb(h).map(lin); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const contrasto = (a, b) => { const x = luce(a), y = luce(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const INK = "#0b1020", BIANCO = "#ffffff", okHex = (h) => typeof h === "string" && /^#[0-9a-f]{6}$/i.test(h);
  /** testo da mettere sopra un colore: bianco o quasi nero, quello che si legge meglio */
  const su = (h) => (contrasto(BIANCO, h) > contrasto(INK, h) ? BIANCO : INK);
  /** lo stesso colore, spostato quel tanto che basta perché il testo sopra si legga */
  const pieno = (h, min = 4.6, t = su(h)) => { let [L, C, H] = lch(h), g = 0; while (contrasto(t, h) < min && g++ < 60) h = fa((L += t === INK ? 0.008 : -0.008), C, H); return h; };
  /** un colore usato come testo: si schiarisce o si scurisce finché si legge su tutti gli sfondi dati */
  const scritto = (h, sfondi, min) => { let [L, C, H] = lch(h), g = 0; const d = luce(sfondi[0]) < 0.19 ? 0.012 : -0.012, ok = () => sfondi.every((s) => contrasto(h, s) >= min); while (!ok() && g++ < 90) h = fa((L += d), L > 0.93 || L < 0.12 ? C * 0.5 : C, H); return h; };
  const buio = (h) => luce(h) < 0.19;

  /* ---- tavolozze pronte: s = sfondo scuro, c = sfondo chiaro, m = principale, a = evidenza, d = dettagli ---- */
  const PRONTE = {
    work: { n: "Dama Work", s: "#14235f", c: "#ffe6a6", m: "#ff7a1a", a: "#ffd21f", d: "#38c6f4" },
    arancio: { n: "Arancio", s: "#3a1a08", c: "#ffe4c4", m: "#ff8a1f", a: "#ffd83d", d: "#4fd1ff" },
    bosco: { n: "Bosco", s: "#0d3b2b", c: "#e2f5cf", m: "#45d483", a: "#ffd83d", d: "#7fd4ff" },
    mare: { n: "Mare", s: "#073b57", c: "#d3f3ff", m: "#25cfc8", a: "#ffe14d", d: "#ff9d8a" },
    viola: { n: "Viola", s: "#33146b", c: "#efe2ff", m: "#b07bff", a: "#ffd83d", d: "#5fe3ff" },
    rosa: { n: "Rosa", s: "#5a1042", c: "#ffe0f0", m: "#ff77ba", a: "#ffe14d", d: "#7fe3ff" },
    rosso: { n: "Rosso", s: "#4d0c18", c: "#ffe3dc", m: "#ff5f52", a: "#ffd21f", d: "#7fd4ff" },
    notte: { n: "Notte", s: "#15181f", c: "#eceff5", m: "#ffd21f", a: "#38c6f4", d: "#ff8a7a" },
  };

  /* ---- dai pochi colori scelti a tutti quelli che servono ---- */
  function ruoli(v, scuro, C) {
    const P = tav(v, C), [, , Hs] = lch(okHex(v.f) && buio(v.f) ? v.f : P.s); // C.min: quanto deve staccare il bianco dallo sfondo scuro, per le app con veli chiari sopra
    const sf = (vuoi) => { if (okHex(v.f)) { if (buio(v.f) === vuoi) return pieno(v.f, (vuoi && C.min) || 4.6, vuoi ? BIANCO : INK); const [, Cf, Hf] = lch(v.f); return vuoi ? fa(0.29, Math.min(Cf, 0.12), Hf) : fa(0.93, Math.min(Cf, 0.075), okHex(v.a) ? lch(v.a)[2] : Hf); } return vuoi ? P.s : P.c; };
    const fondo = sf(scuro), notte = sf(true), [L, Cr, H] = lch(fondo), [Ln, Cn, Hn] = lch(notte), r = { fondo };
    r.k = scuro ? fa(Math.min(0.15, L * 0.5), Math.min(Cr * 0.45, 0.05), H) : INK;
    if (scuro) {
      const verso = contrasto(BIANCO, fa(L + 0.13, Cr, H)) >= 5.4 ? 1 : -1;
      r.piano = fa(L + 0.065 * verso, Cr * 1.08, H); r.piano2 = fa(L + 0.125 * verso, Cr * 1.1, H); r.piano3 = fa(L + 0.215 * verso, Cr * 1.15, H); r.testo = BIANCO;
      r.testo2 = scritto(fa(0.885, Math.min(Cr * 0.45, 0.055), H), [fondo, r.piano, r.piano2], 5.2);
    } else {
      r.piano = BIANCO; r.piano2 = fa(0.965, Math.min(Cr * 0.5, 0.045), H); r.piano3 = fa(0.885, Math.min(Cr * 1.4, 0.13), H); r.testo = INK;
      r.testo2 = scritto(fa(0.43, 0.04, Hs), [fondo, r.piano, r.piano2], 5.4);
    }
    const sfondi = [r.piano, fondo, r.piano2], t = (h, m = 4.8) => scritto(h, sfondi, m);
    r.main = pieno(okHex(v.m) ? v.m : P.m); r.suMain = su(r.main); r.mainT = t(!okHex(v.m) && P.t ? P.t : r.main);
    r.sole = pieno(okHex(v.a) ? v.a : P.a); r.suSole = su(r.sole); r.soleT = t(r.sole);
    r.cielo = pieno(P.d); r.suCielo = su(r.cielo); r.cieloT = t(r.cielo);
    r.verde = t(scuro ? "#5ff0b0" : "#0b6b43"); r.rosso = t(scuro ? "#ff9d95" : "#b3142f"); r.giallo = t(scuro ? "#ffd83d" : "#7a4e00");
    r.barra = fa(0.17, Math.min(Cn * 0.35, 0.035), Hn); r.suBarra = BIANCO; r.suBarra2 = fa(0.905, Math.min(Cn * 0.28, 0.035), Hn); r.soleB = scritto(r.sole, [r.barra], 4.8);
    r.notte = fa(Math.min(Ln + 0.15, 0.47), Math.min(Cn * 1.6 + 0.02, 0.2), Hn); r.notte2 = fa(Math.min(Math.max(Ln - 0.03, 0.2), 0.32), Math.min(Cn, 0.14), Hn); // schermata d'ingresso: sempre scura
    r.punto = scuro ? "#ffffff12" : r.k + "12"; return r;
  }
  const tutte = (C) => ({ ...(C.mia ? { [C.serie]: C.mia } : {}), ...PRONTE });
  const tav = (v, C) => { const T = tutte(C); return T[v.p] || T[C.serie]; };
  /** quello che arriva da fuori si controlla sempre */
  const pulisci = (v) => {
    const o = { q: Number.isFinite(v?.q) ? v.q : 0 }; if (!v || typeof v !== "object") return o;
    if (typeof v.p === "string" && /^[a-z]{2,12}$/.test(v.p)) o.p = v.p; if (["chiaro", "scuro"].includes(v.t)) o.t = v.t;
    for (const k of ["f", "m", "a"]) if (okHex(v[k])) o[k] = v[k].toLowerCase();
    if (v.s && typeof v.s === "object") { const s = {}; for (const [k, h] of Object.entries(v.s).slice(0, 40)) if (/^[a-z0-9]{1,16}$/i.test(k) && okHex(h)) s[k] = h.toLowerCase(); if (Object.keys(s).length) o.s = s; } return o;
  };

  let C = null, V = { q: 0 }, ultimi = [], R = null, F = null, attesa = 0, stato = "", aperti = []; const finestre = [];
  const chiaroTel = matchMedia("(prefers-color-scheme:light)");
  const scuro = () => (C.solo ? C.solo === "scuro" : V.t ? V.t === "scuro" : C.base ? C.base === "scuro" : !chiaroTel.matches);
  const aspetto = () => V.t || C.base || ""; // C.base: "scuro" o "chiaro", per le app che di partenza hanno un aspetto solo
  const NOMI = { suMain: "su-main", mainT: "main-t", suSole: "su-sole", soleT: "sole-t", soleB: "sole-b", suCielo: "su-cielo", cieloT: "cielo-t", suBarra: "su-barra", suBarra2: "su-barra2" };
  const voci = () => (C.schede || []).flatMap((g) => g.voci);
  const deiruoli = () => ruoli(V, scuro(), C);
  const diSerie = () => (!V.p || V.p === C.serie) && !V.f && !V.m && !V.a && (!C.base || scuro() === (C.base === "scuro"));
  // C.nomi: se l'app usa già uno di questi nomi per altro (es. --barra = altezza), qui se ne dice un altro; null = non scriverlo
  /** mette i colori sulla pagina. Con i colori di serie non scrive niente: valgono quelli del foglio di stile. */
  function applica() {
    const d = document.documentElement, r = deiruoli(), o = {};
    d.dataset.aspetto = scuro() ? "scuro" : "chiaro";
    if (!diSerie()) { for (const [k, h] of Object.entries(r)) { const n = C.nomi && k in C.nomi ? C.nomi[k] : NOMI[k] || k; if (n) o["--" + n] = h; } Object.assign(o, C.vars?.(r, scuro()) || {}); }
    for (const [k, , serie] of voci()) { const h = V.s?.[k]; if (h) { const p = pieno(h); o["--" + k] = p; o["--su-" + k] = su(p); } }
    for (const k of ultimi) if (!(k in o)) d.style.removeProperty(k); for (const [k, h] of Object.entries(o)) d.style.setProperty(k, h); ultimi = Object.keys(o);
    const m = document.querySelector('meta[name="theme-color"]'); if (m) m.content = diSerie() && C.meta ? C.meta(scuro()) : r.barra;
    for (const f of finestre) vesti(f, r); C.dopo?.(r, scuro(), diSerie());
  }
  const chiave = () => C.chiave || "colori." + C.app;
  const leggiQui = () => { try { return pulisci(JSON.parse(localStorage.getItem(chiave()))); } catch { return { q: 0 }; } };
  /* ogni scelta nuova e' piu' recente di quelle gia' viste, anche se l'orologio di un telefono e' sbagliato */
  const adesso = () => Math.max(Date.now(), V.q + 1);
  const scriviQui = () => { try { localStorage.setItem(chiave(), JSON.stringify(V)); } catch {} };
  function cambia(p, subito) {
    V = pulisci({ ...V, ...p, q: adesso() }); applica(); scriviQui(); segna("Salvo…"); clearTimeout(attesa);
    attesa = setTimeout(async () => { try { await C.salva?.(V); segna(C.nota || "Salvato"); } catch { segna("Salvato su questo telefono"); } }, subito ? 60 : 650);
  }

  /* ---- la finestra ---- */
  const e = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const $ = (s) => R.querySelector(s);
  function segna(x) { stato = x; const n = R && $(".st"); if (n) n.textContent = x; }
  function vesti(f, r) { for (const [k, h] of Object.entries(r)) f.ospite.style.setProperty("--x-" + (NOMI[k] || k), h); f.ospite.style.setProperty("--x-sch", scuro() ? "dark" : "light"); }
  const BASE = `:host{all:initial}*{box-sizing:border-box;-webkit-tap-highlight-color:transparent}
dialog{--k:var(--x-k);font:500 16px/1.4 FONT,system-ui,-apple-system,sans-serif;color:var(--x-testo);background:var(--x-fondo);border:4px solid var(--k);border-bottom:0;border-radius:24px 24px 0 0;padding:0;margin:auto auto 0;width:100%;max-width:620px;max-height:88dvh;overflow:hidden;box-shadow:0 -4px 0 var(--x-sole);touch-action:pan-y}
dialog[open]{display:flex;flex-direction:column}dialog::backdrop{background:#05071499}button,input{font:inherit;color:inherit}button{cursor:pointer;touch-action:manipulation}
header{display:flex;align-items:center;gap:12px;padding:12px 14px 12px 18px;background:repeating-conic-gradient(from 4deg at 84% 40%,#ffffff2b 0 8deg,transparent 8deg 16deg),linear-gradient(180deg,color-mix(in srgb,var(--x-main) 84%,#fff),var(--x-main));color:#fff;border-bottom:3px solid var(--k)}h2{flex:1;margin:0;font:400 30px/1.1 TITOLO,FONT,sans-serif;letter-spacing:.03em;outline:0;text-shadow:-2px -2px 0 var(--k),2px -2px 0 var(--k),-2px 2px 0 var(--k),2px 2px 0 var(--k),0 3px 0 var(--k)}
.x{width:46px;height:46px;border-radius:50%;border:3px solid var(--k);background:#fff;color:#0b1020;font-size:22px;font-weight:700;line-height:1;display:grid;place-items:center;padding:0}
main{overflow:auto;overscroll-behavior:contain;padding:14px 16px calc(24px + env(safe-area-inset-bottom,0px));-webkit-overflow-scrolling:touch}
h3{width:fit-content;margin:22px 0 11px;font:400 21px/1.1 TITOLO,FONT,sans-serif;letter-spacing:.03em;background:var(--x-sole);color:var(--x-su-sole);border:3px solid var(--k);border-radius:9px;padding:4px 12px 3px;box-shadow:3px 4px 0 var(--k);transform:rotate(-1.2deg)}h3:first-child{margin-top:2px}
.l{border:3px solid var(--k);border-radius:18px;background:var(--x-piano);box-shadow:4px 5px 0 var(--k);overflow:hidden}.l label{display:flex;align-items:center;gap:12px;padding:9px 12px 9px 14px;min-height:60px;cursor:pointer}.l label+label{border-top:2.5px solid var(--k)}.l span{flex:1;font-weight:700;line-height:1.25}.l small{display:block;font-weight:500;font-size:14px;color:var(--x-testo2)}
details{margin-top:22px}summary{list-style:none;cursor:pointer;display:flex;align-items:center;gap:10px}summary::-webkit-details-marker{display:none}summary h3{margin:0 0 11px}summary::after{content:"";width:12px;height:12px;border:solid var(--x-testo);border-width:0 3.5px 3.5px 0;transform:rotate(45deg);margin:-14px 0 0 2px}details[open] summary::after{transform:rotate(225deg);margin-top:-4px}
.z{display:block;width:100%;margin-top:20px;min-height:52px;border:3px solid var(--k);border-radius:14px;background:#fff;color:#0b1020;font-weight:700;box-shadow:3px 4px 0 var(--k)}.st{margin:14px 0 0;text-align:center;color:var(--x-testo2);font-size:15px;min-height:1.4em}
.x:active,.z:active,.b:active{transform:translate(2px,3px);box-shadow:none}:focus-visible{outline:3px solid var(--x-cielo);outline-offset:2px}h2:focus-visible{outline:0}
@media(min-width:700px){dialog{margin:auto;border-bottom:4px solid var(--k);border-radius:24px}}@media(prefers-reduced-motion:no-preference){dialog[open]{animation:su .26s cubic-bezier(.2,.85,.25,1)}@keyframes su{from{transform:translateY(30%);opacity:.5}}}`;
  const SUOI = `.pv{border-bottom:3px solid var(--k);background:radial-gradient(circle,var(--x-punto) 0 2px,transparent 2.6px) 0 0/14px 14px,var(--x-fondo)}.pv .bar{background:var(--x-barra);color:#fff;display:flex;gap:7px;align-items:center;padding:7px 14px;font:400 17px/1 TITOLO,FONT,sans-serif;letter-spacing:.04em}.pv .bar b{font-weight:400;color:var(--x-sole-b)}.pv .str{height:7px;background:repeating-linear-gradient(-45deg,var(--x-sole) 0 9px,var(--x-barra) 9px 18px)}
.pv .c{display:grid;grid-template-columns:1.25fr 1fr;gap:10px;padding:11px 14px 13px}.pv .m{background:var(--x-main);color:var(--x-su-main);border:3px solid var(--k);border-radius:14px;padding:8px 10px;box-shadow:3px 4px 0 var(--k);font-weight:700;line-height:1.2}.pv .m span{display:inline-block;margin-top:7px;background:var(--x-sole);color:var(--x-su-sole);border:2.5px solid var(--k);border-radius:9px;padding:2px 9px;font-size:14px}.pv .p{background:var(--x-piano);border:3px solid var(--k);border-radius:14px;padding:8px 10px;box-shadow:3px 4px 0 var(--k);line-height:1.25;font-weight:700}.pv .p small{display:block;font-size:14px;font-weight:500;color:var(--x-testo2)}
.sg{display:grid;grid-auto-flow:column;grid-auto-columns:1fr;background:#fff;border:3px solid var(--k);border-radius:14px;padding:3px}.sg button{border:0;border-radius:9px;background:none;color:#3a3f57;min-height:44px;font-weight:700;padding:0}.sg button[aria-pressed=true]{background:var(--x-cielo);color:var(--x-su-cielo);box-shadow:inset 0 0 0 2px #0b1020}
.tv{display:grid;grid-template-columns:1fr 1fr;gap:10px}.tv button{display:flex;align-items:center;gap:9px;min-height:54px;padding:7px 10px;border:3px solid var(--k);border-radius:14px;background:#fff;color:#0b1020;font-weight:700;text-align:left;box-shadow:3px 4px 0 var(--k)}.tv button[aria-pressed=true]{box-shadow:0 0 0 4px var(--x-sole),3px 6px 0 4px var(--k)}
.tv i{display:flex;flex:none}.tv i b{width:25px;height:25px;border-radius:50%;border:2.5px solid #0b1020;margin-right:-10px;background:var(--b)}.tv i b:last-child{margin-right:3px}
input[type=color]{appearance:none;-webkit-appearance:none;width:74px;height:42px;padding:0;border:3px solid var(--k);border-radius:12px;background:none;overflow:hidden;flex:none;cursor:pointer;box-shadow:2px 3px 0 var(--k)}input[type=color]::-webkit-color-swatch-wrapper{padding:0}input[type=color]::-webkit-color-swatch{border:0;border-radius:8px}input[type=color]::-moz-color-swatch{border:0}
.tv button:active{transform:translate(2px,3px);box-shadow:none}@media(min-width:700px){.tv{grid-template-columns:repeat(3,1fr)}}`;
  /** una finestra con i colori dell'app, chiusa agli stili della pagina: la usa anche la parte comune (insieme.js) */
  function finestra(id, titolo, stile = "", sopra = "") {
    const ospite = document.createElement("div"); ospite.id = id; document.body.append(ospite); const R = ospite.attachShadow({ mode: "open" });
    R.innerHTML = `<style>${(BASE + stile + (C.stile || "")).replaceAll("FONT", C.font || "inherit").replaceAll("TITOLO", C.titolo || C.font || "inherit")}</style><dialog aria-label="${e(titolo)}"><header><h2 tabindex="-1">${e(titolo)}</h2><button type="button" class="x" data-x aria-label="Chiudi">✕</button></header>${sopra}<main></main></dialog>`;
    const D = R.querySelector("dialog"), f = { ospite, R, D, main: R.querySelector("main"), apri() { vesti(f, deiruoli()); if (!D.open) D.showModal(); f.main.scrollTop = 0; R.querySelector("h2").focus({ preventScroll: true }); }, chiudi() { D.close(); } };
    R.addEventListener("click", (x) => x.target.closest("[data-x]") && D.close()); D.addEventListener("click", (x) => { if (x.target === D && x.offsetY < 0) D.close(); });
    for (const t of ["keydown", "keypress", "keyup"]) R.addEventListener(t, (x) => x.stopPropagation()); finestre.push(f); return f;
  }
  function monta() {
    F = finestra("colori-dama", "Colori", SUOI, `<div class="pv" aria-hidden="true"><div class="bar">${C.marchio || "Dama"}</div><div class="str"></div><div class="c"><div class="m">${e(C.prova?.[0] || "Scheda")}<br><span>${e(C.prova?.[1] || "Pulsante")}</span></div><div class="p">${e(C.prova?.[2] || "Riquadro")}<small>${e(C.prova?.[3] || "Testo piccolo")}</small></div></div></div>`); R = F.R;
    R.addEventListener("click", tocca); R.addEventListener("input", (x) => x.target.dataset.c && scegli(x.target, false)); R.addEventListener("change", (x) => x.target.dataset.c && scegli(x.target, true));
  }
  function disegna() {
    const r = deiruoli(), T = tutte(C), P = tav(V, C), att = !V.f && !V.m && !V.a ? V.p || C.serie : "";
    const riga = (k, n, s, h) => `<label><span>${e(n)}${s ? `<small>${e(s)}</small>` : ""}</span><input type="color" data-c="${k}" value="${h}" aria-label="${e(n)}"></label>`;
    $("main").innerHTML = `${C.solo ? "" : `<h3>Chiaro o scuro</h3><div class="sg" role="group" aria-label="Chiaro o scuro">${[...(C.base ? [] : [["", "Automatico"]]), ["chiaro", "Chiaro"], ["scuro", "Scuro"]].map(([k, n]) => `<button type="button" data-t="${k}" aria-pressed="${aspetto() === k}">${n}</button>`).join("")}</div>`}
<h3>Pronti</h3><div class="tv">${Object.entries(T).map(([k, p]) => `<button type="button" data-p="${k}" aria-pressed="${att === k}"><i>${[scuro() ? p.s : p.c, p.m, p.a].map((h) => `<b style="--b:${h}"></b>`).join("")}</i>${e(p.n)}</button>`).join("")}</div>
<h3>Fai tu</h3><div class="l">${riga("f", "Sfondo", "", r.fondo)}${riga("m", "Principale", C.dove?.[0] || "La scheda grande", V.m || P.m)}${riga("a", "Evidenza", C.dove?.[1] || "Pulsanti e titoli", V.a || P.a)}</div>
${(C.schede || []).map((g, i) => `<details${aperti[i] ?? !i ? " open" : ""} data-g="${i}"><summary><h3>${e(g.n)}</h3></summary><div class="l">${g.voci.map(([k, n, h]) => riga("s." + k, n, "", V.s?.[k] || (typeof h === "function" ? h(r) : h))).join("")}</div></details>`).join("")}
${C.squadra?.puo() ? `<button type="button" class="z" data-q>${e(C.squadra.testo)}</button>` : ""}<button type="button" class="z" data-z>Rimetti i colori di partenza</button><p class="st" role="status">${e(stato || C.nota || "")}</p>`;
    for (const d of R.querySelectorAll("details")) d.ontoggle = () => (aperti[d.dataset.g] = d.open);
  }
  function scegli(i, fine) {
    const [k, s] = i.dataset.c.split("."), h = i.value.toLowerCase(); if (!okHex(h)) return;
    if (s) cambia({ s: { ...V.s, [s]: h } }, fine);
    else if (k === "f") { const p = { f: h }; if (!C.solo && buio(h) !== scuro()) p.t = buio(h) ? "scuro" : "chiaro"; cambia(p, fine); } // si vede proprio il colore scelto
    else cambia({ [k]: h }, fine);
    for (const b of R.querySelectorAll("[data-t]")) b.setAttribute("aria-pressed", String(aspetto() === b.dataset.t)); for (const b of R.querySelectorAll("[data-p]")) b.setAttribute("aria-pressed", "false");
  }
  function tocca(x) {
    const b = x.target.closest("button"); if (!b || "x" in b.dataset) return; const m = $("main"), y = m.scrollTop;
    if ("t" in b.dataset) cambia({ t: b.dataset.t }, true); else if (b.dataset.p) cambia({ p: b.dataset.p, f: null, m: null, a: null }, true); else if ("z" in b.dataset) { V = { q: 0 }; cambia({}, true); }
    else if ("q" in b.dataset) { const { t, ...v } = V; C.squadra.salva({ ...v, q: adesso() }); segna(C.squadra.fatto); return; }
    disegna(); m.scrollTop = y;
  }

  window.Colori = {
    /** nell'intestazione della pagina, prima che si disegni: niente lampo di colori sbagliati */
    prepara(c) { C = c; V = leggiQui(); applica(); chiaroTel.addEventListener("change", applica); },
    /** quando l'app è pronta: dove salvare */
    collega(c) { Object.assign(C, c); return this; },
    /** colori arrivati dal cloud: vince la scelta più recente */
    ricevi(v, squadra) { v = pulisci(v); if (v.q <= V.q) return false; if (squadra && V.t) v.t = V.t; V = v; scriviQui(); applica(); if (R && $("dialog").open && !R.activeElement?.dataset?.c) disegna(); return true; },
    /** su un telefono usato da più persone, chi entra non eredita i colori di chi c'era prima */
    di(chi) { const k = "di." + chiave(); try { const p = localStorage.getItem(k); if (p === chi) return; localStorage.setItem(k, chi); if (p) { V = { q: 0 }; localStorage.removeItem(chiave()); applica(); } } catch {} },
    /** il cloud passa dalla memoria del telefono (cassetta): si rilegge ogni tanto */
    segui(ogni = 5000) {
      // vince sempre la scelta piu' recente: se dal cloud e' tornata una copia vecchia, si rimette la nostra
      const giro = () => { const x = leggiQui(); if (x.q > V.q) this.ricevi(x); else if (x.q < V.q) scriviQui(); };
      setInterval(() => document.hidden || giro(), ogni); addEventListener("storage", (x) => x.key === chiave() && giro()); return this;
    },
    apri() { if (!F) monta(); stato = ""; disegna(); F.apri(); }, finestra,
    get valore() { return { ...V }; }, get ruoli() { return deiruoli(); }, conti: { ruoli, su, pieno, scritto, contrasto, lch, fa, pulisci, PRONTE },
  };
})();
