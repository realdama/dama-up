#!/bin/bash
# aggancia gli uffici degli agenti a Dama Sea Trade (versione 1.0 pulita): bash agenti-ai/ganci/seatrade.sh [radice del deposito]
# ATTENZIONE: salvare app-dama-sea-trade/ sul ramo claude/fervent-meitner-wyuynl pubblica l'app; serve prima il sì dell'utente
set -e; qui="$(cd "$(dirname "$0")" && pwd)"; cd "${1:-$qui/../..}"
git apply "$qui/seatrade.patch"; cp "$qui/seatrade-uffici.js" app-dama-sea-trade/public/js/uffici.js; node "$qui/../porta.mjs" seatrade app-dama-sea-trade
