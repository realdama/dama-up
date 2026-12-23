import assert from 'node:assert/strict';
import * as C from '../public/js/calcoli.js';
const R = { ...C.REGOLA }, t = (da, a, pausa = 0, pausaNotte = 0) => C.calcola({ tipo: 'lavoro', da, a, pausa, pausaNotte }, R);
// turni semplici, notte, mezzanotte
assert.equal(t('08:00', '16:30', 30).netto, 480); assert.equal(t('08:00', '16:30', 30).notte, 0);
let x = t('22:00', '06:00', 30, 30); assert.deepEqual([x.netto, x.notte, x.dopo], [450, 390, true]);
x = t('20:00', '02:00'); assert.deepEqual([x.netto, x.notte], [360, 240]);
x = t('03:00', '09:00'); assert.deepEqual([x.netto, x.notte], [360, 120]);
x = t('04:00', '23:00', 60); assert.deepEqual([x.netto, x.notte], [1080, 120]);
assert.ok(t('08:00', '08:00').err); assert.ok(t('08:00', '09:00', 60).err); assert.ok(t('08:00', '12:00', 10, 20).err); assert.ok(t('8:00', '12:00').err);
assert.equal(t('22:00', '05:00', 30).serveNotte, 30); assert.equal(C.pausaNotteMinima({ tipo: 'lavoro', da: '22:00', a: '05:00', pausa: 30 }, R), 30);
x = C.calcola({ tipo: 'lavoro', da: '01:00', a: '05:00' }, { ...R, notteDa: 0, notteA: 240 }); assert.equal(x.notte, 180);
x = C.calcola({ tipo: 'lavoro', da: '21:00', a: '04:00' }, { ...R, notteA: 180 }); assert.equal(x.notte, 300);
// uguale a un conto minuto per minuto, 4000 casi
let s = 7; const rnd = n => (s = s * 48271 % 2147483647) % n;
for (let i = 0; i < 4000; i++) {
  const da = rnd(1440), a = rnd(1440); if (da === a) continue; const r = { ...R, notteDa: 1200 + rnd(239), notteA: rnd(420) }; let n = 0, fine = a < da ? a + 1440 : a;
  for (let m = da; m < fine; m++) { const k = m % 1440; if (k >= r.notteDa || k < r.notteA) n++; }
  const c = C.calcola({ tipo: 'lavoro', da: C.ora(da), a: C.ora(a) }, r); assert.equal(c.netto, fine - da); assert.equal(c.notte, n, `${C.ora(da)}-${C.ora(a)} ${r.notteDa} ${r.notteA}`);
}
// feste
assert.equal(C.pasqua(2026), '2026-04-05'); assert.equal(C.pasqua(2027), '2027-03-28'); assert.equal(C.pasqua(2024), '2024-03-31');
assert.equal(C.festa('2026-04-06'), 'Pasquetta'); assert.equal(C.festa('2026-10-04'), 'San Francesco'); assert.equal(C.festa('2025-10-04'), ''); assert.ok(C.festivo('2026-12-27')); assert.ok(!C.festivo('2026-12-22'));
// settimane a cavallo dei mesi
assert.equal(C.lunedi('2026-12-22'), '2026-12-21'); assert.equal(C.lunedi('2026-12-27'), '2026-12-21'); assert.equal(C.settimaneMese('2026-12').length, 5); assert.equal(C.settimaneMese('2026-12')[0][0], '2026-11-30'); assert.equal(C.settimaneMese('2026-12').at(-1)[6], '2027-01-03');
assert.equal(C.piu('2026-03-28', 2), '2026-03-30'); assert.equal(C.piuMesi('2026-12', 1), '2027-01'); assert.equal(C.piuMesi('2026-01', -1), '2025-12');
// straordinario oltre la soglia, giorno per giorno; assenze giustificate; ore mancanti
const S = { id: 'a', regole: [{ dal: '0000-00', oreSett: 2400, giorniSett: 5, paga: { modo: 'ora', base: 1000, extra: 25, notte: 20, festivo: 30 } }], kg: { attivo: true } }, T = {}, L = (g, da, a, p) => T[g + da] = { scheda: 'a', giorno: g, tipo: 'lavoro', da, a, pausa: p || 0 };
for (const g of ['07', '08', '09', '10', '11']) L('2026-12-' + g, '08:00', '17:00', 60); L('2026-12-12', '08:00', '12:00');
let M = C.calcMese(S, '2026-12', T, {}, '2026-12-22'); let w = M.sett[1];
assert.equal(w.tot, 2640); assert.equal(w.extra, 240); assert.equal(w.righe[5].extra, 240); assert.equal(w.stato, 'extra'); assert.equal(M.extra, 240); assert.equal(M.lavorati, 6);
assert.equal(M.festive, 480); // 8 dicembre
assert.equal(M.paga.base, 44000); assert.equal(M.paga.extra, 1000); assert.equal(M.paga.festivo, 2400); assert.equal(M.paga.tot, 47400);
L('2026-12-14', '08:00', '16:00'); T.f = { scheda: 'a', giorno: '2026-12-15', tipo: 'ferie' }; T.m = { scheda: 'a', giorno: '2026-12-16', tipo: 'permesso', ore: 120 };
M = C.calcMese(S, '2026-12', T, {}, '2026-12-22'); w = M.sett[2]; assert.equal(w.giust, 600); assert.equal(w.manca, 2400 - 480 - 600); assert.equal(w.stato, 'incompleta'); assert.equal(M.ferie, 1); assert.equal(M.permesso, 1);
// due turni nello stesso giorno
L('2026-12-14', '18:00', '20:00'); assert.equal(C.calcMese(S, '2026-12', T).giorni['2026-12-14'].netto, 600);
// regole che cambiano da un mese in poi
const S2 = { id: 'a', regole: [{ dal: '0000-00', tipo: 'giornata', paga: { modo: 'giorno', base: 10000 } }, { dal: '2026-12', tipo: 'settimana', oreSett: 1800, paga: { modo: 'no' } }] };
assert.equal(C.regolaPer(S2, '2026-11').paga.base, 10000); assert.equal(C.obiettivo(C.regolaPer(S2, '2026-11')), 0); assert.equal(C.obiettivo(C.regolaPer(S2, '2027-01')), 1800);
// a giornata: due turni lo stesso giorno = una giornata
const T3 = { a: { scheda: 'a', giorno: '2026-11-03', tipo: 'lavoro', da: '05:00', a: '09:00' }, b: { scheda: 'a', giorno: '2026-11-03', tipo: 'lavoro', da: '15:00', a: '18:00' } }; assert.equal(C.calcMese(S2, '2026-11', T3).paga.tot, 10000);
// kg: totale del mese al posto delle giornate
const K = { a: { scheda: 'a', giorno: '2026-12-01', g: 12500, tariffa: 20 }, b: { scheda: 'a', giorno: '2026-12-02', g: 3333, tariffa: 10 } };
assert.equal(C.calcKg(K, 'a', '2026-12').cent, 250 + 33); K.c = { scheda: 'a', giorno: '2026-12', g: 1000000, tariffa: 20 }; assert.equal(C.calcKg(K, 'a', '2026-12').cent, 20000); assert.equal(C.calcMese(S, '2026-12', {}, K).paga.kg, 20000);
// controlli
const Q = { a: { scheda: 'a', giorno: '2026-12-01', tipo: 'lavoro', da: '22:00', a: '06:00', pausa: 30, pausaNotte: 30 }, b: { scheda: 'a', giorno: '2026-12-02', tipo: 'lavoro', da: '05:00', a: '09:00' }, c: { scheda: 'a', giorno: '2026-12-02', tipo: 'lavoro', da: '20:00', a: '23:00' }, d: { scheda: 'a', giorno: '2026-12-03', tipo: 'lavoro', da: '07:00', a: '15:00' }, e: { scheda: 'a', giorno: '2026-12-04', tipo: 'lavoro', da: '07:00', a: '07:00' } };
const cc = C.controlli(S, '2026-12', Q, '2026-12-05').map(z => z.tit); for (const z of ['Turni sovrapposti', 'Riposo sotto le 11 ore', 'Pausa non segnata', 'Orario da correggere']) assert.ok(cc.includes(z), z + ' ' + cc);
// timbratura: pausa di notte calcolata da sola, ora legale compresa
const at = z => Date.parse(z); let ch = C.chiudiTimbro({ inizio: at('2026-12-21T21:00:20Z'), pause: [{ da: at('2026-12-22T00:00:00Z'), a: at('2026-12-22T00:30:00Z') }] }, R, at('2026-12-22T05:00:10Z'));
assert.deepEqual(ch, { giorno: '2026-12-21', tipo: 'lavoro', da: '22:00', a: '06:00', pausa: 30, pausaNotte: 30 }); assert.ok(!C.calcola(ch, R).err);
ch = C.chiudiTimbro({ inizio: at('2026-12-21T09:00:00Z') }, R, at('2026-12-21T09:00:05Z')); assert.ok(!C.calcola(ch, R).err);
assert.equal(C.hm(450), '7h 30m'); assert.equal(C.hm(2400), '40h'); assert.equal(C.hm(-90), '−1h 30m');
// prima del primo giorno compilato i vuoti non contano
{ const w = C.calcSettimana(S, C.settimana('2026-12-22'), {}, '2026-12-22'); assert.equal(w.stato, 'corso'); assert.equal(w.manca, w.ob); assert.ok(w.ob > 0); }
{ const n = { a: { scheda: 'a', giorno: '2026-12-16', tipo: 'lavoro', da: '08:00', a: '16:00' } }, m = C.calcMese(S, '2026-12', n, {}, '2026-12-22'); assert.deepEqual(m.sett.map(x => x.stato), ['vuota', 'vuota', 'parziale', 'corso', 'futura']); assert.equal(m.manca, 0); assert.equal(m.vuoti, 5); assert.equal(C.calcMese(S, '2026-12', {}, {}, '2026-12-22').vuoti, 0); assert.equal(C.controlli(S, '2026-12', {}, '2026-12-22').length, 0); { const v = C.calcMese(S, '2026-12', {}, {}, '2026-12-22'); assert.equal(v.manca, 0); assert.equal(v.sett[3].manca, v.sett[3].ob); assert.deepEqual(v.sett.map(x => x.stato), ['vuota', 'vuota', 'vuota', 'corso', 'futura']); } }
/* turni già divisi per scheda: stesso risultato di prima, e dopo ogni avviso si vedono i cambi */
{ const T = {}; for (let i = 0; i < 60; i++) T['t' + i] = { scheda: 'abc'[i % 3], giorno: C.piu('2026-12-01', i % 20), tipo: 'lavoro', da: C.ora(300 + i * 7), a: '16:00' }; const lenti = 'abcd'.split('').map(s => C.perGiorno(T, s)); C.turniCambiati(T); assert.deepEqual('abcd'.split('').map(s => C.perGiorno(T, s)), lenti); T.nuovo = { scheda: 'd', giorno: '2026-12-05', tipo: 'riposo' }; delete T.t0; C.turniCambiati(T); assert.equal(C.perGiorno(T, 'd')['2026-12-05'].length, 1); assert.deepEqual(C.perGiorno({ ...T }, 'a'), C.perGiorno(T, 'a')); }
console.log('calcoli: tutto ok');
