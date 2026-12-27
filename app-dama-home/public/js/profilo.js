// Dama Home · profilo, foto, colori, musica e suoni, password dimenticata, telefoni: le finestre sono in insieme.js e colori.js, uguali in tutte le app Dama. Qui si collegano a Dama Home.
import { S, api, grezzo, avviso, sincronizza } from "./base.js?v=__BUILD__";
import { RUOLI } from "./persone.js?v=__BUILD__";
const { Insieme, Colori, Legame } = window, io = () => S.io || S.stato?.io || null, capo = () => io()?.ruolo === "capo";
export { Insieme };
let app = {};
/** app.js dice come si esce e come si ridisegna la pagina */
export const usa = (x) => Object.assign(app, x);
async function foto(blob) { const nuova = blob ? (await grezzo("carica", blob)).foto : ""; await api("avatar", { foto: nuova }); await sincronizza(true); app.disegna?.(); }

/* musica rock (musica.js, lo stesso file di tutte le app Dama): parte da sola al primo tocco finché non la spegni; tace con la diretta, la voce e il microfono */
const M = window.DamaMusica, muto = () => !!document.querySelector("#ascolto,#foglio[open] #video video") || !!window.speechSynthesis?.speaking;
try { if (!localStorage.getItem("dama.musica") && localStorage.getItem("insieme.home.musica") === "no") M.spegni(); } catch {} // chi aveva spento quella di prima la trova spenta
export const musica = { stato: () => M.stato(), si: (v) => (v ? M.accendi() : M.spegni()), imposta: (x) => M.imposta(x), avanti: () => M.salta(), zitta: () => M.pausa(true), riparti: () => { if (!muto()) M.pausa(false); }, suCambio: (f) => M.suCambio(f) };

Insieme.prepara({
  app: "home", nome: "Dama Home", indirizzo: "dama-home.up.railway.app", segreto: "password", chi: "Il tuo nome utente",
  sorelle: ["app-production-4073aa21.up.railway.app", "dama-work-production.up.railway.app", "stelvio-production.up.railway.app", "alfanauti-club.up.railway.app", "dama-group.up.railway.app"],
  fidati: ["account.smartthings.com", "app.voicemonkey.io", "developer.amazon.com", "developer.smartthings.com", "eu-west-1.console.aws.amazon.com", "open.imoulife.com", "platform.claude.com", "platform.tuya.com", "www.home-assistant.io", "www.python.org"],
  io: () => { const u = io(); return u && S.io && { nome: u.nome, ruolo: RUOLI[u.ruolo], foto: u.foto ? "/api/media/" + u.foto : "", colore: u.colore, iniziali: u.nome?.[0]?.toUpperCase() }; },
  api: (metodo, via, corpo) => api(via.slice(5), metodo === "POST" ? corpo || {} : undefined),
  musica: { acceso: () => M.stato().si, metti: (si) => musica.si(si) }, muto,
  foto: { salva: foto, togli: () => foto(null) }, cambia: (vecchia, nuova) => api("io", { vecchia, nuova }), dice: (t) => avviso(t), esci: () => app.esci?.(),
  profili: () => (S.stato?.famiglia || []).filter((x) => x.attivo).map((x) => ({ id: x.id, nome: x.nome })),
  righe: () => [...Legame.righe(), { ic: "persona", t: "Nome e colore", s: "Come ti vedono gli altri", fai: () => { location.hash = "profilo"; } }, { ic: "altro", t: "Menu", s: "Famiglia, dispositivi, impostazioni", fai: () => { location.hash = "altro"; } }],
});
M.prepara({ app: "home" });
M.suCambio(() => { const m = M.stato(), d = document.getElementById("mu-ora"); if (d) d.textContent = m.suona && m.nome ? "Suona: " + m.nome : "Parte da sola al primo tocco e tace con telecamere e voce"; });
// «App collegate»: i permessi che il capofamiglia dà a Stelvio, l'assistente
Legame.prepara({ nome: "Dama Home", segreto: "password", api: (metodo, via, corpo) => api(via.slice(5), metodo === "POST" ? corpo || {} : undefined), dice: (t) => avviso(t) });
const manda = (v, tutti) => api("colori", { colori: v, tutti });
let mandati = 0;
Colori.collega({
  salva: (v) => { if (S.io) { mandati = v.q; manda(v).catch(() => { mandati = 0; }); } }, // senza rete restano sul telefono e partono dopo
  squadra: { puo: capo, testo: "Dai questi colori a tutta la famiglia", fatto: "Fatto: arrivano a tutta la famiglia", salva: (v) => manda(v, true).then(() => sincronizza()).catch((x) => avviso(x.message, "no")) },
});

/* chi è entrato (o uscito) e i colori arrivati dal cloud: vince sempre la scelta più recente */
let prima = "";
/** gli avvisi del telefono seguono chi è entrato: se qui erano accesi, il server torna a saperlo */
async function avvisiQui() { try { if (window.Notification?.permission !== "granted") return; const r = await navigator.serviceWorker?.getRegistration(), s = await r?.pushManager?.getSubscription(); if (s) await api("push", { sub: s.toJSON() }); } catch {} }
export function segui() {
  const u = S.io?.id || ""; if (u !== prima) { prima = u; if (u) { Colori.di(u); avvisiQui(); } Insieme.entrato(); Legame.entrato(!!u); } if (!u || !S.stato) return;
  const { mio, tutti } = S.stato.colori || {}, qui = Colori.valore.q; if (tutti) Colori.ricevi(tutti, true); if (mio) Colori.ricevi(mio);
  if (S.stato.colori && qui > 1 && qui > Math.max(mio?.q || 0, tutti?.q || 0) && mandati !== qui) { mandati = qui; manda(Colori.valore).catch(() => { mandati = 0; }); }
}
addEventListener("stato", segui); addEventListener("fuori", () => setTimeout(segui));
export const finestraAperta = () => ["colori-dama", "insieme-dama", "legame-dama", "gruppo-dama"].some((k) => document.getElementById(k)?.shadowRoot.querySelector("dialog[open]"));
