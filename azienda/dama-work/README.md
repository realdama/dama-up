# Dama Work

App delle ore di lavoro (prima "Dama Ore"). Ogni persona ha una scheda con regole, ore e conti suoi.

- `app/server.js`: Node 24, SQLite (`node:sqlite`) in `DATA_DIR`, copie giornaliere (21), sincronizzazione, PIN, promemoria.
- `app/public/`: l'app (moduli ES, senza compilazione). `calcoli.js` è condiviso tra app e server.
- `app/prove/`: prove automatiche, `npm run prova`.

## Variabili
`PORT`, `DATA_DIR`, `DAMA_PIN_HASH` (sha256 del PIN del responsabile, 6 cifre), `STATUS_KEY` (per `/api/stato?k=`),
`SCHEDE_INIZIALI` (JSON, letto solo se l'archivio è vuoto), `RESET_EMAIL` (la casella che riceve le richieste di PIN dimenticato e da cui partono le istruzioni),
`GRUPPO_KEY` (almeno 24 caratteri, la stessa scritta nell'app Dama Group: senza, la porta `/api/gruppo` resta chiusa), `INDIRIZZO` (facoltativo: l'indirizzo ufficiale da mostrare). Nessun dato personale nel repository.

## Pubblicazione
Il vecchio indirizzo di Dama Ore usa `vecchio-indirizzo.tsx` (Railway Function) e rimanda alla nuova app.
Railway, servizio `dama-work`, cartella `azienda/dama-work/app`, volume su `/data`, controllo `/health`.

**Indirizzo nuovo o dominio**: si AGGIUNGE su Railway e quello di prima non si toglie mai. L'app riconosce da sola il nuovo indirizzo appena qualcuno ci passa: nessuno deve disinstallare o scaricare di nuovo. Se l'app si sposta su un altro servizio, il vecchio indirizzo va dato al servizio nuovo.

## Profili nuovi
Chi non ha un PIN tocca «Non hai un profilo? Crealo» nella schermata d'ingresso: sceglie nome e PIN, il responsabile conferma in Oggi (o in Altro → Profili, PIN e accessi) e il telefono entra da solo. La conferma serve perché l'indirizzo è pubblico e dentro ci sono la chat e il link del gruppo. Se la persona ha già una scheda senza PIN, il responsabile la sceglie e il PIN va su quella. Tabella `richieste`, scade dopo 30 giorni; al massimo 200 in attesa insieme. Un PIN già preso conta come tentativo sbagliato.

I profili sono illimitati. Il responsabile li crea anche da sé: «Nuovo profilo» (Schede, Profili e accessi, Chi vede Ittico) chiede nome, PIN già pronto e se la persona vede Ittico, poi prepara il messaggio WhatsApp con link e PIN (`POST /api/profili`). Per restare veloci con tante persone i PIN sono divisi in 256 cesti (`cesto`) e i turni in memoria sono già divisi per scheda (`turniCambiati` in `calcoli.js`).

## Ittico: aste, lotti, richieste, prezzi, contatti (23/12/2026)
Schermate in `public/js/ittico.js`, regole e conti in `public/js/aste.js` (usato anche dal server), prove in `prove/ittico.mjs`. Tutto sta nel tipo `ittico`; il campo `cosa` dice cos'è (lotto, mercato, chiusura, contatto, richiesta, prezzo, conf). Soldi in centesimi al kg, pesi in grammi.
- **Chi la vede**: il responsabile sempre; gli altri solo con il permesso `accesso` (id = scheda), che cambia solo il responsabile. Il blocco è sul server: senza permesso i dati non partono, e quando lo si toglie il telefono rilegge tutto (epoca con `~i`) e i dati spariscono. Chi ha il permesso vede e segna tutto; margine e costi (`conf`) li cambia solo il responsabile.
- **Massimo in asta** = (vendita × (1 − margine) − trasporto − imballo) × (1 − calo) ÷ (1 + diritti), arrotondato per difetto. Vale quello scritto a mano nel lotto, altrimenti quello della richiesta collegata.
- **Mercati**: giorni e ore; «Metti i 4 porti del Lazio» aggiunge orari raccolti da fonti pubbliche, segnati «da confermare». Nei festivi l'app dice di chiedere. Chiusure per uno o tutti i mercati.
- **Avviso** mezz'ora prima dell'asta (Promemoria → «Avvisami prima delle aste»), solo a chi vede ancora la sezione.
- **Taglie minime** (`TAGLIE` in `aste.js`, pagina `#ittico/taglie`): lette su EUR-Lex il 23/12/2026, Reg. (UE) 2019/1241 allegato IX (testo al 1/1/2026), 2023/2053 art. 19 per il tonno rosso, 2019/1154 art. 11 per il pesce spada. Da ricontrollare quando i testi cambiano; le regole solo italiane o locali non ci sono.
- Non ci sono prezzi di mercato già dentro.

## Profilo, colori, suoni e sicurezza (23/12/2026)
Tre file sono uguali in tutte le app Dama e non si modificano qui: `app/insieme.mjs` (server), `app/public/js/insieme.js` e `app/public/js/colori.js` (finestre). Il collegamento a Dama Work sta in `app/public/js/profilo.js`, `avvio.js` e `app/public/colori.css` (quale colore va dove).
- Avatar in alto a destra: foto, musica, suoni al tocco, colori, telefoni collegati, cambio PIN, «Riconosci l'app vera», uscita. L'altoparlante accanto spegne o riaccende tutti i suoni. Musica e suoni partono da soli al primo tocco.
- Colori: record `persona` (id = scheda, `capo`, oppure `tutti` per quelli dati a tutta la squadra); vince la scelta più recente.
- Foto: `POST /api/foto` (JPEG già ritagliato, massimo 400 kB), servita da `/foto/<32 caratteri>.jpg`; l'indirizzo cambia a ogni foto.
- PIN dimenticato: la persona scrive nome ed email, il responsabile riceve un avviso e apre un'email già scritta con un codice (vale 2 giorni, una volta sola, 10 prove). L'app non spedisce email da sola.
- Telefono mai visto: avviso agli altri telefoni della stessa persona, che possono scollegarlo. I link verso siti sconosciuti chiedono conferma.
- Prove: `prove/insieme.mjs` e `prove/profilo.mjs`.

## Dama Group e Dama Shield (25/12/2026, versione «1.0 definitiva»)
`scudo.mjs`, `gruppo.mjs`, `gruppo.js` e `gruppo.svg` sono uguali in tutte le app Dama: non si modificano qui. Di Dama Work sono `gruppo-testi.mjs` (testi di privacy e condizioni), la parte «Dama Group e Dama Shield» di `server.js` e `public/js/societa.js`. Il numero di versione è `RELEASE`, in cima a `server.js`.
- **Scudo**: sta davanti a tutto. Ferma troppe richieste, PIN provati a raffica, corpi troppo grandi e i programmi che cercano falle. Chi è già entrato continua a lavorare; un telefono già usato entra anche mentre qualcuno prova PIN a caso (per lui contano solo i suoi errori).
- **Pagine pubbliche**: `/privacy`, `/condizioni`, `/assistenza`. Nell'app: Altro, «App di proprietà di Dama Group», e la riga in fondo all'ingresso.
- **Chat**: un messaggio degli altri si tocca per copiarlo, segnalarlo a Dama Group o non vedere più chi l'ha scritto; il responsabile può eliminarlo per tutti. Gli avvisi della chat vanno solo ai telefoni ancora collegati.
- **Elimina il mio account** (`POST /api/elimina`, serve il PIN): spariscono PIN, foto, colori, permessi, messaggi, vocali, telefoni e segnalazioni; le ore restano nella scheda, che può eliminare il responsabile. Il responsabile non si elimina da lì: usa «Ricomincia da zero».
- **Per Dama Group**: `/api/gruppo` dà solo numeri, mai nomi, e accetta copia, riavvio, avviso a tutti, dati della società e risposte alle segnalazioni. Il riavvio esce con codice 1, così Railway riaccende l'app.
- **Durata**: copie giornaliere 21 giorni, copie «prima di…» al massimo 29 giorni, indirizzi internet dei tentativi un giorno.
- Prove: `prove/societa.mjs`.

## Gruppo WhatsApp
Altro → Gruppo WhatsApp. Il responsabile copia i messaggi del gruppo (o sceglie il file di «Esporta chat») e l'app li trasforma in turni da confermare (`public/js/gruppo.js`, prove in `prove/gruppo.mjs`); ricorda chi è chi. Nell'altro verso prepara messaggi pronti (chi manca, oggi, settimana, mese), senza importi. Niente lettura automatica: l'API ufficiale dei gruppi vale solo per account Official Business e gruppi creati via API.

## Stile pop cartoon
Sta in `app/public/pop.css`, sopra `stile.css`, con versione chiara e scura; titoli in Bangers (`font/fumetto.woff2`, licenza OFL). Per toglierlo basta levare il collegamento da `index.html`. I file stampati (PDF, Word) non cambiano.
Rifiniture del 23/12 in coda a `pop.css`: la chat parte dall'alto e il campo di scrittura non copre i messaggi, le file che scorrono sfumano sul bordo, feste e giorni degli altri mesi si leggono. La tavolozza (giallo e nero da cantiere) piace all'utente: non cambiarla.

## Vocali (24/12/2026)

Messaggi vocali in chat: `vocali.mjs` (server) e `vocali.js` (telefono), uguali in Zampa, Alfanauti e Dama Work. File in `DATA_DIR/vocali`, fuori dalle copie di sicurezza; li sente solo chi è entrato. Quelli dei messaggi eliminati spariscono dopo un giorno.

## Stelvio collegato (27/12/2026)
- `collegata.mjs`: Stelvio può vedere turni e ore, aste e lotti, richieste dei clienti e cose da confermare, e può segnare un turno. Mai prezzi, telefoni o email.
- Lo collega solo il responsabile: Profilo, «App collegate», codice di Stelvio e PIN. Si toglie da qui o da Stelvio; anche «Ricomincia da zero» lo toglie.
- `legame.mjs` e `public/js/legame.js` sono uguali in tutte le app Dama: non si cambiano solo qui. Qui resta solo l'impronta della chiave (`lg_legami`). In locale: `PROVA_STELVIO`.

## Versione 1.1 (27/12/2026): logo nuovo, musica rock, ore da DamaLog
- **Logo**: Mr Dama con l'orologio, tutto intero. `public/img/logo-largo.webp` (ingresso), `logo-riga.webp` (testata), `mr-dama.webp` (attesa della conferma), icone, `condividi.jpg` per i link, `segnetto-96.png` (il cilindro) per gli avvisi. I file di stampa non stanno qui. Il logo di prima resta nella storia di git.
- **Musica**: `public/js/musica.js` è uguale in tutte le app Dama, `suono.js` è solo il collegamento. Tace da sola mentre si registra un vocale o si detta (`DamaMusica.pausa`); due note di chitarra all'entrata e all'uscita dal turno. Genere e volume in Altro, «Questo telefono». Chi aveva spento il vecchio tic tac la trova spenta.
- **Ore da DamaLog** (Altro, solo il responsabile): regole in `damalog.mjs`, schermata in `public/js/damalog.js`, prove in `prove/damalog.mjs`. La chiave «dl_…» si crea in DamaLog (Altro, «Dama Work») e si incolla qui; resta sul server, fuori da `/api/copia`, e non torna mai sui telefoni.
  - Ogni 20 minuti legge gli ultimi 35 giorni dei turni chiusi, e le assenze anche dei 30 giorni dopo; il responsabile sceglie quale persona di DamaLog va in quale scheda. Il collegamento parte solo dopo quella conferma.
  - Correzioni e cancellazioni fatte in DamaLog arrivano qui. Se invece un turno viene cambiato o tolto a mano qui, vale questa versione. Se ci sono già ore scritte a mano che si accavallano, quello di DamaLog resta fuori e l'app lo dice.
  - Turni aperti da un giorno o più: segnalati, non portati. La pausa di notte è esatta dalla 1.4.3 di DamaLog (`soste`); prima è divisa in proporzione.
  - Variabile facoltativa `DAMALOG_URL` (di solito non serve: usa l'indirizzo ufficiale).
