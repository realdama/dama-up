/* DesiLog · i registri: rifornimenti, spese, temperature (catena del freddo), controlli dei mezzi, problemi, bacheca,
   piano dei turni, richieste di ferie e permessi, riepilogo con i numeri ed esportazione in Excel. */
import { $, e, st, capo, ic, lista, doc, metti, togli, oggiG, spostaG, gData, dataBella, dataCorta, oraHM, euro, leggiEuro, centIn, kmF, apriFoglio, chiudiFoglio, campo, sel, inp, area, opz, mezziOpz, mezzoNome, datiDi, brindisi, vai, nomeDi, persone, kmAttuali, imgA, campoFoto, fotoDa, dovesono, mappaPos, leggiNum, numIn, quando, dtLocale, daDtLocale } from "./base.js";
import { SPESE, CARBURANTI, PAGAMENTI, VOCI, PROBLEMI, RICHIESTE, PIANO, FREDDO } from "./voci.js";
import { aperto, turniDi, etichettaPiano, esitiDi } from "./v-turno.js";
import { conta, pezzi, durata, inizioSettimana, ORA, orario, lavoroTra, notturneTra, settimaneLavoro, ORARIO } from "./tempi.js";
import { tariffe, numeriPrev, prevs } from "./v-prev.js";
import { giornoSpeciale, statoPrev, scadenzaPrev } from "./calcolo.js";

const mio = (x) => x.autore === st.io.id;
const puo = (x) => !x || capo() || mio(x);
const mezzoOra = () => aperto()?.dati.mezzo || "";
const giroOra = () => aperto()?.dati.giro || "";
const meseDi = (g) => g.slice(0, 7);
const nomeMese = (m) => new Date(m + "-15T12:00").toLocaleDateString("it-IT", { month: "long", year: "numeric" });
const perMese = (l, data) => { const m = new Map(); for (const x of l) { const k = meseDi(data(x)); if (!m.has(k)) m.set(k, []); m.get(k).push(x); } return m; };
const chiE = (x) => (capo() && !mio(x) ? " · " + e(nomeDi(x.autore)) : "");
const togliQ = (h) => history.replaceState(null, "", h);

/* ================= RIFORNIMENTI ================= */
export function vistaRifornimenti(q) {
  const v = $("#v-rifornimenti"), l = lista("rifornimento").sort((a, b) => b.dati.data.localeCompare(a.dati.data) || b.agg - a.agg), m = perMese(l, (x) => x.dati.data), qui = l.filter((x) => meseDi(x.dati.data) === meseDi(oggiG()));
  v.innerHTML = `<h1 id="t-rifornimenti">Rifor<em>nimenti</em></h1>
  <div class="kpi"><div class="lime"><b>${numIn(Math.round(qui.reduce((s, x) => s + (x.dati.tipo === "adblue" ? 0 : x.dati.litri), 0)))} L</b><small>Carburante questo mese</small></div><div><b>${euro(qui.reduce((s, x) => s + x.dati.importo, 0))}</b><small>Spesi questo mese</small></div></div>
  ${l.length ? [...m].map(([k, x]) => `<div class="gruppo-tit">${nomeMese(k)}</div><div class="elenco">${x.map((r) => `<button class="voce" type="button" data-rif="${e(r.id)}" style="--c:${r.dati.tipo === "adblue" ? "#8fd3ff" : "var(--main)"}"><span class="ic">${ic("pompa")}</span><span class="tx"><b>${e(CARBURANTI[r.dati.tipo])}${r.dati.litri ? " · " + numIn(r.dati.litri) + " l" : ""}${r.dati.pieno ? ` <span class="etichetta">pieno</span>` : ""}</b><small class="uno">${e(dataCorta(r.dati.data))}${r.dati.mezzo ? " · " + e(mezzoNome(r.dati.mezzo)) : ""}${r.dati.km ? " · " + kmF(r.dati.km) : ""}${chiE(r)}</small></span><span class="dx">${r.dati.importo ? euro(r.dati.importo) : ""}${r.dati.litri && r.dati.importo ? `<small>${euro(Math.round(r.dati.importo / r.dati.litri))}/l</small>` : ""}</span></button>`).join("")}</div>`).join("") : `<div class="vuoto">${ic("pompa", 34)}Nessun rifornimento. Tocca + quando fai il pieno.</div>`}`;
  if (q?.get("nuovo")) { togliQ("#rifornimenti"); foglioRif(null, q.get("mezzo")); }
}
export function foglioRif(id, mezzo) {
  const r = id ? doc(id) : null; if (r && !puo(r)) return; const m0 = mezzo || mezzoOra(), d = r?.dati || { data: oggiG(), mezzo: m0, tipo: "gasolio", litri: 0, importo: 0, km: m0 ? kmAttuali(m0) || 0 : 0, pieno: true, luogo: "", pagamento: "carta", foto: [] };
  apriFoglio(id ? "Rifornimento" : "Nuovo rifornimento", `<form id="f-rif">
    <div class="due-c">${campo("Data", inp("data", d.data, 'type="date" required'))}${campo("Mezzo", sel("mezzo", mezziOpz(), d.mezzo))}</div>
    <div class="scelte">${["gasolio", "adblue", "benzina", "gnl", "elettrico", "altro"].map((k) => `<button type="button" data-tipo="${k}" aria-pressed="${d.tipo === k}">${CARBURANTI[k]}</button>`).join("")}</div>
    <div class="due-c">${campo("Litri", inp("litri", numIn(d.litri || ""), 'inputmode="decimal" placeholder="0"'))}${campo("Importo (€)", inp("importo", centIn(d.importo), 'inputmode="decimal" placeholder="0,00"'))}</div>
    ${campo("Km sul contachilometri", inp("km", d.km || "", 'inputmode="numeric" maxlength="8"'), "Con i km e il pieno, DesiLog calcola i consumi")}
    <label class="interruttore">Pieno<small>Serbatoio riempito fino in cima</small><input type="checkbox" name="pieno" ${d.pieno ? "checked" : ""}></label>
    <div class="due-c">${campo("Dove", inp("luogo", d.luogo, 'maxlength="60" placeholder="Es. Q8 A29 Alcamo"'))}${campo("Pagato con", sel("pagamento", opz(PAGAMENTI), d.pagamento))}</div>
    ${campoFoto(d.foto, 2, "Foto dello scontrino")}
    <div class="azioni riga"><button class="b primo grande" style="flex:1" type="submit">Salva</button>${id ? `<button class="b rosso" type="button" data-elimina aria-label="Elimina">${ic("cestino", 22)}</button>` : ""}</div></form>`);
  const f = $("#f-rif"); let tipo = d.tipo;
  f.addEventListener("click", (x) => { const b = x.target.closest("[data-tipo]"); if (b) { tipo = b.dataset.tipo; f.querySelectorAll("[data-tipo]").forEach((y) => y.setAttribute("aria-pressed", String(y === b))); } if (x.target.closest("[data-elimina]") && confirm("Eliminare questo rifornimento?")) { togli(id); chiudiFoglio(); } });
  f.mezzo.onchange = () => { if (!f.km.value) f.km.value = kmAttuali(f.mezzo.value) || ""; };
  f.onsubmit = (x) => {
    x.preventDefault(); const litri = leggiNum(f.litri.value) || 0, importo = leggiEuro(f.importo.value); if (!litri && !importo) { brindisi("Scrivi i litri o l’importo", "male"); return; }
    const km = +f.km.value || 0, prec = kmAttuali(f.mezzo.value); if (km && prec && km < prec - 50 && !confirm(`I km (${km}) sono meno degli ultimi segnati (${prec}). Salvare lo stesso?`)) return;
    metti("rifornimento", { data: f.data.value, mezzo: f.mezzo.value, tipo, litri, importo, km, pieno: f.pieno.checked, luogo: f.luogo.value.trim(), pagamento: f.pagamento.value, foto: fotoDa(f) }, id || undefined); chiudiFoglio(); brindisi("Rifornimento salvato");
  };
}

/* ================= SPESE ================= */
export function vistaSpese(q) {
  const v = $("#v-spese"), l = lista("spesa").sort((a, b) => b.dati.data.localeCompare(a.dati.data) || b.agg - a.agg), m = perMese(l, (x) => x.dati.data), qui = l.filter((x) => meseDi(x.dati.data) === meseDi(oggiG()));
  v.innerHTML = `<h1 id="t-spese">Spese <em>di viaggio</em></h1>
  <div class="kpi"><div class="lime"><b>${euro(qui.reduce((s, x) => s + x.dati.importo, 0))}</b><small>Questo mese</small></div><div><b>${euro(qui.filter((x) => x.dati.pagamento === "contanti").reduce((s, x) => s + x.dati.importo, 0))}</b><small>Anticipati in contanti</small></div></div>
  ${l.length ? [...m].map(([k, x]) => `<div class="gruppo-tit">${nomeMese(k)} · ${euro(x.reduce((s, y) => s + y.dati.importo, 0))}</div><div class="elenco">${x.map((r) => `<button class="voce" type="button" data-spesa="${e(r.id)}"><span class="ic">${ic("scontrino")}</span><span class="tx"><b>${e(SPESE[r.dati.tipo])}</b><small class="uno">${e(dataCorta(r.dati.data))}${r.dati.nota ? " · " + e(r.dati.nota) : ""}${r.dati.mezzo ? " · " + e(mezzoNome(r.dati.mezzo)) : ""}${chiE(r)}</small></span><span class="dx">${euro(r.dati.importo)}<small>${e(PAGAMENTI[r.dati.pagamento])}</small></span></button>`).join("")}</div>`).join("") : `<div class="vuoto">${ic("scontrino", 34)}Pedaggi, parcheggi, lavaggi, traghetti: segnali qui con la foto dello scontrino.</div>`}`;
  if (q?.get("nuovo")) { togliQ("#spese"); foglioSpesa(null); }
}
export function foglioSpesa(id) {
  const r = id ? doc(id) : null; if (r && !puo(r)) return; const d = r?.dati || { data: oggiG(), tipo: "pedaggio", importo: 0, mezzo: mezzoOra(), giro: giroOra(), nota: "", pagamento: "carta", foto: [] };
  apriFoglio(id ? "Spesa" : "Nuova spesa", `<form id="f-spesa">
    <div class="scelte">${opz(SPESE).map(([k, n]) => `<button type="button" data-tipo="${k}" aria-pressed="${d.tipo === k}">${n}</button>`).join("")}</div>
    <div class="due-c">${campo("Importo (€)", inp("importo", centIn(d.importo), 'inputmode="decimal" placeholder="0,00" required'))}${campo("Data", inp("data", d.data, 'type="date" required'))}</div>
    <div class="due-c">${campo("Pagato con", sel("pagamento", opz(PAGAMENTI), d.pagamento))}${campo("Mezzo", sel("mezzo", mezziOpz(), d.mezzo))}</div>
    ${campo("Nota", inp("nota", d.nota, 'maxlength="120" placeholder="Es. Autostrada Palermo–Catania"'))}
    ${campoFoto(d.foto, 2, "Foto dello scontrino")}
    <div class="azioni riga"><button class="b primo grande" style="flex:1" type="submit">Salva</button>${id ? `<button class="b rosso" type="button" data-elimina aria-label="Elimina">${ic("cestino", 22)}</button>` : ""}</div></form>`);
  const f = $("#f-spesa"); let tipo = d.tipo;
  f.addEventListener("click", (x) => { const b = x.target.closest("[data-tipo]"); if (b) { tipo = b.dataset.tipo; f.querySelectorAll("[data-tipo]").forEach((y) => y.setAttribute("aria-pressed", String(y === b))); } if (x.target.closest("[data-elimina]") && confirm("Eliminare questa spesa?")) { togli(id); chiudiFoglio(); } });
  f.onsubmit = (x) => { x.preventDefault(); const importo = leggiEuro(f.importo.value); if (!importo) { brindisi("Scrivi l’importo", "male"); return; } metti("spesa", { data: f.data.value, tipo, importo, mezzo: f.mezzo.value, giro: d.giro || "", nota: f.nota.value.trim(), pagamento: f.pagamento.value, foto: fotoDa(f) }, id || undefined); chiudiFoglio(); brindisi("Spesa salvata"); };
}

/* ================= TEMPERATURE ================= */
const fuori = (t) => { const m = datiDi(t.dati.mezzo); return m?.frigo && (t.dati.gradi > m.tmax || t.dati.gradi < m.tmin); };
export function vistaTemperature(q) {
  const v = $("#v-temperature"), l = lista("temperatura").sort((a, b) => b.dati.ora - a.dati.ora), frighi = lista("mezzo").filter((m) => m.dati.frigo && m.dati.attivo !== false);
  v.innerHTML = `<h1 id="t-temperature">Tempe<em>rature</em></h1><p class="sotto">Il registro della catena del freddo: una misura alla partenza, durante il giro e alla consegna.</p>
  ${frighi.length ? `<div class="griglia" style="margin-bottom:14px">${frighi.map((m) => { const u = l.find((t) => t.dati.mezzo === m.id); return `<div class="carta piatta" style="margin:0;padding:12px"><div class="piccolo"><b style="color:var(--testo)">${e(m.dati.nome)}</b> · ${numIn(m.dati.tmin)}…${numIn(m.dati.tmax)} °C</div><div class="termo"><span class="gradi" style="color:${u ? (fuori(u) ? "var(--rosso)" : "var(--verde)") : "var(--testo2)"}">${u ? numIn(u.dati.gradi) + "°" : "—"}</span><span class="piccolo">${u ? e(quando(u.dati.ora)) : "nessuna misura"}</span></div></div>`; }).join("")}</div>` : ""}
  ${l.length ? `<div class="elenco">${l.slice(0, 200).map((t) => `<button class="voce" type="button" data-temp="${e(t.id)}" style="--c:${fuori(t) ? "var(--male)" : "#8fd3ff"}"><span class="ic">${ic("termometro")}</span><span class="tx"><b>${e(mezzoNome(t.dati.mezzo) || "Mezzo")}</b><small class="uno">${e(dataCorta(gData(t.dati.ora)))} ${oraHM(t.dati.ora)}${t.dati.nota ? " · " + e(t.dati.nota) : ""}${chiE(t)}</small></span><span class="dx" style="color:${fuori(t) ? "var(--rosso)" : "var(--testo)"};font:400 20px var(--titolo)">${numIn(t.dati.gradi)}°</span></button>`).join("")}</div>` : `<div class="vuoto">${ic("termometro", 34)}Nessuna misura.</div>`}`;
  if (q?.get("nuovo")) { togliQ("#temperature"); foglioTemp(null, q.get("mezzo")); }
}
function foglioTemp(id, mezzo) {
  const r = id ? doc(id) : null; if (r && !puo(r)) return; const frighi = lista("mezzo").filter((m) => m.dati.frigo), m0 = mezzo || (datiDi(mezzoOra())?.frigo ? mezzoOra() : frighi[0]?.id || ""), d = r?.dati || { ora: Date.now(), mezzo: m0, giro: giroOra(), gradi: null, nota: "" };
  apriFoglio("Temperatura del vano", `<form id="f-temp">
    ${campo("Mezzo", sel("mezzo", mezziOpz("Scegli"), d.mezzo, "required"))}
    ${campo("Gradi (°C)", inp("gradi", numIn(d.gradi), 'inputmode="decimal" required placeholder="Es. 1,5" style="font:400 30px var(--titolo);text-align:center"'), '<span id="lim-t"></span>')}
    ${campo("Quando", inp("ora", dtLocale(d.ora), 'type="datetime-local" required'))}
    ${campo("Nota", inp("nota", d.nota, 'maxlength="100" placeholder="Es. alla partenza, porta aperta 5 min"'))}
    <div class="azioni riga"><button class="b primo grande" style="flex:1" type="submit">Salva</button>${id ? `<button class="b rosso" type="button" data-elimina aria-label="Elimina">${ic("cestino", 22)}</button>` : ""}</div></form>`);
  const f = $("#f-temp"), lim = () => { const m = datiDi(f.mezzo.value); $("#lim-t").textContent = m?.frigo ? `Deve stare tra ${numIn(m.tmin)} e ${numIn(m.tmax)} °C${FREDDO[m.freddo] ? " · " + FREDDO[m.freddo].nome + ": " + FREDDO[m.freddo].legge : ""}` : ""; };
  f.mezzo.onchange = lim; lim();
  f.querySelector("[data-elimina]")?.addEventListener("click", () => { if (confirm("Eliminare la misura?")) { togli(id); chiudiFoglio(); } });
  f.onsubmit = (x) => { x.preventDefault(); const g = leggiNum(f.gradi.value); if (g === null || g < -40 || g > 40) { brindisi("Scrivi i gradi", "male"); return; } const m = datiDi(f.mezzo.value); metti("temperatura", { ora: daDtLocale(f.ora.value) || Date.now(), mezzo: f.mezzo.value, giro: d.giro || "", gradi: g, nota: f.nota.value.trim() }, id || undefined); chiudiFoglio(); brindisi(m?.frigo && (g > m.tmax || g < m.tmin) ? "Fuori dai limiti: avvisato chi gestisce" : "Temperatura salvata", m?.frigo && (g > m.tmax || g < m.tmin) ? "male" : ""); };
}

/* ================= CONTROLLI DEL MEZZO ================= */
export function vistaControlli(q) {
  const v = $("#v-controlli"), l = lista("controllo").sort((a, b) => b.dati.ora - a.dati.ora);
  v.innerHTML = `<h1 id="t-controlli">Controlli <em>del mezzo</em></h1><p class="sotto">Prima di partire: luci, gomme, freni, liquidi, frigo, documenti. Se qualcosa non va, chi gestisce lo sa subito.</p>
  <button class="b primo largo grande" type="button" data-nuovo-contr style="margin-bottom:14px">${ic("spunta", 24)} Nuovo controllo</button>
  ${l.length ? `<div class="elenco">${l.slice(0, 150).map((c) => { const no = Object.entries(c.dati.voci).filter(([, x]) => x === "no").map(([k]) => VOCI[k]); return `<button class="voce" type="button" data-contr="${e(c.id)}" style="--c:${no.length ? "var(--male)" : "var(--ok)"}"><span class="ic">${ic(no.length ? "avviso" : "spunta")}</span><span class="tx"><b>${e(mezzoNome(c.dati.mezzo) || "Mezzo")}</b><small class="uno">${e(dataCorta(gData(c.dati.ora)))} ${oraHM(c.dati.ora)}${chiE(c)} · ${no.length ? e(no.join(", ")) : "tutto a posto"}</small></span></button>`; }).join("")}</div>` : ""}`;
  if (q?.get("nuovo")) { togliQ("#controlli"); foglioContr(null, q.get("mezzo")); }
}
function foglioContr(id, mezzo) {
  const r = id ? doc(id) : null; if (r && !puo(r)) return; const m0 = mezzo || mezzoOra(), d = r?.dati || { ora: Date.now(), mezzo: m0, voci: {}, km: m0 ? kmAttuali(m0) || 0 : 0, note: "", foto: [] }; const voci = { ...d.voci };
  const elenco = () => Object.entries(VOCI).filter(([k]) => k !== "frigo" || datiDi($("#f-contr")?.mezzo.value || d.mezzo)?.frigo);
  apriFoglio("Controllo del mezzo", `<form id="f-contr">
    <div class="due-c">${campo("Mezzo", sel("mezzo", mezziOpz("Scegli"), d.mezzo, "required"))}${campo("Km", inp("km", d.km || "", 'inputmode="numeric" maxlength="8"'))}</div>
    <div class="riga fra" style="margin-bottom:8px"><b>Voci</b><button class="b piccolo sole" type="button" data-tutto-ok>Tutto ok</button></div>
    <div class="voci-controllo" id="voci-c"></div>
    ${campo("Note", area("note", d.note, 'maxlength="300" placeholder="Che cosa non va?"'), "", "")}
    ${campoFoto(d.foto, 4, "Foto")}
    <div class="azioni riga"><button class="b primo grande" style="flex:1" type="submit">Salva il controllo</button>${id ? `<button class="b rosso" type="button" data-elimina aria-label="Elimina">${ic("cestino", 22)}</button>` : ""}</div></form>`);
  const f = $("#f-contr"), disegna = () => { $("#voci-c").innerHTML = elenco().map(([k, n]) => `<div class="voce-c"><span><b>${e(n)}</b></span><span class="tre">${[["ok", "✓"], ["no", "✗"], ["na", "—"]].map(([val, s]) => `<button type="button" data-v="${val}" data-k="${k}" aria-pressed="${voci[k] === val}" aria-label="${e(n)}: ${val === "ok" ? "a posto" : val === "no" ? "da sistemare" : "non serve"}">${s}</button>`).join("")}</span></div>`).join(""); };
  disegna(); f.mezzo.onchange = () => { if (!f.km.value) f.km.value = kmAttuali(f.mezzo.value) || ""; disegna(); };
  f.addEventListener("click", (x) => { const b = x.target.closest("[data-k]"); if (b) { voci[b.dataset.k] = b.dataset.v; disegna(); } if (x.target.closest("[data-tutto-ok]")) { for (const [k] of elenco()) if (!voci[k]) voci[k] = "ok"; disegna(); } if (x.target.closest("[data-elimina]") && confirm("Eliminare il controllo?")) { togli(id); chiudiFoglio(); } });
  f.onsubmit = (x) => {
    x.preventDefault(); if (!f.mezzo.value) { brindisi("Scegli il mezzo", "male"); return; } const mancano = elenco().filter(([k]) => !voci[k]); if (mancano.length) { brindisi(`Manca: ${mancano[0][1]}`, "male"); return; }
    const no = Object.values(voci).filter((y) => y === "no").length; if (no && !f.note.value.trim()) { brindisi("Scrivi nelle note che cosa non va", "male"); f.note.focus(); return; }
    metti("controllo", { ora: d.ora, mezzo: f.mezzo.value, voci, km: +f.km.value || 0, note: f.note.value.trim(), foto: fotoDa(f) }, id || undefined); chiudiFoglio(); brindisi(no ? "Salvato: chi gestisce è avvisato" : "Controllo salvato: buon viaggio");
  };
}

/* ================= PROBLEMI ================= */
let probFiltro = "aperti";
export function vistaProblemi(q) {
  const v = $("#v-problemi"), tutti = lista("problema").sort((a, b) => b.dati.ora - a.dati.ora), l = tutti.filter((p) => (probFiltro === "aperti" ? p.dati.stato !== "risolto" : p.dati.stato === "risolto"));
  v.innerHTML = `<h1 id="t-problemi"><em>Problemi</em></h1><p class="sotto">Guasti, incidenti, ritardi, merce: chi gestisce riceve subito la notifica.</p>
  <button class="b primo largo grande" type="button" data-nuovo-prob style="margin-bottom:14px">${ic("avviso", 24)} Segnala un problema</button>
  <div class="filtri"><button type="button" data-pf="aperti" aria-pressed="${probFiltro === "aperti"}">Aperti · ${tutti.filter((p) => p.dati.stato !== "risolto").length}</button><button type="button" data-pf="risolti" aria-pressed="${probFiltro === "risolti"}">Risolti</button></div>
  ${l.length ? `<div class="elenco">${l.map((p) => `<button class="voce" type="button" data-prob="${e(p.id)}" style="--c:${p.dati.stato === "risolto" ? "var(--ok)" : p.dati.gravita === "alta" ? "var(--male)" : "var(--forse)"}"><span class="ic">${ic(p.dati.stato === "risolto" ? "spunta" : "avviso")}</span><span class="tx"><b>${e(PROBLEMI[p.dati.tipo])}${p.dati.gravita === "alta" && p.dati.stato !== "risolto" ? ` <span class="etichetta no">Urgente</span>` : ""}</b><small>${e(p.dati.testo)}</small><small>${e(quando(p.dati.ora))} · ${e(nomeDi(p.autore))}${p.dati.mezzo ? " · " + e(mezzoNome(p.dati.mezzo)) : ""}</small></span></button>`).join("")}</div>` : `<div class="vuoto">${ic("spunta", 34)}${probFiltro === "aperti" ? "Nessun problema aperto." : "Nessun problema risolto."}</div>`}`;
  v.onclick = (x) => { const b = x.target.closest("[data-pf]"); if (b) { probFiltro = b.dataset.pf; vistaProblemi(); } };
  if (q?.get("nuovo")) { togliQ("#problemi"); foglioProb(null, q.get("mezzo")); }
}
function foglioProb(id, mezzo) {
  const r = id ? doc(id) : null, d = r?.dati || { ora: Date.now(), tipo: "guasto", gravita: "media", mezzo: mezzo || mezzoOra(), giro: giroOra(), testo: "", foto: [], pos: null, stato: "aperto", risposta: "" }, scrive = puo(r);
  apriFoglio(id ? PROBLEMI[d.tipo] : "Segnala un problema", `<form id="f-prob">
    ${scrive ? `<div class="scelte">${opz(PROBLEMI).map(([k, n]) => `<button type="button" data-tipo="${k}" aria-pressed="${d.tipo === k}">${n}</button>`).join("")}</div>
    <div class="campo">Quanto è grave?<div class="scelte">${[["bassa", "Si può aspettare"], ["media", "Da sistemare presto"], ["alta", "Urgente: sono fermo"]].map(([k, n]) => `<button type="button" data-grav="${k}" aria-pressed="${d.gravita === k}">${n}</button>`).join("")}</div></div>
    ${campo("Mezzo", sel("mezzo", mezziOpz(), d.mezzo))}
    ${campo("Che cosa succede?", area("testo", d.testo, 'maxlength="500" required placeholder="Descrivi in breve: dove sei, che cosa è successo, che cosa serve"'))}
    ${campoFoto(d.foto, 4, "Foto")}` : `<p><b>${e(nomeDi(r.autore))}</b> · ${e(quando(d.ora))}</p><p>${e(d.testo)}</p>${d.foto.length ? `<div class="galleria">${d.foto.map((f) => imgA(f)).join("")}</div>` : ""}`}
    ${d.pos ? `<p><a class="b piccolo" href="${e(mappaPos(d.pos))}" target="_blank" rel="noopener">${ic("pin", 18)} Dov’era</a></p>` : ""}
    ${id && capo() ? `${campo("Risposta o soluzione", area("risposta", d.risposta, 'maxlength="300"'))}<label class="interruttore">Risolto<input type="checkbox" name="risolto" ${d.stato === "risolto" ? "checked" : ""}></label>` : d.risposta ? `<p class="nota lime">${e(d.risposta)}</p>` : ""}
    ${scrive || capo() ? `<div class="azioni riga"><button class="b primo grande" style="flex:1" type="submit">${id ? "Salva" : "Invia a chi gestisce"}</button>${id && capo() ? `<button class="b rosso" type="button" data-elimina aria-label="Elimina">${ic("cestino", 22)}</button>` : ""}</div>` : ""}</form>`);
  const f = $("#f-prob"); let tipo = d.tipo, grav = d.gravita;
  f.addEventListener("click", (x) => { const b = x.target.closest("[data-tipo]"), g = x.target.closest("[data-grav]"); if (b) { tipo = b.dataset.tipo; f.querySelectorAll("[data-tipo]").forEach((y) => y.setAttribute("aria-pressed", String(y === b))); } if (g) { grav = g.dataset.grav; f.querySelectorAll("[data-grav]").forEach((y) => y.setAttribute("aria-pressed", String(y === g))); } if (x.target.closest("[data-elimina]") && confirm("Eliminare la segnalazione?")) { togli(id); chiudiFoglio(); } });
  f.onsubmit = async (x) => {
    x.preventDefault(); const n = { ...d };
    if (scrive) { if (!f.testo.value.trim()) { brindisi("Descrivi il problema", "male"); return; } Object.assign(n, { tipo, gravita: grav, mezzo: f.mezzo.value, testo: f.testo.value.trim(), foto: fotoDa(f) }); if (!id) n.pos = await dovesono(); }
    if (id && capo()) { n.risposta = f.risposta.value.trim(); n.stato = f.risolto.checked ? "risolto" : "aperto"; }
    metti("problema", n, id || undefined); chiudiFoglio(); brindisi(id ? "Salvato" : "Inviato: chi gestisce riceve la notifica");
  };
}

/* ================= BACHECA ================= */
export function vistaBacheca() {
  const v = $("#v-bacheca"), oggi = oggiG(), l = lista("bacheca").filter((b) => !b.dati.scade || b.dati.scade >= oggi || capo()).sort((a, b) => b.dati.importante - a.dati.importante || b.agg - a.agg);
  v.innerHTML = `<h1 id="t-bacheca"><em>Bacheca</em></h1><p class="sotto">Comunicazioni per tutta la squadra.</p>
  ${capo() ? `<button class="b primo largo" type="button" data-nuovo-bach style="margin-bottom:14px">${ic("megafono", 22)} Nuovo messaggio</button>` : ""}
  ${l.length ? l.map((b) => `<div class="carta ${b.dati.importante ? "lime" : ""}">${b.dati.importante ? `<span class="etichetta lime">Importante</span>` : ""}<h3 style="margin-top:${b.dati.importante ? "8px" : "0"}">${e(b.dati.titolo)}</h3>${b.dati.testo ? `<p style="white-space:pre-line">${e(b.dati.testo)}</p>` : ""}<p class="piccolo">${e(nomeDi(b.autore))} · ${e(quando(b.agg))}${b.dati.scade ? ` · fino a ${e(dataCorta(b.dati.scade))}` : ""}</p>${capo() ? `<button class="b piccolo" type="button" data-bach="${e(b.id)}">${ic("matita", 16)} Modifica</button>` : ""}</div>`).join("") : `<div class="vuoto">${ic("megafono", 34)}Nessun messaggio.</div>`}`;
}
function foglioBach(id) {
  if (!capo()) return; const r = id ? doc(id) : null, d = r?.dati || { titolo: "", testo: "", importante: false, scade: "" };
  apriFoglio(id ? "Modifica il messaggio" : "Nuovo messaggio", `<form id="f-bach">${campo("Titolo", inp("titolo", d.titolo, 'maxlength="80" required'))}${campo("Testo", area("testo", d.testo, 'maxlength="800"'))}${campo("Mostra fino al", inp("scade", d.scade, 'type="date"'), "Facoltativo")}
    <label class="interruttore">Importante<small>In cima, evidenziato</small><input type="checkbox" name="importante" ${d.importante ? "checked" : ""}></label>
    <p class="piccolo">Arriva come notifica a tutti i profili.</p>
    <div class="azioni riga"><button class="b primo grande" style="flex:1" type="submit">${id ? "Salva" : "Pubblica"}</button>${id ? `<button class="b rosso" type="button" data-elimina aria-label="Elimina">${ic("cestino", 22)}</button>` : ""}</div></form>`);
  const f = $("#f-bach"); f.querySelector("[data-elimina]")?.addEventListener("click", () => { if (confirm("Eliminare il messaggio?")) { togli(id); chiudiFoglio(); } });
  f.onsubmit = (x) => { x.preventDefault(); metti("bacheca", { titolo: f.titolo.value.trim(), testo: f.testo.value.trim(), scade: f.scade.value, importante: f.importante.checked }, id || undefined); chiudiFoglio(); brindisi("Pubblicato"); };
}

/* ================= PIANO DEI TURNI ================= */
let settP = null, soloMiei = null;
export function vistaPiano() {
  const v = $("#v-piano"); if (!settP) settP = gData(inizioSettimana()); if (soloMiei === null) soloMiei = !capo();
  const giorni = Array.from({ length: 7 }, (_, i) => spostaG(settP, i)), oggi = oggiG(), l = lista("piano").filter((p) => giorni.includes(p.dati.data) && (!soloMiei || p.dati.persona === st.io.id));
  const fine = giorni[6], titolo = `${new Date(settP + "T12:00").toLocaleDateString("it-IT", { day: "numeric", month: "short" })} – ${new Date(fine + "T12:00").toLocaleDateString("it-IT", { day: "numeric", month: "short" })}`;
  const via = (g) => assenze(g).filter((a) => !soloMiei || a.persona === st.io.id), sc = capo() ? scoperti() : [];
  v.innerHTML = `<h1 id="t-piano">Piano <em>turni</em></h1>
  <div class="riga fra" style="margin-bottom:10px"><button class="b piccolo" type="button" data-sett="-7" aria-label="Settimana prima">${ic("sx", 20)}</button><b>${titolo}</b><button class="b piccolo" type="button" data-sett="7" aria-label="Settimana dopo">${ic("dx", 20)}</button></div>
  <div class="filtri"><button type="button" data-solo="1" aria-pressed="${soloMiei}">Solo i miei</button><button type="button" data-solo="0" aria-pressed="${!soloMiei}">Tutta la squadra</button>${settP !== gData(inizioSettimana()) ? `<button type="button" data-sett="0">Questa settimana</button>` : ""}</div>
  <div class="settimana">${giorni.map((g) => { const x = l.filter((p) => p.dati.data === g).sort((a, b) => (a.dati.dalle || "").localeCompare(b.dati.dalle || "") || nomeDi(a.dati.persona).localeCompare(nomeDi(b.dati.persona))); return `<div class="giorno-p ${g === oggi ? "oggi" : ""}"><div class="tit"><span>${e(new Date(g + "T12:00").toLocaleDateString("it-IT", { weekday: "long", day: "numeric" }))}</span>${capo() ? `<button class="b piccolo fantasma" type="button" data-nuovo-piano="${g}" aria-label="Aggiungi">${ic("piu", 18)}</button>` : ""}</div>${x.map((p) => `<button class="turno-p t-${e(p.dati.tipo)}" type="button" data-piano="${e(p.id)}"><span style="flex:1"><b>${e(nomeDi(p.dati.persona))}</b> · ${e(etichettaPiano(p.dati))}<br><small>${[p.dati.mezzo && mezzoNome(p.dati.mezzo), p.dati.giro && doc(p.dati.giro)?.dati.nome, p.dati.nota].filter(Boolean).map(e).join(" · ")}</small></span></button>`).join("") || `<div class="piccolo">—</div>`}${via(g).map((a) => `<div class="assente">${ic("x", 14)} ${e(nomeDi(a.persona))}: ${e(a.cosa)}${a.attesa ? " (da approvare)" : ""}</div>`).join("")}</div>`; }).join("")}</div>
  ${capo() ? `<div class="carta" style="margin-top:12px"><h3>Giorni scoperti nelle prossime 2 settimane</h3>${sc.length ? `<div class="scoperti">${sc.map((x) => `<button type="button" class="b piccolo" data-nuovo-piano="${x.g}">${e(dataCorta(x.g))} · ${x.n}/${x.min}</button>`).join("")}</div><p class="piccolo">Giorni da lunedì a sabato (feste escluse) con meno di ${sc[0].min} ${sc[0].min === 1 ? "persona" : "persone"} in turno. Tocca un giorno per aggiungere un turno.</p>` : `<p class="piccolo">Nessun giorno scoperto: ogni giorno da lunedì a sabato ha almeno ${Math.max(1, tariffe().minimoAutisti || 0)} ${Math.max(1, tariffe().minimoAutisti || 0) === 1 ? "persona" : "persone"} in turno.</p>`}</div>
  <div class="riga" style="margin-top:12px"><button class="b" type="button" data-copia-sett>${ic("copia", 20)} Copia la settimana prima</button><button class="b" type="button" data-ripeti-sett>${ic("calendario", 20)} Ripeti questa settimana</button></div>` : ""}`;
  v.onclick = (x) => {
    const s = x.target.closest("[data-sett]"), so = x.target.closest("[data-solo]");
    if (s) { settP = +s.dataset.sett ? spostaG(settP, +s.dataset.sett) : gData(inizioSettimana()); vistaPiano(); }
    else if (so) { soloMiei = so.dataset.solo === "1"; vistaPiano(); }
    else if (x.target.closest("[data-copia-sett]")) copiaSettimana(giorni);
    else if (x.target.closest("[data-ripeti-sett]")) ripetiSettimana(giorni);
  };
}
/** chi non c'è quel giorno: ferie, malattia, permessi e indisponibilità chiesti (approvati o da approvare) e non ancora nel piano */
function assenze(g) {
  return lista("richiesta").filter((r) => ["ferie", "malattia", "permesso", "indisponibile"].includes(r.dati.tipo) && (r.dati.stato === "approvata" || r.dati.stato === "attesa") && r.dati.dal <= g && (r.dati.al || r.dati.dal) >= g && !lista("piano").some((p) => p.dati.persona === r.autore && p.dati.data === g && p.dati.tipo === r.dati.tipo))
    .map((r) => ({ persona: r.autore, cosa: RICHIESTE[r.dati.tipo] + (r.dati.dalle ? ` ${r.dati.dalle}–${r.dati.alle}` : ""), attesa: r.dati.stato === "attesa" }));
}
/** giorni da lunedì a sabato (feste escluse) nelle prossime 2 settimane con meno persone in turno del minimo */
function scoperti() {
  const min = Math.max(1, tariffe().minimoAutisti || 0), out = [];
  for (let i = 0; i < 14; i++) { const g = spostaG(oggiG(), i), sp = giornoSpeciale(g); if (sp.festivo || new Date(g + "T12:00").getDay() === 0) continue; const n = new Set(lista("piano").filter((p) => p.dati.data === g && (p.dati.tipo === "turno" || p.dati.tipo === "formazione")).map((p) => p.dati.persona)).size; if (n < min) out.push({ g, n, min }); }
  return out;
}
function ripetiSettimana(giorni) {
  const da = lista("piano").filter((p) => giorni.includes(p.dati.data) && ["turno", "formazione", "riposo"].includes(p.dati.tipo)); if (!da.length) { brindisi("Questa settimana non ha turni da ripetere", "male"); return; }
  const n = Math.round(Number(prompt("Per quante settimane dopo questa? (da 1 a 8)", "4")) || 0); if (!n || n < 1 || n > 8) return;
  let fatti = 0, saltati = 0;
  for (let w = 1; w <= n; w++) for (const p of da) {
    const g = spostaG(p.dati.data, 7 * w); if (lista("piano").some((y) => y.dati.data === g && y.dati.persona === p.dati.persona)) continue;
    if (assenze(g).some((a) => a.persona === p.dati.persona)) { saltati++; continue; }
    metti("piano", { ...p.dati, data: g, giro: "" }); fatti++;
  }
  brindisi(`${fatti} turni aggiunti${saltati ? `, ${saltati} saltati per ferie o indisponibilità` : ""}`); vistaPiano();
}
function copiaSettimana(giorni) {
  const prima = giorni.map((g) => spostaG(g, -7)), gia = lista("piano").filter((p) => giorni.includes(p.dati.data)), da = lista("piano").filter((p) => prima.includes(p.dati.data));
  if (!da.length) { brindisi("La settimana prima è vuota", "male"); return; }
  let n = 0; for (const p of da) { const g = spostaG(p.dati.data, 7); if (gia.some((y) => y.dati.data === g && y.dati.persona === p.dati.persona && y.dati.dalle === p.dati.dalle)) continue; metti("piano", { ...p.dati, data: g, giro: "" }); n++; }
  brindisi(n ? `Copiati ${n} turni` : "Era già tutto copiato"); vistaPiano();
}
function foglioPiano(id, data) {
  const r = id ? doc(id) : null; if (!capo()) { if (r) mostraPiano(r); return; } const d = r?.dati || { data: data || oggiG(), persona: "", tipo: "turno", dalle: "06:00", alle: "14:00", mezzo: "", giro: "", nota: "" };
  apriFoglio(id ? "Modifica il turno" : "Nuovo turno nel piano", `<form id="f-piano">
    <div class="due-c">${campo("Giorno", inp("data", d.data, 'type="date" required'))}${campo("Chi", sel("persona", [["", "Scegli"], ...persone().map((p) => [p.id, p.nome])], d.persona, "required"))}</div>
    <div class="scelte">${opz(PIANO).map(([k, n]) => `<button type="button" data-tipo="${k}" aria-pressed="${d.tipo === k}">${n}</button>`).join("")}</div>
    <div class="due-c">${campo("Dalle", inp("dalle", d.dalle, 'type="time"'))}${campo("Alle", inp("alle", d.alle, 'type="time"'))}</div>
    ${campo("Mezzo", sel("mezzo", mezziOpz(), d.mezzo))}
    ${campo("Giro", sel("giro", [["", "Nessuno"], ...lista("giro").filter((g) => g.dati.data >= oggiG()).sort((a, b) => a.dati.data.localeCompare(b.dati.data)).map((g) => [g.id, `${dataCorta(g.dati.data)} · ${g.dati.nome}`])], d.giro))}
    ${campo("Nota", inp("nota", d.nota, 'maxlength="100"'))}
    <div class="azioni riga"><button class="b primo grande" style="flex:1" type="submit">Salva</button>${id ? `<button class="b rosso" type="button" data-elimina aria-label="Elimina">${ic("cestino", 22)}</button>` : ""}</div></form>`);
  const f = $("#f-piano"); let tipo = d.tipo;
  f.addEventListener("click", (x) => { const b = x.target.closest("[data-tipo]"); if (b) { tipo = b.dataset.tipo; f.querySelectorAll("[data-tipo]").forEach((y) => y.setAttribute("aria-pressed", String(y === b))); } if (x.target.closest("[data-elimina]") && confirm("Togliere dal piano?")) { togli(id); chiudiFoglio(); vistaPiano(); } });
  f.onsubmit = (x) => { x.preventDefault(); if (!f.persona.value) { brindisi("Scegli la persona", "male"); return; } const turno = tipo === "turno" || tipo === "formazione"; const via = assenze(f.data.value).find((a) => a.persona === f.persona.value); if (turno && via && !confirm(`${nomeDi(f.persona.value)} quel giorno ha chiesto: ${via.cosa}. Metto il turno lo stesso?`)) return; metti("piano", { data: f.data.value, persona: f.persona.value, tipo, dalle: turno ? f.dalle.value : "", alle: turno ? f.alle.value : "", mezzo: f.mezzo.value, giro: f.giro.value, nota: f.nota.value.trim() }, id || undefined); chiudiFoglio(); brindisi("Salvato"); vistaPiano(); };
}
function mostraPiano(r) { const d = r.dati; apriFoglio(dataBella(d.data), `<p><b>${e(nomeDi(d.persona))}</b></p><p class="etichetta lime" style="font-size:14px">${e(etichettaPiano(d))}</p>${d.mezzo ? `<p>${ic("camion", 18)} ${e(mezzoNome(d.mezzo))}</p>` : ""}${d.giro && doc(d.giro) ? `<p><a href="#giro?id=${e(d.giro)}">${ic("rotta", 18)} ${e(doc(d.giro).dati.nome)}</a></p>` : ""}${d.nota ? `<p>${e(d.nota)}</p>` : ""}<p class="piccolo">Per cambiare un turno fai una richiesta a chi gestisce.</p><a class="b" href="#richieste?nuovo=1">Chiedi un cambio</a>`); }

/* ================= RICHIESTE: ferie, permessi, cambi ================= */
export function vistaRichieste(q) {
  const v = $("#v-richieste"), l = lista("richiesta").sort((a, b) => (a.dati.stato === "attesa" ? 0 : 1) - (b.dati.stato === "attesa" ? 0 : 1) || b.agg - a.agg);
  const STATO = { attesa: ["forse", "In attesa"], approvata: ["ok", "Approvata"], rifiutata: ["no", "Non approvata"], annullata: ["", "Annullata"] };
  v.innerHTML = `<h1 id="t-richieste">Ferie e <em>permessi</em></h1>
  <button class="b primo largo grande" type="button" data-nuova-rich style="margin-bottom:14px">${ic("calendario", 24)} Nuova richiesta</button>
  ${l.length ? `<div class="elenco">${l.map((r) => `<button class="voce" type="button" data-rich="${e(r.id)}"><span class="ic">${ic(r.dati.tipo === "malattia" ? "avviso" : r.dati.tipo === "scambio" ? "squadra" : r.dati.tipo === "indisponibile" ? "x" : "sole")}</span><span class="tx"><b>${e(RICHIESTE[r.dati.tipo])}${r.dati.con ? " con " + e(nomeDi(r.dati.con)) : ""}${!mio(r) ? " · " + e(nomeDi(r.autore)) : ""}</b><small>${e(periodo(r.dati))}${r.dati.nota ? " · " + e(r.dati.nota) : ""}</small>${r.dati.risposta ? `<small>↳ ${e(r.dati.risposta)}</small>` : ""}</span><span class="etichetta ${STATO[r.dati.stato][0]}">${STATO[r.dati.stato][1]}</span></button>`).join("")}</div>` : `<div class="vuoto">${ic("sole", 34)}Nessuna richiesta.</div>`}`;
  if (q?.get("nuovo")) { togliQ("#richieste"); foglioRich(null); }
}
const periodo = (d) => (d.al && d.al !== d.dal ? `dal ${dataCorta(d.dal)} al ${dataCorta(d.al)}` : dataBella(d.dal) + (d.dalle ? ` ${d.dalle}–${d.alle}` : ""));
function foglioRich(id) {
  const r = id ? doc(id) : null, d = r?.dati || { tipo: "ferie", dal: spostaG(oggiG(), 7), al: spostaG(oggiG(), 7), dalle: "", alle: "", nota: "", stato: "attesa", risposta: "" }, mia = !r || mio(r), chiusa = d.stato !== "attesa";
  apriFoglio(id ? RICHIESTE[d.tipo] : "Nuova richiesta", `<form id="f-rich">
    ${r && !mia ? `<p><b>${e(nomeDi(r.autore))}</b> · ${e(periodo(d))}${d.con ? ` · scambio con <b>${e(nomeDi(d.con))}</b>` : ""}</p>${d.nota ? `<p>${e(d.nota)}</p>` : ""}${d.tipo === "scambio" && capo() && d.stato === "attesa" ? `<p class="nota lime">Se approvi, i turni del piano di questi giorni passano da uno all’altro da soli.</p>` : ""}` : `
    <div class="scelte">${opz(RICHIESTE).map(([k, n]) => `<button type="button" data-tipo="${k}" aria-pressed="${d.tipo === k}" ${chiusa ? "disabled" : ""}>${n}</button>`).join("")}</div>
    ${campo("Con quale collega", sel("con", [["", "Scegli"], ...persone().filter((p) => p.id !== (r?.autore || st.io.id)).map((p) => [p.id, p.nome])], d.con || "", chiusa ? "disabled" : ""), "Scambiate i turni del piano in quei giorni: decide chi gestisce", "solo-scambio")}
    <div class="due-c">${campo("Dal", inp("dal", d.dal, `type="date" required ${chiusa ? "disabled" : ""}`))}${campo("Al", inp("al", d.al, `type="date" ${chiusa ? "disabled" : ""}`))}</div>
    <div class="due-c">${campo("Dalle", inp("dalle", d.dalle, `type="time" ${chiusa ? "disabled" : ""}`), "Solo per i permessi di qualche ora")}${campo("Alle", inp("alle", d.alle, `type="time" ${chiusa ? "disabled" : ""}`))}</div>
    ${campo("Nota", area("nota", d.nota, `maxlength="300" ${chiusa ? "disabled" : ""}`))}`}
    ${capo() && r && d.stato === "attesa" && !mia ? `${campo("Risposta", inp("risposta", d.risposta, 'maxlength="300" placeholder="Facoltativa"'))}<div class="riga azioni"><button class="b primo grande" style="flex:1" type="button" data-decidi="approvata">${ic("spunta", 20)} Approva</button><button class="b rosso grande" type="button" data-decidi="rifiutata">${ic("x", 20)} No</button></div>` : ""}
    ${mia && !chiusa ? `<div class="azioni riga"><button class="b primo grande" style="flex:1" type="submit">${id ? "Salva" : "Invia la richiesta"}</button>${id ? `<button class="b" type="button" data-annulla>Annulla la richiesta</button>` : ""}</div>` : ""}
    ${chiusa && d.risposta ? `<p class="nota">${e(d.risposta)}</p>` : ""}</form>`);
  const f = $("#f-rich"); let tipo = d.tipo; const vediCon = () => f.querySelectorAll(".solo-scambio").forEach((y) => (y.hidden = tipo !== "scambio")); vediCon();
  f.addEventListener("click", (x) => {
    const b = x.target.closest("[data-tipo]"); if (b) { tipo = b.dataset.tipo; f.querySelectorAll("[data-tipo]").forEach((y) => y.setAttribute("aria-pressed", String(y === b))); vediCon(); }
    const dc = x.target.closest("[data-decidi]"); if (dc) { metti("richiesta", { ...d, stato: dc.dataset.decidi, risposta: f.risposta.value.trim() }, id); chiudiFoglio(); brindisi(dc.dataset.decidi === "approvata" ? "Approvata" : "Non approvata"); if (dc.dataset.decidi === "approvata" && ["ferie", "malattia", "permesso"].includes(d.tipo)) segnaNelPiano(r); }
    if (x.target.closest("[data-annulla]") && confirm("Annullare la richiesta?")) { metti("richiesta", { ...d, stato: "annullata" }, id); chiudiFoglio(); }
  });
  f.onsubmit = (x) => { x.preventDefault(); const dal = f.dal.value, al = f.al.value || dal; if (al < dal) { brindisi("La fine è prima dell’inizio", "male"); return; } if (tipo === "scambio" && !f.con.value) { brindisi("Scegli il collega", "male"); return; } metti("richiesta", { tipo, dal, al, dalle: f.dalle.value, alle: f.alle.value, con: tipo === "scambio" ? f.con.value : "", nota: f.nota.value.trim(), stato: "attesa", risposta: "" }, id || undefined); chiudiFoglio(); brindisi(tipo === "scambio" ? "Richiesta inviata: avviso anche il collega" : "Richiesta inviata a chi gestisce"); };
}
function segnaNelPiano(r) { // ferie approvate: si scrivono da sole nel piano dei turni
  const d = r.dati; let g = d.dal, n = 0; while (g <= (d.al || d.dal) && n < 62) { if (!lista("piano").some((p) => p.dati.persona === r.autore && p.dati.data === g && p.dati.tipo === d.tipo)) metti("piano", { data: g, persona: r.autore, tipo: d.tipo, dalle: d.tipo === "permesso" ? d.dalle : "", alle: d.tipo === "permesso" ? d.alle : "", mezzo: "", giro: "", nota: "" }); g = spostaG(g, 1); n++; }
}

/* ================= RIEPILOGO ================= */
let perR = "settimana";
export function vistaRiepilogo() {
  const v = $("#v-riepilogo"), ora = Date.now(), da = perR === "settimana" ? inizioSettimana(ora) : new Date(new Date().getFullYear(), new Date().getMonth(), 1).getTime(), gDa = gData(da);
  const chi = capo() ? persone() : persone().filter((p) => p.id === st.io.id);
  const contratto = (tariffe().orarioSettimanale || 39) * ORA;
  const righe = chi.map((p) => {
    const tutti = turniDi(p.id), t = tutti.filter((x) => x.dati.inizio >= da), td = tutti.map((x) => x.dati); let ore = 0, guida = 0, km = 0;
    for (const x of t) { ore += (x.dati.fine || ora) - x.dati.inizio; guida += conta(x.dati.eventi, x.dati.fine, ora).guida; if (x.dati.kmFine && x.dati.kmInizio) km += x.dati.kmFine - x.dati.kmInizio; }
    const giri = lista("giro").filter((g) => g.dati.data >= gDa && g.dati.data <= oggiG() && g.dati.autista === p.id); let tappe = 0, fatte = 0; for (const g of giri) { const es = esitiDi(g.id); tappe += g.dati.tappe.length; fatte += g.dati.tappe.filter((y) => es.get(y.id)?.dati.stato === "fatto").length; }
    // straordinari: settimana per settimana, le ore di lavoro oltre quelle del contratto
    let straord = 0; for (let w = inizioSettimana(da); w < ora; w = inizioSettimana(w + 8 * 24 * ORA)) straord += Math.max(0, lavoroTra(td, w, Math.min(ora, inizioSettimana(w + 8 * 24 * ORA)), ora) - contratto);
    const sl = settimaneLavoro(td, ORARIO.settimaneMedia, ora);
    return { p, turni: t.length, ore, guida, km, tappe, fatte, lavoro: lavoroTra(td, da, ora, ora), notte: notturneTra(td, da, ora, ora), straord, media: sl.media, massimo: sl.massimo };
  });
  const tot = righe.reduce((s, r) => ({ ore: s.ore + r.ore, guida: s.guida + r.guida, km: s.km + r.km, tappe: s.tappe + r.tappe, fatte: s.fatte + r.fatte }), { ore: 0, guida: 0, km: 0, tappe: 0, fatte: 0 });
  const litri = lista("rifornimento").filter((r) => r.dati.data >= gDa && r.dati.tipo !== "adblue" && (capo() || mio(r))).reduce((s, r) => s + r.dati.litri, 0), spese = [...lista("rifornimento"), ...lista("spesa")].filter((r) => r.dati.data >= gDa && (capo() || mio(r))).reduce((s, r) => s + r.dati.importo, 0);
  // ore di guida per giorno (ultimi 7 giorni)
  const giorni = Array.from({ length: 7 }, (_, i) => spostaG(oggiG(), i - 6)), mieiT = (capo() ? lista("turno") : turniDi(st.io.id)).map((x) => x.dati);
  const perG = giorni.map((g) => { const a = new Date(g + "T00:00").getTime(), b = a + 24 * ORA; let s = 0; for (const t of mieiT) for (const p of pezzi(t.eventi, t.fine, ora)) if (p.s === "guida") s += Math.max(0, Math.min(b, p.b) - Math.max(a, p.a)); return s; }), max = Math.max(ORA, ...perG);
  v.innerHTML = `<h1 id="t-riepilogo"><em>Riepilogo</em></h1>
  <div class="filtri"><button type="button" data-per="settimana" aria-pressed="${perR === "settimana"}">Questa settimana</button><button type="button" data-per="mese" aria-pressed="${perR === "mese"}">Questo mese</button></div>
  <div class="kpi"><div class="lime"><b>${durata(tot.ore)}</b><small>Ore di lavoro</small></div><div><b>${durata(tot.guida)}</b><small>Guida</small></div><div><b>${tot.km.toLocaleString("it-IT")}</b><small>Km</small></div><div><b>${tot.fatte}/${tot.tappe}</b><small>Tappe fatte</small></div><div><b>${Math.round(litri).toLocaleString("it-IT")} L</b><small>Carburante</small></div><div><b>${euro(spese)}</b><small>Carburante e spese</small></div></div>
  <div class="carta"><h3>Guida negli ultimi 7 giorni${capo() ? " · squadra" : ""}</h3><div class="colonne">${perG.map((s, i) => `<div><i style="height:${((s / max) * 100).toFixed(1)}%" data-v="${s ? durata(s).replace(" min", "′") : ""}"></i>${e(new Date(giorni[i] + "T12:00").toLocaleDateString("it-IT", { weekday: "narrow" }))}</div>`).join("")}</div></div>
  ${capo() ? `<div class="carta"><h3>Per persona</h3><div style="overflow-x:auto"><table class="tab-dati"><thead><tr><th>Chi</th><th>Turni</th><th>Ore</th><th>Lavoro</th><th>Guida</th><th>Notte</th><th>Straord.</th><th>Media 4 mesi</th><th>Km</th><th>Tappe</th></tr></thead><tbody>${righe.map((r) => `<tr><td><b>${e(r.p.nome)}</b></td><td class="n">${r.turni}</td><td class="n">${durata(r.ore)}</td><td class="n">${durata(r.lavoro)}</td><td class="n">${durata(r.guida)}</td><td class="n">${r.notte ? durata(r.notte) : "—"}</td><td class="n">${r.straord ? durata(r.straord) : "—"}</td><td class="n ${r.media > ORARIO.media ? "rosso" : ""}">${r.media ? durata(r.media) : "—"}${r.massimo > ORARIO.settimana ? " ⚠" : ""}</td><td class="n">${r.km.toLocaleString("it-IT")}</td><td class="n">${r.fatte}/${r.tappe}</td></tr>`).join("")}</tbody></table></div><p class="piccolo">Lavoro = guida + altro lavoro. Straordinari oltre ${tariffe().orarioSettimanale || 39} ore a settimana (si cambia in Tariffe e ditta). D.Lgs. 234/2007: al massimo 60 ore in una settimana e 48 di media su 4 mesi (⚠ = una settimana oltre 60 ore).</p></div>` : righe.map((r) => `<div class="carta"><h3>Il tuo orario di lavoro</h3><div class="contatori"><div><b>${durata(r.lavoro)}</b><small>Lavoro</small></div><div><b>${r.straord ? durata(r.straord) : "—"}</b><small>Straordinari</small></div><div><b>${r.media ? durata(r.media) : "—"}</b><small>Media settimana</small></div></div><p class="piccolo">Lavoro = guida + altro lavoro. Al massimo 60 ore in una settimana e 48 di media su 4 mesi (D.Lgs. 234/2007).</p></div>`).join("")}
  ${capo() ? (() => { const n = numeriPrev(gDa); return n.fatti ? `<div class="carta"><h3>Preventivi ${perR === "settimana" ? "della settimana" : "del mese"}</h3><div class="contatori"><div><b>${n.fatti}</b><small>Fatti</small></div><div><b>${n.accettati}${n.tasso !== null ? ` · ${n.tasso}%` : ""}</b><small>Accettati</small></div><div><b>${euro(Math.round(n.valore * 100))}</b><small>Valore accettato</small></div></div>${n.margine !== null ? `<p class="piccolo">Margine medio dei preventivi accettati: ${n.margine.toFixed(1).replace(".", ",")}%.</p>` : ""}<a class="b piccolo" href="#preventivi">${ic("documento", 18)} Preventivi</a></div>` : ""; })() : ""}
  <a class="b largo" href="#turni">${ic("lista", 20)} ${capo() ? "Turni della squadra" : "I miei turni"}</a>`;
  v.onclick = (x) => { const b = x.target.closest("[data-per]"); if (b) { perR = b.dataset.per; vistaRiepilogo(); } };
}

/* ================= ESPORTA ================= */
export function vistaEsporta() {
  $("#v-esporta").innerHTML = `<h1 id="t-esporta"><em>Esporta</em></h1><p class="sotto">File CSV che si aprono con Excel, Numbers o Google Fogli. ${capo() ? "Contengono i dati di tutta la squadra." : "Contengono i tuoi dati."}</p>
  <div class="menu">${[[`presenze:${oggiG().slice(0, 7)}`, "calendario", "Foglio presenze di questo mese", "Giorno per giorno: ore di lavoro, notturne, assenze e straordinari per settimana"], [`presenze:${spostaG(oggiG().slice(0, 7) + "-01", -1).slice(0, 7)}`, "calendario", "Foglio presenze del mese scorso", "Per le buste paga"], ...(capo() ? [["preventivi", "documento", "Preventivi", "Numero, cliente, percorso, stato, importi e margine"]] : []), ["turni", "orologio", "Turni e ore", "Inizio, fine, guida, pause, km: anche per le buste paga e Dama Work"], ["giri", "rotta", "Giri e consegne", "Tappe con esito, ora, chi ha firmato, incassi"], ["rifornimenti", "pompa", "Rifornimenti", "Litri, importi, km, pieni"], ["spese", "scontrino", "Spese", "Pedaggi, parcheggi, lavaggi, traghetti"], ["temperature", "termometro", "Temperature", "Registro della catena del freddo"], ["clienti", "clienti", "Clienti e fornitori", "L’anagrafica completa"]].map(([k, i, t, s]) => `<button class="menu-voce" type="button" data-csv="${k}"><span class="ic">${ic(i)}</span><span>${t}<small>${s}</small></span><span class="freccia">${ic("scarica", 20)}</span></button>`).join("")}</div>
  <div class="carta" style="margin-top:14px"><h3>Copia di tutti i dati</h3><p class="piccolo">Un file con tutto quello che vedi in DesiLog. I dati sono già al sicuro nel cloud di Dama Group con una copia ogni giorno: questa è in più, per te.</p><button class="b" type="button" data-json>${ic("scarica", 20)} Scarica la copia</button></div>`;
}
function scarica(nome, testo, tipo) { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([testo], { type: tipo })); a.download = nome; document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500); }
const q = (s) => `"${String(s ?? "").replace(/"/g, '""')}"`, num = (n, dec = 2) => (n === null || n === undefined || n === "" ? "" : String(Math.round(n * 10 ** dec) / 10 ** dec).replace(".", ","));
const ore = (ms) => num(ms / ORA, 2), dt = (t) => (t ? `${gData(t)} ${oraHM(t)}` : "");
function csv(k) {
  let testa = [], righe = [];
  if (k === "turni") { testa = ["Persona", "Data", "Inizio", "Fine", "Ore turno", "Ore guida", "Ore altro lavoro", "Ore pausa", "Ore disponibilità", "Mezzo", "Km inizio", "Km fine", "Km", "Inserito a mano", "Note"]; righe = lista("turno").sort((a, b) => a.dati.inizio - b.dati.inizio).map((x) => { const d = x.dati, c = conta(d.eventi, d.fine); return [nomeDi(x.autore), gData(d.inizio), oraHM(d.inizio), d.fine ? oraHM(d.fine) : "", ore((d.fine || Date.now()) - d.inizio), ore(c.guida), ore(c.lavoro), ore(c.pausa), ore(c.disponibile), mezzoNome(d.mezzo), d.kmInizio || "", d.kmFine || "", d.kmFine && d.kmInizio ? d.kmFine - d.kmInizio : "", d.manuale ? "sì" : "", d.note]; }); }
  if (k === "giri") { testa = ["Data", "Giro", "Autista", "Mezzo", "N.", "Tipo", "Cliente", "Indirizzo", "Colli", "Pallet", "Kg", "Merce", "DDT", "Da incassare", "Esito", "Ora esito", "Motivo", "Firmato da", "Incassato", "°C", "Note esito"]; for (const g of lista("giro").sort((a, b) => a.dati.data.localeCompare(b.dati.data))) { const es = esitiDi(g.id); g.dati.tappe.forEach((t, i) => { const c = datiDi(t.cliente), x = es.get(t.id)?.dati; righe.push([g.dati.data, g.dati.nome, nomeDi(g.dati.autista), mezzoNome(g.dati.mezzo), i + 1, t.tipo, c?.nome || "", c ? [c.indirizzo, c.cap, c.citta].filter(Boolean).join(" ") : "", t.colli || "", t.pallet || "", t.kg || "", t.merce, t.ddt, t.incasso ? num(t.incasso / 100) : "", x ? (x.stato === "fatto" ? "Fatto" : "Problema") : "", x ? dt(x.ora) : "", x?.motivo || "", x?.nome || "", x?.incassato ? num(x.incassato / 100) : "", x?.gradi ?? "", x?.note || ""]); }); } }
  if (k === "rifornimenti") { testa = ["Data", "Persona", "Mezzo", "Tipo", "Litri", "Importo", "Km", "Pieno", "Dove", "Pagamento"]; righe = lista("rifornimento").sort((a, b) => a.dati.data.localeCompare(b.dati.data)).map((x) => [x.dati.data, nomeDi(x.autore), mezzoNome(x.dati.mezzo), CARBURANTI[x.dati.tipo], num(x.dati.litri), num(x.dati.importo / 100), x.dati.km || "", x.dati.pieno ? "sì" : "", x.dati.luogo, PAGAMENTI[x.dati.pagamento]]); }
  if (k === "spese") { testa = ["Data", "Persona", "Tipo", "Importo", "Pagamento", "Mezzo", "Nota"]; righe = lista("spesa").sort((a, b) => a.dati.data.localeCompare(b.dati.data)).map((x) => [x.dati.data, nomeDi(x.autore), SPESE[x.dati.tipo], num(x.dati.importo / 100), PAGAMENTI[x.dati.pagamento], mezzoNome(x.dati.mezzo), x.dati.nota]); }
  if (k === "temperature") { testa = ["Data e ora", "Mezzo", "°C", "Minima", "Massima", "Fuori limite", "Persona", "Nota"]; righe = lista("temperatura").sort((a, b) => a.dati.ora - b.dati.ora).map((x) => { const m = datiDi(x.dati.mezzo); return [dt(x.dati.ora), mezzoNome(x.dati.mezzo), num(x.dati.gradi, 1), m ? num(m.tmin, 1) : "", m ? num(m.tmax, 1) : "", fuori(x) ? "SÌ" : "", nomeDi(x.autore), x.dati.nota]; }); }
  if (k.startsWith("presenze:")) {
    const mese = k.slice(9), nGiorni = new Date(+mese.slice(0, 4), +mese.slice(5, 7), 0).getDate(), contratto = (tariffe().orarioSettimanale || 39) * ORA;
    testa = ["Persona", "Data", "Giorno", "Inizio", "Fine", "Ore turno", "Ore lavoro", "Ore guida", "Ore altro lavoro", "Ore pausa", "Ore disponibilità", "Ore notturne", "Km", "Assenza o piano", "Lavoro della settimana", "Straordinari della settimana"];
    for (const p of capo() ? persone() : persone().filter((x) => x.id === st.io.id)) {
      const tt = turniDi(p.id).map((x) => x.dati);
      for (let i = 1; i <= nGiorni; i++) {
        const g = `${mese}-${String(i).padStart(2, "0")}`, a = new Date(g + "T00:00").getTime(), b = new Date(spostaG(g, 1) + "T00:00").getTime(), del = tt.filter((t) => t.inizio >= a && t.inizio < b);
        const c = del.reduce((s2, t) => { const x = conta(t.eventi, t.fine), o = orario(t.eventi, t.fine); return { turno: s2.turno + ((t.fine || Date.now()) - t.inizio), lavoro: s2.lavoro + o.lavoro, guida: s2.guida + x.guida, altro: s2.altro + x.lavoro, pausa: s2.pausa + x.pausa, disp: s2.disp + x.disponibile, notte: s2.notte + o.notte, km: s2.km + (t.kmFine && t.kmInizio ? t.kmFine - t.kmInizio : 0) }; }, { turno: 0, lavoro: 0, guida: 0, altro: 0, pausa: 0, disp: 0, notte: 0, km: 0 });
        const pian = lista("piano").filter((x) => x.dati.persona === p.id && x.dati.data === g).map((x) => etichettaPiano(x.dati)).join(", ");
        const dom = new Date(g + "T12:00").getDay() === 0 || i === nGiorni, w = inizioSettimana(a), lw = dom ? lavoroTra(tt, w, Math.min(b, inizioSettimana(w + 8 * 24 * ORA))) : 0;
        righe.push([p.nome, g, new Date(g + "T12:00").toLocaleDateString("it-IT", { weekday: "long" }), del.length ? oraHM(Math.min(...del.map((t) => t.inizio))) : "", del.length && del.every((t) => t.fine) ? oraHM(Math.max(...del.map((t) => t.fine))) : "", del.length ? ore(c.turno) : "", del.length ? ore(c.lavoro) : "", del.length ? ore(c.guida) : "", del.length ? ore(c.altro) : "", del.length ? ore(c.pausa) : "", del.length ? ore(c.disp) : "", c.notte ? ore(c.notte) : "", c.km || "", pian, dom ? ore(lw) : "", dom ? ore(Math.max(0, lw - contratto)) : ""]);
      }
    }
  }
  if (k === "preventivi") { testa = ["Numero", "Data", "Cliente", "P. IVA", "Percorso", "Km", "Data viaggio", "Stato", "Imponibile", "Totale", "Costo stimato", "Margine %", "Valido fino al"]; righe = prevs().slice().reverse().map((x) => { const d = x.dati; return [d.numero, d.data, d.clienteNome, d.piva, (d.tappe || []).map((t) => t.nome).join(" → "), d.km ? num(d.km, 1) : "", d.viaggio, statoPrev(d, oggiG()), num(d.imponibile), num(d.totale), num(d.costo), d.imponibile ? num(((d.imponibile - d.costo) / d.imponibile) * 100, 1) : "", scadenzaPrev(d)]; }); }
  if (k === "clienti") { testa = ["Nome", "Tipo", "Indirizzo", "CAP", "Città", "Provincia", "Telefono", "Email", "Referente", "Orari", "P. IVA", "Note"]; righe = lista("cliente").sort((a, b) => a.dati.nome.localeCompare(b.dati.nome)).map((x) => { const c = x.dati; return [c.nome, c.tipo, c.indirizzo, c.cap, c.citta, c.provincia, c.telefono, c.email, c.referente, c.orari, c.piva, c.note]; }); }
  const testo = [testa.map(q).join(";"), ...righe.map((r) => r.map((x) => (typeof x === "number" ? String(x) : /^-?\d+(,\d+)?$/.test(String(x)) ? x : q(x))).join(";"))].join("\r\n");
  scarica(`desilog-${k.replace(":", "-")}-${oggiG()}.csv`, "\ufeff" + testo, "text/csv;charset=utf-8"); brindisi(`${righe.length} righe esportate`);
}

/* ================= tocchi ================= */
document.addEventListener("click", (x) => {
  const t = (s) => x.target.closest(s); let b;
  if ((b = t("[data-rif]"))) foglioRif(b.dataset.rif);
  else if ((b = t("[data-spesa]"))) foglioSpesa(b.dataset.spesa);
  else if ((b = t("[data-temp]"))) foglioTemp(b.dataset.temp);
  else if ((b = t("[data-contr]"))) foglioContr(b.dataset.contr);
  else if (t("[data-nuovo-contr]")) foglioContr(null);
  else if ((b = t("[data-prob]"))) foglioProb(b.dataset.prob);
  else if (t("[data-nuovo-prob]")) foglioProb(null);
  else if ((b = t("[data-bach]"))) foglioBach(b.dataset.bach);
  else if (t("[data-nuovo-bach]")) foglioBach(null);
  else if ((b = t("[data-piano]"))) foglioPiano(b.dataset.piano);
  else if ((b = t("[data-nuovo-piano]"))) foglioPiano(null, b.dataset.nuovoPiano);
  else if ((b = t("[data-rich]"))) foglioRich(b.dataset.rich);
  else if (t("[data-nuova-rich]")) foglioRich(null);
  else if ((b = t("[data-csv]"))) csv(b.dataset.csv);
  else if (t("[data-json]")) scarica(`desilog-copia-${oggiG()}.json`, JSON.stringify({ app: "DesiLog", proprietario: "Dama Group", creato: new Date().toISOString(), dati: ["cliente", "mezzo", "giro", "esito", "turno", "piano", "richiesta", "rifornimento", "spesa", "controllo", "problema", "temperatura", "bacheca", "preventivo", "tariffe"].flatMap((k) => lista(k)) }, null, 1), "application/json");
});
export { foglioTemp, foglioContr, foglioProb, foglioBach, foglioPiano, foglioRich };
