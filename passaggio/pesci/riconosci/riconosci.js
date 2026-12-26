/* Uso: import { riconosci, preparaOcchio } from './riconosci.js';
   const { prime, ms } = await riconosci(fileFoto, p => barra(p));   prime = [{ k: 'spigola', p: 0.93 }, …] dal più probabile
   p >= 0.9 «quasi sicuro» (giusto 97 volte su 100 nelle prove), 0.7-0.9 «probabile», sotto «incerto: confronta con le foto». */
let w = null, n = 0; const attese = new Map();
function lavoratore() {
  if (w) return w;
  w = new Worker(new URL('lavoro.js', import.meta.url), { type: 'module' });
  w.onmessage = e => { const d = e.data; if (d.avanza !== undefined) { for (const a of attese.values()) a.avanza && a.avanza(d.avanza); return; } const a = attese.get(d.id); if (!a) return; attese.delete(d.id); d.errore ? a.no(new Error(d.errore)) : a.si(d); };
  w.onerror = () => { for (const a of attese.values()) a.no(new Error('occhio')); attese.clear(); w.terminate(); w = null; };
  return w;
}
const chiedi = (foto, avanza) => new Promise((si, no) => { const id = ++n; attese.set(id, { si, no, avanza }); lavoratore().postMessage({ id, foto }); });
export const riconosci = (foto, avanza) => chiedi(foto, avanza);
export const preparaOcchio = avanza => chiedi(null, avanza);
export const chiudiOcchio = () => { if (w) { w.terminate(); w = null; attese.clear(); } };
export const giudizio = p => p >= .9 ? 'quasi sicuro' : p >= .7 ? 'probabile' : 'incerto';
