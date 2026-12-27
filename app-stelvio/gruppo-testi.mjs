// Stelvio Concierge: quello che c'è di suo nelle pagine Privacy e Condizioni (il resto è uguale in tutte le app: gruppo.mjs).
// Il deposito è pubblico: qui non vanno nomi, indirizzi, telefoni o email. I dati della società si scrivono nell'app Dama Group.
export const TESTI = {
  data: "27 dicembre 2026",
  raccoglie: [
    ["Il tuo accesso", "nome utente, nome se lo scrivi, PIN (solo la sua impronta) e foto se la metti"],
    ["Quello che segni", "appuntamenti, cose da ricordare, medicine, note, scadenze, spesa, attrezzi, numeri e gruppi WhatsApp che salvi. Le medicine sono dati sulla salute: scrivile solo se vuoi che Stelvio te le ricordi"],
    ["Il Wallet", "le carte che aggiungi, con nome, codice da far leggere, scadenza e note. Di una carta di pagamento teniamo le ultime quattro cifre. Il numero completo e le foto dei documenti, se scegli di tenerli, si chiudono sul tuo telefono con il PIN del Wallet prima di partire: noi conserviamo solo la copia chiusa. Il codice di sicurezza e il PIN della carta non si salvano mai"],
    ["La chat con Stelvio", "le domande, le risposte e quello che Stelvio ricorda di te, che puoi leggere e correggere in Impostazioni. I vocali li trascrive il nostro server: la registrazione e le foto che mandi in chat non vengono conservate"],
    ["I social", "profili, post in programma, foto dei post e numeri che scrivi tu"],
    ["Le altre app Dama", "solo se chi gestisce Stelvio le collega, con i permessi che dà dentro ogni app: appuntamenti, turni, tappe, stato della casa e quello che ha scelto di mostrare. Restano nella memoria del server mentre servono: non si salvano e non vanno nelle copie. La chiave di ogni collegamento resta sul nostro server"],
    ["La posizione", "solo nella Mappa strade e solo se la dai. Non viene salvata, tranne il punto delle segnalazioni che mandi"],
    ["Se dimentichi il PIN", "l’email dove vuoi ricevere le istruzioni. La vede solo chi gestisce Stelvio, che ti risponde da lì. La richiesta si cancella dopo una settimana; l’email resta per riconoscerti la volta dopo, finché usi Stelvio"],
    ["Dati tecnici", "tipo di telefono e ora degli accessi, che trovi in «Telefoni collegati», e l’indirizzo per le notifiche. L’indirizzo internet serve solo a fermare chi prova a entrare e si cancella entro un giorno"],
  ],
  vede: "Le tue cose le vedi solo tu: gli altri che usano Stelvio non vedono agenda, medicine, note, chat, attrezzi e Wallet. Chi gestisce Stelvio vede il tuo nome utente, quante cose hai salvato e quando sei entrato l’ultima volta, non che cosa hai scritto. Quello che arriva dalle altre app Dama lo vede solo chi le ha collegate. Le segnalazioni che mandi sulla Mappa strade le vedono tutti, con il tuo nome. Dama Group vede solo numeri sul funzionamento e le segnalazioni che le mandi.",
  dove: "nei Paesi Bassi, dentro l’Unione europea (Railway è una società statunitense)",
  terziPrima: "Questi servizi ricevono qualcosa solo se usi quella funzione:",
  terzi: [
    ["Claude (Anthropic), ChatGPT (OpenAI) e Gemini (Google)", "solo se chi gestisce Stelvio li collega e tu dai il permesso: la tua domanda o la foto, le ultime righe della chat, il tuo nome, quello che Stelvio ricorda di te, agenda, cose da ricordare, medicine, scadenze e spesa. Delle altre app Dama ricevono solo i totali, mai i nomi. Senza il permesso non ricevono niente"],
    ["OpenStreetMap e OSRM", "la zona di mappa che guardi, i posti che cerchi, partenza e arrivo del percorso"],
    ["Open-Meteo", "la zona in cui sei, arrotondata a una decina di chilometri, per il meteo sulla strada"],
    ["Siri e Calendario di Apple", "se li colleghi: quello che chiedi a Stelvio e i tuoi appuntamenti, con un link personale che puoi cambiare quando vuoi"],
    ["Apple, Google e Mozilla", "gli avvisi per il tuo telefono, cifrati"],
    ["WhatsApp e i social", "solo quello che scegli tu di aprire o mandare"],
  ],
  durata: "I dati restano finché usi Stelvio. Della chat restano gli ultimi 400 messaggi; quello che elimini resta 30 giorni nel Cestino. Se elimini il tuo account i dati si cancellano subito; dalle copie di sicurezza spariscono da soli entro due settimane.",
  elimina: "Altro, «App di proprietà di Dama Group», «Elimina il mio account»",
  minori: "Chi ha meno di 14 anni può usarla solo con il permesso e l’aiuto di un genitore.",
  marchi: "Siri, Calendario, Claude, ChatGPT, Gemini, Copilot, WhatsApp, i social e gli altri nomi di prodotti appartengono ai loro proprietari. Stelvio non è fatto né approvato da loro.",
  profilo: "Ogni persona ha il suo nome utente e il suo PIN, e vede solo le sue cose. Tieni per te il PIN e i link per Siri e per il Calendario: chi li ha può parlare con Stelvio o leggere la tua agenda.",
  attenzione: [
    "Stelvio ti ricorda le medicine, ma non dà consigli medici: per dosi e orari vale quello che dice il medico. In un’emergenza chiama il 112.",
    "Un avviso può arrivare tardi o non arrivare, se manca la rete o il telefono è spento: per le cose importanti metti anche una sveglia.",
    "La Mappa strade usa i dati di OpenStreetMap e di chi segnala: può mancare un controllo o un divieto. Guarda sempre la strada e i cartelli, e non toccare il telefono mentre guidi.",
    "Il Wallet tiene in ordine carte e documenti, ma non paga al posto tuo e non sostituisce l’originale quando serve. Se perdi una carta, bloccala subito con la tua banca.",
    "Le risposte dell’AI possono contenere errori: controlla le cose importanti.",
  ],
};
