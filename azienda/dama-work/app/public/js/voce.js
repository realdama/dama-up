/* Dama Work: capisce i turni scritti o dettati in italiano. Restituisce righe da controllare, non salva niente. */
import { DUE, iso, data, piu, okGiorno, min } from './calcoli.js';
export const liscio = t => String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[’‘`]/g, "'");
const NUM = 'zero uno due tre quattro cinque sei sette otto nove dieci undici dodici tredici quattordici quindici sedici diciassette diciotto diciannove venti ventuno ventidue ventitre ventiquattro venticinque ventisei ventisette ventotto ventinove trenta trentuno'.split(' ');
const VAL = Object.fromEntries(NUM.map((x, i) => [x, i])); Object.assign(VAL, { mezzanotte: 0, mezzogiorno: 12, quaranta: 40, quarantacinque: 45, cinquanta: 50, sessanta: 60, novanta: 90 });
const RNUM = new RegExp('\\b(' + Object.keys(VAL).sort((a, b) => b.length - a.length).join('|') + ')\\b', 'g');
const MESI = 'gennaio febbraio marzo aprile maggio giugno luglio agosto settembre ottobre novembre dicembre'.split(' '), GG = 'domenica lunedi martedi mercoledi giovedi venerdi sabato'.split(' ');
const rx = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const ORA = "(?:[01]?\\d|2[0-4])(?:(?::|\\.|\\s+e\\s+)(?:[0-5]\\d|mezza|un quarto|tre quarti))?(?![\\d/])";
const FASCIA = new RegExp("(?:\\b(?:dalle|dall'|dal|da|entrata|inizio|entrato|entrata)\\s*(?:alle\\s+|all'\\s*|ore\\s+|:\\s*)?)?\\b(" + ORA + ")\\s*(?:fino\\s+(?:alle|all')|(?:e\\s+)?(?:uscita|fine|uscito)\\s*(?:alle|ore|:)?|alle|all'|a|–|—|-)\\s*(?:ore\\s+)?(" + ORA + ')', 'g');
const GIORNO = "l'altro ieri|ieri l'altro|avantieri|altroieri|dopodomani|oggi|ieri|domani|stamattina|stasera|stanotte|\\d{4}-\\d{2}-\\d{2}|\\d{1,2}/\\d{1,2}(?:/\\d{2,4})?|\\d{1,2}\\s+(?:" + MESI.join('|') + ')(?:\\s+\\d{4})?|(?:' + GG.join('|') + ')(?:\\s+(?:scors[oa]|prossim[oa]|\\d{1,2}(?:\\s+(?:' + MESI.join('|') + '))?(?![\\d:.])(?!\\s*(?:-|–|alle|a)\\s*\\d)))?|(?:il|giorno)\\s+\\d{1,2}(?![\\d:.])';
const RG = new RegExp('(?:^|[^\\w/])(' + GIORNO + ')(?![\\w/])', 'g');
const oraOk = t => { let [h, m] = t.replace(/\s+e\s+|\./g, ':').split(':'); m = { mezza: '30', 'un quarto': '15', 'tre quarti': '45' }[m] || m || '00'; return DUE(+h % 24) + ':' + m; };

export function giornoDa(t, oggi, mese) {
  const rel = { oggi: 0, stamattina: 0, stasera: 0, stanotte: 0, ieri: -1, domani: 1, avantieri: -2, altroieri: -2, "l'altro ieri": -2, "ieri l'altro": -2, dopodomani: 2 };
  if (Object.hasOwn(rel, t)) return piu(oggi, rel[t]);
  const fai = (a, m, g) => { const s = a + '-' + DUE(m) + '-' + DUE(g); return okGiorno(s) ? s : ''; };
  // senza anno: la data più vicina a oggi
  const vicina = (m, g) => { const A = +oggi.slice(0, 4), l = [A - 1, A, A + 1].map(a => fai(a, m, g)).filter(Boolean); return l.sort((x, y) => Math.abs(data(x) - data(oggi)) - Math.abs(data(y) - data(oggi)))[0] || ''; };
  let m;
  if (/^\d{4}-/.test(t)) return okGiorno(t) ? t : '';
  if (m = t.match(/^(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?$/)) return m[3] ? fai(m[3].length === 2 ? '20' + m[3] : m[3], +m[2], +m[1]) : vicina(+m[2], +m[1]);
  if (m = t.match(new RegExp('(\\d{1,2})\\s+(' + MESI.join('|') + ')(?:\\s+(\\d{4}))?$'))) { const k = MESI.indexOf(m[2]) + 1; return m[3] ? fai(m[3], k, +m[1]) : vicina(k, +m[1]); }
  if (m = t.match(/(\d{1,2})$/)) return fai(mese.slice(0, 4), +mese.slice(5), +m[1]);
  if (m = t.match(new RegExp('^(' + GG.join('|') + ')(?:\\s+(scors|prossim))?'))) { const w = GG.indexOf(m[1]), d = (w - data(oggi).getDay() + 7) % 7; return piu(oggi, m[2] === 'prossim' ? d || 7 : m[2] === 'scors' ? (d || 7) - 7 - (d ? 0 : 0) || -7 : d ? d - 7 : 0); }
  return '';
}

/* persone: [{id,nome}], io: id della scheda di chi scrive */
export function capisci(grezzo, persone, { oggi, mese = oggi.slice(0, 7), io = '' }) {
  const nomi = persone.flatMap(p => { const n = liscio(p.nome).trim(), primo = n.split(/\s+/)[0]; return [[n, p.id], ...(primo !== n && persone.filter(z => liscio(z.nome).split(/\s+/)[0] === primo).length === 1 ? [[primo, p.id]] : [])]; }).filter(x => x[0]).sort((a, b) => b[0].length - a[0].length);
  if (io) nomi.push(['io', io], ['ho lavorato', io]);
  const chiDa = Object.fromEntries(nomi), RN = nomi.length ? new RegExp("(?<![\\w])(" + nomi.map(x => rx(x[0])).join('|') + ")(?![\\w])", 'g') : null;
  let t = liscio(grezzo).replace(/\b(\d{1,2})\s+e\s+mezzo\b/g, '$1 e mezza').replace(RNUM, x => VAL[x]).replace(/\b(\d{1,2})\s+e\s+(mezza|un quarto|tre quarti)\b/g, (_, h, m) => h + ':' + { mezza: '30', 'un quarto': '15', 'tre quarti': '45' }[m]).replace(/\b(\d{1,2})[-.](\d{1,2})[-.](\d{4})\b/g, '$1/$2/$3');
  t = t.replace(/mezz'?\s?ora/g, '30 minuti').replace(/\b(?:un'|1 |una )ora\s+(?:di\s+)?pausa/g, '60 minuti di pausa').replace(/pausa\s+(?:di\s+)?(?:un'|1 |una )ora/g, 'pausa 60 minuti').replace(/pausa\s+(?:di\s+)?1:30/g, 'pausa 90 minuti').replace(/senza pausa|niente pausa/g, 'pausa 0 minuti');
  // le frasi si dividono su a capo, punto, punto e virgola; e su "," "e" "poi" quando segue un nome o un giorno
  const sep = new RegExp('(?:\\s*,\\s*|\\s+e\\s+(?:poi\\s+)?|\\s+poi\\s+|\\s+invece\\s+|\\s+mentre\\s+)(?=(?:' + (nomi.length ? nomi.map(x => rx(x[0])).join('|') + '|' : '') + GIORNO + ')(?![\\w/:]))', 'g');
  const pezzi = t.split(/[\n;!?]+|\.\s+(?!\d)|\.$/).flatMap(x => x.split(sep)).map(x => (x || '').trim()).filter(Boolean);
  // più nomi nella stessa frase, ognuno con il suo orario
  const frasi = pezzi.flatMap(p => { if (!RN) return [p]; const f = [...p.matchAll(RN)].filter((m, i, l) => i === 0 || chiDa[m[1]] !== chiDa[l[i - 1][1]]); if (f.length < 2 || f[0].index !== 0) return [p]; const s = f.map((m, i) => p.slice(m.index, f[i + 1]?.index ?? p.length).trim()); return s.every(x => [...x.matchAll(FASCIA)].length || /\b(ripos|liber|feri|malatt|permess|assen)/.test(x)) ? s : [p]; });
  const out = []; let chiP = '', gP = '', attesa = [], conLoro = [];
  for (const f of frasi) {
    const ids = RN ? [...new Set([...f.matchAll(RN)].map(m => chiDa[m[1]]))] : [], gs = [...new Set([...f.matchAll(RG)].map(m => giornoDa(m[1].trim(), oggi, mese)).filter(Boolean))];
    let puro = f.replace(RG, ' ').replace(RN || /$^/, ' ');
    const p1 = puro.match(/\bpausa\s+(?:di\s+|totale\s+(?:di\s+)?|da\s+)?(\d{1,3})\b|\b(\d{1,3})\s*(?:minuti|min|')?\s*(?:di|per la)\s+pausa/), pn = puro.match(/\b(?:di cui)\s+(\d{1,3})\s*(?:minuti|min)?\s*(?:di\s+)?nott/);
    puro = puro.replace(/\bpausa\b.*?\d{1,3}\s*(?:minuti|min)?/g, ' ').replace(/\d{1,3}\s*(?:minuti|min)\b/g, ' ');
    const orari = [...puro.matchAll(FASCIA)].map(m => [oraOk(m[1]), oraOk(m[2])]);
    const tipo = orari.length ? 'lavoro' : /\b(malattia|malat[oa]|mutua)\b/.test(puro) ? 'malattia' : /\bferi[ea]\b/.test(puro) ? 'ferie' : /\bpermess[oi]\b/.test(puro) ? 'permesso' : /\b(ripos\w*|liber[oa]|assen\w+)\b/.test(puro) ? 'riposo' : '';
    // solo nome o solo giorno: vale per la frase dopo
    if (!tipo) { if (ids.length) { conLoro.push(...ids); chiP = conLoro.length === 1 ? conLoro[0] : [...new Set(conLoro)]; } if (gs.length) { attesa.push(...gs); gP = gs.at(-1); } if (p1 && out.length) { out.at(-1).pausa = +(p1[1] || p1[2]); out.at(-1).avvisi = out.at(-1).avvisi.filter(a => !/^Pausa/.test(a)); } if (!p1) { const u = puro.replace(/\b(ho|ha|hanno|sono|era|lavorat\w*|lavoro|turno|turni|ore|allora|poi|ecco|ciao|per|con|di|il|la|le|un|una|anche|segna|metti|aggiungi|e|a)\b/g, ' ').replace(/[\s,:.'-]+/g, ' ').trim(); if (u.length > 2) out.push({ scheda: Array.isArray(chiP) ? '' : chiP || io || '', giorno: gP || oggi, tipo: 'lavoro', da: '', a: '', pausa: 0, pausaNotte: 0, frase: f, avvisi: ['Orario non capito: scrivilo tu'] }); } continue; }
    const av = []; let chi = ids.length ? [...new Set([...conLoro, ...ids])] : Array.isArray(chiP) ? chiP : chiP ? [chiP] : []; if (!chi.length) { if (io || persone.length === 1) chi = [io || persone[0].id]; else { chi = ['']; av.push('Scegli la persona'); } }
    let giorni = gs.length ? [...attesa, ...gs] : attesa.length ? attesa : gP ? [gP] : [oggi]; giorni = [...new Set(giorni)]; if (!gs.length && !attesa.length && !gP) av.push('Giorno non detto: ho messo oggi');
    chiP = chi.length === 1 ? chi[0] : chi; gP = giorni.at(-1); attesa = []; conLoro = [];
    const pausa = p1 ? +(p1[1] || p1[2]) : 0; if (tipo === 'lavoro' && !p1 && orari.length === 1) { let d = min(orari[0][1]) - min(orari[0][0]); if (d <= 0) d += 1440; if (d > 360) av.push('Pausa non detta: controlla'); }
    for (const c of chi) for (const g of giorni) if (tipo === 'lavoro') orari.forEach(([da, a], i) => out.push({ scheda: c, giorno: g, tipo, da, a, pausa: i === orari.length - 1 ? pausa : 0, pausaNotte: pn ? +pn[1] : 0, frase: f, avvisi: [...av] })); else out.push({ scheda: c, giorno: g, tipo, frase: f, avvisi: [...av] });
  }
  return out;
}
