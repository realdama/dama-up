// Alfanauti Club: quello che c'è di suo nelle pagine Privacy e Condizioni (il resto è uguale in tutte le app: gruppo.mjs).
// Il deposito è pubblico: qui non vanno nomi, indirizzi, telefoni o email. I dati della società si scrivono nell'app Dama Group,
// quelli del club (titolare e contatto) in Plancia, «Impostazioni»: arrivano qui da server.ts.
const VEDE = "Il Presidente e lo staff vedono i dati dell’iscrizione e i messaggi che mandi al club. Gli altri iscritti vedono solo il soprannome (o il nome), la tessera e le auto del garage; in «Officina e club» anche gli annunci, i passaggi, i consigli e i sondaggi che scrivi tu, con il numero di telefono se lo metti. In classifica e nell’Albo d’oro compari solo se lo scegli tu. Chi inquadra il QR della tua tessera legge nome, tipo, numero e validità. Se il Presidente collega Stelvio, l’assistente di Dama Group, lì vede solo lui le tappe, la cassa e i nomi di chi aspetta una risposta: telefoni, e-mail e testi dei messaggi restano qui. Dama Group vede solo numeri sul funzionamento e le segnalazioni che le mandi.";
export const TESTI = {
  data: "27 dicembre 2026",
  raccoglie: [
    ["L’iscrizione", "nome, e-mail e password (solo la sua impronta)"],
    ["La tessera", "data di nascita, telefono e città quando la chiedi. Sotto i 18 anni anche nome e telefono di un genitore"],
    ["Quello che metti tu", "soprannome, foto, auto del garage, messaggi scritti e vocali, adesioni alle tappe, prenotazioni, annunci, passaggi, consigli, sondaggi e punti del quiz"],
    ["I tuoi attrezzi", "libretto dei lavori, consumi, scadenze, gomme e collezione: li vedi solo tu"],
    ["Se dimentichi la password", "l’e-mail dove vuoi ricevere le istruzioni. La vede solo lo staff, che ti risponde da lì. La richiesta si cancella dopo una settimana; l’e-mail resta per riconoscerti la volta dopo, finché sei iscritto"],
    ["Sul tuo telefono", "un cookie tecnico per restare collegato, una copia della tessera per usarla senza rete e le tue scelte su colori, musica e suoni. Niente cookie pubblicitari o statistici"],
    ["Dati tecnici", "tipo di telefono e ora degli accessi, che trovi in «Telefoni collegati», e l’indirizzo per le notifiche. L’indirizzo internet serve solo a fermare chi prova a entrare e si cancella entro un giorno"],
  ],
  vede: VEDE,
  dove: "nei Paesi Bassi, dentro l’Unione europea (Railway è una società statunitense)",
  terziPrima: "Questi servizi ricevono qualcosa solo se usi quella funzione:",
  terzi: [
    ["PayPal", "le quote e gli ordini si pagano lì, con le sue regole. L’app non vede carte o conti: registra solo importo e codice"],
    ["Apple, Google e Mozilla", "gli avvisi per il tuo telefono, cifrati"],
    ["Mappe di Apple", "il nome della strada o dell’officina, quando tocchi «Apri in Mappe»"],
    ["WhatsApp", "solo i messaggi che scegli tu di mandare"],
  ],
  durata: "I dati restano finché sei iscritto. Se elimini l’iscrizione si cancellano subito; delle quote e degli ordini pagati resta solo l’importo, senza il tuo nome, per il rendiconto del club. Dalle copie di sicurezza tutto sparisce da solo entro due settimane.",
  elimina: "il Profilo e tocca «Elimina l’iscrizione»",
  minori: "Per iscriversi da soli servono almeno 14 anni: sotto i 14 anni si iscrive un genitore. Fino a 18 anni, per la tessera serve il consenso di un genitore.",
  marchi: "Alfa Romeo e gli altri nomi di auto e di prodotti appartengono ai loro proprietari: Alfanauti Club è un club indipendente di appassionati, non collegato ad Alfa Romeo o Stellantis.",
  profilo: "Ogni persona ha il suo profilo e la sua tessera, che non si presta. Tieni per te la password: quello che si fa con il tuo profilo risulta fatto da te.",
  attenzione: [
    "La tessera si attiva quando il club conferma il pagamento: controlla sempre su PayPal che sia partito.",
    "Nel mercatino e nei passaggi vi accordate tra voi: il club e l’app non gestiscono pagamenti e consegne, e non garantiscono quello che scrivono gli iscritti.",
    "Consumi, pressioni e scadenze sono promemoria scritti da te: valgono il libretto dell’auto e i documenti.",
    "Le strade consigliate sono da guidare con calma, rispettando il codice della strada.",
  ],
};
/** a chi rivolgersi nel club: il Presidente lo scrive in Plancia, «Impostazioni» (titolare e contatto) */
export const chiVede = (titolare, contatto) => `Il club lo guida il suo Presidente, che usa i dati degli iscritti solo per l’iscrizione, le tessere, gli eventi, gli ordini, il libro dei soci e il rendiconto. Per i dati del club puoi rivolgerti anche ${titolare ? `a ${titolare}` : "al Presidente"}${contatto ? ` (${contatto})` : ", con «Scrivi al Presidente» nell’app"}. ${VEDE}`;
