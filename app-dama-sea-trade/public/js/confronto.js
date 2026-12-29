/* Simulazione locale della scheda. Non cambia listini, ordini o preferenze. */
import { h, numero } from './ui.js';
import { eur, num1 } from './comune.js';
import { pezziAlKg, prezzoBanco, riferimenti } from './banco.js';

const fascia = (a,b) => a === b ? eur(a) : eur(a).replace(/\s*€$/, '') + ' – ' + eur(b);
const tasso = (v, max) => Number.isFinite(v) && v >= 0 && v < max;
const campo = (nome,label,valore='',segnaposto='') => `<label class="campo">${label}
  <input data-banco="${nome}" autocomplete="off" inputmode="decimal" maxlength="10" value="${h(valore)}" placeholder="${h(segnaposto)}"></label>`;
const importo = (nome,prezzo) => `<span><small>${nome}</small><b>${prezzo}</b></span>`;
const inserisci = testo => `<p class="nota">${testo}</p>`;
function esito(d, voci) {
  const scarto=numero(d.scarto), margine=numero(d.margine), iva=numero(d.iva);
  const c=Math.round(numero(d.costo)*100);
  const r=d.fonte==='mio' ? {da:c,a:c,tipo:'manuale'} : voci[Number(d.fonte)];
  if (!r || !(r.da>0)) return inserisci('Inserisci il costo del fornitore al kg, IVA esclusa.');
  if (!tasso(scarto,100)) return inserisci('Lo scarto deve essere compreso tra 0 e meno del 100%.');
  if (!tasso(margine,100)) return inserisci('Il margine deve essere compreso tra 0 e meno del 100%.');
  if (!tasso(iva,101) || iva>100) return inserisci('Verifica la percentuale IVA.');
  const min=prezzoBanco(r.da,scarto,margine,iva), max=prezzoBanco(r.a,scarto,margine,iva);
  if (!min || !max) return inserisci('Verifica gli importi inseriti.');
  const titolo={storico:'Ingrosso storico',asta:'Prezzo d’asta',manuale:'Costo fornitore',fornitore:'Costo fornitore'}[r.tipo];
  return `<div class="banco-uscita">
    ${importo(titolo+' · €/kg',fascia(min.costo,max.costo))}
    ${scarto?importo('Costo dopo lo scarto',fascia(min.pulito,max.pulito)):''}
    ${importo('Banco stimato · IVA inclusa al kg',fascia(min.banco,max.banco))}
  </div>`;
}
const opzione = (x,i,v) => `<option value="${i}" ${v===String(i)?'selected':''}>${h(x.nome)} · ${fascia(x.da,x.a)}</option>`;
const confezione = () => `<details class="quadro pezzi-banco">
  <summary>Quanti pezzi al kg?</summary><div class="gr2">
    ${campo('pezzi','Pezzi contati','','Es. 12')}${campo('peso','Peso netto (g)','','Es. 500')}
  </div><p class="nota" data-calibro aria-live="polite">Inserisci i dati della stessa confezione.</p>
</details>`;

export function confronto(p,s,listini) {
  const voci=riferimenti(s,listini);
  const d={fonte:voci.length?'0':'mio',costo:'',scarto:'0',margine:'30',iva:'10'};
  return `<div class="quadro simulazione-banco" data-simulazione>
    <label class="campo">Base di acquisto
      <select data-banco="fonte">
        <option value="mio" ${voci.length?'':'selected'}>Inserisci il costo del fornitore</option>
        ${voci.map((x,i)=>opzione(x,i,d.fonte)).join('')}
      </select>
    </label>
    <div data-manuale ${voci.length?'hidden':''}>${campo('costo','Fornitore · €/kg senza IVA','','Es. 12,00')}</div>
    <div class="banco-tassi">${campo('scarto','Scarto %',d.scarto)}${campo('margine','Margine %',d.margine)}${campo('iva','IVA %',d.iva)}</div>
    <div data-esito aria-live="polite" aria-atomic="true">${esito(d,voci)}</div>
    <p class="nota">Simulazione con margine sul prezzo di vendita netto. Verifica l’IVA e lo scarto del lotto. Il risultato esclude trasporto e altri costi.</p>
  </div>${p.gruppo==='crostacei'?confezione():''}`;
}

// Una sincronizzazione in arrivo può ridisegnare la stessa scheda mentre si confrontano i prezzi.
// Il modulo dura solo finché si resta sulla pagina e non scrive i costi sul dispositivo.
const bozze = new WeakMap();
export function attivaConfronto(v,s,listini,stessa) {
  const box=v.querySelector('[data-simulazione]');
  if (!box) return;
  const voci=riferimenti(s,listini);
  const precedente = stessa && bozze.get(v);
  bozze.delete(v);
  const aggiorna=()=>{

    const d=Object.fromEntries([...v.querySelectorAll('[data-banco]')].map(e=>[e.dataset.banco,e.value]));
    bozze.set(v,{s,d,aperto:!!v.querySelector('.pezzi-banco')?.open,prezzo:JSON.stringify(voci[Number(d.fonte)])});
    box.querySelector('[data-manuale]').hidden=d.fonte!=='mio';
    box.querySelector('[data-esito]').innerHTML=esito(d,voci);
    const calibro=v.querySelector('[data-calibro]');
    if(calibro) {
      const r=pezziAlKg(numero(d.pezzi),numero(d.peso));
      calibro.textContent=r ? num1(r.perKg)+' pezzi al kg · '+num1(r.grammi)+' g in media per pezzo' :
        'Indica il numero intero di pezzi e il peso netto in grammi.';
    }
  };
  if (precedente?.s===s) {
    const {d,aperto,prezzo}=precedente;
    // Un aggiornamento del listino può spostare un'opzione o toglierla.
    const i=prezzo ? voci.findIndex(x=>JSON.stringify(x)===prezzo) : -1;
    d.fonte=i<0?'mio':String(i);
    for(const el of v.querySelectorAll('[data-banco]')) el.value=d[el.dataset.banco] ?? '';
    if(aperto && v.querySelector('.pezzi-banco')) v.querySelector('.pezzi-banco').open=true;
    aggiorna();
  }
  for (const el of v.querySelectorAll('[data-banco]')) el.addEventListener(el.tagName==='SELECT'?'change':'input',aggiorna);
}
