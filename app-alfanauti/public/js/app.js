// Alfanauti Club: navigazione, comandi, moduli e sincronizzazione
import { S, $, api, daCopia, inCopia, memo, VERSIONE, io, inStaff, plur, nomeTessera } from "./base.js?v=__VERSIONE__";
import * as V from "./viste.js?v=__VERSIONE__";
import * as P from "./plancia.js?v=__VERSIONE__";
import { ic, esc } from "./grafica.js?v=__VERSIONE__";
import { strada } from "./strada.js?v=__VERSIONE__";
import { QUIZ } from "./storia.js?v=__VERSIONE__";
import { Insieme, usa, segui, finestraAperta, apriFinestra } from "./profilo.js?v=__VERSIONE__";
import { Gruppo, collega, segna } from "./societa.js?v=__VERSIONE__";

const vista = $("#vista"), foglio = $("#foglio"), domanda = $("#domanda"), fermo = matchMedia("(prefers-reduced-motion: reduce)").matches;
const aspetta = (ms) => new Promise((r) => setTimeout(r, ms));

/* ---------- avvisi a comparsa e domande ---------- */
const toast = $("#avviso"); let timerAvviso;
function avviso(t, male = false) {
  const a = toast, su = foglio.open ? foglio : document.body; if (a.parentNode !== su) su.append(a); // sopra al foglio aperto
  a.textContent = t; a.className = male ? "si male" : "si"; clearTimeout(timerAvviso); timerAvviso = setTimeout(() => (a.className = male ? "male" : ""), male ? 5200 : 3400);
}
function chiedi(t, si = "Sì, conferma") {
  return new Promise((fine) => {
    domanda.innerHTML = `<div class="fcorpo" style="padding-top:26px"><h2 style="font-size:24px" tabindex="-1" autofocus>${t}</h2><button class="b largo" value="1">${si}</button><button class="b due largo" value="">No, torna indietro</button></div>`;
    domanda.onclick = (e) => { const b = e.target.closest("button"); if (b || e.target === domanda) { domanda.returnValue = b?.value || ""; domanda.close(); } };
    domanda.onclose = () => fine(domanda.returnValue === "1"); domanda.returnValue = ""; domanda.showModal();
  });
}

/* ---------- rotte ---------- */
const CAPITOLI = ["salita", "modelli", "corse", "motori", "marchio", "persone", "luoghi", "parole", "officina", "quiz"];
const ROTTE = {
  "": [() => V.home(), ""], tappe: [() => V.leTappe(), "Le tappe"], tessera: [() => V.laMia(), "Tessera"], tessere: [(a) => (a ? V.unaTessera(a) : V.tessere()), "Le tessere"], richiedi: [(a) => V.richiedi(a), "Richiedi la tessera"], collega: [(a) => V.collega(a), "Collega la tessera"],
  gadget: [() => V.gadget(), "Gadget e divise"], ordini: [() => V.ordini(), "Prenotazioni"], storia: [(a) => (CAPITOLI.includes(a) ? V[a]() : V.storia()), "Storia Alfa Romeo"], passaporto: [() => V.passaporto(), "Passaporto"], vantaggi: [() => V.vantaggi(), "Vantaggi"],
  garage: [() => V.garage(), "Garage"], bacheca: [() => V.bacheca(), "Bacheca"], club: [() => V.club(), "Il club"], messaggi: [() => V.messaggi(), "Messaggi"], profilo: [() => V.profilo(), "Profilo"], accesso: [(a, b) => V.accesso(a, b), "Accesso"],
  installa: [() => V.installa(), "L’app sul telefono"], privacy: [() => V.home(), "Privacy"], plancia: [(a, b) => P.plancia(a, b), "Plancia"], verifica: [() => V.verifica(S.verifica), "Verifica tessera"],
};
const TAB = { "": "", tappe: "tappe", tessera: "tessera", collega: "tessera", tessere: "tessera", richiedi: "tessera", gadget: "gadget", ordini: "gadget", storia: "storia" };
const PADRE = (r) => (r.k === "verifica" ? (inStaff() ? "#/plancia" : "#/") : r.k === "richiedi" ? "#/tessere/" + (r.a || "") : r.k === "ordini" ? "#/gadget" : r.k === "tessere" ? (r.a ? "#/tessere" : io() ? "#/tessera" : "#/") : r.k === "storia" || r.k === "plancia" ? (r.b ? `#/${r.k}/${r.a === "presenze" ? "tappe" : r.a}` : r.a ? `#/${r.k}` : r.k === "plancia" ? "#/profilo" : "#/") : "#/");
function rotta() {
  let t = location.hash.replace(/^#\/?/, ""); try { t = decodeURIComponent(t); } catch {} const h = t.split("/").map((x) => x.slice(0, 60));
  if (!location.hash && location.pathname.startsWith("/t/")) return { k: "verifica", a: location.pathname.slice(3, 40).toUpperCase(), b: "", id: "verifica" };
  const k = Object.hasOwn(ROTTE, h[0]) && h[0] !== "verifica" ? h[0] : "", conFoglio = ["tappe", "gadget"].includes(k);
  return { k, a: h[1] || "", b: h[2] || "", id: conFoglio ? k : (k === "plancia" && h[1] === "soci" ? [k, h[1]] : [k, h[1], h[2]]).filter(Boolean).join("/"), foglio: conFoglio ? h[1] || "" : k === "plancia" && h[1] === "soci" ? h[2] || "" : "", h: location.hash };
}
const vai = (h, sostituisci = false) => { cliccato = true; if (sostituisci) location.replace(h); else if (location.hash === h) cambia(); else location.hash = h; };

/* ---------- disegno: si aggiorna solo quello che è cambiato ---------- */
const parti = new Map(); // elemento → ultimo modello usato
const sostituisci = (el, nodi) => el.replaceChildren(...nodi, ...[...el.children].filter((x) => x.hasAttribute("data-mio"))); // data-mio: pezzi aggiunti dagli script, restano
const figli = (e) => [...e.childNodes].filter((x) => !(x.nodeType === 1 && x.hasAttribute("data-mio")));
function innesta(dom, v, n) {
  if (v.isEqualNode(n)) return;
  if (v.nodeType !== 1 || n.nodeType !== 1 || v.nodeName !== n.nodeName) { dom.replaceWith(n.cloneNode(true)); return; }
  for (const { name } of [...v.attributes]) if (!n.hasAttribute(name)) dom.removeAttribute(name);
  for (const { name, value } of [...n.attributes]) if (v.getAttribute(name) !== value) dom.setAttribute(name, value);
  const a = figli(dom), b = [...v.childNodes], c = [...n.childNodes];
  if (a.length !== b.length || b.length !== c.length) { sostituisci(dom, c.map((x) => x.cloneNode(true))); return; }
  b.forEach((x, i) => innesta(a[i], x, c[i]));
}
function metti(el, html, nuovo) {
  const t = document.createElement("template"); t.innerHTML = `<div>${html}</div>`; const m = t.content.firstChild, v = parti.get(el); parti.set(el, m);
  if (nuovo || !v) { sostituisci(el, [...m.childNodes].map((x) => x.cloneNode(true))); return true; }
  if (v.isEqualNode(m)) return false;
  const a = figli(el), b = [...v.childNodes], c = [...m.childNodes];
  if (a.length !== b.length || b.length !== c.length) sostituisci(el, c.map((x) => x.cloneNode(true))); else b.forEach((x, i) => innesta(a[i], x, c[i]));
  return true;
}

let ora = null, cliccato = false, ritorno = false, fermaStrada = null; const posizioni = new Map(); history.scrollRestoration = "manual";
function testata(r) {
  const u = io(), radice = !r.a && r.k in TAB && !["tessere", "richiedi", "ordini"].includes(r.k), n = u ? S.D.messaggi.filter((m) => m.staff && !m.letto).length : 0, f = inStaff() ? V.daFare() : 0;
  metti($("#alto"), `${radice ? '<a class="marca" href="#/"><img src="/img/logo-128.webp" width="42" height="42" alt=""><span>Alfanauti Club</span></a>' : `<a class="torna" href="${PADRE(r)}" data-ritorno>${ic("indietro")}Indietro</a>`}<span class="sp"></span><button type="button" class="ins-au" data-insieme="audio"></button>${n ? `<a class="tondo" href="#/messaggi" aria-label="${plur(n, "messaggio nuovo", "messaggi nuovi")}">${ic("busta")}<span class="conta">${n}</span></a>` : ""}${inStaff() ? `<a class="tondo" href="#/plancia" aria-label="Plancia del Presidente${f ? ", " + plur(f, "cosa da fare", "cose da fare") : ""}">${ic("ingr")}${f ? `<span class="conta">${f}</span>` : ""}</a>` : ""}${u ? '<button type="button" class="ins-av" data-insieme="profilo"></button>' : `<a class="tondo" href="#/accesso" aria-label="Accedi">${ic("io")}</a>`}<button class="tondo" data-fa="menu" aria-label="Tutte le sezioni">${ic("menu")}</button>`);
  metti($("#barra"), [["", "home", "Home"], ["tappe", "strada", "Tappe"], ["tessera", "", "Tessera"], ["gadget", "maglia", "Gadget"], ["storia", "storia", "Storia"]].map(([k, i, t]) => `<a href="#/${k}" class="${i ? "" : "start"}" ${TAB[r.k] === k ? 'aria-current="page"' : ""}>${i ? ic(i) : '<img src="/img/medaglione.webp" width="60" height="60" alt="">'}<span>${t}</span></a>`).join(""));
  Insieme.disegna(); // foto, iniziali e altoparlante della testata
}
function foglioDi(r) { // fogli legati a un indirizzo: si chiudono con «indietro»
  if (!r.foglio || (S.copia && r.k==="plancia")) return null; return r.k === "tappe" ? () => V.foglioTappa(r.foglio) : r.k === "gadget" ? () => V.foglioGadget(r.foglio) : () => P.foglioSocio(r.foglio);
}
const scorsa = () => document.body.classList.toggle("scorsa", scrollY > 6); addEventListener("scroll", scorsa, { passive: true });
function disegna() {
  if (!S.D) return; const r = rotta(), nuova = !ora || ora.id !== r.id, [f, nome] = ROTTE[r.k];
  document.body.classList.toggle("in-home", r.k === ""); document.title = nome ? `${nome} | Alfanauti Club` : "Alfanauti Club";
  testata(r); requestAnimationFrame(scorsa); const cambiata = metti(vista, S.copia && ["plancia","verifica","messaggi"].includes(r.k) ? '<section class="pag"><h1>Connessione richiesta</h1><p>Appena torni online carico i dati aggiornati.</p><a class="b due" href="#/">Torna al club</a></section>' : f(r.a, r.b), nuova); ora = r;
  $("#rete").hidden = S.rete; if (cambiata) { attacca(nuova); Insieme.disegna(); } segna();
  if (r.k === "accesso" && r.a === "recupero") { vai("#/accesso", true); if (!io()) Insieme.apri("dimenticato"); } // vecchio indirizzo di «Password dimenticata»
  if (r.k === "profilo" && ["richieste", "telefoni"].includes(r.a) && io() && !S.copia) { vai("#/profilo", true); apriFinestra(r.a); } // dalle notifiche
  if (r.k === "profilo" && r.a === "segnalazioni" && io() && !S.copia) { vai("#/profilo", true); Gruppo.aggiorna().then(() => Gruppo.apri("mie")); } // «Dama Group ti ha risposto»
  if (r.k === "privacy") { vai("#/", true); Gruppo.apri("privacy"); } // vecchio indirizzo dell’informativa
  const g = foglioDi(r); if (g) { if (S.foglio?.r !== r.k + r.foglio) apri(g, r.k + r.foglio); else aggiornaFoglio(); } else if (S.foglio?.r) chiudi(true); else aggiornaFoglio();
}
function attacca(nuova) { // strada, quadro strumenti, chat
  const box = $("[data-strada]", vista); S.testa = fermaStrada?.testa() ?? null; fermaStrada?.(); fermaStrada = null;
  if (box) { const d = box.dataset; fermaStrada = strada(box, d.strada === "storia" ? { alPasso: contakm } : { segui: "arrivo", arrivo: $(`[data-id="${CSS.escape(d.arrivo)}"]`, box), da: nuova ? null : S.testa }); }
  if (nuova && ora.k === "" && S.prima) accendi();
  if (ora.k === "messaggi" || (ora.k === "plancia" && ora.a === "messaggi" && ora.b)) { scrollTo(0, document.body.scrollHeight); letti(); }
  if (ora.k === "bacheca") { memo("bacheca", String(Math.max(0, ...S.D.avvisi.map((a) => a.creato)))); }
}
function accendi() { // giro di chiave: lancette a fondo scala e spie accese, come in macchina
  setTimeout(() => (S.prima = false), 4200); if (fermo) return; const q = $(".quadro", vista), A = [...q.querySelectorAll(".ago")].map((a) => [a, a.style.getPropertyValue("--a")]);
  q.classList.add("prova"); for (const [a] of A) { a.classList.add("chiave"); a.style.setProperty("--a", "-135deg"); } q.getBoundingClientRect();
  setTimeout(() => A.forEach(([a]) => a.style.setProperty("--a", "135deg")), 450); setTimeout(() => { A.forEach(([a, v]) => { a.classList.remove("chiave"); a.style.setProperty("--a", a.dataset.a ? a.dataset.a + "deg" : v); }); q.classList.remove("prova"); }, 1250);
}
let annoOra = "";
function contakm(riga) {
  const a = riga.dataset.anno, n = riga.dataset.n; if (a !== annoOra) { annoOra = a; document.querySelectorAll(".rullo i").forEach((r, i) => (r.style.transform = `translateY(${-36 * Number(a[i])}px)`)); }
  const t = $("#tornante"); if (t) t.textContent = n;
}
async function letti() {
  if (S.copia) return; const st = ora.k === "plancia", u = ora.b; if (st ? S.D.plancia?.messaggi.some((m) => m.utente === u && !m.staff && !m.letto) : S.D.messaggi?.some((m) => m.staff && !m.letto)) { try { await api(st ? "plancia/messaggio/letto" : "messaggio/letto", { utente: u }); } catch {} }
}
function cambia() { // nuovo indirizzo
  if (S.nuova) return ricarica();
  const prima = ora; if (prima && !S.foglio?.r) posizioni.set(prima.id, scrollY); const rr = rotta(); S.sotto = !!(cliccato && rr.foglio && prima?.id === rr.id && !prima.foglio); const indietro = !cliccato || ritorno; cliccato = ritorno = false;
  const r = rotta(); if (prima?.id !== r.id) { if (S.foglio && !S.foglio.r) chiudi(true); S.quiz = r.id === "storia/quiz" ? S.quiz : null; S.timbriNuovi = r.id === "passaporto" ? S.timbriNuovi : []; if (r.k === "accesso" && r.b) S.invito = r.b; if (r.k === "accesso" && prima && !["accesso", "profilo", "", "privacy"].includes(prima.k)) S.dopo = prima.k === "verifica" ? "verifica" : prima.h; if (r.k === "verifica") cercaTessera(r.a); }
  disegna(); if (prima?.id !== r.id) { scrollTo(0, indietro ? posizioni.get(r.id) || 0 : 0); if (prima) vista.focus({ preventScroll: true }); }
}
addEventListener("hashchange", cambia);
function tornaDopo(h) { const d = S.dopo; S.dopo = ""; if (d === "verifica") { history.replaceState(null, "", location.pathname); cliccato = true; cambia(); } else vai(d || h, true); }
async function cercaTessera(c) { S.verifica = null; try { S.verifica = await api("verifica/" + encodeURIComponent(c)); } catch (e) { S.verifica = { valida: false, motivo: e.message.replace(/\.$/, "") }; } S.codiceVerifica = c; disegna(); }

/* ---------- fogli ---------- */
function apri(f, r = "") {
  const x = f(); if (!x) { if (r) vai("#/" + rotta().k, true); return; } S.foglio = { f, r };
  metti(foglio, `<div class="ftesta"><h2 id="ftitolo" tabindex="-1" autofocus>${x.titolo}</h2><button class="tondo" data-fa="chiudi" aria-label="Chiudi">${ic("chiudi")}</button></div><div class="fcorpo">${x.corpo}</div>`, true);
  if (!foglio.open) foglio.showModal(); foglio.scrollTop = 0;
}
function aggiornaFoglio() { if (!S.foglio || !foglio.open) return; const x = S.foglio.f(); if (!x) return chiudi(); metti(foglio, `<div class="ftesta"><h2 id="ftitolo" tabindex="-1" autofocus>${x.titolo}</h2><button class="tondo" data-fa="chiudi" aria-label="Chiudi">${ic("chiudi")}</button></div><div class="fcorpo">${x.corpo}</div>`); }
function chiudi(gia = false) {
  const f = S.foglio; S.foglio = null; S.lettore?.(); S.lettore = null; if (toast.parentNode !== document.body) document.body.append(toast); if (foglio.open) foglio.close();
  if (f?.r && !gia) { const r = rotta(); const su = r.k === "plancia" ? "#/plancia/soci" : "#/" + r.k; if (r.foglio) { if (S.sotto) { S.sotto = false; history.back(); } else { history.replaceState(null, "", su); ora = rotta(); testata(ora); } } }
}
foglio.addEventListener("close", () => { if (S.foglio) chiudi(); });
foglio.addEventListener("click", (e) => { if (e.target === foglio) { const b = foglio.getBoundingClientRect(); if (e.clientY < b.top || e.clientY > b.bottom || e.clientX < b.left || e.clientX > b.right) chiudi(); } });

/* ---------- dati e sincronizzazione ---------- */
let inCorso = null, daCapo = false, periodico = false;
function carica() { if (inCorso) { daCapo = true; return inCorso; } inCorso = (async () => { do { daCapo = false; await leggi(); } while (daCapo); })().finally(() => (inCorso = null)); return inCorso; }
async function leggi() {
  let d; try { d = await api("dati"); } catch (e) { S.rete = e.rete ? false : S.rete; if (!S.D) { S.D = daCopia(); S.copia = !!S.D; } if (S.D) disegna(); else if (!S.D) $("#vista").innerHTML = `<div class="avvio"><img src="/img/logo-512.webp" width="220" height="220" alt="Alfanauti Club"><p>${esc(e.message)}</p><button class="b" data-fa="riprova">Riprova</button></div>`; return; }
  if(periodico && S.rete && !S.copia && S.D && S.D.app === VERSIONE && JSON.stringify(S.D) === JSON.stringify(d)) return;
  const p = S.D; S.rete = true; S.copia = false; S.D = d; inCopia(d); segui(); novita(p, d); if (p && p.gr !== d.gr) Gruppo.aggiorna();
  if (d.app !== VERSIONE && memo("ricaricata") !== d.app) { S.nuova = d.app; if (!occupato()) return ricarica(); } disegna();
}
const occupato = () => foglio.open || domanda.open || finestraAperta() || ["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement?.tagName) || !!S.quiz;
function ricarica() { memo("ricaricata", S.nuova); S.nuova = null; location.reload(); }
function novita(p, d) { // cosa dire quando qualcosa cambia da un altro telefono
  if (!p?.io || !d.io || p.io.id !== d.io.id) return; const prima = new Set(p.timbri.map((t) => t.evento)), n = d.timbri.filter((t) => !prima.has(t.evento));
  if (n.length) { S.timbriNuovi = n.map((t) => t.evento); avviso(`Nuovo timbro: ${d.eventi.find((e) => e.id === n[0].evento)?.titolo || "raduno"}`); }
  else if (d.tessera && p.tessera && d.tessera.tipo !== p.tessera.tipo && d.tessera.tipo !== "friend") avviso(`La tua tessera ${nomeTessera(d.tessera.tipo)} è attiva. Benvenuto a bordo.`);
  else if (d.richiesta?.stato === "dapagare" && p.richiesta?.stato === "attesa") avviso("Il consiglio ha approvato la tua domanda. Ora puoi pagare la quota.");
  else if (d.messaggi.filter((m) => m.staff).length > p.messaggi.filter((m) => m.staff).length && ora?.k !== "messaggi") avviso("Nuovo messaggio dal Presidente");
  else if (d.ordini.some((o) => o.stato === "dapagare" && p.ordini.some((x) => x.id === o.id && x.stato === "prenotato"))) avviso("Un gadget che hai prenotato si può pagare");
}
let flusso, attesaFlusso = 2000, gia = false;
function ascolta() {
  if (document.hidden || flusso) return; flusso = new EventSource("/api/flusso");
  flusso.onopen = () => { if (gia) setTimeout(carica, Math.random() * 1200); gia = true; }; // il server è ripartito: può esserci una versione nuova
  flusso.onmessage = (e) => { attesaFlusso = 2000; if (!S.D || S.copia || !S.rete || Number(e.data) !== S.D.v || S.D.app !== VERSIONE) carica(); };
  flusso.onerror = () => { if (flusso?.readyState === 2) { flusso = null; setTimeout(ascolta, attesaFlusso); attesaFlusso = Math.min(30000, attesaFlusso * 2); } if (S.rete && !navigator.onLine) { S.rete = false; $("#rete").hidden = false; } };
}
const zitto = () => { flusso?.close(); flusso = null; };
document.addEventListener("visibilitychange", () => { if (document.hidden) zitto(); else { ascolta(); carica(); } });
addEventListener("online", () => { zitto(); ascolta(); carica(); }); addEventListener("offline", () => { S.rete = false; $("#rete").hidden = false; });
// Controllo dati ogni 10 secondi in primo piano, oltre al flusso eventi.
setInterval(() => {
  if (document.hidden || !navigator.onLine || inCorso) return;
  if (!flusso || flusso.readyState !== 1) ascolta();
  periodico = true; carica().finally(()=>{periodico=false;});
}, 10000);

/* ---------- comandi ---------- */
const copiaTesto = async (t) => { try { await navigator.clipboard.writeText(t); avviso("Copiato"); } catch { const x = document.createElement("textarea"); x.value = t; (foglio.open ? foglio : document.body).append(x); x.select(); const ok = document.execCommand("copy"); x.remove(); avviso(ok ? "Copiato" : t, !ok); } };
const persone = (d, max) => { const o = $("#persone", foglio); o.value = String(Math.max(1, Math.min(max, Number(o.value) + d))); };
async function manda(p, b, ok) { await api(p, b); await carica(); if (ok) avviso(ok); }
const mischia = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const opzioni = (i) => mischia([QUIZ[i][1], ...QUIZ[i][2]]);
const FA = {
  chiudi: () => chiudi(), riprova: () => carica(), gira: (b) => b.classList.toggle("dietro"), copia: (b) => copiaTesto(b.dataset.t), meno: () => persone(-1, 10), piu: () => persone(1, S.foglio?.r.startsWith("tappe") ? 8 : 10),
  menu: () => apri(menu), mostraQr: () => { apri(V.foglioQr); navigator.wakeLock?.request("screen").then((w) => foglio.addEventListener("close", () => w.release(), { once: true })).catch(() => {}); },
  pagatoTessera: (b) => manda("tessera/pagato", { id: b.dataset.id }, "Grazie. Il Presidente controlla e la tessera si attiva da sola."), annullaTessera: (b) => manda("tessera/annulla", { id: b.dataset.id }),
  pagatoOrdine: (b) => manda("ordine/pagato", { id: b.dataset.id }, "Grazie. Il Presidente controlla il pagamento."), annullaOrdine: (b) => manda("ordine/annulla", { id: b.dataset.id }, "Prenotazione annullata"),
  aderisci: (b) => manda("evento/adesione", { evento: b.dataset.id, persone: Number($("#persone", foglio).value) }, "Segnato. Ti aspettiamo."), nonVengo: (b) => manda("evento/adesione", { evento: b.dataset.id, persone: 0 }, "Tolto dalla lista"),
  calendario: (b) => { location.href = `/tappa/${b.dataset.id}.ics`; },
  async condividi(b) { const url = location.origin + b.dataset.u, t = b.dataset.t; if (navigator.share) { try { await navigator.share({ title: "Alfanauti Club", text: t, url }); } catch {} } else copiaTesto(`${t}: ${url}`); },
  divisa: (b) => { S.divisa = b.dataset.id; disegna(); }, epoca: (b) => { S.epoca = b.dataset.id; disegna(); }, spunta: (b) => manda("spunta", { chiave: b.dataset.id, on: b.getAttribute("aria-checked") !== "true" }),
  iniziaQuiz() { const o = mischia(QUIZ.map((_, i) => i)); S.quiz = { i: 0, punti: 0, ordine: o, date: [], opzioni: opzioni(o[0]) }; disegna(); scrollTo(0, 0); },
  rispondi(b) { const q = S.quiz; if (q.date[q.i]) return; q.date[q.i] = b.dataset.t; if (b.dataset.t === QUIZ[q.ordine[q.i]][1]) q.punti++; disegna(); const a = $("#avantiQuiz"); a?.focus({ preventScroll: true }); a?.scrollIntoView({ block: "nearest", behavior: fermo ? "auto" : "smooth" }); },
  async avantiQuiz() { const q = S.quiz; q.i++; if (q.i < QUIZ.length) q.opzioni = opzioni(q.ordine[q.i]); disegna(); scrollTo(0, 0); if (q.i >= QUIZ.length && io()) { try { await manda("quiz", { punti: q.punti }); } catch {} } },
  inClassifica: () => manda("profilo", { ...io(), classifica: true }, "Ora sei in classifica"), cuore: (b) => (io() ? manda("cuore", { avviso: b.dataset.id }) : vai("#/accesso/nuovo")),
  modAuto: (b) => apri(() => V.foglioAuto(b.dataset.id)), togliAuto: (b) => manda("garage/elimina", { id: b.dataset.id }, "Tolta dal garage"),
  async esci() { await window.AlfaNotifiche?.togliQui?.().catch?.(() => {}); await api("uscita", {}); memo("bacheca", "0"); inCopia(null); S.D = null; await carica(); vai("#/"); }, async installa() { const x = S.installa; S.installa = null; await x?.prompt(); disegna(); },
  async timbra(b) { await manda("plancia/timbro", { evento: b.dataset.evento, utente: b.dataset.utente }, "Timbro messo"); if (ora.k === "verifica") cercaTessera(ora.a); },
  ...P.FA,
};
const menu = () => ({ titolo: "Tutto il club", corpo: `<nav class="righe" aria-label="Tutte le sezioni">${[...(inStaff() ? [["plancia", "ingr", "Plancia del Presidente"]] : []), ["passaporto", "passaporto", "Passaporto dei raduni"], ["tessere", "tessera", "Le sette tessere"], ["vantaggi", "mano", "Vantaggi e partner"], ["garage", "auto", "Garage dei soci"], ["bacheca", "bacheca", "Bacheca"], ["storia/quiz", "coppa", "Quiz dell’alfista"], ["club", "persone", "Il club e le regole"], ["messaggi", "busta", "Scrivi al Presidente"], ["installa", "scarica", "App e suoneria del club"]].map(([h, i, t]) => `<a href="#/${h}" data-chiude>${ic(i)}<b class="t">${t}</b>${ic("avanti")}</a>`).join("")}<button type="button" data-gruppo="proprieta">${ic("documento")}<b class="t">Privacy e assistenza</b>${ic("avanti")}</button></nav>` });

document.addEventListener("click", async (ev) => {
  const a = ev.target.closest("a[href]"); if (a) { const h = a.getAttribute("href"); if (h.startsWith("#/")) { cliccato = true; ritorno = a.hasAttribute("data-ritorno"); if (S.foglio && !S.foglio.r) chiudi(true); if (h === location.hash || (h === "#/" && !location.hash && location.pathname === "/")) { ev.preventDefault(); scrollTo({ top: 0, behavior: fermo ? "auto" : "smooth" }); } } return; }
  const v = ev.target.closest("[data-vai]"); if (v) return vai(v.dataset.vai, true);
  const b = ev.target.closest("[data-fa]"); if (!b || b.disabled || b.dataset.occupato) return; const f = FA[b.dataset.fa]; if (!f) return; ev.preventDefault();
  if (b.dataset.chiedi && !(await chiedi(b.dataset.chiedi))) return;
  b.dataset.occupato = 1; try { await f(b, ev); } catch (e) { avviso(e.message, true); if (e.rete) carica(); } finally { delete b.dataset.occupato; }
});

/* ---------- moduli ---------- */
/** l'iscrizione non c'è più: su questo telefono non resta niente di quella persona e l'app riparte dalla Home */
async function eliminata() {
  try { const r = await navigator.serviceWorker?.getRegistration(), s = await r?.pushManager?.getSubscription(); await s?.unsubscribe(); } catch {}
  S.D = null; inCopia(null); try { for (const k of Object.keys(localStorage)) if (/^(alfanauti\.|cas\.alfanauti\.|insieme\.alfanauti\.|gruppo\.|(di\.)?d10\.)/.test(k)) localStorage.removeItem(k); sessionStorage.setItem("alfanauti.detto", "Iscrizione eliminata"); } catch {}
  location.replace("/");
}
const leggiModulo = (f) => { const o = {}; for (const e of f.elements) { if (!e.name || e.disabled) continue; if (e.type === "checkbox") o[e.name] = e.checked; else if (e.type === "radio") { if (e.checked) o[e.name] = e.value; } else o[e.name] = e.value; } return o; };
// vocali: senza "dove" vanno al club, con "dove" sono la risposta dello staff a quel socio
window.Vocali?.inizia({ invia: ({ testo, ...vocale }, utente) => manda(utente ? "plancia/messaggio" : "messaggio", { vocale, ...(utente && { utente }) }) });
const MODULI = {
  async iscrizione(d) { await api("iscrizione", { ...d, dispositivo: Insieme.telefono }); S.invito = ""; S.D = null; await carica(); tornaDopo("#/tessera"); avviso("Iscrizione fatta. Sei a bordo."); },
  async accesso(d) { await api("accesso", { ...d, dispositivo: Insieme.telefono }); S.D = null; await carica(); tornaDopo("#/"); avviso(`Ciao ${io().nome.split(" ")[0]}`); },
  async collega(d) { await manda("tessera/collega", d); vai("#/tessera", true); avviso("Tessera collegata. Benvenuto a bordo."); },
  async richiedi(d, f) { await manda("tessera/richiedi", { ...d, tipo: f.dataset.tipo }); vai("#/tessera", true); }, async presidente(d) { await manda("presidente", d, "Benvenuto a bordo, Presidente"); vai("#/plancia"); },
  profilo: (d) => manda("profilo", d, "Profilo salvato"),
  async elimina(d) { if (!(await chiedi("Elimino la tua iscrizione e tutti i tuoi dati?", "Sì, elimina"))) return; await api("elimina-account", d); await eliminata(); },
  async messaggio(d, f) { const t = f.elements.testo.value; f.reset(); try { await manda("messaggio", d); } catch (e) { f.elements.testo.value = t; throw e; } },
  async prenota(d, f) { await manda("ordine", { gadget: f.dataset.id, taglia: d.taglia || "", qta: Number($("#persone", foglio).value) }); chiudi(); avviso("Prenotato. Lo trovi nelle tue prenotazioni."); },
  async auto(d, f) { await manda("garage", { ...d, id: f.dataset.id }); chiudi(); avviso("Parcheggiata in garage"); },
  ...P.MODULI,
};
document.addEventListener("submit", async (ev) => {
  const f = ev.target.closest("form[data-modulo]"); if (!f) return; ev.preventDefault(); const b = f.querySelector("button:not([type=button])"), er = f.querySelector(".errore"); if (b?.disabled) return;
  if (er) er.textContent = ""; if (b) b.disabled = true; try { await MODULI[f.dataset.modulo](leggiModulo(f), f); } catch (e) { if (er) { er.textContent = e.message; er.scrollIntoView({ block: "center" }); } else avviso(e.message, true); } finally { if (b) b.disabled = false; }
});
document.addEventListener("input", (ev) => {
  const c = ev.target; if (c.dataset.scrivi) { S[c.dataset.scrivi] = c.value; aggiornaElenco(c); }
  if (c.dataset.cambia === "nascita") { const e = Math.floor((Date.parse(S.D.oggi) - Date.parse(c.value)) / 31556952000), m = c.form.querySelector(".minore"), si = e >= 0 && e < 18; m.hidden = !si; m.querySelectorAll("input:not([type=checkbox])").forEach((i) => (i.required = si)); m.querySelector("[type=checkbox]").required = si; }
});
document.addEventListener("change", async (ev) => {
  const c = ev.target; if (c.hasAttribute("data-foto") && c.files[0]) { const box = c.closest(".foto-campo"), t = box.querySelector("label span"), prima = t.textContent; t.textContent = "Carico la foto…"; try { const u = await caricaFoto(c.files[0]); box.querySelector("[name=foto]").value = u; const i = box.querySelector("img"); i.src = u; i.hidden = false; t.textContent = "Cambia foto"; } catch (e) { t.textContent = prima; avviso(e.message, true); } c.value = ""; }
});
// la ricerca aggiorna solo l'elenco: il cursore resta dov'è
const aggiornaElenco = () => { const p = document.activeElement; disegna(); if (p && p !== document.activeElement && p.isConnected) p.focus(); };
async function caricaFoto(file) { // si ricomprime sul telefono: più leggera e senza posizione GPS
  let b; try { b = await createImageBitmap(file); } catch { b = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error("Questa foto non si apre. Prova con un’altra.")); i.src = URL.createObjectURL(file); }); }
  const w = b.width, h = b.height, k = Math.min(1, 1500 / Math.max(w, h)), c = document.createElement("canvas"); c.width = Math.round(w * k); c.height = Math.round(h * k); c.getContext("2d").drawImage(b, 0, 0, c.width, c.height);
  let z = await new Promise((r) => c.toBlob(r, "image/webp", 0.84)); if (!z || z.type !== "image/webp") z = await new Promise((r) => c.toBlob(r, "image/jpeg", 0.86)); return (await api("foto", z)).url;
}

/* ---------- la tessera si muove con il dito ---------- */
let presa = null;
const inclina = (b, e) => { const q = b.getBoundingClientRect(), x = (e.clientX - q.left) / q.width - 0.5, y = (e.clientY - q.top) / q.height - 0.5, s = b.style; s.setProperty("--ry", `${(x * 22).toFixed(1)}deg`); s.setProperty("--rx", `${(-y * 16).toFixed(1)}deg`); s.setProperty("--lx", `${(90 - (x + 0.5) * 80).toFixed(0)}%`); };
const molla = () => { if (!presa) return; presa.classList.remove("tocco"); for (const p of ["--rx", "--ry", "--lx"]) presa.style.removeProperty(p); presa = null; };
document.addEventListener("pointermove", (e) => { if (fermo) return; const b = e.target.closest?.(".gira"); if (b !== presa) molla(); if (b) { if (!presa) { presa = b; setTimeout(() => presa === b && b.classList.add("tocco"), 160); } inclina(b, e); } }, { passive: true });
for (const t of ["pointerup", "pointercancel"]) document.addEventListener(t, (e) => { if (e.pointerType !== "mouse") molla(); });

/* ---------- avvio ---------- */
addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); S.installa = e; if (ora?.k === "installa") disegna(); });
P.collega({ avviso, apri, chiudi, manda, disegna, vai, chiedi, carica });
usa({ avviso, vai, carica, occupato, esci: () => FA.esci().catch((e) => avviso(e.message, true)) }); collega({ avviso, disegna, eliminata });
if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => {});
(async () => {
  const c = daCopia(), r = rotta(); if (r.k === "accesso" && r.b) S.invito = r.b;
  if(c?.io && !c.messaggi)c.messaggi=[]; if (c) { S.D = c; S.copia = true; S.rete = navigator.onLine; } // subito la copia salvata, poi i dati veri
  if (r.k === "verifica") cercaTessera(r.a); else if (c) disegna();
  await carica(); ascolta(); await aspetta(0); if (S.D && !ora) disegna();
  try { const t = sessionStorage.getItem("alfanauti.detto"); if (t) { sessionStorage.removeItem("alfanauti.detto"); avviso(t); } } catch {}
})();

// iPhone: il pizzico ignora user-scalable=no, lo fermiamo qui
for (const g of ["gesturestart", "gesturechange"]) document.addEventListener(g, (e) => e.preventDefault(), { passive: false });
