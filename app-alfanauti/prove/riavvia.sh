#!/bin/bash
# riaccende il server di prova sulla porta 4310: riavvia.sh <cartella dati>
[ -f /tmp/alfa-server.pid ] && kill "$(cat /tmp/alfa-server.pid)" 2>/dev/null; sleep 0.6
setsid nohup "$(dirname "$0")/avvia.sh" 4310 "${1:-/tmp/alfa-dati3}" > /tmp/alfa-server.log 2>&1 & echo $! > /tmp/alfa-server.pid; sleep 1.2; cat /tmp/alfa-server.log
