import assert from 'node:assert/strict';
import { prezzoBanco, riferimenti, pezziAlKg } from '../public/js/banco.js';
import { SCHEDE } from '../public/js/schede.js';
assert.deepEqual(prezzoBanco(1200, 25, 30, 10), { costo:1200, pulito:1600, netto:2286, banco:2514 });
assert.equal(prezzoBanco(2400, 0, 30, 10).banco,3771);
assert.equal(prezzoBanco(999, 0, 0, 0).banco,999);
for(const v of [-1, 100, Infinity, NaN]) {
  assert.equal(prezzoBanco(1000,v,30,10),null);
  assert.equal(prezzoBanco(1000,25,v,10),null);
}
for (const v of [0,null,1.5,-1,Infinity]) assert.equal(prezzoBanco(v,0,30,10),null);
assert.deepEqual(pezziAlKg(12,500), {perKg:24,grammi:500/12});
for (const v of [0, -2, 1.5, NaN]) assert.equal(pezziAlKg(v,1000),null);
assert.equal(pezziAlKg(5,0),null);
const opzioni=riferimenti(SCHEDE.orata,[{fornitori:[{prezzo:1450,giorno:'2026-01-02',calibro:'400-600 g'}],asta:1350,astaG:'2026-01-01'}]);
assert.deepEqual(opzioni.map(r=>r.tipo),['fornitore','asta','storico','storico','storico']);
assert.equal(opzioni[0].da,1450);
assert.deepEqual(opzioni.slice(-3).map(r=>[r.da,r.a]),[[830,830],[1200,1700],[3200,3500]]);
assert.equal(riferimenti({p:[['Prezzo al banco',25,30,'D','2026-12']]},[]).length,0);
for (const s of Object.values(SCHEDE)) for (const x of riferimenti(s,[])) {
  assert.ok(prezzoBanco(x.da,0,30,10).banco <= prezzoBanco(x.a,0,30,10).banco);
}
console.log('Banco · scarto, margine, IVA, prezzo manuale, fasce, fonti e calibro OK');
