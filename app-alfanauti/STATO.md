# Alfanauti Club: stato dell'app

App del club di appassionati Alfa Romeo di Dama (Manuel). Nata il 19/12/2026 dal "Piano del club 2027" e dalla "Guida dell'alfista".

- **Online**: https://alfanauti-club.up.railway.app
- **Cambio di indirizzo, senza reinstallare niente**: su Railway si *aggiunge* il dominio nuovo al servizio (Settings, Networking, Custom Domain) e quello vecchio **non si toglie mai**. L'app riconosce da sola il dominio nuovo al primo accesso (`in_indirizzi`, in `insieme.mjs`), lo usa nelle email e in «È l'app vera?», avvisa lo staff; chi l'ha già sul telefono non deve fare niente. Se un giorno cambia il servizio, il nome `….up.railway.app` vecchio va dato al servizio nuovo.
- **Codice**: deposito `realdama/dama-up`, ramo `claude/alfanauti-club`, cartella `app-alfanauti/`. Il ramo contiene solo quest'app.
- **Server**: Railway, progetto `alfanauti-club` (ea1b9204-49ef-477b-aee6-4f580627d866), servizio `app` (fc8277cd-f963-431c-9fce-344d526bf846), Amsterdam, volume `alfanauti-dati` su `/data`. Ogni push sul ramo pubblica da solo: dopo ogni push controllare che il deploy parta e che `/version.json` cambi.
- **Installa** (`public/js/installa.js`): il foglio con i passi giusti per il telefono che si ha in mano. È lo stesso file in tutte le app Dama: non si modifica. Si apre dalla pagina «App e suoneria del club» e con `/?installa`.
- **I telefoni si aggiornano da soli** in pochi secondi, senza reinstallare. Chi sta scrivendo si aggiorna quando cambia pagina.
- **Sincronizzazione**: dal vivo (canale `/api/flusso`); se il canale cade, ogni minuto l'app rilegge i dati (risposta 304 se non è cambiato nulla) e controlla la versione.
- **Resoconto ogni 3 ore**: `GET /api/stato?k=<STATUS_KEY>` (variabile Railway `STATUS_KEY`; senza variabile risponde 404). Solo numeri: iscritti, soci, richieste aperte, tessere da collegare, ordini da verificare, messaggi non letti, errori delle ultime 24 ore, ultima copia di sicurezza, integrità del database.

- **Centrale delle app** (dentro Stelvio): `/api/centrale` con la variabile `CENTRALE_KEY`, uguale in tutte le app. Solo numeri, copia e riavvio.
- **Officina e club** (dalla 10.1): dieci funzioni in `public/js/attrezzi.js` sulla cassetta comune (`cassetta.ts`, `public/js/cassetta.js`, tabella `cassetta`). Libretto, pieni, scadenze, gomme e collezione sono personali; strade, officine, mercatino, passaggi e sondaggi li vedono tutti gli iscritti e li cambia solo chi li ha scritti (o lo staff). Chi elimina l'iscrizione porta via tutto.
- **Numero massimo di iscritti**: 20 per scelta di Dama (23/12/2026). Lo cambia il Presidente in Plancia, Impostazioni.

Il deposito è pubblico: mai password, codici, dati dei soci o variabili in questi file.

## Com'è fatta

| File | Cosa fa |
|---|---|
| `server.ts` | Server Bun + SQLite: accessi, tessere, pagamenti, ordini, timbri, foto, copie di sicurezza, aggiornamenti dal vivo |
| `public/js/club.js` | Tessere, kit, sconti, regole, tappe e gadget di partenza (usato anche dal server) |
| `public/js/storia.js` | Testi della Storia: 48 tornanti, 42 modelli, corse, motori, quiz |
| `public/js/grafica.js` | Tessere, divise, gadget, strumenti, timbri, icone, QR: tutto disegnato in SVG |
| `public/js/viste.js` | Le pagine |
| `public/js/plancia.js` | Plancia del Presidente e dello staff |
| `public/js/app.js` | Navigazione, comandi, moduli, sincronizzazione |
| `public/js/strada.js` | La strada a tornanti con il biscione |
| `public/js/lettore.js`, `jsqr.js` | Lettore dei QR con la fotocamera |
| `public/css/app.css` | Stile. Colori dal logo e dal tramonto della foto di Dama |
| `public/sw.js` | Funzionamento senza rete |
| `scudo.mjs`, `gruppo.mjs`, `gruppo.js`, `gruppo.svg` | Dama Shield e Dama Group: gli stessi file in tutte le app Dama, non si cambiano solo qui |
| `gruppo-testi.mjs` | I testi della privacy e delle condizioni che valgono solo per il club |
| `public/js/societa.js` | Collega le finestre di Dama Group al club |

Le modifiche fatte dall'app (tappe, prezzi, quote, testi, partner) stanno nell'archivio sul volume: i file `club.js` servono solo alla prima accensione.

## Regole da tenere

- Sotto la foto di Dama resta la frase «Il vostro Dama, il vostro Presidente».
- Si usa solo il logo nuovo del club (lettere cromate, montagna ad A, luna rossa, biscione, 2030). Mai il logo Alfa Romeo: il club è indipendente.
- Costi interni e margini del piano non si mettono nell'app.
- Gli sconti dei partner valgono solo nei negozi inseriti in «Vantaggi».
- Storia: solo fatti verificati, leggende indicate come tali.
- Testi: frasi semplici, niente maiuscole per gridare.

## Pagamenti

PayPal.Me `@manueldesio` (si cambia in Plancia, Impostazioni). L'app apre PayPal con l'importo giusto e dà un codice da scrivere nella nota. Non riceve conferme da PayPal: il socio tocca «Ho pagato», il Presidente controlla e conferma. Stati della tessera: attesa (solo Racing), dapagare, verifica, attiva. Stati degli ordini: prenotato, dapagare, verifica, pagato, consegnato.

## Presidente

Si iscrive come tutti, poi in Profilo scrive il codice di attivazione (una volta sola). Il server conosce solo l'impronta del codice, nella variabile `CODICE_PRESIDENTE_HASH` (sha256 del codice, maiuscolo, solo lettere e numeri). Per dare la carica a un'altra persona, o se il Presidente perde l'accesso: nuovo codice, nuova impronta nella variabile, e chi lo scrive diventa Presidente.

## Tessere fatte dal Presidente

In Plancia, «Fai una tessera»: nome, tipo, numero (vuoto = primo libero), quanto ha pagato, telefono facoltativo. Il server dà un codice di 8 caratteri (tabella `pronte`). Il socio apre il link `/#/collega/CODICE` (o scrive il codice in Tessera, «Hai un codice tessera dal Presidente?»), accede o si iscrive, e la tessera passa sul suo profilo, attiva, con il numero scelto. La quota conta in cassa dal giorno in cui è stata fatta. Dalla tessera pronta: WhatsApp, condividi, copia, nuovo codice, elimina.

## Foto della prima pagina

`public/img/direttivo2-*.webp` (1280, 1920, 2800; dal 23/12/2026, prima `direttivo-*`): la locandina del direttivo (Ciminiera vicepresidente, Dama presidente, Cecco presidente onorario) ingrandita x2 con Real-ESRGAN, volti resi più realistici con GFPGAN v1.4 (stessa persona, solo resa fotografica), logo vero del club intero sopra la targa DAMA (prima la targa copriva «CLUB»), scritta «LUNA ROSSA» corretta sull'Alfa a destra, targa di Cecco «PRESIDENTE ONORARIO» (Montserrat Italic). Sul telefono la foto si vede intera, nomi compresi. Volti ritagliati per «Chi lo guida»: `presidente-2.webp`, `cecco.webp`, `ciminiera.webp`. Le foto in `/img/` restano in cache un anno: per cambiarle usare un nome nuovo.

## Musica e cariche

Pulsante musica e suoni nella testata (dal 10.4 è quello comune di `insieme.js`): `public/sportivo.m4a`, giro di 64 battute (30,7 s) da «Sports Highlights» di Ahjay Stelino (Mixkit, Mixkit Stock Music Free License, niente crediti obbligatori), -13 LUFS. Il file ha 0,5 s prima e dopo il giro: il player suona da `loopStart` 0,5 a `loopEnd` 31,21848, così non si sente lo stacco. La suoneria scaricabile resta `tricolore-suoneria.m4a`.
Cariche (Plancia, Impostazioni): Presidente, Presidente onorario, Vicepresidente, Tesoriere, Segretario. Il 23/12/2026 una migrazione una tantum (`cariche-onorario-v1`) ha aggiunto Cecco presidente onorario e Ciminiera vicepresidente se il posto era vuoto, senza toccare gli altri nomi.

## Notifiche sul telefono

Dal 23/12/2026. Ognuno le attiva dal Profilo («Notifiche sul telefono», con «Manda una prova»), una volta per telefono o browser; su iPhone solo con l'app messa sulla schermata Home (iOS 16.4 o più). Arrivano per: nuova tappa, data fissata o cambiata, tappa annullata (a tutti tranne chi la salva); avviso in bacheca (a tutti, o solo ai soci se l'avviso è per i soci); messaggio del Presidente al socio e messaggio del socio allo staff; domanda approvata, tessera attiva, pagamento non arrivato.
`notifiche.ts`: Web Push standard (cifratura aes128gcm RFC 8291, controllata col vettore di prova ufficiale; firma VAPID RFC 8292) senza librerie. La chiave VAPID nasce al primo avvio e sta nel database sul volume (`meta` vapid-v1), mai nel deposito. Iscrizioni nella tabella `push`, al massimo 8 per persona, accettate solo verso i servizi dei browser (Google, Mozilla, Apple, Microsoft). Un telefono che risponde 404/410 o sbaglia 5 volte viene dimenticato. Uscendo dall'app la notifica si toglie da quel telefono. Il resoconto `/api/stato` riporta telefoni iscritti, notifiche mandate e fallite (solo numeri).

## Rifiniture 10.2 (23/12/2026)

- Testata piena quando si scorre (`body.scorsa`, in `app.js`): niente passa più sotto l'orologio. Sul telefono la testata della home è fissa.
- Colori: montagne visibili anche di notte e di sera, tramonto fisso in fondo alla pagina (`body::before`), riquadro della curiosità in home con il
  tramonto (prima una regola in `app.js` lo rendeva quasi nero), icone rosse negli elenchi.
- Confronto delle tessere (`.tab.confronto`): sul telefono sta tutto nello schermo, nomi in verticale e intestazione che resta ferma.
- `prove/flusso2.mjs` aggiornato ai testi attuali (senza rete, password sbagliata): 30 su 30.

## Prove

Cartella `prove/`: `avvia.sh <porta> <cartella dati>` accende un server di prova; `flusso.mjs` e `flusso2.mjs` provano tutto con Presidente e soci dal vivo; `safari.mjs` usa il motore di Safari; `lettore.mjs` usa una fotocamera finta; `accessibile.mjs` controlla la leggibilità; `notifiche.mjs` prova le notifiche con un finto servizio push che controlla la firma e decifra (avvio: `PUSH_PROVA=http://localhost:4399/ prove/avvia.sh 4330 <cartella vuota>`). Servono Playwright e Chrome.

`node prove/societa.mjs` (circa 5 secondi, accende da solo il suo server) prova scudo, pagine di Dama Group, avvisi, segnalazioni, persone bloccate, iscrizione eliminata e riavvio.

Le password e il codice scritti nelle prove valgono solo sul server di prova.

## Idee per dopo

Album foto dei raduni, conferma automatica dei pagamenti (serve un conto PayPal Business del club), dominio proprio.

## Vocali 10.3 (24/12/2026)

Messaggi vocali in chat: `vocali.mjs` (server) e `vocali.js` (telefono), uguali in Zampa, Alfanauti e Dama Work. File in `DATA_DIR/vocali`, fuori dalle copie di sicurezza; li sente solo chi è entrato: il socio di quella conversazione e lo staff. Tabella `vocali`. Chi elimina l’account elimina subito anche i suoi.

## Profilo, suoni, colori, password 10.4 (24/12/2026)

File comuni a tutte le app Dama, da non cambiare solo qui: `insieme.mjs` (server), `public/js/insieme.js` e `public/js/colori.js` (pagina). Di Alfanauti sono `public/js/avvio.js` (colori e stile delle finestre), `public/js/profilo.js` (collega le finestre al club) e `public/css/colori.css`.

- **Profilo**: si apre toccando l'avatar in alto. Foto (scatta o scegli, sposta e ingrandisci), musica, suoni al tocco, colori, telefoni collegati, cambio password, «Riconosci l'app vera», esci.
- **Musica e suoni** partono da soli al primo tocco, bassi e nel rispetto del tasto silenzioso; l'altoparlante in alto spegne tutto e il telefono se lo ricorda. Si fermano mentre si registra o si ascolta un vocale o la suoneria.
- **Colori**: la finestra scrive `d10.colori`, che viaggia con la cassetta degli attrezzi e segue la persona su ogni telefono. Con i colori di serie l'app è identica a prima: in `app.css` ogni colore è `var(--nome,valore di sempre)`. Restano fissi per tutti: luna rossa, asfalto, epoche della storia, disegno delle tessere.
- **Password dimenticata**: la persona scrive chi è e l'email dove vuole le istruzioni; lo staff riceve una notifica (`#/profilo/richieste`), tocca «Prepara le istruzioni» e trova l'email già scritta con un codice che vale 2 giorni e una volta sola. L'app non spedisce email da sola. Chi risponde sta nella variabile Railway `RESET_EMAIL`, mai nel deposito. Lo staff non può ripristinare il profilo del Presidente: ci pensa il Presidente da un suo telefono, o il codice di emergenza (`RIENTRO_HASH`, sha256 del codice di 8 caratteri in maiuscolo senza trattino).
- **Sicurezza**: password facili rifiutate, avviso a ogni accesso da un telefono nuovo, elenco dei telefoni con Scollega (toglie anche le notifiche di quel telefono), avviso prima di aprire siti sconosciuti, avviso rosso sulle copie dell'app.
- `RELEASE` in cima a `server.ts` è la versione che si legge ovunque.

## 1.0 definitiva (25/12/2026)

La numerazione riparte da qui perché l'app è finita: i telefoni si aggiornano guardando l'impronta dei file, non il numero.

- **Dama Shield** (`scudo.mjs`): ferma chi manda troppe richieste o prova password a raffica; chi è già entrato ha un conto suo e continua. Da un telefono già usato con quel profilo i tentativi si contano a parte, così un estraneo non può chiudere fuori un socio. Troppe richieste ferme in un minuto: notifica allo staff.
- **Dama Group** (`gruppo.mjs`, `gruppo.js`): pagine `/privacy`, `/condizioni`, `/assistenza` (anche da fuori) e finestra «App di proprietà di Dama Group» in fondo alle pagine, nel menu, nel Profilo e in `#/profilo`. Il vecchio `#/privacy` apre la finestra. I testi del club sono in `gruppo-testi.mjs`; titolare e contatto scritti in Plancia compaiono lì.
- **Segnala e blocca**: auto del garage e voci di «Officina e club» degli altri si segnalano e la persona si può bloccare (sparisce solo per chi la blocca). I messaggi tra socio e club si copiano e si segnalano, senza blocco. Le parole offensive diventano asterischi, si può spegnere. La risposta di Dama Group arriva in «Le mie segnalazioni» (`#/profilo/segnalazioni`).
- **Elimina l'iscrizione**: dal Profilo o dalla finestra, con la password. Spariscono tutte le righe della persona, foto, vocali e quello che resta sul telefono; resta solo l'importo delle quote. Il Presidente non si elimina da qui.
- **Collegamento con l'app Dama Group**: `/api/gruppo` con la variabile Railway `GRUPPO_KEY` (senza chiave risponde 404). Solo numeri, mai nomi; da lì si possono chiedere copia, riavvio, scudo forte e avvisi a tutti.
- La copia di sicurezza si scrive prima in un file provvisorio e poi prende il suo nome: se si interrompe, quella di prima resta buona.

## Stelvio collegato (27/12/2026)

- `collegata.ts`: Stelvio può vedere le prossime tappe, la segreteria (tessere, ordini, messaggi da leggere, password da rifare) e la cassa. Non può fare niente. Mai telefoni, email o testo dei messaggi.
- Lo collega solo il Presidente: Profilo, «App collegate», codice di Stelvio e password. Si toglie da qui o da Stelvio. Se non è più Presidente il collegamento cade da solo.
- `legame.mjs` e `public/js/legame.js` sono uguali in tutte le app Dama: non si cambiano solo qui. Qui resta solo l'impronta della chiave (`lg_legami`).
