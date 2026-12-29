// Dama Group: qui si entra, si leggono i dati, si tiene aggiornata la schermata e si mandano i comandi.
import { D, RUOLI, api, e, fa, icona, memo, telefono } from "./base.js?v=__VERSIONE__";
import { ic } from "./disegni.js?v=__VERSIONE__";
import * as V from "./viste.js?v=__VERSIONE__";
import { qrcode } from "./qr.js?v=__VERSIONE__";

const { Insieme, Colori, Gruppo, DamaSocial, DamaAgenti, DamaMusica, Installa } = window, $ = (s, q = document) => q.querySelector(s), MIA = "__VERSIONE__", vista = $("#vista"), foglio = $("#foglio");
const FIDATI = []; let collegato = false, flusso = null, nuova = "", ultimo = 0, aspetta = null, porta = null, primoGiro = true;

/* ---- piccole cose ---- */
let spegni; export function avviso(t, male = false) { const a = $("#avviso"); if (foglio.open) foglio.append(a); else document.body.append(a); a.textContent = t; a.className = male ? "male" : ""; void a.offsetWidth; a.classList.add("si"); clearTimeout(spegni); spegni = setTimeout(() => a.classList.remove("si"), Math.max(2600, t.length * 65)); }
function apriFoglio(titolo, html) { foglio.innerHTML = `<header><h2 id="ftitolo" tabindex="-1">${titolo}</h2><button type="button" class="tondo" data-via aria-label="Chiudi">${ic("x", 22)}</button></header><div>${html}</div>`; if (!foglio.open) foglio.showModal(); $("h2", foglio).focus({ preventScroll: true }); }
const chiudiFoglio = () => { document.body.append($("#avviso")); foglio.open && foglio.close(); };
let risolvi = null; const chiedi = (titolo, testo, si, rosso = false) => new Promise((r) => { risolvi?.(false); risolvi = r; apriFoglio(titolo, `<p>${testo}</p><div class="fila"><button type="button" class="b w" data-via>Annulla</button><button type="button" class="b ${rosso ? "r" : ""}" data-si>${si}</button></div>`); });
foglio.addEventListener("close", () => { risolvi?.(false); risolvi = null; });
async function copia(t, detto = "Copiato") { try { await navigator.clipboard.writeText(t); } catch { const a = document.createElement("textarea"); a.value = t; a.style.cssText = "position:fixed;opacity:0"; (foglio.open ? foglio : document.body).append(a); a.select(); document.execCommand("copy"); a.remove(); } avviso(detto); }
async function condividi(title, text) { if (navigator.share) { try { await navigator.share({ title, text }); return; } catch (x) { if (x.name === "AbortError") return; } } copia(text, "Copiato: incollalo dove vuoi"); }
const elencoLink = () => [...D.dati.app.map((a) => `${a.nome}\n${a.url}/`), `Dama Group\n${location.origin}/`, ...(D.dati.siti || []).map((s) => `${s.nome}\n${s.url}/`)].join("\n\n");

/* ---- pagina ---- */
const dove = () => { const [p, q] = decodeURIComponent(location.hash.replace(/^#\/?/, "")).split("/"); return [p || "scacchiera", q || ""]; };
const PAGINE = { agenti: () => V.agenti(), social: (q) => { if (q) { history.replaceState(null, "", "#social"); DamaSocial.apri(q); } return V.social(); }, scacchiera: () => V.scacchiera(), app: (q) => V.unApp(q), avvisi: () => V.avvisi(), segnalazioni: () => V.segnalazioni(), numeri: () => V.numeri(), gruppo: () => V.gruppo(), notifiche: () => V.notifiche(), societa: () => V.societa(), annuncio: (q) => V.annuncio(q), persone: () => V.persone(), link: () => V.link(), marchio: () => V.marchio(), store: (q) => V.store(q), sicurezza: () => V.sicurezza() };
const SOTTO = { numeri: "gruppo", app: "scacchiera", segnalazioni: "avvisi", notifiche: "gruppo", societa: "gruppo", annuncio: "gruppo", persone: "gruppo", link: "gruppo", marchio: "gruppo", store: "gruppo", sicurezza: "gruppo" };
let mostrata = "";
/** ridisegna solo i blocchi cambiati e non tocca quello in cui si sta scrivendo */
function metti(blocchi, via) {
  const cambia = mostrata !== via; mostrata = via; if (cambia) vista.replaceChildren(); while (vista.children.length > blocchi.length) vista.lastChild.remove();
  blocchi.forEach((h, i) => { let s = vista.children[i]; if (!s) { s = document.createElement("section"); vista.append(s); } if (s._h === h) return; const f = document.activeElement; if (!cambia && s.contains(f) && f.matches("input,textarea,select")) return; const aperte = new Set([...s.querySelectorAll("details[open]")].map((d) => d.closest(".gra")?.querySelector("h3")?.textContent)); s._h = h; s.innerHTML = h; if (aperte.size) for (const d of s.querySelectorAll("details")) if (aperte.has(d.closest(".gra")?.querySelector("h3")?.textContent)) d.open = true; });
  if (cambia) { scrollTo(0, 0); const t = $("h1", vista); if (!primoGiro) t?.focus({ preventScroll: true }); primoGiro = false; }
}
function disegna() {
  if (!D.dati) return porta && metti(V.entra(porta), "entra:" + JSON.stringify(porta)); let [p, q] = dove(); if (!PAGINE[p] || (p === "segnalazioni" && D.dati.io.ruolo === "ospite") || (p === "annuncio" && D.dati.io.ruolo === "ospite") || (p === "agenti" && D.dati.io.ruolo !== "capo")) { p = "scacchiera"; q = ""; }
  metti(PAGINE[p](q), p + "/" + (p === "social" || p === "agenti" ? "" : q)); testata(p === "numeri" && D.dati.io.ruolo !== "capo" ? p : SOTTO[p] || p); if (["app", "numeri"].includes(p)) storie(); if (p === "segnalazioni") leggiSegn(); if (p === "avvisi") passate();
}
let testaH = "", menuH = "";
function testata(sez) {
  const h = `<div class="testa"><a class="marchio" href="#" aria-label="Dama Group, tutte le app"><img src="/img/marchio/riga.webp" alt="Dama Group" width="560" height="125"></a><button type="button" class="tondo" data-controlla aria-label="Controlla adesso tutte le app">${ic("giro", 24)}</button><button type="button" class="tondo ins-av" data-insieme="profilo" aria-label="Profilo"></button></div>`; if (h !== testaH) { testaH = h; $("#alto").innerHTML = h; Insieme.disegna(); }
  const n = D.dati.anomalie.filter((x) => x.livello >= 2 && !x.vista).length, m = `<div>${[["scacchiera", "scacchi", "App", "#"], ["avvisi", "campana", "Avvisi", "#avvisi", n], ["social", "social", "Social", "#social", D.dati.social?.ritardo], D.dati.io.ruolo === "capo" ? ["agenti", "agente", "Uffici", "#agenti", D.uffici ?? D.dati.uffici] : ["numeri", "numeri", "Numeri", "#numeri"], ["gruppo", "corona", "Gruppo", "#gruppo"]].map(([k, i, t, u, x]) => `<a href="${u}"${k === sez ? ' aria-current="page"' : ""}>${ic(i, 26)}${t}${x ? `<i aria-label="${x} da guardare">${x}</i>` : ""}</a>`).join("")}</div>`; if (m !== menuH) { menuH = m; const b = $("#barra"); b.innerHTML = m; b.hidden = false; }
  if ("setAppBadge" in navigator) (n ? navigator.setAppBadge(n) : navigator.clearAppBadge()).catch(() => {});
}

/* ---- dati ---- */
const uguale = (a, b) => JSON.stringify(a) === JSON.stringify(b);
async function leggi() {
  try {
    const d = await api("GET", "/api/dati"), primo = !collegato; collegato = true; ultimo = Date.now(); D.senza = false; if (!uguale(D.dati?.app?.map((a) => [a.info?.segnalazioni]), d.app.map((a) => [a.info?.segnalazioni]))) segnTs = 0; D.dati = d; D.uffici = null; FIDATI.splice(0, FIDATI.length, ...d.app.filter((a) => a.altra).map((a) => new URL(a.url).hostname)); memo.set("dati", d); memo.set("nome", d.io.nome); if (primo) { porta = null; Insieme.entrato(); Gruppo.aggiorna(); } if (!flusso || flusso.readyState === 2) ascolta(); // anche se l’app si era aperta senza rete
    if (d.io.pref.colori) Colori.ricevi(d.io.pref.colori); if (d.versione !== MIA && MIA !== "__VERSIONE" + "__") nuova = d.versione; disegna(); aggiornaApp();
  } catch (x) { if (x.stato === 401) return fuori(); if (x.rete || x.stato >= 500) { if (!D.dati) { D.dati = memo.get("dati"); } if (D.dati) { D.senza = true; disegna(); } else if (!porta) { porta = {}; disegna(); avviso(x.message, true); } } else avviso(x.message, true); }
}
let segnTs = 0, storieTs = 0, passTs = 0;
async function leggiSegn(sempre = false) { if (!sempre && Date.now() - segnTs < 50e3) return; segnTs = Date.now(); try { D.segn = await api("GET", "/api/segnalazioni"); disegna(); } catch (x) { segnTs = 0; if (!D.segn) avviso(x.message, true); } }
async function storie() { if (Date.now() - storieTs < 10 * 6e4) return; storieTs = Date.now(); try { D.storie = (await api("GET", "/api/storie?giorni=30")).storie; disegna(); } catch { storieTs = Date.now() - 9 * 6e4; } }
async function passate() { if (Date.now() - passTs < 5 * 6e4) return; passTs = Date.now(); try { D.passate = (await api("GET", "/api/passate")).anomalie; disegna(); } catch { passTs = 0; } }
function ascolta() { flusso?.close(); if (!window.EventSource) return; flusso = new EventSource("/api/flusso"); flusso.onmessage = (x) => { if (Number(x.data) === D.dati?.v) return; clearTimeout(aspetta); aspetta = setTimeout(leggi, 250); }; flusso.addEventListener("ciao", (x) => { if (x.data !== MIA) { nuova = x.data; aggiornaApp(); } }); }
/** l'app nuova si carica da sola, ma non mentre si scrive o c'è una finestra aperta */
function aggiornaApp() { if (!nuova || foglio.open || document.querySelector("dialog[open],[data-aperto]") || document.activeElement?.matches("input,textarea,select") || memo.get("ricaricata") === nuova) return; memo.set("ricaricata", nuova); navigator.serviceWorker?.getRegistration().then((r) => r?.update()).catch(() => {}).finally(() => setTimeout(() => location.reload(), 700)); }
async function fuori() {
  collegato = false; DamaSocial.esci(); flusso?.close(); flusso = null; D.dati = D.storie = D.segn = D.passate = null; storieTs = segnTs = passTs = 0; memo.set("dati", null); testaH = menuH = ""; $("#alto").replaceChildren(); $("#barra").hidden = true;
  const h = location.hash, a = /^#attiva=([\w-]{8,80})/.exec(h)?.[1], i = /^#invito=([\w-]{16,60})/.exec(h)?.[1];
  if (a) porta = { attiva: a };
  else if (i) {
    porta = { invito: i };
    try { const r = await api("POST", "/api/invito", { codice: i, guarda: true }); porta.nome = r.nome; }
    catch (x) { porta = {}; history.replaceState(null, "", "/"); avviso(x.message, true); }
  } else {
    porta = {};
    try {
      const r = await api("GET", "/api/io");
      if (r.io) return leggi();
      if (r.nuova) porta = { nuova: true, manuale: r.attiva === true };
    } catch {}
  }
  disegna();
}

/* ---- comandi ---- */
async function fai(b, f, ok) { if (b?.disabled) return; if (b) b.disabled = true; try { const r = await f(); if (ok) avviso(typeof ok === "function" ? ok(r) : ok); return r ?? true; } catch (x) { if (x.stato === 401) fuori(); else avviso(x.message, true); } finally { if (b) b.disabled = false; } }
const nome = (id) => (id === "gruppo" ? "Dama Group" : D.dati.app.find((a) => a.id === id)?.nome || "");
const esito = (r, fatto) => { const no = r.app.filter((x) => !x.ok); return no.length ? `${fatto}, tranne: ${no.map((x) => x.nome).join(", ")}` : fatto; };
async function comando(cosa, app, b) {
  if (cosa === "scudo") return apriScudo(app); if (cosa === "riavvia" && !(await chiedi(`Riavvio ${e(nome(app))}?`, "L’app resta ferma per pochi secondi. I dati non si perdono.", "Riavvia"))) return; chiudiFoglio(); avviso(cosa === "copia" ? "Faccio la copia…" : "La riavvio…");
  const r = await fai(b, () => api("POST", "/api/azione", { app, azione: cosa }), (x) => (cosa === "copia" ? esito(x, app === "tutte" ? "Copie di sicurezza fatte" : "Copia di sicurezza fatta") : "Riavviata: tra poco torna online")); if (r) leggi();
}
async function scudo(app, minuti, b) { chiudiFoglio(); const r = await fai(b, () => api("POST", "/api/azione", { app, azione: "scudo", minuti }), (x) => esito(x, minuti ? "Scudo forte acceso" : "Scudo forte spento")); if (r) leggi(); }
function apriScudo(app) { const a = D.dati.app.find((x) => x.id === app), si = (a?.info?.scudo?.forte || 0) > Date.now(); apriFoglio("Scudo forte", `<p>Accendilo se ${app === "tutte" ? "le app sono lente" : "l’app è lenta"} per troppe richieste. Chi è già entrato continua come sempre; chi non è entrato aspetta un po’ di più.</p><button type="button" class="b l" data-scudo="60" data-app="${app}">Accendi per un’ora</button><button type="button" class="b l w" data-scudo="1440" data-app="${app}">Accendi per un giorno</button>${si || app === "tutte" ? `<button type="button" class="b l w" data-scudo="0" data-app="${app}">Spegni</button>` : ""}`); }
const FOGLI = {
  tutte() { const puo = D.dati.io.ruolo !== "ospite"; apriFoglio("Tutte insieme", `${puo ? `<button type="button" class="b l" data-comando="copia" data-app="tutte">${ic("salva")}Copia di sicurezza di tutte</button><button type="button" class="b l c" data-foglio="scudo" data-app="tutte">${ic("scudo")}Scudo forte su tutte</button><button type="button" class="b l w" data-annuncio="">${ic("megafono")}Avviso a chi usa le app</button>` : ""}<button type="button" class="b l w" data-copiatutti>${ic("copia")}Copia tutti i link</button><button type="button" class="b l w" data-vai="#link">${ic("qr")}Codici QR</button>`); },
  scudo: (b) => apriScudo(b.dataset.app),
  qr(b) { const id = b.dataset.app, a = id === "gruppo" ? { nome: "Dama Group", url: location.origin } : D.dati.app.find((x) => x.id === id), q = qrcode(0, "M"), u = a.url + "/"; q.addData(u); q.make(); const n = q.getModuleCount(); let p = ""; for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) p += `M${c} ${r}h1v1h-1z`; apriFoglio(e(a.nome), `<div class="qr"><svg viewBox="-2 -2 ${n + 4} ${n + 4}" role="img" aria-label="Codice QR di ${e(a.nome)}" shape-rendering="crispEdges"><path d="${p}" fill="#04123f"/></svg></div><p class="indirizzo">${e(a.url.replace("https://", ""))}</p><div class="fila"><button type="button" class="b" data-copia="${e(u)}">${ic("copia", 22)}Copia link</button><button type="button" class="b w" data-qrpng="${e(u)}" data-nome="${e(a.nome)}">${ic("scarica", 22)}Scarica il QR</button></div>`); },
  aggiungi: () => apriFoglio("Aggiungi un’app o un sito", `<p style="margin-bottom:14px">Controllo ogni minuto se è online e ti avviso se si ferma.</p><form data-form="aggiungi"><label class="campo">Nome<input type="text" name="nome" maxlength="40" required></label><label class="campo">Indirizzo<input type="text" name="url" inputmode="url" autocapitalize="off" placeholder="https://" required></label><button class="b l">Aggiungi</button><p class="er" role="alert"></p></form>`),
  invita: () => apriFoglio("Invita una persona", `<form data-form="invita"><label class="campo">Nome<input type="text" name="nome" maxlength="40" required></label><fieldset><legend>Che cosa può fare</legend><div class="scelte">${Object.entries({ ospite: "Guarda e basta", socio: "Gestisce le app", capo: "Responsabile, come te" }).map(([k, t]) => `<label><input type="radio" name="ruolo" value="${k}"${k === "ospite" ? " checked" : ""}><span>${t}</span></label>`).join("")}</div></fieldset><button class="b l">Crea il link d’invito</button><p class="er" role="alert"></p></form>`),
  persona(b) { const p = D.dati.persone.find((x) => x.id === b.dataset.id); if (!p) return; apriFoglio(e(p.nome), `<p>Adesso: ${RUOLI[p.ruolo].toLowerCase()}. Che cosa può fare?</p>${Object.entries(RUOLI).filter(([k]) => k !== p.ruolo).map(([k, t]) => `<button type="button" class="b l w" data-ruolo="${k}" data-id="${e(p.id)}">${t}</button>`).join("")}<button type="button" class="b l r" data-toglipersona="${e(p.id)}">Togli da Dama Group</button>`); },
};

/* ---- social ---- */
DamaSocial.avvia({ chi: () => D.dati?.io?.id || "", avviso, marchi: [["Dama Reservèe", "🦐", "#2BE8FF"], ["Dama Zampa", "🐾", "#FF6D00"], ["Alfanauti Club", "🏁", "#FF4F8B"], ["Dama Group", "👑", "#FFD21F"], ["Dama Work", "📦", "#35D07F"]],
  async chiedi(metodo, via, corpo) { const b = corpo instanceof Blob, r = await fetch("/api/social" + via, { method: metodo, credentials: "same-origin", headers: corpo == null ? {} : { "Content-Type": b ? corpo.type : "application/json" }, body: corpo == null ? undefined : b ? corpo : JSON.stringify(corpo), signal: AbortSignal.timeout?.(b ? 90000 : 20000) }); if (r.status === 401) fuori(); return r; } });

/* ---- agenti: i quattro di qui e gli uffici delle altre app ---- */
DamaAgenti.avvia({ piani: true, avviso, versione: "1", async chiedi(metodo, via, corpo) { try { return await api(metodo, "/api/agenti" + via, corpo); } catch (x) { if (x.stato === 401) fuori(); throw x; } },
  apri: (d, app, url) => (app && url ? open(url.replace(/\/$/, "") + "/" + d, "_blank", "noopener") : (location.hash = d)), contato(n) { if (n === null || D.uffici === n || !D.dati) return; D.uffici = n; const p = dove()[0]; testata(SOTTO[p] || p); } });

/* ---- notifiche ---- */
const byte = (s) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
async function push() {
  if ((await Notification.requestPermission()) !== "granted") throw Error("Il telefono non ha dato il permesso: aprilo dalle impostazioni, alla voce Dama Group.");
  const r = await navigator.serviceWorker.ready, { chiave } = await api("GET", "/api/push"), k = byte(chiave); let s = await r.pushManager.getSubscription(); if (s && String(new Uint8Array(s.options.applicationServerKey || [])) !== String(k)) { await s.unsubscribe(); s = null; } s ||= await r.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: k }); await api("POST", "/api/push", s.toJSON()); await leggi();
}
async function pushVia() { const s = await (await navigator.serviceWorker?.ready)?.pushManager.getSubscription(); if (s) { await api("POST", "/api/push/togli", { endpoint: s.endpoint }); await s.unsubscribe(); } await leggi(); }
navigator.serviceWorker?.addEventListener("message", (x) => { const u = x.data?.vai; if (typeof u === "string" && u.startsWith("/")) location.hash = new URL(u, location.origin).hash; });
if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => {});

/* ---- tocchi ---- */
async function png(f, b) { const i = new Image(); i.src = `/img/marchio/grandi/${f}.webp`; await i.decode(); const k = 1, c = document.createElement("canvas"); c.width = Math.round(i.naturalWidth * k); c.height = Math.round(i.naturalHeight * k); c.getContext("2d").drawImage(i, 0, 0, c.width, c.height); await scarica(c, `dama-group-${f}.png`); void b; }
async function scarica(c, nomeFile) { const b = await new Promise((r) => c.toBlob(r, "image/png")), f = new File([b], nomeFile, { type: "image/png" }); if (matchMedia("(pointer: coarse)").matches && navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f] }); return; } catch (x) { if (x.name === "AbortError") return; } } const a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = nomeFile; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2e4); avviso("Scaricato"); }
document.addEventListener("click", async (x) => {
  const b = x.target.closest("button,a"); if (!b) return; const d = b.dataset;
  if ("via" in d) return chiudiFoglio(); if ("si" in d && risolvi) { const r = risolvi; risolvi = null; r(true); return; } if ("su" in d) { return history.length > 1 && memo.get("dentro") ? history.back() : (location.hash = SOTTO[dove()[0]] === "scacchiera" ? "" : "#" + (SOTTO[dove()[0]] || "")); }
  if (d.foglio) return FOGLI[d.foglio]?.(b); if (d.vai) { chiudiFoglio(); location.hash = d.vai; return; } if (d.comando) return comando(d.comando, d.app, b); if (d.scudo) return scudo(d.app, +d.scudo, b);
  if ("annuncio" in d) { chiudiFoglio(); location.hash = "#annuncio" + (d.annuncio ? "/" + d.annuncio : ""); return; } if (d.copia) return copia(d.copia); if ("copiatutti" in d) return copia(elencoLink(), "Tutti i link copiati"); if (d.condividi) { if (d.condividi === "tutte") return condividi("Le app di Dama Group", elencoLink()); const a = D.dati.app.find((y) => y.id === d.condividi); return condividi(a.nome, `${a.nome}\n${a.url}/`); }
  if (d.png) return fai(b, () => png(d.png)); if (d.qrpng) return fai(b, async () => { const q = qrcode(0, "M"); q.addData(d.qrpng); q.make(); const n = q.getModuleCount(), k = Math.floor(1400 / (n + 8)), c = document.createElement("canvas"); c.width = c.height = k * (n + 8); const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.fillStyle = "#04123f"; for (let r = 0; r < n; r++) for (let j = 0; j < n; j++) if (q.isDark(r, j)) g.fillRect((j + 4) * k, (r + 4) * k, k, k); await scarica(c, `qr-${d.nome.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.png`); });
  if ("controlla" in d) { b.classList.add("b", "gira"); await fai(b, () => api("POST", "/api/controlla"), "Controllo fatto"); testaH = ""; return leggi(); }
  if (d.metrica) { memo.set("metrica", d.metrica); return disegna(); } if ("visti" in d) return (await fai(b, () => api("POST", "/api/visto", { id: 0 }))) && leggi(); if ("installa" in d) return Installa.apri(); if ("noavvisi" in d) { memo.set("noavvisi", 1); return disegna(); }
  if ("push" in d) return fai(b, push, "Avvisi accesi"); if ("pushvia" in d) return fai(b, pushVia, "Avvisi spenti su questo telefono"); if ("pushprova" in d) return fai(b, () => api("POST", "/api/push/prova"), (r) => (r.mandate ? "Mandata: arriva tra un attimo" : "Non è partita: spegni e riaccendi gli avvisi"));
  if (d.chiudi) return (await fai(b, () => api("POST", "/api/segnalazione", { app: d.app, id: d.chiudi, chiudi: d.si === "1" }), d.si === "1" ? "Chiusa" : "Riaperta")) && leggiSegn(true);
  if (d.cancella) { if (!(await chiedi("Cancello la segnalazione?", "Sparisce anche dall’app da cui è arrivata.", "Cancella", true))) return; chiudiFoglio(); return (await fai(b, () => api("POST", "/api/segnalazione", { app: d.app, id: d.cancella, cancella: true }), "Cancellata")) && leggiSegn(true); }
  if (d.rispondi) { const s = D.segn.segnalazioni.find((y) => y.id === d.rispondi && y.app === d.app); return apriFoglio("Rispondi", `<p style="margin-bottom:14px">${s.dentro ? `La legge dentro ${e(nome(d.app))}.` : "Non era entrato nell’app: scrivi tu al suo recapito. Qui resta la nota di quello che hai risposto."}</p><form data-form="rispondi" data-app="${e(d.app)}" data-id="${e(d.rispondi)}"><label class="campo">Risposta<textarea name="risposta" maxlength="1000" required>${e(s.risposta)}</textarea></label><button class="b l">Salva la risposta</button><p class="er" role="alert"></p></form>`); }
  if (d.togliannuncio) return (await fai(b, () => api("POST", "/api/annuncio/togli", { id: d.togliannuncio }), "Avviso tolto")) && leggi(); if (d.togliinvito) return (await fai(b, () => api("POST", "/api/invito/togli", { h: d.togliinvito }), "Invito tolto")) && leggi();
  if (d.ruolo) { const r = await fai(b, () => api("POST", "/api/persone/ruolo", { id: d.id, ruolo: d.ruolo }), "Fatto"); if (r) { chiudiFoglio(); leggi(); } return; }
  if (d.toglipersona) { const p = D.dati.persone.find((y) => y.id === d.toglipersona); if (!(await chiedi(`Tolgo ${e(p.nome)}?`, "Non potrà più entrare in Dama Group. Le altre app non cambiano.", "Togli", true))) return; chiudiFoglio(); return (await fai(b, () => api("POST", "/api/persone/togli", { id: p.id }), "Tolto")) && leggi(); }
  if (d.togliapp) { if (!(await chiedi(`Tolgo ${e(nome(d.togliapp))}?`, "Smetto di controllarla. L’app o il sito non cambia.", "Togli", true))) return; chiudiFoglio(); if (await fai(b, () => api("POST", "/api/app/togli", { id: d.togliapp }), "Tolta")) { location.hash = ""; leggi(); } return; }
  if (d.voce) return (await fai(b, () => api("POST", "/api/store", { app: d.app, voce: d.voce, fatto: b.getAttribute("aria-pressed") !== "true" }))) && leggi(); if ("altro" in d) { memo.set("nome", null); return disegnaPorta(); }
});
const disegnaPorta = () => { mostrata = ""; disegna(); };
document.addEventListener("change", async (x) => { const k = x.target.dataset?.avviso; if (!k) return; const v = x.target.checked; if (!(await fai(null, () => api("POST", "/api/preferenze", { avvisi: { [k]: v } }), "Salvato"))) x.target.checked = !v; else leggi(); });
document.addEventListener("submit", async (x) => {
  const f = x.target, t = f.dataset.form; if (!t) return; x.preventDefault(); const v = Object.fromEntries(new FormData(f)), b = $("button:not([type])", f), er = $(".er", f), scritta = b.innerHTML; if (b.disabled) return; er.textContent = ""; document.activeElement?.blur?.(); b.disabled = true; b.textContent = "Un attimo…";
  try {
    if (["attiva", "invito"].includes(t)) {
      if (v.pin !== v.pin2) throw Error("I due PIN sono diversi");
      const manuale = t === "attiva" && porta.nuova && porta.manuale;
      const codice = manuale ? (v.codice || "").trim() : porta[t];
      if (manuale && codice.replace(/[^a-z0-9]/gi, "").length < 12) throw Error("Inserisci il codice di attivazione completo.");
      await api("POST", "/api/" + t, { codice, nome: v.nome, pin: v.pin, tel: telefono() });
      f.reset();
      history.replaceState(null, "", "/"); porta = null; await leggi();
    }
    else if (t === "entra") { const r = await api("POST", "/api/entra", { nome: v.nome, pin: v.pin, tel: telefono() }); memo.set("nome", r.nome); porta = null; await leggi(); }
    else if (t === "societa") { await api("POST", "/api/societa", v); avviso("Salvato: arriva in tutte le app entro un minuto"); await leggi(); }
    else if (t === "annuncio") { const app = [...f.querySelectorAll("[name=app]:checked")].map((y) => y.value); await api("POST", "/api/annuncio", { ...v, app }); avviso("Avviso mandato"); f.reset(); await leggi(); }
    else if (t === "aggiungi") { await api("POST", "/api/app/aggiungi", v); chiudiFoglio(); avviso("Aggiunta"); await leggi(); }
    else if (t === "rispondi") { await api("POST", "/api/segnalazione", { app: f.dataset.app, id: f.dataset.id, risposta: v.risposta }); chiudiFoglio(); avviso("Risposta salvata"); await leggiSegn(true); }
    else if (t === "invita") { const r = await api("POST", "/api/persone/invita", v), u = `${location.origin}/#invito=${r.codice}`, m = `Ciao ${r.nome}, questo è il tuo invito per Dama Group. Vale tre giorni e una volta sola:\n${u}`; apriFoglio("Invito pronto", `<p>Mandalo solo a ${e(r.nome)}: chi apre il link sceglie il PIN ed entra.</p><button type="button" class="b l" data-invito>${ic("condividi", 22)}Manda l’invito</button><button type="button" class="b l w" data-copia="${e(m)}">${ic("copia", 22)}Copia</button>`); $("[data-invito]", foglio).onclick = () => condividi("Invito a Dama Group", m); leggi(); }
  } catch (y) { er.textContent = y.message; for (const p of f.querySelectorAll(".pin")) p.value = ""; } finally { if (b.isConnected) { b.disabled = false; b.innerHTML = scritta; } }
});
// il PIN di 6 cifre parte da solo
document.addEventListener("input", (x) => { const i = x.target; if (!i.classList?.contains("pin")) return; i.value = i.value.replace(/\D/g, "").slice(0, 6); if (i.value.length === 6) { const f = i.form, l = [...f.querySelectorAll(".pin")], n = l[l.indexOf(i) + 1]; if (n) n.focus(); else if (f.dataset.form === "entra" && (f.nome?.value || f.elements.nome?.value)) f.requestSubmit(); } });
// grafici: si passa il dito sopra e in alto si legge il giorno
function leggiCol(x) { const c = x.target.closest?.(".col"); if (!c) return; const g = c.closest(".gra"), r = c.getBoundingClientRect(), l = [...c.children], i = Math.min(l.length - 1, Math.max(0, Math.floor(((x.clientX - r.left) / r.width) * l.length))), y = l[i]; for (const z of c.querySelectorAll(".su")) z.classList.remove("su"); y.classList.add("su"); $(".val", g).textContent = y.dataset.v || "Nessun dato"; $(".quale", g).textContent = new Date(y.dataset.g + "T12:00").toLocaleDateString("it-IT", { weekday: "long", day: "numeric", month: "long" }); }
for (const t of ["pointermove", "pointerdown"]) document.addEventListener(t, leggiCol, { passive: true });
document.addEventListener("pointerout", (x) => { const c = x.target.closest?.(".col"); if (!c || c.contains(x.relatedTarget) || x.pointerType === "touch") return; const g = c.closest(".gra"); for (const z of c.querySelectorAll(".su")) z.classList.remove("su"); $(".val", g).textContent = g.dataset.ultimo; $(".quale", g).textContent = g.dataset.quale; });

/* ---- parti comuni a tutte le app Dama ---- */
const io = () => (D.dati ? { ...D.dati.io, ruolo: RUOLI[D.dati.io.ruolo] } : null);
async function foto(dati) { let r; try { r = await fetch("/api/foto", { method: "POST", headers: { "Content-Type": "image/jpeg" }, body: dati || "" }); } catch { throw Error("Sei senza connessione: riprova dopo."); } const o = await r.json().catch(() => ({})); if (!r.ok) throw Error(o.errore || "La foto non è stata salvata: riprova."); D.dati.io.foto = o.foto; leggi(); }
async function esci() { try { await api("POST", "/api/esci"); } catch {} fuori(); history.replaceState(null, "", "/"); }
Insieme.prepara({
  app: "gruppo", nome: "Dama Group", indirizzo: location.host, segreto: "PIN", chi: "Il tuo nome", io, api, foto: { salva: foto, togli: () => foto(null) }, dice: (t) => avviso(t), esci, rientrato: () => { porta = {}; disegnaPorta(); }, musica: { acceso: () => DamaMusica.stato().si, metti: (si) => (si ? DamaMusica.accendi() : DamaMusica.spegni()) }, sorelle: ["dama-sea-trade.up.railway.app", "damalog.up.railway.app", "dama-shield.up.railway.app", "le-app-dama.up.railway.app", "app-production-4073aa21.up.railway.app", "alfanauti-club.up.railway.app", "dama-work-production.up.railway.app", "dama-home.up.railway.app", "stelvio-production.up.railway.app"],
  fidati: FIDATI, cambia: (vecchio, nuovo) => api("POST", "/api/pin", { vecchio, nuovo }), profili: () => (D.dati?.persone || []).map((p) => ({ id: p.id, nome: p.nome })),
  righe: () => [{ ic: "altro", t: "Avvisi sul telefono", s: D.dati?.notifiche ? "Accesi" : "Spenti", fai: () => (location.hash = "#notifiche") }, { ic: "altro", t: "Privacy, assistenza, elimina account", s: "Di chi è l’app e che cosa sa di te", fai: () => Gruppo.apri("proprieta") }],
});
DamaMusica.prepara({ app: "gruppo" });
Colori.collega({ salva: (v) => (D.dati ? api("POST", "/api/preferenze", { colori: v }) : null) });
Gruppo.prepara({ app: "gruppo", nome: "Dama Group", api, io, segreto: "PIN", copie: "due settimane", font: "Barlow", titolo: "Bangers", titoloPeso: "400", titoloSpazio: ".025em", elimina: (s) => api("POST", "/api/elimina", { segreto: s }), eliminato: () => { memo.set("nome", null); fuori(); }, eliminaTesto: "Il tuo profilo, la foto e gli avvisi vengono cancellati subito da Dama Group. Le altre app non cambiano.", stile: { fondo: "var(--fondo)", piano: "var(--piano)", testo: "var(--testo)", testo2: "var(--testo2)", bordo: "var(--k)", link: "var(--cielo-t)", rosso: "var(--rosso)" } });

/* ---- partenza ---- */
addEventListener("hashchange", () => { memo.set("dentro", 1); if (/^#(attiva|invito)=/.test(location.hash) && !D.dati) return fuori(); chiudiFoglio(); disegna(); });
addEventListener("online", leggi); addEventListener("offline", () => { if (D.dati) { D.senza = true; disegna(); } });
document.addEventListener("visibilitychange", () => { if (document.hidden) return; if (D.dati && Date.now() - ultimo > 5e3) { leggi(); if (flusso?.readyState === 2) ascolta(); } });
setInterval(() => { if (!document.hidden && D.dati && Date.now() - ultimo > 55e3) leggi(); aggiornaApp(); }, 5e3);
setInterval(() => { for (const x of document.querySelectorAll("[data-da]")) { const t = fa(+x.dataset.da); if (x.textContent !== t) x.textContent = t; } }, 1e4);
memo.set("dentro", null); void icona; leggi();
