// Contenuti della sezione Storia, dalla "Guida dell'alfista" del club, ricontrollati il 19/12/2026 su:
// museoalfaromeo.com, media.stellantis.com, stellantisheritage.com, alfaromeo.co.nz (marchio), ferrari.com (Cavallino 1932).
// Le leggende sono indicate come tali.

// 48 tornanti, come quelli numerati tra Prato allo Stelvio e il passo: si parte dal 48 e si sale verso l'1.
// [anno, titolo, testo, foto?]
export const ERE = [
  { nome: "Le origini", anni: "1910–1925", cielo: ["#2a2148", "#7b4a5f"], t: [
    [1910, "Nasce l’A.L.F.A.", "Il 24 giugno, al Portello di Milano, nasce l’Anonima Lombarda Fabbrica Automobili. La prima auto è la 24 HP di Giuseppe Merosi."],
    [1911, "Subito in gara", "Un anno dopo la nascita, le 24 HP sono già al via della Targa Florio, in Sicilia."],
    [1915, "Arriva Nicola Romeo", "L’ingegnere napoletano prende il controllo dell’azienda. Durante la guerra la fabbrica produce munizioni, motori e compressori."],
    [1920, "Il nome Alfa Romeo", "La prima auto a portarlo è la Torpedo 20-30 HP."],
    [1923, "Il Quadrifoglio", "Ugo Sivocci mette un quadrifoglio verde sulla sua RL e vince la Targa Florio. Pochi mesi dopo muore a Monza, provando la P1."],
    [1925, "Campioni del mondo", "La P2 di Vittorio Jano vince il primo Campionato del mondo. Sul marchio arriva la corona d’alloro."],
  ] },
  { nome: "L’età dell’oro delle corse", anni: "1928–1938", cielo: ["#20304f", "#3f6a86"], t: [
    [1928, "La prima Mille Miglia", "Campari e Ramponi vincono con la 6C 1500. È la prima di undici vittorie: nessuna marca ne ha di più."],
    [1929, "La Scuderia Ferrari", "A Modena Enzo Ferrari fonda la sua Scuderia. Corre con le Alfa Romeo."],
    [1930, "Nuvolari a fari spenti", "Alla Mille Miglia Tazio Nuvolari raggiunge Achille Varzi nella notte e lo supera. A fari spenti, dice la leggenda."],
    [1931, "Quattro Le Mans di fila", "La 8C 2300 vince la 24 Ore. Si ripete nel 1932, nel 1933 e nel 1934."],
    [1932, "Il Cavallino su un’Alfa", "Il 9 luglio, alla 24 Ore di Spa, il Cavallino rampante compare per la prima volta su un’auto: è un’Alfa 8C 2300 della Scuderia Ferrari."],
    [1933, "L’Alfa passa allo Stato", "Dopo la crisi del 1929 entra nell’IRI. A guidare la fabbrica arriva Ugo Gobbato."],
    [1935, "La vittoria impossibile", "Il 28 luglio, al Nürburgring, Nuvolari batte Mercedes e Auto Union con una P3 ormai superata."],
    [1938, "L’Alfetta 158", "Le corse tornano in casa con l’Alfa Corse. Debutta la 158 di Gioachino Colombo: tutti la chiameranno Alfetta."],
  ] },
  { nome: "Dalla Formula 1 alla Giulietta", anni: "1947–1954", cielo: ["#1d3d5c", "#4f7f99"], t: [
    [1947, "L’undicesima Mille Miglia", "Nella prima edizione del dopoguerra Clemente Biondetti vince con la 8C 2900 B."],
    [1950, "Farina, primo campione di F1", "Il 13 maggio a Silverstone si corre il primo Gran Premio del Mondiale. Vince Nino Farina su Alfetta, e a fine anno il titolo è suo."],
    [1950, "La 1900", "«La vettura di famiglia che vince le corse»: scocca portante e catena di montaggio, due novità per l’Alfa."],
    [1951, "Fangio campione", "Juan Manuel Fangio vince il Mondiale con la 159. Poi l’Alfa lascia la Formula 1: dieci Gran Premi vinti in due stagioni."],
    [1954, "Giulietta Sprint", "La coupé di Bertone, con il bialbero 1.3 in alluminio, diventa il sogno degli italiani.", ["coupe-anni50", "Una coupé speciale degli anni Cinquanta con la fascia tricolore"]],
  ] },
  { nome: "Gli anni d’oro su strada", anni: "1962–1970", cielo: ["#24486a", "#6a7f8f"], t: [
    [1962, "Giulia", "La berlina «disegnata dal vento», con la coda tronca e il bialbero 1.6. Apre anche la pista di prova di Balocco.", ["giulia", "La coda di una Giulia berlina"]],
    [1963, "Arese e Autodelta", "Apre lo stabilimento di Arese. Il 5 marzo, vicino a Udine, Carlo Chiti e i fratelli Chizzola fondano l’Autodelta."],
    [1965, "GTA, A come alleggerita", "Giulia Sprint GTA: carrozzeria in alluminio e vittorie a ripetizione nel Turismo.", ["gtv", "Una GTV serie 105 in assetto corsa"]],
    [1966, "Duetto", "La Spider di Pininfarina ha la coda «a osso di seppia». Un anno dopo la guida Dustin Hoffman nel film «Il laureato».", ["spider-1966", "Spider prima serie, con i fari carenati"]],
    [1967, "33 Stradale", "Il prototipo da corsa prende la targa: 18 esemplari, linea di Franco Scaglione. Per molti è l’auto più bella di sempre."],
    [1970, "Montreal", "Coupé Bertone con un V8 2.6 che viene dalle corse. Era nata come prototipo per l’Expo di Montréal del 1967."],
  ] },
  { nome: "Boxer, transaxle e V6", anni: "1972–1985", cielo: ["#2c3f5e", "#96695a"], t: [
    [1972, "Alfasud e Alfetta", "Da Pomigliano esce l’Alfasud, con il motore boxer. L’Alfetta porta il cambio al posteriore. Dal marchio sparisce la scritta Milano."],
    [1975, "Mondiale Marche", "La 33 TT 12 vince il Campionato del mondo Marche."],
    [1976, "Il Museo di Arese", "Il 18 dicembre apre il Museo Storico, con le auto che hanno fatto la marca."],
    [1977, "Il quinto titolo mondiale", "Lo firma la 33 SC 12, dopo quelli del 1925, 1950, 1951 e 1975."],
    [1978, "Lauda con il motore Alfa", "Niki Lauda vince due Gran Premi con la Brabham spinta dal motore Alfa Romeo."],
    [1979, "Il V6 Busso", "Il sei cilindri di Giuseppe Busso debutta sull’Alfa 6. Lo stesso anno l’Alfa torna in Formula 1 con una squadra sua."],
    [1985, "Alfa 75", "Per i 75 anni della marca arriva la berlina transaxle. Nel 1987 porta su strada il Twin Spark, due candele per cilindro."],
  ] },
  { nome: "L’era Fiat", anni: "1986–2010", cielo: ["#3a2350", "#b0524a"], t: [
    [1986, "Nel gruppo Fiat", "L’Alfa Romeo lascia l’IRI e passa alla Fiat."],
    [1989, "Il Mostro", "La SZ divide tutti: linea estrema, costruita da Zagato, con il V6 3.0 sotto il cofano."],
    [1993, "L’impresa nel DTM", "Alla prima stagione Nicola Larini vince il campionato tedesco con la 155 V6 TI."],
    [1997, "156", "Linea di Walter de Silva, maniglie posteriori nascoste. È Auto dell’Anno 1998 e la prima al mondo con il diesel common rail."],
    [2000, "147", "Auto dell’Anno 2001. La GTA avrà il 3.2 V6 Busso.", ["alfa-147", "Una 147 tre porte in un centro storico"]],
    [2002, "Campioni d’Europa", "La 156 GTA vince il campionato europeo Turismo con Fabrizio Giovanardi. Nel 2003 tocca a Gabriele Tarquini."],
    [2007, "8C Competizione", "Cinquecento coupé con il V8 4.7. L’anno dopo, altre cinquecento Spider.", ["8c-spider", "La 8C Spider del 2008"]],
    [2010, "Cento anni", "Per il centenario torna un nome amato: Giulietta."],
  ] },
  { nome: "Verso la cima", anni: "2013–2026", cielo: ["#17163a", "#4a2a5e"], t: [
    [2013, "4C", "Due posti, motore centrale e scocca in fibra di carbonio."],
    [2015, "Rinasce la Giulia", "Il 24 giugno riapre il Museo e debutta la Giulia, di nuovo a trazione posteriore. Arriva anche il marchio di oggi."],
    [2016, "Stelvio", "Il primo SUV Alfa prende il nome da questo passo. La Giulia Quadrifoglio gira al Nürburgring in 7’32”."],
    [2020, "Torna la GTA", "Per i 110 anni la Giulia ritrova la sigla più famosa: 500 esemplari tra GTA e GTAm."],
    [2022, "Tonale", "È la prima Alfa ibrida plug-in. Un anno prima era nato il gruppo Stellantis."],
    [2023, "La nuova 33 Stradale", "Trentatré esemplari su ordinazione, tutti venduti prima della presentazione."],
    [2024, "Junior", "Presentata come Milano, cambia nome dopo pochi giorni. È la prima Alfa anche tutta elettrica."],
    [2026, "Il Museo compie 50 anni", "Il 18 dicembre il Museo di Arese festeggia mezzo secolo. Da qui la strada continua con noi."],
  ] },
];

// [anno, nome, testo, da sapere?]
export const MODELLI = [
  [1910, "24 HP", "La prima, di Merosi. Quattro cilindri, 4,1 litri."],
  [1922, "RL", "La versione TF vince la Targa Florio 1923 con Sivocci: è la prima con il Quadrifoglio."],
  [1929, "6C 1750", "Sei cilindri bialbero di Jano, spesso con compressore. Regina della Mille Miglia, carrozzata da Zagato e Touring.", 1],
  [1931, "8C 2300", "Otto cilindri in linea con compressore: quattro vittorie di fila a Le Mans.", 1],
  [1935, "8C 2900", "Derivata dalle corse, tra le anteguerra più preziose al mondo. Vince la Mille Miglia dal 1936 al 1938 e nel 1947."],
  [1950, "1900", "La prima Alfa con scocca portante e catena di montaggio.", 1],
  [1954, "Giulietta Sprint", "Coupé Bertone, linea di Scaglione, bialbero 1.3 in alluminio. Nel 1955 arrivano la berlina e la Spider di Pininfarina.", 1],
  [1962, "Giulia", "Berlina con coda tronca e bialbero 1.6. Veloce come una sportiva, con quattro porte.", 1],
  [1963, "Giulia Sprint GT", "Coupé Bertone disegnata dal giovane Giugiaro. Le prime hanno lo «scalino» sul cofano."],
  [1965, "Giulia Sprint GTA", "Alleggerita, con carrozzeria in alluminio: la versione da corsa della GT.", 1],
  [1966, "Spider «Duetto»", "Pininfarina, coda «a osso di seppia». Quattro serie, fino al 1993.", 1],
  [1967, "33 Stradale", "Il prototipo 33 con la targa: 18 esemplari.", 1],
  [1970, "Montreal", "Coupé Bertone, linea di Gandini, V8 2.6 derivato dalla 33."],
  [1971, "Alfasud", "Progetto di Rudolf Hruska, linea di Giugiaro, boxer e trazione anteriore. La costruiscono a Pomigliano d’Arco.", 1],
  [1972, "Alfetta", "Berlina transaxle con ponte De Dion. Il nome ricorda la 158 da Formula 1.", 1],
  [1974, "Alfetta GT e GTV", "Coupé di Giugiaro. La GTV6 2.5 del 1980 monta il V6 Busso."],
  [1977, "Giulietta", "Berlina a cuneo su meccanica Alfetta."],
  [1979, "Alfa 6", "L’ammiraglia che porta al debutto il V6 Busso."],
  [1983, "33", "Erede dell’Alfasud, con boxer e versioni a quattro ruote motrici."],
  [1983, "Arna", "Nata con la Nissan: motore Alfa, carrozzeria giapponese. Allora un insuccesso, oggi quasi un oggetto di culto."],
  [1985, "75", "L’ultima berlina a trazione posteriore prima della Giulia del 2015. Nel 1987 debutta il Twin Spark.", 1],
  [1987, "164", "Ammiraglia firmata Pininfarina.", 1],
  [1989, "SZ «il Mostro»", "Coupé estrema costruita da Zagato. Nel 1992 arriva la versione aperta, la RZ.", 1],
  [1992, "155", "La berlina che in versione V6 TI vince il DTM 1993."],
  [1994, "145 e 146", "Compatte, prima con il boxer e poi con il Twin Spark 16V."],
  [1995, "GTV e Spider (916)", "Pininfarina, linea a cuneo con i fari tondi carenati. Con il V6 Busso sono già classiche.", 1],
  [1997, "156", "Auto dell’Anno 1998, prima auto al mondo con diesel common rail.", 1],
  [1998, "166", "Ammiraglia, erede della 164."],
  [2000, "147", "Auto dell’Anno 2001. La GTA monta il 3.2 V6 Busso.", 1],
  [2003, "GT", "Coupé Bertone su base 156."],
  [2005, "Brera", "Da un concept di Giugiaro del 2002: muscolosa, tre fari per lato. La Spider arriva nel 2006.", 1],
  [2005, "159", "Berlina e Sportwagon, eredi della 156."],
  [2007, "8C Competizione", "Coupé con V8 4.7, 500 esemplari. Nel 2008 la 8C Spider, altri 500.", 1],
  [2008, "MiTo", "Piccola sportiva: il nome unisce Milano e Torino. Debutta il selettore DNA."],
  [2010, "Giulietta", "La compatta del centenario, prodotta fino al 2020."],
  [2013, "4C", "Due posti a motore centrale, scocca in fibra di carbonio, costruita a Modena.", 1],
  [2015, "Giulia", "Piattaforma Giorgio, trazione posteriore o integrale Q4. La Quadrifoglio ha il 2.9 V6 biturbo.", 1],
  [2016, "Stelvio", "Il primo SUV Alfa, con il nome del passo alpino.", 1],
  [2020, "Giulia GTA e GTAm", "Serie speciale per i 110 anni, 500 esemplari."],
  [2022, "Tonale", "SUV compatto, prima Alfa ibrida plug-in."],
  [2023, "33 Stradale", "Supercar in 33 esemplari, a benzina o elettrica.", 1],
  [2024, "Junior", "Presentata come Milano. Ibrida o tutta elettrica, si costruisce a Tychy, in Polonia.", 1],
];

export const PALMARES = [
  ["5", "titoli mondiali", "1925, 1950, 1951, 1975 e 1977"],
  ["11", "Mille Miglia", "Ogni anno dal 1928 al 1938 tranne il 1931, più il 1947"],
  ["10", "Targa Florio", "Sei di fila dal 1930 al 1935"],
  ["4", "Le Mans di fila", "Dal 1931 al 1934, con la 8C 2300"],
];
export const CORSE = [
  ["Formula 1, il primo Mondiale", "Nel 1950 vince Nino Farina, nel 1951 Juan Manuel Fangio. Poi l’Alfa si ritira. Torna con i motori sulla Brabham (1976–79), con una squadra propria (1979–85) e con il nome sulla Sauber fino al 2023, con Räikkönen, Giovinazzi, Bottas e Zhou."],
  ["Autodelta e la GTA", "Dal 1963 è il reparto corse dell’Alfa. Prepara la Giulia TZ e la GTA, che domina il Turismo europeo tra la fine degli anni Sessanta e l’inizio dei Settanta."],
  ["Tipo 33", "Il prototipo che corre dal 1967 al 1977 e vince due Mondiali: Marche nel 1975 con la 33 TT 12, Sport nel 1977 con la 33 SC 12."],
  ["Il Turismo moderno", "DTM 1993 con la 155 di Larini, BTCC 1994 con Tarquini, campionato europeo con la 156 GTA di Giovanardi (2002) e Tarquini (2003)."],
];
export const SIGLE = [
  ["GTA", "Gran Turismo Alleggerita"], ["GTAm", "GTA maggiorata, più potente e allargata"], ["TZ", "Tubolare Zagato"], ["SZ", "Sprint Zagato"],
  ["TT e SC", "Telaio tubolare e scatolato, sui prototipi 33"], ["QV", "Quadrifoglio Verde, le versioni più sportive"],
  ["Q4", "Trazione integrale"], ["Q2", "Differenziale autobloccante"], ["DNA", "Il selettore di guida: Dynamic, Natural, Advanced Efficiency"],
  ["TS", "Twin Spark, due candele per cilindro"], ["JTD", "Diesel common rail"], ["JTS", "Benzina a iniezione diretta"],
];

export const MARCHIO = [
  ["1910", "Un giovane disegnatore, Romano Cattaneo, aspetta il tram in piazza Castello e vede il biscione dei Visconti sulla torre. Nasce così il marchio: la croce di Milano, il biscione e la scritta ALFA MILANO."],
  ["1920", "Con Nicola Romeo la scritta diventa ALFA-ROMEO."],
  ["1925", "Corona d’alloro per il Mondiale vinto dalla P2."],
  ["1946", "Con la Repubblica spariscono i nodi di Savoia: al loro posto due linee ondulate."],
  ["1972", "Apre Pomigliano d’Arco: via la scritta MILANO e il trattino."],
  ["1982", "Via la corona d’alloro."],
  ["2015", "Il marchio attuale, con la nuova Giulia."],
];
export const QUADRIFOGLIO = "Nel 1923 Ugo Sivocci, pilota considerato sfortunato, mette un quadrifoglio verde su un quadrato bianco e vince la Targa Florio. Pochi mesi dopo muore a Monza. Da allora, secondo la tradizione, il quadrato perde un angolo e diventa un triangolo: il vertice che manca ricorda lui.";

export const MOTORI = [
  ["bialbero", "Bialbero", "Due alberi a camme in testa. L’Alfa lo usa in corsa già negli anni Dieci e poi lo porta sulle auto di tutti i giorni. Il più famoso è il quattro cilindri in alluminio nato con la Giulietta nel 1954."],
  ["boxer", "Boxer", "Cilindri contrapposti e baricentro basso. Lo trovi su Alfasud, 33 e sulle prime 145 e 146."],
  ["v6", "V6 Busso", "Progettato da Giuseppe Busso, debutta nel 1979 sull’Alfa 6 e arriva fino a 3.2 litri. Collettori cromati e un suono considerato tra i più belli di sempre."],
  ["transaxle", "Transaxle", "Cambio dietro, unito al differenziale, con ponte De Dion: Alfetta, Giulietta, GTV6 e 75. Il peso è distribuito meglio tra davanti e dietro."],
  ["twinspark", "Twin Spark", "Due candele per cilindro, per bruciare meglio la miscela. Nasce nelle corse e arriva in serie nel 1987 sulla 75."],
  ["jtd", "JTD common rail", "L’iniezione diesel ad alta pressione sviluppata nel gruppo Fiat. La 156 JTD del 1997 è la prima auto al mondo a montarla."],
];

export const PERSONE = [
  ["Giuseppe Merosi", "Primo progettista", "24 HP e RL."],
  ["Nicola Romeo", "Imprenditore", "Dal 1915 dà il nome alla marca."],
  ["Vittorio Jano", "Progettista", "P2, 6C, 8C 2300 e P3: l’età dell’oro."],
  ["Enzo Ferrari", "Pilota e team manager", "Corre con l’Alfa dal 1920, poi la sua Scuderia ne gestisce le gare."],
  ["Ugo Gobbato", "Direttore", "Guida la fabbrica negli anni dell’IRI."],
  ["Gioachino Colombo", "Progettista", "L’Alfetta 158, campione di F1."],
  ["Orazio Satta Puliga", "Direttore tecnico", "1900, Giulietta, Giulia: l’Alfa del dopoguerra."],
  ["Giuseppe Busso", "Motorista", "Il V6 che porta il suo nome."],
  ["Rudolf Hruska", "Ingegnere", "Industrializza la Giulietta e guida il progetto Alfasud."],
  ["Giuseppe Luraghi", "Presidente dal 1960 al 1974", "Giulia, Arese, Alfasud."],
  ["Carlo Chiti", "Ingegnere corse", "Autodelta, GTA e prototipi 33."],
  ["Walter de Silva", "Designer", "156 e 147."],
];
export const CARROZZIERI = [
  ["Bertone", "Giulietta Sprint, Giulia Sprint GT, Montreal e GT. Qui lavorano Scaglione, Giugiaro e Gandini."],
  ["Pininfarina", "Giulietta Spider, Duetto, 164, GTV e Spider 916."],
  ["Zagato", "Maestri del leggero e della coda tronca: 6C 1750, TZ, Junior Z, SZ."],
  ["Touring", "Il sistema Superleggera a tubi sottili: 8C 2900, 6C 2500, Disco Volante."],
  ["Giugiaro e Italdesign", "Alfasud, Alfetta GT, Brera e 159."],
  ["Centro Stile Alfa", "Tra le altre: 156, 8C e Giulia del 2015."],
];

export const LUOGHI = [
  ["Portello, Milano", "La prima fabbrica, dal 1910. Oggi è un quartiere con negozi, uffici e case."],
  ["Arese, Milano", "Lo stabilimento del 1963, cuore Alfa per decenni. Oggi c’è il Museo Storico."],
  ["Balocco, Vercelli", "La pista di prova, dal 1962."],
  ["Monza", "L’autodromo delle vittorie e di Sivocci."],
  ["Brescia", "Partenza e arrivo della Mille Miglia, con il museo della corsa."],
  ["Passo dello Stelvio", "2.757 metri e 48 tornanti numerati dal lato di Prato."],
  ["Modena", "Nel 1929 la Scuderia Ferrari. Qui hanno costruito 8C e 4C."],
  ["Cassino, Frosinone", "Dove nascono Giulia e Stelvio."],
  ["Pomigliano d’Arco, Napoli", "Nata per l’Alfasud, oggi costruisce la Tonale."],
  ["Madonie, Sicilia", "Le strade della Targa Florio."],
];
export const PELLEGRINAGGIO = [
  ["museo", "Visitare il Museo di Arese"], ["33", "Vedere dal vivo una 33 Stradale"], ["millemiglia", "Seguire la Mille Miglia storica"],
  ["stelvio", "Salire allo Stelvio con un’Alfa"], ["targa", "Girare le strade della Targa Florio"], ["24giugno", "Andare a un raduno del 24 giugno"],
  ["busso", "Ascoltare dal vivo un V6 Busso"], ["anni60", "Guidare una Giulia o una Spider anni Sessanta"],
];

export const PAROLE = [
  ["Alfetta", "Due auto: la 158/159 da Formula 1 e la berlina del 1972."], ["Alfista", "L’appassionato Alfa Romeo."],
  ["Autodelta", "Il reparto corse Alfa dal 1963."], ["Bialbero", "Motore con due alberi a camme in testa."],
  ["Biscione", "Il serpente dei Visconti, nel marchio."], ["Coda tronca", "Coda tagliata di netto per l’aerodinamica, come su Giulia TZ e Spider dal 1970."],
  ["Cuore Sportivo", "Lo slogan degli anni Novanta e Duemila."], ["De Dion", "Il ponte posteriore delle transaxle."],
  ["Duetto", "La Spider del 1966. Il nome fu scelto con un concorso tra il pubblico."], ["GT e GTV", "Gran Turismo e Gran Turismo Veloce: le coupé."],
  ["Junior", "Le versioni di cilindrata più piccola, come la GT 1300 Junior. Dal 2024 è il SUV compatto."], ["Osso di seppia", "La Spider prima serie, con la coda arrotondata."],
  ["Portello", "La prima fabbrica, a Milano."], ["Scalino", "Le prime Giulia GT, con il gradino tra cofano e frontale."],
  ["Scudetto", "La calandra a forma di scudo, al centro del frontale."], ["Sprint", "Nella tradizione Alfa, la coupé."],
  ["SS", "Sprint Speciale, la Giulietta aerodinamica di Bertone."], ["Superleggera", "Il sistema di carrozzeria della Touring."],
  ["TI", "Turismo Internazionale: berline più potenti."], ["Transaxle", "Cambio dietro, unito al differenziale."],
  ["Trilobo", "Lo scudetto più le due prese d’aria laterali: il volto Alfa."], ["Twin Spark", "Due candele per cilindro."],
  ["Veloce", "Ieri le Spider più sportive, oggi un allestimento."],
];
export const SOPRANNOMI = [
  ["Osso di seppia", "Spider 1966"], ["Coda tronca", "Spider seconda serie, 1970"], ["Scalino", "Giulia Sprint GT prima serie"], ["Il Mostro", "SZ, 1989"],
  ["Disco Volante", "C52 della Touring, 1952"], ["La fidanzata d’Italia", "Giulietta, anni Cinquanta"], ["Pantera", "Le Alfa delle volanti della Polizia, anni Sessanta e Settanta"],
];

// Una al giorno nella Home
export const CURIOSITA = [
  "A.L.F.A. non è la lettera greca: vuol dire Anonima Lombarda Fabbrica Automobili.",
  "Il Cavallino della Ferrari ha debuttato in auto su un’Alfa Romeo: 24 Ore di Spa, 9 luglio 1932.",
  "Nel 1967 Dustin Hoffman guida una Spider Duetto rossa nel film «Il laureato».",
  "La 33 Stradale del 1967 fu costruita in 18 esemplari. Quella del 2023 in 33.",
  "La Junior è nata con il nome Milano: è durato pochi giorni.",
  "Il nome MiTo unisce Milano e Torino.",
  "La 156 JTD del 1997 è la prima auto al mondo con il diesel common rail.",
  "Le coupé Giulia GT delle prime serie si riconoscono dallo «scalino» davanti al cofano.",
  "«Alfetta» è il soprannome della 158 da Formula 1 prima di essere una berlina.",
  "La 1900 è la prima Alfa costruita su una vera catena di montaggio.",
  "Il biscione è il simbolo dei Visconti, signori di Milano.",
  "La Giulia Quadrifoglio del 2016 ha girato al Nürburgring in 7’32”.",
  "«Quando vedo passare un’Alfa Romeo mi tolgo il cappello»: la frase si attribuisce a Henry Ford, ma una fonte certa non c’è.",
  "I tornanti dello Stelvio, dal lato di Prato, sono 48 e sono numerati al contrario: in cima c’è l’1.",
  "Dal 1931 al 1934 a Le Mans ha vinto sempre la stessa auto: Alfa Romeo 8C 2300.",
];
// [mese, giorno, anno, testo]
export const RICORRENZE = [
  [3, 5, 1963, "Nasce l’Autodelta."], [5, 13, 1950, "Farina vince il primo Gran Premio di Formula 1 della storia."], [6, 24, 1910, "Nasce l’A.L.F.A. al Portello di Milano."],
  [7, 9, 1932, "Il Cavallino compare per la prima volta su un’auto: un’Alfa."], [7, 28, 1935, "Nuvolari batte tutti al Nürburgring con la P3."], [12, 18, 1976, "Apre il Museo Storico di Arese."],
];

export const OFFICINA = {
  prima: [
    "Numero di telaio e motore uguali a quelli del libretto", "Libretto tagliandi, fatture e numero di proprietari",
    "Ruggine: sottoporta, passaruota, pianale, longheroni, fondo del bagagliaio, attacchi delle sospensioni",
    "Data dell’ultima cinghia di distribuzione, con pompa dell’acqua e tendicinghia", "Perdite d’olio, fumo allo scarico, rumori a freddo",
    "Spie sul cruscotto e diagnosi elettronica, sulle moderne", "Prova su strada: cambio, frizione, frenata, sterzo dritto", "Pezzi originali o di ricambio: sulle storiche conta molto",
  ],
  punti: [
    ["V6 Busso", "Cinghia e tendicinghia nei tempi giusti"], ["Twin Spark 16V", "Variatore di fase rumoroso, consumo d’olio, cinghia"], ["Selespeed", "Pompa e attuatore del cambio"],
    ["156, 147 e GT", "Bracci e boccole delle sospensioni anteriori"], ["Diesel JTD", "Volano bimassa, valvola EGR, turbina"], ["Giulia e Stelvio", "Aggiornamenti software, batteria a 12 V, elettronica"],
    ["Classiche anni ’60–’80", "Ruggine prima di tutto, poi impianto elettrico"],
  ],
  documenti: [
    ["Certificato di origine", "Lo rilascia Stellantis Heritage partendo dal numero di telaio: conferma anno e configurazione originale."],
    ["Certificato di autenticità", "Gli esperti della Casa ispezionano l’auto. Utile per auto di valore."],
    ["Registri ASI e RIAR", "Rilasciano i documenti per lo status di veicolo storico, come il Certificato di Rilevanza Storica."],
  ],
  regole: [
    "Un meccanico che conosce le Alfa vale più di uno sconto.", "Scalda il motore prima di tirarlo: i bialbero ringraziano.",
    "Rispetta gli intervalli della distribuzione anche se fai pochi chilometri: conta pure il tempo.", "Conserva fatture e foto dei lavori: alzano il valore.",
  ],
  nota: "Bollo ridotto e polizze storiche cambiano da Regione a Regione e da compagnia a compagnia. Verifica prima di comprare.",
};

// [domanda, risposta giusta, sbagliate, spiegazione]
export const QUIZ = [
  ["Cosa vuol dire A.L.F.A.?", "Anonima Lombarda Fabbrica Automobili", ["Azienda Lombarda Ferro e Automobili", "Associazione Lombarda Fabbricanti Auto", "Automobili Lombarde Fratelli Ansaldo"], "Nasce al Portello di Milano."],
  ["In che giorno è nata l’A.L.F.A.?", "24 giugno 1910", ["13 maggio 1910", "24 giugno 1915", "18 dicembre 1911"], "Il 24 giugno è il compleanno che ogni alfista festeggia."],
  ["Chi era Nicola Romeo?", "L’ingegnere che prese l’azienda nel 1915", ["Il pilota della prima Targa Florio", "Il disegnatore del primo marchio", "Il progettista della prima 24 HP"], "Il suo nome compare sulle auto dal 1920."],
  ["Chi portò per primo il Quadrifoglio, e dove?", "Ugo Sivocci, alla Targa Florio 1923", ["Tazio Nuvolari, alla Mille Miglia 1930", "Antonio Ascari, a Cremona nel 1924", "Enzo Ferrari, alla 24 Ore di Spa 1932"], "Lo mise sulla sua RL come portafortuna, e vinse."],
  ["Perché nel 1925 il marchio prende una corona d’alloro?", "Per il Mondiale vinto dalla P2", ["Per i quindici anni della marca", "Per la prima vittoria a Le Mans", "Per l’ingresso dell’Alfa nell’IRI"], "È il primo Campionato del mondo della storia."],
  ["Quante Mille Miglia ha vinto l’Alfa Romeo?", "11", ["4", "8", "14"], "Nessuna marca ne ha vinte di più."],
  ["Quale modello ha vinto Le Mans dal 1931 al 1934?", "8C 2300", ["6C 1750", "Alfetta 158", "P3"], "Quattro edizioni di fila."],
  ["Chi ha vinto il Mondiale di Formula 1 su Alfa Romeo?", "Farina e Fangio", ["Ascari e Nuvolari", "Varzi e Fagioli", "Lauda e Villeneuve"], "Nel 1950 e nel 1951."],
  ["Cosa significa la A di GTA?", "Alleggerita", ["Autodelta", "Aerodinamica", "Arese"], "La carrozzeria era in alluminio."],
  ["In quale film Dustin Hoffman guida una Duetto?", "Il laureato", ["Il sorpasso", "Vacanze romane", "Rain Man"], "È del 1967."],
  ["Chi ha progettato il V6 più amato dagli alfisti?", "Giuseppe Busso", ["Carlo Chiti", "Rudolf Hruska", "Vittorio Jano"], "Debutta nel 1979 sull’Alfa 6."],
  ["Qual è la prima auto al mondo con diesel common rail?", "Alfa 156 JTD", ["Alfa 147 JTD", "Alfa 166 JTD", "Alfa 164 TD"], "È del 1997."],
  ["Con quale nome è stata presentata la Junior?", "Milano", ["Portello", "Brennero", "Arese"], "Cambiò nome pochi giorni dopo."],
  ["Quanti esemplari ha la 33 Stradale del 2023?", "33", ["18", "50", "500"], "Diciotto furono quelli del 1967."],
  ["Dove si trova il Museo Storico Alfa Romeo?", "Ad Arese", ["A Modena", "A Balocco", "Al Portello"], "Ha aperto il 18 dicembre 1976."],
];
export const LIVELLI_QUIZ = [
  [0, "Alfista in rodaggio", "Rifai la salita dal primo tornante e riprova."],
  [7, "Cuore Sportivo", "Manca poco: ripassa modelli e motori."],
  [13, "Quadrifoglio Verde", "Puoi fare da guida al Museo."],
];
export const CREDITI = "Foto storiche: Pexels, licenza libera. Alfa Romeo e i nomi dei modelli sono marchi dei rispettivi titolari, citati solo per raccontarne la storia.";
