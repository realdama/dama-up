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
