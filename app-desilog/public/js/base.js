/* DamaLog · la base dell'app: strumenti, dati sul telefono (IndexedDB) sincronizzati con il cloud, foto, firme, posizione. */
export const HOST = "damalog.up.railway.app";
export const SHIELD = "https://dama-shield.up.railway.app";
export const VECCHIO = "desilog.up.railway.app"; // l’indirizzo di prima: continua a funzionare
export const VERSIONE = "1.4.0";
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const e = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
export const st = { io: null, profili: [], attiva: false, push: "", inRete: navigator.onLine };
export const capo = () => st.io?.ruolo === "capo";

/* ---------------- tempo, numeri, soldi ---------------- */
const d2 = (n) => String(n).padStart(2, "0");
export const gData = (t = Date.now()) => { const d = new Date(t); return `${d.getFullYear()}-${d2(d.getMonth() + 1)}-${d2(d.getDate())}`; };
export const oggiG = () => gData();
export const spostaG = (g, n) => { const d = new Date(g + "T12:00"); d.setDate(d.getDate() + n); return gData(d.getTime()); };
export const oraHM = (t) => { const d = new Date(t); return `${d2(d.getHours())}:${d2(d.getMinutes())}`; };
export const dataBella = (g) => (g === oggiG() ? "Oggi" : g === spostaG(oggiG(), 1) ? "Domani" : g === spostaG(oggiG(), -1) ? "Ieri" : new Date(g + "T12:00").toLocaleDateString("it-IT", { weekday: "long", day: "numeric", month: "long" }));
export const dataCorta = (g) => new Date(g + "T12:00").toLocaleDateString("it-IT", { weekday: "short", day: "numeric", month: "short" });
export const dataLunga = (t) => new Date(t).toLocaleDateString("it-IT", { weekday: "long", day: "numeric", month: "long" });
export const orologio = (ms) => { const s = Math.max(0, Math.floor(ms / 1000)); return `${d2(Math.floor(s / 3600))}:${d2(Math.floor(s / 60) % 60)}:${d2(s % 60)}`; };
export const dtLocale = (t) => `${gData(t)}T${oraHM(t)}`;
export const daDtLocale = (s) => { const t = Date.parse(s); return Number.isFinite(t) ? t : 0; };
export const quando = (t) => { const m = Math.round((Date.now() - t) / 6e4); return m < 2 ? "adesso" : m < 60 ? `${m} minuti fa` : gData(t) === oggiG() ? `oggi alle ${oraHM(t)}` : `${dataCorta(gData(t))} alle ${oraHM(t)}`; };
export const euro = (c) => (Number(c || 0) / 100).toLocaleString("it-IT", { style: "currency", currency: "EUR" });
export function leggiEuro(s) { let t = String(s || "").replace(/[€\s]/g, ""); if (!t) return 0; if (t.includes(",")) t = t.replace(/\./g, "").replace(",", "."); else if ((t.match(/\./g) || []).length > 1) t = t.replace(/\./g, ""); const n = Math.round(parseFloat(t) * 100); return Number.isFinite(n) && n > 0 ? n : 0; }
export const centIn = (c) => (c ? (c / 100).toFixed(2).replace(".", ",") : "");
export const numIn = (n) => (n || n === 0 ? String(n).replace(".", ",") : "");
export const leggiNum = (s) => { const t = String(s ?? "").trim().replace(/\s/g, "").replace(",", "."); if (!t) return null; const n = Number(t); return Number.isFinite(n) ? n : null; };
export const kmF = (n) => `${Math.round(n || 0).toLocaleString("it-IT")} km`;
export const nuovoId = (p) => p + "-" + Array.from(crypto.getRandomValues(new Uint8Array(8)), (b) => b.toString(16).padStart(2, "0")).join("");
export const rnd = (n) => Array.from(crypto.getRandomValues(new Uint8Array(n)), (b) => "abcdefghijklmnopqrstuvwxyz0123456789"[b % 36]).join("");

/* ---------------- icone ---------------- */
const P = {
  cuffie: '<path d="M4 13a8 8 0 0 1 16 0"/><rect x="3" y="13" width="4" height="6" rx="1.500"/><rect x="17" y="13" width="4" height="6" rx="1.500"/><path d="M19 19v.5a2 2 0 0 1-2 2h-4"/>',
  sirena: '<path d="M7 18v-6a5 5 0 1 1 10 0v6"/><path d="M5 21a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-1a2 2 0 0 0-2-2H7a2 2 0 0 0-2 2z"/><path d="M21 12h1M18.5 4.5 18 5M2 12h1M12 2v1M4.93 4.93l.7.7M12 12v6"/>',
  musica: '<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>',
  posta: '<path d="M4 5h16a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z"/><path d="m3.5 6.5 8.5 6.5 8.5-6.5"/>',
  messaggio: '<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20.5l1.4-4.9A8 8 0 1 1 21 12z"/><path d="M8.5 11h7M8.5 14.5h4"/>',
  mondo: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.8 2.6 4 5.6 4 9s-1.2 6.4-4 9c-2.8-2.6-4-5.6-4-9s1.2-6.4 4-9z"/>',
  fiocco: '<path d="M12 2v20M3.3 7l17.4 10M20.7 7 3.3 17"/><path d="m9.5 3.5 2.5 2 2.5-2M9.5 20.5l2.5-2 2.5 2M4 10.2l3-.5-1-2.9M20 13.8l-3 .5 1 2.9M4 13.8l3 .5-1 2.9M20 10.2l-3-.5 1-2.9"/>',
  documento: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/><path d="M9 13h6M9 17h4"/>',
  nuvola: '<path d="M7 18a4 4 0 1 1 .6-7.95A6 6 0 0 1 19 12a3 3 0 0 1-1 5.83V18z"/>',
  catena: '<path d="M10 13a5 5 0 0 0 7.07 0l3-3a5 5 0 0 0-7.07-7.07l-1.5 1.5"/><path d="M14 11a5 5 0 0 0-7.07 0l-3 3a5 5 0 0 0 7.07 7.07l1.5-1.5"/>',
  condividi: '<path d="M4 12v7a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7"/><path d="M16 6l-4-4-4 4M12 2v13"/>',
  cerca: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/>',
  orologio: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', rotta: '<circle cx="6" cy="18" r="2.2"/><circle cx="18" cy="6" r="2.2"/><path d="M8.2 18H15a3 3 0 0 0 0-6H9a3 3 0 0 1 0-6h6.8"/>',
  clienti: '<path d="M3 21h18M5 21V9l7-5 7 5v12"/><path d="M9.5 21v-5h5v5M9 11.5h.01M15 11.5h.01"/>', camion: '<path d="M2 5.5h11.5V16H2zM13.5 9H18l3.5 4v3h-8"/><circle cx="6.5" cy="17.5" r="2"/><circle cx="17" cy="17.5" r="2"/>',
  altro: '<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>', calendario: '<rect x="3" y="5" width="18" height="16" rx="2.5"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  sole: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  pompa: '<path d="M4 21V5a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v16M3 21h12M6.5 8h5"/><path d="M14 10h2a2 2 0 0 1 2 2v4a1.5 1.5 0 0 0 3 0V8l-3-3"/>', scontrino: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6M9 16h4"/>',
  termometro: '<path d="M14 14.8V5a2 2 0 0 0-4 0v9.8a4 4 0 1 0 4 0z"/><path d="M12 9v7"/>', avviso: '<path d="M12 3 2 20h20z"/><path d="M12 10v4M12 17h.01"/>',
  megafono: '<path d="M3 11v2a1 1 0 0 0 1 1h3l6 4V6L7 10H4a1 1 0 0 0-1 1z"/><path d="M17 8.5a5 5 0 0 1 0 7M19.5 6a8.5 8.5 0 0 1 0 12"/>', grafico: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  squadra: '<circle cx="8" cy="8" r="3.2"/><circle cx="17" cy="9" r="2.6"/><path d="M2.5 20c.5-4 2.8-6 5.5-6s5 2 5.5 6M14 20c.3-3 1.6-4.6 3.5-4.6S21 17 21.5 20"/>',
  scarica: '<path d="M12 3v12m-5-5 5 5 5-5M4 20h16"/>', scudo: '<path d="M12 3 5 5.5V11c0 5 3 8.3 7 10 4-1.7 7-5 7-10V5.5z"/><path d="m9 11.7 2.2 2.3L15.3 9.5"/>',
  campana: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.9 1.9 0 0 0 3.4 0"/>', persona: '<circle cx="12" cy="8" r="4"/><path d="M4.5 21c.6-4.5 3.5-7 7.5-7s6.9 2.5 7.5 7"/>',
  colori: '<path d="M12 3a9 9 0 1 0 0 18c1.5 0 2-1 1.5-2.2-.6-1.5.4-2.8 2-2.8H18a3 3 0 0 0 3-3c0-5.5-4-10-9-10z"/><circle cx="7.5" cy="12" r="1"/><circle cx="10" cy="7.7" r="1"/><circle cx="15" cy="7.7" r="1"/>',
  telefono: '<rect x="6" y="2.5" width="12" height="19" rx="2.5"/><path d="M10.5 18.5h3"/>', privacy: '<rect x="5" y="10" width="14" height="10" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
  esci: '<path d="M14 4H6a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h8M10 12h11m-4-4 4 4-4 4"/>', piu: '<path d="M12 5v14M5 12h14"/>', su: '<path d="m6 15 6-6 6 6"/>', giu: '<path d="m6 9 6 6 6-6"/>',
  sx: '<path d="m15 6-6 6 6 6"/>', dx: '<path d="m9 6 6 6-6 6"/>', naviga: '<path d="m3 11 18-8-8 18-2-8z"/>',
  chiama: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/>', spunta: '<path d="m5 12.5 4.5 4.5L19.5 7"/>', x: '<path d="M6 6l12 12M18 6 6 18"/>',
  matita: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13.5 6.5 4 4"/>', cestino: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
  foto: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>', penna: '<path d="M3 21c3-1 5-3 7-6M14 4l6 6-8 8-4 1 1-4z"/>',
  pin: '<path d="M12 21s7-6.2 7-12a7 7 0 0 0-14 0c0 5.8 7 12 7 12z"/><circle cx="12" cy="9" r="2.5"/>', stampa: '<path d="M7 9V3h10v6M7 17H4v-7h16v7h-3"/><path d="M7 14h10v7H7z"/>',
  copia: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V4H4v12h4"/>', volante: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2.5"/><path d="M3.5 10.5 9.6 11M14.4 11l6.1-.5M12 14.5V21"/>',
  chiave: '<path d="M14.7 6.3a4 4 0 0 0-5.4 5.2L3 17.8V21h3.2l6.3-6.3a4 4 0 0 0 5.2-5.4l-2.6 2.6-2.4-.6-.6-2.4z"/>', tazza: '<path d="M4 9h12v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z"/><path d="M16 10h2a2.5 2.5 0 0 1 0 5h-2M8 3v3M12 3v3"/>',
  attesa: '<path d="M6 3h12M6 21h12M7 3c0 5 10 5 10 9s-10 4-10 9M17 3c0 5-10 5-10 9s10 4 10 9"/>', mappa: '<path d="M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3z"/><path d="M9 3v15M15 6v15"/>',
  play: '<path d="M7 4v16l13-8z"/>', stop: '<rect x="6" y="6" width="12" height="12" rx="2"/>', euro: '<path d="M17 6a7 7 0 1 0 0 12M4 10h9M4 14h9"/>',
  pacco: '<path d="M3 7l9-4 9 4v10l-9 4-9-4z"/><path d="M3 7l9 4 9-4M12 11v10"/>', casa: '<path d="M3 11 12 4l9 7"/><path d="M5 10v10h14V10"/>',
  lista: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>', occhio: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  ingranaggio: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9 7 7M17 17l2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1"/>', lavoro: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V4h6v3M3 12h18"/>',
};
export const ic = (n, s = 24, w = 2.2) => `<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[n] || P.altro}</svg>`;

/* ---------------- server ---------------- */
export async function api(metodo, via, corpo) {
  let r; try { r = await fetch(via, { method: metodo, credentials: "same-origin", headers: { "X-Dama": "1", ...(corpo !== undefined ? { "Content-Type": "application/json" } : {}) }, body: corpo !== undefined ? JSON.stringify(corpo) : undefined }); }
  catch { const x = new Error("Sei senza connessione: i dati restano sul telefono e partono appena torna la rete."); x.rete = true; throw x; }
  const o = await r.json().catch(() => ({})); if (!r.ok) { const x = new Error(o.errore || "Qualcosa non è andato: riprova."); x.stato = r.status; throw x; } return o;
}
export function brindisi(t, tipo = "") { $(".brindisi")?.remove(); const d = document.createElement("div"); d.className = "brindisi " + tipo; d.setAttribute("role", "status"); d.textContent = t; document.body.append(d); setTimeout(() => d.remove(), 3600); }
export const vai = (h) => { if (location.hash !== h) location.hash = h; else dispatchEvent(new HashChangeEvent("hashchange")); };

/* ---------------- dati sul telefono (IndexedDB) ---------------- */
export const S = { docs: new Map(), seq: 0, coda: [] };
let IDB = null;
const idbApri = (nome) => new Promise((ok) => { try { const r = indexedDB.open(nome, 1); r.onupgradeneeded = () => { for (const s of ["doc", "meta", "file"]) if (!r.result.objectStoreNames.contains(s)) r.result.createObjectStore(s); }; r.onsuccess = () => ok(r.result); r.onerror = () => ok(null); r.onblocked = () => ok(null); } catch { ok(null); } });
const idb = (store, modo, fn) => new Promise((ok) => { if (!IDB) return ok(null); try { const t = IDB.transaction(store, modo), r = fn(t.objectStore(store)); t.oncomplete = () => ok(r && "result" in r ? r.result : null); t.onerror = t.onabort = () => ok(null); } catch { ok(null); } });
const salvaMeta = () => idb("meta", "readwrite", (s) => s.put({ seq: S.seq, coda: S.coda, ruolo: st.io?.ruolo || "" }, "stato"));
const salvaDocs = (l) => idb("doc", "readwrite", (s) => { for (const d of l) s.put(d, d.id); });
const togliDocs = (ids) => idb("doc", "readwrite", (s) => { for (const id of ids) s.delete(id); });
const ascolta = new Set();
export const suCambio = (f) => ascolta.add(f);
const cambiato = () => { for (const f of ascolta) try { f(); } catch (er) { console.error(er); } };
export async function apriDati() {
  IDB?.close?.(); IDB = await idbApri("desilog-" + st.io.id); S.docs.clear(); S.seq = 0; S.coda = [];
  for (const d of (await idb("doc", "readonly", (s) => s.getAll())) || []) if (d?.id) S.docs.set(d.id, d);
  const m = await idb("meta", "readonly", (s) => s.get("stato"));
  if (m) { S.seq = m.seq || 0; S.coda = m.coda || []; if (m.ruolo && m.ruolo !== st.io.ruolo) { S.docs.clear(); S.seq = 0; await idb("doc", "readwrite", (s) => s.clear()); } }
}
export async function chiudiDati(cancella) { const nome = "desilog-" + (st.io?.id || ""); IDB?.close?.(); IDB = null; S.docs.clear(); S.seq = 0; S.coda = []; if (cancella) try { indexedDB.deleteDatabase(nome); } catch {} }
export const lista = (tipo) => { const out = []; for (const d of S.docs.values()) if (d.tipo === tipo && !d.via && d.dati) out.push(d); return out; };
export const doc = (id) => { const d = id && S.docs.get(id); return d && !d.via && d.dati ? d : null; };
export function metti(tipo, dati, id) {
  const prima = id && S.docs.get(id);
  const d = { id: id || nuovoId(tipo.slice(0, 3)), tipo, autore: prima?.autore || st.io.id, per: prima?.per || "", dati, agg: Math.max(Date.now(), (prima?.agg || 0) + 1), via: false, seq: prima?.seq || 0 };
  S.docs.set(d.id, d); S.coda = S.coda.filter((x) => x.id !== d.id); S.coda.push(d); salvaDocs([d]); salvaMeta(); cambiato(); sinc(); return d;
}
export function togli(id) {
  const p = S.docs.get(id); if (!p) return;
  const d = { ...p, via: true, dati: null, agg: Math.max(Date.now(), p.agg + 1) }; S.docs.set(id, d); S.coda = S.coda.filter((x) => x.id !== id);
  if (p.seq) S.coda.push(d); else { S.docs.delete(id); togliDocs([id]); } salvaDocs(p.seq ? [d] : []); salvaMeta(); cambiato(); sinc();
}
let inCorso = null, ancora = false, fuori = null;
export const quandoFuori = (f) => { fuori = f; };
let nuoviNomi = false, profiliPresi = 0;
const sconosciuto = (uid) => !!uid && uid !== st.io?.id && !st.profili.some((p) => p.id === uid);
/** riprende l'elenco della squadra dal server (al massimo ogni 30 secondi, se non serve per forza) */
export async function aggiornaProfili(forza = false) {
  if (!st.io || (!forza && Date.now() - profiliPresi < 30_000)) return false;
  profiliPresi = Date.now();
  try { st.profili = (await api("GET", "/api/profili")).profili; try { localStorage.setItem("desilog.profili", JSON.stringify(st.profili)); } catch {} return true; } catch { return false; }
}
export function sinc() {
  if (!st.io) return Promise.resolve(); if (inCorso) { ancora = true; return inCorso; }
  inCorso = (async () => {
    let c = false;
    try {
      while (S.coda.length) {
        const pezzo = S.coda.slice(0, 150), r = await api("POST", "/api/sync", { docs: pezzo });
        S.coda = S.coda.filter((x) => !pezzo.some((y) => y.id === x.id && y.agg === x.agg));
        for (const { id, errore } of r.rifiutati || []) { const d = S.docs.get(id); if (d && !d.seq) { S.docs.delete(id); togliDocs([id]); } else if (d) S.seq = Math.min(S.seq, d.seq - 1); brindisi(errore, "male"); c = true; }
        await salvaMeta();
      }
      for (let giri = 0; giri < 40; giri++) {
        const r = await api("GET", "/api/sync?da=" + S.seq), nuovi = [], via = [];
        for (const d of r.docs) { const qui = S.docs.get(d.id); if (qui && S.coda.some((x) => x.id === d.id) && qui.agg > d.agg) continue; if (d.via) { S.docs.delete(d.id); via.push(d.id); } else { S.docs.set(d.id, d); nuovi.push(d); if (sconosciuto(d.autore) || sconosciuto(d.per)) nuoviNomi = true; } c = true; }
        for (const id of r.tolti || []) { S.docs.delete(id); via.push(id); c = true; }
        if (nuovi.length) await salvaDocs(nuovi); if (via.length) await togliDocs(via);
        S.seq = Math.max(S.seq, r.seq); await salvaMeta(); if (r.fine) break;
      }
      if (!st.inRete) { st.inRete = true; c = true; }
      // qualcuno entrato da poco nella squadra: si prendono i nomi nuovi (servono a messaggi, buste paga e piano)
      if (nuoviNomi) { nuoviNomi = false; if (await aggiornaProfili(true)) c = true; }
      caricaFile();
    } catch (er) { if (er.stato === 401) { fuori?.(); } else if (er.rete && st.inRete) { st.inRete = false; c = true; } }
    finally { inCorso = null; if (c) cambiato(); if (ancora) { ancora = false; sinc(); } }
  })();
  return inCorso;
}
export const daInviare = () => S.coda.length;

/* ---------------- foto e firme ---------------- */
const LOCALI = new Map();
export async function salvaBlob(blob, tipo) { const id = rnd(26); LOCALI.set(id, URL.createObjectURL(blob)); await idb("file", "readwrite", (s) => s.put({ blob, tipo }, id)); caricaFile(); return id; }
let caricando = false;
export async function caricaFile() {
  if (caricando || !st.io || !IDB) return; caricando = true;
  try {
    for (const k of (await idb("file", "readonly", (s) => s.getAllKeys())) || []) {
      const f = await idb("file", "readonly", (s) => s.get(k)); if (!f) continue;
      let r; try { r = await fetch("/api/allegati/" + k, { method: "POST", credentials: "same-origin", headers: { "X-Dama": "1", "Content-Type": f.tipo }, body: f.blob }); } catch { break; }
      if (r.ok || (r.status >= 400 && r.status < 500 && ![401, 408, 429].includes(r.status))) await idb("file", "readwrite", (s) => s.delete(k)); else break;
    }
  } finally { caricando = false; }
}
export const imgA = (id, cls = "allegato") => `<img class="${cls}" data-allegato="${e(id)}" src="${e(LOCALI.get(id) || "/allegati/" + id)}" alt="" loading="lazy">`;
document.addEventListener("error", async (x) => { const t = x.target; if (!(t instanceof HTMLImageElement) || !t.dataset.allegato || t.dataset.provato) return; t.dataset.provato = "1"; const f = await idb("file", "readonly", (s) => s.get(t.dataset.allegato)); if (f) { const u = URL.createObjectURL(f.blob); LOCALI.set(t.dataset.allegato, u); t.src = u; } }, true);
/** apre la fotocamera o la galleria e salva la foto ridotta; va chiamata subito dentro un tocco */
export function scegliFoto() {
  return new Promise((ok) => {
    const i = document.createElement("input"); i.type = "file"; i.accept = "image/*"; i.hidden = true; document.body.append(i);
    i.addEventListener("change", async () => { const f = i.files?.[0]; i.remove(); if (!f) return ok(null); try { ok(await comprimi(f)); } catch { brindisi("Questa foto non si riesce a leggere", "male"); ok(null); } });
    i.click();
  });
}
async function comprimi(f) {
  const u = URL.createObjectURL(f), img = new Image(); img.src = u; await img.decode();
  const k = Math.min(1, 1400 / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement("canvas"); c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
  c.getContext("2d").drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(u);
  const b = await new Promise((ok) => c.toBlob(ok, "image/jpeg", 0.72)); if (!b) throw new Error("foto"); return salvaBlob(b, "image/jpeg");
}
/** la firma col dito su un riquadro */
export function firma(canvas) {
  const dpr = Math.min(2, devicePixelRatio || 1), x = canvas.getContext("2d"); let W = 0, H = 0;
  const misura = () => { W = canvas.clientWidth; H = canvas.clientHeight; canvas.width = W * dpr; canvas.height = H * dpr; x.setTransform(dpr, 0, 0, dpr, 0, 0); x.lineWidth = 2.6; x.lineCap = "round"; x.lineJoin = "round"; x.strokeStyle = "#0a0c0a"; };
  misura();
  let giu = false, vuota = true, ult = [0, 0]; const p = (ev) => { const b = canvas.getBoundingClientRect(); return [ev.clientX - b.left, ev.clientY - b.top]; };
  canvas.addEventListener("pointerdown", (ev) => { giu = true; vuota = false; ult = p(ev); canvas.setPointerCapture?.(ev.pointerId); x.beginPath(); x.moveTo(ult[0], ult[1]); x.lineTo(ult[0] + 0.1, ult[1] + 0.1); x.stroke(); });
  canvas.addEventListener("pointermove", (ev) => { if (!giu) return; const q = p(ev); x.beginPath(); x.moveTo(ult[0], ult[1]); x.lineTo(q[0], q[1]); x.stroke(); ult = q; });
  for (const n of ["pointerup", "pointercancel", "pointerleave"]) canvas.addEventListener(n, () => { giu = false; });
  return { vuota: () => vuota, pulisci: () => { x.clearRect(0, 0, W, H); vuota = true; }, ridimensiona: () => { if (canvas.clientWidth !== W || canvas.clientHeight !== H) { misura(); vuota = true; } }, blob: () => new Promise((ok) => canvas.toBlob(ok, "image/png")) };
}

/* ---------------- posizione (solo se l'hai attivata tu) ---------------- */
export const posAttiva = () => { try { return localStorage.getItem("desilog.pos") === "1"; } catch { return false; } };
export const mettiPos = (si) => { try { localStorage.setItem("desilog.pos", si ? "1" : "0"); } catch {} };
export function dovesono(forza) {
  if (!forza && !posAttiva()) return Promise.resolve(null);
  return new Promise((ok) => { if (!navigator.geolocation) return ok(null); navigator.geolocation.getCurrentPosition((p) => ok({ lat: p.coords.latitude, lon: p.coords.longitude }), () => ok(null), { enableHighAccuracy: true, timeout: 9000, maximumAge: 60000 }); });
}
export const mappaPos = (p) => (p ? `https://www.google.com/maps/search/?api=1&query=${p.lat},${p.lon}` : "");

/* ---------------- nomi, indirizzi, mappe ---------------- */
export const nomeDi = (uid) => st.profili.find((p) => p.id === uid)?.nome || (uid && uid === st.io?.id ? st.io.nome : "—");
export const datiDi = (id) => doc(id)?.dati || null;
export const mezzoNome = (id) => { const m = datiDi(id); return m ? `${m.nome}${m.targa ? " · " + m.targa : ""}` : ""; };
export const indirizzoDi = (c) => (c ? [c.indirizzo, [c.cap, c.citta].filter(Boolean).join(" "), c.provincia].filter(Boolean).join(", ") : "");
export const IOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
export function navigaUrl(c) { const q = c?.pos ? `${c.pos.lat},${c.pos.lon}` : indirizzoDi(c); if (!q) return ""; return IOS ? `https://maps.apple.com/?daddr=${encodeURIComponent(q)}&dirflg=d` : `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(q)}&travelmode=driving`; }
export function percorsoUrl(clienti) { const l = clienti.map((c) => (c?.pos ? `${c.pos.lat},${c.pos.lon}` : indirizzoDi(c))).filter(Boolean); if (!l.length) return ""; const fine = l.pop(); return `https://www.google.com/maps/dir/?api=1&travelmode=driving&destination=${encodeURIComponent(fine)}${l.length ? "&waypoints=" + encodeURIComponent(l.slice(0, 9).join("|")) : ""}`; }
export const telUrl = (t) => (t ? "tel:" + String(t).replace(/[^\d+]/g, "") : "");
export function kmAttuali(mezzo) {
  const m = datiDi(mezzo); let k = m?.km || 0;
  for (const t of lista("turno")) if (t.dati.mezzo === mezzo) k = Math.max(k, t.dati.kmInizio || 0, t.dati.kmFine || 0);
  for (const t of lista("rifornimento")) if (t.dati.mezzo === mezzo) k = Math.max(k, t.dati.km || 0);
  for (const t of lista("controllo")) if (t.dati.mezzo === mezzo) k = Math.max(k, t.dati.km || 0);
  return k;
}

/* ---------------- fogli (finestre dal basso) e campi ---------------- */
export function apriFoglio(titolo, html) {
  let d = $("#foglio");
  if (!d) { d = document.createElement("dialog"); d.id = "foglio"; d.className = "fin foglio"; d.innerHTML = `<header><span id="foglio-t"></span><button type="button" class="chiudi" data-chiudi aria-label="Chiudi">${ic("x", 22)}</button></header><div class="dentro"></div>`; document.body.append(d); d.addEventListener("click", (x) => { if (x.target === d || x.target.closest("[data-chiudi]")) d.close(); }); }
  $("#foglio-t").textContent = titolo; $(".dentro", d).innerHTML = html; if (!d.open) d.showModal(); $(".dentro", d).scrollTop = 0; d.scrollTop = 0; return d;
}
export const chiudiFoglio = () => $("#foglio")?.close();
export const dentroFoglio = () => $("#foglio .dentro");
export const campo = (et, dentro, piccolo = "", cls = "") => `<label class="campo ${cls}">${et}${piccolo ? `<small>${piccolo}</small>` : ""}${dentro}</label>`;
export const sel = (nome, opz, val, extra = "") => `<select class="in" name="${nome}" ${extra}>${opz.map(([v, t]) => `<option value="${e(v)}"${String(v) === String(val ?? "") ? " selected" : ""}>${e(t)}</option>`).join("")}</select>`;
export const inp = (nome, val, attr = "") => `<input class="in" name="${nome}" value="${e(val ?? "")}" ${attr}>`;
export const area = (nome, val, attr = "") => `<textarea class="in" name="${nome}" ${attr}>${e(val ?? "")}</textarea>`;
export const opz = (o) => Object.entries(o);
export const due = (...x) => `<div class="due-c">${x.join("")}</div>`;
export const azioni = (salva = "Salva", elimina = false) => `<div class="riga azioni"><button class="b primo grande" style="flex:1" type="submit">${salva}</button>${elimina ? `<button class="b rosso" type="button" data-elimina aria-label="Elimina">${ic("cestino", 22)}</button>` : ""}</div>`;
export const mezziOpz = (vuoto = "Nessun mezzo") => [["", vuoto], ...lista("mezzo").filter((m) => m.dati.attivo !== false).sort((a, b) => a.dati.nome.localeCompare(b.dati.nome)).map((m) => [m.id, mezzoNomeDi(m.dati)])];
const mezzoNomeDi = (m) => `${m.nome}${m.targa ? " · " + m.targa : ""}`;
export const persone = () => st.profili.slice().sort((a, b) => a.nome.localeCompare(b.nome));
export const valori = (f) => Object.fromEntries(new FormData(f));
/** fotografie in un modulo: miniature e pulsante per aggiungerne */
export function campoFoto(ids, max = 4, et = "Foto") {
  return `<div class="campo">${et}<div class="foto-griglia" data-foto='${e(JSON.stringify(ids || []))}' data-max="${max}">${(ids || []).map((id) => `<span class="mini-foto">${imgA(id)}<button type="button" data-togli-foto="${e(id)}" aria-label="Togli la foto">${ic("x", 16, 3)}</button></span>`).join("")}${(ids || []).length < max ? `<button type="button" class="aggiungi-foto" data-aggiungi-foto>${ic("foto", 26)}<span>Aggiungi</span></button>` : ""}</div></div>`;
}
export const fotoDa = (f) => { try { return JSON.parse(f.querySelector("[data-foto]")?.dataset.foto || "[]"); } catch { return []; } };
document.addEventListener("click", async (x) => {
  const a = x.target.closest("[data-aggiungi-foto]"), t = x.target.closest("[data-togli-foto]");
  if (!a && !t) return; const g = (a || t).closest("[data-foto]"); let ids = JSON.parse(g.dataset.foto || "[]"); const max = +g.dataset.max || 4;
  if (t) ids = ids.filter((i) => i !== t.dataset.togliFoto); else { const id = await scegliFoto(); if (!id) return; ids = [...ids, id].slice(0, max); }
  const nuovo = document.createElement("div"); nuovo.innerHTML = campoFoto(ids, max, g.parentElement.firstChild.textContent); g.parentElement.replaceWith(nuovo.firstElementChild);
});
