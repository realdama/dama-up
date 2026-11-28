---
name: "video-tiktok-dama-reservee"
description: "Montare video TikTok verticali per il canale Dama Reservèe (ittico/prodotti di nicchia) partendo da uno o più vocali: verifica dei fatti, voce chiara e uniforme (DeepFilterNet3, tagli solo sui silenzi veri, volume e velocità pareggiati per frase, misura DNSMOS), musica originale udibile, grafiche UNICHE per ogni video ma sempre in STILE MARINO, foto reali verificate per specie, certificazioni, esempi concreti, logo ufficiale, copertina e didascalia. Usare SEMPRE quando l'utente scrive \"crea video\" o \"genera video\" e manda un vocale."
---

# Video TikTok — stile Dama Reservèe (aggiornata 27 nov. 2026)

Obiettivo: video 9:16 (1080×1920, 30 fps) iper professionali, simpatici e "da urlo" per TikTok, nel mondo ittico di nicchia. Durata libera fino a ~4 minuti. Lavorare in autonomia, senza domande. Prima di inviare: ricontrollare SEMPRE fotogrammi, sincronia, audio e fatti, e correggere da soli. Risposte all'utente brevi, in italiano.

Avvio: l'utente scrive "crea video" (o "genera video") e manda il vocale (o più vocali numerati). Vale in ogni chat e per ogni progetto futuro.
Il progetto è pronto nel repo **realdama/dama-up**: `remotion/`, `pipeline/` e `CLAUDE.md` con tutte le note tecniche e lo storico. Va riusato, non si riparte da zero.

## 0. Le 5 richieste fisse dell'utente (le più importanti)
0. **PROFESSIONALE** prima di tutto: è un canale di prodotti ittici di nicchia, di lusso. L'utente ha bocciato come "non
   professionali" sia il "Diario di bordo" (carta, scrittura a mano, Post-it, omini) sia la musica sintetizzata in numpy.
   Stile approvato da qui in poi: **documentario premium** (vedi sez. 4) con VIDEO REALI e musica professionale.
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
6. **Velocità uniforme per PEZZO** (tra pause/virgole, ≥ 1 s), con `pipeline/voce_uniforme.py rate`.
   - Le sillabe dei numeri e delle sigle si contano come si pronunciano: "600 kg" = sei-cen-to chi-li.
   - Contarle in cifre fa accelerare per errore le frasi con numeri.
   - Volume per pezzo con `voce_uniforme.py level`. Obiettivo: dev ≤ 0,2 sill/s e ≤ 0,6 dB.
   - Vecchia regola (per frase intera), solo come storico: si misurano le sillabe al secondo di ogni frase.
   - Target = mediana × 1,03. Ogni frase va al target con un `atempo` da 0,92 a 1,12.
   - I tempi parola vanno ricalcolati.
   - MAI velocizzare tutto il video in blocco.
7. **EQ leggera**: highpass 75, -2 dB a 220 Hz, +3 dB a 3,2 kHz, +1 dB a 7,5 kHz. VIETATI compressori, livellatori parola per parola e RNNoise/afftdn forti.
8. **Parola pronunciata male** (es. "pescivendito"):
   - ricostruire la sillaba con un pezzo della stessa voce, preso da un'altra parola (es. "lo" da "guardarlo");
   - pareggiare l'RMS e usare dissolvenze di 8 ms;
   - verificare con Whisper in 3 contesti.
   - Ogni innesto (pezzo preso da un'altra versione) si taglia SOLO dentro silenzi veri trovati sul segnale
     (chiusura di un'occlusiva, pausa), mai sui confini parola di Whisper, che sbagliano di 100-150 ms:
     `pipeline/innesta_segmento.py` (rifiuta punti sopra -38 dB, durata invariata). Nel tonno un innesto sui tempi
     di Whisper aveva tolto la vocale di "più" e lasciato una "a-" prima di "anche".
9. **Livelli del mix**:
   - voce -16 LUFS;
   - musica -25,5 LUFS integrati, con ducking di 5 dB guidato dalla voce;
   - SFX -32 LUFS;
   - finale portato a -13 LUFS con un guadagno, poi alimiter 0,87 → circa -13,3 LUFS e TP -1,2 anche dopo l'AAC
     (`pipeline/mix_mixkit_v8.py`).
10. **Musica PROFESSIONALE** (non più sintetizzata): catalogo **Mixkit** (gratuita, anche commerciale, senza crediti).
    - File diretti: `https://assets.mixkit.co/music/<id>/<id>.mp3`.
    - `pipeline/mixkit_music.py`:
      - `scan` cerca i titoli;
      - `analyze` sceglie i brani da documentario cinematografico: poche percussioni, niente hi-hat, durata ≥ video;
      - `loop` allunga il brano in modo che il finale cada sul logo.
    - Usata nel tonno: "Drawing the Sky" (id 606). L'intro morbida lascia chiara la frase gancio.
    - Mix: `pipeline/mix_mixkit.py`.
    - VIETATI ticchettii, pop, riser di rumore e hi-hat.
12. **Prime parole**: DeepFilterNet può cancellare un articolo debole a inizio frase. Nel tonno ha cancellato "Il" di "Il tonno è tutto uguale?", che non si capiva.
    - Confrontare l'energia dell'originale con quella del file pulito sulle prime parole.
    - Se manca qualcosa, reinserire il tratto originale a +14 dB.
    - Verificare con Whisper su clip corto.
11. **Misure obbligatorie**:
   - DNSMOS OVRL ≥ quello dell'originale;
   - chiarezza Whisper non peggiore;
   - nessun clipping;
   - deviazione del ritmo misurata e ridotta;
   - Whisper anche sul MIX (voce + musica) nei punti delicati, non solo sulla voce;
   - l'audio dell'MP4 finale deve coincidere con il mix voluto SECONDO PER SECONDO (correlazione ≥ 0,9999):
     nel tonno la correlazione totale 0,991 nascondeva un mix vecchio.
   - formato virale (preferito per TikTok): 60-75 s, tagli netti ogni 1,5-2,5 s, ogni immagine = ciò che dice la voce;
     accelerare la voce con atempo PER TRATTO (mai su tutta la voce: impasta le occlusive) e verificare con Whisper;
     con musica ritmata abbassarla (-27 LUFS, ducking 12 dB) e controllare Whisper sul MIX (`pipeline/qa_voce.py`).
   - foto di specie: iNaturalist "research grade" (CC0, oppure CC BY con crediti piccoli sul logo). Mai foto dubbie.

## 4. Grafica — DOCUMENTARIO PREMIUM con video reali (stile approvato, sempre marino)
- **Video reali** a tutto schermo, presi da **Pexels** (gratuito, uso commerciale, senza crediti).
  - Gli ID si trovano con la ricerca web limitata a pexels.com.
  - Il file si scarica senza API con `pipeline/stock_pexels.py` (nomi standard su videos.pexels.com).
  - Taglio verticale e correzione colore uniforme (ombre fredde, luci calde, vignettatura) con `pipeline/grade_footage.py` → `remotion/public/vid/` (fuori da git).
  - Mai cartelloni pubblicitari o volti in primo piano.
  - Video generici solo dove il testo è generico. Per le frasi su una specie: foto verificate.
- **SOLO IMMAGINI VERITIERE**:
  - il soggetto vero (la specie giusta);
  - il luogo nominato;
  - l'esempio citato;
  - oppure immagini neutre (mare, luce subacquea).
  - MAI pesci di altre specie (pesce spada, sardine, banchi generici), pescatori o mercati di altri Paesi (es. Thailandia) o immagini scollegate.
  - Controllare ogni clip fotogramma per fotogramma (specie e Paese) prima di usarla.
- Per ogni scena: 1–3 inquadrature (tagli ogni 4–8 s), cross-fade e lento zoom.
- **Tipografia editoriale**:
  - Playfair Display per i titoli, che salgono da una maschera;
  - Inter per i testi;
  - sopratitoli in maiuscoletto oro con trattino;
  - oro champagne #d4b47a su blu notte;
  - pannelli in "vetro scuro" con bordo oro sottile.
- **Esempi concreti SEMPRE**:
  - confronti in scala (persona 1,75 m contro tonno di 3 m; 600 kg ≈ 8 persone);
  - distanze con contachilometri su mappa notturna (rotta dorata, ≈ km calcolati con haversine);
  - grafici (andamento, barre FishBase);
  - prezzi (€/$ al kg);
  - temperature;
  - norme (es. Reg. CE 853/2004: -20 °C per 24 h).
- **Certificazioni**: sigilli circolari eleganti (ICCAT, record) e documento digitale (eBCD, marcato "ESEMPIO").
- Codice di riferimento: `remotion/src/tonno4/` (Kit4: Footage, Glass, Stat, Frame, Feature, Seal, Head, Kicker, NightMap, Subs4, Brand; Scenes4: trittico delle specie, schede, esempi). Ogni video nuovo cambia storia ed esempi, non la qualità.
- Marchio fisso in alto: "DAMA RESERVÈE" (Cinzel) + "— EXCLUSIVE SEAFOOD —" + barra argento 8 px.
- Sottotitoli: Inter Black bianco, parola attiva arancione #FFB447 al 115 %, y≈1400.
  - Correggere a mano gli errori di trascrizione.
  - Nasconderli in hook, checklist, sondaggio e logo.
  - Niente testo sotto y 1550.
- **Mai momenti vuoti**: in ogni istante deve esserci un titolo o un elemento legato a ciò che si sta dicendo. Mai 2–3 s di solo video di sfondo.
  - Controllo finale con una griglia a 1 fotogramma/s del video renderizzato.
  - Poi controllo con Gemini (plugin claude-video-vision, `video_analyze` con `transcription`, chiave GEMINI_API_KEY
    nell'ambiente): confrontare parola per parola il suo testo con i sottotitoli (difflib). Dove Gemini e Whisper non
    concordano si decide sul SEGNALE (Whisper large-v3 su clip corte con e senza prompt, conteggio delle S, formanti):
    Gemini "corregge" con quello che sa (2026 → 2024, aggiunge "secondo record", il marchio diventa "d'Amare Chef"),
    Whisper sbaglia le parole corte ("si è" per "sai", "i" per "il"). Le correzioni solo di testo vanno nella fase
    di visualizzazione di `prepara_parole.py`: parole.json non si tocca (sposterebbe le ancore `w()`).
  - Correzioni: rifare solo gli intervalli con `remotion/ranges.mjs` e reinserirli (trim + concat) invece di rifare tutto.
- Hook nei primi 2 s: video più spettacolare + domanda grande. La promessa fatta all'inizio va mantenuta nel finale. CTA "scrivilo nei commenti".
- **Tempi delle scene dalle PAROLE**: `w('parola', n)` su `wt.json`. Per parole ripetute usare `wa(parola, dopo_t)`.
- Vecchi stili da NON riproporre: Diario di bordo / carta nautica disegnata (`tonno3`), giudicati non professionali.

## 5. Render (veloce e sicuro)
- Niente blur CSS, filtri, mix-blend (anche la grana in overlay) né ombre molto sfumate su elementi a tutto schermo ripetuti a ogni fotogramma.
- Sfumature e sfondi statici vanno **pre-renderizzati** come un'unica immagine (Still → `public/img/*.png|jpg`).
  - Tonno4: 2,5 fotogrammi/s, ~40 min per 3,5 min di video.
- **Disco**: ogni anteprima o render di Remotion copia `public/` (400 MB con i video) in `/tmp/remotion-*`. Cancellarle dopo le prove, altrimenti il render si blocca con "ran out of memory or disk space".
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
