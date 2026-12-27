/* Dama Work: il cartellino da timbrare, la settimana da contare e i messaggi WhatsApp che diventano ore. */
import { scrivi, type Pagina, type Sito } from "../comune.ts";

export const sito: Sito = {
  k: "work", via: "/work", css: "work", nome: "Dama Work", titolo: "Dama Work: ore, turni e ferie della squadra", tema: "#14110a", largo: [760, 191], app: "https://dama-work-production.up.railway.app",
  descr: "Entri ed esci con un tocco, e le ore si contano da sole. Una scheda a testa con ferie e paga, turni e ore che arrivano anche dal gruppo WhatsApp.",
  riga: '<img src="/m/work/riga.webp" alt="Dama Work" width="760" height="191">',
  voci: [["/work#settimana", "Conta le ore"], ["/work#gruppo", "Da WhatsApp"], ["/work#app", "L’app"]], azione: ["https://dama-work-production.up.railway.app", "Apri l’app"],
};
const GIORNI = ["Lunedì", "Martedì", "Mercoledì", "Giovedì", "Venerdì", "Sabato", "Domenica"], ESEMPIO = [8, 8, 7.5, 8, 6, 0, 0];

export function home(): Pagina {
  return {
    js: ["work"],
    corpo: `<section class="apri"><div class="dentro"><div class="testo"><h1>Timbra con un dito</h1><p class="sotto">Ore, turni e ferie di tutta la squadra, contati da soli.</p><div class="tasti"><a class="b primo grande" href="${sito.app}">Apri Dama Work</a></div></div>
<div class="scena"><img class="mr" src="/m/work/mr-dama.webp" alt="Mr Dama con l’orologio in una mano e la cartellina delle ore nell’altra" width="781" height="1000" fetchpriority="high">
<div class="cartellino" id="cartellino"><p class="nome">Il tuo cartellino</p><dl><div><dt>Entrata</dt><dd id="entrata">--:--</dd></div><div><dt>Uscita</dt><dd id="uscita">--:--</dd></div><div class="tot"><dt>Totale</dt><dd id="totale">0:00:00</dd></div></dl><button type="button" id="timbra">Entra</button></div></div></div></section>
<section class="settimana" id="settimana"><div class="dentro"><h2>Quanto fa la settimana?</h2><p>Metti le tue ore: il conto resta su questa pagina.</p><form id="conto"><ol>${GIORNI.map((g, i) => `<li><span id="g${i}">${g}</span><span class="passi"><button type="button" data-passo="-0.5" aria-label="${g}: mezz’ora in meno">−</button><output data-ore="${ESEMPIO[i]}">${ESEMPIO[i]}</output><button type="button" data-passo="0.5" aria-label="${g}: mezz’ora in più">+</button></span><i style="--h:${ESEMPIO[i] / 12}" aria-hidden="true"></i></li>`).join("")}</ol>
<div class="somma" aria-live="polite"><label><span>Paga all’ora</span><span class="cella"><input id="paga" type="text" inputmode="decimal" autocomplete="off" value="9,50"><i>€</i></span></label><p><span id="oreT">37 h 30</span><strong id="euroT">356,25 €</strong></p><small>Lordo o netto lo decidi tu: moltiplica le ore per la cifra che scrivi. Straordinari e trattenute non sono contati.</small></div></form></div></section>
<section class="gruppo-w" id="gruppo"><div class="dentro"><div><h2>Le ore scritte in chat diventano ore vere</h2><p>La squadra scrive gli orari nel gruppo WhatsApp, come ha sempre fatto. Incolli il messaggio e l’app li mette al posto giusto. Prova a cambiarlo.</p></div><div class="prova"><label class="nascosto" for="chat">Un messaggio con gli orari</label><textarea id="chat" rows="5" spellcheck="false">Luca 8-12 13-17
Marta 7:30-15
Gianni 9-13 e 15-19.30
Sara riposo</textarea><table id="letti" aria-live="polite"><thead><tr><th scope="col">Chi</th><th scope="col">Orario</th><th scope="col">Ore</th></tr></thead><tbody></tbody></table></div></div></section>
<section class="app" id="app"><div class="dentro"><h2>Una scheda a testa</h2><figure><img src="/m/work/schermata-1.webp" alt="Le ore di oggi, con il tasto per entrare" width="600" height="1298" loading="lazy"><figcaption>Le ore di oggi</figcaption></figure><figure><img src="/m/work/schermata-2.webp" alt="Le schede di Luca, Marta e Gianni con le ore del mese" width="600" height="1298" loading="lazy"><figcaption>Ogni persona, il suo mese</figcaption></figure><figure><img src="/m/work/schermata-3.webp" alt="La parte ittica con le aste e i lotti" width="600" height="1298" loading="lazy"><figcaption>E per chi vende pesce, le aste</figcaption></figure></div></section>
${scrivi(sito, { titolo: "Quanti siete in squadra?", testo: "Dicci che lavoro fate e come segnate le ore adesso: ti aiutiamo a partire.", tasto: "Manda il messaggio", esempio: "Siamo in sei, oggi segniamo le ore su un foglio…" })}`,
  };
}

