/* Dama Sea Trade: etichetta obbligatoria e prezzo di vendita. Le schede dei pesci sono in enciclopedia.js */
import * as M from './commercio.js'; import { PESCI } from './catalogo.js';
import { $, $$, h, avviso, numero } from './ui.js';
import { azioni, viste, vede, eur, riga, sotto, bott, ridisegna, num1, messaggio } from './comune.js';

const nomeP = k => PESCI.find(x => x.k === k)?.nome || '';
azioni.pesceLotto = k => azioni.itLotto('', null, null, { specie: nomeP(k) }); azioni.pesceOrdine = k => azioni.ordine('', null, null, { specie: nomeP(k) });

/* ---------- etichetta per il banco ---------- */
const nuovoLotto = () => ({ metodo:'', zona:'', attrezzo:'', paese:'', decongelato:false, scadenza:'' });
const E = { k:'', nome:'', latino:'', gruppo:'pesce', ...nuovoLotto() };
function specieEtichetta(k) {
  const p = PESCI.find(x => x.k === k);
  Object.assign(E, nuovoLotto(), { k, nome:p?.nome || '', latino:p?.latino || '', gruppo:p?.gruppo || 'pesce' });
}
azioni.etichettaDi = k => { specieEtichetta(k); if (location.hash === '#etichetta') ridisegna(); else location.hash = '#etichetta'; };
const manca = () => {
  if (!E.nome.trim() || !E.latino.trim()) return 'Inserisci il nome di vendita e il nome scientifico.';
  if (!E.metodo) return 'Verifica il metodo di produzione sul lotto.';
  if (E.metodo === 'pescato') {
    if (!E.zona) return 'Scegli la zona di pesca del lotto.';
    if (!E.attrezzo) return 'Indica l’attrezzo da pesca.';
  } else if (!E.paese.trim()) return E.metodo === 'dolce' ? 'Indica il corpo idrico e il paese.' : 'Indica il paese di allevamento.';
  return '';
};
const righeE = () => M.etichetta(E), testoE = () => righeE().join('\n');
const cartello = () => {
  const nota = manca();
  if (nota) return `<p class="nota" role="status">${h(nota)}</p>`;
  const [, ...r] = righeE();
  return `<div class="cartello"><b>${h(E.nome.trim())}</b><i>${h(E.latino)}</i>${r.map(x => `<span>${h(x)}</span>`).join('')}</div>`;
};
viste.etichetta = () => sotto('Etichetta', 'Compila la bozza con l’etichetta e i documenti del lotto.', `<div class="quadro tutta" id="et-v">${cartello()}</div>
  <div class="gr2 tutta">${bott('etCopia', 'Copia', '', 'copia')}${bott('etManda', 'WhatsApp', 'pieno', 'gruppo')}</div>
  <section class="quadro tutta sez"><label class="campo">Pesce<select data-et="k"><option value="">Un altro, lo scrivo io</option>${[...PESCI].sort((a, b) => a.nome.localeCompare(b.nome, 'it')).map(p => `<option value="${p.k}" ${p.k === E.k ? 'selected' : ''}>${h(p.nome)}</option>`).join('')}</select></label>
  <div class="gr2"><label class="campo">Nome in vendita<input data-et="nome" maxlength="60" value="${h(E.nome)}"></label><label class="campo">Nome scientifico<input data-et="latino" maxlength="80" autocapitalize="none" value="${h(E.latino)}"></label></div>
  <label class="campo">Come è prodotto<select data-et="metodo"><option value="">Scegli dal lotto</option>${[['pescato', 'Pescato in mare'], ['dolce', 'Pescato in acque dolci'], ['allevato', 'Allevato']].map(([k, n]) => `<option value="${k}" ${E.metodo === k ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
  ${E.metodo === 'pescato' ? `<label class="campo">Zona di pesca<select data-et="zona"><option value="">Scegli la zona FAO</option>${M.ZONE.map(([k, n]) => `<option value="${k}" ${E.zona === k ? 'selected' : ''}>FAO ${k}, ${h(n)}</option>`).join('')}</select></label><label class="campo">Attrezzo da pesca<select data-et="attrezzo"><option value="">Scegli</option>${M.ATTREZZI.map(a => `<option ${E.attrezzo === a ? 'selected' : ''}>${h(a)}</option>`).join('')}</select></label>` : E.metodo ? `<label class="campo">${E.metodo==='dolce'?'Corpo idrico e paese':'Paese di allevamento'}<input data-et="paese" maxlength="80" value="${h(E.paese)}"></label>` : ''}
  <label class="campo">Allergene<select data-et="gruppo">${[['pesce', 'pesce'], ['crostacei', 'crostacei'], ['molluschi', 'molluschi'], ['altro', 'nessuno dei 14 di legge']].map(([g, n]) => `<option value="${g}" ${E.gruppo === g ? 'selected' : ''}>${n}</option>`).join('')}</select></label><label class="campo">Da consumare entro, se serve<input type="date" data-et="scadenza" value="${E.scadenza}"></label><label class="levetta"><span>È stato decongelato</span><input type="checkbox" data-et="decongelato" ${E.decongelato ? 'checked' : ''}></label>
  <p class="nota">Regolamento (UE) 1379/2013, articolo 35. Il nome in vendita deve essere quello dell’elenco del Ministero: per i nomi doppi controlla lì.</p></section>`);
viste.etichetta.dopo = (_, v) => { for (const x of $$('[data-et]', v)) x.addEventListener(x.tagName === 'SELECT' || x.type === 'checkbox' || x.type === 'date' ? 'change' : 'input', () => { const k = x.dataset.et; E[k] = x.type === 'checkbox' ? x.checked : x.value; 
    if (k === 'k') { specieEtichetta(E.k); return ridisegna(); }
    if (k === 'metodo') { Object.assign(E,{ zona:'', attrezzo:'', paese:'' }); return ridisegna(); }
    $('#et-v',v).innerHTML = cartello();
  });
};
const pronta = () => { const m=manca(); if (m) avviso(m,{male:true}); return !m; };
azioni.etCopia = async () => { if (!pronta()) return; try { await navigator.clipboard.writeText(testoE()); avviso('Etichetta copiata.'); } catch { messaggio('Etichetta', testoE()); } };
azioni.etManda = () => { if (pronta()) messaggio('Etichetta', testoE()); };

/* ---------- prezzo di vendita ---------- */
const Z = { costo: '', scarto: '', come: 'ricarico', perc: '', iva: '10' }; try { Object.assign(Z, JSON.parse(localStorage.getItem('ds.calcolo')) || {}); } catch {}
const conto = () => { const c = Math.round((numero(Z.costo) || 0) * 100), s = Z.scarto ? numero(Z.scarto) : 0, p = Z.perc ? numero(Z.perc) : 0; if (!c) return '<p class="nota">Scrivi quanto lo paghi al chilo.</p>'; if (!(s >= 0 && s < 95)) return '<p class="err">Controlla lo scarto.</p>'; const pulito = Math.round(c / (1 - s / 100)), r = Number.isNaN(p) ? null : M.prezzoVendita(pulito, p, Z.come, +Z.iva); if (!r) return '<p class="err">Controlla la percentuale.</p>'; return `<div class="cifre"><div class="uno"><span class="k">Prezzo al cliente, IVA compresa</span><span class="v">${eur(r.ivato)}</span><small>al kg</small></div><div><span class="k">Senza IVA</span><span class="v">${eur(r.netto)}</span></div><div><span class="k">Guadagno al kg</span><span class="v">${eur(r.guadagno)}</span></div>${s ? `<div><span class="k">Costo vero al kg</span><span class="v">${eur(pulito)}</span><small>dopo lo scarto</small></div>` : ''}<div><span class="k">${Z.come === 'ricarico' ? 'Margine' : 'Ricarico'}</span><span class="v">${num1(Math.round((Z.come === 'ricarico' ? r.margine : r.ricarico) * 10) / 10)}%</span></div></div>`; };
viste.calcolo = () => sotto('Prezzo di vendita', 'Da quanto lo paghi a quanto lo vendi.', `<div class="quadro tutta sez"><div class="gr2"><label class="campo">Lo pago al kg<span class="unita"><input data-z="costo" inputmode="decimal" autocomplete="off" placeholder="0,00" value="${h(Z.costo)}"><span>€</span></span></label><label class="campo">Scarto di pulizia<span class="unita"><input data-z="scarto" inputmode="decimal" autocomplete="off" placeholder="0" value="${h(Z.scarto)}"><span>%</span></span></label></div>
  <div class="tre" role="group" aria-label="Come calcolo">${[['ricarico', 'Ricarico sul costo'], ['margine', 'Margine sul prezzo']].map(([k, n]) => `<button type="button" aria-pressed="${Z.come === k}" data-fai="calcoloC:${k}">${n}</button>`).join('')}</div><div class="gr2"><label class="campo">${Z.come === 'ricarico' ? 'Ricarico' : 'Margine'}<span class="unita"><input data-z="perc" inputmode="decimal" autocomplete="off" placeholder="0" value="${h(Z.perc)}"><span>%</span></span></label><label class="campo">IVA<select data-z="iva">${['4', '10', '22'].map(i => `<option value="${i}" ${Z.iva === i ? 'selected' : ''}>${i}%</option>`).join('')}</select></label></div><p class="nota">Il pesce di solito è al 10%. Per aragoste, astici e ostriche chiedi conferma al commercialista.</p></div><div class="tutta" id="cz-r">${conto()}</div>${vede('aste') ? `<div class="lista tutta">${riga({ i: 'pesce', t: 'Fin dove posso battere?', s: 'Dal prezzo di vendita al massimo in asta', href: '#aste/prezzi' })}</div>` : ''}`);
viste.calcolo.dopo = (_, v) => { for (const x of $$('[data-z]', v)) x.addEventListener(x.tagName === 'SELECT' ? 'change' : 'input', () => { Z[x.dataset.z] = x.value; try { localStorage.setItem('ds.calcolo', JSON.stringify(Z)); } catch {} $('#cz-r', v).innerHTML = conto(); }); };
azioni.calcoloC = k => { Z.come = k; ridisegna(); };
