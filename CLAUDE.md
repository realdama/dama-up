# Dama Reservèe — memoria video TikTok

Canale TikTok **Dama Reservèe** (exclusive seafood, prodotti ittici di nicchia). L'utente manda un vocale
(.m4a) e scrive **"crea video"** (o "genera video"): si fa tutto in autonomia, senza domande,
seguendo la skill `video-tiktok-dama-reservee` (versione aggiornata in `.claude/skills/` e zip per
claude.ai in `skills-upload/video-tiktok-dama-reservee.zip`: la skill è il riassunto operativo, questo file i dettagli).
Strumenti da usare SEMPRE: Remotion, HyperFrames, OpenMontage, ffmpeg, Whisper, yt-dlp, headroom
(ruoli nella sezione 0 della skill). Risposte all'utente: brevi, in italiano.

## Stile definitivo (riferimento: "Gambero rosso di Mazara", nov. 2026)
- REGOLA 27/11/2026 (vale per tutti i video): concept grafico UNICO per ogni video, legato alla storia, ma SEMPRE in
  STILE MARINO (blu notte/oceano/azzurro, corallo, ottone; carte nautiche, oblò, onde, corde, bandiere). Colori epici,
  grafiche simpatiche, precise, professionali e realistiche: foto reali, certificazioni (timbri), esempi concreti, effetti vari.
  Le regole sotto (marchio, sottotitoli, logo) restano; il resto del look cambia a ogni video.
- 9:16, 1080×1920, 30 fps, ~60 s. Foto CC0/pubblico dominio + molte scene animate Remotion.
- Marchio fisso in alto "DAMA RESERVÈE" (Cinzel) + "— EXCLUSIVE SEAFOOD —"; barra argento 8 px.
- Titoli a etichetta (crema, testo blu notte, bordo arancione) a y≈318, entrano da sinistra.
- Sottotitoli Inter Black ≤112 px, 1–2 parole, parola attiva arancione #FFB447 al 115 %, y≈1400.
  Nascosti durante checklist, sondaggio e logo (ma solo da quando il titolo della checklist è a schermo: mai voce
  senza testo, es. "un piccolo consiglio" prima del titolo). Nessun testo sotto y 1550, lato destro libero.
- Scene: mappa viaggio (aereo Roma → luogo), mappa distanze (≈ KM + barche), contatore
  profondità, checklist ✓/✗, sondaggio finale a schermo diviso, logo con riflesso argento.
- Hook nei primi 2 s (titolo grande + foto più spettacolare). CTA "scrivilo nei commenti" + logo.
- Mai firma "Manuel Desio" né "Mare Italia". Mai crediti nelle descrizioni.
- (Progetti web Argo Maris: vedi la sezione in fondo e la skill `sito-gestionale-broker`.)

## Audio — REGOLA ATTUALE (sostituisce le catene sotto; l'utente ha giudicato "pessima" la v3)
- Misurare SEMPRE con DNSMOS (`pipeline/mos.py`, pacchetto speechmos, confronto a pari RMS):
  la voce finale non deve avere OVRL più basso dell'originale. Originale 2,97; catena RNNoise+rider 2,73 (peggio!).
- Catena buona (OVRL 2,99, BAK 4,03): `pipeline/cut_only.py` (solo tagli) → DeepFilterNet3
  (`pipeline/dfn_run.py`, venv con torch/deepfilternet, modello da raw.githubusercontent.com
  Rikorose/DeepFilterNet models/DeepFilterNet3.zip, atten_lim_db=12) → highpass 70 → atempo 1,04
  (NON rubberband: peggiora) → `pipeline/phrase_level.py` (guadagno per FRASE ±6 dB, rampe 80 ms)
  → gain lineare a -18 LUFS in float → alimiter 0,89 → mix con musica 0,30 e sfx 0,6, gain
  lineare finale (≈ -15,6 LUFS, TP -1,2).
- PAUSE DENTRO LE FRASI (l'utente: "troppe pause, deve sembrare un'unica frase"): `pipeline/tighten.py`
  → tra parole 0,07 s, dopo virgola 0,14 s, fine frase 0,22 s. Il video si riallinea senza
  rifare le scene con `src/rv/Warp.tsx` (Sequence annidate: salta gli stessi istanti). VIETATI: vocal rider per parola, compressori, afftdn/arnndn forti.

## Audio (storico, verificato con misure, non ascoltato)
- Whisper: faster-whisper `small` per bozza, `large-v3` per verificare parole dubbie e per i
  tempi parola finali (ritrascrivere la voce GIÀ montata: tempi più precisi).
- Il rumore di fondo dei vocali è alto: silencedetect a -38 dB non trova nulla sull'originale.
  Usare -34 dB su una copia denoised (highpass 85 + afftdn) per trovare le pause.
- Pause ≥0,30 s → 0,22 s (≥0,55 s → 0,27 s). atempo 1,04 (mai di più). Mix -14 LUFS, TP -1,2.
- Catena voce ANTI-INTERFERENZE (l'utente ha segnalato audio poco chiaro): highpass 90 →
  arnndn (RNNoise, modello `pipeline/sh.rnnn`, mix 0,85) → afftdn leggero (nr 10) → adeclick →
  EQ (-2,5 dB 250 Hz, +2 dB 3 kHz, +1 dB shelf 9 kHz) → deesser → compressore 3:1 → atempo 1,04
  → limiter; normalizzazione lineare (non loudnorm dinamico). Misurare SNR e click prima/dopo.
- LIVELLO COSTANTE (l'utente ha segnalato audio che "fa su e giù"): dopo la catena (senza
  compressore) passare `pipeline/vocal_rider.py` (livella frasi/parole al target, pause -5 dB,
  gain -8/+9 dB smussato 60 ms) → volume a -17 → compressore 2,5:1 → limiter → EQ -2,5 dB 130 Hz
  (scoppi delle P) → trim a -16,3 LUFS. De-plosive: adynamicequalizer sotto 150 Hz all'inizio.
  arnndn mix 0,7 (0,85 rendeva le consonanti meno nitide). Verifica: deviazione loudness
  short-term < 0,8 dB, probabilità parole Whisper (clar.py) non peggiore della versione prima.
- Musica senza hi-hat (rumore percepito come interferenza), whoosh morbidi (gain 0,10),
  ducking più profondo (sidechain ratio 8, musica 0,45).
- "flotte" viene pronunciato/letto come "fotte": tagliare la frase ("ha una delle flotte più
  importanti d'Italia") e segnalarlo. Whisper scrive "cambero/Mazzara": correggere in GAMBERO/MAZARA.
- Musica originale sintetizzata in numpy (90 BPM, Am–F–C–G, pad + arpeggio + kick morbido),
  ducking con sidechaincompress; whoosh sulle etichette/scene, boom + shimmer sul logo.

## Verifica dei fatti (OBBLIGATORIA prima del montaggio)
- Controllare con ricerca web ogni dato/affermazione del vocale (numeri, leggi, percentuali,
  luoghi, biologia). Se è falso o non verificabile → tagliare la frase dall'audio e dirlo
  all'utente con le fonti. Es.: "-6% gambero rosso 2025 acque IT/FR" = VERO (Reg. UE 2025/219,
  GSA 8-11); "questi gamberi crescono lentamente" = tolta (i limiti UE sono per sovrasfruttamento).
- Dopo un taglio a metà video: spostare scene/foto con uno shift (vedi `rvSh` in
  `src/rv/timeline.ts`) invece di riscrivere tutti i tempi.

## Strumenti e ambiente (cloud)
- Foto: Wikimedia e live.staticflickr.com possono andare in 429 per ore (IP bloccato). Alternativa che funziona:
  iNaturalist CC0 (inaturalist-open-data.s3.amazonaws.com, trovate via Openverse source=inaturalist; i tag nel nome
  comune coreano/hawaiano confermano la specie) e images.rawpixel.com. Se manca la foto di una specie: illustrazione SVG
  (Still Remotion) invece di foto dubbie. URL di extmetadata hanno `?utm_...`: toglierli.
- Ambiente cloud personale **dama-up**: host aperti per Hugging Face (huggingface.co,
  cas-server.xethub.hf.co, us.aws.cdn.hf.co…), Openverse, Wikimedia (commons + upload),
  live.staticflickr.com, pd.w.org, images.rawpixel.com.
- Hugging Face: usare `HF_HUB_DISABLE_XET=1` se il download xet fallisce.
- faster-whisper + PyAV recente: `transcribe(path)` fallisce (`metadata_errors`) → passare un
  array numpy letto dal WAV 16 kHz (vedi `pipeline/transcribe.py`).
- Wikimedia: `Special:FilePath` reindirizza a thumb.wikimedia.org (bloccato) → scaricare da
  `upload.wikimedia.org/wikipedia/commons/thumb/<h0>/<h0h1>/<File>/1920px-<File>` (h = md5 nome).
  Openverse e Commons API vanno in 429 facilmente: poche query, pause di qualche secondo.
- Remotion 4 (in `remotion/`), browser: chrome-headless-shell di /opt/pw-browsers.
  Prova fotogrammi con `npx remotion still src/index.ts Main out.png --frame=N --scale=0.5`.
  Render completo ~50 min su 4 core (blur CSS costosi).
- Mappe: Natural Earth (ne_10m_land, ne_50m_admin_0_countries) da raw.githubusercontent.com,
  pre-proiettate in km con `remotion/scripts/prep-map.mjs` → `src/mapdata.json`.
- HyperFrames: CLI installata dallo script dell'ambiente in `/opt/agent-tools/hyperframes` (npm `hyperframes` 0.9.x);
  skill di progetto `8-bit-orbit-video-template` (open-design, stile pixel). Plugin/connettori (watch-video, letmewatch,
  earshot, Adobe/Firefly, HyperFrames by HeyGen) si attivano SOLO dall'utente su claude.ai (Personalizza); `/plugin` non
  esiste nelle sessioni cloud. claude-video-vision (GitHub jordanrendric) va installato da Claude Code sul computer
  dell'utente; ora è installato anche nel PROGETTO (`.claude/settings.json`, comando `claude plugin install ... --scope
  project`) e FUNZIONA: Node 24 + variabile d'ambiente GEMINI_API_KEY + host generativelanguage.googleapis.com
  (config `~/.claude-video-vision/config.json`: backend gemini-api; i fotogrammi li guarda Claude, Gemini fa solo l'audio). Node 24 ora è quello predefinito (`/opt/node24`, collegato come /opt/node22/bin/node;
  originale in node22.orig; lo script dell'ambiente lo reinstalla): Remotion, TypeScript e HyperFrames provati ok. ffmpeg 6.1 di sistema. Connettore HyperFrames by HeyGen collegato (da Claude Code compose/render sono disattivati:
  usare le skill locali `hyperframes`, `hyperframes-cli`, `media-use`, `remotion-to-hyperframes` in `.claude/skills`).
  mlx-whisper solo su Mac Apple.
  OpenMontage non è su npm; `headroom-ai` è un
  compressore di contesto per LLM (non serve al montaggio). yt-dlp installato ma non usato:
  i video YouTube non sono CC0.
- LOGO UFFICIALE (sempre, in ogni video): `assets/DAMA_Reservee_BRUT_logo_1080.png`
  (DR con chela e conchiglia, "DAMA Reservèe BRUT", argento su blu notte). Copia ritagliata a
  cerchio in `remotion/public/logo.png`, usata in `Outro` (Scenes.tsx): scale-in, riflesso argento,
  alone, sfondo radiale blu notte, "SEGUI PER ALTRE ECCELLENZE" sotto. Mai rifarlo tipografico.
- Per cambiare solo la chiusura: `remotion render ... --frames=1660-1787` e unire con ffmpeg
  (trim end_frame + concat) invece di rifare tutto il render.

## Libreria scene Remotion (riusabili)
- `src/Maps.tsx`: Base/Pin/Tag/Boat, TravelMap, DistanceMap. `src/Scenes.tsx`: Depth, Checklist, Poll, Outro.
- `src/rv/Scenes.tsx` (video "Rosso o viola"): Hook VS a schermo diviso, MedMap, IdCard
  (carta identikit con foto, nome, latino, righe ✓ sulle parole), ZoneMap (mappa generica con
  segnaposto/etichette/barche), Calibro (vassoio 1 KG con gamberi SVG), UE (stelle, barra limite
  con STOP, calendario giorni di pesca), Meno6 (anno + barra + percentuale), Chain (catena causa→effetto),
  Stamps (timbri), TeamPoll. Ogni video nuovo: cartella `src/<nome>/` + Composition in Root.tsx.
- Tagli di frase in `pipeline/audio_cut_clean.py`: CUTS = (tieni fino a, riprendi da) dentro i
  silenzi, pausa generata 0,08 s; verificare il punto di ripresa con large-v3 su clip montati.

## Server MCP del progetto (`.mcp.json`)
- firecrawl, tavily, perplexity (npx) e posthog (remoto). Nessuna chiave nel file: le chiavi
  vere vanno salvate come segreti di rete dell'ambiente dama-up (host api.firecrawl.dev,
  api.tavily.com, api.perplexity.ai, mcp.posthog.com, header Authorization: Bearer), il proxy
  le inserisce. Finché non ci sono le chiavi questi server non funzionano.

## Struttura repo
- `remotion/src/timeline.ts`: tempi foto, etichette, scene (secondi sulla voce montata).
- `remotion/src/words.json`: sottotitoli (gruppi di parole con tempi).
- `pipeline/`: trascrizione, taglio/pulizia audio, musica+SFX.
- `videos/`: MP4 finali consegnati.

## Storico video
- 2026-11-28 — "La famiglia del tonno" **versione COMPLETA veloce** (`remotion/src/completo/`, Composition TonnoCompleto,
  `videos/tonno-completo.mp4`, 3:31). L'utente: la versione corta aveva saltato troppe frasi → TUTTE le frasi, voce +5%
  (+7% abbassava la DNSMOS), ritmo uniforme (95 inquadrature, media 2,2 s, quasi tutte 1,5-3 s), immagini veritiere.
  - Voce: `voce_virale.py` su tutti i 27 tratti; il tratto di "pescivendolo" a +3% con la pausa successiva accorciata
    della stessa quantità (tempi dopo invariati): a +5% Whisper sentiva "pescivennido" 0/6.
  - Parole e sottotitoli: `completo/prepara_parole.py` (unioni, ICCAT, chutoro, "si sa", "il sushi"; gruppi con coppie
    protette, mai a capo: larghezza Inter Black ≈ 0,74 em per lettera).
  - Musica "Uplift Me" allungata con `pipeline/estendi_musica.py` (blocco di 64 colpi ripetuto 4 volte, somiglianza 0,95),
    colpo finale sul logo. Mix: musica quasi muta sotto obeso, pescivendolo, buio, superpotere; NIENTE whoosh sopra le
    parole delicate (un whoosh sul "-lo" faceva sentire "pescivennilo"). Whisper sul mix: pescivendolo 5/6, obeso 5/6,
    caldo 6/6, buio 6/6. -13,3 LUFS, LRA 2,2, TP -1,1.
  - Controllo: tempi delle 95 inquadrature calcolati prima del render (ordine, durate); trovato un taglio sulla "pinna"
    sbagliata (3ª invece della 2ª) che avrebbe rotto 87 s di video. Griglia 1 fotogramma/s su tutto il video.
  - Verifica con Gemini (claude-video-vision, 28/11 notte): testo uguale al 98,7%. Errori VERI trovati e corretti: scritta e
    sottotitolo "SI SA" → "SAI" (una sola S prima di "sempre": la mia regola "si è" → "si sa" era sbagliata) e
    sottotitolo "PER I" → "PER IL" sashimi. Rifatti solo i fotogrammi 2506-2594 e 3736-3760, rimontati con
    `splice_ranges.py` (segs_all + segs_fix). Errori di Gemini (non del video): "2024", "secondo record". Il nero di
    0,27 s prima del logo è voluto (fadeBlack di Outro).
  - File sorgente nel repo (l'utente ha detto sì, 28/11): `media/tonno-completo/` (MP4 in pezzi da 95 MB + SHA256SUMS,
    mix FLAC identico bit per bit, voce finale FLAC −6 dB, voce sorgente v8e WAV float ESATTA (una copia FLAC cambiava i
    tagli di voce_virale), musica, 12 vocali, tempi parola, 6 clip Pexels + clips.json, README con i comandi).
- 2026-11-27 (sera) — "La famiglia del tonno" **versione VIRALE 74 s** (`remotion/src/viral/`, Composition TonnoViral,
  `videos/tonno-virale.mp4`). L'utente: "lentissimo, deve andare virale; voce un po' più svelta e lineare col video;
  immagini non veritiere". Fatto:
  - Voce: 12 tratti scelti dalla v8 (`remotion/src/viral/frasi.txt`), tagli SOLO su silenzi veri misurati
    (`pipeline/voce_virale.py`, errore se < 30 ms sotto -40 dB), +7% con atempo PER TRATTO. atempo sull'intera voce
    impastava "sangue caldo" -> "d'alto" (5/6): quel tratto resta a tempo 1. WSOLA pytsmod peggiorava (DNSMOS 2,92).
    DNSMOS 3,04 (= v8). Parole/sottotitoli mappati dai tempi originali, gruppi scritti a mano (`gruppi.txt`).
  - Immagini: OGNI inquadratura mostra ciò che dice la voce in quel momento; tagli netti ogni 1,3-2,5 s con zoom.
    Specie SOLO da iNaturalist "research grade" (API api.inaturalist.org, host aperto): CC0 dove c'è, altrimenti
    CC BY con crediti piccoli sulla schermata del logo (mai nella descrizione). Elenco con fonti: `viral/media.json`.
    ATTENZIONE: cercando "bigeye" escono Priacanthus (altro pesce); carcasse e scheletri da scartare a vista.
    Openverse limita a 20 risultati e blocca per ~18 h dopo molte richieste; Flickr e Wikimedia in 429.
  - Musica Mixkit "Uplift Me" (id 35, 117 bpm, poche alte = niente hi-hat), partenza a 23,78 s così il colpo finale
    cade sul logo. Con musica ritmata Whisper sul MIX sbagliava ("buio" -> "video", "obeso" -> "peso"): musica -27 LUFS,
    ducking 12 dB, incavo EQ 2,5 kHz -7 dB, e musica quasi muta sotto "tonno obeso" (`tagli.json` -> "muto").
    Alzare la coda debole di "obeso" (+8 dB) PEGGIORAVA (1/6): il problema era la musica nella giunzione vocale.
    Mix `pipeline/mix_virale.py`: -13,3 LUFS, LRA 2,0, TP -1,1; whoosh morbidi sui tagli, colpo basso sui numeri.
  - Controllo: `pipeline/qa_voce.py` (Whisper large-v3 su finestre di 14 s vs testo atteso) + 6 contesti sulle parole
    chiave del mix; audio MP4 = mix secondo per secondo; griglia 1 fotogramma/s. Testi grandi auto-adattati (max 940 px).
- 2026-11-27 (pom.) — "La famiglia del tonno" **versione PREMIUM** (`remotion/src/tonno4/`, Composition Tonno4,
  `videos/tonno-premium.mp4`). L'utente: "musica e grafica non professionali, canale di prodotti ittici di nicchia" +
  "all'inizio 'il tonno è tutto uguale' non si capisce" + "sempre con esempi: distanze, grafici". Fatto:
  - Voce v6: DeepFilterNet aveva CANCELLATO "Il" iniziale (-24 dB) → reinserito dall'originale a +14 dB, prima frase
    rallentata 0,92; Whisper "tonno" 0,85 → 0,97. Tempi parola spostati di +0,38 s (wt/words/timeline rimappati).
  - Musica Mixkit "Drawing the Sky" (id 606), allungata di 6 battute (loop allineato al battito) perché il finale cada
    sul logo; mix `pipeline/mix_mixkit.py` → -13,4 LUFS, TP -1,0.
  - Video reali Pexels (16 clip: tonno portato in spalla, taglio del tonno al mercato, sbarco, mercato, sashimi, scottato,
    ghiaccio, mare, barche al tramonto, Tokyo, villa con piscina…) scaricati con `pipeline/stock_pexels.py`, tagliati in
    verticale e corretti con `pipeline/grade_footage.py`. Rete: aperti videos.pexels.com, images.pexels.com,
    cdn.pixabay.com, assets.mixkit.co. Wikimedia di nuovo in 429.
  - Esempi: persona 1,75 m vs tonno 3 m in scala; 600 kg ≈ 8 persone; termocamera +21 °C sull'acqua (Block et al.);
    rotta USA→Mediterraneo ≈ 7.750 km (haversine) su mappa notturna; tonnare storiche Carloforte e Favignana; grafico
    andamento + quota Italia 2026 6.183 t (+17%); eBCD digitale; barre peso massimo FishBase (684/210/200 kg);
    243 kg ≈ 3 persone, $3.000.000+ ≈ 510 mln yen ≈ 13.000 $/kg, sigillo record; Italia→Giappone ≈ 9.850 km;
    tagli akami/chutoro/otoro su silhouette; abbattimento -20 °C per 24 h (Reg. CE 853/2004).
  - La foto `tn_tonnara.jpg` NON è una tonnara (è il tonno che salta): non usarla come tonnara.
  - Controllo finale secondo per secondo (`review.sh`, 1 fotogramma/s): trovati 6 "momenti vuoti" di 2-3 s (solo video
    di sfondo) → titoli legati alle parole ("Ha un superpotere", "Una vita non facile", "Lasciamo il nostro mare",
    "Vicino alla superficie", "Proprio in Giappone"). Rifatti SOLO quegli intervalli con `remotion/ranges.mjs`
    (un bundle, più intervalli) e reinseriti nel render con `scratchpad/t12/splice.py` (trim per fotogramma + concat):
    6 minuti invece di 45. Mix finale con spazio per la voce nella musica (-4 dB a 2,5 kHz), Whisper 0,954 come prima.
  - ATTENZIONE: non cancellare /tmp/remotion-* mentre un render è in corso (il render usa quella cartella).
  - ULTIMA MODIFICA (voce v7, l'utente: "momenti troppo veloci e momenti molto piano, tutto uniforme; migliorare
    pescivendolo"): (1) BUG trovato: i numeri in cifre (600, 2026, 243 kg) contavano 1 sillaba → le frasi con numeri
    sembravano lente e venivano ACCELERATE. Ora numeri e sigle letti per esteso (`pipeline/voce_uniforme.py`, n2it).
    (2) Velocità e volume pareggiati per PEZZO (tra pause/virgole, >= 1 s) invece che per frase: velocità dev
    0,81 → 0,17 sill/s (atempo 0,78-1,18 per pezzo, tagli nelle pause), volume dev 2,95 → 0,56 dB (+ passata lenta
    1,2 s ±3 dB). DNSMOS 3,08 (= v6). (3) "pescivendolo": nell'originale si dice davvero "pescivendito"; la correzione
    precedente aveva il "lo" troppo forte (picco 0,88 vs 0,51 = colpo). Nuova: "ven-d-o" originale fino a 17,88 s +
    "lo" di "guardarlo" con RMS pareggiato (`pipeline/ricostruisci_parola.py`, ricerca su 6 contesti Whisper: 5/6).
    Video 3:34 (213,55 s), scene riallineate con `pipeline/rimappa_tempi.py`, musica allungata per finire sul logo.
  - VERSIONE v8 (l'utente: "audio ancora non uniforme, pezzi veloci e lenti; testo tutto attaccato; foto non veritiere:
    Thailandia, pesci spada, immagini che non c'entrano"):
    * La misura che conta è la velocità LOCALE (finestre di 4 parole senza pause): v7 aveva dev 1,12 sill/s (p5 4,45 –
      p95 8,30) anche se per pezzi sembrava 0,17. Ora deformazione CONTINUA del tempo parola per parola (WSOLA pytsmod
      con ancore su ogni parola, ±2 parole, esponente 0,9, 0,72-1,40; pause invariate): dev 0,60 (p5 5,20 – p95 7,10),
      DNSMOS 3,05 (= v7). Volume su 1,5 s: dev 0,96 dB (±1,5). `pipeline/voce_uniforme_parole.py`. Video 3:37.
    * Immagini: TOLTI pesce spada ('carry'), sbarco e mercato asiatici, barche asiatiche/africane, sardine su ghiaccio,
      banchi di pesciolini. REGOLA: solo immagini VERE del soggetto (tonno: taglio del tonno, sashimi e trancio di tonno),
      del luogo nominato (Tokyo, mercato di Tsukiji), dell'esempio (villa) o neutre (mare, luce subacquea). Controllare
      ogni clip fotogramma per fotogramma: specie e Paese.
    * Sottotitoli "attaccati": la parola attiva al 115 % invadeva la vicina → spazio per parola = 0,3 + 0,05×lettere em.
    * Audio finale v8: livellamento come v7 (pezzi ±9 dB + 1,2 s ±3 dB; quello a 0,6 s non migliorava e alzava il
      fruscio). DNSMOS 3,03 (orig. 3,04: pari). Voce finale = `voice8e` SENZA innesti; mix `pipeline/mix_mixkit_v8.py`
      (limiter 0,87): MP4 -13,3 LUFS, LRA 2,1, TP -1,2.
    * ERRORI TROVATI NEL CONTROLLO FINALE (lezioni):
      - L'innesto della frase v7 "spesso dal pescivendolo e" era stato tagliato sui confini parola di Whisper (sbagliano
        di 100-150 ms): aveva TOLTO la vocale di "più" ("trovi spesso") e lasciato una "a-" prima di "anche". Gli innesti
        si fanno SOLO dentro silenzi veri trovati sul segnale (chiusure delle occlusive, pause): `pipeline/innesta_segmento.py`
        (rifiuta punti sopra -38 dB). Qui comunque la versione WSOLA era quasi identica alla v7 (stesso inviluppo) e nel
        mix con la musica Whisper la capisce meglio (pescivendolo 4/6 contro 1/6; "più" e "dal" 6/6) → nessun innesto.
      - L'MP4 consegnabile conteneva il mix VECCHIO (mix10) invece di mix12: la correlazione sul totale (0,991) nascondeva
        2 s diversi. Dopo ogni montaggio confrontare l'audio dell'MP4 con il mix voluto SECONDO PER SECONDO (≥ 0,9999).
      - Whisper va provato anche sul MIX (voce + musica), non solo sulla voce: i risultati cambiano.
      - Tratto 199-201 s ("un piccolo consiglio") con voce senza testo: i sottotitoli si nascondono solo quando il titolo
        della checklist è a schermo (HIDE da `wa('se', w('consiglio'))`, titolo che entra su "se").
- 2026-11-27 — "La famiglia del tonno" versione **Diario di bordo marino** (`remotion/src/tonno3/`, Composition Tonno3,
  `videos/tonno-diario-marino.mp4`, 207,5 s). Voce v5: DFN24, "pescivendolo" ricostruito (sillaba "lo" da "guardarlo",
  Whisper ok), tagli solo su silenzi veri, volume e VELOCITÀ pareggiati per frase (deviazione ritmo 0,58 → 0,25 sill/s),
  DNSMOS 3,10 (orig. 3,04). Musica `pipeline/music_diario.py` (chitarra pizzicata, koto hirajoshi per il Giappone,
  sfoglio pagine e timbri), mix -13,4 LUFS / TP -1,0. Grafica: carta nautica PRE-RENDERIZZATA (Still Tn3ChartA/B →
  `img/tn3_chart_*.jpg`, senza questo il render passava da 30 min a 3,5 h), oblò d'ottone (`Porthole`), messaggio in
  bottiglia (`Bottle`, promessa del finale), bandiere nautiche per capitoli, fascia blu notte con corda, mare in basso
  con barchetta = avanzamento e tonni che saltano (`SeaBand`), rollio (`Rock`), mappa ICCAT Atlantico+Mediterraneo.
  Prima versione seppia (`videos/tonno-diario-di-bordo.mp4`) mandata solo come anteprima audio: l'utente vuole stile marino.
  Prove rapide: `node remotion/stills.mjs Tonno3 <dir> 0.4 <sec…>` (un bundle, tanti fotogrammi).
- 2026-11-26 — "La famiglia del tonno" (12 vocali Tonno 1-12 uniti in ordine): 3:35, voce DNSMOS 3,12 (orig. 3,04), Whisper 0,969.
  Tolta solo "supera gli 80 km/h come un'autostrada" (non verificabile). Codice `remotion/src/tonno2/` (stile NUOVO: foto reali
  di sfondo `Cine` con grana/light leak, sigilli di certificazione `Seal`, `Polaroid`, telecamera termica, carta eBCD, tagli
  giapponesi, abbattitore). Tempi scene presi dalle PAROLE (`w('parola', n)` su wt.json) → nessun tempo scritto a mano.
  Unione vocali: `scratchpad/t12/build.py` (pause solo su silenzio vero, coppie tonno rosso unite, livello per file).
  L'utente vuole: ogni video con grafica DIVERSA e foto reali; fino a 4 minuti va bene; mai velocizzare la voce.
  v2: l'utente ha sentito parole "tagliate" → MAI accorciare silenzi dentro le parole (chiusure di consonanti). Regola:
  si accorciano SOLO silenzi < -42 dB lunghi ≥ 0,25 s (tra parole 0,20, virgola 0,30, fine frase 0,42) →
  `pipeline/unisci_vocali.py`. Volume pareggiato per FRASE (dispersione 2,7 → 0,2 dB). Mix -13,5 LUFS, musica -28,5.
  Video riallineato alla nuova voce SENZA rifare il render: `pipeline/riallinea_video.py` (streaming fotogrammi, ancore
  su ogni parola; ffmpeg con centinaia di trim va fuori memoria). Whisper su audio lungo inventa parole ("cigno"):
  verificare i dubbi su clip corti prima di cambiare la voce.
  v3 (APPROVATO come riferimento di ritmo): "più scorrevole ma non troppo veloce, disturbi e pause" → silenzi ≥0,18 s
  accorciati a 0,12 / virgola 0,20 / fine frase 0,30, stacco tra vocali 0,28; respiri/rumori fuori dalle parole -14 dB;
  atempo 1,03 (lieve, ok); musica SENZA ticchettio orologio, senza pop e senza riser di rumore (sembrano disturbi).
  v4: l'utente rivoleva la frase del pescivendolo (NON togliere frasi senza motivo fattuale). DeepFilterNet atten_lim 24 dB
  (non 100): stessa DNSMOS, parole più chiare per Whisper (0,952 vs 0,940).
- 2026-11-20 — Tonno v2: l'utente ha detto "troppo veloce": NIENTE atempo 1,04 (voce a velocità naturale), pause tra parole 0,16 s, virgola 0,26, fine frase 0,40; pause attenuate -10 dB (DNSMOS 3,19); musica 0,34. Video riallineato senza nuovo render con ffmpeg trim/setpts a tratti (ancore sulle frasi). Render veloce: niente blur CSS, --scale=0,75 + upscale lanczos.
- 2026-11-20 — "Il tonno è tutto uguale?" (vocale "Via Paolo Buzzi 180 45"): 95,6 s, nessuna frase tagliata (tutto verificato:
  quota IT 2026-28 6.182,61 t/anno +17% sul 2025 = decreto Masaf 1/4/2026, 50% alla Sicilia; ICCAT piano 2006; asta Toyosu
  gen. 2026 510 mln yen ≈ 3,2 mln $). Voce DNSMOS 3,18 = originale, Whisper prob 0,942→0,960. Codice `remotion/src/tonno/`
  (Tuna.tsx = tonno SVG per specie, mappa larga `wide.json` da `scripts/prep-wide.mjs`, scene esempi: uomo vs 3 m,
  8 persone = 600 kg, tachimetro, grafico stock, carne, profondità, asta $).
- 2026-11-18 — "Rosso o viola?" v6 FINALE: 76,2 s, pause dentro le frasi accorciate (tighten + Warp), voce DNSMOS 3,02.
- 2026-11-18 — "Rosso o viola?" v5: audio DeepFilterNet3 (OVRL 2,99), foto dubbie sostituite: Team rosso = foto NOAA A. foliacea, crudo = viola crudo (Palamós). Foto rawpixel 'hook' e piatto flickr 'crudo2' NON usare (specie incerta).
- 2026-11-18 — "Rosso o viola?" v4: illustrazioni incise (ill_rosso/ill_viola), raggi+bolle, transizioni a scia, copertina (Still RvCover) e didascalia in videos/.
- 2026-11-17 — "Rosso o viola?" v2 (vocale "Via Paolo Buzzi 180 37"): 80,25 s, audio RNNoise; tagliate anche "questi gamberi crescono lentamente, così" (non verificabile); logo a 76,37 s. v1: tagliate "Oltre al
  Tirreno" (si sente "terreno") ed "E poi le quote UE" (incomprensibile); logo a 78,84 s.
  Foto viola: Commons "Gamba de Palamós" (CC0) = Aristeus antennatus.
- 2026-11-17 — Gambero rosso di Mazara del Vallo (v2, vocale "Via Paolo Buzzi 180 35"):
  59,6 s; tagliata la frase sulle "flotte"; logo su "Dama Reservèe" a 55,7 s.

# Argo Maris — sito e gestionale broker (memoria progetti web)

Seconda attività dell'utente: **Argo Maris**, broker/import ittico con sede al **CAR**
(Centro Agroalimentare Roma), importa da tutto il mondo, clienti **GDO** e **HoReCa**.
Per siti/app/grafiche seguire la skill `sito-gestionale-broker` (`.claude/skills/`).
- Codice in `argo-maris/`: `sito/` (vetrina statica), `app/` (gestionale Node ≥22.13 + node:sqlite,
  zero dipendenze: `cd argo-maris/app && node server.js` → sito `/`, gestionale `/app/`,
  login iniziale admin/argomaris), `tools/dotmap.py` (mappa mondo a puntini).
- LOGO UFFICIALE Argo Maris (dato dall'utente, usarlo SEMPRE): `argo-maris/assets/logo_argo_maris_originale.png`
  (cerchio blu notte, mappa mondo con rotte ciano, "ARGO" argento corsivo, "MARIS" giallo, peschereccio
  con tricolore). Ritagli tondi: `sito/img/logo.png|logo-180.png|favicon.png`, `app/public/logo.png`.
  Foto sede al CAR con insegne: `assets/sede_car_originale.png` → `sito/img/sede-car.jpg`.
- Identità visiva (dal logo, sostituisce menta/DM Serif): blu notte #0a1a3d/#050d24, giallo #ffd21f,
  blu #1d5fd1, ciano #3fd6f5, argento (gradiente); titoli Exo 2 800-900 corsivo, testo Manrope;
  marchio scritto "ARGO" argento + "MARIS" giallo. Dal sito mareitaliasrl.com solo l'impaginazione:
  mai copiarne testi, dati, foto. Telefono, indirizzo, P. IVA = segnaposto finché
  l'utente non li dà. Nel gestionale i dati aziendali vanno in Impostazioni (servono per l'XML).
- Parole chiave da usare: CAR Roma, import mondiale, GDO, HoReCa, catena del freddo, tracciabilità.
  Grafiche "futuristiche": mappa a puntini con rotte neon verso "ROMA · CAR", schema
  Import → CAR → GDO/HoReCa, ticker parole chiave, font JetBrains Mono, neon #5ff3e6.
- Nessun numero inventato (anni di attività, flotte, paesi) sul sito: chiedere all'utente.
- Ambiente cloud dama-up: aggiunti host mareitaliasrl.com e www.mareitaliasrl.com.
- Storico: 2026-11-18 sito + gestionale v1 (ordini, DDT, fatture/FatturaPA, incassi,
  scadenzario, spedizioni, vettori, mezzi, dipendenti, turni, utenti, registro, backup, CSV);
  poi sezione "Rete globale" futuristica (CAR, import mondo, GDO/HoReCa).
- ONLINE su Railway (progetto "argo-maris", servizio "argo-maris-web", regione iad, volume /data
  con DATA_DIR=/data): sito https://argo-maris-web-production.up.railway.app/ e gestionale
  https://argo-maris-web-production.up.railway.app/app/. Deploy automatico a ogni push sul branch
  collegato (claude/admiring-curie-xpyj2t, cartella argo-maris/).
- APP sul telefono = il gestionale è una PWA installabile (manifest.webmanifest, sw.js, icone
  icon-192/512/maskable/apple-touch dal logo, barra in basso su mobile, pulsante «Installa l'app»;
  su iPhone: Safari → Condividi → Aggiungi alla schermata Home). Niente App Store per ora. Password admin iniziale nella
  variabile ADMIN_PASSWORD del servizio (mai scriverla nel repo).
- PREZZI E AI (nov. 2026): menu "Acquisti e prezzi" = Confronto prezzi (`#/confronto`: ultimo listino
  Attivo per fornitore affiancato, verde il più basso, ▲▼ vs listino precedente, prezzo suggerito =
  miglior acquisto + ricarico GDO/HoReCa/Pescheria da Impostazioni, pulsante Ordina), Listini fornitori
  (foto/PDF → «Leggi con AI» = Claude `claude-opus-5-5` con output JSON a schema, righe da controllare
  prima di salvare), Assistente AI (domande sui listini/vendite, effort low). SDK `@anthropic-ai/sdk`
  (unica dipendenza, in argo-maris/package.json). Serve la variabile ANTHROPIC_API_KEY su Railway:
  senza, l'AI risulta "non attiva" e il resto funziona. Canale cliente/ordine (GDO, HoReCa, …) e
  prezzi prodotto per canale. Foto prodotti e allegati in DATA_DIR/uploads (servite solo con login).
  Test AI senza chiave: finto server Messages con ANTHROPIC_BASE_URL=http://localhost:4010.
- SITO v3 "UNICO" (20/11/2026, l'utente: "fai sempre le stesse cose uguali, fai qualcosa di unico"):
  rifatto da zero con le regole delle skill Hallmark (percorso custom) e taste-skill, NON il modello
  hero+tre schede+passi+form. Idea: il tabellone e il pavimento del box al CAR. Hero = foto della
  sede a destra + tabellone arrivi split-flap (Red Hat Mono) che gira, pulsante Ferma; Rotte = mappa
  a puntini cliccabile (5 zone, rotta gialla animata verso "Roma, CAR"); Casse = prodotti in casse
  bianche sul rosso del pavimento; GDO/HoReCa = interruttore; Percorso = 4 tappe + nastro con casse;
  Il box al CAR (CAR, Guidonia Montecelio + segnaposto box/telefono); form "Ricevi il listino" che
  salva in gestionale → "Richieste dal sito" (POST /api/pubblico/richiesta, anti-bot + limite IP).
  Colori dal logo e dalla foto: blu notte, bianco casse, giallo segnaletica, rosso pavimento; font
  Archivo (titoli interi in corsivo 800, mai una parola sola in corsivo), niente etichette maiuscole
  spaziate, niente ciano su blu. Regole Hallmark/taste: niente numeri inventati, niente didascalie.
  Le zone di origine e le specie sono di esempio: da confermare con l'utente.
- Skill di design dell'utente (installate dallo script ambiente, qui clonate a mano se mancano):
  github.com/Nutlope/hallmark, github.com/Leonxlnx/taste-skill, VoltAgent/awesome-design-md.
  I loro script (theme.mjs photos, sloplint) possono essere bloccati dal classificatore: usare le
  regole come guida e verificare con Playwright proprio.
- SEZIONE 3D "Il pescato" (20/11/2026, riferimento: video "Websites in 2026" di wearebrand.io =
  scena 3D guidata dallo scroll): `sito/ocean3d.js` + three.js r160 in `sito/vendor/` (niente CDN).
  Sezione alta 760vh con scena fissa: nave portacontainer vista dall'alto su oceano low-poly → tuffo
  sott'acqua → 5 stazioni (pesce azzurro, pesce bianco, tonno/grandi pelagici, crostacei, molluschi:
  categorie generiche, l'utente non vuole specie troppo specifiche) → stacco su "box del CAR" con
  cassa di polistirolo, ghiaccio e container refrigerato col logo. Capitoli HTML sovrapposti, barra
  laterale cliccabile, cornice HUD gialla. Senza WebGL o con movimento ridotto: schede con foto.
  v2 ("fai tu un bel lavoro"): mappa d'ambiente PMREM (riflessi argento), corpo dei pesci a tornio
  affusolato + nuoto nel vertex shader (onBeforeCompile, coda che ondeggia), raggi di luce sott'acqua,
  nome ARGO MARIS sulle fiancate (CanvasTexture), gamberi con antenne curve e zampe, polpo con mantello,
  occhi e tentacoli affusolati a sfere con ventose.
  Bug già risolti: InstancedMesh.frustumCulled=false (sennò spariscono), colori da g0.userData nel merge.
  Test: Playwright con --use-angle=swiftshader, screenshot a vari punti dello scroll.
