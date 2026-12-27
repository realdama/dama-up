/* Dama Work: stato della vista e pezzi usati da più schermate */
import { D } from './dati.js'; import { h, ic } from './ui.js'; import * as C from './calcoli.js';
const leggi = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
export const V = { s: '', mese: C.oggi().slice(0, 7), tutte: false, io: '', letto: 0, ...leggi('dw.vista', {}) }; V.mese = C.oggi().slice(0, 7);
export const ricorda = () => { try { localStorage.setItem('dw.vista', JSON.stringify({ s: V.s, tutte: V.tutte, io: V.io, letto: V.letto })); } catch {} };
export const azioni = {}, viste = {};
export const capo = () => D.ruolo === 'capo';
/* la sezione Ittico: il responsabile sempre, gli altri solo se lui l'ha deciso (il server manda i dati solo a loro) */
export const vedeIttico = () => capo() || D.accesso[D.io]?.ittico === true;
export const tutte = () => Object.entries(D.scheda).map(([id, s]) => ({ id, ...s })).sort((a, b) => a.ordine - b.ordine || a.nome.localeCompare(b.nome));
export const attive = () => tutte().filter(s => !s.archiviata);
export const scheda = id => D.scheda[id] ? { id, ...D.scheda[id] } : null;
export const corrente = () => scheda(V.s) || attive()[0] || tutte()[0] || null;
export const mia = () => D.io || (D.scheda[V.io] ? V.io : '');
export const giornoLungo = g => { const s = C.data(g).toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long' }); return s; };
export const giornoBreve = g => C.data(g).toLocaleDateString('it-IT', { weekday: 'short', day: 'numeric', month: 'short' });
export const Gr = s => s ? s[0].toUpperCase() + s.slice(1) : s;
export const meseNome = m => Gr(C.data(m + '-01').toLocaleDateString('it-IT', { month: 'long', year: 'numeric' }));
export const mesi = (m = V.mese) => `<div class="mesi"><button type="button" data-fai="mese:-1" aria-label="Mese prima">${ic('sx')}</button><label>${h(meseNome(m))}<input type="month" id="mese" value="${m}" aria-label="Scegli il mese"></label><button type="button" data-fai="mese:1" aria-label="Mese dopo">${ic('dx')}</button></div>`;
export const sceltaSchede = ({ con = '', fai = 'scheda', lista = attive(), sel = corrente()?.id } = {}) => lista.length + (con ? 1 : 0) < 2 ? '' : `<div class="scelte" role="group" aria-label="Scegli la scheda">${con}${lista.map(s => `<button type="button" class="ch" style="--c:${s.colore}" aria-pressed="${s.id === sel}" data-fai="${fai}:${s.id}"><i></i>${h(s.nome)}</button>`).join('')}</div>`;
export const indietro = (t = 'Altro', a = '#altro') => `<a class="indietro" style="text-decoration:none" href="${a}">${ic('sx', 20)}${h(t)}</a>`;
export const riga = ({ i, t, s, d = '', fai, href, c }) => { const x = `${i ? `<span class="ico">${ic(i)}</span>` : c ? `<span class="seg" style="--c:${c}"></span>` : ''}<span class="t"><b>${h(t)}</b>${s ? `<span>${h(s)}</span>` : ''}</span>${d ? `<span class="d">${d}</span>` : ''}`; return href ? `<a href="${href}">${x}${ic('dx')}</a>` : fai ? `<button type="button" data-fai="${fai}">${x}${ic('dx')}</button>` : `<div>${x}</div>`; };
export const pagina = (tit, txt, corpo, giu = indietro()) => `<div class="tutta">${giu}<div class="testata"><div><h1>${h(tit)}</h1>${txt ? `<p>${h(txt)}</p>` : ''}</div></div></div>${corpo}`;
/* la foto di una persona, se c'è; altrimenti il segno con il colore della sua scheda */
export const faccia = (id, altro = '') => D.nomi[id]?.[2] ? `<img class="faccia" src="${h(D.nomi[id][2])}" alt="" loading="lazy">` : altro;
export const etichetta = t => t.tipo === 'lavoro' ? t.da + '–' + t.a : C.TIPI[t.tipo] + (t.ore ? ' ' + C.hm(t.ore) : '');
export const nonLetti = () => { const io = mia() || 'capo', no = window.Gruppo.bloccati(); return Object.values(D.chat).filter(m => m.ts > V.letto && m.scheda !== io && !no.includes(m.scheda)).length; };
/* profili nuovi da confermare: in cima a Oggi e in PIN e accessi */
export const chiEntra = () => !capo() || !D.richieste.length ? '' : `<section class="sez tutta chientra"><header><h2>${D.richieste.length === 1 ? 'Vuole entrare' : 'Vogliono entrare'}</h2></header><div class="lista">${D.richieste.map(r => `<div><span class="ico">${ic('gente')}</span><span class="t"><b>${h(r.nome)}</b><span>${h((r.dove ? r.dove + ', ' : '') + new Date(r.quando).toLocaleString('it-IT', { timeZone: 'Europe/Rome', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }))}</span></span><span class="due"><button type="button" class="b mini rosso" data-fai="profiloNo:${r.id}">Rifiuta</button><button type="button" class="b mini pieno" data-fai="profiloSi:${r.id}">Conferma</button></span></div>`).join('')}</div></section>`;
