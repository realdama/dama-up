# Stelvio collegato alle altre app: lavoro aperto (26/12/2026)

Richiesta: «Stelvio deve essere anche integrata con le altre app, ovviamente dando dei permessi che posso dare soltanto io col mio account».
Questa cartella serve solo a non perdere il lavoro e a passarlo a un'altra chat: nessuna app la usa. Si cancella quando i pezzi sono nelle app.

## Come funziona
1. Stelvio, Altro, «App collegate» (la vede solo chi gestisce Stelvio): «Collega» dà un codice di 8 caratteri che vale 10 minuti e una volta.
2. Nell'altra app chi la gestisce tocca la sua foto, «App collegate», scrive il codice, sceglie i permessi («Può vedere» già accesi, «Può fare» spenti) e conferma con PIN o password.
3. L'app porta il codice a Stelvio e riceve solo l'impronta della chiave. La chiave resta sul server di Stelvio: mai in una copia, in una pagina o in una risposta.
4. Si toglie da tutte e due le parti. Se chi l'ha dato non gestisce più l'app, cade da solo. Tutto quello che Stelvio fa resta nel diario dell'app.
5. A un'intelligenza artificiale esterna vanno solo totali senza nomi, e solo se la persona ha già permesso le AI esterne in Stelvio.

## File
- `comune/legame.mjs` (server) e `comune/legame.js` (finestra): uguali in tutte le app, non si cambiano in una sola. Il contratto è scritto nei commenti in cima ai file.
- `stelvio.patch`: da applicare su questo ramo (`git apply passaggio/collegamenti/stelvio.patch`). Contiene `legami.ts`, `public/legami.js` e gli agganci in `server.ts`, `index.html`, `centrale.ts`, `sw.js`.
- `zampa.patch`: da applicare su `claude/bold-edison-21n6ps` (partenza 8740f16). Contiene `collegata.ts` (i permessi di Dama Zampa) e gli agganci.

## Sigle delle app (le stesse in `legame({ app })` e in Stelvio)
`zampa`, `ore` (= Dama Work), `home`, `alfanauti`, `seatrade`, `desilog` (= DamaLog), `gruppo`, `shield`. Un'app nuova diventa collegabile da sola appena risponde a `GET /api/legame/pronta`; se non è nell'elenco `DAMA` di `centrale.ts` va aggiunta lì.

## Per agganciare un'app
- Un file `collegata.ts` o `.mjs` che chiama `legame({ app, nome, db, segreto, capo, chi, verifica, permessi })`: l'esempio è quello di Dama Zampa.
- Strada `/api/legame` e `/api/legame/…` che passa a `rispondi(via, metodo, corpo, chi, gettone)`; gli errori hanno `.stato` e vanno detti con la chiave dell'app (`error` in Zampa, `errore` in Work, Home e Alfanauti).
- Scudo: `persona: … || LEG.persona(g)` e `legame\/(collega|permessi)` tra le vie pesanti. Profilo eliminato: `LEG.dimentica(uid)`.
- Pagina: `legame.js` dopo `colori.js` e prima dello script della pagina; `Legame.prepara(…)`, `Legame.entrato(si)` quando si sa chi è entrato o esce, `...Legame.righe()` nelle righe della finestra Profilo; aggiungerlo all'elenco del service worker.
- Una frase nella pagina Privacy (`gruppo-testi.mjs`).

## A che punto è
- Fatto e provato insieme (60 controlli su 60): Stelvio + Dama Zampa. Codice giusto, sbagliato, scaduto, usato due volte; PIN sbagliato e blocco dopo sei errori; chi non gestisce; permessi aggiunti e tolti; scollegare dalle due parti; frasi in chat; gli altri utenti di Stelvio non vedono niente; nessuna chiave nelle risposte.
- Da fare: prova delle due finestre sul telefono (440 px); Dama Work, Dama Home e Alfanauti; testo Privacy di Stelvio, voce nelle Novità 1.0, STATO.md; pubblicare e controllare online.
- Permessi previsti. Work: turni, aste, conferme (vede), segnare un turno (fa). Home: casa, liste (vede), comandi di luci, prese, scene e modalità, segnare la spesa (fa); mai serrature, cancelli e telecamere. Alfanauti: tappe, segreteria (vede), niente da fare. Per la chat di Stelvio, Home deve usare l'azione `spesa { cosa }` e, nelle righe, il tipo di oggetto nella seconda riga («Luce · Salotto»).
