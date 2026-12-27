/* Dama Work: «Ore da DamaLog» (solo il responsabile). I turni di guida chiusi in DamaLog arrivano da soli nelle schede; le regole stanno in damalog.mjs, sul server. */
import { api, sinc } from './dati.js'; import * as C from './calcoli.js'; import { $, $$, h, ic, avviso, chiedi, vibra } from './ui.js';
import { azioni, viste, attive, capo, riga, giornoBreve, pagina } from './comune.js';
const VIA = 'https://damalog.up.railway.app'; let S = null, guasto = '', lavora = '', chiave = '';
const ridisegna = () => { if (location.hash === '#damalog') dispatchEvent(new HashChangeEvent('hashchange')); };
const quando = t => new Date(t).toLocaleString('it-IT', { timeZone: 'Europe/Rome', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }), n = (x, uno, tanti) => x + ' ' + (x === 1 ? uno : tanti);
/* una richiesta alla volta, e il pulsante lo dice */
async function manda(b, cosa) {
  if (lavora) return null; lavora = cosa; if (b) ridisegna(); let r = null;
  try { r = S = await api(b ? 'POST' : 'GET', '/api/damalog', b, 40000); guasto = ''; } catch (e) { if (S) avviso(e.message, { male: true }); else guasto = e.message; }
  lavora = ''; ridisegna(); return r;
}
const tasto = (cosa, testo, fai, altro = '') => `<button type="button" class="b ${altro}" data-fai="${fai}" ${lavora ? 'disabled' : ''}>${lavora === cosa ? 'Un attimo…' : testo}</button>`;

const collega = () => `<div class="quadro tutta"><h2>Come si collega</h2><ol class="passi-l"><li>Apri DamaLog, vai in Altro e tocca «Dama Work».</li><li>Crea la chiave e copiala. Serve solo a leggere i turni e la togli quando vuoi.</li><li>Incollala qui sotto.</li></ol>
  <a class="b" href="${VIA}/#integrazioni" target="_blank" rel="noopener">Apri DamaLog</a><form id="dl-f" class="sez" novalidate><label class="campo">Chiave di DamaLog<input id="dl-k" type="password" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="100" placeholder="dl_…" value="${h(chiave)}"></label>${tasto('collega', 'Collega DamaLog', 'dlCollega', 'pieno')}</form><p class="nota">La chiave resta sul server di Dama Work: sui telefoni non arriva.</p></div>`;
const elenco = (tit, spiega, l) => l?.length ? `<section class="sez tutta"><h2>${tit}</h2><div class="lista">${l.map(x => `<div><span class="t"><b>${h(x.nome)}</b><span>${h(giornoBreve(x.giorno))}, ${x.da}–${x.a}</span></span></div>`).join('')}</div><p class="nota">${spiega}</p></section>` : '';
/* «5 turni e 1 assenza»: un riposo non è un turno */
const quanti = () => [S.portati - S.casa && n(S.portati - S.casa, 'turno', 'turni'), S.casa && n(S.casa, 'assenza', 'assenze')].filter(Boolean).join(' e ') || '0 turni';
function stato() {
  if (S.esito) return `<div class="quadro tutta"><h2>${S.esito === 'chiave' ? 'La chiave non vale più' : 'DamaLog non risponde'}</h2><p>${S.esito === 'chiave' ? 'In DamaLog è stata tolta. Creane una nuova e incollala qui sotto: chi è chi resta com’è.' : 'Riprovo da solo ogni 5 minuti. Le ore già arrivate restano dove sono.'}</p>${S.esito === 'chiave' ? '' : tasto('ora', 'Riprova adesso', 'dlOra')}</div>`;
  const c = S.conti; if (!S.pronto || !S.ultimo) return '<div class="quadro tutta"><h2>Dimmi chi è chi</h2><p>Per ogni persona di DamaLog scegli la sua scheda, poi tocca «Porta le ore».</p></div>';
  const novita = c ? [c.nuovi && n(c.nuovi, 'nuovo', 'nuovi'), c.cambiati && n(c.cambiati, 'corretto', 'corretti'), c.tolti && n(c.tolti, 'tolto', 'tolti')].filter(Boolean).join(', ') : '';
  const mano = c?.mano ? (c.mano === 1 ? ' Uno l’hai cambiato a mano qui: non lo tocco più.' : ` ${c.mano} li hai cambiati a mano qui: non li tocco più.`) : '';
  return `<div class="quadro tutta"><h2>${quanti()} da DamaLog</h2><p>Ultimo giro ${quando(S.ultimo)}: ${novita || 'niente di nuovo'}. Si aggiorna da solo ogni 20 minuti.${mano}</p>${tasto('ora', 'Aggiorna adesso', 'dlOra')}</div>`;
}
viste.damalog = () => {
  if (!capo()) return pagina('Ore da DamaLog', 'Le collega il responsabile.', '');
  const testa = 'I turni di guida chiusi in DamaLog finiscono da soli nella scheda giusta, con pause e ore di notte.';
  if (!S) return pagina('Ore da DamaLog', testa, guasto ? `<div class="vuoto tutta">${ic('nuvola')}<b>Non ci arrivo</b><span>${h(guasto)}</span><button type="button" class="b" data-fai="dlCarica">Riprova</button></div>` : '<p class="nota tutta">Carico…</p>');
  if (!S.collegato) return pagina('Ore da DamaLog', testa, collega());
  const l = attive(), min = C.piu(C.oggi(), -60);
  return pagina('Ore da DamaLog', testa, stato() + (S.esito === 'chiave' ? collega() : '') + `
  <section class="sez tutta"><h2>Chi è chi</h2>${S.persone.length ? `<div class="quadro">${S.persone.map(p => `<label class="campo">${h(p.nome || 'Senza nome')}<select data-dl="${h(p.id)}"><option value="">Non portare le sue ore</option>${l.map(s => `<option value="${s.id}" ${s.id === p.scheda ? 'selected' : ''}>${h(s.nome)}</option>`).join('')}</select></label>`).join('')}
  <label class="campo">Porta le ore dal<input type="date" id="dl-dal" value="${S.dal}" min="${S.dal < min ? S.dal : min}" max="${C.oggi()}"></label>
  <label class="levetta"><span>Riposi, ferie e malattie<small>Anche quelli segnati nel piano dei turni</small></span><input type="checkbox" id="dl-ass" ${S.assenze ? 'checked' : ''}></label>
  <label class="levetta"><span>Togli la disponibilità<small>Le attese non contano come ore di lavoro</small></span><input type="checkbox" id="dl-disp" ${S.disponibile ? 'checked' : ''}></label>
  ${tasto('salva', 'Porta le ore', 'dlSalva', 'pieno')}</div>` : '<p class="nota">In DamaLog non c’è ancora nessun profilo.</p>'}</section>
  ${elenco('Già segnati a mano', 'Qui ci sono già ore scritte a mano che si accavallano: quelle di DamaLog restano fuori, così niente è contato due volte.', S.conti?.doppi)}${elenco('Turni troppo lunghi', 'In DamaLog risultano aperti per un giorno o più: chiudili lì con l’ora giusta e arrivano da soli.', S.conti?.lunghi)}
  <section class="sez tutta"><h2>Collegamento</h2><div class="lista">${riga({ i: 'uscita', t: 'Scollega DamaLog', s: 'Le ore già arrivate restano', fai: 'dlScollega' })}${S.portati ? riga({ i: 'cestino', t: 'Scollega e togli le sue ore', s: quanti() + ' nelle schede', fai: 'dlScollega:togli' }) : ''}</div><p class="nota">La chiave finisce con ${h(S.chiave)}. Se correggi o togli a mano un turno arrivato da DamaLog, vale la tua versione.</p></section>`);
};
viste.damalog.dopo = (_, v, stessa) => {
  if (capo() && !lavora && (!stessa || (!S && !guasto))) manda(null, 'carica'); // aperta direttamente: il ruolo arriva un attimo dopo
  $$('[data-dl]', v).forEach(x => { x.onchange = () => { S.persone.find(p => p.id === x.dataset.dl).scheda = x.value; }; }); // le scelte restano anche se la pagina si ridisegna
  const lega = (id, k, che) => { const x = $(id, v); if (x) x.onchange = () => { S[k] = x[che]; }; }; lega('#dl-dal', 'dal', 'value'); lega('#dl-ass', 'assenze', 'checked'); lega('#dl-disp', 'disponibile', 'checked');
  const f = $('#dl-f', v); if (f) { $('#dl-k', f).oninput = e => { chiave = e.target.value; }; f.onsubmit = e => { e.preventDefault(); azioni.dlCollega(); }; }
};
azioni.dlCarica = () => manda(null, 'carica');
azioni.dlCollega = async () => { const k = chiave.trim(); if (!k) { $('#dl-k')?.focus(); return avviso('Incolla la chiave di DamaLog.'); } const r = await manda({ cosa: 'collega', chiave: k }, 'collega'); if (r) { chiave = ''; vibra([20, 40, 20]); ridisegna(); avviso('DamaLog collegato. Ora controlla chi è chi.'); } };
azioni.dlSalva = async () => {
  const mappa = Object.fromEntries($$('[data-dl]').map(x => [x.dataset.dl, x.value])); if (!Object.values(mappa).some(Boolean)) return avviso('Scegli la scheda di almeno una persona.', { male: true });
  const b = { cosa: 'salva', mappa, dal: $('#dl-dal').value, assenze: $('#dl-ass').checked, disponibile: $('#dl-disp').checked };
  const r = await manda(b, 'salva'); if (!r) return; await sinc(); if (!r.esito) { vibra([20, 40, 20]); avviso(r.conti?.nuovi ? 'Fatto: le ore di DamaLog sono nelle schede.' : 'Salvato. In DamaLog non c’era niente di nuovo.'); }
};
azioni.dlOra = async () => { const r = await manda({ cosa: 'ora' }, 'ora'); if (!r) return; await sinc(); if (!r.esito) avviso(r.conti?.nuovi || r.conti?.cambiati || r.conti?.tolti ? 'Ore aggiornate.' : 'Niente di nuovo in DamaLog.'); };
azioni.dlScollega = async ore => {
  const togli = ore === 'togli'; if (!await chiedi({ tit: togli ? 'Tolgo le ore di DamaLog?' : 'Scollego DamaLog?', txt: togli ? 'Dalle schede vanno via ' + quanti() + ' e i nuovi non arrivano più. Quelli corretti a mano restano.' : 'I turni nuovi non arriveranno più. Le ore già arrivate restano nelle schede.', si: togli ? 'Togli e scollega' : 'Scollega', male: true })) return;
  const r = await manda({ cosa: 'scollega', ore: togli ? 'togli' : 'tieni' }, 'scollega'); if (r) { await sinc(); avviso(r.tolti ? 'DamaLog scollegato e ore tolte.' : 'DamaLog scollegato.'); }
};
/** la riga in «Altro» */
export const rigaDamaLog = () => capo() && riga({ i: 'aggiorna', t: 'Ore da DamaLog', s: 'I turni di guida arrivano da soli', href: '#damalog' });
