// Quello che serve a tutte le schermate: stato, richieste al server, date e numeri scritti bene.
export const D = { dati: null, senza: false, storie: null, segn: null, passate: null, spedendo: false };
export const RUOLI = { capo: "Responsabile", socio: "Gestisce le app", ospite: "Guarda e basta" };
export const e = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
export const nf = (n) => (typeof n === "number" ? n.toLocaleString("it-IT", { maximumFractionDigits: n < 10 ? 1 : 0, useGrouping: "always" }) : String(n ?? ""));
export const min = (s) => (/^[A-ZÀ-Ý][a-zà-ÿ’' ]/.test(s) ? s[0].toLowerCase() + s.slice(1) : s);
export const quante = (n, uno, tante) => (n === 1 ? uno : `${nf(n)} ${tante}`);
const g0 = (t) => new Date(t).setHours(0, 0, 0, 0);
export function fa(t) {
  if (!t) return "mai"; const s = Math.max(0, (Date.now() - t) / 1000), h = new Date(t).toLocaleTimeString("it-IT", { hour: "2-digit", minute: "2-digit" }), g = Math.round((g0(Date.now()) - g0(t)) / 864e5);
  if (s < 10) return "adesso"; if (s < 90) return `${Math.round(s / 10) * 10} secondi fa`; if (s < 3600) return `${Math.round(s / 60)} minuti fa`; if (g === 0) return `oggi alle ${h}`; if (g === 1) return `ieri alle ${h}`; return `${new Date(t).toLocaleDateString("it-IT", { day: "numeric", month: "long" })} alle ${h}`;
}
export const giornoLungo = (g) => new Date(g + "T12:00:00").toLocaleDateString("it-IT", { weekday: "long", day: "numeric", month: "long" });
export const vivo = (t) => `<span data-da="${t}">${fa(t)}</span>`;
export const icona = (a, cl = "") => (a.altra ? `<img class="${cl}" src="/gruppo.svg" alt="" style="padding:5px;background:#fff;object-fit:contain">` : `<img class="${cl}" src="/img/app/${a.id}.webp" alt="" decoding="async">`);
export const memo = { get: (k) => { try { return JSON.parse(localStorage.getItem("dg." + k)); } catch { return null; } }, set: (k, v) => { try { v === null ? localStorage.removeItem("dg." + k) : localStorage.setItem("dg." + k, JSON.stringify(v)); } catch {} } };
/** il codice di questo telefono: serve a riconoscerlo quando si sbaglia il PIN */
export function telefono() { let t = window.Insieme?.telefono; t = typeof t === "function" ? t() : t; if (!t) { t = memo.get("tel"); if (!t) memo.set("tel", (t = crypto.randomUUID().replaceAll("-", ""))); } return t; }
export async function api(metodo, via, corpo) {
  let r; try { r = await fetch(via, { method: metodo, credentials: "same-origin", headers: metodo === "GET" ? {} : { "Content-Type": "application/json" }, body: metodo === "GET" ? undefined : JSON.stringify(corpo ?? {}), signal: AbortSignal.timeout(metodo === "GET" ? 20000 : 90000) }); } catch { throw Object.assign(Error("Sei senza connessione: riprova tra poco."), { rete: true }); }
  const j = await r.json().catch(() => ({})); if (!r.ok) throw Object.assign(Error(j.errore || "Non ha funzionato: riprova."), { stato: r.status }); return j;
}
