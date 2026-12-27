/* Che cosa scrivono le pagine Privacy, Condizioni e Assistenza di Dama Sea Trade: solo cose vere per questa app. */
export default {
  data: "25 dicembre 2026",
  dove: /^europe/.test(process.env.RAILWAY_REPLICA_REGION || "") ? "in Europa" : "negli Stati Uniti",
  raccoglie: [
    ["Il tuo profilo", "il nome, il ruolo, la foto se la metti, i colori che scegli e il tuo numero WhatsApp se lo scrivi"],
    ["Il lavoro", "aste, lotti, ordini, prezzi, movimenti e note che tu e la tua squadra scrivete nell’app"],
    ["I contatti di lavoro", "nome, telefono, email, zona e accordi di clienti, fornitori e trasportatori che inserite voi"],
    ["Gli uffici degli agenti", "le cose che gli agenti preparano leggendo i dati dell’app, le risposte del responsabile e la conversazione con loro, che si può cancellare"],
    ["Il telefono collegato", "il tipo di telefono, l’ora dell’ultimo accesso e l’indirizzo di rete, solo per la sicurezza"],
    ["Gli avvisi", "l’indirizzo che il telefono dà all’app per farti arrivare le notifiche, se le attivi"],
    ["La foto di un pesce", "in «Che pesce è?» si guarda sul telefono e non viene salvata. Se chiedi la risposta completa passa dal server solo per arrivare al servizio scelto dal responsabile"],
    ["La posizione", "solo se tocchi «Dove sono» sulla mappa: resta sul telefono e non viene salvata"],
  ],
  vede: "Il responsabile vede tutto. Gli altri vedono solo le parti che il responsabile ha aperto per loro e la chat della squadra. Dama Group vede i numeri dell’app (quanti ordini, quanti profili) e le segnalazioni che mandi. Il suo responsabile può anche aprire gli uffici degli agenti e leggere le cose preparate, con nomi, prezzi e importi: le vede al momento, Dama Group non le salva.",
  terzi: [["WhatsApp, telefono ed email", "si aprono solo quando tocchi il loro pulsante, con il messaggio che hai preparato tu"], ["Il servizio di notifiche del telefono", "Apple o Google consegnano gli avvisi, se li attivi"], ["Google Gemini", "solo se il responsabile accende l’intelligenza artificiale in «Uffici»: quello che scrive agli agenti e i dati che servono per rispondere. I nomi salvati nell’app, i telefoni e le email diventano sigle prima di partire"], ["Anthropic (Claude), OpenAI (ChatGPT) o Google (Gemini)", "solo se il responsabile scrive una chiave e tu dai il permesso: ricevono la foto del pesce che scegli e i nomi delle specie trovate dal telefono, mai il tuo nome o i dati di lavoro. Possono tenere la richiesta per un tempo limitato, secondo le loro regole"], ["iNaturalist", "si apre solo se tocchi il nome di chi ha fatto una foto"]],
  durata: "I dati di lavoro restano finché il responsabile li tiene. Il tuo profilo resta finché non lo elimini. Le copie di sicurezza si cancellano da sole dopo 21 giorni.",
  elimina: "la tua foto in alto a destra, poi «Dama Sea Trade» e «Elimina il mio account»",
  minori: "L’app è uno strumento di lavoro: non è pensata per chi ha meno di 18 anni.",
  profilo: "Ogni persona ha il suo profilo con il suo PIN. Tieni il PIN per te: quello che si fa con il tuo profilo risulta fatto da te. Il responsabile decide quali parti dell’app vedi e può chiudere il profilo.",
  attenzione: [
    "Il riconoscimento da foto può sbagliare e una foto non prova la provenienza: valgono l’etichetta, il documento di trasporto e il controllo di chi ha il pesce in mano.",
    "I prezzi dell’enciclopedia sono indicativi, con la fonte e il mese scritti accanto: non sono un listino.",
    "I prezzi e gli orari delle aste li scrivete voi: controllateli sempre con il mercato. Gli orari segnati «da confermare» sono indicativi.",
    "Il prezzo massimo, le provvigioni e i prezzi di vendita sono calcoli fatti con i numeri che inserite: non sono una consulenza fiscale.",
    "Le taglie minime e le etichette riassumono i regolamenti europei alla data indicata nell’app: nel dubbio vale il testo ufficiale.",
  ],
};
