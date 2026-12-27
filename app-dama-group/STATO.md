# Dama Group: stato dell'app

Una sola app per seguire e comandare tutte le app di Dama Group (Dama Sea Trade, DamaLog, Dama Zampa, Dama Work, Dama Shield, Stelvio, Dama Home, Alfanauti Club) e, in «Link», i siti.
Richiesta dall'utente il 23/12/2026: «Crea anche dama group app con la gestione di tutte le app in un app unica».
Il deposito è pubblico: mai codici, chiavi, PIN, nomi di persone o variabili in questi file.

## Dove sta
- Ramo `claude/bold-edison-21n6ps`, cartella `app-dama-group/`. Railway: progetto «Dama Group», servizio `dama-group`, volume su `/data`.
  Ogni push che tocca questa cartella pubblica l'app. I telefoni si aggiornano da soli.
- Server: `server.ts` (Bun + SQLite `gruppo.sqlite`), `centro.ts` (giro ogni minuto, numeri, anomalie, comandi, elenco `APP`),
  `store.ts` (che cosa serve per l'App Store, app per app), `notifiche.ts` (avvisi a schermo spento).
- Pagine: `public/` (`js/app.js` comandi e finestre, `js/viste.js` schermate, `js/disegni.js` icone e Mr Dama).

## Che cosa fa
- **App** (la scacchiera): ogni casella è un'app, con lo stato; Mr Dama dice in una frase come va.
- **Pagina di ogni app**: numeri di adesso, copia di sicurezza, scudo forte, avviso a chi la usa, riavvio, ultime 24 ore, scorciatoie.
- **Avvisi**: anomalie aperte e chiuse, cose da fare dentro le app, segnalazioni di chi le usa, con la risposta che torna nell'app.
- **Numeri**: 30 giorni, un grafico per app. **Gruppo**: dati della società (arrivano in tutte le app), persone e inviti, link e QR,
  marchio, App Store, sicurezza, siti (`SITI` in `centro.ts`). Si possono aggiungere fino a 15 altri siti da controllare.
- **Social** (dalla 1.2): calendario dei post, bozze e idee, profili con i numeri scritti a mano, risposte pronte, foto, Analisi (giorno, ora e social che rendono di più, post senza numeri); all'ora scelta arriva
  l'avviso, si copia il testo e si apre il social. Non pubblica da sola: servirebbero le chiavi ufficiali di ogni social.
- Ruoli: responsabile (tutto), gestisce le app, guarda e basta. Resta sempre almeno un responsabile.

## Come parla con le altre app
- Ogni app ha tre file uguali presi da qui: `scudo.mjs` (anti-attacco), `gruppo.mjs` (parte del server), `gruppo.js` + `gruppo.svg` (parte
  che si vede). Se si cambiano, vanno ricopiati in tutte: la versione buona è questa cartella.
- `GET /api/gruppo` con `Authorization: Bearer GRUPPO_KEY` dà numeri, salute, scudo e segnalazioni; `POST` esegue copia, riavvia, società,
  avviso, scudo, risposta. Se un'app non è collegata si guarda solo `/health`.
- `gruppo.js` dà anche, uguali in tutte le app: messaggio altrui da copiare, segnalare o bloccare (`data-gruppo="messaggio"` con `data-chi`,
  `data-nome`, `data-cosa`), parole offensive coperte (`Gruppo.pulito`), persone bloccate (`Gruppo.bloccati`), permesso prima di usare l'AI
  (`Gruppo.permesso`). Sul server `G.bloccati(uid)`, `G.consenso(uid, "ai")`, `G.dimentica(uid)` quando uno elimina il profilo.
- Ogni app aggiunge i suoi testi veri per privacy, condizioni e assistenza (`gruppo-testi.mjs`): si aggiornano quando cambia che cosa fa l'app.
- Social: `social.ts` (server) e `public/js/social.js` (pagina `<dama-social>`) sono uguali in Dama Group e in Stelvio; se si cambiano, vanno
  ricopiati. Le due app si collegano con un codice usa e getta creato qui (Social, in fondo): niente chiavi da mettere su Railway. Poi si
  scambiano le modifiche ogni minuto e subito dopo ogni salvataggio; vince l'ultima modifica.
- Per aggiungere un'app: una riga in `APP` di `centro.ts` e in `prove/finte.mjs`, l'icona in `public/img/app/` (240 px) e in `entra()` di `viste.js`, le sue voci in `store.ts`.
  Nel suo servizio basta `GRUPPO_HASH`, l'impronta della chiave (campo `impronta` di `gruppo.mjs`); `GRUPPO_KEY` serve solo se l'app deve anche chiamare le altre.

## Uffici: gli agenti
- Quattro agenti con un volto e un ufficio, più quelli che il responsabile assume: Vittoria (direzione), Leo (social), Rita (segreteria), Ivan (sicurezza).
- Ognuno ha dei compiti. Per ogni compito il responsabile sceglie: lo fa da solo, lo prepara e chiede, oppure spento; e l'ora. Cambia anche nome, volto, ufficio, carattere e orario di lavoro.
- Quello che preparano aspetta in «Per te». I messaggi WhatsApp li manda sempre la persona, con un tocco.
- Senza chiave fanno i compiti e rispondono alle domande pronte. Con una chiave Gemini, scritta dal responsabile in fondo a «Uffici», capiscono anche le frasi libere: a Google arrivano sigle al posto di nomi, telefoni ed email.
- `agenti.mjs` (motore), `agenti-squadra.mjs` (chi sono e che cosa fanno qui), `public/js/agenti.js` (pagina), `public/agenti/` (volti e uffici). Motore, pagina e immagini sono uguali in tutte le app: si cambiano in `agenti-ai/` sul ramo `claude/fervent-meitner-wyuynl` e si copiano con `node agenti-ai/porta.mjs`.
- Da qui si aprono anche gli uffici di Dama Zampa, Dama Sea Trade e DamaLog (elenco `UFFICI` in `server.ts`): si leggono e si comandano al momento con la chiave comune, su `/api/agenti/gruppo`, e qui non si salva niente. Dell’altra app basta l’impronta sha256 della chiave (`GRUPPO_HASH`): si legge nel registro di avvio di questo servizio.
- La chiave Gemini scritta qui vale per tutti gli uffici collegati.

## Logo (dalla 1.3, 27/12/2026)
- Chiesto dall'utente il 26/12: «Anche dama work dama shield dama group, rifai loghi come ti ho detto», cioè stile pop cartoon con il personaggio.
  Lo stemma a scacchi arancio e blu è quello scelto; davanti c'è Mr Dama, intero, con le caselle colorate delle app. Il logo con la regina resta nel commit 8f1f84c.
- `public/img/marchio/` ha solo immagini da telefono: i disegni da stampa (SVG, PDF) non stanno qui, perché il deposito è pubblico; li ha l'utente.
  `gruppo.svg` è lo stemma piccolo che va in tutte le app; `public/img/mr-dama.webp` è il personaggio.
- Musica rock (`musica.js`) e foglio «Installa» (`installa.js`) sono gli stessi file delle altre app.

## Variabili su Railway (solo i nomi)
`GRUPPO_KEY` (uguale in tutte le app, almeno 24 lettere), `STATUS_KEY` (per il resoconto ogni 3 ore, `/api/stato?k=`), `ATTIVA` (codice per il
primo responsabile, vale una volta; cambiandolo si rimette il PIN a un responsabile), `DATA_DIR` = `/data`, facoltativa `RESET_EMAIL`.
`APP_PROVA`, `UFFICI_PROVA` e `GIRO_PROVA` servono solo alle prove in locale.

## Sicurezza
- Scudo contro le raffiche: limiti per indirizzo, per rete IPv6 e per tutti insieme; chi è già entrato ha un conto suo e continua a usare l'app.
- PIN di 6 cifre salvato come impronta argon2id, blocco dopo i tentativi sbagliati, telefoni collegati visibili e scollegabili.
- Pagine senza codice esterno (CSP stretta), HSTS, niente incorniciature. Copia del database ogni giorno, si tengono le ultime 14.

## Prove
- `bun prove/agenti.mjs` e `bun prove/agenti-squadra.mjs`: gli uffici. `bun prove/server.mjs`: 119 controlli in circa 20 secondi, accende da sé otto app finte (`prove/finte.mjs`). `bun prove/social.mjs`: 46, senza rete.
- A occhio: telefono 390, 375 e 320, tablet 820, computer 1280, chiaro e scuro, senza rete, con un'app ferma.
