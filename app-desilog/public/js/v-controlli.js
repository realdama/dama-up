/* DamaLog · controlli dei mezzi (veloci o completi, con i danni segnati sul disegno), problemi, incidenti e rapporto da stampare. */
import { $, $$, e, st, capo, ic, lista, doc, metti, togli, suCambio, oggiG, gData, dataBella, dataCorta, oraHM, quando, euro, leggiEuro, centIn, kmF, leggiNum, numIn, dtLocale, daDtLocale, apriFoglio, chiudiFoglio, campo, sel, inp, area, opz, mezziOpz, mezzoNome, datiDi, brindisi, vai, nomeDi, kmAttuali, imgA, campoFoto, fotoDa, scegliFoto, firma, salvaBlob, dovesono, mappaPos, telUrl } from "./base.js";
import { VOCI, gruppiPer, VOCI_GRAVI, TIPI_CONTROLLO, PARTIRE, DANNI, SERBATOIO, PROBLEMI, SERVE, CAMMINA, STATI_PROBLEMA, INCIDENTI, FERITI, AUTORITA, MODULO_BLU, MERCE, STATI_INCIDENTE, FOTO_INCIDENTE } from "./voci.js";
import { aperto } from "./v-turno.js";
import { tariffe } from "./v-prev.js";
import { LATI, latoDi, sagoma } from "./sagoma.js";

const mio = (x) => x.autore === st.io.id, puo = (x) => !x || capo() || mio(x), copia = (x) => JSON.parse(JSON.stringify(x));
const mezzoOra = () => aperto()?.dati.mezzo || "", giroOra = () => aperto()?.dati.giro || "";
const togliQ = (h) => history.replaceState(null, "", h);
const chiE = (x) => (mio(x) ? "" : ", " + e(nomeDi(x.autore)));
/** un gruppo di tasti: se ne sceglie uno, o più d'uno se il valore è un elenco */
const tasti = (nome, voci, val, et) => `<div class="scelte" role="group" aria-label="${e(et)}" data-gr="${nome}">${voci.map(([k, n]) => `<button type="button" data-val="${e(k)}" aria-pressed="${Array.isArray(val) ? val.includes(k) : String(val ?? "\0") === String(k)}">${e(n)}</button>`).join("")}</div>`;
const segna = (gr, val) => gr.querySelectorAll("[data-val]").forEach((b) => b.setAttribute("aria-pressed", String(Array.isArray(val) ? val.includes(b.dataset.val) : b.dataset.val === String(val ?? "\0"))));

/* ================= che cosa sappiamo di un mezzo ================= */
const controlliDi = (mezzo) => lista("controllo").filter((c) => c.dati.mezzo === mezzo).sort((a, b) => a.dati.ora - b.dati.ora);
/** le voci ancora da sistemare: un «a posto» in un controllo dopo, o «Sistemata» di chi gestisce, le toglie */
export function daSistemare(mezzo) {
  const m = new Map();
  for (const c of controlliDi(mezzo)) for (const [k, v] of Object.entries(c.dati.voci || {})) { if (v === "no" && !c.dati.sistemate?.[k]) m.set(k, { id: c.id, ora: c.dati.ora, nota: c.dati.nv?.[k] || c.dati.note || "" }); else if (v !== "na") m.delete(k); }
  return m;
}
/** i danni già visti: quelli dell'ultimo controllo in cui sono stati segnati */
export const danniDi = (mezzo) => controlliDi(mezzo).reverse().find((c) => c.dati.danni)?.dati.danni || [];
const LUOGO = { sx: "lato sinistro", dx: "lato destro", sopra: "sopra", davanti: "davanti", dietro: "dietro" };
/** i lati che hanno almeno un danno, uno accanto all'altro */
export const danniVisti = (tipo, punti) => { const lati = Object.keys(LATI).filter((k) => punti.some((p) => latoDi(p) === k)); return punti.length ? `<div class="danni-visti">${lati.map((k) => `<figure>${sagoma(tipo, k, punti, oggiG())}<figcaption>${LATI[k][0]}</figcaption></figure>`).join("")}</div><ol class="danni-l">${punti.map((p) => `<li><b>${e(DANNI[p.t])}</b>, ${LUOGO[latoDi(p)]}${p.n ? `: ${e(p.n)}` : ""} <small class="piccolo">${p.g === oggiG() ? "visto oggi" : `visto il ${e(dataCorta(p.g))}`}</small></li>`).join("")}</ol>` : ""; };

/** il riquadro per segnare i danni: si sceglie il lato e che cos'è, poi si tocca il punto sul disegno */
/** se il dito cade fuori dal disegno, il punto va sul bordo più vicino del mezzo */
function sulMezzo(svg, q) {
  const f = [...svg.querySelectorAll(".sag-c, .sag-v, .sag-r, .sag-m, .sag-f")].filter((x) => x.isPointInFill), dentro = (x) => { const p = svg.createSVGPoint(), m = x.getCTM(), r = svg.getCTM(); p.x = q.x; p.y = q.y; const l = m && r ? p.matrixTransform(r.inverse().multiply(m).inverse()) : p; return x.isPointInFill(l) || x.isPointInStroke(l); };
  if (!f.length || f.some(dentro)) return [q.x, q.y]; let meglio = [q.x, q.y], d = Infinity;
  for (const x of f) { const n = x.getTotalLength(), m = svg.getCTM().inverse().multiply(x.getCTM()); for (let i = 0; i <= 60; i++) { const p = x.getPointAtLength((n * i) / 60).matrixTransform(m), k = Math.hypot(p.x - q.x, p.y - q.y); if (k < d) { d = k; meglio = [p.x, p.y]; } } }
  return meglio;
}
function quadroDanni(host, s, tipo, dopo = () => {}) {
  let lato = s.danni.length ? latoDi(s.danni[s.danni.length - 1]) : "sx", t = "graffio";
  const disegna = () => {
    host.innerHTML = `<div class="filtri" role="group" aria-label="Lato del mezzo">${Object.entries(LATI).map(([k, [n]]) => { const q = s.danni.filter((p) => latoDi(p) === k).length; return `<button type="button" data-lato="${k}" aria-pressed="${lato === k}">${n}${q ? ` <i class="bollino">${q}</i>` : ""}</button>`; }).join("")}</div>
    <div class="scelte" role="group" aria-label="Che danno è">${opz(DANNI).map(([k, n]) => `<button type="button" data-dt="${k}" aria-pressed="${t === k}">${n}</button>`).join("")}</div>
    <div class="sagoma-box">${sagoma(tipo(), lato, s.danni, oggiG())}</div>
    <p class="piccolo">${s.danni.length ? "I punti bianchi c’erano già, quelli rossi sono di oggi." : "Tocca il disegno dove c’è il danno."}</p>
    ${s.danni.length ? `<ol class="danni-l scrivi">${s.danni.map((p, i) => `<li><span><b>${e(DANNI[p.t])}</b>, ${LUOGO[latoDi(p)]}</span><input class="in" data-dn="${i}" value="${e(p.n)}" maxlength="60" placeholder="Per esempio: 10 cm sulla porta" aria-label="Nota sul danno ${i + 1}"><button type="button" class="b fantasma" data-togli-d="${i}" aria-label="Togli il danno ${i + 1}">${ic("x", 18, 3)}</button></li>`).join("")}</ol>` : ""}`;
  };
  host.onclick = (x) => {
    const l = x.target.closest("[data-lato]"), k = x.target.closest("[data-dt]"), v = x.target.closest("[data-togli-d]"), svg = x.target.closest("svg.sagoma");
    if (l) { lato = l.dataset.lato; disegna(); }
    else if (k) { t = k.dataset.dt; disegna(); }
    else if (v) { s.danni.splice(+v.dataset.togliD, 1); disegna(); dopo(); }
    else if (svg) {
      const q = new DOMPoint(x.clientX, x.clientY).matrixTransform(svg.getScreenCTM().inverse()), vicino = s.danni.findIndex((p) => Math.hypot(p.x - q.x, p.y * 0.7 - q.y) < 22);
      if (vicino >= 0) { host.querySelector(`[data-dn="${vicino}"]`)?.focus(); return; }
      if (s.danni.length >= 30) { brindisi("Si possono segnare al massimo 30 punti", "male"); return; }
      const [a, b, w, h] = LATI[lato][1], [qx, qy] = sulMezzo(svg, q), px = Math.min(a + w, Math.max(a, qx)), py = Math.min(b + h, Math.max(b, qy));
      s.danni.push({ x: Math.round(px), y: Math.round(py / 0.7), t, n: "", g: oggiG() }); disegna(); dopo();
    }
  };
  host.onchange = (x) => { const i = x.target.closest("[data-dn]"); if (i) { s.danni[+i.dataset.dn].n = i.value.trim(); dopo(); } };
  disegna(); return disegna;
}
const riquadroFirma = (id, fatta) => `${fatta ? `<p class="piccolo">Già firmato. Per cambiarla firma di nuovo.</p>${imgA(fatta, "allegato firma-vista")}` : ""}<div class="firma-box"><canvas id="${id}" aria-label="Riquadro per la firma"></canvas><span class="linea"></span><button type="button" class="b piccolo pulisci" data-pulisci>Pulisci</button></div>`;

/* ================= CONTROLLI ================= */
let contrMezzo = "";
const esito = (d) => { const no = Object.entries(d.voci || {}).filter(([k, x]) => x === "no" && !d.sistemate?.[k]).map(([k]) => VOCI[k]); return { no, colore: d.partire === "no" && no.length ? "var(--male)" : no.length ? "var(--forse)" : "var(--ok)" }; };
export function vistaControlli(q) {
  const v = $("#v-controlli"), tutti = lista("controllo").sort((a, b) => b.dati.ora - a.dati.ora), mezzi = lista("mezzo").filter((m) => m.dati.attivo !== false).sort((a, b) => a.dati.nome.localeCompare(b.dati.nome));
  const oggi = new Set(tutti.filter((c) => gData(c.dati.ora) === oggiG()).map((c) => c.dati.mezzo)), manca = mezzi.filter((m) => !oggi.has(m.id)), rotti = mezzi.map((m) => [m, daSistemare(m.id)]).filter(([, x]) => x.size), quanti = rotti.reduce((n, [, x]) => n + x.size, 0);
  if (contrMezzo && !mezzi.some((m) => m.id === contrMezzo)) contrMezzo = "";
  const l = tutti.filter((c) => !contrMezzo || c.dati.mezzo === contrMezzo);
  v.innerHTML = `<h1 id="t-controlli">Controlli <em>del mezzo</em></h1><p class="sotto">Prima di partire e al rientro. Se qualcosa non va, chi gestisce lo sa subito.</p>
  <button class="b primo largo grande" type="button" data-nuovo-contr style="margin-bottom:14px">${ic("spunta", 24)} Nuovo controllo</button>
  ${mezzi.length ? `<div class="kpi"><div class="${manca.length ? "" : "lime"}"><b>${mezzi.length - manca.length} di ${mezzi.length}</b><small>Mezzi controllati oggi</small></div><div class="${quanti ? "male" : "lime"}"><b>${quanti}</b><small>${quanti === 1 ? "Cosa da sistemare" : "Cose da sistemare"}</small></div></div>` : ""}
  ${manca.length ? `<div class="gruppo-tit">Ancora da controllare oggi</div><div class="scelte">${manca.map((m) => `<button type="button" data-nuovo-contr="${e(m.id)}">${e(m.dati.nome)}</button>`).join("")}</div>` : ""}
  ${rotti.length ? `<div class="gruppo-tit">Da sistemare</div>${rotti.map(([m, x]) => `<div class="carta"><div class="riga fra"><h3 style="margin:0"><a href="#mezzo?id=${e(m.id)}">${e(m.dati.nome)}</a></h3>${m.dati.targa ? `<span class="etichetta">${e(m.dati.targa)}</span>` : ""}</div>${[...x].map(([k, o]) => rigaRotta(k, o)).join("")}</div>`).join("")}` : ""}
  ${tutti.length ? `<div class="gruppo-tit">Storico</div>${mezzi.length > 1 ? `<label class="campo"><span class="sr">Mezzo</span>${sel("quale", [["", "Tutti i mezzi"], ...mezzi.map((m) => [m.id, m.dati.nome])], contrMezzo, 'id="contr-mezzo"')}</label>` : ""}
  ${l.length ? `<div class="elenco">${l.slice(0, 120).map((c) => { const { no, colore } = esito(c.dati); return `<button class="voce" type="button" data-contr="${e(c.id)}" style="--c:${colore}"><span class="ic">${ic(no.length ? "avviso" : "spunta")}</span><span class="tx"><b>${e(mezzoNome(c.dati.mezzo) || "Mezzo")}</b><small class="uno">${e(dataCorta(gData(c.dati.ora)))} ${oraHM(c.dati.ora)}, ${e(TIPI_CONTROLLO[c.dati.tipo || "partenza"].toLowerCase())}${chiE(c)}</small><small class="uno">${no.length ? e(no.join(", ")) : "Tutto a posto"}</small></span>${c.dati.partire === "no" && no.length ? `<span class="etichetta no">Fermo</span>` : ""}</button>`; }).join("")}</div>` : `<p class="piccolo">Nessun controllo per questo mezzo.</p>`}` : ""}`;
  $("#contr-mezzo")?.addEventListener("change", (x) => { contrMezzo = x.target.value; x.target.blur(); vistaControlli(); });
  if (q?.get("nuovo")) { togliQ("#controlli"); foglioContr(null, q.get("mezzo")); }
}
export const rigaRotta = (k, o) => `<div class="rotta"><span class="tx"><b>${e(VOCI[k])}</b><small>${o.nota ? e(o.nota) + ", " : ""}segnalato ${e(quando(o.ora))}</small></span>${capo() ? `<button class="b piccolo" type="button" data-sistema="${e(o.id)}" data-voce="${k}">Sistemata</button>` : ""}</div>`;

const BOZZA = "desilog.bozza.controllo";
const leggiBozza = () => { try { const b = JSON.parse(localStorage.getItem(BOZZA) || "null"); return b && b.chi === st.io.id && Date.now() - b.quando < 12 * 36e5 ? b.s : null; } catch { return null; } };
const viaBozza = () => { try { localStorage.removeItem(BOZZA); } catch {} };
const nuovoContr = (mezzo) => ({ tipo: controlliDi(mezzo).some((c) => gData(c.dati.ora) === oggiG() && (c.dati.tipo || "partenza") === "partenza") ? "rientro" : "partenza", modo: "veloce", mezzo, voci: {}, nv: {}, sistemate: {}, km: 0, carburante: null, gradi: null, partire: "", danni: copia(danniDi(mezzo)), note: "", foto: [], firma: "" });

export function foglioContr(id, mezzo) {
  const r = id ? doc(id) : null; if (id && !r) return; if (r && !puo(r)) { schedaContr(id); return; }
  const b = r ? null : leggiBozza(), ripreso = !!b && (!mezzo || b.mezzo === mezzo), s = r ? { ...nuovoContr(""), danni: [], ...copia(r.dati) } : ripreso ? b : nuovoContr(mezzo || mezzoOra());
  const M = () => datiDi(s.mezzo) || {}, voci = (veloce = s.modo === "veloce") => gruppiPer(M(), veloce).flatMap(([, , l]) => l), chieste = () => voci().filter((k) => k in VOCI);
  apriFoglio(id ? "Modifica il controllo" : "Controllo del mezzo", `<form id="f-contr" novalidate>
    ${ripreso ? `<div class="nota lime riga fra"><span>È il controllo che avevi iniziato.</span><button class="b piccolo" type="button" data-ricomincia>Ricomincia</button></div>` : ""}
    ${campo("Mezzo", sel("mezzo", mezziOpz("Scegli"), s.mezzo, "required"))}${campo("Km", inp("km", s.km || (s.mezzo ? kmAttuali(s.mezzo) || "" : ""), 'inputmode="numeric" maxlength="8"'))}
    <div class="campo">Quando${tasti("tipo", opz(TIPI_CONTROLLO), s.tipo, "Quando")}</div>
    <div class="campo">Quante voci<div id="modo-c"></div></div>
    <div id="voci-c"></div>
    <div class="campo" id="carb-c">Carburante${tasti("carburante", [[0, "Vuoto"], [2, "1/4"], [4, "Metà"], [6, "3/4"], [8, "Pieno"]], s.carburante, "Carburante")}</div>
    <div id="gradi-c"></div>
    <details class="carta piatta" id="danni-d"><summary><b>Danni sulla carrozzeria</b><small id="danni-n"></small></summary><div id="danni-c" style="margin-top:12px"></div></details>
    <div class="campo">Il mezzo può partire?<div id="partire-c"></div></div>
    ${campo("Note", area("note", s.note, 'maxlength="300" placeholder="Altro da dire a chi gestisce"'))}
    ${campoFoto(s.foto, 8, "Foto")}
    <details class="carta piatta" id="firma-d"><summary><b>Firma</b><small>${s.firma ? "fatta" : "se serve"}</small></summary><div style="margin-top:12px">${riquadroFirma("firma-contr", s.firma)}</div></details>
    <div class="azioni riga"><button class="b primo grande" style="flex:1" type="submit">Salva il controllo</button></div></form>`);
  const f = $("#f-contr"); let scelto = !!r || (ripreso && !!s.partireMio), pad = null;
  const proposta = () => { const no = voci(false).filter((k) => s.voci[k] === "no"); return no.some((k) => VOCI_GRAVI.includes(k)) ? "no" : no.length ? "attenzione" : "si"; };
  const riga = (k) => `<div class="voce-c${s.voci[k] === "no" ? " male" : ""}" data-riga="${k}"><span><b>${e(VOCI[k])}</b></span><span class="tre">${[["ok", "spunta", "a posto"], ["no", "x", "da sistemare"], ["na", "", "non serve"]].map(([val, i, n]) => `<button type="button" data-v="${val}" data-k="${k}" aria-pressed="${s.voci[k] === val}" aria-label="${e(VOCI[k])}: ${n}">${i ? ic(i, 20, 3) : "—"}</button>`).join("")}</span>${s.voci[k] === "no" ? `<input class="in" data-nv="${k}" value="${e(s.nv[k] || "")}" maxlength="120" placeholder="Che cosa non va?" aria-label="${e(VOCI[k])}: che cosa non va">` : ""}</div>`;
  const conti = () => { for (const [g, , l] of gruppiPer(M(), s.modo === "veloce")) { const c = f.querySelector(`[data-conta="${g}"]`); if (c) c.textContent = `${l.filter((k) => s.voci[k]).length} di ${l.length}`; } if (!scelto) s.partire = proposta(); $("#partire-c").innerHTML = tasti("partire", opz(PARTIRE), s.partire, "Il mezzo può partire?"); $("#danni-n").textContent = s.danni.length ? `${s.danni.length} ${s.danni.length === 1 ? "punto" : "punti"}` : "nessuno"; };
  const disegna = () => {
    $("#modo-c").innerHTML = tasti("modo", [["veloce", `Veloce, ${voci(true).length} voci`], ["completo", `Completo, ${voci(false).length} voci`]], s.modo, "Quante voci");
    $("#voci-c").innerHTML = gruppiPer(M(), s.modo === "veloce").map(([g, n, l]) => `<section class="gruppo-v"><div class="riga fra"><span><b>${e(n)}</b> <small class="piccolo" data-conta="${g}"></small></span><button class="b piccolo sole" type="button" data-gruppo-ok="${g}">Tutto ok</button></div><div class="voci-controllo">${l.map(riga).join("")}</div></section>`).join("");
    $("#carb-c").hidden = ["rimorchio", "semirimorchio"].includes(M().tipo);
    $("#gradi-c").innerHTML = M().frigo ? campo("Gradi nel vano (°C)", inp("gradi", numIn(s.gradi ?? ""), 'inputmode="decimal" placeholder="Per esempio 1,5"'), r ? "" : "Finisce anche nel registro delle temperature") : "";
    quadroDanni($("#danni-c"), s, () => M().tipo, () => { conti(); bozza(); }); conti();
  };
  const raccogli = () => { s.mezzo = f.mezzo.value; s.km = +f.km.value || 0; s.note = f.note.value.trim(); s.foto = fotoDa(f); if (f.gradi) s.gradi = leggiNum(f.gradi.value); };
  const bozza = () => { if (r) return; raccogli(); if (!Object.keys(s.voci).length && !s.foto.length) return; try { localStorage.setItem(BOZZA, JSON.stringify({ chi: st.io.id, quando: Date.now(), s: { ...s, partireMio: scelto } })); } catch {} };
  disegna();
  f.mezzo.onchange = () => { s.mezzo = f.mezzo.value; f.km.value = kmAttuali(s.mezzo) || ""; if (!r) s.danni = copia(danniDi(s.mezzo)); disegna(); bozza(); };
  $("#firma-d").addEventListener("toggle", (x) => { if (x.target.open) { x.target.scrollIntoView({ block: "center" }); if (pad) pad.ridimensiona(); else pad = firma($("#firma-contr")); } });
  f.addEventListener("click", (x) => {
    const b2 = x.target.closest("[data-k]"), g = x.target.closest("[data-gruppo-ok]"), t = x.target.closest("[data-gr] [data-val]");
    if (b2) { const k = b2.dataset.k; s.voci[k] = b2.dataset.v; if (b2.dataset.v !== "no") delete s.nv[k]; f.querySelector(`[data-riga="${k}"]`).outerHTML = riga(k); conti(); f.querySelector(`[data-k="${k}"][data-v="${s.voci[k]}"]`)?.focus({ preventScroll: true }); }
    if (g) { const l = gruppiPer(M(), s.modo === "veloce").find(([k]) => k === g.dataset.gruppoOk)[2]; for (const k of l) if (!s.voci[k]) { s.voci[k] = "ok"; f.querySelector(`[data-riga="${k}"]`).outerHTML = riga(k); } conti(); }
    if (t) { const n = t.closest("[data-gr]").dataset.gr, val = t.dataset.val; if (n === "modo") { s.modo = val; disegna(); } else { if (n === "partire") scelto = true; s[n] = n === "carburante" ? (s.carburante === +val ? null : +val) : val; segna(t.parentElement, s[n]); } }
    if (x.target.closest("[data-pulisci]")) pad?.pulisci();
    if (x.target.closest("[data-ricomincia]")) { viaBozza(); foglioContr(null, mezzo || s.mezzo); return; }
    if (b2 || g || t) bozza();
  });
  f.addEventListener("change", (x) => { const n = x.target.closest("[data-nv]"); if (n) s.nv[n.dataset.nv] = n.value.trim(); bozza(); });
  f.onsubmit = async (x) => {
    x.preventDefault(); raccogli(); f.querySelectorAll("[data-nv]").forEach((n) => { s.nv[n.dataset.nv] = n.value.trim(); });
    if (!s.mezzo) { brindisi("Scegli il mezzo", "male"); f.mezzo.focus(); return; }
    const porta = (k, t) => { brindisi(t, "male"); f.querySelector(`[data-riga="${k}"]`)?.scrollIntoView({ block: "center", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); };
    const manca = chieste().find((k) => !s.voci[k]); if (manca) { porta(manca, `Manca: ${VOCI[manca]}`); return; }
    const muta = voci(false).find((k) => s.voci[k] === "no" && !s.nv[k]); if (muta && !s.note) { if (!f.querySelector(`[data-riga="${muta}"]`)) { s.modo = "completo"; disegna(); } porta(muta, `Scrivi che cosa non va: ${VOCI[muta]}`); f.querySelector(`[data-nv="${muta}"]`)?.focus({ preventScroll: true }); return; }
    const prec = kmAttuali(s.mezzo); if (!r && s.km && prec && s.km < prec - 50 && !confirm(`I km (${s.km}) sono meno degli ultimi segnati (${prec}). Salvare lo stesso?`)) return;
    if (pad && !pad.vuota()) { const im = await pad.blob(); if (im) s.firma = await salvaBlob(im, "image/png"); }
    const { partireMio, ...dati } = s, buone = voci(false), no = buone.filter((k) => s.voci[k] === "no"), gradi = M().frigo ? s.gradi : null;
    metti("controllo", { ...dati, ora: r ? r.dati.ora : Date.now(), voci: Object.fromEntries(buone.filter((k) => s.voci[k]).map((k) => [k, s.voci[k]])), nv: Object.fromEntries(no.filter((k) => s.nv[k]).map((k) => [k, s.nv[k]])), gradi }, id || undefined);
    if (!r && gradi !== null) metti("temperatura", { ora: Date.now(), mezzo: s.mezzo, giro: giroOra(), gradi, nota: "Dal controllo del mezzo" });
    viaBozza(); chiudiFoglio(); brindisi(s.partire === "no" ? "Salvato: il mezzo resta fermo, chi gestisce è avvisato" : no.length ? "Salvato: chi gestisce è avvisato" : r ? "Controllo salvato" : "Controllo salvato: buon viaggio");
  };
}

/** la scheda di un controllo, da leggere: la vede tutta la squadra */
export function schedaContr(id) {
  const c = doc(id); if (!c) return; const d = c.dati, m = datiDi(d.mezzo) || {}, per = (v) => Object.entries(d.voci || {}).filter(([, x]) => x === v).map(([k]) => k), no = per("no"), ok = per("ok"), na = per("na"), P = { si: "ok", attenzione: "forse", no: "no" };
  apriFoglio("Controllo del mezzo", `<div class="scheda-c"><p class="riga"><span class="etichetta">${e(TIPI_CONTROLLO[d.tipo || "partenza"])}</span>${d.partire ? `<span class="etichetta ${P[d.partire]}">${e(PARTIRE[d.partire])}</span>` : ""}</p>
    <h3>${e(mezzoNome(d.mezzo) || "Mezzo")}</h3><p class="piccolo">${e(dataBella(gData(d.ora)))} alle ${oraHM(d.ora)}, ${e(nomeDi(c.autore))}</p>
    ${d.km || d.carburante !== null && d.carburante !== undefined || d.gradi !== null && d.gradi !== undefined ? `<div class="kpi">${d.km ? `<div><b>${d.km.toLocaleString("it-IT")}</b><small>Km</small></div>` : ""}${d.carburante !== null && d.carburante !== undefined ? `<div><b>${SERBATOIO[d.carburante]}</b><small>Carburante</small></div>` : ""}${d.gradi !== null && d.gradi !== undefined ? `<div class="${m.frigo && (d.gradi > m.tmax || d.gradi < m.tmin) ? "male" : ""}"><b>${numIn(d.gradi)} °C</b><small>Nel vano</small></div>` : ""}</div>` : ""}
    ${no.length ? `<div class="carta piatta"><b>Da sistemare</b>${no.map((k) => `<div class="rotta"><span class="tx"><b>${e(VOCI[k])}</b><small>${d.nv?.[k] ? e(d.nv[k]) : "Senza nota"}</small></span>${d.sistemate?.[k] ? `<span class="etichetta ok">Sistemata il ${e(dataCorta(gData(d.sistemate[k])))}</span>` : capo() ? `<button class="b piccolo" type="button" data-sistema="${e(id)}" data-voce="${k}">Sistemata</button>` : `<span class="etichetta no">Aperta</span>`}</div>`).join("")}</div>` : `<p class="nota lime">Tutto a posto: ${ok.length} voci controllate.</p>`}
    ${ok.length || na.length ? `<details class="carta piatta"><summary><b>Tutte le voci</b><small>${ok.length + no.length + na.length}</small></summary><p class="piccolo" style="margin-top:10px">${ok.length ? `<b>A posto:</b> ${e(ok.map((k) => VOCI[k]).join(", "))}.` : ""}${na.length ? `<br><b>Non servivano:</b> ${e(na.map((k) => VOCI[k]).join(", "))}.` : ""}</p></details>` : ""}
    ${d.danni?.length ? `<div class="carta piatta"><b>Danni sulla carrozzeria</b>${danniVisti(m.tipo, d.danni)}</div>` : ""}
    ${d.note ? `<p class="nota">${e(d.note)}</p>` : ""}${d.foto?.length ? `<div class="galleria">${d.foto.map((x) => `<a href="/allegati/${e(x)}" target="_blank" rel="noopener">${imgA(x)}</a>`).join("")}</div>` : ""}${d.firma ? `<p class="piccolo">Firma di ${e(nomeDi(c.autore))}</p><div class="galleria">${imgA(d.firma, "allegato firma")}</div>` : ""}
    <div class="riga azioni"><a class="b" style="flex:1" href="#rapporto?id=${e(id)}">${ic("stampa", 20)} Stampa</a>${puo(c) ? `<button class="b" type="button" data-mod-contr="${e(id)}">${ic("matita", 20)} Modifica</button><button class="b rosso" type="button" data-via-contr="${e(id)}" aria-label="Elimina il controllo">${ic("cestino", 20)}</button>` : ""}</div></div>`);
}

/* ================= PROBLEMI ================= */
let probFiltro = "aperto";
const coloreP = (d) => (d.stato === "risolto" ? "var(--ok)" : d.gravita === "alta" ? "var(--male)" : d.stato === "preso" ? "var(--cielo)" : "var(--forse)");
export function vistaProblemi(q) {
  const v = $("#v-problemi"), tutti = lista("problema").sort((a, b) => b.dati.ora - a.dati.ora), n = (s) => tutti.filter((p) => p.dati.stato === s).length, l = tutti.filter((p) => p.dati.stato === probFiltro);
  v.innerHTML = `<h1 id="t-problemi"><em>Problemi</em></h1><p class="sotto">Guasti, gomme, ritardi, merce, multe: chi gestisce riceve subito la notifica e tu vedi quando se ne occupa.</p>
  <div class="due-tasti"><button class="b primo grande" type="button" data-nuovo-prob>${ic("avviso", 24)} Segnala un problema</button><a class="b rosso grande" href="#incidente?nuovo=1">${ic("sirena", 24)} C’è stato un incidente</a></div>
  <div class="filtri" role="group" aria-label="Stato">${opz(STATI_PROBLEMA).map(([k, t]) => `<button type="button" data-pf="${k}" aria-pressed="${probFiltro === k}">${t}${k !== "risolto" && n(k) ? ` <i class="bollino">${n(k)}</i>` : ""}</button>`).join("")}</div>
  ${l.length ? `<div class="elenco">${l.slice(0, 150).map((p) => `<button class="voce" type="button" data-prob="${e(p.id)}" style="--c:${coloreP(p.dati)}"><span class="ic">${ic(p.dati.stato === "risolto" ? "spunta" : "avviso")}</span><span class="tx"><b>${e(PROBLEMI[p.dati.tipo])}${p.dati.gravita === "alta" && p.dati.stato !== "risolto" ? ` <span class="etichetta no">Urgente</span>` : ""}${p.dati.cammina === "no" && p.dati.stato !== "risolto" ? ` <span class="etichetta forse">Fermo</span>` : ""}</b><small>${e(p.dati.testo)}</small><small>${e(quando(p.dati.ora))}, ${e(nomeDi(p.autore))}${p.dati.mezzo ? ", " + e(mezzoNome(p.dati.mezzo)) : ""}</small></span></button>`).join("")}</div>` : `<div class="vuoto">${ic("spunta", 34)}${{ aperto: "Nessun problema da vedere.", preso: "Nessun problema in corso.", risolto: "Nessun problema risolto." }[probFiltro]}</div>`}
  <a class="b largo" style="margin-top:14px" href="#incidenti">${ic("sirena", 22)} Vedi gli incidenti</a>`;
  v.onclick = (x) => { const b = x.target.closest("[data-pf]"); if (b) { probFiltro = b.dataset.pf; vistaProblemi(); } };
  if (q?.get("nuovo")) { togliQ("#problemi"); foglioProb(null, q.get("mezzo")); }
}
const PROB_VELOCI = ["guasto", "gomma", "batteria", "spia", "frigo", "ritardo", "merce", "cliente"], GRAVITA = [["bassa", "Si può aspettare"], ["media", "Da sistemare presto"], ["alta", "Urgente: sono fermo"]];
export function foglioProb(id, mezzo) {
  const r = id ? doc(id) : null; if (id && !r) return; const s = { ora: Date.now(), tipo: "guasto", gravita: "media", serve: [], cammina: "", mezzo: mezzo || mezzoOra(), giro: giroOra(), testo: "", foto: [], pos: null, stato: "aperto", presoDa: "", presoIl: 0, risposta: "", ...(r ? copia(r.dati) : {}) }, scrive = !r || mio(r), g = capo() && !!r;
  const tipi = (tutti) => tasti("tipo", (tutti ? Object.keys(PROBLEMI) : PROB_VELOCI).map((k) => [k, PROBLEMI[k]]), s.tipo, "Che problema è");
  apriFoglio(r ? PROBLEMI[s.tipo] : "Segnala un problema", `<form id="f-prob" novalidate>
    ${scrive ? `<div id="tipi-c">${tipi(!PROB_VELOCI.includes(s.tipo))}</div>${PROB_VELOCI.includes(s.tipo) ? `<button class="b piccolo fantasma" type="button" data-tutti-tipi>Altri tipi di problema</button>` : ""}
    <p class="nota forte" id="va-incidente" ${s.tipo === "incidente" ? "" : "hidden"}>Per un incidente c’è la scheda completa, con foto, dati dell’altro veicolo e danni. <a href="#incidente?nuovo=1">Apri la scheda incidente</a></p>
    <div class="campo">Quanto è grave?${tasti("gravita", GRAVITA, s.gravita, "Quanto è grave")}</div>
    ${campo("Mezzo", sel("mezzo", mezziOpz(), s.mezzo))}
    <div class="campo" id="cammina-c" ${s.mezzo ? "" : "hidden"}>Il mezzo cammina?${tasti("cammina", opz(CAMMINA), s.cammina, "Il mezzo cammina?")}</div>
    ${campo("Che cosa succede?", area("testo", s.testo, 'maxlength="500" placeholder="Dove sei e che cosa è successo"'))}
    <div class="campo">Che cosa ti serve?${tasti("serve", opz(SERVE), s.serve, "Che cosa ti serve")}</div>
    ${campoFoto(s.foto, 6, "Foto")}
    <button class="b largo" type="button" data-dove>${ic("pin", 20)} <span>${s.pos ? "Posizione aggiunta" : "Aggiungi dove sei"}</span></button>`
    : `<p><b>${e(nomeDi(r.autore))}</b>, ${e(quando(s.ora))}${s.mezzo ? ", " + e(mezzoNome(s.mezzo)) : ""}</p><p class="riga"><span class="etichetta ${s.gravita === "alta" ? "no" : "forse"}">${{ bassa: "Può aspettare", media: "Da sistemare presto", alta: "Urgente" }[s.gravita]}</span>${s.cammina ? `<span class="etichetta ${s.cammina === "no" ? "no" : ""}">${{ si: "Il mezzo cammina", piano: "Il mezzo va piano", no: "Il mezzo è fermo" }[s.cammina]}</span>` : ""}</p><p>${e(s.testo)}</p>${s.serve.length ? `<p class="nota">Serve: ${e(s.serve.map((k) => SERVE[k].toLowerCase()).join(", "))}.</p>` : ""}${s.foto.length ? `<div class="galleria">${s.foto.map((x) => `<a href="/allegati/${e(x)}" target="_blank" rel="noopener">${imgA(x)}</a>`).join("")}</div>` : ""}`}
    ${s.pos ? `<p style="margin-top:12px"><a class="b piccolo" href="${e(mappaPos(s.pos))}" target="_blank" rel="noopener">${ic("mappa", 18)} Vedi il punto sulla mappa</a></p>` : ""}
    ${s.presoDa ? `<p class="nota">${e(nomeDi(s.presoDa))} se ne occupa da ${e(quando(s.presoIl))}.</p>` : ""}
    ${g ? `<div class="gruppo-tit">Che cosa facciamo</div>${tasti("stato", opz(STATI_PROBLEMA), s.stato, "Stato")}${campo("Risposta", area("risposta", s.risposta, 'maxlength="300" placeholder="La riceve chi ha segnalato"'))}` : s.risposta ? `<p class="nota lime">${e(s.risposta)}</p>` : ""}
    ${scrive || g ? `<div class="azioni riga"><button class="b primo grande" style="flex:1" type="submit">${r ? "Salva" : "Invia a chi gestisce"}</button>${r && mio(r) && !g && s.stato !== "risolto" ? `<button class="b" type="button" data-fatto>Ho risolto</button>` : ""}${r ? `<button class="b rosso" type="button" data-via-prob aria-label="Elimina la segnalazione">${ic("cestino", 22)}</button>` : ""}</div>` : ""}</form>`);
  const f = $("#f-prob"); if (!scrive && !g) { f.onsubmit = (x) => x.preventDefault(); return; }
  if (f.mezzo) f.mezzo.onchange = () => { $("#cammina-c").hidden = !f.mezzo.value; };
  const manda = () => {
    if (scrive) { s.testo = f.testo.value.trim(); if (!s.testo) { brindisi("Scrivi che cosa succede", "male"); f.testo.focus(); return; } s.mezzo = f.mezzo.value; s.foto = fotoDa(f); if (!s.mezzo) s.cammina = ""; }
    if (g) { s.risposta = f.risposta.value.trim(); if (s.stato === "preso" && !s.presoDa) { s.presoDa = st.io.id; s.presoIl = Date.now(); } }
    metti("problema", s, id || undefined); chiudiFoglio(); if (!r) probFiltro = "aperto"; brindisi(r ? "Salvato" : "Inviato: chi gestisce riceve la notifica");
  };
  f.addEventListener("click", async (x) => {
    const t = x.target.closest("[data-gr] [data-val]");
    if (t) { const n = t.closest("[data-gr]").dataset.gr, k = t.dataset.val; if (n === "serve") s.serve = k === "informare" ? (s.serve.includes(k) ? [] : [k]) : s.serve.includes(k) ? s.serve.filter((y) => y !== k) : [...s.serve.filter((y) => y !== "informare"), k]; else s[n] = n === "cammina" && s.cammina === k ? "" : k; segna(t.closest("[data-gr]"), s[n]); if (n === "tipo") $("#va-incidente").hidden = k !== "incidente"; if (n === "cammina" && k === "no" && s.gravita !== "alta") { s.gravita = "alta"; segna(f.querySelector('[data-gr="gravita"]'), "alta"); } }
    if (x.target.closest("[data-tutti-tipi]")) { $("#tipi-c").innerHTML = tipi(true); x.target.closest("[data-tutti-tipi]").remove(); }
    const d = x.target.closest("[data-dove]"); if (d) { d.disabled = true; const p = await dovesono(true); d.disabled = false; if (p) { s.pos = p; d.querySelector("span").textContent = "Posizione aggiunta"; } else brindisi("Il telefono non dà la posizione: controlla i permessi", "male"); }
    if (x.target.closest("[data-fatto]")) { s.stato = "risolto"; manda(); }
    if (x.target.closest("[data-via-prob]") && confirm("Eliminare la segnalazione?")) { togli(id); chiudiFoglio(); }
  });
  f.onsubmit = async (x) => { x.preventDefault(); if (!r && !s.pos) s.pos = await dovesono(); manda(); };
}

/* ================= INCIDENTI ================= */
const COSA_FARE = ["Fermati, accendi le quattro frecce e spegni il motore.", "Metti il giubbotto prima di scendere e il triangolo ad almeno 50 metri.", "Se qualcuno sta male chiama il 112 e non spostarlo, se non c’è un pericolo.", "Fai le foto prima di spostare i mezzi, se puoi farlo in sicurezza.", "Compila il modulo blu con l’altro conducente. Firmalo solo se sei d’accordo su tutto quello che c’è scritto.", "L’assicurazione va avvisata entro 3 giorni: ci pensa chi gestisce, con quello che scrivi qui."];
const coloreI = { aperto: "var(--male)", assicurazione: "var(--forse)", riparazione: "var(--cielo)", chiuso: "var(--ok)" }, etichI = { aperto: "no", assicurazione: "forse", riparazione: "blu", chiuso: "ok" };
const tastoCosa = () => `<details class="carta"><summary><b>Che cosa fare, in ordine</b></summary><ol class="passi">${COSA_FARE.map((t) => `<li>${t}</li>`).join("")}</ol></details>`;
export function vistaIncidenti() {
  const l = lista("incidente").sort((a, b) => b.dati.ora - a.dati.ora), seguire = l.filter((x) => x.dati.stato !== "chiuso"), anno = l.filter((x) => gData(x.dati.ora).slice(0, 4) === oggiG().slice(0, 4) && x.dati.tipo !== "quasi").length;
  $("#v-incidenti").innerHTML = `<h1 id="t-incidenti"><em>Incidenti</em></h1><p class="sotto">Il rapporto con foto, altro veicolo, testimoni e danni, pronto per l’assicurazione. ${capo() ? "Lo vedono solo chi lo scrive e chi gestisce." : "Lo vedete solo tu e chi gestisce."}</p>
  <a class="b rosso largo grande" style="margin-bottom:14px" href="#incidente?nuovo=1">${ic("sirena", 24)} C’è stato un incidente</a>
  ${tastoCosa()}
  ${l.length ? `<div class="kpi"><div class="${seguire.length ? "male" : "lime"}"><b>${seguire.length}</b><small>Da seguire</small></div><div><b>${anno}</b><small>Quest’anno</small></div></div>
  <div class="elenco">${l.map((x) => { const d = x.dati; return `<a class="voce" href="#incidente?id=${e(x.id)}" style="--c:${coloreI[d.stato]}"><span class="ic">${ic("sirena")}</span><span class="tx"><b>${e(INCIDENTI[d.tipo])} <span class="etichetta ${etichI[d.stato]}">${e(STATI_INCIDENTE[d.stato])}</span></b><small>${e(dataBella(gData(d.ora)))} alle ${oraHM(d.ora)}${d.luogo ? ", " + e(d.luogo) : ""}</small><small>${e(mezzoNome(d.mezzo) || "Senza mezzo")}${chiE(x)}${d.feriti !== "no" ? ", " + e(FERITI[d.feriti].toLowerCase()) : ""}</small></span></a>`; }).join("")}</div>` : `<div class="vuoto">${ic("spunta", 34)}Nessun incidente. Continua così.</div>`}`;
}

let inc = null; // la scheda aperta adesso: serve per aggiornarla se chi gestisce la cambia mentre la guardi
suCambio(() => { if (!inc || inc.salvo || !$("#v-incidente")?.classList.contains("su")) return; const x = doc(inc.id); if (x && x.agg !== inc.agg && !inc.sporco.size && !document.activeElement?.closest?.("#v-incidente input,#v-incidente textarea,#v-incidente select")) inc.ridisegna(); });
export function vistaIncidente(q) {
  const v = $("#v-incidente"), id = q?.get("id"); v.onclick = v.onchange = v.oninput = null; inc = null;
  if (!id) { nuovoIncidente(v, q); return; }
  const r = doc(id); if (!r) { v.innerHTML = `<h1 id="t-incidente">Incidente</h1><p class="vuoto">Questa scheda non c’è, o non è ancora arrivata su questo telefono.</p><a class="b" href="#incidenti">Torna agli incidenti</a>`; return; }
  if (r.dati.stato === "chiuso" && !capo()) { vai("#rapporto?id=" + id); return; }
  schedaIncidente(v, id, new Set(["foto"]));
}
function nuovoIncidente(v, q) {
  const s = { tipo: "", feriti: "no", pos: null };
  v.innerHTML = `<a class="b fantasma" href="#incidenti">${ic("sx", 20)} Incidenti</a><h1 id="t-incidente">C’è stato <em>un incidente</em></h1>
  <div class="carta prima-persone"><h3>Prima le persone</h3><ol class="passi">${COSA_FARE.slice(0, 3).map((t) => `<li>${t}</li>`).join("")}</ol><a class="b rosso largo grande" href="tel:112">${ic("chiama", 24)} Chiama il 112</a></div>
  <form class="carta" id="f-inc" novalidate><h3>Avvisa chi gestisce</h3><p class="piccolo">Bastano tre cose. Il resto lo completi dopo, con calma.</p>
    <div class="campo">Che cosa è successo?${tasti("tipo", opz(INCIDENTI), s.tipo, "Che cosa è successo")}</div>
    <div class="campo">Ci sono feriti?${tasti("feriti", opz(FERITI), s.feriti, "Ci sono feriti")}</div>
    ${campo("Mezzo", sel("mezzo", mezziOpz(), q?.get("mezzo") || mezzoOra()))}
    ${campo("Dove", inp("luogo", "", 'maxlength="140" placeholder="Via, città, chilometro"'))}
    <button class="b largo" type="button" data-dove>${ic("pin", 20)} <span>Aggiungi dove sei</span></button>
    <button class="b primo largo grande" type="submit" style="margin-top:14px">Segnala subito</button></form>`;
  const f = $("#f-inc");
  f.addEventListener("click", async (x) => {
    const t = x.target.closest("[data-gr] [data-val]"), d = x.target.closest("[data-dove]");
    if (t) { const g = t.closest("[data-gr]"); s[g.dataset.gr] = t.dataset.val; segna(g, t.dataset.val); }
    if (d) { d.disabled = true; const p = await dovesono(true); d.disabled = false; if (p) { s.pos = p; d.querySelector("span").textContent = "Posizione aggiunta"; } else brindisi("Il telefono non dà la posizione: scrivi tu dove sei", "male"); }
  });
  f.onsubmit = async (x) => {
    x.preventDefault(); if (!s.tipo) { brindisi("Scegli che cosa è successo", "male"); return; }
    f.querySelector("[type=submit]").disabled = true; const pos = s.pos || (await dovesono());
    const n = metti("incidente", { ora: Date.now(), tipo: s.tipo, luogo: f.luogo.value.trim(), pos, mezzo: f.mezzo.value, giro: giroOra(), testo: "", feriti: s.feriti, nFeriti: 0, autorita: "nessuna", verbale: "", altri: [], testimoni: [], modulo: "", danni: [], danniTesto: "", cammina: "", carro: false, merce: "", merceTesto: "", foto: [], firma: "", stato: "aperto", numero: "", importo: 0, note: "" });
    brindisi(st.inRete ? "Chi gestisce è avvisato" : "Salvato: chi gestisce sarà avvisato appena torna la rete"); vai("#incidente?id=" + n.id);
  };
}
function schedaIncidente(v, id, aperte) {
  const r = doc(id); if (!r) return; const s = copia(r.dati), m = datiDi(s.mezzo) || {}, sporco = new Set(), altri = s.altri.length ? s.altri : [{}], test = s.testimoni.length ? s.testimoni : [{}]; let attesa = 0, pad = null;
  const pieno = (x) => Object.values(x || {}).some((y) => String(y || "").trim());
  const parte = (k, nome, stato, dentro) => `<details class="carta passo" data-passo="${k}" ${aperte.has(k) ? "open" : ""}><summary><b>${nome}</b><small data-st="${k}" class="${stato ? "si" : ""}">${stato ? e(stato) : "da fare"}</small></summary><div class="corpo-passo">${dentro}</div></details>`;
  const fotoC = () => Object.entries(FOTO_INCIDENTE).map(([k, n]) => `<div class="foto-tipo"><b>${n}</b><div class="foto-griglia">${s.foto.filter((x) => x.k === k).map((x) => `<span class="mini-foto"><a href="/allegati/${e(x.id)}" target="_blank" rel="noopener">${imgA(x.id)}</a><button type="button" data-via-foto="${e(x.id)}" aria-label="Togli la foto">${ic("x", 16, 3)}</button></span>`).join("")}${s.foto.length < 16 ? `<button type="button" class="aggiungi-foto" data-foto-inc="${k}" aria-label="Aggiungi una foto: ${e(n)}">${ic("foto", 26)}<span>Aggiungi</span></button>` : ""}</div></div>`).join("");
  const altroC = (x, i) => `<div class="altro-v" data-altro="${i}">${altri.length > 1 ? `<div class="riga fra"><b>Veicolo ${i + 1}</b><button class="b fantasma" type="button" data-via-altro="${i}" aria-label="Togli il veicolo ${i + 1}">${ic("x", 18, 3)}</button></div>` : ""}<div class="due-c">${campo("Targa", inp("targa", x.targa, 'maxlength="10" autocapitalize="characters" placeholder="AB123CD"'))}${campo("Marca e modello", inp("veicolo", x.veicolo, 'maxlength="60"'))}${campo("Chi guidava", inp("conducente", x.conducente, 'maxlength="60"'))}${campo("Telefono", inp("telefono", x.telefono, 'type="tel" maxlength="30"'))}${campo("Assicurazione", inp("assicurazione", x.assicurazione, 'maxlength="60"'))}${campo("Numero di polizza", inp("polizza", x.polizza, 'maxlength="40"'))}</div>${campo("Danni che si vedono", inp("danni", x.danni, 'maxlength="200"'))}</div>`;
  const testC = (x, i) => `<div class="due-c" data-test="${i}">${campo("Nome", inp("nome", x.nome, 'maxlength="60"'))}${campo("Telefono", inp("telefono", x.telefono, 'type="tel" maxlength="30"'))}</div>`;
  const stati = () => ({ fatti: INCIDENTI[s.tipo], foto: s.foto.length ? `${s.foto.length} foto` : "", altri: altri.filter(pieno).map((x) => x.targa || x.conducente || "scritto").join(", "), testimoni: test.filter(pieno).length ? `${test.filter(pieno).length}` : "", modulo: s.modulo ? MODULO_BLU[s.modulo] : "", danni: [s.danni.length ? `${s.danni.length} ${s.danni.length === 1 ? "punto" : "punti"}` : "", s.cammina ? { si: "cammina", piano: "va piano", no: "è fermo" }[s.cammina] : ""].filter(Boolean).join(", ") || (s.danniTesto ? "scritti" : ""), merce: s.merce ? MERCE[s.merce] : "", testo: s.testo ? "scritto" : "", firma: s.firma ? "fatta" : "", pratica: STATI_INCIDENTE[s.stato] });
  const S = stati(), assic = m.assicurazione || m.polizza || m.soccorso;
  v.innerHTML = `<a class="b fantasma" href="#incidenti">${ic("sx", 20)} Incidenti</a><h1 id="t-incidente">${e(INCIDENTI[s.tipo])}</h1>
  <p class="riga"><span class="etichetta ${etichI[s.stato]}">${e(STATI_INCIDENTE[s.stato])}</span>${s.feriti !== "no" ? `<span class="etichetta no">${e(FERITI[s.feriti])}</span>` : ""}<small class="piccolo" id="inc-salvato" aria-live="polite">Si salva da solo</small></p>
  ${mio(r) ? "" : `<p class="nota">Segnalato da <b>${e(nomeDi(r.autore))}</b> ${e(quando(r.dati.ora))}.</p>`}
  ${tastoCosa()}
  ${assic ? `<div class="carta piatta"><b>La nostra assicurazione</b><p class="piccolo" style="margin:6px 0 0">${m.assicurazione ? `Compagnia: <b>${e(m.assicurazione)}</b><br>` : ""}${m.polizza ? `Polizza: <b>${e(m.polizza)}</b><br>` : ""}${m.targa ? `Targa: <b>${e(m.targa)}</b>` : ""}</p>${m.soccorso ? `<a class="b largo" style="margin-top:10px" href="${e(telUrl(m.soccorso))}">${ic("chiama", 20)} Chiama il soccorso stradale</a>` : ""}</div>` : ""}
  ${parte("foto", "Le foto", S.foto, `<p class="piccolo">Prima tutta la scena, poi i particolari. Le vedete solo tu e chi gestisce.</p><div id="inc-foto">${fotoC()}</div>`)}
  ${parte("fatti", "Che cosa è successo", S.fatti, `<div class="campo">Tipo${tasti("tipo", opz(INCIDENTI), s.tipo, "Tipo di incidente")}</div><div class="due-c">${campo("Quando", inp("ora", dtLocale(s.ora), 'type="datetime-local"'))}${campo("Mezzo", sel("mezzo", mezziOpz(), s.mezzo))}</div>${campo("Dove", inp("luogo", s.luogo, 'maxlength="140" placeholder="Via, città, chilometro"'))}<div class="riga" style="margin-bottom:12px"><button class="b piccolo" type="button" data-dove>${ic("pin", 18)} <span>${s.pos ? "Aggiorna la posizione" : "Aggiungi la posizione"}</span></button>${s.pos ? `<a class="b piccolo" href="${e(mappaPos(s.pos))}" target="_blank" rel="noopener">${ic("mappa", 18)} Mappa</a>` : ""}</div>
    <div class="campo">Feriti${tasti("feriti", opz(FERITI), s.feriti, "Feriti")}</div>${campo("Quante persone", inp("nFeriti", s.nFeriti || "", 'inputmode="numeric" maxlength="2"'), "Solo se ci sono feriti")}<div class="campo">Chi è intervenuto${tasti("autorita", opz(AUTORITA), s.autorita, "Chi è intervenuto")}</div>${campo("Numero o comando del verbale", inp("verbale", s.verbale, 'maxlength="60"'))}`)}
  ${parte("altri", "L’altro veicolo", S.altri, `<p class="piccolo">Copia i dati dal libretto e dal certificato di assicurazione. Se non c’è un altro veicolo, lascia vuoto.</p><div id="inc-altri">${altri.map(altroC).join("")}</div><button class="b piccolo" type="button" data-piu-altro ${altri.length >= 4 ? "hidden" : ""}>${ic("piu", 18)} Un altro veicolo</button>`)}
  ${parte("testimoni", "Testimoni", S.testimoni, `<div id="inc-test">${test.map(testC).join("")}</div><button class="b piccolo" type="button" data-piu-test ${test.length >= 3 ? "hidden" : ""}>${ic("piu", 18)} Un altro testimone</button>`)}
  ${parte("modulo", "Modulo blu", S.modulo, `<p class="piccolo">È la constatazione amichevole. Se la firmate tutti e due, i tempi per il risarcimento sono più brevi. Fotografala nella parte delle foto.</p>${tasti("modulo", opz(MODULO_BLU), s.modulo, "Modulo blu")}`)}
  ${parte("danni", "Danni al nostro mezzo", S.danni, `<div id="inc-danni"></div>${campo("Descrivi i danni", area("danniTesto", s.danniTesto, 'maxlength="500"'))}<div class="campo">Il mezzo cammina?${tasti("cammina", opz(CAMMINA), s.cammina, "Il mezzo cammina?")}</div><label class="interruttore">Carro attrezzi<small>Serve o è già stato chiamato</small><input type="checkbox" name="carro" ${s.carro ? "checked" : ""}></label>`)}
  ${parte("merce", "La merce", S.merce, `${tasti("merce", opz(MERCE), s.merce, "La merce")}${campo("Quale merce e che danni", area("merceTesto", s.merceTesto, 'maxlength="300"'))}`)}
  ${parte("testo", "Il tuo racconto", S.testo, campo("Che cosa è successo, con parole tue", area("testo", s.testo, 'maxlength="1500" style="min-height:160px" placeholder="Da dove venivi, che cosa hai visto, che cosa è successo"')))}
  ${parte("firma", "Firma", S.firma, `<div id="inc-firma">${riquadroFirma("firma-inc", s.firma)}</div><button class="b largo" type="button" data-salva-firma style="margin-top:10px">Salva la firma</button>`)}
  ${capo() ? parte("pratica", "Pratica con l’assicurazione", S.pratica, `<p class="piccolo">Questa parte la vede chi ha segnalato, ma la cambia solo chi gestisce.</p><div class="campo">A che punto è${tasti("stato", opz(STATI_INCIDENTE), s.stato, "A che punto è")}</div><div class="due-c">${campo("Numero del sinistro", inp("numero", s.numero, 'maxlength="40"'))}${campo("Spesa o risarcimento (€)", inp("importo", centIn(s.importo), 'inputmode="decimal"'))}</div>${campo("Note", area("note", s.note, 'maxlength="1000"'))}<button class="b rosso piccolo" type="button" data-via-inc>${ic("cestino", 18)} Elimina la scheda</button>`) : s.numero || s.note ? `<div class="carta piatta"><b>Pratica con l’assicurazione</b><p class="piccolo" style="margin:6px 0 0">${s.numero ? `Sinistro numero <b>${e(s.numero)}</b>. ` : ""}${e(s.note)}</p></div>` : ""}
  <a class="b primo largo grande" href="#rapporto?id=${e(id)}" style="margin-top:4px">${ic("stampa", 22)} Apri il rapporto</a>`;
  const scritta = (t) => { const x = $("#inc-salvato"); if (x) x.textContent = t; };
  const salva = () => {
    clearTimeout(attesa); attesa = 0; if (!sporco.size) return; const ora = doc(id); if (!ora) return; const n = copia(ora.dati);
    if (sporco.has("altri")) s.altri = altri.filter(pieno).map((x) => ({ ...x })); if (sporco.has("testimoni")) s.testimoni = test.filter(pieno).map((x) => ({ ...x }));
    for (const k of sporco) n[k] = copia(s[k] ?? null); sporco.clear(); const io = inc; if (io) io.salvo = true; const d = metti("incidente", n, id); if (io) { io.agg = d.agg; io.salvo = false; } scritta("Salvato"); const St = stati(); v.querySelectorAll("[data-st]").forEach((x) => { const t = St[x.dataset.st]; x.textContent = t || "da fare"; x.classList.toggle("si", !!t); });
  };
  const cambia = (k, val, subito = true) => { if (val !== undefined) s[k] = val; sporco.add(k); scritta("Salvo…"); clearTimeout(attesa); attesa = setTimeout(salva, subito ? 60 : 900); };
  const aperteOra = () => new Set($$("[data-passo][open]", v).map((x) => x.dataset.passo));
  inc = { id, agg: r.agg, sporco, ridisegna: () => { const y = scrollY; schedaIncidente(v, id, aperteOra()); scrollTo(0, y); } };
  let danniPronti = false; const danniAperti = () => { if (danniPronti) return; danniPronti = true; quadroDanni($("#inc-danni"), s, () => m.tipo, () => cambia("danni")); };
  if (aperte.has("danni")) danniAperti();
  v.querySelectorAll("[data-passo]").forEach((x) => x.addEventListener("toggle", () => { if (!x.open) return; if (x.dataset.passo === "danni") danniAperti(); if (x.dataset.passo === "firma") { if (pad) pad.ridimensiona(); else pad = firma($("#firma-inc")); } }));
  const scritto = (x, subito) => {
    const c = x.target, n = c.name, a = c.closest("[data-altro]"), t = c.closest("[data-test]"); if (!n || c.closest("#inc-danni")) return;
    if (a) { altri[+a.dataset.altro][n] = n === "targa" ? c.value.toUpperCase().replace(/[^A-Z0-9]/g, "") : c.value.trim(); cambia("altri", undefined, subito); return; }
    if (t) { test[+t.dataset.test][n] = c.value.trim(); cambia("testimoni", undefined, subito); return; }
    const val = c.type === "checkbox" ? c.checked : n === "ora" ? daDtLocale(c.value) || s.ora : n === "nFeriti" ? +c.value || 0 : n === "importo" ? leggiEuro(c.value) || 0 : c.value.trim(); cambia(n, val, subito);
  };
  v.oninput = (x) => scritto(x, false); v.onchange = (x) => scritto(x, true);
  v.onclick = async (x) => {
    const t = x.target.closest("[data-gr] [data-val]"), F = x.target.closest("[data-foto-inc]"), vf = x.target.closest("[data-via-foto]"), va = x.target.closest("[data-via-altro]"), d = x.target.closest("[data-dove]");
    if (t) { const g = t.closest("[data-gr]"), k = g.dataset.gr, nuovo = s[k] === t.dataset.val && ["modulo", "cammina", "merce"].includes(k) ? "" : t.dataset.val; if (k === "stato" && nuovo === "chiuso" && !confirm("Chiudere la pratica? Chi l’ha segnalata non potrà più cambiarla.")) return; segna(g, nuovo); cambia(k, nuovo); }
    if (F) { const idf = await scegliFoto(); if (idf) { s.foto = [...(doc(id)?.dati.foto || s.foto), { id: idf, k: F.dataset.fotoInc }].slice(0, 16); $("#inc-foto").innerHTML = fotoC(); cambia("foto"); } }
    if (vf && confirm("Togliere questa foto?")) { s.foto = s.foto.filter((y) => y.id !== vf.dataset.viaFoto); $("#inc-foto").innerHTML = fotoC(); cambia("foto"); }
    if (x.target.closest("[data-piu-altro]")) { altri.push({}); $("#inc-altri").innerHTML = altri.map(altroC).join(""); x.target.closest("button").hidden = altri.length >= 4; }
    if (va) { altri.splice(+va.dataset.viaAltro, 1); $("#inc-altri").innerHTML = altri.map(altroC).join(""); v.querySelector("[data-piu-altro]").hidden = false; cambia("altri"); }
    if (x.target.closest("[data-piu-test]")) { test.push({}); $("#inc-test").innerHTML = test.map(testC).join(""); x.target.closest("button").hidden = test.length >= 3; }
    if (d) { d.disabled = true; const p = await dovesono(true); d.disabled = false; if (p) { d.querySelector("span").textContent = "Posizione aggiunta"; cambia("pos", p); } else brindisi("Il telefono non dà la posizione: controlla i permessi", "male"); }
    if (x.target.closest("[data-pulisci]")) pad?.pulisci();
    if (x.target.closest("[data-salva-firma]")) { if (!pad || pad.vuota()) { brindisi("Firma nel riquadro col dito", "male"); return; } const im = await pad.blob(); if (im) { cambia("firma", await salvaBlob(im, "image/png")); brindisi("Firma salvata"); } }
    if (x.target.closest("[data-via-inc]") && confirm("Eliminare la scheda dell’incidente? Non si può annullare.")) { clearTimeout(attesa); sporco.clear(); inc = null; togli(id); vai("#incidenti"); }
    if (x.target.closest('a[href^="#rapporto"]')) salva();
  };
  addEventListener("hashchange", salva, { once: true }); addEventListener("pagehide", salva, { once: true });
}

/* ================= RAPPORTO: il foglio bianco da stampare o mandare ================= */
const dataPiena = (t) => `${new Date(t).toLocaleDateString("it-IT", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}, ore ${oraHM(t)}`;
const sTr = (t, x) => (x ? `<tr><th>${t}</th><td>${x}</td></tr>` : "");
export function vistaRapporto(q) {
  const v = $("#v-rapporto"), r = doc(q?.get("id")), ok = r && (r.tipo === "controllo" || (r.tipo === "incidente" && puo(r)));
  if (!ok) { v.innerHTML = `<h1 id="t-rapporto">Rapporto</h1><p class="vuoto">Questo rapporto non c’è.</p>`; return; }
  const d = r.dati, m = datiDi(d.mezzo) || {}, D = (capo() && tariffe()?.ditta) || {}, I = r.tipo === "incidente", data = dataPiena(d.ora), si = (x) => (x ? e(x) : "");
  const mezzo = [m.nome, m.targa].filter(Boolean).join(", "), voci = (x) => Object.entries(d.voci || {}).filter(([, y]) => y === x).map(([k]) => k), foto = I ? d.foto : (d.foto || []).map((id) => ({ id, k: "" }));
  const corpo = I ? `<h2>Che cosa è successo</h2><table>${sTr("Tipo", si(INCIDENTI[d.tipo]))}${sTr("Quando", si(data))}${sTr("Dove", si(d.luogo) + (d.pos ? `${d.luogo ? "<br>" : ""}Posizione: ${d.pos.lat.toFixed(5)}, ${d.pos.lon.toFixed(5)}` : ""))}${sTr("Feriti", si(FERITI[d.feriti]) + (d.nFeriti ? ` (${d.nFeriti})` : ""))}${sTr("Intervenuti", d.autorita === "nessuna" ? "Nessuno" : si(AUTORITA[d.autorita]) + (d.verbale ? `, verbale ${e(d.verbale)}` : ""))}${sTr("Modulo blu", si(MODULO_BLU[d.modulo]))}</table>${d.testo ? `<h2>Racconto di ${e(nomeDi(r.autore))}</h2><p>${e(d.testo).replace(/\n/g, "<br>")}</p>` : ""}
    <h2>Il nostro mezzo</h2><table>${sTr("Mezzo", si(mezzo))}${sTr("Guidava", si(nomeDi(r.autore)))}${sTr("Assicurazione", si([m.assicurazione, m.polizza ? "polizza " + m.polizza : ""].filter(Boolean).join(", ")))}${sTr("Cammina", si(CAMMINA[d.cammina]) + (d.carro ? ", carro attrezzi" : ""))}${sTr("Danni", si(d.danniTesto))}${sTr("Merce", si(MERCE[d.merce]) + (d.merceTesto ? `: ${e(d.merceTesto)}` : ""))}</table>
    ${d.altri.map((x, i) => `<h2>Altro veicolo${d.altri.length > 1 ? " " + (i + 1) : ""}</h2><table>${sTr("Targa", si(x.targa))}${sTr("Veicolo", si(x.veicolo))}${sTr("Conducente", si([x.conducente, x.telefono].filter(Boolean).join(", ")))}${sTr("Assicurazione", si([x.assicurazione, x.polizza ? "polizza " + x.polizza : ""].filter(Boolean).join(", ")))}${sTr("Danni", si(x.danni))}</table>`).join("")}
    ${d.testimoni.length ? `<h2>Testimoni</h2><table>${d.testimoni.map((x) => sTr(si(x.nome) || "Testimone", si(x.telefono) || "senza telefono")).join("")}</table>` : ""}${capo() && (d.numero || d.importo || d.note) ? `<h2>Pratica</h2><table>${sTr("Stato", si(STATI_INCIDENTE[d.stato]))}${sTr("Sinistro", si(d.numero))}${sTr("Importo", d.importo ? euro(d.importo) : "")}${sTr("Note", si(d.note))}</table>` : ""}`
  : `<h2>Il controllo</h2><table>${sTr("Quando", si(data))}${sTr("Tipo", si(TIPI_CONTROLLO[d.tipo || "partenza"]))}${sTr("Mezzo", si(mezzo))}${sTr("Km", d.km ? kmF(d.km) : "")}${sTr("Carburante", d.carburante === null || d.carburante === undefined ? "" : SERBATOIO[d.carburante])}${sTr("Gradi nel vano", d.gradi === null || d.gradi === undefined ? "" : numIn(d.gradi) + " °C")}${sTr("Può partire", si(PARTIRE[d.partire]))}</table>
    ${voci("no").length ? `<h2>Da sistemare</h2><table>${voci("no").map((k) => sTr(e(VOCI[k]), (si(d.nv?.[k]) || "Da vedere") + (d.sistemate?.[k] ? `, sistemata il ${e(dataCorta(gData(d.sistemate[k])))}` : ""))).join("")}</table>` : ""}<h2>A posto</h2><p>${e(voci("ok").map((k) => VOCI[k]).join(", ")) || "Nessuna voce"}.</p>${d.note ? `<h2>Note</h2><p>${e(d.note)}</p>` : ""}`;
  v.innerHTML = `<div class="riga non-stampa" style="margin-bottom:12px"><a class="b piccolo fantasma" href="${I ? (d.stato === "chiuso" && !capo() ? "#incidenti" : "#incidente?id=" + e(r.id)) : "#controlli"}">${ic("sx", 18)} Indietro</a><button class="b primo" type="button" data-stampa-r>${ic("stampa", 20)} Stampa o salva PDF</button>${navigator.share ? `<button class="b" type="button" data-manda-r>${ic("condividi", 20)} Manda il riassunto</button>` : ""}</div>
  <article class="foglio-stampa rapporto"><header><div><b class="ditta">${e(D.nome || "DamaLog Logistics")}</b><span>${e([D.indirizzo, D.telefono, D.email].filter(Boolean).join(", "))}</span></div><div class="num"><b id="t-rapporto">${I ? "Rapporto di incidente" : "Controllo del mezzo"}</b><span>${e(data)}</span></div></header>${corpo}
    ${d.danni?.length ? `<h2>Punti sul disegno</h2><div class="sagoma-foglio">${sagoma(m.tipo, "", d.danni)}</div><ol>${d.danni.map((p) => `<li>${e(DANNI[p.t])}, ${LUOGO[latoDi(p)]}${p.n ? ": " + e(p.n) : ""}</li>`).join("")}</ol>` : ""}
    ${foto.length ? `<h2>Foto</h2><div class="foto-foglio">${foto.map((x) => `<figure>${imgA(x.id)}${x.k ? `<figcaption>${e(FOTO_INCIDENTE[x.k])}</figcaption>` : ""}</figure>`).join("")}</div>` : ""}
    <footer><div>Firma di ${e(nomeDi(r.autore))}${d.firma ? imgA(d.firma, "firma-foglio") : "<i></i>"}</div><div>Per la ditta<i></i></div></footer></article>`;
  v.onclick = async (x) => {
    if (x.target.closest("[data-stampa-r]")) print();
    if (x.target.closest("[data-manda-r]")) try { await navigator.share({ title: I ? "Rapporto di incidente" : "Controllo del mezzo", text: riassunto(r) }); } catch {}
  };
}
function riassunto(r) {
  const d = r.dati, m = datiDi(d.mezzo) || {}, no = Object.entries(d.voci || {}).filter(([, x]) => x === "no").map(([k]) => VOCI[k] + (d.nv?.[k] ? ` (${d.nv[k]})` : "")), quandoT = dataPiena(d.ora);
  return (r.tipo === "incidente" ? [`Incidente: ${INCIDENTI[d.tipo]}`, `Quando: ${quandoT}`, d.luogo ? `Dove: ${d.luogo}` : "", d.pos ? mappaPos(d.pos) : "", `Mezzo: ${[m.nome, m.targa].filter(Boolean).join(", ") || "non indicato"}, guidava ${nomeDi(r.autore)}`, `Feriti: ${FERITI[d.feriti].toLowerCase()}`, ...d.altri.map((x) => `Altro veicolo: ${[x.targa, x.veicolo, x.conducente, x.telefono, x.assicurazione, x.polizza ? "polizza " + x.polizza : ""].filter(Boolean).join(", ")}`), ...d.testimoni.map((x) => `Testimone: ${[x.nome, x.telefono].filter(Boolean).join(", ")}`), d.modulo ? `Modulo blu: ${MODULO_BLU[d.modulo].toLowerCase()}` : "", d.danniTesto ? `Danni: ${d.danniTesto}` : "", d.testo ? `Racconto: ${d.testo}` : ""] : [`Controllo del mezzo: ${[m.nome, m.targa].filter(Boolean).join(", ")}`, `Quando: ${quandoT}, ${nomeDi(r.autore)}`, no.length ? `Da sistemare: ${no.join(", ")}` : "Tutto a posto", d.partire ? `Può partire: ${PARTIRE[d.partire].toLowerCase()}` : "", d.note]).filter(Boolean).join("\n");
}

/* ================= tocchi ================= */
document.addEventListener("click", (x) => {
  const t = (s) => x.target.closest(s); let b;
  if ((b = t("[data-contr]"))) schedaContr(b.dataset.contr);
  else if ((b = t("[data-nuovo-contr]"))) foglioContr(null, b.dataset.nuovoContr || "");
  else if ((b = t("[data-mod-contr]"))) foglioContr(b.dataset.modContr);
  else if ((b = t("[data-via-contr]"))) { if (confirm("Eliminare il controllo?")) { togli(b.dataset.viaContr); chiudiFoglio(); } }
  else if ((b = t("[data-sistema]"))) { const c = doc(b.dataset.sistema); if (c && capo()) { const dentro = !!b.closest("#foglio"); metti("controllo", { ...c.dati, sistemate: { ...(c.dati.sistemate || {}), [b.dataset.voce]: Date.now() } }, c.id); brindisi(`${VOCI[b.dataset.voce]}: sistemata`); if (dentro) schedaContr(c.id); } }
  else if ((b = t("[data-prob]"))) foglioProb(b.dataset.prob);
  else if (t("[data-nuovo-prob]")) foglioProb(null);
});
