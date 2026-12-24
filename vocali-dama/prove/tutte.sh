#!/bin/bash
# copia i due file nelle tre app e le prova insieme: tutte.sh <cartella con zampa, work, alfanauti> <cartella foto> [app…]
S=$1; F=$2; shift 2; Q=$(cd "$(dirname "$0")/.." && pwd); declare -A D=([zampa]=zampa/app-dama-grooming [work]=work/azienda/dama-work/app [alfanauti]=alfanauti/app-alfanauti) J=([zampa]=public [work]=public/js [alfanauti]=public/js) P=([zampa]=4401 [work]=4402 [alfanauti]=4403)
for a in ${@:-zampa work alfanauti}; do cp "$Q/vocali.mjs" "$S/${D[$a]}/"; cp "$Q/vocali.js" "$S/${D[$a]}/${J[$a]}/"; (timeout 75 node "$Q/prove/vocali.prova.mjs" $a "$S/${D[$a]}" ${P[$a]} "$F" > "$F/$a.txt" 2>&1 || echo "$a: uscita $?" >> "$F/$a.txt") & done; wait; for a in ${@:-zampa work alfanauti}; do cut -c1-420 "$F/$a.txt" | tail -14; done
