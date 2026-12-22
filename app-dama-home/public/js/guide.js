// Dama Home · guide passo passo per collegare gli account
import { S, e, n, ic, fa } from "./base.js?v=__BUILD__";
const sito = (u, t) => `<a class="bot min" href="${u}" target="_blank" rel="noopener">${ic("external-link")}${t}</a>`;
const campo = (nome, tipo, etichetta, aiuto = "", extra = "") => `<label class="campo">${etichetta}${aiuto ? `<small>${aiuto}</small>` : ""}<input name="${nome}" type="${tipo}" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" ${extra} required></label>`;
const invia = (t = "Collega") => `<button class="bot pieno largo" style="margin-top:18px">${ic("link")}${t}</button>`;
export const copia = (t) => `<span class="copia"><code>${e(t)}</code><button type="button" class="bot min" data-a="copia" data-t="${e(t)}">${ic("copy")}Copia</button></span>`;
export const MARCHI = { smartlife: ["#E8622C", "SL"], klarstein: ["#1F1F1F", "K"], imou: ["#F07F13", "im"], smartthings: ["#1B87D6", "ST"], cloudedge: ["#2E6BD8", "CE"], alexa: ["#0E8FA8", "ax"] };
const SPIEGA = {
  smartlife: "Luci, prese, clima, tapparelle, sensori e telecamere aggiunti nell'app Smart Life.",
  klarstein: "Climatizzatori, stufe, deumidificatori e gli altri apparecchi Klarstein con il Wi-Fi.",
  imou: "Telecamere e videocitofoni Imou: diretta, foto, movimento, faro e sirena.",
  smartthings: "TV, lavatrice, frigo, clima e gli altri dispositivi Samsung.",
  cloudedge: "Telecamere a batteria e a energia solare dell'app CloudEdge.",
  alexa: "Comandi a voce, annunci sugli Echo e routine.",
};
export const GUIDE = {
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
  <li><b>Collega prima Smart Life.</b> ${S.stato.servizi.find((x) => x.id === "smartlife")?.collegato ? '<span class="eti ok">già fatto</span>' : `<br><a class="bot min" href="#account/smartlife">${ic("link")}Vai a Smart Life</a>`}</li>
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
  alexa: () => { const s = S.stato.servizi.find((x) => x.id === "alexa") || {}; return `<p>Amazon non permette alle altre app di vedere i dispositivi che stanno dentro Alexa. Le strade che funzionano sono due, e puoi usarle insieme.</p>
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
export function vistaAccount(uno) {
  const l = S.stato.servizi, capo = S.stato.io.ruolo === "capo";
  if (uno && GUIDE[uno]) {
    const s = l.find((x) => x.id === uno), ok = s.collegato && s.stato === "ok";
    return `<header class="testa"><a class="tondo" href="#account" aria-label="Indietro">${ic("chevron-left")}</a><h1>${e(s.nome)}</h1></header>
    <div class="box riga"><span class="marca" style="background:${MARCHI[uno][0]}">${MARCHI[uno][1]}</span><div class="sp"><b>${ok ? "Collegato" : s.stato === "errore" ? "Da controllare" : s.stato === "attesa" ? "Quasi fatto" : "Non collegato"}</b><p class="tenue piccolo">${s.messaggio ? e(s.messaggio) : ok ? `${s.dispositivi ? `${s.dispositivi} ${s.dispositivi === 1 ? "dispositivo" : "dispositivi"} · ` : ""}aggiornato ${fa(s.ultimo)}${s.tempoReale ? " · in tempo reale" : ""}` : SPIEGA[uno]}</p></div></div>
    ${s.chiamate ? `<div class="box"><div class="riga piccolo"><span class="sp">Richieste usate questo mese</span><b>${n(s.chiamate.usate, 0)} su ${n(s.chiamate.tetto, 0)}</b></div><div class="livello"><i style="width:${Math.min(100, (s.chiamate.usate / s.chiamate.tetto) * 100)}%;background:var(--verde)"></i></div></div>` : ""}
    ${!capo ? `<div class="nota" style="margin-top:14px">Solo il capofamiglia può collegare gli account.</div>` : s.collegato && uno !== "klarstein" && uno !== "alexa" ? `<div class="pulsanti" style="margin-top:14px"><button class="bot" data-a="aggiorna" data-s="${uno}">${ic("refresh-cw")}${s.stato === "errore" ? "Riprova" : "Aggiorna"}</button><button class="bot rosso" data-a="scollega" data-s="${uno}">Scollega</button></div><details class="altro"><summary>Cambia le chiavi${ic("chevron-down")}</summary>${GUIDE[uno]()}</details>` : `<div class="box">${GUIDE[uno]()}${uno === "alexa" && s.collegato ? `<button class="bot rosso largo" style="margin-top:18px" data-a="scollega" data-s="alexa">Scollega Alexa</button>` : ""}</div>`}`;
  }
  return `<header class="testa"><a class="tondo" href="#altro" aria-label="Indietro">${ic("chevron-left")}</a><h1>Account collegati</h1></header>
  <p class="dice">Collega le app che usi già. Le chiavi restano cifrate sul tuo server, e puoi scollegarle quando vuoi.</p>
  <div class="marchi">${l.map((s) => `<a class="box riga" style="margin:0;color:inherit;text-decoration:none" href="#account/${s.id}"><span class="marca" style="background:${MARCHI[s.id][0]}">${MARCHI[s.id][1]}</span><span class="sp"><b>${e(s.nome)}</b><span class="tenue piccolo" style="display:block">${s.stato === "errore" ? e(s.messaggio) : s.collegato && s.dispositivi ? `${s.dispositivi} ${s.dispositivi === 1 ? "dispositivo" : "dispositivi"} · aggiornato ${fa(s.ultimo)}` : SPIEGA[s.id]}</span></span>${s.stato === "errore" ? '<span class="eti no">controlla</span>' : s.stato === "attesa" ? '<span class="eti am">da finire</span>' : s.collegato ? (s.id === "klarstein" && !s.dispositivi ? '<span class="eti">pronto</span>' : '<span class="eti ok">collegato</span>') : ic("chevron-right", "fr")}</a>`).join("")}</div>
  <div class="titoletto"><h2>Casa di prova</h2></div><div class="box riga"><p class="sp piccolo">Dispositivi finti per provare l'app. Spariscono da soli quando colleghi il primo account.</p><button class="leva" role="switch" aria-checked="${S.stato.prova}" data-a="prova" data-v="${S.stato.prova ? 0 : 1}" aria-label="Casa di prova"></button></div>`;
}
