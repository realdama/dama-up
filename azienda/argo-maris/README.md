# Argo Maris — app aste, prezzi, fornitori e clienti

App a pagina unica (`index.html` + `logo.webp`), pubblicata come artifact privato su claude.ai:
https://claude.ai/artifact/X864DCzhmt74vT6Z3TQMFP (slug `f3ef7b4e-2b8b-42e0-9ec0-3b3eeed4470a`).

- Pagine: Home, Aste (4 porti + settimana + chiusure), Prezzo medio (pesce, kg, €/kg → media ponderata),
  Prezzi (asta / fornitori / vendita + ricarico), Fornitori (prezzi giornalieri), Clienti (ordini),
  Incassi, Ricarico (calcolatrice), Note (con dettatura dove disponibile), Backup.
- Dati: capability `db` dell'artifact (sincronizzati tra telefono e computer). Aperta fuori da claude.ai
  usa `localStorage`. Nessun dato di esempio: l'app parte vuota e l'utente crea le sue schede
  (card "+ Nuova scheda …" in Fornitori, Clienti, ordini del cliente e Prezzi; "Scrivi la prima nota" in Note).
- Collezioni: `forn`, `listini` (`<fornitore>_<data>`), `clienti`, `ordini`, `note`, `acquisti` (`<porto>_<data>`),
  `vendita` (`v-<prodotto>`), `config` (`orari`, `chiusure`).
- Orari aste (indicativi, modificabili dall'app): lun–ven pomeriggio; Fiumicino dalle 15:00, gli altri dalle 16:00.
  Festivi nazionali segnati "da verificare".
- `logo-originale.png`: logo caricato dall'utente; `logo.webp` è la versione ritagliata con sfondo trasparente.
- Prova locale: `python3 -m http.server` in questa cartella, poi `http://localhost:8000/index.html`.
