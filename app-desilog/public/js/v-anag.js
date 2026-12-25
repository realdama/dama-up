/* DamaLog · CLIENTI e FORNITORI (li vedono e aggiornano tutti; li elimina solo chi gestisce) e MEZZI (scadenze, km, consumi,
   controlli, temperature, problemi aperti; li aggiunge e modifica chi gestisce). */
import { $, e, st, capo, ic, api, lista, doc, metti, togli, oggiG, dataBella, dataCorta, oraHM, gData, kmF, euro, apriFoglio, chiudiFoglio, campo, sel, inp, area, opz, datiDi, indirizzoDi, navigaUrl, telUrl, brindisi, vai, nomeDi, kmAttuali, dovesono, mappaPos, leggiNum, numIn, quando } from "./base.js";
import { TIPI_CLIENTE, TIPI_MEZZO, SCADENZE, VOCI, PROBLEMI, CARBURANTI, FREDDO, FREDDO_DI, PIATTAFORME, INCIDENTI, STATI_INCIDENTE } from "./voci.js";
import { daSistemare, danniDi, danniVisti, rigaRotta } from "./v-controlli.js";
import { esitiDi } from "./v-turno.js";

/* ================= CLIENTI ================= */
let cercaC = "", tipoC = "tutti";
export function vistaClienti() {
  const v = $("#v-clienti");
  if (!v.querySelector("#cerca-cl")) {
    v.innerHTML = `<h1 id="t-clienti">Clienti e <em>fornitori</em></h1>
    <div class="cerca">${ic("occhio", 20)}<input class="in" id="cerca-cl" type="search" placeholder="Cerca per nome, città, telefono" autocomplete="off" aria-label="Cerca"></div>
    <div class="filtri" id="tipo-cl"></div><div id="elenco-cl"></div>`;
    $("#cerca-cl").addEventListener("input", (x) => { cercaC = x.target.value; elencoClienti(); });
    v.onclick = (x) => { const b = x.target.closest("[data-tc]"); if (b) { tipoC = b.dataset.tc; elencoClienti(); } };
  }
  $("#cerca-cl").value = cercaC; elencoClienti();
}
function elencoClienti() {
  const q = cercaC.trim().toLowerCase(), tutti = lista("cliente");
  const l = tutti.filter((c) => (tipoC === "tutti" || c.dati.tipo === tipoC || c.dati.tipo === "entrambi") && (!q || [c.dati.nome, c.dati.citta, c.dati.telefono, c.dati.referente, c.dati.indirizzo].join(" ").toLowerCase().includes(q))).sort((a, b) => a.dati.nome.localeCompare(b.dati.nome));
  $("#tipo-cl").innerHTML = [["tutti", `Tutti · ${tutti.length}`], ["cliente", "Clienti"], ["fornitore", "Fornitori"], ["piattaforma", "Piattaforme"]].map(([k, n]) => `<button type="button" data-tc="${k}" aria-pressed="${tipoC === k}">${n}</button>`).join("");
  $("#elenco-cl").innerHTML = l.length ? `<div class="elenco">${l.map((c) => `<button class="voce" type="button" data-cliente="${e(c.id)}" style="--c:${c.dati.tipo === "fornitore" ? "#8fd3ff" : c.dati.tipo === "piattaforma" ? "var(--giallo)" : "var(--main)"}"><span class="ic">${ic(c.dati.tipo === "fornitore" ? "pacco" : c.dati.tipo === "piattaforma" ? "fiocco" : "clienti")}</span><span class="tx"><b>${e(c.dati.nome)}</b><small class="uno">${e([c.dati.citta, c.dati.telefono].filter(Boolean).join(" · ") || TIPI_CLIENTE[c.dati.tipo])}</small></span>${c.dati.tipo !== "cliente" ? `<span class="etichetta">${c.dati.tipo === "fornitore" ? "Fornitore" : "Cli+For"}</span>` : ""}</button>`).join("")}</div>`
    : `<div class="vuoto">${ic("clienti", 34)}${tutti.length ? "Nessun risultato." : "Ancora nessun cliente. Tocca + per aggiungere il primo."}</div>`;
}
export function schedaCliente(id) {
  const c = doc(id); if (!c) return; const d = c.dati, nav = navigaUrl(d), tel = telUrl(d.telefono);
  const storia = lista("esito").filter((x) => { const g = doc(x.dati.giro); return g?.dati.tappe.some((t) => t.id === x.dati.tappa && t.cliente === id); }).sort((a, b) => b.dati.ora - a.dati.ora).slice(0, 8);
  apriFoglio(d.nome, `<div>
    <p><span class="etichetta ${d.tipo === "fornitore" ? "blu" : d.tipo === "piattaforma" ? "giallo" : "lime"}">${e(TIPI_CLIENTE[d.tipo] || "")}</span></p>
    ${indirizzoDi(d) ? `<p>${ic("pin", 18)} ${e(indirizzoDi(d))}</p>` : ""}${d.orari ? `<p>${ic("orologio", 18)} ${e(d.orari)}</p>` : ""}${d.referente ? `<p>${ic("persona", 18)} ${e(d.referente)}</p>` : ""}
    ${d.telefono ? `<p>${ic("chiama", 18)} ${e(d.telefono)}</p>` : ""}${d.email ? `<p>✉ <a href="mailto:${e(d.email)}">${e(d.email)}</a></p>` : ""}${d.piva ? `<p class="piccolo">P. IVA ${e(d.piva)}</p>` : ""}
    ${d.note ? `<p class="nota">${e(d.note)}</p>` : ""}
    <div class="riga" style="margin:12px 0">${nav ? `<a class="b primo" href="${e(nav)}" target="_blank" rel="noopener">${ic("naviga", 20)} Portami qui</a>` : ""}${tel ? `<a class="b" href="${e(tel)}">${ic("chiama", 20)} Chiama</a>` : ""}<button class="b" type="button" data-mod-cliente="${e(id)}">${ic("matita", 20)} Modifica</button></div>
    ${storia.length ? `<div class="gruppo-tit">Ultime consegne</div><div class="elenco">${storia.map((x) => `<a class="voce" href="#giro?id=${e(x.dati.giro)}" style="--c:${x.dati.stato === "fatto" ? "var(--ok)" : "var(--male)"}"><span class="ic">${ic(x.dati.stato === "fatto" ? "spunta" : "avviso")}</span><span class="tx"><b>${e(dataBella(gData(x.dati.ora)))} · ${oraHM(x.dati.ora)}</b><small>${e(nomeDi(x.autore))}${x.dati.nome ? " · " + e(x.dati.nome) : ""}</small></span></a>`).join("")}</div>` : ""}
    <p class="piccolo" style="margin-top:12px">Aggiornato ${e(quando(c.agg))}${c.autore ? " · aggiunto da " + e(nomeDi(c.autore)) : ""}</p></div>`);
}
export function foglioCliente(id, fatto, indietro) {
  const c = id ? doc(id) : null, d = c?.dati || { nome: "", tipo: "cliente", indirizzo: "", citta: "", cap: "", provincia: "", telefono: "", email: "", referente: "", orari: "", piva: "", note: "", pos: null };
  let pos = d.pos;
  apriFoglio(id ? "Modifica" : "Nuovo cliente o fornitore", `<form id="f-cliente">
    ${!id ? `<div class="riga" style="flex-wrap:wrap;margin-bottom:6px">${PIATTAFORME.map((p, i) => `<button class="b piccolo" type="button" data-modello="${i}">${ic("fiocco", 18)} ${e(p.nome.split(" · ")[0])}</button>`).join("")}</div>` : ""}
    ${campo("Nome o ragione sociale", inp("nome", d.nome, 'maxlength="60" required autocomplete="off"'))}
    ${campo("È un", sel("tipo", opz(TIPI_CLIENTE), d.tipo))}
    ${campo("Indirizzo", inp("indirizzo", d.indirizzo, 'maxlength="120" autocomplete="off" placeholder="Via e numero"'))}
    <div class="tre-c" style="grid-template-columns:2fr 1fr 1fr">${campo("Città", inp("citta", d.citta, 'maxlength="60"'))}${campo("CAP", inp("cap", d.cap, 'maxlength="10" inputmode="numeric"'))}${campo("Prov.", inp("provincia", d.provincia, 'maxlength="4"'))}</div>
    <div class="campo">Posizione sulla mappa<small>Per arrivare al punto esatto (ingresso merci, banchina) e per il mappamondo</small><div class="riga" style="margin-top:6px;flex-wrap:wrap"><button class="b piccolo" type="button" data-pos-qui>${ic("pin", 18)} Sono qui adesso</button><button class="b piccolo" type="button" data-pos-cerca>${ic("cerca", 18)} Dall’indirizzo</button><span class="piccolo" id="pos-t">${pos ? `<a href="${e(mappaPos(pos))}" target="_blank" rel="noopener">Salvata</a> · <button class="b fantasma" type="button" data-pos-via style="min-height:0;padding:0">togli</button>` : "Non salvata"}</span></div></div>
    <div class="due-c">${campo("Telefono", inp("telefono", d.telefono, 'type="tel" maxlength="30"'))}${campo("Referente", inp("referente", d.referente, 'maxlength="60"'))}</div>
    ${campo("Orari per consegne e ritiri", inp("orari", d.orari, 'maxlength="80" placeholder="Es. lun-sab 5:00-11:00"'))}
    <div class="due-c">${campo("Email", inp("email", d.email, 'type="email" maxlength="80"'))}${campo("P. IVA", inp("piva", d.piva, 'maxlength="20"'))}</div>
    ${campo("Note per gli autisti", area("note", d.note, 'maxlength="400" placeholder="Es. citofono 3, scarico dal retro, chiedere di Mario"'))}
    <div class="azioni riga">${indietro ? `<button class="b fantasma" type="button" data-indietro>${ic("sx", 20)}</button>` : ""}<button class="b primo grande" style="flex:1" type="submit">Salva</button>${id && capo() ? `<button class="b rosso" type="button" data-elimina aria-label="Elimina">${ic("cestino", 22)}</button>` : ""}</div></form>`);
  const f = $("#f-cliente");
  f.addEventListener("click", async (x) => {
    if (x.target.closest("[data-pos-qui]")) { brindisi("Cerco la posizione…"); const p = await dovesono(true); if (p) { pos = p; $("#pos-t").textContent = "Salvata (" + p.lat.toFixed(4) + ", " + p.lon.toFixed(4) + ")"; } else brindisi("Posizione non disponibile: controlla i permessi", "male"); }
    if (x.target.closest("[data-pos-via]")) { pos = null; $("#pos-t").textContent = "Non salvata"; }
    const mo = x.target.closest("[data-modello]"); if (mo) { const p = PIATTAFORME[+mo.dataset.modello]; for (const k of ["nome", "indirizzo", "citta", "cap", "provincia", "note"]) f[k].value = p[k] || ""; f.tipo.value = "piattaforma"; }
    if (x.target.closest("[data-pos-cerca]")) {
      const q = [f.indirizzo.value, [f.cap.value, f.citta.value].filter(Boolean).join(" "), f.provincia.value].filter((y) => y.trim()).join(", "); if (q.length < 5) { brindisi("Scrivi prima l’indirizzo", "male"); return; }
      try { const r = (await api("GET", "/api/dati/luogo?q=" + encodeURIComponent(q))).risultati[0]; if (!r) { brindisi("Indirizzo non trovato: prova senza il numero civico", "male"); return; } pos = { lat: r.lat, lon: r.lon }; $("#pos-t").textContent = "Trovata: " + (r.completo || r.nome).slice(0, 80); }
      catch (er) { brindisi(er.message, "male"); }
    }
    if (x.target.closest("[data-indietro]")) indietro();
    if (x.target.closest("[data-elimina]")) { const usati = lista("giro").filter((g) => g.dati.data >= oggiG() && g.dati.tappe.some((t) => t.cliente === id)).length; if (confirm(usati ? `È in ${usati} giri in programma. Eliminare comunque?` : "Eliminare questo cliente?")) { togli(id); chiudiFoglio(); brindisi("Eliminato"); } }
  });
  f.onsubmit = (x) => {
    x.preventDefault(); const v = Object.fromEntries(new FormData(f)); if (!v.nome.trim()) return;
    const n = metti("cliente", { ...v, nome: v.nome.trim(), pos }, id || undefined); brindisi("Salvato");
    if (fatto) fatto(n.id); else chiudiFoglio();
  };
}

/* ================= MEZZI ================= */
const giorniA = (g) => Math.round((Date.parse(g + "T12:00") - Date.parse(oggiG() + "T12:00")) / 864e5);
export function prossimaScadenza(m) { let best = null; for (const [k, g] of Object.entries(m.scadenze || {})) if (g && (!best || g < best.g)) best = { k, g, n: giorniA(g) }; return best; }
const chipScad = (s) => (!s ? "" : `<span class="etichetta ${s.n < 0 ? "no" : s.n <= 30 ? "forse" : ""}">${s.n < 0 ? "Scaduta" : s.n === 0 ? "Oggi" : s.n + " gg"} · ${e(SCADENZE[s.k])}</span>`);
export function vistaMezzi() {
  const v = $("#v-mezzi"), l = lista("mezzo").sort((a, b) => (b.dati.attivo !== false) - (a.dati.attivo !== false) || a.dati.nome.localeCompare(b.dati.nome));
  v.innerHTML = `<h1 id="t-mezzi">I <em>mezzi</em></h1>
  ${l.length ? `<div class="elenco">${l.map((m) => { const d = m.dati, s = prossimaScadenza(d), aperti = lista("problema").filter((p) => p.dati.mezzo === m.id && p.dati.stato !== "risolto").length; return `<a class="voce ${d.attivo === false ? "spenta" : ""}" href="#mezzo?id=${e(m.id)}" style="--c:${d.frigo ? "#8fd3ff" : "var(--main)"}"><span class="ic">${ic(d.frigo ? "termometro" : "camion")}</span><span class="tx"><b>${e(d.nome)}${d.targa ? ` <span class="etichetta">${e(d.targa)}</span>` : ""}</b><small>${e(TIPI_MEZZO[d.tipo])} · ${kmF(kmAttuali(m.id))}${aperti ? ` · <span style="color:var(--rosso)">${aperti} problem${aperti === 1 ? "a" : "i"}</span>` : ""}</small>${s ? `<small style="margin-top:4px">${chipScad(s)}</small>` : ""}</span></a>`; }).join("")}</div>`
    : `<div class="vuoto">${ic("camion", 34)}${capo() ? "Aggiungi il primo mezzo con il +." : "Chi gestisce non ha ancora aggiunto mezzi."}</div>`}`;
}
export function vistaMezzo(q) {
  const v = $("#v-mezzo"), m = doc(q.get("id"));
  if (!m) { v.innerHTML = `<h1 id="t-mezzo">Mezzo</h1><p class="vuoto">Questo mezzo non c’è più.</p><a class="b" href="#mezzi">Torna ai mezzi</a>`; return; }
  const d = m.dati, id = m.id, km = kmAttuali(id), scad = Object.entries(d.scadenze || {}).filter(([, g]) => g).sort((a, b) => a[1].localeCompare(b[1]));
  const rif = lista("rifornimento").filter((r) => r.dati.mezzo === id).sort((a, b) => b.dati.data.localeCompare(a.dati.data) || b.dati.km - a.dati.km);
  const consumo = consumoMedio(rif), contr = lista("controllo").filter((c) => c.dati.mezzo === id).sort((a, b) => b.dati.ora - a.dati.ora), temp = lista("temperatura").filter((c) => c.dati.mezzo === id).sort((a, b) => b.dati.ora - a.dati.ora), probl = lista("problema").filter((p) => p.dati.mezzo === id && p.dati.stato !== "risolto"), rotte = daSistemare(id), danni = danniDi(id), incid = lista("incidente").filter((x) => x.dati.mezzo === id).sort((a, b) => b.dati.ora - a.dati.ora);
  v.innerHTML = `<a class="b fantasma" href="#mezzi">${ic("sx", 20)} Mezzi</a>
  <h1 id="t-mezzo">${e(d.nome)}</h1>
  <div class="carta lime"><div class="riga fra"><div>${d.targa ? `<span class="etichetta lime" style="font-size:15px;padding:7px 10px">${e(d.targa)}</span> ` : ""}<span class="etichetta">${e(TIPI_MEZZO[d.tipo])}</span>${d.frigo ? ` <span class="etichetta blu">Frigo ${numIn(d.tmin)}…${numIn(d.tmax)} °C</span>` : ""}${d.attivo === false ? ` <span class="etichetta no">Fermo</span>` : ""}</div>${capo() ? `<button class="b piccolo" type="button" data-mod-mezzo="${e(id)}">${ic("matita", 18)} Modifica</button>` : ""}</div>
    <div class="kpi" style="margin:14px 0 0"><div><b>${km ? km.toLocaleString("it-IT") : "—"}</b><small>Km</small></div><div class="lime"><b>${consumo ? consumo.toFixed(1).replace(".", ",") : "—"}</b><small>Km con un litro</small></div>${d.portata ? `<div><b>${d.portata.toLocaleString("it-IT")}</b><small>Portata kg</small></div>` : ""}${d.tagliandoKm ? `<div><b>${Math.max(0, d.tagliandoKm - km).toLocaleString("it-IT")}</b><small>Km al tagliando</small></div>` : ""}</div>
    ${d.note ? `<p class="nota" style="margin:12px 0 0">${e(d.note)}</p>` : ""}</div>
  <div class="veloci">${[["#controlli?nuovo=1&mezzo=" + id, "spunta", "Controllo"], ["#rifornimenti?nuovo=1&mezzo=" + id, "pompa", "Pieno"], ...(d.frigo ? [["#temperature?nuovo=1&mezzo=" + id, "termometro", "Gradi"]] : []), ["#problemi?nuovo=1&mezzo=" + id, "avviso", "Problema"], ["#incidente?nuovo=1&mezzo=" + id, "sirena", "Incidente"]].map(([h, i, n]) => `<a class="b" href="${h}">${ic(i, 24)}${n}</a>`).join("")}</div>
  ${rotte.size ? `<div class="carta" style="border-color:color-mix(in srgb,var(--male) 50%,transparent)"><h3>Da sistemare</h3>${[...rotte].map(([k, o]) => rigaRotta(k, o)).join("")}</div>` : ""}
  ${probl.length ? `<div class="carta" style="border-color:color-mix(in srgb,var(--male) 50%,transparent)"><h3>Problemi aperti</h3><div class="elenco">${probl.map((p) => `<button class="voce" type="button" data-prob="${e(p.id)}" style="--c:var(--male)"><span class="ic">${ic("avviso")}</span><span class="tx"><b>${e(PROBLEMI[p.dati.tipo])}</b><small>${e(p.dati.testo)}</small></span></button>`).join("")}</div></div>` : ""}
  ${danni.length ? `<div class="carta"><h3>Danni sulla carrozzeria</h3>${danniVisti(d.tipo, danni)}</div>` : ""}
  ${incid.length ? `<div class="carta"><div class="riga fra"><h3 style="margin:0">Incidenti</h3><a class="b piccolo" href="#incidenti">Tutti</a></div><div class="elenco" style="margin-top:8px">${incid.slice(0, 4).map((x) => `<a class="voce" href="#incidente?id=${e(x.id)}" style="--c:${x.dati.stato === "chiuso" ? "var(--ok)" : "var(--male)"}"><span class="ic">${ic("sirena")}</span><span class="tx"><b>${e(INCIDENTI[x.dati.tipo])}</b><small>${e(dataBella(gData(x.dati.ora)))}, ${e(STATI_INCIDENTE[x.dati.stato].toLowerCase())}</small></span></a>`).join("")}</div></div>` : ""}
  <div class="carta"><h3>Scadenze</h3>${scad.length ? `<div class="scad-elenco">${scad.map(([k, g]) => { const n = giorniA(g); return `<div><span>${e(SCADENZE[k])}</span><span><b style="color:${n < 0 ? "var(--rosso)" : n <= 30 ? "var(--giallo)" : "var(--testo)"}">${n < 0 ? "scaduta il " : ""}${e(dataCorta(g))}</b>${n >= 0 ? ` <small class="piccolo">tra ${n} gg</small>` : ""}</span></div>`; }).join("")}</div>` : `<p class="piccolo">Nessuna scadenza segnata.${capo() ? " Aggiungile con Modifica: DamaLog avvisa 30, 7 e 1 giorno prima." : ""}</p>`}</div>
  <div class="carta"><div class="riga fra"><h3 style="margin:0">Rifornimenti</h3><a class="b piccolo" href="#rifornimenti">Tutti</a></div>${rif.length ? `<table class="tab-dati" style="margin-top:8px"><tbody>${rif.slice(0, 6).map((r) => `<tr><td>${e(dataCorta(r.dati.data))}</td><td>${e(CARBURANTI[r.dati.tipo])}${r.dati.pieno ? " · pieno" : ""}</td><td class="n">${r.dati.litri ? numIn(r.dati.litri) + " l" : ""}</td><td class="n">${r.dati.importo ? euro(r.dati.importo) : ""}</td></tr>`).join("")}</tbody></table>` : `<p class="piccolo" style="margin-top:8px">Nessun rifornimento.</p>`}</div>
  <div class="carta"><div class="riga fra"><h3 style="margin:0">Controlli</h3><a class="b piccolo" href="#controlli">Tutti</a></div>${contr.length ? `<div class="elenco" style="margin-top:8px">${contr.slice(0, 4).map((c) => { const no = Object.values(c.dati.voci).filter((x) => x === "no").length; return `<button class="voce" type="button" data-contr="${e(c.id)}" style="--c:${no ? "var(--male)" : "var(--ok)"}"><span class="ic">${ic(no ? "avviso" : "spunta")}</span><span class="tx"><b>${e(dataBella(gData(c.dati.ora)))} alle ${oraHM(c.dati.ora)}</b><small>${e(nomeDi(c.autore))}, ${no ? `${no} da sistemare` : "tutto a posto"}</small></span></button>`; }).join("")}</div>` : `<p class="piccolo" style="margin-top:8px">Nessun controllo.</p>`}</div>
  ${d.frigo ? `<div class="carta"><div class="riga fra"><h3 style="margin:0">Temperature</h3><a class="b piccolo" href="#temperature">Tutte</a></div>${temp.length ? `<table class="tab-dati" style="margin-top:8px"><tbody>${temp.slice(0, 8).map((t) => { const fuori = t.dati.gradi > d.tmax || t.dati.gradi < d.tmin; return `<tr><td>${e(dataCorta(gData(t.dati.ora)))} ${oraHM(t.dati.ora)}</td><td>${e(nomeDi(t.autore))}</td><td class="n" style="color:${fuori ? "var(--rosso)" : "var(--verde)"}">${numIn(t.dati.gradi)} °C</td></tr>`; }).join("")}</tbody></table>` : `<p class="piccolo" style="margin-top:8px">Nessuna misura.</p>`}</div>` : ""}`;
}
function consumoMedio(rif) {
  // km fatti con un litro, tra due pieni (si contano i litri messi dopo il primo pieno)
  const l = rif.filter((r) => r.dati.km && r.dati.litri && ["gasolio", "benzina", "gpl", "metano", "gnl"].includes(r.dati.tipo)).sort((a, b) => a.dati.km - b.dati.km), pieni = l.map((r, i) => (r.dati.pieno ? i : -1)).filter((i) => i >= 0);
  if (pieni.length < 2) return 0; const a = pieni[0], b = pieni[pieni.length - 1], km = l[b].dati.km - l[a].dati.km, litri = l.slice(a + 1, b + 1).reduce((s, r) => s + r.dati.litri, 0);
  return km > 0 && litri > 0 ? km / litri : 0;
}
export function foglioMezzo(id) {
  if (!capo()) return; const m = id ? doc(id) : null, d = m?.dati || { nome: "", targa: "", tipo: "furgone", frigo: false, tmin: 0, tmax: 4, km: 0, tagliandoKm: 0, portata: 0, scadenze: {}, note: "", attivo: true };
  apriFoglio(id ? "Modifica il mezzo" : "Nuovo mezzo", `<form id="f-mezzo">
    <div class="due-c">${campo("Nome", inp("nome", d.nome, 'maxlength="40" required placeholder="Es. Iveco 1"'))}${campo("Targa", inp("targa", d.targa, 'maxlength="10" autocapitalize="characters" placeholder="AB123CD"'))}</div>
    <div class="due-c">${campo("Tipo", sel("tipo", opz(TIPI_MEZZO), d.tipo))}${campo("Portata (kg)", inp("portata", d.portata || "", 'inputmode="numeric" maxlength="5"'))}</div>
    <label class="interruttore">Vano frigo<small>Temperature controllate (catena del freddo)</small><input type="checkbox" name="frigo" ${d.frigo ? "checked" : ""}></label>
    <div data-frigo ${d.frigo ? "" : "hidden"}>${campo("Merce che porta di solito", sel("freddo", [["", "Scegli: imposta i limiti di legge"], ...opz(FREDDO_DI)], d.freddo || ""))}</div>
    <div class="due-c" data-frigo ${d.frigo ? "" : "hidden"}>${campo("Minima °C", inp("tmin", numIn(d.tmin), 'inputmode="decimal"'))}${campo("Massima °C", inp("tmax", numIn(d.tmax), 'inputmode="decimal"'))}</div>
    <p class="piccolo" data-frigo id="legge-mezzo" ${d.frigo ? "" : "hidden"}>${e(FREDDO[d.freddo]?.legge || "Pesce fresco: tra 0 e +2 °C, vicino al ghiaccio che fonde. Congelati e surgelati: −18 °C o meno.")}</p>
    <div class="due-c">${campo("Km attuali", inp("km", d.km || "", 'inputmode="numeric" maxlength="8"'))}${campo("Tagliando a km", inp("tagliandoKm", d.tagliandoKm || "", 'inputmode="numeric" maxlength="8"'))}</div>
    <div class="gruppo-tit">Scadenze</div>
    <div class="due-c">${Object.entries(SCADENZE).map(([k, n]) => campo(n, inp("s_" + k, d.scadenze?.[k] || "", 'type="date"'))).join("")}</div>
    <div class="gruppo-tit">Assicurazione</div><p class="piccolo">Servono per il modulo blu: chi guida li trova pronti nella scheda dell’incidente.</p>
    <div class="due-c">${campo("Compagnia", inp("assicurazione", d.assicurazione || "", 'maxlength="60"'))}${campo("Numero di polizza", inp("polizza", d.polizza || "", 'maxlength="40"'))}</div>
    ${campo("Telefono del soccorso stradale", inp("soccorso", d.soccorso || "", 'type="tel" maxlength="30"'))}
    ${campo("Note", area("note", d.note, 'maxlength="300"'))}
    <label class="interruttore">In servizio<small>Spegnilo se il mezzo è fermo o venduto</small><input type="checkbox" name="attivo" ${d.attivo !== false ? "checked" : ""}></label>
    <div class="azioni riga"><button class="b primo grande" style="flex:1" type="submit">Salva</button>${id ? `<button class="b rosso" type="button" data-elimina aria-label="Elimina">${ic("cestino", 22)}</button>` : ""}</div></form>`);
  const f = $("#f-mezzo");
  f.frigo.onchange = () => f.querySelectorAll("[data-frigo]").forEach((x) => { x.hidden = !f.frigo.checked; });
  f.freddo.onchange = () => { const fr = FREDDO[f.freddo.value]; if (!fr) return; $("#legge-mezzo").textContent = fr.legge; if (fr.min !== null) f.tmin.value = numIn(fr.min); if (fr.max !== null) f.tmax.value = numIn(fr.max); };
  f.querySelector("[data-elimina]")?.addEventListener("click", () => { if (confirm("Eliminare il mezzo? Turni, rifornimenti e controlli restano.")) { togli(id); chiudiFoglio(); vai("#mezzi"); } });
  f.onsubmit = (x) => {
    x.preventDefault(); const sc = {}; for (const k of Object.keys(SCADENZE)) sc[k] = f["s_" + k].value;
    const n = metti("mezzo", { nome: f.nome.value.trim(), targa: f.targa.value, tipo: f.tipo.value, frigo: f.frigo.checked, tmin: leggiNum(f.tmin.value) ?? 0, tmax: leggiNum(f.tmax.value) ?? 4, freddo: f.frigo.checked ? f.freddo.value : "", km: +f.km.value || 0, tagliandoKm: +f.tagliandoKm.value || 0, portata: +f.portata.value || 0, scadenze: sc, assicurazione: f.assicurazione.value.trim(), polizza: f.polizza.value.trim(), soccorso: f.soccorso.value.trim(), note: f.note.value.trim(), attivo: f.attivo.checked }, id || undefined);
    chiudiFoglio(); brindisi("Mezzo salvato"); if (!id) vai("#mezzo?id=" + n.id);
  };
}

document.addEventListener("click", (x) => {
  const t = (s) => x.target.closest(s); let b;
  if ((b = t("[data-cliente]"))) schedaCliente(b.dataset.cliente);
  else if ((b = t("[data-mod-cliente]"))) foglioCliente(b.dataset.modCliente);
  else if ((b = t("[data-mod-mezzo]"))) foglioMezzo(b.dataset.modMezzo);
});
export { esitiDi };
