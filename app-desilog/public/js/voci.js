/* DamaLog · le voci delle liste (le stesse sul telefono e sul server) */
export const TIPI_MEZZO = { furgone: "Furgone", camion: "Camion", motrice: "Motrice", rimorchio: "Rimorchio", semirimorchio: "Semirimorchio", frigo: "Furgone frigo", auto: "Auto", altro: "Altro" };
export const SCADENZE = { revisione: "Revisione", assicurazione: "Assicurazione", bollo: "Bollo", tagliando: "Tagliando", tachigrafo: "Taratura cronotachigrafo", atp: "Certificato ATP (frigo)", estintore: "Estintore", altro: "Altra scadenza" };

/* ---------------- controllo del mezzo ---------------- */
export const VOCI = {
  luci: "Luci e frecce", stop: "Stop e retromarcia", gomme: "Gomme", pressione: "Pressione delle gomme", dadi: "Dadi delle ruote", specchi: "Specchi e vetri", tergi: "Tergicristalli e lavavetri", carrozzeria: "Carrozzeria", perdite: "Perdite sotto il mezzo", targa: "Targa pulita e leggibile",
  freni: "Freni", stazionamento: "Freno di stazionamento", sterzo: "Sterzo", spie: "Spie sul cruscotto", clacson: "Clacson", cinture: "Cinture e sedile", telecamera: "Telecamera e sensori",
  olio: "Olio e liquidi", raffreddamento: "Liquido di raffreddamento", adblue: "AdBlue", batteria: "Batteria e avviamento", cinghie: "Cinghie e rumori del motore",
  carico: "Carico fissato", porte: "Porte e chiusure", sponda: "Sponda idraulica", transpallet: "Transpallet", pulizia: "Pulizia del vano",
  frigo: "Gruppo frigo", sonda: "Sonda e termometro", guarnizioni: "Guarnizioni delle porte", odori: "Vano senza odori",
  attrezzi: "Triangolo e giubbotto", estintore: "Estintore", soccorso: "Pronto soccorso", ruota: "Ruota di scorta o kit", catene: "Catene o gomme invernali", cinghiecarico: "Cinghie e fermacarico",
  documenti: "Documenti a bordo", assicura: "Assicurazione e revisione valide", patente: "Patente", cqc: "CQC", tachigrafo: "Carta del cronotachigrafo", ddt: "Documenti di trasporto", telefono: "Telefono carico e vivavoce",
};
/** le voci divise come si guardano davvero: un giro attorno al mezzo, poi la cabina, il motore, il vano, i documenti */
export const GRUPPI_VOCI = [
  ["giro", "Giro attorno al mezzo", ["luci", "stop", "gomme", "pressione", "dadi", "specchi", "tergi", "carrozzeria", "perdite", "targa"]],
  ["cabina", "In cabina", ["freni", "stazionamento", "sterzo", "spie", "clacson", "cinture", "telecamera"]],
  ["motore", "Motore e liquidi", ["olio", "raffreddamento", "adblue", "batteria", "cinghie"]],
  ["vano", "Vano e carico", ["carico", "porte", "sponda", "transpallet", "pulizia"]],
  ["freddo", "Gruppo frigo", ["frigo", "sonda", "guarnizioni", "odori"]],
  ["attrezzi", "Attrezzi e sicurezza", ["attrezzi", "estintore", "soccorso", "ruota", "catene", "cinghiecarico"]],
  ["carte", "Documenti", ["documenti", "assicura", "patente", "cqc", "tachigrafo", "ddt", "telefono"]],
];
export const VOCI_VELOCI = ["luci", "gomme", "freni", "olio", "specchi", "frigo", "documenti", "carico", "pulizia", "attrezzi"];
const TRAINATI = ["rimorchio", "semirimorchio"], PESANTI = ["camion", "motrice", "altro"];
/** i gruppi che servono per quel mezzo: niente frigo se non ha il frigo, niente cabina per un rimorchio, niente cronotachigrafo per un furgone */
export function gruppiPer(m, veloce) {
  const t = m?.tipo || "altro", traino = TRAINATI.includes(t);
  return GRUPPI_VOCI.filter(([k]) => (k !== "freddo" || m?.frigo) && !(traino && (k === "cabina" || k === "motore"))).map(([k, n, l]) => [k, n, l.filter((v) => (!veloce || VOCI_VELOCI.includes(v)) && !(["cqc", "tachigrafo"].includes(v) && !PESANTI.includes(t)) && !(traino && ["patente", "cqc", "tachigrafo", "telefono", "tergi", "specchi", "estintore", "soccorso"].includes(v)))]).filter(([, , l]) => l.length);
}
/** se una di queste non va, il mezzo non dovrebbe partire */
export const VOCI_GRAVI = ["gomme", "dadi", "freni", "stazionamento", "sterzo", "luci", "stop", "carico", "perdite"];
export const TIPI_CONTROLLO = { partenza: "Prima di partire", rientro: "Al rientro", riparato: "Dopo una riparazione" };
export const PARTIRE = { si: "Sì, può partire", attenzione: "Sì, ma va sistemato", no: "No, resta fermo" };
export const DANNI = { graffio: "Graffio", botta: "Ammaccatura", rotto: "Rotto", manca: "Manca un pezzo" };
export const SERBATOIO = ["Vuoto", "1/8", "1/4", "3/8", "Metà", "5/8", "3/4", "7/8", "Pieno"];

export const MOTIVI = { chiuso: "Cliente chiuso", rifiutato: "Merce rifiutata", danneggiato: "Merce danneggiata", mancante: "Merce mancante", indirizzo: "Indirizzo sbagliato", ritardo: "Troppo in ritardo", altro: "Altro" };

/* ---------------- problemi e incidenti ---------------- */
export const PROBLEMI = { guasto: "Guasto", incidente: "Incidente", gomma: "Gomma forata", batteria: "Batteria a terra", spia: "Spia accesa", frigo: "Frigo che non va", sponda: "Sponda o porte", vetro: "Vetro o specchio rotto", carburante: "Carburante finito", ritardo: "Ritardo", traffico: "Traffico o strada chiusa", maltempo: "Maltempo", merce: "Problema con la merce", cliente: "Problema da un cliente", documenti: "Documenti mancanti", chiavi: "Chiavi perse o chiuse dentro", furto: "Furto o tentato furto", multa: "Multa o controllo", malore: "Non mi sento bene", altro: "Altro" };
export const SERVE = { chiamatemi: "Chiamatemi", soccorso: "Soccorso stradale", officina: "Un’officina", mezzo: "Un altro mezzo", autista: "Un altro autista", cliente: "Avvisare il cliente", informare: "Niente, solo per informarvi" };
export const CAMMINA = { si: "Sì, cammina", piano: "Sì, ma piano", no: "No, è fermo" };
export const STATI_PROBLEMA = { aperto: "Da vedere", preso: "Ci stiamo pensando", risolto: "Risolto" };
export const INCIDENTI = { tamponamento: "Tamponamento", incrocio: "Scontro a un incrocio", manovra: "In manovra o in retromarcia", ostacolo: "Urto contro un ostacolo", fermo: "Mezzo urtato da fermo", strada: "Uscita di strada", ribaltamento: "Ribaltamento", persona: "Persona o bici investita", animale: "Animale sulla strada", carico: "Carico caduto o spostato", infortunio: "Qualcuno si è fatto male al lavoro", quasi: "Mancato incidente", altro: "Altro" };
export const FERITI = { no: "Nessuno", lievi: "Feriti leggeri", gravi: "Feriti gravi" };
export const AUTORITA = { nessuna: "Nessuno", locale: "Polizia Locale", stradale: "Polizia Stradale", carabinieri: "Carabinieri", altro: "Altri" };
export const MODULO_BLU = { entrambi: "Firmato da tutti e due", mio: "Firmato solo da me", no: "Non compilato" };
export const MERCE = { intatta: "Merce a posto", danni: "Merce danneggiata", vuoto: "Viaggiavo vuoto" };
export const STATI_INCIDENTE = { aperto: "Da seguire", assicurazione: "Mandato all’assicurazione", riparazione: "In riparazione", chiuso: "Chiuso" };
export const FOTO_INCIDENTE = { scena: "Tutta la scena", nostro: "Il nostro mezzo", danni: "I danni da vicino", altro: "L’altro veicolo e la targa", strada: "Strada, segnali, frenate", modulo: "Il modulo blu", merce: "La merce" };

export const RICHIESTE = { ferie: "Ferie", permesso: "Permesso", malattia: "Malattia", cambio: "Cambio turno", scambio: "Scambio con un collega", indisponibile: "Non disponibile", altro: "Altro" };
export const PIANO = { turno: "Turno", riposo: "Riposo", ferie: "Ferie", malattia: "Malattia", permesso: "Permesso", formazione: "Formazione" };
export const SPESE = { pedaggio: "Pedaggio", parcheggio: "Parcheggio", lavaggio: "Lavaggio", manutenzione: "Manutenzione", ricambi: "Ricambi", multa: "Multa", vitto: "Vitto e alloggio", traghetto: "Traghetto", altro: "Altro" };
export const CARBURANTI = { gasolio: "Gasolio", adblue: "AdBlue", benzina: "Benzina", metano: "Metano", gnl: "GNL", gpl: "GPL", elettrico: "Ricarica elettrica", altro: "Altro" };
export const PAGAMENTI = { carta: "Carta aziendale", contanti: "Contanti", fattura: "Fattura", altro: "Altro" };
export const TIPI_TAPPA = { consegna: "Consegna", ritiro: "Ritiro", altro: "Altro" };
export const TIPI_CLIENTE = { cliente: "Cliente", fornitore: "Fornitore", entrambi: "Cliente e fornitore", piattaforma: "Piattaforma o mercato" };
/* preventivi */
export const STATI_PREV = { bozza: "Bozza", inviato: "Inviato", accettato: "Accettato", rifiutato: "Rifiutato" };
export const MODI_PREZZO = { costi: "Costi + margine", km: "A chilometro", pallet: "A pallet", forfait: "A corpo", listino: "Listino del cliente" };
export const CLASSI = { A: "Classe A · auto e furgoni bassi", B: "Classe B · 2 assi alti", 3: "Classe 3 · 3 assi", 4: "Classe 4 · 4 assi", 5: "Classe 5 · 5 assi o più" };
export const RITORNI = { no: "Solo andata", vuoto: "Ritorno a vuoto", carico: "Ritorno con un altro carico" };
export const EXTRA = { carico: ["Carico o scarico in più", "volte"], attesa: ["Sosta e attesa", "ore"], sponda: ["Sponda idraulica", "volte"], facchinaggio: ["Facchinaggio", "ore"], traghetto: ["Traghetto", "€"], ztl: ["Accesso ZTL o centro", "volte"], festivo: ["Festivo", "%"], notturno: ["Notturno", "%"], urgente: ["Urgente", "%"], altro: ["Altro", "€"] };
export const IVA = { 22: "IVA 22%", nonimp: "Non imponibile art. 9 DPR 633/72 (trasporti internazionali)", esente: "Esente IVA", fuori: "Fuori campo IVA" };
/* catena del freddo: limiti di legge per la merce (Reg. CE 853/2004, D.Lgs. 110/1992). min/max in °C; null = la legge non dà un numero */
export const FREDDO = {
  pesce: { nome: "Pesce fresco", min: 0, max: 2, legge: "Vicino al ghiaccio che fonde (Reg. CE 853/2004): in pratica tra 0 e +2 °C" },
  congelato: { nome: "Pesce congelato", min: -25, max: -18, legge: "−18 °C o meno in ogni punto del prodotto (Reg. CE 853/2004)" },
  surgelati: { nome: "Surgelati", min: -25, max: -18, legge: "−18 °C o meno; in viaggio brevi rialzi di 3 °C al massimo, fino a −15 °C (D.Lgs. 110/1992)" },
  molluschi: { nome: "Molluschi vivi", min: null, max: null, legge: "Una temperatura che non danneggi la sicurezza e la vitalità (Reg. CE 853/2004): segui le indicazioni del centro di spedizione" },
  carne: { nome: "Carni fresche", min: 0, max: 7, legge: "Al massimo +7 °C (Reg. CE 853/2004)" },
  frattaglie: { nome: "Frattaglie", min: 0, max: 3, legge: "Al massimo +3 °C (Reg. CE 853/2004)" },
  pollame: { nome: "Pollame e conigli", min: 0, max: 4, legge: "Al massimo +4 °C (Reg. CE 853/2004)" },
  macinata: { nome: "Carne macinata", min: 0, max: 2, legge: "Al massimo +2 °C (Reg. CE 853/2004)" },
  preparazioni: { nome: "Preparazioni di carne", min: 0, max: 4, legge: "Al massimo +4 °C (Reg. CE 853/2004)" },
};
export const FREDDO_DI = Object.fromEntries(Object.entries(FREDDO).map(([k, v]) => [k, v.nome]));
/* piattaforme e mercati del freddo intorno a Roma (indirizzi da avvisi pubblici; la posizione la cerca l'app) */
export const PIATTAFORME = [
  { chiave: "car", nome: "CAR · Centro Agroalimentare Roma", indirizzo: "Via Tenuta del Cavaliere 1", citta: "Guidonia Montecelio", cap: "00012", provincia: "RM", note: "Mercato all'ingrosso di frutta, verdura e pesce." },
];
/* direzione: argomenti dei messaggi e tipi di documento */
export const ARGOMENTI = { paghe: "Busta paga e stipendio", ferie: "Ferie e permessi", turni: "Turni e orari", mezzo: "Mezzo e attrezzature", sicurezza: "Sicurezza", documenti: "Documenti e certificati", proposta: "Idee e proposte", altro: "Altro" };
export const CATEGORIE_DOC = { busta: "Busta paga", cu: "Certificazione Unica (CU)", contratto: "Contratto", comunicazione: "Comunicazione", sicurezza: "Sicurezza e formazione", altro: "Altro documento" };
