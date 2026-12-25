#!/bin/bash
# porta il modulo in tutte e quattro le app: bash tutti.sh SEATRADE GRUPPO ZAMPA DAMALOG (cartelle delle app)
cd "$(dirname "$0")"; node porta.mjs seatrade "$1" && node porta.mjs gruppo "$2" && node porta.mjs zampa "$3" && python3 -I ganci/zampa.py "$3" && cp ganci/zampa-prova.mjs "$3/prove/uffici.mjs" && node porta.mjs damalog "$4" && python3 -I ganci/damalog.py "$4"
