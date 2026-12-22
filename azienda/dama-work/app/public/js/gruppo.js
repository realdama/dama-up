/* Dama Work: legge i messaggi copiati (o esportati) da un gruppo WhatsApp e prepara quelli da mandare. Non salva niente. */
import { capisci, liscio } from './voce.js'; import * as C from './calcoli.js';
const INV = /[\u200e\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g, G = '(\\d{1,2})[/.-](\\d{1,2})(?:[/.-](\\d{2,4}))?', H = '(\\d{1,2})[:.](\\d{2})(?:[:.]\\d{2})?(?:\\s*([ap])\\.?\\s?m\\.?)?';
/* iPhone e Android: [22/12/26, 18:03:11] Nome: …   WhatsApp Web: [18:03, 22/12/2026] Nome: …   Esporta chat Android: 22/12/26, 18:03 - Nome: … */
const FORME = [[new RegExp('^\\[' + G + ',?\\s+' + H + '\\]\\s*(.*)$', 'i'), m => [m[1], m[2], m[3], m[4], m[5], m[6], m[7]]], [new RegExp('^\\[' + H + ',\\s*' + G + '\\]\\s*(.*)$', 'i'), m => [m[4], m[5], m[6], m[1], m[2], m[3], m[7]]], [new RegExp('^' + G + ',?\\s+' + H + '\\s+[-–]\\s+(.*)$', 'i'), m => m[3] ? [m[1], m[2], m[3], m[4], m[5], m[6], m[7]] : null]];
const testa = (r, oggi) => {
  for (const [re, f] of FORME) { const m = r.match(re), x = m && f(m); if (!x) continue; let [g, me, a, h, mi, ap, resto] = x; h = +h % (ap ? 12 : 24) + (ap?.toLowerCase() === 'p' ? 12 : 0);
    let d = (a ? (a.length === 2 ? '20' + a : a) : oggi.slice(0, 4)) + '-' + C.DUE(me) + '-' + C.DUE(g); if (!C.okGiorno(d)) continue; if (!a && d > C.piu(oggi, 1)) d = (+oggi.slice(0, 4) - 1) + d.slice(4); if (!C.okGiorno(d)) continue;
    const n = resto.match(/^([^:]{1,60}):(?:\s|$)(.*)$/); return { giorno: d, ora: C.DUE(h) + ':' + mi, autore: n ? n[1].replace(/^~\s*/, '').trim() : null, testo: n ? n[2] : '' }; }
  return null;
};
export function messaggi(grezzo, oggi = C.oggi()) {
  const out = []; let cor = null, senza = [];
  for (const r of String(grezzo).replace(INV, '').replace(/[\u00a0\u202f]/g, ' ').split(/\r?\n/)) { const t = testa(r.trim(), oggi); if (t) { cor = t.autore ? t : { ...t, scarta: true }; if (t.autore) out.push(t); } else if (cor) cor.testo += '\n' + r; else senza.push(r); }
  if (senza.join('').trim()) out.unshift({ giorno: oggi, ora: '', autore: '', testo: senza.join('\n') });
  return out.map(m => ({ ...m, testo: m.testo.replace(/<Questo messaggio è stato modificato>/gi, '').trim() })).filter(m => m.testo);
}
export const chiave = a => liscio(a).replace(/[^a-z0-9+]+/g, ' ').trim();
export function chiE(autore, persone, alias = {}) {
  const k = chiave(autore); if (!k) return ''; if (alias[k] && persone.some(p => p.id === alias[k])) return alias[k];
  const pari = persone.filter(p => chiave(p.nome) === k); if (pari.length === 1) return pari[0].id;
  const primo = k.split(' ')[0], l = persone.filter(p => chiave(p.nome).split(' ')[0] === primo); return l.length === 1 ? l[0].id : '';
}
/* turni: quelli già in archivio. Torna { righe, letti, vuoti, gia } */
export function leggiGruppo(grezzo, persone, turni = {}, { oggi = C.oggi(), alias = {}, dal = '' } = {}) {
  const tutti = messaggi(grezzo, oggi), l = tutti.filter(m => (!dal || m.giorno >= dal) && !/Dama Work/.test(m.testo)), righe = []; let vuoti = 0, gia = 0; const visti = new Map();
  for (const [n, m] of l.entries()) {
    const io = m.autore ? chiE(m.autore, persone, alias) : ''; // le domande non sono ore
    const t = m.testo.split('\n').filter(x => !/\?\s*$/.test(x)).join('\n'), r = t && t.length <= 1500 && /\d|ripos|liber|feri|malat|mutua|permess|assen/i.test(t) ? capisci(t, persone, { oggi: m.giorno, mese: m.giorno.slice(0, 7), io }).filter(x => x.tipo !== 'lavoro' || (x.da && x.a)) : [];
    if (!r.length) { vuoti++; continue; }
    for (const x of r) {
      const k = x.scheda + '|' + x.giorno, uguale = y => y.scheda === x.scheda && y.giorno === x.giorno && y.tipo === x.tipo && (y.da || '') === (x.da || '') && (y.a || '') === (x.a || '');
      if (x.scheda) { if (Object.values(turni).some(uguale)) { gia++; continue; } if (righe.some(uguale)) continue; }
      const av = x.avvisi.filter(a => !/^Giorno non detto/.test(a)), c = x.scheda && Object.values(turni).filter(y => y.scheda === x.scheda && y.giorno === x.giorno);
      if (c?.length) av.push('Quel giorno c’è già ' + c.map(y => y.tipo === 'lavoro' ? y.da + '–' + y.a : C.TIPI[y.tipo].toLowerCase()).join(' e '));
      if (x.scheda && visti.has(k) && visti.get(k) !== n) av.push('C’è un altro messaggio per lo stesso giorno'); if (x.scheda) visti.set(k, n);
      righe.push({ ...x, avvisi: av, autore: m.autore, quando: m.ora ? m.giorno + ' ' + m.ora : '', frase: m.testo.replace(/\s+/g, ' ').slice(0, 160) });
    }
  }
  return { righe, letti: l.length, vuoti, gia };
}
/* il file di "Esporta chat": .txt, oppure .zip con dentro il .txt */
export async function testoDaFile(f) {
  const b = await f.arrayBuffer(), v = new DataView(b), dec = new TextDecoder(); if (b.byteLength < 4 || v.getUint32(0, true) !== 0x04034b50) return dec.decode(b);
  let e = b.byteLength - 22; while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--; if (e < 0) throw new Error('File zip non leggibile.');
  for (let n = v.getUint16(e + 10, true), p = v.getUint32(e + 16, true); n--;) {
    const met = v.getUint16(p + 10, true), lun = v.getUint32(p + 20, true), ln = v.getUint16(p + 28, true), nome = dec.decode(new Uint8Array(b, p + 46, ln)), off = v.getUint32(p + 42, true);
    if (/\.txt$/i.test(nome)) { const da = off + 30 + v.getUint16(off + 26, true) + v.getUint16(off + 28, true), pz = new Blob([new Uint8Array(b, da, lun)]); return met === 0 ? pz.text() : new Response(pz.stream().pipeThrough(new DecompressionStream('deflate-raw'))).text(); }
    p += 46 + ln + v.getUint16(p + 30, true) + v.getUint16(p + 32, true);
  }
  throw new Error('Nel file non c’è una chat.');
}

/* ---------- messaggi pronti per il gruppo: solo ore, mai soldi ---------- */
const Gr = s => s[0].toUpperCase() + s.slice(1), FIRMA = '\n\n_Dama Work_', lungo = g => C.data(g).toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long' }), corto = g => C.data(g).toLocaleDateString('it-IT', { day: 'numeric', month: 'short' });
const del = (s, g, turni) => Object.values(turni).filter(t => t.scheda === s.id && t.giorno === g).sort((a, b) => (a.da || '').localeCompare(b.da || ''));
export const mancano = (l, turni, g = C.oggi()) => l.filter(s => !del(s, g, turni).length);
export function msgChiedi(l, turni, url, g = C.oggi()) { const m = mancano(l, turni, g); return `*Ore di ${lungo(g)}*\n${m.length ? 'Mancano: ' + m.map(s => s.nome).join(', ') : 'Ci sono tutte, grazie.'}${m.length ? `\n\nScrivetele qui, per esempio:\noggi 8-17 pausa 30\noppure segnatele nell’app: ${url}#ore` : ''}${FIRMA}`; }
export function msgGiorno(l, turni, g = C.oggi()) { return `*${Gr(lungo(g))}*\n` + l.map(s => { const t = del(s, g, turni), n = t.reduce((a, x) => a + (x.tipo === 'lavoro' ? C.calcola(x, C.regolaPer(s, g.slice(0, 7))).netto || 0 : 0), 0); return s.nome + ': ' + (t.length ? t.map(x => x.tipo === 'lavoro' ? x.da + '–' + x.a : C.TIPI[x.tipo].toLowerCase()).join(' e ') + (n ? ', ' + C.hm(n) : '') : 'non ancora segnate'); }).join('\n') + FIRMA; }
export function msgSettimana(l, turni, g = C.oggi()) { const w = C.settimana(g); return `*Settimana dal ${corto(w[0])} al ${corto(w[6])}*\n` + l.map(s => { const x = C.calcSettimana(s, w, C.perGiorno(turni, s.id)); return s.nome + ': ' + C.hm(x.tot) + (x.ob ? ' di ' + C.hm(x.ob) : '') + (x.giust ? ', assenze ' + C.hm(x.giust) : '') + (x.extra ? ', extra ' + C.hm(x.extra) : x.manca ? ', mancano ' + C.hm(x.manca) : ''); }).join('\n') + FIRMA; }
export function msgMese(l, turni, m) { return `*${Gr(C.data(m + '-01').toLocaleDateString('it-IT', { month: 'long', year: 'numeric' }))}*\n` + l.map(s => { const x = C.calcMese(s, m, turni); return s.nome + ': ' + C.hm(x.tot) + ' in ' + x.lavorati + (x.lavorati === 1 ? ' giorno' : ' giorni') + (x.extra ? ', extra ' + C.hm(x.extra) : '') + ['ferie', 'malattia', 'permesso'].filter(k => x[k]).map(k => ', ' + C.TIPI[k].toLowerCase() + ' ' + x[k]).join(''); }).join('\n') + FIRMA; }
