// Dama Home · collegare i dispositivi: che cosa, con quale app, poi un passo per schermata
import { S, e, n, ic, fa } from "./base.js?v=__BUILD__";
const sito = (u, t) => `<a class="bot min" href="${u}" target="_blank" rel="noopener">${ic("external-link")}${t}</a>`;
const grande = (u, t) => `<a class="bot pieno largo" href="${u}" target="_blank" rel="noopener">${ic("external-link")}${t}</a>`;
const campo = (nome, tipo, etichetta, aiuto = "", extra = "") => `<label class="campo">${etichetta}${aiuto ? `<small>${aiuto}</small>` : ""}<input name="${nome}" type="${tipo}" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" ${extra} required></label>`;
const invia = (t = "Collega") => `<button class="bot pieno largo" style="margin-top:18px">${ic("link")}${t}</button>`;
export const copia = (t) => `<span class="copia"><code>${e(t)}</code><button type="button" class="bot min" data-a="copia" data-t="${e(t)}">${ic("copy")}Copia</button></span>`;
export const MARCHI = { smartlife: ["#E8622C", "SL"], klarstein: ["#1F1F1F", "K"], imou: ["#F07F13", "im"], smartthings: ["#1B87D6", "ST"], cloudedge: ["#2E6BD8", "CE"], alexa: ["#0E8FA8", "ax"], ponte: ["#FF4D6D", "TV"], homeassistant: ["#1595C9", "HA"], apple: ["#1B1230", "ap"] };
export const AC = { mio: false, privato: true, codice: null, da: "" };
const TITOLI = { ponte: "Fire Stick, Chromecast, Apple TV", homeassistant: "Home Assistant", apple: "Apple Casa e iPhone", smartlife: "Smart Life", klarstein: "Klarstein", imou: "Imou", smartthings: "SmartThings", cloudedge: "CloudEdge", alexa: "Alexa" };
const GEN = { firetv: "Fire TV", cast: "Chromecast", googletv: "Google TV", appletv: "Apple TV", homepod: "HomePod" };
const SPIEGA = {
  smartlife: "Lampadine, prese, clima, tapparelle e sensori di tante marche",
  klarstein: "Clima, stufe e deumidificatori Klarstein con il Wi-Fi",
  imou: "Telecamere e videocitofoni Imou",
  smartthings: "TV, lavatrice, frigo e clima Samsung",
  cloudedge: "Telecamere a batteria e solari",
  alexa: "Annunci sugli Echo e routine",
  ponte: "Telecomando, app, volume e pausa",
  homeassistant: "Philips Hue, LG, termostati, caldaie, stufe a pellet e centinaia di altre marche",
  apple: "Tutto quello che accendi già con l'iPhone",
};
/** Che cosa serve, detto prima di cominciare. */
const SERVE = { smartlife: "Meglio dal computer", klarstein: "Dopo Smart Life", smartthings: "Samsung chiede 4,99 dollari al mese", ponte: "Serve un computer acceso in casa", homeassistant: "Se usi già Home Assistant", apple: "Subito, dall'iPhone", alexa: "Meglio dal computer", imou: "Meglio dal computer" };
const COMANDO = (k) => copia("python3 ponte.py " + k) + `<p class="piccolo tenue" style="margin-top:8px">Su Windows, se non parte, scrivi <b>py</b> al posto di <b>python3</b>.</p>`;
const coppie = (l) => `<div class="coppie">${l.map(([a, b]) => `<div><small>${a}</small><b>${b}</b></div>`).join("")}</div>`;
const esperti = (h) => `<details class="altro"><summary>Per chi è esperto${ic("chevron-down")}</summary>${h}</details>`;
const modulo = (id, campi, t) => `<form data-f="collega" data-s="${id}">${campi}${invia(t)}</form>`;
const COMPUTER = matchMedia("(pointer: fine)").matches, APPLE = /iPhone|iPad|Macintosh/.test(navigator.userAgent), QUI = location.host + location.pathname.replace(/\/$/, "");
const daComputer = () => (COMPUTER ? [] : [{ t: "Apri Dama Home sul computer", h: `<p>Si fa una volta sola. Dal computer è più comodo: entra con il tuo nome utente a questo indirizzo.</p>${copia(QUI)}` }]);

/* Ogni collegamento è una fila di passi: t il titolo, h la spiegazione, b il pulsante grande. L'ultimo passo ha il modulo e non ha «avanti». */
const PASSI = {
  smartlife: () => [...daComputer(),
    { t: "Crea l'account Tuya", h: "<p>Tuya è la rete che fa funzionare Smart Life. È gratis: tocca <b>Sign up</b>, usa la tua email e scegli Italia. Poi entra.</p>", b: grande("https://platform.tuya.com", "Apri Tuya") },
    { t: "Crea il progetto", h: `<p>Su Tuya apri <b>Cloud</b>, poi <b>Development</b>, poi <b>Create Cloud Project</b>. Compila così:</p>${coppie([["Nome", "Dama Home"], ["Industry", "Smart Home"], ["Development Method", "Smart Home"], ["Data Center", "Central Europe Data Center"]])}<p>Conferma, e autorizza i servizi che ti propone.</p>` },
    { t: "Collega la tua app Smart Life", h: "<p>Nel progetto apri <b>Devices</b>, poi <b>Link App Account</b>, poi <b>Add App Account</b>. Compare un codice QR.</p><p>Nell'app Smart Life tocca <b>Io</b>, poi lo scanner in alto a destra, e inquadralo. Scegli il permesso per <b>controllare</b> i dispositivi.</p>" },
    { t: "Copia le due chiavi", h: `<p>Torna in <b>Overview</b>, copia le due chiavi e incollale qui.</p>${modulo("smartlife", campo("id", "text", "Access ID") + campo("segreto", "password", "Access Secret") + esperti(`<label class="campo">Centro dati<select name="regione"><option value="eu">Europa centrale (di solito è questo)</option><option value="we">Europa occidentale</option><option value="us">America ovest</option></select></label><p style="margin-top:14px"><b>Tempo reale.</b> Nel progetto apri «Message Service» e accendilo per l'Europa centrale: così l'app sa subito quando una porta si apre.</p><p style="margin-top:12px"><b>Piano gratuito.</b> Vale un mese e si rinnova gratis con un tocco. Comprende 26.000 richieste al mese, 50 dispositivi, e fino a 10 comandabili da altre app. Dama Home rallenta da sola per non finirle.</p>`))}` }],
  klarstein: () => [...(servizio("smartlife").collegato ? [] : [{ t: "Prima collega Smart Life", h: "<p>Molti apparecchi Klarstein con il Wi-Fi usano la stessa rete di Smart Life: quando c'è lei, arrivano anche loro.</p>", b: `<a class="bot pieno largo" href="#account/smartlife/1">${ic("link")}Collega Smart Life</a>` }]),
    { t: "Sposta l'apparecchio in Smart Life", h: `<p>Nell'app Smart Life tocca <b>+</b> e <b>Aggiungi dispositivo</b>. Sull'apparecchio Klarstein tieni premuto il tasto del Wi-Fi per circa 5 secondi, finché la spia lampeggia veloce. Poi segui l'app.</p>${esperti("<p>Un apparecchio può stare in una sola app per volta: quando passa in Smart Life sparisce dall'app Klarstein. Se Smart Life non lo trova, quel modello non si può collegare ad altre app.</p>")}` },
    { t: "Cercalo qui", h: "<p>Dopo un minuto compare da solo tra i dispositivi.</p>", b: `<button class="bot pieno largo" data-a="aggiorna" data-s="smartlife">${ic("refresh-cw")}Cerca adesso</button>`, fine: 1 }],
  imou: () => [...daComputer(),
    { t: "Entra in Imou", h: "<p>Usa la stessa email e la stessa password dell'app Imou Life.</p>", b: grande("https://open.imoulife.com", "Apri Imou") },
    { t: "Apri la console", h: "<p>Tocca <b>Console</b> (o <b>Control board</b>), poi <b>App Information</b>. Se ti chiede il nome dell'app, scrivi Dama Home.</p>" },
    { t: "Copia i due codici", h: `<p>Copia <b>App ID</b> e <b>App Secret</b> e incollali qui.</p>${modulo("imou", campo("id", "text", "App ID") + campo("segreto", "password", "App Secret") + esperti(`<label class="campo">Zona<select name="regione"><option value="fk">Europa</option><option value="sg">Asia</option><option value="or">America</option></select></label><p style="margin-top:14px">Ogni mese Imou regala 30.000 richieste e 2 GB di video. Per questo la diretta si ferma da sola dopo 2 minuti: basta un tocco per continuare.</p>`))}` }],
  smartthings: () => [
    { t: "Attiva il piano Samsung", h: "<p>Dal 15 dicembre 2026 Samsung fa pagare il collegamento con le altre app: il «Developer Plan» costa 4,99 dollari al mese, tasse escluse. Senza, i dispositivi si comandano solo dall'app SmartThings.</p>", b: grande("https://developer.smartthings.com/console/service-integrations/manage-plans", "Apri i piani Samsung") },
    { t: "Crea il codice", h: "<p>Tocca <b>Generate new token</b> e chiamalo Dama Home. In <b>Authorized Scopes</b> spunta tutte le voci sotto <b>Applications</b>. Vale 24 ore e serve una volta sola.</p>", b: grande("https://account.smartthings.com/tokens", "Crea il codice") },
    { t: "Incolla il codice", h: `<p>Poi si apre la pagina di Samsung: scegli la tua casa e dai il permesso.</p>${modulo("smartthings", campo("codice", "password", "Codice di SmartThings"), "Continua su Samsung")}` }],
  cloudedge: () => [
    { t: "Crea un secondo account CloudEdge", h: `<p>Nell'app CloudEdge registrati con un'altra email, solo per Dama Home. CloudEdge accetta un accesso per volta: con il tuo account principale il telefono verrebbe scollegato.</p>${esperti("<p>CloudEdge non offre un collegamento ufficiale. Dama Home usa una libreria libera fatta dalla comunità: di solito funziona, ma un aggiornamento di CloudEdge potrebbe fermarla.</p>")}` },
    { t: "Condividi le telecamere", h: "<p>Dal tuo account principale apri ogni telecamera, tocca <b>Condividi</b> e invita la seconda email. Poi accetta l'invito dal secondo account.</p>" },
    { t: "Scrivi il secondo account", h: `${modulo("cloudedge", campo("email", "email", "Email del secondo account", "", 'inputmode="email"') + campo("password", "password", "Password"))}<p class="tenue piccolo" style="margin-top:14px">La diretta delle telecamere a batteria impiega anche 20 secondi ad aprirsi, perché prima devono svegliarsi.</p>` }],
  ponte: () => { const s = servizio("ponte"); return [
    { t: "Serve un computer acceso in casa", h: `<p>Fire Stick, Chromecast e Apple TV rispondono solo dal Wi-Fi di casa. Un piccolo programma, il <b>ponte</b>, fa da tramite: va bene un Windows, un Mac o un Raspberry Pi che resta acceso.</p><details class="altro"><summary>Non ho un computer sempre acceso${ic("chevron-down")}</summary><p>Usa Alexa: crea una routine che accende la Fire TV o apre un'app, e avviala da Dama Home. Le TV Samsung funzionano anche con SmartThings.</p><div class="pulsanti" style="margin-top:12px"><a class="bot" href="#account/alexa/1">${ic("megaphone")}Alexa</a><a class="bot" href="#account/smartthings/1">${ic("tv")}Samsung</a></div></details>` },
    ...(COMPUTER ? [] : [{ t: "Apri Dama Home sul computer", h: `<p>Da qui in poi segui i passi su quel computer. Entra con il tuo nome utente a questo indirizzo.</p>${copia(QUI)}` }]),
    { t: "Installa Python", h: "<p>È gratis, e su Mac e Raspberry spesso c'è già. Su Windows, quando lo installi, spunta <b>Add Python to PATH</b>.</p>", b: grande("https://www.python.org/downloads/", "Scarica Python") },
    { t: "Scarica il ponte", h: "<p>Metti il file in una cartella facile da ritrovare.</p>", b: `<a class="bot pieno largo" href="/ponte.py" download="ponte.py">${ic("download")}Scarica il ponte</a>` },
    { t: "Crea il codice", h: `<p>Collega il ponte a questa casa. Vale 30 minuti.</p>${AC.codice ? `<div class="passaparola">${e(AC.codice.codice)}</div>` : ""}`, b: AC.codice ? "" : `<button class="bot pieno largo" data-a="ponte-codice">${ic("key")}Crea il codice</button>` },
    { t: "Accendi il ponte", h: `<p>Apri il terminale nella cartella del ponte e incolla questa riga.</p>${COMANDO(AC.codice?.codice || "CODICE")}${esperti(`<p>Per farlo partire da solo a ogni accensione:</p>${copia("python3 ponte.py --avvio")}`)}${s.vivo ? "" : '<p class="tenue" style="margin-top:14px">Quando il ponte parte, qui compare il pulsante per vedere le TV.</p>'}`, b: s.vivo ? `<a class="bot pieno largo" href="#account/ponte">${ic("tv")}Vedi le TV trovate</a>` : "", fine: 1 }]; },
  homeassistant: () => [
    { t: "Prepara l'indirizzo", h: "<p>Home Assistant è un programma gratuito che raduna quasi tutte le marche. Se lo usi già, Dama Home prende tutto da lì.</p><p>Serve un indirizzo che funzioni anche fuori casa e inizi con https. Il modo più semplice è Home Assistant Cloud, a pagamento.</p>", b: grande("https://www.home-assistant.io/cloud/", "Scopri come") },
    { t: "Crea il codice", h: "<p>In Home Assistant tocca il tuo nome in basso a sinistra, poi <b>Sicurezza</b>. In fondo trovi <b>Token di accesso di lunga durata</b>: tocca <b>Crea token</b> e chiamalo Dama Home.</p>" },
    { t: "Incolla indirizzo e codice", h: modulo("homeassistant", campo("url", "url", "Indirizzo", "", 'placeholder="https://…"') + campo("token", "password", "Codice (token)")) }],
  apple: () => [
    { t: "Crea il comando sull'iPhone", h: "<p>In <b>Comandi Rapidi</b> cerca l'azione <b>Controlla</b> della tua casa e scegli che cosa deve fare: accendere, spegnere, cambiare colore. Poi dai un nome al comando, per esempio Luci divano.</p>", b: APPLE ? `<a class="bot pieno largo" href="shortcuts://create-shortcut">${ic("plus")}Apri Comandi Rapidi</a>` : "" },
    { t: "Scrivi lo stesso nome", h: `<p>Uguale a quello del comando: Dama Home fa un pulsante che lo avvia.</p><form data-f="apple"><label class="campo">Nome del comando<input name="nome" maxlength="60" placeholder="Luci divano" autocomplete="off" required></label><div class="campo">Simbolo<div class="tinte" style="gap:9px">${["lightbulb", "power", "flame", "tv", "moon", "sun", "music", "door-open"].map((i, k) => `<label class="scelta"><input type="radio" name="icona" value="${i}" ${k ? "" : "checked"} aria-label="${i}"><span>${ic(i)}</span></label>`).join("")}</div></div><button class="bot pieno largo" style="margin-top:16px">${ic("plus")}Aggiungi il pulsante</button></form>` }],
  alexa: () => [
    { t: "Crea l'account Voice Monkey", h: "<p>È il servizio che fa parlare gli Echo. Entra con il tuo account Amazon e attiva la sua skill su Alexa.</p>", b: grande("https://app.voicemonkey.io", "Apri Voice Monkey") },
    { t: "Aggiungi un altoparlante", h: "<p>In <b>Speakers</b> creane uno, per esempio casa. Poi nell'app Alexa crea la routine che ti indica il sito.</p>" },
    { t: "Copia i due codici", h: `<p>Copia il <b>token</b> dalle impostazioni e il nome dell'altoparlante. Quando hai finito Alexa ti saluta.</p>${modulo("alexa", campo("token", "password", "Token di Voice Monkey") + campo("altoparlante", "text", "Identificativo dell'altoparlante"), "Collega e fai parlare Alexa")}` }],
  "alexa-voce": () => [
    { t: "Attiva le skill su Alexa", h: `<p>Nell'app Alexa apri <b>Altro</b>, poi <b>Skill e giochi</b>, e attiva quelle delle app che usi:</p>${coppie([["Luci, prese, clima", "Smart Life"], ["Telecamere", "Imou, CloudEdge"], ["Samsung", "SmartThings"]])}<p>Fatto: Alexa comanda subito quei dispositivi, senza altri collegamenti.</p>${esperti(`<p>Se vuoi comandare a voce anche le <b>scene di Dama Home</b>, serve una skill privata. È un lavoro da mezz'ora, per chi ha pratica.</p><button class="bot largo" style="margin-top:12px" data-a="skill">${ic("key")}Mostra i passi della skill</button><div id="skill"></div>`)}`, fine: 1 }],
};
const LAMBDA = (b) => `// Dama Home · ponte tra Alexa e la tua casa (AWS Lambda, Node.js, regione Irlanda)
export const handler = async (evento) => {
  const r = await fetch("${b}/alexa/casa", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(evento),
  });
  return r.json();
};`;
export const passiSkill = (k) => `<ol class="passi">
  <li>Entra nella console Alexa con <b>lo stesso account Amazon</b> dei tuoi Echo. Crea una skill «Dama Home», lingua <b>Italiano</b>, tipo <b>Smart Home</b>, hosting «Provision your own». ${sito("https://developer.amazon.com/alexa/console/ask", "Console Alexa")}</li>
  <li>Su AWS, regione <b>Irlanda (eu-west-1)</b>, crea una funzione Lambda in Node.js. Aggiungi il trigger «Alexa Smart Home» con l'ID della skill, e incolla questo codice. ${sito("https://eu-west-1.console.aws.amazon.com/lambda", "Console Lambda")}<pre class="cod">${e(LAMBDA(k.base))}</pre><button class="bot min" data-a="copia" data-t="${e(LAMBDA(k.base))}">${ic("copy")}Copia il codice</button></li>
  <li>Copia l'ARN della funzione nella skill, in «Default endpoint» e in «Europe».</li>
  <li>In «Account Linking» della skill scrivi questi dati:<br><small>Authorization URI</small>${copia(k.base + "/alexa/entra")}<small>Access Token URI</small>${copia(k.base + "/alexa/token")}<small>Client ID</small>${copia(k.id)}<small>Client Secret</small>${copia(k.segreto)}<small>Scope: scrivi <b>casa</b>. Autenticazione: HTTP Basic.</small></li>
  <li>Nell'app Alexa apri «Skill e giochi», «Le tue skill», «Sviluppatore», attiva Dama Home ed entra. Poi di' «Alexa, trova i dispositivi».</li></ol>`;
/** L'account della casa oppure il mio personale, anche se non è ancora collegato. */
export function servizio(id, mio = AC.mio) { const io = S.stato.io.id; return S.stato.servizi.find((x) => x.id === id && (mio ? x.di === io : !x.di)) || { id, nome: TITOLI[id], collegato: false, stato: "no", messaggio: "", dispositivi: 0 }; }
/* ---- prima domanda: che cosa? seconda: con quale app? ---- */
const COSE = {
  luci: ["lightbulb", "Luci e prese", "Con quale app le accendi oggi?", ["apple", "smartlife", "smartthings", "homeassistant"]],
  tv: ["tv", "TV", "Che TV hai?", ["ponte", "smartthings", "homeassistant", "alexa-voce"]],
  telecamere: ["telecamera", "Telecamere e citofono", "Con quale app le guardi oggi?", ["imou", "cloudedge", "smartlife", "homeassistant"]],
  clima: ["flame", "Clima e stufa", "Con quale app li accendi oggi?", ["apple", "smartlife", "klarstein", "smartthings", "homeassistant"]],
  voce: ["mic", "Alexa e Siri", "Che cosa vuoi fare?", ["siri", "alexa-voce", "alexa", "apple"]],
  altro: ["plug", "Altro", "Con quale app lo usi oggi?", ["smartlife", "apple", "smartthings", "klarstein", "homeassistant"]],
};
const RIGA = { tv: { smartthings: ["TV Samsung", "Con l'app SmartThings"], homeassistant: ["LG, Sony o un'altra marca", "Con Home Assistant"], "alexa-voce": ["Accenderla a voce", "Con Alexa"] }, voce: { siri: ["Parlare con Siri", "«Ehi Siri, Dama Home»"], "alexa-voce": ["Comandare la casa con Alexa", "Bastano le skill delle app che usi già"], alexa: ["Far parlare Alexa", "Suonano al citofono: lo dice agli Echo"], apple: ["Pulsanti per l'iPhone", "Avviano i tuoi Comandi Rapidi"] }, resto: { apple: ["App Casa dell'iPhone", SPIEGA.apple], homeassistant: ["Un'altra marca", SPIEGA.homeassistant] } };
const SOLO_CASA = ["alexa", "alexa-voce", "klarstein"], ORDINE = ["ponte", "alexa", "smartlife", "klarstein", "apple", "homeassistant", "smartthings", "imou", "cloudedge"];
const base = (id) => (id === "alexa-voce" ? "alexa" : id);
const marca = (id) => { const [c, t] = MARCHI[base(id)] || ["#1B1230", ""]; return `<span class="marca" style="background:${c}">${id === "apple" ? ic("apple") : id === "ponte" ? ic("cast") : id === "siri" ? ic("mic") : id === "homeassistant" ? ic("house-plus") : t}</span>`; };
const testaA = (t, su) => `<header class="testa"><a class="tondo" href="${su}" aria-label="Indietro">${ic("chevron-left")}</a><h1 style="font-size:1.75rem">${t}</h1></header>`;
const bollino = (id) => { const s = servizio(id); return id === "siri" || id === "alexa-voce" ? "" : id === "apple" ? (S.stato.apple?.length ? `<span class="eti ok">${S.stato.apple.length} ${S.stato.apple.length === 1 ? "pulsante" : "pulsanti"}</span>` : "") : s.stato === "errore" ? '<span class="eti no">controlla</span>' : s.stato === "attesa" ? '<span class="eti am">da finire</span>' : s.collegato ? (id === "klarstein" && !s.dispositivi ? '<span class="eti">pronto</span>' : '<span class="eti ok">collegato</span>') : ""; };
const usato = (id) => id === "apple" ? !!S.stato.apple?.length : ["ok", "errore", "attesa"].includes(servizio(id).stato) && (id !== "klarstein" || !!servizio(id).dispositivi);

function vistaCosa(k) {
  const [, t, d, l] = COSE[k], capo = S.stato.io.ruolo === "capo", x = l.filter((id) => capo || !SOLO_CASA.includes(id)); if (!APPLE) x.sort((a, b) => (a === "apple" || a === "siri") - (b === "apple" || b === "siri")); AC.da = k; // senza iPhone le strade di Apple vanno in fondo
  return `${testaA(t, "#account")}<h2 class="domanda">${d}</h2>
  <div class="marchi">${x.map((id) => { const [n1, n2] = RIGA[k]?.[id] || RIGA.resto[id] || [TITOLI[id], SPIEGA[id]], b = bollino(id); return `<a class="box riga" style="margin:0;color:inherit;text-decoration:none" href="${id === "siri" ? "#siri" : "#account/" + id}">${marca(id)}<span class="sp"><b>${n1}</b><span class="tenue piccolo" style="display:block">${n2}</span>${SERVE[id] && !b && !(k === "voce" && id === "apple") ? `<small class="serve">${SERVE[id]}</small>` : ""}</span>${b || ic("chevron-right", "fr")}</a>`; }).join("")}</div>
  ${["tv", "voce"].includes(k) ? "" : `<details class="altro"><summary>Non so quale app uso${ic("chevron-down")}</summary><p>Guarda quale app apri sul telefono per ${k === "telecamere" ? "vederle" : "accendere"}. Se non ne usi nessuna, prova con <b>Smart Life</b>: scaricala, tocca <b>+</b> e <b>Aggiungi dispositivo</b>. Quando funziona lì, torna qui e collegala.</p></details>`}`;
}
function vistaPasso(id, k) {
  const l = PASSI[id](), i = Math.max(1, Math.min(k || 1, l.length)), p = l[i - 1], ultimo = i === l.length, su = i > 1 ? `#account/${id}/${i - 1}` : usato(base(id)) ? `#account/${base(id)}` : AC.da ? `#account/${AC.da}` : "#account", capo = S.stato.io.ruolo === "capo";
  return `${testaA(id === "alexa-voce" ? "Alexa" : e(TITOLI[id]), su)}
  ${l.length > 1 ? `<div class="tappe" aria-hidden="true">${l.map((_, j) => `<i class="${j < i ? "si" : ""}"></i>`).join("")}</div>` : ""}
  <section class="box passo">${l.length > 1 ? `<p class="tenue">Passo ${i} di ${l.length}</p>` : ""}<h2>${p.t}</h2>${p.h}</section>
  ${ultimo && AC.mio && !["apple", "ponte"].includes(id) && capo ? levaMio(id) : ""}
  <div class="colonna" style="gap:12px;margin-top:20px">${p.b || ""}${ultimo ? (p.fine ? `<a class="bot largo" href="#dispositivi">${ic("check")}Fatto</a>` : "") : `<a class="bot ${p.b ? "" : "pieno"} largo" href="#account/${id}/${i + 1}">${p.b ? "Fatto, avanti" : "Avanti"}${ic("arrow-right")}</a>`}</div>`;
}
const levaMio = (id, s = servizio(id)) => `<div class="box riga" style="margin-top:14px"><span class="sp"><b>Li vedo solo io</b><br><small class="tenue">Se lo spegni, li usa anche il resto della famiglia</small></span><button class="leva" role="switch" aria-checked="${s.collegato || s.stato === "attesa" ? !!s.privato : AC.privato}" data-a="privato" data-s="${id}" aria-label="Li vedo solo io"></button></div>`;

/* ---- la pagina di un collegamento già fatto ---- */
const DENTRO = {
  ponte: (s) => { const t = s.trovati || []; return `${t.length ? `<h3 style="margin-bottom:12px">Trovati in casa</h3><div class="colonna" style="gap:10px;margin-bottom:20px">${t.map((x) => `<div class="riga"><span class="icona" style="background:var(--viola);color:var(--su-viola)">${ic(x.genere === "homepod" ? "speaker" : "tv")}</span><span class="sp"><b>${e(x.nome)}</b><br><small class="tenue">${GEN[x.genere] || ""}${x.online ? "" : " · spento"}</small></span>${x.abbinato ? '<span class="eti ok">pronto</span>' : `<button class="bot min pieno" data-a="tv-abbina" data-rif="${e(x.rif)}" data-n="${e(x.nome)}">Collega</button>`}</div>`).join("")}</div>` : ""}
  ${s.vivo ? `<div class="pulsanti"><button class="bot" data-a="tv-cerca">${ic("refresh-cw")}Cerca ancora</button></div><details class="altro"><summary>Non trova la tua TV?${ic("chevron-down")}</summary><p>Controlla che TV e computer siano sullo stesso Wi-Fi. Poi scrivi l'indirizzo della TV: lo trovi nelle sue impostazioni di rete.</p><form data-f="tv-mano"><label class="campo">Indirizzo IP<input name="v" inputmode="decimal" placeholder="192.168.1.20" autocomplete="off" required></label><button class="bot largo" style="margin-top:12px">Aggiungi</button></form></details>` : `<p>Accendi il computer con il ponte. Se non riparte da solo, rifai i passi.</p>`}
  <a class="bot largo" style="margin-top:16px" href="#account/ponte/1">Rifai il collegamento</a>`; },
  apple: () => `<h3 style="margin-bottom:10px">I tuoi pulsanti</h3><div class="colonna" style="gap:10px">${(S.stato.apple || []).map((x, i) => `<div class="riga"><a class="scena sp" style="color:inherit;text-decoration:none" href="shortcuts://run-shortcut?name=${encodeURIComponent(x.nome)}"><i>${ic(x.icona)}</i>${e(x.nome)}</a><button class="tondo vuoto" data-a="apple-via" data-i="${i}" aria-label="Togli ${e(x.nome)}">${ic("trash-2")}</button></div>`).join("")}</div>
  <a class="bot pieno largo" style="margin-top:18px" href="#account/apple/1">${ic("plus")}Aggiungi un pulsante</a><p class="tenue piccolo" style="margin-top:14px">Sono solo tuoi e funzionano sull'iPhone. Quando li tocchi si apre un attimo Comandi Rapidi.</p>`,
  alexa: (s) => `<div class="colonna" style="gap:12px"><a class="bot largo" href="#account/alexa/1">${ic("megaphone")}Far parlare Alexa ${s.annunci ? '<span class="eti ok">attivo</span>' : ""}</a><a class="bot largo" href="#account/alexa-voce/1">${ic("mic")}Comandare la casa con Alexa ${s.voce ? '<span class="eti ok">attivo</span>' : ""}</a></div>`,
  klarstein: () => `<p>Gli apparecchi Klarstein arrivano da Smart Life.</p><button class="bot pieno largo" style="margin-top:14px" data-a="aggiorna" data-s="smartlife">${ic("refresh-cw")}Cerca adesso</button><a class="bot largo" style="margin-top:12px" href="#account/klarstein/1">Aggiungi un apparecchio</a>`,
};
function vistaServizio(uno) {
  const capo = S.stato.io.ruolo === "capo"; if (SOLO_CASA.includes(uno) && capo) AC.mio = false;
  const s = servizio(uno), ok = s.collegato && s.stato === "ok", apple = uno === "apple";
  if (!capo && !AC.mio) return `${testaA(e(TITOLI[uno]), "#account")}<div class="nota">Per tutta la casa collega solo il capofamiglia. Tu puoi collegare i tuoi.</div>`;
  if (!usato(uno)) return vistaPasso(uno, 1);
  return `${testaA(e(TITOLI[uno]), "#account")}
    ${apple ? "" : `<div class="box riga">${marca(uno)}<div class="sp"><b>${uno === "ponte" && s.collegato ? (s.vivo ? "Il ponte è acceso" : "Il ponte è spento") : ok ? "Collegato" : s.stato === "errore" ? "Da controllare" : "Quasi fatto"}</b><p class="tenue piccolo">${s.messaggio ? e(s.messaggio) : ok ? `${s.dispositivi ? `${s.dispositivi} ${s.dispositivi === 1 ? "dispositivo" : "dispositivi"} · ` : ""}aggiornato ${fa(s.ultimo)}${s.tempoReale ? " · in tempo reale" : ""}` : SPIEGA[uno]}</p></div></div>`}
    ${AC.mio && !apple ? levaMio(uno, s) : ""}
    ${s.chiamate ? `<div class="box" style="margin-top:14px"><div class="riga piccolo"><span class="sp">Richieste usate questo mese</span><b>${n(s.chiamate.usate, 0)} su ${n(s.chiamate.tetto, 0)}</b></div><div class="livello"><i style="width:${Math.min(100, (s.chiamate.usate / s.chiamate.tetto) * 100)}%"></i></div></div>` : ""}
    ${DENTRO[uno] ? `<div class="box" ${apple ? 'style="margin-top:0"' : 'style="margin-top:14px"'}>${DENTRO[uno](s)}${s.collegato && ["alexa", "ponte"].includes(uno) ? `<button class="bot rosso largo" style="margin-top:14px" data-a="scollega" data-s="${uno}">Scollega ${uno === "alexa" ? "Alexa" : "il ponte"}</button>` : ""}</div>` : `<div class="pulsanti" style="margin-top:16px"><button class="bot" data-a="aggiorna" data-s="${uno}">${ic("refresh-cw")}${s.stato === "errore" ? "Riprova" : "Aggiorna"}</button><button class="bot rosso" data-a="scollega" data-s="${uno}">Scollega</button></div><a class="bot largo" style="margin-top:12px" href="#account/${uno}/${PASSI[uno]().length}">${ic("key")}${s.stato === "attesa" ? "Finisci il collegamento" : "Cambia le chiavi"}</a>`}`;
}
export function vistaAccount(q = "") {
  const [uno, k] = q.split("/"), capo = S.stato.io.ruolo === "capo"; if (!capo) AC.mio = true;
  if (COSE[uno]) return vistaCosa(uno);
  if (PASSI[uno]) { if (SOLO_CASA.includes(uno) && capo) AC.mio = false; return k || uno === "alexa-voce" ? vistaPasso(uno, +k) : vistaServizio(uno); }
  AC.da = ""; const fatti = ORDINE.filter((id) => (!AC.mio || !SOLO_CASA.includes(id)) && usato(id));
  return `${testaA("Collega dispositivi", "#altro")}
  ${fatti.length ? `<div class="titoletto" style="margin-top:4px"><h2>Già collegati</h2></div><div class="marchi">${fatti.map((id) => { const s = servizio(id); return `<a class="box riga" style="margin:0;color:inherit;text-decoration:none" href="#account/${id}">${marca(id)}<span class="sp"><b>${e(TITOLI[id])}</b><span class="tenue piccolo" style="display:block">${s.stato === "errore" ? e(s.messaggio) : s.collegato && s.dispositivi ? `${s.dispositivi} ${s.dispositivi === 1 ? "dispositivo" : "dispositivi"} · aggiornato ${fa(s.ultimo)}` : SPIEGA[id]}</span></span>${bollino(id)}</a>`; }).join("")}</div>` : ""}
  <h2 class="domanda" ${fatti.length ? 'style="margin-top:26px"' : ""}>Che cosa vuoi ${fatti.length ? "aggiungere" : "collegare"}?</h2>
  <div class="cose">${Object.entries(COSE).map(([id, [i, t]]) => `<a href="#account/${id}"><span class="icona">${ic(i)}</span>${t}</a>`).join("")}</div>
  ${capo ? `<div class="titoletto"><h2>Per chi?</h2></div><div class="modi" style="grid-template-columns:1fr 1fr;margin:0"><button data-a="conti" data-v="0" aria-pressed="${!AC.mio}">${ic("house")}Tutta la casa</button><button data-a="conti" data-v="1" aria-pressed="${AC.mio}">${ic("user")}Solo per me</button></div>` : ""}<p class="tenue" style="margin-top:12px">${AC.mio ? "Quello che colleghi è tuo: scegli tu se lo vede anche la famiglia." : "Lo usa tutta la famiglia. Le chiavi restano cifrate sul tuo server."}</p>
  ${AC.mio ? "" : `<div class="titoletto"><h2>Casa di prova</h2></div><div class="box riga"><p class="sp piccolo">Dispositivi finti per provare l'app. Spariscono da soli quando colleghi il primo account.</p><button class="leva" role="switch" aria-checked="${S.stato.prova}" data-a="prova" data-v="${S.stato.prova ? 0 : 1}" aria-label="Casa di prova"></button></div>`}`;
}
