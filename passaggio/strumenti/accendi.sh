#!/bin/bash
# accende un'app in locale con dati di prova: accendi.sh zampa|alfa|stelvio|home|work [cartella dati]
S=/tmp/claude-0/s/866451060960/scratchpad; A=$S/app; n=$1; D=${2:-$S/dati/$n}; mkdir -p "$D"
[ -f $S/pid/$n ] && kill $(cat $S/pid/$n) 2>/dev/null && sleep .6
unset GEMINI_API_KEY ANTHROPIC_API_KEY OPENAI_API_KEY RAILWAY_ENVIRONMENT_NAME
case $n in
 zampa) cd /home/user/dama-up/app-dama-grooming; export PORT=4501 STATUS_KEY=prova; H=$(cat $S/dati/hash1 2>/dev/null || (bun -e 'console.log(await Bun.password.hash("111111"))' | tee $S/dati/hash1)); export DG_SEED_USERS="[{\"id\":\"manuel\",\"nome\":\"Manuel\",\"pin\":\"$H\",\"avatar\":\"sinistra\"},{\"id\":\"christian\",\"nome\":\"Christian\",\"pin\":\"$H\",\"avatar\":\"destra\"}]"; C="bun server.ts";;
 alfa) cd /home/user/alfanauti/app-alfanauti; export PORT=4502 CODICE_PRESIDENTE_HASH=$(printf 'PROVAPROVA99' | sha256sum | cut -d' ' -f1); C="bun server.ts";;
 stelvio) cd $A/stelvio/app-stelvio; export PORT=4503 VOCE_DIR=$S/dati/voce-vuota STELVIO_CODICE=PROVA; mkdir -p $VOCE_DIR; C="bun server.ts";;
 home) cd $A/home/app-dama-home; export PORT=4504 ORIGINE=http://localhost:4504 STATUS_KEY=k; C="bun server.ts";;
 work) cd $A/work/azienda/dama-work/app; export PORT=4505 STATUS_KEY=chiave DAMA_PIN_HASH=$(printf 123456 | sha256sum | cut -d' ' -f1); export SCHEDE_INIZIALI="$(cat $S/dati/schede.json 2>/dev/null)"; C="node server.js";;
esac
export DATA_DIR="$D"; nohup $C > $S/log/$n.log 2>&1 & echo $! > $S/pid/$n
