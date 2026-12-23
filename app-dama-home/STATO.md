# Dama Home: stato dell'app

Gestione della casa di Dama (Manuel). Nata il 22/12/2026 al posto di Dama Sea Trade, sullo stesso servizio Railway.

- **Online**: https://dama-home.up.railway.app
- **Codice**: deposito `realdama/dama-up`, ramo `claude/dama-home`, cartella `app-dama-home/`. Il ramo contiene solo quest'app. Ogni push pubblica da solo.
- **Server**: Railway, progetto `dama-sea-trade` (59f6c675-b80b-4e01-a674-a1681b6c2962), servizio `dama-home` (4b194025-7a32-4eb3-bcce-9b301dfaf1f6), Amsterdam, volume su `/data`. Dama Home usa solo `/data/dama-home/`; i vecchi dati di Sea Trade sono in `/data/dama.sqlite`.
- **Variabili**: `CHIAVE_CASA` (32 byte esadecimali: cifra le chiavi dei servizi, se si perde vanno ricollegati), `CODICE_CASA_HASH` (sha256 del codice di attivazione del primo utente), `STATUS_KEY` (per `/api/resoconto?k=`).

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
| `public/js/casa.js` | La facciata: finestre accese = luci accese, cielo secondo l'ora |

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
