// Alfanauti Club · profilo, foto, musica e suoni, password dimenticata, telefoni collegati: le finestre sono in insieme.js e colori.js, uguali in tutte le app Dama. Qui si collegano al club.
import { S, api, io, inStaff, memo, mioTipo, nomeTessera } from "./base.js?v=__VERSIONE__";
const { Insieme, Colori, Legame } = window, RUOLI = { presidente: "Presidente", staff: "Staff del club" };
export { Insieme };
let app = {};
/** app.js dice come si carica, come ci si sposta e come si esce */
export const usa = (x) => Object.assign(app, x);
async function foto(blob) { const url = blob ? (await api("foto", blob)).url : ""; await api("profilo", { ...io(), foto: url }); await app.carica(); }
/** c'è una finestra comune aperta (profilo, colori, attrezzi…): niente avvisi sopra e niente ricaricamento della pagina */
export const finestraAperta = () => [...document.body.children].some((x) => x.shadowRoot?.querySelector("dialog[open]"));

Insieme.prepara({
  app: "alfanauti", nome: "Alfanauti Club", indirizzo: "alfanauti-club.up.railway.app", segreto: "password", chi: "La tua e-mail o il tuo nome",
  sorelle: ["app-production-4073aa21.up.railway.app", "dama-work-production.up.railway.app", "dama-home.up.railway.app", "stelvio-production.up.railway.app", "dama-group.up.railway.app"],
  io: () => { const u = io(); return u && { nome: u.nome, ruolo: RUOLI[u.ruolo] || (mioTipo() === "friend" ? "Friend del club" : "Tessera " + nomeTessera(mioTipo())), foto: u.foto || "" }; },
  api: (metodo, via, corpo) => api(via.slice(5), metodo === "POST" ? { ...corpo, ...(via.endsWith("/nuovo") && { dispositivo: Insieme.telefono }) } : undefined),
  musica: { file: "/sportivo.m4a?v=__VERSIONE__", inizio: 0.5, fine: 31.21848, volume: 0.45 },
  foto: { salva: foto, togli: () => foto(null) }, cambia: (vecchia, nuova) => api("password", { vecchia, nuova }), dice: (t) => app.avviso?.(t), esci: () => app.esci?.(), occupato: () => !!app.occupato?.(),
  profili: () => (S.D?.plancia?.soci || []).map((x) => ({ id: x.id, nome: x.nome + (x.sopra ? ` (${x.sopra})` : "") })),
  righe: () => [
    ...(inStaff() ? [{ ic: "altro", t: "Plancia", s: "Soci, tappe, ordini e messaggi", fai: () => app.vai("#/plancia") }] : [{ ic: "posta", t: "Messaggi", s: "Scrivi al Presidente", fai: () => app.vai("#/messaggi") }]),
    { ic: "persona", t: "I tuoi dati", s: "Nome, telefono e notifiche", fai: () => app.vai("#/profilo") },
    ...Legame.righe(),
    { ic: "scudo", t: "Privacy e assistenza", s: "App di proprietà di Dama Group", fai: () => window.Gruppo.apri() },
  ],
  rientrato: async () => { S.D = null; await app.carica(); app.vai("#/", true); }, // con il codice si entra subito
});
// «App collegate»: i permessi che il Presidente dà a Stelvio, l’assistente
Legame.prepara({ nome: "Alfanauti Club", segreto: "password", api: (metodo, via, corpo) => api(via.slice(5), metodo === "POST" ? corpo : undefined), dice: (t) => app.avviso?.(t) });
// un vocale, o la suoneria del club, si ascoltano senza la musica di sottofondo
addEventListener("vocale", (e) => Insieme.microfono(e.detail));
for (const [t, si] of [["play", true], ["pause", false], ["ended", false]]) document.addEventListener(t, (e) => e.target.tagName === "AUDIO" && Insieme.microfono(si), true);

/* chi è entrato, o uscito */
let prima = "";
/** gli avvisi del telefono seguono chi è entrato: se qui erano accesi, il server torna a saperlo */
async function avvisiQui() { try { if (window.Notification?.permission !== "granted") return; const r = await navigator.serviceWorker?.getRegistration(), s = await r?.pushManager?.getSubscription(); if (s) await api("notifiche/iscrivi", { sub: s.toJSON() }); } catch {} }
export function segui() {
  const id = io()?.id || ""; if (id === prima) return; prima = id;
  if (id) { // chi entra su un telefono usato da più persone non trova, e non si porta via, le cose di chi c'era prima: sono già nel cloud di ognuno
    const p = memo("persona"); if (p !== id) { memo("persona", id); if (p) for (const k of Object.keys(localStorage)) if (k.startsWith("d10.") && k !== "d10.colori") localStorage.removeItem(k); }
    Colori.di(id); avvisiQui(); window.Gruppo.aggiorna();
  }
  Insieme.entrato(); Legame.entrato(!!id);
}
/** le notifiche «password dimenticata» e gli avvisi di accesso portano qui */
export function apriFinestra(quale) { if (!io() || (quale === "richieste" && !inStaff())) return; Insieme.apri(quale); Insieme.aggiorna(); }
