// Che cosa è pronto per l'App Store e che cosa resta da fare fuori dall'app. "pronte" = già dentro l'app; "da" = lo segna chi lo fa.
// Fonti lette il 23/12/2026: App Review Guidelines, Enroll, Unlisted App Distribution, Upcoming Requirements, Account deletion (developer.apple.com).
type Voce = [codice: string, testo: string, spiega: string];
type Pronta = [testo: string, spiega: string];

const comuni: Voce[] = [
  ["societa", "Scegliere a nome di chi pubblicare", "Con un account personale come venditore compare il tuo nome e cognome. Perché compaia Dama Group serve una società registrata con quel nome: Apple non accetta nomi commerciali o di fantasia."],
  ["duns", "Numero D-U-N-S, sito ed email", "Servono solo per l’account di una società: il numero è gratuito, il sito e l’email devono stare sul dominio della società."],
  ["account", "Account sviluppatore Apple", "Costa 99 dollari l’anno, in euro al momento dell’iscrizione. Vale per tutte le app."],
  ["iphone", "Versione per iPhone", "L’app va chiusa in un programma per iPhone fatto con Xcode 26 o più nuovo, su un Mac o con un servizio in rete, con le notifiche di Apple."],
  ["prova", "Un profilo di prova per chi controlla", "Apple entra e prova tutto: crea un profilo con dati inventati e scrivi come si entra nelle note per la revisione."],
  ["pagina", "Schermate, descrizione ed età", "Schermate dell’app vera con dati inventati, mai quelli di una persona. Rispondi con sincerità alle domande sull’età."],
  ["dati", "Questionario sui dati", "Le risposte sono già scritte nella pagina Privacy dell’app: basta riportarle."],
  ["europa", "Dati del venditore per l’Unione Europea", "Chi vende per lavoro deve mostrare indirizzo, telefono ed email nella pagina dell’App Store. Senza, l’app non esce in Europa."],
];
const link: Voce = ["link", "Chiedere il link privato", "Con la distribuzione «unlisted» l’app sta sull’App Store ma la trova solo chi ha il link. Si chiede ad Apple insieme alla revisione."];

const tutte: Pronta[] = [
  ["Di proprietà di Dama Group, con lo stemma", "Si legge all’entrata e nelle informazioni"],
  ["Privacy, condizioni e assistenza", "Dentro l’app e anche con un link pubblico"],
  ["Elimina il mio profilo", "Dentro l’app, con il PIN o la password: cancella anche i dati"],
  ["Segnala un problema", "La segnalazione arriva a Dama Group e la risposta torna nell’app"],
  ["Scudo contro gli attacchi", "Ferma le raffiche di richieste e chi prova a indovinare i PIN"],
];

export const STORE: { regole: string; comuni: Voce[]; app: Record<string, { via: string; pronte: Pronta[]; da: Voce[] }> } = {
  regole: "Che cosa c’è già nelle app e che cosa resta da fare fuori. L’ultima parola è sempre di chi controlla in Apple.",
  comuni,
  app: {
    seatrade: { via: "È l’app di chi compra e vende pesce con te: conviene il link privato, così non compare nelle ricerche.", pronte: tutte, da: [["foto", "Dire dove va la foto del pesce", "Se una persona dà il permesso, la foto va a un servizio di intelligenza artificiale: va dichiarato nel questionario sui dati."], link] },
    damalog: { via: "È l’app di chi guida e consegna: conviene il link privato, così la trova solo la squadra.", pronte: tutte, da: [["posizione", "Spiegare la posizione", "L’app salva dove sei solo in alcuni momenti e solo se la accendi: scrivilo nella richiesta che compare sul telefono e nelle note per la revisione."], link] },
    zampa: { via: "È un’app di lavoro per poche persone: conviene il link privato, così non compare nelle ricerche.", pronte: tutte, da: [link] },
    alfanauti: { via: "È aperta agli appassionati, quindi può stare nella ricerca come tutte le altre.", pronte: tutte, da: [["marchi", "Foto e nomi di Alfa Romeo", "Nella pagina dell’App Store usa solo il logo del club: marchi e foto della casa si possono usare solo con il suo permesso."]] },
    work: { via: "È l’app della squadra: conviene il link privato, così la trova solo chi lavora con te.", pronte: tutte, da: [link] },
    home: { via: "Comanda dispositivi di altre marche: è la cosa che Apple guarda di più.", pronte: tutte, da: [["servizi", "Permesso delle marche collegate", "Apple può chiedere la prova che Tuya, Imou, SmartThings, CloudEdge e Alexa permettono di usare i loro servizi. Tieni solo quelli per cui ce l’hai."], link] },
    shield: { via: "È aperta a tutti e aiuta a non cadere nelle truffe: può stare nella ricerca.", pronte: tutte, da: [["parole", "Non chiamarla antivirus del telefono", "Apple considera ingannevoli le app che promettono di cercare i virus dentro l’iPhone. Scrivi che controlla link, messaggi e file che le dai tu."]] },
    stelvio: { via: "Parla di salute e usa l’intelligenza artificiale: Apple la controlla con più attenzione.", pronte: tutte, da: [["nome", "Controllare il nome", "Stelvio è anche il nome di un’auto Alfa Romeo: prima di pubblicarla verifica che il nome si possa usare."], link] },
    gruppo: { via: "Serve solo a chi gestisce le app: conviene il link privato, oppure tenerla così com’è, sulla schermata Home.", pronte: tutte, da: [link] },
  },
};
