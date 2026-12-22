// Dati del club presi dal "Piano del club 2027". Usato sia dal server sia dall'app.
// Costi interni e margini del piano NON stanno qui: questo file lo vede chiunque apra l'app.

export const TESSERE = [
  {
    id: "president", nome: "President", riga: "Edizione unica · 1/1", prezzo: null, sconto: 15, vota: "Sì",
    breve: "Solo Dama", perChi: "Il presidente del club. Una sola card al mondo.",
    vantaggi: [
      "Guida il club e presiede assemblee e consiglio direttivo",
      "Card unica in metallo N° 001: la sua firma va su tutte le tessere",
      "Accesso a tutti gli eventi, al paddock e alle aree riservate",
      "Rappresenta il club con partner, sponsor e Comuni",
      "Vota in assemblea come ogni socio",
    ],
    retro: ["Guida il club e il consiglio", "Accesso totale a eventi e paddock", "Divisa President numerata 001", "Firma su tutte le tessere"],
    kit: ["Giacca racing President numerata 001", "Polo e cappellino con tricolore", "Tutti gli adesivi, portachiavi e spilla oro"],
    come: "Nominato presidente nell’atto costitutivo, poi rieletto dall’assemblea.",
    divisa: "Giacca softshell nera con pannelli rosso corsa, strisce e cerniera oro, tricolore sul collo, numero 001 e scritta President sulla schiena. Cappellino nero e rosso.",
    tinte: [["Nero carbonio", "#1b1c1f"], ["Rosso corsa", "#d5101c"], ["Oro", "#d3ae3c"]],
    c: { base: "#1b1c1f", base2: "#0d0e10", pannello: "#d5101c", banda: "#d5101c", banda2: "#d3ae3c", testo: "#f1d98a", titolo: ["#ffe9a6", "#c79a2c"], bordo: "#d3ae3c", polso: "#d5101c", striscia: "#d3ae3c", trama: "#ffffff" },
  },
  {
    id: "fondatore", nome: "Fondatore", riga: "Albo d’oro dei fondatori", prezzo: 100, sconto: 15, vota: "Sì",
    breve: "Fondatori e soci della prima ora", perChi: "Fondatori e soci della prima ora.",
    vantaggi: [
      "Nome nell’Albo d’oro dei fondatori, nell’app e ai raduni",
      "Card in metallo numerata, dal N° 002",
      "Posto e parcheggio in prima fila ai raduni",
      "Prima scelta sugli eventi a numero chiuso",
      "Convenzioni Gold: gli sconti più alti dai partner",
      "Sconto del 15% su divise e gadget",
      "Vota in assemblea come ogni socio",
    ],
    retro: ["Nome nell’Albo d’oro dei fondatori", "Posto riservato ai raduni", "Convenzioni Gold e sconto 15%", "Kit Fondatore con polo e cap"],
    kit: ["Card in metallo nera e oro", "Polo nera ricamata in oro", "Cappellino nero e oro", "5 adesivi, portachiavi in metallo, spilla oro"],
    come: "Per chi firma l’atto costitutivo o entra nel primo anno del club.",
    divisa: "Giacca nera con pannelli e strisce oro, cerniera oro e scritta Fondatore sulla schiena. Polo nera con ricami oro, cappellino nero e oro.",
    tinte: [["Nero", "#1b1c1f"], ["Oro", "#d3ae3c"], ["Oro scuro", "#86651a"]],
    c: { base: "#1b1c1f", base2: "#0d0e10", pannello: "#c9a538", banda: "#c9a538", banda2: "#86651a", testo: "#f1d98a", titolo: ["#ffe9a6", "#c79a2c"], bordo: "#c9a538", polso: "#2a2b2f", striscia: "#c9a538", trama: "#ffffff" },
  },
  {
    id: "racing", nome: "Racing", riga: "Consiglio e professionisti", prezzo: 70, sconto: 12, vota: "Sì", approva: true,
    breve: "Professionisti e consiglieri", perChi: "Professionisti e consiglieri del club.",
    vantaggi: [
      "Track day e corsi di guida a prezzo ridotto",
      "Per i consiglieri: riunioni del consiglio e organizzazione degli eventi",
      "Convenzioni Silver dai partner",
      "Sconto del 12% su divise e gadget",
      "Prima scelta sugli eventi, dopo i Fondatori",
      "Vota in assemblea come ogni socio",
    ],
    retro: ["Track day a prezzo ridotto", "Convenzioni Silver e sconto 12%", "T-shirt tecnica e cappellino", "Priorità sugli eventi"],
    kit: ["Card nera e argento effetto metallo", "T-shirt tecnica nera e argento", "Cappellino, 4 adesivi e portachiavi"],
    come: "Per professionisti e consiglieri, con domanda approvata dal consiglio.",
    divisa: "Giacca nera con inserti argento, anche riflettenti per la sera, e strisce bianche sulle maniche. Cappellino nero e argento.",
    tinte: [["Nero", "#1b1c1f"], ["Argento", "#c3c7cf"], ["Grafite", "#4a4d55"]],
    c: { base: "#26282d", base2: "#101114", pannello: "#a9adb6", banda: "#d9dce2", banda2: "#6d717b", testo: "#e6e8ee", titolo: ["#ffffff", "#a9adb6"], bordo: "#a9adb6", polso: "#33363c", striscia: "#eceef2", trama: "#ffffff" },
  },
  {
    id: "pro", nome: "Pro", riga: "", prezzo: 50, sconto: 10, vota: "Sì",
    breve: "Professionisti", perChi: "Professionisti.",
    vantaggi: [
      "Convenzioni Pro con officine, carrozzerie, gommisti e detailing",
      "Workshop tecnici del club: manutenzione, cura dell’auto, guida sicura",
      "Sconto del 10% su divise e gadget",
      "Tutti i raduni e gli eventi del club",
      "Vota in assemblea come ogni socio",
    ],
    retro: ["Convenzioni Pro con le officine", "Workshop tecnici del club", "Sconto 10% sul merchandising", "T-shirt Pro e adesivi"],
    kit: ["Card rossa e nera", "T-shirt rossa e nera", "3 adesivi e portachiavi"],
    come: "Per professionisti, con la domanda di iscrizione.",
    divisa: "Giacca rosso corsa con spalle, fianchi e polsini neri e scritta Pro bianca. Cappellino rosso e nero.",
    tinte: [["Rosso corsa", "#c90f1b"], ["Nero", "#1b1c1f"], ["Bordeaux", "#6e0a12"]],
    c: { base: "#d5121f", base2: "#8d0a13", pannello: "#17181b", banda: "#17181b", banda2: "#5a070e", testo: "#ffffff", titolo: ["#ffffff", "#f1dfe0"], bordo: "#ff6a72", polso: "#17181b", striscia: "#17181b", trama: "#000000" },
  },
  {
    id: "expert", nome: "Expert", riga: "", prezzo: 20, sconto: 5, vota: "Sì",
    breve: "Soci sopra i 20 anni", perChi: "Soci sopra i 20 anni.",
    vantaggi: [
      "Convenzioni base dei partner",
      "Tutti i raduni e gli eventi per i soci",
      "Sconto del 5% su divise e gadget",
      "Notizie del club e gruppo dei soci",
      "Vota in assemblea come ogni socio",
    ],
    retro: ["Convenzioni base dei partner", "Tutti i raduni del club", "Sconto 5% sul merchandising", "Adesivi e laccetto"],
    kit: ["Card grigia e rossa", "2 adesivi", "Laccetto con logo"],
    come: "Per tutti i soci sopra i 20 anni.",
    divisa: "Giacca grigio antracite con pannelli rossi e polsini grigio scuro. Cappellino grigio e rosso.",
    tinte: [["Grigio antracite", "#5d6068"], ["Rosso", "#d5101c"], ["Argento", "#c3c7cf"]],
    c: { base: "#6d7079", base2: "#3c3e45", pannello: "#d5101c", banda: "#d5101c", banda2: "#8d0a13", testo: "#ffffff", titolo: ["#ffffff", "#d7d9df"], bordo: "#a9adb6", polso: "#33363c", striscia: "#d5101c", trama: "#000000" },
  },
  {
    id: "junior", nome: "Junior", riga: "", prezzo: 5, sconto: 0, vota: "Dai 18 anni",
    breve: "Soci fino a 20 anni", perChi: "Soci fino a 20 anni.",
    vantaggi: [
      "Raduni ed eventi: chi ha meno di 18 anni viene con un genitore",
      "Sconto in un’autoscuola partner per la patente",
      "Contest di foto e video, con spazio sui social del club",
      "Prezzo simbolico per far crescere i nuovi alfisti",
      "Vota in assemblea dai 18 anni",
    ],
    retro: ["Raduni del club (minori con i genitori)", "Sconto in autoscuola partner", "Contest foto e social", "Adesivo Junior"],
    kit: ["Card grigia e nera, anche digitale", "Adesivo Junior"],
    come: "Fino a 20 anni. Sotto i 18 anni firma anche un genitore.",
    divisa: "Giacca grigio alluminio con spalle, fianchi e polsini neri. Cappellino grigio e nero.",
    tinte: [["Grigio alluminio", "#b4b8c0"], ["Nero", "#1b1c1f"], ["Bianco", "#f4f5f7"]],
    c: { base: "#d6d9df", base2: "#9da1aa", pannello: "#1d1e22", banda: "#1d1e22", banda2: "#5d6068", testo: "#15161a", titolo: ["#2a2b30", "#0d0e10"], bordo: "#f4f5f7", polso: "#1d1e22", striscia: "#1d1e22", trama: "#000000" },
  },
  {
    id: "friend", nome: "Friend", riga: "", prezzo: 0, sconto: 0, vota: "No, non è socio",
    breve: "Simpatizzanti, gratis", perChi: "Simpatizzanti e amici del club.",
    vantaggi: [
      "Card digitale da tenere nel telefono",
      "Notizie del club e inviti agli eventi aperti al pubblico",
      "Sconti dei partner solo negli eventi speciali",
      "Può passare a Expert o Junior quando vuole",
      "Non è socio: non vota e non ha il kit",
    ],
    retro: ["Card digitale nel telefono", "Notizie del club", "Inviti agli eventi aperti", "Passaggio facile a Expert"],
    kit: ["Card digitale con QR", "Adesivo solo agli eventi (facoltativo)"],
    come: "Basta iscriversi nell’app, è gratis.",
    divisa: "T-shirt o giacca bianca con dettagli grigio chiaro e logo sul petto. Cappellino bianco e grigio.",
    tinte: [["Bianco perla", "#f1f2f5"], ["Grigio chiaro", "#cfd2d8"], ["Grigio", "#8b8f98"]],
    c: { base: "#f8f9fb", base2: "#d4d7dd", pannello: "#c9ccd3", banda: "#c3c7cf", banda2: "#9da1aa", testo: "#3b3e46", titolo: ["#777b85", "#4a4d55"], bordo: "#ffffff", polso: "#c9ccd3", striscia: "#a9adb6", trama: "#000000" },
  },
];
export const tessera = (id) => TESSERE.find((t) => t.id === id);

// Cosa c'è nel kit di ogni card (pagina 12 del piano)
export const KIT = {
  colonne: ["president", "fondatore", "racing", "pro", "expert", "junior", "friend"],
  righe: [
    ["Card in PVC", "", "", "sì", "sì", "sì", "sì", ""],
    ["Card in metallo", "sì", "sì", "", "", "", "", ""],
    ["Card digitale", "sì", "sì", "sì", "sì", "sì", "sì", "sì"],
    ["Polo", "sì", "sì", "", "", "", "", ""],
    ["T-shirt", "sì", "", "tecnica", "sì", "", "", ""],
    ["Cappellino", "sì", "sì", "sì", "", "", "", ""],
    ["Adesivi", "tutti", "5", "4", "3", "2", "1", ""],
    ["Portachiavi", "sì", "sì", "sì", "sì", "", "", ""],
    ["Spilla", "oro", "oro", "", "", "", "", ""],
    ["Laccetto", "sì", "", "", "", "sì", "", ""],
  ],
};

// Sconti che il club chiede ai partner (pagina 13). Il President ha le condizioni del Fondatore.
export const CONVENZIONI = [
  ["officina", "Officina e tagliandi", 15, 12, 10, 5, 5],
  ["carrozzeria", "Carrozzeria", 10, 8, 7, 5, 0],
  ["gomme", "Gomme e assetto", 10, 8, 7, 5, 5],
  ["detailing", "Lavaggio e detailing", 20, 15, 12, 8, 8],
  ["ricambi", "Ricambi e accessori", 12, 10, 8, 5, 0],
  ["pista", "Track day e corsi di guida", 20, 15, 10, 5, 0],
  ["ospitalita", "Ristoranti e hotel dei raduni", 10, 10, 10, 5, 5],
  ["autoscuola", "Autoscuola (patente)", 0, 0, 0, 0, 10],
];
const COL = { president: 2, fondatore: 2, racing: 3, pro: 4, expert: 5, junior: 6 };
export const scontoPartner = (categoria, tipo) => {
  const r = CONVENZIONI.find((x) => x[0] === categoria);
  return r && COL[tipo] ? r[COL[tipo]] : 0;
};

export const SPONSOR = [
  ["Bronze", 150, "Logo sui social e nell’app"],
  ["Silver", 300, "Più banner ai raduni e post dedicati"],
  ["Gold", 600, "Più logo sulla manica delle divise e un evento con il suo nome"],
];
export const PER_I_PARTNER = [
  "Vetrofania «Partner ufficiale» da mettere in negozio",
  "Logo sui social del club e nell’app",
  "Presenza ai raduni, con un banco o un gazebo",
  "Clienti appassionati che tornano",
];

export const REGOLE = [
  ["Il voto è uguale per tutti", "Ogni socio maggiorenne ha un voto, con qualsiasi tessera. Le tessere cambiano quota e vantaggi, non i diritti."],
  ["I soldi restano al club", "Quote e avanzi si usano per le attività. Non si dividono tra i soci e non vanno al presidente."],
  ["Su strada si rispetta il Codice", "Niente gare. In pista si va solo in autodromo, con le regole dell’autodromo."],
  ["I minorenni vengono con un genitore", "Sotto i 18 anni servono la firma e la presenza di un genitore."],
  ["Foto e video con il consenso", "Prima di pubblicare foto di altri soci, chiedi. Copri le targhe se il proprietario lo preferisce."],
  ["Siamo un club indipendente", "Non siamo collegati ad Alfa Romeo o Stellantis. Su tessere, divise e gadget usiamo solo il nostro logo."],
];

export const PASSAPORTO = { timbri: 5, premio: "un gadget del club" };

// Prime tappe dell'anno (pagina 17). Le date le fissa il Presidente dalla Plancia.
export const EVENTI_INIZIALI = [
  { titolo: "Raduno di fondazione", mese: 1, testo: "Assemblea, consegna di card e divise, cena e foto ufficiale.", icona: "bandiera", aperto: "tutti" },
  { titolo: "Snow Day", mese: 2, testo: "Raduno sulla neve, con le foto delle Alfa tra le vette.", luogo: "Roccaraso o Campo Imperatore", icona: "neve", aperto: "tutti" },
  { titolo: "Workshop in officina", mese: 3, testo: "Manutenzione e cura dell’auto con un partner Pro.", icona: "chiave", aperto: "soci" },
  { titolo: "Giro delle vette", mese: 4, testo: "Strade di montagna e pranzo in rifugio.", luogo: "Gran Sasso", icona: "vetta", aperto: "tutti" },
  { titolo: "Track day", mese: 5, testo: "Una giornata in autodromo, con istruttori.", luogo: "Vicino a Roma", icona: "pista", aperto: "soci" },
  { titolo: "Gita ad Arese", mese: 6, testo: "Visita al Museo Storico Alfa Romeo.", luogo: "Arese (Milano)", icona: "museo", aperto: "tutti" },
  { titolo: "Raduno al mare", mese: 7, testo: "Concorso d’eleganza «Alfanauti d’oro».", icona: "mare", aperto: "tutti" },
  { titolo: "Castelli Romani", mese: 9, testo: "Giro panoramico e pranzo con le famiglie.", luogo: "Castelli Romani", icona: "castello", aperto: "tutti" },
  { titolo: "Charity day", mese: 10, testo: "Raduno solidale: la quota va in beneficenza.", icona: "cuore", aperto: "tutti" },
  { titolo: "Assemblea annuale", mese: 11, testo: "Rendiconto, premi ai soci più presenti ed elezioni.", icona: "voto", aperto: "soci" },
  { titolo: "Cena di Natale", mese: 12, testo: "Rinnovo delle tessere e calendario fotografico del club.", icona: "calice", aperto: "tutti" },
  { titolo: "Raduni lampo", mese: 0, testo: "Un caffè con le auto il sabato mattina, a sorpresa. Seguite la bacheca.", icona: "caffe", aperto: "tutti" },
];

// Listino divise (pagina 11) e gadget (pagina 12). Dove il piano non dà un prezzo di vendita, prezzo: null.
export const GADGET_INIZIALI = [
  { nome: "Giacca softshell", gruppo: "Divise", disegno: "giacca", prezzo: 85, minimo: 10, taglie: "XS,S,M,L,XL,XXL,3XL", colorata: true, testo: "La divisa del club: pannelli nei colori della tua tessera, logo sul petto e grande sulla schiena." },
  { nome: "Felpa con zip", gruppo: "Divise", disegno: "felpa", prezzo: 40, minimo: 10, taglie: "XS,S,M,L,XL,XXL,3XL", colorata: true, testo: "Cappuccio, zip intera e logo sul petto." },
  { nome: "Polo ricamata", gruppo: "Divise", disegno: "polo", prezzo: 30, minimo: 10, taglie: "XS,S,M,L,XL,XXL,3XL", colorata: true, testo: "Logo ricamato sul petto e nome della tessera." },
  { nome: "T-shirt tecnica", gruppo: "Divise", disegno: "tshirt", prezzo: 20, minimo: 10, taglie: "XS,S,M,L,XL,XXL,3XL", colorata: true, testo: "Leggera e traspirante, stampata nei colori della tua tessera." },
  { nome: "Cappellino ricamato", gruppo: "Divise", disegno: "cappellino", prezzo: 18, minimo: 10, taglie: "", colorata: true, testo: "Logo ricamato davanti e nome della tessera sulla visiera. Taglia regolabile." },
  { nome: "Adesivo tondo", gruppo: "Gadget", disegno: "adesivo-tondo", prezzo: null, minimo: 0, taglie: "", colorata: false, testo: "Il logo del club in vinile, per l’auto o il casco." },
  { nome: "Adesivo con il numero di gara", gruppo: "Gadget", disegno: "adesivo-numero", prezzo: null, minimo: 0, taglie: "", colorata: false, testo: "Il tuo numero di tessera sulla portiera, come in gara." },
  { nome: "Adesivo della tessera", gruppo: "Gadget", disegno: "adesivo-tessera", prezzo: null, minimo: 0, taglie: "", colorata: true, testo: "Fascia con il logo e il nome della tua tessera." },
  { nome: "Portachiavi in metallo", gruppo: "Gadget", disegno: "portachiavi", prezzo: null, minimo: 0, taglie: "", colorata: false, testo: "Metallo smaltato con il medaglione del club." },
  { nome: "Spilla smaltata", gruppo: "Gadget", disegno: "spilla", prezzo: null, minimo: 0, taglie: "", colorata: false, testo: "La A con la vetta, la luna e il biscione." },
  { nome: "Laccetto con logo", gruppo: "Gadget", disegno: "laccetto", prezzo: null, minimo: 0, taglie: "", colorata: false, testo: "Per portare al collo la tessera ai raduni." },
];

export const IMPOSTAZIONI_INIZIALI = {
  paypal: "manueldesio",
  anno: 2027,
  iscrizioni: true,
  massimo: 20,
  quote: { fondatore: 100, racing: 70, pro: 50, expert: 20, junior: 5 },
  sconti: { president: 15, fondatore: 15, racing: 12, pro: 10, expert: 5, junior: 0, friend: 0 },
  benvenuto: "Benvenuti nell’Alfanauti Club. Qui trovate la vostra tessera, le tappe dell’anno, i gadget e la storia dell’Alfa, dalla 24 HP del 1910 a oggi. Il resto lo facciamo in strada: la prima tappa è il raduno di fondazione.",
  cariche: [["Presidente", "Dama"], ["Presidente onorario", "Cecco"], ["Vicepresidente", "Ciminiera"], ["Tesoriere", ""], ["Segretario", ""]],
  titolare: "",
  contatto: "",
};

export const MESI = ["", "gennaio", "febbraio", "marzo", "aprile", "maggio", "giugno", "luglio", "agosto", "settembre", "ottobre", "novembre", "dicembre"];
