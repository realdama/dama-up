// Dama Home · guide passo passo per collegare gli account
import { S, e, n, ic, fa } from "./base.js?v=__BUILD__";
const sito = (u, t) => `<a class="bot min" href="${u}" target="_blank" rel="noopener">${ic("external-link")}${t}</a>`;
const campo = (nome, tipo, etichetta, aiuto = "", extra = "") => `<label class="campo">${etichetta}${aiuto ? `<small>${aiuto}</small>` : ""}<input name="${nome}" type="${tipo}" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" ${extra} required></label>`;
const invia = (t = "Collega") => `<button class="bot pieno largo" style="margin-top:18px">${ic("link")}${t}</button>`;
export const copia = (t) => `<span class="copia"><code>${e(t)}</code><button type="button" class="bot min" data-a="copia" data-t="${e(t)}">${ic("copy")}Copia</button></span>`;
export const MARCHI = { smartlife: ["#E8622C", "SL"], klarstein: ["#1F1F1F", "K"], imou: ["#F07F13", "im"], smartthings: ["#1B87D6", "ST"], cloudedge: ["#2E6BD8", "CE"], alexa: ["#0E8FA8", "ax"], ponte: ["#FF4D6D", "TV"], homeassistant: ["#1595C9", "HA"], apple: ["#1B1230", "ap"] };
export const AC = { mio: false, privato: true, codice: null };
const TITOLI = { ponte: "Fire Stick, Chromecast, Apple TV", homeassistant: "Home Assistant", apple: "Apple Casa e iPhone", smartlife: "Smart Life", klarstein: "Klarstein", imou: "Imou", smartthings: "SmartThings", cloudedge: "CloudEdge", alexa: "Alexa" };
const GEN = { firetv: "Fire TV", cast: "Chromecast", googletv: "Google TV", appletv: "Apple TV", homepod: "HomePod" };
const SPIEGA = {
  smartlife: "Luci, prese, clima, tapparelle, sensori e telecamere aggiunti nell'app Smart Life.",
  klarstein: "Climatizzatori, stufe, deumidificatori e gli altri apparecchi Klarstein con il Wi-Fi.",
  imou: "Telecamere e videocitofoni Imou: diretta, foto, movimento, faro e sirena.",
  smartthings: "TV, lavatrice, frigo, clima e gli altri dispositivi Samsung.",
  cloudedge: "Telecamere a batteria e a energia solare dell'app CloudEdge.",
  alexa: "Comandi a voce, annunci sugli Echo e routine.",
  ponte: "Telecomando, app, volume e pausa, direttamente dal telefono.",
  homeassistant: "Termostati, stufe a pellet, Hue, HomeKit e centinaia di altre marche.",
  apple: "Pulsanti per l'app Casa, Apple TV, HomePod e Siri.",
};
const COMANDO = (k) => copia("python3 ponte.py " + k) + `<p class="piccolo tenue" style="margin-top:8px">Su Windows, se non parte, scrivi <b>py</b> al posto di <b>python3</b>.</p>`;
export const GUIDE = {
  ponte: () => { const s = servizio("ponte"), t = s.trovati || []; return `${t.length ? `<h3 style="margin-bottom:12px">Trovati in casa</h3><div class="colonna" style="gap:10px;margin-bottom:20px">${t.map((x) => `<div class="riga"><span class="icona" style="background:var(--viola);color:var(--su-viola)">${ic(x.genere === "homepod" ? "speaker" : "tv")}</span><span class="sp"><b>${e(x.nome)}</b><br><small class="tenue">${GEN[x.genere] || ""}${x.online ? "" : " · spento"}</small></span>${x.abbinato ? '<span class="eti ok">pronto</span>' : `<button class="bot min pieno" data-a="tv-abbina" data-rif="${e(x.rif)}" data-n="${e(x.nome)}">Collega</button>`}</div>`).join("")}</div>` : ""}
  ${s.vivo ? `<div class="pulsanti"><button class="bot" data-a="tv-cerca">${ic("refresh-cw")}Cerca ancora</button></div><details class="altro"><summary>Non trova la tua TV?${ic("chevron-down")}</summary><p>Controlla che TV e computer siano sullo stesso Wi-Fi. Poi scrivi l'indirizzo della TV: lo trovi nelle sue impostazioni di rete.</p><form data-f="tv-mano"><label class="campo">Indirizzo IP<input name="v" inputmode="decimal" placeholder="192.168.1.20" autocomplete="off" required></label><button class="bot largo" style="margin-top:12px">Aggiungi</button></form></details>` : ""}
  <details class="altro" ${s.vivo ? "" : "open"} style="${s.vivo ? "" : "border:0;margin:0;padding:0"}"><summary ${s.vivo ? "" : "hidden"}>Rifai il collegamento${ic("chevron-down")}</summary>
  <p>Fire Stick, Chromecast e Apple TV rispondono solo dal Wi-Fi di casa. Per questo serve un piccolo programma, il <b>ponte</b>, su un computer che resta acceso in casa: Windows, Mac o Raspberry Pi.</p>
  <ol class="passi"><li><b>Apri questa pagina sul computer</b> ed entra con il tuo nome utente.${copia(location.origin)}</li>
  <li><b>Installa Python</b>, se non c'è già. Su Windows spunta «Add Python to PATH». ${sito("https://www.python.org/downloads/", "Scarica Python")}</li>
  <li><b>Scarica il ponte</b> e mettilo in una cartella.<a class="bot min" href="/ponte.py" download="ponte.py">${ic("download")}Scarica ponte.py</a></li>
  <li><b>Crea il codice.</b> Vale 30 minuti.${AC.codice ? `<div class="passaparola">${e(AC.codice.codice)}</div>` : `<button class="bot min pieno" data-a="ponte-codice">${ic("key")}Crea il codice</button>`}</li>
  <li><b>Accendi il ponte.</b> Apri il terminale nella cartella e scrivi:${COMANDO(AC.codice?.codice || "CODICE")}</li>
  <li><b>Fallo partire da solo</b> a ogni accensione:${copia("python3 ponte.py --avvio")}</li></ol>
  <div class="nota v"><b>Non hai un computer acceso in casa?</b> Usa Alexa: collega Voice Monkey nella pagina Alexa e crea una routine che accende la Fire TV o apre un'app. Le TV Samsung funzionano anche con SmartThings.</div></details>`; },
  homeassistant: () => `<p>Home Assistant è un programma gratuito che raduna in un posto solo quasi tutte le marche: termostati, stufe, caldaie, Philips Hue, HomeKit, TV LG e Samsung. Se lo usi già, Dama Home prende tutto da lì.</p>
  <ol class="passi"><li><b>Serve un indirizzo che funzioni da fuori casa</b> e inizi con https. Il modo più semplice è Home Assistant Cloud, a pagamento. ${sito("https://www.home-assistant.io/cloud/", "Scopri come")}</li>
  <li><b>Crea il codice.</b> In Home Assistant tocca il tuo nome in basso a sinistra, poi «Sicurezza». In fondo trovi «Token di accesso di lunga durata»: tocca «Crea token» e chiamalo Dama Home.</li>
  <li><b>Incolla qui</b> indirizzo e token.</li></ol>
  <form data-f="collega" data-s="homeassistant">${campo("url", "url", "Indirizzo", "", 'placeholder="https://…"')}${campo("token", "password", "Token")}${invia()}</form>`,
  apple: () => { const l = S.stato.apple || []; return `<p>Apple non lascia entrare le altre app nell'app <b>Casa</b>. Però l'iPhone può farlo per te con i <b>Comandi Rapidi</b>: qui crei i pulsanti che li avviano.</p>
  <ol class="passi"><li>Sull'iPhone apri <b>Comandi Rapidi</b> e tocca <b>+</b>.</li><li>Cerca l'azione <b>Controlla</b> della tua casa e scegli cosa deve fare: accendere, spegnere, cambiare colore.</li><li>Dai un nome al comando, per esempio «Luci divano».</li><li>Scrivi qui lo stesso nome, uguale.</li></ol>
  <form data-f="apple"><label class="campo">Nome del comando<input name="nome" maxlength="60" placeholder="Luci divano" autocomplete="off" required></label><div class="campo">Simbolo<div class="tinte" style="gap:9px">${["lightbulb", "power", "flame", "tv", "moon", "sun", "music", "door-open"].map((i, k) => `<label class="scelta"><input type="radio" name="icona" value="${i}" ${k ? "" : "checked"} aria-label="${i}"><span>${ic(i)}</span></label>`).join("")}</div></div><button class="bot pieno largo" style="margin-top:16px">${ic("plus")}Aggiungi il pulsante</button></form>
  ${l.length ? `<h3 style="margin:24px 0 10px">I tuoi pulsanti</h3><div class="colonna" style="gap:10px">${l.map((x, i) => `<div class="riga"><a class="scena sp" style="color:inherit;text-decoration:none" href="shortcuts://run-shortcut?name=${encodeURIComponent(x.nome)}"><i>${ic(x.icona)}</i>${e(x.nome)}</a><button class="tondo vuoto" data-a="apple-via" data-i="${i}" aria-label="Togli ${e(x.nome)}">${ic("trash-2")}</button></div>`).join("")}</div>` : ""}
  <div class="nota" style="margin-top:20px">I pulsanti sono solo tuoi e funzionano sull'iPhone. Quando li tocchi si apre un attimo Comandi Rapidi.</div>
  <div class="pulsanti" style="margin-top:16px"><a class="bot" href="#account/ponte">${ic("airplay")}Apple TV</a><a class="bot" href="#siri">${ic("mic")}Siri</a></div>`; },
  smartlife: () => `<p>Smart Life usa la rete di <b>Tuya</b>. Serve un account gratuito per sviluppatori: si fa una volta sola, meglio dal computer, in circa dieci minuti.</p>
  <ol class="passi">
  <li><b>Crea l'account Tuya.</b> Scegli «Sign up», usa la tua email e indica Italia. Poi entra. ${sito("https://platform.tuya.com", "Apri Tuya")}</li>
  <li><b>Crea il progetto.</b> Apri «Cloud», poi «Development», poi «Create Cloud Project». Scrivi Dama Home come nome. In «Industry» e in «Development Method» scegli <b>Smart Home</b>. In «Data Center» scegli <b>Central Europe Data Center</b>. Conferma, e autorizza i servizi che ti propone.</li>
  <li><b>Collega la tua app.</b> Nel progetto apri «Devices», poi «Link App Account», poi «Add App Account». Sullo schermo compare un codice QR. Nell'app <b>Smart Life</b> tocca «Io» e poi il simbolo dello scanner in alto a destra, inquadra il codice e conferma. Quando chiede i permessi, scegli quello che permette di <b>controllare</b> i dispositivi.</li>
  <li><b>Copia le due chiavi.</b> Torna in «Overview»: trovi <b>Access ID</b> e <b>Access Secret</b>. Copiale qui sotto.</li>
  <li><b>Attiva il tempo reale</b> (consigliato). Nel progetto apri «Message Service» e accendilo per l'Europa centrale. Così l'app sa subito quando una porta si apre.</li></ol>
  <form data-f="collega" data-s="smartlife">${campo("id", "text", "Access ID")}${campo("segreto", "password", "Access Secret")}<label class="campo">Centro dati<select name="regione"><option value="eu">Europa centrale (di solito è questo)</option><option value="we">Europa occidentale</option><option value="us">America ovest</option></select></label>${invia()}</form>
  <div class="nota" style="margin-top:18px">Il piano gratuito di Tuya vale un mese e si rinnova gratis con un tocco. Comprende 26.000 richieste al mese, 50 dispositivi, e fino a 10 comandabili da altre app. Dama Home conta le richieste e rallenta da sola per non finirle.</div>`,
  klarstein: () => `<p>Molti apparecchi Klarstein con il Wi-Fi usano la stessa rete di Smart Life. Dama Home li riconosce e li mette sotto il marchio Klarstein.</p>
  <ol class="passi">
  <li><b>Collega prima Smart Life.</b> ${servizio("smartlife").collegato ? '<span class="eti ok">già fatto</span>' : `<br><a class="bot min" href="#account/smartlife">${ic("link")}Vai a Smart Life</a>`}</li>
  <li><b>Sposta l'apparecchio in Smart Life.</b> Nell'app Smart Life tocca «+» e «Aggiungi dispositivo». Sull'apparecchio Klarstein tieni premuto il tasto del Wi-Fi per circa 5 secondi, finché la spia lampeggia veloce. Poi segui l'app.</li>
  <li><b>Aspetta un minuto.</b> L'apparecchio compare qui da solo.</li></ol>
  <button class="bot pieno largo" data-a="aggiorna" data-s="smartlife">${ic("refresh-cw")}Cerca adesso</button>
  <div class="nota" style="margin-top:16px">Un apparecchio può stare in una sola app per volta: quando passa in Smart Life sparisce dall'app Klarstein. Se Smart Life non lo trova, quel modello non si può collegare ad altre app.</div>`,
  imou: () => `<p>Imou ha un collegamento ufficiale. Serve il tuo account di Imou Life e pochi minuti.</p>
  <ol class="passi">
  <li><b>Entra nel sito per sviluppatori Imou</b> con la stessa email e password dell'app Imou Life. ${sito("https://open.imoulife.com", "Apri Imou")}</li>
  <li><b>Apri la console.</b> Tocca «Console» o «Control board», poi «App Information». La prima volta ti chiede il nome dell'app: scrivi Dama Home.</li>
  <li><b>Copia App ID e App Secret</b> e incollali qui.</li></ol>
  <form data-f="collega" data-s="imou">${campo("id", "text", "App ID")}${campo("segreto", "password", "App Secret")}<label class="campo">Zona<select name="regione"><option value="fk">Europa</option><option value="sg">Asia</option><option value="or">America</option></select></label>${invia()}</form>
  <div class="nota" style="margin-top:18px">Ogni mese Imou regala 30.000 richieste e 2 GB di video. Per questo la diretta si ferma da sola dopo 2 minuti: basta un tocco per continuare.</div>`,
  smartthings: () => `<p>Dal 15 dicembre 2026 Samsung fa pagare il collegamento di SmartThings con le altre app: il piano per privati «Developer Plan» costa 4,99 dollari al mese, tasse escluse, ed è disponibile in Italia. Senza il piano, i dispositivi Samsung restano comandabili solo dall'app SmartThings.</p>
  <ol class="passi">
  <li><b>Attiva il piano</b>, se vuoi, con il tuo account Samsung. ${sito("https://developer.smartthings.com/console/service-integrations/manage-plans", "Apri i piani Samsung")}</li>
  <li><b>Crea un codice.</b> Tocca «Generate new token», scrivi Dama Home come nome e, in «Authorized Scopes», spunta tutte le voci sotto <b>Applications</b>. Il codice vale 24 ore e serve una volta sola. ${sito("https://account.smartthings.com/tokens", "Crea il codice")}</li>
  <li><b>Incollalo qui.</b> Poi si apre la pagina di Samsung: scegli la tua casa e dai il permesso.</li></ol>
  <form data-f="collega" data-s="smartthings">${campo("codice", "password", "Codice di SmartThings")}${invia("Continua su Samsung")}</form>`,
  cloudedge: () => `<p>CloudEdge non offre un collegamento ufficiale. Dama Home usa una libreria libera fatta dalla comunità: di solito funziona, ma un aggiornamento di CloudEdge potrebbe fermarla.</p>
  <ol class="passi">
  <li><b>Crea un secondo account CloudEdge</b>, con un'altra email, solo per Dama Home. CloudEdge accetta un accesso per volta: con il tuo account principale il telefono verrebbe scollegato.</li>
  <li><b>Condividi le telecamere.</b> Dal tuo account principale apri ogni telecamera, tocca «Condividi» e invita la seconda email. Accetta l'invito dal secondo account.</li>
  <li><b>Scrivi qui il secondo account.</b></li></ol>
  <form data-f="collega" data-s="cloudedge">${campo("email", "email", "Email del secondo account", "", 'inputmode="email"')}${campo("password", "password", "Password")}${invia()}</form>
  <div class="nota" style="margin-top:18px">La diretta delle telecamere a batteria impiega anche 20 secondi ad aprirsi, perché prima devono svegliarsi.</div>`,
  alexa: () => { const s = servizio("alexa", false); return `<p>Amazon non permette alle altre app di vedere i dispositivi che stanno dentro Alexa. Le strade che funzionano sono due, e puoi usarle insieme.</p>
  <details class="altro" ${s.annunci ? "" : "open"}><summary><span class="riga">${ic("megaphone")}Dama Home parla con Alexa ${s.annunci ? '<span class="eti ok">attivo</span>' : ""}</span>${ic("chevron-down")}</summary>
  <p>La casa può dire frasi sugli Echo (per esempio «Suonano al citofono») e avviare le routine. Si usa <b>Voice Monkey</b>, un servizio esterno con una skill per Alexa.</p>
  <ol class="passi"><li><b>Crea l'account Voice Monkey</b> con il tuo accesso Amazon e attiva la sua skill su Alexa. ${sito("https://app.voicemonkey.io", "Apri Voice Monkey")}</li>
  <li><b>Aggiungi un altoparlante.</b> In «Speakers» creane uno, per esempio «casa». Poi nell'app Alexa crea la routine che ti indica il sito.</li>
  <li><b>Copia il token</b> dalle impostazioni e <b>l'identificativo dell'altoparlante</b>, e incollali qui. Alexa ti saluterà.</li></ol>
  <form data-f="collega" data-s="alexa">${campo("token", "password", "Token di Voice Monkey")}${campo("altoparlante", "text", "Identificativo dell'altoparlante")}${invia("Collega e fai parlare Alexa")}</form></details>
  <details class="altro"><summary><span class="riga">${ic("mic")}Alexa comanda la casa ${s.voce ? '<span class="eti ok">attivo</span>' : ""}</span>${ic("chevron-down")}</summary>
  <div class="nota v"><b>La via più semplice.</b> Nell'app Alexa apri «Altro», «Skill e giochi», e attiva le skill <b>Smart Life</b>, <b>Imou</b>, <b>SmartThings</b> e <b>CloudEdge</b>. Alexa comanda subito quei dispositivi, anche senza Dama Home.</div>
  <p style="margin-top:14px">Se vuoi comandare a voce anche le <b>scene di Dama Home</b>, serve una skill privata. È un lavoro da mezz'ora, per chi ha pratica.</p>
  <button class="bot largo" style="margin-top:12px" data-a="skill">${ic("key")}Mostra i passi della skill</button><div id="skill"></div></details>`; },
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
const ORDINE = ["ponte", "alexa", "smartlife", "klarstein", "apple", "homeassistant", "smartthings", "imou", "cloudedge"], MIEI = ORDINE.filter((x) => !["alexa", "klarstein"].includes(x));
const marca = (id) => `<span class="marca" style="background:${MARCHI[id][0]}">${id === "apple" ? ic("apple") : id === "ponte" ? ic("cast") : MARCHI[id][1]}</span>`;
export function vistaAccount(uno) {
  const capo = S.stato.io.ruolo === "capo"; if (!capo) AC.mio = true;
  if (uno && GUIDE[uno]) {
    if (["alexa", "klarstein"].includes(uno) && capo) AC.mio = false;
    const s = servizio(uno), ok = s.collegato && s.stato === "ok", apple = uno === "apple", blocco = !capo && !AC.mio;
    return `<header class="testa"><a class="tondo" href="#account" aria-label="Indietro">${ic("chevron-left")}</a><h1 style="font-size:1.75rem">${e(TITOLI[uno])}</h1></header>
    ${apple ? "" : `<div class="box riga">${marca(uno)}<div class="sp"><b>${uno === "ponte" && s.collegato ? (s.vivo ? "Il ponte è acceso" : "Il ponte è spento") : ok ? "Collegato" : s.stato === "errore" ? "Da controllare" : s.stato === "attesa" ? "Quasi fatto" : "Non collegato"}</b><p class="tenue piccolo">${s.messaggio ? e(s.messaggio) : ok ? `${s.dispositivi ? `${s.dispositivi} ${s.dispositivi === 1 ? "dispositivo" : "dispositivi"} · ` : ""}aggiornato ${fa(s.ultimo)}${s.tempoReale ? " · in tempo reale" : ""}` : SPIEGA[uno]}</p></div></div>`}
    ${AC.mio && !apple ? `<div class="box riga"><span class="sp"><b>Li vedo solo io</b><br><small class="tenue">Se lo spegni, li usa anche il resto della famiglia</small></span><button class="leva" role="switch" aria-checked="${s.collegato || s.stato === "attesa" ? !!s.privato : AC.privato}" data-a="privato" data-s="${uno}" aria-label="Li vedo solo io"></button></div>` : ""}
    ${s.chiamate ? `<div class="box"><div class="riga piccolo"><span class="sp">Richieste usate questo mese</span><b>${n(s.chiamate.usate, 0)} su ${n(s.chiamate.tetto, 0)}</b></div><div class="livello"><i style="width:${Math.min(100, (s.chiamate.usate / s.chiamate.tetto) * 100)}%"></i></div></div>` : ""}
    ${blocco ? `<div class="nota" style="margin-top:16px">Per tutta la casa collega solo il capofamiglia. Tu puoi collegare i tuoi.</div>` : s.collegato && !["klarstein", "alexa", "ponte", "apple"].includes(uno) ? `<div class="pulsanti" style="margin-top:16px"><button class="bot" data-a="aggiorna" data-s="${uno}">${ic("refresh-cw")}${s.stato === "errore" ? "Riprova" : "Aggiorna"}</button><button class="bot rosso" data-a="scollega" data-s="${uno}">Scollega</button></div><details class="altro"><summary>Cambia le chiavi${ic("chevron-down")}</summary>${GUIDE[uno]()}</details>` : `<div class="box" ${apple ? 'style="margin-top:0"' : ""}>${GUIDE[uno]()}${s.collegato && ["alexa", "ponte"].includes(uno) ? `<button class="bot rosso largo" style="margin-top:20px" data-a="scollega" data-s="${uno}">Scollega ${uno === "alexa" ? "Alexa" : "il ponte"}</button>` : ""}</div>`}`;
  }
  const l = (AC.mio ? MIEI : ORDINE).map((id) => servizio(id)), stato = (s) => (s.id === "apple" ? (S.stato.apple?.length ? `<span class="eti ok">${S.stato.apple.length} pulsanti</span>` : ic("chevron-right", "fr")) : s.stato === "errore" ? '<span class="eti no">controlla</span>' : s.stato === "attesa" ? '<span class="eti am">da finire</span>' : s.collegato ? (s.id === "klarstein" && !s.dispositivi ? '<span class="eti">pronto</span>' : '<span class="eti ok">collegato</span>') : ic("chevron-right", "fr"));
  return `<header class="testa"><a class="tondo" href="#altro" aria-label="Indietro">${ic("chevron-left")}</a><h1>Collega dispositivi</h1></header>
  ${capo ? `<div class="modi" style="grid-template-columns:1fr 1fr;margin:0 0 18px"><button data-a="conti" data-v="0" aria-pressed="${!AC.mio}">${ic("house")}Di tutta la casa</button><button data-a="conti" data-v="1" aria-pressed="${AC.mio}">${ic("user")}Solo miei</button></div>` : ""}
  <p class="dice">${AC.mio ? "Questi account sono tuoi. Decidi tu se i dispositivi li vedi solo tu o tutta la famiglia." : "Questi li usa tutta la famiglia. Le chiavi restano cifrate sul tuo server."}</p>
  <div class="marchi">${l.map((s) => `<a class="box riga" style="margin:0;color:inherit;text-decoration:none" href="#account/${s.id}">${marca(s.id)}<span class="sp"><b>${e(TITOLI[s.id])}</b><span class="tenue piccolo" style="display:block">${s.stato === "errore" ? e(s.messaggio) : s.collegato && s.dispositivi ? `${s.dispositivi} ${s.dispositivi === 1 ? "dispositivo" : "dispositivi"} · aggiornato ${fa(s.ultimo)}` : SPIEGA[s.id]}</span></span>${stato(s)}</a>`).join("")}</div>
  ${AC.mio ? "" : `<div class="titoletto"><h2>Casa di prova</h2></div><div class="box riga"><p class="sp piccolo">Dispositivi finti per provare l'app. Spariscono da soli quando colleghi il primo account.</p><button class="leva" role="switch" aria-checked="${S.stato.prova}" data-a="prova" data-v="${S.stato.prova ? 0 : 1}" aria-label="Casa di prova"></button></div>`}`;
}
