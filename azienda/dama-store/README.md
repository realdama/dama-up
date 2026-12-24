# Dama Store

La pagina da cui si installano le app di Dama Group sul telefono e sul computer, senza App Store e senza Play Store.
Ogni app ha la sua pagina (`/zampa`, `/work`, …) con il pulsante giusto per il dispositivo, i passi, tre schermate, chi può entrare
e l'indirizzo ufficiale. Da WhatsApp il link si vede con l'icona e il nome dell'app.

- **Aggiungere o cambiare un'app**: una voce in `le-app.json`, due icone in `public/img/icone/<slug>-{192,512}.webp` e tre schermate
  in `public/img/schermate/<slug>-{1,2,3}.webp` (600x1298, solo dati inventati). Poi `node strumenti/anteprime.cjs http://localhost:8080`
  rifà le immagini dei link. Con un numero dispari di app l'ultima casella della scacchiera spiega come si installa.
- **Le icone si aggiornano da sole**: ogni 3 ore il server rilegge quelle vere dal manifest di ogni app. Se un'app non risponde restano quelle qui.
- **`per-le-app/installa.js`**: il foglio «Installa l'app» da mettere, uguale, in ogni app (istruzioni in `per-le-app/README.md`).
- Nessun archivio, nessun contatore, nessun dato delle persone, nessuna dipendenza. Fuori dai motori di ricerca.

Avvio: `npm start` (Node 24, porta `PORT`). Prove: `npm run prova`, con `-- --rete` controlla anche che le app vere rispondano.
Variabili, tutte facoltative: `INDIRIZZO` (l'indirizzo pubblico, se c'è un dominio proprio), `ICONE_VIVE=no`.
Railway: cartella `azienda/dama-store`, avvio `node server.js`, controllo `/health`.

Perché non un file APK: Android lo apre con avvisi di pericolo e dal 2027 chiede ovunque la verifica dello sviluppatore. L'app installata dal
browser su Android è un'app vera per il telefono (icona, avvisi, schermo intero) e si aggiorna da sola; su iPhone si aggiunge alla schermata Home.

Caratteri Bangers e Barlow con licenza OFL (testi in `public/font/`); QR: qrcode-generator, licenza MIT.
