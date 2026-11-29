---
name: "video-tiktok-dama-reservee"
description: "Montare video TikTok verticali per il canale Dama Reservèe (ittico/prodotti di nicchia) partendo da uno o più vocali, GIUSTI AL PRIMO COLPO: verifica dei fatti con fonti, foto e video veri verificati per specie e luogo, voce dell'utente chiara e lineare (DeepFilterNet3, tagli solo sui silenzi veri, velocità e volume uniformi, DNSMOS), musica professionale, grafiche UNICHE in STILE MARINO premium, esempi concreti, certificazioni, logo ufficiale, copertina e didascalia, controllo finale automatico prima dell'invio. Usare SEMPRE quando l'utente scrive \"crea video\" o \"genera video\" e manda un vocale, e per ogni modifica a un video del canale."
---

# Video TikTok — stile Dama Reservèe (aggiornata 28 nov. 2026)

Obiettivo: video 9:16 (1080×1920, 30 fps) moderni, spettacolari e da far diventare virali, nel mondo ittico di nicchia e di lusso.
Lavorare in autonomia, senza domande. Risposte all'utente brevi, in italiano.
Il progetto è pronto nel repo **realdama/dama-up**: `remotion/`, `pipeline/` e `CLAUDE.md` (note tecniche e storico). Va riusato, non si riparte da zero.

## 0. REGOLA N. 1 — GIUSTO AL PRIMO COLPO (niente "200 modifiche", niente crediti sprecati)
L'utente (28/11/2026): "non voglio 200 modifiche e crediti sprecati, ma video in cui verifichi che informazioni e foto
siano giuste, spettacolari e con audio lineare". Quindi il PRIMO video consegnato deve già essere quello definitivo.
Si consegna solo dopo che TUTTI i controlli della sez. 9 sono passati. Ogni errore trovato lo correggi da solo, prima.
Ordine di lavoro fisso (mai saltare un passo, mai rifare il render completo più di una volta):
1. **Trascrivi** il vocale (Whisper large-v3 su clip corti) e scrivi il testo pulito.
2. **Verifica i fatti** (sez. 2): tabella frase → vero/falso/non verificabile → 2 fonti. Solo dopo si tocca l'audio.
3. **Voce** (sez. 3) con le misure. Se una misura non passa, si sistema la voce ORA, non dopo il render.
4. **Piano inquadrature** scritto (`remotion/src/<video>/media.json`): per ogni frase, cosa si vede, fonte, licenza,
   specie/luogo controllati a vista. Nessuna immagine "che più o meno c'entra".
5. **Prove su fotogrammi fissi** (`node remotion/stills.mjs <Comp> <dir> 0.4 <sec…>`), una per scena: testi leggibili,
   niente sovrapposizioni, niente momenti vuoti. Correggere qui (costa secondi, non un render).
6. **Un solo render completo**. Correzioni locali solo con `remotion/ranges.mjs` + splice (mai tutto da capo).
7. **Controllo finale** (sez. 9) sull'MP4 vero, poi consegna con un unico messaggio (MP4 + copertina + didascalia + esito dei controlli).
8. **Salvare i file pesanti** (sez. 10) prima di chiudere: il contenitore cloud si cancella e con lui voce, mix e MP4.

## 0-bis. LA FORMULA CHE HA FUNZIONATO (video di successo indicato dall'utente il 28/11: "Rosso o viola?", 76 s)
Usarla come modello per ogni nuovo video (`videos/rosso-o-viola.mp4`, codice `remotion/src/rv/`):
1. **Durata ~75 s**, un solo tema. Contenuti lunghi (es. il tonno 3:29) restano possibili se l'utente li chiede, ma il
   formato che ha avuto successo è corto.
2. **Gancio = DILEMMA A vs B** nei primi 2 s: due foto VERE a schermo diviso con "VS", domanda ("QUALE SCEGLI?") e due
   scritte in sequenza ("SEMBRANO CUGINI…" → "MA NON SONO UGUALI!").
3. **Ogni frase ha la sua infografica che si costruisce SULLE PAROLE** (un elemento nuovo circa ogni secondo): carta
   identikit con foto vera + nome latino + ✓ che compaiono sulle parole; mappe con segnaposti che si accendono quando
   la voce nomina il luogo; vassoio 1 KG per il calibro; barra UE con STOP + calendario giorni; anno + barra -6 %;
   catena "meno pesca → meno prodotto → prezzi più alti"; timbri RARO / SELVAGGIO / PROTETTO.
4. **Informazioni utili a chi compra**: dove si pesca e dove si trova, come si sceglie (calibro = pezzi/kg), perché
   costa (quote UE, giorni di pesca), dove comprarlo VICINO allo spettatore (aste del Lazio: Civitavecchia, Fiumicino,
   Anzio), per chi è ("per chi ama il crudo").
5. **Finale che fa commentare**: schermo diviso TEAM A / TEAM B con "?" + "SCRIVILO NEI COMMENTI", poi logo.
6. Voce continua (~3 parole/s, nessuna pausa oltre 0,35 s), sottotitoli 1-2 parole, transizioni a scia diagonale nei
   colori dei due protagonisti, foto vere sullo sfondo.
7. Componenti pronti: `remotion/src/rv/Scenes.tsx` (2 protagonisti) e `remotion/src/serie/Speciale.tsx` (3 protagonisti:
   `Gancio3`, `Identikit`, `Timbri`, `TimbroSolo`, `Team3`) + sezioni colore/sfondo (`sez` di Episodio, `bg_*.jpg` sfocati
   prima in PIL). L'utente (29/11): ogni video deve essere "speciale" a questo livello, anche quando è lungo.

## 1. Le richieste fisse dell'utente
0. **PROFESSIONALE e di lusso**. Bocciati come "non professionali": "Diario di bordo" (carta, scrittura a mano, Post-it,
   omini), stile pixel/8-bit, musica sintetizzata in numpy. Stile approvato: **documentario premium marino** (sez. 5).
1. **AUDIO lineare** (priorità assoluta): voce SUA (mai TTS o voci clonate al posto suo), uniforme in volume e velocità,
   chiara, abbastanza alta, nessuna parola tagliata, nessun disturbo, musica che si sente ma non copre.
2. **Grafiche UNICHE per ogni video**, legate alla storia, sempre in **STILE MARINO** (blu notte, oceano, azzurro,
   corallo, ottone, oro champagne). Precise, realistiche, simpatiche.
3. **Foto e video VERI** del soggetto, del luogo e dell'esempio citato. Certificazioni (timbri, documenti, enti) ed
   esempi concreti: confronti di misura, persone, oggetti, distanze, prezzi, grafici.
4. **Verità**: ogni dato verificato. Le frasi si tolgono solo se false o non verificabili, MAI per accorciare
   (il video corto che saltava frasi è stato bocciato).
5. **Formato virale approvato** ("Tonno completo", 28/11/2026): TUTTE le frasi, voce +5% per tratto (+3% sulle parole
   difficili), un'inquadratura nuova ogni 1,5–3 s (media ~2,2 s), ogni immagine = ciò che la voce dice in quel momento,
   hook nei primi 2 s. Durata libera fino a ~4 minuti.

## 2. Verifica dei fatti (OBBLIGATORIA, prima del montaggio)
- Strumenti (usarne almeno 2 indipendenti per ogni dato): **Perplexity** (`perplexity_ask`, `perplexity_research` per
  i dati difficili), **Tavily** (`tavily_search`, `tavily_extract`), **Firecrawl** (`firecrawl_search`,
  `firecrawl_scrape` per leggere la fonte, `firecrawl_research_search_papers` per articoli scientifici), **WebSearch**.
- Fonti preferite: regolamenti UE (eur-lex), ICCAT, FAO, FishBase, Masaf, articoli scientifici, agenzie di stampa.
- Se un dato è falso o non verificabile: tagliare la frase e dirlo all'utente con le fonti. Se è dubbio ma plausibile:
  tenerlo e segnalarlo. Le cifre a schermo devono coincidere con la fonte (arrotondamenti dichiarati con "≈").
- Fatti già verificati sono in `CLAUDE.md` (gambero rosso/viola, tonno: ICCAT 2006, eBCD, quote 2026-28, Toyosu 2026…).

## 2-bis. Regole aggiunte il 28/11/2026 (serie del tonno)
- MAI scritte tipo "EP. 1/3", "EPISODIO 2", "segui la serie" nel video: deve sembrare un video professionale unico.
- Stile scelto dall'utente: INFOGRAFICA 3D MARINA + foto/video REALI + esempi REALISTICI (es. 600 kg = una mucca vera;
  tonno gigante vero accanto a persone; villa vera; asta vera di Toyosu). Kit: `remotion/src/serie/Kit5.tsx`.
- Voce: usare `pipeline/voce_serie.py` (vedi CLAUDE.md): niente pause lunghe, velocità uniforme per frase misurata sul segnale.
- Se nel vocale una parola è pronunciata male, chiedere SUBITO all'utente un vocale corto con la frase giusta: gli innesti
  di sillabe non hanno funzionato ("pescivendolo").

## 3. Audio — catena ATTUALE (approvata con "La famiglia del tonno")
1. **Più vocali** → unirli in ordine numerico (`pipeline/unisci_vocali.py`), stacco 0,28 s, livello pareggiato per file.
2. **Pulizia**: DeepFilterNet3 (`pipeline/dfn_run.py`, `atten_lim 24`). In alternativa da CONFRONTARE (mai alla cieca):
   ElevenLabs `isolate_audio`; si tiene quella con DNSMOS più alto e Whisper migliore.
3. **Pause**: si accorciano SOLO i silenzi veri (< -42 dB, ≥ 0,18 s): tra parole 0,12 s, virgola 0,20 s, fine frase 0,30 s.
   MAI accorciare silenzi DENTRO le parole (chiusure delle consonanti → parole "tagliate").
4. **Respiri e rumori** fuori dalle parole: -14 dB.
5. **Velocità uniforme**: misurare la velocità LOCALE (finestre di 4 parole, sillabe/s, numeri contati come si
   pronunciano: "600 kg" = sei-cen-to chi-li). Deformazione continua parola per parola (`pipeline/voce_uniforme_parole.py`,
   WSOLA pytsmod) oppure atempo per tratto (`pipeline/voce_virale.py`). MAI atempo su tutta la voce in blocco.
   Obiettivo: dev ≤ 0,6 sill/s.
6. **Volume uniforme**: per pezzo ±9 dB + passata lenta 1,2 s ±3 dB (`voce_uniforme.py level`). Obiettivo: dev ≤ 1 dB
   su 1,5 s. VIETATI compressori, livellatori parola per parola, RNNoise/afftdn forti.
7. **EQ leggera**: highpass 75, -2 dB a 220 Hz, +3 dB a 3,2 kHz, +1 dB a 7,5 kHz.
8. **Prime parole**: DeepFilterNet può cancellare un articolo debole a inizio frase ("Il" tonno): confrontare l'energia
   con l'originale e reinserire il tratto originale (+14 dB) se manca; verificare con Whisper su clip corto.
9. **Parola pronunciata male**: ricostruire la sillaba con un pezzo della stessa voce (RMS pareggiato, dissolvenze 8 ms,
   Whisper in 3–6 contesti). Ogni innesto SOLO dentro silenzi veri trovati sul segnale (`pipeline/innesta_segmento.py`),
   mai sui confini parola di Whisper (sbagliano di 100–150 ms).
10. **Musica PROFESSIONALE**: Mixkit (gratuita, uso commerciale, senza crediti; `pipeline/mixkit_music.py`
    scan/analyze/loop; file `https://assets.mixkit.co/music/<id>/<id>.mp3`), allungata con `pipeline/estendi_musica.py`
    perché il colpo finale cada sul logo. Brani approvati: "Drawing the Sky" (606), "Uplift Me" (35).
    In alternativa ElevenLabs `compose_music` (originale, controllare prima `check_subscription`: consuma crediti).
    VIETATI ticchettii, pop, riser di rumore, hi-hat.
11. **SFX**: whoosh morbidi sui tagli, colpo basso sui numeri, onde/acqua; ElevenLabs `text_to_sound_effects` per suoni
    marini veri (onde, gabbiani, sartie, ghiaccio). Mai SFX sopra parole delicate (un whoosh sul "-lo" faceva sentire
    "pescivennilo").
12. **Mix**: voce -16 LUFS (EQ leggera: -2 dB 250 Hz, +2,5 dB 3,5 kHz, shelf +1,5 dB 8,5 kHz, de-esser 0,3; DNSMOS da
    misurare: non deve scendere), musica -26,5 LUFS (l'utente 29/11: "poca musica"; -23,5 era troppo) con ducking PER BANDE guidato dalla voce (sopra 300 Hz -10 dB, bassi solo
    -3 dB: la musica si sente SEMPRE, le parole restano chiare; chiavi `split`, `lo_db`, `mus_lufs`, `duck_db` nel json di
    `pipeline/mix_virale.py`), voce sopra la musica ≈ 14 dB (mediana, `DUMP_MUS=1` + controllo per secondo). Sotto le
    parole delicate solo un calo breve con rampe (0,3; "obeso" 0,12 anche sui bassi), a zero solo sotto parole ricostruite.
    VIETATO il vecchio schema musica -27 + ducking 12 dB + 16 buchi: l'utente "la musica non si sente sempre" (29/11).
    Finale -13,3 LUFS, LRA ≤ 2,5, TP -1,2 dopo l'AAC. Whisper su ogni parola delicata del MIX = come sulla voce sola.

## 4. Foto e video (SOLO immagini VERITIERE)
- Ogni inquadratura mostra: il soggetto vero (la specie giusta), il luogo nominato, l'esempio citato, oppure immagini
  neutre (mare, luce subacquea). MAI pesci di altre specie (pesce spada, sardine, banchi generici, Priacanthus per
  "bigeye"), pescatori o mercati di altri Paesi, carcasse, scheletri, immagini scollegate.
- **Video**: Pexels (gratuito, uso commerciale, senza crediti), ID con ricerca web su pexels.com, file con
  `pipeline/stock_pexels.py`, verticale + colore uniforme con `pipeline/grade_footage.py` → `remotion/public/vid/`.
  Mai cartelloni pubblicitari o volti in primo piano. Controllare ogni clip fotogramma per fotogramma (specie e Paese).
- **Specie**: iNaturalist "research grade" (api.inaturalist.org; CC0, oppure CC BY con crediti piccoli sulla schermata
  del logo, mai nella descrizione). Altre fonti: Openverse (poche query), images.rawpixel.com, Pixabay, Wikimedia
  (spesso 429). Se manca una specie: illustrazione SVG invece di foto dubbie.
- **Foto che non lasciano dubbi** (l'utente 29/11: "alcune foto ho dubbi che siano reali"): soggetto INTERO, nitido e
  riconoscibile, meglio con persone/barca/banco del pesce per la scala. SCARTARE: pesci che saltano fuori dall'acqua
  (sembrano fotomontaggi/IA), schizzi lontani e sfocati, ritagli dove si vede solo metà pesce o una mano, foto con
  watermark/firma di un altro fotografo (licenza incerta). Foto orizzontali nel gancio: comporre una verticale in PIL
  (foto intera + acqua estesa sopra/sotto), mai `cover` che taglia il pesce.
- Registrare tutto in `media.json` (file, fonte, licenza, cosa mostra, controllato sì/no).

## 5. Grafica — DOCUMENTARIO PREMIUM MARINO (moderno e virale)
- Video reali a tutto schermo, tagli netti ogni 1,5–3 s con lento zoom, cross-fade solo tra capitoli.
- Tipografia editoriale: Playfair Display per i titoli (salgono da una maschera), Inter per i testi, sopratitoli in
  maiuscoletto oro con trattino, oro champagne #d4b47a su blu notte, pannelli "vetro scuro" con bordo oro sottile.
  Per layout e gerarchia usare i principi delle skill **taste-skill** e **hallmark** (niente look "generato", un solo
  sistema, spazi uguali) e i riferimenti di `/opt/agent-tools/awesome-design-md`.
- **Esempi concreti SEMPRE**: confronti in scala (persona 1,75 m vs tonno 3 m; 600 kg ≈ 8 persone), distanze su mappa
  notturna con contachilometri (haversine), grafici (andamento, barre FishBase), prezzi (€/$ al kg), temperature, norme.
- **Certificazioni**: sigilli circolari eleganti (ICCAT, record), documenti digitali (eBCD marcato "ESEMPIO").
- Marchio fisso in alto: "DAMA RESERVÈE" (Cinzel) + "— EXCLUSIVE SEAFOOD —" + barra argento 8 px.
- Sottotitoli: Inter Black bianco, 1–2 parole, parola attiva arancione #FFB447 al 115 %, y≈1400, spazio per parola
  0,3 + 0,05×lettere em (mai "attaccati"), errori di trascrizione corretti a mano, nascosti in hook/checklist/sondaggio/
  logo (solo da quando il titolo è a schermo: mai voce senza testo). Niente testo sotto y 1550, lato destro libero.
  Ogni gruppo resta a schermo ALMENO 0,3 s (sotto sembra una parola saltata: l'utente "il testo deve essere completo"):
  i gruppi troppo brevi si uniscono al vicino fino a 3 parole/13 lettere (eccezione 16 lettere o 4 parole corte), vedi
  `remotion/src/serie/prepara_serie.py`. Controllo automatico: testo dei sottotitoli = parole della voce (tranne
  correzioni volute) e durata minima. Le correzioni di testo valgono SOLO nel loro contesto (bug 29/11: "il paese
  chiama" → "CHE AMA" applicato anche a "si chiama così" → sottotitolo "SI CHE AMA PROPRIO COSÌ").
  IMPAGINAZIONE (controllo 29/11): oggetti 3D larghi al massimo 900 px (il muso non deve uscire), testo sull'arco dei
  sigilli ≤ 14 caratteri, cifre grandi ≤ 940 px di larghezza, niente sotto y 1330 oltre ai sottotitoli, schede foto
  almeno 20 px sotto il titolo (e sotto il suo sottotitolo in corsivo) e didascalia staccata dalle scritte sotto.
  Controllo a vista OBBLIGATORIO: un fotogramma per inquadratura (all'80% della durata) a 480 px, fogli 4x3.
  MAI animali DISEGNATI/3D al posto della foto quando si mostra una specie (l'utente: "non sembrano vere"): solo foto vere;
  disegni solo nelle infografiche dichiarate (scala, tagli, termocamera "esempio", confronti di peso).
  SOTTOTITOLI DOPPI VIETATI (29/11): se le stesse parole sono già scritte vicino ai sottotitoli (numero grande, scritta
  centrale, riga identikit, timbro, sigillo) il sottotitolo si nasconde (`remotion/src/serie/doppi.py`). Etichette in alto ok.
  LOGO FINALE PULITO: solo logo + "SEGUI PER ALTRE ECCELLENZE"; i crediti CC BY vanno minuscoli sulla foto stessa.
  SPECIE: verificarle con l'ID dell'OSSERVAZIONE iNaturalist (community taxon + identificazioni), mai con l'ID della foto;
  scartare gli esemplari giovani o ambigui (pinna gialla giovane ≈ tonno obeso): servono i tratti distintivi visibili.
  MAI `WebkitTextStroke` sui testi Inter Black: disegna rettangolini dentro A, P, R (contorni sovrapposti del font);
  per il contorno usare solo `textShadow`.
- **Mai momenti vuoti**: in ogni istante un titolo o un elemento legato a ciò che si dice.
- Hook nei primi 2 s: immagine più spettacolare + domanda grande. La promessa iniziale va mantenuta nel finale.
  CTA "scrivilo nei commenti" + logo.
- Tempi delle scene dalle PAROLE: `w('parola', n)` / `wa(parola, dopo_t)` su `wt.json`, mai tempi scritti a mano.
- Codice di riferimento: `remotion/src/completo/` (formato virale approvato), `remotion/src/tonno4/` (Kit4: Footage,
  Glass, Stat, Frame, Feature, Seal, Head, Kicker, NightMap, Subs4, Brand). Ogni video nuovo: cartella
  `remotion/src/<nome>/` + Composition in `Root.tsx`; cambia storia ed esempi, non la qualità.
- HyperFrames (skill `hyperframes`, `hyperframes-cli`, `media-use`, `remotion-to-hyperframes`): per pezzi in HTML/GSAP
  (titoli cinetici, grafici animati, overlay) quando sono più rapidi che in Remotion; si renderizzano a parte e si
  uniscono con ffmpeg. `media-use` ha anche LUT/look colore. Il template `8-bit-orbit-video-template` (pixel) NON va
  usato per questo canale.

## 6. Render (veloce e sicuro)
- Niente blur CSS, filtri, mix-blend o ombre molto sfumate su elementi a tutto schermo ripetuti a ogni fotogramma:
  sfumature e sfondi statici si PRE-RENDERIZZANO (Still → `public/img/*`). Senza questo un render passa da 30 min a 3,5 h.
- Disco: ogni render copia `public/` in `/tmp/remotion-*`: cancellare le vecchie cartelle DOPO (mai durante un render).
- Se cambia solo la voce: `pipeline/riallinea_video.py` (streaming di fotogrammi con ancore sulle parole), niente nuovo render.
- Render lungo: intanto mandare un'anteprima SOLO se serve davvero una scelta dell'utente (di norma non serve).

## 7. Testi per la pubblicazione
- Didascalia: skill **ig-caption** (prima riga che aggancia, una sola domanda, 3–5 hashtag) poi **ig-human** (via tono
  da IA, niente trattini lunghi). Hook e struttura: **ig-reel** (formule di hook, beat sheet). Idee e trend del settore:
  **ig-viral**; agenti `content-marketer` e `seo-specialist` per parole chiave e hashtag. Adattare a TikTok.
- Mai crediti né firme ("Manuel Desio", "Mare Italia") nella descrizione.

## 8. Chiusura
- Logo UFFICIALE sempre (`assets/DAMA_Reservee_BRUT_logo_1080.png`, componente `Outro`): entra su "Dama Reservèe",
  resta 3–4 s, colpo finale della musica sul logo. Mai rifarlo tipografico.
- Encode libx264 crf ~20, maxrate 12M, AAC 256k, faststart. Copertina (Still) + didascalia in `videos/`.

## 9. CONTROLLO FINALE (tutto deve passare, poi si consegna)
Sul file MP4 finale, non sui pezzi:
- [ ] **Fatti**: ogni cifra/nome a schermo e nella voce coincide con la tabella delle fonti.
- [ ] **Immagini**: griglia 1 fotogramma/s di tutto il video (ffmpeg `fps=1,scale=270:-1,tile=6x5`), guardata tutta:
      specie giusta, luogo giusto, nessuna immagine estranea, nessun momento vuoto, testi dentro lo schermo, niente
      sovrapposizioni con il marchio o i sottotitoli.
- [ ] **Visione completa**: `python3 pipeline/gemini_review.py videos/<file>.mp4 testo.txt` (Gemini guarda e ascolta
      tutto il video: modelli gemini-3.1-pro-preview / gemini-3.8-flash; i 2.5 non sono più disponibili) oppure il
      plugin **claude-video-vision** (`/watch-video`). Ogni segnalazione di Gemini va CONTROLLATA A VISTA sul
      fotogramma: nella prova del 28/11 ha scambiato un pinna gialla per un tonnetto striato.
      Testo: confrontare parola per parola la trascrizione di Gemini (`video_analyze` con `transcription`) con i
      sottotitoli (difflib). Dove Gemini e Whisper non concordano decide il SEGNALE (Whisper large-v3 su clip corte con e
      senza prompt, conteggio delle S): Gemini "corregge" con quello che sa (2026 → 2024, "secondo record", il marchio
      diventa "d'Amare Chef"), Whisper sbaglia le parole corte ("si sa" invece di "sai", "i" invece di "il" sashimi:
      errori VERI trovati così nel Tonno completo). Le correzioni solo di testo vanno in `prepara_parole.py`
      (fase di visualizzazione): `parole.json` non si tocca, sposterebbe le ancore `w()`.
- [ ] **Misure automatiche**: `python3 pipeline/qa_finale.py videos/<file>.mp4 <dir> media/<video>/mix.flac`
      (formato, loudness, stabilità del volume, MP4 = mix secondo per secondo, griglie 1 fotogramma/s).
- [ ] **Voce**: DNSMOS OVRL ≥ originale (`pipeline/mos.py`); velocità locale dev ≤ 0,6 sill/s; volume dev ≤ 1 dB.
- [ ] **Parole**: Whisper large-v3 sul MIX (voce + musica) per finestre di 14 s contro il testo atteso
      (`pipeline/qa_voce.py`) + 6 contesti sulle parole delicate: nessuna parola persa o storpiata.
- [ ] **Mix**: -13,3 LUFS ±0,3, LRA ≤ 2,5, TP ≤ -1,0, nessun clipping.
- [ ] **MP4 = mix voluto** SECONDO PER SECONDO (correlazione ≥ 0,9999; la correlazione totale nasconde gli errori).
- [ ] **Sincronia**: sottotitoli e titoli entrano sulla parola giusta (controllo a campione su 10 punti).
- [ ] Logo, CTA, durata, 1080×1920, 30 fps.
Nella risposta all'utente: cosa contiene il video, frasi tolte e perché (con fonti), esito dei controlli in 3–4 righe.

## 10. Salvare i file (il contenitore cloud si cancella!)
- Il 28/11/2026 l'MP4 del "Tonno completo", la voce, il mix e le clip sono andati persi perché fuori da git.
- Alla consegna, nel repo: `media/<video>/` con vocali originali, voce finale e mix in FLAC (`ffmpeg -i x.wav -c:a flac`),
  `clips.json` (nome, ID Pexels, URL, parametri di grade), MP4 finale (se > 95 MB: `split -b 95M -d -a 2` +
  `SHA256SUMS`, si ricompone con `cat`). Poi commit e push. Storico del video in `CLAUDE.md`.

## 11. Strumenti installati (setup script dell'ambiente "dama-up") e quando usarli
| Fase | Strumento | Uso |
|---|---|---|
| Fatti | Perplexity, Tavily, Firecrawl (MCP), WebSearch | verifica con 2 fonti, lettura delle fonti, articoli scientifici |
| Trascrizione | faster-whisper (`large-v3`, array numpy da WAV 16 kHz; `pipeline/transcribe.py`) | testo e tempi parola, sempre su clip corti |
| Trascrizione 2 | ElevenLabs `speech_to_text` | secondo parere sulle parole dubbie |
| Voce | DeepFilterNet3 (venv a parte con torch), ElevenLabs `isolate_audio` (confronto), pytsmod, ffmpeg | pulizia, velocità, volume |
| Misure | speechmos DNSMOS (`pipeline/mos.py`), ffmpeg ebur128/loudnorm, `pipeline/qa_voce.py` | voto voce, loudness, parole |
| Musica/SFX | Mixkit, ElevenLabs `compose_music` / `text_to_sound_effects`, sfx di `media-use` | musica professionale e suoni marini |
| Immagini | Pexels (video), iNaturalist, Openverse, rawpixel, Pixabay, Natural Earth (mappe) | solo immagini vere e verificate |
| Grafica | Remotion 4 (`remotion/`), HyperFrames (CLI in `/opt/agent-tools/hyperframes`), taste-skill, hallmark | scene, titoli, grafici |
| Controllo | plugin claude-video-vision (Gemini), griglie ffmpeg, Playwright MCP (screenshot delle fonti) | controllo finale |
| Pubblicazione | ig-caption, ig-human, ig-reel, ig-viral, agenti content-marketer e seo-specialist | didascalia, hook, hashtag |
| Non servono ai video | graphify, strix, claude-mem, freellmapi, my-claude-code-setup, posthog, Railway, yt-dlp (YouTube non è CC0) | — |
- Installazione per sessione (se lo script dell'ambiente non l'ha già fatto):
  `pip install --break-system-packages faster-whisper speechmos "librosa>=0.10.2" "numpy>=2.1,<2.4" soundfile yt-dlp`
  poi `pip install --break-system-packages --no-deps pytsmod`; `cd remotion && npm ci`.
  DeepFilterNet: venv separato (`python3 -m venv /opt/dfn && /opt/dfn/bin/pip install torch torchaudio deepfilternet
  soundfile`), solo quando si fa una voce nuova (download.pytorch.org è chiuso: torch arriva da PyPI, pesante).
- Plugin video-vision: `claude plugin marketplace add https://github.com/jordanrendric/claude-video-vision.git` e
  `claude plugin install claude-video-vision@claude-video-vision --scope project`; config `~/.claude-video-vision/config.json`
  con `"backend": "gemini-api"`. Si carica dalla sessione successiva all'installazione.
- Plugin/connettori di claude.ai (watch-video, letmewatch, earshot, Adobe/Firefly, HyperFrames by HeyGen) si attivano
  solo dall'utente su claude.ai; da Claude Code compose/render di HeyGen sono disattivati (usare le skill locali).
