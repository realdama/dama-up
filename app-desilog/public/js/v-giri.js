/* DesiLog · GIRI: le tappe da clienti e fornitori, consegne e ritiri, navigatore, chiamata, esito con firma e foto,
   foglio di viaggio da stampare, percorso su Google Maps. Chi gestisce prepara e assegna i giri; ogni autista vede i suoi. */
import { $, e, st, capo, ic, lista, doc, metti, togli, oggiG, spostaG, dataBella, dataCorta, oraHM, euro, leggiEuro, centIn, apriFoglio, chiudiFoglio, dentroFoglio, campo, sel, inp, area, opz, mezziOpz, mezzoNome, datiDi, indirizzoDi, navigaUrl, percorsoUrl, telUrl, brindisi, vai, nomeDi, persone, imgA, campoFoto, fotoDa, firma, salvaBlob, dovesono, rnd, leggiNum, numIn } from "./base.js";
import { esitiDi } from "./v-turno.js";
import { MOTIVI, TIPI_TAPPA } from "./voci.js";

const idEsito = (giro, tappa) => `esi-${giro.replace(/^[a-z]+-/, "").slice(0, 20)}-${tappa}`;
const miei = (g) => g.dati.autista === st.io.id || (!g.dati.autista && g.autore === st.io.id);
const puoiGiro = (g) => capo() || !g || g.autore === st.io.id || g.dati.autista === st.io.id;
const clienti = () => lista("cliente").sort((a, b) => a.dati.nome.localeCompare(b.dati.nome));
const statoTappa = (es, t) => { const x = es.get(t.id); return x ? x.dati.stato : ""; };
function avanz(g) { const es = esitiDi(g.id), n = g.dati.tappe.length, f = g.dati.tappe.filter((t) => es.has(t.id)).length, p = g.dati.tappe.filter((t) => statoTappa(es, t) === "problema").length; return { n, f, p, es }; }

/* ---------------- elenco ---------------- */
let filtroG = "miei";
export function vistaGiri() {
  const v = $("#v-giri"), oggi = oggiG(), tutti = lista("giro"), l = tutti.filter((g) => filtroG === "tutti" || miei(g));
  const futuri = l.filter((g) => g.dati.data >= oggi).sort((a, b) => a.dati.data.localeCompare(b.dati.data) || (a.dati.partenza || "").localeCompare(b.dati.partenza || ""));
  const passati = l.filter((g) => g.dati.data < oggi).sort((a, b) => b.dati.data.localeCompare(a.dati.data)).slice(0, 40);
  const perGiorno = new Map(); for (const g of futuri) { if (!perGiorno.has(g.dati.data)) perGiorno.set(g.dati.data, []); perGiorno.get(g.dati.data).push(g); }
  v.innerHTML = `<h1 id="t-giri">I <em>giri</em></h1>
  ${capo() || tutti.some((g) => !miei(g)) ? `<div class="filtri"><button type="button" data-fg="miei" aria-pressed="${filtroG === "miei"}">I miei</button><button type="button" data-fg="tutti" aria-pressed="${filtroG === "tutti"}">Tutti</button></div>` : ""}
  ${futuri.length ? [...perGiorno].map(([g, x]) => `<div class="gruppo-tit">${e(dataBella(g))}</div><div class="elenco">${x.map(rigaGiro).join("")}</div>`).join("") : `<div class="vuoto">${ic("rotta", 34)}${capo() ? "Nessun giro in programma. Tocca + per prepararne uno." : "Nessun giro per te in programma."}</div>`}
  ${passati.length ? `<details class="carta" style="margin-top:16px"><summary><b>Giri passati</b></summary><div class="elenco" style="margin-top:12px">${passati.map(rigaGiro).join("")}</div></details>` : ""}`;
  v.onclick = (x) => { const b = x.target.closest("[data-fg]"); if (b) { filtroG = b.dataset.fg; vistaGiri(); } };
}
function rigaGiro(g) {
  const a = avanz(g), d = g.dati, fatto = a.n && a.f === a.n;
  return `<a class="voce" href="#giro?id=${e(g.id)}" style="--c:${fatto ? "var(--ok)" : a.p ? "var(--male)" : "var(--main)"}"><span class="ic">${ic(fatto ? "spunta" : "rotta")}</span><span class="tx"><b>${e(d.nome)}</b><small class="uno">${d.partenza ? e(d.partenza) + " · " : ""}${e(d.autista ? nomeDi(d.autista) : "Da assegnare")}${d.mezzo ? " · " + e(mezzoNome(d.mezzo)) : ""}</small></span><span class="dx">${a.f}/${a.n}<small>${a.p ? `<span style="color:var(--rosso)">${a.p} problem${a.p === 1 ? "a" : "i"}</span>` : "tappe"}</small></span></a>`;
}

/* ---------------- un giro ---------------- */
export function vistaGiro(q) {
  const v = $("#v-giro"), g = doc(q.get("id"));
  if (!g) { v.innerHTML = `<h1 id="t-giro">Giro</h1><p class="vuoto">Questo giro non c’è più o non è tuo.</p><a class="b" href="#giri">Torna ai giri</a>`; return; }
  const d = g.dati, a = avanz(g), puo = puoiGiro(g), esito = capo() || miei(g) || g.autore === st.io.id, prossima = d.tappe.find((t) => !a.es.has(t.id));
  const resto = d.tappe.filter((t) => !a.es.has(t.id)).map((t) => datiDi(t.cliente)).filter(Boolean), url = percorsoUrl(resto.length ? resto : d.tappe.map((t) => datiDi(t.cliente)).filter(Boolean));
  const colli = d.tappe.reduce((s, t) => s + (t.colli || 0), 0), kg = d.tappe.reduce((s, t) => s + (t.kg || 0), 0), pallet = d.tappe.reduce((s, t) => s + (t.pallet || 0), 0), incasso = d.tappe.reduce((s, t) => s + (t.incasso || 0), 0);
  v.innerHTML = `<a class="b fantasma no-stampa" href="#giri">${ic("sx", 20)} Giri</a>
  <div class="solo-stampa"><img src="/img/logo.svg" alt="" style="width:90px;float:right"><b>DesiLog · Foglio di viaggio</b></div>
  <h1 id="t-giro">${e(d.nome)}</h1>
  <div class="carta lime"><div class="avanzamento"><div class="anello" style="--p:${a.n ? (a.f / a.n) * 100 : 0}"><span>${a.f}/${a.n}</span></div><div>
    <b>${e(dataBella(d.data))}${d.partenza ? " · partenza " + e(d.partenza) : ""}</b><div class="piccolo">${ic("persona", 15)} ${e(d.autista ? nomeDi(d.autista) : "Da assegnare")}${d.mezzo ? ` · ${ic("camion", 15)} ${e(mezzoNome(d.mezzo))}` : ""}</div>
    <div class="piccolo">${[colli && `${colli} colli`, pallet && `${pallet} pallet`, kg && `${kg.toLocaleString("it-IT")} kg`, incasso && `da incassare ${euro(incasso)}`].filter(Boolean).join(" · ") || "&nbsp;"}</div></div></div>
    ${d.note ? `<p class="nota" style="margin:12px 0 0">${e(d.note)}</p>` : ""}
    <div class="riga no-stampa" style="margin-top:12px">${url ? `<a class="b primo" href="${e(url)}" target="_blank" rel="noopener">${ic("mappa", 20)} Percorso</a>` : ""}<button class="b" type="button" data-stampa>${ic("stampa", 20)} Foglio</button>${puo ? `<button class="b" type="button" data-modifica-giro="${e(g.id)}">${ic("matita", 20)} Modifica</button>` : ""}${capo() ? `<button class="b" type="button" data-duplica="${e(g.id)}" aria-label="Duplica">${ic("copia", 20)}</button>` : ""}</div></div>
  <div class="tappe">${d.tappe.map((t, i) => tappaHtml(g, t, i, a.es, esito, t === prossima)).join("") || `<p class="vuoto">Nessuna tappa.${puo ? " Tocca Modifica per aggiungerle." : ""}</p>`}</div>
  <div class="solo-stampa" style="margin-top:30px"><p>Firma autista: ______________________ &nbsp; Km inizio: ________ &nbsp; Km fine: ________</p></div>`;
}
function tappaHtml(g, t, i, es, puoEsito, prossima) {
  const c = datiDi(t.cliente), x = es.get(t.id), stato = x?.dati.stato || "", nav = navigaUrl(c), tel = telUrl(c?.telefono);
  const chips = [t.tipo !== "consegna" && `<span class="etichetta blu">${e(TIPI_TAPPA[t.tipo])}</span>`, (t.dalle || t.alle) && `<span class="etichetta">${ic("orologio", 13)} ${e(t.dalle || "…")}–${e(t.alle || "…")}</span>`, t.colli && `<span class="etichetta">${t.colli} colli</span>`, t.pallet && `<span class="etichetta">${t.pallet} pallet</span>`, t.kg && `<span class="etichetta">${t.kg} kg</span>`, t.ddt && `<span class="etichetta">DDT ${e(t.ddt)}</span>`, t.incasso && `<span class="etichetta forse">${ic("euro", 13)} ${euro(t.incasso)}</span>`].filter(Boolean).join("");
  return `<div class="tappa ${stato} ${prossima ? "prossima" : ""}"><span class="n">${stato === "fatto" ? ic("spunta", 20, 3) : stato === "problema" ? "!" : i + 1}</span><div style="min-width:0">
    <b>${e(c?.nome || "Cliente eliminato")}</b>${c?.tipo === "fornitore" ? ` <span class="etichetta">Fornitore</span>` : ""}
    <div class="piccolo">${e(indirizzoDi(c)) || "Indirizzo mancante"}${c?.orari ? ` · ${e(c.orari)}` : ""}</div>
    ${chips ? `<div class="dati">${chips}</div>` : ""}${t.merce ? `<div class="piccolo">${ic("pacco", 14)} ${e(t.merce)}</div>` : ""}${t.note ? `<div class="piccolo" style="color:var(--testo)">${e(t.note)}</div>` : ""}${c?.note ? `<div class="piccolo">${ic("avviso", 14)} ${e(c.note)}</div>` : ""}
    ${x ? `<div class="nota ${stato === "problema" ? "forte" : "lime"}" style="margin:10px 0 0;font-size:14.5px">${stato === "fatto" ? "Fatta" : "Problema: " + e(MOTIVI[x.dati.motivo] || "altro")} alle ${oraHM(x.dati.ora)}${x.dati.nome ? ` · ${stato === "fatto" ? "firmata da" : "parlato con"} ${e(x.dati.nome)}` : ""}${x.dati.incassato ? ` · incassati ${euro(x.dati.incassato)}` : ""}${x.dati.gradi !== null && x.dati.gradi !== undefined ? ` · ${String(x.dati.gradi).replace(".", ",")} °C` : ""}${x.dati.note ? `<br>${e(x.dati.note)}` : ""}${x.autore !== st.io.id ? `<br><small>${e(nomeDi(x.autore))}</small>` : ""}
      ${x.dati.firma || x.dati.foto.length ? `<div class="galleria">${x.dati.firma ? imgA(x.dati.firma, "allegato firma") : ""}${x.dati.foto.map((f) => `<a href="/allegati/${e(f)}" target="_blank" rel="noopener">${imgA(f)}</a>`).join("")}</div>` : ""}</div>` : ""}
    <div class="azioni-t no-stampa">${nav ? `<a class="b" href="${e(nav)}" target="_blank" rel="noopener">${ic("naviga", 18)} Vai</a>` : `<span></span>`}${tel ? `<a class="b" href="${e(tel)}">${ic("chiama", 18)} Chiama</a>` : `<span></span>`}${puoEsito ? `<button class="b ${x ? "" : "primo"}" type="button" data-esito="${e(g.id)}" data-tappa="${e(t.id)}">${ic(x ? "matita" : "spunta", 18)} ${x ? "Esito" : "Fatto"}</button>` : ""}</div></div></div>`;
}

/* ---------------- esito della tappa: firma, foto, incasso ---------------- */
function foglioEsito(gid, tid) {
  const g = doc(gid); if (!g) return; const t = g.dati.tappe.find((y) => y.id === tid); if (!t) return;
  const c = datiDi(t.cliente), x = doc(idEsito(gid, tid)), d = x?.dati || { stato: "fatto", motivo: "", nome: "", note: "", firma: "", foto: [], incassato: t.incasso || 0, gradi: null }, m = datiDi(g.dati.mezzo);
  apriFoglio(c?.nome || "Esito della tappa", `<form id="f-esito">
    <div class="scelte" role="radiogroup" aria-label="Com’è andata"><button type="button" data-st="fatto" aria-pressed="${d.stato === "fatto"}">${ic("spunta", 18)} ${t.tipo === "ritiro" ? "Ritirato" : "Consegnato"}</button><button type="button" data-st="problema" aria-pressed="${d.stato === "problema"}">${ic("avviso", 18)} Problema</button></div>
    <div data-se="problema" ${d.stato === "problema" ? "" : "hidden"}>${campo("Che cosa è successo?", sel("motivo", [["", "Scegli"], ...opz(MOTIVI)], d.motivo))}</div>
    ${campo(t.tipo === "ritiro" ? "Chi ha consegnato la merce" : "Chi ha ricevuto la merce", inp("nome", d.nome, 'maxlength="60" autocomplete="off" placeholder="Nome e cognome"'))}
    <div class="campo" data-se="fatto" ${d.stato === "fatto" ? "" : "hidden"}>Firma${d.firma ? ` <small>Già firmata: per cambiarla firma di nuovo</small>${imgA(d.firma, "allegato firma")}` : ""}<div class="firma-box"><canvas id="firma" aria-label="Riquadro per la firma"></canvas><span class="linea"></span><button type="button" class="b piccolo pulisci" data-pulisci>Pulisci</button></div></div>
    ${campoFoto(d.foto, 4, "Foto (merce, DDT firmato, danni)")}
    ${t.incasso || d.incassato ? campo("Incassato", inp("incassato", centIn(d.incassato), 'inputmode="decimal" placeholder="0,00"'), t.incasso ? `Da incassare: ${euro(t.incasso)}` : "") : ""}
    ${m?.frigo ? campo("Temperatura del prodotto (°C)", inp("gradi", numIn(d.gradi), 'inputmode="decimal" placeholder="Es. 2,5"'), `Il vano deve stare tra ${numIn(m.tmin)} e ${numIn(m.tmax)} °C`) : ""}
    ${campo("Note", area("note", d.note, 'maxlength="300" placeholder="Facoltativo"'))}
    <div class="azioni riga"><button class="b primo grande" style="flex:1" type="submit">Salva l’esito</button>${x && (capo() || x.autore === st.io.id) ? `<button class="b rosso" type="button" data-elimina aria-label="Togli l’esito">${ic("cestino", 22)}</button>` : ""}</div></form>`);
  const f = $("#f-esito"), pad = firma($("#firma"));
  let stato = d.stato;
  f.addEventListener("click", (y) => {
    const s = y.target.closest("[data-st]"); if (s) { stato = s.dataset.st; f.querySelectorAll("[data-st]").forEach((b) => b.setAttribute("aria-pressed", String(b === s))); f.querySelectorAll("[data-se]").forEach((b) => { b.hidden = b.dataset.se !== stato; }); if (stato === "fatto") pad.ridimensiona(); }
    if (y.target.closest("[data-pulisci]")) pad.pulisci();
    if (y.target.closest("[data-elimina]") && confirm("Togliere l’esito di questa tappa?")) { togli(x.id); chiudiFoglio(); vistaGiro(new URLSearchParams("id=" + gid)); }
  });
  f.onsubmit = async (y) => {
    y.preventDefault(); if (stato === "problema" && !f.motivo.value) { brindisi("Scegli che cosa è successo", "male"); return; }
    const bot = f.querySelector("[type=submit]"); bot.disabled = true;
    try {
      let idFirma = d.firma; if (stato === "fatto" && !pad.vuota()) { const b = await pad.blob(); if (b) idFirma = await salvaBlob(b, "image/png"); }
      const g2 = f.gradi ? leggiNum(f.gradi.value) : null, pos = await dovesono();
      metti("esito", { giro: gid, tappa: tid, stato, motivo: stato === "problema" ? f.motivo.value : "", ora: x?.dati.ora || Date.now(), nome: f.nome.value.trim(), note: f.note.value.trim(), firma: stato === "fatto" ? idFirma : "", foto: fotoDa(f), incassato: f.incassato ? leggiEuro(f.incassato.value) : 0, pos: pos || x?.dati.pos || null, gradi: g2 }, idEsito(gid, tid));
      chiudiFoglio(); brindisi(stato === "fatto" ? "Tappa fatta" : "Problema segnalato a chi gestisce"); vistaGiro(new URLSearchParams("id=" + gid));
      if (stato === "fatto" && g2 !== null && datiDi(g.dati.mezzo)?.frigo) metti("temperatura", { ora: Date.now(), mezzo: g.dati.mezzo, giro: gid, gradi: g2, nota: "Alla consegna: " + (c?.nome || "") });
    } catch (er) { brindisi(er.message, "male"); bot.disabled = false; }
  };
}

/* ---------------- prepara o modifica un giro ---------------- */
let bozza = null;
export function foglioGiro(id, copia) {
  const g = id ? doc(id) : null; if (g && !puoiGiro(g)) return;
  bozza = g ? structuredClone(g.dati) : { nome: "", data: oggiG(), autista: capo() ? "" : st.io.id, mezzo: "", partenza: "", note: "", tappe: [] };
  if (copia) { bozza.data = spostaG(bozza.data, 1); bozza.tappe = bozza.tappe.map((t) => ({ ...t, id: rnd(10) })); }
  disegnaBozza(copia ? null : id);
}
function disegnaBozza(id) {
  const b = bozza, cl = clienti();
  apriFoglio(id ? "Modifica il giro" : "Nuovo giro", `<form id="f-giro">
    ${campo("Nome del giro", inp("nome", b.nome, 'maxlength="60" required placeholder="Es. Giro Palermo nord"'))}
    <div class="due-c">${campo("Data", inp("data", b.data, 'type="date" required'))}${campo("Partenza", inp("partenza", b.partenza, 'type="time"'))}</div>
    ${capo() ? campo("Autista", sel("autista", [["", "Da assegnare"], ...persone().map((p) => [p.id, p.nome])], b.autista)) : ""}
    ${campo("Mezzo", sel("mezzo", mezziOpz(), b.mezzo))}
    ${campo("Note per l’autista", area("note", b.note, 'maxlength="400"'))}
    <div class="gruppo-tit">Tappe (${b.tappe.length})</div>
    <div class="elenco" id="bozza-tappe">${b.tappe.map((t, i) => { const c = datiDi(t.cliente); return `<div class="voce"><span class="ic" style="font:400 17px var(--titolo)">${i + 1}</span><span class="tx"><b>${e(c?.nome || "Cliente?")}</b><small class="uno">${e(TIPI_TAPPA[t.tipo])}${t.dalle ? " · " + e(t.dalle) : ""}${t.colli ? ` · ${t.colli} colli` : ""}${t.merce ? " · " + e(t.merce) : ""}</small></span><span class="riga" style="gap:4px;flex-wrap:nowrap"><button class="b piccolo" type="button" data-su="${i}" aria-label="Sposta su" ${i ? "" : "disabled"}>${ic("su", 18)}</button><button class="b piccolo" type="button" data-tappa-mod="${i}" aria-label="Modifica la tappa">${ic("matita", 18)}</button></span></div>`; }).join("") || `<p class="piccolo">Aggiungi le tappe nell’ordine del giro.</p>`}</div>
    <button class="b sole largo" type="button" data-tappa-mod="-1" style="margin-top:10px">${ic("piu", 20)} Aggiungi una tappa</button>
    ${!cl.length ? `<p class="nota attenzione" style="margin-top:12px">Prima aggiungi i clienti e i fornitori nella sezione Clienti.</p>` : ""}
    <div class="azioni riga"><button class="b primo grande" style="flex:1" type="submit">Salva il giro</button>${id && (capo() || doc(id)?.autore === st.io.id) ? `<button class="b rosso" type="button" data-elimina aria-label="Elimina il giro">${ic("cestino", 22)}</button>` : ""}</div></form>`);
  const f = $("#f-giro"), leggi = () => { b.nome = f.nome.value; b.data = f.data.value; b.partenza = f.partenza.value; b.autista = f.autista ? f.autista.value : st.io.id; b.mezzo = f.mezzo.value; b.note = f.note.value; };
  f.addEventListener("click", (x) => {
    const su = x.target.closest("[data-su]"), mod = x.target.closest("[data-tappa-mod]");
    if (su) { leggi(); const i = +su.dataset.su; [b.tappe[i - 1], b.tappe[i]] = [b.tappe[i], b.tappe[i - 1]]; disegnaBozza(id); }
    else if (mod) { leggi(); foglioTappa(+mod.dataset.tappaMod, id); }
    else if (x.target.closest("[data-elimina]") && confirm("Eliminare questo giro e i suoi esiti?")) { for (const es of lista("esito").filter((y) => y.dati.giro === id)) togli(es.id); togli(id); chiudiFoglio(); brindisi("Giro eliminato"); vai("#giri"); }
  });
  f.onsubmit = (x) => {
    x.preventDefault(); leggi(); if (!b.nome.trim()) { brindisi("Scrivi il nome del giro", "male"); return; }
    const d = metti("giro", { ...b, nome: b.nome.trim() }, id || undefined); chiudiFoglio(); brindisi("Giro salvato");
    if (location.hash.startsWith("#giro?")) vistaGiro(new URLSearchParams("id=" + d.id)); else vai("#giro?id=" + d.id);
  };
}
function foglioTappa(i, idGiro, presa) {
  const t = presa || (i >= 0 ? bozza.tappe[i] : { id: rnd(10), cliente: "", tipo: "consegna", dalle: "", alle: "", colli: 0, pallet: 0, kg: 0, merce: "", ddt: "", incasso: 0, note: "" });
  apriFoglio(i >= 0 ? `Tappa ${i + 1}` : "Nuova tappa", `<form id="f-tappa">
    ${campo("Cliente o fornitore", sel("cliente", [["", "Scegli"], ...clienti().map((c) => [c.id, `${c.dati.nome}${c.dati.citta ? " · " + c.dati.citta : ""}`])], t.cliente, "required"))}
    <button class="b fantasma" type="button" data-nuovo-cl style="margin:-6px 0 8px">${ic("piu", 18)} Nuovo cliente o fornitore</button>
    <div class="scelte" role="radiogroup">${opz(TIPI_TAPPA).map(([k, n]) => `<button type="button" data-tt="${k}" aria-pressed="${t.tipo === k}">${n}</button>`).join("")}</div>
    <div class="due-c">${campo("Dalle", inp("dalle", t.dalle, 'type="time"'))}${campo("Alle", inp("alle", t.alle, 'type="time"'))}</div>
    <div class="tre-c">${campo("Colli", inp("colli", t.colli || "", 'inputmode="numeric" maxlength="4"'))}${campo("Pallet", inp("pallet", t.pallet || "", 'inputmode="numeric" maxlength="2"'))}${campo("Kg", inp("kg", t.kg || "", 'inputmode="numeric" maxlength="5"'))}</div>
    ${campo("Merce", inp("merce", t.merce, 'maxlength="120" placeholder="Es. 12 casse pesce fresco"'))}
    <div class="due-c">${campo("N. DDT", inp("ddt", t.ddt, 'maxlength="30"'))}${campo("Da incassare (€)", inp("incasso", centIn(t.incasso), 'inputmode="decimal" placeholder="0,00"'))}</div>
    ${campo("Note", area("note", t.note, 'maxlength="300"'))}
    <div class="azioni riga"><button class="b fantasma" type="button" data-indietro>${ic("sx", 20)}</button><button class="b primo grande" style="flex:1" type="submit">${i >= 0 ? "Fatto" : "Aggiungi"}</button>${i >= 0 ? `<button class="b rosso" type="button" data-togli-tappa aria-label="Togli la tappa">${ic("cestino", 22)}</button>` : ""}</div></form>`);
  const f = $("#f-tappa"); let tipo = t.tipo;
  f.addEventListener("click", (x) => {
    const tt = x.target.closest("[data-tt]"); if (tt) { tipo = tt.dataset.tt; f.querySelectorAll("[data-tt]").forEach((b) => b.setAttribute("aria-pressed", String(b === tt))); }
    if (x.target.closest("[data-indietro]")) disegnaBozza(idGiro);
    if (x.target.closest("[data-togli-tappa]")) { bozza.tappe.splice(i, 1); disegnaBozza(idGiro); }
    if (x.target.closest("[data-nuovo-cl]")) { leggiT(); import("./v-anag.js").then((m) => m.foglioCliente(null, (nuovo) => { t.cliente = nuovo; foglioTappa(i, idGiro, t); }, () => foglioTappa(i, idGiro, t))); }
  });
  const leggiT = () => Object.assign(t, { cliente: f.cliente.value || t.cliente, tipo, dalle: f.dalle.value, alle: f.alle.value, colli: +f.colli.value || 0, pallet: +f.pallet.value || 0, kg: +f.kg.value || 0, merce: f.merce.value.trim(), ddt: f.ddt.value.trim(), incasso: leggiEuro(f.incasso.value), note: f.note.value.trim() });
  f.onsubmit = (x) => { x.preventDefault(); leggiT(); if (!t.cliente) { brindisi("Scegli il cliente", "male"); return; } if (i < 0 && !bozza.tappe.includes(t)) bozza.tappe.push(t); disegnaBozza(idGiro); };
  if (t.cliente) f.cliente.value = t.cliente;
}

/* ---------------- tocchi ---------------- */
document.addEventListener("click", (x) => {
  const t = (s) => x.target.closest(s); let b;
  if ((b = t("[data-esito]"))) foglioEsito(b.dataset.esito, b.dataset.tappa);
  else if ((b = t("[data-modifica-giro]"))) foglioGiro(b.dataset.modificaGiro);
  else if ((b = t("[data-duplica]"))) foglioGiro(b.dataset.duplica, true);
  else if (t("[data-stampa]")) print();
});
