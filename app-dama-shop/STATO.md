# Damessence, I love Bags, Dama Shop (versione 1.3)

Un motore solo per tre negozi: la variabile `MARCA` (`damessence`, `ilovebags`, `shop`) sceglie prodotti, colori, testi e giochi. Ogni negozio è un
servizio a parte con il suo archivio in `DATA_DIR` e si addormenta quando nessuno lo usa.

- **Avvio:** `MARCA=damessence bun server.ts`. Prove: `bun run prova` (105).
- **Sito e app insieme:** vetrina, schede, ricerca, preferiti, carrello, cassa, ordini, recesso online (art. 54-bis Codice del consumo), profilo dei clienti, tessera a punti,
  «Crea la tua bomba», cofanetto, gioco del regalo, controllo dei messaggi sospetti, app installabile.
- **Profili dei clienti** (`clienti.ts`, `public/js/profilo.js`): email e password (argon2id), faccia scelta tra i prodotti o foto, punti, ordini, preferiti e gusti su ogni
  telefono, codice di scorta per chi perde la password, elenco dei telefoni, lista dei preferiti da condividere (`/lista/<codice>`), dati da scaricare, eliminazione. Il profilo nasce
  dalla tessera di quel telefono e ne tiene punti e ordini. Comprare senza profilo resta possibile. Un ordine entra in un profilo solo se è stato fatto da lì o da una tessera unita.
- **Musica:** I love Bags ha la sua (`musica-moda.js`, quattro brani pop originali fatti con `strumenti/musica-moda.py`) e parte al primo tocco; gli altri due usano `musica.js`.
- **Gestione:** `/gestione`, si attiva una volta con il codice (sul servizio c'è solo l'impronta `ATTIVAZIONE_HASH`). Prodotti, foto, scorte, ordini, sconti, clienti,
  negozi, messaggi, persone e inviti.
- **Codici articolo:** ogni prodotto può averne uno, unico; si vede nella scheda, si cerca, finisce nell'ordine e nella tabella. «Carica tanti codici» legge un
  elenco incollato (codice, nome, prezzo, quantità; anche con i titoli delle colonne: materiale, misure, paese, colore), mostra che cosa cambia e poi carica. Gli esempi
  si nascondono con un tocco. Un prodotto messo in `marche.ts` con `codice` e `vera: true` (foto in `public/m/<marca>/p/<k>.webp`) entra da solo al primo avvio.
- **Il negozio apre alle vendite solo quando** ci sono dati dell'azienda, partita IVA, indirizzo, email, tempi di consegna, un modo di pagare e un prodotto
  in vendita. Prima si raccolgono solo gli «Avvisami». I prodotti e i prezzi di partenza sono esempi, segnati come «previsto».
- **Cosmetici:** ingredienti, PAO, responsabile e notifica CPNP sono campi della scheda; una forma che sembra cibo resta ferma finché non si conferma il controllo.
- **Pagamenti con carta** solo con le chiavi Stripe messe dal proprietario (`STRIPE_KEY`, `STRIPE_WEBHOOK`); email ai clienti solo con `RESEND_KEY` e `MAIL_DA`.
- I disegni sono originali; i file da stampa dei loghi non stanno nel repo.
