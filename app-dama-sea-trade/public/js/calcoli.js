/* Dama Sea Trade: giorni, ore, feste e soldi. Usato dall'app, dal server e dalle prove. Nessuna dipendenza. */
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

/* colori dei profili */
export const COLORI = ['#ffd400', '#22b8ff', '#ff8a3d', '#45e0a4', '#ff86dc', '#b79bff', '#ff8076', '#7fb0ff', '#c4f13d', '#f0f3fa'];
