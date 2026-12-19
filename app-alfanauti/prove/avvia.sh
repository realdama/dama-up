#!/bin/bash
# server di prova: avvia.sh <porta> <cartella dati>. Codice del Presidente, solo qui: PROVAPROVA99
export DATA_DIR=$2 PORT=$1 CODICE_PRESIDENTE_HASH=$(printf 'PROVAPROVA99' | sha256sum | cut -d' ' -f1)
mkdir -p "$2"; cd "$(dirname "$0")/.." && exec bun server.ts
