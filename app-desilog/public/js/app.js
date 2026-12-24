/* DamaLog · navigazione, accesso, squadra, avvisi, Dama Shield, installazione e avvio. Proprietà di Dama Group. */
import { HOST, VECCHIO, SHIELD, VERSIONE, $, $$, e, st, capo, ic, api, brindisi, vai, S, apriDati, chiudiDati, sinc, suCambio, quandoFuori, daInviare, lista, quando, oggiG, posAttiva, mettiPos, dovesono, IOS } from "./base.js";
import { vistaTurno, vistaTurni, aperto, giriDelGiorno, esitiDi } from "./v-turno.js";
import { vistaGiri, vistaGiro, foglioGiro } from "./v-giri.js";
import { vistaClienti, vistaMezzi, vistaMezzo, foglioCliente, foglioMezzo } from "./v-anag.js";
import { vistaRifornimenti, vistaSpese, vistaTemperature, vistaControlli, vistaProblemi, vistaBacheca, vistaPiano, vistaRichieste, vistaRiepilogo, vistaEsporta, foglioRif, foglioSpesa, foglioTemp, foglioPiano } from "./v-registri.js";
import { analizza } from "./motore.js";

const SORELLE = [HOST, VECCHIO, "dama-shield.up.railway.app", "dama-group.up.railway.app", "app-production-4073aa21.up.railway.app", "dama-home.up.railway.app", "dama-work-production.up.railway.app", "stelvio-production.up.railway.app", "alfanauti-club.up.railway.app"];
const DAMA_WORK = "https://dama-work-production.up.railway.app";
const salvaIo = () => { try { if (st.io) localStorage.setItem("desilog.io", JSON.stringify(st.io)); else localStorage.removeItem("desilog.io"); localStorage.setItem("desilog.profili", JSON.stringify(st.profili)); } catch {} };
const leggiIo = () => { try { st.io = JSON.parse(localStorage.getItem("desilog.io") || "null"); st.profili = JSON.parse(localStorage.getItem("desilog.profili") || "[]"); } catch {} };

/* ================= barra in basso ================= */
const TABS = [["turno", "Turno", "orologio"], ["giri", "Giri", "rotta"], ["clienti", "Clienti", "clienti"], ["mezzi", "Mezzi", "camion"], ["altro", "Altro", "altro"]];
const DI = { giro: "giri", mezzo: "mezzi", turni: "turno" };
function tabs(att) {
  const sez = DI[att] || att, dentro = !!aperto(), resto = giriDelGiorno(st.io.id).reduce((n, g) => { const es = esitiDi(g.id); return n + g.dati.tappe.filter((t) => !es.has(t.id)).length; }, 0);
  $("#tabs").innerHTML = TABS.map(([k, n, i]) => `<a class="tab ${k === "turno" && dentro ? "in-turno" : ""}" href="#${k}"${sez === k || (k === "altro" && !TABS.some((t) => t[0] === sez)) ? ' aria-current="page"' : ""}>${ic(i, 24)}<span>${n}</span>${k === "giri" && resto ? `<i class="bollino">${resto}</i>` : ""}</a>`).join("");
}
const FAB = { giri: ["Nuovo giro", () => foglioGiro(null)], clienti: ["Nuovo cliente o fornitore", () => foglioCliente(null)], mezzi: ["Nuovo mezzo", () => foglioMezzo(null), true], rifornimenti: ["Nuovo rifornimento", () => foglioRif(null)], spese: ["Nuova spesa", () => foglioSpesa(null)], temperature: ["Nuova temperatura", () => foglioTemp(null)], piano: ["Nuovo turno nel piano", () => foglioPiano(null, oggiG()), true] };

/* ================= ALTRO ================= */
function vistaAltro() {
  const probl = lista("problema").filter((p) => p.dati.stato !== "risolto").length, rich = lista("richiesta").filter((r) => r.dati.stato === "attesa" && (capo() ? r.autore !== st.io.id : r.autore === st.io.id)).length;
  const lavoro = [["#piano", "calendario", "Piano turni", "La settimana di tutti"], ["#richieste", "sole", "Ferie e permessi", rich ? `${rich} in attesa` : "Chiedi e ricevi risposta"], ["#problemi", "avviso", "Problemi", probl ? `${probl} aperti` : "Guasti, ritardi, incidenti"], ["#bacheca", "megafono", "Bacheca", "Comunicazioni"], ["#controlli", "spunta", "Controlli", "Prima di partire"], ["#temperature", "termometro", "Temperature", "Catena del freddo"], ["#rifornimenti", "pompa", "Rifornimenti", "Litri e consumi"], ["#spese", "scontrino", "Spese", "Pedaggi, parcheggi"], ["#riepilogo", "grafico", "Riepilogo", "Ore, km, tappe"], ["#turni", "orologio", capo() ? "Turni squadra" : "I miei turni", "Lo storico"]];
  const sistema = [["#squadra", "squadra", capo() ? "Squadra e inviti" : "La squadra", capo() ? "Profili e codici" : "Chi usa DamaLog"], ["#esporta", "scarica", "Esporta", "Excel e copia"], ["#controlla", "scudo", "Controlla un link", "Con Dama Shield"], ["#posizione", "pin", "Posizione", posAttiva() ? "Attiva" : "Spenta"], ["#avvisi", "campana", "Avvisi", "Notifiche"], ["#profilo", "persona", "Il tuo profilo", "Foto, PIN, telefoni"], ["#colori", "colori", "Colori", "Chiaro, scuro"], ["#installa", "telefono", "Sul telefono", "iPhone e Android"]];
  const g = (l) => `<div class="menu-griglia">${l.map(([h, i, t, s]) => `<a href="${h}"><span class="ic">${ic(i)}</span><span>${t}<br><small>${e(s)}</small></span></a>`).join("")}</div>`;
  $("#v-altro").innerHTML = `<h1 id="t-altro"><em>Altro</em></h1><div class="gruppo-tit">Lavoro</div>${g(lavoro)}<div class="gruppo-tit">App e sicurezza</div>${g(sistema)}
  <div class="menu" style="margin-top:14px"><a class="menu-voce" href="${DAMA_WORK}" target="_blank" rel="noopener"><span class="ic">${ic("lavoro")}</span><span>Apri Dama Work<small>Le ore di DamaLog si esportano anche per Dama Work</small></span><span class="freccia">${ic("dx", 20)}</span></a>
  <a class="menu-voce" href="/privacy.html"><span class="ic">${ic("privacy")}</span><span>Privacy<small>I tuoi dati, spiegati semplice</small></span></a><a class="menu-voce" href="#esci"><span class="ic">${ic("esci")}</span><span>Esci<small>Da questo telefono</small></span></a></div>
  <p class="piede-dama"><b>DamaLog Logistics</b><br>Proprietà di Dama Group, versione ${VERSIONE}</p>`;
}

/* ================= SQUADRA ================= */
async function vistaSquadra() {
  const v = $("#v-squadra"); try { st.profili = (await api("GET", "/api/profili")).profili; salvaIo(); } catch {}
  v.innerHTML = `<h1 id="t-squadra">La <em>squadra</em></h1><p class="sotto">Ogni autista ha il suo profilo con il suo PIN: vede i clienti, i mezzi, il piano e i suoi giri. Solo chi gestisce vede tutto e modifica mezzi, piano e bacheca.</p>
  <div class="elenco">${st.profili.map((p) => { const t = aperto(p.id); return `<div class="voce" style="--c:${p.ruolo === "capo" ? "var(--main)" : "#8fd3ff"}"><span class="ic">${p.foto ? `<img src="${e(p.foto)}" alt="" style="width:100%;height:100%;border-radius:11px;object-fit:cover">` : ic("persona")}</span><span class="tx"><b>${e(p.nome)}${p.id === st.io.id ? " (tu)" : ""}</b><small>${p.ruolo === "capo" ? "Gestisce DamaLog" : "Autista"}${t ? ` · <span style="color:var(--verde)">in turno</span>` : ""}</small></span>${capo() && p.id !== st.io.id ? `<span class="riga" style="gap:6px;flex-wrap:nowrap"><button class="b piccolo" type="button" data-ruolo="${e(p.id)}" data-a="${p.ruolo === "capo" ? "membro" : "capo"}">${p.ruolo === "capo" ? "Autista" : "Gestisce"}</button><button class="b piccolo rosso" type="button" data-togli-p="${e(p.id)}" aria-label="Togli ${e(p.nome)}">${ic("x", 16)}</button></span>` : ""}</div>`; }).join("")}</div>
  ${capo() ? `<div class="carta lime" style="margin-top:16px"><h3>Aggiungi qualcuno</h3><p class="piccolo">Crea un codice d’invito: vale 7 giorni, una volta sola. La persona apre ${HOST}, tocca «Hai un codice d’invito?» e sceglie il suo PIN.</p><div class="riga"><button class="b primo" type="button" data-invito="membro">${ic("camion", 20)} Codice per un autista</button><button class="b" type="button" data-invito="capo">Codice per chi gestisce</button></div><div id="codice-inv"></div></div>
  <details class="carta"><summary><b>Registro delle attività</b></summary><div id="registro" style="margin-top:10px"><p class="piccolo">Caricamento…</p></div></details>` : ""}`;
  v.onclick = async (x) => {
    const i = x.target.closest("[data-invito]"), t = x.target.closest("[data-togli-p]"), r = x.target.closest("[data-ruolo]"), m = x.target.closest("[data-manda]");
    if (i) try { const c = await api("POST", "/api/inviti", { ruolo: i.dataset.invito }); $("#codice-inv").innerHTML = `<p class="nota lime" style="margin-top:12px">Codice: <b class="codice">${e(c.codice)}</b><br>Vale fino al ${new Date(c.scade).toLocaleDateString("it-IT")}.</p>${navigator.share ? `<button class="b sole" type="button" data-manda="${e(c.codice)}">Mandalo</button>` : ""}`; } catch (er) { brindisi(er.message, "male"); }
    if (m) try { await navigator.share({ title: "DamaLog", text: `Entra in DamaLog, la logistica di Dama Group: https://${HOST} · codice d’invito ${m.dataset.manda}` }); } catch {}
    if (r) try { await api("POST", "/api/profili/" + r.dataset.ruolo, { ruolo: r.dataset.a }); brindisi("Fatto"); vistaSquadra(); } catch (er) { brindisi(er.message, "male"); }
    if (t && confirm("Togliere questo profilo? I suoi turni e le sue consegne restano.")) try { await api("DELETE", "/api/profili/" + t.dataset.togliP); vistaSquadra(); } catch (er) { brindisi(er.message, "male"); }
  };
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
  <div class="carta"><label class="interruttore">Usa la mia posizione<small>Solo in quattro momenti, mai di continuo</small><input type="checkbox" id="pos-si" ${posAttiva() ? "checked" : ""}></label>
  <p class="piccolo">Se la attivi, DamaLog salva dove sei <b>solo</b> quando inizi e finisci il turno, quando segni una consegna e quando segnali un problema (così chi gestisce sa dove mandare aiuto). Non segue i tuoi spostamenti e non funziona ad app chiusa.</p>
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
  const invia = (via) => async (x) => { x.preventDefault(); const f = x.target, b = f.querySelector("[type=submit]"); b.disabled = true; try { const r = await api("POST", via, { ...Object.fromEntries(new FormData(f)), tel: window.Insieme?.telefono || "" }); st.io = r.io; st.attiva = false; await entrato(); brindisi(`Ciao ${st.io.nome}!`); vai("#turno"); } catch (er) { brindisi(er.message, "male"); b.disabled = false; } };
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
let prontoInstalla = null; addEventListener("beforeinstallprompt", (x) => { x.preventDefault(); prontoInstalla = x; });
function vistaInstalla() {
  $("#v-installa").innerHTML = `<h1 id="t-installa">DamaLog <em>sul telefono</em></h1><div class="carta">${IOS ? `<ol style="margin:0;padding-left:22px;line-height:1.7"><li>Apri questa pagina con <b>Safari</b>.</li><li>Tocca <b>Condividi</b> (il quadrato con la freccia in su).</li><li>Scegli <b>Aggiungi alla schermata Home</b>, poi <b>Aggiungi</b>.</li></ol>` : prontoInstalla ? `<button class="b primo largo grande" type="button" id="installa">Installa DamaLog</button>` : `<p>Apri il menu del browser (i tre puntini) e scegli <b>Installa app</b> o <b>Aggiungi a schermata Home</b>.</p>`}</div>
  <div class="carta"><h3>Funziona anche senza rete</h3><p class="piccolo">In galleria o in campagna senza campo: inizi e finisci il turno, segni le consegne con firma e foto, i rifornimenti e le temperature. Tutto parte da solo quando torna la rete.</p></div>
  <div class="carta"><h3>Pronta per Apple e Google</h3><p class="piccolo">DamaLog è un’app web installabile: icone, schermata d’avvio, notifiche e funzionamento senza rete sono già pronti. Per pubblicarla su App Store e Google Play serve l’account sviluppatore Apple o Google di Dama Group.</p></div>`;
  $("#installa")?.addEventListener("click", async () => { prontoInstalla.prompt(); await prontoInstalla.userChoice; prontoInstalla = null; vistaInstalla(); });
}

/* ================= navigazione ================= */
const VISTE = { turno: vistaTurno, turni: vistaTurni, giri: vistaGiri, giro: vistaGiro, clienti: vistaClienti, mezzi: vistaMezzi, mezzo: vistaMezzo, altro: vistaAltro, piano: vistaPiano, richieste: vistaRichieste, rifornimenti: vistaRifornimenti, spese: vistaSpese, temperature: vistaTemperature, controlli: vistaControlli, problemi: vistaProblemi, bacheca: vistaBacheca, riepilogo: vistaRiepilogo, squadra: vistaSquadra, esporta: vistaEsporta, controlla: vistaControlla, posizione: vistaPosizione, entra: vistaEntra, avvisi: vistaAvvisi, installa: vistaInstalla };
const LIBERE = ["entra", "installa"], FISSE = ["entra", "squadra", "avvisi", "controlla", "installa", "posizione", "esporta"];
let vistaOra = "";
function mostra() {
  const [k0, qs] = location.hash.slice(1).split("?"); let k = k0 || "turno"; const q = new URLSearchParams(qs || "");
  if (k === "profilo") { history.replaceState(null, "", "#altro"); if (st.io) { Insieme.apri("profilo"); Insieme.aggiorna(); } return mostra(); }
  if (k === "colori") { history.replaceState(null, "", "#altro"); Colori.apri(); return mostra(); }
  if (k === "esci") { esci(); return; }
  if (!st.io && !LIBERE.includes(k)) k = "entra";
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
});
Colori.collega({ salva: () => {} });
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
  await entrato(); mostra();
})();
