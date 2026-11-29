# La famiglia del tonno — serie di 3 video (28/11/2026)

- `voce_ep1-3.flac`: voce finale di ogni video (da `pipeline/voce_serie.py` sui 12 vocali originali in
  `media/tonno-completo/vocali/`, puliti con DeepFilterNet3 atten 24).
- `mix_ep1-3.flac`: mix esatto degli MP4 (`pipeline/serie_mix.py`, musica Mixkit "Uplift Me" estesa,
  `media/tonno-completo/audio/musica_estesa.flac`, colpo finale sul logo).
- `ep*_tagli.json`: tagli, colpi, parole delicate (musica muta), coda alzata; `ep*_parole.json`: tempi parola.
- Video finali: `videos/tonno-serie-1.mp4` e `videos/tonno-serie-3.mp4` (+ copertine e didascalie).
- Video 2: pronto ma in attesa di un nuovo vocale per "pescivendolo" (nell'originale Tonno 5 si sente "pescivendito").

Rifare tutto: `python3 pipeline/voce_serie.py <cartella con d01_24.wav… e tr01.json…>` →
`python3 remotion/src/serie/prepara_serie.py <cartella>` → `python3 pipeline/serie_mix.py <cartella> <musica_estesa> <uscita>` →
`npx remotion render src/index.ts SerieEp1 … --muted` → ffmpeg (x264 crf 20, maxrate 12M, AAC 256k, faststart).

## Video intero v3 (29/11)
- `mix_intero.flac`: mix esatto di `videos/tonno-intero.mp4`. Rifarlo con
  `python3 pipeline/serie_mix.py <cartella_voce> media/tonno-completo/audio/musica_estesa.flac <uscita> intero`
  (musica -23,5 LUFS, ducking per bande: alte -10 dB, bassi -3 dB; variabili MUS_LUFS, DUCK_DB, LO_DB, DIP, PESCI, CODA).
- Video: `npx remotion render src/index.ts TonnoIntero … --muted` → `splice_ranges.py` per i tratti rifatti → AAC 256k.

## Versione finale (29/11, "migliora di poco l'audio con poca musica")
- `voce_intero.flac` = voce di `voce_serie.py` + EQ leggera (DNSMOS OVRL 3,02 → 3,06):
  `highpass=f=75,equalizer=f=250:t=q:w=1.0:g=-2,equalizer=f=3500:t=q:w=1.0:g=2.5,highshelf=f=8500:g=1.5,deesser=i=0.3`
- Mix: `MUS_LUFS=-26.5 python3 pipeline/serie_mix.py <cartella con intero.wav> media/tonno-completo/audio/musica_estesa.flac <uscita> intero`
  (voce sopra la musica 17 dB di mediana, musica presente per tutto il video).
