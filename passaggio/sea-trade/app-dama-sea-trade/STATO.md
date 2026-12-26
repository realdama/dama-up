# Dama Sea Trade

App per comprare e vendere pesce: aste, ordini dei clienti, listini dei fornitori, conti, mappa, chat. Blu e giallo, con la lampuga.
Il deposito è pubblico: qui mai PIN, chiavi, nomi, numeri di telefono o dati di lavoro. Stanno solo nelle variabili di Railway e nell'archivio dell'app.

## Che cosa fa
- **Oggi**: prossima asta, chi vuole entrare, cose da fare, consegne, note con giorno e ora.
- **Aste**: mercati con orari e chiusure, lotti da battere con il prezzo massimo già calcolato, storico, taglie minime di legge.
- **Ordini**: per cliente e giorno, anche incollando un messaggio di WhatsApp; contestazioni; listino con ricarico; rubrica con numeri e gruppi WhatsApp.
- **Conti**: entrate e uscite, scadenze, provvigioni dei fornitori, file per Excel.
- **Mappa**: porti, mercati, clienti e fornitori, distanze in chilometri e miglia. La carta è nell'app: funziona senza rete.
- **Pesci**: 42 specie con nome scientifico, codice FAO, taglia minima e foto vera (licenza e autore nella scheda); etichetta di vendita; prezzo di vendita.
- **Altro**: chat, storia delle modifiche con ripristino, profili con permessi, copie, avvisi, colori a scelta.

## Come è fatta
- Node 24 senza passaggi di compilazione. `server.js` (archivio SQLite, sincronia, accessi, copie), `public/` (pagine), `prove/` (prove).
- Ogni persona entra con il suo PIN di 6 cifre e vede solo le parti decise dal responsabile: Aste, Ordini, Conti; può anche solo guardare.
- I cambi arrivano agli altri telefoni in tempo reale; senza rete si lavora lo stesso e si allinea dopo. Vince la modifica più recente, la storia tiene tutto.
- Copia dell'archivio ogni giorno (ultime 21), una copia prima di ogni operazione pesante.
- Aspetto: `stile.css` è la struttura, `mare.css` il vestito marino, `colori.css` dice quale colore va dove. Per cambiare vestito si tocca solo `mare.css`.
- Uguali in tutte le app Dama: `colori.js`, `insieme.js/.mjs`, `gruppo.js/.mjs/-testi.mjs`, `scudo.mjs`. L'aspetto della finestra Colori sta in `avvio.js` (`stile`).
- iPhone: campi di almeno 16 punti (niente zoom), testata sotto l'orologio (`--sopra`), menu sopra la barra di casa (`--sotto`).

## Uffici: gli agenti
- Quattro agenti con un volto e un ufficio, più quelli che il responsabile assume: Salvo (aste), Elena (ordini), Tito (prezzi e listino), Noemi (conti).
- Ognuno ha dei compiti. Per ogni compito il responsabile sceglie: lo fa da solo, lo prepara e chiede, oppure spento; e l'ora. Cambia anche nome, volto, ufficio, carattere e orario di lavoro.
- Quello che preparano aspetta in «Per te». I messaggi WhatsApp li manda sempre la persona, con un tocco.
- Senza chiave fanno i compiti e rispondono alle domande pronte. Con una chiave Gemini, scritta dal responsabile in fondo a «Uffici», capiscono anche le frasi libere: a Google arrivano sigle al posto di nomi, telefoni ed email.
- `agenti.mjs` (motore), `agenti-squadra.mjs` (chi sono e che cosa fanno qui), `public/js/agenti.js` (pagina), `public/agenti/` (volti e uffici). Motore, pagina e immagini sono uguali in tutte le app: si cambiano in `agenti-ai/` sul ramo `claude/fervent-meitner-wyuynl` e si copiano con `node agenti-ai/porta.mjs`.
- Dama Group apre questi uffici con la chiave comune su `/api/agenti/gruppo`.

## Railway
- Online dal 24/12/2026 su https://dama-sea-trade.up.railway.app: progetto e servizio «dama-seatrade» (Europa), volume su `/data`, ramo `claude/fervent-meitner-wyuynl`, cartella `app-dama-sea-trade`. Ogni push su quel ramo che tocca la cartella pubblica l'app.
- `/health` è aperta e dà solo numeri (errori, copie, archivio): la legge la Centrale di Stelvio, senza chiavi.
Servizio con cartella `app-dama-sea-trade`, avvio `node server.js`, controllo `/health`, volume montato su `/data`.
Variabili: `DATA_DIR=/data`, `DAMA_PIN_HASH` (sha256 del primo PIN del responsabile), `STATUS_KEY`, `CENTRALE_KEY`, `GRUPPO_KEY`, `RESET_EMAIL`.
`/api/stato` e `/api/centrale` danno solo numeri, mai dati personali.

## Prove
`node prove/server.mjs` (29: ingresso, permessi, sincronia, chat, copie, chiavi) `node prove/commercio.mjs` (34: prezzi, provvigioni, testi incollati, etichette), `node prove/agenti.mjs` e `node prove/agenti-squadra.mjs` (uffici).
Prima di pubblicare: giro di tutte le pagine a 440 e 320 punti, chiaro e scuro, con tre profili diversi, e prova senza rete.

## Attenzioni
- Il nome «dama-sea-trade» su Railway è già il progetto che ospita Dama Home: non confonderli. Lì, nel volume, ci sono anche i vecchi dati di Sea Trade: non toccarli.
- Taglie minime, codici FAO e regole dell'etichetta vengono da norme europee: ricontrollarle quando cambiano.
