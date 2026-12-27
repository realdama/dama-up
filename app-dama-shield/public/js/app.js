/* Dama Shield · l'app. Controlli anche senza rete (motore.js), profilo facoltativo, gestione per chi amministra. */
import { analizza, analizzaPassword, analizzaLink, contieneCarta, generaPassword, DAMA } from "./motore.js";
import { controllaFile } from "./file.js";
import { foglioTesto, vistaSoccorso as soccorso } from "./soccorso.js";
import { quante, vistaPalestra as palestra } from "./palestra.js";

export const HOST = "dama-shield.up.railway.app";
const VERSIONE = "1.2.1";
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const e = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const quando = (t) => { if (!t) return ""; const d = new Date(t), m = Math.round((Date.now() - t) / 6e4); return m < 2 ? "adesso" : m < 60 ? `${m} minuti fa` : m < 1440 ? `oggi alle ${d.toLocaleTimeString("it-IT", { hour: "2-digit", minute: "2-digit" })}` : d.toLocaleDateString("it-IT", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }); };
const P = {
  scudo: '<path d="M12 3 5 5.5V11c0 5 3 8.3 7 10 4-1.7 7-5 7-10V5.5z"/><path d="m9 11.7 2.2 2.3L15.3 9.5"/>', chiave: '<circle cx="8" cy="15" r="4.5"/><path d="M11.3 11.7 20 3m-3.5 3.5 3 3M14 9l2 2"/>',
  qr: '<path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4z"/><path d="M14 14h2v2h-2zM18 14h2M14 18v2M18 18h2v2"/>', megafono: '<path d="M3 11v2a1 1 0 0 0 1 1h2l5 4V6L6 10H4a1 1 0 0 0-1 1z"/><path d="M15 8.5a5 5 0 0 1 0 7M18 6a8.5 8.5 0 0 1 0 12"/>',
  altro: '<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>', lista: '<path d="M9 6h11M9 12h11M9 18h11"/><path d="m3.5 6 1.2 1.2L7 5M3.5 12l1.2 1.2L7 11M3.5 18l1.2 1.2L7 17"/>',
  allarme: '<path d="M12 3 2 20h20z"/><path d="M12 10v4M12 17.5v.5"/>', app: '<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/>',
  ingranaggio: '<circle cx="12" cy="12" r="3.2"/><path d="M12 2.5v3M12 18.5v3M4.2 6.7l2.2 2M17.6 15.3l2.2 2M2.5 12h3M18.5 12h3M4.2 17.3l2.2-2M17.6 8.7l2.2-2"/>', persona: '<circle cx="12" cy="8" r="4"/><path d="M4.5 21c.6-4.5 3.5-7 7.5-7s6.9 2.5 7.5 7"/>',
  colori: '<path d="M12 3a9 9 0 1 0 0 18c1.5 0 2-1 1.5-2.2-.6-1.5.4-2.8 2-2.8H18a3 3 0 0 0 3-3c0-5.5-4-10-9-10z"/><circle cx="7.5" cy="12" r="1"/><circle cx="10" cy="7.7" r="1"/><circle cx="15" cy="7.7" r="1"/>', campana: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.9 1.9 0 0 0 3.4 0"/>',
  telefono: '<rect x="6" y="2.5" width="12" height="19" rx="2.5"/><path d="M10.5 18.5h3"/>', privacy: '<rect x="5" y="10" width="14" height="10" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>', esci: '<path d="M14 4H6a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h8M10 12h11m-4-4 4 4-4 4"/>',
  file: '<path d="M14 2.5H7A2.5 2.5 0 0 0 4.5 5v14A2.5 2.5 0 0 0 7 21.5h10a2.5 2.5 0 0 0 2.5-2.5V8z"/><path d="M14 2.5V8h5.5M8.5 13h7M8.5 17h5"/>', lente: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5"/>',
  orologio: '<circle cx="12" cy="12" r="9.5"/><path d="M12 7v5l3.5 2"/>', scatola: '<path d="M3.5 7.5 12 3l8.5 4.5v9L12 21l-8.5-4.5z"/><path d="M3.5 7.5 12 12l8.5-4.5M12 12v9"/>', musica: '<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>',
  radar: '<circle cx="12" cy="12" r="9.5"/><circle cx="12" cy="12" r="5.5"/><path d="M12 12 18.5 5.5"/>', play: '<path d="M7 4.5v15l12-7.5z"/>', stop: '<rect x="6" y="6" width="12" height="12" rx="2"/>', dx: '<path d="m9 5 7 7-7 7"/>', cestino: '<path d="M4 7h16M9 7V4.5h6V7M6.5 7l1 13h9l1-13"/>', torna: '<path d="M9 14 4 9l5-5"/><path d="M4 9h11a5 5 0 0 1 0 10h-3"/>',
  ok: '<circle cx="12" cy="12" r="9.5"/><path d="m7.5 12.3 3 3 6-6.3"/>', forse: '<path d="M12 3 2 20h20z"/><path d="M12 10v4M12 17.5v.5"/>', male: '<circle cx="12" cy="12" r="9.5"/><path d="m8.5 8.5 7 7m0-7-7 7"/>', occhio: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  soccorso: '<circle cx="12" cy="12" r="9.5"/><circle cx="12" cy="12" r="4"/><path d="m5.3 5.3 3.9 3.9M14.8 14.8l3.9 3.9M18.7 5.3l-3.9 3.9M9.2 14.8l-3.9 3.9"/>', carta: '<rect x="2.5" y="5" width="19" height="14" rx="2.5"/><path d="M2.5 10h19M6.5 15h4"/>', soldi: '<rect x="2.5" y="6" width="19" height="12" rx="2"/><circle cx="12" cy="12" r="2.8"/><path d="M6 9.5v5M18 9.5v5"/>',
  link: '<path d="M10 13.5a4 4 0 0 0 5.7.4l3.2-3.2a4 4 0 0 0-5.7-5.7l-1.6 1.6"/><path d="M14 10.5a4 4 0 0 0-5.7-.4l-3.2 3.2a4 4 0 0 0 5.7 5.7l1.6-1.6"/>', cornetta: '<path d="M6.5 3.5h3l1.500 4-2 1.500a11 11 0 0 0 6 6l1.500-2 4 1.500v3a2 2 0 0 1-2.200 2A17.500 17.500 0 0 1 4.500 5.700a2 2 0 0 1 2-2.200z"/>', documento: '<rect x="2.5" y="5" width="19" height="14" rx="2.5"/><circle cx="8" cy="11" r="2.2"/><path d="M4.800 16c.5-1.800 1.700-2.600 3.200-2.600s2.700.8 3.200 2.600M14.500 10h4M14.500 14h4"/>',
  bersaglio: '<circle cx="12" cy="12" r="9.5"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>', copia: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>', condividi: '<path d="M12 3v12M8 7l4-4 4 4M5 12v7a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-7"/>', posta: '<rect x="2.5" y="5" width="19" height="14" rx="2.5"/><path d="m3.500 7 8.500 6.500L20.500 7"/>',
};
const ic = (n, s = 24, w = 2.3) => `<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[n] || P.altro}</svg>`;

let IO = null, ATTIVA = false, PUSH = "", PROFILI = [];

/* ---------------- collegamento col server ---------------- */
async function api(metodo, via, corpo) {
  let r; try { r = await fetch(via, { method: metodo, credentials: "same-origin", headers: { "X-Dama": "1", ...(corpo !== undefined ? { "Content-Type": "application/json" } : {}) }, body: corpo !== undefined ? JSON.stringify(corpo) : undefined }); }
  catch { throw new Error("Sei senza connessione: riprova quando torna la rete."); }
  const o = await r.json().catch(() => ({})); if (!r.ok) { const x = new Error(o.errore || "Qualcosa non è andato: riprova."); x.stato = r.status; x.dati = o; throw x; } return o;
}
function brindisi(t) { $(".brindisi")?.remove(); const d = document.createElement("div"); d.className = "brindisi"; d.setAttribute("role", "status"); d.textContent = t; document.body.append(d); setTimeout(() => d.remove(), 3200); }
const ATTREZZI = { $, e, ic, brindisi, vai: (h) => vai(h), get MEM() { return MEM; } };
const vai = (h) => { if (location.hash !== h) location.hash = h; else mostra(); };

/* ---------------- barra in basso ---------------- */
const TABS = [["protezione", "Protezione", "scudo"], ["controlla", "Controlla", "lente"], ["qr", "QR", "qr"], ["file", "File", "file"], ["altro", "Altro", "altro"]];
const PADRE = { password: "controlla", segnala: "controlla", allerta: "controlla", quarantena: "protezione", storia: "protezione", sicurezza: "protezione", soccorso: "protezione", palestra: "controlla" };
function tabs(att) { const su = PADRE[att] || (TABS.some((t) => t[0] === att) ? att : "altro"); $("#tabs").innerHTML = TABS.map(([k, n, i]) => `<a class="tab" href="#${k}"${su === k ? ' aria-current="page"' : ""}>${ic(i, 24)}<span>${n}</span></a>`).join(""); }

/* ---------------- verdetto ---------------- */
const TITOLI = { sicuro: ["Nessun pericolo trovato", "Non vediamo segnali di truffa"], attenzione: ["Attenzione", "Ci sono segnali sospetti"], pericolo: ["Pericolo!", "Sembra proprio una truffa"] };
const TIPI = { link: "link", messaggio: "messaggio", numero: "numero di telefono", iban: "IBAN", password: "password", file: "file", mittente: "mittente di un’email", cripto: "portafoglio di criptovalute", carta: "numero di carta" };
function verdetto(r, azioni = true) {
  const [t, s] = TITOLI[r.livello] || TITOLI.attenzione, icona = { sicuro: "ok", attenzione: "forse", pericolo: "male" }[r.livello];
  const sub = r.trovati ? [...r.trovati.link.map((x) => [x, x.host || "link"]), ...r.trovati.numeri.map((x) => [x, x.numero]), ...r.trovati.iban.map((x) => [x, "IBAN " + (x.paese || "")])] : [];
  const motivi = (r.motivi || []).filter(Boolean);
  return `<div class="verdetto ${e(r.livello)}" role="status" aria-live="polite">
  <div class="testa">${ic(icona, 54, 2.6)}<div><b>${e(r.codice && r.livello === "sicuro" ? "È un codice personale" : t)}</b><span>${e(r.codice && r.livello === "sicuro" ? "Non darlo a nessuno" : s)}${TIPI[r.tipo] ? ` · ${e(TIPI[r.tipo])}` : ""}</span></div></div>
  <div class="corpo"><div class="metro" aria-label="Rischio ${r.punteggio} su 100"><i style="width:${Math.max(4, r.punteggio)}%"></i></div>
  ${r.schema ? `<div class="schema"><small>Somiglia a</small><b>${e(r.schema.nome)}</b><p>${e(r.schema.spiega)}</p></div>` : ""}
  ${r.dama ? `<p class="nota"><b>${e(r.dama)}</b> è un’app ufficiale di Dama Group.</p>` : r.ufficiale ? `<p class="nota">${r.tipo === "mittente" ? "L’indirizzo" : "Il sito"} è quello ufficiale di <b>${e(r.ufficiale)}</b>.</p>` : ""}
  ${motivi.length ? `<h3>Che cosa abbiamo visto</h3><ul class="motivi">${motivi.map((m) => `<li>${e(m)}</li>`).join("")}</ul>` : ""}
  ${sub.length ? `<h3>Dentro al messaggio</h3>${sub.map(([x, n]) => `<div class="mini ${e(x.livello)}"><i class="bollo"></i><div><b>${e(TITOLI[x.livello]?.[0] || "")}</b><br><code>${e(n)}</code></div></div>`).join("")}` : ""}
  ${(r.consigli || []).length ? `<h3 style="margin-top:14px">Cosa fare</h3><div class="consigli">${r.consigli.map((c) => `<p>${e(c)}</p>`).join("")}</div>` : ""}
  ${r.quarantena ? `<p class="nota" style="margin-top:12px">${ic("scatola", 18)} Messo in <a href="#quarantena">quarantena</a> su questo telefono.</p>` : ""}
  ${azioni ? azioniVerdetto(r) : ""}
  </div></div>`;
}
function azioniVerdetto(r) {
  const link = r.tipo === "link" && /^https?:\/\//i.test(r.input || "") ? r.input : "";
  const apri = !link ? "" : r.livello === "sicuro" && /^https:/i.test(link) ? `<a class="b primo" href="${e(link)}" target="_blank" rel="noopener noreferrer" data-sicuro>Apri il link</a>`
    : r.livello === "attenzione" ? `<a class="b" href="${e(link)}" target="_blank" rel="noopener noreferrer" data-rischio="${PROT.blocca ? 1 : 0}">Apri comunque</a>`
    : r.livello === "pericolo" && !PROT.blocca ? `<a class="b rosso" href="${e(link)}" target="_blank" rel="noopener noreferrer" data-rischio="1">Apri comunque</a>` : "";
  const bloccato = link && r.livello === "pericolo" && PROT.blocca ? `<p class="nota forte" style="margin-top:12px"><b>Link bloccato.</b> Dama Shield non lo apre. Se sei sicuro che sia affidabile puoi togliere il blocco in <a href="#protezione">Protezione</a>.</p>` : "";
  return `${bloccato}<div class="riga" style="margin-top:14px">${apri}${r.livello !== "sicuro" ? `<a class="b sole" href="#segnala" data-prefill>Segnala</a>` : ""}${navigator.share ? `<button class="b" type="button" data-condividi>Avvisa qualcuno</button>` : ""}</div>${r.livello === "pericolo" && r.tipo !== "file" ? `<a class="aiuto" href="#soccorso">${ic("soccorso", 24)}<span><b>Hai già risposto o pagato?</b> Ti dico cosa fare adesso.</span></a>` : ""}`;
}
/** il risultato locale ha la stessa forma di quello del server */
const comeServer = (r) => ({ ...r, motivi: (r.motivi || []).filter((m) => m.testo).map((m) => m.testo), trovati: r.trovati ? { link: r.trovati.link.map(comeServer), numeri: r.trovati.numeri.map(comeServer), iban: r.trovati.iban.map(comeServer) } : undefined });

/* ================= MEMORIA DEL TELEFONO: protezioni, cronologia, quarantena (non escono dal telefono) ================= */
const GIORNO = 864e5;
const MEM = { leggi(k, d) { try { const v = JSON.parse(localStorage.getItem(k)); return v ?? d; } catch { return d; } }, scrivi(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} } };
const PROTEZIONI = [
  ["auto", "Scansione automatica", "Quando apri l’app ricontrolla il telefono, se l’ultima scansione è di più di 12 ore fa."],
  ["blocca", "Blocca i link pericolosi", "Niente tasto «Apri» per i link pericolosi; per quelli sospetti chiede conferma."],
  ["quarantena", "Quarantena automatica", "Link, messaggi, QR e file pericolosi finiscono in quarantena, così te li ricordi."],
  ["storia", "Ricorda i controlli", "La cronologia dei controlli resta su questo telefono, per ricontrollarli quando vuoi."],
  ["appunti", "Controlla anche gli appunti", "Durante «Scansiona ora» guarda quello che hai copiato. Si legge solo qui e non si salva."],
];
let PROT = { auto: true, blocca: true, quarantena: true, storia: true, appunti: false, ...MEM.leggi("shield.protezioni", {}) };
const TIPO_IC = { link: "link", messaggio: "megafono", numero: "cornetta", iban: "soldi", file: "file", qr: "qr", mittente: "posta", cripto: "soldi" };
const ORIGINI = { controlla: "Controllo", qr: "QR", file: "File", appunti: "Appunti" };
function registra(r, testo, origine) {
  if (!r || !r.livello || r.tipo === "vuoto" || r.tipo === "carta") return;
  const voce = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), quando: Date.now(), origine, tipo: r.tipo, livello: r.livello, testo: String(testo || "").slice(0, 600), motivo: String((r.motivi || [])[0] || "").slice(0, 200), host: r.host || "", nome: r.nome || "", sha256: r.sha256 || "" };
  if (PROT.storia && origine !== "appunti") { const l = MEM.leggi("shield.storia", []); l.unshift(voce); MEM.scrivi("shield.storia", l.slice(0, 150)); }
  if (r.livello === "pericolo" && PROT.quarantena) { const q = MEM.leggi("shield.quarantena", []).filter((x) => x.testo !== voce.testo || x.sha256 !== voce.sha256); q.unshift(voce); MEM.scrivi("shield.quarantena", q.slice(0, 100)); r.quarantena = true; }
}
document.addEventListener("click", (x) => { const a = x.target.closest('[data-rischio="1"]'); if (a && !confirm("Dama Shield ha trovato segnali di pericolo in questo link. Vuoi aprirlo lo stesso?")) x.preventDefault(); });

const piede = () => `<div class="piede-dama">${window.Gruppo?.riga() || "App di proprietà di Dama Group"}<span>Dama Shield, versione ${VERSIONE}</span></div>`;

/* ================= PROTEZIONE: lo scudo e la scansione (solo controlli veri) ================= */
const SCUDO = `<img class="guardia" src="/img/marchio/mr-dama.webp" alt="" width="129" height="208">`;
const FUMETTO = { ok: "Tutto a posto. Resto di guardia io.", forse: "Sistemiamo le ultime cose, ci vuole un attimo.", male: "Fermo! Guarda subito qui sotto.", mai: "Piacere, sono Mr Dama. Facciamo il primo controllo?", gira: "Un attimo, sto guardando dappertutto." }, SEGNO = { ok: "ok", forse: "forse", male: "male", mai: "radar", gira: "radar" };
const STATI_P = { ok: ["Protetto", "Nessun problema trovato"], forse: ["Da sistemare", "Qualcosa si può migliorare"], male: ["A rischio", "C’è un problema da risolvere subito"], mai: ["Prima scansione", "Controlliamo il telefono in pochi secondi"], gira: ["Scansione…", "Controllo in corso"] };
const statoDi = (l) => (l.some((x) => x.stato === "male") ? "male" : l.some((x) => x.stato === "forse") ? "forse" : "ok");
const esito = (stato, testo, azione) => ({ stato, testo, azione });
const numV = (re) => { const m = navigator.userAgent.match(re); return m ? parseInt(m[1], 10) : 0; };
/** la versione «di adesso» stimata dal calendario di uscita (Chrome e Firefox escono ogni 4-5 settimane) */
const versioneAttesa = (v0, giorno0, giorni) => v0 + Math.floor((Date.now() - Date.parse(giorno0)) / GIORNO / giorni);
async function controlloSistema() {
  const ua = navigator.userAgent, ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1), vecchi = [], nomi = [];
  let android = 0; try { if (navigator.userAgentData?.platform === "Android") android = parseInt((await navigator.userAgentData.getHighEntropyValues(["platformVersion"])).platformVersion, 10) || 0; } catch {}
  if (!android && /Android/.test(ua)) { const a = numV(/Android (\d+)/); if (a && a !== 10) android = a; } // Chrome scrive sempre «Android 10»: da solo non vuol dire niente
  const chrome = numV(/(?:Chrome|CriOS)\/(\d+)/), firefox = numV(/(?:Firefox|FxiOS)\/(\d+)/), safari = /(?:Chrome|CriOS|FxiOS|EdgiOS|Edg|OPR|Firefox)\//.test(ua) ? 0 : numV(/Version\/(\d+)/);
  if (ios) { const v = Math.max(numV(/OS (\d+)_\d+/), safari >= 26 ? safari : 0); if (v) { nomi.push(`iOS ${v}`); if (v < 17) vecchi.push(`iOS ${v} non riceve più gli aggiornamenti di sicurezza: aggiorna da Impostazioni › Generali › Aggiornamento software`); } }
  if (android) { nomi.push(`Android ${android}`); if (android < 13) vecchi.push(`Android ${android} è una versione vecchia: guarda in Impostazioni › Sistema › Aggiornamenti`); }
  if (chrome) { nomi.push(`Chrome ${chrome}`); if (chrome < versioneAttesa(120, "2023-12-05", 31.7) - 10) vecchi.push(`Chrome ${chrome} è vecchio di più di un anno: aggiornalo dal Play Store o dall’App Store`); }
  else if (firefox) { nomi.push(`Firefox ${firefox}`); if (firefox < versioneAttesa(120, "2023-11-21", 28.5) - 20) vecchi.push(`Firefox ${firefox} è molto vecchio: aggiornalo`); }
  else if (safari) { nomi.push(`Safari ${safari}`); if (!ios && safari < 17) vecchi.push(`Safari ${safari} è vecchio: aggiorna il Mac`); }
  if (vecchi.length) return esito("forse", vecchi.join(". ") + ".");
  return nomi.length ? esito("ok", `${nomi.join(" e ")}: nessuna versione vecchia. Tieni accesi gli aggiornamenti automatici.`) : esito("info", "Non riesco a leggere la versione del sistema: tieni accesi gli aggiornamenti automatici.");
}
const CONTROLLI = [
  ["Connessione protetta", async () => (isSecureContext ? esito("ok", "Dama Shield usa una connessione cifrata: nessuno in mezzo può leggere o cambiare i controlli.") : esito("male", "La connessione non è cifrata: apri Dama Shield dall’indirizzo https."))],
  ["Motore antitruffa aggiornato", async () => { try { const r = await fetch("/version.json", { cache: "no-store" }), v = (await r.json()).versione; return v === VERSIONE ? esito("ok", `Versione ${VERSIONE}, la più recente.`) : esito("forse", `C’è la versione ${v}: tocca Aggiorna.`, ["#aggiorna", "Aggiorna"]); } catch { return esito("info", "Senza rete: uso il motore salvato sul telefono, che funziona lo stesso."); } }],
  ["Blocco del telefono", async () => { try { if (!window.PublicKeyCredential?.isUserVerifyingPlatformAuthenticatorAvailable) return esito("info", "Questo browser non lo dice: controlla di avere un codice di blocco e Face ID o impronta.", ["#sicurezza", "Come si fa"]); return (await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable()) ? esito("ok", "Il telefono ha un blocco con verifica (Face ID, impronta o codice): chi lo trova non entra.") : esito("forse", "Non risulta un blocco con Face ID, impronta o codice: attivalo nelle impostazioni.", ["#sicurezza", "Come si fa"]); } catch { return esito("info", "Non riesco a saperlo: controlla di avere un codice di blocco."); } }],
  ["Sistema e browser aggiornati", controlloSistema],
  ["Funziona anche senza rete", async () => (navigator.serviceWorker?.controller ? esito("ok", "Il motore è salvato sul telefono: i controlli funzionano anche senza internet.") : esito("info", "Dalla prossima apertura i controlli funzioneranno anche senza internet."))],
  ["App ufficiali Dama", async () => { try { const { app } = await api("GET", "/api/shield/stato"), l = app.filter((a) => a.ok !== null), giu = l.filter((a) => !a.ok); if (!l.length) return esito("info", "Il controllo delle app è appena partito: riprova tra un minuto."); const su = l.length - giu.length; return giu.length ? esito("info", `${su} app su ${l.length} ${su === 1 ? "risponde" : "rispondono"}. ${giu.length === 1 ? "Adesso non risponde" : "Adesso non rispondono"}: ${giu.map((a) => a.nome).join(", ")}.`, ["#app", "Vedi le app"]) : esito("ok", l.length === 1 ? "L’app di Dama Group controllata è accesa e risponde all’indirizzo ufficiale." : `Tutte le ${l.length} app di Dama Group sono accese e rispondono all’indirizzo ufficiale.`, ["#app", "Vedi le app"]); } catch { return esito("info", "Senza rete non posso controllarle adesso."); } }],
  ["Allarmi sul telefono", async () => { if (!("Notification" in window)) return esito("info", /iPhone|iPad/.test(navigator.userAgent) ? "Su iPhone gli allarmi arrivano dopo aver messo Dama Shield nella schermata Home." : "Questo browser non ha le notifiche.", ["#installa", "Come si fa"]); const p = Notification.permission; return p === "granted" ? esito("ok", "Gli allarmi arrivano anche ad app chiusa.") : p === "denied" ? esito("forse", "Le notifiche sono bloccate: riattivale nelle impostazioni del telefono per ricevere gli allarmi.") : esito("info", "Attivale per sapere subito di truffe e problemi.", [IO ? "#avvisi" : "#entra", IO ? "Attiva" : "Entra per attivarle"]); }],
  ["App nella schermata Home", async () => (matchMedia("(display-mode: standalone)").matches || navigator.standalone ? esito("ok", "Dama Shield si apre come un’app, sempre a portata di mano.") : esito("info", "Mettila nella schermata Home: la apri con un tocco e ricevi gli allarmi.", ["#installa", "Come si fa"]))],
  ["Lista di sicurezza", async () => { const d = MEM.leggi("shield.lista", {}), n = LISTA.filter(([k]) => d[k]).length; return n >= 10 ? esito("ok", `Hai fatto ${n} cose su ${LISTA.length}. Benissimo.`, ["#sicurezza", "Apri la lista"]) : esito("forse", `Hai fatto ${n} cose su ${LISTA.length}: con le altre fermi quasi tutte le truffe.`, ["#sicurezza", "Completa la lista"]); }],
  ["Quarantena", async () => { const n = MEM.leggi("shield.quarantena", []).length; return n ? esito("info", `${n} ${n === 1 ? "minaccia fermata" : "minacce fermate"}: decidi tu se cancellarle.`, ["#quarantena", "Apri la quarantena"]) : esito("ok", "Vuota: nessuna minaccia in sospeso."); }],
  ["Ultimi 30 giorni", async () => { const l = MEM.leggi("shield.storia", []).filter((x) => Date.now() - x.quando < 30 * GIORNO), p = l.filter((x) => x.livello === "pericolo").length, a = l.filter((x) => x.livello === "attenzione").length; return p || a ? esito("info", `Hai fatto ${l.length} controlli: ${p} pericolosi e ${a} sospetti fermati in tempo.`, ["#storia", "Cronologia"]) : esito("ok", l.length ? `${l.length} controlli, nessuna minaccia.` : "Nessuna minaccia trovata."); }],
];
let scansioneInCorso = false, esitiOra = [], controlloOra = "";
const rigaAttesa = (t) => `<div class="esito attesa" id="es-attesa"><span class="bollo-e">${ic("radar", 20)}</span><div><b>${e(t)}</b><small>Controllo…</small></div></div>`;
async function scansiona(gesto) {
  if (scansioneInCorso) return; scansioneInCorso = true; esitiOra = []; controlloOra = "";
  // gli appunti si leggono subito, finché vale il tocco su «Scansiona ora»
  let appunti = null;
  if (gesto && PROT.appunti && navigator.clipboard?.readText) appunti = Promise.race([navigator.clipboard.readText(), new Promise((_, no) => setTimeout(() => no(new Error("tempo")), 9000))]).catch(() => null);
  const esiti = esitiOra;
  const lista = [...CONTROLLI, ...(PROT.appunti ? [["Appunti", async () => { const t = appunti ? ((await appunti) || "").trim() : null; if (t === null) return esito("info", gesto ? "Non ho il permesso di leggere gli appunti: puoi incollare tu nella scheda Controlla." : "Tocca «Scansiona ora» per controllare anche quello che hai copiato."); if (!t) return esito("ok", "Negli appunti non c’è niente."); const r = comeServer(analizza(t.slice(0, 6000))); registra(r, t, "appunti"); return r.livello === "pericolo" ? esito("male", `Hai copiato ${TIPI[r.tipo] ? "un " + TIPI[r.tipo] : "qualcosa"} pericoloso: ${r.motivi[0] || ""} Non aprirlo e non mandarlo a nessuno.`, ["#quarantena", "Quarantena"]) : r.livello === "attenzione" ? esito("forse", `Quello che hai copiato è sospetto: ${r.motivi[0] || ""}`, ["#controlla?t=" + encodeURIComponent(t.slice(0, 1500)), "Vedi il controllo"]) : esito("ok", "Quello che hai copiato non ha segnali di truffa."); }]] : [])];
  if ($("#scudo")) { $("#scudo").className = "scudo-grande gira"; dice("gira"); $("#sc-titolo").textContent = STATI_P.gira[0]; $("#scansiona").disabled = true; $("#sc-esiti").innerHTML = `<div class="carta esiti" id="es-lista"></div>`; }
  for (const [t, fai] of lista) {
    controlloOra = t; $("#es-lista")?.insertAdjacentHTML("beforeend", rigaAttesa(t));
    const so = $("#sc-sotto"); if (so) so.textContent = `${esiti.length + 1} di ${lista.length}: ${t}`;
    let x; try { x = await fai(); } catch { x = esito("info", "Non sono riuscito a controllarlo."); } x.t = t; esiti.push(x); controlloOra = "";
    const a = $("#es-attesa"); if (a) a.outerHTML = rigaEsito(x); await new Promise((ok) => setTimeout(ok, 160));
  }
  const ris = { quando: Date.now(), esiti }; MEM.scrivi("shield.scansione", ris); scansioneInCorso = false;
  if ($("#scudo")) { const st = statoDi(esiti); $("#scudo").className = "scudo-grande " + st; dice(st); $("#sc-titolo").textContent = STATI_P[st][0]; $("#sc-sotto").textContent = `${STATI_P[st][1]}: ${esiti.filter((x) => x.stato === "ok").length} controlli su ${esiti.length} a posto`; $("#scansiona").disabled = false; navigator.vibrate?.(st === "ok" ? 40 : [60, 60, 60]); }
}
const dice = (st) => { $("#sc-dice").textContent = FUMETTO[st]; $("#sc-segno").innerHTML = ic(SEGNO[st], 30, 3); };
const IC_ESITO = { ok: "ok", forse: "forse", male: "male", info: "radar" };
const rigaEsito = (x) => `<div class="esito ${x.stato}"><span class="bollo-e">${ic(IC_ESITO[x.stato] || "radar", 20)}</span><div><b>${e(x.t)}</b><small>${e(x.testo)}</small>${x.azione ? `<a href="${e(x.azione[0])}">${e(x.azione[1])} ›</a>` : ""}</div></div>`;
function vistaProtezione() {
  const ult = MEM.leggi("shield.scansione", null), st = ult?.esiti?.length ? statoDi(ult.esiti) : "mai", [t, s] = STATI_P[scansioneInCorso ? "gira" : st];
  const q = MEM.leggi("shield.quarantena", []).length, storia = MEM.leggi("shield.storia", []), fermate = storia.filter((x) => x.livello === "pericolo" && Date.now() - x.quando < 30 * GIORNO).length, lista = MEM.leggi("shield.lista", {}), nl = LISTA.filter(([k]) => lista[k]).length;
  $("#v-protezione").innerHTML = `<h1 id="t-protezione" class="sr">Protezione</h1>
  <div class="scudo-grande ${scansioneInCorso ? "gira" : st}" id="scudo"><p class="dice" id="sc-dice">${e(FUMETTO[scansioneInCorso ? "gira" : st])}</p><div class="anello"><div class="radar"></div>${SCUDO}<i class="segno-s" id="sc-segno">${ic(SEGNO[scansioneInCorso ? "gira" : st], 30, 3)}</i></div><b id="sc-titolo">${t}</b><span id="sc-sotto">${ult ? `${e(s)} · ultima scansione ${e(quando(ult.quando))}` : e(s)}</span><button class="b sole grande" type="button" id="scansiona"${scansioneInCorso ? " disabled" : ""}>${ic("radar", 26)} Scansiona ora</button></div>
  <div id="sc-esiti">${scansioneInCorso ? `<div class="carta esiti" id="es-lista">${esitiOra.map(rigaEsito).join("")}${controlloOra ? rigaAttesa(controlloOra) : ""}</div>` : ult?.esiti?.length ? `<details class="carta esiti"${st !== "ok" ? " open" : ""}><summary><b>Risultati dell’ultima scansione</b></summary>${ult.esiti.map(rigaEsito).join("")}</details>` : ""}</div>
  <a class="aiuto grande" href="#soccorso">${ic("soccorso", 34)}<span><b>Mi serve aiuto adesso</b> Ti hanno truffato o ti stanno chiamando? Cosa fare, passo per passo.</span></a>
  <div class="tessere"><a class="tessera" href="#quarantena"><span class="ic">${ic("scatola")}</span><b>${q}</b><small>In quarantena</small></a><a class="tessera" href="#storia"><span class="ic">${ic("orologio")}</span><b>${fermate}</b><small>Minacce fermate in 30 giorni</small></a><a class="tessera" href="#file"><span class="ic">${ic("file")}</span><b>File</b><small>Controlla un allegato</small></a><a class="tessera" href="#sicurezza"><span class="ic">${ic("lista")}</span><b>${nl}/${LISTA.length}</b><small>Lista di sicurezza</small></a></div>
  <h2>Protezioni</h2><div class="carta" style="padding:4px 2px">${PROTEZIONI.map(([k, n, d]) => `<label class="spunta interr"><span>${e(n)}<small>${e(d)}</small></span><input type="checkbox" role="switch" data-p="${k}"${PROT[k] ? " checked" : ""}></label>`).join("")}</div>
  <p class="nota">Dama Shield controlla link, messaggi, numeri, IBAN, QR e file con le regole usate dagli esperti di sicurezza, e le impostazioni del telefono che un’app web può leggere. Non è un antivirus che scansiona tutto il telefono: iPhone e Android non lo permettono alle app web, e nessuna app seria può prometterlo.</p>
  ${piede()}`;
  $("#scansiona").onclick = () => scansiona(true);
  $("#v-protezione").onchange = (x) => { const k = x.target.dataset.p; if (!k) return; PROT[k] = x.target.checked; MEM.scrivi("shield.protezioni", PROT); brindisi(`${PROTEZIONI.find((p) => p[0] === k)[1]}: ${PROT[k] ? "acceso" : "spento"}`); };
  if (!scansioneInCorso && PROT.auto && (!ult || Date.now() - ult.quando > 12 * 3600e3)) scansiona(false);
}

/* ================= QUARANTENA ================= */
function vistaQuarantena() {
  const q = MEM.leggi("shield.quarantena", []);
  $("#v-quarantena").innerHTML = `<h1 id="t-quarantena">Quarantena</h1><p class="sotto">Le minacce fermate da Dama Shield. L’elenco resta solo su questo telefono.</p>
  ${q.length ? `<div class="elenco">${q.map((x) => `<div class="voce" data-id="${e(x.id)}"><span class="ic rosso">${ic(TIPO_IC[x.tipo] || "allarme")}</span><div class="tx"><b>${e(x.nome || x.host || x.testo.slice(0, 90))}</b><small>${e(x.motivo)}</small><small>${e(quando(x.quando))} · ${e(ORIGINI[x.origine] || "Controllo")}</small><div class="azioni-v"><button class="b mini-b" type="button" data-q="via">${ic("cestino", 18)} Elimina</button><button class="b mini-b sole" type="button" data-q="segnala">${ic("megafono", 18)} Segnala</button><button class="b mini-b" type="button" data-q="torna">${ic("torna", 18)} Ripristina</button></div></div></div>`).join("")}</div><button class="b largo" type="button" id="q-svuota" style="margin-top:14px">${ic("cestino", 20)} Svuota la quarantena</button>`
  : `<div class="carta vuoto-bello">${ic("ok", 46)}<b>Quarantena vuota</b><p>Quando Dama Shield trova un link, un messaggio, un QR o un file pericoloso, lo mette qui.</p></div>`}
  <p class="nota" style="margin-top:14px">Dama Shield non può cancellare messaggi o file dentro le altre app: è un elenco per ricordarti che cosa evitare. Cancellali tu da WhatsApp, SMS, email o dalla cartella Download.</p>`;
  $("#v-quarantena").onclick = (x) => {
    if (x.target.closest("#q-svuota")) { if (confirm("Svuotare la quarantena?")) { MEM.scrivi("shield.quarantena", []); vistaQuarantena(); } return; }
    const b = x.target.closest("[data-q]"); if (!b) return; const idq = b.closest("[data-id]").dataset.id, l = MEM.leggi("shield.quarantena", []), v = l.find((y) => y.id === idq); if (!v) return;
    if (b.dataset.q === "segnala") { sessionStorage.setItem("shield.segnala", JSON.stringify({ testo: (v.nome ? `File: ${v.nome}${v.sha256 ? " · SHA-256 " + v.sha256 : ""}\n` : "") + v.testo, livello: v.livello, tipo: v.tipo === "file" ? "virus" : "" })); vai("#segnala"); return; }
    MEM.scrivi("shield.quarantena", l.filter((y) => y.id !== idq));
    if (b.dataset.q === "torna") brindisi("Tolto dalla quarantena: decidi tu se fidarti"); else brindisi("Eliminato dalla quarantena");
    vistaQuarantena();
  };
}

/* ================= CRONOLOGIA ================= */
let filtroStoria = "tutti";
function vistaStoria() {
  const l = MEM.leggi("shield.storia", []), F = [["tutti", "Tutti"], ["pericolo", "Pericolosi"], ["attenzione", "Sospetti"], ["sicuro", "Sicuri"]], vis = l.filter((x) => filtroStoria === "tutti" || x.livello === filtroStoria);
  $("#v-storia").innerHTML = `<h1 id="t-storia">Cronologia</h1><p class="sotto">I tuoi ultimi controlli. Restano solo su questo telefono.</p>${PROT.storia ? "" : `<p class="nota">La cronologia è spenta: si accende in <a href="#protezione">Protezione</a>.</p>`}
  <div class="scelte" role="group" aria-label="Filtro">${F.map(([k, n]) => `<button type="button" data-f="${k}" aria-pressed="${filtroStoria === k}">${n} · ${k === "tutti" ? l.length : l.filter((x) => x.livello === k).length}</button>`).join("")}</div>
  ${vis.length ? `<div class="elenco">${vis.slice(0, 100).map((x) => `<div class="voce"><span class="ic">${ic(TIPO_IC[x.tipo] || "lente")}</span><div class="tx"><b>${e(x.nome || x.host || x.testo.slice(0, 90))}</b><small><i class="punto ${x.livello === "sicuro" ? "ok" : x.livello === "pericolo" ? "no" : "forse"}"></i>${e(TITOLI[x.livello]?.[0] || "")} · ${e(quando(x.quando))} · ${e(ORIGINI[x.origine] || "Controllo")}</small>${x.tipo !== "file" ? `<div class="azioni-v"><a class="b mini-b" href="#controlla?t=${encodeURIComponent(x.testo.slice(0, 1500))}">${ic("torna", 18)} Ricontrolla</a></div>` : ""}</div></div>`).join("")}</div><button class="b largo" type="button" id="s-svuota" style="margin-top:14px">${ic("cestino", 20)} Cancella la cronologia</button>` : `<p class="vuoto" style="color:#fff">Nessun controllo${filtroStoria !== "tutti" ? " di questo tipo" : ""}.</p>`}`;
  $("#v-storia").onclick = (x) => { const f = x.target.closest("[data-f]"); if (f) { filtroStoria = f.dataset.f; vistaStoria(); } if (x.target.closest("#s-svuota") && confirm("Cancellare tutta la cronologia?")) { MEM.scrivi("shield.storia", []); vistaStoria(); } };
}

/* ================= FILE ================= */
const peso = (n) => (n < 1024 ? `${n} byte` : n < 1048576 ? `${(n / 1024).toFixed(1).replace(".", ",")} KB` : `${(n / 1048576).toFixed(1).replace(".", ",")} MB`);
function schedaFile(r) {
  const v = { ...r, motivi: r.motivi.map((m) => m.testo), input: r.nome };
  return `<div class="file-blocco"><p class="etichetta" style="margin:8px 0 10px">${e(r.nome)}</p>${verdetto(v)}<div class="carta piatta"><table class="tab-dati dettagli-file">
  <tr><th>Che cos’è</th><td>${e(r.descrizione)}</td></tr><tr><th>Grandezza</th><td>${peso(r.dimensione)}</td></tr>
  ${r.dentro.length ? `<tr><th>Dentro</th><td>${r.dentro.slice(0, 15).map((n) => `<code>${e(n)}</code>`).join("<br>")}${r.dentro.length > 15 ? `<br><span class="piccolo">e altri ${r.dentro.length - 15}</span>` : ""}</td></tr>` : ""}
  ${r.linkControllati?.length ? `<tr><th>Link</th><td>${r.linkControllati.map((l) => `<div class="mini ${e(l.livello)}" style="margin-top:4px"><i class="bollo"></i><code>${e(l.host || l.link)}</code></div>`).join("")}</td></tr>` : ""}
  ${r.sha256 ? `<tr><th>SHA-256</th><td><code class="impronta">${e(r.sha256)}</code><br><a href="https://www.virustotal.com/gui/file/${e(r.sha256)}" target="_blank" rel="noopener noreferrer">Cerca su VirusTotal ›</a><br><span class="piccolo">Manda solo l’impronta, non il file.</span></td></tr>` : ""}
  </table>${r.nota ? `<p class="nota" style="margin-top:10px">${e(r.nota)}</p>` : ""}${r.letto ? `<p class="piccolo" style="margin-top:8px">${e(r.letto)}</p>` : ""}</div></div>`;
}
function vistaFile() {
  $("#v-file").innerHTML = `<h1 id="t-file">Controlla un file</h1><p class="sotto">Allegati di email, WhatsApp o Telegram: PDF, documenti, archivi, app. Il file resta sul telefono: non lo carichiamo da nessuna parte.</p>
  <label class="carta zona-file" for="f-file" id="zona"><span class="ic">${ic("file", 40)}</span><b>Scegli un file</b><small>o trascinalo qui, anche più di uno</small></label><input type="file" id="f-file" class="sr" multiple>
  <div id="file-esito"></div>
  <div class="carta"><h3>Che cosa guardiamo</h3><ul class="motivi neutro"><li>Se è un programma o un’app, anche con il nome cambiato</li><li>Doppie estensioni come «fattura.pdf.exe» e nomi scritti al contrario</li><li>Se il contenuto è diverso da quello che dice il nome</li><li>Macro e collegamenti nascosti nei documenti Office</li><li>Codice nei PDF, nelle pagine HTML e nelle immagini SVG</li><li>Archivi ZIP con programmi dentro o con la password</li><li>I link scritti dentro il file</li></ul><p class="piccolo">Non è un antivirus completo: non conosce le «firme» di ogni virus. Per questo ti diamo l’impronta SHA-256 del file: la puoi cercare su VirusTotal, che la confronta con decine di antivirus, senza caricare il file.</p></div>`;
  const prendi = async (files) => {
    if (!files.length) return; const out = $("#file-esito"); out.innerHTML = `<p class="nota">Controllo ${files.length === 1 ? "il file" : files.length + " file"}…</p>`; const schede = [];
    for (const f of files.slice(0, 10)) { try { const r = await controllaFile(f); const v = { ...r, motivi: r.motivi.map((m) => m.testo) }; registra(v, `File: ${r.nome}`, "file"); r.quarantena = v.quarantena; schede.push([r.punteggio, schedaFile(r)]); ultimo = { r: v, t: `File: ${r.nome}${r.sha256 ? " · SHA-256 " + r.sha256 : ""}` }; } catch { schede.push([0, `<p class="nota forte">Non riesco a leggere «${e(f.name)}».</p>`]); } }
    out.innerHTML = schede.sort((a, b) => b[0] - a[0]).map((x) => x[1]).join(""); out.scrollIntoView({ behavior: "smooth", block: "start" }); $("#f-file").value = "";
  };
  $("#f-file").onchange = (x) => prendi([...(x.target.files || [])]);
  const z = $("#zona"); z.ondragover = (x) => { x.preventDefault(); z.classList.add("sopra"); }; z.ondragleave = () => z.classList.remove("sopra"); z.ondrop = (x) => { x.preventDefault(); z.classList.remove("sopra"); prendi([...(x.dataTransfer?.files || [])]); };
}

/* ================= MUSICA ROCK (la stessa di tutte le app Dama) ================= */
let eqGiro = 0;
function vistaMusica() {
  const M = window.DamaMusica, v = $("#v-musica"); cancelAnimationFrame(eqGiro);
  if (!M) { v.innerHTML = `<h1 id="t-musica">Musica rock</h1><div class="carta">La musica non è disponibile su questo browser.</div>`; return; }
  const s = M.stato();
  v.innerHTML = `<h1 id="t-musica">Musica rock</h1><p class="sotto">Rock originale suonato dal telefono, sempre diverso: niente da scaricare, nessun brano di altri. Si ferma quando chiudi l’app e si spegne con ♪ in alto.</p>
  <div class="carta musica-carta"><div class="riga" style="justify-content:space-between"><div><b id="mu-nome" style="font:400 24px/1.1 var(--titolo)">${e(s.suona ? s.nome : "Spenta")}</b><br><small class="piccolo" id="mu-info">${s.suona && s.bpm ? `${s.bpm} battiti al minuto · in ${e(s.tono)}` : "Tocca Accendi"}</small></div><button class="b primo" type="button" id="mu-si" aria-pressed="${s.suona}">${ic(s.suona ? "stop" : "play", 22)} ${s.suona ? "Spegni" : "Accendi"}</button></div>
  <div class="eq" id="mu-eq" aria-hidden="true">${"<i></i>".repeat(16)}</div><button class="b largo" type="button" id="mu-salta">${ic("dx", 20)} Un altro brano</button></div>
  <div class="carta"><h3>Stile</h3><div class="scelte" role="group" aria-label="Stile">${[["auto", "Automatico"], ...Object.entries(s.stili)].map(([k, n]) => `<button type="button" data-stile="${k}" aria-pressed="${s.stile === k}">${e(n)}</button>`).join("")}</div>
  <label class="campo">Volume<input type="range" id="mu-vol" min="0.05" max="1" step="0.01" value="${s.vol}" aria-label="Volume della musica"></label></div>
  <p class="piccolo" style="color:#fff">La musica è generata nel telefono con il Web Audio: è originale, senza diritti da pagare. Su iPhone rispetta il tasto silenzioso. La stessa musica c’è in DamaLog e nelle altre app di Dama Group.</p>`;
  $("#mu-si").onclick = async () => { if (M.stato().suona) M.spegni(); else await M.accendi(); vistaMusica(); };
  $("#mu-salta").onclick = async () => { if (!M.stato().suona) await M.accendi(); M.salta(); setTimeout(vistaMusica, 250); };
  $("#mu-vol").oninput = (x) => M.imposta({ vol: +x.target.value });
  v.querySelectorAll("[data-stile]").forEach((b) => { b.onclick = () => { M.imposta({ stile: b.dataset.stile }); setTimeout(vistaMusica, 250); }; });
  const barre = [...v.querySelectorAll("#mu-eq i")], giro = () => { if (!$("#v-musica").classList.contains("su") || document.hidden) return; const l = M.livelli(16); barre.forEach((b, i) => { b.style.transform = `scaleY(${0.06 + l[i] * 0.94})`; }); eqGiro = requestAnimationFrame(giro); };
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches) giro();
}
addEventListener("load", () => window.DamaMusica?.suCambio(() => { const n = $("#mu-nome"); if (n && $("#v-musica").classList.contains("su")) { const s = window.DamaMusica.stato(); n.textContent = s.suona ? s.nome : "Spenta"; $("#mu-info").textContent = s.suona && s.bpm ? `${s.bpm} battiti al minuto · in ${s.tono}` : "Tocca Accendi"; } }));

/* ================= CONTROLLA ================= */
const ESEMPI = [
  ["SMS del pacco", "Poste: il tuo pacco è in giacenza per indirizzo incompleto. Paga 1,99€ entro 24 ore per la consegna: https://poste-consegna-it.info/pacco"],
  ["Link falso", "https://www.paypa1-sicurezza.top/login"],
  ["«Ciao mamma»", "Ciao mamma, ho cambiato numero, salvati questo. Mi puoi fare un bonifico urgente? Ti spiego dopo"],
  ["Numero 899", "899 123 456"],
];
let ultimo = null;
function vistaControlla() {
  const q = new URLSearchParams(location.hash.split("?")[1] || ""); const pre = q.get("t") || q.get("testo") || "";
  $("#v-controlla").innerHTML = `<h1 id="t-controlla">Controlla prima di fidarti</h1><p class="sotto">Link, SMS, WhatsApp, email, mittenti, numeri e IBAN: ti diciamo se somiglia a una truffa.</p>
  <div class="carta"><label class="campo" for="testo">Incolla qui quello che hai ricevuto<small>Non salviamo quello che scrivi. I numeri di carta non escono dal telefono.</small></label>
  <textarea class="in" id="testo" placeholder="Per esempio: «Il tuo conto è sospeso, accedi qui…»" maxlength="6000" autocomplete="off" autocapitalize="off" spellcheck="false">${e(pre)}</textarea>
  <div class="riga" style="margin-top:12px"><button class="b" type="button" id="incolla">Incolla</button><button class="b primo grande" style="flex:1" type="button" id="vai">${ic("lente", 26)} Controlla</button></div>
  <p class="piccolo" style="margin:12px 0 4px">Prova con un esempio:</p><div class="scelte">${ESEMPI.map(([n], i) => `<button type="button" data-es="${i}">${e(n)}</button>`).join("")}</div></div>
  <div id="esito"></div>
  <div class="griglia">${[["#password", "chiave", "Password", "È forte? È stata rubata?"], ["#segnala", "megafono", "Segnala", "Truffe, siti falsi, virus"], ["#allerta", "allarme", "Truffe del momento", "Come riconoscerle"], ["#palestra", "bersaglio", "Vero o truffa?", "Mettiti alla prova"]].map(([h, i, t, s]) => `<a class="menu-voce" href="${h}"><span class="ic">${ic(i)}</span><span>${t}<small>${s}</small></span></a>`).join("")}</div>
  ${piede()}`;
  $("#vai").onclick = controlla; $("#incolla").onclick = async () => { try { const t = await navigator.clipboard.readText(); if (t) { $("#testo").value = t; controlla(); } else brindisi("Non c’è niente da incollare"); } catch { brindisi("Tieni premuto nel riquadro e scegli «Incolla»"); $("#testo").focus(); } };
  $("#v-controlla").addEventListener("click", (x) => { const b = x.target.closest("[data-es]"); if (b) { $("#testo").value = ESEMPI[+b.dataset.es][1]; controlla(); } });
  if (pre) controlla();
}
/** nei messaggi i numeri di carta si coprono prima di mandarli o ricordarli */
const coperto = (t) => t.replace(/(?:\d[ -]?){12,18}\d/g, (x) => (contieneCarta(x) ? `•••• •••• •••• ${x.replace(/\D/g, "").slice(-4)}` : x));
async function controlla() {
  const t = $("#testo").value.trim(); if (!t) { brindisi("Incolla prima un link o un messaggio"); $("#testo").focus(); return; }
  const b = $("#vai"); b.disabled = true; b.innerHTML = `${ic("lente", 26)} Controllo…`; let r;
  if (analizza(t).tipo === "carta") { r = comeServer(analizza(t)); $("#testo").value = ""; } // il numero di una carta non parte e non si ricorda
  else { try { r = await api("POST", "/api/shield/controlla", { testo: coperto(t) }); } catch { r = comeServer(analizza(t)); r.locale = true; } r.input = r.input || t; }
  registra(r, coperto(t), "controlla"); ultimo = { r, t: r.tipo === "carta" ? "" : coperto(t) }; b.disabled = false; b.innerHTML = `${ic("lente", 26)} Controlla`;
  $("#esito").innerHTML = verdetto(r) + (r.locale ? `<p class="nota">Controllo fatto sul telefono, senza rete.</p>` : ""); $("#esito").scrollIntoView({ behavior: "smooth", block: "start" });
}
document.addEventListener("click", async (x) => {
  const tp = x.target.closest("[data-testo]"); if (tp) return foglioTesto(ATTREZZI, tp.dataset.testo);
  if (x.target.closest("[data-condividi]") && ultimo) { const r = ultimo.r; try { await navigator.share({ title: "Dama Shield", text: `Ho controllato con Dama Shield: «${TITOLI[r.livello][0]}». ${r.motivi?.[0] || ""} Attenzione alle truffe!` }); } catch {} }
  if (x.target.closest("[data-prefill]") && ultimo) { sessionStorage.setItem("shield.segnala", JSON.stringify({ testo: ultimo.t.slice(0, 2000), livello: ultimo.r.livello })); }
});

/* ================= PASSWORD ================= */
function vistaPassword() {
  $("#v-password").innerHTML = `<h1 id="t-password">Password</h1><p class="sotto">Scopri se è forte e se è finita in qualche furto di dati.</p>
  <div class="carta"><label class="campo" for="pw">Scrivi una password<small>Non la salviamo e non esce dal telefono.</small></label>
  <div class="riga" style="flex-wrap:nowrap"><input class="in" id="pw" type="password" autocomplete="off" autocapitalize="off" spellcheck="false" style="margin-top:0"><button class="tondo" type="button" id="mostra" aria-label="Mostra la password">${ic("occhio", 22)}</button></div>
  <div id="forza" style="margin-top:14px"></div>
  <button class="b primo largo" type="button" id="rubata" style="margin-top:6px">Controlla se è stata rubata</button><div id="rubata-esito"></div>
  <p class="piccolo" style="margin-top:10px">Per sapere se è stata rubata mandiamo al servizio Have I Been Pwned solo i primi 5 caratteri della sua impronta (SHA-1): la password vera resta qui.</p></div>
  <div class="carta"><h3>Te ne creo una forte</h3><p>Parole a caso con un numero: facile da ricordare, difficilissima da indovinare.</p><p id="nuova" style="font:800 21px/1.3 ui-monospace,Menlo,monospace;word-break:break-all;background:var(--piano2);border:2.5px solid var(--k);border-radius:12px;padding:12px">${e(generaPassword())}</p><div class="riga"><button class="b" type="button" id="altra">Un’altra</button><button class="b sole" type="button" id="copia">Copia</button></div></div>`;
  const pw = $("#pw"), giu = () => { const r = analizzaPassword(pw.value); const col = ["var(--male)", "var(--male)", "var(--forse)", "var(--ok)", "var(--ok)"][r.forza || 0];
    $("#forza").innerHTML = pw.value ? `<div class="metro" style="--colore:${col}"><i style="width:${(r.forza + 1) * 20}%"></i></div><p><b>${e(r.giudizio)}</b>: per indovinarla servirebbero ${e(r.tempo)}.</p>${r.motivi.length ? `<ul class="motivi" style="--colore:${col}">${r.motivi.map((m) => `<li>${e(m.testo)}</li>`).join("")}</ul>` : ""}<div class="consigli">${r.consigli.map((c) => `<p>${e(c)}</p>`).join("")}</div>` : ""; $("#rubata-esito").innerHTML = ""; };
  pw.oninput = giu; $("#mostra").onclick = () => { pw.type = pw.type === "password" ? "text" : "password"; };
  $("#rubata").onclick = async () => {
    if (!pw.value) { brindisi("Scrivi prima la password"); return; } const out = $("#rubata-esito"); out.innerHTML = `<p class="nota">Controllo…</p>`;
    try {
      const h = [...new Uint8Array(await crypto.subtle.digest("SHA-1", new TextEncoder().encode(pw.value)))].map((b) => b.toString(16).padStart(2, "0")).join("").toUpperCase();
      const r = await fetch(`https://api.pwnedpasswords.com/range/${h.slice(0, 5)}`, { headers: { "Add-Padding": "true" } }); if (!r.ok) throw 0;
      const riga = (await r.text()).split("\n").find((l) => l.startsWith(h.slice(5))); const n = riga ? parseInt(riga.split(":")[1], 10) : 0;
      out.innerHTML = n > 0 ? `<div class="mini pericolo"><i class="bollo"></i><div><b>Rubata!</b> Questa password compare ${n.toLocaleString("it-IT")} volte nei dati rubati. Cambiala dappertutto dove la usi.</div></div>` : `<div class="mini sicuro"><i class="bollo"></i><div><b>Non trovata</b> nei furti di dati conosciuti. Bene!</div></div>`;
    } catch { out.innerHTML = `<p class="nota">Non riesco a controllare adesso: serve la connessione.</p>`; }
  };
  $("#altra").onclick = () => { $("#nuova").textContent = generaPassword(); }; $("#copia").onclick = async () => { try { await navigator.clipboard.writeText($("#nuova").textContent); brindisi("Copiata"); } catch { brindisi("Tieni premuto sulla password per copiarla"); } };
}

/* ================= QR ================= */
let flusso = null, giro = 0;
function fermaQR() { cancelAnimationFrame(giro); flusso?.getTracks().forEach((t) => t.stop()); flusso = null; }
async function jsqr() { if (window.jsQR) return window.jsQR; await new Promise((ok, no) => { const s = document.createElement("script"); s.src = "/js/jsqr.js?v=1.4.0"; s.onload = ok; s.onerror = no; document.head.append(s); }); return window.jsQR; }
function vistaQR() {
  $("#v-qr").innerHTML = `<h1 id="t-qr">Scansiona un QR</h1><p class="sotto">I QR possono portare a siti falsi: prima li leggiamo e controlliamo, poi decidi tu se aprirli.</p>
  <div class="carta"><div class="qr" id="qr-box" hidden><video id="qr-video" playsinline muted></video><div class="mirino"></div></div>
  <div class="riga"><button class="b primo grande" style="flex:1" type="button" id="qr-via">${ic("qr", 26)} Accendi la fotocamera</button><label class="b" for="qr-foto">Da una foto</label><input type="file" id="qr-foto" accept="image/*" class="sr"></div>
  <p class="piccolo" style="margin-top:10px">La fotocamera si usa solo qui dentro e si spegne appena il QR è letto.</p></div><div id="qr-esito"></div>`;
  $("#qr-via").onclick = avviaQR; $("#qr-foto").onchange = async (x) => { const f = x.target.files?.[0]; if (!f) return; const img = await createImageBitmap(f); const c = document.createElement("canvas"); const s = Math.min(1, 1400 / Math.max(img.width, img.height)); c.width = img.width * s; c.height = img.height * s; const g = c.getContext("2d"); g.drawImage(img, 0, 0, c.width, c.height); const J = await jsqr(); const d = g.getImageData(0, 0, c.width, c.height); const r = J(d.data, d.width, d.height); if (r?.data) letto(r.data); else brindisi("Non trovo un QR in questa foto"); };
}
async function avviaQR() {
  try {
    flusso = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment", width: { ideal: 1280 } }, audio: false });
    const v = $("#qr-video"); v.srcObject = flusso; await v.play(); $("#qr-box").hidden = false; $("#qr-via").hidden = true;
    const rileva = "BarcodeDetector" in window ? new window.BarcodeDetector({ formats: ["qr_code"] }) : null, J = rileva ? null : await jsqr(), c = document.createElement("canvas"), g = c.getContext("2d", { willReadFrequently: true });
    const passo = async () => {
      if (!flusso) return;
      try {
        if (rileva) { const r = await rileva.detect(v); if (r[0]?.rawValue) return letto(r[0].rawValue); }
        else if (v.videoWidth) { const s = 640 / Math.max(v.videoWidth, v.videoHeight); c.width = v.videoWidth * s; c.height = v.videoHeight * s; g.drawImage(v, 0, 0, c.width, c.height); const d = g.getImageData(0, 0, c.width, c.height), r = J(d.data, d.width, d.height, { inversionAttempts: "dontInvert" }); if (r?.data) return letto(r.data); }
      } catch {}
      giro = requestAnimationFrame(passo);
    };
    passo();
  } catch { brindisi("Non posso usare la fotocamera: dai il permesso nelle impostazioni, oppure usa «Da una foto»"); }
}
async function letto(dato) {
  fermaQR(); $("#qr-box") && ($("#qr-box").hidden = true); $("#qr-via") && ($("#qr-via").hidden = false); navigator.vibrate?.(60); let r;
  try { r = await api("POST", "/api/shield/controlla", { testo: dato }); } catch { r = comeServer(analizza(dato)); }
  r.input = r.input || dato; registra(r, dato, "qr"); ultimo = { r, t: dato };
  $("#qr-esito").innerHTML = `<div class="carta piatta"><b>Il QR contiene:</b><br><code style="word-break:break-all">${e(dato.slice(0, 500))}</code></div>` + verdetto(r);
}

/* ================= SEGNALA ================= */
const TIPI_S = [["sms", "SMS"], ["whatsapp", "WhatsApp"], ["email", "Email"], ["telefonata", "Telefonata"], ["sito", "Sito falso"], ["social", "Social"], ["app-dama", "Problema in un’app Dama"], ["virus", "Virus"], ["altro", "Altro"]];
async function vistaSegnala() {
  const pre = JSON.parse(sessionStorage.getItem("shield.segnala") || "null"); sessionStorage.removeItem("shield.segnala");
  $("#v-segnala").innerHTML = `<h1 id="t-segnala">Segnala</h1><p class="sotto">Una truffa, un sito falso, un virus o un problema in un’app Dama: arriva subito a Dama Group.</p>
  <form class="carta" id="f-segnala" novalidate><p class="campo" style="margin-bottom:4px">Di che cosa si tratta?</p><div class="scelte" role="group" aria-label="Tipo">${TIPI_S.map(([k, n], i) => `<button type="button" data-tipo="${k}" aria-pressed="${i === 0}">${e(n)}</button>`).join("")}</div>
  <label class="campo" id="riga-app" hidden>Quale app?<select class="in" name="app">${[...new Set(Object.values(DAMA))].map((n) => `<option>${e(n)}</option>`).join("")}</select></label>
  <label class="campo">Che cosa è successo?<textarea class="in" name="testo" maxlength="3000" required placeholder="Incolla il messaggio o racconta in poche parole">${e(pre?.testo || "")}</textarea></label>
  <label class="campo">Link o numero (se c’è)<input class="in" name="link" maxlength="500" autocomplete="off" autocapitalize="off" spellcheck="false"></label>
  <label class="campo">Come ti ricontattiamo? <small>Facoltativo: email o telefono, solo se vuoi una risposta.</small><input class="in" name="contatto" maxlength="80" autocomplete="email"></label>
  <button class="b primo largo grande" type="submit">${ic("megafono", 26)} Manda la segnalazione</button></form><div id="mie"></div>`;
  let tipo = "sms"; const f = $("#f-segnala");
  if (pre?.tipo && TIPI_S.some(([k]) => k === pre.tipo)) { tipo = pre.tipo; $$("[data-tipo]", f).forEach((y) => y.setAttribute("aria-pressed", String(y.dataset.tipo === tipo))); }
  f.addEventListener("click", (x) => { const b = x.target.closest("[data-tipo]"); if (!b) return; tipo = b.dataset.tipo; $$("[data-tipo]", f).forEach((y) => y.setAttribute("aria-pressed", String(y === b))); $("#riga-app").hidden = tipo !== "app-dama"; });
  f.onsubmit = async (x) => {
    x.preventDefault(); const d = Object.fromEntries(new FormData(f)); if ((d.testo || "").trim().length < 4 && !d.link) { brindisi("Scrivi che cosa è successo"); return; }
    const b = f.querySelector("[type=submit]"); b.disabled = true;
    try { await api("POST", "/api/shield/segnala", { tipo, testo: d.testo, link: d.link, app: tipo === "app-dama" ? d.app : "", contatto: d.contatto }); f.reset(); f.innerHTML = `<h3>Grazie!</h3><p>La segnalazione è arrivata a Dama Group. Se hai lasciato un contatto, ti rispondiamo lì.</p><p class="piccolo">Se hai perso soldi: chiama subito la banca per bloccare carta e conto, poi fai denuncia alla Polizia Postale su <a href="https://www.commissariatodips.it" target="_blank" rel="noopener noreferrer">commissariatodips.it</a>.</p><a class="b" href="#controlla">Torna ai controlli</a>`; mie(); }
    catch (er) { brindisi(er.message); b.disabled = false; }
  };
  mie();
}
async function mie() {
  if (!IO || !$("#mie")) return; try { const { segnalazioni } = await api("GET", "/api/shield/mie"); $("#mie").innerHTML = segnalazioni.length ? `<h2>Le tue segnalazioni</h2><div class="elenco">${segnalazioni.map((s) => `<div class="voce"><span class="ic">${ic("megafono")}</span><div class="tx"><b>${e(s.testo || s.link).slice(0, 90)}</b><small>${e(quando(s.quando))} · ${e({ nuova: "Arrivata", "in-verifica": "La stiamo controllando", risolta: "Chiusa", falsa: "Non era un pericolo" }[s.stato] || s.stato)}${s.nota ? " · " + e(s.nota) : ""}</small></div></div>`).join("")}</div>` : ""; } catch {}
}

/* ================= SICUREZZA DEL TELEFONO ================= */
const LISTA = [
  ["aggiornamenti", "Aggiornamenti automatici accesi", "iPhone: Impostazioni › Generali › Aggiornamento software. Android: Impostazioni › Sistema › Aggiornamenti."],
  ["blocco", "Codice di blocco di 6 cifre e Face ID o impronta", "Mai 123456 o la data di nascita."],
  ["due-passaggi", "Verifica in due passaggi su email, Apple ID o Google e social", "Così una password rubata non basta per entrare."],
  ["avvisi-banca", "Notifiche della banca accese per ogni pagamento", "Vedi subito se qualcuno usa la tua carta."],
  ["password-diverse", "Una password diversa per ogni sito", "Usa il portachiavi di iCloud o il gestore di Google: le ricordano loro."],
  ["backup", "Copia automatica dei dati (iCloud o Google)", "Se perdi il telefono non perdi foto e contatti."],
  ["trova", "«Dov’è» o «Trova il mio dispositivo» acceso", "Per trovarlo, bloccarlo o cancellarlo da lontano."],
  ["sim", "PIN della SIM attivo", "iPhone: Impostazioni › Cellulare › PIN SIM. Così nessuno usa il tuo numero."],
  ["store", "App solo da App Store o Google Play", "Mai app scaricate da un link in un messaggio."],
  ["codici", "Non do mai i codici che arrivano per SMS a nessuno", "Nemmeno a chi dice di essere la banca, la polizia o un parente."],
  ["wifi", "Niente banca sui Wi‑Fi pubblici", "In giro usa i dati del telefono."],
  ["sconosciuti", "Le chiamate da numeri sconosciuti non mi mettono fretta", "Se chiamano dalla banca, riattacca e richiama tu."],
];
async function vistaSicurezza() {
  let dati = {}; try { dati = JSON.parse(localStorage.getItem("shield.lista") || "{}"); } catch {}
  if (IO) try { const r = await api("GET", "/api/shield/sicurezza"); if (r.agg) dati = { ...dati, ...r.dati }; } catch {}
  const disegna = () => { const n = LISTA.filter(([k]) => dati[k]).length, p = Math.round((n / LISTA.length) * 100);
    $("#v-sicurezza").innerHTML = `<h1 id="t-sicurezza">Il tuo telefono è protetto?</h1><p class="sotto">Dodici cose semplici che fermano quasi tutte le truffe.</p>
    <div class="carta punteggio"><div class="cerchio" style="--p:${p}"><span>${n}</span></div><div><b style="font-size:20px">${p >= 90 ? "Benissimo!" : p >= 60 ? "Ci sei quasi" : "Si può fare di più"}</b><br><span class="piccolo">${n} su ${LISTA.length} fatte${IO ? " · salvate nel tuo profilo" : " · entra per salvarle nel profilo"}</span></div></div>
    <div class="carta" style="padding:4px 2px">${LISTA.map(([k, t, s]) => `<label class="spunta"><input type="checkbox" data-k="${k}"${dati[k] ? " checked" : ""}><span>${e(t)}<small>${e(s)}</small></span></label>`).join("")}</div>`; };
  disegna();
  $("#v-sicurezza").onchange = async (x) => { const k = x.target.dataset.k; if (!k) return; dati[k] = x.target.checked; try { localStorage.setItem("shield.lista", JSON.stringify(dati)); } catch {} disegna(); if (IO) try { await api("POST", "/api/shield/sicurezza", { dati }); } catch {} };
}

/* ================= TRUFFE DEL MOMENTO ================= */
const TRUFFE = [
  ["Il pacco in giacenza", "Un SMS dice che un pacco è fermo e chiede di pagare pochi euro con un link.", "Non aprire il link. Controlla le spedizioni solo dall’app o dal sito ufficiale del corriere."],
  ["La finta banca", "«Accesso anomalo», «conto sospeso»: un SMS o una chiamata ti spaventano e ti chiedono di entrare da un link o di dare un codice.", "Riattacca. Apri tu l’app della banca o chiama il numero sul retro della carta."],
  ["«Ciao mamma, ho cambiato numero»", "Un figlio o un parente scrive da un numero nuovo e chiede subito un bonifico urgente.", "Chiama il numero vecchio o fai una domanda che solo lui sa. Mai soldi prima di averlo sentito."],
  ["Il codice che ti è arrivato", "Qualcuno al telefono ti chiede di leggergli il codice appena arrivato per SMS: serve a entrare nel tuo conto.", "Quel codice non si dà a nessuno, mai."],
  ["Il «conto di sicurezza»", "Un finto operatore o finto carabiniere ti dice di spostare i soldi su un conto «protetto».", "Nessuna banca e nessuna forza dell’ordine lo chiede. È sempre una truffa."],
  ["Falsi rimborsi e bonus", "INPS, Agenzia delle Entrate, bollette: un messaggio promette un rimborso e chiede i dati della carta.", "I rimborsi veri non si chiedono con un link. Controlla sull’app IO o sui siti ufficiali."],
  ["Guadagni facili e criptovalute", "Pubblicità con personaggi famosi, gruppi Telegram, «rendimento garantito».", "Nessun guadagno è garantito. Controlla sulla Consob se la società è autorizzata."],
  ["Lavoro con i like pagati", "Ti pagano pochi euro per mettere like, poi ti chiedono di «investire» per guadagnare di più.", "È un modo per prenderti i soldi. Esci dal gruppo e blocca il numero."],
  ["Multe e cartelle false", "Un SMS o un’email parla di una multa da pagare subito con un link.", "Controlla solo su pagoPA, app IO o sul sito del Comune, scrivendo tu l’indirizzo."],
  ["Annunci e caparre", "Su siti di annunci ti chiedono una caparra o ti mandano un «link per ricevere il pagamento».", "Per ricevere soldi non devi mai inserire la carta. Paga o incassa di persona."],
];
function vistaAllerta() {
  $("#v-allerta").innerHTML = `<h1 id="t-allerta">Truffe del momento</h1><p class="sotto">Le più diffuse in Italia: come riconoscerle e cosa fare.</p>
  <div class="elenco">${TRUFFE.map(([t, come, fare], i) => `<div class="carta" style="margin:0"><span class="etichetta">${String(i + 1).padStart(2, "0")}</span><h3 style="margin-top:10px">${e(t)}</h3><p>${e(come)}</p><p><b>Cosa fare:</b> ${e(fare)}</p></div>`).join("")}</div>
  <a class="aiuto grande" href="#soccorso" style="margin-top:16px">${ic("soccorso", 34)}<span><b>Ci sei già cascato?</b> Capita a tanti. Apri «Soccorso»: cosa fare, passo per passo.</span></a>
  <div class="riga" style="margin-top:14px"><a class="b sole" href="#palestra">${ic("bersaglio", 22)} Vero o truffa?</a><button class="b" type="button" data-testo="regole">${ic("condividi", 22)} Manda le 5 regole</button></div>`;
}

/* ================= APP UFFICIALI ================= */
const APP_DAMA = [["Dama Sea Trade", "seatrade", "Aste, clienti ed enciclopedia dei pesci"], ["DamaLog", "damalog", "Consegne, turni e mezzi"], ["Dama Zampa", "zampa", "Toelettatura e negozio"], ["Dama Work", "work", "Turni e ore di lavoro"], ["Dama Home", "home", "La casa comandata dal telefono"], ["Stelvio", "stelvio", "Assistente, agenda e portafoglio"], ["Alfanauti", "alfanauti", "Il club"], ["Dama Group", "group", "Il centro di tutte le app"], ["Dama Store", "store", "Da qui si installano le app"], ["Dama Shield", "shield", "Questa app"]];
function vistaApp() {
  const dove = (n) => Object.keys(DAMA).filter((h) => DAMA[h] === n);
  $("#v-app").innerHTML = `<h1 id="t-app">App ufficiali Dama</h1><p class="sotto">Tutte le app di proprietà di Dama Group. Un indirizzo diverso da questi non è nostro.</p>
  <div class="elenco">${APP_DAMA.filter(([n]) => dove(n).length).map(([n, id, che]) => { const [h, ...altri] = dove(n); return `<a class="voce app-dama" href="https://${e(h)}" target="_blank" rel="noopener" data-sicuro><img src="/img/app/${id}.webp" alt="" width="58" height="58" loading="lazy"><span class="tx"><b>${e(n)}</b><small>${e(che)}</small><small class="dove">${e(h)}</small>${altri.length ? `<small>Vale anche ${altri.map((x) => e(x)).join(", ")}</small>` : ""}</span></a>`; }).join("")}</div>
  <div class="carta" style="margin-top:16px"><label class="campo" for="ver">È davvero un’app Dama?<small>Incolla l’indirizzo che ti hanno mandato.</small></label><input class="in" id="ver" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="https://…"><button class="b primo largo" type="button" id="ver-vai" style="margin-top:10px">Controlla</button><div id="ver-esito" style="margin-top:12px"></div></div>`;
  $("#ver-vai").onclick = () => { const v = $("#ver").value.trim(); if (!v) return; const r = analizzaLink(v); $("#ver-esito").innerHTML = r.dama ? `<div class="mini sicuro"><i class="bollo"></i><div><b>Sì, è ${e(r.dama)}</b>, un’app ufficiale di Dama Group.</div></div>` : `<div class="mini ${r.livello === "sicuro" ? "attenzione" : r.livello}"><i class="bollo"></i><div><b>Non è un’app Dama.</b> ${r.livello !== "sicuro" ? "E ha anche segnali di pericolo: non scriverci dati." : ""}</div></div>`; };
}

/* ================= GESTIONE (solo chi amministra) ================= */
let sezione = "segnalazioni";
async function vistaGestione() {
  const v = $("#v-gestione"); if (!IO || IO.ruolo !== "capo") { v.innerHTML = `<h1 id="t-gestione">Gestione</h1><div class="carta">Questa parte è solo per chi gestisce Dama Shield.</div>`; return; }
  const S = [["segnalazioni", "Segnalazioni"], ["anomalie", "Anomalie"], ["app", "Stato app"], ["numeri", "Numeri"], ["profili", "Profili"], ["registro", "Registro"]];
  v.innerHTML = `<h1 id="t-gestione">Gestione</h1><p class="sotto">Dama Group: segnalazioni, anomalie e stato di tutte le app.</p><div class="scelte" role="tablist">${S.map(([k, n]) => `<button type="button" data-s="${k}" aria-pressed="${sezione === k}">${n}</button>`).join("")}</div><div id="g-dentro"><p class="vuoto">Carico…</p></div>`;
  v.querySelector(".scelte").onclick = (x) => { const b = x.target.closest("[data-s]"); if (b) { sezione = b.dataset.s; vistaGestione(); } };
  const d = $("#g-dentro"), STATI = [["nuova", "Nuova"], ["in-verifica", "In verifica"], ["risolta", "Risolta"], ["falsa", "Non era un pericolo"]];
  try {
    if (sezione === "segnalazioni") {
      const { segnalazioni } = await api("GET", "/api/shield/segnalazioni");
      d.innerHTML = segnalazioni.length ? `<div class="elenco">${segnalazioni.map((s) => `<form class="carta" data-id="${e(s.id)}" style="margin:0"><div class="riga" style="justify-content:space-between"><span class="etichetta">${e(s.tipo)}${s.app ? " · " + e(s.app) : ""}</span><span class="mini ${e(s.livello)}" style="margin:0;padding:4px 10px"><i class="bollo"></i>${e(TITOLI[s.livello]?.[0] || "")}</span></div><p style="margin-top:10px;white-space:pre-wrap">${e(s.testo)}</p>${s.link ? `<p><code style="word-break:break-all">${e(s.link)}</code></p>` : ""}<p class="piccolo">${e(quando(s.quando))}${s.chi ? " · da " + e(s.chi) : ""}${s.contatto ? " · contatto: " + e(s.contatto) : ""}</p><div class="riga"><select class="in" name="stato" style="flex:1;margin:0">${STATI.map(([k, n]) => `<option value="${k}"${s.stato === k ? " selected" : ""}>${n}</option>`).join("")}</select></div><input class="in" name="nota" maxlength="300" value="${e(s.nota)}" placeholder="Nota (la vede chi ha segnalato)"><button class="b primo" type="submit" style="margin-top:10px">Salva</button></form>`).join("")}</div>` : `<p class="vuoto">Nessuna segnalazione. Tutto tranquillo.</p>`;
      d.onsubmit = async (x) => { x.preventDefault(); const f = x.target; try { await api("POST", "/api/shield/segnalazioni/" + f.dataset.id, Object.fromEntries(new FormData(f))); brindisi("Salvato"); } catch (er) { brindisi(er.message); } };
    } else if (sezione === "anomalie") {
      const { anomalie } = await api("GET", "/api/shield/anomalie");
      d.innerHTML = anomalie.length ? `<div class="elenco">${anomalie.map((a) => `<div class="voce"><span class="ic" style="background:${a.livello === "pericolo" ? "var(--male)" : a.livello === "info" ? "var(--ok)" : "var(--forse)"}">${ic(a.livello === "info" ? "ok" : "allarme")}</span><div class="tx"><b>${e(a.app)} · ${e(a.tipo)}</b><small>${e(a.dettagli)}</small><small>${e(quando(a.quando))} · ${e(a.origine)}</small></div></div>`).join("")}</div>` : `<p class="vuoto">Nessuna anomalia.</p>`;
    } else if (sezione === "app") {
      const disegna = (l) => `<div class="elenco">${l.map((a) => `<div class="voce"><span class="ic">${ic("app")}</span><div class="tx"><b><i class="punto ${a.ok === null ? "spento" : a.ok ? "ok" : "no"}"></i>${e(a.nome)}</b><small>${e(a.host)}${a.versione ? " · versione " + e(a.versione) : ""}</small><small>${a.ok === null ? "Non ancora controllata" : a.ok ? `Accesa · risponde in ${a.ms} ms` : `Non risponde da ${e(quando(a.da))}`}</small></div></div>`).join("")}</div><button class="b primo largo" type="button" id="ora" style="margin-top:14px">Controlla adesso</button>`;
      d.innerHTML = disegna((await api("GET", "/api/shield/app")).app); d.onclick = async (x) => { if (x.target.id !== "ora") return; x.target.disabled = true; d.innerHTML = disegna((await api("GET", "/api/shield/app?ora=1")).app); };
    } else if (sezione === "numeri") {
      const s = await api("GET", "/api/shield/statistiche"), per = {}; for (const g of s.giorni) { per[g.giorno] = per[g.giorno] || { sicuro: 0, attenzione: 0, pericolo: 0 }; per[g.giorno][g.livello] = (per[g.giorno][g.livello] || 0) + g.n; }
      const giorni = Object.keys(per).sort().slice(-14), max = Math.max(1, ...giorni.map((g) => per[g].sicuro + per[g].attenzione + per[g].pericolo));
      const tot = (k) => Object.values(per).reduce((t, x) => t + (x[k] || 0), 0);
      d.innerHTML = `<div class="griglia">${[["sicuro", "Senza pericoli"], ["attenzione", "Sospetti"], ["pericolo", "Pericolosi"]].map(([k, n]) => `<div class="carta" style="margin:0;text-align:center"><div class="mini ${k}" style="justify-content:center;margin:0 0 6px"><i class="bollo"></i>${n}</div><b style="font:400 34px/1 var(--titolo)">${tot(k)}</b><br><span class="piccolo">ultimi 30 giorni</span></div>`).join("")}</div>
      <div class="carta" style="margin-top:14px"><h3>Controlli al giorno</h3>${giorni.length ? `<svg viewBox="0 0 ${giorni.length * 30} 120" width="100%" height="150" role="img" aria-label="Controlli al giorno">${giorni.map((g, i) => { const x = per[g], h = (n) => (n / max) * 100; let y = 110; return ["pericolo", "attenzione", "sicuro"].map((k) => { const a = h(x[k] || 0); y -= a; return a ? `<rect x="${i * 30 + 5}" y="${y}" width="20" height="${a}" fill="var(--${k === "sicuro" ? "ok" : k === "attenzione" ? "forse" : "male"})" stroke="var(--k)" stroke-width="2"/>` : ""; }).join("") + `<text x="${i * 30 + 15}" y="119" font-size="8" text-anchor="middle" fill="currentColor">${g.slice(8)}</text>`; }).join("")}</svg>` : `<p class="vuoto">Ancora nessun controllo.</p>`}</div>
      <div class="carta"><h3>Siti pericolosi più controllati</h3>${s.pericolosi.length ? `<table class="tab-dati"><tr><th>Sito</th><th>Volte</th></tr>${s.pericolosi.map((p) => `<tr><td><code style="word-break:break-all">${e(p.host)}</code><br><span class="piccolo">${e(p.motivo)}</span></td><td>${p.n}</td></tr>`).join("")}</table>` : `<p class="vuoto">Nessuno, per ora.</p>`}</div>`;
    } else if (sezione === "profili") {
      const { profili } = await api("GET", "/api/profili"); PROFILI = profili;
      d.innerHTML = `<div class="elenco">${profili.map((p) => `<div class="voce"><span class="ic">${ic("persona")}</span><div class="tx"><b>${e(p.nome)}</b><small>${p.ruolo === "capo" ? "Gestisce l’app" : "Profilo"} · dal ${new Date(p.creato).toLocaleDateString("it-IT")}</small></div>${p.id !== IO.id ? `<button class="b" type="button" data-via="${e(p.id)}">Togli</button>` : ""}</div>`).join("")}</div>
      <div class="carta" style="margin-top:14px"><h3>Invita qualcuno</h3><p>Crea un codice valido 7 giorni: la persona lo scrive in «Entra» e sceglie il suo PIN.</p><div class="riga"><button class="b primo" type="button" data-inv="membro">Codice per un profilo</button><button class="b" type="button" data-inv="capo">Codice per chi gestisce</button></div><div id="codice"></div></div>`;
      d.onclick = async (x) => {
        const i = x.target.closest("[data-inv]"), t = x.target.closest("[data-via]");
        if (i) try { const r = await api("POST", "/api/inviti", { ruolo: i.dataset.inv }); $("#codice").innerHTML = `<p class="nota" style="margin-top:12px">Codice: <b style="font:800 26px/1 ui-monospace,Menlo,monospace;letter-spacing:.08em">${e(r.codice)}</b><br>Vale fino al ${new Date(r.scade).toLocaleDateString("it-IT")}, una volta sola.</p>`; } catch (er) { brindisi(er.message); }
        if (t && confirm("Togliere questo profilo? Non potrà più entrare.")) try { await api("DELETE", "/api/profili/" + t.dataset.via); vistaGestione(); } catch (er) { brindisi(er.message); }
      };
    } else if (sezione === "registro") {
      const { registro } = await api("GET", "/api/registro");
      d.innerHTML = registro.length ? `<div class="carta"><table class="tab-dati">${registro.map((r) => `<tr><td class="piccolo" style="white-space:nowrap">${e(quando(r.quando))}</td><td><b>${e(r.azione.replace("anomalia:", "anomalia · "))}</b>${r.nome ? " · " + e(r.nome) : ""}<br><span class="piccolo">${e(r.dettagli)}</span></td></tr>`).join("")}</table></div>` : `<p class="vuoto">Vuoto.</p>`;
    }
  } catch (er) { d.innerHTML = `<p class="vuoto">${e(er.message)}</p>`; }
}

/* ================= ENTRA ================= */
function vistaEntra() {
  const v = $("#v-entra"); if (IO) { v.innerHTML = `<div class="ingresso"><img class="logo-grande" src="/img/marchio/insegna.webp" alt="Dama Shield" width="190" height="311"><h1 id="t-entra" style="text-align:center">Ciao ${e(IO.nome)}!</h1><div class="carta"><p>Sei dentro Dama Shield.</p><a class="b primo largo" href="#protezione">Vai alla protezione</a></div></div>`; return; }
  v.innerHTML = `<div class="ingresso"><img class="logo-grande" src="/img/marchio/insegna.webp" alt="Dama Shield" width="190" height="311"><h1 id="t-entra" style="text-align:center">${ATTIVA ? "Attiva Dama Shield" : "Entra"}</h1>
  <p class="sotto" style="text-align:center">Per controllare non serve il profilo. Serve per salvare la tua lista di sicurezza, seguire le tue segnalazioni e ricevere avvisi.</p>
  ${ATTIVA ? `<form class="carta" id="f-attiva"><p>Primo accesso: crea il profilo di chi gestisce l’app con il codice di attivazione.</p><label class="campo">Codice di attivazione<input class="in" name="codice" autocomplete="off" autocapitalize="characters" required></label><label class="campo">Il tuo nome<input class="in" name="nome" autocomplete="name" maxlength="40" required></label><label class="campo">Scegli un PIN di 6 cifre<input class="in pin" name="pin" inputmode="numeric" pattern="[0-9]{6}" maxlength="6" type="password" autocomplete="new-password" required></label><button class="b primo largo grande" type="submit">Attiva</button></form>`
  : `<form class="carta" id="f-entra"><label class="campo">Il tuo nome<input class="in" name="nome" autocomplete="username" maxlength="40" required></label><label class="campo">PIN<input class="in pin" name="pin" inputmode="numeric" pattern="[0-9]{6}" maxlength="6" type="password" autocomplete="current-password" required></label><button class="b primo largo grande" type="submit">Entra</button>${window.Insieme ? Insieme.piede() : ""}</form>
  <details class="carta"><summary><b>Hai un codice d’invito?</b></summary><form id="f-invito" style="margin-top:12px"><label class="campo">Codice d’invito<input class="in" name="codice" autocomplete="off" autocapitalize="characters" required placeholder="ABCD-EFGH"></label><label class="campo">Il tuo nome<input class="in" name="nome" autocomplete="name" maxlength="40" required></label><label class="campo">Scegli un PIN di 6 cifre<input class="in pin" name="pin" inputmode="numeric" pattern="[0-9]{6}" maxlength="6" type="password" autocomplete="new-password" required></label><button class="b sole largo" type="submit">Crea il profilo</button></form></details>`}</div>`;
  const invia = (via) => async (x) => { x.preventDefault(); const f = x.target, b = f.querySelector("[type=submit]"); b.disabled = true; try { const r = await api("POST", via, { ...Object.fromEntries(new FormData(f)), tel: window.Insieme?.telefono || "" }); IO = r.io; ATTIVA = false; await entrato(); brindisi(`Ciao ${IO.nome}!`); vai("#protezione"); } catch (er) { brindisi(er.message); b.disabled = false; } };
  $("#f-attiva")?.addEventListener("submit", invia("/api/attiva")); $("#f-entra")?.addEventListener("submit", invia("/api/entra")); $("#f-invito")?.addEventListener("submit", invia("/api/inviti/usa"));
}

/* ================= AVVISI E NOTIFICHE ================= */
async function vistaAvvisi() {
  const v = $("#v-avvisi"); if (!IO) { vai("#entra"); return; }
  let l = []; try { l = (await api("GET", "/api/avvisi")).avvisi; api("POST", "/api/avvisi/letti", {}).catch(() => {}); $("#avvisi-tasto .pallino").hidden = true; } catch {}
  const permesso = "Notification" in window ? Notification.permission : "non c’è";
  v.innerHTML = `<h1 id="t-avvisi">Avvisi</h1><div class="carta"><h3>Notifiche sul telefono</h3><p>${permesso === "granted" ? "Sono attive su questo telefono." : "Attivale per sapere subito di segnalazioni, anomalie e accessi al tuo profilo."}</p>${permesso !== "granted" ? `<button class="b primo" type="button" id="attiva-push">Attiva le notifiche</button>` : `<button class="b" type="button" id="prova-push">Mandami una prova</button>`}<p class="piccolo" style="margin-top:8px">Su iPhone le notifiche funzionano dopo aver messo Dama Shield nella schermata Home.</p></div>
  ${l.length ? `<div class="elenco">${l.map((a) => `<a class="voce" href="${e(a.link || "#avvisi")}" style="text-decoration:none;color:inherit"><span class="ic">${ic("campana")}</span><span class="tx"><b>${e(a.titolo)}</b><small>${e(a.testo)}</small><small>${e(quando(a.quando))}</small></span></a>`).join("")}</div>` : `<p class="vuoto" style="color:#fff">Nessun avviso.</p>`}`;
  $("#attiva-push")?.addEventListener("click", attivaPush); $("#prova-push")?.addEventListener("click", async () => { try { await attivaPush(true); await api("POST", "/api/push/prova", {}); brindisi("Inviata"); } catch (er) { brindisi(er.message); } });
}
const b64 = (s) => { const p = "=".repeat((4 - (s.length % 4)) % 4), r = atob((s + p).replace(/-/g, "+").replace(/_/g, "/")); return Uint8Array.from([...r].map((c) => c.charCodeAt(0))); };
async function attivaPush(zitto) {
  try {
    if (!("serviceWorker" in navigator) || !("PushManager" in window)) throw new Error("Su questo telefono le notifiche si attivano dopo aver aggiunto l’app alla schermata Home.");
    const p = await Notification.requestPermission(); if (p !== "granted") throw new Error("Le notifiche sono spente nelle impostazioni del telefono.");
    const reg = await navigator.serviceWorker.ready, sub = (await reg.pushManager.getSubscription()) || (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64(PUSH) }));
    await api("POST", "/api/push", { sub: sub.toJSON() }); if (!zitto) { brindisi("Notifiche attive"); vistaAvvisi(); }
  } catch (er) { if (zitto) throw er; brindisi(er.message); }
}

/* ================= ALTRO ================= */
function vistaAltro() {
  const voci = [["#soccorso", "soccorso", "Soccorso", "È già successo: cosa fare adesso"], ["#palestra", "bersaglio", "Vero o truffa?", MEM.leggi("shield.palestra", 0) ? `Il tuo record è ${MEM.leggi("shield.palestra", 0)} su ${quante()}` : "Dieci messaggi per allenarti"], ["#password", "chiave", "Password", "Forte? Rubata? Te ne creo una"], ["#segnala", "megafono", "Segnala", "Truffe, siti falsi, virus, problemi nelle app"], ["#quarantena", "scatola", "Quarantena", "Le minacce fermate"], ["#storia", "orologio", "Cronologia", "I tuoi ultimi controlli"], ["#sicurezza", "lista", "Il tuo telefono", "Lista di sicurezza e punteggio"], ["#allerta", "allarme", "Truffe del momento", "Come riconoscerle e cosa fare"], ["#app", "app", "App ufficiali Dama", "Riconosci quelle vere"],
    ...(IO?.ruolo === "capo" ? [["#gestione", "ingranaggio", "Gestione", "Segnalazioni, anomalie, stato delle app"]] : []), [IO ? "#avvisi" : "#entra", "campana", "Avvisi e notifiche", IO ? "Le ultime notizie per te" : "Entra per riceverli"],
    [IO ? "#profilo" : "#entra", "persona", IO ? "Il tuo profilo" : "Entra o crea il profilo", IO ? "Foto, PIN, telefoni collegati" : "Facoltativo"], ["#musica", "musica", "Musica rock", "Rock originale mentre usi l’app"], ["#colori", "colori", "Colori", "Chiaro, scuro e tavolozze"], ["#installa", "telefono", "Metti l’app sul telefono", "iPhone e Android"], ["/privacy", "privacy", "Privacy", "Che cosa sappiamo di te: quasi niente"], ["/assistenza", "posta", "Assistenza", "Scrivi a Dama Group"],
    ...(IO ? [["#esci", "esci", "Esci", "Da questo telefono"]] : [])];
  $("#v-altro").innerHTML = `<h1 id="t-altro">Altro</h1><div class="menu">${voci.map(([h, i, t, s]) => `<a class="menu-voce" href="${h}"><span class="ic">${ic(i)}</span><span>${t}<small>${s}</small></span></a>`).join("")}</div>${piede()}`;
}

/* ================= navigazione ================= */
const VISTE = { protezione: vistaProtezione, file: vistaFile, quarantena: vistaQuarantena, storia: vistaStoria, musica: vistaMusica, controlla: vistaControlla, password: vistaPassword, qr: vistaQR, segnala: vistaSegnala, altro: vistaAltro, sicurezza: vistaSicurezza, allerta: vistaAllerta, app: vistaApp, gestione: vistaGestione, entra: vistaEntra, avvisi: vistaAvvisi, soccorso: () => soccorso(ATTREZZI), palestra: () => palestra(ATTREZZI) };
function mostra() {
  const k = location.hash.slice(1).split("?")[0] || "protezione";
  if (k === "aggiorna") { history.replaceState(null, "", "#protezione"); navigator.serviceWorker?.getRegistration().then((r) => r?.update()).catch(() => {}).finally(() => location.reload()); return; }
  if (k === "profilo") { history.replaceState(null, "", "#altro"); if (IO) { Insieme.apri("profilo"); Insieme.aggiorna(); } else vai("#entra"); return mostra(); }
  if (k === "installa") { history.replaceState(null, "", "#altro"); window.Installa?.apri(); return mostra(); }
  if (k === "colori") { history.replaceState(null, "", "#altro"); Colori.apri(); return mostra(); }
  if (k === "esci") { esci(); return; }
  if (k !== "qr") fermaQR();
  if (k !== "musica") cancelAnimationFrame(eqGiro);
  const v = VISTE[k] ? k : "protezione"; $$(".vista").forEach((s) => s.classList.toggle("su", s.id === "v-" + v)); tabs(v); VISTE[v](); scrollTo(0, 0);
}
addEventListener("hashchange", mostra);

/* ================= profilo e avvio ================= */
function avatar() {
  const t = $("#io-tasto"); t.innerHTML = IO ? (IO.foto ? `<img src="${e(IO.foto)}" alt="">` : `<b>${e(IO.nome.split(/\s+/).map((x) => x[0]).join("").slice(0, 2).toUpperCase())}</b>`) : ic("persona", 22);
  t.setAttribute("aria-label", IO ? `Il profilo di ${IO.nome}` : "Entra"); $("#avvisi-tasto").hidden = !IO;
}
async function entrato() {
  avatar(); Insieme.entrato();
  if (IO) try { const { avvisi } = await api("GET", "/api/avvisi"); $("#avvisi-tasto .pallino").hidden = !avvisi.some((a) => !a.letto); } catch {}
}
async function esci() { try { await api("POST", "/api/esci", {}); } catch {} IO = null; avatar(); Insieme.entrato(); brindisi("Sei uscito"); vai("#protezione"); }
async function salvaFoto(dati) {
  let r; try { r = await fetch("/api/foto", { method: dati ? "POST" : "DELETE", headers: { "X-Dama": "1", "Content-Type": "image/jpeg" }, body: dati || undefined, credentials: "same-origin" }); } catch { throw new Error("Sei senza connessione: riprova dopo."); }
  const o = await r.json().catch(() => ({})); if (!r.ok) throw new Error(o.errore || "La foto non è stata salvata"); IO.foto = o.foto; avatar();
}
Insieme.prepara({
  app: "shield", nome: "Dama Shield", indirizzo: HOST, segreto: "PIN", chi: "Il tuo nome", sorelle: Object.keys(DAMA).filter((h) => h !== HOST),
  io: () => (IO ? { nome: IO.nome, ruolo: IO.ruolo === "capo" ? "Gestisce Dama Shield" : "Profilo Dama Shield", foto: IO.foto, colore: IO.colore } : null),
  api, foto: { salva: salvaFoto, togli: () => salvaFoto(null) }, dice: brindisi, esci, rientrato: () => vai("#entra"),
  cambia: (vecchio, nuovo) => api("POST", "/api/pin", { vecchio, nuovo }), profili: () => PROFILI.map((p) => ({ id: p.id, nome: p.nome })),
  righe: () => [{ ic: "scudo", t: "Il tuo telefono", s: "Lista di sicurezza", fai: () => vai("#sicurezza") }],
  musica: window.DamaMusica && { acceso: () => DamaMusica.stato().si, metti: (si) => (si ? DamaMusica.accendi() : DamaMusica.spegni()) },
});
window.Gruppo?.prepara({ nome: "Dama Shield", api, io: () => IO, dove: () => location.hash.slice(0, 40), segreto: "PIN", elimina: (pin) => api("POST", "/api/io/elimina", { pin }), eliminato: () => { IO = null; avatar(); Insieme.entrato(); brindisi("Account eliminato"); vai("#protezione"); }, font: "system-ui", titolo: "Fumetto", titoloPeso: "400", titoloSpazio: ".02em", dice: brindisi,
  stile: { fondo: "var(--piano2)", piano: "var(--piano)", testo: "var(--testo)", testo2: "var(--testo2)", bordo: "var(--k)", filo: "3px", link: "var(--main-t)", rosso: "var(--rosso)" } });
Colori.collega({ salva: () => {} });
$("#io-tasto").onclick = () => { if (IO) { Insieme.apri("profilo"); Insieme.aggiorna(); } else vai("#entra"); };
$("#avvisi-tasto").onclick = () => vai("#avvisi");
if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => {});
window.DamaMusica?.prepara({ app: "shield", tasto: "#musica-tasto", dice: brindisi });
{ const q = new URLSearchParams(location.search), t = [q.get("testo"), q.get("link")].filter(Boolean).join(" ").trim() || q.get("titolo") || "";
  if (t) history.replaceState(null, "", "/#controlla?t=" + encodeURIComponent(t.slice(0, 3000))); else if (location.search) history.replaceState(null, "", "/" + location.hash); }
(async () => {
  try { const r = await api("GET", "/api/io"); IO = r.io || null; PUSH = r.push || ""; ATTIVA = !!r.attiva; } catch {}
  await entrato(); mostra();
})();
