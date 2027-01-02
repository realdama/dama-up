/* Che cosa scrivono le pagine Privacy, Condizioni e Assistenza dei negozi di Dama Group: solo cose vere per queste app. */
const borse = process.env.MARCA === "ilovebags", punti = borse ? "i cuori" : "le pedine";
export default {
  data: "2 gennaio 2027",
  dove: /^europe/.test(process.env.RAILWAY_REPLICA_REGION || "") ? "in Europa" : "negli Stati Uniti",
  raccoglie: [
    ["Il carrello", "resta sul tuo telefono. Al server arriva solo per rifare i conti"],
    ["La tessera, se la usi", `un codice, ${punti} che hai guadagnato, i preferiti e il nome se lo scrivi. Non serve una password: è legata a questo telefono`],
    ["Il profilo, se lo crei", "nome, email, password (ne teniamo solo un’impronta che non si può leggere), la figura o la foto che scegli, e solo se li aggiungi telefono, indirizzo e gusti. Teniamo anche l’elenco dei telefoni da cui sei entrato, così puoi farli uscire"],
    ["Le novità", "le mandiamo nel profilo solo se metti la spunta, e smettiamo quando la togli"],
    ["Gli ordini", "nome, email, telefono, indirizzo, prodotti e importo: servono per spedire e per gli obblighi fiscali"],
    ["I pagamenti", "i dati della carta non passano da qui: li chiede direttamente Stripe sulla sua pagina. Noi vediamo solo se il pagamento è arrivato"],
    ["L’email per l’apertura", "se la lasci, la usiamo una volta sola per dirti che il negozio è aperto o che un prodotto è arrivato"],
    ["Messaggi, recensioni e recessi", "quello che scrivi e il contatto che lasci"],
    ["L’indirizzo di rete", "per gli ordini teniamo un’impronta per 30 giorni, per fermare chi ne manda tanti falsi"],
    ["Il controllo dei messaggi sospetti", "si fa sul telefono: quello che incolli non esce da lì"],
  ],
  vede: "I tuoi ordini e il tuo profilo li vede solo chi lavora in negozio, mai la tua password. La lista dei preferiti diventa pubblica solo se la condividi tu: mostra il nome e i prodotti, e la spegni quando vuoi. Le recensioni diventano pubbliche con il nome che scegli tu, dopo un controllo. Dama Group vede solo i numeri del negozio: quanti ordini, quanti profili, quante cose da fare.",
  terzi: [["Stripe", "se paghi con la carta"], ["PayPal", "se scegli PayPal"], ["Il corriere", "riceve nome, indirizzo e telefono per consegnare"], ["Resend", "manda le email degli ordini, quando il negozio lo attiva"], ["Il servizio di notifiche del telefono", "Apple o Google consegnano gli avvisi, se li attivi"]],
  durata: "Gli ordini restano per dieci anni, come chiede la legge sui documenti fiscali. Le tessere vuote si cancellano dopo un anno senza visite, i profili dopo tre anni in cui non li apri. Le email per l’apertura si cancellano quando il negozio le ha usate o quando lo chiedi. Le copie di sicurezza si cancellano da sole dopo 14 giorni.",
  elimina: "«Profilo», «Impostazioni», «I tuoi dati», poi «Elimina il profilo». Da lì scarichi anche tutti i tuoi dati. Chi ha solo la tessera trova «Elimina questa tessera». Per i dati di un ordine scrivi dalla pagina Aiuto",
  minori: "Per creare un profilo servono almeno 14 anni. Per comprare ne servono 18, oppure un genitore che compra per te.",
  profilo: "Per comprare non serve un profilo. Se lo crei, ci entri con email e password e lo ritrovi su ogni telefono. Il PIN è solo per chi gestisce il negozio.",
  marchi: borse ? "Le borse sono disegni e modelli di I love Bags. I nomi di altri marchi che dovessero comparire appartengono ai loro proprietari." : "",
  attenzione: [
    "Finché il negozio non è aperto, prodotti, prezzi e formati sono una proposta e possono cambiare.",
    ...(borse ? [] : ["I cosmetici non sono medicine e non si mangiano. Se una sostanza ti dà fastidio leggi l’elenco degli ingredienti prima di comprare."]),
    "Il controllo dei messaggi sospetti riconosce i segnali tipici delle truffe e può sbagliare. Non è un antivirus.",
  ],
};
