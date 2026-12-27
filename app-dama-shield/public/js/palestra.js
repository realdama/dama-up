/* Dama Shield · Palestra: dieci messaggi, uno alla volta. Vero o truffa? Gli esempi sono inventati. */
const DOMANDE = [
  ["SMS", "Poste", "Gentile cliente, il suo conto è sospeso per motivi di sicurezza. Riattivi ora: posteitaliane-sblocco.info", true, "Il sito vero finisce in «poste.it». E nessuna banca sblocca un conto da un link."],
  ["WhatsApp", "Numero sconosciuto", "Ciao mamma, mi è caduto il telefono, questo è il mio numero nuovo. Mi scrivi qui?", true, "Prima si fa credere tuo figlio, poi chiede un pagamento urgente. Chiama il numero vecchio."],
  ["SMS", "Dentista", "Promemoria: visita giovedì 14 alle 15:30. Per disdire chiami lo studio.", false, "Non chiede dati, soldi o link, e tu sai di avere un appuntamento."],
  ["WhatsApp", "Un’amica", "Ti ho mandato per sbaglio un codice di 6 cifre via SMS, me lo giri? È urgente!", true, "È il codice del tuo WhatsApp. All’amica il profilo l’hanno già rubato: chiamala a voce."],
  ["SMS", "La tua banca", "Il codice per il pagamento di 35,00 euro è 482910. Non comunicarlo a nessuno.", false, "È un codice vero, se stai pagando tu. Se non stai pagando, non darlo a nessuno e chiama la banca."],
  ["Telefonata", "«Carabinieri»", "Suo figlio ha avuto un incidente. Serve una cauzione: passa un collega a ritirare contanti o gioielli.", true, "Nessuna forza dell’ordine chiede soldi. Riattacca e chiama il 112."],
  ["Email", "Il tuo capo", "Sono in riunione, non posso parlare. Compra 5 carte regalo da 100 euro e mandami i codici.", true, "Fretta, niente voce e carte regalo: è una truffa. Chiedi conferma di persona."],
  ["Annuncio", "Compratore", "L’ho già pagato! Per ricevere i soldi apra il link e inserisca la carta.", true, "Per ricevere soldi la carta non serve mai."],
  ["SMS", "Corriere", "Il pacco arriva oggi tra le 10 e le 12. Segui la consegna nella nostra app.", false, "Non chiede di pagare e ti manda all’app che hai già. Se non aspetti niente, ignoralo."],
  ["Telegram", "Gruppo «Guadagni»", "Metti like e guadagni 200 euro al giorno. Per i livelli alti versa 50 euro.", true, "I primi euro arrivano davvero: servono a farti versare di più."],
];
let n = 0, giuste = 0, risposta = null, ordine = null;
export function vistaPalestra(T) {
  const { $, e, ic, MEM } = T, v = $("#v-palestra"); if (!ordine) { ordine = DOMANDE.map((_, i) => i).sort(() => Math.random() - 0.5); n = 0; giuste = 0; risposta = null; }
  const testa = `<div class="testata-dama"><img src="/img/marchio/mr-dama.webp" alt="" width="84" height="135"><div><h1 id="t-palestra">Vero o truffa?</h1>`;
  if (n >= ordine.length) {
    const top = Math.max(MEM.leggi("shield.palestra", 0), giuste); MEM.scrivi("shield.palestra", top);
    v.innerHTML = `${testa}<p class="sotto">${giuste === ordine.length ? "Dieci su dieci: a te non la fanno!" : giuste >= 7 ? "Bene! Con te devono impegnarsi." : "Ci siamo quasi: riprova, si impara in fretta."}</p></div></div><div class="carta risultato"><b>${giuste}<small>/${ordine.length}</small></b><p>Il tuo record è ${top}.</p><div class="riga"><button class="b primo" type="button" id="pa-ancora">Gioca ancora</button><a class="b" href="#allerta">Ripassa le truffe</a></div></div>`;
    $("#pa-ancora").onclick = () => { ordine = null; vistaPalestra(T); }; return;
  }
  const [dove, chi, testo, truffa, spiega] = DOMANDE[ordine[n]], bene = risposta === truffa;
  v.innerHTML = `${testa}<p class="sotto">Messaggio ${n + 1} di ${ordine.length}. Giuste finora: ${giuste}.</p></div></div>
  <div class="carta fumetto"><p class="piccolo"><b>${e(chi)}</b>, ${e(dove)}</p><p class="messaggio">${e(testo)}</p></div>
  ${risposta === null ? `<div class="due"><button class="b rosso grande" type="button" data-r="1">${ic("male", 26)} Truffa</button><button class="b verde grande" type="button" data-r="0">${ic("ok", 26)} Vero</button></div>`
  : `<div class="verdetto ${bene ? "sicuro" : "pericolo"}" role="status"><div class="testa">${ic(bene ? "ok" : "male", 48, 2.6)}<div><b>${bene ? "Giusto!" : "No, attento"}</b><span>${truffa ? "Era una truffa" : "Era un messaggio vero"}</span></div></div><div class="corpo"><p>${e(spiega)}</p><button class="b primo largo grande" type="button" id="pa-avanti">${n + 1 < ordine.length ? "Avanti" : "Vedi il risultato"}</button></div></div>`}`;
  v.querySelector(".due")?.addEventListener("click", (x) => { const b = x.target.closest("[data-r]"); if (!b) return; risposta = b.dataset.r === "1"; if (risposta === truffa) giuste++; navigator.vibrate?.(risposta === truffa ? 30 : [50, 40, 50]); vistaPalestra(T); });
  $("#pa-avanti")?.addEventListener("click", () => { n++; risposta = null; vistaPalestra(T); });
}
export const quante = () => DOMANDE.length;
