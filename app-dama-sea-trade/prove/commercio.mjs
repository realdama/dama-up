/* Prove delle regole di commercio.js (ordini, listini, provvigioni, testo incollato, etichette) */
import assert from 'node:assert/strict'; import * as M from '../public/js/commercio.js'; import * as A from '../public/js/aste.js';
let n = 0; const prova = (nome, f) => { try { f(); n++; } catch (e) { console.error('NO ', nome, '\n', e.message); process.exitCode = 1; } }, uguale = (a, b) => assert.deepEqual(a, b);

prova('righe che non tornano: scartate o rimesse in riga', () => {
  assert.equal(M.pulisci({ cosa: 'richiesta', specie: ' ', consegna: '2026-12-24' }), null); assert.equal(M.pulisci({ cosa: 'richiesta', specie: 'Alici', consegna: '2026-02-31' }), null);
  const r = M.pulisci({ cosa: 'richiesta', specie: 'Alici', consegna: '2026-12-24', g: -5, prezzo: 1.5, stato: 'boh', extra: 1 }); uguale([r.g, r.prezzo, r.stato, r.chiusa, r.extra], [0, 0, 'nuovo', false, undefined]);
  assert.equal(M.pulisci({ cosa: 'richiesta', specie: 'Alici', consegna: '2026-12-24', stato: 'consegnato' }).chiusa, true); assert.equal(M.pulisci({ cosa: 'richiesta', specie: 'Alici', consegna: '2026-12-24', chiusa: true }).stato, 'consegnato');
  assert.equal(M.pulisci({ cosa: 'constructor' }), null); assert.equal(M.pulisci({ cosa: '__proto__' }), null); assert.equal(M.pulisci(null), null);
});
prova('contatti: gruppo WhatsApp, coordinate, certificazioni', () => {
  const c = M.pulisci({ cosa: 'contatto', tipo: 'gruppo', nome: 'Banchi', link: 'https://chat.whatsapp.com/AbC', lat: 41.4, lon: 12.6, cert: ['IFS', 'x', 'MSC'], provvigione: 3.456 }); uguale([c.link, c.lat, c.lon, c.cert, c.provvigione], ['https://chat.whatsapp.com/AbC', 41.4, 12.6, ['IFS', 'MSC'], 3.46]);
  assert.equal(M.pulisci({ cosa: 'contatto', nome: 'X', link: 'https://altro.com/a' }).link, ''); assert.equal('lat' in M.pulisci({ cosa: 'contatto', nome: 'X', lat: 200, lon: 3 }), false); assert.equal(M.pulisci({ cosa: 'contatto', nome: 'X' }).tipo, 'cliente');
});
prova('movimenti e note', () => {
  assert.equal(M.pulisci({ cosa: 'movimento', giorno: '2026-12-01', importo: 0 }), null); const m = M.pulisci({ cosa: 'movimento', giorno: '2026-12-01', importo: 1000, tipo: 'uscita', pagato: true, scadenza: '2026-12-10' }); assert.equal(m.scadenza, '');
  assert.equal(M.pulisci({ cosa: 'nota', testo: 'x', ora: '10:00' }).ora, ''); assert.equal(M.pulisci({ cosa: 'post', titolo: 'a' }), null);
});
const T = {
  conf: { cosa: 'conf', margine: 20, calo: 5, diritti: 4, trasporto: 60, imballo: 35 }, f1: { cosa: 'contatto', tipo: 'fornitore', nome: 'Rossi', provvigione: 5 }, f2: { cosa: 'contatto', tipo: 'fornitore', nome: 'Bianchi', provvigione: 0 }, c1: { cosa: 'contatto', tipo: 'cliente', nome: 'Mare Blu' },
  a: { cosa: 'richiesta', cliente: 'c1', fornitore: 'f1', specie: 'Alici', calibro: '', g: 10000, arrivati: 9500, prezzo: 500, consegna: '2026-11-10', stato: 'consegnato', chiusa: true }, b: { cosa: 'richiesta', cliente: 'c1', fornitore: 'f1', specie: 'Calamaro', calibro: '', g: 2000, arrivati: 0, prezzo: 1850, consegna: '2026-11-10', stato: 'consegnato', chiusa: true },
  c: { cosa: 'richiesta', cliente: 'c1', fornitore: 'f1', specie: 'Seppia', calibro: '', g: 1000, prezzo: 1000, consegna: '2026-11-12', stato: 'annullato', chiusa: true }, d: { cosa: 'richiesta', cliente: 'c1', fornitore: '', specie: 'Polpo', calibro: '', g: 3000, prezzo: 1200, consegna: '2026-12-23', stato: 'nuovo', chiusa: false },
  p1: { cosa: 'prezzo', contatto: 'f1', specie: 'Spigola', calibro: '400/600', prezzo: 1250, giorno: '2026-12-23' }, p2: { cosa: 'prezzo', contatto: 'f2', specie: 'spigola', calibro: '400/600', prezzo: 1190, giorno: '2026-12-22' }, p3: { cosa: 'prezzo', contatto: 'f2', specie: 'Orata', calibro: '', prezzo: 1000, giorno: '2026-12-01' }
};
prova('provvigioni: solo il consegnato, sul peso arrivato davvero', () => { const p = M.provvigioni(T, '2026-11'); assert.equal(p.length, 1); uguale([p[0].venduto, p[0].provv, p[0].g], [4750 + 3700, 423, 11500]); assert.equal(M.provvigioni(T, '2026-12').length, 0); });
prova('ordini: stesse persone e stesso giorno insieme; annullati fuori dal totale', () => { const o = M.ordini(T, () => true); assert.equal(o.length, 3); assert.equal(o[0].righe.length, 2); assert.equal(o[1].totale, 0); assert.equal(M.ordini(T).length, 1); });
prova('listino: vince il più basso, vecchi fuori, ricarico arrotondato', () => { const l = M.listino(T, { g: '2026-12-23', ricarico: 10 }); assert.equal(l.length, 1); uguale([l[0].base, l[0].prezzo, l[0].fornitore], [1190, 1310, 'f2']); assert.equal(M.conRicarico(1000, 10), 1100); assert.equal(M.conRicarico(1234, 0), 1234); assert.equal(M.listino(T, { g: '2026-12-23', giorni: 30 }).length, 2); });
prova('da fare: consegna di oggi, provvigioni del mese prima, niente importi negli avvisi', () => { const l = M.daFare(T, '2026-12-23').map(x => x.breve); assert.ok(l.includes('1 consegna oggi')); assert.ok(!l.some(x => /€|provvig/.test(x))); assert.ok(M.daFare(T, '2026-12-05').some(x => x.breve === '1 provvigione da fatturare')); assert.ok(!M.daFare({ ...T, m: { cosa: 'movimento', rif: 'prov|f1|2026-11', giorno: '2026-12-02', importo: 423, tipo: 'entrata', pagato: true } }, '2026-12-05').some(x => /provvig/.test(x.breve))); });
prova('massimo in asta: la formula concordata', () => assert.equal(A.tetto(2000, { ...A.CONF, margine: 20, calo: 5, diritti: 4, trasporto: 60, imballo: 35 }), 1374));

const L = (t, a) => prova('listino: ' + JSON.stringify(t).slice(0, 60), () => uguale(M.leggiListino(t).map(x => [x.specie, x.calibro, x.prezzo]), a));
L('Spigola 400/600 12,50 €/kg', [['Spigola', '400/600', 1250]]); L('- Alici 4.50', [['Alici', '', 450]]); L('Ricciola 5/7 kg  €16.90 al kg', [['Ricciola', '5/7 kg', 1690]]); L('*GAMBERO ROSSO* 1ª 45,00€', [['Gambero rosso 1ª', '', 4500]]); L('Orata 18', [['Orata', '', 1800]]);
L('Listino del 23/12/2026\nBuongiorno a tutti\nSeppia € 9,80\n\nPolpo 2/3 kg - 13,00 € al kg', [['Seppia', '', 980], ['Polpo', '2/3 kg', 1300]]); L('[23/12/26, 07:15:02] Mario: Calamaro 15,5', [['Calamaro', '', 1550]]); L('23/12/26, 07:15 - Mario: Totano 7,20', [['Totano', '', 720]]); L('Mazzancolla 20/30 pz 14,00', [['Mazzancolla', '20/30 pz', 1400]]); L('€ 11,00 Branzino 600+', [['Branzino', '600+', 1100]]); L('Tel 333 1234567', []); L('Totano 6,00', [['Totano', '', 600]]); L('Calamaro cal. 2 9,00', [['Calamaro', 'cal. 2', 900]]); L('Totale 120,00', []); L('Scampi U10 38,00', [['Scampi', 'U10', 3800]]);
const O = (t, a) => prova('ordine: ' + JSON.stringify(t).slice(0, 60), () => uguale(M.leggiOrdine(t).map(x => [x.specie, x.calibro, x.g, x.prezzo, x.note].filter((v, i) => i < 3 || v)), a));
O('10 kg alici, 5 kg di calamari a 18,50 e 2 casse di cozze', [['Alici', '', 10000], ['Calamari', '', 5000, 1850], ['Cozze', '', 0, '2 casse']]); O('Spigola 400/600 kg 12', []); O('12 kg spigola 400/600', [['Spigola', '400/600', 12000]]); O('alici 10 kg\norate 7,5kg', [['Alici', '', 10000], ['Orate', '', 7500]]); O('Ciao, mi servono 3 chili di triglie', [['Triglie', '', 3000]]); O('500 g gamberi', [['Gamberi', '', 500]]); O('5 polpi', [['Polpi', '', 5000]]); O('va bene grazie', []);

prova('etichetta: quello che la legge chiede', () => uguale(M.etichetta({ nome: 'Triglia di fango', latino: 'Mullus barbatus', zona: '37.1.3', attrezzo: 'Reti da traino' }), ['Triglia di fango (Mullus barbatus)', 'Pescato, zona FAO 37.1.3 Mar Mediterraneo, Sardegna e Tirreno', 'Attrezzo: reti da traino', 'Allergeni: pesce']));
prova('distanza: Anzio-Mazara circa 420 km', () => { const d = M.distanza([41.446, 12.629], [37.651, 12.589]); assert.ok(d > 415 && d < 428, d); });
prova('prezzo di vendita', () => { const a = M.prezzoVendita(1000, 30); uguale([a.netto, a.ivato, a.guadagno], [1300, 1430, 300]); assert.equal(M.prezzoVendita(1000, 20, 'margine').netto, 1250); assert.equal(M.prezzoVendita(1000, 100, 'margine'), null); });
console.log(process.exitCode ? 'commercio: ci sono errori' : `commercio: ${n} prove superate`);
