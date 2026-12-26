#!/bin/bash
# Dama Home di prova sulla porta 4540 con i dati degli animali
S=/tmp/claude-0/s/866451060960/scratchpad; [ -f $S/pid/home-animali ] && kill $(cat $S/pid/home-animali) 2>/dev/null && sleep .5
unset GEMINI_API_KEY ANTHROPIC_API_KEY OPENAI_API_KEY RAILWAY_ENVIRONMENT_NAME; cd $S/app/home/app-dama-home; export PORT=4540 ORIGINE=http://localhost:4540 STATUS_KEY=k DATA_DIR=$S/dati/home-animali
nohup bun server.ts > $S/log/home-animali.log 2>&1 & echo $! > $S/pid/home-animali
for i in $(seq 1 50); do curl -s -m 2 http://localhost:4540/health && break; sleep .1; done; echo
