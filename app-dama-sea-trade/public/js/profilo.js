/* Profilo, foto, colori, musica, PIN dimenticato, telefoni e Dama Group: le finestre sono in insieme.js, colori.js e gruppo.js, uguali in tutte le app Dama. Qui si collegano a Dama Sea Trade. */
import { D, api, quando, scrivi, sinc, esciQui } from './dati.js'; import { avviso } from './ui.js'; import { azioni, attive, capo, scheda, ridisegna } from './comune.js'; import * as S from './suono.js';
const { Insieme, Colori, Gruppo } = window, io = () => capo() ? 'capo' : D.io;
async function foto(dati) {
  const id = io(); let r; try { r = await fetch('/api/foto?di=' + encodeURIComponent(id), { method: 'POST', headers: { Authorization: 'Bearer ' + D.token, 'Content-Type': 'image/jpeg' }, body: dati || '' }); } catch { throw new Error('Sei senza connessione: riprova dopo.'); }
  const o = await r.json().catch(() => ({})); if (!r.ok) throw new Error(o.errore || 'La foto non è stata salvata: riprova.'); D.nomi = { ...D.nomi, [id]: [D.nomi[id]?.[0] || '', D.nomi[id]?.[1] || '', o.foto] }; sinc();
}
Insieme.prepara({
  app: 'seatrade', nome: 'Dama Sea Trade', indirizzo: 'dama-sea-trade.up.railway.app', segreto: 'PIN', chi: 'Il tuo nome',
  sorelle: ['app-production-4073aa21.up.railway.app', 'dama-home.up.railway.app', 'stelvio-production.up.railway.app', 'alfanauti-club.up.railway.app', 'dama-work-production.up.railway.app', 'dama-group.up.railway.app', 'dama-shield.up.railway.app', 'desilog.up.railway.app'],
  io: () => { if (!D.token || !D.ruolo) return null; const s = scheda(D.io); return { nome: s?.nome || (capo() ? 'Responsabile' : 'Il mio profilo'), ruolo: capo() ? 'Responsabile' : s?.ruolo || 'Squadra', foto: D.nomi[io()]?.[2] || '', colore: s?.colore || '#ffd400' }; },
  api, musica: { acceso: S.suona, metti: S.suono }, foto: { salva: foto, togli: () => foto(null) }, dice: t => avviso(t), esci: () => azioni.escidaqui(), rientrato: () => azioni.porta(),
  cambia: (vecchio, nuovo) => api('POST', '/api/pin/mio', { vecchio, nuovo }), profili: () => [{ id: 'capo', nome: 'Responsabile' }, ...attive().map(s => ({ id: s.id, nome: s.nome }))],
  righe: () => [{ ic: 'altro', t: 'Questo telefono', s: 'Installazione e aggiornamenti', fai: () => { location.hash = '#telefono'; } }]
});
Colori.collega({
  salva: v => { if (D.token && io()) scrivi(['persona', io(), { scheda: io(), colori: v }]); },
  squadra: { puo: capo, testo: 'Dai questi colori a tutta la squadra', fatto: 'Fatto: arrivano a tutta la squadra', salva: v => scrivi(['persona', 'tutti', { scheda: 'tutti', colori: v }]) }
});
/* App di proprietà di Dama Group: privacy, condizioni, segnalazioni, persone bloccate, eliminazione del profilo */
const versione = () => document.body.dataset.versione;
Gruppo.prepara({
  app: 'seatrade', nome: 'Dama Sea Trade', segreto: 'PIN', copie: '21 giorni', chat: true, get versione() { return versione(); },
  io: () => D.token && D.ruolo ? { id: io(), nome: capo() ? 'Responsabile' : scheda(D.io)?.nome || '' } : null, persone: () => [{ id: 'capo', nome: 'Responsabile' }, ...attive().map(s => ({ id: s.id, nome: s.nome }))].filter(p => p.id !== io()),
  api: (metodo, via, corpo) => api(metodo, via, metodo === 'POST' ? corpo || {} : undefined), dove: () => location.hash.slice(0, 40) || '#oggi', dice: t => avviso(t), cambiato: () => { if (D.token) ridisegna(); },
  eliminaTesto: () => capo() ? 'Il responsabile non può eliminarsi da qui, perché l’app resterebbe senza nessuno che la gestisce. Per cancellare tutto apri Altro, Copie e dati, Ricomincia da zero.' : 'Il tuo profilo, il PIN, la foto e i tuoi messaggi vengono cancellati subito. Il lavoro che hai segnato resta all’azienda, senza il tuo nome. Non si può tornare indietro.',
  elimina: pin => api('POST', '/api/elimina', { pin }, 60000),
  async eliminato() { try { const r = await navigator.serviceWorker?.getRegistration(), s = await r?.pushManager?.getSubscription(); await s?.unsubscribe(); } catch {} for (const k of Object.keys(localStorage)) if (/^ds\./.test(k)) localStorage.removeItem(k); esciQui('Il tuo profilo è stato eliminato.'); },
  ai: { nome: 'Claude, ChatGPT o Gemini', testo: 'Per dirti qualità, difetti e provenienza la foto del pesce va a un servizio di intelligenza artificiale, scelto dal responsabile. Dama Sea Trade non la salva; il servizio può tenerla per un tempo limitato, secondo le sue regole.', manda: ['la foto che scegli tu', 'i nomi dei pesci trovati dal telefono', 'niente nomi, telefoni o dati di lavoro'] }, font: 'Archivo', titolo: 'Fumetto', titoloPeso: '400', titoloSpazio: '.01em',
  stile: { fondo: 'var(--fondo)', piano: 'var(--piano)', testo: 'var(--testo)', testo2: 'var(--testo2)', bordo: 'var(--ink)', filo: '3px', link: 'var(--link)', rosso: 'var(--rosso)' }
});
Object.assign(azioni, { mioProfilo: () => { Insieme.apri('profilo'); Insieme.aggiorna(); }, colori: () => Colori.apri(), dimenticati: () => { Insieme.apri('richieste'); Insieme.aggiorna(); } });

/* chi è entrato (o uscito) e i colori arrivati dal cloud: vince sempre la scelta più recente */
let prima = null;
export function segui() {
  if (D.token && !D.ruolo) return; if (prima !== D.token) { prima = D.token; Insieme.entrato(); if (D.token) Gruppo.aggiorna?.(); } if (!D.token) return;
  const t = D.persona.tutti?.colori, m = D.persona[io()]?.colori; if (t) Colori.ricevi(t, true); if (m) Colori.ricevi(m);
}
quando(() => segui());
/* dalla notifica «Accesso da ripristinare» si arriva dritti alle richieste */
function vai() { if (location.hash !== '#dimenticati' || !capo()) return; history.replaceState(null, '', '#oggi'); azioni.dimenticati(); }
addEventListener('hashchange', vai); setTimeout(vai, 900);
