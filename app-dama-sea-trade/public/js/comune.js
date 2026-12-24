/* Dama Sea Trade: stato della vista e pezzi usati da più schermate */
import { D, scrivi } from './dati.js'; import { $, $$, h, ic, avviso, vibra, foglio, numero, inCima } from './ui.js'; import * as C from './calcoli.js'; import * as A from './aste.js'; import * as M from './commercio.js';
const leggi = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
export const V = { mese: '', letto: 0, ...leggi('ds.vista', {}) }; V.mese = C.oggi().slice(0, 7);
export const ricorda = () => { try { localStorage.setItem('ds.vista', JSON.stringify({ letto: V.letto })); } catch {} };
export const azioni = {}, viste = {};

/* ---------- chi vede cosa: lo decide il responsabile, e il server manda i dati solo a chi li può vedere ---------- */
export const capo = () => D.ruolo === 'capo';
export const vede = a => capo() || D.aree.includes(a);
export const vedeQualcosa = () => capo() || D.aree.length > 0;
const soloGuarda = () => { avviso('Il tuo profilo può solo guardare: per cambiare qualcosa chiedi al responsabile.', { male: true }); return false; };

/* ---------- persone ---------- */
export const tutte = () => Object.entries(D.scheda).map(([id, s]) => ({ id, ...s })).sort((a, b) => a.ordine - b.ordine || a.nome.localeCompare(b.nome));
export const attive = () => tutte().filter(s => !s.archiviata);
export const scheda = id => D.scheda[id] ? { id, ...D.scheda[id] } : null;
export const mia = () => D.io || 'capo';
export const chiFu = x => x.di ? x.di === 'capo' ? 'Responsabile' : D.nomi[x.di]?.[0] || '' : '';
export const faccia = (id, altro = '') => D.nomi[id]?.[2] ? `<img class="faccia" src="${h(D.nomi[id][2])}" alt="" loading="lazy">` : altro;
export const nonLetti = () => Object.values(D.chat).filter(m => m.ts > V.letto && m.scheda !== mia() && !window.Gruppo?.bloccati().includes(m.scheda)).length;

/* ---------- voci di lavoro ---------- */
export const T = () => D.mare, tutti = cosa => A.di(T(), cosa), voce = id => id && T()[id] ? { id, ...T()[id] } : null, conf = () => ({ ...A.conf(T()), ricarico: T().conf?.ricarico || 0, firma: T().conf?.firma || '' });
export const salva = (id, v) => { if (D.guarda) return soloGuarda(); const x = M.pulisci(v); if (!x) return false; scrivi(['mare', id, x]); vibra(); return true; };
export const salvaTutti = l => { if (D.guarda) return soloGuarda(); const p = l.map(([id, v]) => [id, M.pulisci(v)]); if (!p.length || p.some(([, v]) => !v)) return false; scrivi(...p.map(([id, v]) => ['mare', id, v])); vibra(); return true; };
export const togli = (id, frase) => { if (D.guarda) return soloGuarda(); const p = T()[id]; if (!p) return; scrivi(['mare', id, null]); avviso(frase, { az: 'Annulla', fai: () => scrivi(['mare', id, p]) }); };
export const nomeDi = id => T()[id]?.nome || '', perNome = (a, b) => a.nome.localeCompare(b.nome, 'it');
export const mercati = () => tutti('mercato').sort((a, b) => a.ordine - b.ordine || perNome(a, b)), chiusure = () => tutti('chiusura');

/* ---------- parole e numeri ---------- */
export const eur = C.euro, kg = g => (g / 1000).toLocaleString('it-IT', { maximumFractionDigits: 1, useGrouping: 'always' }) + ' kg', campoE = c => c ? (c / 100).toFixed(2).replace('.', ',') : '', campoK = g => g ? String(g / 1000).replace('.', ',') : '', num1 = n => n.toLocaleString('it-IT', { maximumFractionDigits: 2 });
export const plur = (n, a, b) => n + ' ' + (n === 1 ? a : b), pesce = x => [x.specie, x.calibro].filter(Boolean).join(' '), Gr = s => s ? s[0].toUpperCase() + s.slice(1) : s;
export const giornoLungo = g => C.data(g).toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long' }), giornoBreve = g => C.data(g).toLocaleDateString('it-IT', { weekday: 'short', day: 'numeric', month: 'short' }), gma = g => g.split('-').reverse().join('/');
export const quandoG = g => g === C.oggi() ? 'oggi' : g === C.piu(C.oggi(), -1) ? 'ieri' : g === C.piu(C.oggi(), 1) ? 'domani' : giornoBreve(g);
export const meseNome = m => Gr(C.data(m + '-01').toLocaleDateString('it-IT', { month: 'long', year: 'numeric' }));

/* ---------- pezzi di pagina ---------- */
export const mesi = (m = V.mese) => `<div class="mesi"><button type="button" data-fai="mese:-1" aria-label="Mese prima">${ic('sx')}</button><label>${h(meseNome(m))}<input type="month" id="mese" value="${m}" aria-label="Scegli il mese"></label><button type="button" data-fai="mese:1" aria-label="Mese dopo">${ic('dx')}</button></div>`;
export const indietro = (t = 'Altro', a = '#altro') => `<a class="indietro" style="text-decoration:none" href="${a}">${ic('sx', 20)}${h(t)}</a>`;
export const riga = ({ i, t, s, d = '', fai, href, c, foto }) => { const x = `${foto ? `<img class="fotina" src="${h(foto)}" alt="" loading="lazy">` : i ? `<span class="ico">${ic(i)}</span>` : c ? `<span class="seg" style="--c:${c}"></span>` : ''}<span class="t"><b>${h(t)}</b>${s ? `<span>${h(s)}</span>` : ''}</span>${d ? `<span class="d">${d}</span>` : ''}`; return href ? `<a href="${href}">${x}${ic('dx')}</a>` : fai ? `<button type="button" data-fai="${fai}">${x}${ic('dx')}</button>` : `<div>${x}</div>`; };
export const testata = (tit, txt = '') => `<div class="testata tutta"><div><h1>${h(tit)}</h1>${txt ? `<p>${h(txt)}</p>` : ''}</div></div>`;
export const linguette = (base, sel, l, nome) => `<nav class="scelte tutta itnav" aria-label="${h(nome)}">${l.map(([k, n]) => `<a class="ch" href="#${base}${k && '/' + k}" ${k === sel ? 'aria-current="page"' : ''}>${h(n)}</a>`).join('')}</nav>`;
export const sotto = (tit, txt, corpo, giu = indietro()) => `<div class="tutta">${giu}<div class="testata"><div><h1>${h(tit)}</h1>${txt ? `<p>${h(txt)}</p>` : ''}</div></div></div>${corpo}`;
export const vuoto = (i, t, s = '', b = '') => `<div class="vuoto tutta">${ic(i)}<b>${h(t)}</b>${s ? `<span>${h(s)}</span>` : ''}${b}</div>`;
export const bott = (fai, t, cl = 'pieno', i = 'piu') => `<button type="button" class="b ${cl}" data-fai="${fai}">${i ? ic(i) : ''}${h(t)}</button>`;
export const chiusa = () => sotto('Parte chiusa', '', vuoto('scudo', 'Questa parte non è aperta per te', 'Chi vede che cosa lo decide il responsabile, in Profili e accessi.'), indietro('Oggi', '#oggi'));
export const ridisegna = () => { document.activeElement?.blur?.(); dispatchEvent(new HashChangeEvent('hashchange')); };
export const cella = x => { x = String(x ?? ''); if (/^[=+\-@\t]/.test(x)) x = '’' + x; return '"' + x.replaceAll('"', '""') + '"'; }; // un testo che inizia con = non deve diventare una formula
export const csv = r => '\uFEFF' + r.map(x => x.map(cella).join(';')).join('\r\n');
/* profili nuovi da confermare: in cima a Oggi e in Profili e accessi */
export const chiEntra = () => !capo() || !D.richieste.length ? '' : `<section class="sez tutta chientra"><header><h2>${D.richieste.length === 1 ? 'Vuole entrare' : 'Vogliono entrare'}</h2></header><div class="lista">${D.richieste.map(r => `<div><span class="ico">${ic('gente')}</span><span class="t"><b>${h(r.nome)}</b><span>${h((r.dove ? r.dove + ', ' : '') + quandoT(r.quando))}</span></span><span class="due"><button type="button" class="b mini rosso" data-fai="profiloNo:${r.id}">Rifiuta</button><button type="button" class="b mini pieno" data-fai="profiloSi:${r.id}">Conferma</button></span></div>`).join('')}</div></section>`;
export const quandoT = t => new Date(t).toLocaleString('it-IT', { timeZone: 'Europe/Rome', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

/* ---------- moduli ----------
   campi: [chiave, etichetta, tipo, opzioni]; una lista dentro la lista = affiancati. "libero" = lo può usare anche chi guarda soltanto */
export function modulo({ tit, v, campi, si = 'Salva', altro, salvaCon, via, vivo, extra, libero }) {
  if (D.guarda && !libero) return soloGuarda(); const o = { ...v }, dis = c => {
    if (!c) return ''; if (Array.isArray(c[0])) return `<div class="gr2">${c.map(dis).join('')}</div>`; const [k, n, tipo = 'testo', x = {}] = c, id = 'm-' + k, val = h(o[k] ?? '');
    if (tipo === 'tit') return `<h3 class="stacco">${h(n)}</h3>`;
    if (tipo === 'tre') return `<div class="tre" role="group" aria-label="${h(n)}" style="--n:${x.length}">${x.map(([a, t]) => `<button type="button" aria-pressed="${o[k] === a}" data-m="${k}|${a}">${h(t)}</button>`).join('')}</div>`;
    if (tipo === 'giorni') return `<div class="campo">${h(n)}<div class="scelte a-capo itgg">${[1, 2, 3, 4, 5, 6, 0].map(g => `<button type="button" class="ch" aria-pressed="${o[k].includes(g)}" data-mg="${g}" aria-label="${['Domenica', 'Lunedì', 'Martedì', 'Mercoledì', 'Giovedì', 'Venerdì', 'Sabato'][g]}">${'DLMMGVS'[g]}</button>`).join('')}</div></div>`;
    if (tipo === 'pin') return `<label class="campo">${h(n)}<input id="${id}" data-c="${k}" type="password" inputmode="numeric" maxlength="6" autocomplete="new-password" value="${val}"></label>`;
    if (tipo === 'colore') return `<div class="campo">${h(n)}<div class="colori" role="group" aria-label="${h(n)}">${x.map(c => `<button type="button" style="--c:${c}" aria-pressed="${o[k] === c}" aria-label="Colore ${c}" data-m="${k}|${c}"></button>`).join('')}</div></div>`;
    if (tipo === 'multi') return `<div class="campo">${h(n)}<div class="scelte a-capo">${x.map(([a, t]) => `<button type="button" class="ch" aria-pressed="${o[k].includes(a)}" data-mm="${k}|${h(a)}">${h(t)}</button>`).join('')}</div></div>`;
    if (tipo === 'scelta') return `<label class="campo">${h(n)}<select id="${id}" data-c="${k}">${x.map(([a, t]) => `<option value="${h(a)}" ${o[k] === a ? 'selected' : ''}>${h(t)}</option>`).join('')}</select></label>`;
    if (tipo === 'area') return `<label class="campo">${h(n)}<textarea id="${id}" data-c="${k}" maxlength="${x.max || 500}" placeholder="${h(x.p || '')}">${val}</textarea></label>`;
    if (tipo === 'si') return `<label class="levetta"><span>${h(n)}${x.s ? `<small>${h(x.s)}</small>` : ''}</span><input type="checkbox" id="${id}" data-c="${k}" ${o[k] ? 'checked' : ''}></label>`;
    const u = { euro: '€', kg: 'kg', perc: '%' }[tipo], at = u ? 'inputmode="decimal" autocomplete="off" placeholder="' + h(x.p || '0') + '"' : tipo === 'num' ? 'inputmode="numeric" autocomplete="off"' : tipo === 'giorno' ? 'type="date"' : tipo === 'ora' ? 'type="time"' : tipo === 'tel' ? 'type="tel" autocomplete="off"' : tipo === 'mail' ? 'type="email" inputmode="email" autocapitalize="none" autocomplete="off" maxlength="120"' : tipo === 'link' ? `type="url" inputmode="url" autocapitalize="none" autocomplete="off" maxlength="300" placeholder="${h(x.p || 'https://')}"` : `maxlength="${x.max || 60}" autocomplete="off" placeholder="${h(x.p || '')}"` + (tipo === 'specie' ? ' list="it-specie" autocapitalize="sentences"' : ''), i = `<input id="${id}" data-c="${k}" value="${val}" ${at}>`;
    return `<label class="campo">${h(n)}${u ? `<span class="unita">${i}<span>${u}</span></span>` : i}</label>`;
  };
  const F = foglio({ disegna: () => ({ tit, corpo: campi(o).map(dis).join('') + `<datalist id="it-specie">${[...new Set([...A.pesci(T()).map(p => p.nome), ...tutti('richiesta').map(r => r.specie), ...A.SPECIE])].map(s => `<option value="${h(s)}">`).join('')}</datalist><p class="nota" id="m-vivo"></p><p class="err" role="alert"></p>${extra?.(o) || ''}`, piede: `${via ? `<button type="button" class="b rosso solo" data-m="via|" aria-label="Elimina">${ic('cestino')}</button>` : ''}${altro ? `<button type="button" class="b" data-m="altro|">${h(altro)}</button>` : ''}<button type="button" class="b pieno" data-m="ok|">${h(si)}</button>` }), pronto: f => { $('#m-vivo', f.d).textContent = vivo?.(o) || ''; } });
  const no = (t, k) => { $('.err', F.d).textContent = t; const x = k && $('#m-' + k, F.d); if (x) x.focus(); else $('.err', F.d).scrollIntoView({ block: 'nearest' }); return false; };
  F.o = o; F.no = no;
  F.d.addEventListener('input', e => { const k = e.target.dataset.c; if (!k) return; o[k] = e.target.type === 'checkbox' ? e.target.checked : e.target.value; $('.err', F.d).textContent = ''; $('#m-vivo', F.d).textContent = vivo?.(o) || ''; });
  F.d.addEventListener('change', e => { if (['SELECT', 'INPUT'].includes(e.target.tagName) && e.target.dataset.c && (e.target.tagName === 'SELECT' || e.target.type === 'checkbox')) F.ridisegna(); });
  F.d.addEventListener('click', async e => {
    const g = e.target.closest('[data-mg]'); if (g) { const n = +g.dataset.mg; o.giorni = o.giorni.includes(n) ? o.giorni.filter(x => x !== n) : [...o.giorni, n]; return F.ridisegna(); }
    const mm = e.target.closest('[data-mm]'); if (mm) { const [k, x] = mm.dataset.mm.split('|'); o[k] = o[k].includes(x) ? o[k].filter(y => y !== x) : [...o[k], x]; return F.ridisegna(); }
    const b = e.target.closest('[data-m]'); if (!b || b.disabled) return; const [k, x] = b.dataset.m.split('|'); if (k === 'via') { if (await via() !== false) F.chiudi(); return; } if (k !== 'ok' && k !== 'altro') { o[k] = x; return F.ridisegna(); }
    // numeri scritti a mano: vuoto = zero, sbagliato = si ferma qui
    const p = {}; for (const c of campi(o).flatMap(c => c && Array.isArray(c[0]) ? c : [c])) { if (!c) continue; const [q, n, tipo] = c; if (['euro', 'kg', 'perc', 'num'].includes(tipo)) { const z = String(o[q] ?? '').trim() ? numero(o[q]) : 0; if (Number.isNaN(z)) return no('Controlla “' + n + '”.', q); p[q] = tipo === 'euro' ? Math.round(z * 100) : tipo === 'kg' ? Math.round(z * 1000) : tipo === 'num' ? Math.round(z) : z; } }
    b.disabled = true; try { if (await salvaCon({ ...o, ...p }, no, F, k === 'altro') !== false) F.chiudi(); } catch (er) { no(er.message); } b.disabled = false;
  });
  return F;
}
export const sceltaM = () => [['', 'Nessuno'], ...mercati().map(m => [m.id, m.nome])], sceltaC = (t, primo = 'Scegli') => [['', primo], ...tutti('contatto').filter(x => x.tipo === t).sort(perNome).map(x => [x.id, x.nome])];

/* ---------- messaggi pronti: li manda sempre la persona, da WhatsApp ---------- */
export function messaggio(tit, testo, tel = '', dopo) {
  const F = foglio({ disegna: () => ({ tit, corpo: `<label class="campo">Puoi cambiarlo prima di mandarlo<textarea id="it-m" style="min-height:220px">${h(testo)}</textarea></label>`, piede: `<button type="button" class="b" data-w="copia">${ic('copia')}Copia</button><button type="button" class="b pieno" data-w="manda">${ic('manda')}WhatsApp</button>` }) });
  F.d.addEventListener('click', async e => { const q = e.target.closest('[data-w]')?.dataset.w; if (!q) return; const t = $('#it-m', F.d).value; if (q === 'copia') { try { await navigator.clipboard.writeText(t); avviso('Copiato.'); } catch { $('#it-m', F.d).select(); avviso('Tieni premuto sul testo e tocca Copia.'); } return; } open('https://wa.me/' + tel + '?text=' + encodeURIComponent(t), '_blank', 'noopener'); F.chiudi(); dopo?.(); });
}
/* cerca mentre scrivi: ridisegna solo l'elenco, così la tastiera resta aperta */
export const cerca = (v, f) => { const c = $('#it-cerca', v); if (c) c.oninput = () => { $('#it-elenco', v).innerHTML = f(c.value); }; };
export const alCentro = v => $('.itnav [aria-current]', v)?.scrollIntoView({ block: 'nearest', inline: 'center' });
export { $$, M };
/* chiude il foglio in cima e fa la cosa dopo: "chiudiE:riga:abc" */
azioni.chiudiE = (a, b, e) => { inCima()?.chiudi(); const i = a.indexOf(':'), n = i < 0 ? a : a.slice(0, i); return azioni[n]?.(i < 0 ? '' : a.slice(i + 1), b, e); };
azioni.chiudi = () => inCima()?.chiudi();
