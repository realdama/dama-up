import assert from 'node:assert/strict'; import zlib from 'node:zlib'; import { messaggi, leggiGruppo, testoDaFile, chiE, msgChiedi, msgGiorno, msgSettimana, msgMese } from '../public/js/gruppo.js';
const P = [{ id: 'l', nome: 'Luca' }, { id: 'm', nome: 'Marta Neri' }, { id: 'g', nome: 'Gianni' }], O = { oggi: '2026-12-22' };
const v = (t, turni = {}, o = {}) => leggiGruppo(t, P, turni, { ...O, ...o }), c = r => r.righe.map(x => [x.scheda || '?', x.giorno.slice(5), x.tipo, x.da ? x.da + '-' + x.a + ' ' + x.pausa : ''].join(' ').trim());
// iPhone: copia di più messaggi
let r = v('[21/12/26, 18:03:11] Luca: oggi 8-17 pausa 30\n[21/12/26, 18:05:02] ~ Marta Neri: ieri dalle 6 alle 14\n[21/12/26, 18:06:40] Gianni: ok grazie\n[22/12/26, 07:10:00] Gianni: oggi riposo');
assert.deepEqual(c(r), ['l 12-21 lavoro 08:00-17:00 30', 'm 12-20 lavoro 06:00-14:00 0', 'g 12-22 riposo']); assert.equal(r.letti, 4); assert.equal(r.vuoti, 1);
// Android copia, WhatsApp Web, esportazione Android con avvisi di sistema
assert.deepEqual(c(v('[21/12, 18:03] Luca: oggi 8-17 pausa 30')), ['l 12-21 lavoro 08:00-17:00 30']);
assert.deepEqual(c(v('[18:03, 21/12/2026] Marta: ho fatto 14-22')), ['m 12-21 lavoro 14:00-22:00 0']);
assert.deepEqual(c(v('20/12/26, 09:00 - Luca ha aggiunto Gianni\n20/12/26, 18:03 - Luca: dalle 7:30 alle 15\n20/12/26, 18:04 - Gianni: <Media omessi>')), ['l 12-20 lavoro 07:30-15:00 0']);
assert.deepEqual(c(v('[21/12/26, 6:03:11 PM] Luca: oggi 8-12')), ['l 12-21 lavoro 08:00-12:00 0']); assert.equal(messaggi('[21/12/26, 6:03:11 PM] Luca: x')[0].ora, '18:03');
// messaggio su più righe, uno scrive per tutti, nome nel testo
assert.deepEqual(c(v('[21/12/26, 20:00] Luca: Luca 8-16\nMarta 9-13\nGianni malattia')), ['l 12-21 lavoro 08:00-16:00 0', 'm 12-21 lavoro 09:00-13:00 0', 'g 12-21 malattia']);
// domande e chiacchiere non diventano ore
assert.deepEqual(c(v('[21/12/26, 20:00] Luca: domani chi è libero?\n[21/12/26, 20:01] Marta: buonasera a tutti\n[21/12/26, 20:02] Gianni: ci vediamo alle 9')), []);
// autore sconosciuto: si sceglie una volta, poi lo ricorda
r = v('[21/12/26, 20:00] +39 333 1234567: oggi 8-16'); assert.deepEqual(c(r), ['? 12-21 lavoro 08:00-16:00 0']); assert.ok(r.righe[0].avvisi.includes('Scegli la persona'));
assert.deepEqual(c(v('[21/12/26, 20:00] +39 333 1234567: oggi 8-16', {}, { alias: { '+39 333 1234567': 'g' } })), ['g 12-21 lavoro 08:00-16:00 0']);
assert.equal(chiE('Luca B.', P), 'l'); assert.equal(chiE('Luca', [...P, { id: 'l2', nome: 'Luca Due' }]), 'l'); assert.equal(chiE('Luca X', [{ id: 'a', nome: 'Luca A' }, { id: 'b', nome: 'Luca B' }]), '');
// già segnati, doppioni, giorno già occupato, due messaggi per lo stesso giorno, messaggi dell'app
const T = { t1: { scheda: 'l', giorno: '2026-12-21', tipo: 'lavoro', da: '08:00', a: '17:00', pausa: 30 } };
r = v('[21/12/26, 18:03] Luca: oggi 8-17 pausa 30', T); assert.equal(r.gia, 1); assert.equal(r.righe.length, 0);
r = v('[21/12/26, 18:03] Luca: oggi 8-18', T); assert.ok(r.righe[0].avvisi.some(a => a.includes('c’è già 08:00–17:00')));
r = v('[21/12/26, 18:03] Marta: oggi 8-17\n[21/12/26, 18:04] Marta: oggi 8-17\n[21/12/26, 18:09] Marta: scusate oggi 8-18'); assert.equal(r.righe.length, 2); assert.ok(r.righe[1].avvisi.some(a => /altro messaggio/.test(a)));
assert.equal(v('[21/12/26, 18:03] Luca: *Lunedì 21 dicembre*\nMarta: 08:00–17:00, 9h\n\n_Dama Work_').righe.length, 0);
// periodo, testo senza intestazioni, caratteri invisibili
assert.equal(v('[01/12/26, 18:03] Luca: oggi 8-17\n[21/12/26, 18:03] Luca: oggi 8-17', {}, { dal: '2026-12-15' }).righe.length, 1);
assert.deepEqual(c(v('Luca oggi 8-17\nMarta ieri 9-13')), ['l 12-22 lavoro 08:00-17:00 0', 'm 12-21 lavoro 09:00-13:00 0']);
assert.deepEqual(c(v('\u200e[21/12/26, 18:03:11] \u200eLuca: oggi 8\u201317')), ['l 12-21 lavoro 08:00-17:00 0']); assert.equal(v('').letti, 0);
// file di Esporta chat: zip compresso e txt
const nome = Buffer.from('_chat.txt'), txt = Buffer.from('[21/12/26, 18:03:11] Luca: oggi 8-17 pausa 30\n'.repeat(50)), z = zlib.deflateRawSync(txt), L = Buffer.alloc(30), K = Buffer.alloc(46), E = Buffer.alloc(22);
L.writeUInt32LE(0x04034b50); L.writeUInt16LE(8, 8); L.writeUInt32LE(z.length, 18); L.writeUInt32LE(txt.length, 22); L.writeUInt16LE(nome.length, 26); K.writeUInt32LE(0x02014b50); K.writeUInt16LE(8, 10); K.writeUInt32LE(z.length, 20); K.writeUInt32LE(txt.length, 24); K.writeUInt16LE(nome.length, 28); K.writeUInt32LE(0, 42); E.writeUInt32LE(0x06054b50); E.writeUInt16LE(1, 10); E.writeUInt32LE(46 + nome.length, 12); E.writeUInt32LE(30 + nome.length + z.length, 16);
assert.equal(await testoDaFile(new Blob([L, nome, z, K, nome, E])), txt.toString()); assert.equal(await testoDaFile(new Blob([txt])), txt.toString()); await assert.rejects(testoDaFile(new Blob([L, nome])));
// messaggi pronti: niente soldi, e l'app non rilegge i suoi
const R = [{ dal: '0000-00', tipo: 'settimana', oreSett: 2400, giorniSett: 5, notteDa: 1320, notteA: 300, paga: { modo: 'ora', base: 1000, extra: 0, notte: 0, festivo: 0, oraExtra: 0 } }], S = P.map(p => ({ ...p, regole: R }));
assert.match(msgChiedi(S, T, 'https://x/', '2026-12-21'), /Mancano: Marta Neri, Gianni[\s\S]*https:\/\/x\/#ore/); assert.match(msgGiorno(S, T, '2026-12-21'), /Luca: 08:00–17:00, 8h 30m\nMarta Neri: non ancora segnate/);
assert.match(msgSettimana(S, T, '2026-12-21'), /Luca: 8h 30m di 40h/); assert.match(msgMese(S, T, '2026-12'), /Luca: 8h 30m in 1 giorno/);
for (const m of [msgGiorno(S, T, '2026-12-21'), msgSettimana(S, T, '2026-12-21'), msgMese(S, T, '2026-12')]) { assert.ok(!/€/.test(m)); assert.equal(v('[22/12/26, 9:00] Luca: ' + m).righe.length, 0); }
console.log('gruppo: tutto ok');
