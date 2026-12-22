/* Lettura dei kg da messaggi e da foto (report vendite "Totali periodo", scontrini, bilance). */
import { DUE, oggi, piu, okGiorno } from './calcoli.js';
export const grammi = x => { x = String(x).trim().replace(/^(\d{1,3}(?:\.\d{3})+)(,\d+)?$/, (_, a, b) => a.replaceAll('.', '') + (b || '')); return /^\d+([.,]\d{1,3})?$/.test(x) ? Math.round(Number(x.replace(',', '.')) * 1000) : 0; };
const MESI = 'gennaio febbraio marzo aprile maggio giugno luglio agosto settembre ottobre novembre dicembre'.split(' ');
export function rigaKg(riga, { mese, giorno, tariffa, foto = false }) {
  let s = riga.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/(\d),\s+(?=\d)/g, '$1 ').replace(/\b([1-9]\d{0,2})\.(\d{3})\b/g, '$1$2'), g = giorno, t = tariffa;
  if (!foto) s = s.replace(/\b(\d{1,3})\s*(?:cent(?:esimi)?|ct)\b/g, (_, n) => { t = +n; return ' '; }).replace(/(^|[^\d.,])0[.,](\d)(\d)?\b(?!\s*(?:kg|chil|kilo))/g, (a, p, b, c) => { t = +(b + (c || '0')); return p + ' '; });
  const a = s.match(/\b(\d{4}-\d\d-\d\d|oggi|ieri|domani)\b/), b = s.match(/\b(\d{1,2})[/-](\d{1,2})(?:[/-](\d{4}|\d\d))?\b/), c = s.match(new RegExp('\\b(\\d{1,2}) +(' + MESI.join('|') + ')(?: +(20\\d\\d)(?![.,\\d]))?\\b')), f = s.match(/\b(?:il|giorno|lunedi|martedi|mercoledi|giovedi|venerdi|sabato|domenica) +(\d{1,2})\b/), A = mese.slice(0, 4);
  if (a) g = a[1].includes('-') ? a[1] : piu(oggi(), { oggi: 0, ieri: -1, domani: 1 }[a[1]]); else if (b) g = (b[3] ? (b[3].length === 2 ? '20' : '') + b[3] : A) + '-' + DUE(b[2]) + '-' + DUE(b[1]); else if (c) g = (c[3] || A) + '-' + DUE(MESI.indexOf(c[2]) + 1) + '-' + DUE(c[1]); else if (f) g = mese + '-' + DUE(f[1]);
  const usa = a || b || c || f; if (usa) s = s.replace(usa[0], ' ');
  const k = s.match(/(\d+(?:[.,]\d+)?)\s*(?:kg|chili|kili|chilogrammi)\b/) || s.match(/(?:kg|chili|peso(?: netto)?)\s*[:=]?\s*(\d+(?:[.,]\d+)?)/), n = s.match(/\d+(?:[.,]\d+)?/g) || [];
  return { giorno: okGiorno(g) ? g : giorno, g: k ? grammi(k[1]) : n.length === 1 ? grammi(n[0]) : 0, tariffa: t, frase: riga };
}
/* report "Vendite per prodotto": periodo e quantità netta totale */
export function reportVendite(raw) {
  if (!/vendite per prodotto|qt[aà].{0,6}ne\b|colli.+peso medio|totali\s+periodo/i.test(raw)) return null;
  const r = raw.match(/dal\s+(\d\d)[-/.](\d\d)[-/.](\d{2,4})\s+al\s+(\d\d)[-/.](\d\d)[-/.](\d{2,4})/i), m = raw.match(/totali\s+periodo\s+[\d.]+\s+([\d.,]+)\s+[\d.,]+\s+[\d.,]+/i), t = m?.[1] || '';
  const v = /^\d{1,3}(?:[.,]\d{3})*[.,]\d{2}$|^\d+[.,]\d{2}$/.test(t) ? t.slice(0, -3).replace(/[.,]/g, '') + ',' + t.slice(-2) : '';
  return { mese: r && r[2] === r[5] && r[3] === r[6] ? r[3].padStart(4, '20') + '-' + r[2] : '', periodo: r?.[0] || '', kg: v };
}
export function righeFoto(testo) {
  const L = testo.split('\n').map(x => x.trim()).filter(Boolean).map(l => l.replace(/(?:€|eur)\s*\/\s*kg/gi, 'euro').replace(/\b[kK]\s*[gG9]\b/g, 'kg').replace(/(\d)\s*([.,])\s*(\d)/g, '$1$2$3').replace(/(\d)[.](\d{3}),/g, '$1$2,')), TOT = /\b(?:tot(?:ale)?|complessivo|somma)\b/i, out = [];
  for (const l of L) {
    if (/\b(?:tara|lordo)\b/i.test(l) && !/netto/i.test(l)) continue; const n = l.match(/(?:peso\s+)?netto\s*[:=]?\s*(?:kg\s*)?(\d+(?:[.,]\d+)?)/i); if (n) { out.push((TOT.test(l) ? 'Totale ' : '') + n[1] + ' kg'); continue; }
    const k = [...l.matchAll(/(\d+(?:[.,]\d+)?)\s*(?:kg|chili|chilogrammi)\b/gi)]; if (k.length > 1) { if (TOT.test(l)) out.push('Totale ' + k.at(-1)[0]); else out.push(...k.map(x => x[0])); } else if (k.length || /(?:\bkg|peso|chili)\s*[:=]?\s*\d/i.test(l)) out.push(l);
  }
  const t = out.filter(l => TOT.test(l)); return t.length === 1 ? t : out;
}
let T = null;
async function lettore(dice) {
  if (!window.Tesseract) await new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js'; s.integrity = 'sha384-GJqSu7vueQ9qN0E9yLPb3Wtpd7OrgK8KmYzC8T1IysG1bcvxvIO4qtYR/D3A991F'; s.crossOrigin = 'anonymous'; s.onload = ok; s.onerror = no; document.head.append(s); });
  return T ??= await window.Tesseract.createWorker('ita', 1, { logger: p => dice?.('Leggo la foto… ' + Math.round(p.progress * 100) + '%') });
}
export async function leggiFoto(file, dice) {
  dice?.('Preparo il lettore…'); const w = await lettore(dice), url = URL.createObjectURL(file), img = new Image(); img.src = url;
  try {
    await img.decode(); const c = document.createElement('canvas'), k = Math.min(2, 2200 / Math.max(img.width, img.height)); c.width = img.width * k; c.height = img.height * k; const x = c.getContext('2d', { willReadFrequently: true }); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height);
    const p = x.getImageData(0, 0, c.width, c.height), d = p.data; for (let i = 0; i < d.length; i += 4) d[i] = d[i + 1] = d[i + 2] = d[i] < 152 ? 0 : 255; x.putImageData(p, 0, 0);
    const W = c.width, H = c.height; await w.setParameters({ tessedit_pageseg_mode: '6' }); const testa = document.createElement('canvas'); testa.width = W; testa.height = Math.ceil(H * .23); testa.getContext('2d').drawImage(c, 0, 0); const su = (await w.recognize(testa)).data.text;
    if (!/vendite per prodotto|qt[aà].{0,6}ne\b|colli.+peso medio/i.test(su)) return (await w.recognize(c)).data.text;
    // report vendite: rilegge ingrandite le ultime righe, dove c'è "Totali periodo"
    const f = []; for (let y = Math.floor(H * .22); y < H; y++) { let n = 0; for (let i = Math.floor(W * .06); i < W * .94; i++) if (d[4 * (y * W + i)] < 155) n++; if (n < W * .018 || n > W * .6) continue; const a = f.at(-1); if (!a || y - a[1] > 2) f.push([y, y]); else a[1] = y; }
    await w.setParameters({ tessedit_pageseg_mode: '7' });
    for (const [a, b] of f.filter(([a, b]) => b - a > W * .005).slice(-3).reverse()) { const t = document.createElement('canvas'), h = b - a + 1, z = Math.min(3, 46 / h), u = t.getContext('2d'); t.width = W * z; t.height = h * z + 36; u.fillStyle = '#fff'; u.fillRect(0, 0, t.width, t.height); u.drawImage(c, 0, a, W, h, 0, 18, W * z, h * z); const s = (await w.recognize(t)).data.text; if (/totali|periodo/i.test(s)) return su.slice(0, 200) + '\n' + s; }
    return su + '\nTotali periodo non letti';
  } finally { URL.revokeObjectURL(url); }
}
