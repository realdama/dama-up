/* DesiLog · MAPPAMONDO interattivo: la sede (Santa Palomba, se non è scritta un'altra), le piattaforme come il CAR,
   Roma con il Tevere e il Raccordo, e le linee verso clienti, fornitori e mete dei preventivi in tutto il mondo.
   Si gira col dito, si avvicina con due dita o la rotella. Funziona senza rete: le mappe sono dentro l'app
   (Natural Earth, pubblico dominio). Per cercare un posto nuovo serve la rete (OpenStreetMap). */
import { $, e, capo, ic, api, lista, doc, metti, datiDi, indirizzoDi, navigaUrl, brindisi } from "./base.js";
import { PIATTAFORME } from "./voci.js";

export const ID_DIREZIONE = "direzione-contatti";
export const SEDE_BASE = { nome: "Santa Palomba (Roma)", lat: 41.7034, lon: 12.5709 }; // GeoNames
const ROMA = { lat: 41.8933, lon: 12.4829 }, RAGGIO_GRA = 10.8; // km: il Raccordo è un anello di circa 68 km
const R0 = Math.PI / 180, TERRA = 6371;
const VISTE = { mondo: 1, europa: 3.4, italia: 8, roma: 260 };

let M = null, caricando = null;
async function mappe() {
  if (M) return M; if (caricando) return caricando;
  caricando = fetch("/img/mondo.json").then((r) => r.json()).then((o) => {
    const dec = (l, q) => l.map((a) => { const p = []; let x = 0, y = 0; for (let i = 0; i < a.length; i += 2) { x += a[i]; y += a[i + 1]; p.push([x / q, y / q]); } return p; });
    M = { terra: dec(o.t, o.q1), confini: dec(o.c, o.q1), costaIt: dec(o.z, o.q2), confiniIt: dec(o.zc, o.q2), costaRm: dec(o.r, o.q3), tevere: dec(o.fiumi, o.q3), laghi: dec(o.laghi, o.q3) };
    return M;
  }).catch(() => { caricando = null; return null; });
  return caricando;
}
export const distanza = (a, b) => { const p1 = a.lat * R0, p2 = b.lat * R0, dp = p2 - p1, dl = (b.lon - a.lon) * R0, h = Math.sin(dp / 2) ** 2 + Math.cos(p1) * Math.cos(p2) * Math.sin(dl / 2) ** 2; return 2 * TERRA * Math.asin(Math.min(1, Math.sqrt(h))); };
const kmT = (k) => (k < 10 ? `${k.toFixed(1).replace(".", ",")} km` : `${Math.round(k).toLocaleString("it-IT")} km`);
export function sede() { const s = datiDi(ID_DIREZIONE)?.sede; return s && Number.isFinite(s.lat) && Number.isFinite(s.lon) && s.lat !== null ? { nome: s.nome || "Sede", lat: s.lat, lon: s.lon } : SEDE_BASE; }

/** i posti da mostrare: sede, piattaforme, clienti e fornitori con la posizione, mete dei preventivi */
function punti() {
  const S = sede(), out = [{ tipo: "sede", nome: S.nome, lat: S.lat, lon: S.lon }], visti = new Set();
  for (const c of lista("cliente")) { const p = c.dati.pos; if (!p) continue; out.push({ tipo: c.dati.tipo === "piattaforma" ? "piattaforma" : "cliente", nome: c.dati.nome, lat: p.lat, lon: p.lon, id: c.id, sotto: [c.dati.citta, c.dati.provincia].filter(Boolean).join(" ") }); visti.add(`${p.lat.toFixed(3)},${p.lon.toFixed(3)}`); }
  if (capo()) for (const p of lista("preventivo")) for (const t of p.dati.tappe || []) {
    if (t.lat === null || t.lon === null || !Number.isFinite(t.lat)) continue; const k = `${t.lat.toFixed(3)},${t.lon.toFixed(3)}`; if (visti.has(k)) continue; visti.add(k);
    out.push({ tipo: "meta", nome: String(t.nome || "").split(",")[0], lat: t.lat, lon: t.lon, sotto: `Preventivo ${p.dati.numero}` });
  }
  for (const x of out) x.km = distanza(S, x);
  return out;
}
const ETI = { sede: "Sede", piattaforma: "Piattaforma", cliente: "Cliente o fornitore", meta: "Meta di un preventivo", cerca: "Cercato" };

/* ================= il disegno ================= */
let G = null; // stato del globo aperto
export async function vistaMappamondo() {
  const v = $("#v-mappamondo"), S = sede();
  v.innerHTML = `<h1 id="t-mappamondo">Mappa<em>mondo</em></h1><p class="sotto">La sede, le piattaforme e i clienti, da Roma a tutto il mondo. Gira il globo col dito, avvicina con due dita.</p>
  <div class="globo-box"><canvas id="globo" aria-label="Mappamondo con la sede ${e(S.nome)} e le destinazioni" role="img"></canvas>
    <div class="globo-viste" role="group" aria-label="Zoom">${[["mondo", "Mondo"], ["europa", "Europa"], ["italia", "Italia"], ["roma", "Roma"]].map(([k, n]) => `<button type="button" data-vista="${k}">${n}</button>`).join("")}</div>
    <div class="globo-info" id="globo-info" aria-live="polite"></div></div>
  <form class="riga-campo" id="globo-cerca" style="margin-top:12px"><label class="campo">Cerca un posto nel mondo<input class="in" name="q" placeholder="Città, porto, mercato…" maxlength="120" autocomplete="off"></label><button class="b" type="submit" aria-label="Cerca">${ic("cerca", 20)}</button></form>
  <div id="globo-elenco"></div>
  <p class="piccolo crediti">Mappe Natural Earth (pubblico dominio) · ricerca dei posti © OpenStreetMap · distanze in linea d’aria${capo() ? ` · la sede si cambia in <a href="#direzione?tab=contatti">Direzione → Recapiti</a>` : ""}.</p>`;
  const cv = $("#globo"), m = await mappe();
  if (!m) { $("#globo-info").textContent = "Le mappe non sono ancora sul telefono: apri il mappamondo con la rete una volta."; }
  G?.stop?.(); G = globo(cv, m || { terra: [], confini: [], costaIt: [], confiniIt: [], costaRm: [], tevere: [], laghi: [] });
  elenco();
  v.onclick = (x) => {
    const b = x.target.closest("[data-vista]"), p = x.target.closest("[data-punto]");
    if (b) G.vai(b.dataset.vista === "roma" ? { lat: (S.lat + ROMA.lat) / 2, lon: (S.lon + ROMA.lon) / 2 + 0.05 } : b.dataset.vista === "mondo" ? S : b.dataset.vista === "italia" ? { lat: 42.2, lon: 12.6 } : { lat: 46, lon: 10 }, VISTE[b.dataset.vista]);
    const pf = x.target.closest("[data-aggiungi-piatt]"); if (pf) aggiungiPiattaforma(PIATTAFORME[+pf.dataset.aggiungiPiatt], pf);
    if (p) { const q = G.punti[+p.dataset.punto]; if (q) { G.scegli(q); G.vai(q, Math.max(G.zoom(), q.km < 60 ? VISTE.roma : q.km < 600 ? VISTE.italia : VISTE.europa)); scrollTo({ top: 0, behavior: "smooth" }); } }
  };
  $("#globo-cerca").onsubmit = async (x) => {
    x.preventDefault(); const q = x.target.q.value.trim(); if (q.length < 3) { brindisi("Scrivi almeno 3 lettere", "male"); return; }
    try { const r = (await api("GET", "/api/dati/luogo?mondo=1&q=" + encodeURIComponent(q))).risultati[0]; if (!r) { brindisi("Posto non trovato", "male"); return; } const p = { tipo: "cerca", nome: r.nome, lat: r.lat, lon: r.lon, sotto: r.completo, km: distanza(sede(), r) }; G.aggiungi(p); G.scegli(p); G.vai(p, p.km < 60 ? VISTE.roma : p.km < 600 ? VISTE.italia : p.km < 3000 ? VISTE.europa : VISTE.mondo); }
    catch (er) { brindisi(er.message, "male"); }
  };
}
/** il CAR (e le altre piattaforme dei modelli) con un tocco: la posizione la trova OpenStreetMap dall'indirizzo */
async function aggiungiPiattaforma(p, b) {
  if (!p || !capo()) return; b.disabled = true; let pos = null;
  try { const r = (await api("GET", "/api/dati/luogo?q=" + encodeURIComponent(`${p.indirizzo}, ${p.cap} ${p.citta}`))).risultati[0]; if (r) pos = { lat: r.lat, lon: r.lon }; } catch {}
  metti("cliente", { nome: p.nome, tipo: "piattaforma", indirizzo: p.indirizzo, citta: p.citta, cap: p.cap, provincia: p.provincia, telefono: "", email: "", referente: "", orari: "", piva: "", note: p.note || "", pos });
  brindisi(pos ? `${p.nome.split(" · ")[0]} aggiunto alla mappa` : "Aggiunto tra i clienti: la posizione si cerca con la rete (scheda → Dall’indirizzo)", pos ? "" : "male");
  vistaMappamondo();
}
const giaPresente = (p) => lista("cliente").some((c) => c.dati.tipo === "piattaforma" && (c.dati.nome === p.nome || (c.dati.indirizzo || "").toLowerCase() === p.indirizzo.toLowerCase()));
function elenco() {
  const l = G.punti.map((p, i) => ({ p, i })).filter(({ p }) => p.tipo !== "sede").sort((a, b) => a.p.km - b.p.km), box = $("#globo-elenco"); if (!box) return;
  const S = sede();
  box.innerHTML = `<div class="carta"><div class="riga fra"><h3 style="margin:0">${ic("pin", 18)} ${e(S.nome)}</h3><span class="etichetta lime">Sede</span></div><p class="piccolo">${l.length ? `${l.length} ${l.length === 1 ? "posto" : "posti"} sulla mappa · il più lontano a ${kmT(l[l.length - 1].p.km)}` : "Aggiungi la posizione a clienti e piattaforme (scheda del cliente → Trova sulla mappa) per vederli qui."}</p></div>
  ${capo() ? PIATTAFORME.filter((p) => !giaPresente(p)).map((p, i) => `<div class="carta piatta"><div class="riga fra"><div><b>${e(p.nome)}</b><br><small class="piccolo">${e(p.indirizzo)}, ${e(p.cap)} ${e(p.citta)} (${e(p.provincia)})</small></div><button class="b primo piccolo" type="button" data-aggiungi-piatt="${PIATTAFORME.indexOf(p)}">${ic("piu", 18)} Aggiungi</button></div></div>`).join("") : ""}
  ${l.length ? `<div class="elenco">${l.slice(0, 120).map(({ p, i }) => `<button type="button" class="voce" data-punto="${i}" style="--c:${p.tipo === "piattaforma" ? "var(--main)" : p.tipo === "meta" ? "#ffb347" : "#8fd3ff"}"><span class="ic">${ic(p.tipo === "piattaforma" ? "casa" : p.tipo === "meta" ? "documento" : "pin")}</span><span class="tx"><b>${e(p.nome)}</b><small>${e(ETI[p.tipo])}${p.sotto ? " · " + e(p.sotto) : ""}</small></span><span class="dx">${kmT(p.km)}</span></button>`).join("")}</div>` : ""}`;
}

function globo(cv, m) {
  const ctx = cv.getContext("2d"), dpr = Math.min(2, devicePixelRatio || 1), S = sede(), ridotto = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let W = 0, H = 0, base = 1, Rr = 1, L0 = S.lon - 25, P0 = Math.max(-30, Math.min(55, S.lat - 8)), giro = !ridotto, scelto = null, fermo = 0, anim = null, t0 = performance.now(), vivo = true, raf = 0;
  const pts = punti(), extra = [];
  function misura() { const w = cv.clientWidth || 340, h = Math.min(560, Math.max(300, Math.round(w * 0.95))); W = w; H = h; cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); cv.style.height = h + "px"; base = Math.min(w, h) * 0.44; if (Rr < base) Rr = base; }
  misura(); Rr = base;
  const P = { set(l0, p0) { L0 = ((l0 + 540) % 360) - 180; P0 = Math.max(-85, Math.min(85, p0)); } };
  function proietta(lon, lat) {
    const l = (lon - L0) * R0, p = lat * R0, c = Math.cos(p), sp0 = Math.sin(P0 * R0), cp0 = Math.cos(P0 * R0);
    return [c * Math.sin(l), cp0 * Math.sin(p) - sp0 * c * Math.cos(l), sp0 * Math.sin(p) + cp0 * c * Math.cos(l)];
  }
  const X = (x) => W / 2 + Rr * x, Y = (y) => H / 2 - Rr * y;
  function linea(l, colore, spess, chiudi = false, riempi = null) {
    ctx.beginPath(); let su = false, fuori = 0;
    for (let i = 0; i < l.length; i++) {
      const [x, y, z] = proietta(l[i][0], l[i][1]);
      if (riempi) { let a = x, b = y; if (z < 0) { const h = Math.hypot(a, b) || 1; a /= h; b /= h; } if (!su) { ctx.moveTo(X(a), Y(b)); su = true; } else ctx.lineTo(X(a), Y(b)); continue; }
      if (z < 0) { su = false; continue; }
      const sx = X(x), sy = Y(y); if (sx < -2000 || sx > W + 2000 || sy < -2000 || sy > H + 2000) { fuori++; su = false; continue; }
      if (!su) { ctx.moveTo(sx, sy); su = true; } else ctx.lineTo(sx, sy);
    }
    if (riempi) { ctx.closePath(); ctx.fillStyle = riempi; ctx.fill(); }
    if (colore) { if (chiudi && !riempi) ctx.closePath(); ctx.strokeStyle = colore; ctx.lineWidth = spess; ctx.stroke(); }
  }
  function arco(a, b) { // cerchio massimo dalla sede al punto
    const v = (p) => [Math.cos(p.lat * R0) * Math.cos(p.lon * R0), Math.cos(p.lat * R0) * Math.sin(p.lon * R0), Math.sin(p.lat * R0)], A = v(a), B = v(b), d = Math.acos(Math.max(-1, Math.min(1, A[0] * B[0] + A[1] * B[1] + A[2] * B[2])));
    if (d < 1e-6) return []; const n = Math.max(8, Math.min(64, Math.round(d * 40))), out = [];
    for (let i = 0; i <= n; i++) { const t = i / n, s1 = Math.sin((1 - t) * d) / Math.sin(d), s2 = Math.sin(t * d) / Math.sin(d), x = s1 * A[0] + s2 * B[0], y = s1 * A[1] + s2 * B[1], z = s1 * A[2] + s2 * B[2]; out.push([Math.atan2(y, x) / R0, Math.atan2(z, Math.hypot(x, y)) / R0]); }
    return out;
  }
  const archi = new Map(); const arcoDi = (p) => { const k = p.lat + "," + p.lon; if (!archi.has(k)) archi.set(k, arco(S, p)); return archi.get(k); };
  function cerchio(c, km) { const out = []; for (let i = 0; i <= 64; i++) { const a = (i / 64) * 2 * Math.PI; out.push([c.lon + ((km / 111.32) * Math.sin(a)) / Math.cos(c.lat * R0), c.lat + (km / 110.57) * Math.cos(a)]); } return out; }
  const GRA = cerchio(ROMA, RAGGIO_GRA);
  function disegna(ora) {
    if (cv.clientWidth && Math.abs(cv.clientWidth - W) > 1) { const r = Rr / base; misura(); Rr = base * r; } // misurato quando la vista era nascosta, o schermo girato
    const z = Rr / base, css = getComputedStyle(document.documentElement), main = css.getPropertyValue("--main").trim() || "#c8ff00";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
    // mare
    const g = ctx.createRadialGradient(W / 2 - Rr * 0.35, H / 2 - Rr * 0.4, Rr * 0.1, W / 2, H / 2, Rr); g.addColorStop(0, "#0d2238"); g.addColorStop(1, "#02060b");
    ctx.save(); ctx.beginPath(); ctx.arc(W / 2, H / 2, Rr, 0, 2 * Math.PI); ctx.fillStyle = g; ctx.fill(); ctx.clip();
    // reticolo
    if (z < 20) { ctx.globalAlpha = 0.22; const passo = z < 2 ? 30 : z < 6 ? 10 : 5; for (let lo = -180; lo < 180; lo += passo) { const l = []; for (let la = -85; la <= 85; la += 5) l.push([lo, la]); linea(l, "#5f7d93", 0.6); } for (let la = -60; la <= 75; la += passo) { const l = []; for (let lo = -180; lo <= 180; lo += 4) l.push([lo, la]); linea(l, "#5f7d93", 0.6); } ctx.globalAlpha = 1; }
    // terre: piene da lontano, contorni precisi da vicino
    if (z < 6) for (const r of m.terra) linea(r, "rgba(200,255,0,.45)", 0.8, true, "#101a08");
    if (z < 6) { ctx.setLineDash([2, 3]); for (const r of m.confini) linea(r, "rgba(200,255,0,.22)", 0.6); ctx.setLineDash([]); }
    if (z >= 3 && z < 90) { for (const r of m.costaIt) linea(r, main, 1.3); ctx.setLineDash([3, 3]); for (const r of m.confiniIt) linea(r, "rgba(200,255,0,.35)", 0.8); ctx.setLineDash([]); }
    if (z >= 40) {
      for (const r of m.costaRm) linea(r, main, 1.6); for (const r of m.tevere) linea(r, "#4fb3ff", 2); for (const r of m.laghi) linea(r, "#4fb3ff", 1.4, true, "rgba(79,179,255,.18)");
      ctx.setLineDash([6, 5]); linea(GRA, "rgba(255,255,255,.55)", 1.4, true); ctx.setLineDash([]);
      const [x, y, zz] = proietta(ROMA.lon, ROMA.lat); if (zz > 0) { ctx.fillStyle = "rgba(255,255,255,.85)"; ctx.font = "700 13px system-ui, sans-serif"; ctx.textAlign = "center"; ctx.fillText("ROMA", X(x), Y(y) - 6); ctx.font = "500 10px system-ui, sans-serif"; ctx.fillText("Raccordo anulare", X(x), Y(y) + Rr * (RAGGIO_GRA / TERRA) + 14); }
      const [tx, ty, tz] = proietta(12.27, 41.74); if (tz > 0) { ctx.fillStyle = "rgba(79,179,255,.9)"; ctx.font = "600 11px system-ui, sans-serif"; ctx.fillText("Tevere", X(tx), Y(ty)); }
    }
    // linee verso le destinazioni
    const tutti = [...pts, ...extra], mossa = ridotto ? 0 : -((ora - t0) / 40) % 20;
    ctx.lineCap = "round";
    for (const p of tutti) { if (p.tipo === "sede") continue; const a = arcoDi(p); if (!a.length) continue; ctx.setLineDash([7, 7]); ctx.lineDashOffset = mossa; linea(a, p === scelto ? "#ffffff" : p.tipo === "meta" ? "rgba(255,179,71,.8)" : p.tipo === "piattaforma" ? main : "rgba(143,211,255,.75)", p === scelto ? 2.4 : 1.4); }
    ctx.setLineDash([]); ctx.lineDashOffset = 0;
    // segnaposto
    const etichette = [];
    for (const p of tutti) {
      const [x, y, zz] = proietta(p.lon, p.lat); if (zz < 0) continue; const sx = X(x), sy = Y(y); if (sx < -20 || sx > W + 20 || sy < -20 || sy > H + 20) continue; p._x = sx; p._y = sy;
      if (p.tipo === "sede") { const r = 7 + (ridotto ? 0 : Math.sin(ora / 320) * 2); ctx.beginPath(); ctx.arc(sx, sy, r + 7, 0, 2 * Math.PI); ctx.fillStyle = "rgba(200,255,0,.18)"; ctx.fill(); ctx.beginPath(); ctx.arc(sx, sy, r, 0, 2 * Math.PI); ctx.fillStyle = main; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = "#000"; ctx.stroke(); }
      else if (p.tipo === "piattaforma") { ctx.fillStyle = main; ctx.strokeStyle = "#000"; ctx.lineWidth = 2; ctx.beginPath(); ctx.rect(sx - 6, sy - 6, 12, 12); ctx.fill(); ctx.stroke(); }
      else { ctx.beginPath(); ctx.arc(sx, sy, p === scelto ? 6 : 4.2, 0, 2 * Math.PI); ctx.fillStyle = p.tipo === "meta" ? "#ffb347" : p.tipo === "cerca" ? "#ffffff" : "#8fd3ff"; ctx.fill(); ctx.lineWidth = 1.5; ctx.strokeStyle = "#000"; ctx.stroke(); }
      if (p.tipo === "sede" || p.tipo === "piattaforma" || p === scelto || p.tipo === "cerca" || z > 30) etichette.push(p);
    }
    ctx.font = "700 12px system-ui, sans-serif"; ctx.textAlign = "left"; const occupati = [];
    for (const p of etichette) {
      const t = p.tipo === "sede" ? `SEDE · ${p.nome}` : p.nome, w = ctx.measureText(t).width + 10, x = Math.max(4, p._x + 10 + w > W - 4 ? p._x - w - 6 : p._x + 10), y = p._y - 10; // se a destra non c'è posto, l'etichetta va a sinistra del punto
      if (occupati.some((o) => Math.abs(o.x - x) < w && Math.abs(o.y - y) < 16) && p !== scelto && p.tipo !== "sede") continue; occupati.push({ x, y });
      ctx.fillStyle = "rgba(0,0,0,.72)"; ctx.fillRect(x - 4, y - 12, w, 17); ctx.fillStyle = p.tipo === "sede" || p.tipo === "piattaforma" ? main : "#fff"; ctx.fillText(t, x + 1, y + 1);
    }
    ctx.restore();
    // bordo luminoso
    ctx.beginPath(); ctx.arc(W / 2, H / 2, Rr, 0, 2 * Math.PI); ctx.strokeStyle = "rgba(200,255,0,.5)"; ctx.lineWidth = 1.5; ctx.stroke();
  }
  function ciclo(ora) {
    if (!vivo) return; if (!cv.isConnected || !cv.closest(".vista.su")) { vivo = false; return; }
    if (anim) { const t = Math.min(1, (ora - anim.t) / 900), k = t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2; P.set(anim.l0 + (anim.l1 - anim.l0) * k, anim.p0 + (anim.p1 - anim.p0) * k); Rr = Math.exp(Math.log(anim.r0) + (Math.log(anim.r1) - Math.log(anim.r0)) * k); if (t >= 1) anim = null; }
    else if (giro && Rr <= base * 1.05 && ora > fermo) P.set(L0 + 0.04, P0);
    disegna(ora); raf = requestAnimationFrame(ciclo);
  }
  // dita e rotella
  const tocchi = new Map(); let pinch = 0;
  cv.addEventListener("pointerdown", (x) => { cv.setPointerCapture(x.pointerId); tocchi.set(x.pointerId, { x: x.clientX, y: x.clientY, x0: x.clientX, y0: x.clientY }); anim = null; fermo = performance.now() + 6000; if (tocchi.size === 2) { const [a, b] = [...tocchi.values()]; pinch = Math.hypot(a.x - b.x, a.y - b.y); } });
  cv.addEventListener("pointermove", (x) => {
    const t = tocchi.get(x.pointerId); if (!t) return; const dx = x.clientX - t.x, dy = x.clientY - t.y; t.x = x.clientX; t.y = x.clientY;
    if (tocchi.size === 1) P.set(L0 - (dx / Rr) / R0, P0 + (dy / Rr) / R0);
    else if (tocchi.size === 2) { const [a, b] = [...tocchi.values()], d = Math.hypot(a.x - b.x, a.y - b.y); if (pinch) zoomA(d / pinch); pinch = d; }
  });
  const fine = (x) => { const t = tocchi.get(x.pointerId); tocchi.delete(x.pointerId); pinch = 0; if (t && Math.hypot(x.clientX - t.x0, x.clientY - t.y0) < 6 && x.type === "pointerup") tocca(x); };
  cv.addEventListener("pointerup", fine); cv.addEventListener("pointercancel", fine);
  cv.addEventListener("wheel", (x) => { x.preventDefault(); zoomA(Math.exp(-x.deltaY * 0.0015)); fermo = performance.now() + 6000; }, { passive: false });
  function zoomA(f) { Rr = Math.max(base, Math.min(base * 400, Rr * f)); }
  function tocca(x) {
    const b = cv.getBoundingClientRect(), px = x.clientX - b.left, py = x.clientY - b.top; let mig = null, dm = 22;
    for (const p of [...pts, ...extra]) { if (p._x === undefined) continue; const d = Math.hypot(p._x - px, p._y - py); if (d < dm) { dm = d; mig = p; } }
    scegli(mig);
  }
  function scegli(p) {
    scelto = p; const box = $("#globo-info"); if (!box) return;
    if (!p) { box.innerHTML = ""; return; }
    const cl = p.id ? datiDi(p.id) : null, nav = cl ? navigaUrl(cl) : `https://www.google.com/maps/search/?api=1&query=${p.lat},${p.lon}`;
    box.innerHTML = `<b>${e(p.nome)}</b><small>${e(ETI[p.tipo])}${p.sotto ? " · " + e(p.sotto) : ""}${p.tipo !== "sede" ? ` · ${kmT(p.km)} dalla sede in linea d’aria` : ""}</small>${cl ? `<small>${e(indirizzoDi(cl))}</small>` : ""}<a class="b piccolo" href="${e(nav)}" target="_blank" rel="noopener">${ic("naviga", 16)} Naviga</a>`;
  }
  function vai(p, zoom) { anim = { t: performance.now(), l0: L0, l1: L0 + ((((p.lon - L0) % 360) + 540) % 360) - 180, p0: P0, p1: Math.max(-80, Math.min(80, p.lat)), r0: Rr, r1: base * zoom }; fermo = performance.now() + 8000; }
  addEventListener("resize", () => { const r = Rr / base; misura(); Rr = base * r; }, { passive: true });
  raf = requestAnimationFrame(ciclo);
  return { punti: [...pts], vai, scegli, zoom: () => Rr / base, aggiungi: (p) => { extra.splice(0, extra.length, p); }, stop: () => { vivo = false; cancelAnimationFrame(raf); } };
}
