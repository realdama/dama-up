# Siti di Dama Group (versione 1.0)

Un solo servizio Bun per tutti i siti: `/` Dama Group, `/zampa` (con `/zampa/listino`), `/sea-trade` (173 schede in `/sea-trade/pesci/…`,
`/sea-trade/fresco`, `/sea-trade/foto`), `/damalog`, `/work`, `/privacy`, `/condizioni`. Le pagine sono pronte dal server, senza cookie e senza
tracciamento; si contano solo le visite per giorno e per pagina.

- **Avvio:** `bun server.ts`, dati in `DATA_DIR` (messaggi e visite in SQLite). Prove: `bun run prova` (36).
- **Messaggi:** il modulo «Scrivici» (`POST /scrivi`, funziona anche senza JavaScript) li mette nelle segnalazioni che legge Dama Group.
- **Dati dell'azienda** (indirizzo, telefono, partita IVA): non sono scritti nel codice. Compaiono in fondo ai siti appena si compilano in Dama Group.
- **Domini veri:** variabile `DOMINI`, per esempio `{"www.esempio.it":"/zampa"}`. L'indirizzo di Railway resta sempre valido.
- **Marchi in vetrina:** un marchio senza indirizzo (`URL_DAMESSENCE`, `URL_ILOVEBAGS`, `URL_SHOP`, `URL_WALLET`, `URL_SOCIAL`, `URL_METEO`, `URL_GIOCO`)
  non compare e il numero nel titolo si aggiorna da solo.
- **Pesci:** `dati/pesci.json` nasce dall'enciclopedia di Dama Sea Trade con `strumenti/pesci.mjs`; foto da iNaturalist con licenza libera e autore.
- Le versioni da stampa dei loghi non stanno qui (il repo è pubblico): solo le immagini leggere che servono alle pagine.
