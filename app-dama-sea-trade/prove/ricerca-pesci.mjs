import assert from 'node:assert/strict';
import * as S from '../public/js/schede.js';
import { PESCI } from '../public/js/catalogo.js';
import { indicePesci } from '../public/js/ricerca-pesci.js';
const trova=indicePesci(PESCI,S);
for(const p of PESCI) {
  assert.ok(trova(p.nome).pesci.includes(p),p.nome);
  assert.ok(trova(p.latino).pesci.includes(p),p.latino);
  if(p.fao && /^[A-Z]{3}$/.test(p.fao)) assert.ok(trova('FAO '+p.fao).pesci.includes(p),p.fao);
}
for(const x of S.PRODOTTI) assert.ok(trova(x.nome).prodotti.includes(x),x.nome);
assert.equal(trova('Palombi').pesci[0].k,'palombo');
assert.equal(trova('Carabineros Maxi').dentro[0].k,'carabinero');
assert.equal(trova('Orata allevata').dentro[0].k,'orata');
assert.equal(trova('Gamberi rossi Mazzara').prodotti[0].k,'gambero-rosso');
assert.equal(trova('gambero rosso seconda').prodotti[0].k,'gambero-rosso');
assert.equal(trova('Gallipoli gambero viola').prodotti[0].k,'gambero-viola');
assert.equal(trova('gambero viola Palamós').prodotti[0].k,'gambero-viola');
assert.equal(trova('FAO ARA').pesci[0].k,'gambero-viola');
assert.ok(trova('FAO 37.2.2').prodotti.find(x=>x.k==='gambero-rosso'));
assert.deepEqual(trova('specie-inesistente'), {pesci:[],prodotti:[],dentro:[]});
console.log('Ricerca offline ·',PESCI.length,'specie,',S.PRODOTTI.length,'guide, sinonimi, zone e calibri OK');
