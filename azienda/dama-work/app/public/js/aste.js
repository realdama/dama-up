/* Dama Work, sezione Ittico: regole di validità e conti di aste, richieste e prezzi. Usato dall'app, dal server e dalle prove.
   Soldi in centesimi al kg, pesi in grammi, giorni "AAAA-MM-GG", ore "HH:MM". */
import { okGiorno, okOra, min, piu, data, festa, oggi, oraRoma } from './calcoli.js';

const ID = /^[A-Za-z0-9_-]{1,64}$/, testo = (v, n) => typeof v === 'string' ? v.replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, '').trim().slice(0, n) : '';
const int = (v, a, b, d = 0) => Number.isInteger(v) && v >= a && v <= b ? v : d, perc = (v, mx = 95) => typeof v === 'number' && v >= 0 && v <= mx ? Math.round(v * 100) / 100 : 0;
const uno = (v, l) => l.includes(v) ? v : l[0], rif = v => ID.test(v || '') ? v : '', soldi = v => int(v, 0, 1e8);
export const STATI = { seguire: 'Da seguire', preso: 'Preso', perso: 'Perso' };

/* ogni voce della sezione ha "cosa": quello che non torna viene scartato (null) o rimesso in riga */
const REGOLE = {
  lotto(v) { const specie = testo(v.specie, 60); if (!specie || !okGiorno(v.giorno)) return null; return { giorno: v.giorno, specie, calibro: testo(v.calibro, 60), mercato: rif(v.mercato), barca: testo(v.barca, 60), g: int(v.g, 0, 1e9), casse: int(v.casse, 0, 1e5), base: soldi(v.base), tetto: soldi(v.tetto), battuta: soldi(v.battuta), richiesta: rif(v.richiesta), stato: uno(v.stato, Object.keys(STATI)), note: testo(v.note, 500) }; },
  mercato(v) { const nome = testo(v.nome, 60); if (!nome || !okOra(v.da) || !okOra(v.a)) return null; return { nome, dove: testo(v.dove, 120), giorni: [...new Set((Array.isArray(v.giorni) ? v.giorni : []).filter(n => Number.isInteger(n) && n >= 0 && n <= 6))].sort(), da: v.da, a: v.a, tel: testo(v.tel, 30), indicativo: v.indicativo === true, ordine: int(v.ordine, 0, 9999) }; },
  chiusura(v) { return okGiorno(v.da) && okGiorno(v.a) && v.a >= v.da ? { mercato: rif(v.mercato), da: v.da, a: v.a, motivo: testo(v.motivo, 60) || 'Chiusa' } : null; },
  contatto(v) { const nome = testo(v.nome, 60); return nome ? { tipo: uno(v.tipo, ['fornitore', 'cliente']), nome, tel: testo(v.tel, 30), zona: testo(v.zona, 80), note: testo(v.note, 1000) } : null; },
  richiesta(v) { const specie = testo(v.specie, 60); return specie && okGiorno(v.consegna) ? { cliente: rif(v.cliente), specie, calibro: testo(v.calibro, 60), g: int(v.g, 0, 1e9), prezzo: soldi(v.prezzo), consegna: v.consegna, chiusa: v.chiusa === true, note: testo(v.note, 500) } : null; },
  prezzo(v) { const specie = testo(v.specie, 60); return specie && okGiorno(v.giorno) && int(v.prezzo, 1, 1e8) ? { contatto: rif(v.contatto), specie, calibro: testo(v.calibro, 60), prezzo: v.prezzo, giorno: v.giorno, note: testo(v.note, 200) } : null; },
  conf(v) { return { margine: perc(v.margine), calo: perc(v.calo), diritti: perc(v.diritti, 50), trasporto: soldi(v.trasporto), imballo: soldi(v.imballo), budget: soldi(v.budget) }; }
};
export const pulisci = v => { const f = Object.hasOwn(REGOLE, v?.cosa) && REGOLE[v.cosa], o = f ? f(v) : null; return o && { cosa: v.cosa, ...o, ...(rif(v.di) && { di: v.di }) }; };
export const CONF = { margine: 0, calo: 0, diritti: 0, trasporto: 0, imballo: 0, budget: 0 };

/* "Gambero Rosso " e "gambero rosso" sono lo stesso pesce */
export const chiave = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
export const spesa = (g, prezzo) => Math.round(g * prezzo / 1000);

/* ---------- fin dove si può arrivare ----------
   vendita × (1 − margine) deve pagare: battuta + diritti del mercato, il peso che si perde, trasporto e imballo */
export function tetto(vendita, c = CONF) {
  if (!(vendita > 0)) return 0; const x = (vendita * (1 - c.margine / 100) - c.trasporto - c.imballo) * (1 - c.calo / 100) / (1 + c.diritti / 100); return Math.max(0, Math.floor(x + 1e-6));
}
/* quanto costa davvero un kg venduto, battendo a "battuta" */
export const costo = (battuta, c = CONF) => battuta * (1 + c.diritti / 100) / (1 - c.calo / 100) + c.trasporto + c.imballo;
export const margineVero = (vendita, battuta, c = CONF) => vendita > 0 ? (1 - costo(battuta, c) / vendita) * 100 : NaN;
export const tettoLotto = (l, T, c) => l.tetto || (T[l.richiesta]?.cosa === 'richiesta' ? tetto(T[l.richiesta].prezzo, c) : 0);

/* ---------- mercati: aperto, chiuso, quando apre ---------- */
export const chiusaIl = (id, chiusure, g) => chiusure.find(c => (!c.mercato || c.mercato === id) && g >= c.da && g <= c.a) || null;
const fra = m => m < 60 ? m + ' min' : Math.floor(m / 60) + ' h' + (m % 60 ? ' ' + m % 60 + ' min' : '');
export function statoMercato(m, chiusure = [], g = oggi(), adesso = Date.now()) {
  const ch = chiusaIl(m.id, chiusure, g), oggiG = oggi(adesso); if (ch) return { s: 'chiusa', t: 'Chiusa: ' + ch.motivo };
  if (!m.giorni.includes(data(g).getDay())) return { s: 'niente', t: 'Niente asta' }; const f = festa(g); if (f) return { s: 'forse', t: f + ': chiedi se apre' };
  if (g !== oggiG) return { s: g < oggiG ? 'finita' : 'dopo', t: 'Dalle ' + m.da }; const o = min(oraRoma(adesso)), a = min(m.da), b = min(m.a) + (min(m.a) <= a ? 1440 : 0);
  return o < a ? { s: 'dopo', t: 'Apre alle ' + m.da + ', tra ' + fra(a - o), fra: a - o } : o < b ? { s: 'aperta', t: 'In corso, fino alle ' + m.a + ' circa' } : { s: 'finita', t: 'Finita alle ' + m.a + ' circa' };
}
export function prossima(m, chiusure = [], g = oggi(), adesso = Date.now()) { for (let i = 1; i <= 45; i++) { const k = piu(g, i); if (statoMercato(m, chiusure, k, adesso).s === 'dopo') return k; } return ''; }

/* ---------- conti ---------- */
export const di = (T, cosa) => Object.entries(T).filter(([, v]) => v?.cosa === cosa).map(([id, v]) => ({ id, ...v }));
export const conf = T => ({ ...CONF, ...(T.conf?.cosa === 'conf' ? T.conf : {}) });
export const coperti = (id, T) => di(T, 'lotto').reduce((a, l) => a + (l.richiesta === id && l.stato === 'preso' ? l.g : 0), 0);
export function giornata(T, g, c = conf(T)) {
  const l = di(T, 'lotto').filter(x => x.giorno === g), presi = l.filter(x => x.stato === 'preso'), S = f => presi.reduce((a, x) => a + f(x), 0), battute = S(x => spesa(x.g, x.battuta));
  return { lotti: l, presi, seguire: l.filter(x => x.stato === 'seguire'), g: S(x => x.g), battute, diritti: Math.round(battute * c.diritti / 100), speso: battute + Math.round(battute * c.diritti / 100), sotto: S(x => { const t = tettoLotto(x, T, c); return t && x.battuta ? spesa(x.g, t - x.battuta) : 0; }) };
}
/* prezzo medio pesato di un gruppo di lotti (senza pesi: media semplice) */
export function media(l) { const v = l.filter(x => x.battuta > 0), g = v.reduce((a, x) => a + x.g, 0); return !v.length ? 0 : g ? Math.round(v.reduce((a, x) => a + (x.g || 0) * x.battuta, 0) / g) : Math.round(v.reduce((a, x) => a + x.battuta, 0) / v.length); }
/* un pesce per riga: ultima asta, andamento, miglior prezzo di oggi dei fornitori */
export function pesci(T, { dal = '' } = {}) {
  const M = new Map(), su = n => { const k = chiave(n); if (!M.has(k)) M.set(k, { k, nome: n, lotti: [], prezzi: [] }); return M.get(k); };
  for (const l of di(T, 'lotto')) if (l.battuta && l.giorno >= dal) su(l.specie).lotti.push(l); for (const p of di(T, 'prezzo')) su(p.specie).prezzi.push(p);
  return [...M.values()].map(x => {
    const gg = [...new Set(x.lotti.map(l => l.giorno))].sort(), serie = gg.map(g => ({ g, p: media(x.lotti.filter(l => l.giorno === g)) })).filter(s => s.p), ult = serie.at(-1), pre = serie.at(-2);
    // di ogni fornitore vale l'ultimo prezzo; vince il più basso
    const ultimi = Object.values(x.prezzi.reduce((a, p) => { const k = p.contatto + '|' + chiave(p.calibro); if (!a[k] || p.giorno >= a[k].giorno) a[k] = p; return a; }, {})).sort((a, b) => a.prezzo - b.prezzo);
    return { ...x, serie, asta: ult?.p || 0, astaG: ult?.g || '', diff: ult && pre ? ult.p - pre.p : 0, media: media(x.lotti), fornitori: ultimi, forn: ultimi[0] || null };
  }).sort((a, b) => a.nome.localeCompare(b.nome, 'it'));
}
/* numero italiano per WhatsApp: "333 123 4567" -> 393331234567 */
export const tel = t => { let d = String(t || '').replace(/[^\d+]/g, ''); if (d.startsWith('+')) return d.slice(1).replace(/\D/g, ''); d = d.replace(/\D/g, ''); if (d.startsWith('00')) return d.slice(2); return d.length >= 6 && d.length <= 11 && /^[03]/.test(d) ? '39' + d : d; };
export const SPECIE = ['Alici', 'Sarde', 'Triglia di scoglio', 'Triglia di fango', 'Nasello', 'Calamaro', 'Totano', 'Seppia', 'Polpo', 'Moscardino', 'Gambero rosa', 'Gambero rosso', 'Gambero viola', 'Mazzancolla', 'Scampo', 'Canocchia', 'Spigola', 'Orata', 'Ricciola', 'Dentice', 'Pagello', 'Sogliola', 'Rombo', 'Pesce spada', 'Tonno rosso', 'Palamita', 'Sgombro', 'Cefalo', 'Pesce San Pietro', 'Rana pescatrice', 'Gallinella', 'Scorfano', 'Cozze', 'Vongole', 'Lupini', 'Ostriche'];

/* taglie minime di legge per il pesce del Mediterraneo, lette su EUR-Lex il 23/12/2026: Reg. (UE) 2019/1241, allegato IX parte A, testo al 1/1/2026;
   tonno rosso Reg. (UE) 2023/2053 art. 19; pesce spada Reg. (UE) 2019/1154 art. 11. [nome, latino, taglia, come si riconosce il nome, nota] — vince la prima che va bene */
export const TAGLIE = [
  ['Acciuga, alice', 'Engraulis encrasicolus', '9 cm', /^(acciug|alic)/, 'Oppure al massimo 110 pesci per kg, dove è ammesso'], ['Aragosta', 'Palinuridae', '90 mm di carapace', /^aragost/], ['Astice', 'Homarus gammarus', '105 mm di carapace o 300 mm in tutto', /^astic/],
  ['Cappasanta', 'Pecten jacobeus', '10 cm', /^capp?[ae] ?sant/], ['Cernia', 'Epinephelus spp.', '45 cm', /^cerni/, 'Anche la cernia di fondale'], ['Gambero rosa', 'Parapenaeus longirostris', '20 mm di carapace', /^gamber\w* ros[ae]\b/], ['Mormora', 'Lithognathus mormyrus', '20 cm', /^mormor/],
  ['Nasello', 'Merluccius merluccius', '20 cm', /^nasell/], ['Occhialone', 'Pagellus bogaraveo', '33 cm', /occhialon/], ['Orata', 'Sparus aurata', '20 cm', /^orat/], ['Pagello fragolino', 'Pagellus erythrinus', '15 cm', /fragolin/], ['Pagello', 'Pagellus acarne', '17 cm', /^pagell/, 'Fragolino 15 cm, occhialone 33 cm'],
  ['Pagro', 'Pagrus pagrus', '18 cm', /^pagr/], ['Pesce spada', 'Xiphias gladius', '100 cm alla forca o 11,4 kg', /spada/, 'Misurato dalla mandibola; 10,2 kg se eviscerato e senza branchie'], ['Sarago pizzuto', 'Diplodus puntazzo', '18 cm', /pizzut/], ['Sarago testa nera', 'Diplodus vulgaris', '18 cm', /testa nera/], ['Sarago sparaglione', 'Diplodus annularis', '12 cm', /sparaglion/],
  ['Sarago maggiore', 'Diplodus sargus', '23 cm', /^sarag/, 'Pizzuto e testa nera 18 cm, sparaglione 12 cm'], ['Sardina', 'Sardina pilchardus', '11 cm', /^sard(a|e|in[ae])\b/, 'Oppure al massimo 55 pesci per kg, dove è ammesso'], ['Scampo', 'Nephrops norvegicus', '20 mm di carapace o 70 mm in tutto', /^scamp/], ['Sgombro', 'Scomber spp.', '18 cm', /^sgombr/], ['Sogliola', 'Solea vulgaris', '20 cm', /^sogliol/],
  ['Spigola, branzino', 'Dicentrarchus labrax', '25 cm', /^(spigol|branzin)/], ['Sugarello', 'Trachurus spp.', '15 cm', /^sugarell/], ['Tonno rosso', 'Thunnus thynnus', '30 kg o 115 cm alla forca', /^tonno rosso/, 'La piccola pesca costiera con lenze e palangari può scendere a 8 kg o 75 cm, con regole sue'], ['Triglia', 'Mullus spp.', '11 cm', /^trigli/],
  ['Vongola verace', 'Venerupis spp.', '25 mm', /^vongol\w* verac/], ['Vongola, lupino', 'Venus spp.', '25 mm', /^(vongol|lupin)/, '22 mm in Tirreno, mar Ligure e Adriatico italiani fino al 31/12/2030'],
].map(([nome, latino, taglia, re, nota = '']) => ({ nome, latino, taglia, re, nota }));
export const tagliaDi = specie => { const k = chiave(specie); return k ? TAGLIE.find(t => t.re.test(k)) || null : null; };
