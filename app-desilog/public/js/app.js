/* DamaLog · navigazione, accesso, squadra, avvisi, Dama Shield, installazione e avvio. Proprietà di Dama Group. */
import { HOST, VECCHIO, SHIELD, VERSIONE, $, $$, e, st, capo, ic, api, brindisi, vai, S, apriDati, chiudiDati, sinc, suCambio, quandoFuori, daInviare, lista, quando, oggiG, apriFoglio, chiudiFoglio, posAttiva, mettiPos, dovesono, IOS } from "./base.js";
import { vistaTurno, vistaTurni, aperto, giriDelGiorno, esitiDi } from "./v-turno.js";
import { vistaGiri, vistaGiro, foglioGiro } from "./v-giri.js";
import { vistaClienti, vistaMezzi, vistaMezzo, foglioCliente, foglioMezzo } from "./v-anag.js";
import { vistaRifornimenti, vistaSpese, vistaTemperature, vistaBacheca, vistaPiano, vistaRichieste, vistaRiepilogo, vistaEsporta, foglioRif, foglioSpesa, foglioTemp, foglioPiano } from "./v-registri.js";
import { vistaControlli, vistaProblemi, vistaIncidenti, vistaIncidente, vistaRapporto, daSistemare } from "./v-controlli.js";
import { vistaPreventivi, vistaPreventivo, vistaStampa, vistaTariffe, foglioPrev, prevs } from "./v-prev.js";
import { vistaDirezione, daLeggere } from "./v-direzione.js";
import { vistaMappamondo } from "./mappamondo.js";
import { vistaUffici, conUffici } from "./v-uffici.js";
import { analizza } from "./motore.js";

const SORELLE = [HOST, VECCHIO, "dama-shield.up.railway.app", "dama-group.up.railway.app", "app-production-4073aa21.up.railway.app", "dama-home.up.railway.app", "dama-work-production.up.railway.app", "stelvio-production.up.railway.app", "alfanauti-club.up.railway.app", "dama-sea-trade.up.railway.app"];
const DAMA_WORK = "https://dama-work-production.up.railway.app";
const salvaIo = () => { try { if (st.io) localStorage.setItem("desilog.io", JSON.stringify(st.io)); else localStorage.removeItem("desilog.io"); localStorage.setItem("desilog.profili", JSON.stringify(st.profili)); } catch {} };
const leggiIo = () => { try { st.io = JSON.parse(localStorage.getItem("desilog.io") || "null"); st.profili = JSON.parse(localStorage.getItem("desilog.profili") || "[]"); } catch {} };

/* ================= barra in basso ================= */
const TABS = [["turno", "Turno", "orologio"], ["giri", "Giri", "rotta"], ["clienti", "Clienti", "clienti"], ["mezzi", "Mezzi", "camion"], ["altro", "Altro", "altro"]];
const DI = { giro: "giri", mezzo: "mezzi", turni: "turno" };
function tabs(att) {
  const sez = DI[att] || att, dentro = !!aperto(), resto = giriDelGiorno(st.io.id).reduce((n, g) => { const es = esitiDi(g.id); return n + g.dati.tappe.filter((t) => !es.has(t.id)).length; }, 0);
  const dir = daLeggere();
  $("#tabs").innerHTML = TABS.map(([k, n, i]) => `<a class="tab ${k === "turno" && dentro ? "in-turno" : ""}" href="#${k}"${sez === k || (k === "altro" && !TABS.some((t) => t[0] === sez)) ? ' aria-current="page"' : ""}>${ic(i, 24)}<span>${n}</span>${k === "giri" && resto ? `<i class="bollino">${resto}</i>` : k === "altro" && dir ? `<i class="bollino">${dir}</i>` : ""}</a>`).join("");
}
const FAB = { giri: ["Nuovo giro", () => foglioGiro(null)], clienti: ["Nuovo cliente o fornitore", () => foglioCliente(null)], mezzi: ["Nuovo mezzo", () => foglioMezzo(null), true], rifornimenti: ["Nuovo rifornimento", () => foglioRif(null)], spese: ["Nuova spesa", () => foglioSpesa(null)], temperature: ["Nuova temperatura", () => foglioTemp(null)], piano: ["Nuovo turno nel piano", () => foglioPiano(null, oggiG()), true], preventivi: ["Nuovo preventivo", () => foglioPrev(null), true] };

/* ================= ALTRO ================= */
function vistaAltro() {
  const probl = lista("problema").filter((p) => p.dati.stato !== "risolto").length, rich = lista("richiesta").filter((r) => r.dati.stato === "attesa" && (capo() ? r.autore !== st.io.id : r.autore === st.io.id)).length;
  const rotte = lista("mezzo").filter((m) => m.dati.attivo !== false).reduce((n, m) => n + daSistemare(m.id).size, 0), inc = lista("incidente").filter((x) => x.dati.stato !== "chiuso").length;
  const dir = daLeggere(), aperti = capo() ? prevs().filter((p) => p.dati.stato === "inviato").length : 0;
  const lavoro = [["#direzione", "messaggio", "Direzione", dir ? `${dir} da leggere` : capo() ? "Messaggi, buste paga, recapiti" : "Scrivi, chiama, buste paga"], ...(capo() ? [["#agenti", "cuffie", "Uffici", "I tuoi agenti"], ["#preventivi", "euro", "Preventivi", aperti ? `${aperti} in attesa di risposta` : "Con km, pedaggi e gasolio di oggi"], ["#tariffe", "ingranaggio", "Tariffe e ditta", "Costi, prezzi, turni"]] : []), ["#mappamondo", "mondo", "Mappamondo", "Sede, CAR, clienti nel mondo"], ["#piano", "calendario", "Piano turni", "La settimana di tutti"], ["#richieste", "sole", "Ferie e permessi", rich ? `${rich} in attesa` : "Chiedi e ricevi risposta"], ["#controlli", "spunta", "Controlli dei mezzi", rotte ? `${rotte} da sistemare` : "Prima di partire e al rientro"], ["#problemi", "avviso", "Problemi", probl ? `${probl} ${probl === 1 ? "aperto" : "aperti"}` : "Guasti, ritardi, merce"], ["#incidenti", "sirena", "Incidenti", inc ? `${inc} da seguire` : "Rapporto con foto e danni"], ["#bacheca", "megafono", "Bacheca", "Comunicazioni"], ["#temperature", "termometro", "Temperature", "Catena del freddo"], ["#rifornimenti", "pompa", "Rifornimenti", "Litri e consumi"], ["#spese", "scontrino", "Spese", "Pedaggi, parcheggi"], ["#riepilogo", "grafico", "Riepilogo", "Ore, km, tappe"], ["#turni", "orologio", capo() ? "Turni squadra" : "I miei turni", "Lo storico"]];
  const sistema = [["#squadra", "squadra", capo() ? "Squadra e inviti" : "La squadra", capo() ? "Profili e codici" : "Chi usa DamaLog"], ["#esporta", "scarica", "Esporta", "Excel e copia"], ["#controlla", "scudo", "Controlla un link", "Con Dama Shield"], ["#posizione", "pin", "Posizione", posAttiva() ? "Attiva" : "Spenta"], ["#avvisi", "campana", "Avvisi", "Notifiche"], ["#profilo", "persona", "Il tuo profilo", "Foto, PIN, telefoni"], ["#colori", "colori", "Colori", "Chiaro, scuro"], ["#installa", "telefono", "Sul telefono", "iPhone e Android"], ["#musica", "musica", "Musica rock", window.DamaMusica?.stato().si ? "Accesa" : "Spenta"], ...(capo() ? [["#integrazioni", "catena", "Dama Work", "Turni e ore con una chiave"]] : [])];
  const g = (l) => `<div class="menu-griglia">${l.map(([h, i, t, s]) => `<a href="${h}"><span class="ic">${ic(i)}</span><span>${t}<br><small>${e(s)}</small></span></a>`).join("")}</div>`;
  $("#v-altro").innerHTML = `<h1 id="t-altro"><em>Altro</em></h1><div class="gruppo-tit">Lavoro</div>${g(lavoro)}<div class="gruppo-tit">App e sicurezza</div>${g(sistema)}
  <div class="menu" style="margin-top:14px"><a class="menu-voce" href="${DAMA_WORK}" target="_blank" rel="noopener"><span class="ic">${ic("lavoro")}</span><span>Apri Dama Work<small>Le ore di DamaLog si esportano anche per Dama Work</small></span><span class="freccia">${ic("dx", 20)}</span></a>
  <a class="menu-voce" href="/privacy"><span class="ic">${ic("privacy")}</span><span>Privacy<small>I tuoi dati, spiegati semplice</small></span></a><a class="menu-voce" href="#esci"><span class="ic">${ic("esci")}</span><span>Esci<small>Da questo telefono</small></span></a></div>
  <div class="piede-dama">${window.Gruppo?.riga() || "Proprietà di Dama Group"}<span>DamaLog Logistics, versione ${VERSIONE}</span></div>`;
}

/* ================= SQUADRA ================= */
const cartaPin = (nome, pin) => `<div class="nota lime pin-nuovo"><p><b>${e(nome)}</b> entra con questo PIN provvisorio:</p><b class="codice">${e(pin)}</b><p class="piccolo">Si vede solo adesso: mandaglielo o segnalo. Al primo accesso DamaLog gliene fa scegliere uno suo.</p>${navigator.share ? `<button class="b sole" type="button" data-manda-pin="${e(nome)}" data-pin="${e(pin)}">${ic("condividi", 20)} Mandalo</button>` : ""}</div>`;
async function mandaPin(nome, pin) { try { await navigator.share({ title: "DamaLog", text: `Il tuo profilo DamaLog è pronto. Apri https://${HOST}, entra con il nome «${nome}» e il PIN provvisorio ${pin}: al primo accesso ne scegli uno tuo.` }); } catch {} }
/** chi gestisce: ruolo, PIN dimenticato, togliere il profilo */
function foglioPersona(id) {
  const p = st.profili.find((x) => x.id === id); if (!p || !capo()) return;
  const d = apriFoglio(p.nome, `<p class="piccolo">${p.ruolo === "capo" ? "Gestisce DamaLog: vede tutto e modifica mezzi, piano e bacheca." : "Autista: vede i clienti, i mezzi, il piano e i suoi giri."}${p.provvisorio ? " Deve ancora scegliere il suo PIN." : ""}</p><div id="pin-qui"></div>
  <div class="menu"><button class="menu-voce" type="button" data-fai="ruolo"><span class="ic">${ic(p.ruolo === "capo" ? "camion" : "chiave")}</span><span>${p.ruolo === "capo" ? "Fallo diventare autista" : "Fallo gestire DamaLog"}<small>${p.ruolo === "capo" ? "Vedrà solo il suo lavoro" : "Vedrà e potrà cambiare tutto"}</small></span></button>
  ${p.ruolo === "capo" ? "" : `<button class="menu-voce" type="button" data-fai="pin"><span class="ic">${ic("pin")}</span><span>Ha dimenticato il PIN<small>Gliene prepari uno provvisorio. I suoi telefoni escono</small></span></button>`}
  <button class="menu-voce" type="button" data-fai="togli"><span class="ic" style="color:var(--rosso)">${ic("cestino")}</span><span>Togli il profilo<small>I suoi turni e le sue consegne restano</small></span></button></div><div style="height:18px"></div>`);
  d.querySelector(".dentro").onclick = async (x) => {
    const f = x.target.closest("[data-fai]")?.dataset.fai, mp = x.target.closest("[data-manda-pin]"); if (mp) { mandaPin(mp.dataset.mandaPin, mp.dataset.pin); return; } if (!f) return;
    try {
      if (f === "ruolo") { await api("POST", "/api/profili/" + id, { ruolo: p.ruolo === "capo" ? "membro" : "capo" }); chiudiFoglio(); brindisi("Fatto"); vistaSquadra(); }
      if (f === "pin" && confirm(`Preparare un PIN provvisorio per ${p.nome}? Quello di adesso smette di funzionare.`)) { const r = await api("POST", "/api/profili/" + id, { pinNuovo: true }); $("#pin-qui").innerHTML = cartaPin(p.nome, r.pin); p.provvisorio = true; }
      if (f === "togli" && confirm(`Togliere il profilo di ${p.nome}? I suoi turni e le sue consegne restano.`)) { await api("DELETE", "/api/profili/" + id); chiudiFoglio(); vistaSquadra(); }
    } catch (er) { brindisi(er.message, "male"); }
  };
}
/** chi entra con un PIN provvisorio ne sceglie subito uno suo */
function scegliPin() {
  if (!st.io?.provvisorio || !st.inRete) return;
  apriFoglio("Scegli il tuo PIN", `<form id="f-pin1"><p>Ciao ${e(st.io.nome)}, quello con cui sei entrato è un PIN provvisorio. Scegline uno di 6 cifre che sai solo tu.</p>
  <label class="campo">Il tuo nuovo PIN<input class="in pin" name="a" inputmode="numeric" pattern="[0-9]{6}" maxlength="6" type="password" autocomplete="new-password" required></label><label class="campo">Scrivilo di nuovo<input class="in pin" name="b" inputmode="numeric" pattern="[0-9]{6}" maxlength="6" type="password" autocomplete="new-password" required></label>
  <div class="azioni riga"><button class="b primo grande" style="flex:1" type="submit">Salva il mio PIN</button></div></form>`);
  $("#f-pin1").onsubmit = async (x) => { x.preventDefault(); const f = x.target; if (f.a.value !== f.b.value) { brindisi("I due PIN sono diversi", "male"); f.b.value = ""; f.b.focus(); return; } try { await api("POST", "/api/pin", { nuovo: f.a.value }); st.io.provvisorio = false; salvaIo(); chiudiFoglio(); brindisi("PIN salvato: da ora entri con questo"); } catch (er) { brindisi(er.message, "male"); } };
}
async function vistaSquadra() {
  const v = $("#v-squadra"); try { st.profili = (await api("GET", "/api/profili")).profili; salvaIo(); } catch {}
  v.innerHTML = `<h1 id="t-squadra">La <em>squadra</em></h1><p class="sotto">Ogni autista ha il suo profilo con il suo PIN: vede i clienti, i mezzi, il piano e i suoi giri. Solo chi gestisce vede tutto e modifica mezzi, piano e bacheca.</p>
  <div class="elenco">${st.profili.map((p) => { const t = aperto(p.id); return `<div class="voce" style="--c:${p.ruolo === "capo" ? "var(--main)" : "#8fd3ff"}"><span class="ic">${p.foto ? `<img src="${e(p.foto)}" alt="" style="width:100%;height:100%;border-radius:11px;object-fit:cover">` : ic("persona")}</span><span class="tx"><b>${e(p.nome)}${p.id === st.io.id ? " (tu)" : ""}</b><small>${p.ruolo === "capo" ? "Gestisce DamaLog" : "Autista"}${p.provvisorio ? ", deve ancora scegliere il suo PIN" : ""}${t ? ` · <span style="color:var(--verde)">in turno</span>` : ""}</small></span>${capo() && p.id !== st.io.id ? `<button class="b piccolo" type="button" data-persona="${e(p.id)}" aria-label="Gestisci il profilo di ${e(p.nome)}">${ic("ingranaggio", 18)}</button>` : ""}</div>`; }).join("")}</div>
  ${capo() ? `<form class="carta lime" id="f-persona" style="margin-top:16px"><h3>Crea un profilo</h3><p class="piccolo">Scrivi il nome: DamaLog prepara un PIN provvisorio da dare alla persona. Al primo accesso ne sceglie uno solo suo.</p>
  <label class="campo">Nome<input class="in" name="nome" maxlength="40" autocomplete="off" required placeholder="Nome e iniziale del cognome"></label>
  <div class="scelte" role="group" aria-label="Che cosa può fare"><button type="button" data-ruolo-n="membro" aria-pressed="true">Autista</button><button type="button" data-ruolo-n="capo" aria-pressed="false">Gestisce DamaLog</button></div>
  <button class="b primo largo grande" type="submit">${ic("persona", 22)} Crea il profilo</button><div id="persona-fatta" aria-live="polite"></div></form>
  <details class="carta"><summary><b>Oppure manda un codice d’invito</b></summary><p class="piccolo" style="margin-top:10px">Vale 7 giorni e una volta sola. La persona apre ${HOST}, tocca «Hai un codice d’invito?», scrive il suo nome e sceglie il suo PIN.</p><div class="riga"><button class="b" type="button" data-invito="membro">${ic("camion", 20)} Codice per un autista</button><button class="b" type="button" data-invito="capo">Codice per chi gestisce</button></div><div id="codice-inv"></div></details>
  <details class="carta"><summary><b>Registro delle attività</b></summary><div id="registro" style="margin-top:10px"><p class="piccolo">Caricamento…</p></div></details>` : ""}`;
  v.onclick = async (x) => {
    const i = x.target.closest("[data-invito]"), m = x.target.closest("[data-manda]"), pp = x.target.closest("[data-persona]"), rn = x.target.closest("[data-ruolo-n]"), mp = x.target.closest("[data-manda-pin]");
    if (pp) foglioPersona(pp.dataset.persona);
    if (rn) v.querySelectorAll("[data-ruolo-n]").forEach((b) => b.setAttribute("aria-pressed", String(b === rn)));
    if (mp) mandaPin(mp.dataset.mandaPin, mp.dataset.pin);
    if (i) try { const c = await api("POST", "/api/inviti", { ruolo: i.dataset.invito }); $("#codice-inv").innerHTML = `<p class="nota lime" style="margin-top:12px">Codice: <b class="codice">${e(c.codice)}</b><br>Vale fino al ${new Date(c.scade).toLocaleDateString("it-IT")}.</p>${navigator.share ? `<button class="b sole" type="button" data-manda="${e(c.codice)}">Mandalo</button>` : ""}`; } catch (er) { brindisi(er.message, "male"); }
    if (m) try { await navigator.share({ title: "DamaLog", text: `Entra in DamaLog, la logistica di Dama Group: https://${HOST} · codice d’invito ${m.dataset.manda}` }); } catch {}
  };
  $("#f-persona")?.addEventListener("submit", async (x) => {
    x.preventDefault(); const f = x.target, b = f.querySelector("[type=submit]"), ruolo = f.querySelector('[data-ruolo-n][aria-pressed="true"]').dataset.ruoloN; b.disabled = true;
    try { const r = await api("POST", "/api/profili", { nome: f.nome.value.trim(), ruolo }); st.profili = [...st.profili, r.profilo]; salvaIo(); await vistaSquadra(); $("#persona-fatta").innerHTML = cartaPin(r.profilo.nome, r.pin); $("#persona-fatta").scrollIntoView({ block: "center" }); }
    catch (er) { brindisi(er.message, "male"); b.disabled = false; }
  });
  v.querySelector("details")?.addEventListener("toggle", async (x) => {
    if (!x.target.open) return; try { const { registro } = await api("GET", "/api/registro"); $("#registro").innerHTML = registro.length ? `<table class="tab-dati"><tbody>${registro.slice(0, 80).map((r) => `<tr><td class="piccolo">${e(quando(r.quando))}</td><td><b>${e(r.nome || "Sistema")}</b> · ${e(r.azione)}${r.dettagli ? `<br><small class="piccolo">${e(r.dettagli)}</small>` : ""}</td></tr>`).join("")}</tbody></table>` : `<p class="piccolo">Vuoto.</p>`; } catch (er) { $("#registro").innerHTML = `<p class="piccolo">${e(er.message)}</p>`; }
  }, { once: true });
}

/* ================= CONTROLLA UN LINK (Dama Shield) ================= */
function vistaControlla() {
  $("#v-controlla").innerHTML = `<h1 id="t-controlla">Controlla <em>un link</em></h1><p class="sotto">Un SMS «del corriere», una mail «della banca», un link per pagare un pedaggio o una multa: prima di aprirlo, lo controlla Dama Shield.</p>
  <div class="carta"><textarea class="in" id="sh-testo" placeholder="Incolla qui il link, il messaggio, il numero o l’IBAN" maxlength="6000"></textarea><button class="b primo largo grande" type="button" id="sh-vai" style="margin-top:10px">${ic("scudo", 24)} Controlla</button></div><div id="sh-esito"></div>
  <a class="b largo" href="${SHIELD}" target="_blank" rel="noopener"><img src="/img/shield.svg" alt="" width="24" height="24"> Apri Dama Shield</a>`;
  $("#sh-vai").onclick = async () => {
    const t = $("#sh-testo").value.trim(); if (!t) return; let r;
    try { const x = await fetch(SHIELD + "/api/shield/controlla", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ testo: t }), mode: "cors", credentials: "omit" }); r = await x.json(); if (!x.ok) throw 0; }
    catch { const l = analizza(t); r = { ...l, motivi: l.motivi.filter((m) => m.testo).map((m) => m.testo) }; }
    const T = { sicuro: "Nessun pericolo trovato", attenzione: "Attenzione", pericolo: "Pericolo!" };
    $("#sh-esito").innerHTML = `<div class="verdetto ${e(r.livello)}"><div class="testa">${e(T[r.livello] || "Risultato")}</div><div class="corpo">${(r.motivi || []).length ? `<ul class="motivi">${r.motivi.slice(0, 6).map((m) => `<li>${e(m)}</li>`).join("")}</ul>` : ""}${(r.consigli || []).slice(0, 4).map((c) => `<p class="piccolo">${e(c)}</p>`).join("")}<p class="piccolo">È una stima basata sui segnali trovati, non una garanzia.</p></div></div>`;
  };
}

/* ================= POSIZIONE ================= */
function vistaPosizione() {
  $("#v-posizione").innerHTML = `<h1 id="t-posizione"><em>Posizione</em></h1>
  <div class="carta"><label class="interruttore">Usa la mia posizione<small>Solo in cinque momenti, mai di continuo</small><input type="checkbox" id="pos-si" ${posAttiva() ? "checked" : ""}></label>
  <p class="piccolo">Se la attivi, DamaLog salva dove sei <b>solo</b> quando inizi e finisci il turno, quando segni una consegna e quando segnali un problema o un incidente (così chi gestisce sa dove mandare aiuto). Non segue i tuoi spostamenti e non funziona ad app chiusa.</p>
  <p class="piccolo">È spenta finché non la accendi tu, e puoi spegnerla quando vuoi. La posizione si vede solo in quelle schede, da te e da chi gestisce.</p></div>
  <p class="piccolo">Per arrivare dai clienti, DamaLog apre ${IOS ? "Mappe di Apple" : "Google Maps"} con l’indirizzo: per quello la posizione in DamaLog non serve.</p>`;
  $("#pos-si").onchange = async (x) => { if (x.target.checked) { const p = await dovesono(true); if (!p) { x.target.checked = false; brindisi("Il telefono non dà la posizione: controlla i permessi", "male"); return; } } mettiPos(x.target.checked); brindisi(x.target.checked ? "Posizione attiva" : "Posizione spenta"); };
}

/* ================= ENTRA ================= */
function vistaEntra() {
  const v = $("#v-entra"); if (st.io) { vai("#turno"); return; }
  v.innerHTML = `<div class="ingresso"><img class="logo-grande" src="/img/logo.svg" alt="DamaLog Logistics"><h1 id="t-entra">${st.attiva ? "Attiva <em>DamaLog</em>" : "Entra in <em>DamaLog</em>"}</h1>
  <p class="sotto" style="text-align:center">Turni, giri, consegne e mezzi della tua ditta. Anche senza rete.</p>
  ${st.attiva ? `<form class="carta" id="f-attiva"><p class="piccolo">Primo accesso: crea il profilo di chi gestisce la ditta con il codice di attivazione di Dama Group.</p>${[["Codice di attivazione", '<input class="in" name="codice" autocomplete="off" autocapitalize="characters" required>'], ["Il tuo nome", '<input class="in" name="nome" autocomplete="name" maxlength="40" required>'], ["Scegli un PIN di 6 cifre", '<input class="in pin" name="pin" inputmode="numeric" pattern="[0-9]{6}" maxlength="6" type="password" autocomplete="new-password" required>']].map(([l, i]) => `<label class="campo">${l}${i}</label>`).join("")}<button class="b primo largo grande" type="submit">Attiva</button></form>`
  : `<form class="carta" id="f-entra"><label class="campo">Il tuo nome<input class="in" name="nome" autocomplete="username" maxlength="40" required></label><label class="campo">PIN<input class="in pin" name="pin" inputmode="numeric" pattern="[0-9]{6}" maxlength="6" type="password" autocomplete="current-password" required></label><button class="b primo largo grande" type="submit">Entra</button>${window.Insieme ? Insieme.piede() : ""}</form>
  <details class="carta"><summary><b>Hai un codice d’invito?</b></summary><form id="f-invito" style="margin-top:12px"><label class="campo">Codice d’invito<input class="in" name="codice" autocomplete="off" autocapitalize="characters" required placeholder="ABCD-EFGH"></label><label class="campo">Il tuo nome<input class="in" name="nome" autocomplete="name" maxlength="40" required></label><label class="campo">Scegli un PIN di 6 cifre<input class="in pin" name="pin" inputmode="numeric" pattern="[0-9]{6}" maxlength="6" type="password" autocomplete="new-password" required></label><button class="b sole largo grande" type="submit">Entra nella squadra</button></form></details>`}
  <p class="piede-dama"><b>DamaLog Logistics</b><br>Proprietà di Dama Group</p></div>`;
  const invia = (via) => async (x) => { x.preventDefault(); const f = x.target, b = f.querySelector("[type=submit]"); b.disabled = true; try { const r = await api("POST", via, { ...Object.fromEntries(new FormData(f)), tel: window.Insieme?.telefono || "" }); st.io = r.io; st.attiva = false; await entrato(); brindisi(`Ciao ${st.io.nome}!`); vai("#turno"); if (st.io.provvisorio) setTimeout(scegliPin, 350); } catch (er) { brindisi(er.message, "male"); b.disabled = false; } };
  $("#f-attiva")?.addEventListener("submit", invia("/api/attiva")); $("#f-entra")?.addEventListener("submit", invia("/api/entra")); $("#f-invito")?.addEventListener("submit", invia("/api/inviti/usa"));
}

/* ================= AVVISI e INSTALLA ================= */
async function vistaAvvisi() {
  let l = []; try { l = (await api("GET", "/api/avvisi")).avvisi; api("POST", "/api/avvisi/letti", {}).catch(() => {}); $("#avvisi-tasto .pallino").hidden = true; } catch {}
  const p = "Notification" in window ? Notification.permission : "no";
  $("#v-avvisi").innerHTML = `<h1 id="t-avvisi"><em>Avvisi</em></h1><div class="carta"><h3>Notifiche</h3><p class="piccolo">${p === "granted" ? "Attive su questo telefono." : "Attivale per sapere subito di giri nuovi, pause obbligatorie, scadenze dei mezzi, problemi e risposte alle richieste."}</p>${p !== "granted" ? `<button class="b primo" type="button" id="attiva-push">${ic("campana", 20)} Attiva le notifiche</button>` : `<button class="b" type="button" id="prova-push">Mandami una prova</button>`}${IOS ? `<p class="piccolo" style="margin-top:8px">Su iPhone le notifiche funzionano dopo aver messo DamaLog nella schermata Home.</p>` : ""}</div>
  ${l.length ? `<div class="elenco">${l.map((a) => `<a class="voce" href="${e(a.link || "#avvisi")}" style="${a.letto ? "" : "border-color:color-mix(in srgb,var(--main) 50%,transparent)"}"><span class="ic">${ic("campana")}</span><span class="tx"><b>${e(a.titolo)}</b><small>${e(a.testo)}</small><small>${e(quando(a.quando))}</small></span></a>`).join("")}</div>` : `<p class="vuoto">${ic("campana", 30)}Nessun avviso.</p>`}`;
  $("#attiva-push")?.addEventListener("click", () => attivaPush()); $("#prova-push")?.addEventListener("click", async () => { try { await attivaPush(true); await api("POST", "/api/push/prova", {}); brindisi("Inviata"); } catch (er) { brindisi(er.message, "male"); } });
}
const b64 = (s) => { const p = "=".repeat((4 - (s.length % 4)) % 4), r = atob((s + p).replace(/-/g, "+").replace(/_/g, "/")); return Uint8Array.from([...r].map((c) => c.charCodeAt(0))); };
async function attivaPush(zitto) {
  try {
    if (!("serviceWorker" in navigator) || !("PushManager" in window)) throw new Error("Su questo telefono le notifiche si attivano dopo aver aggiunto l’app alla schermata Home.");
    if (!st.push) throw new Error("Serve la rete per attivare le notifiche.");
    if ((await Notification.requestPermission()) !== "granted") throw new Error("Le notifiche sono spente nelle impostazioni del telefono.");
    const reg = await navigator.serviceWorker.ready, sub = (await reg.pushManager.getSubscription()) || (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64(st.push) }));
    await api("POST", "/api/push", { sub: sub.toJSON() }); if (!zitto) { brindisi("Notifiche attive"); vistaAvvisi(); }
  } catch (er) { if (zitto) throw er; brindisi(er.message, "male"); }
}
function vistaInstalla() {
  const I = window.Installa;
  $("#v-installa").innerHTML = `<h1 id="t-installa">DamaLog <em>sul telefono</em></h1><div class="carta lime">${I?.dentro ? `<p style="margin:0"><b>È già installata:</b> la stai usando dalla sua icona.</p>` : `<p>Mettila tra le tue app: si apre a tutto schermo e funziona anche senza rete.</p><button class="b primo largo grande" type="button" id="installa">${ic("telefono", 22)} Installa DamaLog</button>`}</div>
  <div class="carta"><h3>Funziona anche senza rete</h3><p class="piccolo">In galleria o in campagna senza campo: inizi e finisci il turno, segni le consegne con firma e foto, i rifornimenti e le temperature. Tutto parte da solo quando torna la rete.</p></div>
  <div class="carta"><h3>Pronta per Apple e Google</h3><p class="piccolo">DamaLog è un’app web installabile: icone, schermata d’avvio, notifiche e funzionamento senza rete sono già pronti. Per pubblicarla su App Store e Google Play serve l’account sviluppatore Apple o Google di Dama Group.</p></div>`;
  $("#installa")?.addEventListener("click", () => window.Installa?.apri());
}

/* ================= MUSICA ROCK ================= */
let eqGiro = 0;
function vistaMusica() {
  const M = window.DamaMusica, v = $("#v-musica"); cancelAnimationFrame(eqGiro);
  if (!M) { v.innerHTML = `<h1 id="t-musica">Musica <em>rock</em></h1><div class="vuoto">${ic("musica", 34)}La musica non è disponibile su questo browser.</div>`; return; }
  const s = M.stato();
  v.innerHTML = `<h1 id="t-musica">Musica <em>rock</em></h1><p class="sotto">Rock originale suonato dal telefono, sempre diverso: niente da scaricare, niente pubblicità, nessun brano di altri. Si ferma quando chiudi l’app e si spegne con ♪ in alto.</p>
  <div class="carta lime musica-carta"><div class="riga fra"><div><b id="mu-nome">${e(s.suona ? s.nome : "Spenta")}</b><br><small class="piccolo" id="mu-info">${s.suona && s.bpm ? `${s.bpm} battiti al minuto · in ${e(s.tono)}` : "Tocca Accendi"}</small></div><button class="b primo grande" type="button" id="mu-si" aria-pressed="${s.suona}">${ic(s.suona ? "stop" : "play", 22)} ${s.suona ? "Spegni" : "Accendi"}</button></div>
  <div class="eq" id="mu-eq" aria-hidden="true">${"<i></i>".repeat(16)}</div><button class="b largo" type="button" id="mu-salta">${ic("dx", 20)} Un altro brano</button></div>
  <div class="carta"><h3>Stile</h3><div class="filtri" role="group" aria-label="Stile">${[["auto", "Automatico"], ...Object.entries(s.stili)].map(([k, n]) => `<button type="button" data-stile="${k}" aria-pressed="${s.stile === k}">${e(n)}</button>`).join("")}</div>
  <label class="campo">Volume<input type="range" id="mu-vol" min="0.05" max="1" step="0.01" value="${s.vol}" aria-label="Volume della musica"></label>
  <label class="interruttore">Riff di chitarra<small>Un colpo di chitarra quando inizi e finisci il turno</small><input type="checkbox" id="mu-riff" ${s.riff ? "checked" : ""}></label></div>
  <p class="piccolo">La musica è generata nel telefono con il Web Audio: è originale, senza diritti da pagare. Su iPhone rispetta il tasto silenzioso e si mescola con la radio o il navigatore. La stessa musica c’è nelle altre app di Dama Group.</p>`;
  $("#mu-si").onclick = async () => { if (M.stato().suona) M.spegni(); else await M.accendi(); vistaMusica(); };
  $("#mu-salta").onclick = async () => { if (!M.stato().suona) await M.accendi(); M.salta(); setTimeout(vistaMusica, 250); };
  $("#mu-vol").oninput = (x) => M.imposta({ vol: +x.target.value });
  $("#mu-riff").onchange = (x) => { M.imposta({ riff: x.target.checked }); if (x.target.checked) M.riff("inizio"); };
  v.querySelectorAll("[data-stile]").forEach((b) => { b.onclick = () => { M.imposta({ stile: b.dataset.stile }); setTimeout(vistaMusica, 250); }; });
  const barre = [...v.querySelectorAll("#mu-eq i")], giro = () => { if (vistaOra !== "musica" || document.hidden) return; const l = M.livelli(16); barre.forEach((b, i) => { b.style.transform = `scaleY(${0.06 + l[i] * 0.94})`; }); eqGiro = requestAnimationFrame(giro); };
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches) giro();
}
addEventListener("load", () => window.DamaMusica?.suCambio(() => { if (vistaOra === "musica") { const s = window.DamaMusica.stato(); const n = $("#mu-nome"); if (n) { n.textContent = s.suona ? s.nome : "Spenta"; $("#mu-info").textContent = s.suona && s.bpm ? `${s.bpm} battiti al minuto · in ${s.tono}` : "Tocca Accendi"; } } }));

/* ================= DAMA WORK: chiave di sola lettura per turni e ore ================= */
async function vistaIntegrazioni() {
  const v = $("#v-integrazioni");
  v.innerHTML = `<h1 id="t-integrazioni">Dama <em>Work</em></h1><p class="sotto">Dama Work legge da DamaLog i turni, le ore di lavoro e di guida, le pause e il piano dei turni, con una chiave di sola lettura che puoi togliere quando vuoi.</p>
  <div id="int-l"><p class="piccolo">Caricamento…</p></div>
  <form class="carta" id="f-int"><h3>Nuova chiave</h3><label class="campo">Per chi<input class="in" name="nome" value="Dama Work" maxlength="40" required></label><button class="b primo largo" type="submit">${ic("catena", 20)} Crea la chiave</button><div id="int-nuova" aria-live="polite"></div></form>
  <details class="carta"><summary><b>Per chi programma</b></summary><p class="piccolo">GET https://${HOST}/api/integrazioni/turni?da=AAAA-MM-GG&amp;a=AAAA-MM-GG con l’intestazione <code>Authorization: Bearer</code> e la chiave. Risponde con le persone, i turni (ore decimali: lavoro, guida, altro lavoro, pause, disponibilità, notturne; soste con inizio e fine; km; mezzo) e il piano. Al massimo 93 giorni per volta; senza date, gli ultimi 31 giorni. Solo lettura.</p></details>`;
  const elenco = async () => {
    try { const { chiavi } = await api("GET", "/api/integrazioni"); $("#int-l").innerHTML = chiavi.length ? `<div class="elenco">${chiavi.map((k) => `<div class="voce" style="--c:var(--main)"><span class="ic">${ic("chiave")}</span><span class="tx"><b>${e(k.nome)}</b><small>Creata ${e(quando(k.creata))} · ${k.usata ? "usata " + e(quando(k.usata)) : "mai usata"}</small></span><button class="b fantasma" type="button" data-togli-k="${e(k.id)}" aria-label="Togli la chiave">${ic("cestino", 20)}</button></div>`).join("")}</div>` : `<div class="vuoto">${ic("catena", 34)}Nessuna chiave: Dama Work non legge niente.</div>`; }
    catch (er) { $("#int-l").innerHTML = `<p class="nota male">${e(er.message)}</p>`; }
  };
  v.onclick = async (x) => { const t = x.target.closest("[data-togli-k]"); if (t && confirm("Togliere la chiave? Dama Work non potrà più leggere i turni.")) { try { await api("DELETE", "/api/integrazioni/" + t.dataset.togliK); brindisi("Chiave tolta"); elenco(); } catch (er) { brindisi(er.message, "male"); } } const c = x.target.closest("[data-copia-k]"); if (c) { try { await navigator.clipboard.writeText(c.dataset.copiaK); brindisi("Copiata"); } catch { brindisi("Selezionala e copiala a mano", "male"); } } };
  $("#f-int").onsubmit = async (x) => { x.preventDefault(); try { const r = await api("POST", "/api/integrazioni", { nome: x.target.nome.value }); $("#int-nuova").innerHTML = `<p class="nota lime" style="margin-top:12px">Copiala adesso e incollala in Dama Work: <b>non si vedrà più</b>.<br><code class="codice" style="word-break:break-all;user-select:all">${e(r.chiave)}</code></p><button class="b" type="button" data-copia-k="${e(r.chiave)}">${ic("copia", 20)} Copia</button>`; elenco(); } catch (er) { brindisi(er.message, "male"); } };
  elenco();
}

/* ================= navigazione ================= */
const VISTE = { agenti: vistaUffici, turno: () => conUffici("#v-turno", vistaTurno), turni: vistaTurni, giri: vistaGiri, giro: vistaGiro, clienti: vistaClienti, mezzi: vistaMezzi, mezzo: vistaMezzo, altro: vistaAltro, piano: vistaPiano, richieste: vistaRichieste, rifornimenti: vistaRifornimenti, spese: vistaSpese, temperature: vistaTemperature, controlli: vistaControlli, problemi: vistaProblemi, incidenti: vistaIncidenti, incidente: vistaIncidente, rapporto: vistaRapporto, bacheca: vistaBacheca, riepilogo: vistaRiepilogo, squadra: vistaSquadra, esporta: vistaEsporta, controlla: vistaControlla, posizione: vistaPosizione, entra: vistaEntra, avvisi: vistaAvvisi, installa: vistaInstalla, preventivi: vistaPreventivi, preventivo: vistaPreventivo, stampa: vistaStampa, tariffe: vistaTariffe, integrazioni: vistaIntegrazioni, musica: vistaMusica, direzione: vistaDirezione, mappamondo: vistaMappamondo };
const LIBERE = ["entra", "installa"], FISSE = ["agenti", "entra", "squadra", "avvisi", "controlla", "installa", "posizione", "esporta", "mappamondo", "musica", "integrazioni", "stampa", "tariffe", "incidente", "rapporto"];
const SOLO_CAPO = ["agenti", "preventivi", "preventivo", "stampa", "tariffe", "integrazioni"];
let vistaOra = "";
function mostra() {
  const [k0, qs] = location.hash.slice(1).split("?"); let k = (k0 || "turno").split("/")[0]; const q = new URLSearchParams(qs || "");
  if (k === "profilo") { history.replaceState(null, "", "#altro"); if (st.io) { Insieme.apri("profilo"); Insieme.aggiorna(); } return mostra(); }
  if (k === "colori") { history.replaceState(null, "", "#altro"); Colori.apri(); return mostra(); }
  if (k === "esci") { esci(); return; }
  if (!st.io && !LIBERE.includes(k)) k = "entra";
  if (st.io && SOLO_CAPO.includes(k) && !capo()) k = "altro";
  const v = VISTE[k] ? k : "turno"; vistaOra = v; document.querySelector("#foglio[open]")?.close();
  $$(".vista").forEach((s) => s.classList.toggle("su", s.id === "v-" + v));
  $("nav.sotto-barra").hidden = !st.io; if (st.io) tabs(v);
  const f = st.io && FAB[v]; $("#fab").hidden = !f || (f[2] && !capo()); if (f) $("#fab").setAttribute("aria-label", f[0]);
  VISTE[v](q); scrollTo(0, 0);
}
function ridisegna() {
  rete(); if (!st.io || !vistaOra || FISSE.includes(vistaOra)) return; tabs(vistaOra);
  if (document.activeElement?.closest?.(".vista") && document.activeElement.matches("input,textarea,select")) { if (vistaOra === "clienti") VISTE.clienti(); return; }
  const y = scrollY, [, qs] = location.hash.slice(1).split("?"); VISTE[vistaOra](new URLSearchParams((qs || "").replace(/(^|&)nuovo=1/, ""))); scrollTo(0, y);
}
function rete() {
  const n = daInviare(), r = $("#rete"), t = $("#rete-t"); if (!r) return;
  r.classList.toggle("fuori", !st.inRete); t.textContent = !st.io ? "Logistics" : !st.inRete ? (n ? `Senza rete, ${n} da inviare` : "Senza rete") : n ? `Invio di ${n}…` : "Logistics";
}
addEventListener("hashchange", mostra);
suCambio(ridisegna);
/** DesiLog è diventata DamaLog: chi la apre dall'indirizzo di prima continua a lavorare come sempre, e sa qual è quello nuovo */
function casaNuova() {
  const c = $("#casa-nuova"); if (!c || location.hostname !== VECCHIO) return; try { if (localStorage.getItem("desilog.casa")) return; } catch {}
  c.innerHTML = `<h3>DesiLog ora si chiama DamaLog</h3><p>Il nuovo indirizzo è <b>${HOST}</b>. Questo continua a funzionare e i dati sono gli stessi: non devi rifare niente.</p><p class="piccolo">Se vuoi il nome e il logo nuovi sulla schermata Home, apri il nuovo indirizzo, entra con lo stesso nome e lo stesso PIN e aggiungilo alla Home.</p><div class="riga"><a class="b primo" href="https://${HOST}/">Apri DamaLog</a><button class="b" type="button">Ho capito</button></div>`;
  c.hidden = false; c.querySelector("button").onclick = () => { try { localStorage.setItem("desilog.casa", "1"); } catch {} c.hidden = true; };
}
casaNuova();
$("#fab").onclick = () => { const f = FAB[vistaOra]; if (f) f[1](); };

/* ================= profilo e avvio ================= */
function avatar() {
  const t = $("#io-tasto"), io = st.io; t.innerHTML = io ? (io.foto ? `<img src="${e(io.foto)}" alt="">` : `<b>${e(io.nome.split(/\s+/).map((x) => x[0]).join("").slice(0, 2).toUpperCase())}</b>`) : ic("persona", 22);
  t.setAttribute("aria-label", io ? `Il profilo di ${io.nome}` : "Entra"); $("#avvisi-tasto").hidden = !io;
}
async function entrato() {
  avatar(); Insieme.entrato(); salvaIo(); if (!st.io) return;
  await apriDati(); rete();
  sinc().then(() => { rete(); if (vistaOra && !FISSE.includes(vistaOra)) ridisegna(); });
  api("GET", "/api/profili").then((r) => { st.profili = r.profili; salvaIo(); }).catch(() => {});
  api("GET", "/api/avvisi").then(({ avvisi }) => { $("#avvisi-tasto .pallino").hidden = !avvisi.some((a) => !a.letto); }).catch(() => {});
}
async function esci() {
  if (daInviare() && !confirm(`Ci sono ${daInviare()} dati non ancora inviati: se esci senza rete si perdono. Uscire lo stesso?`)) { vai("#altro"); return; }
  try { await api("POST", "/api/esci", {}); } catch {} await chiudiDati(true); st.io = null; salvaIo(); avatar(); Insieme.entrato(); brindisi("Sei uscito"); vai("#entra");
}
quandoFuori(async () => { await chiudiDati(false); st.io = null; salvaIo(); avatar(); brindisi("Entra di nuovo con il tuo PIN", "male"); vai("#entra"); });
async function salvaFoto(dati) {
  let r; try { r = await fetch("/api/foto", { method: dati ? "POST" : "DELETE", headers: { "X-Dama": "1", "Content-Type": "image/jpeg" }, body: dati || undefined, credentials: "same-origin" }); } catch { throw new Error("Sei senza connessione: riprova dopo."); }
  const o = await r.json().catch(() => ({})); if (!r.ok) throw new Error(o.errore || "La foto non è stata salvata"); st.io.foto = o.foto; salvaIo(); avatar();
}
Insieme.prepara({
  app: "desilog", nome: "DamaLog", indirizzo: HOST, ospiti: [VECCHIO], segreto: "PIN", chi: "Il tuo nome", sorelle: SORELLE,
  io: () => (st.io ? { nome: st.io.nome, ruolo: st.io.ruolo === "capo" ? "Gestisce DamaLog" : "Autista", foto: st.io.foto, colore: st.io.colore } : null),
  api, foto: { salva: salvaFoto, togli: () => salvaFoto(null) }, dice: brindisi, esci, rientrato: () => vai("#entra"),
  cambia: (vecchio, nuovo) => api("POST", "/api/pin", { vecchio, nuovo }), profili: () => st.profili.map((p) => ({ id: p.id, nome: p.nome })),
  righe: () => [{ ic: "persona", t: "La squadra", s: "Chi usa DamaLog", fai: () => vai("#squadra") }],
  musica: window.DamaMusica && { acceso: () => DamaMusica.stato().si, metti: (si) => (si ? DamaMusica.accendi() : DamaMusica.spegni()) },
});
window.Gruppo?.prepara({
  nome: "DamaLog", api, io: () => (st.io ? { id: st.io.id, nome: st.io.nome } : null), dove: () => location.hash.slice(0, 40), segreto: "PIN", font: "system-ui", titolo: "Titolo", titoloPeso: "400", dice: brindisi,
  stile: { fondo: "var(--piano2)", piano: "var(--piano)", testo: "var(--testo)", testo2: "var(--testo2)", bordo: "var(--linea2)", filo: "1px", link: "var(--main-t)", rosso: "var(--rosso)" },
  eliminaTesto: () => (st.io?.ruolo === "capo" ? "Se sei l’unica persona che gestisce DamaLog non puoi eliminarti da qui: prima dai la gestione a un’altra persona da «Squadra»." : "Il tuo profilo, il PIN, la foto e gli avvisi vengono cancellati subito. Il lavoro che hai segnato (turni, consegne, spese) resta alla ditta, che deve conservarlo. Non si può tornare indietro."),
  elimina: (pin) => api("POST", "/api/io/elimina", { pin }),
  eliminato: async () => { await chiudiDati(true); st.io = null; salvaIo(); avatar(); Insieme.entrato(); brindisi("Account eliminato"); vai("#entra"); },
});
Colori.collega({ salva: () => {} });
window.DamaMusica?.prepara({ app: "desilog", tasto: "#musica-tasto", dice: brindisi });
$("#io-tasto").onclick = () => { if (st.io) { Insieme.apri("profilo"); Insieme.aggiorna(); } else vai("#entra"); };
$("#avvisi-tasto").onclick = () => vai("#avvisi");
if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => {});
document.addEventListener("visibilitychange", () => { if (!document.hidden && st.io) sinc(); });
setInterval(() => { if (!document.hidden && st.io) sinc(); }, 20000);
addEventListener("online", () => { st.inRete = true; rete(); sinc(); });
addEventListener("offline", () => { st.inRete = false; rete(); });
(async () => {
  try { const r = await api("GET", "/api/io"); st.io = r.io || null; st.push = r.push || ""; st.attiva = !!r.attiva; if (!st.io) salvaIo(); }
  catch { leggiIo(); st.inRete = false; } // senza rete: si lavora con l'ultimo profilo entrato su questo telefono
  await entrato(); mostra(); if (st.io?.provvisorio) scegliPin();
})();
