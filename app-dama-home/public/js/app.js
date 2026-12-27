// Dama Home · avvio, navigazione e comandi
import { S, $, e, n, ic, api, avviso, mem, coda, scrivi, scarica, CODA, grezzo, prepara, disp, visibili, manda, sincronizza, apriCanale, chiudiCanale, PASSO, vibra, BUILD } from "./base.js?v=__BUILD__";
import { vistaCasa, polso } from "./casa.js?v=__BUILD__";
import * as W from "./viste.js?v=__BUILD__";
import { vistaAccount, passiSkill, AC, servizio } from "./guide.js?v=__BUILD__";
import * as R from "./persone.js?v=__BUILD__";
import * as G from "./foglio.js?v=__BUILD__";
import { MODULI, suFile, TOCCHI, usaAnimali, vistaAnimali } from "./animali.js?v=__BUILD__";
import { Insieme, musica, usa, segui, finestraAperta } from "./profilo.js?v=__BUILD__";
import { Gruppo, usaGruppo } from "./societa.js?v=__BUILD__";

/* ---- aspetto ---- */
// chiaro, scuro e colori stanno nella finestra Colori (avvio.js): qui solo la grandezza delle scritte
function aspetto() { document.documentElement.dataset.lettere = mem.leggi("lettere", "normali"); }
aspetto();
const scorsa = () => document.body.classList.toggle("scorsa", scrollY > 6); addEventListener("scroll", scorsa, { passive: true });

// iPhone: niente ingrandimenti per errore con due dita
document.addEventListener("gesturestart", (x) => x.preventDefault());

/* ---- pagine ---- */
const via = () => { const [a, ...b] = decodeURIComponent(location.hash.slice(1)).split("/"); return [a || "casa", b.join("/")]; };
const PAG = { casa: vistaCasa, dispositivi: W.vistaDispositivi, stanza: W.vistaStanza, telecamere: W.vistaTelecamere, chat: W.vistaChat, gestione: W.vistaGestione, altro: W.vistaAltro, account: vistaAccount, scene: W.vistaScene, automazioni: W.vistaAutomazioni, memoria: W.vistaMemoria, famiglia: R.vistaFamiglia, messaggi: R.vistaMessaggi, profilo: R.vistaProfilo, famiglie: R.vistaFamiglie, energia: W.vistaEnergia, eventi: W.vistaEventi, siri: W.vistaSiri, impostazioni: W.vistaImpostazioni, animali: vistaAnimali };
const BARRE = { fam: [["casa", "house", "Casa"], ["dispositivi", "lightbulb", "Dispositivi"], ["chat", "mic", "Parla"], ["messaggi", "messages-square", "Chat"], ["gestione", "sticky-note", "Note"]], ospite: [["casa", "house", "Casa"], ["dispositivi", "lightbulb", "Dispositivi"], ["chat", "mic", "Parla"], ["telecamere", "telecamera", "Telecamere"], ["altro", "menu", "Menu"]] };
const GRUPPO = { casa: "casa", stanza: "casa", dispositivi: "dispositivi", chat: "chat", messaggi: "messaggi", gestione: "gestione" }; // il colore della pagina, se ne hai scelto uno
let pagina = "", ini = null, iniziali = null;
function telaio() {
  const [p] = via(), BARRA = BARRE[S.io.ruolo === "ospite" ? "ospite" : "fam"], att = BARRA.some((b) => b[0] === p) ? p : p === "stanza" ? "casa" : "";
  $("#app").innerHTML = `<main id="vista"></main><div id="sopra"></div><nav id="barra" aria-label="Pagine">${BARRA.map(([k, i, t]) => `<a href="#${k}" ${k === att ? 'aria-current="page"' : ""} class="${k === "chat" ? "voce" : ""}">${k === "chat" ? `<i>${ic(i)}</i>` : ic(i)}<span>${t}</span>${k === "messaggi" ? '<b class="bollo" id="nuovi" hidden></b>' : ""}</a>`).join("")}</nav>`;
}
export function disegna(forza) {
  const [p, q] = via();
  if (!S.io || !S.stato) return;
  if (!$("#vista")) { telaio(); forza = true; }
  const v = $("#vista"), f = PAG[p] || PAG.casa, attivo = document.activeElement;
  // mentre si scrive o si trascina la pagina resta ferma; i dati nuovi arrivano appena si finisce
  if (!forza && (S.trascina || (v.contains(attivo) && /INPUT|SELECT|TEXTAREA/.test(attivo.tagName)))) return;
  let h; try { h = f(q); } catch (x) { console.error(x); h = `<div class="vuoto">${ic("triangle-alert")}<b>Questa pagina ha un problema</b><p>Riprova tra poco.</p></div>`; }
  if (v._h !== h) { const ap = [...v.querySelectorAll("details")].map((d) => d.open), sk = $("#skill")?.innerHTML, sc = [...v.querySelectorAll(".scorri")].map((x) => x.scrollLeft); v._h = h; v.innerHTML = h; if (!forza) { v.querySelectorAll("details").forEach((d, i) => { if (ap[i] != null) d.open = ap[i]; }); if (sk && $("#skill")) $("#skill").innerHTML = sk; v.querySelectorAll(".scorri").forEach((x, i) => { x.scrollLeft = sc[i] || 0; }); } }
  v.className = p === "casa" ? "piena" : ""; v.dataset.v = GRUPPO[p] || "altro";
  const so = $("#sopra"), quale = p === "chat" ? "casa" : p === "messaggi" && q ? q : ""; if (so.dataset.q !== quale) { so.dataset.q = quale; so.innerHTML = !quale ? "" : p === "chat" ? W.scrivi() : R.scriviPosta(q); }
  const nu = $("#nuovi"), k = R.daLeggere(); if (nu) { nu.hidden = !k; nu.textContent = k > 99 ? "99+" : k; }
  muoviPolso(); requestAnimationFrame(scorsa); if (G.foglio.tipo === "dispositivo") G.aggiornaDispositivo(); Insieme.disegna();
}
function vaiPagina() {
  const [p, q] = via(); if (!S.io) return mostraEntra();
  if (p === "dispositivo") { history.replaceState(null, "", "#casa"); vaiPagina(); setTimeout(() => G.apriDispositivo(q), 60); return; }
  if (p === "invito") { history.replaceState(null, "", "#casa"); }
  if (p === "dimenticati") { history.replaceState(null, "", "#casa"); vaiPagina(); if (S.io.ruolo === "capo") setTimeout(() => { Insieme.apri("richieste"); Insieme.aggiorna(); }, 60); return; } // dalla notifica «Accesso da ripristinare»
  const chiave = p + "/" + q, nuova = chiave !== pagina, stessa = p === "animali" && q && pagina.split("/")[1] === q.split("/")[0]; pagina = chiave; if (nuova) G.chiudi(); telaio(); disegna(true); if (nuova && !stessa) scrollTo(0, 0); // da una parte all'altra della stessa scheda si resta dove si è
  if (p === "chat") caricaChat(); if (p === "messaggi" && q) posta(q, true); if (p === "famiglie") api("famiglie").then((d) => { R.FM.d = d; disegna(true); }).catch((x) => avviso(x.message, "no")); if (p === "energia") caricaEnergia(); if (p === "siri") api("siri-dati").then((d) => { W.SI.d = d; disegna(true); }).catch((x) => avviso(x.message, "no"));
}
addEventListener("hashchange", vaiPagina); addEventListener("stato", () => disegna());
addEventListener("fuori", () => { chiudiCanale(); G.chiudi(); mostraEntra(); });
addEventListener("polso", muoviPolso);
let animaP;
function muoviPolso() { const p = $("#polso"); if (!p) return; if (p.dataset.r !== String(S.rete) + S.ultimo) { p.dataset.r = String(S.rete) + S.ultimo; p.innerHTML = polso(); } const r = p.querySelector(".r"); if (r && r.dataset.t !== String(S.ultimo)) { r.dataset.t = S.ultimo; animaP = r.animate([{ strokeDashoffset: 44 }, { strokeDashoffset: 0 }], { duration: PASSO, fill: "forwards" }); animaP.currentTime = Math.min(PASSO, Date.now() - S.ultimo); } }
async function mostraEntra() { try { ini ||= await api("inizio"); } catch { ini = null; $("#app").innerHTML = `<div class="avvio"><img src="/img/logo.svg" width="96" height="96" alt=""><p>Manca la rete</p><button class="bot" data-a="ricarica">Riprova</button></div>`; return; } const [p, q] = via(); $("#app").innerHTML = W.vistaEntra(ini, p === "invito" ? q : null); }
async function entrato(r) { S.io = r.io; ini = null; if (/^#invito/.test(location.hash)) history.replaceState(null, "", "#casa"); await sincronizza(true); apriCanale(); vaiPagina(); }

/* ---- chat di famiglia ---- */
const inFondo = () => innerHeight + scrollY > document.body.scrollHeight - 160;
let giuFino = 0; document.addEventListener("load", (ev) => { if (ev.target.tagName === "IMG" && ev.target.closest("#posta") && Date.now() < giuFino) fondo(); }, true); document.addEventListener("touchmove", () => { giuFino = 0; }, { passive: true });
async function posta(a, giu) { giu ||= inFondo(); if (giu) giuFino = Date.now() + 6000; disegna(true); if (giu) fondo(); await R.caricaPosta(a); if (via()[0] === "messaggi" && via()[1] === a) { disegna(true); if (giu) fondo(); } }
const aperta = () => (via()[0] === "messaggi" && via()[1]) || "";
addEventListener("posta", () => { disegna(true); fondo(); });
addEventListener("messaggio", async (ev) => { const a = aperta(), st = ev.detail; await sincronizza(); if (a && (st === a || String(st).includes(a))) posta(a); });
addEventListener("stato", () => { const a = aperta(); if (a && S.stato.chat?.[a]?.nuovi && document.visibilityState === "visible" && R.P.a === a && !posta.va) { posta.va = true; posta(a).finally(() => { posta.va = false; }); } });
/* ---- chat con la casa ---- */
let chatPronta = false;
const fondo = () => requestAnimationFrame(() => scrollTo({ top: document.body.scrollHeight }));
async function caricaChat() { if (chatPronta) return fondo(); try { S.chat = (await api("chat")).chat; chatPronta = true; mem.scrivi("chat", S.chat.slice(-30)); } catch { S.chat = mem.leggi("chat", []); } disegna(true); fondo(); }
async function parla(testo, conferma, ripeti) { // ripeti: la domanda è già in chat, mancava solo il permesso
  testo = testo.trim(); if (!testo || S.pensa) return; if (!conferma && !ripeti) S.chat.push({ chi: "io", testo, ts: Date.now() }); S.pensa = true; disegna(true); fondo();
  let r; try { r = (await api("chat", { testo, conferma, ripeti }, { tempo: 90000 })).risposta; S.chat.push(r); } catch (x) { S.chat.push({ chi: "casa", testo: x.message, ts: Date.now() }); }
  S.pensa = false; disegna(true); fondo(); sincronizza(); mem.scrivi("chat", S.chat.slice(-30));
  if (r && mem.leggi("parla", false)) diAlta(r.testo); const a = r?.extra?.find((x) => x.subito); if (a) setTimeout(() => extra(a), 500);
}
function diAlta(t) { try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t.replace(/•/g, "").replace(/°/g, " gradi")); u.lang = "it-IT"; const v = speechSynthesis.getVoices().filter((x) => x.lang.startsWith("it")); u.voice = v.find((x) => /premium|enhanced|siri|google/i.test(x.name)) || v[0] || null; musica.zitta(); u.onend = u.onerror = () => setTimeout(musica.riparti, 80); speechSynthesis.speak(u); } catch {} }
function extra(a, frase) { if (a.t === "vai") location.hash = a.a; else if (a.t === "dispositivo") G.apriDispositivo(a.id); else if (a.t === "conferma") parla(a.frase, true); else if (a.t === "permesso") Gruppo.permesso().then((si) => si && parla(a.frase, false, true)); else if (a.t === "comando") manda(a.id, a.k, a.v, true).then((ok) => ok && avviso("Fatto")); }
/* ---- voce: riconoscimento del telefono dove c'è, altrimenti ascolta il server ---- */
let orecchio = null, sordo = mem.leggi("sordo", false);
const daSchermata = matchMedia("(display-mode: standalone)").matches || navigator.standalone;
function ascolta() {
  if (orecchio) return orecchio.stop(); const R_ = window.SpeechRecognition || window.webkitSpeechRecognition, server = S.stato.orecchio && navigator.mediaDevices?.getUserMedia && window.MediaRecorder;
  if (R_ && !sordo && !(daSchermata && /iPhone|iPad/.test(navigator.userAgent) && server)) return ascoltaTelefono(R_, server);
  if (server) return ascoltaServer(); $(".scrivi input[name=t]")?.focus(); avviso("Usa il microfono della tastiera: tocca e parla.");
}
function schermoVoce(t) { let d = $("#ascolto"); if (!d) { Insieme.microfono(true); d = document.createElement("div"); d.id = "ascolto"; d.className = "ascolto"; d.innerHTML = `<button class="scoppio" aria-label="Ho finito">${ic("mic")}</button><p role="status"></p><button class="bot" data-x>Annulla</button>`; document.body.append(d); d.querySelector(".scoppio").onclick = () => orecchio?.stop(); d.querySelector("[data-x]").onclick = () => { const o = orecchio; if (o) { o.annulla = true; o.stop(); } fineVoce(); }; } d.querySelector("p").textContent = t; return d; }
const fineVoce = () => { $("#ascolto")?.remove(); orecchio = null; Insieme.microfono(false); };
function detto(t) { const a = aperta(); if (!t.trim()) return; if (a) { const i = $(".scrivi input[name=t]"); i.value = t; return; } if (via()[0] !== "chat") location.hash = "chat"; setTimeout(() => parla(t), 60); }
function ascoltaTelefono(R_, server) {
  const o = new R_(); let t = ""; o.lang = "it-IT"; o.interimResults = true; orecchio = o; schermoVoce("Ti ascolto"); vibra(12);
  o.onresult = (ev) => { t = [...ev.results].map((x) => x[0].transcript).join(" "); if ($("#ascolto")) schermoVoce(t); };
  o.onerror = (ev) => { if (/not-allowed|service|network|language/.test(ev.error)) { o.annulla = true; sordo = true; mem.scrivi("sordo", true); fineVoce(); if (server) ascoltaServer(); else avviso("Permetti il microfono, oppure usa quello della tastiera.", "no"); } };
  o.onend = () => { if (o.annulla) return orecchio === o ? fineVoce() : 0; fineVoce(); detto(t); }; try { o.start(); } catch { fineVoce(); }
}
async function ascoltaServer() {
  let fl; schermoVoce("Ti ascolto"); try { fl = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } }); } catch { fineVoce(); return avviso("Permetti il microfono nelle impostazioni del telefono.", "no"); }
  if (!$("#ascolto")) return fl.getTracks().forEach((x) => x.stop());
  const tipo = ["audio/webm;codecs=opus", "audio/mp4", "audio/ogg"].find((x) => MediaRecorder.isTypeSupported(x)) || "", m = new MediaRecorder(fl, tipo ? { mimeType: tipo, audioBitsPerSecond: 48000 } : {}), pezzi = [], ac = new (window.AudioContext || window.webkitAudioContext)(), an = ac.createAnalyser(), dati = new Uint8Array(1024), inizio = Date.now(); an.fftSize = 1024; ac.createMediaStreamSource(fl).connect(an); ac.resume?.();
  let voce = 0, silenzio = Date.now(), rumore = 0.012; const o = (orecchio = { annulla: false, stop: () => m.state !== "inactive" && m.stop() }); vibra(12); m.ondataavailable = (x) => x.data.size && pezzi.push(x.data); m.start(250);
  const giro = setInterval(() => { an.getByteTimeDomainData(dati); const v = Math.sqrt(dati.reduce((a, x) => a + ((x - 128) / 128) ** 2, 0) / dati.length); if (Date.now() - inizio < 350) rumore = Math.max(0.008, Math.min(0.03, v)); $(".scoppio")?.style.setProperty("--v", String(1 + Math.min(0.32, v * 2.4))); if (v > rumore * 2.2) { voce ||= Date.now(); silenzio = Date.now(); } if ((voce && Date.now() - silenzio > 1300) || Date.now() - inizio > 25000 || (!voce && Date.now() - inizio > 7000)) o.stop(); }, 60);
  m.onstop = async () => { clearInterval(giro); fl.getTracks().forEach((x) => x.stop()); ac.close().catch(() => {}); if (o.annulla) return; if (!voce) { fineVoce(); return avviso("Non ho sentito niente. Riprova."); } schermoVoce("Un attimo"); try { const { testo } = await grezzo("ascolta", new Blob(pezzi, { type: m.mimeType }), 90000); fineVoce(); detto(testo); } catch (x) { fineVoce(); avviso(x.message, "no"); } };
}
async function caricaEnergia() { try { W.EN.d = await api("energia?g=" + W.EN.g); disegna(true); } catch (x) { avviso(x.message, "no"); } }

/* ---- azioni ---- */
const fai = async (via, corpo, ok, b) => { if (b) { b.disabled = true; } try { const r = CODA.has(via) ? await scrivi(via, corpo) : await api(via, corpo, { tempo: 95000 }); if (r.coda) avviso("Salvato sul telefono: parte appena torna la rete"); else { if (ok) avviso(ok); await sincronizza(); } return r; } catch (x) { avviso(x.message, "no"); return null; } finally { if (b) b.disabled = false; } };
const vero = (b) => b.dataset.v === "1";
/** Cambia pagina senza lasciare nella cronologia quella appena finita: «indietro» non riapre un modulo già mandato. */
const vaiA = (h) => { history.replaceState(null, "", "#" + h); vaiPagina(); scrollTo(0, 0); };
const A = {
  chiudi: () => G.chiudi(), ricarica: () => location.reload(), installa: () => window.Installa.apri(),
  modo: (b) => { const m = b.dataset.m; if (m === S.stato.modo) return; S.stato.modo = m; vibra(); disegna(true); fai("modo", { modo: m }, { casa: "Casa in modalità normale", notte: "Buonanotte", fuori: "Casa protetta: ti avviso io", vacanza: "Buon viaggio: casa protetta" }[m]); },
  accendi: (b) => { const d = disp(b.dataset.id); manda(d.id, "acceso", !d.stato.acceso); },
  dispositivo: (b) => G.apriDispositivo(b.dataset.id),
  stanza: (b) => { location.hash = "stanza/" + encodeURIComponent(b.dataset.nome); },
  cmd: async (b) => { const d = disp(G.foglio.id), c = d.comandi.find((x) => x.k === b.dataset.k), v = b.dataset.b ? vero(b) : c.opz ? c.opz.find((o) => String(o.v) === b.dataset.v).v : b.dataset.v; const ok = await manda(d.id, c.k, v); if (ok && c.k === "privacy") G.avviaVideo(disp(d.id)); },
  grado: (b) => { const d = disp(G.foglio.id), c = d.comandi.find((x) => x.k === "tempImpostata"), v = Math.max(c.min, Math.min(c.max, Math.round(((d.stato.tempImpostata ?? c.min) + +b.dataset.d * (c.step || 1)) * 10) / 10)); d.stato.tempImpostata = v; vibra(); G.aggiornaDispositivo(); clearTimeout(A.tg); A.tg = setTimeout(() => manda(d.id, "tempImpostata", v), 650); },
  segna: (b) => { const d = disp(G.foglio.id); d[b.dataset.k] = vero(b); G.aggiornaDispositivo(); fai("dispositivo", { id: d.id, [b.dataset.k]: vero(b) }); },
  foto: async (b) => { b.classList.add("gira"); await fai("foto", { id: G.foglio.id }, "Foto salvata", b); b.classList.remove("gira"); },
  schermo: () => { const v = $("#video video"), q = $("#video"); if (v?.webkitEnterFullscreen) v.webkitEnterFullscreen(); else (v || q)?.requestFullscreen?.(); },
  "riprova-video": () => G.avviaVideo(disp(G.foglio.id)),
  scena: async (b) => { b.classList.add("va"); vibra(12); const r = await fai("scena", { id: b.dataset.id }); if (r) avviso(r.errori?.length ? r.errori[0] : "Scena avviata", r.errori?.length ? "no" : ""); b.classList.remove("va"); },
  "scena-pref": (b) => fai("scena-salva", { id: b.dataset.id, preferita: vero(b) }),
  "nuova-scena": () => G.apriEditor("scena", { nome: "", icona: "scena", azioni: [] }), "modifica-scena": (b) => G.apriEditor("scena", S.stato.scene.find((s) => s.id === b.dataset.id)),
  "nuova-regola": () => G.apriEditor("regola", { nome: "", quando: { t: "orario", ora: "20:00", giorni: [] }, se: {}, azioni: [G.ED.nuovaAzione()] }), "modifica-regola": (b) => G.apriEditor("regola", S.stato.regole.find((r) => r.id === b.dataset.id)), idea: (b) => G.apriEditor("regola", G.idea(b.dataset.k)),
  "regola-attiva": (b) => fai("regola", { id: b.dataset.id, attiva: vero(b) }), "elimina-regola": (b) => fai("regola", { id: b.dataset.id, elimina: true }, "Annullata"),
  "piu-azione": () => { G.ED.b.o.azioni.push(G.ED.nuovaAzione()); G.disegnaEditor(); }, "via-azione": (b) => { G.ED.b.o.azioni.splice(+b.dataset.i, 1); G.disegnaEditor(); }, "icona-scena": (b) => { G.ED.b.o.icona = b.dataset.k; G.disegnaEditor(); },
  giorno: (b) => { const q = G.ED.b.o.quando, g = +b.dataset.g; let l = q.giorni?.length ? [...q.giorni] : [0, 1, 2, 3, 4, 5, 6]; l = l.includes(g) ? l.filter((x) => x !== g) : [...l, g]; q.giorni = l.length === 7 || !l.length ? [] : l.sort(); G.disegnaEditor(); }, "se-buio": () => { const o = G.ED.b.o; o.se ||= {}; o.se.buio = !o.se.buio; G.disegnaEditor(); },
  "elimina-bozza": async () => { const { tipo, o } = G.ED.b; if (!confirm(`Elimino «${o.nome}»?`)) return; if (await fai(tipo === "scena" ? "scena-salva" : "regola", { id: o.id, elimina: true }, "Eliminata")) G.chiudi(); },
  filtro: (b) => { W.F.tipo = b.dataset.v; disegna(true); }, "filtro-eventi": (b) => { W.FE.v = b.dataset.v; disegna(true); },
  "spegni-luci": async (b) => { b.disabled = true; const l = visibili().filter((d) => d.tipo === "luce" && d.stato.acceso && d.online); await Promise.all(l.map((d) => manda(d.id, "acceso", false))); },
  "luci-stanza": (b) => { const v = vero(b); visibili().filter((d) => d.stanza === b.dataset.nome && d.tipo === "luce" && d.online && !!d.stato.acceso !== v).forEach((d) => manda(d.id, "acceso", v)); },
  prova: (b) => fai("prova", { attiva: vero(b) }, vero(b) ? "Ecco la casa di prova" : "Casa di prova tolta").then(() => { if (vero(b)) location.hash = "casa"; }),
  aggiorna: async (b) => { b.classList.add("gira"); await fai("aggiorna", { servizio: b.dataset.s, mio: AC.mio }, "Aggiornato", b); b.classList.remove("gira"); },
  scollega: (b) => { if (confirm("Scollego questo account? I suoi dispositivi spariscono dall'app, ma restano nella loro app originale.")) fai("scollega", { servizio: b.dataset.s, mio: AC.mio }, "Scollegato", b); },
  skill: async (b) => { const k = await fai("alexa-skill", {}); if (k) { $("#skill").innerHTML = passiSkill(k); b.hidden = true; } },
  copia: async (b) => { try { await navigator.clipboard.writeText(b.dataset.t); avviso("Copiato"); } catch { avviso("Tieni premuto sul testo per copiarlo.", "no"); } },
  fatto: (b) => { const v = S.stato.voci.find((x) => x.id === b.dataset.id), f = !v.fatto; vibra(12); if (!v.ogni) v.fatto = f; b.setAttribute("aria-checked", f); fai("voce", { id: v.id, fatto: f }).then((r) => r?.prossima && avviso("Fatto. La prossima è già segnata.")); },
  voce: (b) => G.apriVoce(S.stato.voci.find((x) => x.id === b.dataset.id)), "nuova-voce": (b) => G.apriVoce({ tipo: b.dataset.tipo, nome: b.dataset.nome || "", ogni: b.dataset.ogni || "" }), "elimina-voce": async (b) => { if (await fai("voce", { id: b.dataset.id, elimina: true }, "Tolto")) G.chiudi(); },
  "spesa-pulisci": () => fai("spesa-pulisci", {}, "Lista pulita"), "spesa-manda": async () => { const t = "Spesa:\n" + S.stato.voci.filter((v) => v.tipo === "spesa" && !v.fatto).map((v) => "• " + v.nome + (v.quantita ? ` (${v.quantita})` : "")).join("\n"); try { navigator.share ? await navigator.share({ text: t }) : (await navigator.clipboard.writeText(t), avviso("Lista copiata")); } catch {} },
  "modifica-ricordo": (b) => { const m = S.stato.memoria.find((x) => x.id === b.dataset.id); G.apri("Ricordo", `<form data-f="ricordo"><label class="campo" style="margin-top:4px"><span class="nasc">Testo</span><textarea name="testo" maxlength="500">${e(m.testo)}</textarea></label><button class="bot pieno largo" style="margin-top:16px">Salva</button></form>`, { tipo: "ricordo", id: m.id }); },
  "ricordo-pin": (b) => fai("memoria", { id: b.dataset.id, fissata: vero(b) }), "elimina-ricordo": (b) => fai("memoria", { id: b.dataset.id, elimina: true }, "Dimenticato"),
  "invita-chi": () => G.apri("Chi inviti?", `<div class="lista"><button data-a="invita" data-r="famiglia"><span class="icona">${ic("users")}</span><span class="sp"><b>Uno di famiglia</b><small>Vede e usa tutto: chat, note, spesa, dispositivi</small></span>${ic("chevron-right", "fr")}</button><button data-a="invita" data-r="ospite"><span class="icona">${ic("key")}</span><span class="sp"><b>Un ospite</b><small>Solo dispositivi e scene, niente dati di famiglia</small></span>${ic("chevron-right", "fr")}</button></div>`),
  invita: async (b) => { const r = await fai("invito", { ruolo: b.dataset.r }); if (r) R.invitoPronto(r, r.ruolo === "ospite" ? "Invito per un ospite" : "Invito per la famiglia"); },
  "manda-invito": async (b) => { const t = `Entra in Dama Home: ${b.dataset.l}\nCodice: ${b.dataset.c}`; try { navigator.share ? await navigator.share({ text: t }) : (await navigator.clipboard.writeText(t), avviso("Invito copiato")); } catch {} },
  persona: (b) => R.apriPersona(b.dataset.id),
  "foto-grande": (b, ev) => { ev.stopPropagation(); G.apri("Foto", `<img src="/api/media/${e(b.dataset.f)}" alt="" style="width:100%;border-radius:20px;border:3px solid var(--ink)">${R.P.l?.some((m) => m.foto === b.dataset.f && m.da === S.io.id) ? `<button class="bot rosso largo" style="margin-top:14px" data-a="messaggio-via" data-id="${R.P.l.find((m) => m.foto === b.dataset.f).id}">${ic("trash-2")}Elimina per tutti</button>` : b.dataset.chi ? `<button type="button" class="bot largo" style="margin-top:14px" data-gruppo="messaggio" data-chi="${e(b.dataset.chi)}" data-nome="${e(b.dataset.nome)}" data-cosa="${e(b.dataset.quando)}" ${b.dataset.id ? `data-id="${e(b.dataset.id)}"` : ""} data-vocale>${ic("info")}Segnala o blocca</button>` : ""}`); },
  "messaggio-mio": (b) => { const m = R.P.l?.find((x) => String(x.id) === b.dataset.id); if (m) G.apri("Il tuo messaggio", `<p class="fumetto" style="margin-top:12px">${e(m.testo || "Foto")}</p><div class="pulsanti">${m.testo ? `<button class="bot" data-a="copia" data-t="${e(m.testo)}">${ic("copy")}Copia</button>` : ""}<button class="bot rosso" data-a="messaggio-via" data-id="${m.id}">${ic("trash-2")}Elimina per tutti</button></div>`); },
  "messaggio-via": async (b) => { if (await fai("messaggio-via", { id: +b.dataset.id }, "Eliminato")) { G.chiudi(); posta(aperta()); } },
  "posta-prima": async (b) => { b.disabled = true; const h = document.body.scrollHeight; await R.caricaPosta(aperta(), R.P.l[0].id); disegna(true); scrollTo(0, scrollY + document.body.scrollHeight - h); },
  "avatar-via": () => fai("avatar", { foto: "" }, "Foto tolta").then(() => disegna(true)),
  "casa-vai": (b) => { for (const k of ["stato", "chat"]) mem.scrivi(k, null); location.href = `/f/${b.dataset.id}/`; },
  "famiglia-az": async (b) => { const z = b.dataset.z; if (z === "ferma" && !confirm(`Chiudo «${b.dataset.n}»? Nessuno potrà entrare finché non la riapri. I dati restano salvati.`)) return; b.disabled = true; try { const r = await api("famiglie", { azione: z, id: b.dataset.id }, { tempo: 60000 }); R.FM.d = r; disegna(true); if (r.nuova) nuovaFamiglia(r.nuova); } catch (x) { avviso(x.message, "no"); b.disabled = false; } },
  conti: (b) => { AC.mio = vero(b); AC.codice = null; disegna(true); },
  privato: async (b) => { const s = servizio(b.dataset.s), v = b.getAttribute("aria-checked") !== "true"; if (s.collegato || s.stato === "attesa") await fai("condividi", { servizio: b.dataset.s, privato: v }, v ? "Adesso li vedi solo tu" : "Adesso li vede tutta la famiglia"); else AC.privato = v; disegna(true); },
  "ponte-codice": async (b) => { const r = await fai("ponte-codice", { mio: AC.mio, privato: AC.privato }, "", b); if (r) { AC.codice = r; disegna(true); } },
  "tv-cerca": (b) => fai("ponte-fai", { mio: AC.mio, k: "cerca" }, "Cerco: ci vuole qualche secondo", b),
  "tv-abbina": async (b) => { const { rif, n: nome } = b.dataset; if (!(await fai("ponte-fai", { mio: AC.mio, k: "abbina", rif }, "", b))) return; G.apri(e(nome), `<p>Guarda la TV: è comparso un codice. Scrivilo qui.</p><form data-f="tv-pin"><label class="campo">Codice sulla TV<input name="v" autocomplete="off" autocapitalize="characters" required style="font:400 2.2rem Titoli;text-align:center;letter-spacing:.2em"></label><button class="bot pieno largo" style="margin-top:16px">Collega la TV</button></form>`, { tipo: "tv", id: rif }); },
  "apple-via": (b) => fai("apple", { lista: S.stato.apple.filter((_, i) => i !== +b.dataset.i) }, "Tolto").then(() => disegna(true)),
  ruolo: async (b) => { if (await fai("persona", { id: b.dataset.id, ruolo: b.dataset.r }, "Salvato")) G.chiudi(); }, "persona-attiva": async (b) => { if (await fai("persona", { id: b.dataset.id, attivo: vero(b) }, "Salvato")) G.chiudi(); },
  energia: (b) => { W.EN.g = +b.dataset.g; W.EN.d = null; disegna(true); caricaEnergia(); },
  "siri-nuova": async () => { if (!confirm("La chiave di prima smette di funzionare. Continuo?")) return; const r = await fai("siri-nuova", {}, "Chiave nuova pronta"); if (r) { W.SI.d = r; disegna(true); } },
  lettere: (b) => { mem.scrivi("lettere", b.dataset.v); aspetto(); disegna(true); },
  musica: (b) => { musica.si(vero(b)); disegna(true); }, "musica-avanti": () => { if (!musica.stato().si) musica.si(true); else musica.avanti(); },
  opzione: (b) => fai("opzioni", { [b.dataset.k]: vero(b) }), "ai-modello": (b) => fai("ai", { modello: b.dataset.v }, "Salvato"), "ai-togli": () => confirm("Scollego l'AI? La chat continua a comandare la casa.") && fai("ai", { togli: true }, "AI scollegata"),
  notifiche: (b) => notifiche(vero(b)), "push-prova": async () => { const r = await fai("push-prova", {}); if (r) avviso(r.inviate ? "Inviata: arriva tra un attimo" : "Non è partita: spegni e riaccendi gli avvisi", r.inviate ? "" : "no"); },
  posizione: (b) => { b.disabled = true; navigator.geolocation?.getCurrentPosition(async (p) => { await fai("casa", { lat: Math.round(p.coords.latitude * 1000) / 1000, lon: Math.round(p.coords.longitude * 1000) / 1000, citta: "La mia posizione" }, "Posizione salvata"); b.disabled = false; }, () => { b.disabled = false; avviso("Non ho il permesso di leggere la posizione. Scrivi la città.", "no"); }, { timeout: 12000 }); },
  citta: async (b) => { await fai("casa", { lat: +b.dataset.lat, lon: +b.dataset.lon, citta: b.dataset.n }, `Città: ${b.dataset.n}`); document.activeElement?.blur(); disegna(true); },
  "cambia-password": () => G.apri("Cambia password", `<form data-f="password"><label class="campo" style="margin-top:4px">Password attuale<input name="vecchia" type="password" autocomplete="current-password" required></label><label class="campo">Nuova password<small>Almeno 8 caratteri. Gli altri telefoni dovranno rientrare.</small><input name="nuova" type="password" autocomplete="new-password" minlength="8" required></label><button class="bot pieno largo" style="margin-top:18px">Cambia</button></form>`),
  esci: async () => { if (!confirm("Esco da Dama Home su questo telefono?")) return; await api("esci", {}).catch(() => {}); fuori(); },
  "voce-alta": (b) => { const v = !mem.leggi("parla", false); mem.scrivi("parla", v); disegna(true); if (v) diAlta("Va bene, leggo le risposte."); else speechSynthesis?.cancel(); }, suggerisci: (b) => parla(b.dataset.t), extra: (b) => extra(S.chat[+b.dataset.i].extra[+b.dataset.j]), ascolta, ...TOCCHI,
};
/** questo telefono dimentica la casa e torna all'entrata */
function fuori() { S.io = null; S.stato = null; S.chat = []; ini = null; chatPronta = false; for (const k of Object.keys(localStorage)) if (/^dh_(stato|chat|posta_)/.test(k)) localStorage.removeItem(k); chiudiCanale(); G.chiudi(); location.hash = ""; mostraEntra(); segui(); }
async function notifiche(on) {
  try {
    const r = await navigator.serviceWorker.ready;
    if (!on) { const s = await r.pushManager.getSubscription(); if (s) { await api("push", { togli: true, endpoint: s.endpoint }); await s.unsubscribe(); } return sincronizza(true).then(() => disegna(true)); }
    if ((await Notification.requestPermission()) !== "granted") return avviso("Le notifiche sono bloccate: permettile nelle impostazioni del telefono.", "no");
    const { chiave } = await api("push"), k = Uint8Array.from(atob(chiave.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
    const s = (await r.pushManager.getSubscription()) || (await r.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: k })); await api("push", { sub: s.toJSON() }); await sincronizza(true); disegna(true); avviso("Avvisi attivi su questo telefono");
  } catch (x) { avviso(x.codice ? x.message : "Non riesco ad attivare le notifiche su questo telefono.", "no"); }
}

const nuovaFamiglia = (x) => G.apri(e(x.nome), `<p>La casa è pronta. Manda questo codice a chi la gestirà: sarà il capofamiglia e inviterà gli altri.</p><div class="passaparola">${e(x.codice)}</div><button class="bot pieno largo" data-a="manda-invito" data-l="${e(x.link)}" data-c="${e(x.codice)}">${ic("share")}Manda l'invito</button>`);

/* ---- moduli ---- */
const M = {
  async entra(d, f) { await accesso("entra", d, f); }, async iscriviti(d, f) { await accesso("iscriviti", d, f); },
  chat(d, f) { f.reset(); f.querySelector("input").blur(); parla(d.t || ""); },
  async collega(d, f) { const b = f.querySelector("button.pieno"), t = b.innerHTML; b.innerHTML = `${ic("refresh-cw")}Provo il collegamento`; b.classList.add("gira"); const r = await fai("collega", { servizio: f.dataset.s, ...d, mio: AC.mio, privato: AC.privato }, "", b); b.innerHTML = t; b.classList.remove("gira"); if (!r) return; if (r.vai) return (location.href = r.vai); f.reset(); document.activeElement?.blur(); if (r.nota) return avviso(r.nota, "no"); avviso("Collegato"); vaiA("account/" + f.dataset.s); },
  async posta(d, f) { const a = aperta(), t = d.t || ""; if (!t.trim()) return; f.reset(); try { await R.mandaPosta(a, t); } catch (x) { avviso(x.message, "no"); f.querySelector("[name=t]").value = t; } disegna(true); fondo(); },
  async profilo(d) { document.activeElement?.blur(); if (await fai("io", { nome: d.nome }, "Salvato")) disegna(true); },
  async "nuova-famiglia"(d, f) { const b = f.querySelector("button"); b.disabled = true; try { const r = await api("famiglie", { azione: "crea", nome: d.nome }, { tempo: 60000 }); R.FM.d = r; f.reset(); document.activeElement?.blur(); disegna(true); nuovaFamiglia(r.nuova); } catch (x) { avviso(x.message, "no"); b.disabled = false; } },
  async apple(d, f) { if (await fai("apple", { lista: [...(S.stato.apple || []), { nome: d.nome, icona: d.icona }] }, "Pulsante pronto: lo trovi in Casa")) { document.activeElement?.blur(); vaiA("account/apple"); } },
  async "tv-mano"(d) { document.activeElement?.blur(); await fai("ponte-fai", { mio: AC.mio, k: "mano", v: d.v }, "Aggiunta: compare tra qualche secondo"); },
  async "tv-pin"(d, f) { if (await fai("ponte-fai", { mio: AC.mio, k: "pin", rif: G.foglio.id, v: d.v.trim() }, "TV collegata", f.querySelector("button"))) G.chiudi(); },
  async dispositivo(d) { const x = disp(G.foglio.id); document.activeElement?.blur(); if (await fai("dispositivo", { id: x.id, nome: d.nome, stanza: d.stanza, ...(d.tipo !== x.tipo ? { tipo: d.tipo } : {}) }, "Salvato")) { $("#foglio h2").textContent = d.nome; } },
  async editor() { const { tipo, o } = G.ED.b; if (await fai(tipo === "scena" ? "scena-salva" : "regola", o, "Salvata")) G.chiudi(); },
  async voce(d) { const v = G.foglio.dati, x = { ...d }, pr = d.privata; delete x.privata; if (v.tipo === "nota") { x.fissata = !!d.fissata; if (!x.nome.trim()) x.nome = (x.note || "").trim().split("\n")[0].slice(0, 60); if (!x.nome) return avviso("Scrivi qualcosa.", "no"); } if (v.tipo === "faccenda") { x.turni = d.chi === "*" ? v.fam : []; if (d.chi === "*") x.chi = v.turni?.length ? v.chi : v.fam[0]; } if (await fai("voce", { ...(v.id ? { id: v.id } : { tipo: v.tipo }), dati: x, ...(pr == null ? {} : { privata: !!pr }) }, "Salvato")) G.chiudi(); },
  async spesa(d, f) { const l = (d.nome || "").split(",").map((x) => x.trim()).filter(Boolean); if (!l.length) return; f.reset(); for (const nome of l) await scrivi("voce", { tipo: "spesa", dati: { nome: nome[0].toUpperCase() + nome.slice(1) } }).catch((x) => avviso(x.message, "no")); if (S.rete) await sincronizza(); f.querySelector("input").blur(); disegna(true); },
  async memoria(d, f) { if (!(d.testo || "").trim()) return; if (await fai("memoria", { testo: d.testo }, "Me lo ricordo")) { f.reset(); f.querySelector("input").blur(); disegna(true); } }, async ricordo(d) { if (await fai("memoria", { id: G.foglio.id, testo: d.testo }, "Salvato")) G.chiudi(); },
  async ai(d, f) { if (await fai("ai", { chiave: d.chiave }, "Claude è collegato", f.querySelector("button"))) { document.activeElement?.blur(); disegna(true); } }, async casa(d) { document.activeElement?.blur(); await fai("casa", d, "Salvato"); disegna(true); }, async password(d) { if (await fai("io", d, "Password cambiata")) G.chiudi(); }, ...MODULI,
};
async function accesso(v, d, f) { const p = f.querySelector(".errore"), b = f.querySelector("button"); b.disabled = true; p.hidden = true; try { await entrato(await api(v, { ...d, tel: Insieme.telefono })); } catch (x) { p.textContent = x.message; p.hidden = false; b.disabled = false; } }

/* ---- ascolto ---- */
document.addEventListener("click", (ev) => { if (ev.target === $("#foglio")) return G.chiudi(); const b = ev.target.closest("[data-a]"); if (b && !b.disabled) { const f = A[b.dataset.a]; if (f) { if (b.tagName !== "A") ev.preventDefault(); f(b, ev); } } });
document.addEventListener("keydown", (ev) => { if ((ev.key === "Enter" || ev.key === " ") && ev.target.matches?.('[role="button"][data-a]:not(button)')) { ev.preventDefault(); ev.target.click ? ev.target.dispatchEvent(new MouseEvent("click", { bubbles: true })) : 0; } });
document.addEventListener("submit", (ev) => { const f = ev.target.closest("form[data-f]"); if (!f) return; ev.preventDefault(); M[f.dataset.f]?.(Object.fromEntries(new FormData(f)), f); });
document.addEventListener("input", (ev) => {
  const t = ev.target; if (t.dataset.r) { S.trascina = true; const u = t.dataset.u, m = document.querySelector(`[data-mostra="${CSS.escape(t.dataset.r)}"]`); t.style.setProperty("--p", ((t.value - t.min) / (t.max - t.min)) * 100); if (m) m.textContent = u === "s" ? G.tempo(+t.value) : n(+t.value) + (u || ""); const k = document.querySelector("[data-tinta]"); if (t.dataset.r === "colore" && k) k.style.background = `hsl(${t.value} 90% 58%)`; }
  if (t.id === "citta") { clearTimeout(A.tc); A.tc = setTimeout(async () => { const q = t.value.trim(), r = $("#citta-ris"); if (q.length < 2) return (r.hidden = true); try { const { citta } = await api("citta?q=" + encodeURIComponent(q)); r.innerHTML = citta.map((c) => `<button data-a="citta" data-lat="${c.lat}" data-lon="${c.lon}" data-n="${e(c.nome)}"><span class="sp"><b>${e(c.nome)}</b><small>${e(c.zona)}</small></span></button>`).join("") || '<div>Nessuna città trovata</div>'; r.hidden = false; } catch (x) { avviso(x.message, "no"); } }, 450); }
  if (t.id === "mu-vol") { musica.imposta({ vol: t.value / 100 }); t.style.setProperty("--p", ((t.value - t.min) / (t.max - t.min)) * 100); }
  if (t.closest("#ed") && t.tagName !== "SELECT") G.ED.leggi(t);
});
document.addEventListener("change", (ev) => {
  const t = ev.target; if (t.dataset.r) { S.trascina = false; const k = t.dataset.r; manda(G.foglio.id, k, k === "colore" ? { h: +t.value, s: 95, v: disp(G.foglio.id).stato.luminosita || 100 } : +t.value); return; }
  const fl = t.files?.[0]; if (t.type === "file") { if (!fl) return; if (suFile(t, fl)) return; t.value = ""; if (t.dataset.c === "avatar") return R.ritaglia(fl); if (t.dataset.c === "posta-foto") { R.mandaPosta(aperta(), "", fl).catch((x) => avviso(x.message, "no")).finally(() => { disegna(true); fondo(); }); return; } if (t.dataset.c === "foto-famiglia") { (async () => { try { const { foto } = await grezzo("carica", await prepara(fl, 1400)); await fai("foto-famiglia", { foto }, "Foto di famiglia cambiata"); disegna(true); } catch (x) { avviso(x.message, "no"); } })(); return; } }
  if (t.dataset.c === "tinta") { t.blur(); return fai("io", { colore: t.value }, "Colore cambiato").then(() => disegna(true)); }
  if (t.dataset.c === "musica-genere") { t.blur(); return musica.imposta({ stile: t.value }); }
  if (t.dataset.c === "scena-modo") { t.blur(); return fai("opzioni", { sceneModo: { [t.dataset.k]: t.value } }, "Salvato"); }
  if (t.closest("#ed") && t.tagName === "SELECT" && G.ED.leggi(t)) G.disegnaEditor();
});
document.addEventListener("focusout", () => setTimeout(() => disegna(), 250));
$("#foglio").addEventListener("close", () => { G.fermaVideo(); musica.riparti(); }); $("#foglio").addEventListener("cancel", () => G.chiudi());
addEventListener("campanello", (ev) => { vibra([200, 100, 200]); const d = avviso(`Suonano: ${ev.detail.nome}`, "suona", 20000); d.onclick = () => { d.remove(); G.apriDispositivo(ev.detail.campanello); }; });
addEventListener("allarme", (ev) => { vibra([300, 100, 300]); const d = avviso(`${ev.detail.testo}: ${ev.detail.nome}`, "no"); d.onclick = () => { d.remove(); G.apriDispositivo(ev.detail.allarme); }; });

/* ---- aggiornamenti: l'app si rinnova da sola, senza reinstallare ---- */
let daRinnovare = false;
async function rinnova() { if (document.activeElement?.matches?.("input,textarea,select") || $("#foglio").open || S.pensa || orecchio || finestraAperta()) { daRinnovare = true; return; } if (mem.leggi("rinnovo", 0) > Date.now() - 60000) return; mem.scrivi("rinnovo", Date.now()); try { const r = await navigator.serviceWorker?.getRegistration(); await r?.update(); await new Promise((x) => setTimeout(x, 1500)); } catch {} location.reload(); }
addEventListener("nuova", rinnova); setInterval(() => { if (daRinnovare) { daRinnovare = false; rinnova(); } }, 8000); setInterval(() => { if (via()[0] === "casa") disegna(); }, 60000);
if ("serviceWorker" in navigator) { navigator.serviceWorker.register("/sw.js").catch(() => {}); navigator.serviceWorker.addEventListener("message", (m) => { if (m.data?.vai) { const h = m.data.vai.split("#")[1] || "casa"; if (location.hash === "#" + h) vaiPagina(); else location.hash = h; }; }); }

usa({ esci: () => A.esci(), disegna: () => disegna(true) });
usaAnimali({ fai, disegna: () => disegna(true), vai: (h) => { history.replaceState(null, "", "#" + h); vaiPagina(); } });
usaGruppo({ fuori, chat: () => { const a = aperta(); if (a) posta(a); }, disegna: () => { disegna(true); if (!S.io) return; sincronizza(true); const a = aperta(); if (a) posta(a); } }); // dopo «blocca» o «sblocca» la chat si rilegge
(async () => {
  if (S.stato?.io) { S.io = S.stato.io; vaiPagina(); } // si apre subito con l'ultima situazione salvata
  await sincronizza(true);
  if (!S.io) return mostraEntra();
  apriCanale(); if (!$("#vista")) vaiPagina();
})();
