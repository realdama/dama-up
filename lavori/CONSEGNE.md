# DAMA · Consegne di sviluppo

Aggiornamento del 27 dicembre 2026, ora di Roma. Il punto di partenza dell’enciclopedia è `7b2b7e4e`. I collegamenti qui sotto identificano revisioni precise. Controllare le modifiche successive nel ramo di ogni app prima di integrare.

## Cosa riprendere

| App | Materiale da usare | Prossima verifica |
| --- | --- | --- |
| Sea Trade | [Server, agenti e analisi foto](https://github.com/realdama/dama-up/tree/633feb796fa03fc127d54b231f693f43a89edb52/passaggio/sea-trade/app-dama-sea-trade) da unire alla [base c7c63126](https://github.com/realdama/dama-up/tree/c7c631265a8d24415fce8b1bce6604767981d28f/app-dama-sea-trade). Le schede aggiornate sono [qui](enciclopedia-pesci/README.md). | Generare i due moduli, integrare in una copia, provare server, commercio, agenti, profilo, consensi, limiti e funzionamento offline. |
| Home | [Modifiche della sezione Animali](https://github.com/realdama/dama-up/tree/633feb796fa03fc127d54b231f693f43a89edb52/passaggio/home/app-dama-home) sulla base `5a9ff318`. | Rivedere unità del peso, nota sulla casa di prova per gli ospiti, guida ai collegamenti e assenza di rete. |
| Stelvio e Zampa | [Collegamento tra le app](https://github.com/realdama/dama-up/blob/26c18ea591c344af5f5119c28c3f7de8807a25fc/passaggio/collegamenti/LEGGIMI.md) e prove del prototipo. Il Wallet è già nel codice di Stelvio `e84c8c4c`. | Provare le schermate a 440 px, le revoche e le autorizzazioni per account. Il prototipo in `passaggio` non attiva i collegamenti nell’app. |
| Work e Alfanauti | Basi di riferimento `16354cc7` e `a8c7f602`. Il codice degli adattatori va confrontato con la guida di Stelvio. | Provare prima la sola lettura. Nessun comando operativo senza permesso esplicito. |
| Group e Zampa | [Consegna sulle funzioni degli agenti](https://github.com/realdama/dama-up/blob/633feb796fa03fc127d54b231f693f43a89edb52/passaggio/LEGGIMI.md) e [strumenti per le prove](https://github.com/realdama/dama-up/tree/633feb796fa03fc127d54b231f693f43a89edb52/passaggio/strumenti). | Confrontare con le versioni correnti prima di applicare le modifiche. Usare dati fittizi. |
| DamaLog e Shield | Lo stesso ramo contiene due app. DamaLog ha ricevuto `e578034f` mentre Shield ha come riferimento `1fa3c703`. | Controllare la cartella specifica. DamaLog richiede conferma prima di scrivere agli autisti. |
| Negozi DAMA | `ea96d3bf` raccoglie motore, cataloghi e moduli comuni in `app-dama-shop`. | Lavoro in preparazione. Verificare che siano presenti tutti i file di avvio e i test prima di collegarlo allo Store. |
| Store | `0b78d83f` contiene le schede di Stelvio, Wallet, social e Zampa. | Verificare che ogni collegamento apra l’app corretta e che Wallet resti dentro Stelvio. |

## Risultati di questa consegna

- Ripristinati i dati necessari al lettore. Il generatore produce i moduli ES con 173 schede, 24 prodotti, 16 cucine, 86 piatti, 7 gruppi di controllo e 29 difetti.
- Conservate le 42 voci storiche e le attribuzioni delle 41 immagini presenti nella base di Sea Trade. Restano 132 schede senza foto associata. Nessun nuovo download di immagini.
- Superate 7 prove Python e 4 prove Node con il modulo foto della consegna. I servizi esterni sono simulati. La verifica riguarda struttura e compatibilità dei dati. Restano da validare contenuti, fonti dei prezzi, riconoscimento su foto reali e interfaccia dell’app.
- Per agone e cetriolo di mare il codice FAO è vuoto nel materiale di partenza. Tre schede hanno il gruppo `altro`. Evitare valori automatici per allergeni e taglie nell’interfaccia attuale. Servono verifiche prima di usare queste schede sulle etichette.

## Come aggiornare la consegna

1. Annotare app, cartella e commit di partenza. Controllare il ramo remoto e le modifiche locali prima di scrivere.
2. Integrare solo i file pertinenti. Evitare di sostituire interi rami delle app con questo ramo. Se lo stesso file è cambiato, confrontare le due versioni.
3. Registrare prove, risultati e limiti. Distinguere il codice presente su GitHub dalla distribuzione e dalla prova di accesso con un profilo autorizzato.
4. Tenere qui solo informazioni tecniche del progetto. Escludere conversazioni, dati degli utenti, credenziali, indirizzi di sessione e configurazioni private.

Il file è un registro di lavoro condiviso tramite Git. Non trasferisce messaggi tra gli account delle IA.
