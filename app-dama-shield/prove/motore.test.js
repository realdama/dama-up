// Prove del motore di Dama Shield: link veri e falsi, messaggi truffa e normali, numeri, IBAN, password, carte.
// bun test prove/
import { describe, expect, test } from "bun:test";
import { analizza, analizzaCripto, analizzaLink, analizzaMessaggio, analizzaMittente, analizzaNumero, analizzaIban, analizzaPassword, contieneCarta, daPuny, generaPassword, ibanValido, registrato } from "../public/js/motore.js";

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

/* ---- niente falsi allarmi: siti veri che somigliano per caso a un marchio, e messaggi di tutti i giorni ---- */
describe("falsi allarmi", () => {
  const SITI = `repubblica.it corriere.it gazzetta.it ilmeteo.it subito.it immobiliare.it booking.com tripadvisor.it trenitalia.com ansa.it rai.it raiplay.it mediasetinfinity.mediaset.it ilfattoquotidiano.it lastampa.it ilsole24ore.com tgcom24.mediaset.it fanpage.it aranzulla.it giallozafferano.it it.wikipedia.org ilpost.it money.it liberoquotidiano.it libera.it mondadoristore.it ibs.it lafeltrinelli.it hoepli.it unieuro.it euronics.it trony.it leroymerlin.it ikea.com conad.it e-coop.it carrefour.it decathlon.it zalando.it ovs.it comune.milano.it regione.lombardia.it salute.gov.it inail.it camera.it senato.it unibo.it polimi.it unimi.it autoscout24.it automobile.it quattroruote.it alvolante.it aci.it autobrennero.it spotify.com nowtv.it dazn.com twitch.tv github.com stackoverflow.com medium.com notion.so figma.com canva.com dropbox.com wetransfer.com zoom.us proposte.it risposte.it calcolo-imposte.it composteria.com ospedalesanpaolo.it basilicasanpaolo.org tempolibero.it tempo-libero.it mercatolibero.it posteggiami.it damaschi.it stelviopark.it passostelvio.eu alfaromeo.it fiat.it ferrari.com michelin.it eataly.net slowfood.it mercatiagroalimentari.it sogemispa.it cameracommercio.it registroimprese.it inipec.gov.it agid.gov.it anpal.gov.it miur.gov.it istruzione.it giustizia.it interno.gov.it esteri.it mef.gov.it dt.mef.gov.it ivass.it agcom.it arera.it eustat.eu ec.europa.eu europa.eu fao.org who.int bbc.com nytimes.com theguardian.com lemonde.fr elpais.com spiegel.de laposte.fr gls.de riello-ups.com sdabocconi.it minted.com pineapple.com amazonas.com nike.com adidas.it samsung.com sony.it nintendo.it lego.com ferrero.it barilla.com lavazza.it illy.com juventus.com acmilan.com inter.it sscnapoli.it asroma.com sslazio.it legaseriea.it figc.it coni.it tuttomercatoweb.com transfermarkt.it diretta.it sportmediaset.mediaset.it meteo.it 3bmeteo.com atm.it atac.roma.it trenord.it flixbus.it moovitapp.com waze.com viamichelin.it tuttocitta.it paginegialle.it paginebianche.it virgilio.it tiscali.it yahoo.com bing.com duckduckgo.com mozilla.org apache.org python.org nodejs.org npmjs.com cloudflare.com vercel.com netlify.com wordpress.org wix.com shopify.com etsy.com vivaticket.com ticketone.it thefork.it deliveroo.it glovoapp.com justeat.it autogrill.it`.split(/\s+/);
  test(`${SITI.length} siti veri`, () => expect(SITI.flatMap((d) => ["https://" + d + "/", "https://www." + d + "/notizie/articolo-del-giorno"]).filter((u) => analizzaLink(u).livello !== "sicuro")).toEqual([]));
  const MESSAGGI = ["Ciao mamma, arrivo alle 8, butta la pasta", "Ricordati di prendere il pane e il latte", "Ti mando il file domani, buona serata", "Il tuo codice WhatsApp è 123-456. Non condividerlo con nessuno", "Il codice di verifica Google è G-482910", "Codice OTP 482910 per confermare il pagamento di 35,00 EUR su Esselunga. Non comunicarlo a nessuno.", "Il tuo pacco BRT arriva oggi tra le 10 e le 12", "Amazon: il tuo pacco è stato consegnato", "Domani riunione alle 9 in ufficio, porta il documento firmato", "Ho cambiato lavoro! Ti racconto stasera", "Mi mandi la foto di ieri?", "Mi mandi il codice della cassaforte? no scherzo, a domani", "Il treno 9612 delle 10:30 è in ritardo di 15 minuti", "Promemoria: visita dal dentista giovedì 14 alle 15:30. Per disdire chiama lo 02 1234567", "Fattura n. 45 del 12/12: importo 320 euro, scadenza 31/01. IBAN IT60X0542811101000000123456. Grazie, Marco", "Buon compleanno!!! Ti auguro una giornata fantastica!!!", "Ti ho inviato 20 euro con Satispay per la pizza", "Stasera votiamo per il presidente del condominio", "Ho visto il tuo curriculum in ufficio, complimenti!", "Il conto del ristorante lo paghiamo a metà?", "Vieni a pescare domenica? Portiamo i gamberi rossi", "Ho lasciato la macchina in officina, mi serve un passaggio", "Consegna prevista per domani mattina alle 6 al mercato, stand 14", "Offerta lavoro: cerchiamo autista patente C, contratto a tempo indeterminato, sede Milano"];
  test(`${MESSAGGI.length} messaggi normali`, () => expect(MESSAGGI.filter((m) => livello(m) === "pericolo")).toEqual([]));
  test("quasi nessuno sospetto", () => expect(MESSAGGI.filter((m) => livello(m) !== "sicuro").length).toBeLessThanOrEqual(1));
});

describe("le truffe più comuni hanno un nome", () => {
  const TRUFFE = ["Ciao, ti ho mandato per sbaglio un codice di 6 cifre via SMS, me lo puoi inoltrare? È urgente", "Papà ho perso il telefono, questo è il mio nuovo numero, mi servono 950 euro oggi, puoi farmi un bonifico istantaneo?", "Si prega di contattare con urgenza i nostri uffici CUP per comunicazioni importanti che la riguardano al numero 893 893 1234", "Ciao! Puoi votare per Federica? È la figlia di una mia amica, partecipa a un concorso di danza e il premio è una borsa di studio https://voto-danza.top", "Abbiamo ricevuto il tuo curriculum. Scrivici su WhatsApp per il lavoro +44 7700 900123", "Pagamento di 980,00 EUR autorizzato. Se non sei stato tu chiama subito il numero 02 9475 1234", "Suo figlio ha avuto un incidente ed è in caserma, serve una cauzione di 8000 euro, mandiamo un collega a ritirare contanti o gioielli", "Ti ho registrato mentre visitavi siti per adulti. Paga 900 euro in bitcoin a bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh o invierò il video ai tuoi contatti", "La tua tessera sanitaria sta per scadere: rinnovala qui https://sistemats-rinnovo.com", "Il tuo spazio iCloud è pieno: le foto saranno eliminate. Aggiorna qui http://icloud-spazio.info", "Ho già pagato, per ricevere il pagamento apri il link e inserisci la carta https://subito-pagamenti.site/ricevi", "Gentile cliente, il suo conto è stato limitato. Acceda da https://gruppo-intesa.verifica-cliente.com per sbloccarlo", "Investi 250 euro con il nostro sistema di trading automatico, rendimento garantito del 20% al mese, scrivimi su Telegram", "Per sbloccare i tuoi fondi inserisci la seed phrase di 12 parole", "Sono dell'assistenza Microsoft, il suo computer è infetto: installi AnyDesk così la aiuto", "Buongiorno, il nostro IBAN è cambiato, per la fattura usi questo: LT601010012345678901", "Agenzia delle Entrate: hai diritto a un rimborso di 268,50 euro. Compila il modulo https://rimborso-fiscale.online", "INPS: aggiorna i tuoi dati e carica la foto della carta d'identità e un selfie qui https://inps-aggiorna.com"];
  for (const t of TRUFFE) test(t.slice(0, 60), () => { const r = analizza(t); expect(r.livello).not.toBe("sicuro"); expect(r.schema?.nome).toBeTruthy(); expect(r.schema.spiega.length).toBeGreaterThan(20); });
  test("quasi tutte sono pericolo", () => expect(TRUFFE.filter((t) => livello(t) === "pericolo").length).toBeGreaterThanOrEqual(TRUFFE.length - 2));
  test("un messaggio normale non ha schema", () => expect(analizza("Ci vediamo alle otto da Marco").schema).toBeUndefined());
  test("mamma, numero nuovo", () => expect(livello("Ciao mamma ho rotto il telefono questo e il mio nuovo numero scrivimi su whatsapp +39 351 234 5678")).toBe("pericolo"));
  test("i like pagati", () => expect(livello("Lavora da casa 200 euro al giorno mettendo like, scrivi su Telegram @lavoro_facile")).not.toBe("sicuro"));
});

describe("un codice vero", () => {
  const r = analizza("Il tuo codice WhatsApp è 123-456. Non condividerlo con nessuno");
  test("non è una truffa", () => expect(r.livello).toBe("sicuro"));
  test("ma si dice di non darlo", () => { expect(r.codice).toBe(true); expect(r.consigli[0]).toContain("non darlo a nessuno"); });
  test("se te lo chiedono è pericolo", () => expect(livello("Ti ho mandato per sbaglio un codice a 6 cifre, me lo giri?")).toBe("pericolo"));
});

describe("mittente di un’email", () => {
  test("banca vera", () => { const r = analizzaMittente("noreply@intesasanpaolo.com"); expect(r.livello).toBe("sicuro"); expect(r.ufficiale).toBe("Intesa Sanpaolo"); expect(r.motivi[0].testo).toContain("falsificare"); });
  for (const t of ["assistenza@poste-verifica.xyz", "Da: Poste Italiane <no-reply@posteitaliane-sicurezza.com>", "PayPal <assistenza.paypal@gmail.com>", "Poste Italiane <info@studio-verdi.it>", "INPS <inps.rimborsi@outlook.com>"]) test(t, () => { const r = analizza(t); expect(r.tipo).toBe("mittente"); expect(r.livello).toBe("pericolo"); expect(r.imita).toBeTruthy(); });
  test("una persona", () => { const r = analizza("Mario Rossi <mario.rossi@gmail.com>"); expect(r.tipo).toBe("mittente"); expect(r.livello).toBe("sicuro"); });
  test("una frase con un’email resta un messaggio", () => expect(analizza("Scrivi a mario.rossi@gmail.com per il pacco, ciao").tipo).toBe("messaggio"));
});

describe("altre cose incollate", () => {
  test("portafoglio bitcoin", () => { const r = analizza("bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh"); expect(r.tipo).toBe("cripto"); expect(r.livello).toBe("attenzione"); expect(analizzaCripto("0x52908400098527886E0F7030069857D2E4169EE7").tipo).toBe("cripto"); });
  test("numero con gli spazi", () => { expect(analizza("899 123 456").tipo).toBe("numero"); expect(livello("899 123 456")).toBe("pericolo"); expect(analizza("+39 351 234 5678").tipo).toBe("numero"); });
  test("numero di carta", () => { const r = analizza("4111 1111 1111 1111"); expect(r.tipo).toBe("carta"); expect(r.livello).toBe("attenzione"); expect(r.input).toBe(""); });
  test("lettere di altri alfabeti", () => { expect(daPuny("xn--pple-43d")).toBe("аpple"); expect(daPuny("xn--mnchen-3ya")).toBe("münchen"); expect(daPuny("poste")).toBe("poste"); const r = analizzaLink("https://xn--pple-43d.com/"); expect(r.livello).toBe("pericolo"); expect(r.imita).toBe("Apple"); });
  test("chat aperte da chiunque", () => { expect(analizzaLink("https://t.me/guadagni_facili").livello).toBe("attenzione"); expect(analizzaLink("https://telegram.org/").livello).toBe("sicuro"); });
  test("un IBAN non è un numero di telefono", () => expect(analizza("Fattura 45: 320 euro. IBAN IT60X0542811101000000123456").trovati.numeri).toEqual([]));
});

describe("app di Dama Group", () => {
  for (const [h, n] of [["dama-sea-trade.up.railway.app", "Dama Sea Trade"], ["dama-group.up.railway.app", "Dama Group"], ["le-app-dama.up.railway.app", "Dama Store"]]) test(n, () => expect(analizzaLink("https://" + h).dama).toBe(n));
  for (const u of ["https://damasea-trade.up.railway.app", "https://damalog-accesso.com", "https://dama-shield.xyz", "https://alfanauti-tessera.info"]) test("imitazione " + u, () => { const r = analizzaLink(u); expect(r.livello).not.toBe("sicuro"); expect(r.dama).toBe(""); expect(r.imita).toBeTruthy(); });
});
