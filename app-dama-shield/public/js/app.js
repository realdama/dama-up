/* Dama Shield · l'app. Controlli anche senza rete (motore.js), profilo facoltativo, gestione per chi amministra. */
import { analizza, analizzaPassword, analizzaLink, generaPassword, DAMA } from "./motore.js";

export const HOST = "dama-shield.up.railway.app";
const VERSIONE = "1.0.1";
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
  ok: '<circle cx="12" cy="12" r="9.5"/><path d="m7.5 12.3 3 3 6-6.3"/>', forse: '<path d="M12 3 2 20h20z"/><path d="M12 10v4M12 17.5v.5"/>', male: '<circle cx="12" cy="12" r="9.5"/><path d="m8.5 8.5 7 7m0-7-7 7"/>', occhio: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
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
const vai = (h) => { if (location.hash !== h) location.hash = h; else mostra(); };

/* ---------------- barra in basso ---------------- */
const TABS = [["controlla", "Controlla", "scudo"], ["password", "Password", "chiave"], ["qr", "QR", "qr"], ["segnala", "Segnala", "megafono"], ["altro", "Altro", "altro"]];
function tabs(att) { $("#tabs").innerHTML = TABS.map(([k, n, i]) => `<a class="tab" href="#${k}"${att === k || (k === "altro" && !TABS.some((t) => t[0] === att)) ? ' aria-current="page"' : ""}>${ic(i, 24)}<span>${n}</span></a>`).join(""); }

/* ---------------- verdetto ---------------- */
const TITOLI = { sicuro: ["Nessun pericolo trovato", "Non vediamo segnali di truffa"], attenzione: ["Attenzione", "Ci sono segnali sospetti"], pericolo: ["Pericolo!", "Sembra proprio una truffa"] };
const TIPI = { link: "link", messaggio: "messaggio", numero: "numero di telefono", iban: "IBAN", password: "password" };
function verdetto(r, azioni = true) {
  const [t, s] = TITOLI[r.livello] || TITOLI.attenzione, icona = { sicuro: "ok", attenzione: "forse", pericolo: "male" }[r.livello];
  const sub = r.trovati ? [...r.trovati.link.map((x) => [x, x.host || "link"]), ...r.trovati.numeri.map((x) => [x, x.numero]), ...r.trovati.iban.map((x) => [x, "IBAN " + (x.paese || "")])] : [];
  const motivi = (r.motivi || []).filter(Boolean);
  return `<div class="verdetto ${e(r.livello)}" role="status" aria-live="polite">
  <div class="testa">${ic(icona, 54, 2.6)}<div><b>${e(t)}</b><span>${e(s)} · ${e(TIPI[r.tipo] || "")}</span></div></div>
  <div class="corpo"><div class="metro" aria-label="Rischio ${r.punteggio} su 100"><i style="width:${Math.max(4, r.punteggio)}%"></i></div>
  ${r.dama ? `<p class="nota"><b>${e(r.dama)}</b> è un’app ufficiale di Dama Group.</p>` : r.ufficiale ? `<p class="nota">Il sito è quello ufficiale di <b>${e(r.ufficiale)}</b>.</p>` : ""}
  ${motivi.length ? `<h3>Che cosa abbiamo visto</h3><ul class="motivi">${motivi.map((m) => `<li>${e(m)}</li>`).join("")}</ul>` : ""}
  ${sub.length ? `<h3>Dentro al messaggio</h3>${sub.map(([x, n]) => `<div class="mini ${e(x.livello)}"><i class="bollo"></i><div><b>${e(TITOLI[x.livello]?.[0] || "")}</b><br><code>${e(n)}</code></div></div>`).join("")}` : ""}
  ${(r.consigli || []).length ? `<h3 style="margin-top:14px">Cosa fare</h3><div class="consigli">${r.consigli.map((c) => `<p>${e(c)}</p>`).join("")}</div>` : ""}
  ${azioni ? `<div class="riga" style="margin-top:14px">${r.tipo === "link" && r.livello === "sicuro" && /^https:\/\//i.test(r.input || "") ? `<a class="b primo" href="${e(r.input)}" target="_blank" rel="noopener noreferrer" data-sicuro>Apri il link</a>` : ""}${r.livello !== "sicuro" ? `<a class="b sole" href="#segnala" data-prefill>Segnala</a>` : ""}${navigator.share ? `<button class="b" type="button" data-condividi>Avvisa qualcuno</button>` : ""}</div>` : ""}
  </div></div>`;
}
/** il risultato locale ha la stessa forma di quello del server */
const comeServer = (r) => ({ ...r, motivi: (r.motivi || []).filter((m) => m.testo).map((m) => m.testo), trovati: r.trovati ? { link: r.trovati.link.map(comeServer), numeri: r.trovati.numeri.map(comeServer), iban: r.trovati.iban.map(comeServer) } : undefined });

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
  $("#v-controlla").innerHTML = `<h1 id="t-controlla">Controlla prima di fidarti</h1><p class="sotto">Link, SMS, WhatsApp, email, numeri e IBAN: ti diciamo se ci sono segnali di truffa.</p>
  <div class="carta"><label class="campo" for="testo">Incolla qui quello che hai ricevuto<small>Resta sul tuo telefono: per il controllo non serve il profilo.</small></label>
  <textarea class="in" id="testo" placeholder="Per esempio: «Il tuo conto è sospeso, accedi qui…»" maxlength="6000" autocomplete="off" autocapitalize="off" spellcheck="false">${e(pre)}</textarea>
  <div class="riga" style="margin-top:12px"><button class="b" type="button" id="incolla">Incolla</button><button class="b primo grande" style="flex:1" type="button" id="vai">${ic("scudo", 26)} Controlla</button></div>
  <p class="piccolo" style="margin:12px 0 4px">Prova con un esempio:</p><div class="scelte">${ESEMPI.map(([n], i) => `<button type="button" data-es="${i}">${e(n)}</button>`).join("")}</div></div>
  <div id="esito"></div>
  <div class="griglia">${[["#qr", "qr", "Scansiona un QR", "Prima di aprirlo"], ["#password", "chiave", "Password", "È forte? È stata rubata?"], ["#allerta", "allarme", "Truffe del momento", "Come riconoscerle"], ["#sicurezza", "lista", "Il tuo telefono", "È protetto bene?"]].map(([h, i, t, s]) => `<a class="menu-voce" href="${h}"><span class="ic">${ic(i)}</span><span>${t}<small>${s}</small></span></a>`).join("")}</div>
  <p class="piede-dama"><b>Dama Shield</b> · un’app di Dama Group · versione ${VERSIONE}</p>`;
  $("#vai").onclick = controlla; $("#incolla").onclick = async () => { try { const t = await navigator.clipboard.readText(); if (t) { $("#testo").value = t; controlla(); } else brindisi("Non c’è niente da incollare"); } catch { brindisi("Tieni premuto nel riquadro e scegli «Incolla»"); $("#testo").focus(); } };
  $("#v-controlla").addEventListener("click", (x) => { const b = x.target.closest("[data-es]"); if (b) { $("#testo").value = ESEMPI[+b.dataset.es][1]; controlla(); } });
  if (pre) controlla();
}
async function controlla() {
  const t = $("#testo").value.trim(); if (!t) { brindisi("Incolla prima un link o un messaggio"); $("#testo").focus(); return; }
  const b = $("#vai"); b.disabled = true; b.innerHTML = `${ic("scudo", 26)} Controllo…`; let r;
  try { r = await api("POST", "/api/shield/controlla", { testo: t }); } catch { r = comeServer(analizza(t)); r.locale = true; }
  r.input = r.input || t; ultimo = { r, t }; b.disabled = false; b.innerHTML = `${ic("scudo", 26)} Controlla`;
  $("#esito").innerHTML = verdetto(r) + (r.locale ? `<p class="nota">Controllo fatto sul telefono, senza rete.</p>` : ""); $("#esito").scrollIntoView({ behavior: "smooth", block: "start" });
}
document.addEventListener("click", async (x) => {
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
    $("#forza").innerHTML = pw.value ? `<div class="metro" style="--colore:${col}"><i style="width:${(r.forza + 1) * 20}%"></i></div><p><b>${e(r.giudizio)}</b> · per indovinarla servirebbero ${e(r.tempo)}.</p>${r.motivi.length ? `<ul class="motivi" style="--colore:${col}">${r.motivi.map((m) => `<li>${e(m.testo)}</li>`).join("")}</ul>` : ""}<div class="consigli">${r.consigli.map((c) => `<p>${e(c)}</p>`).join("")}</div>` : ""; $("#rubata-esito").innerHTML = ""; };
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
  r.input = r.input || dato; ultimo = { r, t: dato };
  $("#qr-esito").innerHTML = `<div class="carta piatta"><b>Il QR contiene:</b><br><code style="word-break:break-all">${e(dato.slice(0, 500))}</code></div>` + verdetto(r);
}

/* ================= SEGNALA ================= */
const TIPI_S = [["sms", "SMS"], ["whatsapp", "WhatsApp"], ["email", "Email"], ["telefonata", "Telefonata"], ["sito", "Sito falso"], ["social", "Social"], ["app-dama", "Problema in un’app Dama"], ["virus", "Virus"], ["altro", "Altro"]];
async function vistaSegnala() {
  const pre = JSON.parse(sessionStorage.getItem("shield.segnala") || "null"); sessionStorage.removeItem("shield.segnala");
  $("#v-segnala").innerHTML = `<h1 id="t-segnala">Segnala</h1><p class="sotto">Una truffa, un sito falso, un virus o un problema in un’app Dama: arriva subito a Dama Group.</p>
  <form class="carta" id="f-segnala" novalidate><p class="campo" style="margin-bottom:4px">Di che cosa si tratta?</p><div class="scelte" role="group" aria-label="Tipo">${TIPI_S.map(([k, n], i) => `<button type="button" data-tipo="${k}" aria-pressed="${i === 0}">${e(n)}</button>`).join("")}</div>
  <label class="campo" id="riga-app" hidden>Quale app?<select class="in" name="app">${Object.values(DAMA).map((n) => `<option>${e(n)}</option>`).join("")}</select></label>
  <label class="campo">Che cosa è successo?<textarea class="in" name="testo" maxlength="3000" required placeholder="Incolla il messaggio o racconta in poche parole">${e(pre?.testo || "")}</textarea></label>
  <label class="campo">Link o numero (se c’è)<input class="in" name="link" maxlength="500" autocomplete="off" autocapitalize="off" spellcheck="false"></label>
  <label class="campo">Come ti ricontattiamo? <small>Facoltativo: email o telefono, solo se vuoi una risposta.</small><input class="in" name="contatto" maxlength="80" autocomplete="email"></label>
  <button class="b primo largo grande" type="submit">${ic("megafono", 26)} Manda la segnalazione</button></form><div id="mie"></div>`;
  let tipo = "sms"; const f = $("#f-segnala");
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
  <div class="carta nota forte" style="margin-top:16px"><h3>Ci sei già cascato?</h3><p>1. Chiama subito la banca e blocca carta e conto. 2. Cambia le password, a partire dall’email. 3. Fai denuncia alla Polizia Postale (<a href="https://www.commissariatodips.it" target="_blank" rel="noopener noreferrer">commissariatodips.it</a>) o ai Carabinieri. 4. Segnalalo qui, così avvisiamo gli altri.</p><a class="b sole" href="#segnala">Segnala</a></div>`;
}

/* ================= APP UFFICIALI ================= */
function vistaApp() {
  $("#v-app").innerHTML = `<h1 id="t-app">App ufficiali Dama</h1><p class="sotto">Tutte le app di proprietà di Dama Group. Un indirizzo diverso da questi non è nostro.</p>
  <div class="elenco">${Object.entries(DAMA).map(([h, n]) => `<a class="voce" href="https://${e(h)}" target="_blank" rel="noopener" data-sicuro style="text-decoration:none;color:inherit"><span class="ic">${ic("app")}</span><span class="tx"><b>${e(n)}</b><small>${e(h)}</small></span></a>`).join("")}</div>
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
  const v = $("#v-entra"); if (IO) { v.innerHTML = `<div class="ingresso"><img class="logo-grande" src="/img/logo.svg" alt=""><h1 id="t-entra" style="text-align:center">Ciao ${e(IO.nome)}!</h1><div class="carta"><p>Sei dentro Dama Shield.</p><a class="b primo largo" href="#controlla">Vai ai controlli</a></div></div>`; return; }
  v.innerHTML = `<div class="ingresso"><img class="logo-grande" src="/img/logo.svg" alt="Dama Shield"><h1 id="t-entra" style="text-align:center">${ATTIVA ? "Attiva Dama Shield" : "Entra"}</h1>
  <p class="sotto" style="text-align:center">Per controllare non serve il profilo. Serve per salvare la tua lista di sicurezza, seguire le tue segnalazioni e ricevere avvisi.</p>
  ${ATTIVA ? `<form class="carta" id="f-attiva"><p>Primo accesso: crea il profilo di chi gestisce l’app con il codice di attivazione.</p><label class="campo">Codice di attivazione<input class="in" name="codice" autocomplete="off" autocapitalize="characters" required></label><label class="campo">Il tuo nome<input class="in" name="nome" autocomplete="name" maxlength="40" required></label><label class="campo">Scegli un PIN di 6 cifre<input class="in pin" name="pin" inputmode="numeric" pattern="[0-9]{6}" maxlength="6" type="password" autocomplete="new-password" required></label><button class="b primo largo grande" type="submit">Attiva</button></form>`
  : `<form class="carta" id="f-entra"><label class="campo">Il tuo nome<input class="in" name="nome" autocomplete="username" maxlength="40" required></label><label class="campo">PIN<input class="in pin" name="pin" inputmode="numeric" pattern="[0-9]{6}" maxlength="6" type="password" autocomplete="current-password" required></label><button class="b primo largo grande" type="submit">Entra</button>${window.Insieme ? Insieme.piede() : ""}</form>
  <details class="carta"><summary><b>Hai un codice d’invito?</b></summary><form id="f-invito" style="margin-top:12px"><label class="campo">Codice d’invito<input class="in" name="codice" autocomplete="off" autocapitalize="characters" required placeholder="ABCD-EFGH"></label><label class="campo">Il tuo nome<input class="in" name="nome" autocomplete="name" maxlength="40" required></label><label class="campo">Scegli un PIN di 6 cifre<input class="in pin" name="pin" inputmode="numeric" pattern="[0-9]{6}" maxlength="6" type="password" autocomplete="new-password" required></label><button class="b sole largo" type="submit">Crea il profilo</button></form></details>`}</div>`;
  const invia = (via) => async (x) => { x.preventDefault(); const f = x.target, b = f.querySelector("[type=submit]"); b.disabled = true; try { const r = await api("POST", via, { ...Object.fromEntries(new FormData(f)), tel: window.Insieme?.telefono || "" }); IO = r.io; ATTIVA = false; await entrato(); brindisi(`Ciao ${IO.nome}!`); vai("#controlla"); } catch (er) { brindisi(er.message); b.disabled = false; } };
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

/* ================= INSTALLA ================= */
let prontoInstalla = null; addEventListener("beforeinstallprompt", (x) => { x.preventDefault(); prontoInstalla = x; });
function vistaInstalla() {
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  $("#v-installa").innerHTML = `<h1 id="t-installa">Metti Dama Shield sul telefono</h1><div class="carta">${ios ? `<ol style="margin:0;padding-left:22px;line-height:1.6"><li>Apri questa pagina con <b>Safari</b>.</li><li>Tocca <b>Condividi</b> (il quadrato con la freccia in su).</li><li>Scegli <b>Aggiungi alla schermata Home</b>, poi <b>Aggiungi</b>.</li></ol>` : prontoInstalla ? `<button class="b primo largo grande" type="button" id="installa">Installa Dama Shield</button>` : `<p>Apri il menu del browser (i tre puntini) e scegli <b>Installa app</b> o <b>Aggiungi a schermata Home</b>.</p>`}</div><div class="carta"><h3>Pronta per Apple e Google</h3><p class="piccolo">Dama Shield è un’app web installabile: icone, schermata d’avvio, notifiche e funzionamento senza rete sono già pronti. Per pubblicarla negli store serve un account sviluppatore Apple o Google di Dama Group.</p></div>`;
  $("#installa")?.addEventListener("click", async () => { prontoInstalla.prompt(); await prontoInstalla.userChoice; prontoInstalla = null; vistaInstalla(); });
}

/* ================= ALTRO ================= */
function vistaAltro() {
  const voci = [["#sicurezza", "lista", "Il tuo telefono", "Lista di sicurezza e punteggio"], ["#allerta", "allarme", "Truffe del momento", "Come riconoscerle e cosa fare"], ["#app", "app", "App ufficiali Dama", "Riconosci quelle vere"],
    ...(IO?.ruolo === "capo" ? [["#gestione", "ingranaggio", "Gestione", "Segnalazioni, anomalie, stato delle app"]] : []), [IO ? "#avvisi" : "#entra", "campana", "Avvisi e notifiche", IO ? "Le ultime notizie per te" : "Entra per riceverli"],
    [IO ? "#profilo" : "#entra", "persona", IO ? "Il tuo profilo" : "Entra o crea il profilo", IO ? "Foto, PIN, telefoni collegati" : "Facoltativo"], ["#colori", "colori", "Colori", "Chiaro, scuro e tavolozze"], ["#installa", "telefono", "Metti l’app sul telefono", "iPhone e Android"], ["/privacy.html", "privacy", "Privacy", "Che cosa sappiamo di te: quasi niente"],
    ...(IO ? [["#esci", "esci", "Esci", "Da questo telefono"]] : [])];
  $("#v-altro").innerHTML = `<h1 id="t-altro">Altro</h1><div class="menu">${voci.map(([h, i, t, s]) => `<a class="menu-voce" href="${h}"><span class="ic">${ic(i)}</span><span>${t}<small>${s}</small></span></a>`).join("")}</div><p class="piede-dama"><b>Dama Shield</b> · proprietà di Dama Group · versione ${VERSIONE}</p>`;
}

/* ================= navigazione ================= */
const VISTE = { controlla: vistaControlla, password: vistaPassword, qr: vistaQR, segnala: vistaSegnala, altro: vistaAltro, sicurezza: vistaSicurezza, allerta: vistaAllerta, app: vistaApp, gestione: vistaGestione, entra: vistaEntra, avvisi: vistaAvvisi, installa: vistaInstalla };
function mostra() {
  const k = location.hash.slice(1).split("?")[0] || "controlla";
  if (k === "profilo") { history.replaceState(null, "", "#altro"); if (IO) { Insieme.apri("profilo"); Insieme.aggiorna(); } else vai("#entra"); return mostra(); }
  if (k === "colori") { history.replaceState(null, "", "#altro"); Colori.apri(); return mostra(); }
  if (k === "esci") { esci(); return; }
  if (k !== "qr") fermaQR();
  const v = VISTE[k] ? k : "controlla"; $$(".vista").forEach((s) => s.classList.toggle("su", s.id === "v-" + v)); tabs(v); VISTE[v](); scrollTo(0, 0);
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
async function esci() { try { await api("POST", "/api/esci", {}); } catch {} IO = null; avatar(); Insieme.entrato(); brindisi("Sei uscito"); vai("#controlla"); }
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
});
Colori.collega({ salva: () => {} });
$("#io-tasto").onclick = () => { if (IO) { Insieme.apri("profilo"); Insieme.aggiorna(); } else vai("#entra"); };
$("#avvisi-tasto").onclick = () => vai("#avvisi");
if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => {});
(async () => {
  try { const r = await api("GET", "/api/io"); IO = r.io || null; PUSH = r.push || ""; ATTIVA = !!r.attiva; } catch {}
  await entrato(); mostra();
})();
