/* DamaLog · TURNO: inizio e fine come in Dama Work, stati del cronotachigrafo (guida, altro lavoro, pausa, disponibilità),
   pausa dopo 4 h 30, guida del giorno, della settimana e di due settimane, riposo. Più lo storico dei turni. */
import { $, e, st, capo, ic, lista, doc, metti, togli, oraHM, gData, oggiG, dataBella, dataCorta, orologio, kmF, dtLocale, daDtLocale, apriFoglio, chiudiFoglio, campo, sel, inp, area, mezziOpz, kmAttuali, mezzoNome, brindisi, vai, dovesono, nomeDi, persone, datiDi } from "./base.js";
import { conta, pezzi, guidaTra, inizioSettimana, durata, LIMITI, STATI, MIN, ORA, orario, ORARIO, lavoroTra, settimaneLavoro } from "./tempi.js";

const COL = { guida: "var(--main)", lavoro: "#8fd3ff", pausa: "#ffb020", disponibile: "#c4b5fd" };
const ICONE = { guida: "volante", lavoro: "chiave", pausa: "tazza", disponibile: "attesa" };
const BREVE = { guida: "Guida", lavoro: "Lavoro", pausa: "Pausa", disponibile: "Disponib." };
const DICE = { guida: "In guida", lavoro: "Altro lavoro", pausa: "In pausa", disponibile: "Disponibile" };
export const turniDi = (uid) => lista("turno").filter((t) => t.autore === uid).sort((a, b) => b.dati.inizio - a.dati.inizio);
export const aperto = (uid = st.io?.id) => turniDi(uid).find((t) => !t.dati.fine) || null;
const classe = (v, max, quasi = 0.85) => (v >= max ? "oltre" : v >= max * quasi ? "quasi" : "");
const pct = (v, max) => Math.min(100, (v / max) * 100).toFixed(1);
const ultimaFine = (uid, prima = Infinity) => Math.max(0, ...turniDi(uid).filter((t) => t.dati.fine && t.dati.fine <= prima).map((t) => t.dati.fine));
export const giriDelGiorno = (uid, g = oggiG()) => lista("giro").filter((x) => x.dati.data === g && (x.dati.autista === uid || (!x.dati.autista && x.autore === uid)));
export const pianoDi = (uid, g = oggiG()) => lista("piano").filter((p) => p.dati.persona === uid && p.dati.data === g);

function limite(titolo, v, max, dettaglio = "") {
  return `<div class="limite"><div class="riga"><span>${titolo}</span><b>${durata(v)} <small style="color:var(--testo2)">/ ${durata(max)}</small></b></div><div class="barra ${classe(v, max)}"><i style="width:${pct(v, max)}%"></i></div>${dettaglio ? `<div class="piccolo">${dettaglio}</div>` : ""}</div>`;
}
function lineaTempo(t, ora = Date.now()) {
  const p = pezzi(t.eventi, t.fine, ora), tot = Math.max(1, (t.fine || ora) - t.inizio);
  return `<div class="linea-tempo" role="img" aria-label="Come è andato il turno">${p.map((x) => `<i style="--c:${COL[x.s]};width:${(((x.b - x.a) / tot) * 100).toFixed(2)}%" title="${e(STATI[x.s])} ${oraHM(x.a)}–${oraHM(x.b)}"></i>`).join("")}</div>`;
}
const legenda = () => `<div class="legenda">${Object.keys(STATI).map((k) => `<span style="--c:${COL[k]}">${STATI[k]}</span>`).join("")}</div>`;

/** quanto serve ancora di pausa, se adesso si è in pausa */
function pausaInCorso(t, ora = Date.now()) {
  const p = pezzi(t.eventi, 0, ora), u = p[p.length - 1]; if (!u || u.s !== "pausa") return null;
  const prima = conta(t.eventi.filter((x) => x.t < u.a), u.a, u.a), serve = prima.primaParte ? LIMITI.pausa2 : LIMITI.pausa, fatta = ora - u.a;
  return { fatta, serve, inizio: u.a, valida: fatta >= serve, parte: !prima.primaParte && fatta >= LIMITI.pausa1 && fatta < LIMITI.pausa };
}

/* ---------------- la vista ---------------- */
export function vistaTurno() {
  const v = $("#v-turno"), me = st.io.id, t = aperto(me), ora = Date.now();
  const tutti = turniDi(me).map((x) => x.dati), sett = guidaTra(tutti, inizioSettimana(ora), ora, ora), due = guidaTra(tutti, inizioSettimana(ora) - 7 * 24 * ORA, ora, ora);
  const estese = giorniLunghi(tutti, ora);
  let h = "";
  if (!t) {
    const fine = ultimaFine(me), riposo = fine ? ora - fine : 0, pian = pianoDi(me), giri = giriDelGiorno(me);
    h += `<h1 id="t-turno">Pronto a <em>partire</em>?</h1>
    <div class="carta turno-carta lime"><div class="turno-stato" style="--colore:var(--testo2)"><i style="animation:none"></i> Fuori turno</div>
      <button class="inizia" type="button" data-inizia><span>${ic("play", 44, 2.6)}Inizia<br>turno</span></button>
      <p class="piccolo" style="margin:0">${new Date().toLocaleDateString("it-IT", { weekday: "long", day: "numeric", month: "long" })} · <span data-orologio>${oraHM(ora)}</span></p></div>`;
    if (pian.length || giri.length) h += `<div class="carta"><h3>Oggi per te</h3>${pian.map((p) => `<p>${ic("calendario", 18)} <b>${e(etichettaPiano(p.dati))}</b>${p.dati.mezzo ? " · " + e(mezzoNome(p.dati.mezzo)) : ""}${p.dati.nota ? `<br><span class="piccolo">${e(p.dati.nota)}</span>` : ""}</p>`).join("")}${giri.map((g) => `<p><a href="#giro?id=${e(g.id)}">${ic("rotta", 18)} ${e(g.dati.nome)}</a> · ${g.dati.tappe.length} ${g.dati.tappe.length === 1 ? "tappa" : "tappe"}${g.dati.partenza ? " · partenza " + e(g.dati.partenza) : ""}</p>`).join("")}</div>`;
    h += `<div class="carta"><h3>Tempi di guida</h3>
      ${fine ? `<div class="limite"><div class="riga"><span>Riposo dall’ultimo turno</span><b>${durata(riposo)}</b></div><div class="barra ${riposo >= LIMITI.riposo ? "" : riposo >= LIMITI.riposoRidotto ? "quasi" : "oltre"}"><i style="width:${pct(riposo, LIMITI.riposo)}%"></i></div><div class="piccolo">${riposo >= LIMITI.riposo ? "Riposo giornaliero completo (11 ore)." : riposo >= LIMITI.riposoRidotto ? "Riposo ridotto (almeno 9 ore): si può al massimo 3 volte tra due riposi settimanali." : `Mancano ${durata(LIMITI.riposoRidotto - riposo)} per il riposo ridotto di 9 ore.`}</div></div>` : ""}
      ${limite("Guida questa settimana", sett, LIMITI.settimana)}${limite("Guida in due settimane", due, LIMITI.dueSettimane)}
      ${(() => { const lw = lavoroTra(tutti, inizioSettimana(ora), ora, ora), sl = settimaneLavoro(tutti, ORARIO.settimaneMedia, ora); return limite("Lavoro questa settimana", lw, ORARIO.settimana, sl.settimane.length > 1 ? `Media delle ultime ${sl.settimane.length} settimane: <b>${durata(sl.media)}</b> (al massimo 48 ore, D.Lgs. 234/2007).` : "Al massimo 60 ore a settimana, 48 di media su 4 mesi (D.Lgs. 234/2007)."); })()}
      <p class="piccolo">Giornate da 10 ore di guida usate questa settimana: <b>${estese}</b> di 2.</p></div>`;
  } else {
    const d = t.dati, c = conta(d.eventi, 0, ora), pz = pausaInCorso(d, ora), stato = c.stato || "lavoro", ultimo = d.eventi[d.eventi.length - 1];
    const giri = giriDelGiorno(me, gData(d.inizio)), fine = ultimaFine(me, d.inizio), riposo = fine ? d.inizio - fine : 0;
    h += `<h1 id="t-turno">In <em>turno</em></h1>
    <div class="carta turno-carta lime" style="--colore:${COL[stato]}">
      <div class="turno-stato"><i></i> ${DICE[stato]} da <span data-dal="${ultimo.t}">${durata(ora - ultimo.t)}</span></div>
      <div class="cronometro" data-crono="${d.inizio}">${orologio(ora - d.inizio)}</div>
      <p class="piccolo" style="margin:0">Iniziato alle <b>${oraHM(d.inizio)}</b>${d.inizio < new Date().setHours(0, 0, 0, 0) ? " di " + dataCorta(gData(d.inizio)) : ""}${d.mezzo ? " · " + e(mezzoNome(d.mezzo)) : ""}${d.kmInizio ? " · " + kmF(d.kmInizio) : ""}</p>
      <div class="stati" role="group" aria-label="Che cosa stai facendo">${Object.keys(STATI).map((k) => `<button type="button" class="c-${k}" data-stato="${k}" aria-pressed="${stato === k}">${ic(ICONE[k], 26)}<span>${BREVE[k]}</span><b data-tot="${k}">${durata(c[k])}</b></button>`).join("")}</div>
      ${pz ? `<div class="limite"><div class="riga"><span>Pausa in corso</span><b>${durata(pz.fatta)} / ${durata(pz.serve)}</b></div><div class="barra ${pz.valida ? "" : "quasi"}"><i style="width:${pct(pz.fatta, pz.serve)}%"></i></div><div class="piccolo">${pz.valida ? "Pausa valida: il contatore delle 4 h 30 riparte da zero." : pz.parte ? "Hai fatto la prima parte (15 min): ora ne servono altri 30 in un’altra pausa, oppure arriva a 45." : `Ancora ${durata(pz.serve - pz.fatta)} per una pausa valida.`}</div></div>` : ""}
      ${limite("Guida senza pausa", c.blocco, LIMITI.blocco, c.blocco >= LIMITI.blocco ? `<b style="color:var(--rosso)">Fermati: serve una pausa di ${durata(c.pausaServe)}.</b>` : `Puoi guidare ancora <b>${durata(c.manca)}</b>, poi pausa di ${durata(c.pausaServe)}${c.primaParte ? " (hai già fatto i primi 15 min)" : ""}.`)}
      ${limite("Guida oggi", c.guida, c.guida > LIMITI.giorno ? LIMITI.giornoMax : LIMITI.giorno, c.guida > LIMITI.giorno ? "Oltre le 9 ore: si arriva a 10 al massimo due volte a settimana." : "")}
      ${(() => { const o = orario(d.eventi, 0, ora); return `${limite("Lavoro di fila", o.fila, ORARIO.fila, o.fila >= ORARIO.fila ? `<b style="color:var(--rosso)">Fermati almeno 15 minuti: dopo 6 ore di lavoro serve una pausa.</b>` : `Lavoro (guida e altro) dall’ultima pausa: entro ${durata(o.prossimaPausa)} una pausa di almeno 15 minuti.`)}${o.serve ? `<p class="piccolo">Pause fatte ${durata(o.pause)} su ${durata(o.serve)} che servono oggi${o.mancaPausa ? ` · mancano ${durata(o.mancaPausa)}` : " · a posto"}.</p>` : ""}${o.notte ? limite("Lavoro oggi (c’è lavoro notturno)", o.lavoro, ORARIO.notte, "Con lavoro tra mezzanotte e le 7 si lavora al massimo 10 ore.") : ""}`; })()}
      ${lineaTempo(d, ora)}${legenda()}
      <div class="contatori" style="margin-top:12px"><div><b>${durata(sett)}</b><small>Settimana</small></div><div><b>${durata(due)}</b><small>2 settimane</small></div><div><b>${riposo ? durata(riposo) : "—"}</b><small>Riposo prima</small></div></div>
      <button class="b rosso largo grande" type="button" data-fine>${ic("stop", 24)} Fine turno</button>
    </div>
    <div class="griglia" style="grid-template-columns:repeat(4,1fr);margin-bottom:14px">${[["#controlli?nuovo=1", "spunta", "Controllo"], ["#rifornimenti?nuovo=1", "pompa", "Pieno"], ["#temperature?nuovo=1", "termometro", "Gradi"], ["#problemi?nuovo=1", "avviso", "Problema"]].map(([hh, i, n]) => `<a class="b" href="${hh}" style="flex-direction:column;gap:4px;min-height:74px;padding:8px 4px;font-size:13px">${ic(i, 24)}${n}</a>`).join("")}</div>`;
    if (giri.length) h += giri.map(cartaGiroOggi).join("");
  }
  if (capo()) h += cartaSquadra();
  const passati = turniDi(me).filter((x) => x.dati.fine).slice(0, 5);
  h += `<h2>Ultimi turni</h2>${passati.length ? `<div class="elenco">${passati.map(rigaTurno).join("")}</div>` : `<p class="vuoto">${ic("orologio", 30)}Qui vedrai i tuoi turni.</p>`}
  <div class="riga" style="margin-top:12px"><a class="b" href="#turni">${ic("lista", 20)} Tutti i turni</a><button class="b fantasma" type="button" data-manuale>${ic("piu", 20)} Turno dimenticato</button></div>
  <p class="piccolo" style="margin-top:14px">I tempi di guida seguono il Regolamento (CE) 561/2006, l’orario di lavoro il D.Lgs. 234/2007. DamaLog aiuta a organizzarsi: non sostituisce il cronotachigrafo.</p>`;
  v.innerHTML = h;
}
function giorniLunghi(turni, ora) {
  const da = inizioSettimana(ora), g = new Map();
  for (const t of turni) for (const p of pezzi(t.eventi, t.fine, ora)) if (p.s === "guida" && p.b > da) { const k = gData(t.inizio); g.set(k, (g.get(k) || 0) + Math.min(p.b, ora) - Math.max(p.a, da)); }
  return [...g.values()].filter((x) => x > LIMITI.giorno).length;
}
export function etichettaPiano(p) { const T = { turno: "Turno", riposo: "Riposo", ferie: "Ferie", malattia: "Malattia", permesso: "Permesso", formazione: "Formazione" }; return `${T[p.tipo] || "Turno"}${p.dalle ? ` ${p.dalle}${p.alle ? "–" + p.alle : ""}` : ""}`; }
function cartaGiroOggi(g) {
  const es = esitiDi(g.id), fatte = g.dati.tappe.filter((t) => es.has(t.id)).length, prossima = g.dati.tappe.find((t) => !es.has(t.id)), cl = prossima ? datiDi(prossima.cliente) : null;
  return `<a class="carta" href="#giro?id=${e(g.id)}" style="display:block;text-decoration:none;color:inherit"><div class="avanzamento"><div class="anello" style="--p:${g.dati.tappe.length ? (fatte / g.dati.tappe.length) * 100 : 0}"><span>${fatte}/${g.dati.tappe.length}</span></div><div style="min-width:0"><span class="etichetta lime">Giro di oggi</span><h3 style="margin:6px 0 2px">${e(g.dati.nome)}</h3>
  <div class="piccolo">${prossima ? `Prossima: <b style="color:var(--testo)">${e(cl?.nome || "Tappa")}</b>${cl?.citta ? " · " + e(cl.citta) : ""}${prossima.dalle ? " · dalle " + e(prossima.dalle) : ""}` : "Tutte le tappe fatte"}</div></div></div></a>`;
}
export const esitiDi = (giro) => new Map(lista("esito").filter((x) => x.dati.giro === giro).map((x) => [x.dati.tappa, x]));
function cartaSquadra() {
  const ora = Date.now(), dentro = persone().map((p) => ({ p, t: aperto(p.id) })).filter((x) => x.t), oggi = lista("giro").filter((g) => g.dati.data === oggiG()), probl = lista("problema").filter((x) => x.dati.stato !== "risolto");
  let fatte = 0, tot = 0; for (const g of oggi) { const es = esitiDi(g.id); tot += g.dati.tappe.length; fatte += g.dati.tappe.filter((t) => es.has(t.id)).length; }
  return `<div class="carta"><div class="riga fra"><h3 style="margin:0">La squadra adesso</h3><a class="b piccolo" href="#riepilogo">Riepilogo</a></div>
  <div class="contatori" style="margin:12px 0"><div><b>${dentro.length}</b><small>In turno</small></div><div><b>${fatte}/${tot}</b><small>Tappe oggi</small></div><div><b style="${probl.length ? "color:var(--rosso)" : ""}">${probl.length}</b><small>Problemi</small></div></div>
  ${dentro.length ? `<div class="elenco">${dentro.map(({ p, t }) => { const c = conta(t.dati.eventi, 0, ora); return `<div class="voce" style="--c:${COL[c.stato] || COL.lavoro}"><span class="ic">${ic(ICONE[c.stato] || "orologio")}</span><span class="tx"><b>${e(p.nome)}</b><small>${DICE[c.stato] || "In turno"} · dalle ${oraHM(t.dati.inizio)}${t.dati.mezzo ? " · " + e(mezzoNome(t.dati.mezzo)) : ""}</small></span><span class="dx">${durata(c.guida)}<small>guida</small></span></div>`; }).join("")}</div>` : `<p class="piccolo">Nessuno in turno in questo momento.</p>`}</div>`;
}
export function rigaTurno(x) {
  const d = x.dati, c = conta(d.eventi, d.fine), km = d.kmFine && d.kmInizio ? d.kmFine - d.kmInizio : 0;
  return `<button class="voce" type="button" data-turno="${e(x.id)}"><span class="ic">${ic("orologio")}</span><span class="tx"><b>${e(dataBella(gData(d.inizio)))}${x.autore !== st.io.id ? " · " + e(nomeDi(x.autore)) : ""}</b><small>${oraHM(d.inizio)}–${d.fine ? oraHM(d.fine) : "in corso"} · guida ${durata(c.guida)}${km ? " · " + kmF(km) : ""}${d.manuale ? " · a mano" : ""}</small></span><span class="dx">${durata((d.fine || Date.now()) - d.inizio)}</span></button>`;
}

/* ---------------- inizio, cambi di stato, fine ---------------- */
function foglioInizio() {
  const me = st.io.id, pian = pianoDi(me)[0]?.dati, giri = giriDelGiorno(me), m0 = pian?.mezzo || giri[0]?.dati.mezzo || ultimoMezzo(me) || "";
  apriFoglio("Inizia il turno", `<form id="f-inizio">
    ${campo("Con quale mezzo?", sel("mezzo", mezziOpz("Nessun mezzo"), m0))}
    ${campo("Km sul contachilometri", inp("kmInizio", m0 ? kmAttuali(m0) || "" : "", 'inputmode="numeric" pattern="[0-9]*" maxlength="8" placeholder="Es. 182450"'), "Facoltativo: servono per i km del turno e i consumi")}
    ${giri.length ? campo("Giro", sel("giro", [["", "Nessun giro"], ...giri.map((g) => [g.id, g.dati.nome])], giri[0].id)) : ""}
    <p class="nota lime">Parti con <b>Altro lavoro</b> (controlli, carico). Quando ti metti alla guida tocca <b>Guida</b>.</p>
    <a class="b largo" href="#controlli?nuovo=1" style="margin-bottom:8px">${ic("spunta", 22)} Prima fai il controllo del mezzo</a>
    <div class="azioni"><button class="b primo grande largo" type="submit">${ic("play", 22)} Inizia adesso</button></div></form>`);
  const f = $("#f-inizio");
  f.mezzo.onchange = () => { const k = kmAttuali(f.mezzo.value); f.kmInizio.value = k || ""; };
  f.onsubmit = async (x) => {
    x.preventDefault(); if (aperto(me)) { chiudiFoglio(); return; }
    const ora = Date.now(), pos = await dovesono();
    metti("turno", { inizio: ora, fine: 0, mezzo: f.mezzo.value, giro: f.giro?.value || "", kmInizio: +f.kmInizio.value || 0, kmFine: 0, eventi: [{ t: ora, s: "lavoro" }], note: "", posInizio: pos, posFine: null, manuale: false });
    chiudiFoglio(); brindisi("Turno iniziato alle " + oraHM(ora)); window.DamaMusica?.riff("inizio"); vistaTurno();
  };
}
const ultimoMezzo = (uid) => turniDi(uid).find((t) => t.dati.mezzo)?.dati.mezzo || "";
function cambiaStato(s) {
  const t = aperto(); if (!t) return; const d = structuredClone(t.dati), ult = d.eventi[d.eventi.length - 1];
  if (ult?.s === s) return; const ora = Date.now();
  if (ult && ora - ult.t < 60_000 && d.eventi.length > 1) d.eventi[d.eventi.length - 1] = { t: ult.t, s }; // tocco sbagliato entro un minuto: si corregge
  else d.eventi.push({ t: ora, s });
  const c = conta(d.eventi, 0, ora);
  metti("turno", d, t.id);
  if (s === "guida" && c.blocco >= LIMITI.blocco) brindisi(`Attenzione: hai già guidato ${durata(c.blocco)} senza pausa`, "male");
  else brindisi(DICE[s]);
  vistaTurno();
}
function foglioFine() {
  const t = aperto(); if (!t) return; const d = t.dati, ora = Date.now(), c = conta(d.eventi, ora, ora), giri = giriDelGiorno(st.io.id, gData(d.inizio));
  const mancano = giri.reduce((n, g) => { const es = esitiDi(g.id); return n + g.dati.tappe.filter((x) => !es.has(x.id)).length; }, 0);
  apriFoglio("Fine del turno", `<form id="f-fine">
    <div class="contatori"><div><b>${durata(ora - d.inizio)}</b><small>Turno</small></div><div><b>${durata(c.guida)}</b><small>Guida</small></div><div><b>${durata(c.pausa)}</b><small>Pause</small></div></div>
    ${mancano ? `<p class="nota attenzione">${ic("avviso", 18)} Nel giro di oggi ${mancano === 1 ? "c’è ancora 1 tappa" : `ci sono ancora ${mancano} tappe`} senza esito.</p>` : ""}
    ${d.mezzo ? campo("Km sul contachilometri adesso", inp("kmFine", "", `inputmode="numeric" pattern="[0-9]*" maxlength="8" placeholder="${d.kmInizio ? "Più di " + d.kmInizio : "Es. 182690"}"`), d.kmInizio ? `All’inizio: ${kmF(d.kmInizio)}` : "Facoltativo") : ""}
    ${campo("Note", area("note", d.note, 'maxlength="300" placeholder="Facoltativo: ritardi, cose da sapere"'))}
    <div class="azioni"><button class="b rosso grande largo" type="submit">${ic("stop", 22)} Chiudi il turno alle ${oraHM(ora)}</button></div></form>`);
  const f = $("#f-fine");
  f.onsubmit = async (x) => {
    x.preventDefault(); const km = +(f.kmFine?.value || 0);
    if (km && d.kmInizio && km < d.kmInizio) { brindisi("I km di fine sono meno di quelli di inizio", "male"); return; }
    if (km && d.kmInizio && km - d.kmInizio > 2500 && !confirm(`Sono ${kmF(km - d.kmInizio)} in un turno: confermi?`)) return;
    const fine = Date.now(), pos = await dovesono(), n = structuredClone(t.dati);
    Object.assign(n, { fine, kmFine: km, note: f.note.value.trim(), posFine: pos });
    metti("turno", n, t.id); chiudiFoglio(); brindisi(`Turno chiuso: ${durata(fine - n.inizio)}`); window.DamaMusica?.riff("fine"); vistaTurno();
  };
}

/* ---------------- un turno: vedi e correggi ---------------- */
export function foglioTurno(id) {
  const t = doc(id); if (!t) return; const d = t.dati, mio = t.autore === st.io.id, puo = capo() || mio, c = conta(d.eventi, d.fine);
  const p = pezzi(d.eventi, d.fine);
  apriFoglio(`Turno di ${dataBella(gData(d.inizio)).toLowerCase()}`, `<form id="f-turno">
    ${!mio ? `<p><b>${e(nomeDi(t.autore))}</b></p>` : ""}
    <div class="contatori"><div><b>${durata((d.fine || Date.now()) - d.inizio)}</b><small>Turno</small></div><div><b>${durata(c.guida)}</b><small>Guida</small></div><div><b>${d.kmFine && d.kmInizio ? kmF(d.kmFine - d.kmInizio) : "—"}</b><small>Km</small></div></div>
    ${lineaTempo(d)}${legenda()}
    <table class="tab-dati" style="margin:10px 0 14px"><tbody>${p.map((x) => `<tr><td>${oraHM(x.a)}–${oraHM(x.b)}</td><td>${e(STATI[x.s])}</td><td class="n">${durata(x.b - x.a)}</td></tr>`).join("")}</tbody></table>
    ${d.mezzo ? `<p class="piccolo">Mezzo: <b>${e(mezzoNome(d.mezzo))}</b></p>` : ""}
    ${puo ? `${due(campo("Inizio", inp("inizio", dtLocale(d.inizio), 'type="datetime-local" required')), campo("Fine", inp("fine", d.fine ? dtLocale(d.fine) : "", 'type="datetime-local"')))}
    ${due(campo("Km inizio", inp("kmInizio", d.kmInizio || "", 'inputmode="numeric" maxlength="8"')), campo("Km fine", inp("kmFine", d.kmFine || "", 'inputmode="numeric" maxlength="8"')))}
    ${campo("Note", area("note", d.note, 'maxlength="300"'))}
    <p class="piccolo">Se cambi gli orari, il turno resta segnato come corretto a mano e chi gestisce lo vede nel registro.</p>
    <div class="azioni riga"><button class="b primo grande" style="flex:1" type="submit">Salva</button>${capo() ? `<button class="b rosso" type="button" data-elimina aria-label="Elimina il turno">${ic("cestino", 22)}</button>` : ""}</div>` : `<p>${e(d.note || "")}</p>`}</form>`);
  const f = $("#f-turno"); if (!puo) return;
  f.onsubmit = (x) => {
    x.preventDefault(); const inizio = daDtLocale(f.inizio.value), fine = f.fine.value ? daDtLocale(f.fine.value) : 0;
    if (!inizio || (fine && fine <= inizio)) { brindisi("Controlla gli orari", "male"); return; }
    if (fine && fine - inizio > 24 * ORA) { brindisi("Un turno non può durare più di 24 ore", "male"); return; }
    if (!fine && aperto(t.autore) && aperto(t.autore).id !== t.id) { brindisi("C’è già un turno aperto", "male"); return; }
    const n = structuredClone(d), cambiati = inizio !== d.inizio || fine !== d.fine;
    n.inizio = inizio; n.fine = fine; n.kmInizio = +f.kmInizio.value || 0; n.kmFine = +f.kmFine.value || 0; n.note = f.note.value.trim();
    n.eventi = n.eventi.filter((y) => y.t >= inizio && (!fine || y.t < fine)); if (!n.eventi.length || n.eventi[0].t > inizio) n.eventi.unshift({ t: inizio, s: n.eventi[0]?.s || "lavoro" });
    if (cambiati) n.manuale = true;
    metti("turno", n, t.id); chiudiFoglio(); brindisi("Turno salvato");
  };
  f.querySelector("[data-elimina]")?.addEventListener("click", () => { if (confirm("Eliminare questo turno?")) { togli(t.id); chiudiFoglio(); brindisi("Turno eliminato"); } });
}
const due = (...x) => `<div class="due-c">${x.join("")}</div>`;
function foglioManuale() {
  const ieri = new Date(Date.now() - 24 * ORA); ieri.setHours(6, 0, 0, 0); const fine = ieri.getTime() + 8 * ORA;
  apriFoglio("Turno dimenticato", `<form id="f-man"><p class="sotto">Hai dimenticato di segnare un turno? Scrivi gli orari: resta segnato come inserito a mano.</p>
    ${due(campo("Inizio", inp("inizio", dtLocale(ieri.getTime()), 'type="datetime-local" required')), campo("Fine", inp("fine", dtLocale(fine), 'type="datetime-local" required')))}
    ${campo("Guida (ore)", inp("guida", "", 'inputmode="decimal" placeholder="Es. 6,5"'), "Facoltativo: il resto conta come altro lavoro; aggiungi la pausa qui sotto")}
    ${campo("Pausa (minuti)", inp("pausa", "45", 'inputmode="numeric" maxlength="3"'))}
    ${campo("Mezzo", sel("mezzo", mezziOpz(), ""))}
    ${due(campo("Km inizio", inp("kmInizio", "", 'inputmode="numeric" maxlength="8"')), campo("Km fine", inp("kmFine", "", 'inputmode="numeric" maxlength="8"')))}
    ${campo("Note", area("note", "", 'maxlength="300"'))}
    <div class="azioni"><button class="b primo grande largo" type="submit">Salva il turno</button></div></form>`);
  const f = $("#f-man");
  f.onsubmit = (x) => {
    x.preventDefault(); const a = daDtLocale(f.inizio.value), b = daDtLocale(f.fine.value);
    if (!a || !b || b <= a || b - a > 24 * ORA || b > Date.now() + 60_000) { brindisi("Controlla gli orari", "male"); return; }
    const pausa = Math.min(b - a, (+f.pausa.value || 0) * MIN), guida = Math.min(b - a - pausa, (parseFloat(String(f.guida.value).replace(",", ".")) || 0) * ORA);
    // si ricostruisce una giornata tipo: lavoro, guida, pausa a metà, guida, lavoro
    const ev = [{ t: a, s: "lavoro" }], resto = b - a - pausa - guida, inizioGuida = a + Math.min(resto / 2, 30 * MIN);
    if (guida > 0) { ev.push({ t: inizioGuida, s: "guida" }); if (pausa > 0) { ev.push({ t: inizioGuida + guida / 2, s: "pausa" }); ev.push({ t: inizioGuida + guida / 2 + pausa, s: "guida" }); } ev.push({ t: inizioGuida + guida + pausa, s: "lavoro" }); }
    else if (pausa > 0) { const m = a + (b - a - pausa) / 2; ev.push({ t: m, s: "pausa" }, { t: m + pausa, s: "lavoro" }); }
    metti("turno", { inizio: a, fine: b, mezzo: f.mezzo.value, giro: "", kmInizio: +f.kmInizio.value || 0, kmFine: +f.kmFine.value || 0, eventi: ev.filter((y) => y.t < b), note: f.note.value.trim(), posInizio: null, posFine: null, manuale: true });
    chiudiFoglio(); brindisi("Turno salvato");
  };
}

/* ---------------- tutti i turni ---------------- */
let chiT = "";
export function vistaTurni() {
  const v = $("#v-turni"), uid = capo() ? chiT : st.io.id;
  const l = lista("turno").filter((t) => !uid || t.autore === uid).sort((a, b) => b.dati.inizio - a.dati.inizio).slice(0, 300);
  const gruppi = new Map(); for (const t of l) { const k = gData(t.dati.inizio).slice(0, 7); if (!gruppi.has(k)) gruppi.set(k, []); gruppi.get(k).push(t); }
  v.innerHTML = `<h1 id="t-turni">${capo() ? "Turni della squadra" : "I miei turni"}</h1>
  ${capo() ? `<div class="filtri"><button type="button" data-chi="" aria-pressed="${!chiT}">Tutti</button>${persone().map((p) => `<button type="button" data-chi="${e(p.id)}" aria-pressed="${chiT === p.id}">${e(p.nome)}</button>`).join("")}</div>` : ""}
  ${l.length ? [...gruppi].map(([m, x]) => { const ore = x.reduce((s, t) => s + ((t.dati.fine || Date.now()) - t.dati.inizio), 0), g = x.reduce((s, t) => s + conta(t.dati.eventi, t.dati.fine).guida, 0); return `<div class="gruppo-tit">${new Date(m + "-15").toLocaleDateString("it-IT", { month: "long", year: "numeric" })} · ${durata(ore)} · guida ${durata(g)}</div><div class="elenco">${x.map(rigaTurno).join("")}</div>`; }).join("") : `<p class="vuoto">${ic("orologio", 30)}Nessun turno.</p>`}
  <button class="b fantasma" type="button" data-manuale style="margin-top:12px">${ic("piu", 20)} Turno dimenticato</button>`;
  v.onclick = (x) => { const b = x.target.closest("[data-chi]"); if (b) { chiT = b.dataset.chi; vistaTurni(); } };
}

/* ---------------- tocchi e orologio ---------------- */
document.addEventListener("click", (x) => {
  const t = (s) => x.target.closest(s); let b;
  if (t("[data-inizia]")) foglioInizio();
  else if ((b = t("[data-stato]"))) cambiaStato(b.dataset.stato);
  else if (t("[data-fine]")) foglioFine();
  else if ((b = t("[data-turno]"))) foglioTurno(b.dataset.turno);
  else if (t("[data-manuale]")) foglioManuale();
});
setInterval(() => {
  const c = document.querySelector("#v-turno.su [data-crono]"); if (!c && !document.querySelector("#v-turno.su [data-orologio]")) return;
  const ora = Date.now(); if (c) c.textContent = orologio(ora - +c.dataset.crono);
  const dal = document.querySelector("#v-turno.su [data-dal]"); if (dal) dal.textContent = durata(ora - +dal.dataset.dal);
  const o = document.querySelector("#v-turno.su [data-orologio]"); if (o) o.textContent = oraHM(ora);
  if (new Date(ora).getSeconds() === 0 && !document.querySelector("dialog[open]")) vistaTurno(); // ogni minuto si aggiornano barre e totali
}, 1000);
