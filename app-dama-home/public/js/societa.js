// Dama Home · «App di proprietà di Dama Group»: privacy, condizioni, segnalazioni, persone bloccate, permesso per l'AI, eliminazione dell'account.
// Le finestre sono in /gruppo.js, uguale in tutte le app Dama. Qui si collegano a Dama Home.
import { S, api, avviso } from "./base.js?v=__BUILD__";
export const { Gruppo } = window;
let app = {};
/** app.js dice come si torna all'entrata e come si ridisegna la pagina */
export const usaGruppo = (x) => Object.assign(app, x);
const altri = () => (S.stato?.famiglia || []).filter((p) => p.id !== S.io?.id), diCasa = () => altri().filter((p) => p.attivo && p.ruolo !== "ospite");
/** chi se ne va deve sapere prima che cosa succede: da solo in casa, da capofamiglia o come tutti gli altri */
function chiSeNeVa() {
  const fam = diCasa(), ospite = S.io?.ruolo === "ospite";
  if (ospite) return "Il tuo accesso, le domande che hai fatto alla casa e i tuoi avvisi vengono cancellati subito. Non si può tornare indietro.";
  if (!fam.length) return "In questa casa non c'è nessun altro di famiglia: insieme al tuo account si cancella tutta la casa, cioè dispositivi collegati, scene, automazioni, note, animali, chat, foto e accesso degli ospiti. Non si può tornare indietro.";
  return `Il tuo accesso, la foto, i messaggi, le chat private, le note e gli account collegati solo da te vengono cancellati subito. Spesa, faccende, scadenze, contatti e schede degli animali restano alla famiglia, senza il tuo nome.${S.io?.ruolo === "capo" && !fam.some((p) => p.ruolo === "capo") ? ` ${fam[0].nome} diventa capofamiglia.` : ""} Non si può tornare indietro.`;
}
Gruppo.prepara({
  app: "home", nome: "Dama Home", segreto: "password", copie: "due settimane", chat: true, get versione() { return S.stato?.versione || ""; },
  io: () => S.io && { id: S.io.id, nome: S.io.nome }, persone: () => altri().map((p) => ({ id: p.id, nome: p.nome })),
  api: (metodo, via, corpo) => api(via.slice(5), metodo === "POST" ? corpo || {} : undefined), dove: () => location.hash.slice(0, 40) || "#casa",
  dice: (t) => avviso(t), cambiato: () => app.disegna?.(), eliminaTesto: chiSeNeVa,
  puoTogliere: (d) => !!d.id && S.io?.ruolo === "capo", togli: async (d) => { await api("messaggio-via", { id: +d.id }); app.chat?.(); }, // nella chat di tutti il capofamiglia può togliere un messaggio offensivo
  elimina: (password) => api("elimina", { password }, { tempo: 60000 }),
  async eliminato() { try { const r = await navigator.serviceWorker?.getRegistration(), s = await r?.pushManager?.getSubscription(); await s?.unsubscribe(); } catch {} for (const k of Object.keys(localStorage)) if (/^dh_/.test(k)) localStorage.removeItem(k); app.fuori?.(); },
  // il permesso serve solo se in casa qualcuno ha collegato l'AI
  get ai() { return S.stato?.ai?.collegata ? { nome: "Claude, di Anthropic", testo: "I comandi di casa li capisce Dama Home da sola. Per tutte le altre domande può chiedere a Claude, un'intelligenza artificiale di un'altra società, Anthropic.", manda: ["la domanda che scrivi e le ultime dieci righe della chat con la casa", "il tuo nome", "dispositivi con il loro stato, scene, automazioni e meteo", "cose da fare e ricordi salvati in casa"] } : null; },
  font: "Testo", titolo: "Titoli", titoloPeso: "400", titoloSpazio: ".025em",
  stile: { fondo: "var(--fondo)", piano: "var(--carta)", testo: "var(--testo)", testo2: "var(--tenue)", bordo: "var(--ink)", filo: "2.6px", link: "var(--verde)", rosso: "var(--rosso)" },
});
