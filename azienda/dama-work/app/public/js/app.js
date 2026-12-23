/* Dama Work: avvio, navigazione, schermate principali */
import { D, carica, quando, scrivi, sinc, entra, uid, richiesta, chiediProfilo, controllaProfilo } from './dati.js';
import * as C from './calcoli.js';
import { $, $$, h, ic, avviso, vibra, foglio, chiedi, aperti, inCima, numero } from './ui.js';
import { V, ricorda, azioni, viste, capo, tutte, attive, scheda, corrente, mia, giornoLungo, giornoBreve, Gr, meseNome, mesi, sceltaSchede, indietro, riga, etichetta, nonLetti, chiEntra, faccia, vedeIttico } from './comune.js';
import * as E from './esporta.js';
import './strumenti.js'; import './profilo.js'; import { cartaOggi } from './ittico.js';

const R = $('#app'), ora = () => Date.now();

/* ---------- cartellino ---------- */
const nomeStato = { riposo: 'R', ferie: 'F', malattia: 'M', permesso: 'P' };
function fori(w, fai = 'giorno') {
  const oggi = C.oggi();
  return `<div class="fori">${w.righe.map(x => {
    const n = C.data(x.g), cl = x.err ? 'err' : x.lav ? 'si' : x.tipo ? 'no' : x.g > oggi ? 'fut' : '', t = x.err ? '!' : x.lav ? (x.netto % 60 ? C.hc(x.netto) : x.netto / 60) : nomeStato[x.tipo] || '';
    return `<button type="button" class="foro ${cl} ${x.g === oggi ? 'oggi' : ''}" data-fai="${fai}:${x.g}" aria-label="${h(giornoLungo(x.g))}: ${x.err ? 'da correggere' : x.lav ? C.hm(x.netto) : x.tipo ? C.TIPI[x.tipo] : 'vuoto'}"><span>${'DLMMGVS'[n.getDay()]}</span><b>${t}</b></button>`;
  }).join('')}</div>`;
}
const barra = (a, b) => `<div class="asta"><i style="width:${b ? Math.min(100, a / b * 100) : a ? 100 : 0}%"></i></div>`;
const linguette = sel => { const l = attive(); return l.length < 2 && !capo() ? '' : `<div class="linguette" role="tablist" aria-label="Schede">${l.map(s => `<button type="button" role="tab" aria-selected="${s.id === sel}" style="--c:${s.colore}" data-fai="scheda:${s.id}">${D.timbro[s.id] ? '<i></i>' : ''}${h(s.nome)}</button>`).join('')}${capo() ? `<button type="button" class="altra" data-fai="nuovaScheda" aria-label="Nuova scheda">${ic('piu', 22)}</button>` : ''}</div>`; };
const settDi = (s, g) => C.calcSettimana(s, C.settimana(g), C.perGiorno(D.turno, s.id));
function fraseSett(w) { return w.ob ? [`<span><b class="num">${C.hm(w.tot)}</b> di ${C.hm(w.ob)}</span>`, `<span>${w.extra ? '+' + C.hm(w.extra) + ' extra' : w.manca ? 'mancano ' + C.hm(w.manca) : 'settimana completa'}</span>`] : [`<span><b class="num">${C.hm(w.tot)}</b> questa settimana</span>`, `<span>${(n => n + (n === 1 ? ' giorno' : ' giorni'))(w.righe.filter(x => x.lav).length)}</span>`]; }

/* ---------- Oggi ---------- */
viste.oggi = () => {
  const s = corrente(); if (!s) return chiEntra() + benvenuto(); const g = C.oggi(), w = settDi(s, g), x = w.righe.find(r => r.g === g), t = D.timbro[s.id], r = C.regolaPer(s, g.slice(0, 7)), mp = C.perGiorno(D.turno, s.id);
  const inPausa = t?.pause?.at(-1) && !t.pause.at(-1).a, min = t ? C.durataTimbro(t) / 6e4 : 0;
  const testa = t ? `<div><p class="sotto">${inPausa ? 'In pausa dalle ' + C.oraRoma(t.pause.at(-1).da) : 'In turno dalle ' + C.oraRoma(t.inizio)}</p><p class="num grande" id="cron">${C.hc(min)}</p></div>` : `<div><p class="sotto">${x.err ? 'Orario da correggere' : x.lav ? x.turni.filter(y => y.tipo === 'lavoro').map(etichetta).join(' + ') : x.tipo ? 'Oggi' : 'Oggi non c’è ancora niente'}</p><p class="num grande">${x.lav ? C.hc(x.netto) + ' <small>ore</small>' : x.tipo && x.tipo !== 'lavoro' ? `<span style="font-size:44px">${C.TIPI[x.tipo]}</span>` : '0:00'}</p></div>`;
  const bott = t ? `<div class="gr2"><button type="button" class="b chiaro" data-fai="pausa">${ic(inPausa ? 'via' : 'pausa')}${inPausa ? 'Riprendi' : 'Pausa'}</button><button type="button" class="b vai" data-fai="esci">${ic('stop')}Esci</button></div>` : `<div class="gr2"><button type="button" class="b vai" data-fai="entra">${ic('via')}Entra ora</button><button type="button" class="b chiaro" data-fai="ore:${g}">${ic('penna')}Metti ore</button></div>`;
  // ultimo orario usato e preferiti: un tocco e il giorno è fatto
  const usati = Object.values(mp).flat().filter(y => y.tipo === 'lavoro' && y.giorno <= g).sort((a, b) => b.giorno.localeCompare(a.giorno)), ult = usati[0], pr = [...(ult && !s.preferiti?.some(p => p.da === ult.da && p.a === ult.a) ? [{ nome: 'Come l’ultima volta', da: ult.da, a: ult.a, pausa: ult.pausa || 0, pausaNotte: ult.pausaNotte || 0 }] : []), ...(s.preferiti || [])];
  const rapidi = !x.lav && !t && pr.length ? `<section class="sez"><header><h2>Segna oggi con un tocco</h2></header><div class="scelte">${pr.map(p => `<button type="button" class="ch" data-fai="rapido:${[p.da, p.a, p.pausa || 0, p.pausaNotte || 0].join('|')}|${h(p.nome === 'Come l’ultima volta' ? '' : p.nome || '')}"><span class="num">${p.da}–${p.a}</span><small>${h(p.nome || (p.pausa ? 'pausa ' + p.pausa : 'senza pausa'))}</small></button>`).join('')}<button type="button" class="ch" data-fai="segna:riposo|${g}">Riposo</button></div></section>` : '';
  const vuoti = []; const da = C.inizioDi(mp); for (let k = C.piu(g, -1); k >= C.piu(g, -14) && k >= da && vuoti.length < 4; k = C.piu(k, -1)) if (!mp[k]) vuoti.push(k);
  const buchi = vuoti.length ? `<section class="sez"><header><h2>Da compilare</h2></header><div class="lista">${vuoti.map(k => `<div><span class="t"><b>${h(Gr(giornoLungo(k)))}</b></span><button type="button" class="b mini" data-fai="segna:riposo|${k}">Riposo</button><button type="button" class="b mini pieno" data-fai="ore:${k}">Ore</button></div>`).join('')}</div></section>` : '';
  const tuttiA = attive().filter(y => y.id !== s.id), altri = tuttiA.length > 12 ? [...tuttiA].sort((a, b) => !!D.timbro[b.id] - !!D.timbro[a.id]).slice(0, 10) : tuttiA, sq = altri.length ? `<section class="sez"><header><h2>Squadra oggi</h2><a href="#schede">${tuttiA.length > altri.length ? 'Tutte e ' + (tuttiA.length + 1) : 'Tutte le schede'}</a></header><div class="lista">${altri.map(y => { const a = settDi(y, g), q = a.righe.find(z => z.g === g), k = D.timbro[y.id]; return `<button type="button" data-fai="scheda:${y.id}">${faccia(y.id, `<span class="seg" style="--c:${y.colore}"></span>`)}<span class="t"><b>${h(y.nome)}</b><span>${k ? 'In turno dalle ' + C.oraRoma(k.inizio) : q.lav ? q.turni.filter(z => z.tipo === 'lavoro').map(etichetta).join(' + ') : q.tipo && !q.err ? C.TIPI[q.tipo] : 'Niente per oggi'}</span></span><span class="d num">${C.hm(a.tot)}<small>in settimana</small></span></button>`; }).join('')}</div>${capo() ? `<a class="b largo" href="#gruppo">${ic('gruppo')}Ore dal gruppo WhatsApp</a>` : ''}</section>` : '';
  return `<div class="testata tutta"><div><h1>${h(Gr(giornoLungo(g)))}</h1><p>${C.festa(g) ? h(C.festa(g)) + ', giorno festivo. ' : ''}Sono le <span id="orologio" class="num">${new Date().toLocaleTimeString('it-IT', { timeZone: 'Europe/Rome' })}</span></p></div></div>${chiEntra()}
  <section class="schedario">${linguette(s.id)}<div class="cart" id="cart" style="--c:${s.colore}"><div class="capo">${testa}</div>${bott}${fori(w)}<div>${barra(w.tot, w.ob)}<div class="dati" style="margin-top:9px">${fraseSett(w).join('')}</div></div><a href="#scheda/${s.id}" class="b chiaro">Apri la scheda di ${h(s.nome)}</a></div></section>
  <div class="sez" style="gap:22px;align-content:start">${rapidi}${buchi}${cartaOggi()}${sq}</div>`;
};
const benvenuto = () => D.ultimo ? `<div class="testata"><div><h1>Benvenuto in Dama Work</h1><p>Ogni persona ha la sua scheda, con le sue ore e le sue regole.</p></div></div><div class="cart" style="--c:#ff7a1a"><h2>Crea la prima scheda</h2><p class="sotto">Bastano un nome e le ore a settimana. Il resto lo cambi quando vuoi.</p>${capo() ? `<button type="button" class="b vai" data-fai="nuovaScheda">${ic('piu')}Nuova scheda</button>` : ''}</div>` : `<div class="vuoto">${ic('nuvola')}<b>Scarico le schede…</b><span>Serve la connessione solo la prima volta.</span></div>`;

/* ---------- timbratura ---------- */
azioni.entra = () => { const s = corrente(); vibra(30); scrivi(['timbro', s.id, { scheda: s.id, inizio: ora(), pause: [] }]); bollo('ENTRATA ' + C.oraRoma()); };
azioni.pausa = () => { const s = corrente(), t = structuredClone(D.timbro[s.id]); if (!t) return; const p = t.pause.at(-1); vibra(); if (p && !p.a) p.a = ora(); else t.pause.push({ da: ora(), a: null }); scrivi(['timbro', s.id, t]); };
azioni.esci = async () => {
  const s = corrente(), t = D.timbro[s.id]; if (!t) return; const d = ora() - t.inizio;
  if (d < 6e4) { scrivi(['timbro', s.id, null]); return avviso('Timbratura annullata: meno di un minuto.'); }
  const r = C.regolaPer(s, C.oggi(t.inizio).slice(0, 7)), x = { scheda: s.id, nome: '', note: '', ...C.chiudiTimbro(t, r) };
  if (d > 16 * 36e5) { const ok = await chiedi({ tit: 'Ti sei scordato di uscire?', txt: 'La timbratura è aperta dalle ' + C.oraRoma(t.inizio) + ' di ' + giornoLungo(x.giorno) + '. Scrivi a mano l’orario di uscita.', si: 'Scrivi l’orario', no: 'Lascia aperta' }); if (ok) apriOre({ ...x, a: '', pausa: 0, pausaNotte: 0, giorni: [x.giorno], dopo: () => scrivi(['timbro', s.id, null]) }); return; }
  const id = uid(); vibra([25, 50, 25]); scrivi(['turno', id, x], ['timbro', s.id, null]); bollo('USCITA ' + C.oraRoma());
  avviso('Salvate ' + C.hm(C.calcola(x, r).netto) + '.', { az: 'Modifica', fai: () => apriOre({ id, ...x, giorni: [x.giorno] }) });
};
function bollo(t) { disegna(); const c = $('#cart'); if (!c) return; c.classList.add('timbrato'); const b = document.createElement('div'); b.className = 'bollo'; b.textContent = t; b.setAttribute('aria-hidden', 'true'); c.append(b); setTimeout(() => b.remove(), 1950); }
azioni.rapido = a => { const [da, a2, p, pn, nome] = a.split('|'), s = corrente(), id = uid(), g = C.oggi(); vibra(30); const t = { scheda: s.id, giorno: g, tipo: 'lavoro', nome: nome || '', da, a: a2, pausa: +p, pausaNotte: +pn, note: '' }; scrivi(['turno', id, t]); bollo('FATTO'); avviso(da + '–' + a2 + ' salvato.', { az: 'Annulla', fai: () => scrivi(['turno', id, null]) }); };
azioni.segna = a => { const [tipo, g] = a.split('|'), id = uid(); vibra(); scrivi(['turno', id, { scheda: corrente().id, giorno: g, tipo, note: '' }]); avviso(C.TIPI[tipo] + ' per ' + giornoBreve(g) + '.', { az: 'Annulla', fai: () => scrivi(['turno', id, null]) }); };

/* ---------- foglio "Metti ore" ---------- */
const PAUSE = [0, 15, 30, 45, 60];
export function apriOre(x = {}) {
  const s0 = scheda(x.scheda) || corrente(); if (!s0) return azioni.nuovaScheda();
  const mio = Object.values(D.turno).filter(t => t.scheda === s0.id && t.tipo === 'lavoro').sort((a, b) => b.giorno.localeCompare(a.giorno))[0], b = mio || s0.preferiti?.[0] || { da: '08:00', a: '16:30', pausa: 30, pausaNotte: 0 };
  const F = foglio({ disegna: f => disegnaOre(f), pronto: legaOre });
  function base() { return { id: null, scheda: s0.id, giorni: [C.oggi()], tipo: 'lavoro', da: b.da, a: b.a, pausa: b.pausa || 0, pausaNotte: b.pausaNotte || 0, nome: '', note: '', ore: null, tocco: false, altraPausa: false, ...x }; }
  function disegnaOre(f) {
    const d = f.dati.o ??= base(), s = scheda(d.scheda) || s0, g0 = d.giorni[0], sett = C.settimana(f.dati.vista ??= g0), mp = C.perGiorno(D.turno, s.id), oggi = C.oggi(), lav = d.tipo === 'lavoro';
    const gia = d.giorni.length === 1 ? (mp[g0] || []).filter(t => t.id !== d.id) : [];
    return { tit: d.id ? 'Modifica' : 'Metti ore', corpo: `
      ${d.id ? '' : sceltaSchede({ fai: 'oreScheda', sel: s.id })}
      <div class="sez"><header><h3>${h(d.giorni.length > 1 ? d.giorni.length + ' giorni insieme' : Gr(giornoLungo(g0)))}</h3><label class="ch" style="position:relative;min-height:38px">${ic('cal', 19)}Data<input type="date" id="ore-data" value="${g0}" style="position:absolute;inset:0;opacity:0;width:100%;height:100%;font-size:16px" aria-label="Scegli la data"></label></header>
      <div class="sett"><button type="button" class="f" data-fai="oreSett:-7" aria-label="Settimana prima">${ic('sx', 22)}</button>${sett.map(k => `<button type="button" aria-pressed="${d.giorni.includes(k)}" data-fai="oreGiorno:${k}" aria-label="${h(giornoLungo(k))}">${'DLMMGVS'[C.data(k).getDay()]}<b>${+k.slice(8)}</b>${mp[k] ? '<u></u>' : k === oggi ? '<span style="font-size:11px;line-height:6px">oggi</span>' : '<span style="height:6px"></span>'}</button>`).join('')}<button type="button" class="f" data-fai="oreSett:7" aria-label="Settimana dopo">${ic('dx', 22)}</button></div>
      ${d.id ? '' : '<p class="nota">Tocca più giorni per segnarli tutti insieme.</p>'}</div>
      ${gia.length ? `<div class="lista" style="background:var(--piano2)">${gia.map(t => `<button type="button" data-fai="turno:${t.id}"><span class="t"><b class="num">${h(etichetta(t))}</b><span>Già segnato${t.nome ? ', ' + h(t.nome) : ''}</span></span>${ic('penna')}</button>`).join('')}</div>` : ''}
      <div class="scelte" role="group" aria-label="Tipo di giornata">${Object.entries(C.TIPI).map(([k, v]) => `<button type="button" class="ch" aria-pressed="${d.tipo === k}" data-fai="oreTipo:${k}">${v}</button>`).join('')}</div>
      ${lav ? `${s.preferiti?.length ? `<div class="scelte" role="group" aria-label="Orari preferiti">${s.preferiti.map((p, i) => `<button type="button" class="ch" aria-pressed="${p.da === d.da && p.a === d.a && (p.pausa || 0) === d.pausa}" data-fai="orePref:${i}"><span class="num">${p.da}–${p.a}</span>${p.nome ? `<small>${h(p.nome)}</small>` : ''}</button>`).join('')}</div>` : ''}
      <div class="orario">${[['da', 'Entrata'], ['a', 'Uscita']].map(([k, n]) => `<div><label>${n}<input type="time" id="ore-${k}" class="num" value="${d[k]}" required></label><div class="passi"><button type="button" data-fai="orePasso:${k}|-15" aria-label="${n}: 15 minuti prima">−15</button><button type="button" data-fai="orePasso:${k}|15" aria-label="${n}: 15 minuti dopo">+15</button></div></div>`).join('')}</div>
      <div class="sez"><h3>Pausa</h3><div class="scelte a-capo" role="group" aria-label="Pausa">${PAUSE.map(p => `<button type="button" class="ch num" aria-pressed="${!d.altraPausa && d.pausa === p}" data-fai="orePausa:${p}">${p ? p + ' min' : 'Niente'}</button>`).join('')}<button type="button" class="ch" aria-pressed="${d.altraPausa || !PAUSE.includes(d.pausa)}" data-fai="orePausa:altro">Altro</button></div>
      ${d.altraPausa || !PAUSE.includes(d.pausa) ? `<label class="campo">Minuti di pausa<input id="ore-pausa" type="number" inputmode="numeric" min="0" max="1439" value="${d.pausa || ''}"></label>` : ''}<div id="ore-notte"></div></div>`
      : C.GIUSTIFICA.has(d.tipo) ? `<label class="campo">Ore che contano per la settimana<span class="unita"><input id="ore-ore" inputmode="decimal" placeholder="Giornata intera" value="${d.ore === null ? '' : String(d.ore / 60).replace('.', ',')}"><span>ore</span></span></label><p class="nota">Lascia vuoto per la giornata intera. Le ${C.TIPI[d.tipo].toLowerCase()} coprono le ore previste, ma non sono ore lavorate.</p>` : ''}
      <details ${d.nome || d.note || f.dati.det ? 'open' : ''} id="ore-det" class="tab"><summary>Nome del turno e note</summary><div class="sez">${lav ? `<label class="campo">Nome del turno<input id="ore-nome" maxlength="40" placeholder="Es. mattina, mercato" value="${h(d.nome)}"></label>` : ''}<label class="campo">Note<textarea id="ore-note" maxlength="500">${h(d.note)}</textarea></label></div></details>
      <p class="err" id="ore-err" role="alert"></p>`,
    piede: `${d.id ? `<button type="button" class="b rosso solo" data-fai="oreVia" aria-label="Elimina">${ic('cestino')}</button>` : ''}<button type="button" class="b pieno" data-fai="oreSalva" id="ore-ok"></button>` };
  }
  function legaOre(f) {
    const d = f.dati.o, q = i => $('#ore-' + i, f.d), r = () => C.regolaPer(scheda(d.scheda), d.giorni[0].slice(0, 7));
    const agg = () => {
      const lav = d.tipo === 'lavoro'; if (lav && !d.tocco) d.pausaNotte = C.pausaNotteMinima(d, r()); const c = C.calcola(d, r()), n = q('notte');
      if (n) { const mostra = lav && d.pausa && c.nottelorda > 0 || c.serveNotte || (lav && d.pausa && C.calcola({ ...d, pausa: 0, pausaNotte: 0 }, r()).notte > 0); if (mostra && !n.firstChild) { n.innerHTML = `<label class="campo">Di questi minuti, quanti di notte (${C.ora(r().notteDa)}–${C.ora(r().notteA)})?<input id="ore-pn" type="number" inputmode="numeric" min="0" max="1439" value="${d.pausaNotte}"></label>`; q('pn').oninput = e => { d.tocco = true; d.pausaNotte = Math.round(+e.target.value) || 0; agg(); }; } else if (!mostra) n.innerHTML = ''; else if (!d.tocco && document.activeElement !== q('pn')) q('pn').value = d.pausaNotte; }
      q('err').textContent = lav && d.da && d.a && c.err ? c.err : ''; const k = d.giorni.length > 1 ? ' × ' + d.giorni.length : '';
      q('ok').innerHTML = lav ? (c.err ? 'Salva' : 'Salva ' + C.hm(c.netto) + k + (c.notte ? ` <span style="font-weight:560">di cui ${C.hm(c.notte)} di notte</span>` : c.dopo ? ' <span style="font-weight:560">fino al giorno dopo</span>' : '')) : 'Salva ' + C.TIPI[d.tipo].toLowerCase() + k; q('ok').disabled = lav && !!c.err;
    };
    for (const k of ['da', 'a']) if (q(k)) q(k).oninput = e => { d[k] = e.target.value; agg(); };
    if (q('pausa')) q('pausa').oninput = e => { d.pausa = Math.max(0, Math.round(+e.target.value) || 0); d.tocco = false; agg(); };
    if (q('nome')) q('nome').oninput = e => { d.nome = e.target.value; }; q('note').oninput = e => { d.note = e.target.value; }; q('det').ontoggle = e => { f.dati.det = e.target.open; };
    if (q('ore')) q('ore').oninput = e => { const n = numero(e.target.value); d.ore = Number.isFinite(n) && n <= 24 ? Math.round(n * 60) : null; };
    q('data').onchange = e => { if (C.okGiorno(e.target.value)) { d.giorni = [e.target.value]; f.dati.vista = e.target.value; f.ridisegna(); } }; agg();
  }
  return F;
}
const O = () => inCima()?.dati.o;
azioni.ore = g => apriOre(C.okGiorno(g) ? { giorni: [g] } : {});
azioni.oreScheda = id => { const o = O(); if (!o) return; o.scheda = id; inCima().ridisegna(); };
azioni.oreSett = n => { const F = inCima(); F.dati.vista = C.piu(F.dati.vista, +n); if (O().id) O().giorni = [F.dati.vista]; F.ridisegna(); };
azioni.oreGiorno = g => { const o = O(), i = o.giorni.indexOf(g); if (o.id) o.giorni = [g]; else if (i >= 0) { if (o.giorni.length > 1) o.giorni.splice(i, 1); } else if (o.giorni.length === 1 && !C.settimana(inCima().dati.vista).includes(o.giorni[0])) o.giorni = [g]; else o.giorni.push(g); o.giorni.sort(); inCima().ridisegna(); };
azioni.oreTipo = t => { O().tipo = t; inCima().ridisegna(); };
azioni.orePref = i => { const o = O(), p = scheda(o.scheda).preferiti[i]; Object.assign(o, { da: p.da, a: p.a, pausa: p.pausa || 0, pausaNotte: p.pausaNotte || 0, nome: p.nome || o.nome, altraPausa: false, tocco: false }); inCima().ridisegna(); };
azioni.orePasso = a => { const [k, n] = a.split('|'), o = O(); o[k] = C.ora((C.okOra(o[k]) ? C.min(o[k]) : 480) + +n); o.tocco = false; const i = $('#ore-' + k); i.value = o[k]; i.dispatchEvent(new Event('input')); };
azioni.orePausa = p => { const o = O(); o.tocco = false; if (p === 'altro') o.altraPausa = true; else { o.altraPausa = false; o.pausa = +p; } inCima().ridisegna(); if (p === 'altro') $('#ore-pausa')?.focus(); };
azioni.oreVia = () => { const o = O(), t = D.turno[o.id]; inCima().chiudi(); if (!t) return; scrivi(['turno', o.id, null]); avviso('Eliminato: ' + etichetta(t) + ', ' + giornoBreve(t.giorno) + '.', { az: 'Annulla', fai: () => scrivi(['turno', o.id, t]) }); };
azioni.turno = id => { const t = D.turno[id]; if (!t) return; if (O()) inCima().chiudi(); apriOre({ ore: null, nome: '', pausa: 0, pausaNotte: 0, da: '08:00', a: '16:30', tocco: true, ...t, id, giorni: [t.giorno] }); };
azioni.oreSalva = async () => {
  const F = inCima(), o = F.dati.o, s = scheda(o.scheda), mp = C.perGiorno(D.turno, s.id), lav = o.tipo === 'lavoro'; const T = g => lav ? { scheda: s.id, giorno: g, tipo: 'lavoro', nome: o.nome.trim(), da: o.da, a: o.a, pausa: o.pausa, pausaNotte: o.pausaNotte, note: o.note.trim() } : { scheda: s.id, giorno: g, tipo: o.tipo, note: o.note.trim(), ...(o.ore !== null && C.GIUSTIFICA.has(o.tipo) && { ore: o.ore }) };
  if (lav) for (const g of o.giorni) { const c = C.calcola(T(g), C.regolaPer(s, g.slice(0, 7))); if (c.err) { $('#ore-err', F.d).textContent = c.err; return; } }
  const copre = (g, t) => { if (t.tipo !== 'lavoro' || C.calcola(t, C.REGOLA).err) return null; const a = Math.round((C.data(t.giorno) - C.data(g)) / 864e5) * 1440 + C.min(t.da); return [a, a + C.calcola({ ...t, pausa: 0, pausaNotte: 0 }, C.REGOLA).lordo]; };
  const via = [], urto = [], conOre = []; for (const g of o.giorni) {
    const altri = (mp[g] || []).filter(t => t.id !== o.id); if (lav) via.push(...altri.filter(t => t.tipo === 'riposo')); else { via.push(...altri.filter(t => t.tipo !== 'lavoro')); if (o.tipo === 'riposo') conOre.push(...altri.filter(t => t.tipo === 'lavoro')); }
    if (lav) { const [a, b] = copre(g, T(g)); for (const t of [C.piu(g, -1), g, C.piu(g, 1)].flatMap(k => mp[k] || [])) if (t.id !== o.id) { const z = copre(g, t); if (z && z[0] < b && a < z[1]) urto.push(t); } }
  }
  if (urto.length && !await chiedi({ tit: 'Orari sovrapposti', txt: 'C’è già ' + etichetta(urto[0]) + ' ' + giornoBreve(urto[0].giorno) + '. Vuoi salvare lo stesso?', si: 'Salva lo stesso', no: 'Controllo' })) return;
  if (conOre.length && !await chiedi({ tit: 'Ci sono già delle ore', txt: 'Se segni riposo, tolgo ' + conOre.map(etichetta).join(' e ') + '.', si: 'Metti riposo', male: true })) return;
  const ids = o.giorni.map((g, i) => o.id && !i ? o.id : uid()), prima = o.id ? structuredClone(D.turno[o.id]) : null, tolti = [...via, ...conOre].map(({ id, ...t }) => [id, t]);
  scrivi(...tolti.map(([id]) => ['turno', id, null]), ...o.giorni.map((g, i) => ['turno', ids[i], T(g)])); o.dopo?.(); vibra([20, 40, 20]);
  if (V.s !== s.id) { V.s = s.id; ricorda(); } F.chiudi(); disegna(); const c = $('#cart'); c?.classList.add('timbrato');
  avviso(o.giorni.length > 1 ? o.giorni.length + ' giorni salvati.' : (lav ? C.hm(C.calcola(T(o.giorni[0]), C.regolaPer(s, o.giorni[0].slice(0, 7))).netto) : C.TIPI[o.tipo]) + ' per ' + s.nome + ', ' + giornoBreve(o.giorni[0]) + '.', { az: 'Annulla', fai: () => scrivi(...ids.map((id, i) => ['turno', id, o.id && !i ? prima : null]), ...tolti.map(([id, t]) => ['turno', id, t])) });
  if (lav && !o.id && capo() && !(s.preferiti || []).some(p => p.da === o.da && p.a === o.a)) { const n = Object.values(D.turno).filter(t => t.scheda === s.id && t.da === o.da && t.a === o.a).length; if (n >= 3 && (s.preferiti || []).length < 12) { const { id, ...v } = scheda(s.id); scrivi(['scheda', s.id, { ...v, preferiti: [...(v.preferiti || []), { nome: o.nome.trim().slice(0, 24), da: o.da, a: o.a, pausa: o.pausa, pausaNotte: o.pausaNotte }] }]); } }
};
azioni.giorno = g => { const s = corrente(), l = Object.entries(D.turno).filter(([, t]) => t.scheda === s.id && t.giorno === g); if (l.length === 1) azioni.turno(l[0][0]); else if (l.length) giornoPieno(s, g); else apriOre({ scheda: s.id, giorni: [g] }); };
function giornoPieno(s, g) { foglio({ disegna: () => { const x = settDi(s, g).righe.find(r => r.g === g); return { tit: Gr(giornoLungo(g)), corpo: `<div class="totale"><b>${C.hm(x.netto)}</b><span>${[x.notte && C.hm(x.notte) + ' di notte', x.extra && C.hm(x.extra) + ' extra'].filter(Boolean).join(', ')}</span></div><div class="lista" style="background:var(--piano2)">${x.turni.map(t => riga({ t: etichetta(t), s: [t.nome, t.pausa && 'pausa ' + t.pausa + ' min', t.note].filter(Boolean).join(', '), fai: 'chiudiE:turno:' + t.id })).join('')}</div>`, piede: `<button type="button" class="b pieno" data-fai="chiudiE:ore:${g}">${ic('piu')}Aggiungi un turno</button>` }; } }); }
azioni.chiudiE = a => { const [n, ...r] = a.split(':'); inCima()?.chiudi(); setTimeout(() => azioni[n](r.join(':')), 0); };

/* ---------- Schede ---------- */
viste.schede = () => {
  const l = attive(), ar = tutte().filter(s => s.archiviata), m = C.oggi().slice(0, 7);
  const card = s => { const M = C.calcMese(s, m, D.turno, D.kg), w = settDi(s, C.oggi()), t = D.timbro[s.id]; return `<a class="cart ${s.archiviata ? 'arch' : ''}" style="--c:${s.colore}" href="#scheda/${s.id}"><div class="capo"><div><h2>${h(s.nome)}</h2><p class="sotto">${h(t ? 'In turno dalle ' + C.oraRoma(t.inizio) : s.azienda || regolaBreve(s, m))}</p></div><p class="num" style="font-size:34px;line-height:1;font-weight:800">${C.hc(M.tot)}</p></div>${fori(w).replaceAll('<button type="button"', '<span').replaceAll('</button>', '</span>').replace(/ data-fai="[^"]*"/g, '')}<div class="dati">${fraseSett(w).join('')}</div></a>`; };
  return `<div class="testata tutta"><div><h1>Schede</h1><p>Ore di ${h(meseNome(m).toLowerCase())} e settimana in corso.</p></div></div>${l.length > 8 ? `<label class="campo tutta"><span class="sr">Cerca una persona</span><input id="sc-cerca" type="search" placeholder="Cerca tra ${l.length} schede" autocomplete="off"></label>` : ''}<div class="sez griglia tutta" style="gap:14px">${l.map(card).join('')}${capo() ? `<button type="button" class="nuova" data-fai="nuovaScheda">${ic('piu')}Nuova scheda</button><button type="button" class="nuova" data-fai="nuovoProfilo">${ic('chiave')}Nuovo profilo con PIN</button>` : ''}</div>${ar.length ? `<section class="sez tutta"><header><h2>Archivio</h2></header><div class="sez griglia">${ar.map(card).join('')}</div></section>` : ''}`;
};
viste.schede.dopo = (_, v) => { const c = $('#sc-cerca', v); if (c) c.oninput = () => { const q = c.value.trim().toLowerCase(); $$('a.cart', v).forEach(x => { x.hidden = !!q && !$('h2', x).textContent.toLowerCase().includes(q); }); }; };
const regolaBreve = (s, m) => { const r = C.regolaPer(s, m), p = r.paga; return [r.tipo === 'settimana' ? C.hm(r.oreSett) + ' a settimana' : r.tipo === 'giornata' ? 'A giornata' : 'Orario libero', p.modo === 'giorno' && p.base ? C.euro(p.base) + ' al giorno' : p.modo === 'ora' && p.base ? C.euro(p.base) + ' l’ora' : p.modo === 'mese' && p.base ? C.euro(p.base) + ' al mese' : ''].filter(Boolean).join(', '); };

viste.scheda = id => {
  const s = scheda(id); if (!s) { location.hash = '#schede'; return ''; } if (V.s !== id) { V.s = id; ricorda(); }
  const m = V.mese, M = C.calcMese(s, m, D.turno, D.kg), r = M.regola, oggi = C.oggi(), ct = C.controlli(s, m, D.turno).filter(x => x.liv);
  const cal = `<div class="cal" style="--c:${s.colore}"><span class="in">L</span><span class="in">M</span><span class="in">M</span><span class="in">G</span><span class="in">V</span><span class="in">S</span><span class="in">D</span><span class="in" style="text-align:right">Tot</span>${M.sett.map(w => w.righe.map(x => {
    const fuori = !x.g.startsWith(m), cl = [x.err ? 'err' : x.lav ? 'lav' : x.tipo ? 'ass' : '', fuori && 'fuori', x.g === oggi && 'oggi', C.festivo(x.g) && 'fest', x.lav && x.extra && 'ex', x.lav && x.notte && 'nt'].filter(Boolean).join(' ');
    return `<button type="button" class="${cl}" data-fai="giorno:${x.g}" aria-label="${h(giornoLungo(x.g))}${C.festa(x.g) ? ', ' + h(C.festa(x.g)) : ''}: ${x.err ? 'da correggere' : x.lav ? C.hm(x.netto) + (x.extra ? ', extra ' + C.hm(x.extra) : '') + (x.notte ? ', notte ' + C.hm(x.notte) : '') : x.tipo ? C.TIPI[x.tipo] : 'vuoto'}"><span>${+x.g.slice(8)}</span><b>${x.err ? '!' : x.lav ? C.hc(x.netto) : { riposo: 'Rip', ferie: 'Ferie', malattia: 'Mal', permesso: 'Perm' }[x.tipo] || ''}</b></button>`;
  }).join('') + `<div class="tot"><span>${w.tot ? C.hc(w.tot) : ''}</span>${w.extra ? `<small class="su">+${C.hc(w.extra)}</small>` : w.finita && w.manca ? `<small class="giu">−${C.hc(w.manca)}</small>` : ''}</div>`).join('')}</div>`;
  return `<div class="tutta">${indietro('Schede', '#schede')}<section class="schedario">${linguette(s.id)}<div class="cart" style="--c:${s.colore}"><div class="capo"><div><h2 style="font-size:30px">${h(s.nome)}</h2><p class="sotto">${h([s.azienda, s.contratto].filter(Boolean).join(', '))}</p></div></div><div class="dati"><span>${h(regolaBreve(s, m))}</span><span>Notte ${C.ora(r.notteDa)}–${C.ora(r.notteA)}</span></div>${capo() ? `<div class="gr2"><button type="button" class="b vai" data-fai="orePer:${s.id}">${ic('piu')}Metti ore</button><button type="button" class="b chiaro" data-fai="regole:${s.id}">${ic('penna')}Modifica</button></div>` : `<button type="button" class="b vai" data-fai="orePer:${s.id}">${ic('piu')}Metti ore</button>`}</div></section></div>
  <section class="sez">${mesi(m)}${cal}<div class="leg"><span><i style="background:${s.colore}"></i>Lavorato</span><span><i style="background:var(--testo);width:7px;height:7px;border-radius:50%"></i>Pallino a destra: extra</span><span>${ic('notte', 15)}Luna: ore di notte</span></div></section>
  <div class="sez" style="gap:22px;align-content:start"><section class="sez"><header><h2>${h(meseNome(m))}</h2><a href="#conti">Conti completi</a></header>${cifre(s, M)}</section>${ct.length ? `<section class="sez"><header><h2>Da controllare</h2><a href="#controlli">Vedi tutto</a></header><div class="lista">${ct.slice(0, 3).map(x => riga({ t: x.tit, s: Gr(giornoBreve(x.g)) + '. ' + x.txt, fai: 'giorno:' + x.g })).join('')}</div></section>` : ''}</div>`;
};
azioni.orePer = id => { const g = C.oggi(); apriOre({ scheda: id, giorni: [V.mese === g.slice(0, 7) ? g : V.mese + '-01'] }); };
function cifre(s, M) {
  const v = [['Extra', C.hm(M.extra)], ['Notte', C.hm(M.notte)], ['Domeniche e feste', C.hm(M.festive)], M.regola.tipo === 'settimana' ? ['Ore mancanti', C.hm(M.manca)] : ['Giorni lavorati', M.lavorati]]; const as = [['ferie', 'ferie'], ['malattia', 'malattia'], ['permesso', 'permesso'], ['riposo', 'riposo']].filter(([k]) => M[k]).map(([k, n]) => M[k] + ' di ' + n);
  return `<div class="cifre"><div class="uno"><span class="k">Ore lavorate</span><span class="v">${C.hm(M.tot)}</span><small>${M.lavorati} ${M.lavorati === 1 ? 'giorno di lavoro' : 'giorni di lavoro'}${as.length ? ', ' + as.join(', ') : ''}</small></div>${v.map(([k, x]) => `<div><span class="k">${k}</span><span class="v">${x}</span></div>`).join('')}${M.paga.tot ? `<div class="uno"><span class="k">Guadagno indicativo</span><span class="v">${C.euro(M.paga.tot)}</span>${fraseraPaga(M.paga)}</div>` : ''}</div>`;
}
const fraseraPaga = p => { const l = [['base', p.base], ['extra', p.extra], ['notte', p.notte], ['festivi', p.festivo], ['al kg', p.kg]].filter(x => x[1]); return l.length > 1 ? `<small>${l.map(x => x[0] + ' ' + C.euro(x[1])).join(' + ')}</small>` : ''; };

/* ---------- foglio scheda: nuova / modifica ---------- */
azioni.nuovaScheda = () => apriScheda(null); azioni.regole = id => apriScheda(id);
function apriScheda(id) {
  const n = tutte().length, s = id ? scheda(id) : { nome: '', azienda: '', contratto: '', note: '', colore: C.COLORI.find(c => !tutte().some(x => x.colore === c)) || C.COLORI[n % C.COLORI.length], ordine: n, archiviata: false, regole: [], preferiti: [], kg: { attivo: false, tariffe: [10, 20] } }, m = id ? V.mese : C.oggi().slice(0, 7), r = C.regolaPer(s, m), num = (c, z = 100) => c ? String(c / z).replace('.', ',') : '';
  const o = { nome: s.nome, azienda: s.azienda, contratto: s.contratto, note: s.note, colore: s.colore, tipo: r.tipo, ore: num(r.oreSett, 60), giorni: r.giorniSett, nda: C.ora(r.notteDa), na: C.ora(r.notteA), modo: r.paga.modo, base: num(r.paga.base), extra: r.paga.extra || '', notte: r.paga.notte || '', festivo: r.paga.festivo || '', oraExtra: num(r.paga.oraExtra), kg: s.kg?.attivo || false, tariffe: (s.kg?.tariffe || [10, 20]).map(x => (x / 100).toFixed(2).replace('.', ',')).join(' e '), vale: 'mese', preferiti: [...(s.preferiti || [])], ittico: D.accesso[id]?.ittico === true };
  const c = (k, nome, attr = '', unita) => `<label class="campo">${nome}${unita ? `<span class="unita"><input data-c="${k}" value="${h(o[k])}" ${attr}><span>${unita}</span></span>` : `<input data-c="${k}" value="${h(o[k])}" ${attr}>`}</label>`, dec = 'inputmode="decimal" autocomplete="off"';
  const tre = (k, l) => `<div class="tre" role="group">${l.map(([v, t]) => `<button type="button" aria-pressed="${o[k] === v}" data-sc="${k}|${v}">${t}</button>`).join('')}</div>`;
  const F = foglio({ disegna: () => ({ tit: id ? 'Scheda di ' + s.nome : 'Nuova scheda', corpo: `
    <div class="sez">${c('nome', 'Nome', 'maxlength="40" autocomplete="off" placeholder="Chi lavora"')}<div class="colori" role="group" aria-label="Colore">${C.COLORI.map(k => `<button type="button" style="--c:${k}" aria-pressed="${o.colore === k}" aria-label="Colore ${k}" data-sc="colore|${k}"></button>`).join('')}</div></div>
    ${!id && n ? `<label class="campo">Copia le regole da<select data-copia><option value="">Nessuna: parto da zero</option>${tutte().map(x => `<option value="${x.id}">${h(x.nome)}</option>`).join('')}</select></label>` : ''}
    <div class="sez"><h3>Orario</h3>${tre('tipo', [['settimana', 'A settimana'], ['giornata', 'A giornata'], ['libero', 'Libero']])}${o.tipo === 'settimana' ? `<div class="scelte a-capo">${['40', '38', '30', '24', '20'].map(x => `<button type="button" class="ch num" aria-pressed="${o.ore === x}" data-sc="ore|${x}">${x} h</button>`).join('')}</div><div class="gr2">${c('ore', 'Ore a settimana', dec, 'ore')}<label class="campo">Giorni a settimana<select data-c="giorni">${[1, 2, 3, 4, 5, 6, 7].map(x => `<option ${+o.giorni === x ? 'selected' : ''}>${x}</option>`).join('')}</select></label></div>` : ''}
    <div class="gr2"><label class="campo">Notte dalle<input type="time" data-c="nda" value="${o.nda}"></label><label class="campo">Notte alle<input type="time" data-c="na" value="${o.na}"></label></div></div>
    <div class="sez"><h3>Paga</h3>${tre('modo', [['no', 'Niente'], ['ora', 'A ora'], ['giorno', 'A giorno'], ['mese', 'Al mese']])}${o.modo === 'no' ? '' : `${c('base', { ora: 'Paga all’ora', giorno: 'Paga a giornata', mese: 'Paga al mese' }[o.modo], dec, '€')}${o.modo === 'ora' ? `<div class="gr2">${c('extra', 'In più sugli extra', dec, '%')}${c('notte', 'In più di notte', dec, '%')}${c('festivo', 'In più nei festivi', dec, '%')}</div>` : o.modo === 'mese' ? c('oraExtra', 'Valore di un’ora extra', dec, '€') : ''}<p class="nota">Serve per una stima: non è una busta paga.</p>`}</div>
    ${id ? `<label class="campo">Le regole di orario e paga valgono<select data-c="vale"><option value="mese" ${o.vale === 'mese' ? 'selected' : ''}>da ${h(meseNome(m).toLowerCase())} in poi</option><option value="sempre" ${o.vale === 'sempre' ? 'selected' : ''}>da sempre, anche per i mesi passati</option></select></label>` : ''}
    <details class="tab" ${o.azienda || o.contratto || o.kg || o.note ? 'open' : ''}><summary>Azienda, contratto, guadagni al kg</summary><div class="sez" style="gap:15px">${c('azienda', 'Azienda', 'maxlength="80"')}${c('contratto', 'Contratto', 'maxlength="160" placeholder="Es. CCNL Commercio, part time"')}<label class="campo">Note<textarea data-c="note" maxlength="1000">${h(o.note)}</textarea></label><label class="levetta"><span>Guadagni al kg<small>Per chi è pagato anche sui chili venduti</small></span><input type="checkbox" data-c="kg" ${o.kg ? 'checked' : ''}></label>${o.kg ? c('tariffe', 'Tariffe in euro al kg', 'placeholder="0,10 e 0,20"') : ''}</div></details>
    ${o.preferiti.length ? `<div class="sez"><h3>Orari preferiti</h3><div class="lista" style="background:var(--piano2)">${o.preferiti.map((p, i) => `<div><span class="t"><b class="num">${p.da}–${p.a}</b><span>${h(p.nome || (p.pausa ? 'Pausa ' + p.pausa + ' min' : 'Senza pausa'))}</span></span><button type="button" class="tondo" data-sc="pref|${i}" aria-label="Togli">${ic('x', 20)}</button></div>`).join('')}</div></div>` : ''}
    <label class="levetta"><span>Vede la sezione Ittico<small>Aste, lotti, prezzi e clienti del pesce</small></span><input type="checkbox" data-c="ittico" ${o.ittico ? 'checked' : ''}></label>
    ${id ? `<div class="fila"><button type="button" class="b linea" data-sc="arch|">${s.archiviata ? 'Riporta tra le attive' : 'Archivia'}</button><button type="button" class="b rosso" data-sc="via|">${ic('cestino')}Elimina</button></div>` : ''}<p class="err" role="alert"></p>`,
    piede: `<button type="button" class="b pieno" data-sc="salva|">${id ? 'Salva' : 'Crea la scheda'}</button>` }) });
  const errore = t => { const e = $('.err', F.d); e.textContent = t; e.scrollIntoView({ block: 'nearest' }); };
  F.d.addEventListener('input', e => { const k = e.target.dataset.c; if (k) o[k] = e.target.type === 'checkbox' ? e.target.checked : e.target.value; });
  F.d.addEventListener('change', e => { if (e.target.dataset.c === 'kg') F.ridisegna(); if (e.target.dataset.copia !== undefined && e.target.value) { const x = scheda(e.target.value), q = C.regolaPer(x, m); Object.assign(o, { azienda: x.azienda, contratto: x.contratto, tipo: q.tipo, ore: num(q.oreSett, 60), giorni: q.giorniSett, nda: C.ora(q.notteDa), na: C.ora(q.notteA), modo: q.paga.modo, base: num(q.paga.base), extra: q.paga.extra || '', notte: q.paga.notte || '', festivo: q.paga.festivo || '', oraExtra: num(q.paga.oraExtra) }); F.ridisegna(); } });
  F.d.addEventListener('click', async e => {
    const b = e.target.closest('[data-sc]'); if (!b) return; const [k, v] = b.dataset.sc.split('|');
    if (k === 'pref') { o.preferiti.splice(+v, 1); return F.ridisegna(); }
    if (k === 'arch') { const { id: _, ...x } = scheda(id); scrivi(['scheda', id, { ...x, archiviata: !x.archiviata }]); F.chiudi(); return avviso(x.archiviata ? 'Scheda di nuovo attiva.' : 'Scheda archiviata: le ore restano.'); }
    if (k === 'via') { const q = Object.values(D.turno).filter(t => t.scheda === id).length; if (await chiedi({ tit: 'Elimino la scheda di ' + s.nome + '?', txt: q ? 'Vanno via anche ' + q + (q === 1 ? ' giornata segnata.' : ' giornate segnate.') + ' Se vuoi conservarle, usa Archivia.' : 'La scheda è vuota.', si: 'Elimina', male: true })) { F.chiudi(); scrivi(['scheda', id, null]); if (V.s === id) V.s = ''; ricorda(); location.hash = '#schede'; avviso('Scheda eliminata.'); } return; }
    if (k !== 'salva') { o[k] = v; return F.ridisegna(); }
    const nome = o.nome.trim(); if (!nome) return errore('Scrivi il nome.'); const oreS = numero(o.ore), P = x => { const z = numero(x || '0'); return Number.isFinite(z) ? z : NaN; };
    if (o.tipo === 'settimana' && !(oreS > 0 && oreS <= 168)) return errore('Controlla le ore a settimana.'); if (!C.okOra(o.nda) || !C.okOra(o.na) || o.nda === o.na) return errore('Controlla l’orario di notte.'); if (o.modo !== 'no' && !(P(o.base) > 0)) return errore('Scrivi l’importo della paga.'); if ([o.extra, o.notte, o.festivo, o.oraExtra].some(x => Number.isNaN(P(x)))) return errore('Controlla le percentuali e gli importi.');
    const tf = o.tariffe.split(/\s+e\s+|;|\s+/).map(x => Math.round(numero(x) * 100)).filter(x => x > 0); if (o.kg && !tf.length) return errore('Scrivi almeno una tariffa al kg.');
    const nuova = { tipo: o.tipo, oreSett: o.tipo === 'settimana' ? Math.round(oreS * 60) : r.oreSett, giorniSett: +o.giorni, notteDa: C.min(o.nda), notteA: C.min(o.na), paga: { modo: o.modo, base: Math.round(P(o.base) * 100), extra: P(o.extra), notte: P(o.notte), festivo: P(o.festivo), oraExtra: Math.round(P(o.oraExtra) * 100) } };
    const { dal: _d, ...vecchia } = r; let regole = s.regole?.length ? structuredClone(s.regole) : []; const K = x => JSON.stringify([x.tipo, x.oreSett, x.giorniSett, x.notteDa, x.notteA, x.paga.modo, x.paga.base, x.paga.extra, x.paga.notte, x.paga.festivo, x.paga.oraExtra]);
    if (!regole.length) regole = [{ dal: '0000-00', ...nuova }]; else if (K(nuova) !== K(vecchia)) regole = o.vale === 'sempre' ? [{ dal: '0000-00', ...nuova }] : [...regole.filter(x => x.dal < m), { dal: m, ...nuova }];
    const nid = id || uid(); scrivi(['scheda', nid, { nome, azienda: o.azienda.trim(), contratto: o.contratto.trim(), note: o.note, colore: o.colore, ordine: s.ordine, archiviata: s.archiviata, regole, preferiti: o.preferiti, kg: { attivo: o.kg, tariffe: tf.length ? tf : [10, 20] } }]); if (o.ittico !== (D.accesso[nid]?.ittico === true)) scrivi(['accesso', nid, { scheda: nid, ittico: o.ittico }]);
    V.s = nid; ricorda(); F.chiudi(); vibra(); avviso(id ? 'Scheda aggiornata.' : 'Scheda di ' + nome + ' creata.'); if (!id) location.hash = '#oggi'; disegna();
  });
  if (!id) $('[data-c=nome]', F.d).focus();
}

/* ---------- Conti ---------- */
viste.conti = () => {
  const l = attive(), s = corrente(); if (!s) return benvenuto(); const m = V.mese, T = V.tutte && l.length > 1;
  const testa = `<div class="testata tutta"><h1>Conti</h1></div><div class="sez tutta">${mesi(m)}${sceltaSchede({ con: l.length > 1 ? `<button type="button" class="ch" aria-pressed="${T}" data-fai="tutte">Tutte</button>` : '', sel: T ? '' : s.id, fai: 'schedaC' })}</div>`;
  if (T) {
    const R0 = l.map(x => ({ x, M: C.calcMese(x, m, D.turno, D.kg) })), mx = Math.max(1, ...R0.map(r => r.M.tot)), S = k => R0.reduce((a, r) => a + r.M[k], 0), euroT = R0.reduce((a, r) => a + r.M.paga.tot, 0);
    return testa + `<section class="sez tutta"><div class="cifre"><div class="uno"><span class="k">Ore di tutta la squadra</span><span class="v">${C.hm(S('tot'))}</span></div><div><span class="k">Extra</span><span class="v">${C.hm(S('extra'))}</span></div><div><span class="k">Notte</span><span class="v">${C.hm(S('notte'))}</span></div>${euroT ? `<div class="uno"><span class="k">Costo indicativo</span><span class="v">${C.euro(euroT)}</span></div>` : ''}</div></section><section class="sez tutta"><header><h2>Persona per persona</h2></header><div class="lista">${R0.map(({ x, M }) => `<button type="button" data-fai="schedaC:${x.id}"><span class="t" style="gap:7px"><b>${h(x.nome)}</b><span style="display:block;height:10px;border-radius:0 4px 4px 0;width:${Math.max(1, M.tot / mx * 100)}%;background:${x.colore};box-shadow:inset 0 0 0 1px #0002"></span><span>${[M.lavorati + (M.lavorati === 1 ? ' giorno' : ' giorni'), M.extra && C.hm(M.extra) + ' extra', M.notte && C.hm(M.notte) + ' di notte'].filter(Boolean).join(', ')}</span></span><span class="d num">${C.hm(M.tot)}${M.paga.tot ? `<small>${C.euro(M.paga.tot)}</small>` : ''}</span></button>`).join('')}</div></section><section class="sez tutta"><button type="button" class="b" data-fai="pdfTutte">${ic('doc')}PDF di tutte le schede</button></section>`;
  }
  const M = C.calcMese(s, m, D.turno, D.kg), a = m.slice(0, 4), an = Array.from({ length: 12 }, (_, i) => { const k = a + '-' + C.DUE(i + 1); return { k, t: C.calcMese(s, k, D.turno).tot }; }), totA = an.reduce((x, y) => x + y.t, 0);
  return testa + `<section class="sez">${cifre(s, M)}</section>
  <section class="sez"><header><h2>Settimane</h2></header><div class="quadro">${grafSett(M)}</div><div class="lista">${M.sett.map(w => `<button type="button" data-fai="sett:${w.giorni[0]}"><span class="t"><b>${sett2(w)}</b><span class="stato ${w.stato}">${C.STATI[w.stato]}</span></span><span class="d num">${C.hm(w.tot)}<small>${w.extra ? '+' + C.hm(w.extra) : w.manca && w.finita ? '−' + C.hm(w.manca) : w.ob ? 'di ' + C.hm(w.ob) : ''}</small></span></button>`).join('')}</div></section>
  <section class="sez"><header><h2>Anno ${a}</h2><span class="muto num">${C.hm(totA)}</span></header><div class="quadro">${grafAnno(an, m)}</div></section>
  <section class="sez"><header><h2>Manda o salva</h2></header><div class="gr2"><button type="button" class="b pieno" data-fai="pdf">${ic('doc')}PDF</button><button type="button" class="b" data-fai="whatsapp">${ic('manda')}WhatsApp</button><button type="button" class="b" data-fai="csv">${ic('giuso')}Excel</button><button type="button" class="b" data-fai="word">${ic('doc')}Word</button><button type="button" class="b" data-fai="csvSett">${ic('giuso')}Settimane</button><button type="button" class="b" data-fai="ics">${ic('cal')}Calendario</button></div>${M.regola.paga.modo !== 'no' || M.paga.kg ? `<label class="levetta"><span>Metti anche i guadagni<small>In PDF, Word e WhatsApp</small></span><input type="checkbox" id="con-paga" ${V.paga ? 'checked' : ''}></label>` : ''}</section>`;
};
const sett2 = w => { const [a, b] = [w.giorni[0], w.giorni[6]].map(g => C.data(g)); return a.getMonth() === b.getMonth() ? `${a.getDate()}–${b.getDate()} ${b.toLocaleDateString('it-IT', { month: 'long' })}` : `${a.getDate()} ${a.toLocaleDateString('it-IT', { month: 'short' })} – ${b.getDate()} ${b.toLocaleDateString('it-IT', { month: 'short' })}`; };
function grafSett(M) {
  const W = 340, H = 190, su = 24, giu = 26, n = M.sett.length, ob = M.regola.tipo === 'settimana' ? M.regola.oreSett : 0, mx = Math.max(ob * 1.12, ...M.sett.map(w => w.tot), 60), P = H - su - giu, y = v => su + P - v / mx * P, L = W / n, b = 24, alto = (x, a, z, col) => `<path d="M${x} ${z}V${a + 4}a4 4 0 0 1 4-4h${b - 8}a4 4 0 0 1 4 4V${z}Z" fill="${col}"/>`;
  return `<div class="leg"><span><i style="background:var(--ord)"></i>Ore normali</span><span><i style="background:var(--ext)"></i>Extra</span>${ob ? `<span><i class="tr"></i>Previste ${C.hm(ob)}</span>` : ''}</div><div class="graf"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Ore per settimana"><line x1="0" x2="${W}" y1="${su + P + .5}" y2="${su + P + .5}" stroke="var(--riga)"/>${ob ? `<line x1="0" x2="${W}" y1="${y(ob)}" y2="${y(ob)}" stroke="var(--testo2)" stroke-width="1.5" stroke-dasharray="6 4"/>` : ''}${M.sett.map((w, i) => { const x = L * i + L / 2 - b / 2, nr = w.tot - w.extra, y0 = su + P, y1 = y(nr), cima = (w.tot ? Math.min(y(w.tot), y1 - (w.extra ? 7 : 0), y0 - 5) : y0) - 7, vy = ob && cima > y(ob) - 4 && cima < y(ob) + 15 ? y(ob) - 6 : cima; return `<g class="col" tabindex="0" data-punta="${h('<b>' + sett2(w) + '</b><br>Normali ' + C.hm(nr) + '<br>Extra ' + C.hm(w.extra) + '<br>Notte ' + C.hm(w.notte))}" aria-label="${sett2(w)}: ${C.hm(w.tot)}"><rect class="t" x="${L * i + 2}" y="0" width="${L - 4}" height="${H}" rx="10" fill="transparent"/>${w.tot ? (w.extra ? `<rect x="${x}" y="${y1}" width="${b}" height="${y0 - y1}" fill="var(--ord)"/>` + alto(x, Math.min(y(w.tot), y1 - 7), y1 - 2, 'var(--ext)') : alto(x, Math.min(y1, y0 - 5), y0, 'var(--ord)')) : ''}<text class="val" x="${x + b / 2}" y="${vy}" text-anchor="middle">${w.tot ? C.hc(w.tot) : ''}</text><text x="${x + b / 2}" y="${H - 7}" text-anchor="middle">${+w.giorni[0].slice(8)}/${+w.giorni[0].slice(5, 7)}</text></g>`; }).join('')}</svg></div>`;
}
function grafAnno(an, m) {
  const W = 340, H = 150, su = 20, giu = 22, mx = Math.max(60, ...an.map(x => x.t)), P = H - su - giu, L = W / 12, b = 17; if (!an.some(x => x.t)) return '<p class="nota">Ancora nessuna ora segnata quest’anno.</p>';
  return `<div class="graf"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Ore per mese"><line x1="0" x2="${W}" y1="${su + P + .5}" y2="${su + P + .5}" stroke="var(--riga)"/>${an.map((x, i) => { const X = L * i + L / 2 - b / 2, hh = x.t ? Math.max(6, x.t / mx * P) : 0, Y = su + P - hh, q = x.k === m; return `<g class="col" tabindex="0" data-fai="vaiMese:${x.k}" data-punta="${h('<b>' + meseNome(x.k) + '</b><br>' + C.hm(x.t))}" aria-label="${meseNome(x.k)}: ${C.hm(x.t)}"><rect class="t" x="${L * i}" y="0" width="${L}" height="${H}" rx="8" fill="transparent"/>${hh ? `<path d="M${X} ${su + P}V${Y + 4}a4 4 0 0 1 4-4h${b - 8}a4 4 0 0 1 4 4V${su + P}Z" fill="var(--ord)" ${q ? '' : 'opacity=".5"'}/>` : ''}${q && x.t ? `<text class="val" x="${X + b / 2}" y="${Y - 6}" text-anchor="middle">${Math.round(x.t / 60)}h</text>` : ''}<text x="${X + b / 2}" y="${H - 5}" text-anchor="middle" ${q ? 'style="fill:var(--testo);font-weight:740"' : ''}>${'GFMAMGLASOND'[i]}</text></g>`; }).join('')}</svg></div>`;
}
azioni.sett = g => { const s = corrente(); foglio({ disegna: () => { const w = settDi(s, g); return { tit: sett2(w), corpo: `<div class="totale"><b>${C.hm(w.tot)}</b><span class="stato ${w.stato}">${C.STATI[w.stato]}</span></div><div class="lista" style="background:var(--piano2)">${w.righe.map(x => riga({ t: Gr(C.data(x.g).toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric' })), s: x.turni.map(etichetta).join(' + ') || 'Vuoto', d: x.lav ? `<span class="num">${C.hm(x.netto)}</span>` : '', fai: 'chiudiE:giorno:' + x.g })).join('')}</div>` }; } }); };
azioni.tutte = () => { V.tutte = true; ricorda(); disegna(); }; azioni.schedaC = id => { V.tutte = false; V.s = id; ricorda(); disegna(); }; azioni.vaiMese = k => { V.mese = k; disegna(); };
const conCorrente = f => async () => { try { await f(corrente(), V.mese, D.turno, D.kg, !!V.paga); } catch (e) { avviso(e.message || 'Non ci sono riuscito.', { male: true }); } };
Object.assign(azioni, { pdf: conCorrente(E.filePdf), csv: conCorrente(E.fileCsv), csvSett: conCorrente(E.fileSettimane), word: conCorrente(E.fileWord), ics: conCorrente(E.fileCalendario), whatsapp: conCorrente((...a) => { open('https://wa.me/?text=' + encodeURIComponent(E.testo(...a)), '_blank', 'noopener'); }), pdfTutte: async () => { for (const s of attive()) try { await E.filePdf(s, V.mese, D.turno, D.kg, false); } catch (e) { return avviso(e.message, { male: true }); } } });

/* ---------- struttura e navigazione ---------- */
const VOCI = [['oggi', 'Oggi', 'oggi'], ['schede', 'Schede', 'schede'], null, ['conti', 'Conti', 'conti'], ['ittico', 'Ittico', 'pesce'], ['altro', 'Altro', 'altro']], CASA = { ittico: 'ittico', scheda: 'schede', oggi: 'oggi', schede: 'schede', conti: 'conti' };
const via = () => { const [n, ...a] = location.hash.slice(1).split('/'); return [viste[n] ? n : 'oggi', a.join('/')]; };
let ultima = '', sporca = false;
const scrivendo = () => { const a = document.activeElement; return a && $('#vista')?.contains(a) && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) && !['checkbox', 'month'].includes(a.type); };
export function disegna(forza) {
  if (!D.token) return porta(); const [n, a] = via(), chiave = n + '/' + a;
  if (!R.classList.contains('dentro')) { R.className = 'dentro'; R.innerHTML = `<header class="cima"><span class="marchio"><img src="/img/icona.svg" alt=""><span>Dama <b>Work</b></span></span><span class="spazio"></span><button type="button" class="nuvola" data-fai="sincOra"><i></i><span></span></button><button type="button" class="ins-au" data-insieme="audio"></button><button type="button" class="ins-av" data-insieme="profilo"></button></header><nav class="barra" aria-label="Menu"></nav><main id="vista"></main>`; }
  const it = vedeIttico(), nav = $('.barra'); if (nav.dataset.i !== String(it)) { nav.dataset.i = it; nav.innerHTML = VOCI.filter(v => !v || v[0] !== 'ittico' || it).map(v => v ? `<a href="#${v[0]}" data-v="${v[0]}">${ic(v[2])}<span>${v[1]}</span></a>` : `<button type="button" class="piu" data-fai="ore"><span>${ic('piu', 30)}</span>Metti ore</button>`).join(''); }
  if (!forza && chiave === ultima && scrivendo()) { sporca = true; return nuvola(); } sporca = false;
  const v = $('#vista'), y = scrollY, stessa = chiave === ultima, fuoco = stessa && document.activeElement?.id; v.innerHTML = viste[n](a); v.className = ['oggi', 'scheda', 'conti', 'ittico'].includes(n) && !(n === 'conti' && V.tutte && attive().length > 1) ? 'due' : ''; ultima = chiave; v.dataset.v = CASA[n] || 'altro'; window.Insieme.disegna();
    viste[n].dopo?.(a, v, stessa); $$('.barra [data-v]').forEach(x => { x.dataset.v === (CASA[n] || 'altro') ? x.setAttribute('aria-current', 'page') : x.removeAttribute('aria-current'); }); const al = $('.barra [data-v=altro]'), q = nonLetti(); $('.pallino', al)?.remove(); if (q) al.insertAdjacentHTML('beforeend', `<span class="pallino" aria-label="${q} messaggi nuovi">${q > 99 ? '99+' : q}</span>`); if (!stessa) scrollTo(0, 0); else { if (scrollY !== y) scrollTo(0, y); if (fuoco) document.getElementById(fuoco)?.focus({ preventScroll: true }); } $('.linguette [aria-selected=true]', v)?.scrollIntoView({ block: 'nearest', inline: 'nearest' }); nuvola(); document.title = 'Dama Work'; try { q ? navigator.setAppBadge?.(q) : navigator.clearAppBadge?.(); } catch {}
}
function nuvola() { const n = $('.nuvola'); if (!n) return; const c = D.coda.length, s = D.pieno ? 'errore' : D.stato; n.dataset.s = s; $('span', n).textContent = D.pieno ? 'Memoria piena' : s === 'ok' ? 'Salvato' : s === 'invio' ? 'Salvo…' : s === 'offline' ? (c ? c + ' da inviare' : 'Senza rete') : s === 'errore' ? 'Riprovo' : 'Collego…'; }
azioni.sincOra = async () => { await sinc(); avviso(D.stato === 'ok' ? 'Tutto salvato in cloud.' : D.stato === 'offline' ? 'Senza rete: le ore restano qui e partono da sole.' : 'Riprovo tra poco.'); };
azioni.scheda = id => { V.s = id; ricorda(); if (via()[0] === 'scheda') location.replace('#scheda/' + id); else disegna(true); };
azioni.mese = n => { V.mese = C.piuMesi(V.mese, +n); disegna(true); };
azioni.chiudi = () => inCima()?.chiudi();
document.addEventListener('click', e => { const b = e.target.closest('[data-fai]'); if (!b || b.disabled) return; const s = b.dataset.fai, i = s.indexOf(':'), n = i < 0 ? s : s.slice(0, i); if (azioni[n]) { e.preventDefault(); Promise.resolve(azioni[n](i < 0 ? '' : s.slice(i + 1), b, e)).catch(x => { console.error(x); avviso(x.message || 'Qualcosa non ha funzionato.', { male: true }); }); } });
document.addEventListener('change', e => { if (e.target.id === 'mese' && C.okMese(e.target.value)) { V.mese = e.target.value; disegna(true); } if (e.target.id === 'con-paga') V.paga = e.target.checked; });
document.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches?.('g[data-fai]')) { e.preventDefault(); e.target.dispatchEvent(new MouseEvent('click', { bubbles: true })); } });
document.addEventListener('focusout', () => setTimeout(() => { if (sporca && !scrivendo()) disegna(); }, 150));
addEventListener('hashchange', () => { if (location.hash === '#ore') { history.replaceState(null, '', '#oggi'); disegna(); return azioni.ore(''); } disegna(true); });
/* etichette del grafico al tocco e al passaggio */
const punta = e => { const g = e.target.closest?.('[data-punta]'); $$('.punta').forEach(x => x.remove()); if (!g) return; const c = g.closest('.graf'), r = g.getBoundingClientRect(), q = c.getBoundingClientRect(), p = document.createElement('div'); p.className = 'punta'; p.innerHTML = g.dataset.punta; c.append(p); const w = p.offsetWidth / 2; p.style.left = Math.max(w - 6, Math.min(q.width - w + 6, r.left - q.left + r.width / 2)) + 'px'; p.style.top = Math.max(6, r.top - q.top + 4) + 'px'; };
for (const t of ['pointerover', 'focusin']) document.addEventListener(t, punta);

/* ---------- ingresso con PIN ---------- */
let messaggio = '', guardia = 0;
function porta(vista) {
  if (vista !== 'pin' && richiesta()) return portaAttesa();
  ultima = ''; R.className = ''; document.documentElement.style.overflow = ''; let pin = '', fermo = false, resta = true;
  R.innerHTML = `<main class="porta"><div class="su"><img src="/img/logo-scuro.svg" alt="Dama Work"><p>Scrivi il tuo PIN</p><div class="punti" aria-hidden="true">${'<i></i>'.repeat(6)}</div><p class="err" role="alert">${h(messaggio)}</p></div><div class="giu"><div class="tasti">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `<button type="button" data-n="${n}">${n}</button>`).join('')}<span></span><button type="button" data-n="0">0</button><button type="button" class="v" data-n="x" aria-label="Cancella">${ic('canc', 28)}</button></div><label class="levetta"><span>Resta collegato</span><input type="checkbox" checked></label><button type="button" class="b chiaro largo" data-fai="profilo">${richiesta() ? 'La mia richiesta' : 'Non hai un profilo? Crealo'}</button>${window.Insieme.piede()}</div></main>`; messaggio = '';
  const p = $('.punti'), er = $('.porta .err'); $('.porta input').onchange = e => { resta = e.target.checked; };
  const segna = () => $$('i', p).forEach((x, i) => x.classList.toggle('si', i < pin.length));
  const batti = async k => { if (fermo) return; if (k === 'x') pin = pin.slice(0, -1); else if (pin.length < 6) { pin += k; vibra(8); } er.textContent = ''; segna(); if (pin.length < 6) return; fermo = true; try { await entra(pin, resta); location.hash = location.hash || '#oggi'; if (!D.ultimo && D.stato !== 'ok') avviso('Entrato. Scarico i dati appena torna la rete.'); disegna(); } catch (e) { p.classList.add('no'); vibra([40, 40, 40]); er.textContent = e.message; setTimeout(() => { p.classList.remove('no'); pin = ''; fermo = false; segna(); }, 450); } };
  $('.tasti').onclick = e => { const b = e.target.closest('[data-n]'); if (b) batti(b.dataset.n); }; porta.tasto = batti;
}
/* chi non ha un profilo: sceglie nome e PIN, il responsabile conferma e il telefono entra da solo */
function portaProfilo() {
  porta.tasto = null; ultima = ''; R.className = ''; document.documentElement.style.overflow = ''; const attr = 'type="password" inputmode="numeric" maxlength="6" autocomplete="new-password"';
  R.innerHTML = `<main class="porta nuovo"><form novalidate><img src="/img/logo-scuro.svg" alt="Dama Work"><h1>Crea il tuo profilo</h1><label class="campo">Come ti chiami?<input id="pf-nome" maxlength="40" autocomplete="name" autocapitalize="words" placeholder="Nome e cognome"></label><label class="campo">Scegli un PIN di 6 cifre<input id="pf-pin" ${attr}></label><label class="campo">Ripeti il PIN<input id="pf-pin2" ${attr}></label><p class="err" role="alert"></p><button class="b pieno largo">Crea il profilo</button><button type="button" class="b chiaro largo" data-fai="profiloPin">Ho già un PIN</button><div class="dice">Il responsabile riceve la richiesta e la conferma. Vedrai solo le tue ore e la chat della squadra.</div></form></main>`;
  const f = $('.porta form'), er = $('.err', f), v = i => $('#pf-' + i, f).value.trim(); f.oninput = () => { er.textContent = ''; };
  f.onsubmit = async e => {
    e.preventDefault(); const nome = v('nome'), pin = v('pin'), no = (t, i) => { er.textContent = t; $('#pf-' + i, f).focus(); };
    if (nome.length < 2) return no('Scrivi il tuo nome.', 'nome'); if (!/^\d{6}$/.test(pin)) return no('Il PIN deve avere 6 cifre.', 'pin'); if (pin !== v('pin2')) return no('I due PIN sono diversi.', 'pin2');
    const b = $('.pieno', f); b.disabled = true; try { await chiediProfilo(nome, pin); vibra([20, 40, 20]); portaAttesa(); } catch (x) { er.textContent = x.message; b.disabled = false; }
  };
}
function portaAttesa() {
  const x = richiesta(); if (!x) return porta('pin'); porta.tasto = null; ultima = ''; R.className = ''; document.documentElement.style.overflow = '';
  R.innerHTML = `<main class="porta nuovo"><div class="su"><img src="/img/logo-scuro.svg" alt="Dama Work"><h1>Ci siamo quasi, ${h(x.nome.split(' ')[0])}!</h1><div class="aspetta" aria-hidden="true"><i></i><i></i><i></i></div><div class="dice">Il tuo profilo aspetta la conferma del responsabile. Appena arriva entri da solo: puoi anche chiudere l’app.</div></div><div class="sotto3"><button type="button" class="b pieno largo" data-fai="profiloOra">Controlla ora</button><button type="button" class="b chiaro largo" data-fai="profiloPin">Ho già un PIN</button><button type="button" class="b chiaro largo" data-fai="profiloVia">Annulla la richiesta</button></div></main>`;
  clearInterval(guardia); guardia = setInterval(() => vediProfilo(), 5000);
}
async function vediProfilo(tocco) {
  if (D.token || !richiesta()) return clearInterval(guardia); if (document.hidden && !tocco) return; let s;
  try { s = await controllaProfilo(); } catch (e) { if (tocco) avviso(e.message, { male: true }); return; }
  if (s === 'attesa') { if (tocco) avviso('Ancora in attesa. Avvisa il responsabile.'); return; } clearInterval(guardia);
  if (s === 'ok') { location.hash = '#oggi'; disegna(true); avviso('Benvenuto! Il tuo profilo è attivo.'); } else { messaggio = 'La richiesta non è stata accettata. Parla con il responsabile.'; porta('pin'); }
}
Object.assign(azioni, { profilo: () => richiesta() ? portaAttesa() : portaProfilo(), profiloPin: () => porta('pin'), profiloOra: () => vediProfilo(true), profiloVia: async () => { if (!await chiedi({ tit: 'Annulli la richiesta?', txt: 'Potrai farne un’altra quando vuoi.', si: 'Annulla la richiesta', no: 'Tienila', male: true })) return; clearInterval(guardia); await controllaProfilo(true); disegna(true); } });
azioni.porta = () => { if (!D.token) porta('pin'); };
document.addEventListener('visibilitychange', () => { if (!document.hidden && !D.token && richiesta()) vediProfilo(); });
document.addEventListener('keydown', e => { if (!D.token && porta.tasto && !e.ctrlKey && !e.metaKey) { if (/^\d$/.test(e.key)) porta.tasto(e.key); else if (e.key === 'Backspace') porta.tasto('x'); } });

/* ---------- aggiornamenti automatici ---------- */
let nuova = '';
export async function aggiorna(subito) {
  if (!nuova || (!subito && (aperti() || scrivendo() || D.coda.length || document.hidden))) return;
  try { const [v, t] = (sessionStorage.getItem('dw.agg') || '|0').split('|'); if (!subito && v === nuova && Date.now() - t < 120000) return; sessionStorage.setItem('dw.agg', nuova + '|' + Date.now()); } catch {}
  const v = nuova; nuova = ''; const r = await navigator.serviceWorker?.getRegistration().catch(() => null);
  if (r) await Promise.race([new Promise(ok => { navigator.serviceWorker.addEventListener('controllerchange', ok, { once: true }); r.update().catch(ok); }), new Promise(ok => setTimeout(ok, 12000))]); if (aperti() || scrivendo()) { nuova = v; return; } location.reload();
}
export const versioneNuova = () => nuova;
setInterval(aggiorna, 4000);
quando(m => {
  if (m?.versione) { if (m.versione !== document.body.dataset.versione && !document.body.dataset.versione.startsWith('__')) nuova = m.versione; return; }
  if (m?.uscito !== undefined) { messaggio = m.uscito; while (inCima()) { const f = inCima(); f.chiudi(); if (inCima() === f) break; } return porta(); }
  if (m?.rifiutati) return avviso('Modifica non salvata: ' + m.rifiutati[0].perche + '.', { male: true });
  if (!D.token) return; if (m === 'stato') return nuvola(); disegna();
});
setInterval(() => {
  const o = $('#orologio'); if (o) o.textContent = new Date().toLocaleTimeString('it-IT', { timeZone: 'Europe/Rome' }); const c = $('#cron'), t = c && D.timbro[corrente()?.id]; if (t) c.innerHTML = C.hc(Math.floor(C.durataTimbro(t) / 6e4)) + `<small>:${C.DUE(Math.floor(C.durataTimbro(t) / 1000) % 60)}</small>`;
}, 1000);
let giorno = C.oggi(); setInterval(() => { if (C.oggi() !== giorno) { giorno = C.oggi(); V.mese = giorno.slice(0, 7); disegna(); } }, 20000);

carica(); if (location.hash === '#ore') { history.replaceState(null, '', '#oggi'); disegna(); if (D.token) azioni.ore(''); } else disegna(); if (D.token) sinc();
if ('serviceWorker' in navigator) { navigator.serviceWorker.register('/sw.js').catch(() => {}); navigator.serviceWorker.addEventListener('message', e => { if (e.data?.vai) location.hash = e.data.vai; }); }
navigator.storage?.persist?.().catch(() => {});
