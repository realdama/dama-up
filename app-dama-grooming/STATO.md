# Dama Zampa (ex Dama Grooming): stato del lavoro

App gestionale di **Dama Zampa**: toelettatura e grooming (cani e gatti) e addestramento cinofilo.
**Aspetto attuale: verde lime fluo** (25/12/2026), vedi «Lime, 1.0 definitiva» in fondo: vale più di tutte le note sui colori scritte prima.
Dal 18/12/2026 il marchio è Dama Zampa (prima Dama Grooming + Dama Training): vedi "Marchio Dama Zampa" sotto.
Dal 14/12/2026 è un'app cloud: un server Bun con SQLite su volume, dati condivisi e aggiornati
in tempo reale su tutti i dispositivi. È l'unica versione vera dell'app.

## Dove gira
- **Railway**: https://app-production-4073aa21.up.railway.app
  progetto `dama-grooming` (713b6c59-864a-48a2-90e9-d1c0e2884d8c), servizio `app` (986431d7-e1dd-4bd4-adaa-ab690c2ee81e),
  ambiente production (7eb5a858-a8d5-4395-9a1d-11a0ed07936a), root `/app-dama-grooming`, branch `claude/bold-edison-21n6ps`.
  Si aggiorna da solo a ogni push che tocca `app-dama-grooming/` (build con il `Dockerfile`, immagine oven/bun).
  ATTENZIONE: dal 15/12 al 19/12/2026 Railway non ha pubblicato nessun push, quindi online era rimasta "Dama Grooming".
  Dopo ogni push controllare che il deploy parta (list-deployments, poi `/version.json`); se non parte, redeploy del servizio
  `app` con il commit giusto (commitSha).
- **Volume** `dama-grooming-dati` montato su `/data`: `grooming.sqlite` (dati), `media/` (foto), `backup/` (copia giornaliera, 14 giorni).
  Senza volume il server non parte (apposta: i dati sparirebbero).
- **claude.ai**: l'artifact https://claude.ai/artifact/4R4DZZeg9dM1nJqfNYZfhT ora è solo una pagina che apre l'app Railway.

## File
- `server.ts`: login (profili + PIN di 6 cifre, sessioni di 180 giorni), `/api/sync` (documenti per raccolta con numero di
  sequenza, modifiche per campo, eliminazioni), `/api/events` (tempo reale, cookie solo per quel percorso), `/api/media` (foto),
  `/api/profilo`, `/api/pin`, `/api/utenti`, `/api/backup`, `/api/stato?k=STATUS_KEY` (riepilogo per il report delle 12 ore),
  `/version.json`, `/health`.
- `index.html`: tutta l'app (una pagina). Raccolte: animali, appuntamenti, vendite, ordini, schede, corsi, config, chat,
  prodotti, promo, letture.
- `sw.js` (service worker), `manifest.json`, `public/` (logo `zampa-logo.webp`, icone `zampa-*`, locandina listino
  `listino-zampa.jpg/.webp`, avatar dei due profili), `logo.webp` (logo piccolo servito su `/logo.webp`).

## Variabili Railway del servizio `app`
- `DG_SEED_USERS`: profili iniziali (hash argon2 dei PIN). Usata solo se il database non ha ancora profili.
- `RESET_EMAIL`: la posta di chi aiuta a rientrare (PIN dimenticato). `INDIRIZZO` (facoltativa): il dominio principale, se si vuole fissarlo.
- `STATUS_KEY`: chiave per `/api/stato` (la legge l'attività pianificata del report).

- `CENTRALE_KEY`: chiave comune a tutte le app, per la Centrale delle app dentro Stelvio (`/api/centrale`: solo numeri, copia, riavvio).
- `GRUPPO_KEY`: chiave comune, per l'app Dama Group (`/api/gruppo`: solo numeri, avvisi, segnalazioni, dati della società). Senza chiave risponde 404.

## Cosa c'è
- Dalla 10.1 (23/12/2026): «Attrezzi del salone», dieci funzioni in comune (`cassetta.ts`, `public/cassetta.js`, `public/attrezzi.js`, tabella `cassetta`);
  massimo 20 profili, inviti con codice (7 giorni, una volta sola, tabella `inviti`), ruoli `admin` e `operatore`: l'operatore lavora in tutta l'app ma non
  invita, non cambia il PIN degli altri, non elimina profili e non scarica il backup. I profili che c'erano già restano amministratori.
- Accesso: scegli il profilo (Manuel o Christian, entrambi amministratori) e il PIN. Dopo resta collegato.
- Cloud: ogni modifica parte subito; gli altri dispositivi la ricevono in tempo reale con controllo ogni minuto se gli eventi sono collegati e ogni 10 secondi se manca il collegamento in tempo reale.
  Offline le modifiche restano sul telefono e partono appena torna la rete.
- Aggiornamento automatico: la sincronizzazione segnala la versione e ogni 12 ore la pagina attiva ricontrolla anche `/version.json`. se c'è una versione nuova si ricarica da sola
  (se c'è un modulo aperto aspetta e mostra un avviso). Mai reinstallare.
- Oggi (saluto, prossimo cliente, promo attive, team online, richiami, compleanni, ultime attività), Agenda, Cassa (toelettatura,
  lezioni a tariffa oraria, prodotti con scorte, promo con un tocco), Chat interna (foto, letto/inviato, notifiche e badge),
  Animali, Addestramento (tariffe orarie per taglia: mini 20, piccola 30, media 40, grande 50, gigante 60 €/h; calcolatore,
  percorsi con obiettivi, diario lezione, agenda lezioni), Listino e promo (preventivo, locandina condivisibile, prezzi,
  prodotti, promozioni), Schede, Ordini (con prodotti sotto scorta), Statistiche (incassi, servizi, metodi, clienti,
  operatori, soglia forfettario), Personalizza (profilo, foto, colore, PIN, temi, loghi, attività, messaggi WhatsApp, team,
  backup, notifiche, installazione).
- Alla prima apertura sul telefono, i dati salvati dalla vecchia versione (localStorage `damaGrooming.v1`) vengono portati nel cloud.

## Marchio Dama Zampa (18/12/2026)
- Nome "Dama Zampa" ovunque (titolo, manifest, notifiche, backup `dama-zampa-backup-…`, listino condiviso `listino-dama-zampa.jpg`);
  la sezione "Dama Training" ora si chiama "Addestramento" (istruttori cinofili ENCI).
- Colori: dal 25/12/2026 verde lime fluo e nero (vedi «Lime, 1.0 definitiva» in fondo); dal 23/12 al 25/12 erano quelli di Dama Work. I vecchi temi non ci sono più: chi ne aveva uno riparte dai colori di Dama Work e sceglie nella finestra «Colori».
- Logo definitivo (18/12/2026, rivisto con Manuel: l'addestramento deve risaltare più della toelettatura): D rifatta nello
  stile delle lettere "ama", divise invariate. Addestramento: fischietto al collo di Manuel e Christian, guinzaglio con
  moschettone nel taschino, frisbee in volo, cono con fischietto, riportello in legno, pastore tedesco che salta l'ostacolo.
  Toelettatura: solo tosatrice e forbici. Scritte: "ADDESTRAMENTO & TOELETTATURA", "PET THERAPY", "ISTRUTTORI CINOFILI ENCI".
- Stampa: logo 6000x6000 (disegno ingrandito con Real-ESRGAN anime 6B, `sr.py`, più parti vettoriali native, `stampa.py`),
  PDF CMYK FOGRA39 con inchiostro max 300% (`pdf.py`, `crea.py`), locandina 4096x6144 (`locandina4.py`). Nell'app il PDF
  `public/listino-zampa-stampa.pdf` è nella scheda Listino, Toelettatura (dal 25/12/2026 in lime, vedi in fondo).
- File: `public/zampa-logo.webp` (logo), `public/zampa-addestramento.webp` (stemma della sezione Addestramento), icone
  192/512/maskable/apple `public/zampa-*`, `zampa-favicon.png` (solo la zampa, leggibile in piccolo), `zampa-badge.png`
  (sagoma bianca per le notifiche Android). Originale 3000x3000 trasparente in `assets/dama-zampa/`, con gli script che lo
  compongono in `assets/dama-zampa/sorgenti/` (partono da `logo-di-partenza-3000.webp`, da salvare come `orig.png`).
- Nome nuovo e dati salvati (dal 19/12/2026): l'archivio NON viene riscritto. Il nome si adatta in visualizzazione solo nella
  configurazione (nome attività e messaggi WhatsApp): `brandCfg` nella pagina, `brandText` in `/api/pubblico`. La configurazione
  che arriva da un telefono passa da `brandConfig`, quindi al primo salvataggio resta col nome nuovo. Messaggi della chat e promo
  già salvati col nome vecchio restano com'erano (scelta voluta). La migrazione `rebrandZampa`, che riscriveva tutti i dati, è
  stata tolta e non è mai arrivata online.
- Report automatico ogni 12 ore (attività programmata): rinominato "Report Dama Zampa ogni 12 ore", testo e notifica col nome nuovo.
- `manifest.json` (nome e icone dell'app installata) va tenuto JSON valido: il 18/12 una sostituzione delle icone `?v=pet1` lo
  aveva rotto (Chrome: "Unexpected token", i telefoni non potevano aggiornare nome e icona). Corretto; all'avvio il server
  scrive "ERRORE: manifest.json non valido" nei log se succede di nuovo. Prova: `python3 -c "import json;json.load(open('manifest.json'))"`.
- Nomi tecnici lasciati apposta (cambiarli farebbe perdere dati o accessi): localStorage `damaGrooming.v1`, cache `dg-…`,
  database `grooming.sqlite`, progetto/volume Railway `dama-grooming`, cartella `app-dama-grooming/`.
- iPhone: icona e nome sulla schermata Home cambiano solo togliendo e rimettendo l'app (poi si rientra con il PIN).
- Locandina: è quella originale ricolorata (viola → arancio, stessa luminosità) con intestazione nuova (logo, scritta del logo,
  servizi, tricolore) e corretto "dell'animale". Prezzi e razze invariati.

## Logo in alta definizione, stemmi e scritta (19/12/2026, sera)
- Il logo caricato il 19/12 (be55331) era lo stesso disegno del definitivo, ma preso da un'immagine a 800 px: colori spenti, fondo grigio e
  due strisce nere ai lati. Ora `public/zampa-logo.webp` viene dall'originale 3000x3000 di `assets/dama-zampa/`: 1100 px, sfondo trasparente.
- Le teste escono dal cerchio: dove c'è il logo non usare `border-radius:50%` né `clip-path`.
- Stemmi fatti con i pezzi del logo: `public/zampa-addestramento.webp` (pastore tedesco e fischietto), `public/zampa-toelettatura.webp`
  (gatto e tosatrice). `public/zampa-scritta.webp` è la scritta vera del logo: sta nell'intestazione del telefono, all'accesso e sui listini.
- Le icone dell'app (cane e gatto) non cambiano: nessuno deve reinstallare.
- Script in `assets/dama-zampa/sorgenti/stemmi/` (ordine: `ritaglia.py`, `fischietto.py`, `stemmi.py`, `esporta.py`).
- Immagini nuove: cambiare il numero `?v=dz20` in `index.html` e in `sw.js` (elenco CORE).

## Logo definitivo (22/12/2026)
- Scelto dall'utente come logo unico ovunque: nastro GROOMING, "ADDESTRAMENTO PROFESSIONALE", "ISTRUTTORI CINOFILI ENCI", colori più accesi,
  bagliore arancio dietro ai personaggi, elementi distanziati. Nel logo non ci sono più "toelettatura" e "pet therapy".
- Sostituiti `public/zampa-logo.webp` (1100 px), `logo.webp` (400 px) e `public/zampa-scritta.webp` (900x324), con le stesse misure di prima:
  numero `?v=dz21` in `index.html` e `sw.js`. Stemmi (`?v=dz20`) e icone dell'app (cane e gatto) invariati: nessuno deve reinstallare.

## iPhone: zoom e area dell'orologio (23/12/2026)
- Segnalati dall'utente: pagina che si ingrandisce toccando in fretta il PIN o i testi, e intestazione coperta dall'orologio all'apertura.
- Zoom spento in tutta l'app: `maximum-scale=1, user-scalable=no`, `touch-action:pan-x pan-y` su `html` (vale anche per le finestre isolate)
  e `gesturestart` annullato. I campi restano a 16 px o più.
- Con `viewport-fit=cover` e barra `black-translucent` ogni cosa in alto o in basso deve usare `env(safe-area-inset-top/bottom)`: ora lo fanno
  `main`, `aside`, `dialog`, le finestre di `turno10.js`, il menu «Altro» e una fascia fissa dietro l'orologio (`body::before`).
- Prova: Chromium con `Emulation.setSafeAreaInsetsOverride` (62 sopra, 34 sotto = iPhone Pro Max).

## Stile pop cartoon e rubrica WhatsApp (23/12/2026)
- Stile chiesto dall'utente («pop cartoon») per tutte le sue app tranne quella degli alfisti. Sta in due file a parte: `public/pop.css` (pagina) e
  `public/pop-finestre.css` (finestre isolate di `turno10.js` e `cassetta.js`, agganciato da una riga in fondo a `index.html`). Usa i colori del tema
  scelto. Per toglierlo basta levare i due agganci. Titoli in Bangers (Google Fonts).
- Rubrica WhatsApp: `public/rubrica.js`, attrezzo `whatsapp` della cassetta (in comune, nel cloud). Numeri, «Il mio numero» e gruppi (link d'invito
  `chat.whatsapp.com`, accettato anche dentro il messaggio incollato). I pulsanti compaiono nei riquadri WhatsApp e, se si vuole, in ordini e avvisi.
  WhatsApp non permette di preparare un testo per un gruppo: si copia da solo e si incolla.
- Il controllo «nome o grafiche» si ripete subito dopo un aggiornamento se l'ultimo era negativo.

## Colori più carichi (23/12/2026)
- L'utente: colori troppo chiari. Stesso stile pop, toni più scuri, tutto in `public/pop.css` e `public/pop-finestre.css`.
- Riquadro grande (Oggi, Addestramento) e testate delle finestre: raggi scuri con testo chiaro. I raggi nascono dal tema (`--ra`, `--rb`): non
  tornare al giallo o all'azzurro chiaro, sotto il testo non si leggevano.
- Taglie, numeri grandi, giallo dei pulsanti, sfondo dell'accesso e listino: un tono più carico. Nomi sulle testate colorate: scuri, senza contorno.
- Controllo: contrasto misurato sui pixel dietro ogni testo, in tutte le pagine e in tutti i temi. Pixel molto chiari in Oggi: dal 23% al 7%.

## Rifiniture 10.3 (23/12/2026)
- L'utente: «rendi perfette tutte le app, colori ecc.». Tutte le pagine riviste a 320, 390, 700, 920, 1100, 1280 e 1440 px, nei temi dei colori.
- **Agenda**: la griglia si allarga da sola se ci sono appuntamenti prima dell'apertura o dopo la chiusura (fasce fuori orario tratteggiate,
  classe `fuori`). Appuntamenti brevi (`xs`, `corto`) con nome sempre leggibile. Settimana: colonna delle ore fissa, si apre sul giorno scelto
  (`allineaCal`), titolo «21–27 dicembre».
- **Cassa**: sul telefono il pulsante «Scontrino · N voci · totale» porta allo scontrino e sparisce quando è a schermo (`barraScontrino`). Le
  ricevute diventano righe impilate sotto i 610 px del loro riquadro (container query), il listino rapido sta tutto nello schermo.
- **Temi**: pulsanti e listini nascono dal colore del tema (`color-mix` su `--p1`): il viola non diventa più arancio, l'oro ha raggi più scuri.
- Tutto in coda a `public/pop.css` (blocco «rifiniture del 23/12») e in `index.html` (`evHtml`, `calendario`, `V.cassa`, `V.profilo`, `V.stats`).

## Controlli interni ogni 12 ore

Il server esegue un controllo iniziale e riparte dall’orario registrato dopo ogni riavvio.
Verifica nome, formati delle icone, lettura dell’archivio e presenza di una copia recente.
Esegue PRAGMA optimize e conserva gli ultimi 14 riepiloghi nella tabella meta. Non copia i testi della chat.
In Oggi, Chat e Personalizza si leggono i messaggi di servizio alla sincronizzazione, anche alla riapertura.
Non usa servizi di IA, non esegue pubblicazioni automatiche e non invia SMS o messaggi WhatsApp.
La distribuzione del codice resta quella dell'app esistente su Railway.

## Come provare in locale
```
cd app-dama-grooming
DATA_DIR=/tmp/dg PORT=3999 STATUS_KEY=prova DG_SEED_USERS='[{"id":"manuel","nome":"Manuel","pin":"<hash>","avatar":"sinistra"}]' bun server.ts
```
L'hash si crea con `bun -e 'console.log(await Bun.password.hash("111111"))'`. Poi Playwright su http://localhost:3999
(due contesti = due dispositivi: login, chat, sync, cassa, aggiornamento automatico).

## Idee per dopo
- Notifiche push anche ad app chiusa (Web Push con chiavi VAPID).
- WhatsApp Business API per promemoria automatici.
- Prezzi gatti da inserire (il listino ricevuto ha solo i cani).


## Dama Zampa · 18 dicembre 2026
- Il logo integrale resta all’accesso. L’icona per smartphone e desktop raffigura il cane e il gatto senza testo. Il nome tecnico del progetto e le chiavi dei dati restano invariati.
- Listino e promo mostra due listini. Ogni pulsante Modifica prezzi apre il modulo del singolo servizio. I prezzi salvati alimentano le anteprime, i PNG da condividere, la stampa e i nuovi preventivi. Le locandine statiche precedenti sono da considerare storiche.
- Agenda riassume gli importi previsti senza le assenze e le somme pagate o da saldare sugli scontrini della data selezionata. Un saldo registrato più tardi viene attribuito al giorno dello scontrino.

## Obiettivi e forfettario a testa (18/12/2026)
- Piano deciso il 13/12/2026: **due partite IVA forfettarie, una a testa** (un dipendente non va: nel forfettario il personale ha un tetto
  di 20.000 € l'anno). 7 toelettature al giorno in due a 50 €, 24 giorni al mese, 11 mesi l'anno = 8.400 € al mese (4.200 € a testa),
  circa 2.000 € netti al mese a testa. Sono i valori predefiniti (`DEF_CFG`), tutti cambiabili.
- **Cassa**: scelta "Incassa (partita IVA di)": predefinito l'operatore dell'appuntamento, altrimenti chi è collegato. Si salva in
  `vendite.operatore`; colonna "Incassa" negli incassi di oggi. Gli scontrini vecchi senza operatore contano per l'operatore
  dell'appuntamento, poi per chi li ha registrati (`by`): `opVendita()`.
- **Oggi**: riquadro "Obiettivo di oggi" (toelettature pagate oggi su obiettivo, incasso su obiettivo, conteggio per persona).
- **Statistiche**: "Obiettivi del mese" (incasso del mese su obiettivo; per persona giorni con incassi, toelettature, ritmo al mese e
  netto stimato al mese, mostrato dopo 3 giorni di incassi) e "Forfettario: una soglia a testa" (85.000 € per ciascuno, barra rossa
  dall'80%, proiezione a fine anno dal 30° giorno). Con regime "Una sola partita IVA" torna la soglia sul totale e in cassa c'è "Operatore".
- **Personalizza**: blocco "Obiettivi e forfettario" nel modulo dell'attività. Campi della configurazione: `regime` (due/uno), `soglia`,
  `obCani`, `obPrezzo`, `obGiorni`, `obMesi`, `obNetto`, `obSpese` (spese del negozio all'anno, in tutto), `obProd`, `obAliq` (5 o 15).
  Toelettature a 0 = obiettivo nascosto.
- Netto stimato (`nettoForf`): coefficiente 67%, INPS artigiani 2026 (fissi 4.521,36 € sul minimale di 18.808 €, poi 24%) con riduzione
  del 35%, imposta 5% o 15%, metà delle spese del negozio a testa, prodotti per toelettatura. È una stima; i valori INPS vanno aggiornati
  ogni anno.
- `/api/stato` (report delle 12 ore): `incassi.perPartitaIva` (incassato e percentuale per persona) e `regimeForfettario`;
  `percentualeSoglia` ora è quella della persona più vicina alla soglia.
- Provato in locale con due profili e due dispositivi (cassa, oggi, statistiche, personalizza, cambio regime, `/api/stato`):
  18 controlli superati, nessun errore in console.

## Colori 10.4 (23/12/2026)
- L'utente: «l'app Dama Zampa i colori non mi piacciono, la fai che si capisce meglio e i colori di Dama Work; la scheda colori personalizzabili;
  aggiorna tutte le app». Il marrone e arancio scuro di prima NON piaceva: non tornarci. I blocchi sopra sui raggi scuri e sui temi sono storici.
- **Colori di partenza**: quelli di Dama Work (blu notte di sera, giallo chiaro di giorno, riquadri con bordo nero, arancio, giallo, celeste).
  Chiaro o scuro segue il telefono, oppure si sceglie. Stanno nei primi blocchi di `public/pop.css` come ruoli: `--fondo --piano --testo --main --sole …`.
- **Ogni scheda ha il suo colore** (`--agenda`, `--cassa`, `--chat`, `--animali`, `--addestramento`, `--listino`, `--schede`, `--ordini`, `--stats`) e
  così ogni taglia (`--mini` … `--gigante`, `--gatto`): lo stesso nel menu, nel titolo e nei riquadri. Sopra a un colore si scrive con `--su-<nome>`,
  mai con un colore fisso: in pagina si usa `cs('nome')` dentro `style="--c:…"`, che imposta tutti e due.
- **Finestra «Colori»**: «Altro» → Colori, oppure Personalizza → Scegli i colori. `public/colori.js` è UGUALE in tutte le app Dama (originale unico: se si
  corregge, va ricopiato nelle altre). Chiaro/scuro, otto tavolozze, sfondo, principale, evidenza, un colore per scheda e per taglia. Il testo diventa
  da solo nero o bianco e resta leggibile (contrasto ≥ 4,5) con qualunque colore.
- **Dove si salva**: chiave `d10.colori` nel telefono; la cassetta la porta nel cloud e su tutti i telefoni della stessa persona. Gli amministratori hanno
  «Dai questi colori a tutto il team»: va in `config.colori`. Vince sempre la scelta più recente (`q`); il chiaro/scuro resta di ognuno.
- **Oggi** più semplice: prossimo appuntamento e due pulsanti, sei scorciatoie colorate, agenda del giorno, poi i numeri. WhatsApp e aggiornamenti in fondo,
  anche in Cassa, Ordini, Chat e Personalizza. Nei giorni dell'agenda una sola data da cambiare.
- `public/pop-finestre.css` (Turno in salone, Attrezzi del salone) usa gli stessi ruoli: cambia insieme al resto.
- Provato a 375, 440 e 1366 px, chiaro e scuro, con quattro tavolozze e con colori sbagliati apposta; 19 prove d'uso della finestra su tre telefoni.

## Vocali 10.5 (24/12/2026)

Messaggi vocali in chat: `vocali.mjs` (server) e `vocali.js` (telefono), uguali in Zampa, Alfanauti e Dama Work. File in `DATA_DIR/vocali`, fuori dalle copie di sicurezza; li sente solo chi è entrato. Quelli dei messaggi eliminati spariscono dopo un giorno.

## Versione 10.6 (24/12/2026): Dama Group, sicurezza, requisiti App Store
- **Scudo** (`scudo.mjs`, uguale in tutte le app): limiti per indirizzo, per persona e per tutta l'app, corpi troppo grandi, collegamenti sempre aperti, indirizzi da
  curiosi. Non si cambia solo qui: l'originale è lo stesso di `app-dama-group/`. Le raffiche enormi le ferma l'hosting, non l'app.
- **Accesso**: 8 PIN sbagliati in 15 minuti dallo stesso indirizzo, 20 sullo stesso profilo, 60 al giorno sullo stesso profilo. Un telefono da cui si è già entrati
  ha un biscotto (`dz_tel`, tabella `telefoni`) e un conto tutto suo: chi insiste da fuori non lascia fuori la persona vera.
- **Pagina**: script firmati (CSP con impronte calcolate all'avvio), caratteri dentro l'app (`public/caratteri.css`), HSTS, pagina mandata già compressa.
- **Dama Group** (`gruppo.mjs`, `gruppo.js`, `gruppo.svg`, uguali in tutte le app; testi in `gruppo-testi.mjs`): «App di proprietà di Dama Group» all'accesso, in Altro e in
  Personalizza; `/privacy`, `/condizioni`, `/assistenza`; segnalazioni con risposta; persone bloccate; parole offensive coperte; avvisi mandati da Dama Group.
- **Chat**: ognuno scrive a nome suo e cancella solo i suoi messaggi; chi amministra può togliere un messaggio di altri. La foto e il vocale di un messaggio eliminato
  spariscono dopo un giorno.
- **Elimina il mio account** (Personalizza, Il tuo profilo): con il PIN. Via profilo, foto, messaggi, vocali, inviti, segnalazioni; il lavoro del salone resta. Se era l'unico
  amministratore, lo diventa chi è nel team da più tempo; l'ultima persona rimasta non può farlo da sola (scrive a Dama Group).
- Menu Altro e chat rifatti per i telefoni stretti (320-430 px); i numeri grandi si stringono da soli.
- Prove: `bun prove/gruppo.mjs` (80). La versione che si legge nell'app è `RELEASE` in `server.ts`: si cambia solo lì.

## Profilo, suoni e indirizzi 10.7 (24/12/2026)
- L'utente: «tutte le app: musica e suoni al tocco automatici, con un pulsante per toglierli; toccando l'immagine del profilo si mette la foto; PIN dimenticato con richiesta
  alla mia email; sicurezza contro gli imbrogli; se cambio indirizzo o dominio l'app non si deve reinstallare».
- **Pezzi uguali in tutte le app Dama** (originale unico: se si correggono, vanno ricopiati nelle altre): `insieme.mjs` (server), `public/insieme.js` (finestre),
  `public/colori.js`. Qui si collegano in `public/avvio.js` (`ZampaAvvio`, riceve le funzioni dalla pagina) e in `server.ts` (`const I = insieme({…})`). Stile: `public/profilo.css`.
- **Profilo**: si tocca l'avatar in alto. Foto dal telefono (si sposta e si ingrandisce prima di salvarla), musica, suoni, colori, telefoni collegati, cambio PIN, uscita.
  Nome, foto e persone del team arrivano subito agli altri telefoni (`squadra()` in `server.ts`). La foto di prima si toglie dal disco.
- **Musica e suoni**: partono da soli al primo tocco (prima i telefoni non lo permettono) e restano zitti se il telefono è in silenzioso. Il pulsante giallo in alto spegne tutto e resta
  spento. Mentre si registra un vocale tacciono. La musica è `public/zampa-rock.m4a`, nostra.
- **PIN dimenticato** (sotto i numeri): la persona scrive nome ed email; a chi amministra compare un numero sull'avatar. Da lì «Prepara le istruzioni» crea un codice (vale 2 giorni, una
  volta sola) e apre l'email già scritta: parte dalla posta di chi amministra, l'app da sola non spedisce niente. L'indirizzo è nella variabile Railway `RESET_EMAIL`, mai nel repo (è pubblico).
  Se resta fuori anche l'unico amministratore: `DG_PIN_RESET_MANUEL_HASH` / `DG_PIN_RESET_CHRISTIAN_HASH`, come prima.
- **Sicurezza**: PIN nuovi troppo facili rifiutati (111111, 123456, 121212, 123123, 112233…; quelli già in uso continuano a valere), avviso «Nuovo accesso» sugli altri telefoni, telefoni collegati da
  scollegare anche da lontano, chi cambia PIN fa uscire gli altri suoi telefoni, avviso prima di aprire un sito sconosciuto, pagina rossa se qualcuno copia l'app su un altro indirizzo.
- **Indirizzi (regola)**: un dominio nuovo si AGGIUNGE su Railway, quello di prima non si toglie mai. L'app lo riconosce da sola alla prima apertura (tabella `in_indirizzi`, variabile
  facoltativa `INDIRIZZO`), lo usa nei messaggi e negli inviti, lo dice a Dama Group. Chi ha già l'app sul telefono continua a usarla e ad aggiornarla: niente da reinstallare. Se un giorno
  l'app passa a un altro servizio, il vecchio indirizzo va dato al servizio nuovo. Mai scrivere l'indirizzo a mano nel codice: `casaApp()` nella pagina, `I.indirizzi().vero` nel server.
- **Telefono usato da più persone**: chi entra non trova le cose di chi c'era prima (chiavi `d10.*`), che restano nel cloud di ognuno.
- Prove: `bun prove/profilo.mjs` (42) e `bun prove/gruppo.mjs` (80); più 67 prove con telefoni finti insieme, da 320 a 440 px.

## Lime, 1.0 definitiva (25/12/2026)
- L'utente (24/12): «rifai anche le grafiche di Dama Zampa… cambia i colori sia dell'app che di tutto quanto, falla anziché arancione verde lime. Anche il logo miglioralo, ci sono troppi
  spazi, le scritte non mi piacciono, e fallo verde lime che sia anche abbastanza fluo». Arancione, giallo a strisce e blu notte NON tornano.
- **Logo nuovo**: tondo compatto con Manuel, Christian, il pastore tedesco e il gatto, scritta «DAMA ZAMPA» bianca e lime con la coroncina, «GROOMING», «ADDESTRAMENTO PROFESSIONALE»,
  «ISTRUTTORI CINOFILI ENCI». Lime `#A8FF00`, sfumatura `#D9FF2B` → `#B2FF00` → `#74E600`, verde scuro `#2F7A00`, nero `#0C0D0B`. In `public/`: `zampa-logo.webp`, `zampa-scritta.webp`,
  icone `zampa-icon-*`, `zampa-favicon.png`, `zampa-badge.png`; ritratti `av2-*.webp` e stemmi `zampa-toelettatura.webp`, `zampa-addestramento.webp` ricolorati (pelo e pelle non si toccano).
- **Segni dell'app** (tutti in `public/pop.css`, come ruoli in cima al foglio): il **collare** (`--collare`, `--collare-v`: striscia lime con le orme nere) al posto delle strisce gialle e nere, sotto
  l'intestazione, sopra la barra in basso, di lato sul computer e sullo scontrino; la **collina nera** con il bordo lime sotto i raggi (accesso, Oggi, Addestramento, come nell'icona);
  i pulsanti principali hanno la sfumatura lime `--oro` con scritte nere.
- **Colori delle schede** senza arancione: agenda corallo, cassa gialla, chat acqua, animali rosa, addestramento celeste, listino menta, schede lilla, ordini orchidea, statistiche pervinca;
  taglie: mini rosa, piccola acqua, media lime, grande pervinca, gigante gialla, gatto lilla. Sul fondo lime chiaro il testo colorato è verde scuro (`--main-t`), mai lime.
- **Scelte di colore**: la serie si chiama «Lime fluo». Le scelte di prima (telefono: `d10.colori`, team: `config.colori`) restano in archivio ma non coprono il lime: da ora si salvano in
  `d10.colori2` e `config.colori2`. Dama Work, Arancio e le altre tavolozze si possono ancora scegliere nella finestra «Colori».
- **Accesso**: profili e tastierino del PIN stanno interi nello schermo da 320×568 in su. «Installa l'app» apre il foglio con i passi (`public/installa.js`, uguale in tutte le app Dama:
  non si cambia solo qui; si apre da solo con `?installa` nell'indirizzo).
- **Listino per i clienti** (`drawRate` nella pagina) rifatto nello stesso stile. «Pet therapy» non c'è più da nessuna parte.
- **Locandina** (Listino, Toelettatura, «Locandina da appendere»): `public/listino-zampa-stampa.pdf` in A3 con scritte vettoriali (si stampa anche in A4), `listino-zampa.jpg` a 300 dpi per l'A4,
  `listino-zampa.webp` per i messaggi. Sono file fermi con i prezzi di partenza (`DEF_PREZZI`): se in Listino i prezzi cambiano, la pagina avvisa e la locandina va rifatta.
- Prove: `bun prove/gruppo.mjs` (80), `bun prove/profilo.mjs` (42); tutte le pagine e le finestre guardate a 320, 390 e 1280 px, chiaro e scuro.

## Stelvio collegato (27/12/2026)
- `collegata.ts` dice che cosa Stelvio può vedere (agenda, ordini e scorte, incassi) e fare (segnare un appuntamento, un ordine, un ordine arrivato). `legame.mjs` e `public/legame.js` sono uguali in
  tutte le app Dama: non si cambiano solo qui. Il permesso lo dà un amministratore da Profilo, «App collegate», con il codice di Stelvio e il suo PIN; si toglie da qui o da Stelvio.
- Qui resta solo l'impronta della chiave (`lg_legami`), con il diario di quello che Stelvio ha fatto. Se chi l'ha collegato non è più amministratore il collegamento cade da solo.
- Le righe con i nomi vanno solo a Stelvio di chi ha collegato; `totale` non contiene mai nomi, perché può arrivare a un'IA esterna. In locale: `PROVA_STELVIO` = indirizzo di Stelvio.

## Uffici: gli agenti
- Quattro agenti con un volto e un ufficio, più quelli che il responsabile assume: Giada (segreteria), Marco (clienti), Sara (conti e scorte), Nico (addestramento).
- Ognuno ha dei compiti. Per ogni compito il responsabile sceglie: lo fa da solo, lo prepara e chiede, oppure spento; e l'ora. Cambia anche nome, volto, ufficio, carattere e orario di lavoro.
- Quello che preparano aspetta in «Per te». I messaggi WhatsApp li manda sempre la persona, con un tocco.
- Senza chiave fanno i compiti e rispondono alle domande pronte. Con una chiave Gemini, scritta dal responsabile in fondo a «Uffici», capiscono anche le frasi libere: a Google arrivano sigle al posto di nomi, telefoni ed email.
- `agenti.mjs` (motore), `agenti-squadra.mjs` (chi sono e che cosa fanno qui), `public/agenti.js` e `public/uffici.js` (pagina), `public/agenti/` (volti e uffici). Motore, pagina e immagini sono uguali in tutte le app: si cambiano in `agenti-ai/` sul ramo `claude/fervent-meitner-wyuynl` e si copiano con `node agenti-ai/porta.mjs`.
- Dama Group apre questi uffici con la chiave comune su `/api/agenti/gruppo`.
- Si vedono solo con il ruolo amministratore. Il colore del palazzo in Dama Group è l'opzione `colore` di `AGENTI` in `server.ts`.
