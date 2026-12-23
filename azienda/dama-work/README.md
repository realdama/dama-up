# Dama Work

App delle ore di lavoro (prima "Dama Ore"). Ogni persona ha una scheda con regole, ore e conti suoi.

- `app/server.js`: Node 24, SQLite (`node:sqlite`) in `DATA_DIR`, copie giornaliere (21), sincronizzazione, PIN, promemoria.
- `app/public/`: l'app (moduli ES, senza compilazione). `calcoli.js` è condiviso tra app e server.
- `app/prove/`: prove automatiche, `npm run prova`.

## Variabili
`PORT`, `DATA_DIR`, `DAMA_PIN_HASH` (sha256 del PIN del responsabile, 6 cifre), `STATUS_KEY` (per `/api/stato?k=`),
`SCHEDE_INIZIALI` (JSON, letto solo se l'archivio è vuoto). Nessun dato personale nel repository.

## Pubblicazione
Il vecchio indirizzo di Dama Ore usa `vecchio-indirizzo.tsx` (Railway Function) e rimanda alla nuova app.
Railway, servizio `dama-work`, cartella `azienda/dama-work/app`, volume su `/data`, controllo `/health`.

## Profili nuovi
Chi non ha un PIN tocca «Non hai un profilo? Crealo» nella schermata d'ingresso: sceglie nome e PIN, il responsabile conferma in Oggi (o in Altro → PIN e accessi) e il telefono entra da solo. La conferma serve perché l'indirizzo è pubblico e dentro ci sono la chat e il link del gruppo. Se la persona ha già una scheda senza PIN, il responsabile la sceglie e il PIN va su quella. Massimo 20 profili; tabella `richieste`, scade dopo 30 giorni. Un PIN già preso conta come tentativo sbagliato.

## Gruppo WhatsApp
Altro → Gruppo WhatsApp. Il responsabile copia i messaggi del gruppo (o sceglie il file di «Esporta chat») e l'app li trasforma in turni da confermare (`public/js/gruppo.js`, prove in `prove/gruppo.mjs`); ricorda chi è chi. Nell'altro verso prepara messaggi pronti (chi manca, oggi, settimana, mese), senza importi. Niente lettura automatica: l'API ufficiale dei gruppi vale solo per account Official Business e gruppi creati via API.

## Stile pop cartoon
Sta in `app/public/pop.css`, sopra `stile.css`, con versione chiara e scura; titoli in Bangers (`font/fumetto.woff2`, licenza OFL). Per toglierlo basta levare il collegamento da `index.html`. I file stampati (PDF, Word) non cambiano.
Rifiniture del 23/12 in coda a `pop.css`: la chat parte dall'alto e il campo di scrittura non copre i messaggi, le file che scorrono sfumano sul bordo, feste e giorni degli altri mesi si leggono. La tavolozza (giallo e nero da cantiere) piace all'utente: non cambiarla.
