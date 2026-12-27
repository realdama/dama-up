/* Che cosa scrivono le pagine Privacy, Condizioni e Assistenza di Dama Shield: solo cose vere per questa app. */
export default {
  data: "27 dicembre 2026",
  dove: /^europe/.test(process.env.RAILWAY_REPLICA_REGION || "") ? "in Europa" : "negli Stati Uniti",
  raccoglie: [
    ["I controlli", "il testo, il link, il numero o l’IBAN che controlli arriva al server solo per essere analizzato e non viene salvato. Restano il conteggio dei controlli di ogni giorno e il nome dei siti risultati pericolosi. Senza rete il controllo si fa sul telefono"],
    ["I numeri di carta", "non escono mai dal telefono: se ne incolli uno, l’app lo copre prima di fare il controllo"],
    ["I file", "si leggono sul telefono e non vengono mandati a nessuno"],
    ["Scansione, quarantena, cronologia e Soccorso", "restano solo su questo telefono e li cancelli quando vuoi. Gli appunti si leggono solo se lo accendi tu e solo durante «Scansiona ora»"],
    ["Le password", "quella che scrivi non lascia il telefono: per sapere se è stata rubata partono solo i primi 5 caratteri della sua impronta (SHA-1)"],
    ["La fotocamera", "si accende solo quando la tocchi per leggere un QR; le immagini non vengono salvate né inviate"],
    ["Le segnalazioni", "quello che scrivi, il tipo, il link o il numero e il contatto se lo lasci. Dell’indirizzo di rete teniamo solo un’impronta, per evitare abusi"],
    ["Il profilo, se lo crei", "il nome, l’impronta del PIN (non il PIN), la foto se la metti, i colori, la lista di sicurezza, i telefoni collegati e gli avvisi"],
    ["Le altre app Dama", "mandano solo dati tecnici: errori della pagina e link pericolosi fermati, ripuliti da indirizzi, email e numeri"],
  ],
  vede: "Le segnalazioni le legge solo chi gestisce Dama Shield per Dama Group. Il tuo profilo lo vedi tu; chi gestisce vede il nome dei profili e può scollegarli. Dama Group vede i numeri dell’app: quanti controlli, quante truffe riconosciute, quanti profili.",
  terzi: [["Have I Been Pwned", "solo se tocchi «Controlla se è stata rubata»: riceve 5 caratteri dell’impronta della password, da cui non si può risalire alla password"], ["VirusTotal", "si apre solo se tocchi il suo pulsante: riceve l’impronta del file, non il file"], ["Il servizio di notifiche del telefono", "Apple o Google consegnano gli avvisi, se li attivi"], ["I siti di aiuto", "banca, Polizia Postale, Instagram e gli altri si aprono solo quando tocchi il loro pulsante"]],
  durata: "I conteggi dei controlli restano, senza dati di persone. Le anomalie tecniche si cancellano dopo 120 giorni. Il tuo profilo resta finché non lo elimini. Le copie di sicurezza si cancellano da sole dopo 14 giorni.",
  elimina: "la tua foto in alto a destra, poi «Dama Shield» e «Elimina il mio account»",
  minori: "Dama Shield si può usare senza profilo e senza dare dati. Il profilo è per chi ha almeno 14 anni; sotto quell’età serve un genitore.",
  profilo: "Per controllare non serve il profilo. Se lo crei, tieni il PIN per te.",
  attenzione: [
    "Dama Shield riconosce i segnali tipici delle truffe: può sbagliare. «Nessun pericolo trovato» non vuol dire che un sito o un messaggio sia sicuro per forza.",
    "Non è un antivirus: un’app web non può leggere le altre app del telefono né fermare quello che fanno.",
    "Le indicazioni di «Soccorso» sono pratiche e non sostituiscono la tua banca, le forze dell’ordine o un avvocato. In pericolo chiama il 112.",
    "Non scrivere password, codici o numeri di carta nelle segnalazioni.",
  ],
};
