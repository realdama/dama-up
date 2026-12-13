# Dama Grooming: stato del lavoro

App gestionale per la toelettatura Dama Grooming (cani e gatti). Un solo file: `index.html`, più il logo `logo.webp`.

## Dove gira
- **claude.ai** (dati online condivisi + assistente AI): https://claude.ai/artifact/4R4DZZeg9dM1nJqfNYZfhT
  (artifact slug `1ba73fad-ca6c-43bf-bf6b-67ee572c0512`, capability db + sample + ui).
- **Railway** (pubblico, dati salvati nel browser di ogni dispositivo, niente assistente AI):
  https://app-production-4073aa21.up.railway.app
  progetto `dama-grooming`, servizio `app`, root `/app-dama-grooming`, branch `claude/bold-edison-21n6ps`.
  Si aggiorna da solo a ogni push che tocca `app-dama-grooming/`.

## Cosa c'è
- Oggi (riepilogo, prossimo cliente, da saldare, ordini), Agenda (giorno/settimana, slot 30/60 min, 10-20,
  colori per taglia, mini calendario mese), Cassa (listino rapido, extra, a tempo 40-60 €/h, acconti),
  Archivio animali (schede a carte, filtri, foto, proprietario, pagamenti), Listino e preventivo,
  Schede di toelettatura (razza, taglia, pelo, tipo di mantello, pack, prezzo), Addestramento,
  Ordini da fare, Assistente AI, Impostazioni (listino modificabile, prezzi gatti, backup).
- Stile: cartoon pop, nero + neon viola + oro, avatar cartoon per animale.

## Idee per dopo
- WhatsApp Business API per promemoria automatici.
- Prezzi gatti da inserire (il listino ricevuto ha solo i cani).
- Sincronizzazione dati anche per la versione Railway (servirebbe un database sul server).

## Come provare in locale
`node` + Playwright: aprire `file:///…/app-dama-grooming/index.html`, pulsante "carica dati di esempio".
