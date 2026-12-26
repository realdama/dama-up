# Passaggio di consegne (26 dicembre 2026)

Lavoro della chat «CENTRALE OPERATIVA» non ancora pubblicato, passato alla chat «Comando di tutte le chat» su richiesta dell'utente.
Questa cartella non fa partire nessuna pubblicazione: i servizi guardano solo le cartelle delle app. Quando tutto è unito si può togliere.
Il deposito è pubblico: qui non ci sono chiavi, PIN, codici o dati personali.

## Che cosa c'è
| Cartella | Che cos'è | Si unisce a |
|---|---|---|
| `sea-trade/app-dama-sea-trade/` | solo i file cambiati o nuovi: uffici degli agenti (1.1.0) e risposta alla foto del pesce (`occhio.mjs` e le rotte in `server.js`) | ramo `claude/fervent-meitner-wyuynl`, base c7c6312 |
| `home/app-dama-home/` | solo i file cambiati o nuovi: sezione Animali con le schede | ramo `claude/dama-home`, base 5a9ff31 |
| `pesci/` | testi completi dell'enciclopedia, elenco delle specie, script, foto scelte, riconoscitore | dentro Dama Sea Trade |
| `strumenti/` | avvio delle app in locale con dati finti (`accendi*.sh`), controlli visivi (`occhi/`), file comuni e loro prove (`comune/`) | servono solo per provare |

Per unire: `git worktree add <cartella> origin/<ramo>`, poi copiare sopra i file della cartella qui accanto. Nessun file va cancellato.
Gli script hanno dentro il percorso della mia cartella di lavoro: cambiarlo con il proprio prima di usarli.

## Dama Sea Trade: a che punto è
- Fatto: uffici degli agenti (script ufficiale `agenti-ai/ganci/seatrade.sh` già passato); `occhio.mjs` (Claude, ChatGPT o Gemini: specie, voto Extra/A/B/Da scartare, segni visti, problemi, stato, origine, indizi di provenienza, taglia, consigli); in `server.js` le rotte `GET /api/pesce`, `POST /api/pesce/chiave` (solo responsabile), `POST /api/pesce/foto` (serve il permesso «ai» della persona, da 1 a 3 JPEG in base64, 40 foto al giorno a persona e 150 in tutto, la foto non si salva), i file grandi `.wasm.br` e `.bin.br` letti dal disco, la CSP con `'wasm-unsafe-eval'`.
- ATTENZIONE: `server.js` importa `./public/js/schede.js` e il nuovo `catalogo.js`: finché non ci sono, il server non parte.
- NON ancora provato: niente di tutto questo è passato dalle prove (`node prove/server.mjs`, `prove/commercio.mjs`, `prove/agenti.mjs`, `prove/agenti-squadra.mjs`). Manca `prove/occhio.mjs` con servizi finti (`ANTHROPIC_BASE_URL`, `OPENAI_BASE_URL`, `GEMINI_BASE_URL`).
- Mancano: le pagine, lo stile, il testo privacy in `gruppo-testi.mjs` (Claude/Anthropic, ChatGPT/OpenAI, Gemini/Google, solo se il responsabile scrive una chiave), il campo `ai:{nome,testo,manda:[…]}` in `Gruppo.prepara` (`public/js/profilo.js`), `installa.js`, le voci in Oggi, Altro e «Nuovo», STATO.md.

## Pagine previste per l'enciclopedia
`#pesci` (cerca, pulsante grande «Che pesce è? Fai una foto», carte colorate, sezioni, «di stagione adesso», griglia) · `#pesce/<k>` scheda intera al posto del foglio dal basso (foto, come si riconosce, con chi si confonde, qualità, prezzo tuo e poi indicativo con fonte e mese oppure livello da € a €€€€, taglie e misura minima, 12 mesi, provenienze, cucina, feste, curiosità; Etichetta, Lotto, Ordine, Condividi) · `#pesci/foto` · `#pesci/qualita` (domande per tipo, risultato Extra/A/B/Da scartare da mandare su WhatsApp, tabella di freschezza del Reg. CE 2406/96, difetti) · `#pesci/mercato` e `#pesci/mercato/<k>` (come si vende davvero, taglie prima/seconda/terza, provenienze) · `#pesci/feste` (per tipo di cucina) · `#pesci/curiosita` · `#pesci/guida` · `#pesci/domande` (tre domande, senza rete, con i campi `f:`).
La foto: prima il riconoscitore sul telefono (senza rete, primi 3 con foto), poi i colori di branchie e occhio confrontati con la tabella, poi la risposta completa se c'è una chiave, e sempre i pulsanti «Chiedi a Claude» e «Chiedi a ChatGPT» con la foto e la domanda già pronta.
Limiti da scrivere chiari: un filetto non si riconosce con certezza, odore e tatto non si vedono, l'origine la provano solo etichetta e documenti.
Prezzi: sempre «indicativo», con fonte e mese; mai numeri inventati; prima quello dell'utente.

## Testi dei pesci (`pesci/`)
`python3 -I leggi.py` li legge e li controlla: 173 schede, 24 prodotti, 16 cucine, 86 piatti, 7 tipi di controllo, 29 difetti, 0 errori. Funzioni: `schede() prodotti() feste(prod) qualita() difetti(qual)`.
Forma di una scheda: `{r:[…], x:[[chiave, differenza]…], q,t,z,c,u,n?, s:[mesi], p:[[che cosa,min,max,fonti,AAAA-MM]…] oppure e:1-4, f:[forma,[colori],[segni]]}`.
Forme attese da `occhio.mjs`: QUALITA `{k,nome,es,d:[[parte,domanda,ottimo,buono,così così,no]…]}`, DIFETTI `[tipo,chiave,nome,vuol dire,che fare,gravità]`, PRODOTTI `{k,nome,sp,c,tg:[[sigla,valore]],pr:[[luogo,zona,come]],oc,ft}`.
`schede.json` è già pronto (specie, schede, prodotti, feste, qualita, difetti, fonti): basta farne `public/js/schede.js` e il nuovo `catalogo.js`.

### Foto (`pesci/foto`, `pesci/carte`, `foto.json`): finite, guardate a occhio una per una
413 foto vere di 170 specie. `foto/<k>.webp` principale (lato lungo 760), `foto/<k>-2.webp` e seguenti (520), `carte/<k>.webp` 360×270 per la griglia.
`foto.json`: `{k:[[file, autore, licenza, osservazione iNaturalist, larghezza, altezza]…]}`. Autore e licenza vanno sempre scritti sotto la foto, con il collegamento
`https://www.inaturalist.org/observations/<numero>` (337 CC BY, 42 CC0, 34 CC BY-SA). «autore su iNaturalist» compare solo su foto CC0.
Senza foto vera e libera: `gambero-argentino`, `moscardino-muschiato`, `storione-cobice` (usare un disegno con scritto «disegno», mai la foto di un'altra specie).
Errore corretto: `raccogli.py` per `palamita` e `storione-beluga` prendeva dei fiori (nome scientifico simile); i nomi giusti sono in `dati/taxa.json`, la correzione in `correggi.py`.
Per `razza`, `calamaro`, `seppia` l'archivio aveva quasi solo uova e ossi: tolti (`generi.py`, `extra.py`).

### Riconoscitore senza internet (`pesci/riconosci`): finito e provato in Chromium
Va in `public/pesce/`: `server.js` serve già `dino.bin.br` come `/pesce/dino.bin` e `ort-wasm-simd-threaded.wasm.br` come `/pesce/ort-wasm-simd-threaded.wasm`. Serve la regola CSP `'wasm-unsafe-eval'` (già messa) e `worker-src 'self'`.
Uso: `const { prime } = await riconosci(foto, avanza)` da `riconosci.js`; primo scarico circa 22 MB, poi resta sul telefono e funziona senza rete. Non va nell'elenco dei file che `sw.js` scarica subito.
Precisione su 2.400 foto circa mai viste (stesso pesce mai in entrambe le parti), 146 specie: giusto al primo posto 74,5%, tra i primi tre 88%, tra i primi cinque 91%; foto di pesce pescato 70,7% e 86,5%.
Quando dà 90% o più ha ragione 97 volte su 100 (succede in 4 foto su 10). Nel browser, 70 foto mai viste: 52 al primo posto, 64 tra i primi tre, circa 1 secondo l'una sul server.
Si confondono le specie quasi uguali (astice europeo e americano, cozza nostrana e atlantica, platessa e passera, vongola verace e filippina): mostrare sempre i primi tre con le foto e «come distinguerli» (`x` della scheda).
Non le sa riconoscere, per mancanza di foto, 27 specie: tra queste gambero rosso, viola, argentino e carabinero, calamaro, calamaretto e totano. Per queste dire di usare la risposta con Claude, ChatGPT o Gemini. Non provato su iPhone vero.

## Dama Home: a che punto è
Sezione Animali fatta (82 prove passate prima degli ultimi ritocchi). Da fare: unità del peso in carattere Testo più piccolo (`partePeso` in `animali.js`), nota «casa di prova» nascosta agli ospiti (`casa.js` riga 119), prova senza rete, collegamenti più semplici in `public/js/guide.js` («Che cosa vuoi collegare?» → «Con quale app lo accendi oggi?» → un passo per schermata con un solo pulsante grande, campi tecnici sotto «Per chi è esperto»), `installa.js`, STATO.md, poi le prove `gruppo server profilo nuove spento occhio animali`.

## Uffici degli agenti nelle altre app
Nel ramo `claude/fervent-meitner-wyuynl`, `agenti-ai/ganci/`: `gruppo.patch` (Dama Group 1.3), `zampa.py` con `zampa-uffici.js` e `zampa-prova.mjs`. DamaLog li ha già.
