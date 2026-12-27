/* Che cosa scrivono le pagine Privacy, Condizioni e Assistenza dei negozi di Dama Group: solo cose vere per queste app. */
const borse = process.env.MARCA === "ilovebags", punti = borse ? "i cuori" : "le pedine";
export default {
  data: "27 dicembre 2026",
  dove: /^europe/.test(process.env.RAILWAY_REPLICA_REGION || "") ? "in Europa" : "negli Stati Uniti",
  raccoglie: [
    ["Il carrello", "resta sul tuo telefono. Al server arriva solo per rifare i conti"],
    ["La tessera, se la usi", `un codice, ${punti} che hai guadagnato, i preferiti e il nome se lo scrivi. Non serve una password: è legata a questo telefono`],
    ["Gli ordini", "nome, email, telefono, indirizzo, prodotti e importo: servono per spedire e per gli obblighi fiscali"],
    ["I pagamenti", "i dati della carta non passano da qui: li chiede direttamente Stripe sulla sua pagina. Noi vediamo solo se il pagamento è arrivato"],
    ["L’email per l’apertura", "se la lasci, la usiamo una volta sola per dirti che il negozio è aperto o che un prodotto è arrivato"],
    ["Messaggi, recensioni e recessi", "quello che scrivi e il contatto che lasci"],
    ["L’indirizzo di rete", "per gli ordini teniamo un’impronta per 30 giorni, per fermare chi ne manda tanti falsi"],
    ["Il controllo dei messaggi sospetti", "si fa sul telefono: quello che incolli non esce da lì"],
  ],
  vede: "I tuoi ordini li vede solo chi lavora in negozio. Le recensioni diventano pubbliche con il nome che scegli tu, dopo un controllo. Dama Group vede solo i numeri del negozio: quanti ordini, quante tessere, quante cose da fare.",
  terzi: [["Stripe", "se paghi con la carta"], ["PayPal", "se scegli PayPal"], ["Il corriere", "riceve nome, indirizzo e telefono per consegnare"], ["Resend", "manda le email degli ordini, quando il negozio lo attiva"], ["Il servizio di notifiche del telefono", "Apple o Google consegnano gli avvisi, se li attivi"]],
  durata: "Gli ordini restano per dieci anni, come chiede la legge sui documenti fiscali. Le tessere vuote si cancellano dopo un anno senza visite. Le email per l’apertura si cancellano quando il negozio le ha usate o quando lo chiedi. Le copie di sicurezza si cancellano da sole dopo 14 giorni.",
  elimina: "«Tessera», poi «Elimina la mia tessera». Per i dati di un ordine scrivi dalla pagina Aiuto",
  minori: "Per comprare servono 18 anni, oppure un genitore che compra per te.",
  profilo: "Per comprare non serve un profilo. Il profilo con il PIN è solo per chi gestisce il negozio.",
  marchi: borse ? "Le borse sono disegni e modelli di I love Bags. I nomi di altri marchi che dovessero comparire appartengono ai loro proprietari." : "",
  attenzione: [
    "Finché il negozio non è aperto, prodotti, prezzi e formati sono una proposta e possono cambiare.",
    ...(borse ? [] : ["I cosmetici non sono medicine e non si mangiano. Se una sostanza ti dà fastidio leggi l’elenco degli ingredienti prima di comprare."]),
    "Il controllo dei messaggi sospetti riconosce i segnali tipici delle truffe e può sbagliare. Non è un antivirus.",
  ],
};
