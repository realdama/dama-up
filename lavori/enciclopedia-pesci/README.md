# Enciclopedia di Sea Trade

Il generatore prepara i moduli che il server legge da `public/js`. Usa le schede di questo ramo e i dati di [passaggio/pesci](https://github.com/realdama/dama-up/tree/633feb796fa03fc127d54b231f693f43a89edb52/passaggio/pesci). La generazione non richiede rete o credenziali.

## Prova locale

Da questa cartella, con Python 3 e Node 24, eseguire

```sh
python3 -I leggi.py
python3 -I prova.py -v
python3 -I genera.py
node prova-occhio.mjs
```

Per tutte e quattro le prove JavaScript serve anche il file `occhio.mjs` presente nella consegna di Sea Trade. Con una copia locale dello stesso repository che include il commit `633feb79`, eseguire

```sh
mkdir -p uscita
git show 633feb796fa03fc127d54b231f693f43a89edb52:passaggio/sea-trade/app-dama-sea-trade/occhio.mjs > uscita/occhio.mjs
node prova-occhio.mjs uscita/occhio.mjs
```

Le prove simulano il modulo di Claude, le risposte HTTP, un limite di richieste e il passaggio al servizio successivo. Non inviano foto. Senza argomento il comando Node esegue solo la prova di importazione dei dati.

## Integrazione

- `uscita/catalogo.js` esporta `PESCI`. I metadati delle foto provengono dal [catalogo storico](https://github.com/realdama/dama-up/blob/c7c631265a8d24415fce8b1bce6604767981d28f/app-dama-sea-trade/public/js/catalogo.js). I file immagine rimangono nel progetto Sea Trade.
- `uscita/schede.js` esporta `SCHEDE` per chiave della specie, `PRODOTTI`, `FESTE`, `QUALITA`, `DIFETTI` e `FONTI`. Conservare fonte e mese di ogni prezzo indicativo.
- Confrontare i due moduli con la copia di sviluppo di Sea Trade prima di integrarli. `uscita/package.json` serve per le prove. La destinazione ha già un proprio `public/js/package.json`.
- Nella versione attiva vanno ancora verificati ricerca, filtri, gestione dei gruppi senza corrispondenza, prezzi privati, foto, attribuzioni, etichette, cache offline e aggiornamento delle risorse. Non usare la sola immagine come conferma di specie, origine o idoneità al consumo.

## Abbinamenti per le immagini

La raccolta richiede una corrispondenza esplicita. I collegamenti a [palamita](https://www.inaturalist.org/taxa/56940) e [storione beluga](https://www.inaturalist.org/taxa/102975) sostituiscono due associazioni errate. Il conteggio delle osservazioni per entrambe è lasciato a `null`. Per [polpessa](https://www.inaturalist.org/taxa/1678340) si considera l’[equivalenza dei nomi scientifici](https://www.ncbi.nlm.nih.gov/Taxonomy/Browser/wwwtax.cgi?id=257541).

La raccolta controlla il file `.taxon` di ogni elenco di osservazioni. Se manca o l’ID è diverso, preservare i vecchi dati separatamente e rigenerare da una cartella pulita. Le immagini e le caratteristiche delle vecchie raccolte non vanno mescolate con quelle rigenerate. Nessuna raccolta di foto è necessaria per le prove qui sopra.
