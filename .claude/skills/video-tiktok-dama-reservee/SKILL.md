---
name: "video-tiktok-dama-reservee"
description: "Montare video TikTok verticali per il canale Dama Reservèe (ittico/prodotti di nicchia) partendo da uno o più vocali: verifica dei fatti, voce chiara e uniforme (DeepFilterNet3, tagli solo sui silenzi veri, volume e velocità pareggiati per frase, misura DNSMOS), musica originale udibile, grafiche UNICHE per ogni video ma sempre in STILE MARINO, foto reali verificate per specie, certificazioni, esempi concreti, logo ufficiale, copertina e didascalia. Usare SEMPRE quando l'utente scrive \"crea video\" o \"genera video\" e manda un vocale."
---

# Video TikTok — stile Dama Reservèe (aggiornata 27 nov. 2026)

Obiettivo: video 9:16 (1080×1920, 30 fps) iper professionali, simpatici e "da urlo" per TikTok, nel mondo ittico di nicchia. Durata libera fino a ~4 minuti. Lavorare in autonomia, senza domande. Prima di inviare: ricontrollare SEMPRE fotogrammi, sincronia, audio e fatti, e correggere da soli. Risposte all'utente brevi, in italiano.

Avvio: l'utente scrive "crea video" (o "genera video") e manda il vocale (o più vocali numerati). Vale in ogni chat e per ogni progetto futuro.
Il progetto è pronto nel repo **realdama/dama-up**: `remotion/`, `pipeline/` e `CLAUDE.md` con tutte le note tecniche e lo storico. Va riusato, non si riparte da zero.

## 0. Le 5 richieste fisse dell'utente (le più importanti)
1. **AUDIO perfetto** è la priorità numero uno. La voce deve essere uniforme, chiara e abbastanza alta, sempre la SUA. La musica sotto deve sentirsi. Niente disturbi, niente pause e nessuna parola tagliata. La velocità deve essere uniforme: né corsa né lenta.
2. **Grafiche UNICHE per ogni video**, legate alla storia: ogni volta un concept nuovo, mai riciclare il look del video precedente.
3. **Sempre in STILE MARINO**. Colori epici: blu notte, oceano, azzurro, corallo, ottone. Grafiche simpatiche, precise, professionali e realistiche.
4. **Foto reali e certificazioni**: timbri, documenti, enti. Gli esempi devono essere concreti e divertenti: confronti di misura, oggetti, persone, prezzi.
5. **Verità**: ogni dato va verificato. Le frasi si tolgono solo se false o non verificabili, mai "per accorciare".

## 1. Strumenti
- **Whisper** (faster-whisper): `large-v3` per testo e tempi parola, sempre su clip CORTI. Sull'audio lungo inventa parole: passare un array numpy da WAV 16 kHz.
- **DeepFilterNet3**: pulizia della voce, `atten_lim_db=24`.
- **DNSMOS** (`pipeline/mos.py`, pacchetto speechmos): voto oggettivo della voce.
- **ffmpeg**: tagli, mix ed encode.
- **Remotion 4**: tutte le grafiche.
- **HyperFrames**: controllo della loudness.
- **OpenMontage**: controllo del "rischio slideshow".
- **yt-dlp**: solo per clip libere o dell'utente.
- Ricerca web per i fatti: WebSearch, Firecrawl, Tavily, Perplexity.
- Per "guardare" un video: plugin **watch-video** se installato, altrimenti griglie di fotogrammi con ffmpeg/Remotion.

## 2. Verifica dei fatti (OBBLIGATORIA, prima del montaggio)
- Verificare con fonti numeri, leggi, percentuali, luoghi, specie, biologia e prezzi.
- Se un dato è falso o non verificabile: tagliare la frase e dirlo all'utente con le fonti. Se è dubbio ma plausibile: tenerlo e segnalarlo.
- Fatti già verificati sono in `CLAUDE.md` (gambero rosso/viola, tonno: ICCAT 2006, eBCD, quote 2026-28, asta di Toyosu 2026…).

## 3. Audio — catena ATTUALE (approvata col video "La famiglia del tonno")
1. **Più vocali** → unirli in ordine numerico (`pipeline/unisci_vocali.py`), stacco di 0,28 s tra un file e l'altro e livello pareggiato per file.
2. **Pulizia**: DeepFilterNet3 (`atten_lim 24`, venv con torch + deepfilternet, modello DeepFilterNet3 da raw.githubusercontent.com/Rikorose/DeepFilterNet).
3. **Pause**: si accorciano SOLO i silenzi veri, cioè sotto -42 dB e lunghi almeno 0,18 s.
   - Durata dopo il taglio: tra parole 0,12 s; dopo virgola 0,20 s; fine frase 0,30 s.
   - MAI accorciare silenzi DENTRO le parole: le chiusure delle consonanti fanno sembrare le parole "tagliate".
4. **Respiri e rumori** fuori dalle parole: -14 dB.
5. **Volume per FRASE** (±6 dB, rampe morbide). Dispersione finale < 0,5 dB.
6. **Velocità uniforme per FRASE**: si misurano le sillabe al secondo di ogni frase.
   - Target = mediana × 1,03. Ogni frase va al target con un `atempo` da 0,92 a 1,12.
   - I tempi parola vanno ricalcolati.
   - MAI velocizzare tutto il video in blocco.
7. **EQ leggera**: highpass 75, -2 dB a 220 Hz, +3 dB a 3,2 kHz, +1 dB a 7,5 kHz. VIETATI compressori, livellatori parola per parola e RNNoise/afftdn forti.
8. **Parola pronunciata male** (es. "pescivendito"):
   - ricostruire la sillaba con un pezzo della stessa voce, preso da un'altra parola (es. "lo" da "guardarlo");
   - pareggiare l'RMS e usare dissolvenze di 8 ms;
   - verificare con Whisper in 3 contesti.
9. **Livelli del mix**:
   - voce -16 LUFS;
   - musica -25,5 LUFS integrati, con ducking di 5 dB guidato dalla voce;
   - SFX -32 LUFS;
   - finale portato a -13 LUFS con un guadagno, poi alimiter 0,89 → circa -13,4 LUFS e TP -1,0.
10. **Musica originale** sintetizzata in numpy, adatta alla storia: es. pizzichi di chitarra Karplus-Strong, koto in scala hirajoshi per il Giappone, riverbero. VIETATI ticchettii, pop, riser di rumore e hi-hat (l'utente li sente come "disturbi").
11. **Misure obbligatorie**:
   - DNSMOS OVRL ≥ quello dell'originale;
   - chiarezza Whisper non peggiore;
   - nessun clipping;
   - deviazione del ritmo misurata e ridotta.

## 4. Grafica — concept unico, sempre marino
- Ogni video ha un'**idea visiva nuova** (cartella `remotion/src/<nome>/` + Composition in `Root.tsx`). Esempi già usati, da NON ripetere uguali:
  - "Rosso o viola" (luce subacquea);
  - "Tonno tutto uguale" (scene esempio);
  - "Famiglia del tonno" v4 (foto cinema, sigilli);
  - **"Diario di bordo marino"** (`remotion/src/tonno3/`): carta nautica azzurra con reticolo, rosa dei venti e scandagli; oblò d'ottone con foto reali; messaggio in bottiglia come promessa del finale; bandiere nautiche come capitoli; fascia del marchio in legno blu notte con corda; onde in basso con barchetta che avanza col video e tonni che saltano; rollio leggero della nave; pagine che si girano; timbri; scrittura a mano blu; Post-it; schede naturalistiche.
- Idee per i prossimi: plancia di sommergibile o sonar, acquario, rete da pesca, mercato del pesce, cartolina di porto, faro.
- Sempre presenti:
  - **foto reali** (verificate per specie);
  - **certificazioni** (timbri ICCAT/HACCP/eBCD/UE…);
  - **esempi concreti**: persone in scala, oggetti di confronto, prezzi, termometri, mappe;
  - **effetti vari**: stampi, inchiostro che si disegna, macchina da scrivere, ingrandimenti, splash.
- Marchio fisso in alto: "DAMA RESERVÈE" (Cinzel) + "— EXCLUSIVE SEAFOOD —" + barra argento 8 px.
- Sottotitoli: 1–3 parole, Inter Black, parola attiva arancione #FFB447, y≈1400.
  - Correggere a mano gli errori di trascrizione e tenere unite le coppie (TONNO ROSSO).
  - Nasconderli in hook, checklist, sondaggio e logo.
  - Niente testo sotto y 1550.
- Hook nei primi 2 s: domanda forte + foto più spettacolare GRANDE. Promessa ("si apre alla fine del video…") mantenuta nel finale. CTA "scrivilo nei commenti".
- **Tempi delle scene dalle PAROLE**: `w('parola', n)` su `wt.json`, mai tempi scritti a mano.

## 5. Render (veloce e sicuro)
- Niente blur CSS, filtri o mix-blend su elementi a tutto schermo ripetuti a ogni fotogramma. Gli sfondi statici vanno **pre-renderizzati** come immagine (Still → `public/img/*.jpg`): il render è passato da 3,5 h a ~30 min.
- Prove: `node remotion/stills.mjs <Comp> <cartella> 0.4 <sec…>` (un solo bundle, molti fotogrammi) + griglia con ffmpeg tile.
- Se cambia solo la voce: riallineare il video senza rifare il render (`pipeline/riallinea_video.py`, streaming di fotogrammi con ancore su ogni parola).
- Se il render è lungo, mandare intanto un'anteprima per far controllare l'audio.

## 6. Foto
- Licenze CC0 o pubblico dominio. Nessun credito nella descrizione.
- Wikimedia e Flickr spesso danno 429. Fonti che funzionano: iNaturalist CC0 (inaturalist-open-data.s3), images.rawpixel.com, Openverse (poche query).
- Se manca una specie: illustrazione SVG invece di foto dubbie.

## 7. Chiusura e consegna
- Logo UFFICIALE sempre (`assets/DAMA_Reservee_BRUT_logo_1080.png`, componente `Outro`): entra su "Dama Reservèe" e resta 3–4 s. Mai firma "Manuel Desio" né "Mare Italia".
- Encode libx264 crf ~20, maxrate 12M, AAC 256k, faststart.
- Prima dell'invio: griglia di fotogrammi di tutto il video e misure audio.
- Inviare MP4 + copertina + didascalia con hashtag.
- Nella risposta all'utente:
  - cosa è cambiato;
  - frasi tolte e perché, con le fonti;
  - misure audio.
- Salvare nel repo (`videos/`, storico in `CLAUDE.md`) e fare push. File oltre 100 MB: metterli in `.gitignore`.
