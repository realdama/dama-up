/* Dama Sea Trade: gli uffici degli agenti. La pagina è quella di tutte le app Dama (agenti.js), qui si collega a questa */
import { api } from './dati.js'; import { avviso } from './ui.js'; import { viste, capo } from './comune.js';
window.DamaAgenti.avvia({ chiedi: (metodo, via, corpo) => api(metodo, '/api/agenti' + via, corpo, 60000), avviso: (t, male) => avviso(t, { male }), versione: '1' });
viste.agenti = () => capo() ? '<div class="testata tutta"><h1>Uffici</h1></div><dama-agenti class="tutta"></dama-agenti>' : '<div class="testata"><div><h1>Uffici</h1><p>Li apre il responsabile.</p></div></div>';
