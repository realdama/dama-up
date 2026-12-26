// Strumenti comuni: apre una pagina come un iPhone, la fotografa schermo per schermo e misura contrasto, tagli, sovrapposizioni, immagini rotte.
import { createRequire } from "module"; import fs from "fs";
const pw = createRequire(import.meta.url)("playwright");
export const RAD = "/tmp/claude-0/s/866451060960/scratchpad/occhi/";
export const pausa = (n) => new Promise((r) => setTimeout(r, n));
let B, aiuto;
export const browser = async () => (B ||= await pw.chromium.launch());
export async function chiudiTutto() { await B?.close(); }
export async function apri({ w = 390, h = 844, scuro = false, sopra = w < 600 ? 59 : 0, sotto = w < 600 ? 34 : 0, stato, permessi } = {}) {
  const b = await browser(), tel = w < 900;
  const c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: +process.env.DPR || 1, isMobile: tel, hasTouch: tel, colorScheme: scuro ? "dark" : "light", locale: "it-IT", timezoneId: "Europe/Rome", serviceWorkers: "block", ...(tel ? { userAgent: pw.devices["iPhone 15"].userAgent } : {}), ...(stato ? { storageState: stato } : {}), ...(permessi ? { permissions: permessi } : {}) });
  const p = await c.newPage(); p.err = []; p.W = w; p.H = h; p.sopra = sopra; p.sotto = sotto;
  p.on("pageerror", (e) => p.err.push("pagina: " + e.message.slice(0, 200))); p.on("console", (m) => m.type() === "error" && p.err.push("console: " + m.text().slice(0, 200)));
  p.on("response", (r) => r.status() >= 400 && p.err.push(r.status() + " " + r.url().slice(0, 140)));
  if (sopra || sotto) { const cdp = await c.newCDPSession(p); await cdp.send("Emulation.setSafeAreaInsetsOverride", { insets: { top: sopra, bottom: sotto, left: 0, right: 0 } }).catch(() => {}); }
  return p;
}
// Esame di quello che si vede adesso: raccoglie i testi, poi confronta il loro colore con i pixel dietro.
const RACCOGLI = () => {
  const W = innerWidth, H = innerHeight, out = [], prob = [];
  const radici = [document]; const visita = (r) => r.querySelectorAll("*").forEach((e) => { if (e.shadowRoot) { radici.push(e.shadowRoot); visita(e.shadowRoot); } }); visita(document);
  const nome = (e) => { let s = e.tagName.toLowerCase(); if (e.id) s += "#" + e.id; if (typeof e.className === "string" && e.className.trim()) s += "." + e.className.trim().split(/\s+/).slice(0, 3).join("."); const q = e.parentElement; return (q && q !== document.body ? (typeof q.className === "string" && q.className.trim() ? "." + q.className.trim().split(/\s+/)[0] : q.tagName.toLowerCase()) + ">" : "") + s; };
  const su = (e) => e.assignedSlot || e.parentElement || (e.getRootNode() instanceof ShadowRoot ? e.getRootNode().host : null);
  const colpito = (x, y) => { let e = document.elementFromPoint(x, y); while (e && e.shadowRoot) { const i = e.shadowRoot.elementFromPoint(x, y); if (!i || i === e) break; e = i; } return e; };
  const contiene = (a, b) => { for (let e = b; e; e = su(e)) if (e === a) return true; return false; };
  for (const R of radici) {
    const tw = document.createTreeWalker(R === document ? document.body : R, NodeFilter.SHOW_TEXT);
    for (let n; (n = tw.nextNode()); ) {
      const t = n.nodeValue.replace(/\s+/g, " ").trim(); if (!t) continue; const e = n.parentElement; if (!e || /^(SCRIPT|STYLE|TITLE|OPTION|NOSCRIPT|TEMPLATE)$/i.test(e.tagName)) continue;
      const cs = getComputedStyle(e); if (cs.visibility === "hidden" || cs.display === "none") continue; if (e.closest("[hidden]")) continue;
      const g = document.createRange(); g.selectNodeContents(n); const rr = [...g.getClientRects()].filter((r) => r.width > 1 && r.height > 1); if (!rr.length) continue;
      let op = 1, taglio = null, scorre = false, fisso = false; for (let a = e; a; a = su(a)) { const s = getComputedStyle(a); op *= +s.opacity; if (s.position === "fixed" || s.position === "sticky") fisso = true; }
      if (op < 0.05) continue;
      for (const r of rr) {
        if (r.bottom <= 0 || r.top >= H) continue;
        // taglio da un contenitore
        let v = { l: r.left, r: r.right, t: r.top, b: r.bottom }, sc = false, chi = "";
        for (let a = e; a && a !== document.documentElement; a = su(a)) { const s = getComputedStyle(a); if (s.display === "inline" || s.display === "contents") continue; const q = a.getBoundingClientRect(); const ox = s.overflowX, oy = s.overflowY; if (/auto|scroll/.test(ox) && a.scrollWidth > a.clientWidth + 1) sc = true; if (/auto|scroll/.test(oy) && a.scrollHeight > a.clientHeight + 1) sc = true;
          if (ox !== "visible") { if (v.r > q.right + 1.5 || v.l < q.left - 1.5) if (!sc && !chi) chi = nome(a) + " ox:" + ox + (s.textOverflow === "ellipsis" ? " …" : ""); v.l = Math.max(v.l, q.left); v.r = Math.min(v.r, q.right); }
          if (oy !== "visible") { if (v.b > q.bottom + 3 || v.t < q.top - 3) if (!sc && !chi) chi = nome(a) + " oy:" + oy; v.t = Math.max(v.t, q.top); v.b = Math.min(v.b, q.bottom); } }
        if (v.r - v.l < 2 || v.b - v.t < 2) { if (!sc && chi && r.width > 3) prob.push(["TAGLIATO DEL TUTTO", nome(e), t.slice(0, 50), chi]); continue; }
        if (chi) prob.push(["TAGLIATO", nome(e), t.slice(0, 50), chi]);
        if (!sc && (r.right > W + 1.5 || r.left < -1.5)) prob.push(["FUORI SCHERMO", nome(e), t.slice(0, 50), Math.round(r.left) + ".." + Math.round(r.right)]);
        const cx = Math.min(W - 1, Math.max(0, (v.l + v.r) / 2)), cy = Math.min(H - 1, Math.max(0, (v.t + v.b) / 2)), h = colpito(cx, cy); const coperto = h && !(contiene(e, h) || contiene(h, e) || (h.contains && h.contains(e))) && cs.pointerEvents !== "none";
        out.push({ e: nome(e), t: t.slice(0, 60), x: v.l, y: v.t, w: v.r - v.l, h: v.b - v.t, col: cs.webkitTextFillColor && cs.webkitTextFillColor !== cs.color ? cs.webkitTextFillColor : cs.color, op, px: parseFloat(cs.fontSize), peso: +cs.fontWeight, om: cs.textShadow, stroke: cs.webkitTextStrokeWidth, svg: e instanceof SVGElement ? cs.fill : "", coperto: coperto ? nome(h) : "", fisso, sc });
      }
    }
    for (const e of (R === document ? document : R).querySelectorAll("img")) { const r = e.getBoundingClientRect(), s = getComputedStyle(e); if (r.width < 2 || r.bottom < 0 || r.top > H || s.visibility === "hidden") continue; if (e.complete && !e.naturalWidth) prob.push(["IMMAGINE ROTTA", nome(e), e.currentSrc || e.src, ""]);
      if (s.objectFit === "cover" && e.naturalWidth) { const q = (e.naturalWidth / e.naturalHeight) / (r.width / r.height), k = Math.round((1 - Math.min(q, 1 / q)) * 100); if (k > 12) prob.push(["ritaglio", nome(e), (e.currentSrc || "").split("/").pop().slice(0, 40), k + "%"]); }
      if (r.right > W + 1.5 || r.left < -1.5) { let sc = false; for (let a = su(e); a; a = su(a)) { const z = getComputedStyle(a); if (/auto|scroll|hidden|clip/.test(z.overflowX)) sc = true; } if (!sc) prob.push(["IMMAGINE FUORI", nome(e), (e.currentSrc || "").slice(-40), Math.round(r.left) + ".." + Math.round(r.right)]); } }
    for (const e of (R === document ? document : R).querySelectorAll("button,a[href],[role=button],input:not([type=hidden]),select")) { const r = e.getBoundingClientRect(), s = getComputedStyle(e); if (r.width < 2 || r.height < 2 || r.bottom < 0 || r.top > H || s.visibility === "hidden" || s.opacity === "0") continue; if (s.display === "inline") continue; if ((r.height < 30 || r.width < 30) && !/checkbox|radio|range|file|color/.test(e.type || "")) prob.push(["tasto piccolo", nome(e), (e.textContent || e.getAttribute("aria-label") || "").trim().slice(0, 30), Math.round(r.width) + "x" + Math.round(r.height)]); }
  }
  // sovrapposizioni tra scritte diverse
  const L = out.filter((o) => !o.coperto && o.h < 90);
  for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const a = L[i], b = L[j]; if (a.fisso !== b.fisso) continue; const ix = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x), iy = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y); if (ix > 4 && iy > Math.min(a.h, b.h) * 0.42) prob.push(["SOVRAPPOSTI", a.e + " «" + a.t.slice(0, 24) + "»", b.e + " «" + b.t.slice(0, 24) + "»", Math.round(ix) + "x" + Math.round(iy)]); }
  if (document.documentElement.scrollWidth > W + 1) prob.push(["PAGINA PIÙ LARGA", "html", document.documentElement.scrollWidth + " > " + W, ""]);
  // campi con testo scuro/chiaro
  const campi = []; for (const R of radici) for (const e of R.querySelectorAll("input:not([type=checkbox]):not([type=radio]):not([type=hidden]):not([type=file]):not([type=range]):not([type=color]),select,textarea")) { const r = e.getBoundingClientRect(), s = getComputedStyle(e); if (r.width < 8 || r.bottom < 0 || r.top > H || s.visibility === "hidden") continue; const ph = !e.value && e.placeholder, c = ph ? getComputedStyle(e, "::placeholder") : s; campi.push({ e: nome(e), t: (e.tagName === "SELECT" ? e.selectedOptions?.[0]?.textContent : e.value || e.placeholder || "").trim().slice(0, 50), x: r.left + parseFloat(s.paddingLeft) , y: r.top + 4, w: Math.max(6, Math.min(r.width - parseFloat(s.paddingLeft) - 30, 160)), h: r.height - 8, col: c.webkitTextFillColor || c.color, op: ph ? +c.opacity || 1 : 1, px: parseFloat(s.fontSize), peso: +s.fontWeight, om: "none", campo: true, coperto: "" }); if (parseFloat(s.fontSize) < 16) prob.push(["campo < 16px (zoom iPhone)", nome(e), "", s.fontSize]); }
  return { out: out.concat(campi.filter((c) => c.t)), prob };
};
const NASCONDI = `*,*::before,*::after,::placeholder{-webkit-text-fill-color:transparent!important;text-shadow:none!important;caret-color:transparent!important;-webkit-text-stroke-color:transparent!important;text-decoration-color:transparent!important}svg text,svg tspan,svg textPath{fill:transparent!important;stroke:transparent!important}`;
const ANALIZZA = async ([b64, testi]) => {
  const i = new Image(); i.src = "data:image/png;base64," + b64; await i.decode(); const c = document.createElement("canvas"); c.width = i.width; c.height = i.height; const x = c.getContext("2d", { willReadFrequently: true }); x.drawImage(i, 0, 0); const D = x.getImageData(0, 0, c.width, c.height).data, W = c.width, H = c.height;
  const lin = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }, lum = (r, g, b) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
  const cv = document.createElement("canvas").getContext("2d", { willReadFrequently: true }); const col = (s) => { cv.clearRect(0, 0, 1, 1); cv.fillStyle = "#000"; cv.fillStyle = s; cv.fillRect(0, 0, 1, 1); const d = cv.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3] / 255]; };
  const ris = [];
  for (const t of testi) {
    const x0 = Math.max(0, Math.floor(t.x)), x1 = Math.min(W, Math.ceil(t.x + t.w)), y0 = Math.max(0, Math.floor(t.y + t.h * 0.14)), y1 = Math.min(H, Math.ceil(t.y + t.h * 0.86)); if (x1 - x0 < 2 || y1 - y0 < 2) continue;
    const [r, g, b, a] = col(t.svg && t.svg !== "none" ? t.svg : t.col), al = a * t.op; const px = []; const sx = Math.max(1, Math.floor((x1 - x0) / 60)), sy = Math.max(1, Math.floor((y1 - y0) / 14)); let R = 0, G = 0, Bb = 0;
    for (let yy = y0; yy < y1; yy += sy) for (let xx = x0; xx < x1; xx += sx) { const k = (yy * W + xx) * 4, br = D[k], bg = D[k + 1], bb = D[k + 2]; R += br; G += bg; Bb += bb; const fr = r * al + br * (1 - al), fg = g * al + bg * (1 - al), fb = b * al + bb * (1 - al), l1 = lum(fr, fg, fb), l2 = lum(br, bg, bb); px.push((Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05)); }
    px.sort((m, n) => m - n); const n = px.length; ris.push({ ...t, c10: px[Math.floor(n * 0.1)], c50: px[Math.floor(n * 0.5)], sf: "#" + [R, G, Bb].map((v) => Math.round(v / n).toString(16).padStart(2, "0")).join(""), tx: "#" + [r, g, b].map((v) => v.toString(16).padStart(2, "0")).join("") + (al < 0.99 ? "@" + al.toFixed(2) : "") });
  }
  return ris;
};
const contorno = (om) => { if (!om || om === "none") return ""; const parti = om.split(/,(?![^(]*\))/); let n = 0, scuro = 0; for (const q of parti) { const m = q.match(/rgba?\(([^)]+)\)\s+(-?[\d.]+)px\s+(-?[\d.]+)px\s+([\d.]+)px/); if (!m) continue; const [r, g, b, a = 1] = m[1].split(",").map(Number); if (Math.abs(+m[2]) <= 3 && Math.abs(+m[3]) <= 4 && a > 0.5) { n++; if (0.299 * r + 0.587 * g + 0.114 * b < 70) scuro++; } } return scuro >= 4 ? "nero" : n >= 4 ? "chiaro" : ""; };
export async function esamina(p, nome, { foto = true, min = 4.5 } = {}) {
  if (!aiuto) { const c = await (await browser()).newContext(); aiuto = await c.newPage(); }
  await p.evaluate(() => { for (const a of document.getAnimations?.() || []) { try { const t = a.effect?.getComputedTiming?.(); if (t && t.endTime !== Infinity) a.finish(); } catch {} } }).catch(() => {});
  const A = await p.screenshot({ animations: "allow" }); if (foto) fs.writeFileSync(nome + ".png", A);
  const { out, prob } = await p.evaluate(RACCOGLI);
  const st = await p.evaluateHandle((css) => { const f = []; const metti = (r) => { const s = document.createElement("style"); s.textContent = css; (r.head || r).append(s); f.push(s); r.querySelectorAll("*").forEach((e) => e.shadowRoot && metti(e.shadowRoot)); }; metti(document); return f; }, NASCONDI);
  const b = (await p.screenshot({ animations: "allow" })).toString("base64"); await st.evaluate((f) => f.forEach((s) => s.remove()));
  const ris = await aiuto.evaluate(ANALIZZA, [b, out.filter((o) => !o.coperto)]);
  for (const r of ris) { const k = contorno(r.om), grande = r.px >= 24 || (r.px >= 18.6 && r.peso >= 700), soglia = grande ? 3 : min; if (k === "nero") { continue; } if (/^[\p{Extended_Pictographic}\uFE0F\u200D\s×✓✕✦★☆•·…‹›→←+–—-]+$/u.test(r.t) && !/^[+×‹›→←✓–-]$/.test(r.t)) continue; if (r.c10 < soglia) prob.push([r.c50 < soglia ? "CONTRASTO BASSO" : "contrasto a tratti", r.e, r.t.slice(0, 44), `${r.c10.toFixed(1)}/${r.c50.toFixed(1)} testo ${r.tx} su ${r.sf} ${Math.round(r.px)}px`]); }
  return prob;
}
// percorre tutta la pagina a schermate intere; restituisce i problemi senza doppioni
export async function pagina(p, nome, { alto = 0, basso = 0, max = 14, scorri = null, foto = true } = {}) {
  const tutti = new Map(); let i = 0, y = 0; const passo = p.H - alto - basso - 40;
  const altezza = () => p.evaluate((s) => { const [f, d] = (s || "").split(" >>> "), e = !s ? document.scrollingElement : d ? document.querySelector(f).shadowRoot.querySelector(d) : document.querySelector(s); return [e.scrollHeight, e.clientHeight]; }, scorri); const vai = (y) => p.evaluate(([s, y]) => { const [f, d] = (s || "").split(" >>> "), e = !s ? document.scrollingElement : d ? document.querySelector(f).shadowRoot.querySelector(d) : document.querySelector(s); e.scrollTo({ top: y, behavior: "instant" }); return e.scrollTop; }, [scorri, y]);
  for (; i < max; i++) { const v = await vai(y); await pausa(i ? 160 : 60); for (const q of await esamina(p, `${nome}-${String(i).padStart(2, "0")}`, { foto })) { const k = q.slice(0, 3).join("|"); if (!tutti.has(k)) tutti.set(k, [...q, i]); } const [sh, ch] = await altezza(); if (v + ch >= sh - 4) { i++; break; } y = v + passo; }
  await vai(0); return { n: i, prob: [...tutti.values()] };
}
export function scrivi(titolo, r, p) { const g = {}; for (const q of r.prob) (g[q[0]] ||= []).push(q); console.log(`\n## ${titolo} · ${r.n} schermate`); for (const [k, l] of Object.entries(g).sort()) { if (k === "ritaglio" || k === "tasto piccolo") { console.log(`  ${k} (${l.length}): ` + l.slice(0, 5).map((q) => `${q[1]} «${q[2]}» ${q[3]}`).join(" | ")); continue; } for (const q of l.slice(0, 14)) console.log(`  ${k}: ${q[1]} «${q[2]}» ${q[3]} [s${q[4]}]`); if (l.length > 14) console.log(`  … altri ${l.length - 14} di ${k}`); } if (p?.err.length) { console.log("  ERRORI:", [...new Set(p.err)].slice(0, 6).join(" | ")); p.err.length = 0; } }
// foglio di confronto: più schermate affiancate in un'unica immagine
export async function foglio(file, elenco, { col = 5, larg = 390 } = {}) {
  const c = await (await browser()).newContext({ viewport: { width: Math.min(col, elenco.length) * (larg + 10) + 10, height: 400 } }), q = await c.newPage();
  await q.setContent(`<style>body{margin:0;background:#777;font:700 15px system-ui;display:grid;grid-template-columns:repeat(${Math.min(col, elenco.length)},${larg}px);gap:10px;padding:10px}figure{margin:0}img{width:100%;display:block}figcaption{background:#fff;padding:3px 6px}</style>` + elenco.map((f) => `<figure><figcaption>${f.split("/").pop().replace(".png", "")}</figcaption><img src="data:image/png;base64,${fs.readFileSync(f).toString("base64")}"></figure>`).join(""));
  await q.waitForTimeout(200); await q.screenshot({ path: file, fullPage: true }); await c.close();
}
