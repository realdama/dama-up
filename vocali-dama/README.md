# Messaggi vocali delle app Dama (24/12/2026)
`vocali.mjs` (server, Bun e Node) e `vocali.js` (telefono) sono gli stessi in Dama Zampa, Dama Work e Alfanauti Club.
Se si cambiano qui, `prove/tutte.sh` li ricopia nelle tre app e le prova.

- **Uso**: con il campo vuoto al posto di «Invia» c'è il microfono. Barra con cestino, tempo, onda e invio; massimo 2 minuti.
  Si ascolta con pausa, salto nel punto e velocità 1×, 1,5×, 2×. La musica dell'app si ferma e riprende da sola.
- **Senza rete, telefonata, app dietro**: quello che è stato detto resta pronto da mandare.
- **Dove stanno**: file nel volume di ogni app (`DATA_DIR/vocali`), non nell'archivio: le copie giornaliere restano piccole, quindi
  **le copie di sicurezza non contengono i vocali**.
- **Chi li sente**: solo chi è entrato. In Alfanauti solo il socio di quella conversazione e lo staff. Nessun indirizzo pubblico.
- **Controlli**: formato riconosciuto dal contenuto, 2,5 MB al massimo, 60 all'ora a persona, 1 GB in tutto per app.
- **Eliminati**: spariscono dal server entro un giorno circa (così «Annulla» funziona). In Alfanauti, chi elimina l'account li elimina subito.
- Chi ha ancora l'app vecchia aperta legge «🎤 Messaggio vocale (0:12)».
- Stelvio e Dama Home hanno già i loro vocali: non usano questi file.

Prova: `prove/tutte.sh <cartella con zampa, work, alfanauti> <cartella per le foto>` (microfono finto di Chromium, due telefoni).
Non provati su un iPhone vero.
