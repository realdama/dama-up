// tavola.mjs <uscita.png> <colonne> <larghezza> file… : più schermate in un'immagine sola
import { foglio, chiudiTutto } from "./comune.mjs"; const [o, c, l, ...f] = process.argv.slice(2); await foglio(o, f, { col: +c, larg: +l }); await chiudiTutto(); process.exit(0);
