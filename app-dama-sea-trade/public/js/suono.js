/* Dama Sea Trade: la musica rock di Dama Group. Il motore è musica.js, uguale in tutte le app; qui si accende e si spegne insieme agli altri suoni
   (tasto in alto e profilo) e si mette in pausa mentre si detta, così il microfono resta libero. */
const M = window.DamaMusica, PAUSA = 'ds.pausa', mem = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch {} return null; };
if (mem('ds.suono') === 'no') M.imposta({ si: false }); mem('ds.suono', null); // la scelta fatta con la musica di prima vale ancora
if (mem(PAUSA)) { mem(PAUSA, null); M.imposta({ si: true }); }
export const suona = () => M.stato().si, suono = si => { si ? M.accendi() : M.spegni(); };
M.prepara({ app: 'sea-trade' });
const mic = window.Insieme.microfono; window.Insieme.microfono = si => { if (si) { if (M.stato().suona) { mem(PAUSA, '1'); M.spegni(); } } else if (mem(PAUSA)) { mem(PAUSA, null); setTimeout(M.accendi, 400); } return mic(si); };
