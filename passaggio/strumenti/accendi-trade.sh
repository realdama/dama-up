#!/bin/bash
# accende Dama Sea Trade in prova: accendi-trade.sh <porta> <cartella dati> [cartella app]
P=${1:-4700}; D=${2:-/tmp/claude-0/s/866451060960/scratchpad/dati/trade}; A=${3:-/tmp/claude-0/s/866451060960/scratchpad/app/trade/app-dama-sea-trade}; mkdir -p "$D"
for p in $(ss -ltnp 2>/dev/null | grep ":$P " | grep -o 'pid=[0-9]*' | cut -d= -f2); do kill $p; done; sleep .4
cd "$A" && DATA_DIR="$D" PORT=$P DAMA_PIN_HASH=$(printf 246810 | sha256sum | cut -d' ' -f1) STATUS_KEY=prova-stato-123456 CENTRALE_KEY=prova-centrale-1234567890abcdef GRUPPO_KEY=prova-gruppo-1234567890abcdefgh nohup node server.js > "$D/log.txt" 2>&1 & 
sleep 1.6; curl -s -m 5 http://localhost:$P/health
