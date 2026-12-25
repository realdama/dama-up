/* Copia il motore, il palazzo, la squadra, le immagini e le prove dentro un'app: node porta.mjs <zampa|seatrade|damalog|gruppo> <cartella dell'app> */
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'; import { join } from 'node:path';
const [chi, app] = process.argv.slice(2), qui = import.meta.dirname; if (!chi || !app || !existsSync(join(qui, chi)) || !existsSync(app)) { console.error('Uso: node porta.mjs <zampa|seatrade|damalog|gruppo> <cartella dell’app>'); process.exit(1); }
const giu = join(app, 'public'), js = chi === 'zampa' ? giu : join(giu, 'js'), figure = join(giu, 'agenti'); for (const d of [figure, join(app, 'prove')]) mkdirSync(d, { recursive: true });
copyFileSync(join(qui, 'comune/agenti.mjs'), join(app, 'agenti.mjs')); copyFileSync(join(qui, chi, 'agenti-squadra.mjs'), join(app, 'agenti-squadra.mjs')); copyFileSync(join(qui, 'comune/agenti.js'), join(js, 'agenti.js'));
const su = (t) => t.replaceAll("'./agenti", "'../agenti").replace(/new URL\('\.\.\/\.\.\/app-[a-z-]+\/?', import\.meta\.url\)/g, "new URL('..', import.meta.url)");
writeFileSync(join(app, 'prove/agenti-squadra.mjs'), su(readFileSync(join(qui, chi, 'prova.mjs'), 'utf8'))); writeFileSync(join(app, 'prove/agenti.mjs'), su(readFileSync(join(qui, 'comune/prova.mjs'), 'utf8')));
let n = 0; if (existsSync(join(qui, 'immagini'))) for (const f of readdirSync(join(qui, 'immagini'))) if (f.endsWith('.webp')) { copyFileSync(join(qui, 'immagini', f), join(figure, f)); n++; }
console.log(`${chi}: motore, palazzo, squadra, prove e ${n} immagini in ${app}`);
