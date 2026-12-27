/* Privacy e condizioni dei siti: solo quello che i siti fanno davvero. */
import { e, type Pagina } from "../comune.ts";

const chi = (s: Record<string, string>) => { const l = [s.titolare, s.indirizzo, s.piva && `P. IVA ${s.piva}`].filter(Boolean).join(", "); return `<b>${e(s.nome || "Dama Group")}</b>${l ? ` (${e(l)})` : ""}`; };
const come = (s: Record<string, string>) => (s.email ? `scrivi a <a href="mailto:${e(s.email)}">${e(s.email)}</a> o usa il modulo in fondo alla <a href="/#scrivi">pagina iniziale</a>` : `usa il modulo in fondo alla <a href="/#scrivi">pagina iniziale</a>`);
const cassa = (t: string, x: string) => `<section class="regola-p"><div class="dentro"><h1>${t}</h1>${x}</div></section>`;

export const privacy = (s: Record<string, string>): Pagina => ({
  titolo: "Privacy dei siti", descr: "Quali dati usano i siti di Dama Group, perché e per quanto tempo.", classe: "interna",
  corpo: cassa("Privacy", `<p>Vale per questi siti: Dama Group, Dama Zampa, Dama Sea Trade, DamaLog e Dama Work. Ogni app e ogni negozio ha la sua pagina sulla privacy, al suo indirizzo. Ultimo aggiornamento: 27 dicembre 2026.</p>
<h2>Di chi sono i siti</h2><p>Sono di ${chi(s)}, che è anche il titolare del trattamento. Per ogni domanda ${come(s)}.</p>
<h2>I dati che usiamo</h2><ul><li><b>Se ci scrivi:</b> il nome, l’email o il telefono e il messaggio. Servono solo a risponderti.</li><li><b>Quante pagine si vedono:</b> contiamo quante volte si apre un sito in un giorno. È solo un numero: non registriamo chi sei, da dove arrivi o che cosa guardi.</li><li><b>L’indirizzo di rete:</b> il server lo usa per qualche minuto per fermare chi manda troppe richieste. Non lo conserviamo.</li><li><b>I conti che fai sulle pagine</b> (viaggio, ore, prezzi, firma di prova) restano sul tuo telefono.</li></ul>
<h2>Cookie</h2><p>Questi siti non usano cookie, pubblicità o strumenti che ti seguono altrove.</p>
<h2>Chi vede i messaggi</h2><p>Solo chi gestisce Dama Group. I messaggi stanno sul server dei siti, ospitato da Railway ${/^europe/.test(process.env.RAILWAY_REPLICA_REGION || "") ? "in Europa" : "negli Stati Uniti"}, con collegamento cifrato e una copia di sicurezza al giorno.</p>
<h2>Per quanto tempo</h2><p>Un messaggio chiuso si cancella da solo dopo 180 giorni. Dalle copie di sicurezza sparisce entro altri 14 giorni di attività del sito. Se vuoi che lo cancelliamo prima, scrivici.</p>
<h2>I tuoi diritti</h2><p>Puoi chiedere di vedere, correggere, ricevere o cancellare i tuoi dati, e puoi opporti al loro uso. Se pensi che qualcosa non vada puoi rivolgerti al Garante per la protezione dei dati personali (garanteprivacy.it).</p>`),
});

export const condizioni = (s: Record<string, string>): Pagina => ({
  titolo: "Condizioni dei siti", descr: "Le regole per usare i siti di Dama Group.", classe: "interna",
  corpo: cassa("Condizioni", `<p>Poche righe, scritte per farsi capire. Ultimo aggiornamento: 27 dicembre 2026.</p>
<h2>Di chi è quello che vedi</h2><p>Nomi, loghi, personaggi, disegni, testi e programmi sono di ${chi(s)} e non si possono copiare o rivendere senza permesso. Le foto dei pesci sono dei loro autori, indicati in ogni scheda, con licenze libere.</p>
<h2>Informazioni e conti</h2><p>I conti di viaggio, ore e prezzi sono un aiuto e partono dai numeri che scrivi tu. Per i tempi di guida fa fede il tachigrafo. Il controllo del pesce non sostituisce chi lo ha in mano. I prezzi di Dama Zampa sono di partenza e si confermano al momento dell’appuntamento.</p>
<h2>Richieste e appuntamenti</h2><p>Mandare un messaggio non conferma un appuntamento o un acquisto: vale la risposta che ricevi.</p>
<h2>Quando qualcosa non va</h2><p>Facciamo il possibile perché i siti siano sempre accesi e corretti, ma non possiamo garantirlo in ogni momento. Se trovi un errore, ${come(s)}.</p>
<h2>Legge</h2><p>Vale la legge italiana. Restano sempre validi i diritti che la legge dà ai consumatori.</p>`),
});
