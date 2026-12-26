#!/bin/bash
# accende le cinque app finte e Dama Group in locale (porta 4600)
S=/tmp/claude-0/s/866451060960/scratchpad; A=/home/user/dama-up/app-dama-group; mkdir -p $S/pid $S/log
for n in finte gruppo; do [ -f $S/pid/$n ] && kill $(cat $S/pid/$n) 2>/dev/null; done; sleep .4
[ "$1" = "pulito" ] && rm -rf $S/dati-gruppo; mkdir -p $S/dati-gruppo; export GRUPPO_KEY=chiave-di-prova-lunga-abbastanza-1234567890
cd $A; nohup bun prove/finte.mjs > $S/log/finte.log 2>&1 & echo $! > $S/pid/finte
export APP_PROVA=$(bun -e 'import("/home/user/dama-up/app-dama-group/centro.ts").then(m=>console.log(JSON.stringify(m.APP.map((a,i)=>({...a,url:"http://127.0.0.1:"+(4611+i)})).map(a=>({...a,url:"http://127.0.0.1:"+({zampa:4611,alfanauti:4612,work:4613,home:4614,stelvio:4615})[a.id]})))))')
PORT=4600 DATA_DIR=$S/dati-gruppo ATTIVA=PROVA-PROVA-1234 STATUS_KEY=stato-di-prova GIRO_PROVA=${GIRO:-4000} nohup bun server.ts > $S/log/gruppo.log 2>&1 & echo $! > $S/pid/gruppo
for i in $(seq 40); do sleep .15; curl -s -o /dev/null localhost:4600/health && break; done; cat $S/log/finte.log $S/log/gruppo.log
