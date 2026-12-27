/* Che cosa scrivono le pagine Privacy, Condizioni e Assistenza di DamaLog: solo cose vere per questa app. */
export default {
  data: "27 dicembre 2026",
  dove: /^europe/.test(process.env.RAILWAY_REPLICA_REGION || "") ? "in Europa" : "negli Stati Uniti",
  raccoglie: [
    ["Il lavoro", "turni con guida, pause e km, giri e tappe, consegne con il nome di chi riceve, firma e foto, rifornimenti, spese, temperature, problemi, richieste di ferie e permessi, piano dei turni, preventivi e bacheca"],
    ["Mezzi e controlli", "targhe, scadenze, controlli e danni segnati sul mezzo"],
    ["I contatti di lavoro", "nome, indirizzo, telefono, email e note di clienti e fornitori che inserite voi"],
    ["Gli incidenti", "la scheda, le foto e i dati degli altri conducenti e dei testimoni, che servono per l’assicurazione"],
    ["Il tuo profilo", "il nome, l’impronta del PIN (non il PIN), la foto se la metti, i colori, i telefoni collegati e gli avvisi"],
    ["La posizione", "è spenta finché non la accendi tu da «Altro». Se la accendi si salva solo in cinque momenti: inizio turno, fine turno, consegna, problema e incidente. Non segue gli spostamenti e non funziona ad app chiusa"],
    ["Gli uffici degli agenti", "le cose che gli agenti preparano leggendo i dati dell’app, le risposte di chi gestisce e la conversazione con loro, che si può cancellare"],
  ],
  vede: "Clienti, fornitori, mezzi, piano dei turni, controlli, problemi e bacheca li vede tutta la squadra. I giri li vede l’autista a cui sono assegnati. Turni, rifornimenti, spese e richieste li vede chi li scrive e chi gestisce la ditta. Le schede degli incidenti le vedono solo chi le ha scritte e chi gestisce. Dama Group vede i numeri dell’app (quanti giri, quante consegne, quanti profili) e le segnalazioni che mandi. Il suo responsabile può anche aprire gli uffici degli agenti: vede le cose al momento e non le salva.",
  terzi: [["Google Gemini", "solo se chi gestisce accende l’intelligenza artificiale in «Uffici»: quello che scrive agli agenti e i dati che servono per rispondere. I nomi salvati nell’app, i telefoni e le email diventano sigle prima di partire. Buste paga, documenti e posizioni non passano mai"], ["Dama Work", "solo se chi gestisce crea il collegamento: riceve i turni, con nome, ore, pause e km"], ["Dama Shield", "protegge l’app da attacchi e link truffa e riceve solo dati tecnici, mai quelli di lavoro"], ["Mappe, telefono, WhatsApp ed email", "si aprono solo quando tocchi il loro pulsante"], ["Il servizio di notifiche del telefono", "Apple o Google consegnano gli avvisi, se li attivi"]],
  durata: "I dati di lavoro restano finché chi gestisce la ditta li tiene. Il tuo profilo resta finché non lo elimini. Le copie di sicurezza si cancellano da sole dopo 14 giorni. Sul telefono i dati restano per lavorare senza rete e si cancellano quando esci.",
  elimina: "la tua foto in alto a destra, poi «DamaLog» e «Elimina il mio account»",
  minori: "L’app è uno strumento di lavoro: non è pensata per chi ha meno di 18 anni.",
  profilo: "Ogni persona ha il suo profilo con il suo PIN. Tieni il PIN per te: quello che si fa con il tuo profilo risulta fatto da te. Chi gestisce decide chi entra e può chiudere un profilo.",
  attenzione: [
    "I tempi di guida seguono il Regolamento (CE) 561/2006 e servono a organizzarsi: non sostituiscono il cronotachigrafo, l’unico strumento valido per i controlli su strada.",
    "DamaLog non è uno strumento per controllare a distanza chi lavora (articolo 4 dello Statuto dei lavoratori).",
    "Nella scheda di un incidente scrivi solo i dati che servono all’assicurazione e cancellali quando non servono più.",
    "Chilometri, percorsi e preventivi sono stime: controllali prima di usarli con un cliente.",
  ],
};
