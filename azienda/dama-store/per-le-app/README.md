# installa.js — il foglio «Installa l'app»

Un file solo, uguale in tutte le app Dama. Spiega come mettere l'app sul telefono con i passi giusti per il dispositivo e il
browser che si hanno in mano; dove si può (Android e computer) mostra un pulsante che installa e basta.

1. Copiare `installa.js` nella cartella degli script dell'app, senza modificarlo.
2. Nella pagina, prima possibile: `<script src="/js/installa.js" defer></script>`.
3. Nel punto dell'app dove si parla di installazione: un pulsante che chiama `Installa.apri()` (nascosto se `Installa.dentro`).
   Chi ascoltava già `beforeinstallprompt` toglie il suo codice: quell'evento si può usare una volta sola.
4. Se serve, i colori nel foglio di stile dell'app: `dama-installa { --i-colore: …; --i-su: …; }`.

I pulsanti di Dama Store aprono l'app con `?installa`: il foglio si apre da solo, anche prima dell'accesso, e toglie quella parte
dall'indirizzo. Per una scheda di installazione più ricca su Android, nel manifest vanno `description` e `screenshots`
(tre con `"form_factor": "narrow"`, una `"wide"` per il computer): le schermate pronte sono in `../public/img/schermate/`.
