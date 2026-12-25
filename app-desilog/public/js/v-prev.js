/* DesiLog · PREVENTIVI di trasporto. Solo chi gestisce. I dati da internet li chiede il server: indirizzi e km da
   OpenStreetMap, prezzo del gasolio dal MIMIT, meteo da MET Norway, partite IVA dal VIES. Il conto lo fa calcolo.js
   con le tariffe della ditta (pagina «Tariffe e ditta»). Senza rete si lavora lo stesso: km stimati o scritti a mano. */
import { $, e, capo, ic, api, lista, doc, metti, togli, oggiG, dataBella, dataCorta, kmF, brindisi, vai, apriFoglio, chiudiFoglio, campo, sel, inp, area, opz, mezziOpz, datiDi, indirizzoDi, leggiNum, numIn, rnd } from "./base.js";
import { STATI_PREV, MODI_PREZZO, CLASSI, RITORNI, EXTRA, IVA, TIPI_MEZZO, FREDDO, FREDDO_DI } from "./voci.js";
import { calcola, tariffeDi, prossimoNumero, statoPrev, scadenzaPrev, consumoReale, clausola, fmt, r2, CONSUMI, CLASSE, giornoSpeciale } from "./calcolo.js";

export const ID_TARIFFE = "tariffe-ditta";
export const tariffe = () => tariffeDi(doc(ID_TARIFFE)?.dati);
export const prevs = () => lista("preventivo").sort((a, b) => (b.dati.numero || "").localeCompare(a.dati.numero || "") || b.agg - a.agg);
const euroE = (x) => (+x || 0).toLocaleString("it-IT", { style: "currency", currency: "EUR" });
const STATO_ET = { bozza: ["", "Bozza"], inviato: ["blu", "Inviato"], accettato: ["ok", "Accettato"], rifiutato: ["no", "Rifiutato"], scaduto: ["forse", "Scaduto"] };
const luogoBreve = (s) => { const p = String(s || "").split(",").map((x) => x.trim()).filter(Boolean); return p[p.length - 1] || "?"; };
const tratta = (d) => { const t = d.tappe || []; return t.length >= 2 ? `${luogoBreve(t[0].nome)} → ${luogoBreve(t[t.length - 1].nome)}${t.length > 2 ? ` (+${t.length - 2})` : ""}` : "Percorso da fare"; };
const oreTesto = (h) => { const m = Math.round(h * 60); return m >= 60 ? `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, "0")}` : `${m} min`; };
const meteoTesto = (m) => [m.cielo, m.min !== null && m.max !== null ? `${m.min}…${m.max} °C` : "", ...(m.avvisi || [])].filter(Boolean).join(" · ");
const avvisiHtml = (l) => (l.length ? `<div class="avvisi-prev">${l.map(([t, x]) => `<p class="nota ${t === "male" ? "male" : t === "attenzione" ? "attenzione" : "lime"}">${ic(t === "info" ? "spunta" : "avviso", 18)} ${e(x)}</p>`).join("")}</div>` : "");
const clientiOpz = () => lista("cliente").filter((c) => c.dati.tipo !== "fornitore").sort((a, b) => a.dati.nome.localeCompare(b.dati.nome));
const pos = (t) => t && Number.isFinite(t.lat) && Number.isFinite(t.lon) && t.lat !== null && t.lon !== null;
const CREDITI = "Dati da internet: indirizzi e km © OpenStreetMap (ODbL), gasolio MIMIT – Osservaprezzi carburanti (IODL 2.0), meteo MET Norway (CC BY 4.0), partite IVA VIES della Commissione europea. Pedaggi e tempi sono stime.";

/* ================= elenco ================= */
let filtroP = "tutti";
export function vistaPreventivi(q) {
  const v = $("#v-preventivi");
  if (!capo()) { v.innerHTML = `<h1 id="t-preventivi"><em>Preventivi</em></h1><div class="vuoto">${ic("documento", 34)}I preventivi li prepara chi gestisce.</div>`; return; }
  const oggi = oggiG(), l = prevs().map((p) => ({ p, s: statoPrev(p.dati, oggi) })), quanti = (s) => l.filter((x) => x.s === s).length;
  const decisi = quanti("accettato") + quanti("rifiutato") + quanti("scaduto"), mese = oggi.slice(0, 7);
  const valore = l.filter((x) => x.s === "accettato" && (x.p.dati.data || "").startsWith(mese)).reduce((s, x) => s + (x.p.dati.imponibile || 0), 0);
  const vis = filtroP === "tutti" ? l : l.filter((x) => x.s === filtroP);
  v.innerHTML = `<h1 id="t-preventivi"><em>Preventivi</em></h1>
  <div class="kpi"><div class="lime"><b>${decisi ? Math.round((quanti("accettato") / decisi) * 100) + "%" : "—"}</b><small>Accettati</small></div><div><b>${euroE(valore)}</b><small>Accettati nel mese</small></div><div><b>${quanti("inviato")}</b><small>In attesa</small></div><div><b>${quanti("bozza")}</b><small>Bozze</small></div></div>
  <div class="filtri">${[["tutti", "Tutti"], ["bozza", "Bozze"], ["inviato", "Inviati"], ["accettato", "Accettati"], ["rifiutato", "Rifiutati"], ["scaduto", "Scaduti"]].map(([k, n]) => `<button type="button" data-filtro-p="${k}" aria-pressed="${filtroP === k}">${n}</button>`).join("")}</div>
  ${vis.length ? `<div class="elenco">${vis.map(({ p, s }) => `<a class="voce" href="#preventivo?id=${e(p.id)}"><span class="ic">${ic("documento")}</span><span class="tx"><b>${e(p.dati.clienteNome)}</b><small class="uno">${e(p.dati.numero)} · ${e(tratta(p.dati))}</small><small>${e(dataCorta(p.dati.data))}${p.dati.km ? " · " + kmF(p.dati.km) : ""}</small></span><span class="dx">${euroE(p.dati.imponibile)}<small><span class="etichetta ${STATO_ET[s][0]}">${STATO_ET[s][1]}</span></small></span></a>`).join("")}</div>` : `<div class="vuoto">${ic("documento", 34)}${l.length ? "Nessun preventivo qui." : "Ancora nessun preventivo: tocca + per farne uno."}</div>`}
  <div class="riga" style="margin-top:12px"><a class="b" href="#tariffe">${ic("ingranaggio", 20)} Tariffe e ditta</a></div>
  <p class="piccolo crediti">${CREDITI}</p>`;
  v.onclick = (x) => { const b = x.target.closest("[data-filtro-p]"); if (b) { filtroP = b.dataset.filtroP; vistaPreventivi(); } };
  if (q?.get("nuovo")) { history.replaceState(null, "", "#preventivi"); foglioPrev(null); }
}

/* ================= un preventivo ================= */
function mappaSvg(d) {
  const tp = (d.tappe || []).filter(pos), linea = d.percorso?.linea?.length >= 2 ? d.percorso.linea : tp.map((t) => [t.lat, t.lon]);
  if (linea.length < 2) return "";
  const tutti = [...linea, ...tp.map((t) => [t.lat, t.lon])], la0 = Math.min(...tutti.map((x) => x[0])), la1 = Math.max(...tutti.map((x) => x[0])), lo0 = Math.min(...tutti.map((x) => x[1])), lo1 = Math.max(...tutti.map((x) => x[1]));
  const k = Math.cos((((la0 + la1) / 2) * Math.PI) / 180), W = 340, H = 200, m = 20, w = Math.max(1e-4, (lo1 - lo0) * k), h = Math.max(1e-4, la1 - la0), sc = Math.min((W - 2 * m) / w, (H - 2 * m) / h);
  const X = (lo) => m + (lo - lo0) * k * sc + (W - 2 * m - w * sc) / 2, Y = (la) => H - m - (la - la0) * sc - (H - 2 * m - h * sc) / 2;
  return `<div class="carta mappa-prev"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Disegno del percorso"><polyline class="strada-ombra" points="${linea.map((x) => `${X(x[1]).toFixed(1)},${Y(x[0]).toFixed(1)}`).join(" ")}"/><polyline class="strada" points="${linea.map((x) => `${X(x[1]).toFixed(1)},${Y(x[0]).toFixed(1)}`).join(" ")}"/>${tp.map((t, i) => `<g class="tappa-m ${i === 0 ? "prima" : ""}"><circle cx="${X(t.lon).toFixed(1)}" cy="${Y(t.lat).toFixed(1)}" r="10"/><text x="${X(t.lon).toFixed(1)}" y="${Y(t.lat).toFixed(1)}" dy="4">${i + 1}</text></g>`).join("")}</svg><small>${d.percorso?.fonte === "osrm" ? "© OpenStreetMap · OSRM" : "Linee dritte tra le tappe"}</small></div>`;
}
function righePrezzo(c) {
  const r = [[c.comeBase, c.base]];
  for (const x of c.righeExtra) r.push(x.perc ? [`${EXTRA[x.tipo]?.[0] || "Supplemento"} +${fmt(x.perc, 0)}%`, (c.base * x.perc) / 100] : [`${EXTRA[x.tipo]?.[0] || "Extra"}${x.testo ? " · " + x.testo : ""}${x.qta ? ` · ${fmt(x.qta, x.qta % 1 ? 1 : 0)} × ${fmt(x.prezzo)} €` : ""}`, x.importo]);
  if (c.sconto) r.push([`Sconto ${fmt(c.sconto, 1)}%`, -((c.base * (1 + c.perc / 100) + c.fissi) * c.sconto) / 100]);
  if (c.alMinimo) r.push(["Portato al prezzo minimo", null]);
  return r;
}
export function vistaPreventivo(q) {
  const v = $("#v-preventivo"), r = doc(q?.get("id"));
  if (!r || r.tipo !== "preventivo" || !capo()) { v.innerHTML = `<h1 id="t-preventivo"><em>Preventivo</em></h1><div class="vuoto">${ic("documento", 34)}Preventivo non trovato.</div><a class="b" href="#preventivi">Torna ai preventivi</a>`; return; }
  const d = r.dati, s = statoPrev(d, oggiG()), m = d.mezzo ? datiDi(d.mezzo) : null, c = calcola(d, tariffe(), m), P = d.percorso || {};
  v.innerHTML = `<a class="b piccolo fantasma" href="#preventivi">${ic("sx", 18)} Preventivi</a>
  <h1 id="t-preventivo" style="margin-top:8px">${e(d.clienteNome)}</h1>
  <p class="sotto">${e(d.numero)} · ${e(dataBella(d.data))} · valido fino al ${e(dataCorta(scadenzaPrev(d)))} <span class="etichetta ${STATO_ET[s][0]}">${STATO_ET[s][1]}</span></p>
  <div class="carta lime totale-prev"><div class="riga fra"><span>Totale${c.aliquota ? " IVA inclusa" : ""}</span><b>${euroE(c.totale)}</b></div>
    <div class="riga fra piccolo"><span>Imponibile ${euroE(c.imponibile)}${c.aliquota ? ` · IVA ${euroE(c.iva)}` : ` · ${e(IVA[d.iva] || "")}`}</span><span>${c.km ? fmt(c.euroKm) + " €/km" : ""}</span></div>
    <div class="riga fra piccolo"><span>Costo stimato ${euroE(c.costo)}</span><span${c.guadagno < 0 ? ' style="color:var(--rosso)"' : ""}>Margine ${euroE(c.guadagno)} · ${fmt(c.marginePerc, 1)}%</span></div></div>
  ${mappaSvg(d)}
  <div class="carta"><h3>Percorso</h3><ol class="tappe-prev">${(d.tappe || []).map((t) => `<li>${e(t.nome)}</li>`).join("")}</ol>
    <p class="piccolo">${c.kmAndata ? `${kmF(c.kmAndata)} · guida circa ${oreTesto(c.oreGuida)} con un ${e((TIPI_MEZZO[c.tipo] || "mezzo").toLowerCase())}${P.kmPedaggio ? ` · ${kmF(P.kmPedaggio)} a pagamento` : ""}${P.strade?.length ? ` (${e(P.strade.join(", "))})` : ""}` : "Percorso da calcolare"}${d.ritorno !== "no" ? ` · ${e(RITORNI[d.ritorno])}${d.ritorno === "vuoto" ? ` (${d.percRitorno}% a carico del cliente)` : ""}` : ""}</p>
    ${d.viaggio ? `<p>${ic("calendario", 18)} ${e(dataBella(d.viaggio))}${d.partenza ? " alle " + e(d.partenza) : ""}</p>` : ""}${d.meteo ? `<p>${ic("nuvola", 18)} ${e(meteoTesto(d.meteo))}</p>` : ""}
    ${d.merce && (d.merce.pallet || d.merce.kg || d.merce.colli || d.merce.descrizione) ? `<p>${ic("pacco", 18)} ${e([d.merce.descrizione, d.merce.colli ? d.merce.colli + " colli" : "", d.merce.pallet ? d.merce.pallet + " pallet" : "", d.merce.kg ? fmt(d.merce.kg, 0) + " kg" : "", d.merce.m3 ? fmt(d.merce.m3, 1) + " m³" : "", d.merce.frigo ? `frigo${d.merce.gradi !== null && d.merce.gradi !== undefined ? " a " + fmt(d.merce.gradi, 1) + " °C" : ""}` : ""].filter(Boolean).join(" · "))}</p>` : ""}</div>
  ${avvisiHtml(c.avvisi)}
  <div class="carta"><h3>Prezzo al cliente</h3><table class="tab-dati conti">${righePrezzo(c).map(([t, x]) => `<tr><td>${e(t)}</td><td class="n">${x === null ? "" : euroE(x)}</td></tr>`).join("")}<tr class="tot"><td>Imponibile</td><td class="n">${euroE(c.imponibile)}</td></tr>${c.aliquota ? `<tr><td>IVA ${c.aliquota}%</td><td class="n">${euroE(c.iva)}</td></tr><tr class="tot"><td>Totale</td><td class="n">${euroE(c.totale)}</td></tr>` : ""}</table></div>
  <details class="carta"><summary><b>Costi della ditta</b> · ${euroE(c.costo)}</summary><table class="tab-dati conti">${c.voci.map(([n, x, s2]) => `<tr><td>${e(n)}<small>${e(s2)}</small></td><td class="n">${euroE(x)}</td></tr>`).join("")}<tr class="tot"><td>Totale costi</td><td class="n">${euroE(c.costo)}</td></tr></table><p class="piccolo">Gasolio a ${fmt(c.prezzoL, 3)} €/L${d.gasolioFonte ? " · " + e(d.gasolioFonte) : ""}.</p></details>
  ${d.clausola ? `<div class="carta"><h3>Clausola carburante</h3><p class="piccolo">${e(clausola(d, c, d.soglia))}</p></div>` : ""}
  ${d.note ? `<div class="carta"><h3>Note</h3><p>${e(d.note)}</p></div>` : ""}
  <div class="azioni-prev">
    <button class="b primo" type="button" data-p-modifica>${ic("matita", 20)} Modifica</button>
    <a class="b" href="#stampa?id=${e(r.id)}">${ic("stampa", 20)} Stampa o PDF</a>
    <button class="b" type="button" data-p-wa>${ic("telefono", 20)} WhatsApp</button>
    <button class="b" type="button" data-p-mail>${ic("megafono", 20)} Email</button>
    ${navigator.share ? `<button class="b" type="button" data-p-condividi>${ic("condividi", 20)} Condividi</button>` : ""}
    ${s === "bozza" ? `<button class="b sole" type="button" data-p-stato="inviato">${ic("spunta", 20)} Segna come inviato</button>` : ""}
    ${s === "inviato" || s === "scaduto" ? `<button class="b sole" type="button" data-p-stato="accettato">${ic("spunta", 20)} Accettato</button><button class="b" type="button" data-p-stato="rifiutato">${ic("x", 20)} Rifiutato</button>` : ""}
    ${s === "accettato" ? (d.giro && doc(d.giro) ? `<a class="b sole" href="#giro?id=${e(d.giro)}">${ic("rotta", 20)} Apri il giro</a>` : `<button class="b sole" type="button" data-p-giro>${ic("rotta", 20)} Crea il giro</button>`) : ""}
    <button class="b" type="button" data-p-duplica>${ic("copia", 20)} Duplica</button>
    <button class="b rosso" type="button" data-p-elimina aria-label="Elimina il preventivo">${ic("cestino", 20)}</button>
  </div>
  <p class="piccolo crediti">${CREDITI}</p>`;
  v.onclick = (x) => {
    const t = (k) => x.target.closest(k);
    if (t("[data-p-modifica]")) foglioPrev(r.id);
    else if (t("[data-p-stato]")) { const st2 = t("[data-p-stato]").dataset.pStato; metti("preventivo", { ...d, stato: st2, ...(st2 === "inviato" ? { inviato: Date.now() } : { deciso: Date.now() }) }, r.id); brindisi(STATI_PREV[st2]); vistaPreventivo(q); }
    else if (t("[data-p-wa]")) { condividi(r, "wa"); }
    else if (t("[data-p-mail]")) { condividi(r, "mail"); }
    else if (t("[data-p-condividi]")) { condividi(r, "share"); }
    else if (t("[data-p-duplica]")) { const n = { ...structuredClone(d), numero: prossimoNumero(prevs().map((p) => p.dati.numero), new Date().getFullYear()), stato: "bozza", data: oggiG(), giro: "", inviato: 0, deciso: 0 }; const nuovo = metti("preventivo", n); brindisi("Copia creata: " + n.numero); vai("#preventivo?id=" + nuovo.id); }
    else if (t("[data-p-giro]")) creaGiro(r);
    else if (t("[data-p-elimina]") && confirm(`Eliminare il preventivo ${d.numero}?`)) { togli(r.id); brindisi("Preventivo eliminato"); vai("#preventivi"); }
  };
}
function testoPrev(d) {
  const c = calcola(d, tariffe(), d.mezzo ? datiDi(d.mezzo) : null), t = tariffe();
  return [`Preventivo ${d.numero}${t.ditta.nome ? " · " + t.ditta.nome : ""}`, `Per: ${d.clienteNome}`, `Percorso: ${(d.tappe || []).map((x) => luogoBreve(x.nome)).join(" → ")}${d.ritorno !== "no" ? " e ritorno" : ""}${c.kmAndata ? ` (${fmt(c.kmAndata, 0)} km)` : ""}`, d.viaggio ? `Data: ${dataBella(d.viaggio)}` : "", d.merce?.pallet || d.merce?.kg ? `Merce: ${[d.merce.descrizione, d.merce.pallet ? d.merce.pallet + " pallet" : "", d.merce.kg ? fmt(d.merce.kg, 0) + " kg" : ""].filter(Boolean).join(", ")}` : "", `Prezzo: ${euroE(c.imponibile)} + ${c.aliquota ? "IVA " + c.aliquota + "% = " + euroE(c.totale) : IVA[d.iva] || ""}`, `Valido fino al ${dataCorta(scadenzaPrev(d))}.`].filter(Boolean).join("\n");
}
async function condividi(r, come) {
  const d = r.dati, testo = testoPrev(d);
  if (come === "wa") { let tel = String(d.telefono || "").replace(/\D/g, ""); if (tel.startsWith("00")) tel = tel.slice(2); else if ((tel.startsWith("3") && tel.length <= 10) || tel.startsWith("0")) tel = "39" + tel; open(`https://wa.me/${tel}?text=${encodeURIComponent(testo)}`, "_blank", "noopener"); }
  else if (come === "mail") location.href = `mailto:${encodeURIComponent(d.email || "")}?subject=${encodeURIComponent("Preventivo " + d.numero)}&body=${encodeURIComponent(testo)}`;
  else try { await navigator.share({ title: "Preventivo " + d.numero, text: testo }); } catch { return; }
  if (d.stato === "bozza" && confirm("Segno il preventivo come inviato?")) { metti("preventivo", { ...d, stato: "inviato", inviato: Date.now() }, r.id); vistaPreventivo(new URLSearchParams("id=" + r.id)); }
}
function creaGiro(r) {
  const d = r.dati, tappe = (d.tappe || []).map((t, i) => ({ id: rnd(8), cliente: t.cliente || (i === (d.tappe.length - 1) ? d.cliente : "") || "", tipo: i === 0 ? "ritiro" : "consegna", dalle: "", alle: "", colli: i ? d.merce?.colli || 0 : 0, pallet: i ? d.merce?.pallet || 0 : 0, kg: i ? d.merce?.kg || 0 : 0, merce: d.merce?.descrizione || "", ddt: "", incasso: 0, note: t.nome }));
  const g = metti("giro", { nome: `${d.numero} · ${d.clienteNome}`.slice(0, 60), data: d.viaggio || oggiG(), autista: "", mezzo: d.mezzo || "", partenza: d.partenza || "", note: `Dal preventivo ${d.numero}`, tappe });
  metti("preventivo", { ...d, giro: g.id }, r.id); brindisi("Giro creato: scegli l’autista"); vai("#giro?id=" + g.id);
}

/* ================= stampa ================= */
export function vistaStampa(q) {
  const v = $("#v-stampa"), r = doc(q?.get("id"));
  if (!r || r.tipo !== "preventivo" || !capo()) { v.innerHTML = `<div class="vuoto">Preventivo non trovato.</div>`; return; }
  const d = r.dati, t = tariffe(), c = calcola(d, t, d.mezzo ? datiDi(d.mezzo) : null), D = t.ditta, m = d.merce || {};
  v.innerHTML = `<div class="riga non-stampa" style="margin-bottom:12px"><a class="b piccolo fantasma" href="#preventivo?id=${e(r.id)}">${ic("sx", 18)} Indietro</a><button class="b primo" type="button" data-stampa>${ic("stampa", 20)} Stampa o salva PDF</button></div>
  <article class="foglio-stampa">
    <header><div><b class="ditta">${e(D.nome || "La tua ditta")}</b><span>${e([D.indirizzo, D.piva ? "P. IVA " + D.piva : "", D.telefono, D.email].filter(Boolean).join(" · "))}</span></div><div class="num"><b>Preventivo</b><span>${e(d.numero)}</span><span>${e(new Date(d.data + "T12:00").toLocaleDateString("it-IT"))}</span></div></header>
    <section class="cliente"><small>Spettabile</small><b>${e(d.clienteNome)}</b>${d.indirizzoCliente ? `<span>${e(d.indirizzoCliente)}</span>` : ""}${d.piva ? `<span>P. IVA ${e(d.piva)}</span>` : ""}${d.referente ? `<span>Alla c.a. di ${e(d.referente)}</span>` : ""}</section>
    <h2>Servizio di trasporto</h2>
    <table><tr><th>Percorso</th><td>${(d.tappe || []).map((x, i) => `${i + 1}. ${e(x.nome)}`).join("<br>")}${d.ritorno !== "no" ? `<br>${e(RITORNI[d.ritorno])}` : ""}</td></tr>
    ${c.kmAndata ? `<tr><th>Distanza</th><td>${fmt(c.kmAndata, 0)} km${c.kmRitorno && d.ritorno !== "no" ? ` + ritorno ${fmt(c.kmRitorno, 0)} km` : ""}</td></tr>` : ""}
    ${d.viaggio ? `<tr><th>Data</th><td>${e(dataBella(d.viaggio))}${d.partenza ? " · partenza alle " + e(d.partenza) : ""}</td></tr>` : ""}
    <tr><th>Mezzo</th><td>${e(TIPI_MEZZO[c.tipo] || "")}${m.frigo ? ` · temperatura controllata${m.freddo && FREDDO[m.freddo] ? " (" + FREDDO[m.freddo].nome.toLowerCase() + ")" : ""}${m.gradi !== null && m.gradi !== undefined ? " " + fmt(m.gradi, 1) + " °C" : ""}` : ""}</td></tr>
    ${m.descrizione || m.pallet || m.kg || m.colli ? `<tr><th>Merce</th><td>${e([m.descrizione, m.colli ? m.colli + " colli" : "", m.pallet ? m.pallet + " pallet" : "", m.kg ? fmt(m.kg, 0) + " kg" : "", m.m3 ? fmt(m.m3, 1) + " m³" : ""].filter(Boolean).join(" · "))}</td></tr>` : ""}</table>
    <h2>Prezzo</h2>
    <table class="importi">${righePrezzo(c).filter(([, x]) => x !== null).map(([tt, x]) => `<tr><td>${e(tt)}</td><td>${euroE(x)}</td></tr>`).join("")}<tr class="tot"><td>Imponibile</td><td>${euroE(c.imponibile)}</td></tr>${c.aliquota ? `<tr><td>IVA ${c.aliquota}%</td><td>${euroE(c.iva)}</td></tr><tr class="tot"><td>Totale</td><td>${euroE(c.totale)}</td></tr>` : `<tr><td colspan="2">${e(IVA[d.iva] || "")}</td></tr>`}</table>
    ${d.clausola ? `<p class="piccolo"><b>Clausola carburante.</b> ${e(clausola(d, c, d.soglia))}</p>` : ""}
    ${d.note ? `<p>${e(d.note)}</p>` : ""}
    <p class="piccolo"><b>Condizioni.</b> ${e(d.condizioni || t.condizioni)}</p>
    <p class="piccolo">Offerta valida fino al ${e(new Date(scadenzaPrev(d) + "T12:00").toLocaleDateString("it-IT"))}.${D.iban ? ` IBAN ${e(D.iban)}.` : ""}</p>
    <footer><div><small>${e(D.nome || "")}</small></div><div><small>Per accettazione (timbro e firma)</small><i></i></div></footer>
  </article>`;
  v.querySelector("[data-stampa]").onclick = () => print();
}

/* ================= il modulo del preventivo ================= */
let P = null, idP = null, cerca = {};
const mezzoDi = () => (P.mezzo ? datiDi(P.mezzo) : null);
function nuovoPrev() {
  const t = tariffe();
  return { numero: prossimoNumero(prevs().map((p) => p.dati.numero), new Date().getFullYear()), data: oggiG(), validita: t.validita, stato: "bozza", cliente: "", clienteNome: "", piva: "", indirizzoCliente: "", email: "", telefono: "", referente: "", tappe: [{ nome: t.ditta.indirizzo || "", lat: null, lon: null, cliente: "", provincia: "" }, { nome: "", lat: null, lon: null, cliente: "", provincia: "" }], ritorno: "no", percRitorno: 100, percorso: {}, viaggio: "", partenza: "", mezzo: "", tipoMezzo: "camion", classe: "3", consumo: null, gasolio: null, gasolioFonte: "", merce: { descrizione: "", colli: 0, pallet: 0, kg: 0, m3: null, frigo: false, gradi: null }, modo: "costi", perKm: null, perPallet: null, forfait: null, margine: null, sconto: null, minimo: null, extra: [], iva: t.iva, clausola: true, soglia: t.clausolaSoglia, meteo: null, note: "", condizioni: t.condizioni, giro: "" };
}
export function foglioPrev(id) {
  if (!capo()) return; const r = id ? doc(id) : null; idP = id; P = r ? structuredClone(r.dati) : nuovoPrev(); cerca = {};
  const t = tariffe(), m = mezzoDi();
  apriFoglio(id ? `Preventivo ${P.numero}` : "Nuovo preventivo", `<form id="f-prev" class="f-prev" novalidate>
    <h3 class="sez">${ic("clienti", 20)} Cliente</h3>
    ${campo("Dall’anagrafica", sel("cliente", [["", "Nuovo cliente o scrivi sotto"], ...clientiOpz().map((c) => [c.id, c.dati.nome])], P.cliente))}
    ${campo("Nome o ragione sociale", inp("clienteNome", P.clienteNome, 'maxlength="80" required autocomplete="off"'))}
    <div class="riga-campo">${campo("Partita IVA", inp("piva", P.piva, 'maxlength="20" autocomplete="off" placeholder="IT01234567890"'))}<button class="b" type="button" data-vies>${ic("cerca", 20)} Controlla</button></div>
    <div id="esito-vies" class="piccolo" aria-live="polite"></div>
    ${campo("Indirizzo del cliente", inp("indirizzoCliente", P.indirizzoCliente, 'maxlength="200"'))}
    <div class="due-c">${campo("Email", inp("email", P.email, 'type="email" maxlength="80"'))}${campo("Telefono", inp("telefono", P.telefono, 'type="tel" maxlength="30"'))}</div>
    ${campo("Alla cortese attenzione di", inp("referente", P.referente, 'maxlength="60"'))}

    <h3 class="sez">${ic("rotta", 20)} Percorso</h3>
    <div id="prev-tappe"></div>
    <button class="b piccolo" type="button" data-tappa-piu>${ic("piu", 18)} Aggiungi una tappa</button>
    <div class="due-c" style="margin-top:12px">${campo("Ritorno", sel("ritorno", opz(RITORNI), P.ritorno))}${campo("Ritorno pagato dal cliente", inp("percRitorno", P.percRitorno, 'inputmode="numeric" maxlength="3"'), "% dei km del ritorno", "solo-vuoto")}</div>
    <button class="b sole largo" type="button" data-percorso>${ic("mappa", 20)} Calcola km e pedaggi</button>
    <div id="prev-perc" class="piccolo" aria-live="polite"></div>
    <details class="a-mano"><summary>Scrivi i km a mano</summary><div class="due-c">${campo("Km (andata)", inp("kmMano", "", 'inputmode="decimal"'))}${campo("Km a pagamento", inp("pedMano", "", 'inputmode="decimal"'))}</div><button class="b piccolo" type="button" data-km-mano>Usa questi km</button></details>

    <h3 class="sez">${ic("calendario", 20)} Viaggio</h3>
    <div class="due-c">${campo("Giorno del viaggio", inp("viaggio", P.viaggio, 'type="date"'))}${campo("Partenza", inp("partenza", P.partenza, 'type="time"'))}</div>
    <button class="b piccolo" type="button" data-meteo>${ic("nuvola", 18)} Meteo del viaggio</button>
    <div id="prev-meteo" class="piccolo" aria-live="polite"></div>

    <h3 class="sez">${ic("camion", 20)} Mezzo e gasolio</h3>
    ${campo("Mezzo", sel("mezzo", mezziOpz("Un mezzo qualsiasi"), P.mezzo))}
    <div class="due-c">${campo("Tipo", sel("tipoMezzo", opz(TIPI_MEZZO), m?.tipo || P.tipoMezzo, m ? "disabled" : ""))}${campo("Classe pedaggio", sel("classe", opz(CLASSI).map(([k, n2]) => [k, n2.replace(/^Classe /, "")]), P.classe))}</div>
    <div class="due-c">${campo("Consumo (km/L)", inp("consumo", numIn(P.consumo), 'inputmode="decimal"'), "", "")}${campo("Gasolio (€/L)", inp("gasolio", numIn(P.gasolio), 'inputmode="decimal"'))}</div>
    <div id="nota-consumo" class="piccolo"></div>
    <button class="b piccolo" type="button" data-gasolio>${ic("pompa", 18)} Prezzo del gasolio di oggi (MIMIT)</button>
    <div id="prev-gasolio" class="piccolo" aria-live="polite">${P.gasolioFonte ? e(P.gasolioFonte) : ""}</div>

    <h3 class="sez">${ic("pacco", 20)} Merce</h3>
    ${campo("Che cosa", inp("descrizione", P.merce.descrizione, 'maxlength="120" placeholder="Es. pesce fresco in cassette"'))}
    <div class="quattro-c">${campo("Colli", inp("colli", P.merce.colli || "", 'inputmode="numeric"'))}${campo("Pallet", inp("pallet", P.merce.pallet || "", 'inputmode="numeric"'))}${campo("Kg", inp("kg", P.merce.kg || "", 'inputmode="numeric"'))}${campo("m³", inp("m3", numIn(P.merce.m3), 'inputmode="decimal"'))}</div>
    <label class="interruttore">Temperatura controllata (frigo)<input type="checkbox" name="frigo" ${P.merce.frigo ? "checked" : ""}></label>
    <div class="due-c solo-frigo">${campo("Tipo di merce", sel("freddo", [["", "Altro"], ...opz(FREDDO_DI)], P.merce.freddo || ""))}${campo("Gradi richiesti", inp("gradi", numIn(P.merce.gradi), 'inputmode="decimal" placeholder="Es. 2"'))}</div>
    <p class="piccolo solo-frigo" id="legge-freddo">${e(FREDDO[P.merce.freddo]?.legge || "")}</p>

    <h3 class="sez">${ic("euro", 20)} Prezzo</h3>
    <div class="scelte" role="group" aria-label="Come fare il prezzo">${opz(MODI_PREZZO).map(([k, n2]) => `<button type="button" data-modo="${k}" aria-pressed="${P.modo === k}">${n2}</button>`).join("")}</div>
    <div class="due-c">${campo("Margine %", inp("margine", numIn(P.margine), `inputmode="decimal" placeholder="${fmt(t.margine, 0)}"`), "", "modo-costi")}${campo("€ al km", inp("perKm", numIn(P.perKm), `inputmode="decimal" placeholder="${fmt(t.perKm)}"`), "", "modo-km")}${campo("€ a pallet", inp("perPallet", numIn(P.perPallet), `inputmode="decimal" placeholder="${fmt(t.perPallet)}"`), "", "modo-pallet")}${campo("Prezzo a corpo €", inp("forfait", numIn(P.forfait), 'inputmode="decimal"'), "", "modo-forfait")}${campo("Sconto %", inp("sconto", numIn(P.sconto), 'inputmode="decimal" placeholder="0"'))}${campo("Prezzo minimo €", inp("minimo", numIn(P.minimo), `inputmode="decimal" placeholder="${fmt(t.minimo, 0)}"`))}</div>
    <div class="campo">Extra<div class="extra-prev">${opz(EXTRA).map(([k, [n2, u]]) => { const x = P.extra.find((y) => y.tipo === k); return `<div class="extra-riga"><label><input type="checkbox" name="ex_${k}" ${x ? "checked" : ""}> ${e(n2)}</label>${u === "%" || u === "€" ? inp("exi_" + k, numIn(x?.importo ?? (u === "%" ? t.extra[k] : "")), `inputmode="decimal" aria-label="${e(n2)} ${u}" placeholder="${u}"`) : inp("exq_" + k, numIn(x?.qta ?? 1), `inputmode="decimal" aria-label="Quante ${u}"`) + `<small>${u} × ${fmt(t.extra[k], 0)} €</small>`}</div>`; }).join("")}${campo("Descrizione dell’extra «Altro»", inp("exd_altro", P.extra.find((y) => y.tipo === "altro")?.descrizione || "", 'maxlength="60"'))}</div></div>
    <div class="due-c">${campo("IVA", sel("iva", opz(IVA).map(([k, n2]) => [k, n2.length > 30 ? n2.slice(0, 28) + "…" : n2]), P.iva))}${campo("Valido per giorni", inp("validita", P.validita, 'inputmode="numeric" maxlength="3"'))}</div>
    <label class="interruttore">Clausola carburante<small>Il prezzo si adegua se il gasolio cambia di oltre la soglia</small><input type="checkbox" name="clausola" ${P.clausola ? "checked" : ""}></label>
    ${campo("Soglia della clausola %", inp("soglia", numIn(P.soglia), 'inputmode="decimal"'), "", "solo-clausola")}
    ${campo("Note per il cliente", area("note", P.note, 'maxlength="800" rows="2"'))}
    ${campo("Condizioni", area("condizioni", P.condizioni, 'maxlength="2000" rows="3"'))}
    <div class="prev-somma" id="prev-somma" aria-live="polite"></div>
    <div class="azioni riga"><button class="b primo grande" style="flex:1" type="submit">${ic("spunta", 22)} Salva</button></div>
  </form>`);
  const f = $("#f-prev");
  disegnaTappe(); mostraPerc(); mostraNascosti(f); notaConsumo(f); ricalcola(f);
  f.addEventListener("input", (x) => {
    if (x.target.matches("[data-tappa-testo]")) { // indirizzo cambiato: va cercato di nuovo
      const t = P.tappe[+x.target.dataset.tappaTesto]; t.nome = x.target.value;
      if (pos(t)) { Object.assign(t, { lat: null, lon: null, cliente: "", provincia: "" }); P.percorso = {}; const box = x.target.closest(".tappa-prev"); box.classList.remove("trovata"); const et = box.querySelector(".etichetta"); if (et) { et.className = "etichetta"; et.textContent = "Da cercare"; } mostraPerc(); ricalcola(f); }
      return;
    }
    leggi(f); mostraNascosti(f); ricalcola(f);
  });
  f.addEventListener("change", (x) => {
    if (x.target.name === "cliente") daCliente(f);
    if (x.target.name === "mezzo") { const mm = mezzoDi(); f.tipoMezzo.disabled = !!mm; if (mm) { f.tipoMezzo.value = mm.tipo; f.classe.value = CLASSE[mm.tipo] || "B"; } f.consumo.value = ""; leggi(f); notaConsumo(f); }
    if (x.target.name === "tipoMezzo") { f.classe.value = CLASSE[f.tipoMezzo.value] || "B"; leggi(f); notaConsumo(f); }
    if (x.target.name === "ritorno") { P.percorso = {}; mostraPerc(); }
    if (x.target.name === "freddo") { const fr = FREDDO[f.freddo.value]; $("#legge-freddo").textContent = fr?.legge || ""; if (fr && fr.max !== null) f.gradi.value = numIn(fr.max); if (fr && !f.descrizione.value.trim()) f.descrizione.value = fr.nome; }
    if (x.target.matches("[data-da-cliente]")) tappaDaCliente(+x.target.dataset.daCliente, x.target.value);
    leggi(f); mostraNascosti(f); ricalcola(f);
  });
  f.addEventListener("click", async (x) => {
    const b = (k) => x.target.closest(k);
    if (b("[data-modo]")) { P.modo = b("[data-modo]").dataset.modo; f.querySelectorAll("[data-modo]").forEach((y) => y.setAttribute("aria-pressed", String(y.dataset.modo === P.modo))); mostraNascosti(f); ricalcola(f); }
    else if (b("[data-tappa-piu]")) { if (P.tappe.length >= 25) return; P.tappe.push({ nome: "", lat: null, lon: null, cliente: "", provincia: "" }); P.percorso = {}; disegnaTappe(); mostraPerc(); }
    else if (b("[data-tappa-via]")) { const i = +b("[data-tappa-via]").dataset.tappaVia; if (P.tappe.length <= 2) { P.tappe[i] = { nome: "", lat: null, lon: null, cliente: "", provincia: "" }; } else P.tappe.splice(i, 1); P.percorso = {}; disegnaTappe(); mostraPerc(); ricalcola(f); }
    else if (b("[data-tappa-su]")) { const i = +b("[data-tappa-su]").dataset.tappaSu; if (i > 0) { [P.tappe[i - 1], P.tappe[i]] = [P.tappe[i], P.tappe[i - 1]]; P.percorso = {}; disegnaTappe(); mostraPerc(); ricalcola(f); } }
    else if (b("[data-tappa-cerca]")) await cercaLuogo(+b("[data-tappa-cerca]").dataset.tappaCerca);
    else if (b("[data-scegli]")) { const [i, k] = b("[data-scegli]").dataset.scegli.split(":").map(Number), l = cerca[i]?.[k]; if (l) { P.tappe[i] = { nome: l.nome, lat: l.lat, lon: l.lon, cliente: "", provincia: l.provincia || "" }; delete cerca[i]; P.percorso = {}; disegnaTappe(); mostraPerc(); ricalcola(f); } }
    else if (b("[data-percorso]")) await calcolaPercorso(f);
    else if (b("[data-km-mano]")) kmAMano(f);
    else if (b("[data-gasolio]")) await gasolioOggi(f);
    else if (b("[data-meteo]")) await meteoViaggio(f);
    else if (b("[data-vies]")) await controllaPiva(f);
  });
  f.onsubmit = (x) => {
    x.preventDefault(); leggi(f);
    if (!P.clienteNome.trim()) { brindisi("Scrivi il nome del cliente", "male"); f.clienteNome.focus(); return; }
    const c = calcola(P, tariffe(), mezzoDi());
    Object.assign(P, { totale: c.totale, imponibile: c.imponibile, costo: r2(c.costo), km: r2(c.km) });
    P.tappe = P.tappe.filter((y) => y.nome.trim() || pos(y));
    const d = metti("preventivo", structuredClone(P), idP || undefined); chiudiFoglio(); brindisi(`Preventivo ${P.numero} salvato`); vai("#preventivo?id=" + d.id);
  };
}
function leggi(f) {
  const N = (k) => leggiNum(f[k]?.value), testo = (k) => (f[k]?.value || "").trim();
  Object.assign(P, { cliente: f.cliente.value, clienteNome: testo("clienteNome"), piva: testo("piva"), indirizzoCliente: testo("indirizzoCliente"), email: testo("email"), telefono: testo("telefono"), referente: testo("referente"), ritorno: f.ritorno.value, percRitorno: Math.max(0, Math.min(100, Math.round(N("percRitorno") ?? 100))), viaggio: f.viaggio.value, partenza: f.partenza.value, mezzo: f.mezzo.value, tipoMezzo: mezzoDi()?.tipo || f.tipoMezzo.value, classe: f.classe.value, consumo: N("consumo"), gasolio: N("gasolio"), perKm: N("perKm"), perPallet: N("perPallet"), forfait: N("forfait"), margine: N("margine"), sconto: N("sconto"), minimo: N("minimo"), iva: f.iva.value, validita: Math.max(1, Math.round(N("validita") || 15)), clausola: f.clausola.checked, soglia: N("soglia") ?? 5, note: testo("note"), condizioni: testo("condizioni") });
  P.merce = { descrizione: testo("descrizione"), colli: Math.round(N("colli") || 0), pallet: Math.round(N("pallet") || 0), kg: Math.round(N("kg") || 0), m3: N("m3"), frigo: f.frigo.checked, gradi: N("gradi"), freddo: f.frigo.checked ? f.freddo.value : "" };
  P.extra = Object.keys(EXTRA).filter((k) => f["ex_" + k]?.checked).map((k) => { const u = EXTRA[k][1]; return u === "%" || u === "€" ? { tipo: k, qta: 1, importo: N("exi_" + k), descrizione: k === "altro" ? testo("exd_altro") : "" } : { tipo: k, qta: N("exq_" + k) ?? 1, importo: null, descrizione: "" }; });
}
function mostraNascosti(f) {
  const vedi = (cls, si) => f.querySelectorAll("." + cls).forEach((x) => (x.hidden = !si));
  vedi("solo-vuoto", f.ritorno.value === "vuoto"); vedi("solo-frigo", f.frigo.checked); vedi("solo-clausola", f.clausola.checked);
  for (const k of ["costi", "km", "pallet", "forfait"]) vedi("modo-" + k, P.modo === k || (k === "costi" && P.modo === "listino"));
}
function ricalcola(f) {
  const c = calcola(P, tariffe(), mezzoDi()), s = $("#prev-somma"); if (!s) return;
  s.innerHTML = `<div class="riga fra"><span>Totale${c.aliquota ? " IVA inclusa" : ""}</span><b>${euroE(c.totale)}</b></div><div class="riga fra piccolo"><span>Imponibile ${euroE(c.imponibile)} · costo ${euroE(c.costo)}</span><span${c.guadagno < 0 ? ' style="color:var(--rosso)"' : ""}>${fmt(c.marginePerc, 1)}%${c.km ? ` · ${fmt(c.euroKm)} €/km` : ""}</span></div>${avvisiHtml(c.avvisi.filter(([t]) => t !== "info"))}`;
}
function notaConsumo(f) {
  const n = $("#nota-consumo"); if (!n) return; const mm = mezzoDi(), tipo = mm?.tipo || f.tipoMezzo.value;
  const vero = P.mezzo ? consumoReale(lista("rifornimento").filter((r) => r.dati.mezzo === P.mezzo).map((r) => r.dati)) : null;
  if (vero && !f.consumo.value) { f.consumo.value = numIn(vero); P.consumo = vero; }
  n.textContent = vero ? `Consumo vero di questo mezzo dai rifornimenti: ${fmt(vero, 2)} km/L.` : `Se lo lasci vuoto uso ${fmt(CONSUMI[tipo] || 5, 1)} km/L, il consumo tipico di un ${(TIPI_MEZZO[tipo] || "mezzo").toLowerCase()}.`;
}
function daCliente(f) {
  const c = datiDi(f.cliente.value); if (!c) return;
  f.clienteNome.value = c.nome; f.piva.value = c.piva || ""; f.indirizzoCliente.value = indirizzoDi(c); f.email.value = c.email || ""; f.telefono.value = c.telefono || ""; f.referente.value = c.referente || "";
  if (P.modo === "costi" && tariffe().listini.some((l) => l.cliente === f.cliente.value)) { P.modo = "listino"; f.querySelectorAll("[data-modo]").forEach((y) => y.setAttribute("aria-pressed", String(y.dataset.modo === "listino"))); brindisi("Questo cliente ha un listino: lo uso"); }
}

/* ---------------- tappe ---------------- */
function disegnaTappe() {
  const box = $("#prev-tappe"); if (!box) return; const cl = lista("cliente").sort((a, b) => a.dati.nome.localeCompare(b.dati.nome));
  box.innerHTML = P.tappe.map((t, i) => `<div class="tappa-prev ${pos(t) ? "trovata" : ""}">
    <div class="riga-campo"><label class="campo">${i === 0 ? "Partenza" : i === P.tappe.length - 1 ? "Arrivo" : `Tappa ${i}`}<input class="in" data-tappa-testo="${i}" value="${e(t.nome)}" placeholder="Via, città o nome del posto" autocomplete="off" maxlength="140"></label><button class="b" type="button" data-tappa-cerca="${i}" aria-label="Cerca l’indirizzo">${ic("cerca", 20)}</button></div>
    <div class="riga piccola">${pos(t) ? `<span class="etichetta ok">${ic("pin", 14)} Trovato${t.provincia ? " · " + e(t.provincia) : ""}</span>` : `<span class="etichetta">Da cercare</span>`}${cl.length ? `<select class="in mini" data-da-cliente="${i}" aria-label="Prendi l’indirizzo da un cliente o fornitore"><option value="">Da un cliente…</option>${cl.map((c) => `<option value="${e(c.id)}"${t.cliente === c.id ? " selected" : ""}>${e(c.dati.nome)}</option>`).join("")}</select>` : ""}${i > 0 ? `<button class="b piccolo fantasma" type="button" data-tappa-su="${i}" aria-label="Sposta su">${ic("su", 16)}</button>` : ""}<button class="b piccolo fantasma" type="button" data-tappa-via="${i}" aria-label="Togli">${ic("x", 16)}</button></div>
    ${cerca[i] ? `<div class="risultati">${cerca[i].length ? cerca[i].map((l, k) => `<button type="button" class="risultato" data-scegli="${i}:${k}"><b>${e(l.nome)}</b><small>${e(l.completo)}</small></button>`).join("") : `<p class="piccolo">Nessun posto trovato: prova con via e città.</p>`}<small class="piccolo">© OpenStreetMap</small></div>` : ""}
  </div>`).join("");
}
async function cercaLuogo(i) {
  const q = (P.tappe[i]?.nome || "").trim(); if (q.length < 3) { brindisi("Scrivi almeno via e città", "male"); return; }
  try { cerca[i] = (await api("GET", "/api/dati/luogo?q=" + encodeURIComponent(q))).risultati; } catch (er) { brindisi(er.message, "male"); return; }
  if (cerca[i].length === 1) { const l = cerca[i][0]; P.tappe[i] = { nome: l.nome, lat: l.lat, lon: l.lon, cliente: "", provincia: l.provincia || "" }; delete cerca[i]; P.percorso = {}; mostraPerc(); }
  disegnaTappe(); ricalcola($("#f-prev"));
}
async function tappaDaCliente(i, idc) {
  const c = datiDi(idc); if (!c) return; const nome = `${c.nome}, ${indirizzoDi(c)}`.slice(0, 140);
  if (c.pos) { P.tappe[i] = { nome, lat: c.pos.lat, lon: c.pos.lon, cliente: idc, provincia: c.provincia || "" }; }
  else {
    P.tappe[i] = { nome, lat: null, lon: null, cliente: idc, provincia: c.provincia || "" };
    try { const l = (await api("GET", "/api/dati/luogo?q=" + encodeURIComponent(indirizzoDi(c) || c.nome))).risultati[0]; if (l) Object.assign(P.tappe[i], { lat: l.lat, lon: l.lon, provincia: l.provincia || c.provincia || "" }); else brindisi("Indirizzo del cliente non trovato: cercalo a mano", "male"); } catch (er) { brindisi(er.message, "male"); }
  }
  P.percorso = {}; disegnaTappe(); mostraPerc(); ricalcola($("#f-prev"));
}

/* ---------------- percorso, gasolio, meteo, partita IVA ---------------- */
const somma = (l) => l.reduce((s, x) => ({ km: r2(s.km + x.km), minuti: s.minuti + x.minuti, kmPedaggio: r2(s.kmPedaggio + x.kmPedaggio), kmTraghetto: r2(s.kmTraghetto + (x.kmTraghetto || 0)) }), { km: 0, minuti: 0, kmPedaggio: 0, kmTraghetto: 0 });
function mostraPerc() {
  const b = $("#prev-perc"); if (!b) return; const p = P.percorso || {};
  b.innerHTML = p.km ? `<p class="nota lime">${ic("mappa", 18)} <b>${kmF(p.km)}</b> · circa ${oreTesto((p.minuti / 60) * 1)} in auto${p.kmPedaggio ? ` · ${kmF(p.kmPedaggio)} a pagamento` : " · niente autostrade a pagamento"}${p.kmTraghetto ? ` · ${kmF(p.kmTraghetto)} di traghetto` : ""}${p.rit ? ` · ritorno ${kmF(p.rit.km)}` : ""}${p.strade?.length ? `<br><small>${e(p.strade.join(", "))}</small>` : ""}${p.fonte === "stima" ? "<br><small>Stima in linea d’aria (+25%)</small>" : p.fonte === "manuale" ? "<br><small>Km scritti a mano</small>" : "<br><small>© OpenStreetMap · OSRM</small>"}</p>` : P.tappe.filter(pos).length >= 2 ? `<p class="piccolo">Tocca «Calcola km e pedaggi».</p>` : "";
}
function stimaInLinea(punti) {
  const R = 6371, r = Math.PI / 180, d = (a, b) => 2 * R * Math.asin(Math.sqrt(Math.sin(((b[0] - a[0]) * r) / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(((b[1] - a[1]) * r) / 2) ** 2));
  return punti.slice(1).map((p, i) => { const km = r2(d(punti[i], p) * 1.25); return { km, minuti: Math.round((km / 70) * 60), kmPedaggio: 0, kmTraghetto: 0 }; });
}
async function calcolaPercorso(f) {
  leggi(f); const tp = P.tappe.filter(pos); if (tp.length < 2) { brindisi("Cerca almeno partenza e arrivo", "male"); return; }
  const punti = tp.map((t) => [t.lat, t.lon]); if (P.ritorno !== "no") punti.push(punti[0]);
  const b = $("[data-percorso]"); b.disabled = true; b.classList.add("attesa");
  let tratti, extra = {};
  try { const r = await api("GET", "/api/dati/percorso?p=" + punti.map((x) => x.join(",")).join(";")); tratti = r.tratti; extra = { linea: r.linea, strade: r.strade, fonte: "osrm" }; }
  catch (er) { if (!confirm(`${er.message}\n\nUso una stima in linea d’aria (+25%)?`)) { b.disabled = false; b.classList.remove("attesa"); return; } tratti = stimaInLinea(punti); extra = { linea: punti, strade: [], fonte: "stima" }; }
  b.disabled = false; b.classList.remove("attesa");
  const nA = P.ritorno !== "no" ? tratti.length - 1 : tratti.length;
  P.percorso = { ...somma(tratti.slice(0, nA)), rit: P.ritorno !== "no" ? somma(tratti.slice(nA)) : null, ...extra };
  mostraPerc(); ricalcola(f);
}
function kmAMano(f) {
  const km = leggiNum(f.kmMano.value), ped = leggiNum(f.pedMano.value) || 0; if (!km) { brindisi("Scrivi i km", "male"); return; }
  const t = { km, minuti: Math.round((km / 70) * 60), kmPedaggio: Math.min(km, ped), kmTraghetto: 0 };
  P.percorso = { ...t, rit: f.ritorno.value !== "no" ? { ...t } : null, linea: P.tappe.filter(pos).map((x) => [x.lat, x.lon]), strade: [], fonte: "manuale" }; mostraPerc(); ricalcola(f);
}
async function gasolioOggi(f) {
  const prov = P.tappe.find(pos)?.provincia || "";
  try {
    const g = await api("GET", "/api/dati/gasolio" + (prov ? "?prov=" + encodeURIComponent(prov) : "")), pv = g.provincia?.self ? g.provincia : null, val = pv?.self || g.nazionale.self || g.nazionale.servito;
    if (!val) throw new Error("Prezzo non disponibile");
    f.gasolio.value = numIn(val); const data = g.data ? new Date(g.data + "T12:00").toLocaleDateString("it-IT") : "oggi";
    P.gasolioFonte = `Media self ${pv ? "provincia di " + pv.sigla : "Italia"} · MIMIT del ${data}`; leggi(f);
    $("#prev-gasolio").innerHTML = `${e(P.gasolioFonte)}: <b>${fmt(val, 3)} €/L</b>${g.nazionale.self ? ` · Italia self ${fmt(g.nazionale.self, 3)}, servito ${fmt(g.nazionale.servito || 0, 3)}` : ""}${g.vecchio ? " · dati di qualche giorno fa" : ""}<br><small>${e(g.fonte)}</small>`;
    ricalcola(f);
  } catch (er) { brindisi(er.message, "male"); }
}
async function meteoViaggio(f) {
  leggi(f); const tp = P.tappe.filter(pos); if (!tp.length || !P.viaggio) { brindisi("Servono il giorno del viaggio e la partenza trovata", "male"); return; }
  const dove = [tp[0], tp.length > 1 ? tp[tp.length - 1] : null].filter(Boolean), esiti = [];
  for (const t of dove) { try { esiti.push(await api("GET", `/api/dati/meteo?lat=${t.lat}&lon=${t.lon}&giorno=${P.viaggio}`)); } catch (er) { brindisi(er.message, "male"); return; } }
  if (esiti.every((x) => x.lontano)) { $("#prev-meteo").textContent = "Il meteo si vede fino a circa 9 giorni prima del viaggio."; return; }
  const ok = esiti.filter((x) => !x.lontano), nomi = ["Partenza", "Arrivo"];
  P.meteo = { min: Math.min(...ok.map((x) => x.min ?? 99)), max: Math.max(...ok.map((x) => x.max ?? -99)), cielo: ok[ok.length - 1].cielo, avvisi: [...new Set(ok.flatMap((x, i) => (x.avvisi || []).map((a) => (ok.length > 1 ? nomi[i] + ": " : "") + a)))].slice(0, 6) };
  $("#prev-meteo").innerHTML = `${ic("nuvola", 16)} ${e(meteoTesto(P.meteo))}<br><small>${e(ok[0].fonte)}</small>`;
}
async function controllaPiva(f) {
  const n = f.piva.value.trim(), box = $("#esito-vies"); if (!n) { brindisi("Scrivi la partita IVA", "male"); return; }
  box.textContent = "Controllo nel registro europeo VIES…";
  try {
    const r = await api("GET", "/api/dati/piva?n=" + encodeURIComponent(n));
    if (r.valida === true) {
      box.innerHTML = `<span class="etichetta ok">${ic("spunta", 14)} Attiva nel VIES</span> ${e(r.nome || "")}${r.indirizzo ? " · " + e(r.indirizzo) : ""}<br><small>${e(r.fonte)}</small>`;
      if (r.nome && (!f.clienteNome.value.trim() || (f.clienteNome.value.trim() !== r.nome && confirm(`Uso il nome del registro: «${r.nome}»?`)))) f.clienteNome.value = r.nome;
      if (r.indirizzo && !f.indirizzoCliente.value.trim()) f.indirizzoCliente.value = r.indirizzo;
      leggi(f);
    } else box.innerHTML = r.valida === false ? `<span class="etichetta no">${ic("x", 14)} Non risulta attiva</span> ${e(r.motivo || "")}<br><small>${e(r.fonte || "")}</small>` : `${e(r.motivo || "Il registro non risponde")}`;
  } catch (er) { box.textContent = er.message; }
}

/* ================= tariffe e ditta ================= */
export function vistaTariffe() {
  const v = $("#v-tariffe");
  if (!capo()) { v.innerHTML = `<h1 id="t-tariffe">Tariffe</h1><div class="vuoto">Le tariffe le vede chi gestisce.</div>`; return; }
  const t = tariffe(), D = t.ditta, num = (k, val, et, pic = "", attr = 'inputmode="decimal"') => campo(et, inp(k, numIn(val), attr), pic), cl = lista("cliente").sort((a, b) => a.dati.nome.localeCompare(b.dati.nome));
  v.innerHTML = `<a class="b piccolo fantasma" href="#preventivi">${ic("sx", 18)} Preventivi</a><h1 id="t-tariffe" style="margin-top:8px">Tariffe e <em>ditta</em></h1>
  <p class="sotto">Servono ai preventivi: costi della ditta, prezzi di partenza, pedaggi per classe, extra e listini dei clienti. Prezzi senza IVA.</p>
  <form id="f-tariffe" class="f-prev">
    <h3 class="sez">${ic("casa", 20)} La ditta (va in testa ai preventivi)</h3>
    ${campo("Nome", inp("d_nome", D.nome, 'maxlength="80"'))}${campo("Indirizzo (anche partenza dei preventivi)", inp("d_indirizzo", D.indirizzo, 'maxlength="160"'))}
    <div class="due-c">${campo("Partita IVA", inp("d_piva", D.piva, 'maxlength="20"'))}${campo("Telefono", inp("d_telefono", D.telefono, 'maxlength="30"'))}</div>
    <div class="due-c">${campo("Email", inp("d_email", D.email, 'maxlength="80"'))}${campo("IBAN", inp("d_iban", D.iban, 'maxlength="40"'))}</div>
    <h3 class="sez">${ic("euro", 20)} Costi della ditta</h3>
    <div class="due-c">${num("costoOra", t.costoOra, "Autista € all’ora", "Costo aziendale")}${num("fissoGiorno", t.fissoGiorno, "Mezzo € al giorno", "Assicurazione, bollo, rata")}${num("usuraKm", t.usuraKm, "Usura € al km", "Gomme, tagliandi")}${num("frigoOra", t.frigoOra, "Gruppo frigo € all’ora")}${num("caricoMin", t.caricoMin, "Carico e scarico, minuti per tappa", "", 'inputmode="numeric"')}${num("trasferta", t.trasferta, "Trasferta € a notte")}</div>
    ${num("rimborsoAccise", t.rimborsoAccise, "Rimborso accise gasolio (€ ogni 1000 litri)", "Per i mezzi da 7,5 t in su: metti l’importo dell’ultimo trimestre (sito delle Dogane). Vuoto = non lo conto.")}
    <h3 class="sez">${ic("documento", 20)} Prezzi di partenza</h3>
    <div class="due-c">${num("margine", t.margine, "Margine %")}${num("perKm", t.perKm, "€ al km")}${num("perPallet", t.perPallet, "€ a pallet")}${num("minimo", t.minimo, "Prezzo minimo €")}${campo("IVA", sel("iva", opz(IVA).map(([k, n2]) => [k, n2.length > 30 ? n2.slice(0, 28) + "…" : n2]), t.iva))}${num("validita", t.validita, "Validità in giorni", "", 'inputmode="numeric"')}${num("clausolaSoglia", t.clausolaSoglia, "Soglia clausola gasolio %")}</div>
    <h3 class="sez">${ic("rotta", 20)} Pedaggi: € al km per classe</h3>
    <p class="piccolo">Medie stimate con IVA, da aggiornare quando cambiano le tariffe autostradali. Il calcolo esatto è sul sito di Autostrade per l’Italia.</p>
    <div class="due-c">${Object.keys(CLASSI).map((k) => num("ped_" + k, t.pedaggi[k], CLASSI[k])).join("")}</div>
    <h3 class="sez">${ic("piu", 20)} Extra</h3>
    <div class="due-c">${opz(EXTRA).map(([k, [n2, u]]) => num("ext_" + k, t.extra[k], `${n2} (${u === "%" ? "%" : u === "€" ? "€ di solito" : "€ per " + u.replace(/e$/, "a").replace("volte", "volta")})`)).join("")}</div>
    <h3 class="sez">${ic("calendario", 20)} Turni</h3>
    <div class="due-c">${num("orarioSettimanale", t.orarioSettimanale, "Ore a settimana da contratto", "Oltre sono straordinari")}${num("minimoAutisti", t.minimoAutisti, "Autisti minimi al giorno", "Per i giorni scoperti", 'inputmode="numeric"')}</div>
    <h3 class="sez">${ic("lista", 20)} Condizioni</h3>
    ${campo("Condizioni generali dei preventivi", area("condizioni", t.condizioni, 'maxlength="2000" rows="4"'))}
    <h3 class="sez">${ic("clienti", 20)} Listini dei clienti</h3>
    <div id="listini">${t.listini.map((l, i) => rigaListino(l, i, cl)).join("")}</div>
    ${cl.length ? `<button class="b piccolo" type="button" data-listino-piu>${ic("piu", 18)} Aggiungi un listino</button>` : `<p class="piccolo">Prima aggiungi i clienti.</p>`}
    <div class="azioni"><button class="b primo grande largo" type="submit">${ic("spunta", 22)} Salva le tariffe</button></div>
  </form>`;
  const f = $("#f-tariffe");
  f.onclick = (x) => {
    if (x.target.closest("[data-listino-piu]")) { const d2 = document.createElement("div"); d2.innerHTML = rigaListino({ cliente: "", perKm: null, perPallet: null, sconto: null }, Date.now(), cl); $("#listini").append(d2.firstElementChild); }
    const via = x.target.closest("[data-listino-via]"); if (via) via.closest(".listino").remove();
  };
  f.onsubmit = (x) => {
    x.preventDefault(); const N = (k) => leggiNum(f[k]?.value), T = (k) => (f[k]?.value || "").trim();
    const listini = [...f.querySelectorAll(".listino")].map((r) => ({ cliente: r.querySelector("[data-l=cliente]").value, perKm: leggiNum(r.querySelector("[data-l=perKm]").value), perPallet: leggiNum(r.querySelector("[data-l=perPallet]").value), sconto: leggiNum(r.querySelector("[data-l=sconto]").value) })).filter((l) => l.cliente);
    const dati = { ditta: { nome: T("d_nome"), indirizzo: T("d_indirizzo"), piva: T("d_piva"), telefono: T("d_telefono"), email: T("d_email"), iban: T("d_iban") }, costoOra: N("costoOra"), fissoGiorno: N("fissoGiorno"), usuraKm: N("usuraKm"), frigoOra: N("frigoOra"), caricoMin: N("caricoMin"), trasferta: N("trasferta"), rimborsoAccise: N("rimborsoAccise"), margine: N("margine"), perKm: N("perKm"), perPallet: N("perPallet"), minimo: N("minimo"), iva: f.iva.value, validita: N("validita"), clausolaSoglia: N("clausolaSoglia"), orarioSettimanale: N("orarioSettimanale"), minimoAutisti: N("minimoAutisti"), condizioni: T("condizioni"), pedaggi: Object.fromEntries(Object.keys(CLASSI).map((k) => [k, N("ped_" + k)])), extra: Object.fromEntries(Object.keys(EXTRA).map((k) => [k, N("ext_" + k)])), listini };
    metti("tariffe", dati, ID_TARIFFE); brindisi("Tariffe salvate"); vai("#preventivi");
  };
}
const rigaListino = (l, i, cl) => `<div class="listino carta piatta"><div class="riga-campo">${campo("Cliente", `<select class="in" data-l="cliente"><option value="">Scegli</option>${cl.map((c) => `<option value="${e(c.id)}"${c.id === l.cliente ? " selected" : ""}>${e(c.dati.nome)}</option>`).join("")}</select>`)}<button class="b piccolo fantasma" type="button" data-listino-via aria-label="Togli il listino">${ic("cestino", 18)}</button></div><div class="tre-c">${campo("€/km", `<input class="in" data-l="perKm" inputmode="decimal" value="${e(numIn(l.perKm))}">`)}${campo("€/pallet", `<input class="in" data-l="perPallet" inputmode="decimal" value="${e(numIn(l.perPallet))}">`)}${campo("Sconto %", `<input class="in" data-l="sconto" inputmode="decimal" value="${e(numIn(l.sconto))}">`)}</div></div>`;

/* ================= numeri per il riepilogo ================= */
export function numeriPrev(da) {
  const oggi = oggiG(), l = prevs().filter((p) => (p.dati.data || "") >= da), s = l.map((p) => statoPrev(p.dati, oggi)), acc = l.filter((_, i) => s[i] === "accettato");
  const decisi = s.filter((x) => ["accettato", "rifiutato", "scaduto"].includes(x)).length;
  return { fatti: l.length, inviati: s.filter((x) => x !== "bozza").length, accettati: acc.length, tasso: decisi ? Math.round((acc.length / decisi) * 100) : null, valore: acc.reduce((t, p) => t + (p.dati.imponibile || 0), 0), margine: acc.length ? acc.reduce((t, p) => t + (p.dati.imponibile ? ((p.dati.imponibile - p.dati.costo) / p.dati.imponibile) * 100 : 0), 0) / acc.length : null };
}
export { giornoSpeciale };
