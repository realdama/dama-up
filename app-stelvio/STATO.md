# Stelvio Concierge — stato del progetto

Maggiordomo personale: agenda, promemoria, medicine, note, scadenze, spesa, chat, vocali, Siri, calendario iPhone, notifiche.

- Indirizzo: https://stelvio-production.up.railway.app — Railway, progetto `stelvio-5`, servizio `stelvio`, volume `/data`.
- **Cambio di indirizzo, senza reinstallare niente**: su Railway si *aggiunge* il dominio nuovo al servizio (Settings → Networking → Custom Domain) e quello vecchio **non si toglie mai**. L'app riconosce da sola il dominio nuovo al primo accesso (`in_indirizzi`, in `insieme.mjs`), lo usa nelle email e in «L’app vera», avvisa chi la gestisce; chi l'ha già sul telefono non deve fare niente. Se un giorno cambia il servizio, il nome `….up.railway.app` vecchio va dato al servizio nuovo.
- Codice: cartella `app-stelvio/`, ramo `claude/beautiful-fermat-ytqx43`. Un push ricostruisce l'app; i telefoni si aggiornano da soli entro circa 10 secondi.
- Versione attuale: la prima voce di `CHANGELOG` in `server.ts` (comanda anche la pagina Novità e il messaggio «Stelvio aggiornato»).
- Repository pubblico: **mai** PIN, codici, chiavi, link personali o dati degli utenti in questi file. Le variabili stanno solo su Railway.

## Come è fatta
- `server.ts` — Bun + SQLite. `index.html` — l'app. `sw.js` — copia sul telefono e notifiche. `cervello-guscio.js` — guscio della logica senza rete.
- I pezzi di `server.ts` tra `TELEFONO` e `FINE` (commenti speciali) diventano `/cervello.js`: la stessa logica gira sul telefono senza rete. Non usare lì dentro `db`, `fetch` o altro che esista solo sul server.
- `public/suoni.js` sigla, musica, suoni dei tasti, voce; `public/voce.js` motore vocale sul telefono; `public/pronuncia.js` orari, date e importi letti bene (usato anche dal server).
- `voce/` — `voci.json` (quali voci), `prepara.py` (scarica i pesi ufficiali, li controlla e li comprime durante la costruzione), `motore.ts` (stessa voce sul server), `prova.ts` (prova di costruzione: se una voce non parla, la versione non esce).

## Attrezzi e Centrale delle app (dalla 10.1)
- `cassetta.ts` + `public/cassetta.js` — cassetta degli attrezzi comune a tutte le app Dama: righe piccole nella tabella `cassetta`, numero di sequenza, coda sul telefono quando manca la rete, giro ogni 10 secondi. `public/attrezzi.js` contiene le dieci funzioni di Stelvio. Anche i dati `d10.*` di «Pianifica la giornata» passano di qui.
- `centrale.ts` — Centrale delle app (pagina `#centrale`, solo amministratore): ogni minuto chiama `/api/centrale` delle altre app con la chiave `CENTRALE_KEY` (stessa variabile Railway in tutte le app). Solo numeri. Tre controlli falliti di fila = notifica. Da lì si fa una copia o si riavvia un'app (serve la politica di riavvio «sempre» su Railway).
- Profili: massimo 20 (`MAX_UTENTI`), con il codice d'invito in Altro, Utenti e inviti.
## Cervelli AI (dalla 10.2)
- Catena in `server.ts`: Claude (Anthropic) → ChatGPT (OpenAI) → Gemini (Google, piano gratuito) → IA locale Qwen → comandi semplici. Se un cervello finisce il credito, ha la chiave revocata o si ferma, risponde subito il successivo; l'amministratore riceve una notifica.
- Chiavi: Impostazioni → Chiavi dei cervelli (restano nel database del server) oppure variabili Railway `ANTHROPIC_API_KEY`, `OPENAI_API_KEY`, `GEMINI_API_KEY`. Facoltative: `OPENAI_MODEL`, `GEMINI_MODEL`. Il modello di ChatGPT e quelli di Gemini si scelgono da soli al controllo della chiave.
- «Risponde per primo» cambia l'ordine. Il budget del mese conta Claude e ChatGPT; Gemini gratuito continua. Gemini, finito il limite di un modello, passa da solo al modello successivo.
- Gli abbonamenti Plus e Pro delle chat non hanno chiavi API: si usano da «Confronta le IA».
- Prova locale con servizi finti: `ANTHROPIC_BASE_URL`, `OPENAI_BASE_URL`, `GEMINI_BASE_URL`, e `CENTRALE_PROVA` per non controllare le altre app.
## Stile pop cartoon futuristico e rubrica WhatsApp (10.3)
- Lo stile sta in `public/pop.css` (pagina) e `public/pop-finestre.css` (finestre isolate di `piano10.js` e `cassetta.js`), sopra lo stile di base di `index.html`. Per toglierlo basta levare i due collegamenti.
- `public/rubrica.js` è lo stesso file di Dama Zampa: attrezzo `whatsapp` della cassetta, personale per ogni utente. Numeri, «Il mio numero» e gruppi (link d'invito). Per un gruppo WhatsApp non permette di preparare il testo.
- Rifiniture 10.4, in fondo ai due fogli di stile: fascia opaca dietro l’orologio quando si scorre (`body.scorsa`, classe messa da `index.html`), cursori e menu delle voci, campi vicini (`.two`) sempre dentro il foglio, titoli più piccoli sotto i 385 px, tasti in basso raccolti al centro sul computer.
- Centrale: `ore` ora è Dama Work (`solo: true`: si vede se è online e la versione; copia e riavvio no, perché quell’app non ha `/api/centrale`).
- Niente ingrandimenti per errore: `user-scalable=no`, `touch-action` e blocco di `gesturestart`.
## Profilo, colori, suoni e sicurezza (10.5, 23/12/2026)
- File comuni a tutte le app Dama, uguali byte per byte: `insieme.mjs` (server), `public/insieme.js` (finestra Profilo) e `public/colori.js` (finestra Colori). Le parti che cambiano da un'app all'altra stanno in `public/avvio.js` (colori di serie, sezioni, collegamenti alla pagina) e in `public/colori.css` (pulsanti in alto, aspetto chiaro, tastierino del PIN sui telefoni bassi). Una correzione ai file comuni va portata in tutte le app.
- **Colori**: `pop.css` e `pop-finestre.css` usano solo variabili; con i colori di serie i valori sono quelli della 10.4. La scelta sta in `d10.colori`, personale, e viaggia con la cassetta. `vars()` in `avvio.js` ricava le variabili dai pochi colori scelti, con le scritte sempre leggibili.
- **Suoni**: musica e suoni al tocco accesi per tutti (passaggio unico `musica105`), si spengono con il pulsante in alto in Oggi, nel Profilo o in Impostazioni; la scelta è nelle impostazioni dell'utente e vale su tutti i suoi telefoni. La musica che parte da sola rispetta il tasto del silenzioso (`audioSession` «ambient»), quella accesa a mano no.
- **Foto del profilo**: ritagliata sul telefono, JPEG fino a 400 kB, `POST /api/foto`, si legge da `/foto/<32 caratteri>.jpg`.
- **PIN dimenticato**: la richiesta arriva all'amministratore (notifica, Altro → Utenti → PIN dimenticati, oppure `#dimenticati`); lui manda l'email già scritta con un codice che vale 2 giorni e una volta sola. L'app non spedisce email da sola. L'indirizzo di chi risponde sta nella variabile Railway `RESET_EMAIL`, mai nel repository.
- **Se resta fuori l'amministratore**: variabile Railway `RIENTRO_HASH` = impronta sha256 di un codice di 8 caratteri; vale 2 giorni, una volta sola. Resta valido anche il codice di attivazione.
- **Sicurezza**: PIN troppo facili rifiutati, avviso a ogni accesso da un telefono nuovo, elenco dei telefoni con Scollega (toglie anche le notifiche di quel telefono), avviso prima di aprire siti sconosciuti, pagina «È l'app vera?» con l'indirizzo ufficiale.
- `entraPersona()` in `avvio.js`: se sullo stesso telefono entra un'altra persona, i dati `d10.*` di prima si tolgono dal telefono (sono già nel cloud di ognuno).
## Anomalie, Mappa strade e Social (11.0, 24/12/2026)
- **Anomalie** (`anomalie.ts`, `public/anomalie.js`, pagina `#anomalie`, solo amministratore): a ogni giro della Centrale confronta quello che dicono le app con le regole (ferma, errori, copia vecchia, disco, aggiornamento fallito, pagine rotte, mappa vuota). Grave = notifica subito; da guardare = raccolte tra le 8 e le 22, al massimo ogni 3 ore; nota = solo nella pagina. I testi degli errori passano da `pulito()`: mai dati personali.
- **Mappa strade** (`strade.ts`, `public/strade.js`, `public/strade.css`, `public/leaflet.*`, pagina `#strade`): punti da OpenStreetMap (Overpass, tre indirizzi) salvati sul volume e aggiornati ogni settimana; strada da OSRM, luoghi da Nominatim (1 richiesta al secondo), meteo da Open-Meteo. Le tessere le scarica il telefono da `tile.openstreetmap.org` (in CSP). `/health` dice quanti punti ci sono (`strade.punti`). In viaggio la voce avvisa; la pagina non si ricarica da sola.
- **Social** (`social.ts`, `public/social.js`, pagina `#social`): stesso file di Dama Group, vedi il suo STATO.md. La scheda Analisi conta solo i numeri scritti a mano; «Chiedi un parere» usa l’AI (solo qui). L'amministratore usa lo spazio comune `dama`, gli altri utenti uno loro, privato. Le due app si collegano con il codice creato in Dama Group: la chiave sta nel database, non su Railway. `<dama-social>` tiene i suoi dialoghi nell'ombra: `DamaSocial.aperto()` dice se c'è una finestra aperta.
- Le pagine `FISSE` (`index.html`) si disegnano da sole: la sincronia non le riscrive.
- Prove in locale con servizi finti: `PROVA_STRADE`, `DAMA_GROUP_URL`, `PROVA_SOCIAL` (millisecondi tra gli scambi), `PROVA_GIT`, `PROVA_SHIELD`, `CENTRALE_PROVA`.

## 1.0 definitiva (26/12/2026)
- **Wallet** (`carte.ts`, `public/carte.js`, `public/codici.js` + `codici.wasm`, pagina `#wallet`): carte senza limite pratico (6.000 righe per persona) di sei tipi: pagamento, fedeltà, biglietti, documenti, buoni, «per farmi pagare» (IBAN, PayPal, link). Sono righe della cassetta con attrezzo `carte`, personali. Lettura dei codici con la fotocamera o da una foto: zxing-wasm 3.1.9, licenze in `public/codici-LICENZA.txt`, tutto sul telefono.
  - Numero completo della carta e foto dei documenti si chiudono **sul telefono** (AES-GCM, chiave dal PIN del Wallet di 6 cifre + mezza chiave del server) e arrivano sul server già chiusi: tabelle `carte_cassaforte` e `carte_foto`. In chiaro restano solo nome, circuito, ultime 4 cifre e scadenza. **Mai** codice di sicurezza né PIN della carta: anche nelle note vengono rifiutati.
  - PIN sbagliato: 5 errori 15 minuti, 10 errori 1 ora, poi 1 giorno. PIN perso = numeri e foto da rimettere, nessuno può recuperarli. Il file `wallet.chiave` nel volume serve ad aprire le casseforti e **non** sta nelle copie: non cancellarlo.
  - Pagare avvicinando il telefono non è possibile da un'app web: la pagina spiega come fare con Apple Wallet e Google Wallet.
  - All'uscita (`DamaCarte.esci`, dal ramo `codex/stelvio-11-1-wallet`) il Wallet si chiude, la fotocamera si spegne, i moduli si svuotano e gli sblocchi in corso si fermano: ogni passaggio controlla che la sessione sia ancora quella di partenza.
  - Il lettore di codici si scarica la prima volta che si apre il Wallet; dopo funziona anche senza rete. Foto e `wallet.chiave` non sono nella copia JSON: stanno solo nel volume.
  - Provato con Chromium e fotocamera finta. Da provare su telefoni veri: WebKit, fotocamera vera, senza rete dopo un riavvio.
  - In `public/cassetta.js` ci sono due righe in più rispetto alle altre app (`di` e `metti` nell'oggetto restituito): tenerle quando si copia il file da un'altra app.
- **Dama Group** (`gruppo.mjs`, `public/gruppo.js`, `gruppo-testi.mjs`): pagine `/privacy`, `/condizioni`, `/assistenza`, riga «App di proprietà di Dama Group», segnalazioni, blocco di una persona, eliminazione dell'account con il PIN (chi gestisce Stelvio non può eliminare sé stesso). `public/societa.js` pulisce anche il telefono, Wallet compreso. File comuni a tutte le app: non cambiarli solo qui.
- **Scudo** (`scudo.mjs`, Dama Shield): limiti per rete e per persona, corpi troppo grandi rifiutati, avvisi in `/api/gruppo`. Le foto del Wallet hanno la loro regola (950 kB).
- **Permesso per le IA esterne**: prima che un messaggio parta verso Claude, ChatGPT o Gemini l'app chiede il permesso, una volta sola, e si può togliere da Privacy e Dama Group. Le carte del Wallet non vanno mai alle IA.
- **Mappa strade**: i fumetti sono della mappa, non del punto: restano aperti finché non si tocca altrove; da lì si segnala un errore.
- **Prove**: `bun prove/{anomalie,strade,social,carte}.mjs`, `node prove/societa.mjs`, `python prove/wallet-sessione.py` (Playwright per Python, `CHROMIUM` = percorso del browser).

## Calcio e Posizioni (1.1, 27/12/2026)
- **Calcio** (`calcio.ts`, `public/calcio.js`, `public/calcio.css`, pagina `#calcio`): squadra del cuore, partite di ogni giorno, giornate e classifiche. Dati aperti, letti da `raw.githubusercontent.com` ogni poche ore e tenuti in `calcio.json` nel volume: calendari da openfootball (pubblico dominio), risultati da DataHub football-datasets (PDDL). Le due fonti si uniscono per nome della squadra (`chiave`, `TOGLI`): se una lega cambia nome a una squadra si aggiunge lì.
  - I risultati arrivano di solito uno o due giorni dopo. Olanda, Portogallo e Championship: la fonte aperta è ferma a settembre, quindi solo calendario e niente classifica (la pagina lo dice). Serie B e coppe non hanno una fonte aperta affidabile.
  - Chi gestisce Stelvio può scrivere nella pagina Calcio la chiave gratuita di football-data.org: risultati la sera stessa, orari ufficiali e Champions League. La chiave sta solo nel database (`calcio_org`), mai nelle copie né qui.
  - Niente stemmi ufficiali: le maglie sono disegni nostri. La classifica si calcola dai risultati (a pari punti gli scontri diretti, se giocati tutti): le penalizzazioni non ci sono.
  - Le partite della squadra entrano in Oggi, Agenda, bollettino, avvisi (`CALCIO.avvisi` in `tickUtente`) e calendario dell'iPhone; scelte in `calcio:<uid>`.
- **Posizioni** (`posizioni.ts`, `public/posizioni.js`, `public/posizioni.css`, pagina `#posizioni`): dove ho lasciato l'auto e le altre cose. Sono righe della cassetta con attrezzo `posizioni`, personali, salvate anche senza rete. Il nome della via viene da OpenStreetMap (`/api/strade/indirizzo`, una richiesta al secondo in tutto).
  - Apple non permette alle altre app di leggere Dov'è: da qui si apre l'app (`findmy://`) e si tengono i link che l'utente crea lì (solo `icloud.com` e `apple.com`, 7 giorni).
  - Comando rapido dell'iPhone: il link di Siri con `&t=parcheggio&la=…&lo=…` (punto o virgola) salva l'auto e non scrive niente in chat. I passi nella pagina descrivono le azioni con parole nostre: i nomi in Comandi Rapidi possono cambiare con iOS.
- **Prove**: `bun prove/calcio.mjs` (78) e `bun prove/posizioni.mjs` (30), senza rete. In locale: `PROVA_CALCIO` = `{"of","dh","org"}` e `PROVA_STRADE` = `{"overpass","osrm","nominatim","meteo"}`, indirizzi di servizi finti.

## Voce
- Modello: Kyutai Pocket TTS italiano (CC-BY-4.0), motore `phonon-tts` (Gradium, MIT/Apache-2.0). Circa 136 MB, scaricati a pezzi da 4 MB con ripresa; restano nella dispensa `voce-stelvio-1` del telefono.
- Ordine: voce sul telefono → voce del server (a flusso) → voce di iOS solo se manca tutto.
- Alla prima accensione l'app misura il telefono (uno o due processori) e scrive nei log la velocità: cercare `voce telefono ·` nei log di Railway.

## Musica
- Brani originali generati con ACE-Step 1.5 (licenza MIT) e montati sui battiti; suoni dei tasti sintetizzati (corde pizzicate).

## Senza rete
- Le modifiche fatte senza rete restano in `localStorage` (`st_coda`) e partono da sole. Ogni elemento nuovo nasce già con il suo id: rimandarlo due volte non crea doppioni.

## Prove
- Avvio locale: `DATA_DIR=/tmp/st VOCE_DIR=<cartella preparata> PORT=4100 STELVIO_CODICE=PROVA bun server.ts`.
- Cartella voce: `python voce/prepara.py <cartella>`.
- Motori: `bun prove/anomalie.mjs` (22), `bun prove/strade.mjs` (17), `bun prove/social.mjs` (46), `bun prove/carte.mjs` (44), `node prove/societa.mjs` (117), `bun prove/calcio.mjs` (78), `bun prove/posizioni.mjs` (30), tutte senza rete.
- Da rifare a ogni versione con il motore WebKit di Playwright: apertura con server spento, aggiunte in coda, ritorno della rete, voce con server spento, tutte le pagine senza scritte fuori dallo schermo.
- **Installa** (`public/installa.js`): il foglio con i passi giusti per il telefono che si ha in mano. È lo stesso file in tutte le app Dama: non si modifica. Si apre da Permessi e con `/?installa`.
- **App collegate** (`legami.ts`, `public/legami.js`, pagina `#collegate`, solo chi gestisce Stelvio): Stelvio legge le altre app Dama e fa le cose permesse. Il codice (8 caratteri, 10 minuti, una volta) nasce qui; i permessi si danno e si tolgono **solo dentro l'altra app**, dal profilo di chi la gestisce e con il suo PIN.
  - Nelle altre app ci sono `legame.mjs` (server) e `legame.js` (finestra), uguali in tutte, e un `collegata.ts`/`.mjs` che dice che cosa si può vedere e fare. Un'app nuova si accende da sola quando risponde a `GET /api/legame/pronta`; se non è in `DAMA` (`centrale.ts`) va aggiunta lì.
  - La chiave sta solo nella tabella `legami` (l'altra app ne tiene l'impronta): mai nelle copie, nelle pagine o nelle risposte. Quello che arriva resta in memoria. Alle IA esterne vanno solo i totali (`contesto`), mai i nomi.
  - In chat e con Siri: `chat()` risponde alle domande sulle app, comanda la casa e aggiunge alla spesa, agli ordini e agli appuntamenti. Porte, cancelli, serrature e sorveglianza sono sempre rifiutati, qui e in Dama Home.
  - Le regole di Dama Home: la modalità che sorveglia si può accendere ma non spegnere da Stelvio, nemmeno con una scena; quello che scalda si accende solo da Dama Home.
  - Prove in locale: `PROVA_LEGAMI` (sigla → indirizzo), `PROVA_GIRO` (millisecondi tra i giri); nelle altre app `PROVA_STELVIO`.
