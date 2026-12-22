/* Prezzo di vendita del pesce: dal costo in fattura al prezzo al banco. Importi in euro. */
export function prezzo({ importo, iva, ivaV = iva, perc, kg = 1, modo = 'ricarico', con = 'netto', unita = 'kg' }) {
  if (![importo, iva, ivaV, perc, kg].every(Number.isFinite) || importo <= 0 || importo > 1e8 || iva < 0 || iva > 100 || ivaV < 0 || ivaV > 100 || perc < 0 || perc > 1e4 || kg <= 0 || kg > 1e6 || (modo === 'margine' && perc >= 100)) return null;
  const alKg = importo / (unita === 'riga' ? kg : 1), costo = con === 'lordo' ? alKg / (1 + iva / 100) : alKg, costoIva = con === 'lordo' ? alKg : alKg * (1 + iva / 100);
  const meta = modo === 'margine' ? costo / (1 - perc / 100) : costo * (1 + perc / 100), banco = Math.ceil(meta * (1 + ivaV / 100) * 100 - 1e-8) / 100, netto = banco / (1 + ivaV / 100), utile = netto - costo;
  return { banco, netto, utile, costo, costoIva, margine: utile / netto * 100, ricarico: utile / costo * 100, incasso: banco * kg, utileTot: utile * kg, spesa: costo * kg };
}
