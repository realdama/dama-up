# Dama Home: stato dell'app

Gestione della casa di Dama (Manuel). Nata il 22/12/2026 al posto di Dama Sea Trade, sullo stesso servizio Railway.

- **Online**: https://dama-home.up.railway.app
- **Codice**: deposito `realdama/dama-up`, ramo `claude/dama-home`, cartella `app-dama-home/`. Il ramo contiene solo quest'app. Ogni push pubblica da solo.
- **Server**: Railway, progetto `dama-sea-trade` (59f6c675-b80b-4e01-a674-a1681b6c2962), servizio `dama-home` (4b194025-7a32-4eb3-bcce-9b301dfaf1f6), Amsterdam, volume su `/data`. Dama Home usa solo `/data/dama-home/`; i vecchi dati di Sea Trade sono in `/data/dama.sqlite`.
- **Variabili**: `CHIAVE_CASA` (32 byte esadecimali: cifra le chiavi dei servizi, se si perde vanno ricollegati), `CODICE_CASA_HASH` (sha256 del codice di attivazione del primo utente), `STATUS_KEY` (per `/api/resoconto?k=`), `RESET_EMAIL` (chi manda le istruzioni a chi ha dimenticato la password), `INDIRIZZO` (facoltativa: fissa a mano il dominio da scrivere nei collegamenti), `GRUPPO_KEY` (la stessa di Dama Group: senza, l'app non si collega).

Il deposito è pubblico: mai password, codici, chiavi o dati della casa in questi file.

## Com'è fatta

| File | Cosa fa |
|---|---|
| `server.ts` | Porta d'ingresso: accende una casa per ogni famiglia e ci manda le richieste (`/f/<id>/` cambia casa) |
| `casa.ts` | Una famiglia: accesso, API, chat di famiglia, foto, note, Siri, skill Alexa, file dell'app |
| `motore.ts` | Dispositivi, comandi, scene, automazioni, guardia, telecamere, consumi |
| `cervello.ts` | Chat: prima il cervello di casa in italiano, poi Claude se c'è la chiave AI |
| `servizi/tuya.ts` | Smart Life e Klarstein: Tuya Cloud e canale eventi in tempo reale |
| `servizi/imou.ts` | Imou Open Platform, con gli avvisi in arrivo su `/ganci/imou/` |
| `servizi/smartthings.ts` | SmartThings: crea la sua app con un codice temporaneo, poi OAuth |
| `servizi/cloudedge.ts`, `cloudedge_ponte.py` | CloudEdge, con la libreria libera pycloudedge (non ufficiale) |
| `servizi/alexa.ts` | Annunci con Voice Monkey e skill Smart Home privata |
| `servizi/ponte.ts`, `public/ponte.py` | Ponte di casa: programma su un computer in casa per Fire TV, Chromecast, Google TV, Apple TV, HomePod |
| `servizi/homeassistant.ts` | Home Assistant con indirizzo https e token |
| `servizi/ascolta.ts` | Comandi a voce trascritti sul server con whisper.cpp (serve all'iPhone dalla schermata Home) |
| `servizi/cartellino.ts` | `/api/centrale`: risponde alla Centrale delle app, che sta in Stelvio |
| `servizi/prova.ts` | Casa di prova: dispositivi finti, sempre indicati come tali |
| `servizi/animali.ts` | Gli animali di casa: schede, giornata, salute, peso, spese, avvisi |
| `collegata.ts` | Che cosa Stelvio può vedere e fare, con i permessi dati dal capofamiglia |
| `public/js/guide.js` | Collegare i dispositivi, un passo per schermata |
| `public/js/casa.js` | La facciata: finestre accese = luci accese, cielo secondo l'ora |

## Versione 1.1 (27/12/2026): musica rock

- `public/js/musica.js` è lo stesso file di Dama Work, DamaLog e Dama Shield: rock suonato dal telefono (Web Audio), niente file da scaricare e niente canzoni di altri. Non si cambia solo qui.
- Parte da sola al primo tocco finché non la spegni. Si spegne dal tasto in alto nel Menu, dal Profilo o da Impostazioni, dove si scelgono anche genere e volume. Tace con la diretta delle telecamere, mentre l'app parla e mentre ascolta (`musica.zitta` e `musica.riparti` in `profilo.js`).
- La scelta sta sul telefono (`dama.musica`). Chi aveva spento la musica di prima la trova spenta.
- `public/suoni/casa.m4a` non si usa più: resta per i telefoni che hanno ancora in memoria la versione vecchia.

## Versione 1.0 definitiva (24/12/2026)

- È la 11.4 con il cambio di indirizzo: l'utente vuole tutte le app con la scritta «1.0 definitiva». Il numero è solo una scritta: i telefoni si aggiornano guardando l'impronta dei file (`BUILD`), quindi può anche scendere.
- **Cambio di indirizzo, senza reinstallare niente**: su Railway si *aggiunge* il dominio nuovo al servizio (Settings → Networking → Custom Domain) e quello vecchio **non si toglie mai**. L'app riconosce da sola il dominio nuovo al primo accesso (`in_indirizzi`, in `insieme.mjs`; la porta d'ingresso lo passa alla casa in `x-indirizzo`), lo usa in inviti, email, Siri, Alexa, ponte e «L'app vera», e avvisa il capofamiglia. Chi ha già l'app sul telefono non deve fare niente. Se un giorno cambia il servizio, il nome `….up.railway.app` vecchio va dato al servizio nuovo.
- `ponte.py` prende l'indirizzo nel momento in cui si scarica. I ponti già installati continuano a usare quello vecchio, che resta valido.

## Animali, collegamenti a passi, «Installa» (27/12/2026)

- **Animali** (`servizi/animali.ts`; `public/js/animali.js`, `animali-carte.js`, `musi.js`): una scheda per ogni animale con foto, giornata da spuntare, salute con le date e gli avvisi, peso, spese, ricordi, documenti e la scheda da dare a chi lo tiene. Vale la prima spunta. Gli ospiti vedono solo gli animali che la famiglia sceglie di mostrare. Le prossime date sono anche nella pagina Casa.
- **Collega dispositivi** (`public/js/guide.js`), rifatto perché era troppo complicato: «Che cosa vuoi collegare?», poi «Con quale app lo accendi oggi?», poi un passo per schermata con un pulsante grande. Le cose tecniche stanno chiuse in «Per chi è esperto». I passi stanno in `PASSI` (titolo, spiegazione, pulsante; l'ultimo ha il modulo), le domande in `COSE`. Gli indirizzi sono `#account/luci`, `#account/smartlife/3`, `#account/smartlife` (già collegato).
- **Installa**: `public/js/installa.js` è uguale in tutte le app Dama e non si cambia qui. Si apre dalle impostazioni o con `/?installa`.
- L'ospite non vede più inviti a collegare né la nota della casa di prova.
- **Prove**: `bun prove/animali.ts`; `node prove/collega.mjs [cartella foto]` apre ogni passo su telefono, telefono stretto e computer.

## Stelvio collegato (27/12/2026)

- `collegata.ts`: Stelvio può vedere com'è la casa, faccende e scadenze e la spesa; può accendere e spegnere, muovere le tapparelle, avviare scene e modalità, aggiungere alla spesa e ai promemoria. Lo collega solo il capofamiglia della prima casa: Profilo, «App collegate», codice di Stelvio e password.
- **Mai da Stelvio**: porte, cancelli, serrature, telecamere, sirena, quello che scalda, le cose private. La sorveglianza si può accendere ma non spegnere, nemmeno con una scena. Le scene passano solo se ogni loro azione sarebbe permessa (`scenaOk`); quelle nate nelle altre app mai. Tutto quello che chiederebbe la conferma sul telefono resta in Dama Home.
- Le azioni passano da `CHI.run("stelvio", …)`: nel diario di casa si legge «Da Stelvio».
- `legame.mjs` e `public/js/legame.js` sono uguali in tutte le app Dama: non si cambiano solo qui. Qui resta solo l'impronta della chiave (`lg_legami`).

## Versione 11.4 (24/12/2026): Dama Group, scudo, segnala e blocca, elimina account

- **Di proprietà di Dama Group**: riga con lo stemma in fondo al menu, nelle impostazioni e nella pagina di accesso. Si apre una finestra con privacy, condizioni, assistenza, parole offensive, permesso per l'AI ed eliminazione dell'account. Le finestre sono le stesse in tutte le app: `gruppo.js`, `gruppo.mjs`, `gruppo.svg` e `scudo.mjs` (**non cambiarli solo qui**, l'originale sta con Dama Group sul ramo `claude/bold-edison-21n6ps`). I testi veri di quest'app stanno in `gruppo-testi.mjs`: se l'app raccoglie un dato nuovo, va scritto lì.
- **Scudo** (`scudo.mjs`, davanti a tutto in `server.ts`): ferma chi manda troppe richieste, chi prova tante password, i corpi troppo grandi e le connessioni lente. Dopo password sbagliate da un altro telefono, chi ha già usato l'app entra lo stesso dal suo. Un attacco enorme lo ferma l'ospitante: su Railway c'è «Under Attack Mode» nel servizio.
- **Chat e bacheca**: si tocca il messaggio di un altro per copiarlo, segnalarlo o bloccare la persona. Chi è bloccato non lo sa; i suoi messaggi, le sue note e i suoi avvisi non si vedono più. Le segnalazioni arrivano in Dama Group. Le parolacce diventano asterischi (si può spegnere).
- **AI solo con il permesso**: Claude riceve qualcosa solo dopo il sì della persona, che si può togliere quando si vuole. I comandi di casa funzionano comunque, sul server.
- **Elimina il mio account**: in «Il tuo accesso». Se resta qualcuno, il più anziano diventa capofamiglia; se la persona è sola, si cancella tutta la casa. Una casa cancellata resta 14 giorni in `cestino/`, poi sparisce. Password sbagliata = errore 400 (non 401, che farebbe uscire il telefono).
- **Dama Group**: `GET /api/gruppo` con la chiave dà solo numeri. `POST` serve per copia, riavvio, avviso a tutti, dati della società e risposte alle segnalazioni. Le case sono processi separati: la porta d'ingresso parla con loro solo dall'interno (`/interno/*`, da fuori è 404).
- **Per il controllo di Apple**: come prova si può creare una seconda famiglia «Casa demo» con la casa di prova accesa (dispositivi finti, indicati come tali) e dare a Apple quell'accesso. I nomi di altre marche servono solo a dire con che cosa si collega l'app.
- **Prove**: `bun prove/gruppo.mjs` (78 controlli: segnalazioni, blocchi, permesso AI, eliminazione, scudo, Dama Group).

## Versione 11.3 (23/12/2026): profilo, colori, musica, password dimenticata

- **Profilo**: si tocca l'avatar in alto a destra. Dentro ci sono foto, nome e colore, musica e suoni, Colori, telefoni collegati, cambio password, «È l'app vera?». Le finestre sono le stesse in tutte le app Dama: `public/js/insieme.js` e `public/js/colori.js` (non cambiarli solo qui), `public/js/avvio.js` li prepara prima della pagina e `public/js/profilo.js` li collega a Dama Home.
- **Colori**: tavolozze pronte, colori propri, chiaro/scuro/automatico e un colore per ogni pagina, dispositivo acceso e riquadro. Ognuno ha i suoi (`colori:<uid>` in `meta`), il capofamiglia può darli a tutti (`colori:tutti`); vince la scelta più recente. Con i colori di partenza l'app è identica a prima. In `public/css/colori.css` ogni colore fisso di `app.css` diventa un ruolo.
- **Musica e suoni**: accesi da soli, partono al primo tocco (iPhone non permette prima) e tacciono con il telefono in silenzioso, col microfono e durante le dirette. Il pulsante con l'altoparlante spegne tutto. `public/suoni/casa.m4a` è un brano originale, senza diritti di altri.
- **Password dimenticata**: dalla pagina di accesso la persona scrive nome utente e la sua email. Il capofamiglia riceve la notifica, tocca «Crea le istruzioni» e trova l'email già scritta da mandare dalla sua posta (indirizzo nella variabile `RESET_EMAIL`). Il codice vale 2 giorni e una volta sola; nell'archivio resta solo l'impronta.
- **Se resta fuori l'unico capofamiglia**: su Railway si mette `RIENTRO_HASH` = sha256 di un codice di 8 caratteri tra `A-Z` e `2-9` (senza trattino); quel codice vale 2 giorni in «Ho già il codice», una volta sola. Poi si toglie la variabile.
- **Sicurezza**: password facili rifiutate, avviso quando entra un telefono nuovo, elenco dei telefoni con «Scollega», avviso prima di aprire siti esterni, indirizzo vero dell'app sempre in vista. Chi esce o viene scollegato non riceve più gli avvisi su quel telefono.
- **Prove**: `bun prove/profilo.mjs` (server, 5 secondi). `prove/nuove.mjs` vuole un Python con `pychromecast`, `pyatv`, `androidtvremote2`: indicarlo in `PY`.

## Versione 11 (23/12/2026)

- Stile pop cartoon: contorni d'inchiostro, colori pieni, ombre dure, puntini. Caratteri Bangers e Baloo 2. Tutto in `public/css/app.css`.
- Fino a 20 persone per famiglia e 10 famiglie in più (le crea solo il capofamiglia della prima casa). Ogni famiglia ha dati, chiave e processo propri in `famiglie/<id>`.
- Account personali: `servizio~<uid>`. Con «Li vedo solo io» i dispositivi non compaiono agli altri, né in scene, guardia e automazioni.
- Senza rete: `scrivi()` in `base.js` mette in coda note, spesa, promemoria, memoria e messaggi, e li manda quando torna internet. I comandi ai dispositivi non vanno mai in coda.

- Contatti (11.1): ogni voce può avere un numero (WhatsApp e Chiama) e il link d'invito di un gruppo (`gruppo`, solo `chat.whatsapp.com`). Li vede tutta la famiglia, non gli ospiti.

## Colori più carichi (23/12/2026)

- L'utente: colori troppo chiari. Le schede sono passate a `#FFFCF5` e il viola dei pulsanti a `#7A4CEF`. Il tema notte non cambia.
- 11.2: lo sfondo di giorno è il **cielo blu** della casetta (`--fondo:#55CDF5`), scelto fra quattro colori fotografati: i dispositivi accesi, gialli, si vedono subito e l'app non somiglia a Dama Work. Non tornare al giallo chiaro.
- Le rifiniture 11.2 stanno in fondo a `app.css`: titoli bianchi con contorno, una tinta per ogni sezione di «Note e spesa», fascia dietro l'orologio quando si scorre (`body.scorsa`), file che sfumano sul bordo, tasto Parla piccolo nelle chat, stanze in due colonne sul computer.

## Regole da tenere

- L'app si aggiorna ogni 10 secondi, più il canale dal vivo. I servizi esterni hanno un tetto mensile di richieste (Tuya 26.000, Imou 30.000, SmartThings 100.000): `passo()` in `servizi/base.ts` rallenta da solo. Non togliere quel freno.
- Serrature e cancelli: sempre con conferma, mai con la voce di Alexa.
- Testi: frasi semplici e complete, niente parole tecniche.

## Prove

`bun prove/server.mjs` prova tutto il server contro finti servizi che controllano le firme. `bun prove/nuove.mjs` prova le novità 11 (chat, famiglie, ponte con una finta Fire TV, Home Assistant). `node prove/occhio.mjs <cartella> [webkit]` e `node prove/occhio11.mjs <cartella> [webkit]` fotografano le pagine. `node prove/spento.mjs [webkit]` prova l'uso senza rete.
Non ancora provato con dispositivi veri: i formati seguono le librerie ufficiali di dicembre 2026.
