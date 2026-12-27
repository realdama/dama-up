// Le pagine di Dama Store, scritte dal server: l'elenco (la scacchiera) e una pagina per ogni app.
import { qrcode } from './qr.mjs';

export const e = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const T = {
  condividi: '<path d="M12 15V3.500M8 7.500l4-4 4 4"/><path d="M8 10.500H5.500v10h13v-10H16"/>',
  punti: '<path d="M5.500 12h.01M12 12h.01M18.500 12h.01" stroke-width="3.600"/>', puntiv: '<path d="M12 5.500v.01M12 12v.01M12 18.500v.01" stroke-width="3.600"/>',
  piu: '<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 8.500v7M8.500 12h7"/>', fatto: '<path d="m5 12.500 4.500 4.500L19 7"/>', giu: '<path d="M12 4v11M7.500 11l4.500 4.500 4.500-4.500"/><path d="M5 20h14"/>',
  telefono: '<rect x="7" y="2.500" width="10" height="19" rx="2.600"/><path d="M11 18.500h2"/>', computer: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8.500 20h7M12 16v4"/>',
  manda: '<path d="M20.500 3.500 10 14M20.500 3.500 14 20.500l-4-6.500-6.500-4z"/>', copia: '<rect x="8.500" y="8.500" width="11.500" height="11.500" rx="2.500"/><path d="M5 15.500H4v-11.500h11.500V5"/>', indietro: '<path d="m15 5-7 7 7 7"/>',
  chiave: '<circle cx="8" cy="15.500" r="4"/><path d="m11 12.500 8.500-8.500M16 7.500l3 3"/>', scudo: '<path d="M12 3 19.500 5.800v6c0 4.800-3.200 7.600-7.500 9.200-4.300-1.600-7.500-4.400-7.500-9.200v-6z"/><path d="m8.800 12 2.300 2.300 4.200-4.500"/>', finestra: '<path d="M13.500 4.500h6v6M19.500 4.500l-9 9"/><path d="M17.500 14v5.500h-13v-13H10"/>',
};
export const icona = (n) => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${T[n]}</svg>`;

/** Il codice QR come disegno: moduli neri su bianco, con il margine che serve per leggerlo. */
export function codiceQR(testo) {
  const q = qrcode(0, 'M'); q.addData(testo); q.make();
  const n = q.getModuleCount(); let d = '';
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) { let l = 1; while (c + l < n && q.isDark(r, c + l)) l++; d += `M${c + 4} ${r + 4}h${l}v1h-${l}z`; c += l - 1; }
  return `<svg class="qr" viewBox="0 0 ${n + 8} ${n + 8}" role="img" aria-label="Codice da inquadrare con il telefono" shape-rendering="crispEdges"><path d="M0 0h${n + 8}v${n + 8}H0z" class="qr-b"/><path d="${d}" class="qr-n"/></svg>`;
}

/** Che cosa si ha in mano, dal nome che il browser dichiara. L'iPad si presenta come un Mac: lo corregge store.js. */
export const dispositivo = (ua = '') => /iPhone|iPod|iPad/.test(ua) ? 'iphone' : /Android/.test(ua) ? 'android' : 'computer';

const MODI = {
  iphone: { nome: 'iPhone e iPad', ic: 'telefono', passi: (a) => [
    ['finestra', a ? `Tocca <b>Apri e installa</b>: si apre ${e(a.nome)} in Safari.` : 'Scegli un’app e tocca <b>Apri e installa</b>: si apre in Safari.'],
    ['punti', 'Tocca <b>•••</b> in basso a destra, poi <b>Condividi</b>. Con iOS 18 o più vecchio c’è subito il tasto Condividi.'],
    ['piu', 'Scorri e scegli <b>Aggiungi alla schermata Home</b>.'],
    ['fatto', 'Lascia acceso <b>Apri come app web</b> e tocca <b>Aggiungi</b>.']] },
  android: { nome: 'Android', ic: 'telefono', passi: (a) => [
    ['finestra', a ? `Tocca <b>Installa</b>: si apre ${e(a.nome)} in Chrome.` : 'Scegli un’app e tocca <b>Installa</b>: si apre in Chrome.'],
    ['giu', 'Quando il telefono chiede se vuoi installarla, tocca <b>Installa</b>.'],
    ['puntiv', 'Non lo chiede? Tocca <b>⋮</b> in alto a destra, poi <b>Installa app</b> o <b>Aggiungi a schermata Home</b>.']] },
  computer: { nome: 'Computer', ic: 'computer', passi: (a) => [
    ['finestra', a ? `Con Chrome o Edge premi <b>Installa sul computer</b>.` : 'Con Chrome o Edge scegli un’app e premi <b>Installa sul computer</b>.'],
    ['giu', 'Conferma con <b>Installa</b>: l’app ha la sua icona e la sua finestra.'],
    ['puntiv', 'Con Safari sul Mac: menu <b>File</b>, poi <b>Aggiungi al Dock</b>.']] },
};
const passi = (k, a) => `<ol class="passi">${MODI[k].passi(a).map(([i, t]) => `<li><span class="tondo">${icona(i)}</span><p>${t}</p></li>`).join('')}</ol>`;

const testa = (v, dentro, colore = '#04123f') => `<!DOCTYPE html>
<html lang="it" data-dispositivo="${v.disp}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover">
<title>${e(v.titolo)}</title>
<meta name="description" content="${e(v.descrizione)}">
<meta name="robots" content="noindex">
<meta name="theme-color" content="${colore}">
<meta name="format-detection" content="telephone=no">
<link rel="canonical" href="${e(v.url)}">
<meta property="og:type" content="website"><meta property="og:site_name" content="Dama Store"><meta property="og:locale" content="it_IT">
<meta property="og:title" content="${e(v.titolo)}"><meta property="og:description" content="${e(v.descrizione)}">
<meta property="og:url" content="${e(v.url)}"><meta property="og:image" content="${e(v.anteprima)}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="${e(v.titolo)}">
<meta name="twitter:card" content="summary_large_image">
<link rel="manifest" href="/manifest.webmanifest">
<link rel="icon" href="${v.f('/img/icona-64.png')}" sizes="64x64" type="image/png"><link rel="apple-touch-icon" href="${v.f('/img/icona-180.png')}">
<link rel="preload" href="${v.f('/font/bangers.woff2')}" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${v.f('/stile.css')}"><link rel="stylesheet" href="${v.f('/colori.css')}">
<script src="${v.f('/store.js')}" defer></script>
</head>
<body>
<a class="salta" href="#inizio">Vai al contenuto</a>
<header class="testa"><div class="largo"><a class="marchio" href="/" aria-label="Dama Group, tutte le app"><img src="${v.f('/img/marchio.webp')}" alt="" width="760" height="170"></a>${dentro}</div></header>
<main id="inizio" tabindex="-1">
`;

const DOMANDE = [
  ['È sicuro installarle così?', 'Sì. Non scarichi file e non cambi le impostazioni del telefono: il browser mette l’app tra le altre partendo dal suo indirizzo ufficiale, scritto nella pagina di ogni app.'],
  ['Si aggiornano da sole?', 'Sì. Quando la apri hai già l’ultima versione, senza riscaricare niente.'],
  ['Arrivano le notifiche?', 'Sì, dopo che l’hai installata e hai toccato «Consenti». Su iPhone serve iOS 16.4 o più nuovo.'],
  ['Vedo ancora l’icona vecchia', 'Su iPhone l’icona resta quella del giorno in cui l’hai messa. Togli l’app dalla schermata Home e rimettila: il tuo profilo resta dov’è.'],
  ['Come si toglie?', 'Come tutte le altre: tieni premuta l’icona e scegli di rimuoverla o disinstallarla.'],
];
const domande = () => `<section class="domande largo"><h2>Domande</h2><div>${DOMANDE.map(([d, r]) => `<details><summary>${e(d)}</summary><p>${e(r)}</p></details>`).join('')}</div></section>`;

const piede = (v, chi) => `</main>
<footer class="piede"><div class="largo"><div><img src="${v.f('/img/scudo.svg')}" alt="" width="60" height="67"><p>Le app sono di proprietà di <b>Dama Group</b>.<br>Un’app non si apre? Scrivi a chi ti ha mandato il link.</p></div>
${chi ? `<button class="b chiaro" type="button" data-manda="${e(chi)}" data-url="${e(v.url)}">${icona('manda')}<span>Manda questa pagina</span></button>` : ''}</div></footer>
<p class="detto" role="status" aria-live="polite" hidden></p>
</body>
</html>`;

const modi = (v, lista, a) => `<div class="modi">${lista.map((k) => `<details class="modo" data-modo="${k}"${v.disp === 'computer' || k === v.disp ? ' open' : ''}><summary>${icona(MODI[k].ic)}<span>${MODI[k].nome}</span></summary>${passi(k, a)}</details>`).join('')}</div>`;
const primaIlMio = (v) => Object.keys(MODI).sort((x, y) => (y === v.disp) - (x === v.disp));

/** L'elenco: la scacchiera del marchio, ogni casella è un'app. */
export function elenco(v, app) {
  return testa({ ...v, titolo: 'Dama Store: le app di Dama Group', descrizione: 'Scegli l’app e mettila sul telefono o sul computer, senza App Store.' }, `<a class="voce" href="#come">Come si installa</a>`) + `
<section class="apertura"><div class="largo">
<div class="cima"><h1>Le app Dama sul tuo telefono</h1>
<p>Tocca quella che ti serve e installala da qui, senza App Store.</p>
<img src="${v.f('/img/mr-dama.webp')}" alt="Mr Dama" width="563" height="620"></div>
<ul class="scacchiera">${app.map((a) => `<li><a href="/${a.slug}"><img src="${v.icona(a.slug, 192)}" alt="" width="96" height="96"><b>${e(a.nome)}</b><span>${e(a.breve)}</span></a></li>`).join('')}${app.length % 2 ? `<li class="aiuto"><a href="#come"><img src="${v.f('/img/scudo.svg')}" alt="" width="82" height="91"><b>Come si fa?</b><span>iPhone, Android e computer</span></a></li>` : ''}</ul>
</div></section>
<section class="come largo" id="come"><h2>Come si installa</h2>
${modi(v, primaIlMio(v))}</section>
${domande()}
` + piede(v, 'Le app di Dama Group si installano da qui:');
}

/** La pagina di un'app: cosa fa, il pulsante giusto per il telefono che si ha in mano, i passi e tre schermate vere. */
export function scheda(v, a, app) {
  const vai = `${a.indirizzo}/?installa`, tasto = { iphone: ['finestra', 'Apri e installa'], android: ['giu', 'Installa'], computer: ['giu', 'Installa sul computer'] };
  return testa({ ...v, titolo: `Installa ${a.nome}`, descrizione: a.frase }, `<a class="voce" href="/">${icona('indietro')}<span>Tutte le app</span></a>`) + `
<div class="a-${a.slug}">
<section class="copertina"><div class="largo">
<div class="chi-e"><img class="icona" src="${v.icona(a.slug, 512)}" alt="" width="132" height="132"><div><h1>${e(a.nome)}</h1><p>${e(a.frase)}</p></div></div>
<div class="metti">
<div class="dentro" data-dentro hidden><p></p><a class="b primo" href="${e(a.indirizzo)}">${icona('finestra')}<span></span></a></div>
<div class="tasti">${Object.entries(tasto).map(([k, [i, t]]) => `<a class="b primo" data-per="${k}" href="${e(vai)}"${k === 'iphone' ? '' : ` data-manifest="${e(a.indirizzo + a.manifest)}" data-id="${e(a.indirizzo)}/"`}>${icona(i)}<span>${t}</span></a>`).join('')}
<button class="b chiaro" type="button" data-manda="${e(`Ecco ${a.nome}. Si installa da qui:`)}" data-url="${e(v.url)}">${icona('manda')}<span>Manda il link</span></button></div>
${v.disp === 'computer' ? `<div class="inquadra" data-per="computer">${codiceQR(v.url)}<p>Per averla sul telefono, inquadra il codice con la fotocamera.</p></div>` : passi(v.disp, a)}
</div>
<ul class="schermi" tabindex="0" aria-label="Schermate di ${e(a.nome)}">${a.schermate.map((t, i) => `<li><img src="${v.f(`/img/schermate/${a.slug}-${i + 1}.webp`)}" alt="" width="600" height="1298"${i ? ' loading="lazy"' : ''}><span>${e(t)}</span></li>`).join('')}</ul>
</div></section>
<section class="fatti largo"><div><h2>Cosa ci fai</h2><ul>${a.cosa.map((c) => `<li>${icona('fatto')}<span>${e(c)}</span></li>`).join('')}</ul></div>
<div class="entra"><h2>Chi può entrare</h2><p>${icona('chiave')}<span>${e(a.chi)}</span></p><p>${icona('scudo')}<span>Indirizzo ufficiale: <b>${e(a.indirizzo.replace('https://', ''))}</b></span></p></div></section>
<section class="come largo" id="come"><h2>${v.disp === 'computer' ? 'Come si installa' : 'Con un altro dispositivo'}</h2>${modi(v, Object.keys(MODI).filter((k) => v.disp === 'computer' || k !== v.disp), a)}</section>
${domande()}
<section class="altre largo"><h2>Le altre app</h2><ul>${app.filter((x) => x !== a).map((x) => `<li><a href="/${x.slug}"><img src="${v.icona(x.slug, 192)}" alt="" width="72" height="72" loading="lazy"><b>${e(x.nome)}</b></a></li>`).join('')}</ul></section>
</div>
` + piede(v);
}

export const manca = (v) => testa({ ...v, titolo: 'Pagina non trovata', descrizione: 'Questa pagina non c’è.' }, '') + `
<section class="apertura"><div class="largo"><h1>Questa pagina non c’è</h1><p>Il link è incompleto oppure l’app ha cambiato nome.</p><a class="b primo" href="/">Tutte le app</a></div></section>
` + piede(v, 'Le app di Dama Group si installano da qui:');

/** I colori delle app, da le-app.json: così non servono stili scritti dentro la pagina. */
export const colori = (app) => app.map((a) => `.a-${a.slug} { --app: ${a.colori[0]}; --app2: ${a.colori[1]}; --su-app: ${a.colori[2]}; }`).join('\n');
