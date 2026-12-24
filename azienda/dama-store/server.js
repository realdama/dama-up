// Dama Store: la pagina da cui si installano le app di Dama Group, senza App Store.
// Nessuna dipendenza, nessun archivio, nessun dato delle persone, nessun contatore. Le app stanno in le-app.json.
import http from 'node:http';
import { readFileSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { brotliCompressSync, gzipSync, constants } from 'node:zlib';
import path from 'node:path';
import { elenco, scheda, manca, colori, dispositivo } from './pagine.mjs';

const QUI = import.meta.dirname, PORTA = +(process.env.PORT || 8080);
const APP = JSON.parse(readFileSync(path.join(QUI, 'le-app.json'), 'utf8')), PER = new Map(APP.map((a) => ['/' + a.slug, a]));
const TIPI = { '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8', '.webmanifest': 'application/manifest+json; charset=utf-8', '.html': 'text/html; charset=utf-8' };
const impronta = (b) => createHash('sha256').update(b).digest('hex').slice(0, 12);

// ---- i file, letti una volta sola ----
const FILE = new Map();
const f = (url) => { const x = FILE.get(url); if (!x) throw new Error('manca il file ' + url); return `${url}?v=${x.v}`; };
const metti = (url, corpo, est = path.extname(url)) => FILE.set(url, { corpo, tipo: TIPI[est] || 'application/octet-stream', v: impronta(corpo), ...(/css|js|svg|webmanifest|txt/.test(est) ? stretto(corpo) : {}) });
const stretto = (corpo) => ({ br: brotliCompressSync(corpo, { params: { [constants.BROTLI_PARAM_QUALITY]: 9 } }), gz: gzipSync(corpo) });
for (const f of readdirSync(path.join(QUI, 'public'), { recursive: true, withFileTypes: true })) if (f.isFile()) { const p = path.join(f.parentPath, f.name); metti('/' + path.relative(path.join(QUI, 'public'), p).split(path.sep).join('/'), readFileSync(p)); }
for (const [u, x] of FILE) if (u.endsWith('.css')) metti(u, Buffer.from(x.corpo.toString().replace(/url\((\/[^)?]+)\)/g, (_, z) => `url(${f(z)})`))); // un indirizzo solo per ogni carattere: quello con la versione
metti('/colori.css', Buffer.from(colori(APP)));
metti('/robots.txt', Buffer.from('User-agent: *\nDisallow: /\n'));
metti('/manifest.webmanifest', Buffer.from(JSON.stringify({ id: '/', name: 'Dama Store', short_name: 'Dama Store', description: 'Le app di Dama Group, da installare sul telefono e sul computer.', lang: 'it', start_url: '/', scope: '/', display: 'browser', background_color: '#0b2d96', theme_color: '#04123f', icons: [192, 512].map((n) => ({ src: f(`/img/icona-${n}.png`), sizes: `${n}x${n}`, type: 'image/png' })) })));

// ---- le icone vere delle app: si rileggono da sole, così se un logo cambia qui cambia anche senza pubblicare ----
const VIVE = new Map();
async function leggi(a) {
  const base = a.indirizzo + a.manifest, r = await fetch(base, { signal: AbortSignal.timeout(12000), redirect: 'error' }); if (!r.ok) throw new Error('manifest ' + r.status);
  const m = await r.json(), nuove = {};
  for (const n of [192, 512]) {
    const i = (m.icons || []).find((x) => x.sizes === `${n}x${n}` && !/maskable|monochrome/.test(x.purpose || '')); if (!i) continue;
    const u = new URL(i.src, base); if (u.origin !== a.indirizzo) continue;
    const y = await fetch(u, { signal: AbortSignal.timeout(12000), redirect: 'error' }), tipo = (y.headers.get('content-type') || '').split(';')[0]; if (!y.ok || !['image/png', 'image/webp', 'image/jpeg'].includes(tipo)) continue;
    const corpo = Buffer.from(await y.arrayBuffer()); if (corpo.length && corpo.length < 2e6) nuove[n] = { corpo, tipo, v: impronta(corpo) };
  }
  VIVE.set(a.slug, { ...VIVE.get(a.slug), ...nuove });
}
const rileggi = () => Promise.all(APP.map((a) => leggi(a).catch((x) => console.log(new Date().toISOString(), 'icone di', a.slug, 'non lette:', x.message))));
if (process.env.ICONE_VIVE !== 'no') { rileggi(); setInterval(rileggi, 3 * 36e5).unref(); }
const icona = (slug, n) => VIVE.get(slug)?.[n] ? `/icona/${slug}-${n}?v=${VIVE.get(slug)[n].v}` : f(`/img/icone/${slug}-${n}.webp`);

// ---- risposte ----
const CSP = "default-src 'none'; style-src 'self'; script-src 'self'; img-src 'self' data:; font-src 'self'; manifest-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'";
const TESTE = { 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'strict-origin-when-cross-origin', 'X-Robots-Tag': 'noindex, nofollow', 'Strict-Transport-Security': 'max-age=31536000', 'Cross-Origin-Opener-Policy': 'same-origin-allow-popups' };
const ORIGINE = process.env.INDIRIZZO || (process.env.RAILWAY_PUBLIC_DOMAIN ? 'https://' + process.env.RAILWAY_PUBLIC_DOMAIN : '');
const origine = (q) => { const o = String(q.headers.host || '').toLowerCase(); return /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(o) ? 'http://' + o : ORIGINE || (/^[a-z0-9.-]{3,120}$/.test(o) ? 'https://' + o : ''); };
function manda(q, s, stato, teste, x) {
  const vuole = String(q.headers['accept-encoding'] || ''), etag = `"${x.v}"`; let corpo = x.corpo;
  s.setHeader('Vary', teste.Vary || 'Accept-Encoding');
  for (const [k, v] of Object.entries({ ...TESTE, ...teste, ETag: etag, 'Content-Type': x.tipo })) s.setHeader(k, v);
  if (stato === 200 && q.headers['if-none-match'] === etag) { s.writeHead(304); return s.end(); }
  if (x.br && /\bbr\b/.test(vuole)) { corpo = x.br; s.setHeader('Content-Encoding', 'br'); } else if (x.gz && /\bgzip\b/.test(vuole)) { corpo = x.gz; s.setHeader('Content-Encoding', 'gzip'); }
  s.writeHead(stato, { 'Content-Length': corpo.length }); s.end(q.method === 'HEAD' ? undefined : corpo);
}
const pagina = (q, s, stato, html) => { const corpo = Buffer.from(html); manda(q, s, stato, { 'Content-Security-Policy': CSP, 'Cache-Control': 'no-cache', Vary: 'Accept-Encoding, User-Agent' }, { corpo, tipo: TIPI['.html'], v: impronta(corpo), gz: gzipSync(corpo) }); };

http.createServer((q, s) => {
  try {
    if (q.method !== 'GET' && q.method !== 'HEAD') { s.writeHead(405, { Allow: 'GET, HEAD' }); return s.end(); }
    const [grezzo] = String(q.url).split('?'); let url = grezzo.length > 1 ? grezzo.replace(/\/+$/, '') || '/' : grezzo;
    if (url === '/health') { s.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }); return s.end(JSON.stringify({ ok: true, app: APP.length, icone: VIVE.size })); }
    const viva = /^\/icona\/([a-z-]{1,40})-(192|512)$/.exec(url), y = viva && VIVE.get(viva[1])?.[viva[2]];
    if (y) return manda(q, s, 200, { 'Cache-Control': 'public, max-age=31536000, immutable' }, y);
    const x = FILE.get(url); if (x) return manda(q, s, 200, { 'Cache-Control': /[?&]v=/.test(q.url) ? 'public, max-age=31536000, immutable' : 'public, max-age=3600' }, x);
    const o = origine(q), a = PER.get(url.toLowerCase()), v = { f, icona, disp: dispositivo(q.headers['user-agent']), url: o + (a ? '/' + a.slug : '/'), anteprima: o + f(`/img/anteprime/${a ? a.slug : 'store'}.jpg`) };
    if (url === '/') return pagina(q, s, 200, elenco(v, APP));
    if (a) return pagina(q, s, 200, scheda(v, a, APP));
    pagina(q, s, 404, manca(v));
  } catch (x) { console.error(new Date().toISOString(), 'errore:', x.message); if (!s.headersSent) s.writeHead(500); s.end(); }
}).listen(PORTA, () => console.log(new Date().toISOString(), 'Dama Store sulla porta', PORTA, 'con', APP.length, 'app'));
process.on('SIGTERM', () => process.exit(0));
