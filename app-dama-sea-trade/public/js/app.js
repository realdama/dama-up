/* Dama Sea Trade: avvio, navigazione, ingresso con PIN, aggiornamenti */
import { D, carica, quando, sinc, entra, richiesta, chiediProfilo, controllaProfilo } from './dati.js'; import * as C from './calcoli.js';
import { $, $$, h, ic, avviso, vibra, chiedi, aperti, inCima } from './ui.js';
import { V, azioni, viste, vede, nonLetti } from './comune.js';
import './oggi.js'; import './aste-pagine.js'; import './ordini.js'; import './conti.js'; import './mappa.js'; import './enciclopedia.js'; import './vista.js'; import './pesci.js'; import './altro.js'; import './profilo.js'; import './uffici.js';

const R = $('#app');

/* ---------- struttura e navigazione ---------- */
const CASA = { oggi: 'oggi', aste: 'aste', ordini: 'ordini', contatti: 'ordini', mappa: 'mappa' }, DUE = ['oggi', 'conti', 'aste', 'ordini'];
const voci = () => [['oggi', 'Oggi', 'oggi'], vede('aste') && ['aste', 'Aste', 'pesce'], vede('vendite') && ['ordini', 'Ordini', 'camion'], !vede('aste') && !vede('vendite') && vede('conti') && ['conti', 'Conti', 'conti'], null, ['mappa', 'Mappa', 'mappa'], ['altro', 'Altro', 'altro']].filter(x => x !== false);
const via = () => { const [n, ...a] = location.hash.slice(1).split('/'); return [viste[n] ? n : 'oggi', a.join('/')]; };
const casa = n => n === 'conti' && $('.barra [data-v=conti]') ? 'conti' : CASA[n] || 'altro';
let ultima = '', sporca = false;
const scrivendo = () => { const a = document.activeElement; return a && $('#vista')?.contains(a) && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) && !['checkbox', 'month'].includes(a.type); };
export function disegna(forza) {
  if (!D.token) return porta(); const [n, a] = via(), chiave = n + '/' + a;
  if (!R.classList.contains('dentro')) { R.className = 'dentro'; R.innerHTML = `<header class="cima"><a class="marchio" href="#oggi" aria-label="Dama Sea Trade"><img src="/img/icona.svg" alt=""><span>Dama <b>Sea Trade</b></span></a><span class="spazio"></span><button type="button" class="nuvola" data-fai="sincOra"><i></i><span></span></button><button type="button" class="ins-au" data-insieme="audio"></button><button type="button" class="ins-av" data-insieme="profilo"></button></header><nav class="barra" aria-label="Menu"></nav><main id="vista"></main>`; }
  const nav = $('.barra'), vv = voci(), sa = vv.map(x => x ? x[0] : '+').join(); if (nav.dataset.i !== sa) { nav.dataset.i = sa; nav.style.setProperty('--n', vv.length); nav.innerHTML = vv.map(v => v ? `<a href="#${v[0]}" data-v="${v[0]}">${ic(v[2])}<span>${v[1]}</span></a>` : `<button type="button" class="piu" data-fai="nuovo"><span>${ic('piu', 30)}</span>Nuovo</button>`).join(''); }
  if (!forza && chiave === ultima && scrivendo()) { sporca = true; return nuvola(); } sporca = false;
  if (n === 'agenti' && $('#vista dama-agenti')) { ultima = chiave; return nuvola(); } // la pagina degli uffici si aggiorna da sola
  const v = $('#vista'), y = scrollY, stessa = chiave === ultima, fuoco = stessa && document.activeElement?.id; v.innerHTML = viste[n](a); v.className = DUE.includes(n) ? 'due' : ''; ultima = chiave; v.dataset.v = casa(n); v.dataset.n = n; window.Insieme.disegna();
  viste[n].dopo?.(a, v, stessa); $$('.barra [data-v]').forEach(x => { x.dataset.v === casa(n) ? x.setAttribute('aria-current', 'page') : x.removeAttribute('aria-current'); });
  const al = $('.barra [data-v=altro]'), q = nonLetti() + (D.richieste.length || 0); $('.pallino', al)?.remove(); if (q) al.insertAdjacentHTML('beforeend', `<span class="pallino" aria-label="${q} novità">${q > 99 ? '99+' : q}</span>`);
  if (!stessa) scrollTo(0, 0); else { if (scrollY !== y) scrollTo(0, y); if (fuoco) document.getElementById(fuoco)?.focus({ preventScroll: true }); } nuvola(); document.title = 'Dama Sea Trade'; try { q ? navigator.setAppBadge?.(q) : navigator.clearAppBadge?.(); } catch {}
}
function nuvola() { const n = $('.nuvola'); if (!n) return; const c = D.coda.length, s = D.pieno ? 'errore' : D.stato; n.dataset.s = s; $('span', n).textContent = D.pieno ? 'Memoria piena' : s === 'ok' ? 'Salvato' : s === 'invio' ? 'Salvo…' : s === 'offline' ? (c ? c + ' da inviare' : 'Senza rete') : s === 'errore' ? 'Riprovo' : 'Collego…'; }
azioni.sincOra = async () => { await sinc(); avviso(D.stato === 'ok' ? 'Tutto salvato in cloud.' : D.stato === 'offline' ? 'Senza rete: quello che scrivi resta qui e parte da solo.' : 'Riprovo tra poco.'); };
azioni.mese = n => { V.mese = C.piuMesi(V.mese, +n); disegna(true); };
document.addEventListener('click', e => { const b = e.target.closest('[data-fai]'); if (!b || b.disabled) return; const s = b.dataset.fai, i = s.indexOf(':'), n = i < 0 ? s : s.slice(0, i); if (azioni[n]) { e.preventDefault(); Promise.resolve().then(() => azioni[n](i < 0 ? '' : s.slice(i + 1), b, e)).catch(x => { console.error(x); avviso(x.message || 'Qualcosa non ha funzionato.', { male: true }); }); } });
document.addEventListener('change', e => { if (e.target.id === 'mese' && C.okMese(e.target.value)) { V.mese = e.target.value; disegna(true); } });
document.addEventListener('focusout', () => setTimeout(() => { if (sporca && !scrivendo()) disegna(); }, 150));
addEventListener('hashchange', () => { if (location.hash === '#nuovo') { history.replaceState(null, '', '#oggi'); disegna(true); return D.token && azioni.nuovo(); } disegna(true); });

/* ---------- ingresso con PIN ---------- */
let messaggio = '', guardia = 0; const mare = '<div class="onde" aria-hidden="true"><i></i><i></i><i></i></div>', gruppo = () => window.Gruppo.riga('chiara');
const pulita = () => { porta.tasto = null; ultima = ''; R.className = ''; document.documentElement.style.overflow = ''; };
function porta(vista) {
  if (vista !== 'pin' && richiesta()) return portaAttesa(); pulita(); let pin = '', fermo = false, resta = true;
  R.innerHTML = `<main class="porta">${mare}<div class="su"><img src="/img/logo-scuro.svg" alt="Dama Sea Trade"><p>Scrivi il tuo PIN</p><div class="punti" aria-hidden="true">${'<i></i>'.repeat(6)}</div><p class="err" role="alert">${h(messaggio)}</p></div><div class="giu"><div class="tasti">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `<button type="button" data-n="${n}">${n}</button>`).join('')}<span></span><button type="button" data-n="0">0</button><button type="button" class="v" data-n="x" aria-label="Cancella">${ic('canc', 28)}</button></div><label class="levetta"><span>Resta collegato</span><input type="checkbox" checked></label><button type="button" class="b chiaro largo" data-fai="profilo">${richiesta() ? 'La mia richiesta' : 'Non hai un profilo? Crealo'}</button>${window.Insieme.piede()}${gruppo()}</div></main>`; messaggio = '';
  const p = $('.punti'), er = $('.porta .err'); $('.porta input').onchange = e => { resta = e.target.checked; };
  const segna = () => $$('i', p).forEach((x, i) => x.classList.toggle('si', i < pin.length));
  const batti = async k => { if (fermo) return; if (k === 'x') pin = pin.slice(0, -1); else if (pin.length < 6) { pin += k; vibra(8); } er.textContent = ''; segna(); if (pin.length < 6) return; fermo = true; try { await entra(pin, resta); location.hash = location.hash || '#oggi'; if (!D.ultimo && D.stato !== 'ok') avviso('Entrato. Scarico i dati appena torna la rete.'); disegna(); } catch (e) { p.classList.add('no'); vibra([40, 40, 40]); er.textContent = e.message; setTimeout(() => { p.classList.remove('no'); pin = ''; fermo = false; segna(); }, 450); } };
  $('.tasti').onclick = e => { const b = e.target.closest('[data-n]'); if (b) batti(b.dataset.n); }; porta.tasto = batti;
}
/* chi non ha un profilo: sceglie nome e PIN, il responsabile conferma e il telefono entra da solo */
function portaProfilo() {
  pulita(); const attr = 'type="password" inputmode="numeric" maxlength="6" autocomplete="new-password"';
  R.innerHTML = `<main class="porta nuovo">${mare}<form novalidate><img src="/img/logo-scuro.svg" alt="Dama Sea Trade"><h1>Crea il tuo profilo</h1><label class="campo">Come ti chiami?<input id="pf-nome" maxlength="40" autocomplete="name" autocapitalize="words" placeholder="Nome e cognome"></label><label class="campo">Scegli un PIN di 6 cifre<input id="pf-pin" ${attr}></label><label class="campo">Ripeti il PIN<input id="pf-pin2" ${attr}></label><p class="err" role="alert"></p><button class="b pieno largo">Crea il profilo</button><button type="button" class="b chiaro largo" data-fai="profiloPin">Ho già un PIN</button><div class="dice">Il responsabile riceve la richiesta, la conferma e sceglie quali parti puoi vedere.</div>${gruppo()}</form></main>`;
  const f = $('.porta form'), er = $('.err', f), v = i => $('#pf-' + i, f).value.trim(); f.oninput = () => { er.textContent = ''; };
  f.onsubmit = async e => {
    e.preventDefault(); const nome = v('nome'), pin = v('pin'), no = (t, i) => { er.textContent = t; $('#pf-' + i, f).focus(); };
    if (nome.length < 2) return no('Scrivi il tuo nome.', 'nome'); if (!/^\d{6}$/.test(pin)) return no('Il PIN deve avere 6 cifre.', 'pin'); if (pin !== v('pin2')) return no('I due PIN sono diversi.', 'pin2');
    const b = $('.pieno', f); b.disabled = true; try { await chiediProfilo(nome, pin); vibra([20, 40, 20]); portaAttesa(); } catch (x) { er.textContent = x.message; b.disabled = false; }
  };
}
function portaAttesa() {
  const x = richiesta(); if (!x) return porta('pin'); pulita();
  R.innerHTML = `<main class="porta nuovo">${mare}<div class="su"><img src="/img/logo-scuro.svg" alt="Dama Sea Trade"><h1>Ci siamo quasi, ${h(x.nome.split(' ')[0])}!</h1><div class="aspetta" aria-hidden="true"><i></i><i></i><i></i></div><div class="dice">Il tuo profilo aspetta la conferma del responsabile. Appena arriva entri da solo: puoi anche chiudere l’app.</div></div><div class="sotto3"><button type="button" class="b pieno largo" data-fai="profiloOra">Controlla ora</button><button type="button" class="b chiaro largo" data-fai="profiloPin">Ho già un PIN</button><button type="button" class="b chiaro largo" data-fai="profiloVia">Annulla la richiesta</button></div></main>`;
  clearInterval(guardia); guardia = setInterval(() => vediProfilo(), 5000);
}
async function vediProfilo(tocco) {
  if (D.token || !richiesta()) return clearInterval(guardia); if (document.hidden && !tocco) return; let s;
  try { s = await controllaProfilo(); } catch (e) { if (tocco) avviso(e.message, { male: true }); return; }
  if (s === 'attesa') { if (tocco) avviso('Ancora in attesa. Avvisa il responsabile.'); return; } clearInterval(guardia);
  if (s === 'ok') { location.hash = '#oggi'; disegna(true); avviso('Benvenuto a bordo! Il tuo profilo è attivo.'); } else { messaggio = 'La richiesta non è stata accettata. Parla con il responsabile.'; porta('pin'); }
}
Object.assign(azioni, { profilo: () => richiesta() ? portaAttesa() : portaProfilo(), profiloPin: () => porta('pin'), profiloOra: () => vediProfilo(true), profiloVia: async () => { if (!await chiedi({ tit: 'Annulli la richiesta?', txt: 'Potrai farne un’altra quando vuoi.', si: 'Annulla la richiesta', no: 'Tienila', male: true })) return; clearInterval(guardia); await controllaProfilo(true); disegna(true); } });
azioni.porta = () => { if (!D.token) porta('pin'); };
document.addEventListener('visibilitychange', () => { if (!document.hidden && !D.token && richiesta()) vediProfilo(); });
document.addEventListener('keydown', e => { if (!D.token && porta.tasto && !e.ctrlKey && !e.metaKey && !/^(INPUT|TEXTAREA)$/.test(e.target.tagName)) { if (/^\d$/.test(e.key)) porta.tasto(e.key); else if (e.key === 'Backspace') porta.tasto('x'); } });

/* ---------- aggiornamenti automatici ---------- */
let nuova = '';
export async function aggiorna(subito) {
  if (!nuova || (!subito && (aperti() || scrivendo() || D.coda.length || document.hidden))) return;
  try { const [v, t] = (sessionStorage.getItem('ds.agg') || '|0').split('|'); if (!subito && v === nuova && Date.now() - t < 120000) return; sessionStorage.setItem('ds.agg', nuova + '|' + Date.now()); } catch {}
  const v = nuova; nuova = ''; const r = await navigator.serviceWorker?.getRegistration().catch(() => null);
  if (r) await Promise.race([new Promise(ok => { navigator.serviceWorker.addEventListener('controllerchange', ok, { once: true }); r.update().catch(ok); }), new Promise(ok => setTimeout(ok, 12000))]); if (aperti() || scrivendo()) { nuova = v; return; } location.reload();
}
setInterval(aggiorna, 4000);
quando(m => {
  if (m?.versione) { if (m.versione !== document.body.dataset.versione && !document.body.dataset.versione.startsWith('__')) nuova = m.versione; return; }
  if (m?.uscito !== undefined) { messaggio = m.uscito; while (inCima()) { const f = inCima(); f.chiudi(); if (inCima() === f) break; } return porta(); }
  if (m?.rifiutati) return avviso('Modifica non salvata: ' + m.rifiutati[0].perche + '.', { male: true });
  if (!D.token) return; if (m === 'stato') return nuvola(); disegna();
});
let giorno = C.oggi(); setInterval(() => { if (C.oggi() !== giorno) { giorno = C.oggi(); V.mese = giorno.slice(0, 7); disegna(); } }, 20000);

carica(); const subito = location.hash === '#nuovo'; if (subito) history.replaceState(null, '', '#oggi'); disegna(); if (D.token) { sinc(); if (subito) azioni.nuovo(); }
if ('serviceWorker' in navigator) { navigator.serviceWorker.register('/sw.js').catch(() => {}); navigator.serviceWorker.addEventListener('message', e => { if (e.data?.vai) location.hash = e.data.vai; }); }
navigator.storage?.persist?.().catch(() => {});
