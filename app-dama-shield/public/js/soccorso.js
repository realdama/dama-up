/* Dama Shield · Soccorso: che cosa fare, in ordine, quando qualcosa è già successo. Funziona anche senza rete; le spunte restano sul telefono. */
const ATTO = "https://www.commissariatodips.it", DENUNCIA = ["Fai denuncia", "Polizia Postale, Polizia o Carabinieri. Porta messaggi, link, numeri, IBAN e movimenti: gli screenshot bastano per cominciare.", ["Polizia Postale", ATTO]];
const DILLO = ["Avvisa Dama Group", "Così il sito o il numero finisce tra quelli segnalati e avvisiamo gli altri.", ["Segnala", "#segnala"]];
export const CASI = [
  ["chiamata", "cornetta", "Mi stanno chiamando adesso", "Riattacca, poi leggi qui", [
    ["Riattacca, anche se sembra scortese", "Una banca vera ti lascia richiamare. Chi ti tiene al telefono non vuole che tu ci pensi."],
    ["Aspetta un minuto e chiama tu", "Usa il numero sul retro della carta o quello del sito ufficiale, non quello che ti ha chiamato: il numero che vedi sullo schermo si può falsificare."],
    ["Dicono che un parente è nei guai?", "Chiama lui, o qualcuno di casa, prima di fare qualsiasi cosa. Chiedi la parola di famiglia."],
    ["Mandano qualcuno a ritirare soldi o gioielli?", "Non aprire la porta e chiama il 112. Nessuna forza dell’ordine ritira soldi a casa.", ["Chiama il 112", "tel:112"]],
    ["Hai già dato un codice, dei dati o dei soldi?", "Torna indietro e scegli che cosa è successo: conta fare in fretta.", ["Torna all’elenco", "#soccorso"]],
  ]],
  ["soldi", "soldi", "Ho mandato dei soldi", "Bonifico, ricarica, carta regalo", [
    ["Chiama subito la banca", "Di’ che è una truffa e chiedi di bloccare il bonifico o di richiamarlo. Quelli istantanei arrivano in pochi secondi: ogni minuto conta."],
    ["Era una ricarica o una carta regalo?", "Chiama chi l’ha emessa con lo scontrino in mano: se non è ancora stata usata si può bloccare."],
    ["Non mandare altro", "Chi promette di farti riavere i soldi in cambio di un altro pagamento è un secondo truffatore."],
    ["Salva le prove", "Screenshot della chat, numero, IBAN, ricevuta. Non cancellare la conversazione."],
    DENUNCIA,
    ["La banca dice di no?", "Fai un reclamo scritto. Se non basta, puoi rivolgerti all’Arbitro Bancario Finanziario.", ["Arbitro Bancario", "https://www.arbitrobancariofinanziario.it"]],
    DILLO,
  ]],
  ["carta", "carta", "Ho dato i dati della carta", "Numero, scadenza, codice dietro", [
    ["Blocca la carta adesso", "Dall’app della banca, oppure chiamando il numero scritto sul retro della carta."],
    ["Guarda i movimenti", "Anche quelli piccoli: spesso provano prima con pochi centesimi."],
    ["Contesta i pagamenti che non hai fatto", "Avvisa la banca subito, e comunque entro 13 mesi dall’addebito. I pagamenti non autorizzati vanno rimborsati, salvo i casi previsti dalla legge.", ["Testo pronto per la banca", "banca"]],
    DENUNCIA,
    ["Accendi le notifiche della banca", "Così vedi ogni pagamento nel momento in cui parte."],
    DILLO,
  ]],
  ["codice", "chiave", "Ho dato un codice", "SMS, banca, SPID, WhatsApp", [
    ["Era della banca o della carta?", "Blocca subito conto e carta dall’app, o chiama il numero sul retro della carta. Poi segui «Ho dato i dati della carta».", ["Vai ai passi per la carta", "#soccorso?c=carta"]],
    ["Era di WhatsApp o di un social?", "Riprendi il profilo prima che scrivano ai tuoi contatti.", ["Riprendi il profilo", "#soccorso?c=profilo"]],
    ["Era dello SPID?", "Cambia la password dal sito del tuo gestore (Poste, Aruba, InfoCert o quello che usi) e guarda gli ultimi accessi. Se ne vedi uno non tuo, chiedi di sospenderlo."],
    ["Cambia la password di quel servizio", "Una nuova, mai usata altrove.", ["Creane una forte", "#password"]],
    ["Controlla per qualche giorno", "Movimenti, email di conferma, accessi: se qualcosa non torna, richiama."],
    DILLO,
  ]],
  ["password", "privacy", "Ho scritto una password", "Su un sito che non era quello vero", [
    ["Cambiala subito", "Apri tu il sito vero, scrivendo l’indirizzo. Se la usavi anche da altre parti, cambiala dappertutto.", ["Creane una forte", "#password"]],
    ["Prima di tutto l’email", "Chi entra nella tua email può cambiare tutte le altre password."],
    ["Fai uscire gli altri", "Nelle impostazioni di sicurezza cerca «Esci da tutti i dispositivi».", ["Google", "https://myaccount.google.com/security-checkup"], ["Apple", "https://account.apple.com"]],
    ["Accendi la verifica in due passaggi", "Così la password da sola non basta più."],
    ["Guarda i filtri dell’email", "Nelle impostazioni controlla inoltro automatico e filtri: i truffatori li usano per leggere la posta di nascosto."],
    DILLO,
  ]],
  ["profilo", "persona", "Mi hanno rubato un profilo", "WhatsApp, Instagram, Facebook", [
    ["WhatsApp: rientra subito", "Apri WhatsApp, scrivi il tuo numero e il codice che arriva per SMS: chi era dentro viene scollegato."],
    ["Ti chiede un PIN che non conosci?", "L’ha messo chi ti ha rubato il profilo. Dopo 7 giorni puoi entrare senza quel PIN; intanto lui resta fuori."],
    ["Guarda i dispositivi collegati", "WhatsApp › Impostazioni › Dispositivi collegati: togli quelli che non riconosci."],
    ["Avvisa i tuoi contatti", "Chi ti conosce potrebbe ricevere richieste di soldi a nome tuo.", ["Messaggio pronto", "contatti"]],
    ["Instagram o Facebook", "Usa solo le pagine ufficiali di recupero, mai chi si offre di «recuperarlo» a pagamento.", ["Instagram", "https://www.instagram.com/hacked/"], ["Facebook", "https://www.facebook.com/hacked"]],
    ["Metti il tuo PIN", "WhatsApp › Impostazioni › Account › Verifica in due passaggi. Vale anche per gli altri social."],
  ]],
  ["app", "app", "Ho installato un’app", "O mi controllano il telefono da lontano", [
    ["Togli la rete", "Attiva la modalità aereo: chi ti guarda da lontano perde il collegamento."],
    ["Cancella l’app", "iPhone: tieni premuta l’icona e scegli «Rimuovi app». Android: Impostazioni › App. Se non si toglie, spegnila prima in Impostazioni › Accessibilità e tra le app di amministrazione del dispositivo."],
    ["iPhone: guarda i profili", "Impostazioni › Generali › VPN e gestione dispositivo: togli quelli che non conosci."],
    ["Android: passa Play Protect", "Play Store › la tua foto › Play Protect › Scansiona."],
    ["Da un altro telefono, chiama la banca", "E cambia le password di email e banca: quelle scritte su questo telefono potrebbero essere state viste."],
    ["Hai ancora un dubbio?", "Salva foto e contatti e ripristina il telefono come nuovo, oppure portalo in un centro di assistenza ufficiale."],
    DILLO,
  ]],
  ["documento", "documento", "Ho mandato un documento", "Carta d’identità, patente, busta paga", [
    ["Fai denuncia", "Di’ che una copia del documento è in mano a sconosciuti: se la usano, hai la prova di averlo detto prima.", ["Polizia Postale", ATTO]],
    ["Guarda se c’è un prestito a nome tuo", "I dati della Centrale dei rischi della Banca d’Italia si chiedono gratis online. Puoi chiedere i tuoi anche a CRIF e alle altre centrali private.", ["Banca d’Italia", "https://www.bancaditalia.it/servizi-cittadino/servizi/accesso-cr/"]],
    ["Attento a chi ti chiama", "Chi ha il documento sa nome, indirizzo e data di nascita: sembrerà credibile. Riattacca e richiama tu."],
    ["La prossima volta scrivici sopra", "Sulla foto scrivi a chi la mandi, perché e la data: così non serve per altro."],
    DILLO,
  ]],
  ["link", "link", "Ho aperto un link", "Ma non ho scritto niente", [
    ["Chiudi la pagina", "Se non hai scritto dati e non hai scaricato niente, di solito aprire un link non basta a fare danni."],
    ["È partito un file?", "Non aprirlo. Cancellalo, o prima controlla che cos’è.", ["Controlla il file", "#file"]],
    ["Togli i permessi a quel sito", "Se ti sono comparse notifiche strane: iPhone, Impostazioni › Notifiche. Android, Chrome › Impostazioni › Notifiche."],
    ["Pulisci i dati dei siti", "iPhone: Impostazioni › App › Safari › Cancella dati siti web e cronologia. Android: Chrome › Cronologia › Cancella dati di navigazione."],
    ["Aggiorna il telefono", "Gli aggiornamenti chiudono i buchi usati da questi siti."],
    DILLO,
  ]],
];
const oggi = () => new Date().toLocaleDateString("it-IT", { day: "numeric", month: "long", year: "numeric" });
export const TESTI = {
  banca: ["Per la banca", () => `Oggetto: contestazione di un’operazione non autorizzata\n\nIl [giorno] ho trovato sul mio conto un’operazione di [importo] euro verso [nome], che non ho autorizzato.\nChiedo di bloccare la carta e gli accessi e di rimborsare l’importo, come previsto dagli articoli 9 e 11 del decreto legislativo 11/2010.\nAllego gli screenshot e, appena pronta, la copia della denuncia.\n\n${oggi()}\n[nome e cognome]`],
  contatti: ["Per i tuoi contatti", () => "Attenzione: mi hanno rubato il profilo. Se ricevi messaggi a nome mio che chiedono soldi, codici o voti, non rispondere e non aprire i link. Chiamami a voce. Grazie!"],
  regole: ["Cinque regole d’oro", () => "Cinque regole contro le truffe:\n1. I codici che arrivano per SMS non si danno a nessuno.\n2. La banca non ti chiede mai di spostare i soldi.\n3. Se hanno fretta, riattacca e richiama tu.\n4. Un parente con il numero nuovo? Chiama quello vecchio.\n5. Per ricevere soldi non serve mai la carta.\n\nPer controllare un link o un messaggio: https://dama-shield.up.railway.app"],
};

export function vistaSoccorso(T) {
  const { $, e, ic, MEM } = T, q = new URLSearchParams(location.hash.split("?")[1] || ""), caso = CASI.find((c) => c[0] === q.get("c")), v = $("#v-soccorso"), fatte = MEM.leggi("shield.soccorso", {});
  if (!caso) {
    v.innerHTML = `<div class="testata-dama"><img src="/img/marchio/mr-dama.webp" alt="" width="84" height="135"><div><h1 id="t-soccorso">Soccorso</h1><p class="sotto">Respira. Scegli che cosa è successo e facciamo un passo alla volta.</p></div></div>
    <div class="casi">${CASI.map(([k, i, t, s], n) => `<a class="caso${n === 0 ? " subito" : ""}" href="#soccorso?c=${k}"><span class="ic">${ic(i, 28)}</span><span><b>${e(t)}</b><small>${e(s)}</small></span></a>`).join("")}</div>
    <div class="carta"><h3>La parola di famiglia</h3><p>Scegliete insieme una parola che sapete solo voi. Se arriva una chiamata con la voce di un parente che chiede soldi, chiedi la parola: oggi una voce si può copiare.</p><p class="piccolo">Non scriverla in chat e non dirla a chi chiama per primo.</p></div>
    <div class="carta"><h3>Aiuta chi vuoi bene</h3><p>Manda cinque regole semplici ai genitori, ai nonni, agli amici.</p><div class="riga"><button class="b primo" type="button" data-testo="regole">${ic("condividi", 22)} Manda le regole</button></div></div>`;
  } else {
    const [k, i, t, s, passi] = caso, f = new Set(fatte[k] || []);
    v.innerHTML = `<a class="indietro" href="#soccorso">${ic("torna", 22)} Tutti i casi</a><h1 id="t-soccorso">${e(t)}</h1><p class="sotto">${e(s)}</p>
    <div class="avanza" aria-live="polite"><i style="width:${(f.size / passi.length) * 100}%"></i><b>${f.size === passi.length ? "Hai fatto tutto. Bravo!" : `${f.size} di ${passi.length} fatti`}</b></div>
    <ol class="passi">${passi.map(([titolo, testo, ...tasti], n) => `<li class="${f.has(n) ? "fatto" : ""}"><label><input type="checkbox" data-n="${n}"${f.has(n) ? " checked" : ""}><span class="num">${n + 1}</span><span class="tx"><b>${e(titolo)}</b><span>${e(testo)}</span></span></label>${tasti.length ? `<div class="riga">${tasti.map(([n1, dove]) => TESTI[dove] ? `<button class="b sole" type="button" data-testo="${dove}">${ic("copia", 20)} ${e(n1)}</button>` : /^https/.test(dove) ? `<a class="b" href="${e(dove)}" target="_blank" rel="noopener noreferrer" data-sicuro>${e(n1)}</a>` : `<a class="b primo" href="${e(dove)}">${e(n1)}</a>`).join("")}</div>` : ""}</li>`).join("")}</ol>
    <div class="riga"><button class="b" type="button" id="so-azzera"${f.size ? "" : " hidden"}>Ricomincia</button></div>
    <p class="nota">Sono indicazioni pratiche, non un parere legale. In pericolo chiama il 112.</p>`;
    v.querySelector(".passi").onchange = (x) => { const n = +x.target.dataset.n; x.target.checked ? f.add(n) : f.delete(n); fatte[k] = [...f]; MEM.scrivi("shield.soccorso", fatte); navigator.vibrate?.(20); const y = scrollY; vistaSoccorso(T); scrollTo(0, y); };
    $("#so-azzera").onclick = () => { delete fatte[k]; MEM.scrivi("shield.soccorso", fatte); vistaSoccorso(T); };
  }
}
/** il foglio con il testo pronto: si può cambiare prima di copiarlo o mandarlo */
export function foglioTesto(T, quale) {
  const { e, ic, brindisi } = T, [titolo, fai] = TESTI[quale] || []; if (!fai) return; document.querySelector("dialog.fin")?.remove();
  const d = document.createElement("dialog"); d.className = "fin"; d.innerHTML = `<header>${e(titolo)}</header><div class="dentro"><textarea class="in" rows="10" aria-label="${e(titolo)}">${e(fai())}</textarea>${quale === "banca" ? `<p class="piccolo">Cambia le parti tra parentesi quadre.</p>` : ""}<div class="riga" style="margin-top:12px"><button class="b primo" type="button" data-f="copia">${ic("copia", 20)} Copia</button>${navigator.share ? `<button class="b sole" type="button" data-f="manda">${ic("condividi", 20)} Manda</button>` : ""}<button class="b" type="button" data-f="chiudi">Chiudi</button></div></div>`;
  document.body.append(d); d.showModal(); d.addEventListener("close", () => d.remove());
  d.onclick = async (x) => { if (x.target === d) return d.close(); const f = x.target.closest("[data-f]")?.dataset.f, t = d.querySelector("textarea").value; if (f === "chiudi") d.close(); if (f === "copia") { try { await navigator.clipboard.writeText(t); brindisi("Copiato"); } catch { d.querySelector("textarea").select(); document.execCommand?.("copy"); brindisi("Copiato"); } } if (f === "manda") try { await navigator.share({ text: t }); } catch {} };
}
