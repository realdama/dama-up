// Dama Home · base: stato, rete, sincronizzazione ogni 10 secondi, avvisi
import { ic } from "./icone.js?v=__BUILD__";
export { ic };
export const BUILD = "__BUILD__";
export const $ = (s, r = document) => r.querySelector(s);
export const e = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
export const n = (x, d = 1) => (x == null || Number.isNaN(+x) ? "" : (Math.round(+x * 10 ** d) / 10 ** d).toLocaleString("it-IT"));
export const mem = { leggi(k, d) { try { return JSON.parse(localStorage.getItem("dh_" + k)) ?? d; } catch { return d; } }, scrivi(k, v) { try { localStorage.setItem("dh_" + k, JSON.stringify(v)); } catch {} } };
export const S = { stato: mem.leggi("stato", null), io: null, rete: true, ultimo: 0, chat: [], attese: new Set() };
export const giorno = (t = Date.now()) => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Rome" }).format(t);
export const ora = (t) => new Intl.DateTimeFormat("it-IT", { timeZone: "Europe/Rome", hour: "2-digit", minute: "2-digit" }).format(t);
export const dataB = (d, corta) => { if (!d) return ""; const o = giorno(); if (d === o) return "oggi"; if (d === giorno(Date.now() + 864e5)) return "domani"; if (d === giorno(Date.now() - 864e5)) return "ieri"; const x = new Date(d + "T12:00:00Z"); return x.toLocaleDateString("it-IT", { day: "numeric", month: corta ? "short" : "long", ...(d.slice(0, 4) !== o.slice(0, 4) ? { year: "numeric" } : {}) }); };
export const fa = (t) => { const s = Math.round((Date.now() - t) / 1000); return !t ? "mai" : s < 60 ? "adesso" : s < 3600 ? `${Math.floor(s / 60)} min fa` : s < 86400 ? `${Math.floor(s / 3600)} ${s < 7200 ? "ora" : "ore"} fa` : dataB(giorno(t)); };

export class ErroreRete extends Error {}
export async function api(via, corpo, opz = {}) {
  let r;
  try { r = await fetch("/api/" + via, { method: corpo ? "POST" : "GET", credentials: "same-origin", headers: corpo ? { "Content-Type": "application/json", "X-Dama": "1" } : {}, body: corpo ? JSON.stringify(corpo) : undefined, signal: AbortSignal.timeout(opz.tempo || 30000) }); }
  catch { throw new ErroreRete("Manca la rete. Controlla internet e riprova."); }
  const j = await r.json().catch(() => ({}));
  if (r.ok) return j;
  const x = new Error(j.errore || "C'è stato un errore. Riprova."); x.codice = r.status; x.conferma = j.conferma;
  if (r.status === 401 && S.io && !/entra|iscriviti/.test(via)) { S.io = null; mem.scrivi("stato", null); dispatchEvent(new Event("fuori")); }
  throw x;
}
let tAvviso;
export function avviso(t, tipo = "", ms = 3200) { const d = document.createElement("div"); d.className = tipo; d.innerHTML = `${ic(tipo === "no" ? "triangle-alert" : tipo === "suona" ? "bell-ring" : "check")}<span>${e(t)}</span>`; d.onclick = () => d.remove(); const b = $("#avvisi"); while (b.children.length > 2) b.firstChild.remove(); b.append(d); setTimeout(() => d.remove(), tipo === "no" ? 5200 : ms); return d; }
export const vibra = (m = 8) => { try { navigator.vibrate?.(m); } catch {} };

/* ---- sincronizzazione: ogni 10 secondi, più il canale dal vivo quando c'è ---- */
export const PASSO = 10_000;
let timer, canale, inCorso = false, dicci = false;
export async function sincronizza(forza) {
  if (inCorso) { dicci = true; return; }
  inCorso = true; clearTimeout(timer);
  try {
    const v = !forza && S.stato?.build === BUILD ? S.stato.v : 0, j = await api(`stato?v=${v}&b=${BUILD}`, null, { tempo: 12000 });
    S.rete = true; S.ultimo = Date.now();
    if (!j.uguale) { S.stato = j; S.io = j.io; mem.scrivi("stato", j); dispatchEvent(new Event("stato")); if (j.build !== BUILD) dispatchEvent(new Event("nuova")); }
  } catch (x) { if (x.codice !== 401) S.rete = false; }
  inCorso = false; dispatchEvent(new Event("polso"));
  if (dicci) { dicci = false; return sincronizza(); }
  if (S.io && document.visibilityState === "visible") timer = setTimeout(sincronizza, PASSO);
}
export function apriCanale() {
  if (canale || !S.io || !window.EventSource) return;
  canale = new EventSource("/api/flusso");
  canale.onmessage = (m) => { try { const d = JSON.parse(m.data); if (d.v && d.v !== S.stato?.v) sincronizza(); if (d.campanello) dispatchEvent(new CustomEvent("campanello", { detail: d })); if (d.allarme) dispatchEvent(new CustomEvent("allarme", { detail: d })); } catch {} };
  canale.onerror = () => { if (canale?.readyState === 2) { canale = null; setTimeout(apriCanale, 15000); } };
}
export function chiudiCanale() { canale?.close(); canale = null; clearTimeout(timer); }
document.addEventListener("visibilitychange", () => { if (!S.io) return; if (document.visibilityState === "visible") { sincronizza(); apriCanale(); } else chiudiCanale(); });
addEventListener("online", () => S.io && sincronizza()); addEventListener("offline", () => { S.rete = false; dispatchEvent(new Event("polso")); });

/* ---- dispositivi ---- */
export const disp = (id) => S.stato?.dispositivi.find((d) => d.id === id);
export const visibili = () => (S.stato?.dispositivi || []).filter((d) => !d.nascosto);
export const eTele = (d) => /telecamera|citofono/.test(d.tipo);
export const NOMI_TIPO = { luce: "Luci", presa: "Prese", interruttore: "Interruttori", clima: "Clima", termostato: "Termostati", riscaldamento: "Riscaldamento", tapparella: "Tapparelle", cancello: "Cancelli", telecamera: "Telecamere", citofono: "Citofono", tv: "TV", elettrodomestico: "Elettrodomestici", cucina: "Cucina", ventilatore: "Ventilatori", umidificatore: "Umidificatori", deumidificatore: "Deumidificatori", purificatore: "Aria pulita", robot: "Robot", serratura: "Serrature", sensore: "Sensori", sirena: "Sirene", audio: "Audio", irrigazione: "Irrigazione", animali: "Animali", contatore: "Contatori", altro: "Altro" };
export function frase(d) {
  const s = d.stato, p = [];
  if (!d.online) return "Scollegato";
  if (eTele(d)) return s.privacy ? "In privacy" : s.dorme ? "In attesa" : s.batteria != null ? `Batteria ${s.batteria}%` : "Attiva";
  if (s.fumo) return "Fumo rilevato"; if (s.gas) return "Gas rilevato"; if (s.acqua) return "Perdita d'acqua";
  if (d.tipo === "tapparella") return s.posizione == null ? "Pronta" : s.posizione <= 1 ? "Chiusa" : s.posizione >= 99 ? "Aperta" : `Aperta al ${s.posizione}%`;
  if (s.chiusa != null) return s.chiusa ? "Chiusa a chiave" : "Aperta";
  if (s.aperto != null) return s.aperto ? "Aperto" : "Chiuso";
  if (d.tipo === "sensore") { if (s.temp != null) p.push(`${n(s.temp)}°`); if (s.umidita != null) p.push(`${n(s.umidita, 0)}% umidità`); if (s.movimento != null) p.push(s.movimento ? "Movimento" : "Tranquillo"); return p.join(" · ") || "Attivo"; }
  if (s.lavoro && /run/i.test(s.lavoro)) { const m = s.finisce ? Math.round((s.finisce - Date.now()) / 6e4) : 0; return m > 0 ? `Finisce tra ${m >= 60 ? Math.floor(m / 60) + " h " : ""}${m % 60} min` : "In funzione"; }
  if (s.acceso === false) return d.tipo === "deumidificatore" && s.umidita ? `Spento · ${n(s.umidita, 0)}%` : s.temp != null ? `Spento · ${n(s.temp)}°` : "Spento";
  if (s.tempImpostata != null) return `${n(s.tempImpostata)}°${s.temp != null ? ` · ora ${n(s.temp)}°` : ""}`;
  if (s.acceso && d.tipo === "luce" && s.luminosita != null) return `Accesa al ${s.luminosita}%`;
  if (s.acceso) { p.push(d.tipo === "luce" ? "Accesa" : "Acceso"); if (s.potenza > 0.5) p.push(`${n(s.potenza, 0)} W`); if (s.umidita != null) p.push(`${n(s.umidita, 0)}%`); return p.join(" · "); }
  return "Pronto";
}
/** Manda un comando: la schermata cambia subito, poi il server conferma. */
export async function manda(id, k, v, conferma) {
  const d = disp(id); if (!d) return; const c = d.comandi.find((x) => x.k === k), prima = structuredClone(d.stato);
  if (c && c.t !== "pulsanti" && c.t !== "ptz") { d.stato[k] = v; if (["luminosita", "colore", "bianco"].includes(k)) d.stato.acceso = true; }
  S.attese.add(id); vibra(); dispatchEvent(new Event("stato"));
  try { const r = await api("comando", { id, k, v, conferma }); const x = disp(id); if (x && r.dispositivo) Object.assign(x, { stato: r.dispositivo.stato, online: r.dispositivo.online }); return true; }
  catch (x) { const y = disp(id); if (y) y.stato = prima; if (x.conferma) { if (confirm(x.message)) return manda(id, k, v, true); } else avviso(x.message, "no"); return false; }
  finally { S.attese.delete(id); dispatchEvent(new Event("stato")); }
}
