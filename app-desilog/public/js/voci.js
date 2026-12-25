/* DesiLog · le voci delle liste (le stesse sul telefono e sul server) */
export const TIPI_MEZZO = { furgone: "Furgone", camion: "Camion", motrice: "Motrice", rimorchio: "Rimorchio", semirimorchio: "Semirimorchio", frigo: "Furgone frigo", auto: "Auto", altro: "Altro" };
export const SCADENZE = { revisione: "Revisione", assicurazione: "Assicurazione", bollo: "Bollo", tagliando: "Tagliando", tachigrafo: "Taratura cronotachigrafo", atp: "Certificato ATP (frigo)", estintore: "Estintore", altro: "Altra scadenza" };
export const VOCI = { luci: "Luci e frecce", gomme: "Gomme", freni: "Freni", olio: "Olio e liquidi", specchi: "Specchi e vetri", frigo: "Gruppo frigo", documenti: "Documenti a bordo", carico: "Carico fissato", pulizia: "Pulizia del vano", attrezzi: "Triangolo e giubbotto" };
export const MOTIVI = { chiuso: "Cliente chiuso", rifiutato: "Merce rifiutata", danneggiato: "Merce danneggiata", mancante: "Merce mancante", indirizzo: "Indirizzo sbagliato", ritardo: "Troppo in ritardo", altro: "Altro" };
export const PROBLEMI = { guasto: "Guasto", incidente: "Incidente", gomma: "Gomma forata", frigo: "Frigo che non va", ritardo: "Ritardo", merce: "Problema con la merce", traffico: "Traffico o strada chiusa", multa: "Multa o controllo", altro: "Altro" };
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
