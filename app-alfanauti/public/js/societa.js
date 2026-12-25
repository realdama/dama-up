// Alfanauti Club · «App di proprietà di Dama Group»: privacy, condizioni, segnalazioni, persone bloccate, elimina l'iscrizione. Le finestre sono in /gruppo.js, uguale in tutte le app Dama: qui si collegano al club.
import { S, api, io } from "./base.js?v=__VERSIONE__";
const { Gruppo } = window, pres = () => io()?.ruolo === "presidente"; let app = {};
export { Gruppo };
/** app.js dice come si avvisa, come si ridisegna e che cosa succede quando l'iscrizione non c'è più */
export const collega = (x) => Object.assign(app, x);
Gruppo.prepara({
  app: "alfanauti", nome: "Alfanauti Club", get versione() { return S.D?.release || ""; }, segreto: "password", copie: "due settimane", chat: true,
  io: () => { const u = io(); return u && { id: u.id, nome: u.nome }; },
  persone: () => [...(S.D?.garage || []).map((g) => ({ id: g.chi, nome: g.di })), ...(window.AlfaAttrezzi?.persone() || [])],
  api: (metodo, via, corpo) => api(via.slice(5), metodo === "POST" ? corpo || {} : undefined),
  dove: () => location.hash.slice(0, 40) || "Home", dice: (t) => app.avviso?.(t), cambiato: () => { app.disegna?.(); window.AlfaAttrezzi?.ridisegna(); },
  // il Presidente non si elimina da qui: senza di lui il club si ferma per tutti
  get nota() { return pres() ? "Sei il Presidente: il tuo profilo fa funzionare il club per tutti, per questo non si elimina da qui. Quando la carica passa a un’altra persona chiedi a Dama Group un codice nuovo: dopo potrai farlo." : ""; },
  get elimina() { return io() && !pres() ? (password) => api("elimina-account", { password }) : null; },
  eliminaTesto: "Cancelliamo profilo, tessera, timbri, messaggi, foto e quello che hai scritto in «Officina e club». Se hai pagato una quota resta solo l’importo nel rendiconto, senza il tuo nome. Non si può tornare indietro.",
  eliminato: () => app.eliminata?.(),
  font: "Saira", titolo: "Saira", titoloPeso: "italic 850",
  stile: { fondo: "var(--notte2)", piano: "#ffffff12", testo: "var(--neve)", testo2: "var(--cromo)", bordo: "#0a0a18", filo: "2px", link: "var(--pesca)", rosso: "#ff9aa1" },
});
/** il numero delle risposte nuove di Dama Group, accanto ai pulsanti che portano lì: si rimette a ogni disegno */
export function segna() { const n = Gruppo.nuove(); if (n) for (const b of document.querySelectorAll('[data-gruppo="proprieta"],[data-gruppo="mie"]')) b.dataset.nuove = n; }
/** quello che dicono i messaggi, con le parole offensive coperte se la persona vuole così */
export const pulito = (t) => Gruppo.pulito(t);
