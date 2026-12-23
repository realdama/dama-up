/* Dama Work: calcoli delle ore. Usato dall'app, dal server e dalle prove. Nessuna dipendenza. */
export const DUE = n => String(n).padStart(2, '0');
export const iso = d => d.getFullYear() + '-' + DUE(d.getMonth() + 1) + '-' + DUE(d.getDate());
export const data = s => { const [a, m, g] = s.split('-').map(Number); return new Date(a, m - 1, g || 1, 12); };
export const piu = (s, n) => { const d = data(s); d.setDate(d.getDate() + n); return iso(d); };
export const piuMesi = (m, n) => { const d = data(m + '-01'); d.setMonth(d.getMonth() + n); return iso(d).slice(0, 7); };
export const oggi = (t = Date.now()) => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Rome' }).format(t);
export const oraRoma = (t = Date.now()) => new Intl.DateTimeFormat('it-IT', { timeZone: 'Europe/Rome', hour: '2-digit', minute: '2-digit', hour12: false }).format(t);
export const okGiorno = s => /^\d{4}-\d\d-\d\d$/.test(s || '') && iso(data(s)) === s;
export const okMese = s => /^\d{4}-(0[1-9]|1[0-2])$/.test(s || '');
export const okOra = s => /^([01]\d|2[0-3]):[0-5]\d$/.test(s || '');
export const min = s => +s.slice(0, 2) * 60 + +s.slice(3, 5);
export const ora = m => { m = ((m % 1440) + 1440) % 1440; return DUE(Math.floor(m / 60)) + ':' + DUE(m % 60); };
export const lunedi = s => piu(s, -((data(s).getDay() + 6) % 7));
export const settimana = s => { const l = lunedi(s); return Array.from({ length: 7 }, (_, i) => piu(l, i)); };
export const giorniMese = m => { const d = data(m + '-01'), n = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate(); return Array.from({ length: n }, (_, i) => m + '-' + DUE(i + 1)); };
export const settimaneMese = m => { const g = giorniMese(m), out = []; for (let l = lunedi(g[0]); l <= g.at(-1); l = piu(l, 7)) out.push(settimana(l)); return out; };
/* "7h 30m", "40h", "0h" */
export const hm = m => { const s = m < 0 ? '−' : ''; m = Math.abs(Math.round(m)); const o = Math.floor(m / 60), r = m % 60; return s + o + 'h' + (r ? ' ' + DUE(r) + 'm' : ''); };
export const hc = m => { m = Math.round(m); return Math.floor(m / 60) + ':' + DUE(m % 60); };
export const euro = c => new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR', useGrouping: 'always' }).format(c / 100);

/* ---------- festività nazionali ---------- */
export function pasqua(a) { const c = a % 19, b = Math.floor(a / 100), d = a % 100, e = Math.floor(b / 4), f = b % 4, g = Math.floor((b + 8) / 25), h = Math.floor((b - g + 1) / 3), i = (19 * c + b - e - h + 15) % 30, k = Math.floor(d / 4), l = d % 4, n = (32 + 2 * f + 2 * k - i - l) % 7, m = Math.floor((c + 11 * i + 22 * n) / 451), p = i + n - 7 * m + 114; return a + '-' + DUE(Math.floor(p / 31)) + '-' + DUE(p % 31 + 1); }
const FISSE = { '01-01': 'Capodanno', '01-06': 'Epifania', '04-25': 'Liberazione', '05-01': 'Festa del lavoro', '06-02': 'Festa della Repubblica', '08-15': 'Ferragosto', '11-01': 'Ognissanti', '12-08': 'Immacolata', '12-25': 'Natale', '12-26': 'Santo Stefano' };
export function festa(s) {
  const a = +s.slice(0, 4), f = FISSE[s.slice(5)]; if (f) return f;
  if (a >= 2026 && s.slice(5) === '10-04') return 'San Francesco';
  const p = pasqua(a); return s === p ? 'Pasqua' : s === piu(p, 1) ? 'Pasquetta' : '';
}
export const festivo = s => data(s).getDay() === 0 || !!festa(s);

/* ---------- schede ---------- */
export const COLORI = ['#ff7a1a', '#3fd4ff', '#c4f13d', '#ff86dc', '#ffd12e', '#b79bff', '#45e0a4', '#ff8076', '#7fb0ff', '#f0f3fa'];
export const TIPI = { lavoro: 'Lavoro', riposo: 'Riposo', ferie: 'Ferie', malattia: 'Malattia', permesso: 'Permesso' };
export const GIUSTIFICA = new Set(['ferie', 'malattia', 'permesso']);
export const REGOLA = { dal: '0000-00', tipo: 'settimana', oreSett: 2400, giorniSett: 5, notteDa: 1320, notteA: 300, paga: { modo: 'no', base: 0, extra: 0, notte: 0, festivo: 0, oraExtra: 0 } };
export function regolaPer(s, mese) {
  const r = (s?.regole || []).slice().sort((a, b) => a.dal.localeCompare(b.dal)); let x = r[0];
  for (const y of r) if (y.dal <= mese) x = y;
  return { ...REGOLA, ...x, paga: { ...REGOLA.paga, ...(x?.paga || {}) } };
}
export const obiettivo = r => r.tipo === 'settimana' ? r.oreSett : 0;

/* ---------- un turno ---------- */
export const inFascia = (da, a, r) => { let n = 0; for (const s of [-1440, 0, 1440]) { const x = r.notteDa + s, y = r.notteA + s + (r.notteA <= r.notteDa ? 1440 : 0); n += Math.max(0, Math.min(a, y) - Math.max(da, x)); } return n; };
export function calcola(t, r) {
  const V = { lordo: 0, netto: 0, notte: 0, dopo: false };
  if (!t || t.tipo !== 'lavoro') return V;
  if (!okOra(t.da) || !okOra(t.a)) return { ...V, err: 'Scrivi l’orario di entrata e di uscita.' };
  const da = min(t.da); let a = min(t.a);
  if (da === a) return { ...V, err: 'Entrata e uscita sono uguali.' };
  const dopo = a < da; if (dopo) a += 1440;
  const lordo = a - da, nl = inFascia(da, a, r), p = +t.pausa || 0, pn = +t.pausaNotte || 0;
  if (p < 0 || pn < 0 || !Number.isInteger(p) || !Number.isInteger(pn)) return { ...V, err: 'La pausa va scritta in minuti interi.' };
  if (p >= lordo) return { ...V, err: 'La pausa è più lunga del turno.' };
  if (pn > p) return { ...V, err: 'La pausa di notte supera la pausa totale.' };
  if (pn > nl) return { ...V, err: 'La pausa di notte supera le ore di notte del turno.' };
  if (p - pn > lordo - nl) return { ...V, err: 'Parte della pausa cade di notte: scrivi quanti minuti.', serveNotte: p - (lordo - nl) };
  return { lordo, netto: lordo - p, notte: nl - pn, nottelorda: nl, dopo };
}
/* pausa di notte che rende sempre valido il turno: 0, oppure il minimo indispensabile */
export const pausaNotteMinima = (t, r) => { const c = calcola({ ...t, pausaNotte: 0 }, r); return c.serveNotte || 0; };

/* ---------- raccolte ---------- */
/* con tante persone, cercare i turni di ognuno in mezzo a quelli di tutti è lento: per l'elenco dell'app, che avvisa a ogni cambio, si tengono già divisi per scheda */
const divisi = new WeakMap(); export const turniCambiati = turni => { divisi.set(turni, null); };
const turniDi = (turni, scheda) => { if (!divisi.has(turni)) return Object.entries(turni); let x = divisi.get(turni); if (!x) { x = new Map(); for (const e of Object.entries(turni)) if (e[1]) { const l = x.get(e[1].scheda); l ? l.push(e) : x.set(e[1].scheda, [e]); } divisi.set(turni, x); } return x.get(scheda) || []; };
export function perGiorno(turni, scheda) {
  const m = {}; for (const [id, t] of turniDi(turni, scheda)) if (t && t.scheda === scheda && okGiorno(t.giorno)) (m[t.giorno] ??= []).push({ id, ...t });
  for (const l of Object.values(m)) l.sort((a, b) => (a.da || '').localeCompare(b.da || ''));
  return m;
}
/* primo giorno compilato: prima di quella data i vuoti non contano */
export const inizioDi = mappa => Object.keys(mappa).reduce((a, g) => g < a ? g : a, '9999-12-31');
export function calcSettimana(s, giorni, mappa, adesso = oggi(), inizio = inizioDi(mappa)) {
  const r = regolaPer(s, giorni[6].slice(0, 7)), ob = obiettivo(r), quota = r.giorniSett ? Math.round(ob / r.giorniSett) : 0;
  let cum = 0, notte = 0, giust = 0, errori = 0, vuoti = 0;
  const righe = giorni.map(g => {
    const l = mappa[g] || [], rg = regolaPer(s, g.slice(0, 7)); let netto = 0, nt = 0, err = '', gi = 0, lav = 0;
    for (const t of l) {
      if (t.tipo === 'lavoro') { const c = calcola(t, rg); if (c.err) { err = c.err; errori++; } else { netto += c.netto; nt += c.notte; lav++; } }
      else if (GIUSTIFICA.has(t.tipo)) gi += Number.isInteger(t.ore) ? t.ore : quota;
    }
    const extra = ob ? Math.max(0, cum + netto - ob) - Math.max(0, cum - ob) : 0;
    cum += netto; notte += nt; giust += gi; if (!l.length && g < adesso && g >= inizio) vuoti++;
    return { g, turni: l, netto, notte: nt, extra, giust: gi, err, lav, tipo: !l.length ? '' : lav || err ? 'lavoro' : l[0].tipo };
  });
  const pieni = righe.some(x => x.turni.length), prima = giorni[0] < inizio, manca = ob && !(prima && giorni[6] < adesso) ? Math.max(0, ob - cum - giust) : 0, extra = ob ? Math.max(0, cum - ob) : 0;
  const finita = giorni[6] < adesso, futura = giorni[0] > adesso;
  const stato = errori ? 'errore' : futura ? 'futura' : finita && !pieni && prima ? 'vuota' : !ob ? 'libera' : extra ? 'extra' : finita && prima && cum + giust < ob ? 'parziale' : !manca ? 'ok' : !finita ? 'corso' : vuoti ? 'incompleta' : 'manca';
  return { giorni, righe, ob, tot: cum, notte, giust, manca, extra, errori, vuoti, finita, futura, stato };
}
export const STATI = { errore: 'Da correggere', futura: 'Da iniziare', libera: 'Registro libero', extra: 'Ore extra', ok: 'Completa', corso: 'In corso', incompleta: 'Da compilare', manca: 'Sotto le ore', vuota: 'Vuota', parziale: 'Prima settimana' };

export function calcMese(s, m, turni, kg = {}, adesso = oggi()) {
  const mappa = perGiorno(turni, s.id), inizio = inizioDi(mappa), sett = settimaneMese(m).map(g => calcSettimana(s, g, mappa, adesso, inizio)), r = regolaPer(s, m);
  const T = { m, inizio, regola: r, sett, giorni: {}, tot: 0, extra: 0, notte: 0, festive: 0, manca: 0, lavorati: 0, riposo: 0, ferie: 0, malattia: 0, permesso: 0, errori: 0, vuoti: 0 };
  for (const w of sett) {
    if (w.finita && w.giorni[6].startsWith(m)) T.manca += w.manca;
    for (const x of w.righe) if (x.g.startsWith(m)) {
      T.giorni[x.g] = x; T.tot += x.netto; T.extra += x.extra; T.notte += x.notte;
      if (festivo(x.g)) T.festive += x.netto;
      if (x.lav) T.lavorati++; else if (x.tipo && x.tipo !== 'lavoro') T[x.tipo]++;
      if (x.err) T.errori++; if (!x.turni.length && x.g < adesso && x.g >= inizio) T.vuoti++;
    }
  }
  const p = r.paga, H = v => v / 60; let base = 0, extra = 0, notte = 0, fest = 0;
  if (p.modo === 'ora') { base = H(T.tot) * p.base; extra = H(T.extra) * p.base * p.extra / 100; notte = H(T.notte) * p.base * p.notte / 100; fest = H(T.festive) * p.base * p.festivo / 100; }
  if (p.modo === 'giorno') base = T.lavorati * p.base;
  if (p.modo === 'mese') { base = T.tot || T.ferie || T.malattia || T.permesso ? p.base : 0; extra = H(T.extra) * (p.oraExtra || 0); }
  const k = s.kg?.attivo ? calcKg(kg, s.id, m) : null;
  T.paga = { modo: p.modo, base: Math.round(base), extra: Math.round(extra), notte: Math.round(notte), festivo: Math.round(fest), kg: k ? k.cent : 0 };
  T.paga.tot = T.paga.base + T.paga.extra + T.paga.notte + T.paga.festivo + T.paga.kg; T.kg = k;
  return T;
}

/* ---------- guadagni al kg: g = grammi, tariffa = centesimi per kg ---------- */
export const centKg = v => Math.round(v.g * v.tariffa / 1000);
export const okKg = v => !!v && (okMese(v.giorno) || okGiorno(v.giorno)) && Number.isInteger(v.g) && v.g > 0 && v.g <= 1e9 && Number.isInteger(v.tariffa) && v.tariffa > 0 && v.tariffa <= 100000;
export function calcKg(kg, scheda, m) {
  const l = Object.entries(kg).filter(([, v]) => v && v.scheda === scheda && okKg(v)).map(([id, v]) => ({ id, ...v }));
  const mese = l.find(v => v.giorno === m), gg = l.filter(v => v.giorno.startsWith(m + '-')).sort((a, b) => b.giorno.localeCompare(a.giorno)), usa = mese ? [mese] : gg;
  return { mese, giorni: gg, g: usa.reduce((a, v) => a + v.g, 0), cent: usa.reduce((a, v) => a + centKg(v), 0) };
}

/* ---------- controlli: errori veri e cose da verificare (D.Lgs. 66/2003: riposo 11 ore, pausa oltre 6 ore) ---------- */
export function controlli(s, m, turni, adesso = oggi()) {
  const mappa = perGiorno(turni, s.id), out = [], M = calcMese(s, m, turni, {}, adesso), nome = g => data(g).toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long' });
  const fila = []; let serie = 0;
  for (let g = piu(m + '-01', -7); g <= piu(giorniMese(m).at(-1), 1); g = piu(g, 1)) {
    const r = regolaPer(s, g.slice(0, 7)); let lav = false;
    for (const t of mappa[g] || []) if (t.tipo === 'lavoro') {
      const c = calcola(t, r); lav = true;
      if (c.err) { if (g.startsWith(m)) out.push({ liv: 2, g, tit: 'Orario da correggere', txt: c.err }); continue; }
      const base = Math.round((data(g) - data(m + '-01')) / 864e5) * 1440, da = base + min(t.da);
      fila.push({ g, da, a: da + c.lordo, t, c });
      if (g.startsWith(m) && c.netto > 360 && !(+t.pausa)) out.push({ liv: 1, g, tit: 'Pausa non segnata', txt: 'Turno di ' + hm(c.netto) + ' senza pausa: oltre 6 ore la legge ne prevede una.' });
      if (g.startsWith(m) && c.netto > 780) out.push({ liv: 1, g, tit: 'Turno molto lungo', txt: hm(c.netto) + ' di lavoro: controlla entrata e uscita.' });
    }
    serie = lav ? serie + 1 : 0; if (serie === 7 && g.startsWith(m)) out.push({ liv: 1, g, tit: 'Sette giorni di fila', txt: 'Nessun riposo negli ultimi sette giorni.' });
  }
  fila.sort((a, b) => a.da - b.da);
  for (let i = 1; i < fila.length; i++) {
    const a = fila[i - 1], b = fila[i]; if (!b.g.startsWith(m)) continue;
    if (b.da < a.a) out.push({ liv: 2, g: b.g, tit: 'Turni sovrapposti', txt: 'Uno finisce alle ' + a.t.a + ', l’altro inizia alle ' + b.t.da + '.' });
    else if (a.g !== b.g && b.da - a.a < 660) out.push({ liv: 1, g: b.g, tit: 'Riposo sotto le 11 ore', txt: 'Solo ' + hm(b.da - a.a) + ' dall’uscita precedente.' });
  }
  for (const w of M.sett) if (w.finita && w.giorni[6].startsWith(m) && w.ob) {
    if (w.stato === 'manca') out.push({ liv: 1, g: w.giorni[0], tit: 'Settimana sotto le ore', txt: 'Mancano ' + hm(w.manca) + ' su ' + hm(w.ob) + '.' });
    if (w.tot > 2880) out.push({ liv: 1, g: w.giorni[0], tit: 'Più di 48 ore in settimana', txt: hm(w.tot) + ' lavorate.' });
  }
  const vuoti = Object.values(M.giorni).filter(x => !x.turni.length && x.g < adesso && x.g >= M.inizio);
  if (vuoti.length) out.push({ liv: 0, g: vuoti.at(-1).g, tit: vuoti.length === 1 ? 'Un giorno da compilare' : vuoti.length + ' giorni da compilare', txt: vuoti.length > 6 ? 'Il più recente: ' + nome(vuoti.at(-1).g) + '.' : vuoti.map(x => +x.g.slice(8)).join(', ') + ' del mese.' });
  return out.sort((a, b) => b.liv - a.liv || a.g.localeCompare(b.g));
}

/* ---------- timbratura in corso ---------- */
export function chiudiTimbro(x, r, fine = Date.now()) {
  const m = t => Math.floor(t / 6e4) * 6e4, a = m(x.inizio), b = Math.max(m(fine), a + 6e4), da = oraRoma(a), alle = oraRoma(b); let p = 0, pn = 0;
  for (const q of x.pause || []) {
    const i = Math.max(a, q.da), f = Math.min(b, q.a || b), d = Math.max(0, Math.round((f - i) / 6e4)); if (!d) continue; p += d;
    const s = min(oraRoma(i)); pn += inFascia(s, s + d, r);
  }
  const t = { giorno: oggi(a), tipo: 'lavoro', da, a: alle, pausa: p, pausaNotte: 0 };
  const lordo = Math.round((b - a) / 6e4); if (p >= lordo) t.pausa = p = Math.max(0, lordo - 1);
  const c = calcola({ ...t, pausaNotte: 0 }, r); t.pausaNotte = Math.min(Math.max(pn, c.serveNotte || 0), p, c.nottelorda ?? p);
  return t;
}
export const durataTimbro = (x, ora2 = Date.now()) => { let p = 0; for (const q of x.pause || []) p += (q.a || ora2) - q.da; return Math.max(0, ora2 - x.inizio - p); };
