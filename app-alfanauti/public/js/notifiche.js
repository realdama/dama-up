// Notifiche sul telefono: si attivano dal profilo, una volta per ogni telefono o browser.
// Arrivano per: nuova tappa o data fissata, avviso in bacheca, messaggi, tessera approvata o attiva.
import { S, api, io } from "./base.js?v=__VERSIONE__";
const ok = () => "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
const iOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const sulDesktop = () => matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
const byte = (s) => { const b = atob(s.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - (s.length % 4)) % 4)); return Uint8Array.from(b, (c) => c.charCodeAt(0)); };
const uguali = (a, b) => !!a && !!b && a.byteLength === b.byteLength && new Uint8Array(a).every((x, i) => x === b[i]);
const quella = async () => (await navigator.serviceWorker.getRegistration())?.pushManager.getSubscription(); // non «ready»: dove il service worker non parte, «Esci» resterebbe ad aspettare

async function attiva() {
  const p = await Notification.requestPermission(); if (p !== "granted") return false;
  const r = await navigator.serviceWorker.ready, k = byte(S.D.conf.push); let s = await r.pushManager.getSubscription();
  if (s && !uguali(s.options?.applicationServerKey, k)) { await s.unsubscribe(); s = null; }
  s ||= await r.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: k });
  await api("notifiche/iscrivi", { sub: s.toJSON() }); return true;
}
async function togliQui() { if (!ok()) return; const s = await quella().catch(() => null); if (!s) return; await api("notifiche/togli", { endpoint: s.endpoint }).catch(() => {}); await s.unsubscribe().catch(() => {}); }
window.AlfaNotifiche = { togliQui };

async function disegna(box) {
  box.dataset.pronto = "1";
  if (!S.D?.conf?.push || !io()) { box.hidden = true; return; }
  let h;
  if (!ok()) h = iOS && !sulDesktop() ? `<p class="picc">Su iPhone le notifiche arrivano solo all’app messa sulla schermata Home: tocca Condividi, poi «Aggiungi alla schermata Home», apri l’app da lì e torna qui.</p><a class="b due stretto" href="#/installa" style="justify-self:start">Come si fa</a>` : `<p class="picc tenue">Questo browser non riceve notifiche. Prova con Chrome, Safari o Firefox aggiornati.</p>`;
  else if (Notification.permission === "denied") h = `<p class="picc">Le notifiche sono bloccate per questa app. Riattivale dalle impostazioni del telefono (Notifiche, Alfanauti o il browser) e torna qui.</p>`;
  else {
    const s = Notification.permission === "granted" ? await quella().catch(() => null) : null;
    h = s ? `<p class="picc"><b>Attive su questo telefono.</b></p><div class="fila"><button class="b stretto" type="button" data-push="prova">Manda una prova</button><button class="b due stretto" type="button" data-push="togli">Disattiva</button></div>`
      : `<div class="fila"><button class="b stretto" type="button" data-push="attiva">Attiva le notifiche</button></div>`;
  }
  box.innerHTML = `<h2>Notifiche sul telefono</h2><p class="tenue picc">Ti avvisiamo quando esce una tappa o cambia la data, quando c’è un avviso in bacheca, quando il Presidente ti scrive e quando la tessera è attiva.</p>${h}<p class="errore" role="alert"></p><p class="picc pushok" role="status"></p>`;
}
const tutti = () => document.querySelectorAll("[data-notifiche]:not([data-pronto])").forEach(disegna);
new MutationObserver(tutti).observe(document.body, { childList: true, subtree: true }); tutti();

document.addEventListener("click", async (ev) => {
  const b = ev.target.closest?.("[data-push]"); if (!b) return; const box = b.closest("[data-notifiche]"), err = box.querySelector(".errore"), fatto = box.querySelector(".pushok");
  err.textContent = fatto.textContent = ""; b.disabled = true;
  try {
    if (b.dataset.push === "attiva") { if (!(await attiva())) err.textContent = "Non hai dato il permesso. Se il telefono non lo chiede più, attivale dalle impostazioni."; }
    else if (b.dataset.push === "togli") await togliQui();
    else { const s = await quella(); if (s) await api("notifiche/iscrivi", { sub: s.toJSON() }); await api("notifiche/prova", {}); fatto.textContent = "Inviata: guarda le notifiche del telefono."; b.disabled = false; return; }
    await disegna(box);
  } catch (e) { err.textContent = e instanceof DOMException || !e.message ? "Il telefono non è riuscito a registrare le notifiche. Controlla i permessi e riprova tra poco." : e.message; b.disabled = false; }
});

// all'apertura: se le notifiche sono attive, il server sa a chi mandarle (anche dopo un cambio di chiave o di persona)
let allineato = "";
async function allinea() {
  const u = io(); if (!ok() || !u || !S.D?.conf?.push || Notification.permission !== "granted" || allineato === u.id) return; allineato = u.id;
  try { const s = await quella(); if (!s) return; if (!uguali(s.options?.applicationServerKey, byte(S.D.conf.push))) { await s.unsubscribe(); await attiva(); } else await api("notifiche/iscrivi", { sub: s.toJSON() }); } catch {}
}
setInterval(allinea, 5000); setTimeout(allinea, 1500);

// un tocco sulla notifica con l'app già aperta: il service worker dice dove andare
navigator.serviceWorker?.addEventListener("message", (e) => { const u = e.data?.vai; if (typeof u === "string" && u.startsWith("/")) { const h = new URL(u, location.origin).hash; if (h) location.hash = h; } });
