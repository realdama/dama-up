/* Confronto al banco. Importi in centesimi al kg, pesi netti in grammi.
   Gli importi di vendita sono simulazioni a margine sul ricavo netto. */
import { prezzoVendita } from './commercio.js';

export function prezzoBanco(costo, scarto, margine, iva) {
  if (!Number.isSafeInteger(costo) || costo <= 0 || costo > 1e8 ||
      ![scarto, margine, iva].every(Number.isFinite) || scarto < 0 || scarto >= 100 ||
      margine < 0 || margine >= 100 || iva < 0 || iva > 100) return null;
  const pulito = costo / (1 - scarto / 100);
  const vendita = prezzoVendita(pulito, margine, 'margine', iva);
  if (!vendita || !Number.isSafeInteger(vendita.ivato)) return null;
  return { costo, pulito: Math.round(pulito), netto: vendita.netto, banco: vendita.ivato };
}

// Le voci rilevate al dettaglio non sono un prezzo di acquisto.
export function riferimenti(scheda, listini) {
  const proposte = [];
  for (const voce of listini) {
    for (const f of voce.fornitori || []) if (f.prezzo > 0) proposte.push({
      nome: ['Fornitore', f.calibro, f.giorno].filter(Boolean).join(' · '),
      da: f.prezzo, a: f.prezzo, tipo: 'fornitore'
    });
    if (voce.asta > 0) proposte.push({ nome: 'Asta · ' + voce.astaG, da: voce.asta, a: voce.asta, tipo: 'asta' });
  }
  for (const [nome, da, a, fonti, mese] of scheda.p || []) {
    if (fonti.includes('D')) continue;
    proposte.push({ nome: (nome || 'Ingrosso') + ' · ' + mese, da: Math.round(da * 100), a: Math.round(a * 100), tipo: 'storico' });
  }
  return proposte;
}

export function pezziAlKg(pezzi, grammi) {
  if (!Number.isSafeInteger(pezzi) || pezzi <= 0 || !Number.isFinite(grammi) || grammi <= 0) return null;
  const perKg = pezzi * 1000 / grammi;
  if (!Number.isFinite(perKg) || perKg <= 0) return null;
  return { perKg, grammi: grammi / pezzi };
}
