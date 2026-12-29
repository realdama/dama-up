/* Dama Sea Trade: enciclopedia dei pesci. Elenco, scheda di ogni specie, controllo qualità, come si vende davvero, feste per cucina, curiosità, tre domande, guida.
   I testi stanno in schede.js (scritto da enciclopedia/genera.py) e si caricano la prima volta che servono; funzionano anche senza rete. */
import { confronto, attivaConfronto } from './confronto.js';
import { indicePesci, notaCalibro, allevabile, zonaGuida } from './ricerca-pesci.js';
import * as A from './aste.js'; import * as C from './calcoli.js'; import { PESCI, SEZ, NON_SA } from './catalogo.js';
import { $, h, ic, avviso } from './ui.js';
import { azioni, viste, vede, T, eur, quandoG, riga, sotto, indietro, bott, vuoto, ridisegna, messaggio, Gr, plur, linguette, alCentro } from './comune.js';

/* ---------- testi: si caricano una volta sola ---------- */
export let S = null; let arriva = null;
export const testi = () => S ? Promise.resolve(S) : arriva ||= import('./schede.js').then(m => S = m).catch(e => { arriva = null; throw e; });
const attesa = () => { testi().then(ridisegna, () => avviso('L’enciclopedia non si è caricata: serve la rete la prima volta.', { male: true })); return `<div class="vuoto tutta">${ic('pesce')}<b>Apro l’enciclopedia…</b></div>`; };
const conTesti = f => a => S ? f(a) : attesa();
export const P = Object.fromEntries(PESCI.map(p => [p.k, p])), nomeS = Object.fromEntries(SEZ);
const K = { cerca: '', sez: '' }, MESI = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'], mese = () => +C.oggi().slice(5, 7);
const primo = '#pesci', aPesci = () => indietro('Pesci', primo);

/* ---------- nomi: "Vongole", "vongola" e "Ostriche", "ostrica" sono la stessa cosa ---------- */
const rad = s => A.chiave(s).split(' ').map(w => w.replace(/h?[aeiou]+$/, '')).join(' '), suoi = p => [p.nome, ...p.altri.split(',')].map(rad).filter(Boolean);
export const trovaPesce = nome => { const r = rad(nome); return r ? PESCI.find(p => suoi(p).includes(r)) || null : null; };
export const miei = p => vede('aste') || vede('vendite') ? A.pesci(T()).filter(x => trovaPesce(x.nome)?.k === p.k) : [];
/* taglia minima del Mediterraneo: si guarda il nome scientifico, così due pesci con lo stesso nome non si confondono */
const GENERI = { 'Epinephelus': 'Epinephelus spp.', 'Polyprion': 'Epinephelus spp.', 'Mullus': 'Mullus spp.', 'Scomber': 'Scomber spp.', 'Trachurus': 'Trachurus spp.', 'Ruditapes': 'Venerupis spp.', 'Venerupis': 'Venerupis spp.', 'Chamelea': 'Venus spp.', 'Venus': 'Venus spp.', 'Palinurus': 'Palinuridae' }, UGUALI = { 'Solea solea': 'Solea vulgaris', 'Pecten jacobaeus': 'Pecten jacobeus' };
export const minima = p => { const l = UGUALI[p.latino] || p.latino, g = GENERI[p.latino.split(' ')[0]]; return A.TAGLIE.find(t => t.latino === l) || (g && A.TAGLIE.find(t => t.latino === g)) || null; };

/* ---------- pezzi ---------- */
const credito = f => (f.chi ? 'Foto ' + f.chi + ', ' : 'Foto libera, ') + f.lic;
export const mini = (p, cl = '') => p?.foto ? `<img class="mini ${cl}" src="${p.foto}" alt="" loading="lazy" width="360" height="270">` : `<span class="mini senza ${cl}">${ic('pesce', 30)}</span>`;
const prezzoBreve = p => { const m = miei(p)[0]; if (m?.asta || m?.forn) return eur(m.asta || m.forn.prezzo) + ' al kg'; const s = S?.SCHEDE[p.k]; if (!s) return ''; if (s.preventivo) return 'Chiedi il listino'; if (s.p) { const [, a, b] = s.p[0]; return euro(a, b)+' · '+quandoM(s.p[0][4]); } return '€'.repeat(s.e || 0); };
const euro = (a, b) => a === b ? eur(Math.round(a * 100)) : eur(Math.round(a * 100)).replace(/\s?€/, '') + '–' + eur(Math.round(b * 100));
const carta = p => `<a href="#pesce/${p.k}">${p.foto ? `<img src="${p.foto}" alt="" loading="lazy" width="360" height="270">` : `<span class="senza">${ic('pesce', 54)}</span>`}<span><b>${h(p.nome)}</b><i>${h(p.latino)}</i>${prezzoBreve(p) ? `<em>${h(prezzoBreve(p))}</em>` : ''}</span></a>`;
const punti = (l, cl = '') => `<ul class="segni ${cl}">${l.map(x => `<li>${h(x)}</li>`).join('')}</ul>`;
const blocco = (tit, dentro, cl = '', salto = '') => dentro ? `<section class="sez tutta ${cl}"${salto ? ' data-salto="' + salto + '" tabindex="-1"' : ''}><h2>${h(tit)}</h2>${dentro}</section>` : '';
const dirittoA = (tit, txt, i, href, cl) => `<a class="tessera ${cl}" href="${href}">${ic(i, 30)}<b>${h(tit)}</b><span>${h(txt)}</span></a>`;
const adesso = () => S ? PESCI.filter(p => S.SCHEDE[p.k]?.s.length < 12 && S.SCHEDE[p.k].s.includes(mese())).sort((a, b) => !!b.foto - !!a.foto) : [];

/* ---------- elenco con ricerca ---------- */
let indice;
function trova(q) {
  if (!q) return { pesci: PESCI.filter(p => !K.sez || p.sez === K.sez), prodotti: [], dentro: [] };
  indice ||= indicePesci(PESCI, S);
  return indice(q);
}
const elenco = () => {
  const q = A.chiave(K.cerca), r = trova(q);
  if (!r.pesci.length && !r.prodotti.length && !r.dentro.length) return `<p class="nota">Nessuna corrispondenza. Prova con meno parole, con <a href="#pesci/domande">tre domande</a> o con <a href="#pesci/foto">una foto</a>.</p>`;
  return (r.prodotti.length ? `<div class="lista stacca">${r.prodotti.map(x => riga({ i: 'bilancia', t: x.nome, s: 'Taglie, provenienze, a che cosa stare attenti', href: '#pesci/mercato/' + x.k })).join('')}</div>` : '') + (r.pesci.length ? `<div class="pesci">${r.pesci.map(carta).join('')}</div>` : '') + (r.dentro.length ? `<h3 class="stacco">Nelle schede</h3><div class="pesci">${r.dentro.map(carta).join('')}</div>` : '');
};
const casa = () => {
  const st = adesso();
  return sotto('Pesci', PESCI.length + ' specie con foto, taglie, prezzi e provenienze.', `
  <a class="che tutta" href="#pesci/foto"><span class="che-f">${ic('foto', 44)}</span><span><b>Che pesce è?</b><span>Confronta la foto con le specie e verifica l’origine sull’etichetta.</span></span></a>
  <label class="campo tutta"><span class="sr">Cerca per specie, zona, taglia o piatto</span><input id="ps-cerca" type="search" placeholder="Specie, zona, taglia o piatto" autocomplete="off" value="${h(K.cerca)}"></label>
  <div id="ps-rapide" class="scelte a-capo tutta" role="group" aria-label="Ricerche rapide">
    ${['Palombi','Rosso Mazara','Rosso Mozambico','Viola Anzio','Carabineros Maxi','Orata allevata'].map(q => `<button type="button" class="ch" data-cerca="${h(q)}" aria-pressed="${K.cerca === q}">${h(q)}</button>`).join('')}
  </div>
  <div id="ps-prima" class="tutta sez"${K.cerca ? ' hidden' : ''}>
    <nav class="tessere" aria-label="Enciclopedia">${dirittoA('È buono o no?', 'Controllo visivo guidato', 'scudo', '#pesci/qualita', 'verde')}${dirittoA('Come si vende davvero', 'Prima, seconda, terza, origini', 'bilancia', '#pesci/mercato', 'arancio')}${dirittoA('Feste e cucine', 'Che cosa va sotto Natale', 'cal', '#pesci/feste', 'rosso')}${dirittoA('Curiosità', 'Lo sapevi?', 'lampo', '#pesci/curiosita', 'cielo')}${dirittoA('Tre domande', 'Lo trovi senza foto', 'lente', '#pesci/domande', 'rosa')}${dirittoA('Guida al banco', 'Etichetta, ghiaccio, crudo', 'nota', '#pesci/guida', 'sole')}</nav>
    ${st.length ? `<section class="sez"><h2>Di stagione a ${MESI[mese() - 1]}</h2><div class="striscia">${st.slice(0, 24).map(p => `<a href="#pesce/${p.k}">${mini(p)}<b>${h(p.nome)}</b></a>`).join('')}</div></section>` : ''}
    <div class="scelte" role="group" aria-label="Quali">${[['', 'Tutti'], ...SEZ].map(([k, n]) => `<button type="button" class="ch" aria-pressed="${K.sez === k}" data-fai="pesciS:${k}">${h(n)}</button>`).join('')}</div>
  </div>
  <div id="ps-l" class="tutta">${elenco()}</div>
  <p class="nota tutta">Foto da iNaturalist e Wikimedia Commons. Trovi autore e licenza in ogni scheda.</p>`);
};
azioni.pesciS = k => { K.sez = k; const y = scrollY; ridisegna(); scrollTo(0, y); };
azioni.pesce = k => { location.hash = '#pesce/' + k; };

/* ---------- la scheda ---------- */
const LIVELLI = ['', 'Costa poco', 'Prezzo medio', 'Caro', 'Molto caro'];
const quandoM = m => MESI[+m.slice(5) - 1] + ' ' + m.slice(0, 4), fonti = f => [...f].map(x => S.FONTI[x]?.replace(', ', ' ')).filter(Boolean).join(' e ');
function prezzi(p, s) {
  const m = miei(p)[0], mio = m?.asta || m?.forn ? `<div class="lista stacca">${riga({ i: 'soldi', t: m.asta ? 'La tua ultima asta: ' + eur(m.asta) : 'Il tuo fornitore: ' + eur(m.forn.prezzo), s: Gr(quandoG(m.asta ? m.astaG : m.forn.giorno)) + ', al kg', fai: 'itPesce:' + m.k })}</div>` : '';
  if (s.preventivo) return mio + '<p class="nota">Manca una quotazione documentata. Inserisci il costo del fornitore per stimare il prezzo al banco.</p>';
  if (s.p) return mio + `<div class="lista prezzi">${s.p.map(([c, a, b, f, q]) => `<div><span class="t"><b>${h(c ? Gr(c) : 'All’ingrosso')}</b><span>${h(fonti(f))}, ${quandoM(q)}</span></span><span class="d num">${euro(a, b)}<small>al kg</small></span></div>`).join('')}</div><p class="nota">Valori indicativi del mese riportato. Verifica la pezzatura e il listino di oggi prima di confermare l’ordine.</p>`;
  return mio + `<div class="quadro livello"><b aria-hidden="true">${'€'.repeat(s.e)}<i>${'€'.repeat(4 - s.e)}</i></b><span>${LIVELLI[s.e]}. Un prezzo pubblico recente non l’ho trovato: chiedi il listino di oggi.</span></div>`;
}
const tipoQ = p => p.sez === 'azzurro' || p.sez === 'tonni' ? 'azzurro' : p.sez === 'squali' ? 'squali' : p.gruppo === 'crostacei' ? 'crostacei' : p.sez === 'cefalopodi' ? 'molluschi' : p.gruppo === 'molluschi' || p.sez === 'altro' ? 'conchiglie' : 'pesce';
const buono = t => { const i = t.search(/Da scartare/); const [a, b] = i > 0 ? [t.slice(0, i), t.slice(i)] : [t, '']; return `<div class="esito si">${ic('ok', 26)}<p>${h(a.trim())}</p></div>${b ? `<div class="esito no">${ic('x', 26)}<p>${h(b.trim())}</p></div>` : ''}`; };
const piatti = k => S.FESTE.flatMap(f => f.piatti.filter(x => x[1].includes(k)).map(x => [f, x]));
viste.pesce = conTesti(k => {
  const p = P[k], s = S.SCHEDE[k]; if (!p || !s) return sotto('Pesce non trovato', '', vuoto('pesce', 'Questa scheda non c’è'), aPesci());
  const t = minima(p), pr = S.PRODOTTI.filter(x => x.sp.includes(k)), pi = piatti(k), foto = p.foti;
  return `<div class="tutta">${aPesci()}</div>
  <figure class="galleria tutta">${foto.length ? `<div class="scorri">${foto.map((f, i) => `<img src="${f.f}" alt="${h(p.nome)}${i ? ', altra foto' : ''}" width="${f.w}" height="${f.a}"${i ? ' loading="lazy"' : ''}>`).join('')}</div>${foto.length > 1 ? `<span class="pallini" aria-hidden="true">${foto.map((_, i) => `<i${i ? '' : ' class="si"'}></i>`).join('')}</span>` : ''}<figcaption id="gal-c">${didascalia(foto[0])}</figcaption>` : `<div class="scorri"><span class="senza">${ic('pesce', 90)}</span></div><figcaption>Una foto sicura di questa specie non l’ho trovata: guarda i segni qui sotto.</figcaption>`}</figure>
  <div class="testata tutta nomep"><div><h1>${h(p.nome)}</h1><p class="latino">${h(p.latino)}</p>${p.altri ? `<p>Si chiama anche ${h(p.altri[0].toLowerCase() + p.altri.slice(1))}.</p>` : ''}</div></div>
  ${allevabile(s) ? `<div class="metodo-lotto tutta">${ic('nota',24)}<div><strong>Questo prodotto può essere allevato</strong>Verifica il metodo di produzione in etichetta. Confronta pescato e allevato separatamente, a parità di taglia.</div></div>` : ''}
  <nav class="ancore-scheda tutta" aria-label="Vai alla sezione">
    ${[['banco','Prezzo al banco'],['taglia','Taglie'],['zona','Provenienza'],['cucina','Cucina']].map(([k,t])=>`<button type="button" data-fai="vaiScheda:${k}">${t}</button>`).join('')}
  </nav>
  ${NON_SA.includes(k) ? '<p class="nota tutta">Il riconoscimento automatico senza rete non copre ancora questa specie. Confronta foto, segni e nome scientifico.</p>':''}
  ${blocco('Come si riconosce', punti(s.r))}
  ${s.x?.length ? blocco('Non confonderlo con', `<div class="lista simili">${s.x.map(([q, d]) => `<a href="#pesce/${q}">${mini(P[q])}<span class="t"><b>${h(P[q].nome)}</b><span>${h(d)}</span></span>${ic('dx')}</a>`).join('')}</div>`) : ''}
  ${blocco('È buono?', buono(s.q) + `<div class="gr2"><a class="b" href="#pesci/qualita/${tipoQ(p)}">${ic('scudo')}Controllo</a><a class="b pieno" href="#pesci/foto">${ic('foto')}Foto</a></div>`)}
  ${blocco('Prezzi di riferimento', prezzi(p, s))}
  ${blocco('Dal fornitore al banco', confronto(p,s,miei(p)),'','banco')}
  ${blocco('Taglie', `<div class="cifre"><div class="uno"><span class="k">In commercio</span><span class="v lungo">${h(s.t)}</span></div><div><span class="k">Minima di legge</span><span class="v breve">${t ? h(t.taglia) : 'Da verificare'}</span><small>${t?.nota ? h(t.nota) + '. ' : ''}Pesca nel Mediterraneo</small></div><div><span class="k">Codice FAO</span><span class="v breve">${p.fao || 'Non c’è'}</span><small>Allergene: ${h(p.gruppo === 'altro' ? 'nessuno dei 14 di legge' : p.gruppo)}</small></div></div>`,'','taglia')}
  ${p.k === 'carabinero' ? `<p class="nota tutta">${h(notaCalibro)}</p>` : ''}
  ${pr.length ? blocco('Come si vende davvero', `<div class="lista">${pr.map(x => riga({ i: 'bilancia', t: x.nome, s: x.tg ? x.tg.slice(0, 2).map(y => y.join(' ')).join(', ') : 'Provenienze e trucchi', href: '#pesci/mercato/' + x.k })).join('')}</div>`) : ''}
  ${!s.s.length ? '' : blocco('Quando', `<div class="mesi12" role="img" aria-label="${s.s.length === 12 ? 'Tutto l’anno' : 'Mesi buoni: ' + s.s.map(m => MESI[m - 1]).join(', ')}">${MESI.map((m, i) => `<span class="${s.s.includes(i + 1) ? 'si' : ''}${i + 1 === mese() ? ' ora' : ''}">${m[0].toUpperCase() + m.slice(1, 3)}</span>`).join('')}</div><p class="nota">${s.s.length === 12 ? 'Si trova tutto l’anno.' : s.s.includes(mese()) ? 'Questo mese è quello giusto.' : 'Questo mese non è il suo momento migliore.'}</p>`)}
  ${blocco('Da dove arriva', `<div class="quadro"><p>${h(s.z)}</p><p class="nota">Verifica il lotto sulla confezione e sul DDT. Distingui sempre la zona di cattura o il paese di allevamento dal porto di sbarco.</p></div>`,'','zona')}
  ${blocco('In cucina', `<div class="quadro"><p>${h(s.c)}</p>${s.n ? `<p><b>Per le feste.</b> ${h(s.n)}</p>` : ''}</div>${pi.length ? `<div class="lista">${pi.slice(0, 6).map(([f, x]) => riga({ i: 'cal', t: x[0], s: 'Cucina ' + f.nome.toLowerCase(), href: '#pesci/feste/' + f.k })).join('')}</div>` : ''}`,'','cucina')}
  ${blocco('Lo sapevi?', `<div class="fumetto-c">${h(s.u)}</div>`)}
  <div class="gr2 tutta">${bott('etichettaDi:' + k, 'Etichetta', '', 'targa')}${bott('pesceManda:' + k, 'Condividi', '', 'manda')}${vede('aste') ? bott('pesceLotto:' + k, 'Lotto', 'pieno') : ''}${vede('vendite') ? bott('pesceOrdine:' + k, 'Ordine', 'pieno') : ''}</div>`;
});
azioni.vaiScheda = dove => {
  const sezione = [...document.querySelectorAll('#vista [data-salto]')].find(x => x.dataset.salto === dove);
  sezione?.focus({preventScroll:true});
  sezione?.scrollIntoView({block:'start'});
};
const didascalia = f => f.info ?
  `<a href="${h(f.info.fonte)}" target="_blank" rel="noopener noreferrer">${h(f.info.titolo)}</a> · ${h(f.chi)} · <a href="${h(f.info.licenza)}" target="_blank" rel="noopener noreferrer">${h(f.lic)}</a><span class="fonte-img">Wikimedia Commons · Foto ridimensionata in WebP${f.info.nota ? ' · '+h(f.info.nota) : ''}</span>` : `${f.oss ? `<a href="https://www.inaturalist.org/observations/${f.oss}" target="_blank" rel="noopener">${h(credito(f))}</a>` : h(credito(f))}, rimpicciolita`;
viste.pesce.dopo = (k, v, stessa) => {
  if (P[k] && S) attivaConfronto(v,S.SCHEDE[k],miei(P[k]),stessa);
  const s = $('.scorri', v), f = P[k]?.foti || []; if (!s || f.length < 2) return; let t; s.onscroll = () => { clearTimeout(t); t = setTimeout(() => { const i = Math.min(f.length - 1, Math.round(s.scrollLeft / s.clientWidth)); $('#gal-c', v).innerHTML = didascalia(f[i]); [...$('.pallini', v).children].forEach((x, j) => x.classList.toggle('si', j === i)); }, 80); }; };
azioni.pesceManda = async k => { await testi(); const p = P[k], s = S.SCHEDE[k]; messaggio(p.nome, [`*${p.nome}* (${p.latino})`, '', 'Come si riconosce:', ...s.r.map(x => '- ' + x), '', s.q, '', 'Taglie: ' + s.t, 'Arriva da: ' + s.z, 'In cucina: ' + s.c].join('\n')); };

/* ---------- controllo qualità: le domande del Regolamento (CE) 2406/96 ---------- */
const Q = { tipo: '', r: {} }, VOTI = [['Da scartare', 'no'], ['B', 'cosi'], ['A', 'buono'], ['Extra', 'extra']];
const voto = (d, r) => { const v = d.map((_, i) => r[i]).filter(x => x !== undefined); if (v.length < 2) return null; if (v.includes(0)) return 0; const m = v.reduce((a, x) => a + x, 0) / v.length; return Math.min(...v) === 1 && m < 2.2 ? 1 : m >= 2.6 ? 3 : m >= 1.6 ? 2 : 1; };
const DICE = ['Un segno da scartare basta: non comprarlo e non venderlo.', 'Si può ancora vendere, ma vale meno: va cotto subito.', 'Buono: vendilo presto e tienilo nel ghiaccio.', 'Il massimo: va bene anche per chi è esigente.'];
const esitoQ = q => { const v = voto(q.d, Q.r), n = Object.keys(Q.r).length; if (v === null) return `<p class="nota">Rispondi ad almeno due domande: guarda, tocca e annusa.</p>`; const [t, cl] = VOTI[v], male = q.d.filter((_, i) => Q.r[i] <= 1).map(x => x[0]); return `<div class="voto ${cl}"><span>Voto</span><b>${t}</b><p>${DICE[v]}${male.length ? ' Attenzione a: ' + h(male.join(', ')) + '.' : ''}</p><small>${n} domande su ${q.d.length}</small></div>`; };
const ICO = { pesce: 'orata', azzurro: 'alici', crostacei: 'scampo', molluschi: 'calamaro', conchiglie: 'cozze', tranci: 'pesce-spada', squali: 'palombo' };
const qualita = a => {
  const q = S.QUALITA.find(x => x.k === a); if (!q) return sotto('È buono o no?', 'Scegli che cosa hai davanti: poche domande, poi il voto.', `<div class="lista simili tutta">${S.QUALITA.map(x => `<a href="#pesci/qualita/${x.k}">${mini(P[ICO[x.k]])}<span class="t"><b>${h(x.nome)}</b><span>${h(x.es)}</span></span>${ic('dx')}</a>`).join('')}</div>
    <a class="che tutta" href="#pesci/foto"><span class="che-f">${ic('foto', 44)}</span><span><b>Meglio una foto?</b><span>Ti dico i difetti che si vedono e da dove può venire.</span></span></a>
    ${blocco('I gradi di legge', `<div class="quadro gradi"><p><b class="extra">Extra</b> appena pescato, senza un difetto.</p><p><b class="buono">A</b> fresco, con qualche segno leggero.</p><p><b class="cosi">B</b> si può vendere, ma perde qualità.</p><p><b class="no">Da scartare</b> non si vende.</p></div><p class="nota">Regolamento (CE) 2406/96. Il voto dell’app è un aiuto: decide chi ha il pesce in mano.</p>`)}`, aPesci());
  if (Q.tipo !== a) { Q.tipo = a; Q.r = {}; } const d = S.DIFETTI.filter(x => x[0] === 'tutti' || x[0].split(',').includes(a));
  return sotto(q.nome, q.es, `<div class="tutta sez" id="q-d">${q.d.map(([, dom, ...r], i) => `<fieldset class="quadro domanda"><legend>${h(dom)}</legend>${r.map((x, j) => x ? `<button type="button" class="risp g${3 - j}" aria-pressed="${Q.r[i] === 3 - j}" data-fai="qR:${i}/${3 - j}"><i aria-hidden="true"></i>${h(x)}</button>` : '').join('')}</fieldset>`).join('')}</div>
  <div class="tutta sez" id="q-e" aria-live="polite">${esitoQ(q)}</div><div class="gr2 tutta">${bott('qZero', 'Ricomincia', '', 'storia')}${bott('qManda', 'WhatsApp', 'pieno', 'gruppo')}</div>
  ${blocco('Difetti e che cosa fare', `<div class="lista difetti">${d.map(([, , n, vuol, fare, g]) => `<details><summary><i class="g${3 - g}" aria-hidden="true"></i><b>${h(n)}</b>${ic('giu', 20)}</summary><p>${h(vuol)}</p><p><b>Che fare.</b> ${h(fare)}</p></details>`).join('')}</div>`)}`, indietro('È buono o no?', '#pesci/qualita'));
};
azioni.qR = a => { const [i, v] = a.split('/').map(Number), q = S.QUALITA.find(x => x.k === Q.tipo), prima = Q.r[i]; if (prima === v) delete Q.r[i]; else Q.r[i] = v; const f = document.querySelectorAll('#q-d .domanda')[i]; f.querySelectorAll('.risp').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.fai === 'qR:' + i + '/' + Q.r[i]))); $('#q-e').innerHTML = esitoQ(q); if (prima === undefined) (f.nextElementSibling || $('#q-e')).scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth', block: 'center' }); };
azioni.qZero = () => { Q.r = {}; ridisegna(); scrollTo(0, 0); };
azioni.qManda = () => { const q = S.QUALITA.find(x => x.k === Q.tipo), v = voto(q.d, Q.r); if (v === null) return avviso('Rispondi ad almeno due domande.', { male: true }); messaggio('Controllo qualità', [`*Controllo qualità: ${q.nome}*`, 'Voto: ' + VOTI[v][0], '', ...q.d.map(([, dom, ...r], i) => Q.r[i] === undefined ? '' : `- ${dom} ${r[3 - Q.r[i]]}`).filter(Boolean)].join('\n')); };

/* ---------- come si vende davvero: taglie, provenienze, attenzioni ---------- */
const mercato = a => {
  const x = S.PRODOTTI.find(y => y.k === a); if (!x) return sotto('Come si vende davvero', 'Congelato a bordo, taglie prima e seconda, Senegal o Mediterraneo: quello che al banco non sempre ti dicono.', `<div class="lista simili tutta">${S.PRODOTTI.map(y => `<a href="#pesci/mercato/${y.k}">${mini(P[y.sp.find(z => P[z]?.foto)])}<span class="t"><b>${h(y.nome)}</b><span>${h(y.pr?.map(z => z[0].split(':')[0]).slice(0, 3).join(', ') || y.c)}</span></span>${ic('dx')}</a>`).join('')}</div>`, aPesci());
  return sotto(x.nome, '', `<div class="galleria tutta"><div class="scorri">${x.sp.filter(k => P[k]?.foto).slice(0, 4).map(k => `<img src="${P[k].foto}" alt="${h(P[k].nome)}" width="360" height="270">`).join('') || `<span class="senza">${ic('pesce', 90)}</span>`}</div></div>
  ${blocco('Come arriva', `<div class="quadro"><p>${h(x.c)}</p></div>`)}
  ${x.tg ? blocco(x.k==='gambero-rosso'?'Taglie di esempio':'Le taglie', `<div class="lista taglie">${x.tg.map(([n, v]) => `<div><b>${h(n)}</b><span>${h(v)}</span></div>`).join('')}</div>`) : ''}
  ${x.pr ? blocco('Provenienze da verificare', `<div class="origini">${x.pr.map(([l, z, come]) => `<div class="quadro"><p><b>${h(l)}</b><span class="fao">${h(zonaGuida(z))}</span></p><p>${h(come)}</p></div>`).join('')}</div><p class="nota">Controlla nome scientifico, zona e metodo di produzione in etichetta. Verifica lo stesso lotto sul documento di trasporto.</p>`) : ''}
  ${x.oc ? blocco('Stai attento', `<div class="esito no">${ic('x', 26)}<p>${h(x.oc)}</p></div>`) : ''}
  ${x.pz ? blocco('Il prezzo', `<div class="quadro"><p>${h(x.pz)}</p></div>`) : ''}
  ${x.ft ? blocco('Sotto le feste', `<div class="fumetto-c">${h(x.ft)}</div>`) : ''}
  ${blocco('Le schede', `<div class="lista simili">${x.sp.map(k => `<a href="#pesce/${k}">${mini(P[k])}<span class="t"><b>${h(P[k].nome)}</b><span>${h(P[k].latino)}</span></span>${ic('dx')}</a>`).join('')}</div>`)}
  <div class="tutta">${bott('mercatoManda:' + x.k, 'Mandalo su WhatsApp', 'pieno', 'gruppo')}</div>`, indietro('Come si vende', '#pesci/mercato'));
};
azioni.mercatoManda = k => { const x = S.PRODOTTI.find(y => y.k === k); messaggio(x.nome, [`*${x.nome}*`, x.c, ...(x.tg ? ['', 'Taglie:', ...x.tg.map(t => '- ' + t.join(': '))] : []), ...(x.pr ? ['', 'Provenienze:', ...x.pr.map(([l, z, c]) => `- ${l} (FAO ${z}): ${c}`)] : []), ...(x.oc ? ['', 'Attenzione: ' + x.oc] : [])].join('\n')); };

/* ---------- feste: che cosa va, cucina per cucina ---------- */
const feste = a => {
  const f = S.FESTE.find(x => x.k === a) || S.FESTE[0], pr = new Set(f.piatti.map(x => x[2]).filter(Boolean));
  return sotto('Feste e cucine', 'Che cosa si chiede tra la Vigilia e Capodanno, cucina per cucina.', `${linguette('pesci/feste', f.k, S.FESTE.map(x => [x.k, x.nome]), 'Cucina')}
  <section class="sez tutta"><h2>${h(f.nome)}</h2><p class="nota"><b>${h(f.zona)}.</b> ${h(f.t)}</p><div class="lista simili">${f.piatti.map(([n, sp, , nota]) => `<a href="#pesce/${sp[0]}">${mini(P[sp[0]])}<span class="t"><b>${h(n)}</b><span>${h(nota)}</span></span>${ic('dx')}</a>`).join('')}</div></section>
  ${pr.size ? blocco('Come comprarli bene', `<div class="lista">${[...pr].map(k => S.PRODOTTI.find(x => x.k === k)).map(x => riga({ i: 'bilancia', t: x.nome, s: x.ft || 'Taglie e provenienze', href: '#pesci/mercato/' + x.k })).join('')}</div>`) : ''}
  <div class="tutta">${bott('festeManda:' + f.k, 'Manda la lista su WhatsApp', 'pieno', 'gruppo')}</div>`, aPesci());
};
azioni.festeManda = k => { const f = S.FESTE.find(x => x.k === k); messaggio('Cucina ' + f.nome.toLowerCase(), [`*Per le feste, cucina ${f.nome.toLowerCase()}*`, ...f.piatti.map(([n, sp]) => `- ${n}: ${sp.map(q => P[q].nome.toLowerCase()).join(', ')}`)].join('\n')); };

/* ---------- curiosità: ogni giorno in un ordine diverso ---------- */
const mischia = l => { let s = +C.oggi().replaceAll('-', ''); return l.map(x => [(s = (s * 9301 + 49297) % 233280), x]).sort((a, b) => a[0] - b[0]).map(x => x[1]); };
let quante = 12;
const curiosita = () => { const l = mischia(PESCI.filter(p => S.SCHEDE[p.k])); return sotto('Curiosità', 'Prima i prodotti che si vendono di più, poi una cosa da raccontare per ogni pesce.', `${blocco('Quello che non ti dicono', `<div class="lista simili">${S.PRODOTTI.filter(x => x.oc).map(x => `<a href="#pesci/mercato/${x.k}">${mini(P[x.sp.find(z => P[z]?.foto)])}<span class="t"><b>${h(x.nome)}</b><span>${h(x.oc.split('. ')[0].replace(/\.$/, ''))}.</span></span>${ic('dx')}</a>`).join('')}</div>`)}
  ${blocco('Lo sapevi?', `<div class="sapevi">${l.slice(0, quante).map(p => `<a href="#pesce/${p.k}">${mini(p)}<span><b>${h(p.nome)}</b>${h(S.SCHEDE[p.k].u)}</span></a>`).join('')}</div>${quante < l.length ? bott('curiositaPiu', 'Altre curiosità', '', 'piu') : ''}`)}`, aPesci()); };
azioni.curiositaPiu = () => { quante += 24; const y = scrollY; ridisegna(); scrollTo(0, y); };

/* ---------- tre domande: si trova anche senza foto e senza rete ---------- */
const FORME = [['fuso', 'A fuso, come una spigola', 'spigola'], ['alto', 'Alto e piatto ai lati', 'orata'], ['lungo', 'Lungo come un serpente', 'anguilla'], ['testone', 'Testa enorme', 'scorfano'], ['piatto', 'Piatto, occhi da un lato', 'sogliola'], ['squalo', 'Squaletto', 'palombo'], ['razza', 'Ali larghe', 'razza'], ['gambero', 'Gambero', 'gambero-rosso'], ['aragosta', 'Aragosta o astice', 'aragosta'], ['granchio', 'Granchio', 'granciporro'], ['tentacoli', 'Con i tentacoli', 'polpo'], ['bivalve', 'Due gusci', 'cozze'], ['chiocciola', 'Chiocciola', 'murice'], ['altro', 'Altro', 'riccio']];
const COLORI = { argento: '#cfd8e3', blu: '#1f5fd0', grigio: '#8b95a5', marrone: '#8a5a32', nero: '#1b1f2a', rosso: '#d9281e', rosa: '#ff9db0', arancio: '#ff8a1f', giallo: '#ffd21f', verde: '#4fa34a', viola: '#8a3fb0' };
const SEGNI = { punti: 'Puntini o macchiette', puntini: 'Puntini', righe: 'Righe', fasce: 'Fasce verticali', onde: 'Onde sul dorso', oro: 'Segno dorato', macchia: 'Macchia scura', 'macchia-coda': 'Macchia vicino alla coda', barbigli: 'Barbette sotto il mento', spine: 'Spine', pinnule: 'Pinnette vicino alla coda', becco: 'Muso a becco', occhio: 'Occhio grande', denti: 'Denti in vista', pinna: 'Pinna particolare', scudi: 'Placche ossee', ali: 'Ali', chele: 'Chele', antenne: 'Antenne lunghe', 'pinne-lunghe': 'Pinne lunghe', 'pinne-corte': 'Pinne corte', 'due-file': 'Due file di ventose', 'una-fila': 'Una fila di ventose', barba: 'Barba', grata: 'Righe a grata', liscio: 'Guscio liscio', lungo: 'Guscio lungo', coste: 'Coste a raggi', scaglie: 'Scaglie', ventaglio: 'A ventaglio' };
const X = { f: '', c: new Set(), s: new Set() };
const domande = () => {
  const l = PESCI.filter(p => X.f && S.SCHEDE[p.k]?.f[0] === X.f), col = new Set(l.flatMap(p => S.SCHEDE[p.k].f[1])), seg = new Set(l.flatMap(p => S.SCHEDE[p.k].f[2])), punteggio = p => { const [, c, s] = S.SCHEDE[p.k].f; return [...X.c].filter(x => c.includes(x)).length * 2 + [...X.s].filter(x => s.includes(x)).length * 3 - [...X.c].filter(x => !c.includes(x)).length; };
  const ris = l.map(p => [punteggio(p), p]).filter(([n]) => !X.c.size && !X.s.size || n > 0).sort((a, b) => b[0] - a[0] || a[1].nome.localeCompare(b[1].nome, 'it')).slice(0, 12);
  return sotto('Tre domande', 'Forma, colore, un segno. Funziona anche senza rete.', `<section class="sez tutta"><h2>1. Che forma ha?</h2><div class="forme">${FORME.filter(([k]) => PESCI.some(p => S.SCHEDE[p.k]?.f[0] === k)).map(([k, n, e]) => `<button type="button" aria-pressed="${X.f === k}" data-fai="dF:${k}">${mini(P[e])}<span>${h(n)}</span></button>`).join('')}</div></section>
  ${X.f ? `<section class="sez tutta" id="d-2"><h2>2. Di che colore?</h2><div class="scelte a-capo">${Object.keys(COLORI).filter(c => col.has(c)).map(c => `<button type="button" class="ch colore" aria-pressed="${X.c.has(c)}" data-fai="dC:${c}"><i style="--c:${COLORI[c]}"></i>${Gr(c)}</button>`).join('')}</div></section>${seg.size ? `<section class="sez tutta"><h2>3. Vedi uno di questi segni?</h2><div class="scelte a-capo">${Object.keys(SEGNI).filter(s => seg.has(s)).map(s => `<button type="button" class="ch" aria-pressed="${X.s.has(s)}" data-fai="dS:${s}">${SEGNI[s]}</button>`).join('')}</div></section>` : ''}
  <section class="sez tutta"><h2>Può essere</h2>${ris.length ? `<div class="pesci">${ris.map(([, p]) => carta(p)).join('')}</div>` : '<p class="nota">Nessuno con questi segni insieme: togline uno.</p>'}</section><div class="tutta">${bott('dZero', 'Ricomincia', '', 'storia')}</div>` : ''}`, aPesci());
};
azioni.dF = k => { const nuovo = X.f !== k; X.f = nuovo ? k : ''; X.c.clear(); X.s.clear(); const y = scrollY; ridisegna(); scrollTo(0, y); if (nuovo) $('#d-2')?.scrollIntoView({ block: 'start' }); };
for (const [n, c] of [['dC', 'c'], ['dS', 's']]) azioni[n] = k => { X[c].has(k) ? X[c].delete(k) : X[c].add(k); const y = scrollY; ridisegna(); scrollTo(0, y); };
azioni.dZero = () => { X.f = ''; X.c.clear(); X.s.clear(); ridisegna(); scrollTo(0, 0); };

/* ---------- guida al banco ---------- */
const guida = () => sotto('Guida al banco', 'Le regole che servono ogni giorno, in poche parole.', [
  ['Che cosa deve esserci scritto', ['Nome in italiano e nome scientifico.', 'Pescato, pescato in acque dolci oppure allevato.', 'Zona di pesca FAO, oppure il paese se è allevato o d’acqua dolce.', 'Attrezzo da pesca, se è pescato.', 'Decongelato, se è stato decongelato. Non serve se è stato congelato solo per sicurezza contro l’anisakis.', 'Gli allergeni: pesce, crostacei, molluschi e i solfiti.'], 'Regolamento (UE) 1379/2013, articolo 35, e Regolamento (UE) 1169/2011.', ['etichetta', 'Prepara l’etichetta', 'targa']],
  ['Il freddo', ['Fresco: sempre a contatto con il ghiaccio, vicino a 0 gradi. L’acqua del ghiaccio deve scolare.', 'Congelato: a -18 gradi o meno, senza sbalzi.', 'Non ricongelare quello che hai decongelato.', 'Tonno, sgombro, lampuga, alici e sarde fuori dal freddo formano istamina: non se ne va con la cottura.'], 'Regolamento (CE) 853/2004, allegato III, sezione VIII.'],
  ['Crudo, marinato, quasi crudo', ['Prima va congelato: -20 gradi per almeno 24 ore, oppure -35 gradi per almeno 15 ore, in ogni parte del pesce.', 'Aceto, limone e sale non uccidono l’anisakis.', 'Chi vende il pesce già trattato ha un documento che lo dice: chiedilo.'], 'Regolamento (CE) 853/2004, allegato III, sezione VIII, come cambiato dal Regolamento (UE) 1276/2011.'],
  ['Cozze, vongole, ostriche', ['Si comprano vive e nella confezione chiusa, con il bollo sanitario e la data.', 'Niente acqua dolce e niente bagni: al fresco, ferme e coperte.', 'Se apri il sacco per venderle sfuse, tieni l’etichetta per almeno 60 giorni.', 'Quelle aperte che non si chiudono si buttano. Quelle rimaste chiuse in cottura meglio non mangiarle.'], 'Regolamento (CE) 853/2004, allegato III, sezione VII.'],
  ['La provenienza', ['La foto e il colore danno un indizio, mai una prova.', 'La prova è l’etichetta della cassa con zona FAO e numero di lotto, e il documento di trasporto.', 'Se il venditore non te la fa vedere, non comprare.'], '']
].map(([t, l, f, b]) => blocco(t, `<div class="quadro">${punti(l)}${f ? `<p class="nota">${h(f)}</p>` : ''}${b ? `<a class="b pieno" href="#${b[0]}">${ic(b[2])}${b[1]}</a>` : ''}</div>`)).join(''), aPesci());

/* ---------- smistamento ---------- */
const PAGINE = { qualita, mercato, feste, curiosita, domande, guida };
export const altre = PAGINE; // la pagina della foto si aggiunge da vista.js
viste.pesci = conTesti(a => { const [n, ...r] = a.split('/'); return n && PAGINE[n] ? PAGINE[n](r.join('/')) : casa(); });
viste.pesci.dopo = (a, v, stessa) => { const [n] = a.split('/'); if (PAGINE[n]?.dopo) return PAGINE[n].dopo(a, v, stessa); if (n === 'feste') alCentro(v); const c = $('#ps-cerca', v);
  if (!c) return;
  const rapide = v.querySelectorAll('#ps-rapide [data-cerca]');
  c.oninput = () => {
    K.cerca = c.value;
    $('#ps-prima', v).hidden = !!c.value.trim();
    $('#ps-l', v).innerHTML = elenco();
    for (const b of rapide) b.setAttribute('aria-pressed',String(K.cerca === b.dataset.cerca));
  };
  for (const b of rapide) b.onclick = () => {
    c.value = c.value === b.dataset.cerca ? '' : b.dataset.cerca;
    c.oninput();
  };
};
void plur;
