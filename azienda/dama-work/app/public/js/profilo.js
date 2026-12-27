/* Profilo, foto, colori, musica, PIN dimenticato e telefoni: le finestre sono in insieme.js e colori.js, uguali in tutte le app Dama. Qui si collegano a Dama Work. */
import { D, api, quando, scrivi, sinc } from './dati.js'; import { avviso } from './ui.js'; import { V, azioni, attive, capo, scheda } from './comune.js'; import * as S from './suono.js';
const { Insieme, Colori, Legame } = window, io = () => capo() ? 'capo' : D.io, dove = () => capo() && D.scheda[V.io] ? V.io : io(); // il responsabile che usa una sua scheda mette la foto lì: è quella che si vede in chat
async function foto(dati) {
  const id = dove(); let r; try { r = await fetch('/api/foto?di=' + encodeURIComponent(id), { method: 'POST', headers: { Authorization: 'Bearer ' + D.token, 'Content-Type': 'image/jpeg' }, body: dati || '' }); } catch { throw new Error('Sei senza connessione: riprova dopo.'); }
  const o = await r.json().catch(() => ({})); if (!r.ok) throw new Error(o.errore || 'La foto non è stata salvata: riprova.'); D.nomi = { ...D.nomi, [id]: [D.nomi[id]?.[0] || '', D.nomi[id]?.[1] || '', o.foto] }; sinc();
}
Insieme.prepara({
  app: 'work', nome: 'Dama Work', indirizzo: 'dama-work-production.up.railway.app', segreto: 'PIN', chi: 'Il tuo nome',
  sorelle: ['app-production-4073aa21.up.railway.app', 'dama-home.up.railway.app', 'stelvio-production.up.railway.app', 'alfanauti-club.up.railway.app', 'dama-group.up.railway.app'],
  io: () => { if (!D.token || !D.ruolo) return null; const s = scheda(dove()); return { nome: s?.nome || (capo() ? 'Responsabile' : 'Il mio profilo'), ruolo: capo() ? 'Responsabile' : s?.azienda || 'Vede e segna le sue ore', foto: D.nomi[dove()]?.[2] || '', colore: s?.colore || '' }; },
  api, musica: { acceso: S.suona, metti: S.suono }, foto: { salva: foto, togli: () => foto(null) }, dice: t => avviso(t), esci: () => azioni.escidaqui(), rientrato: () => azioni.porta(),
  cambia: (vecchio, nuovo) => api('POST', '/api/pin/mio', { vecchio, nuovo }), profili: () => [{ id: 'capo', nome: 'Responsabile' }, ...attive().map(s => ({ id: s.id, nome: s.nome }))],
  righe: () => [{ ic: 'altro', t: 'Questo telefono', s: 'Installazione e chi lo usa', fai: () => { location.hash = '#telefono'; } }, ...Legame.righe()]
});
Legame.prepara({ nome: 'Dama Work', segreto: 'PIN', api, dice: t => avviso(t) }); // «App collegate»: i permessi che il responsabile dà a Stelvio
Colori.collega({
  salva: v => { if (D.token && io()) scrivi(['persona', io(), { scheda: io(), colori: v }]); },
  squadra: { puo: capo, testo: 'Dai questi colori a tutta la squadra', fatto: 'Fatto: arrivano a tutta la squadra', salva: v => scrivi(['persona', 'tutti', { scheda: 'tutti', colori: v }]) }
});
Object.assign(azioni, { mioProfilo: () => { Insieme.apri('profilo'); Insieme.aggiorna(); }, colori: () => Colori.apri(), dimenticati: () => { Insieme.apri('richieste'); Insieme.aggiorna(); } });

/* chi è entrato (o uscito) e i colori arrivati dal cloud: vince sempre la scelta più recente */
let prima = null;
export function segui() {
  if (D.token && !D.ruolo) return; if (prima !== D.token) { prima = D.token; Insieme.entrato(); Legame.entrato(!!D.token); } if (!D.token) return;
  const t = D.persona.tutti?.colori, m = D.persona[io()]?.colori; if (t) Colori.ricevi(t, true); if (m) Colori.ricevi(m);
}
quando(() => segui());
/* dalla notifica «Accesso da ripristinare» si arriva dritti alle richieste */
function vai() { if (location.hash !== '#dimenticati' || !capo()) return; history.replaceState(null, '', '#oggi'); azioni.dimenticati(); }
addEventListener('hashchange', vai); setTimeout(vai, 900);
