#!/bin/bash
# accende DamaLog in locale: accendi-log.sh <porta> <cartella dati> [pulito]
S=/tmp/claude-0/s/866451060960/scratchpad; P=$1; D=$S/dati/$2; [ "$3" = pulito ] && rm -rf "$D"; mkdir -p "$D"
[ -f $S/pid/log-$P ] && kill $(cat $S/pid/log-$P) 2>/dev/null; sleep .3
cd $S/app/log/app-desilog; H=$(printf 'PROVA1234' | sha256sum | cut -d' ' -f1)
PORT=$P DATA_DIR=$D ATTIVAZIONE_HASH=$H DIREZIONE_EMAIL=direzione@example.com DIREZIONE_TEL="+39 333 0000000" nohup bun server.ts > $S/pid/log-$P.log 2>&1 & echo $! > $S/pid/log-$P
for i in $(seq 40); do curl -s -o /dev/null -m 1 http://localhost:$P/health && { echo "acceso $P"; exit 0; }; sleep .15; done; echo "NON PARTE"; tail -5 $S/pid/log-$P.log; exit 1
