/* Dama Sea Trade: regole di validità e conti di ordini, contatti, listini, movimenti, note e social. Usato dall'app, dal server e dalle prove.
   Soldi in centesimi, pesi in grammi, giorni "AAAA-MM-GG", ore "HH:MM". Le regole delle aste stanno in aste.js. */
import * as A from './aste.js'; import { okGiorno, okOra, okMese, oggi, piu, piuMesi, data } from './calcoli.js';

const ID = /^[A-Za-z0-9_-]{1,64}$/, testo = (v, n) => typeof v === 'string' ? v.replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, '').trim().slice(0, n) : '';
const int = (v, a, b, d = 0) => Number.isInteger(v) && v >= a && v <= b ? v : d, perc = (v, mx = 100) => typeof v === 'number' && v >= 0 && v <= mx ? Math.round(v * 100) / 100 : 0;
const uno = (v, l) => l.includes(v) ? v : l[0], rif = v => ID.test(v || '') ? v : '', soldi = v => int(v, 0, 1e10), giorno = v => okGiorno(v) ? v : '', di = A.di;
const gradi = (v, m) => typeof v === 'number' && Math.abs(v) <= m && v !== 0 ? Math.round(v * 1e4) / 1e4 : null, web = v => /^https:\/\/[^\s"'<>\\]{4,300}$/i.test(v || '') ? v : '';

/* le parti dell'app che il responsabile apre, una per una, a ogni persona */
export const AREE = { aste: ['Aste', 'Mercati, lotti e prezzo massimo'], vendite: ['Ordini', 'Clienti, fornitori, listini e consegne'], conti: ['Conti', 'Registro, provvigioni e scadenze'], social: ['Social', 'Profili e calendario dei post'] };
/* chi vede cosa: basta avere una delle aree scritte qui */
export const DI = { lotto: ['aste'], mercato: ['aste', 'vendite'], chiusura: ['aste', 'vendite'], prezzo: ['aste', 'vendite'], richiesta: ['aste', 'vendite', 'conti'], contatto: ['aste', 'vendite', 'conti'], conf: ['aste', 'vendite', 'conti'], movimento: ['conti'], nota: ['aste', 'vendite', 'conti', 'social'], post: ['social'], canale: ['social'] };

export const ORDINE = { nuovo: 'Da passare', ordinato: 'Ordinato', consegnato: 'Consegnato', problema: 'Contestato', annullato: 'Annullato' };
export const CONTATTI = { cliente: 'Cliente', fornitore: 'Fornitore', trasporto: 'Trasporto', gruppo: 'Gruppo WhatsApp', altro: 'Altro' };
export const CERT = ['IFS', 'BRCGS', 'MSC', 'ASC', 'BIO', 'ISO 22000', 'Friend of the Sea'];
export const ENTRATE = ['Vendite', 'Provvigioni', 'Altre entrate'], USCITE = ['Pesce', 'Trasporto', 'Ghiaccio e imballo', 'Carburante', 'Tasse e contributi', 'Altre spese'];
export const RETI = ['instagram', 'tiktok', 'facebook', 'youtube', 'whatsapp', 'google', 'altro'], POST = { idea: 'Idea', bozza: 'Bozza', pronto: 'Pronto', pubblicato: 'Pubblicato' };

const REGOLE = {
  // un ordine è fatto di righe: stesso cliente e stesso giorno di consegna. "chiusa" serve alle aste: una riga consegnata o annullata non è più da coprire
  richiesta(v) {
    const specie = testo(v.specie, 60); if (!specie || !okGiorno(v.consegna)) return null; const stato = v.stato in ORDINE ? v.stato : v.chiusa === true ? 'consegnato' : 'nuovo';
    return { cliente: rif(v.cliente), fornitore: rif(v.fornitore), specie, calibro: testo(v.calibro, 60), g: int(v.g, 0, 1e9), arrivati: int(v.arrivati, 0, 1e9), prezzo: soldi(v.prezzo), consegna: v.consegna, stato, chiusa: stato === 'consegnato' || stato === 'annullato', ddt: testo(v.ddt, 40), fattura: testo(v.fattura, 40), problema: testo(v.problema, 500), note: testo(v.note, 500) };
  },
  contatto(v) {
    const nome = testo(v.nome, 60); if (!nome) return null; const lat = gradi(v.lat, 90), lon = gradi(v.lon, 180), link = web(v.link);
    return { tipo: uno(v.tipo, Object.keys(CONTATTI)), nome, tel: testo(v.tel, 30), email: testo(v.email, 120), zona: testo(v.zona, 120), categoria: testo(v.categoria, 40), cert: CERT.filter(c => Array.isArray(v.cert) && v.cert.includes(c)), provvigione: perc(v.provvigione), dal: giorno(v.dal), al: giorno(v.al), preavviso: int(v.preavviso, 0, 730), link: /^https:\/\/(chat\.whatsapp\.com|whatsapp\.com)\//i.test(link) ? link : '', ...(lat !== null && lon !== null && { lat, lon }), note: testo(v.note, 1000) };
  },
  conf(v) { return { ...A.pulisci({ ...v, cosa: 'conf' }), ricarico: perc(v.ricarico, 300), firma: testo(v.firma, 60) }; },
  movimento(v) { return okGiorno(v.giorno) && int(v.importo, 1, 1e10) ? { giorno: v.giorno, tipo: uno(v.tipo, ['entrata', 'uscita']), categoria: testo(v.categoria, 40) || 'Altro', contatto: rif(v.contatto), importo: v.importo, pagato: v.pagato !== false, scadenza: v.pagato === false ? giorno(v.scadenza) : '', rif: testo(v.rif, 160), note: testo(v.note, 500) } : null; },
  nota(v) { const t = testo(v.testo, 1000); return t ? { testo: t, giorno: giorno(v.giorno), ora: okGiorno(v.giorno) && okOra(v.ora) ? v.ora : '', fatta: v.fatta === true, chi: rif(v.chi) } : null; },
  canale(v) { const nome = testo(v.nome, 60); return nome ? { rete: uno(v.rete, RETI), nome, marchio: testo(v.marchio, 40), link: web(v.link), numeri: (Array.isArray(v.numeri) ? v.numeri : []).filter(x => Array.isArray(x) && okGiorno(x[0]) && Number.isInteger(x[1]) && x[1] >= 0 && x[1] <= 1e10).slice(-200).map(x => [x[0], x[1]]), note: testo(v.note, 500) } : null; },
  post(v) {
    const titolo = testo(v.titolo, 80), t = testo(v.testo, 2200); if (!titolo && !t) return null; const n = v.numeri && typeof v.numeri === 'object' ? v.numeri : {};
    return { titolo, testo: t, tag: testo(v.tag, 400), canali: [...new Set((Array.isArray(v.canali) ? v.canali : []).filter(x => ID.test(x || '')))].slice(0, 20), giorno: giorno(v.giorno), ora: okGiorno(v.giorno) && okOra(v.ora) ? v.ora : '', stato: uno(v.stato, Object.keys(POST)), foto: /^[A-Za-z0-9_-]{32}$/.test(v.foto || '') ? v.foto : '', link: web(v.link), numeri: Object.fromEntries(['vis', 'like', 'com'].map(k => [k, int(n[k], 0, 1e10)]).filter(x => x[1])), note: testo(v.note, 500) };
  }
};
export const pulisci = v => {
  const f = v && Object.hasOwn(REGOLE, v.cosa) && REGOLE[v.cosa]; if (!f) return A.pulisci(v);
  const o = f(v); return o && { ...o, cosa: v.cosa, ...(rif(v.di) && { di: v.di }) };
};

/* ---------- ordini ---------- */
export const kgOk = r => r.stato === 'consegnato' && r.arrivati ? r.arrivati : r.g; // conta quello che è arrivato davvero
export const valore = r => A.spesa(kgOk(r), r.prezzo);
export const aperto = r => !r.chiusa;
/* le righe dello stesso cliente e dello stesso giorno fanno un ordine */
export function ordini(T, filtro = aperto) {
  const M = new Map(); for (const r of di(T, 'richiesta').filter(filtro)) { const k = r.consegna + '|' + r.cliente; if (!M.has(k)) M.set(k, { k, consegna: r.consegna, cliente: r.cliente, nome: T[r.cliente]?.nome || '', righe: [] }); M.get(k).righe.push(r); }
  return [...M.values()].map(o => ({ ...o, righe: o.righe.sort((a, b) => a.specie.localeCompare(b.specie, 'it')), g: o.righe.reduce((a, r) => a + (r.stato === 'annullato' ? 0 : kgOk(r)), 0), totale: o.righe.reduce((a, r) => a + (r.stato === 'annullato' ? 0 : valore(r)), 0) })).sort((a, b) => a.consegna.localeCompare(b.consegna) || a.nome.localeCompare(b.nome, 'it'));
}
/* provvigioni: percentuale del fornitore su quello che è stato consegnato nel mese */
export const rifProvv = (id, m) => 'prov|' + id + '|' + m;
export function provvigioni(T, mese) {
  const M = new Map(), mov = di(T, 'movimento');
  for (const r of di(T, 'richiesta')) if (r.stato === 'consegnato' && r.fornitore && r.consegna.startsWith(mese)) { const f = T[r.fornitore]; if (f?.cosa !== 'contatto' || !f.provvigione) continue; if (!M.has(r.fornitore)) M.set(r.fornitore, { id: r.fornitore, nome: f.nome, perc: f.provvigione, venduto: 0, g: 0, righe: [] }); const x = M.get(r.fornitore); x.venduto += valore(r); x.g += kgOk(r); x.righe.push(r); }
  return [...M.values()].map(x => ({ ...x, provv: Math.round(x.venduto * x.perc / 100), mov: mov.find(m => m.rif === rifProvv(x.id, mese)) || null })).sort((a, b) => b.provv - a.provv);
}
/* ---------- registro ---------- */
export function registro(T, mese) {
  const l = di(T, 'movimento').filter(x => x.giorno.startsWith(mese)).sort((a, b) => b.giorno.localeCompare(a.giorno)), S = f => l.filter(f).reduce((a, x) => a + x.importo, 0), cat = new Map();
  for (const x of l) { const k = x.tipo + '|' + x.categoria; cat.set(k, (cat.get(k) || 0) + x.importo); }
  return { lista: l, entrate: S(x => x.tipo === 'entrata' && x.pagato), uscite: S(x => x.tipo === 'uscita' && x.pagato), daIncassare: S(x => x.tipo === 'entrata' && !x.pagato), daPagare: S(x => x.tipo === 'uscita' && !x.pagato), categorie: [...cat].map(([k, v]) => ({ tipo: k.split('|')[0], nome: k.split('|').slice(1).join('|'), v })).sort((a, b) => b.v - a.v) };
}
export const scadenze = (T, fino) => di(T, 'movimento').filter(x => !x.pagato && (!fino || !x.scadenza || x.scadenza <= fino)).sort((a, b) => (a.scadenza || '9').localeCompare(b.scadenza || '9'));

/* ---------- listino per i clienti ----------
   di ogni pesce il prezzo più basso tra gli ultimi dei fornitori (non più vecchi di "giorni"), più il ricarico; con il ricarico si arrotonda ai 10 centesimi sopra */
export const conRicarico = (p, r) => r > 0 ? Math.ceil(Math.round(p * (1 + r / 100)) / 10) * 10 : p;
export function listino(T, { g = oggi(), giorni = 3, ricarico = 0 } = {}) {
  const dal = piu(g, -giorni), out = [], visti = new Map();
  for (const p of di(T, 'prezzo')) if (p.giorno >= dal && p.giorno <= g) { const k = A.chiave(p.specie) + '|' + A.chiave(p.calibro), f = k + '|' + p.contatto; const x = visti.get(f); if (!x || p.giorno > x.giorno || (p.giorno === x.giorno && p.prezzo < x.prezzo)) visti.set(f, { ...p, k }); }
  const migliori = new Map(); for (const p of visti.values()) { const x = migliori.get(p.k); if (!x || p.prezzo < x.prezzo) migliori.set(p.k, p); }
  for (const p of migliori.values()) out.push({ k: p.k, specie: p.specie, calibro: p.calibro, base: p.prezzo, prezzo: conRicarico(p.prezzo, ricarico), fornitore: p.contatto, giorno: p.giorno, id: p.id });
  return out.sort((a, b) => a.specie.localeCompare(b.specie, 'it') || a.calibro.localeCompare(b.calibro, 'it', { numeric: true }));
}

/* ---------- testo incollato da WhatsApp ---------- */
const num = s => { s = s.replace(/\s/g, ''); if (/,\d{1,2}$/.test(s)) s = s.replace(/\./g, '').replace(',', '.'); else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, ''); return +s.replace(',', '.'); };
const pulita = s => s.replace(/^\[?\d{1,2}[/.]\d{1,2}[/.]\d{2,4},? +\d{1,2}[:.]\d{2}(?::\d{2})?\]?( *-)? +[^:]{1,40}: /, '').replace(/[*_~`•●▪️➡→✅🐟🦐🦑🐙🐠🦀🦞🐚]/gu, ' ').replace(/^[\s\-–—·>.:]+/, '').replace(/\s+/g, ' ').trim(); // via l'orario e il nome della chat esportata, i segni di WhatsApp e le faccine
const nomePesce = s => { s = s.replace(/[\s\-–—:;,.=/€(]+$/, '').replace(/^[\s\-–—:;,.=/€)]+/, '').replace(/\s+/g, ' ').trim(); return s ? s[0].toUpperCase() + s.slice(1).toLowerCase().replace(/\b(fao|igp|dop|msc|asc|bio)\b/g, x => x.toUpperCase()) : ''; };
const CAL = /\(?\b(\d{1,4}\s?(?:\/|-|–)\s?\d{1,4}(?:\s?(?:g|gr|grammi|kg|pz|pezzi|cm)\b)?|\d{1,4}\s?\+(?:\s?(?:g|gr|kg)\b)?|\d{1,3}\s?(?:pz|pezzi)\b(?:\s?(?:al|\/)\s?kg)?|[UX]\s?-?\d{1,2}|(?:taglia\s|calibro\s|cal\.\s?|cal\s)[A-Z0-9/-]{1,6}\b)\)?/i;
/* "Spigola 400/600 12,50 €/kg" → { specie, calibro, prezzo }. Una riga senza prezzo viene saltata */
export function leggiListino(t) {
  const out = []; for (let r of String(t || '').split(/\r?\n/)) {
    r = pulita(r); if (!r || r.length > 160 || /\b\d{1,2}[/.-]\d{1,2}[/.-]\d{2,4}\b/.test(r)) continue; let calibro = ''; const c = CAL.exec(r); let s = r; if (c) { calibro = c[1].replace(/\s*(\/|-|–)\s*/, '$1').trim(); s = r.slice(0, c.index) + ' ' + r.slice(c.index + c[0].length); }
    s = s.replace(/(?:€|euro|eur)?\s*(?:\/|al|x|per)\s*(?:kg|chilo|kilo|k)\b\.?/gi, ' € ').replace(/\s+/g, ' ');
    const p = [...s.matchAll(/(?:€\s*)?(?<![\d.,/])(\d{1,3}(?:[.,]\d{1,2})?)(?![\d/])(?:\s*(?:€|euro|eur))?/gi)].filter(m => !/^\d+$/.test(m[1]) || /€|eur/i.test(m[0]) || m.index + m[0].length >= s.trimEnd().length).at(-1); if (!p) continue;
    const prezzo = Math.round(num(p[1]) * 100), specie = nomePesce(s.slice(0, p.index)) || nomePesce(s.slice(p.index + p[0].length)); if (!specie || !/\p{L}{3}/u.test(specie) || /\d{5}|\d{3} \d{3}|^(tel|cell|cel|iva|p iva|tot|totale)\b/i.test(specie) || prezzo < 20 || prezzo > 50000 || specie.length > 60) continue; out.push({ specie, calibro, prezzo });
  } return out;
}
/* "10 kg alici, 5 kg di calamari a 18,50 e 2 casse di cozze" → righe d'ordine */
export function leggiOrdine(t) {
  const out = [], pezzi = String(t || '').split(/\r?\n/).map(pulita).join('\n').split(/\n|;|,(?!\d)|\s\+\s|\se\s(?=\d)/i);
  for (let r of pezzi) {
    r = r.replace(/\s+/g, ' ').trim(); if (!r || r.length > 160) continue; let g = 0, note = '', prezzo = 0;
    const pr = /(?:\ba\s+|€\s*|@\s*)(\d{1,3}(?:[.,]\d{1,2})?)\s*(?:€|euro)?(?:\s*(?:\/|al)\s*(?:kg|chilo))?|(\d{1,3}(?:[.,]\d{1,2})?)\s*(?:€|euro)(?:\s*(?:\/|al)\s*(?:kg|chilo))?/i.exec(r); if (pr) { prezzo = Math.round(num(pr[1] || pr[2]) * 100); r = (r.slice(0, pr.index) + ' ' + r.slice(pr.index + pr[0].length)).replace(/\s+/g, ' '); }
    const q = /(?:^|\s)(\d{1,5}(?:[.,]\d{1,3})?)\s*(kg|chili|chilo|kili|kilo|k|gr|grammi|g|etti|hg|cass[ae]|cassette|pz|pezzi)\b\.?/i.exec(r) || /^(?:x\s?)?(\d{1,4}(?:[.,]\d{1,3})?)\s+(?=\p{L})()/u.exec(r); if (!q) continue;
    const n = num(q[1]), u = (q[2] || 'kg').toLowerCase(); if (/^(kg|ch|ki|k)/.test(u)) g = Math.round(n * 1000); else if (/^(g|gr)/.test(u)) g = Math.round(n); else if (/^(etti|hg)/.test(u)) g = Math.round(n * 100); else note = q[1] + ' ' + u;
    let s = (r.slice(0, q.index) + ' ' + r.slice(q.index + q[0].length)).replace(/\s+/g, ' ').trim(), calibro = ''; const c = CAL.exec(s); if (c) { calibro = c[1].replace(/\s*(\/|-|–)\s*/, '$1').trim(); s = s.slice(0, c.index) + ' ' + s.slice(c.index + c[0].length); }
    const specie = nomePesce(s.replace(/^\s*(?:di|del|della|degli|dei|d['’])\s*/i, '').replace(/^(?:ciao|buongiorno|mi (?:mandi|servono|serve|porti)|vorrei|per domani|domani|ordine|anche)\b[\s,:]*/gi, '').replace(/^(?:di|del|della|degli|dei)\s+/i, '')); if (!specie || !/\p{L}{3}/u.test(specie) || specie.length > 60 || g > 1e8) continue; out.push({ specie, calibro, g, prezzo, note });
  } return out;
}

/* ---------- da fare ----------
   u: 2 = adesso, 1 = presto. "breve" va anche nell'avviso sul telefono: mai importi */
const plur = (n, a, b) => n + ' ' + (n === 1 ? a : b);
export function daFare(T, g = oggi()) {
  const out = [], voci = Object.entries(T).map(([id, v]) => ({ id, ...v })), D = c => voci.filter(v => v.cosa === c), metti = (u, i, breve, s, href, fai) => out.push({ u, i, breve, s, href, fai });
  const L = D('lotto').filter(x => x.stato === 'seguire'), oggiL = L.filter(x => x.giorno === g), vecchi = L.filter(x => x.giorno < g), O = D('richiesta'), ap = O.filter(aperto);
  const prob = O.filter(r => r.stato === 'problema'), tardi = ap.filter(r => r.stato !== 'problema' && r.consegna < g), ora = ap.filter(r => r.stato !== 'problema' && r.consegna === g), passa = ap.filter(r => r.stato === 'nuovo' && r.consegna >= g);
  if (prob.length) metti(2, 'scudo', plur(prob.length, 'contestazione aperta', 'contestazioni aperte'), prob.slice(0, 3).map(r => r.specie).join(', '), '#ordini/problema');
  if (tardi.length) metti(2, 'camion', plur(tardi.length, 'consegna da chiudere', 'consegne da chiudere'), 'Il giorno è passato: sono arrivate?', '#ordini');
  if (ora.length) metti(2, 'camion', plur(ora.length, 'consegna oggi', 'consegne oggi'), [...new Set(ora.map(r => T[r.cliente]?.nome).filter(Boolean))].slice(0, 3).join(', '), '#ordini');
  if (oggiL.length) metti(2, 'pesce', plur(oggiL.length, 'lotto da battere', 'lotti da battere'), oggiL.slice(0, 3).map(x => x.specie).join(', '), '#aste');
  for (const n of D('nota').filter(n => !n.fatta && n.giorno && n.giorno <= g).sort((a, b) => (a.giorno + a.ora).localeCompare(b.giorno + b.ora)).slice(0, 5)) metti(n.giorno < g || n.ora ? 2 : 1, 'nota', n.testo.split('\n')[0].slice(0, 80), n.giorno < g ? 'Era per il ' + (+n.giorno.slice(8)) + '/' + (+n.giorno.slice(5, 7)) : n.ora ? 'Alle ' + n.ora : 'Oggi', '#note', 'nota:' + n.id);
  if (passa.length) metti(1, 'manda', plur(passa.length, 'riga da passare al fornitore', 'righe da passare ai fornitori'), 'Il messaggio è già pronto', '#ordini');
  const sc = D('movimento').filter(x => !x.pagato && x.scadenza && x.scadenza <= piu(g, 3)); for (const [tipo, a, b] of [['uscita', 'pagamento in scadenza', 'pagamenti in scadenza'], ['entrata', 'incasso in scadenza', 'incassi in scadenza']]) { const l = sc.filter(x => x.tipo === tipo); if (l.length) metti(l.some(x => x.scadenza <= g) ? 2 : 1, 'conti', plur(l.length, a, b), [...new Set(l.map(x => T[x.contatto]?.nome || x.categoria))].slice(0, 3).join(', '), '#conti/scadenze'); }
  if (+g.slice(8) <= 15) { const m = piuMesi(g.slice(0, 7), -1), p = provvigioni(T, m).filter(x => x.provv && !x.mov); if (p.length && voci.some(v => v.cosa === 'movimento' || v.cosa === 'richiesta')) metti(1, 'conti', plur(p.length, 'provvigione da fatturare', 'provvigioni da fatturare'), p.slice(0, 3).map(x => x.nome).join(', '), '#conti/provvigioni'); }
  for (const c of D('contatto')) if (c.al && c.al >= g && piu(c.al, -(c.preavviso || 0) - 15) <= g) metti(1, 'doc', 'Accordo con ' + c.nome + ' in scadenza', 'Finisce il ' + c.al.split('-').reverse().join('/') + (c.preavviso ? ', preavviso di ' + c.preavviso + ' giorni' : ''), '#contatti', 'contatto:' + c.id);
  const po = D('post').filter(p => p.stato !== 'pubblicato' && p.stato !== 'idea' && p.giorno && p.giorno <= g); if (po.length) metti(po.some(p => p.stato === 'pronto') ? 2 : 1, 'social', plur(po.length, 'post da pubblicare', 'post da pubblicare'), po.slice(0, 2).map(p => p.titolo || p.testo.slice(0, 40)).join(', '), '#social');
  if (vecchi.length) metti(1, 'pesce', plur(vecchi.length, 'lotto vecchio da chiudere', 'lotti vecchi da chiudere'), 'Preso o perso?', '#aste/lotti');
  return out.sort((a, b) => b.u - a.u);
}

/* ---------- etichetta obbligatoria ---------- Reg. (UE) 1379/2013 art. 35 e allegato III; allergeni: Reg. (UE) 1169/2011 allegato II */
export const ATTREZZI = ['Reti da traino', 'Reti da imbrocco e reti analoghe', 'Reti da circuizione e reti da raccolta', 'Ami e palangari', 'Nasse e trappole', 'Draghe', 'Sciabiche'];
export const ZONE = [['37.1.1', 'Mar Mediterraneo, Baleari'], ['37.1.2', 'Mar Mediterraneo, Golfo del Leone'], ['37.1.3', 'Mar Mediterraneo, Sardegna e Tirreno'], ['37.2.1', 'Mar Mediterraneo, Adriatico'], ['37.2.2', 'Mar Mediterraneo, Ionio'], ['37.3.1', 'Mar Mediterraneo, Egeo'], ['37.3.2', 'Mar Mediterraneo, Levante'], ['37.4', 'Mar Nero'], ['27', 'Atlantico nord-orientale'], ['34', 'Atlantico centro-orientale'], ['21', 'Atlantico nord-occidentale'], ['31', 'Atlantico centro-occidentale'], ['41', 'Atlantico sud-occidentale'], ['47', 'Atlantico sud-orientale'], ['51', 'Oceano Indiano occidentale'], ['57', 'Oceano Indiano orientale'], ['61', 'Pacifico nord-occidentale'], ['67', 'Pacifico nord-orientale'], ['71', 'Pacifico centro-occidentale'], ['77', 'Pacifico centro-orientale'], ['81', 'Pacifico sud-occidentale'], ['87', 'Pacifico sud-orientale']];
export function etichetta({ nome, latino, metodo = 'pescato', zona = '', paese = '', attrezzo = '', decongelato = false, scadenza = '', gruppo = 'pesce' }) {
  const z = ZONE.find(x => x[0] === zona); return [nome + (latino ? ' (' + latino + ')' : ''), metodo === 'allevato' ? 'Allevato' + (paese ? ' in ' + paese : '') : metodo === 'dolce' ? 'Pescato in acque dolci' + (paese ? ', ' + paese : '') : 'Pescato' + (z ? ', zona FAO ' + z[0] + ' ' + z[1] : ''), metodo === 'pescato' && attrezzo ? 'Attrezzo: ' + attrezzo.toLowerCase() : '', decongelato ? 'Decongelato' : '', scadenza ? 'Da consumare entro il ' + scadenza.split('-').reverse().join('/') : '', 'Allergeni: ' + { pesce: 'pesce', crostacei: 'crostacei', molluschi: 'molluschi' }[gruppo]].filter(Boolean);
}

/* distanza in linea d'aria, in km */
export function distanza(a, b) { const R = 6371, r = Math.PI / 180, f = (b[0] - a[0]) * r, l = (b[1] - a[1]) * r, x = Math.sin(f / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(l / 2) ** 2; return 2 * R * Math.asin(Math.min(1, Math.sqrt(x))); }
/* il prezzo di vendita: "ricarico" sul costo oppure "margine" sul prezzo, con l'IVA (il pesce fresco è al 10%) */
export const prezzoVendita = (costo, p, come = 'ricarico', iva = 10) => { const n = come === 'margine' ? (p < 100 ? costo / (1 - p / 100) : NaN) : costo * (1 + p / 100); return Number.isFinite(n) ? { netto: Math.round(n), ivato: Math.round(n * (1 + iva / 100)), guadagno: Math.round(n) - costo, margine: n ? (1 - costo / n) * 100 : 0, ricarico: costo ? (n / costo - 1) * 100 : 0 } : null; };
export { okMese, data };
