// Stato dell'app, dialogo con il server e piccole funzioni comuni
import { MESI, tessera } from "./club.js?v=__VERSIONE__";
import { esc } from "./grafica.js?v=__VERSIONE__";
export const VERSIONE = "__VERSIONE__";
export const S = { D: null, rete: true, prima: true, invito: "", copia: false };
export const $ = (s, b = document) => b.querySelector(s);

export async function api(p, corpo) {
  let r;
  try { r = await fetch("/api/" + p, corpo === undefined ? { headers: { Accept: "application/json" } } : corpo instanceof Blob ? { method: "POST", body: corpo } : { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(corpo) }); }
  catch { throw Object.assign(new Error("Non c’è connessione. Riprova quando torna la rete."), { rete: true }); }
  const j = await r.json().catch(() => ({})); if (!r.ok) throw Object.assign(new Error(j.errore || "Qualcosa non ha funzionato. Riprova."), { stato: r.status }); return j;
}
const CASSA = "alfanauti.dati";
export const daCopia = () => { try { return JSON.parse(localStorage.getItem(CASSA) || "null"); } catch { return null; } };
export function inCopia(d) { try { if (d) { const { plancia, garage, messaggi, ...x } = d; localStorage.setItem(CASSA, JSON.stringify({ ...x, messaggi: [], garage: [], copia: 1 })); } else localStorage.removeItem(CASSA); } catch {} }
export const memo = (k, v) => { try { if (v === undefined) return localStorage.getItem("alfanauti." + k); localStorage.setItem("alfanauti." + k, v); } catch {} return null; };

export const eur = (n) => (n == null ? "" : new Intl.NumberFormat("it-IT", { style: "currency", currency: "EUR", minimumFractionDigits: Number.isInteger(n) ? 0 : 2 }).format(n));
export const giorno = (iso, f = { weekday: "long", day: "numeric", month: "long", year: "numeric" }) => new Intl.DateTimeFormat("it-IT", f).format(new Date(iso + "T12:00:00"));
export const ts = (t) => new Intl.DateTimeFormat("it-IT", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).format(t);
export const tsg = (t) => new Intl.DateTimeFormat("it-IT", { day: "numeric", month: "long", year: "numeric" }).format(t);
export const maiu = (s) => s.charAt(0).toUpperCase() + s.slice(1);
export const plur = (n, uno, molti) => `${n} ${n === 1 ? uno : molti}`;

/* tappe */
export const chiaveTappa = (e) => e.data || (e.mese ? `${S.D.annoSociale}-${String(e.mese).padStart(2, "0")}-31` : "9999");
export const tappe = () => [...S.D.eventi].sort((a, b) => (chiaveTappa(a) < chiaveTappa(b) ? -1 : 1));
export const passata = (e) => e.stato === "fatto" || (!!e.data && e.data < S.D.oggi);
export const prossima = () => tappe().find((e) => e.mese && !passata(e) && e.stato !== "annullato" && chiaveTappa(e) >= S.D.oggi);
export const quando = (e) => (e.data ? maiu(giorno(e.data)) + (e.ora ? `, ore ${e.ora}` : "") : e.mese ? `${maiu(MESI[e.mese])} ${S.D.annoSociale}, data da fissare` : "Tutto l’anno");
export const quandoBreve = (e) => (e.data ? maiu(giorno(e.data, { weekday: "short", day: "numeric", month: "long" })) : e.mese ? `${maiu(MESI[e.mese])} ${S.D.annoSociale}` : "Tutto l’anno");

/* chi guarda */
export const io = () => S.D?.io || null;
export const inStaff = () => ["staff", "presidente"].includes(io()?.ruolo);
export const mioTipo = () => S.D?.tessera?.tipo || "friend";
export const sonoSocio = () => !!io() && (inStaff() || mioTipo() !== "friend");
export const quota = (id) => (id === "president" ? null : id === "friend" ? 0 : S.D.conf.quote[id]);
export const prezzoTessera = (id) => (id === "president" ? "Non in vendita" : id === "friend" ? "Gratis" : eur(quota(id)) + " l’anno");
export const sconto = (id = mioTipo()) => S.D.conf.sconti[id] || 0;
export const linkTessera = (c) => `${location.origin}/t/${c}`;
export const linkPaypal = (n) => `https://www.paypal.com/paypalme/${encodeURIComponent(S.D.conf.paypal)}/${n}EUR`;
export const nomeTessera = (id) => tessera(id)?.nome || id;
export const testi = (s) => esc(s).replace(/(https:\/\/[^\s<]+)/g, '<a href="$1" target="_blank" rel="noopener">$1</a>');

export const STATI = { attesa: ["In attesa di approvazione", "blu"], dapagare: ["Da pagare", "ambra"], verifica: ["Pagamento da verificare", "blu"], attiva: ["Attiva", "verde"], rifiutata: ["Non accettata", "rosso"], prenotato: ["Prenotato", "blu"], pagato: ["Pagato", "verde"], consegnato: ["Consegnato", "verde"], annullato: ["Annullato", "rosso"] };
export const eti = (s) => { const [t, c] = STATI[s] || [s, ""]; return `<span class="eti ${c}">${t}</span>`; };
