// Prove del motore di Dama Shield: link veri e falsi, messaggi truffa e normali, numeri, IBAN, password, carte.
// bun test prove/
import { describe, expect, test } from "bun:test";
import { analizza, analizzaLink, analizzaMessaggio, analizzaNumero, analizzaIban, analizzaPassword, contieneCarta, generaPassword, ibanValido, registrato } from "../public/js/motore.js";

const livello = (t) => analizza(t).livello;

describe("link veri", () => {
  for (const u of ["https://www.poste.it/", "https://www.amazon.it/dp/B0ABC12345", "https://www.intesasanpaolo.com/it/persone-e-famiglie.html", "https://it.wikipedia.org/wiki/Tonno",
    "https://www.repubblica.it/cronaca/", "https://www.google.com/search?q=tonno+rosso", "https://www.agenziaentrate.gov.it/portale/", "https://www.inps.it/it/it.html",
    "https://www.brt.it/it/tracking", "https://dama-home.up.railway.app/", "www.ilfattoalimentare.it", "https://www.unicredit.it", "https://www.paypal.com/it/home"])
    test(u, () => expect(analizzaLink(u).livello).toBe("sicuro"));
  test("app Dama riconosciuta", () => { expect(analizzaLink("https://damalog.up.railway.app/").dama).toBe("DamaLog"); expect(analizzaLink("https://desilog.up.railway.app/").dama).toBe("DamaLog"); });
  test("dominio ufficiale", () => expect(analizzaLink("https://login.poste.it/").ufficiale).toBe("Poste Italiane"));
});

describe("link falsi", () => {
  const pericolo = ["http://poste-italiane-verifica.com/login", "https://paypa1-secure.top/signin", "https://www.amaz0n-rimborso.xyz/", "https://inps-rimborso.web.app/",
    "https://login.microsoftonline.com.secure-check.ru/", "https://www.apple.com.it-assistenza.info/", "https://grabify.link/ABC123", "https://example.com/app-banca.apk",
    "https://sites.google.com/view/poste-verifica-conto", "http://user@poste.it@194.12.3.4/login", "javascript:alert(1)"];
  for (const u of pericolo) test(u, () => expect(analizzaLink(u).livello).toBe("pericolo"));
  for (const u of ["https://bit.ly/3xYzAbc", "https://xn--pypal-4ve.com/", "http://192.168.1.10/banca", "https://qualcosa.up.railway.app/"])
    test(u + " almeno attenzione", () => expect(analizzaLink(u).livello).not.toBe("sicuro"));
  test("marchio imitato", () => expect(analizzaLink("https://paypa1-secure.top/signin").imita).toBe("PayPal"));
});

describe("messaggi", () => {
  const truffe = [
    "Gentile cliente, il suo conto è stato sospeso per un accesso anomalo. Verifica i tuoi dati entro 24 ore: http://bnl-verifica.top",
    "Ciao mamma, ho cambiato numero, questo è il mio nuovo. Mi puoi fare un bonifico urgente? Ti spiego dopo",
    "Il tuo pacco è in giacenza, paga 1,99€ per la consegna: https://poste-ita.info/pacco",
    "Hai vinto un iPhone 15! Clicca qui per ritirare il premio: bit.ly/xxxyyy",
    "Sono l'operatore della tua banca, per bloccare il bonifico sospetto dimmi il codice che ti è arrivato via SMS",
    "La sua carta è stata bloccata. Per sbloccarla scarichi l'app AnyDesk e ci dia il codice",
    "Per proteggere i tuoi risparmi devi spostare i tuoi soldi su un conto di sicurezza che ti indichiamo",
    "Investimento in bitcoin con rendimento garantito del 30% al mese, scrivimi su telegram",
    "Multa non pagata: paga entro oggi su https://pagopa-multe.online per evitare la sanzione",
  ];
  for (const t of truffe) test(t.slice(0, 50), () => expect(analizzaMessaggio(t).livello).toBe("pericolo"));
  test("IBAN cambiato: almeno attenzione", () => expect(analizzaMessaggio("Buongiorno, vi comunichiamo che il nostro IBAN è cambiato. Nuove coordinate: IT60X0542811101000000123456").livello).not.toBe("sicuro"));
  const normali = ["Ciao Marco, ci vediamo domani alle 8 al bar?", "Il tuo codice di verifica Amazon è 123456. Non condividerlo con nessuno.",
    "Mamma ricordati di comprare il pane, grazie!", "Domani porto il cane dal toelettatore alle 10, poi passo da te", "Ti mando la foto della cena di ieri sera"];
  for (const t of normali) test(t, () => expect(analizzaMessaggio(t).livello).toBe("sicuro"));
  test("trova link e numeri", () => { const r = analizzaMessaggio("Chiama subito il 899 123 456 oppure apri www.vinci-ora.xyz"); expect(r.trovati.numeri.length).toBe(1); expect(r.trovati.link.length).toBe(1); expect(r.livello).toBe("pericolo"); });
});

describe("numeri, IBAN, password, carte", () => {
  test("899 a pagamento", () => expect(analizzaNumero("899 123 456").livello).toBe("pericolo"));
  test("estero", () => expect(analizzaNumero("+44 7700 900123").livello).toBe("attenzione"));
  test("cellulare italiano", () => expect(analizzaNumero("333 123 4567").livello).toBe("sicuro"));
  test("numero verde", () => expect(analizzaNumero("800 123 456").livello).toBe("sicuro"));
  test("IBAN valido", () => { expect(ibanValido("IT60 X054 2811 1010 0000 0123 456")).toBe(true); expect(analizzaIban("IT60X0542811101000000123456").livello).toBe("sicuro"); });
  test("IBAN sbagliato", () => expect(analizzaIban("IT60X0542811101000000123457").livello).toBe("attenzione"));
  test("riconosce il tipo", () => { expect(analizza("IT60X0542811101000000123456").tipo).toBe("iban"); expect(analizza("+393331234567").tipo).toBe("numero"); expect(analizza("poste-verifica.com").tipo).toBe("link"); expect(analizza("ciao come stai").tipo).toBe("messaggio"); });
  test("password deboli", () => { for (const p of ["juventus1", "123456", "Password1", "ciao"]) expect(analizzaPassword(p).forza).toBeLessThan(2); });
  test("password forti", () => { expect(analizzaPassword("Gatto-Bici-Mare-Limone-7").forza).toBe(4); expect(analizzaPassword(generaPassword()).forza).toBeGreaterThanOrEqual(3); });
  test("carta intera riconosciuta", () => { expect(contieneCarta("la mia carta 4111 1111 1111 1111 scade")).toBe(true); expect(contieneCarta("ultime cifre 1111")).toBe(false); expect(contieneCarta("telefono 3331234567")).toBe(false); });
  test("dominio registrato", () => { expect(registrato("a.b.poste.it").dominio).toBe("poste.it"); expect(registrato("x.amazon.co.uk").dominio).toBe("amazon.co.uk"); expect(registrato("ciao.web.app")).toEqual({ dominio: "ciao.web.app", piattaforma: "web.app" }); });
});
