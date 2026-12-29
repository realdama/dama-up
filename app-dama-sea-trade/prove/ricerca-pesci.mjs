import assert from 'node:assert/strict';
import * as S from '../public/js/schede.js';
import { PESCI } from '../public/js/catalogo.js';
import { indicePesci, zonaGuida } from '../public/js/ricerca-pesci.js';
const trova=indicePesci(PESCI,S);
for(const p of PESCI) {
  assert.ok(trova(p.nome).pesci.includes(p),p.nome);
  assert.ok(trova(p.latino).pesci.includes(p),p.latino);
  if(p.fao && /^[A-Z]{3}$/.test(p.fao)) assert.ok(trova('FAO '+p.fao).pesci.includes(p),p.fao);
}
for(const x of S.PRODOTTI) assert.ok(trova(x.nome).prodotti.includes(x),x.nome);
assert.deepEqual(trova('Palombi').pesci.map(x => x.k),['palombo','palombo-stellato','palombo-punteggiato']);
for (const q of ['Gambero rosso Mozambico','Rosso Mazara','Rosso Momzabico','FAO 51.6']) assert.equal(trova(q).prodotti[0].k,'gambero-rosso');
assert.equal(trova('Viola Anzio').prodotti[0].k,'gambero-viola');
assert.equal(trova('Spigola allevata').dentro[0].k,'spigola');
assert.equal(trova('FAO 51.6').dentro.some(p => p.k==='gambero-indopacifico'),true);
assert.equal(trova('Carabineros Maxi').dentro[0].k,'carabinero');
assert.equal(trova('Orata allevata').dentro[0].k,'orata');
assert.equal(trova('Gamberi rossi Mazzara').prodotti[0].k,'gambero-rosso');
assert.equal(trova('gambero rosso seconda').prodotti[0].k,'gambero-rosso');
assert.equal(trova('Gallipoli gambero viola').prodotti[0].k,'gambero-viola');
assert.equal(trova('gambero viola Palamós').prodotti[0].k,'gambero-viola');
assert.equal(trova('FAO ARA').pesci[0].k,'gambero-viola');
assert.ok(trova('FAO 37.2.2').prodotti.find(x=>x.k==='gambero-rosso'));
assert.equal(zonaGuida('allevata'),'allevata');
assert.equal(zonaGuida('37.1.3'),'FAO 37.1.3');
for(const guida of S.PRODOTTI) for(const [,zone] of guida.pr || []) for(const area of zone.match(/\d{2}/g) || []) {
  assert.ok(trova('FAO '+area).prodotti.includes(guida),guida.k+' '+area);
}
assert.deepEqual(trova('specie-inesistente'), {pesci:[],prodotti:[],dentro:[]});
console.log('Ricerca offline ·',PESCI.length,'specie,',S.PRODOTTI.length,'guide, sinonimi, zone e calibri OK');
