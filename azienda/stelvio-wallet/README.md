# Wallet di Stelvio

Il portafoglio dentro Stelvio (`app-stelvio`, ramo `claude/beautiful-fermat-ytqx43`): carte di pagamento, fedeltà, biglietti, documenti, buoni e IBAN da far inquadrare. Nessun limite al numero di carte.

Qui c'è solo il modulo da unire. L'app non si pubblica da questa cartella.

## Come si mette

Dalla cartella `app-stelvio`, sul ramo di Stelvio:

```bash
node <questa cartella>/aggancia.mjs
```

Copia i file nuovi e aggiunge poche righe a `index.html`, `server.ts`, `sw.js`, `public/cassetta.js`, `public/attrezzi.js` e `public/pop.css`. Si può rilanciare: salta quello che c'è già. Se un punto è cambiato e non lo trova, non scrive niente e dice quale.

Dopo: una voce nuova in `CHANGELOG` e `bun prove/carte.mjs`.

Voce proposta per le novità:

- «Wallet: tutte le tue carte in un posto solo, quante ne vuoi. Fedeltà con il codice a barre a tutto schermo, carte di pagamento, biglietti, buoni, documenti e il tuo IBAN da far inquadrare. Si apre anche senza rete.»
- «Inquadri il codice con la fotocamera e la carta fedeltà si salva da sola. In chat basta dire «mostrami la carta Conad».»
- «I numeri completi e le foto dei documenti si chiudono sul telefono con un PIN a parte. Per pagare avvicinando il telefono servono Wallet di Apple, Google Wallet o l'app della tua banca.»

## File

| File | Che cosa fa |
|---|---|
| `carte.ts` | Server: cassaforte (mezza chiave, tentativi contati) e foto chiuse. Tabelle `carte_cassaforte` e `carte_foto`, file segreto `<DATA>/wallet.chiave`. Dà `api`, `dimentica(uid)`, `esporta(uid?)`, `conta()`. |
| `public/carte.js` | Tutta la pagina, dentro `<dama-wallet>` (Shadow DOM). Espone `DamaCarte`. |
| `public/codici.js`, `public/codici.wasm` | Lettore e disegnatore di codici (zxing-wasm 3.1.9, non modificato, licenze in `codici-LICENZA.txt`). Si scaricano solo la prima volta che servono e restano sul telefono. |
| `prove/carte.mjs` | Prove del server: `bun prove/carte.mjs`. |

## Dove stanno i dati

- Le carte sono righe della cassetta (attrezzo `carte`, personale): stessa sincronia, uso senza rete e copia di ogni notte degli altri attrezzi.
- **Numero completo e foto dei documenti** partono dal telefono già chiusi (AES-GCM). La chiave si apre con un PIN di sei cifre più la mezza chiave del server, che la dà solo a chi prova di avere il PIN: 5 errori fermano 15 minuti, 10 un'ora, poi un giorno.
- Limite da sapere: chi avesse *insieme* l'archivio e `wallet.chiave` potrebbe provare tutti i PIN. Per questo il file segreto non sta nelle copie e nei testi non si promette il contrario.
- Codice di sicurezza e PIN della carta non si salvano: se finiscono nelle note di una carta di pagamento, l'app si ferma e lo dice. Lo stesso per il numero intero scritto in chiaro.
- Senza PIN i numeri e le foto si perdono; le carte restano.
- Le foto chiuse stanno nell'archivio, non nella copia JSON.
- Scadenze e biglietti finiscono anche in Scadenze e in Agenda, così gli avvisi sono quelli di Stelvio.

## Che cosa non può fare

Pagare avvicinando il telefono: un'app web non ha accesso al chip. C'è una pagina che spiega come mettere la carta in Wallet di Apple o in Google Wallet.

## Prove fatte (25/12/2026)

Su una copia pulita di `6f17b16`, con dati finti, in Chromium con la misura di un iPhone:

- server 44; più quelle che Stelvio aveva già (anomalie 22, social 46, strade 17);
- carte, biglietti, buoni, IBAN, documenti con foto, PIN giusto, sbagliato, cambiato e dimenticato, doppioni, modifica ed eliminazione;
- secondo telefono con lo stesso PIN; app riaperta senza rete, con codici e numeri che si vedono lo stesso;
- fotocamera e foto: EAN, QR e PDF417 letti; ogni codice disegnato è stato riletto dalla schermata;
- 600 carte: la pagina si disegna in meno di un decimo di secondo;
- aspetto chiaro e scuro, telefono da 320 px, tavoletta, computer: niente fuori dallo schermo.

Non provato: un iPhone e un Android veri.
