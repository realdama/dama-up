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
| `server.ts` | Accesso, API, Siri, skill Alexa, file dell'app |
| `motore.ts` | Dispositivi, comandi, scene, automazioni, guardia, telecamere, consumi |
| `cervello.ts` | Chat: prima il cervello di casa in italiano, poi Claude se c'è la chiave AI |
| `servizi/tuya.ts` | Smart Life e Klarstein: Tuya Cloud e canale eventi in tempo reale |
| `servizi/imou.ts` | Imou Open Platform, con gli avvisi in arrivo su `/ganci/imou/` |
| `servizi/smartthings.ts` | SmartThings: crea la sua app con un codice temporaneo, poi OAuth |
| `servizi/cloudedge.ts`, `cloudedge_ponte.py` | CloudEdge, con la libreria libera pycloudedge (non ufficiale) |
| `servizi/alexa.ts` | Annunci con Voice Monkey e skill Smart Home privata |
| `servizi/prova.ts` | Casa di prova: dispositivi finti, sempre indicati come tali |
| `public/js/casa.js` | La facciata: finestre accese = luci accese, cielo secondo l'ora |

## Regole da tenere

- L'app si aggiorna ogni 10 secondi, più il canale dal vivo. I servizi esterni hanno un tetto mensile di richieste (Tuya 26.000, Imou 30.000, SmartThings 100.000): `passo()` in `servizi/base.ts` rallenta da solo. Non togliere quel freno.
- Serrature e cancelli: sempre con conferma, mai con la voce di Alexa.
- Testi: frasi semplici e complete, niente parole tecniche.

## Prove

`bun prove/server.mjs` prova tutto il server contro finti servizi che controllano le firme. `node prove/occhio.mjs <cartella> [webkit]` fotografa le pagine.
Non ancora provato con dispositivi veri: i formati seguono le librerie ufficiali di dicembre 2026.
