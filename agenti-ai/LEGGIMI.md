# Uffici degli agenti: come si mettono nelle app

Un solo modulo per tutte le app Dama. Si cambia qui e si ricopia: mai correggere i file copiati dentro una sola app.

| App | Comando (dalla cartella `agenti-ai`) | Prove |
|---|---|---|
| Dama Group 1.3 | `git apply agenti-ai/ganci/gruppo.patch` dalla radice, poi `node porta.mjs gruppo <app-dama-group>` | `bun prove/server.mjs` (119), `social`, `agenti` (13), `agenti-squadra` (6) |
| Dama Zampa 1.1 | `node porta.mjs zampa <app-dama-grooming>`, `python3 -I ganci/zampa.py <app-dama-grooming>`, `cp ganci/zampa-prova.mjs <app-dama-grooming>/prove/uffici.mjs` | `bun prove/uffici.mjs` (22), `gruppo` (80), `profilo` (42), `agenti` (13), `agenti-squadra` (9) |
| Dama Sea Trade 1.1 | `bash agenti-ai/ganci/seatrade.sh <radice>` | `node prove/server.mjs` (29), `commercio`, `agenti` (13), `agenti-squadra` (6) |
| DamaLog 1.4.1 | già online; per aggiornare `node porta.mjs damalog <app-desilog>` e `python3 -I ganci/damalog.py <app-desilog>` | `bun test prove/` (50), `agenti` (13), `agenti-squadra` (6) |

Provati il 26/12/2026 sul ramo `claude/bold-edison-21n6ps` (633feb7) per Dama Group e Dama Zampa: tutte le prove passano. Gli script di Zampa e DamaLog si possono rilanciare: saltano quello che c'è già. La patch di Dama Group e quella di Sea Trade si applicano una volta sola, su un'app che non le ha.

## Cose da sapere
- Pubblicare: ogni push sul ramo di un'app la mette online, quindi prima serve il sì del proprietario. Un push su `claude/fervent-meitner-wyuynl` che tocca `app-dama-sea-trade/` pubblica Dama Sea Trade; `agenti-ai/` non pubblica niente.
- Collegare DamaLog a Dama Group: Dama Group, all'avvio, scrive nel registro la riga «chiave del gruppo: sì, impronta …». Quell'impronta (non la chiave) va nella variabile `GRUPPO_HASH` di DamaLog.
- Colori e misure si danno dall'app, nelle variabili `--ag-…`. `--ag-cima` e `--ag-fondo` sono i pixel da lasciare liberi sotto la barra in alto e sopra quella in basso: in Dama Zampa servono per il collare con le orme.
- Dama Zampa: muri e divise sono senza arancione, perché il marchio è verde lime. `squadra` in `server.ts` è già un'altra funzione: quella degli agenti si importa come `squadraAgenti`.
- Le immagini hanno una memoria di 30 giorni nel telefono: se ne cambia una già online, darle un nome nuovo.
- L'intelligenza artificiale è spenta finché il responsabile non scrive una chiave Gemini in fondo a «Uffici». Nessun agente scrive ad altre persone senza un sì.
