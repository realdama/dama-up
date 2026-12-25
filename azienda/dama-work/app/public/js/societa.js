/* «App di proprietà di Dama Group»: privacy, condizioni, segnalazioni, persone bloccate, eliminazione dell'account.
   Le finestre sono in /gruppo.js, uguale in tutte le app Dama. Qui si collegano a Dama Work. */
import { D, api, esciQui, quando, scrivi } from './dati.js'; import { avviso } from './ui.js'; import { azioni, capo, mia, scheda } from './comune.js';
const { Gruppo } = window, io = () => capo() ? 'capo' : D.io, firma = () => mia() || 'capo'; // firma = il nome con cui si scrive in chat
Gruppo.prepara({
  app: 'work', nome: 'Dama Work', versione: document.body.dataset.release, segreto: 'PIN', copie: 'un mese', chat: true,
  io: () => D.token && D.ruolo ? { id: io(), nome: capo() ? 'Responsabile' : scheda(D.io)?.nome || '' } : null,
  persone: () => Object.entries(D.nomi).filter(([id]) => id !== firma()).map(([id, n]) => ({ id, nome: n[0] })),
  api, dove: () => location.hash.slice(0, 40) || '#oggi', dice: t => avviso(t), cambiato: () => { if (D.token) azioni.riprova(); },
  // il responsabile non si elimina da qui: senza di lui l'app si ferma per tutti
  get nota() { return D.token && capo() ? 'Sei il responsabile: il tuo profilo fa funzionare l’app per tutta la squadra. Per cancellare ogni cosa apri Altro, «Copie e dati», «Ricomincia da zero».' : ''; },
  get elimina() { return D.token && !capo() ? pin => api('POST', '/api/elimina', { pin }) : null; },
  eliminaTesto: 'PIN, foto, colori, messaggi e vocali si cancellano subito e su questo telefono non resta niente. Le ore restano nella scheda del responsabile, perché servono ai conti del lavoro: se vuoi, chiedigli di eliminarla. Non si può tornare indietro.',
  async eliminato() {
    try { const r = await navigator.serviceWorker?.getRegistration(), s = await r?.pushManager?.getSubscription(); await s?.unsubscribe(); } catch {}
    for (const k of Object.keys(localStorage)) if (/^(dw\.|colori\.work|insieme\.work\.)/.test(k)) localStorage.removeItem(k); esciQui('Il tuo account è stato eliminato.');
  },
  puoTogliere: d => !!D.chat[d.id] && (capo() || D.chat[d.id].scheda === firma()), togli: async d => scrivi(['chat', d.id, null]),
  font: 'Archivo', titolo: 'Fumetto', titoloPeso: '400', titoloSpazio: '.03em',
  stile: { fondo: 'var(--fondo)', piano: 'var(--piano)', testo: 'var(--testo)', testo2: 'var(--testo2)', bordo: 'var(--k)', filo: '3px', link: 'var(--arancio-t)', rosso: 'var(--rosso)' }
});
quando(m => { if (m?.gruppo) Gruppo.aggiorna(); }); // un avviso, una risposta o i dati della società appena cambiati
/* dalla notifica «Dama Group ti ha risposto» si arriva dritti alla risposta */
function vai() { if (location.hash !== '#segnalazioni' || !D.token) return; history.replaceState(null, '', '#oggi'); Gruppo.apri('mie'); }
addEventListener('hashchange', vai); setTimeout(vai, 900);
