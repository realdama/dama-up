# La famiglia del tonno — versione completa (3:31): file sorgente

Video definitivo del 28/11/2026, con le correzioni "SAI da dove arriva" (1:24) e "PER IL sashimi" (2:05).
1080×1920, 30 fps, 6341 fotogrammi, 211,39 s, H.264 + AAC 256 kbit/s, −13,3 LUFS, TP −1,1.
Nessun file supera 95 MB.

## Video

| File | Cos'è |
|---|---|
| `tonno-completo.mp4.part00` | il video finale (91,6 MB, quindi un solo pezzo) |
| `SHA256SUMS` | hash del video intero e di tutti gli altri file |

Per ricomporre il video e controllarlo:

```bash
cd media/tonno-completo
cat tonno-completo.mp4.part* > tonno-completo.mp4
sha256sum -c SHA256SUMS
```

## Audio (`audio/`)

| File | Cos'è |
|---|---|
| `mix_finale.flac` | mix ESATTO dell'MP4. È identico bit per bit al WAV a 24 bit / 48 kHz usato nel montaggio. |
| `voce_finale.flac` | voce finale prima del mix (48 kHz, mono). L'originale era float con picchi a 1,8, quindi qui è salvata a −6,02 dB per non tagliarla. Il mix rinormalizza il volume, quindi il livello non conta. |
| `voce_sorgente_v8e.wav` | voce intera v8 (float 32 bit, copia esatta) da cui `voce_virale.py` taglia la voce finale |
| `musica_mixkit_35_uplift_me.mp3` | brano originale Mixkit "Uplift Me" (id 35) |
| `musica_estesa.flac` | lo stesso brano allungato (blocco di 64 colpi ripetuto 4 volte), salvato a −6,02 dB |

Gli effetti sonori (whoosh, colpi bassi, luccichio sul logo) non sono file: li genera `pipeline/mix_virale.py`
(numpy, seme fisso 7).

## Altri file

- `vocali/Tonno_01.m4a` … `Tonno_12.m4a`: i 12 vocali originali, in ordine. I nomi originali erano Tonno_1, Tonno_2,
  Tonno3 … Tonno7, Tonno_8 … Tonno_12.
- `tempi/parole_voce_finale.json`: tempi parola della voce finale (uscita di `voce_virale.py`). È l'ingresso di
  `remotion/src/completo/prepara_parole.py`, che scrive `parole.json` (ancore delle scene) e `gruppi.json` (sottotitoli).
- I tempi parola della voce sorgente sono in `remotion/src/tonno2/wt.json`, già nel repo.
- `clips/*.mp4` e `clips.json`: le 6 clip Pexels usate da Completo, con nome, ID e URL. Prima di renderizzare vanno
  copiate in `remotion/public/vid/`.

## Comandi (dalla radice del repo)

```bash
M=media/tonno-completo

# 1. Voce finale. Va usata la sorgente esatta: con una copia ricodificata cambiano i punti di taglio.
python3 pipeline/voce_virale.py $M/audio/voce_sorgente_v8e.wav remotion/src/tonno2/wt.json \
  remotion/src/completo/frasi.txt 1.05 voce_finale.wav parole_voce_finale.json

# 2. Musica allungata
python3 pipeline/estendi_musica.py $M/audio/musica_mixkit_35_uplift_me.mp3 musica_estesa.wav 40 64 4

# 3. Mix. Funziona anche direttamente con i FLAC: rifatto da quelli, differisce dall'originale al massimo di −83 dBFS.
python3 pipeline/mix_virale.py voce_finale.wav musica_estesa.wav 14.88 211.39 \
  remotion/src/completo/tagli.json mix_finale.wav

# 4. Immagini: render muto della composizione TonnoCompleto
cp $M/clips/*.mp4 remotion/public/vid/
cd remotion && npx remotion render src/index.ts TonnoCompleto ../raw.mp4 --muted && cd ..
# Per rifare solo alcuni intervalli:
#   node remotion/ranges.mjs TonnoCompleto segs A-B C-D
# poi si reinseriscono con pipeline/splice_ranges.py.

# 5. Encode finale: x264 slow CRF 20, AAC 256k, faststart
python3 pipeline/splice_ranges.py raw.mp4 segs/ mix_finale.wav tonno-completo.mp4
# Se non ci sono intervalli da sostituire, il comando equivalente è:
# ffmpeg -i raw.mp4 -i mix_finale.wav -map 0:v -map 1:a -c:v libx264 -preset slow -crf 20 -maxrate 10M -bufsize 20M \
#   -pix_fmt yuv420p -r 30 -c:a aac -b:a 256k -movflags +faststart -shortest tonno-completo.mp4
```

## Controlli fatti su questi file

- `mix_finale.flac` è uguale al mix del montaggio bit per bit.
- L'audio dell'MP4 corrisponde al mix secondo per secondo (correlazione minima 0,9996: differenza dovuta all'AAC).
- La voce rifatta con il comando 1 ha campioni identici alla voce finale originale (float) e tempi parola identici.
  `voce_finale.flac` è quella stessa voce a −6,02 dB.
