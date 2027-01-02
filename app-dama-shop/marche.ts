/* I tre negozi di Dama Group che usano questo motore. Qui ci sono solo testi, colori e catalogo di partenza:
   prezzi e formati sono proposte, dal pannello di gestione si cambia tutto. Prezzi in centesimi. */
export type Prodotto = { k: string; slug: string; nome: string; cat: string; prezzo: number; peso: string; riga: string; testo: string; profumo?: string; uso?: string; occasione?: string; dentro?: string; sembraCibo?: boolean; mossa: string; tag: string[]; tono: string; tipo: "cosmetico" | "borsa" | "casa" | "regalo" | "oggetto" | "buono" };
export type Marca = {
  k: string; nome: string; prefisso: string; slogan: string; sotto: string; descr: string; tinta: string; voce: string;
  categorie: { k: string; nome: string; riga: string; tono: string }[]; prodotti: Prodotto[];
  quiz: { titolo: string; riga: string; domande: { t: string; r: [string, string][] }[] };
  ripiano: string; passi?: { titolo: string; mosse: [string, string][] };
  storia: { titolo: string; testo: string[] }; crea?: { titolo: string; riga: string; prezzo: number; colori: [string, string, string][]; profumi: [string, string][]; sopra: [string, string][] };
  cofanetto?: { titolo: string; riga: string; cat: string; pezzi: number; sconto: number }; pedine: { nome: string; soglia: number; valore: number };
  presto: string; faq: [string, string][];
  /** la musica della marca: il file in public/js, al posto del rock di Dama Group */ musica?: string;
};
const p = (k: string, nome: string, cat: string, prezzo: number, peso: string, tono: string, tipo: Prodotto["tipo"], tag: string, riga: string, testo: string, mossa: string, x: Partial<Prodotto> = {}): Prodotto =>
  ({ k, slug: nome.toLowerCase().replace(/[^a-z0-9]+/g, "-"), nome, cat, prezzo, peso, tono, tipo, tag: tag.split(" "), riga, testo, mossa, ...x });

const VASCA = "Riempi la vasca di acqua calda, tuffala e goditi lo spettacolo.", CAPELLI = "Passalo sui capelli bagnati, massaggia e sciacqua bene.";
export const damessence: Marca = {
  k: "damessence", nome: "Damessence", prefisso: "DM", tinta: "#ff1fa5", voce: "Mr Dama",
  slogan: "Fai la tua mossa. Fai schiuma.", sotto: "Bombe da bagno, saponi e profumi con il cilindro storto.",
  descr: "Damessence: bombe da bagno, saponi, shampoo solidi, profumi e candele in stile pop cartoon. Un marchio di Dama Group con Mr Dama.",
  ripiano: "Scegli la casella",
  categorie: [
    { k: "bombe", nome: "Bombe da bagno", riga: "Si tuffano, frizzano, colorano.", tono: "fucsia" },
    { k: "saponi", nome: "Saponi", riga: "A fette, mai uguali.", tono: "blu" },
    { k: "capelli", nome: "Shampoo solidi", riga: "Un disco in tasca, zero flaconi.", tono: "ciano" },
    { k: "corpo", nome: "Doccia e corpo", riga: "Per chi ha fretta e per chi no.", tono: "giallo" },
    { k: "profumi", nome: "Profumi", riga: "Il cilindro di Mr Dama, in bottiglia.", tono: "blu" },
    { k: "casa", nome: "Candele", riga: "Per giocare a luce bassa.", tono: "fucsia" },
    { k: "regali", nome: "Regali", riga: "Già con il fiocco.", tono: "ciano" },
  ],
  prodotti: [
    p("p01", "Scacco Matto", "bombe", 750, "180 g", "fucsia", "cosmetico", "vasca festa dolce regalo", "Vortici fucsia e blu per conquistare la vasca.", "Una spirale di colori che si scioglie nell’acqua calda e la riempie di fucsia e di blu. Sopra c’è una piccola corona. Per chi la sera vuole comandare, ma dal bagno.", "Chi arriva in fondo alla vasca fa dama.", { profumo: "Zucchero filato, vaniglia e frutti di bosco", uso: VASCA }),
    p("p02", "Notte in Dama", "bombe", 750, "180 g", "blu", "cosmetico", "vasca calma dolce io", "Un cielo stellato, dentro la vasca.", "Blu profondo, viola e stelline argento: l’acqua diventa una notte d’estate. Dopo una giornata lunga si spegne la luce e si accendono le stelle.", "Di notte si vedono meglio le mosse giuste. Soprattutto a mollo.", { profumo: "Lavanda, mirtillo e un soffio di vaniglia", uso: VASCA }),
    p("p03", "Fragola Ribelle", "bombe", 690, "180 g", "rosa", "cosmetico", "vasca festa dolce regalo", "Rosa acceso, con il ciuffo bianco.", "Rosa fragola con un ricciolo bianco in cima. Frizza, colora l’acqua e profuma tutta la stanza. È una bomba da bagno: non si mangia, nemmeno se insisti.", "Le ribelli si tuffano per prime.", { profumo: "Fragoline e crema", uso: VASCA, sembraCibo: true }),
    p("p04", "Limone Sprint", "bombe", 690, "180 g", "giallo", "cosmetico", "vasca carica fresco io", "Metà sole, metà mare.", "Una metà gialla come il sole e una azzurra come l’estate, con un profumo di agrumi che sveglia. Per chi la mattina fa troppa fatica a partire.", "La prima mossa si fa da svegli. Questa aiuta.", { profumo: "Limone, lime e pompelmo rosa", uso: VASCA, sembraCibo: true }),
    p("p05", "Fetta di Cielo", "saponi", 790, "100 g", "ciano", "cosmetico", "lavandino doccia calma fresco regalo", "Una nuvola azzurra da tenere in mano.", "Sapone marmorizzato, celeste e bianco. Ogni fetta viene diversa dall’altra, come le nuvole. Sta bene anche solo appoggiato sul lavandino.", "Leggero come una nuvola, ma guarda dove metti il piede.", { profumo: "Cotone pulito, mughetto e aria fresca", uso: "Strofinalo tra le mani bagnate, poi sciacqua." }),
    p("p06", "Dolce Mossa", "saponi", 790, "100 g", "fucsia", "cosmetico", "lavandino doccia festa dolce regalo", "Fucsia a strati, profumo di bosco.", "Strati fucsia e rosa, schiuma morbida e un profumo allegro che resta in bagno. Un regalo facile per chi ama il colore.", "Con la dolcezza si mangiano più pedine che con la fretta.", { profumo: "Lampone, ribes nero e zucchero a velo", uso: "Passalo sulla pelle bagnata, fai schiuma e sciacqua.", sembraCibo: true }),
    p("p07", "Menta Regina", "saponi", 790, "100 g", "verde", "cosmetico", "lavandino doccia carica fresco io", "Verde, fresca e al comando.", "Sapone verde menta con le foglie in superficie. Profuma di fresco e mette ordine nelle idee, almeno fino al caffè.", "Se la regina si muove, gli altri si spostano.", { profumo: "Menta piperita ed eucalipto", uso: "Per le mani o sotto la doccia, sulla pelle bagnata." }),
    p("p08", "Testa Calda", "capelli", 1190, "75 g", "fucsia", "cosmetico", "doccia carica dolce io", "Lo shampoo solido con la spirale.", "Un disco compatto che fa schiuma direttamente sui capelli. Niente flacone da portare in giro: sta in palestra, in valigia e in tasca.", "Prima una bella schiumata, poi si ragiona.", { profumo: "Ciliegia, melograno e mandorla", uso: CAPELLI }),
    p("p09", "Onda Blu", "capelli", 1190, "75 g", "blu", "cosmetico", "doccia calma fresco io", "Il mare in un disco.", "Shampoo solido blu oceano con cristalli di sale in superficie. Fa schiuma in fretta e profuma di spiaggia anche a gennaio.", "Cavalca l’onda, ma tieni d’occhio l’ultima casella.", { profumo: "Brezza marina, salvia e legno bagnato", uso: CAPELLI }),
    p("p10", "Doccia Gelata", "corpo", 990, "250 ml", "blu", "cosmetico", "doccia carica fresco io", "Blu elettrico contro la sveglia.", "Un gel doccia blu che diventa subito schiuma e profuma di menta e agrumi. Per chi prima di mezzogiorno non parla.", "Un brivido, e la scacchiera è tua.", { profumo: "Menta, agrumi e salvia", uso: "Una noce sulla spugna basta per tutto il corpo. Poi sciacqua." }),
    p("p11", "Burro Reale", "corpo", 1690, "200 ml", "rosa", "cosmetico", "doccia vasca calma dolce regalo", "Una nuvola rosa per dopo il bagno.", "Burro per il corpo dalla consistenza montata, rosa e soffice. Si stende in un attimo e lascia la pelle profumata.", "Chi si tratta da re gioca meglio.", { profumo: "Rosa, vaniglia e mandorla", uso: "Stendine un velo sulla pelle asciutta dopo il bagno." }),
    p("p12", "Sale in Zucca", "corpo", 1290, "300 g", "ciano", "cosmetico", "vasca calma elegante regalo", "Strati rosa e blu da versare nell’acqua.", "Sali da bagno a strati in un barattolo di vetro con il cucchiaino di legno. Colorano l’acqua e fanno bella figura sul bordo della vasca.", "Un po’ di sale in zucca, prima di ogni mossa.", { profumo: "Iris, frutti di bosco e sale marino", uso: "Versa due cucchiai nella vasca piena e mescola con la mano." }),
    p("p13", "Cilindro", "profumi", 3900, "50 ml", "fucsia", "cosmetico", "stanza festa dolce regalo", "Il cappello di Mr Dama, in bottiglia.", "Profumo frizzante e sfacciato in una bottiglia fucsia a forma di cilindro. Per chi entra in una stanza e si fa notare prima di parlare.", "Il cappello si toglie solo dopo aver vinto.", { profumo: "Ribes rosso, peonia e muschio bianco", uso: "Due spruzzi su collo e polsi." }),
    p("p14", "Casella 64", "profumi", 4500, "50 ml", "blu", "cosmetico", "stanza calma elegante regalo", "L’ultima casella, quella che vince.", "Le caselle della scacchiera sono sessantaquattro: questo profumo è per l’ultima. Bottiglia blu sfaccettata, tappo a corona, carattere deciso.", "Arrivato in fondo? Allora hai fatto dama.", { profumo: "Ginepro, ambra e legni chiari", uso: "Due spruzzi su collo e polsi." }),
    p("p15", "Lume di Dama", "casa", 1990, "180 g", "blu", "casa", "stanza calma elegante regalo", "Una partita a lume di candela.", "Candela in vaso blu con la fascia a scacchi. Da accendere per una cena, un film o una partita a dama con chi vuoi tu.", "Le mosse migliori si pensano a luce bassa.", { profumo: "Arancia, cannella e vaniglia", uso: "Accendila su un piano che resiste al calore, lontano da tende, bambini e animali. Mai senza qualcuno in stanza." }),
    p("p16", "Prima Mossa", "regali", 2590, "4 bombe da 180 g", "fucsia", "regalo", "vasca festa dolce regalo", "Quattro bombe, un fiocco blu.", "Scatola fucsia con Scacco Matto, Notte in Dama, Fragola Ribelle e Limone Sprint. Il regalo per chi entra nel gioco.", "Si comincia sempre dalla prima mossa. Meglio se con un fiocco.", { profumo: "Assortiti: dolce, notte, fragola e agrumi", uso: "Una per sera, nella vasca piena di acqua calda." }),
  ],
  quiz: { titolo: "Che mossa fai stasera?", riga: "Quattro risposte e Mr Dama sceglie per te.", domande: [
    { t: "Dove si gioca?", r: [["Nella vasca", "vasca"], ["Sotto la doccia", "doccia"], ["Al lavandino", "lavandino"], ["In tutta la stanza", "stanza"]] },
    { t: "Di che umore sei?", r: [["Da svegliare", "carica"], ["Da calmare", "calma"], ["Da festeggiare", "festa"]] },
    { t: "Che profumo cerchi?", r: [["Dolce", "dolce"], ["Fresco", "fresco"], ["Elegante", "elegante"]] },
    { t: "Per chi è?", r: [["Per me", "io"], ["È un regalo", "regalo"]] } ] },
  passi: { titolo: "Tre mosse e sei a mollo", mosse: [["Apri", "Riempi la vasca di acqua calda e scegli la tua bomba."], ["Muovi", "Tuffala: frizza, gira e cambia colore all’acqua."], ["Mangia tutte le pedine", "Entra e resta lì finché l’acqua è calda. Hai vinto tu."]] },
  storia: { titolo: "Chi è Mr Dama", testo: ["Porta un cilindro troppo grande, un frac fucsia a righe blu e un bastone che non gli serve. Ha un ciuffo bianco e la faccia di chi ha già visto la tua prossima mossa.", "Pensa come un giocatore di dama: una casella alla volta, sempre avanti, e quando arriva in fondo si prende la corona. Damessence è il suo negozio: ogni prodotto è una mossa, ogni bagno una partita."] },
  crea: { titolo: "Crea la tua bomba", riga: "Due colori, un profumo, un tocco in cima. E ci scrivi un nome.", prezzo: 890,
    colori: [["Fucsia", "#ff1fa5", "fucsia"], ["Blu", "#1746ff", "blu"], ["Ciano", "#3fdcff", "ciano"], ["Giallo", "#ffe11a", "giallo"], ["Verde menta", "#4fe0a0", "verde"], ["Viola", "#8a2be2", "viola"], ["Bianco", "#ffffff", "bianco"], ["Arancio", "#ff8a1f", "arancio"]],
    profumi: [["zucchero", "Zucchero filato"], ["fragola", "Fragoline"], ["limone", "Limone e lime"], ["menta", "Menta"], ["lavanda", "Lavanda"], ["vaniglia", "Vaniglia"], ["cocco", "Cocco"], ["arancia", "Arancia e cannella"]],
    sopra: [["corona", "Una corona"], ["stelle", "Stelline"], ["cuore", "Un cuore"], ["petali", "Petali"], ["niente", "Niente"]] },
  cofanetto: { titolo: "Componi il cofanetto", riga: "Quattro bombe scelte da te, un biglietto scritto da te.", cat: "bombe", pezzi: 4, sconto: 10 },
  pedine: { nome: "pedine", soglia: 64, valore: 500 },
  presto: "Il negozio apre tra poco. Lascia la tua email: ti avvisiamo una volta sola, all’apertura.",
  faq: [
    ["Quando arriva il mio ordine?", "I tempi e i costi di spedizione sono scritti nel carrello, prima di pagare. Quando il pacco parte trovi il codice per seguirlo nella pagina del tuo ordine."],
    ["Posso restituire un prodotto?", "Sì: hai 14 giorni da quando lo ricevi. Per igiene non si possono restituire i cosmetici sigillati che hai aperto. Il pulsante per il recesso è nella pagina del tuo ordine."],
    ["Dove leggo gli ingredienti?", "Nella pagina di ogni prodotto e sulla confezione. Un cosmetico va in vendita qui solo quando l’elenco degli ingredienti è completo."],
    ["Come funzionano le pedine?", "Ogni euro speso vale una pedina. Con 64 pedine fai dama e hai 5 euro da usare quando vuoi, anche sommando più ordini."],
  ],
};

export const ilovebags: Marca = {
  k: "ilovebags", nome: "I love Bags", prefisso: "LB", tinta: "#ffa8f0", voce: "I love Bags", musica: "musica-moda",
  slogan: "Una borsa per ogni mossa.", sotto: "Borse pop, ognuna con il suo carattere. Trova la tua.",
  descr: "I love Bags: borse, zaini e portafogli pop di Dama Group. Colori accesi, cuori in vista e una borsa per ogni occasione.",
  ripiano: "Dall’armadio",
  categorie: [
    { k: "mano", nome: "Borse a mano", riga: "Da tenere e da mostrare.", tono: "rosso" },
    { k: "spalla", nome: "Spalla e tracolla", riga: "Mani libere, testa alta.", tono: "turchese" },
    { k: "zaini", nome: "Zaini e marsupi", riga: "Per chi non sta fermo.", tono: "giallo" },
    { k: "viaggio", nome: "Viaggio", riga: "Due cambi e via.", tono: "blu" },
    { k: "piccola", nome: "Portafogli", riga: "Piccoli, ma si vedono.", tono: "rosa" },
  ],
  prodotti: [
    p("b01", "Cuore Matto", "mano", 8900, "", "rosa", "borsa", "sera mano acceso poco", "Rosa acceso, con il cuore in prima fila.", "Borsa rigida con una grande chiusura a cuore e la catena color oro. Basta lei per cambiare faccia a un completo nero.", "Prima scatta il cuore, poi parte il sorriso.", { occasione: "Primo appuntamento, aperitivo, festa", dentro: "Telefono, rossetto, chiavi e specchietto" }),
    p("b02", "Sole", "spalla", 3900, "", "giallo", "borsa", "giorno spalla acceso tanto", "Grande, gialla e di buonumore.", "Una borsa ampia di tela gialla con un cuore rosa stampato davanti. Con jeans e maglietta bianca è già estate.", "Portala a spalla e cammina verso il fine settimana.", { occasione: "Mercato, parco, spiaggia", dentro: "Libro, occhiali, borraccia e un maglione" }),
    p("b03", "Turchese", "spalla", 4900, "", "turchese", "borsa", "giorno libere acceso poco", "Piccola, vivace, a mani libere.", "Tracolla turchese con le cuciture bianche in vista e la cinghia rosa. Due colori che litigano benissimo.", "Regola la cinghia e la città è tua.", { occasione: "Passeggiate in centro, pomeriggi fuori", dentro: "Telefono, tessere, burrocacao e fazzoletti" }),
    p("b04", "Scacchiera", "zaini", 6900, "", "rosso", "borsa", "giorno libere acceso tanto", "Lo zaino che fa la prima mossa.", "Quadri rossi e rosa e due tasche davanti. Tiene in ordine la giornata e si vede da lontano.", "Una tasca per le cose serie, una per il resto.", { occasione: "Scuola, lavoro, gite", dentro: "Tablet, quaderno, astuccio e merenda" }),
    p("b05", "Gran Sera", "mano", 5500, "", "viola", "borsa", "sera mano acceso poco", "Viola, con le stelle addosso.", "Pochette con borchie a stella color argento. Accende anche il vestito più semplice.", "Tienila in mano: le stelle si devono vedere.", { occasione: "Feste, cene, concerti", dentro: "Telefono, trucco, chiavi e una carta" }),
    p("b06", "Sellina", "spalla", 7900, "", "caramello", "borsa", "giorno spalla neutro medio", "Caramello, frange e un laccio rosa.", "Secchiello color caramello con le frange che ballano mentre cammini. Il laccio rosa la chiude e la firma.", "Stringi il laccio e segui il ritmo.", { occasione: "Aperitivi, concerti, sabati", dentro: "Portafoglio, chiavi, occhiali e caramelle" }),
    p("b07", "Fuga", "viaggio", 8900, "", "blu", "borsa", "viaggio mano acceso tanto", "Blu elettrico, manici arancioni, si parte.", "Un borsone capiente per due giorni fuori o per la palestra. Lo riconosci subito in mezzo agli altri bagagli.", "La valigia si fa in cinque minuti. La scusa, in due.", { occasione: "Fine settimana, palestra, treno", dentro: "Due cambi, scarpe e beauty" }),
    p("b08", "Mezzanotte", "spalla", 9900, "", "nero", "borsa", "sera spalla neutro medio", "Classica, con un cuoricino che spiazza.", "Nera, trapuntata, con la catena color argento e un cuoricino rosa appeso. Va in ufficio, e la sera non torna a casa a cambiarsi.", "Il nero sta bene con tutto. Il cuoricino, di più.", { occasione: "Ufficio, teatro, dopocena", dentro: "Taccuino, telefono, portafoglio e profumo" }),
    p("b09", "Marsupiale", "zaini", 3500, "", "verde", "borsa", "viaggio libere acceso poco", "Verde menta, comodo, a portata di mano.", "Marsupio con cerniera bianca e fibbia rosa. In vita o di traverso sul petto, e le mani restano libere.", "Un clic e si va.", { occasione: "Bici, concerti, viaggi", dentro: "Telefono, chiavi, cuffie e tessere" }),
    p("b10", "Spicciola", "piccola", 2900, "", "rosso", "borsa", "giorno mano acceso poco", "Rosso, piccolo, con il cuore in vista.", "Portafoglio compatto con cerniera e un cuore bianco. Entra in tutte le altre borse, e infatti ci va.", "Chiudi la cerniera: il resto non scappa.", { occasione: "Tutti i giorni", dentro: "Carte, monete, banconote e scontrini portafortuna" }),
  ],
  quiz: { titolo: "Che borsa sei?", riga: "Quattro risposte e troviamo la tua.", domande: [
    { t: "Quando la porti?", r: [["Tutti i giorni", "giorno"], ["La sera", "sera"], ["In viaggio", "viaggio"]] },
    { t: "Come la tieni?", r: [["In mano", "mano"], ["Sulla spalla", "spalla"], ["Mani libere", "libere"]] },
    { t: "Di che colore?", r: [["Acceso", "acceso"], ["Che sta con tutto", "neutro"]] },
    { t: "Quanto ci metti dentro?", r: [["Il minimo", "poco"], ["Il giusto", "medio"], ["Tutta la casa", "tanto"]] } ] },
  storia: { titolo: "Perché le amiamo", testo: ["Una borsa la vedi prima della faccia di chi la porta. Racconta dove vai, quanto ci metti e se hai voglia di farti notare.", "Per questo qui ogni modello ha un nome, un carattere e un posto dove dà il meglio. I love Bags è un marchio di Dama Group: stessa testa, stesso gusto per il colore."] },
  cofanetto: undefined, pedine: { nome: "cuori", soglia: 100, valore: 1000 },
  presto: "La vetrina è pronta, le borse arrivano. Lascia la tua email: ti avvisiamo una volta sola, all’apertura.",
  faq: [
    ["Quanto è grande questa borsa?", "Le misure sono nella pagina di ogni modello, con quello che ci sta dentro. Un modello va in vendita solo quando misure e materiale sono scritti."],
    ["Posso restituirla?", "Sì, hai 14 giorni da quando la ricevi. Basta che sia come nuova e con il cartellino. Il pulsante per il recesso è nella pagina del tuo ordine."],
    ["Come la seguo mentre viaggia?", "Nella pagina del tuo ordine compare il codice della spedizione appena il pacco parte."],
    ["A che cosa servono i cuori?", "Ogni euro speso vale un cuore. Con 100 cuori hai 10 euro di sconto da usare quando vuoi."],
  ],
};

export const shop: Marca = {
  k: "shop", nome: "Dama Shop", prefisso: "DS", tinta: "#6a1fe0", voce: "Dama Shop",
  slogan: "Tutto il mondo Dama, in un carrello.", sotto: "Damessence, I love Bags e gli oggetti di Mr Dama.",
  descr: "Dama Shop: il negozio di Dama Group con i prodotti di Damessence, I love Bags e gli oggetti di Mr Dama.",
  ripiano: "Gli oggetti di Mr Dama",
  categorie: [{ k: "gioco", nome: "Da giocare", riga: "La dama, quella vera.", tono: "arancio" }, { k: "vestire", nome: "Da mettere", riga: "Mr Dama addosso.", tono: "blu" }, { k: "tutti", nome: "Di tutti i giorni", riga: "Sulla scrivania e in borsa.", tono: "giallo" }],
  prodotti: [
    p("d01", "La Damiera", "gioco", 3490, "", "fucsia", "oggetto", "gioco casa regalo", "La dama italiana, in fucsia e blu.", "Scacchiera e ventiquattro pedine nei colori di Mr Dama. Le regole stanno su un foglio, le scuse per le partite perse no.", "La prima mossa tocca sempre al bianco. Poi si vede."),
    p("d02", "Fai la tua mossa", "vestire", 2490, "", "bianco", "oggetto", "vestire giorno", "La maglietta che parla per te.", "Maglietta con Mr Dama e la frase di casa sul davanti. Dice tutto quello che serve, così tu puoi stare zitto.", "Una maglietta non fa vincere. Ma si vede."),
    p("d03", "Tazza di Mr Dama", "tutti", 1390, "", "blu", "oggetto", "casa giorno regalo", "Il caffè con il cilindro.", "Tazza blu con Mr Dama che ti guarda storto finché non sei sveglio.", "Prima il caffè, poi la scacchiera."),
    p("d04", "Cappellino Dama Group", "vestire", 1990, "", "arancio", "oggetto", "vestire giorno", "Arancione, con lo stemma davanti.", "Cappellino con lo stemma di Dama Group. Il cilindro lo lasciamo a Mr Dama.", "Ognuno porta il cappello che si merita."),
    p("d05", "Dieci adesivi", "tutti", 690, "10 adesivi", "giallo", "oggetto", "casa giorno regalo", "Mr Dama e i suoi amici, ovunque.", "Dieci adesivi grandi con Mr Dama e i marchi del gruppo. Per computer, casco e quaderni.", "Dove si attacca, resta."),
    p("d06", "Borraccia a scacchi", "tutti", 1890, "500 ml", "rosa", "oggetto", "viaggio giorno", "Mezzo litro di buone mosse.", "Borraccia a scacchi fucsia e blu, da mettere nello zaino. Meglio se lo zaino è Scacchiera.", "Bevi. Poi muovi."),
  ],
  quiz: { titolo: "Trova il regalo giusto", riga: "Tre risposte e scegliamo noi.", domande: [
    { t: "Per chi è?", r: [["Per chi gioca", "gioco"], ["Per chi si veste di colore", "vestire"], ["Per la casa", "casa"]] },
    { t: "Quando si usa?", r: [["Tutti i giorni", "giorno"], ["In viaggio", "viaggio"], ["Alle feste", "regalo"]] } ] },
  storia: { titolo: "Un gruppo, tante mosse", testo: ["Dama Group mette insieme app, negozi e servizi nati dalla stessa testa. Dama Shop è il posto dove trovi quello che si può toccare.", "Quando compri qui aiuti tutti i marchi del gruppo, e le pedine che guadagni restano tue."] },
  pedine: { nome: "pedine", soglia: 64, valore: 500 },
  presto: "Il negozio apre tra poco. Lascia la tua email: ti avvisiamo una volta sola, all’apertura.",
  faq: [
    ["Compro qui o nei negozi dei marchi?", "I prodotti di Damessence e I love Bags si aprono nel loro negozio, con il loro carrello. Gli oggetti di Mr Dama si comprano qui."],
    ["Posso restituire un prodotto?", "Sì, hai 14 giorni da quando lo ricevi. Il pulsante per il recesso è nella pagina del tuo ordine."],
    ["Come seguo il pacco?", "Nella pagina del tuo ordine compare il codice della spedizione appena il pacco parte."],
  ],
};
export const MARCHE: Record<string, Marca> = { damessence, ilovebags, shop };
