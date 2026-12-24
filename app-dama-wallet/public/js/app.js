/* Dama Wallet · l'app. I dati stanno nel cloud di Dama Wallet e in copia sul telefono: funziona anche senza rete. */
import { contieneCarta, analizza } from "./motore.js";

export const HOST = "dama-wallet.up.railway.app";
const SHIELD = "https://dama-shield.up.railway.app";
const VERSIONE = "1.0.0";
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const e = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const euro = (c) => (Number(c || 0) / 100).toLocaleString("it-IT", { style: "currency", currency: "EUR" });
const euroC = (c) => (Number(c || 0) / 100).toLocaleString("it-IT", { style: "currency", currency: "EUR", maximumFractionDigits: Math.abs(c) >= 100000 ? 0 : 2 });
const oggiG = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
const meseDi = (g) => g.slice(0, 7);
const MESI = ["gennaio", "febbraio", "marzo", "aprile", "maggio", "giugno", "luglio", "agosto", "settembre", "ottobre", "novembre", "dicembre"];
const nomeMese = (m) => { const [a, n] = m.split("-").map(Number); return `${MESI[n - 1]} ${a}`; };
const spostaMese = (m, d) => { const [a, n] = m.split("-").map(Number), x = new Date(a, n - 1 + d, 1); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}`; };
const dataBella = (g) => { if (g === oggiG()) return "Oggi"; const ieri = new Date(Date.now() - 864e5); if (g === `${ieri.getFullYear()}-${String(ieri.getMonth() + 1).padStart(2, "0")}-${String(ieri.getDate()).padStart(2, "0")}`) return "Ieri"; return new Date(g + "T12:00").toLocaleDateString("it-IT", { weekday: "long", day: "numeric", month: "long" }); };
const quando = (t) => { const m = Math.round((Date.now() - t) / 6e4); return m < 2 ? "adesso" : m < 60 ? `${m} minuti fa` : m < 1440 ? `oggi alle ${new Date(t).toLocaleTimeString("it-IT", { hour: "2-digit", minute: "2-digit" })}` : new Date(t).toLocaleDateString("it-IT", { day: "numeric", month: "short" }); };
/** «12,50», «1.234,56», «12.5» → centesimi */
function leggiEuro(s) { let t = String(s || "").replace(/[€\s]/g, ""); if (!t) return 0; if (t.includes(",")) t = t.replace(/\./g, "").replace(",", "."); else if ((t.match(/\./g) || []).length > 1) t = t.replace(/\./g, ""); const n = Math.round(parseFloat(t) * 100); return Number.isFinite(n) && n > 0 ? n : 0; }
const centAInput = (c) => (c ? (c / 100).toFixed(2).replace(".", ",") : "");
const P = {
  casa: '<path d="M3 11 12 4l9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>', lista: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>', carta: '<rect x="2.5" y="5" width="19" height="14" rx="2.5"/><path d="M2.5 10h19M6 15h4"/>',
  torta: '<path d="M12 3v9l7.5 4.5A9 9 0 1 1 12 3z"/><path d="M15 3.5A9 9 0 0 1 20.5 13H15z"/>', altro: '<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>',
  calendario: '<rect x="3" y="5" width="18" height="16" rx="2.5"/><path d="M3 10h18M8 3v4M16 3v4"/>', stella: '<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>', grafico: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  etichetta: '<path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="8.5" r="1.4"/>', famiglia: '<circle cx="8" cy="8" r="3.2"/><circle cx="17" cy="9" r="2.6"/><path d="M2.5 20c.5-4 2.8-6 5.5-6s5 2 5.5 6M14 20c.3-3 1.6-4.6 3.5-4.6S21 17 21.5 20"/>',
  scarica: '<path d="M12 3v12m-5-5 5 5 5-5M4 20h16"/>', scudo: '<path d="M12 3 5 5.5V11c0 5 3 8.3 7 10 4-1.7 7-5 7-10V5.5z"/><path d="m9 11.7 2.2 2.3L15.3 9.5"/>', campana: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.9 1.9 0 0 0 3.4 0"/>',
  persona: '<circle cx="12" cy="8" r="4"/><path d="M4.5 21c.6-4.5 3.5-7 7.5-7s6.9 2.5 7.5 7"/>', colori: '<path d="M12 3a9 9 0 1 0 0 18c1.5 0 2-1 1.5-2.2-.6-1.5.4-2.8 2-2.8H18a3 3 0 0 0 3-3c0-5.5-4-10-9-10z"/><circle cx="7.5" cy="12" r="1"/><circle cx="10" cy="7.7" r="1"/><circle cx="15" cy="7.7" r="1"/>',
  telefono: '<rect x="6" y="2.5" width="12" height="19" rx="2.5"/><path d="M10.5 18.5h3"/>', privacy: '<rect x="5" y="10" width="14" height="10" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>', esci: '<path d="M14 4H6a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h8M10 12h11m-4-4 4 4-4 4"/>',
  piu: '<path d="M12 5v14M5 12h14"/>', su: '<path d="m6 15 6-6 6 6"/>', giu: '<path d="m6 9 6 6 6-6"/>', freccia: '<path d="M5 12h14m-5-5 5 5-5 5"/>', sx: '<path d="m15 6-6 6 6 6"/>', dx: '<path d="m9 6 6 6-6 6"/>',
};
const ic = (n, s = 24, w = 2.3) => `<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[n] || P.altro}</svg>`;

let IO = null, ATTIVA = false, PUSH = "", PROFILI = [];

/* ---------------- server ---------------- */
async function api(metodo, via, corpo) {
  let r; try { r = await fetch(via, { method: metodo, credentials: "same-origin", headers: { "X-Dama": "1", ...(corpo !== undefined ? { "Content-Type": "application/json" } : {}) }, body: corpo !== undefined ? JSON.stringify(corpo) : undefined }); }
  catch { throw new Error("Sei senza connessione: riprova quando torna la rete."); }
  const o = await r.json().catch(() => ({})); if (!r.ok) { const x = new Error(o.errore || "Qualcosa non è andato: riprova."); x.stato = r.status; x.dati = o; throw x; } return o;
}
function brindisi(t) { $(".brindisi")?.remove(); const d = document.createElement("div"); d.className = "brindisi"; d.setAttribute("role", "status"); d.textContent = t; document.body.append(d); setTimeout(() => d.remove(), 3400); }
const vai = (h) => { if (location.hash !== h) location.hash = h; else mostra(); };

/* ---------------- i dati: copia sul telefono + cloud ---------------- */
const S = { docs: new Map(), seq: 0, coda: [] };
const chiave = () => "wallet.dati." + (IO?.id || "x");
function salvaQui() { try { localStorage.setItem(chiave(), JSON.stringify({ seq: S.seq, docs: [...S.docs.values()], coda: S.coda })); } catch {} }
function leggiQui() { S.docs.clear(); S.seq = 0; S.coda = []; try { const o = JSON.parse(localStorage.getItem(chiave()) || "null"); if (o) { S.seq = o.seq || 0; for (const d of o.docs || []) S.docs.set(d.id, d); S.coda = o.coda || []; } } catch {} }
const nuovoId = (p) => p + "-" + Array.from(crypto.getRandomValues(new Uint8Array(8)), (b) => b.toString(16).padStart(2, "0")).join("");
function metti(tipo, dati, id, vis) {
  const prima = id && S.docs.get(id); const d = { id: id || nuovoId(tipo.slice(0, 3)), tipo, autore: prima?.autore || IO.id, vis: vis || prima?.vis || "famiglia", dati, agg: Date.now(), via: false };
  S.docs.set(d.id, d); S.coda = S.coda.filter((x) => x.id !== d.id); S.coda.push(d); salvaQui(); sinc(); return d;
}
function togli(id) { const p = S.docs.get(id); if (!p) return; const d = { ...p, via: true, dati: null, agg: Date.now() }; S.docs.set(id, d); S.coda = S.coda.filter((x) => x.id !== id); S.coda.push(d); salvaQui(); sinc(); }
let inCorso = null, inAttesa = false;
async function sinc() {
  if (!IO) return; if (inCorso) { inAttesa = true; return inCorso; }
  inCorso = (async () => {
    let cambiato = false;
    try {
      while (S.coda.length) {
        const pezzo = S.coda.slice(0, 200), r = await api("POST", "/api/sync", { docs: pezzo });
        const no = new Map((r.rifiutati || []).map((x) => [x.id, x.errore])); S.coda = S.coda.filter((x) => !pezzo.some((y) => y.id === x.id && y.agg === x.agg));
        for (const [id, err] of no) { const d = S.docs.get(id); if (d && !d.seq) S.docs.delete(id); brindisi(err); cambiato = true; }
      }
      for (let giri = 0; giri < 20; giri++) {
        const r = await api("GET", "/api/sync?da=" + S.seq);
        for (const d of r.docs) { const qui = S.docs.get(d.id), inCoda = S.coda.some((x) => x.id === d.id); if (inCoda && qui && qui.agg > d.agg) continue; S.docs.set(d.id, d); cambiato = true; }
        S.seq = Math.max(S.seq, r.seq); if (r.fine) break;
      }
      salvaQui(); $("#stato-rete")?.remove();
    } catch (er) { if (er.stato === 401) { IO = null; avatar(); vai("#entra"); } }
    finally { inCorso = null; if (cambiato) ridisegna(); if (inAttesa) { inAttesa = false; sinc(); } }
  })();
  return inCorso;
}
const lista = (tipo) => [...S.docs.values()].filter((d) => d.tipo === tipo && !d.via && d.dati);
const doc = (id) => { const d = S.docs.get(id); return d && !d.via ? d : null; };
const conti = () => lista("conto").sort((a, b) => a.dati.nome.localeCompare(b.dati.nome));
const categorie = (t) => lista("categoria").filter((c) => !t || c.dati.tipo === t).sort((a, b) => a.dati.ordine - b.dati.ordine || a.dati.nome.localeCompare(b.dati.nome));
const movimenti = () => lista("movimento").sort((a, b) => b.dati.data.localeCompare(a.dati.data) || b.agg - a.agg);
const cat = (id) => doc(id)?.dati || { nome: "Senza categoria", emoji: "•", colore: "#94a3b8" };

/* categorie e conto di partenza: numeri fissi, così due telefoni non le creano doppie */
const PARTENZA = [
  ["spesa", "Spesa", "🛒", "#22c55e"], ["casa", "Casa", "🏠", "#3b82f6"], ["bollette", "Bollette", "💡", "#f59e0b"], ["auto", "Auto e trasporti", "🚗", "#6366f1"], ["ristoranti", "Ristoranti e bar", "🍕", "#ef4444"],
  ["salute", "Salute", "💊", "#14b8a6"], ["svago", "Svago", "🎉", "#a855f7"], ["shopping", "Shopping", "🛍️", "#ec4899"], ["animali", "Animali", "🐾", "#f97316"], ["abbonamenti", "Abbonamenti", "📺", "#0ea5e9"],
  ["regali", "Regali", "🎁", "#e11d48"], ["lavoro", "Lavoro", "💼", "#64748b"], ["altro", "Altro", "📦", "#94a3b8"],
];
const PARTENZA_E = [["stipendio", "Stipendio", "💶", "#16a34a"], ["extra", "Entrate extra", "✨", "#84cc16"], ["rimborsi", "Rimborsi", "↩️", "#06b6d4"]];
function semina() {
  if (lista("categoria").length || S.docs.has("cat-spesa")) return;
  PARTENZA.forEach(([k, n, em, c], i) => metti("categoria", { nome: n, emoji: em, colore: c, tipo: "uscita", ordine: i }, "cat-" + k));
  PARTENZA_E.forEach(([k, n, em, c], i) => metti("categoria", { nome: n, emoji: em, colore: c, tipo: "entrata", ordine: 50 + i }, "cat-" + k));
  if (!S.docs.has("con-contanti")) metti("conto", { nome: "Contanti", tipo: "contanti", circuito: "", ultime4: "", scadenza: "", banca: "", colore: "#0f7a39", iniziale: 0, plafond: 0 }, "con-contanti");
}

/* ---------------- conti ---------------- */
function saldoConto(id) {
  const c = doc(id); let s = c?.dati.iniziale || 0;
  for (const m of movimenti()) { const d = m.dati; if (d.conto === id) s += d.tipo === "entrata" ? d.importo : -d.importo; if (d.tipo === "giroconto" && d.verso === id) s += d.importo; }
  return s;
}
const nelMese = (m) => movimenti().filter((x) => meseDi(x.dati.data) === m);
function totali(m) { let u = 0, en = 0; for (const x of nelMese(m)) { if (x.dati.tipo === "uscita") u += x.dati.importo; else if (x.dati.tipo === "entrata") en += x.dati.importo; } return { u, e: en, s: en - u }; }
function spesoCat(m, catId) { return nelMese(m).filter((x) => x.dati.tipo === "uscita" && (!catId || x.dati.categoria === catId)).reduce((t, x) => t + x.dati.importo, 0); }
const budgetDel = (m) => lista("budget").filter((b) => b.dati.mese === "*" || b.dati.mese === m);

/* ---------------- barra in basso ---------------- */
const TABS = [["oggi", "Oggi", "casa"], ["movimenti", "Movimenti", "lista"], ["carte", "Carte", "carta"], ["budget", "Budget", "torta"], ["altro", "Altro", "altro"]];
function tabs(att) { $("#tabs").innerHTML = TABS.map(([k, n, i]) => `<a class="tab" href="#${k}"${att === k || (k === "altro" && !TABS.some((t) => t[0] === att)) ? ' aria-current="page"' : ""}>${ic(i, 24)}<span>${n}</span></a>`).join(""); }

/* ================= OGGI ================= */
function vistaOggi() {
  const m = meseDi(oggiG()), t = totali(m), patrimonio = conti().filter((c) => !c.dati.nascosto).reduce((s, c) => s + saldoConto(c.id), 0);
  const bud = budgetDel(m).map((b) => ({ b, speso: spesoCat(m, b.dati.categoria) })).sort((a, b) => b.speso / b.b.dati.limite - a.speso / a.b.dati.limite).slice(0, 3);
  const prossime = lista("ricorrente").filter((r) => r.dati.attivo).sort((a, b) => a.dati.prossima.localeCompare(b.dati.prossima)).slice(0, 3);
  const ultimi = movimenti().slice(0, 5), ora = new Date().getHours();
  $("#v-oggi").innerHTML = `<h1 id="t-oggi">${ora < 13 ? "Buongiorno" : ora < 18 ? "Buon pomeriggio" : "Buonasera"}${IO ? ", " + e(IO.nome.split(" ")[0]) : ""}!</h1>
  <div class="saldo"><small>Saldo di ${e(nomeMese(m))}</small><b class="grande">${euro(t.s)}</b><div class="due"><div><small>Entrate</small><b>${euro(t.e)}</b></div><div><small>Uscite</small><b>${euro(t.u)}</b></div></div></div>
  <div class="riga" style="margin-bottom:16px"><button class="b primo" style="flex:1" data-nuovo="uscita">${ic("piu", 22)} Spesa</button><button class="b" style="flex:1" data-nuovo="entrata">${ic("piu", 22)} Entrata</button><button class="b" data-nuovo="giroconto" aria-label="Giroconto">${ic("freccia", 22)}</button></div>
  <div class="carta"><div class="riga" style="justify-content:space-between"><h3 style="margin:0">Tutti i conti</h3><a href="#carte">Vedi</a></div><p class="cifra" style="font:400 30px/1.1 var(--titolo);margin:6px 0 0">${euro(patrimonio)}</p><p class="piccolo">${conti().length} tra carte e conti</p></div>
  ${bud.length ? `<div class="carta"><div class="riga" style="justify-content:space-between"><h3 style="margin:0">Budget del mese</h3><a href="#budget">Tutti</a></div>${bud.map(({ b, speso }) => barraBudget(b, speso)).join("")}</div>` : ""}
  ${prossime.length ? `<div class="carta"><div class="riga" style="justify-content:space-between"><h3 style="margin:0">Prossime scadenze</h3><a href="#scadenze">Tutte</a></div>${prossime.map((r) => `<div class="riga" style="justify-content:space-between;padding:8px 0;border-bottom:2px dashed var(--piano3)"><span><b>${e(r.dati.nome)}</b><br><span class="piccolo">${e(dataBella(r.dati.prossima))}</span></span><span class="importo ${r.dati.tipo === "entrata" ? "e" : "u"}">${euro(r.dati.importo)}</span></div>`).join("")}</div>` : ""}
  <h2>Ultimi movimenti</h2>${ultimi.length ? `<div class="elenco">${ultimi.map(rigaMov).join("")}</div><a class="b largo" href="#movimenti" style="margin-top:12px">Tutti i movimenti</a>` : `<div class="carta vuoto">Ancora niente. Tocca «Spesa» per segnare la prima.</div>`}
  <a class="carta" href="#controlla" style="display:flex;gap:12px;align-items:center;text-decoration:none;color:inherit;margin-top:16px"><img src="/img/shield.svg" alt="" width="46" height="46"><span><b>Ti hanno chiesto un pagamento con un link?</b><br><span class="piccolo">Controllalo con Dama Shield prima di pagare.</span></span></a>
  <p class="piede-dama"><b>Dama Wallet</b> · un’app di Dama Group · versione ${VERSIONE}</p>`;
}
function barraBudget(b, speso) {
  const c = b.dati.categoria ? cat(b.dati.categoria) : { nome: "Tutte le spese", emoji: "💰" }, p = Math.round((speso / b.dati.limite) * 100), cl = p >= 100 ? "oltre" : p >= 80 ? "quasi" : "";
  return `<div style="margin:10px 0"><div class="riga" style="justify-content:space-between"><b>${e(c.emoji)} ${e(c.nome)}</b><span class="importo">${euro(speso)} / ${euro(b.dati.limite)}</span></div><div class="barra-b ${cl}"><i style="width:${Math.min(100, p)}%"></i></div><span class="piccolo">${p >= 100 ? `Superato di ${euro(speso - b.dati.limite)}` : `Restano ${euro(b.dati.limite - speso)} · ${p}%`}</span></div>`;
}
function rigaMov(x) {
  const d = x.dati, c = d.tipo === "giroconto" ? { nome: "Giroconto", emoji: "🔁", colore: "#5ee39a" } : cat(d.categoria), conto = doc(d.conto)?.dati.nome || "";
  const chi = x.autore !== IO?.id ? PROFILI.find((p) => p.id === x.autore)?.nome || "" : "";
  return `<button class="mov" type="button" data-mov="${e(x.id)}"><span class="em" style="--c:${e(c.colore)}">${e(c.emoji)}</span><span class="tx"><b>${e(d.nota || c.nome)}</b><small>${e(c.nome)}${conto ? " · " + e(conto) : ""}${chi ? " · " + e(chi) : ""}${x.vis === "io" ? " · solo io" : ""}</small></span><span class="importo ${d.tipo === "entrata" ? "e" : d.tipo === "uscita" ? "u" : ""}">${d.tipo === "entrata" ? "+" : d.tipo === "uscita" ? "−" : ""}${euro(d.importo)}</span></button>`;
}

/* ================= MOVIMENTI ================= */
let meseV = null, filtro = "tutti", cerca = "";
function vistaMovimenti() {
  meseV = meseV || meseDi(oggiG()); const t = totali(meseV);
  let l = nelMese(meseV); if (filtro !== "tutti") l = l.filter((x) => x.dati.tipo === filtro);
  if (cerca) { const q = cerca.toLowerCase(); l = l.filter((x) => (x.dati.nota + " " + cat(x.dati.categoria).nome + " " + (x.dati.luogo || "")).toLowerCase().includes(q)); }
  const giorni = [...new Set(l.map((x) => x.dati.data))];
  $("#v-movimenti").innerHTML = `<h1 id="t-movimenti">Movimenti</h1>
  <div class="carta"><div class="riga" style="justify-content:space-between;flex-wrap:nowrap"><button class="tondo" data-mese="-1" aria-label="Mese prima">${ic("sx")}</button><b style="font:400 22px/1 var(--titolo);text-transform:capitalize;text-align:center">${e(nomeMese(meseV))}</b><button class="tondo" data-mese="1" aria-label="Mese dopo">${ic("dx")}</button></div>
  <div class="due" style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;margin-top:12px;text-align:center"><div><span class="piccolo">Entrate</span><br><b class="importo e">${euro(t.e)}</b></div><div><span class="piccolo">Uscite</span><br><b class="importo u">${euro(t.u)}</b></div><div><span class="piccolo">Saldo</span><br><b class="importo">${euro(t.s)}</b></div></div>
  <div class="scelte" style="margin-top:12px">${[["tutti", "Tutti"], ["uscita", "Uscite"], ["entrata", "Entrate"], ["giroconto", "Giroconti"]].map(([k, n]) => `<button type="button" data-filtro="${k}" aria-pressed="${filtro === k}">${n}</button>`).join("")}</div>
  <input class="in" id="cerca" type="search" placeholder="Cerca una spesa, un negozio…" value="${e(cerca)}" autocomplete="off"></div>
  ${giorni.length ? giorni.map((g) => `<p class="giorno-tit" style="text-transform:capitalize">${e(dataBella(g))}</p><div class="elenco">${l.filter((x) => x.dati.data === g).map(rigaMov).join("")}</div>`).join("") : `<div class="carta vuoto">Nessun movimento in ${e(nomeMese(meseV))}.</div>`}`;
  $("#cerca").oninput = (x) => { cerca = x.target.value; clearTimeout(vistaMovimenti.t); vistaMovimenti.t = setTimeout(() => { vistaMovimenti(); const c = $("#cerca"); c.focus(); c.setSelectionRange(c.value.length, c.value.length); }, 250); };
}

/* ================= CARTE E CONTI ================= */
const TIPI_C = [["debito", "Carta di debito"], ["credito", "Carta di credito"], ["prepagata", "Prepagata"], ["conto", "Conto corrente"], ["contanti", "Contanti"], ["paypal", "PayPal"], ["satispay", "Satispay"], ["buoni", "Buoni pasto"], ["altro", "Altro"]];
const CIRC = [["", "—"], ["visa", "VISA"], ["mastercard", "Mastercard"], ["maestro", "Maestro"], ["amex", "American Express"], ["pagobancomat", "PagoBancomat"], ["altro", "Altro"]];
function vistaCarte() {
  const l = conti();
  $("#v-carte").innerHTML = `<h1 id="t-carte">Carte e conti</h1><p class="sotto">Delle carte salviamo solo le ultime 4 cifre: mai il numero intero, mai il codice di sicurezza.</p>
  <div class="elenco">${l.map((c) => { const d = c.dati, s = saldoConto(c.id), ec = ["debito", "credito", "prepagata"].includes(d.tipo);
    return `<button type="button" class="carta-b" style="--cc:${e(d.colore)}" data-conto="${e(c.id)}"><span class="sopra"><span class="nome">${e(d.nome)}</span>${d.circuito ? `<span class="circ">${e(CIRC.find((x) => x[0] === d.circuito)?.[1] || "")}</span>` : `<span class="circ">${e(TIPI_C.find((x) => x[0] === d.tipo)?.[1] || "")}</span>`}</span>
    ${ec ? `<span class="chip"></span><span class="num">•••• •••• •••• ${e(d.ultime4 || "····")}</span>` : `<span class="num cifra">${euro(s)}</span>`}
    <span class="sotto2"><span>${e(d.banca || TIPI_C.find((x) => x[0] === d.tipo)?.[1] || "")}${d.scadenza ? " · scade " + e(d.scadenza) : ""}</span><span class="cifra" style="font-size:18px">${ec ? euro(s) : ""}</span></span></button>`; }).join("")}</div>
  <button class="b primo largo grande" type="button" data-nuova-carta style="margin-top:16px">${ic("piu", 24)} Aggiungi carta o conto</button>
  <div class="carta" style="margin-top:16px"><h3>Hai perso la carta?</h3><p>Bloccala subito dall’app della tua banca o chiamando il numero di blocco carte che trovi sul sito della banca. Poi controlla qui i movimenti e segnali le spese che non riconosci.</p></div>`;
}
function foglioConto(id) {
  const c = id && doc(id), d = c?.dati || { nome: "", tipo: "debito", circuito: "", ultime4: "", scadenza: "", banca: "", colore: "#16a34a", iniziale: 0, plafond: 0 };
  apriFoglio(id ? "Modifica" : "Nuova carta o conto", `<form id="f-conto">
  <label class="campo">Nome<input class="in" name="nome" maxlength="40" value="${e(d.nome)}" placeholder="Per esempio: Carta della banca" required></label>
  <label class="campo">Tipo<select class="in" name="tipo">${TIPI_C.map(([k, n]) => `<option value="${k}"${d.tipo === k ? " selected" : ""}>${n}</option>`).join("")}</select></label>
  <div class="riga" style="align-items:flex-start"><label class="campo" style="flex:1">Circuito<select class="in" name="circuito">${CIRC.map(([k, n]) => `<option value="${k}"${d.circuito === k ? " selected" : ""}>${n}</option>`).join("")}</select></label><label class="campo" style="flex:1">Banca<input class="in" name="banca" maxlength="40" value="${e(d.banca)}"></label></div>
  <div class="riga" style="align-items:flex-start"><label class="campo" style="flex:1">Ultime 4 cifre<small>Solo le ultime 4</small><input class="in" name="ultime4" inputmode="numeric" maxlength="4" pattern="[0-9]{4}" value="${e(d.ultime4)}" autocomplete="off"></label><label class="campo" style="flex:1">Scadenza<small>MM/AA</small><input class="in" name="scadenza" maxlength="5" placeholder="08/29" value="${e(d.scadenza)}" autocomplete="off"></label></div>
  <div class="riga" style="align-items:flex-start"><label class="campo" style="flex:1">Saldo di partenza<small>Quanto c’è adesso</small><input class="in" name="iniziale" inputmode="decimal" value="${e(centAInput(Math.abs(d.iniziale)))}"></label><label class="campo" style="flex:1">Plafond<small>Solo carte di credito</small><input class="in" name="plafond" inputmode="decimal" value="${e(centAInput(d.plafond))}"></label></div>
  <label class="campo">Colore<input class="in" type="color" name="colore" value="${e(d.colore)}" style="height:52px;padding:4px"></label>
  ${visScelta(c?.vis || "famiglia")}
  <p class="nota">Mai il numero intero e mai il codice di sicurezza (CVV): non servono e non si salvano.</p>
  <div class="riga azioni"><button class="b primo grande" style="flex:1" type="submit">Salva</button>${id && id !== "con-contanti" ? `<button class="b rosso" type="button" data-elimina>Elimina</button>` : ""}</div></form>`);
  const f = $("#f-conto");
  f.onsubmit = (x) => { x.preventDefault(); const v = Object.fromEntries(new FormData(f)); if (contieneCarta(JSON.stringify(v))) { brindisi("Non scrivere il numero intero della carta: bastano le ultime 4 cifre."); return; }
    if (v.ultime4 && !/^\d{4}$/.test(v.ultime4)) { brindisi("Le ultime cifre devono essere 4 numeri"); return; } if (v.scadenza && !/^(0[1-9]|1[0-2])\/\d{2}$/.test(v.scadenza)) { brindisi("Scadenza: scrivi mese e anno, per esempio 08/29"); return; }
    metti("conto", { nome: v.nome.trim() || "Conto", tipo: v.tipo, circuito: v.circuito, banca: v.banca, ultime4: v.ultime4, scadenza: v.scadenza, colore: v.colore, iniziale: leggiEuro(v.iniziale), plafond: leggiEuro(v.plafond), nascosto: false }, id, visDa(f)); chiudiFoglio(); brindisi("Salvato"); ridisegna(); };
  f.querySelector("[data-elimina]")?.addEventListener("click", () => { if (confirm("Eliminare questo conto? I movimenti restano.")) { togli(id); chiudiFoglio(); ridisegna(); } });
}
const visScelta = (v) => `<div class="campo">Chi lo vede?<div class="scelte" role="radiogroup">${[["famiglia", "Tutta la famiglia"], ["io", "Solo io"]].map(([k, n]) => `<button type="button" role="radio" data-vis="${k}" aria-pressed="${v === k}" aria-checked="${v === k}">${n}</button>`).join("")}</div></div>`;
const visDa = (f) => f.querySelector('[data-vis][aria-pressed="true"]')?.dataset.vis || "famiglia";

/* ================= NUOVO MOVIMENTO ================= */
function foglioMov(id, tipoNuovo) {
  const x = id && doc(id), d = x?.dati || { tipo: tipoNuovo || "uscita", importo: 0, data: oggiG(), categoria: "", conto: conti()[0]?.id || "", verso: "", nota: "" };
  let tipo = d.tipo;
  const corpo = () => `<form id="f-mov"><div class="scelte" role="radiogroup" aria-label="Tipo">${[["uscita", "Spesa"], ["entrata", "Entrata"], ["giroconto", "Giroconto"]].map(([k, n]) => `<button type="button" data-tipo="${k}" aria-pressed="${tipo === k}">${n}</button>`).join("")}</div>
  <label class="campo">Quanto?<input class="in display ${tipo === "entrata" ? "e" : tipo === "uscita" ? "u" : ""}" name="importo" inputmode="decimal" placeholder="0,00" value="${e(centAInput(d.importo))}" autocomplete="off" required></label>
  ${tipo !== "giroconto" ? `<div class="campo">Categoria<div class="scelte cat">${categorie(tipo).map((c) => `<button type="button" data-cat="${e(c.id)}" aria-pressed="${d.categoria === c.id}">${e(c.dati.emoji)} ${e(c.dati.nome)}</button>`).join("")}</div></div>` : ""}
  <div class="riga" style="align-items:flex-start"><label class="campo" style="flex:1">${tipo === "giroconto" ? "Da" : tipo === "entrata" ? "Su" : "Con"}<select class="in" name="conto">${conti().map((c) => `<option value="${e(c.id)}"${d.conto === c.id ? " selected" : ""}>${e(c.dati.nome)}${c.dati.ultime4 ? " ···· " + e(c.dati.ultime4) : ""}</option>`).join("")}</select></label>
  ${tipo === "giroconto" ? `<label class="campo" style="flex:1">A<select class="in" name="verso">${conti().map((c) => `<option value="${e(c.id)}"${d.verso === c.id ? " selected" : ""}>${e(c.dati.nome)}</option>`).join("")}</select></label>` : `<label class="campo" style="flex:1">Quando<input class="in" type="date" name="data" value="${e(d.data)}" max="2100-12-31" required></label>`}</div>
  ${tipo === "giroconto" ? `<label class="campo">Quando<input class="in" type="date" name="data" value="${e(d.data)}" required></label>` : ""}
  <label class="campo">Nota<input class="in" name="nota" maxlength="140" value="${e(d.nota)}" placeholder="${tipo === "uscita" ? "Per esempio: spesa al mercato" : "Per esempio: stipendio di dicembre"}"></label>
  ${visScelta(x?.vis || "famiglia")}
  <div class="riga azioni"><button class="b primo grande" style="flex:1" type="submit">Salva</button>${id ? `<button class="b rosso" type="button" data-elimina>Elimina</button>` : ""}</div></form>`;
  apriFoglio(id ? "Modifica" : "Nuovo movimento", corpo());
  const lega = () => {
    const f = $("#f-mov"); let scelta = d.categoria;
    f.onclick = (ev) => {
      const t = ev.target.closest("[data-tipo]"), c = ev.target.closest("[data-cat]"), v = ev.target.closest("[data-vis]");
      if (t) { d.importo = leggiEuro(f.importo.value); d.nota = f.nota.value; d.data = f.data?.value || d.data; d.conto = f.conto.value; tipo = t.dataset.tipo; if (tipo !== "giroconto" && !categorie(tipo).some((k) => k.id === d.categoria)) d.categoria = ""; $("#foglio .dentro").innerHTML = corpo(); lega(); }
      if (c) { scelta = c.dataset.cat; d.categoria = scelta; $$("[data-cat]", f).forEach((y) => y.setAttribute("aria-pressed", String(y === c))); }
      if (v) $$("[data-vis]", f).forEach((y) => { y.setAttribute("aria-pressed", String(y === v)); y.setAttribute("aria-checked", String(y === v)); });
    };
    f.onsubmit = (ev) => {
      ev.preventDefault(); const imp = leggiEuro(f.importo.value); if (!imp) { brindisi("Scrivi quanto"); f.importo.focus(); return; }
      if (contieneCarta(f.nota.value)) { brindisi("Nella nota c’è un numero di carta intero: toglilo."); return; }
      if (tipo !== "giroconto" && !scelta) { brindisi("Scegli una categoria"); return; }
      if (tipo === "giroconto" && f.conto.value === f.verso.value) { brindisi("Scegli due conti diversi"); return; }
      if (!conti().length) { brindisi("Prima aggiungi una carta o un conto"); return; }
      metti("movimento", { tipo, importo: imp, data: f.data.value || oggiG(), categoria: tipo === "giroconto" ? "" : scelta, conto: f.conto.value, verso: tipo === "giroconto" ? f.verso.value : "", nota: f.nota.value.trim(), luogo: "", ricorrente: d.ricorrente || "" }, id, visDa(f));
      chiudiFoglio(); brindisi(tipo === "uscita" ? "Spesa segnata" : tipo === "entrata" ? "Entrata segnata" : "Giroconto fatto"); ridisegna();
    };
    f.querySelector("[data-elimina]")?.addEventListener("click", () => { if (confirm("Eliminare questo movimento?")) { togli(id); chiudiFoglio(); ridisegna(); } });
    if (!id) setTimeout(() => f.importo.focus(), 120);
  };
  lega();
}

/* ================= BUDGET ================= */
function vistaBudget() {
  const m = meseDi(oggiG()), l = budgetDel(m).map((b) => ({ b, speso: spesoCat(m, b.dati.categoria) })), giorniFine = new Date(+m.slice(0, 4), +m.slice(5), 0).getDate() - new Date().getDate() + 1;
  const tot = l.find((x) => !x.b.dati.categoria);
  $("#v-budget").innerHTML = `<h1 id="t-budget">Budget</h1><p class="sotto">Quanto vuoi spendere al mese, per categoria. Ti avvisiamo all’80% e quando lo superi.</p>
  ${tot ? `<div class="saldo"><small>Puoi ancora spendere</small><b class="grande">${euro(Math.max(0, tot.b.dati.limite - tot.speso))}</b><div class="due"><div><small>Al giorno</small><b>${euro(Math.max(0, Math.floor((tot.b.dati.limite - tot.speso) / Math.max(1, giorniFine))))}</b></div><div><small>Giorni alla fine del mese</small><b>${giorniFine}</b></div></div></div>` : ""}
  ${l.length ? `<div class="carta">${l.map(({ b, speso }) => `<button type="button" data-budget="${e(b.id)}" style="all:unset;display:block;cursor:pointer;width:100%">${barraBudget(b, speso)}</button>`).join("")}</div>` : `<div class="carta vuoto">Nessun budget. Creane uno: per esempio 400 € al mese per la spesa.</div>`}
  <button class="b primo largo grande" type="button" data-nuovo-budget>${ic("piu", 24)} Nuovo budget</button>
  <div class="carta" style="margin-top:16px"><h3>Spese di ${e(nomeMese(m))} per categoria</h3>${torta(m)}</div>`;
}
function foglioBudget(id) {
  const b = id && doc(id), d = b?.dati || { categoria: "", limite: 0, mese: "*" };
  apriFoglio(id ? "Modifica budget" : "Nuovo budget", `<form id="f-bud"><label class="campo">Per che cosa?<select class="in" name="categoria"><option value="">Tutte le spese del mese</option>${categorie("uscita").map((c) => `<option value="${e(c.id)}"${d.categoria === c.id ? " selected" : ""}>${e(c.dati.emoji)} ${e(c.dati.nome)}</option>`).join("")}</select></label>
  <label class="campo">Quanto al massimo?<input class="in display" name="limite" inputmode="decimal" value="${e(centAInput(d.limite))}" placeholder="0,00" required></label>
  <label class="campo">Quando<select class="in" name="mese"><option value="*"${d.mese === "*" ? " selected" : ""}>Ogni mese</option><option value="${meseDi(oggiG())}"${d.mese !== "*" ? " selected" : ""}>Solo ${e(nomeMese(meseDi(oggiG())))}</option></select></label>
  ${visScelta(b?.vis || "famiglia")}<div class="riga azioni"><button class="b primo grande" style="flex:1" type="submit">Salva</button>${id ? `<button class="b rosso" type="button" data-elimina>Elimina</button>` : ""}</div></form>`);
  const f = $("#f-bud"); f.onsubmit = (x) => { x.preventDefault(); const l = leggiEuro(f.limite.value); if (!l) { brindisi("Scrivi il limite"); return; } metti("budget", { categoria: f.categoria.value, limite: l, mese: f.mese.value }, id, visDa(f)); chiudiFoglio(); ridisegna(); };
  f.querySelector("[data-elimina]")?.addEventListener("click", () => { togli(id); chiudiFoglio(); ridisegna(); });
}
function torta(m) {
  const per = new Map(); for (const x of nelMese(m)) if (x.dati.tipo === "uscita") per.set(x.dati.categoria, (per.get(x.dati.categoria) || 0) + x.dati.importo);
  const tot = [...per.values()].reduce((a, b) => a + b, 0); if (!tot) return `<p class="vuoto">Ancora nessuna spesa questo mese.</p>`;
  const righe = [...per.entries()].sort((a, b) => b[1] - a[1]); let giro = 0; const R = 54, L = 2 * Math.PI * R;
  const archi = righe.map(([k, v]) => { const c = cat(k), lung = (v / tot) * L, s = `<circle cx="70" cy="70" r="${R}" fill="none" stroke="${e(c.colore)}" stroke-width="26" stroke-dasharray="${lung} ${L - lung}" stroke-dashoffset="${-giro}" transform="rotate(-90 70 70)"/>`; giro += lung; return s; }).join("");
  return `<div class="torta"><svg width="140" height="140" viewBox="0 0 140 140" role="img" aria-label="Spese per categoria"><circle cx="70" cy="70" r="${R}" fill="none" stroke="var(--k)" stroke-width="31"/>${archi}<circle cx="70" cy="70" r="40" fill="var(--piano)" stroke="var(--k)" stroke-width="3"/><text x="70" y="76" text-anchor="middle" font-size="15" font-weight="800" fill="currentColor" class="cifra">${e(euroC(tot))}</text></svg>
  <div class="legenda">${righe.slice(0, 7).map(([k, v]) => { const c = cat(k); return `<div><i style="background:${e(c.colore)}"></i><span>${e(c.emoji)} ${e(c.nome)}</span><b class="importo">${Math.round((v / tot) * 100)}%</b></div>`; }).join("")}</div></div>`;
}

/* ================= SCADENZE E ABBONAMENTI ================= */
const OGNI = [["settimana", "Ogni settimana"], ["mese", "Ogni mese"], ["bimestre", "Ogni 2 mesi"], ["trimestre", "Ogni 3 mesi"], ["semestre", "Ogni 6 mesi"], ["anno", "Ogni anno"]];
const MESI_DI = { settimana: 12 / 52, mese: 1, bimestre: 2, trimestre: 3, semestre: 6, anno: 12 };
function avanza(g, ogni) { const d = new Date(g + "T12:00"); if (ogni === "settimana") d.setDate(d.getDate() + 7); else d.setMonth(d.getMonth() + ({ mese: 1, bimestre: 2, trimestre: 3, semestre: 6, anno: 12 }[ogni] || 1)); return d.toISOString().slice(0, 10); }
function vistaScadenze() {
  const l = lista("ricorrente").sort((a, b) => a.dati.prossima.localeCompare(b.dati.prossima)), alMese = l.filter((r) => r.dati.attivo && r.dati.tipo === "uscita").reduce((t, r) => t + r.dati.importo / MESI_DI[r.dati.ogni], 0);
  $("#v-scadenze").innerHTML = `<h1 id="t-scadenze">Scadenze e abbonamenti</h1><p class="sotto">Bollette, abbonamenti, rate, affitto: ti avvisiamo prima.</p>
  <div class="saldo"><small>Ti costano al mese</small><b class="grande">${euro(Math.round(alMese))}</b><div class="due"><div><small>All’anno</small><b>${euro(Math.round(alMese * 12))}</b></div><div><small>Attive</small><b>${l.filter((r) => r.dati.attivo).length}</b></div></div></div>
  ${l.length ? `<div class="elenco">${l.map((r) => { const d = r.dati, g = Math.round((Date.parse(d.prossima) - Date.parse(oggiG())) / 864e5); return `<div class="voce"><span class="ic">${ic("calendario")}</span><div class="tx"><b>${e(d.nome)}</b><small>${e(OGNI.find((o) => o[0] === d.ogni)?.[1] || "")} · ${d.attivo ? (g < 0 ? `scaduta da ${-g} giorni` : g === 0 ? "oggi" : `tra ${g} giorni (${e(new Date(d.prossima + "T12:00").toLocaleDateString("it-IT", { day: "numeric", month: "short" }))})`) : "in pausa"}</small><div class="riga" style="margin-top:8px"><button class="b" type="button" data-pagato="${e(r.id)}">${d.tipo === "entrata" ? "Arrivata" : "Pagata"}</button><button class="b" type="button" data-ric="${e(r.id)}">Modifica</button></div></div><span class="importo ${d.tipo === "entrata" ? "e" : "u"}">${euro(d.importo)}</span></div>`; }).join("")}</div>` : `<div class="carta vuoto">Nessuna scadenza. Aggiungi l’affitto, le bollette o un abbonamento.</div>`}
  <button class="b primo largo grande" type="button" data-nuova-ric style="margin-top:16px">${ic("piu", 24)} Nuova scadenza</button>`;
}
function foglioRic(id) {
  const r = id && doc(id), d = r?.dati || { nome: "", importo: 0, tipo: "uscita", ogni: "mese", prossima: oggiG(), categoria: "cat-abbonamenti", conto: conti()[0]?.id || "", avviso: 2, attivo: true };
  apriFoglio(id ? "Modifica scadenza" : "Nuova scadenza", `<form id="f-ric"><label class="campo">Che cosa<input class="in" name="nome" maxlength="40" value="${e(d.nome)}" placeholder="Per esempio: affitto, luce, palestra" required></label>
  <div class="riga" style="align-items:flex-start"><label class="campo" style="flex:1">Quanto<input class="in" name="importo" inputmode="decimal" value="${e(centAInput(d.importo))}" required></label><label class="campo" style="flex:1">Tipo<select class="in" name="tipo"><option value="uscita"${d.tipo === "uscita" ? " selected" : ""}>Da pagare</option><option value="entrata"${d.tipo === "entrata" ? " selected" : ""}>Da ricevere</option></select></label></div>
  <div class="riga" style="align-items:flex-start"><label class="campo" style="flex:1">Quanto spesso<select class="in" name="ogni">${OGNI.map(([k, n]) => `<option value="${k}"${d.ogni === k ? " selected" : ""}>${n}</option>`).join("")}</select></label><label class="campo" style="flex:1">Prossima volta<input class="in" type="date" name="prossima" value="${e(d.prossima)}" required></label></div>
  <div class="riga" style="align-items:flex-start"><label class="campo" style="flex:1">Categoria<select class="in" name="categoria">${categorie().map((c) => `<option value="${e(c.id)}"${d.categoria === c.id ? " selected" : ""}>${e(c.dati.emoji)} ${e(c.dati.nome)}</option>`).join("")}</select></label><label class="campo" style="flex:1">Conto<select class="in" name="conto">${conti().map((c) => `<option value="${e(c.id)}"${d.conto === c.id ? " selected" : ""}>${e(c.dati.nome)}</option>`).join("")}</select></label></div>
  <label class="campo">Avvisami prima<select class="in" name="avviso">${[0, 1, 2, 3, 5, 7, 15].map((n) => `<option value="${n}"${d.avviso === n ? " selected" : ""}>${n ? n + (n === 1 ? " giorno" : " giorni") + " prima" : "Il giorno stesso"}</option>`).join("")}</select></label>
  <label class="spunta" style="padding:6px 0"><input type="checkbox" name="attivo"${d.attivo ? " checked" : ""}><span>Attiva</span></label>
  ${visScelta(r?.vis || "famiglia")}<div class="riga azioni"><button class="b primo grande" style="flex:1" type="submit">Salva</button>${id ? `<button class="b rosso" type="button" data-elimina>Elimina</button>` : ""}</div></form>`);
  const f = $("#f-ric"); f.onsubmit = (x) => { x.preventDefault(); const imp = leggiEuro(f.importo.value); if (!imp) { brindisi("Scrivi quanto"); return; } metti("ricorrente", { nome: f.nome.value.trim(), importo: imp, tipo: f.tipo.value, ogni: f.ogni.value, prossima: f.prossima.value, categoria: f.categoria.value, conto: f.conto.value, avviso: +f.avviso.value, attivo: f.attivo.checked }, id, visDa(f)); chiudiFoglio(); ridisegna(); };
  f.querySelector("[data-elimina]")?.addEventListener("click", () => { togli(id); chiudiFoglio(); ridisegna(); });
}
function pagata(id) {
  const r = doc(id); if (!r) return; const d = r.dati;
  metti("movimento", { tipo: d.tipo, importo: d.importo, data: oggiG(), categoria: d.categoria, conto: d.conto || conti()[0]?.id || "", verso: "", nota: d.nome, luogo: "", ricorrente: id }, undefined, r.vis);
  metti("ricorrente", { ...d, prossima: avanza(d.prossima, d.ogni) }, id); brindisi(`Segnata. Prossima: ${new Date(avanza(d.prossima, d.ogni) + "T12:00").toLocaleDateString("it-IT", { day: "numeric", month: "long" })}`); ridisegna();
}

/* ================= OBIETTIVI ================= */
function vistaObiettivi() {
  const l = lista("obiettivo");
  $("#v-obiettivi").innerHTML = `<h1 id="t-obiettivi">Obiettivi</h1><p class="sotto">Il salvadanaio: vacanze, auto nuova, un regalo. Metti da parte un po’ alla volta.</p>
  ${l.length ? `<div class="elenco">${l.map((o) => { const d = o.dati, p = Math.min(100, Math.round((d.messo / d.traguardo) * 100)); return `<div class="carta" style="margin:0"><div class="riga" style="justify-content:space-between"><h3 style="margin:0">${e(d.emoji)} ${e(d.nome)}</h3><b class="importo">${p}%</b></div><div class="barra-b"><i style="width:${p}%;background:${e(d.colore)}"></i></div><p class="piccolo">${euro(d.messo)} su ${euro(d.traguardo)}${d.entro ? ` · entro ${e(new Date(d.entro + "T12:00").toLocaleDateString("it-IT", { month: "long", year: "numeric" }))}` : ""}${d.entro && d.messo < d.traguardo ? ` · servono ${euro(Math.ceil((d.traguardo - d.messo) / Math.max(1, Math.round((Date.parse(d.entro) - Date.now()) / (30.4 * 864e5)))))} al mese` : ""}</p><div class="riga"><button class="b sole" type="button" data-metti="${e(o.id)}">${ic("piu", 20)} Metti da parte</button><button class="b" type="button" data-obi="${e(o.id)}">Modifica</button></div></div>`; }).join("")}</div>` : `<div class="carta vuoto">Nessun obiettivo. Che cosa vorresti comprare?</div>`}
  <button class="b primo largo grande" type="button" data-nuovo-obi style="margin-top:16px">${ic("piu", 24)} Nuovo obiettivo</button>`;
}
function foglioObi(id) {
  const o = id && doc(id), d = o?.dati || { nome: "", emoji: "🏖️", traguardo: 0, messo: 0, entro: "", colore: "#f5b400" };
  apriFoglio(id ? "Modifica obiettivo" : "Nuovo obiettivo", `<form id="f-obi"><div class="riga" style="align-items:flex-start"><label class="campo" style="width:90px">Simbolo<input class="in" name="emoji" maxlength="4" value="${e(d.emoji)}" style="text-align:center;font-size:24px"></label><label class="campo" style="flex:1">Nome<input class="in" name="nome" maxlength="40" value="${e(d.nome)}" placeholder="Per esempio: vacanze in Sicilia" required></label></div>
  <div class="riga" style="align-items:flex-start"><label class="campo" style="flex:1">Traguardo<input class="in" name="traguardo" inputmode="decimal" value="${e(centAInput(d.traguardo))}" required></label><label class="campo" style="flex:1">Già messi da parte<input class="in" name="messo" inputmode="decimal" value="${e(centAInput(d.messo))}"></label></div>
  <div class="riga" style="align-items:flex-start"><label class="campo" style="flex:1">Entro<input class="in" type="date" name="entro" value="${e(d.entro)}"></label><label class="campo" style="flex:1">Colore<input class="in" type="color" name="colore" value="${e(d.colore)}" style="height:52px;padding:4px"></label></div>
  ${visScelta(o?.vis || "famiglia")}<div class="riga azioni"><button class="b primo grande" style="flex:1" type="submit">Salva</button>${id ? `<button class="b rosso" type="button" data-elimina>Elimina</button>` : ""}</div></form>`);
  const f = $("#f-obi"); f.onsubmit = (x) => { x.preventDefault(); const t = leggiEuro(f.traguardo.value); if (!t) { brindisi("Scrivi il traguardo"); return; } metti("obiettivo", { nome: f.nome.value.trim(), emoji: f.emoji.value, traguardo: t, messo: leggiEuro(f.messo.value), entro: f.entro.value, colore: f.colore.value }, id, visDa(f)); chiudiFoglio(); ridisegna(); };
  f.querySelector("[data-elimina]")?.addEventListener("click", () => { togli(id); chiudiFoglio(); ridisegna(); });
}
function foglioMetti(id) {
  const o = doc(id); if (!o) return;
  apriFoglio("Metti da parte", `<form id="f-metti"><p><b>${e(o.dati.emoji)} ${e(o.dati.nome)}</b> · ${euro(o.dati.messo)} su ${euro(o.dati.traguardo)}</p><label class="campo">Quanto?<input class="in display e" name="q" inputmode="decimal" placeholder="0,00" required></label><div class="scelte">${[1000, 2000, 5000, 10000].map((c) => `<button type="button" data-q="${c}">${euro(c)}</button>`).join("")}</div><button class="b sole largo grande" type="submit">Aggiungi</button></form>`);
  const f = $("#f-metti"); f.onclick = (x) => { const b = x.target.closest("[data-q]"); if (b) f.q.value = centAInput(+b.dataset.q); };
  f.onsubmit = (x) => { x.preventDefault(); const q = leggiEuro(f.q.value); if (!q) return; const nuovo = o.dati.messo + q; metti("obiettivo", { ...o.dati, messo: nuovo }, id); chiudiFoglio(); brindisi(nuovo >= o.dati.traguardo ? "🎉 Obiettivo raggiunto!" : `Aggiunti ${euro(q)}`); ridisegna(); };
  setTimeout(() => f.q.focus(), 120);
}

/* ================= STATISTICHE ================= */
function vistaStatistiche() {
  const m = meseDi(oggiG()), mesi = Array.from({ length: 6 }, (_, i) => spostaMese(m, i - 5)), dati = mesi.map((x) => ({ m: x, ...totali(x) })), max = Math.max(1, ...dati.flatMap((x) => [x.u, x.e]));
  const t = totali(m), prima = totali(spostaMese(m, -1)), giorno = new Date().getDate(), media = Math.round(t.u / Math.max(1, giorno));
  const diff = prima.u ? Math.round(((t.u - prima.u) / prima.u) * 100) : 0;
  $("#v-statistiche").innerHTML = `<h1 id="t-statistiche">Statistiche</h1>
  <div class="griglia"><div class="carta" style="margin:0"><span class="piccolo">Spendi in media</span><br><b class="importo" style="font:400 28px/1.1 var(--titolo)">${euro(media)}</b><br><span class="piccolo">al giorno, questo mese</span></div><div class="carta" style="margin:0"><span class="piccolo">Rispetto al mese scorso</span><br><b style="font:400 28px/1.1 var(--titolo);color:${diff > 0 ? "var(--uscita)" : "var(--entrata)"}">${prima.u ? (diff > 0 ? "+" : "") + diff + "%" : "—"}</b><br><span class="piccolo">di spese (fino a oggi)</span></div></div>
  <div class="carta" style="margin-top:16px"><h3>Entrate e uscite, ultimi 6 mesi</h3><svg viewBox="0 0 330 170" width="100%" role="img" aria-label="Entrate e uscite">${dati.map((x, i) => { const he = (x.e / max) * 120, hu = (x.u / max) * 120, X = i * 55 + 8; return `<rect x="${X}" y="${135 - he}" width="18" height="${he}" fill="var(--ok)" stroke="var(--k)" stroke-width="2.5"/><rect x="${X + 21}" y="${135 - hu}" width="18" height="${hu}" fill="var(--male)" stroke="var(--k)" stroke-width="2.5"/><text x="${X + 20}" y="152" font-size="12" font-weight="800" text-anchor="middle" fill="currentColor">${MESI[+x.m.slice(5) - 1].slice(0, 3)}</text>`; }).join("")}<line x1="0" y1="135" x2="330" y2="135" stroke="var(--k)" stroke-width="3"/></svg><div class="riga piccolo"><span><i class="punto ok"></i>Entrate</span><span><i class="punto no"></i>Uscite</span></div></div>
  <div class="carta"><h3>Dove vanno i soldi a ${e(MESI[+m.slice(5) - 1])}</h3>${torta(m)}</div>
  <div class="carta"><h3>Le spese più grandi del mese</h3>${nelMese(m).filter((x) => x.dati.tipo === "uscita").sort((a, b) => b.dati.importo - a.dati.importo).slice(0, 5).map(rigaMov).join("") || `<p class="vuoto">Nessuna spesa.</p>`}</div>`;
}

/* ================= CATEGORIE ================= */
function vistaCategorie() {
  $("#v-categorie").innerHTML = `<h1 id="t-categorie">Categorie</h1>${["uscita", "entrata"].map((t) => `<h2>${t === "uscita" ? "Spese" : "Entrate"}</h2><div class="elenco">${categorie(t).map((c) => `<button type="button" class="mov" data-categoria="${e(c.id)}"><span class="em" style="--c:${e(c.dati.colore)}">${e(c.dati.emoji)}</span><span class="tx"><b>${e(c.dati.nome)}</b></span>${ic("dx", 20)}</button>`).join("")}</div>`).join("")}<button class="b primo largo grande" type="button" data-nuova-cat style="margin-top:16px">${ic("piu", 24)} Nuova categoria</button>`;
}
function foglioCat(id) {
  const c = id && doc(id), d = c?.dati || { nome: "", emoji: "🧾", colore: "#16a34a", tipo: "uscita", ordine: 40 };
  apriFoglio(id ? "Modifica categoria" : "Nuova categoria", `<form id="f-cat"><div class="riga" style="align-items:flex-start"><label class="campo" style="width:90px">Simbolo<input class="in" name="emoji" maxlength="4" value="${e(d.emoji)}" style="text-align:center;font-size:24px"></label><label class="campo" style="flex:1">Nome<input class="in" name="nome" maxlength="24" value="${e(d.nome)}" required></label></div>
  <div class="riga" style="align-items:flex-start"><label class="campo" style="flex:1">Per<select class="in" name="tipo"><option value="uscita"${d.tipo === "uscita" ? " selected" : ""}>Spese</option><option value="entrata"${d.tipo === "entrata" ? " selected" : ""}>Entrate</option></select></label><label class="campo" style="flex:1">Colore<input class="in" type="color" name="colore" value="${e(d.colore)}" style="height:52px;padding:4px"></label></div>
  <div class="riga azioni"><button class="b primo grande" style="flex:1" type="submit">Salva</button>${id ? `<button class="b rosso" type="button" data-elimina>Elimina</button>` : ""}</div></form>`);
  const f = $("#f-cat"); f.onsubmit = (x) => { x.preventDefault(); metti("categoria", { nome: f.nome.value.trim(), emoji: f.emoji.value, colore: f.colore.value, tipo: f.tipo.value, ordine: d.ordine }, id, "famiglia"); chiudiFoglio(); ridisegna(); };
  f.querySelector("[data-elimina]")?.addEventListener("click", () => { if (confirm("Eliminare la categoria? I movimenti restano, «Senza categoria».")) { togli(id); chiudiFoglio(); ridisegna(); } });
}

/* ================= FAMIGLIA ================= */
async function vistaFamiglia() {
  const v = $("#v-famiglia"); try { PROFILI = (await api("GET", "/api/profili")).profili; } catch {}
  v.innerHTML = `<h1 id="t-famiglia">Famiglia</h1><p class="sotto">Un solo portafoglio per tutta la casa: ognuno con il suo PIN. Quello che segni «Solo io» lo vedi solo tu.</p>
  <div class="elenco">${PROFILI.map((p) => `<div class="voce"><span class="ic">${p.foto ? `<img src="${e(p.foto)}" alt="" style="width:100%;height:100%;border-radius:10px;object-fit:cover">` : ic("persona")}</span><div class="tx"><b>${e(p.nome)}${p.id === IO?.id ? " (tu)" : ""}</b><small>${p.ruolo === "capo" ? "Gestisce il portafoglio" : "Fa parte della famiglia"}</small></div>${IO?.ruolo === "capo" && p.id !== IO.id ? `<button class="b" type="button" data-togli-p="${e(p.id)}">Togli</button>` : ""}</div>`).join("")}</div>
  ${IO?.ruolo === "capo" ? `<div class="carta" style="margin-top:16px"><h3>Aggiungi qualcuno</h3><p>Crea un codice d’invito: vale 7 giorni e una volta sola. La persona apre Dama Wallet, tocca «Hai un codice d’invito?» e sceglie il suo PIN.</p><div class="riga"><button class="b primo" type="button" data-invito="membro">Codice per un familiare</button><button class="b" type="button" data-invito="capo">Codice per chi gestisce</button></div><div id="codice-inv"></div></div>` : ""}`;
  v.onclick = async (x) => {
    const i = x.target.closest("[data-invito]"), t = x.target.closest("[data-togli-p]");
    if (i) try { const r = await api("POST", "/api/inviti", { ruolo: i.dataset.invito }); $("#codice-inv").innerHTML = `<p class="nota" style="margin-top:12px">Codice: <b style="font:800 26px/1 ui-monospace,Menlo,monospace;letter-spacing:.08em">${e(r.codice)}</b><br>Vale fino al ${new Date(r.scade).toLocaleDateString("it-IT")}.</p>${navigator.share ? `<button class="b sole" type="button" data-manda="${e(r.codice)}">Mandalo</button>` : ""}`; } catch (er) { brindisi(er.message); }
    const m = x.target.closest("[data-manda]"); if (m) try { await navigator.share({ title: "Dama Wallet", text: `Entra nel nostro portafoglio di famiglia su Dama Wallet: https://${HOST} · codice d’invito ${m.dataset.manda}` }); } catch {}
    if (t && confirm("Togliere questo profilo dalla famiglia?")) try { await api("DELETE", "/api/profili/" + t.dataset.togliP); vistaFamiglia(); } catch (er) { brindisi(er.message); }
  };
}

/* ================= ESPORTA ================= */
function vistaEsporta() {
  $("#v-esporta").innerHTML = `<h1 id="t-esporta">Esporta</h1><div class="carta"><h3>Movimenti in un foglio di calcolo</h3><p>Un file CSV che si apre con Excel, Numbers o Google Fogli.</p><div class="riga"><button class="b primo" type="button" data-csv="mese">Questo mese</button><button class="b" type="button" data-csv="tutto">Tutto</button></div></div>
  <div class="carta"><h3>Copia di tutti i tuoi dati</h3><p>Un file con carte, movimenti, budget, scadenze e obiettivi che vedi tu. I dati sono già al sicuro nel cloud con una copia ogni giorno: questa è in più, per te.</p><button class="b" type="button" data-json>Scarica la copia</button></div>`;
}
function scarica(nome, testo, tipo) { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([testo], { type: tipo })); a.download = nome; document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000); }
function csv(tutto) {
  const m = meseDi(oggiG()), l = (tutto ? movimenti() : nelMese(m)).slice().reverse(), q = (s) => `"${String(s ?? "").replace(/"/g, '""')}"`;
  const righe = [["Data", "Tipo", "Importo", "Categoria", "Conto", "Verso", "Nota", "Chi lo vede"].map(q).join(";"), ...l.map((x) => [x.dati.data, x.dati.tipo, (x.dati.tipo === "uscita" ? -x.dati.importo : x.dati.importo) / 100, x.dati.tipo === "giroconto" ? "" : cat(x.dati.categoria).nome, doc(x.dati.conto)?.dati.nome || "", doc(x.dati.verso)?.dati.nome || "", x.dati.nota, x.vis === "io" ? "Solo io" : "Famiglia"].map((v, i) => (i === 2 ? String(v).replace(".", ",") : q(v))).join(";"))];
  scarica(`dama-wallet-${tutto ? "tutto" : m}.csv`, "\ufeff" + righe.join("\r\n"), "text/csv;charset=utf-8");
}

/* ================= CONTROLLA UN LINK (Dama Shield) ================= */
function vistaControlla() {
  $("#v-controlla").innerHTML = `<h1 id="t-controlla">Controlla prima di pagare</h1><p class="sotto">Un link di pagamento, un SMS della banca, un IBAN «nuovo»: lo controlla Dama Shield.</p>
  <div class="carta"><textarea class="in" id="sh-testo" placeholder="Incolla qui il link, il messaggio o l’IBAN" maxlength="6000"></textarea><button class="b primo largo grande" type="button" id="sh-vai" style="margin-top:10px">${ic("scudo", 26)} Controlla</button></div><div id="sh-esito"></div>
  <a class="b largo" href="${SHIELD}" target="_blank" rel="noopener" data-sicuro>Apri Dama Shield</a>`;
  $("#sh-vai").onclick = async () => {
    const t = $("#sh-testo").value.trim(); if (!t) return; let r;
    try { const x = await fetch(SHIELD + "/api/shield/controlla", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ testo: t }), mode: "cors", credentials: "omit" }); r = await x.json(); if (!x.ok) throw 0; }
    catch { const l = analizza(t); r = { ...l, motivi: l.motivi.filter((m) => m.testo).map((m) => m.testo) }; }
    const T = { sicuro: "Nessun pericolo trovato", attenzione: "Attenzione", pericolo: "Pericolo!" }, col = { sicuro: "var(--ok)", attenzione: "var(--forse)", pericolo: "var(--male)" }[r.livello];
    $("#sh-esito").innerHTML = `<div class="carta" style="border-left:14px solid ${col}"><h3>${e(T[r.livello])}</h3><ul class="motivi" style="--colore:${col}">${(r.motivi || []).slice(0, 6).map((m) => `<li>${e(m)}</li>`).join("")}</ul><div class="consigli">${(r.consigli || []).slice(0, 4).map((c) => `<p>${e(c)}</p>`).join("")}</div></div>`;
  };
}

/* ================= ENTRA ================= */
function vistaEntra() {
  const v = $("#v-entra"); if (IO) { vai("#oggi"); return; }
  v.innerHTML = `<div class="ingresso"><img class="logo-grande" src="/img/logo.svg" alt="Dama Wallet"><h1 id="t-entra" style="text-align:center">${ATTIVA ? "Attiva Dama Wallet" : "Entra in Dama Wallet"}</h1>
  <p class="sotto" style="text-align:center">Le tue spese, le carte e i risparmi della famiglia, al sicuro nel cloud di Dama Group.</p>
  ${ATTIVA ? `<form class="carta" id="f-attiva"><p>Primo accesso: crea il profilo di chi gestisce il portafoglio con il codice di attivazione.</p><label class="campo">Codice di attivazione<input class="in" name="codice" autocomplete="off" autocapitalize="characters" required></label><label class="campo">Il tuo nome<input class="in" name="nome" autocomplete="name" maxlength="40" required></label><label class="campo">Scegli un PIN di 6 cifre<input class="in pin" name="pin" inputmode="numeric" pattern="[0-9]{6}" maxlength="6" type="password" autocomplete="new-password" required></label><button class="b primo largo grande" type="submit">Attiva</button></form>`
  : `<form class="carta" id="f-entra"><label class="campo">Il tuo nome<input class="in" name="nome" autocomplete="username" maxlength="40" required></label><label class="campo">PIN<input class="in pin" name="pin" inputmode="numeric" pattern="[0-9]{6}" maxlength="6" type="password" autocomplete="current-password" required></label><button class="b primo largo grande" type="submit">Entra</button>${window.Insieme ? Insieme.piede() : ""}</form>
  <details class="carta"><summary><b>Hai un codice d’invito?</b></summary><form id="f-invito" style="margin-top:12px"><label class="campo">Codice d’invito<input class="in" name="codice" autocomplete="off" autocapitalize="characters" required placeholder="ABCD-EFGH"></label><label class="campo">Il tuo nome<input class="in" name="nome" autocomplete="name" maxlength="40" required></label><label class="campo">Scegli un PIN di 6 cifre<input class="in pin" name="pin" inputmode="numeric" pattern="[0-9]{6}" maxlength="6" type="password" autocomplete="new-password" required></label><button class="b sole largo" type="submit">Entra nella famiglia</button></form></details>`}
  <p class="piede-dama"><b>Dama Wallet</b> · proprietà di Dama Group</p></div>`;
  const invia = (via) => async (x) => { x.preventDefault(); const f = x.target, b = f.querySelector("[type=submit]"); b.disabled = true; try { const r = await api("POST", via, { ...Object.fromEntries(new FormData(f)), tel: window.Insieme?.telefono || "" }); IO = r.io; ATTIVA = false; await entrato(); brindisi(`Ciao ${IO.nome}!`); vai("#oggi"); } catch (er) { brindisi(er.message); b.disabled = false; } };
  $("#f-attiva")?.addEventListener("submit", invia("/api/attiva")); $("#f-entra")?.addEventListener("submit", invia("/api/entra")); $("#f-invito")?.addEventListener("submit", invia("/api/inviti/usa"));
}

/* ================= AVVISI, INSTALLA, ALTRO ================= */
async function vistaAvvisi() {
  let l = []; try { l = (await api("GET", "/api/avvisi")).avvisi; api("POST", "/api/avvisi/letti", {}).catch(() => {}); $("#avvisi-tasto .pallino").hidden = true; } catch {}
  const p = "Notification" in window ? Notification.permission : "no";
  $("#v-avvisi").innerHTML = `<h1 id="t-avvisi">Avvisi</h1><div class="carta"><h3>Notifiche</h3><p>${p === "granted" ? "Attive su questo telefono: budget, scadenze, carte in scadenza, spese insolite e accessi al profilo." : "Attivale per sapere quando una bolletta scade, quando finisci il budget o se c’è una spesa insolita."}</p>${p !== "granted" ? `<button class="b primo" type="button" id="attiva-push">Attiva le notifiche</button>` : `<button class="b" type="button" id="prova-push">Mandami una prova</button>`}<p class="piccolo" style="margin-top:8px">Su iPhone le notifiche funzionano dopo aver messo Dama Wallet nella schermata Home.</p></div>
  ${l.length ? `<div class="elenco">${l.map((a) => `<a class="voce" href="${e(a.link || "#avvisi")}" style="text-decoration:none;color:inherit"><span class="ic">${ic("campana")}</span><span class="tx"><b>${e(a.titolo)}</b><small>${e(a.testo)}</small><small>${e(quando(a.quando))}</small></span></a>`).join("")}</div>` : `<p class="vuoto" style="color:#fff">Nessun avviso.</p>`}`;
  $("#attiva-push")?.addEventListener("click", () => attivaPush()); $("#prova-push")?.addEventListener("click", async () => { try { await attivaPush(true); await api("POST", "/api/push/prova", {}); brindisi("Inviata"); } catch (er) { brindisi(er.message); } });
}
const b64 = (s) => { const p = "=".repeat((4 - (s.length % 4)) % 4), r = atob((s + p).replace(/-/g, "+").replace(/_/g, "/")); return Uint8Array.from([...r].map((c) => c.charCodeAt(0))); };
async function attivaPush(zitto) {
  try {
    if (!("serviceWorker" in navigator) || !("PushManager" in window)) throw new Error("Su questo telefono le notifiche si attivano dopo aver aggiunto l’app alla schermata Home.");
    if ((await Notification.requestPermission()) !== "granted") throw new Error("Le notifiche sono spente nelle impostazioni del telefono.");
    const reg = await navigator.serviceWorker.ready, sub = (await reg.pushManager.getSubscription()) || (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64(PUSH) }));
    await api("POST", "/api/push", { sub: sub.toJSON() }); if (!zitto) { brindisi("Notifiche attive"); vistaAvvisi(); }
  } catch (er) { if (zitto) throw er; brindisi(er.message); }
}
let prontoInstalla = null; addEventListener("beforeinstallprompt", (x) => { x.preventDefault(); prontoInstalla = x; });
function vistaInstalla() {
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  $("#v-installa").innerHTML = `<h1 id="t-installa">Metti Dama Wallet sul telefono</h1><div class="carta">${ios ? `<ol style="margin:0;padding-left:22px;line-height:1.6"><li>Apri questa pagina con <b>Safari</b>.</li><li>Tocca <b>Condividi</b> (il quadrato con la freccia in su).</li><li>Scegli <b>Aggiungi alla schermata Home</b>, poi <b>Aggiungi</b>.</li></ol>` : prontoInstalla ? `<button class="b primo largo grande" type="button" id="installa">Installa Dama Wallet</button>` : `<p>Apri il menu del browser (i tre puntini) e scegli <b>Installa app</b>.</p>`}</div><div class="carta"><h3>Pronta per Apple e Google</h3><p class="piccolo">Dama Wallet è un’app web installabile: icone, schermata d’avvio, notifiche e funzionamento senza rete sono già pronti. Per pubblicarla negli store serve un account sviluppatore Apple o Google di Dama Group.</p></div>`;
  $("#installa")?.addEventListener("click", async () => { prontoInstalla.prompt(); await prontoInstalla.userChoice; prontoInstalla = null; vistaInstalla(); });
}
function vistaAltro() {
  const voci = [["#scadenze", "calendario", "Scadenze e abbonamenti", "Bollette, rate, affitto"], ["#obiettivi", "stella", "Obiettivi", "Il salvadanaio"], ["#statistiche", "grafico", "Statistiche", "Dove vanno i soldi"], ["#categorie", "etichetta", "Categorie", "Le tue voci di spesa"],
    ["#famiglia", "famiglia", "Famiglia", "Chi usa il portafoglio"], ["#controlla", "scudo", "Controlla un pagamento", "Con Dama Shield"], ["#esporta", "scarica", "Esporta", "Excel e copia dei dati"], ["#avvisi", "campana", "Avvisi e notifiche", "Budget, scadenze, spese insolite"],
    ["#profilo", "persona", "Il tuo profilo", "Foto, PIN, telefoni collegati"], ["#colori", "colori", "Colori", "Chiaro, scuro e tavolozze"], ["#installa", "telefono", "Metti l’app sul telefono", "iPhone e Android"], ["/privacy.html", "privacy", "Privacy", "I tuoi dati, spiegati semplice"], ["#esci", "esci", "Esci", "Da questo telefono"]];
  $("#v-altro").innerHTML = `<h1 id="t-altro">Altro</h1><div class="menu">${voci.map(([h, i, t, s]) => `<a class="menu-voce" href="${h}"><span class="ic">${ic(i)}</span><span>${t}<small>${s}</small></span></a>`).join("")}</div><p class="piede-dama"><b>Dama Wallet</b> · proprietà di Dama Group · versione ${VERSIONE}</p>`;
}

/* ================= fogli (finestre dal basso) ================= */
function apriFoglio(titolo, html) {
  let d = $("#foglio"); if (!d) { d = document.createElement("dialog"); d.id = "foglio"; d.className = "fin foglio"; d.innerHTML = `<header><span id="foglio-t"></span><button type="button" class="tondo" data-chiudi aria-label="Chiudi" style="float:right;margin-top:-6px">✕</button></header><div class="dentro"></div>`; document.body.append(d); d.addEventListener("click", (x) => { if (x.target === d || x.target.closest("[data-chiudi]")) d.close(); }); }
  $("#foglio-t").textContent = titolo; $(".dentro", d).innerHTML = html; if (!d.open) d.showModal();
}
const chiudiFoglio = () => $("#foglio")?.close();

/* ================= navigazione e tocchi ================= */
const VISTE = { oggi: vistaOggi, movimenti: vistaMovimenti, carte: vistaCarte, budget: vistaBudget, altro: vistaAltro, scadenze: vistaScadenze, obiettivi: vistaObiettivi, statistiche: vistaStatistiche, categorie: vistaCategorie, famiglia: vistaFamiglia, esporta: vistaEsporta, controlla: vistaControlla, entra: vistaEntra, avvisi: vistaAvvisi, installa: vistaInstalla };
const LIBERE = ["entra", "installa"];
let vistaOra = "";
function mostra() {
  let k = location.hash.slice(1).split("?")[0] || "oggi";
  if (k === "profilo") { history.replaceState(null, "", "#altro"); if (IO) { Insieme.apri("profilo"); Insieme.aggiorna(); } return mostra(); }
  if (k === "colori") { history.replaceState(null, "", "#altro"); Colori.apri(); return mostra(); }
  if (k === "esci") { esci(); return; }
  if (!IO && !LIBERE.includes(k)) k = "entra";
  const v = VISTE[k] ? k : "oggi"; vistaOra = v; $$(".vista").forEach((s) => s.classList.toggle("su", s.id === "v-" + v)); tabs(v); $("#fab").hidden = !IO || ["entra", "installa"].includes(v); $("nav.sotto-barra").hidden = !IO; VISTE[v](); scrollTo(0, 0);
}
function ridisegna() { if (vistaOra && VISTE[vistaOra] && !["entra", "famiglia", "avvisi"].includes(vistaOra)) { const y = scrollY; VISTE[vistaOra](); scrollTo(0, y); } }
addEventListener("hashchange", mostra);
document.addEventListener("click", (x) => {
  const t = (s) => x.target.closest(s);
  let b;
  if ((b = t("[data-nuovo]"))) foglioMov(null, b.dataset.nuovo);
  else if ((b = t("[data-mov]"))) foglioMov(b.dataset.mov);
  else if ((b = t("[data-conto]"))) foglioConto(b.dataset.conto);
  else if (t("[data-nuova-carta]")) foglioConto(null);
  else if ((b = t("[data-budget]"))) foglioBudget(b.dataset.budget);
  else if (t("[data-nuovo-budget]")) foglioBudget(null);
  else if ((b = t("[data-ric]"))) foglioRic(b.dataset.ric);
  else if (t("[data-nuova-ric]")) foglioRic(null);
  else if ((b = t("[data-pagato]"))) pagata(b.dataset.pagato);
  else if ((b = t("[data-obi]"))) foglioObi(b.dataset.obi);
  else if (t("[data-nuovo-obi]")) foglioObi(null);
  else if ((b = t("[data-metti]"))) foglioMetti(b.dataset.metti);
  else if ((b = t("[data-categoria]"))) foglioCat(b.dataset.categoria);
  else if (t("[data-nuova-cat]")) foglioCat(null);
  else if ((b = t("[data-mese]"))) { meseV = spostaMese(meseV, +b.dataset.mese); vistaMovimenti(); }
  else if ((b = t("[data-filtro]"))) { filtro = b.dataset.filtro; vistaMovimenti(); }
  else if ((b = t("[data-csv]"))) csv(b.dataset.csv === "tutto");
  else if (t("[data-json]")) scarica(`dama-wallet-copia-${oggiG()}.json`, JSON.stringify({ app: "Dama Wallet", proprietario: "Dama Group", creato: new Date().toISOString(), dati: [...S.docs.values()].filter((d) => !d.via) }, null, 1), "application/json");
  else if ((b = t("[data-vis]")) && !b.closest("#f-mov")) $$("[data-vis]", b.parentElement).forEach((y) => { y.setAttribute("aria-pressed", String(y === b)); y.setAttribute("aria-checked", String(y === b)); });
});
$("#fab").onclick = () => foglioMov(null, "uscita");
$("#occhio").onclick = () => { const s = document.documentElement.classList.toggle("nascondi"); $("#occhio").setAttribute("aria-pressed", String(s)); try { localStorage.setItem("wallet.nascondi", s ? "1" : "0"); } catch {} };

/* ================= profilo e avvio ================= */
function avatar() {
  const t = $("#io-tasto"); t.innerHTML = IO ? (IO.foto ? `<img src="${e(IO.foto)}" alt="">` : `<b>${e(IO.nome.split(/\s+/).map((x) => x[0]).join("").slice(0, 2).toUpperCase())}</b>`) : ic("persona", 22);
  t.setAttribute("aria-label", IO ? `Il profilo di ${IO.nome}` : "Entra"); $("#avvisi-tasto").hidden = !IO;
}
async function entrato() {
  avatar(); Insieme.entrato(); if (!IO) return; leggiQui(); await sinc(); semina();
  try { PROFILI = (await api("GET", "/api/profili")).profili; } catch {}
  try { const { avvisi } = await api("GET", "/api/avvisi"); $("#avvisi-tasto .pallino").hidden = !avvisi.some((a) => !a.letto); } catch {}
}
async function esci() { try { await api("POST", "/api/esci", {}); } catch {} IO = null; S.docs.clear(); avatar(); Insieme.entrato(); brindisi("Sei uscito"); vai("#entra"); }
async function salvaFoto(dati) {
  let r; try { r = await fetch("/api/foto", { method: dati ? "POST" : "DELETE", headers: { "X-Dama": "1", "Content-Type": "image/jpeg" }, body: dati || undefined, credentials: "same-origin" }); } catch { throw new Error("Sei senza connessione: riprova dopo."); }
  const o = await r.json().catch(() => ({})); if (!r.ok) throw new Error(o.errore || "La foto non è stata salvata"); IO.foto = o.foto; avatar();
}
Insieme.prepara({
  app: "wallet", nome: "Dama Wallet", indirizzo: HOST, segreto: "PIN", chi: "Il tuo nome", sorelle: ["dama-shield.up.railway.app", "app-production-4073aa21.up.railway.app", "dama-home.up.railway.app", "dama-work-production.up.railway.app", "stelvio-production.up.railway.app", "alfanauti-club.up.railway.app"],
  io: () => (IO ? { nome: IO.nome, ruolo: IO.ruolo === "capo" ? "Gestisce il portafoglio" : "Famiglia", foto: IO.foto, colore: IO.colore } : null),
  api, foto: { salva: salvaFoto, togli: () => salvaFoto(null) }, dice: brindisi, esci, rientrato: () => vai("#entra"),
  cambia: (vecchio, nuovo) => api("POST", "/api/pin", { vecchio, nuovo }), profili: () => PROFILI.map((p) => ({ id: p.id, nome: p.nome })),
  righe: () => [{ ic: "persona", t: "Famiglia", s: "Chi usa il portafoglio", fai: () => vai("#famiglia") }],
});
Colori.collega({ salva: () => {} });
$("#io-tasto").onclick = () => { if (IO) { Insieme.apri("profilo"); Insieme.aggiorna(); } else vai("#entra"); };
$("#avvisi-tasto").onclick = () => vai("#avvisi");
if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => {});
document.addEventListener("visibilitychange", () => { if (!document.hidden) sinc(); });
setInterval(() => { if (!document.hidden) sinc(); }, 20000);
addEventListener("online", () => sinc());
(async () => {
  try { const r = await api("GET", "/api/io"); IO = r.io || null; PUSH = r.push || ""; ATTIVA = !!r.attiva; } catch {}
  await entrato(); mostra();
})();
