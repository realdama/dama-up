/* La musica rock di tutte le app Dama (musica.js, lo stesso file ovunque): parte da sola al primo tocco finché non la spegni, e tace mentre si registra o si detta.
   Chi aveva già spento il vecchio tic tac la trova spenta. */
const M = window.DamaMusica;
try { if (localStorage.getItem('dw.suono') === 'no') M.spegni(); localStorage.removeItem('dw.suono'); } catch {}
M.prepara({ app: 'work' });
export const suona = () => M.stato().si, suono = si => si ? M.accendi() : M.spegni(), stato = () => M.stato(), imposta = x => M.imposta(x), avanti = () => M.salta();
/* due note di chitarra quando si entra e quando si esce dal turno */
export const riff = quale => { M.riff(quale); };
