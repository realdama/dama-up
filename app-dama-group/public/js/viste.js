// Le schermate: ogni funzione torna i blocchi da mostrare; si ridisegnano solo quelli cambiati.
import { D, RUOLI, e, fa, giornoLungo, icona, memo, min, nf, quante, vivo } from "./base.js?v=__VERSIONE__";
import { dama, ic } from "./disegni.js?v=__VERSIONE__";

const capo = () => D.dati.io.ruolo === "capo", agisce = () => D.dati.io.ruolo !== "ospite";
const appDi = (id) => D.dati.app.find((a) => a.id === id), anomalieDi = (id) => D.dati.anomalie.filter((x) => x.app === id);
export const GRUPPO = { id: "gruppo", nome: "Dama Group", altra: true };
const seconda = (t, x) => `<div class="tit"><button type="button" class="tondo" data-su aria-label="Indietro">${ic("indietro", 22)}</button><h1 tabindex="-1">${t}</h1></div>${x ? `<p>${x}</p>` : ""}`;
const rete = () => (D.senza ? `<p class="rete">${ic("info", 22)}<span>Sei senza connessione. Questi sono gli ultimi dati, di ${vivo(D.dati.ts)}.</span></p>` : "");

export function stato(a) {
  const n = anomalieDi(a.id).filter((x) => x.livello >= 2).length;
  if (!a.certa) return ["att", "giro", "Controllo"]; if (a.giuDa) return ["giu", "x", "Ferma"]; if (!a.ok) return ["att", "giro", "Ricontrollo"]; if (n) return ["att", "attento", n === 1 ? "1 avviso" : `${n} avvisi`]; return ["ok", "su", "Online"];
}
const bollo = (a) => { const [c, i, t] = stato(a); return `<em class="stato ${c}" style="font-style:normal">${ic(i, 18)}${t}</em>`; };
const principale = (a) => { const f = a.info?.fa || [], x = f.find(([k]) => k === a.primo) || f[0]; return x ? `${nf(x[1])} ${min(x[0])}` : a.cosa; };

function umore() {
  const d = D.dati, giu = d.app.filter((a) => a.giuDa), gua = d.anomalie.filter((x) => x.livello >= 2 && x.codice !== "giu").length, n = d.fare.reduce((s, x) => s + x.n, 0), h = new Date().getHours(), certe = d.app.every((a) => a.certa);
  if (!certe) return ["felice", "Faccio il giro", "Sto chiamando tutte le app, una per una."];
  if (giu.length) return ["allarme", giu.length === 1 ? `${e(giu[0].nome)} non risponde` : `${giu.length} app sono ferme`, giu.length === 1 ? `È ferma da ${durata(Date.now() - giu[0].giuDa)}. Continuo a chiamarla ogni minuto.` : "Continuo a chiamarle ogni minuto e ti avviso appena tornano."];
  const cosa = n ? ` ${n === 1 ? "C’è una cosa da fare" : `Ci sono ${n} cose da fare`} nelle app.` : "";
  if (gua) return ["attenta", gua === 1 ? "C’è una cosa da guardare" : `Ci sono ${gua} cose da guardare`, `Tutte le app rispondono.${cosa}`];
  return [h >= 23 || h < 6 ? "dorme" : "felice", "Tutto a posto", `Tutte e ${LETTERE[d.app.length] || d.app.length} le app sono online.${cosa || " Non c’è niente da fare."}`];
}
const durata = (ms) => { const m = Math.max(1, Math.round(ms / 6e4)); return m < 60 ? quante(m, "un minuto", "minuti") : m < 2880 ? quante(Math.round(m / 60), "un’ora", "ore") : quante(Math.round(m / 1440), "un giorno", "giorni"); };

const LETTERE = ["", "", "due", "tre", "quattro", "cinque", "sei", "sette", "otto", "nove", "dieci", "undici", "dodici", "tredici", "quattordici", "quindici", "sedici", "diciassette", "diciotto", "diciannove", "venti"], PULS = { riavvia: "Riavvia", copia: "Fai la copia", scudo: "Scudo forte", segnalazioni: "Leggi" };
const guaio = (x, qui = false) => { const a = appDi(x.app); return `<div class="guaio g${x.livello}"><span class="segno">${ic(x.livello >= 3 ? "x" : "attento", 26)}</span><strong>${e(a?.nome)}: ${e(min(x.testo))}</strong><p>${x.consiglio ? e(x.consiglio) + " " : ""}${x.codice === "giu" ? "" : `Da ${durata(Date.now() - x.dal)}.`}</p>${qui && !(x.fai && agisce()) ? "" : `<div class="fila">${x.fai && agisce() ? (x.fai === "segnalazioni" ? `<a class="b p" href="#segnalazioni">${ic("posta", 20)}Leggi</a>` : `<button type="button" class="b p" data-comando="${x.fai}" data-app="${x.app}">${PULS[x.fai]}</button>`) : ""}${qui ? "" : `<a class="b p w" href="#app/${x.app}">Vedi l’app</a>`}</div>`}</div>`; };
const daFare = (x) => { const a = appDi(x.app); return `<a class="riga" href="${e(a.url + x.via)}" target="_blank" rel="noopener">${icona(a)}<div><strong>${e(x.testo)}</strong><small>${e(a.nome)}</small></div><span class="n">${nf(x.n)}</span>${ic("apri", 22)}</a>`; };
const TIPO = { giu: "x", su: "su", nuova: "piu", riavvio: "giro", comando: "corona", anomalia: "attento", segnalazione: "posta" };
const fatto = (x) => { const a = appDi(x.app) || GRUPPO; return `<div class="riga">${icona(a)}<div><strong>${x.app === "gruppo" ? e(x.testo) : `${e(a.nome)}: ${e(min(x.testo))}`}</strong><small>${vivo(x.ts)}${x.chi && x.tipo === "comando" ? `, da ${e(x.chi)}` : ""}</small></div>${ic(TIPO[x.tipo] || "info", 22)}</div>`; };
const riga = (i, t, s, dove, n = 0) => `<${dove.startsWith("#") ? `a href="${dove}"` : `button type="button" ${dove}`} class="riga">${ic(i, 28)}<div><strong>${t}</strong>${s ? `<small>${s}</small>` : ""}</div>${n ? `<span class="n">${nf(n)}</span>` : ""}${ic("avanti", 22)}</${dove.startsWith("#") ? "a" : "button"}>`;

export function invitoAvvisi(sempre = false) {
  if (D.dati.notifiche || (!sempre && memo.get("noavvisi"))) return ""; const ios = /iPhone|iPad/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1), sola = matchMedia("(display-mode: standalone)").matches || navigator.standalone;
  if (ios && !sola) return `<div class="carta"><h2 class="sez" style="margin-bottom:6px">Mettimi sulla schermata Home</h2><p>Da lì ti posso avvisare se un’app si ferma. Ti mostro io dove toccare.</p><div class="fila" style="margin-top:14px"><button type="button" class="b p" data-installa>${ic("telefono", 20)}Mostrami come</button>${sempre ? "" : `<button type="button" class="b p w" data-noavvisi>Non adesso</button>`}</div></div>`;
  if (!("Notification" in window) || !("PushManager" in window)) return sempre ? `<p class="carta">Questo browser non può ricevere notifiche.</p>` : ""; if (Notification.permission === "denied") return sempre ? `<p class="carta">Le notifiche sono bloccate. Aprile dalle impostazioni del telefono, alla voce Dama Group, e poi torna qui.</p>` : "";
  return `<div class="carta"><h2 class="sez" style="margin-bottom:6px">Ti avviso io</h2><p>Se un’app si ferma o arriva una segnalazione, ti mando una notifica anche a schermo spento.</p><div class="fila" style="margin-top:14px"><button type="button" class="b p" data-push>${ic("campana", 20)}Accendi gli avvisi</button>${sempre ? "" : `<button type="button" class="b p w" data-noavvisi>Non adesso</button>`}</div></div>`;
}

/* ================= la scacchiera ================= */
export function scacchiera() {
  const d = D.dati, [u, t, x] = umore(), dispari = (d.app.length + 1) % 2, gua = d.anomalie.filter((y) => y.livello >= 2);
  return [
    rete(), `<div class="parla" style="margin-bottom:0">${dama(u)}<div class="nuvola"><h1 tabindex="-1">${t}</h1><p>${x}</p><small>Ultimo giro: ${d.ts ? vivo(d.ts) : "adesso"}</small></div></div><div class="scacchiera">${d.app.map((a) => `<a class="casella" href="#app/${a.id}">${bollo(a)}${icona(a)}<b>${e(a.nome)}</b><span>${e(principale(a))}</span></a>`).join("")}<button type="button" class="casella" data-foglio="tutte"><span class="dis">${ic("corona", 46)}</span><b>Tutte insieme</b><span>Copie, scudo, avvisi e link</span></button>${dispari ? `<button type="button" class="casella${(d.app.length + 1) % 3 ? "" : " in2"}" data-foglio="aggiungi"><span class="dis">${ic("piu", 46)}</span><b>Aggiungi</b><span>Un’altra app o un sito</span></button>` : ""}</div>`,
    capo() ? "<dama-agenti-scheda></dama-agenti-scheda>" : "",
    gua.length ? `<h2 class="sez">Da guardare</h2><div class="lista">${gua.map((x) => guaio(x)).join("")}</div>` : "",
    d.fare.length ? `<h2 class="sez">Da fare nelle app</h2><div class="lista">${d.fare.map(daFare).join("")}</div>` : "",
    invitoAvvisi(),
    d.fatti.length ? `<h2 class="sez">Ultime mosse<a href="#avvisi">Vedi tutte</a></h2><div class="lista">${d.fatti.slice(0, 5).map(fatto).join("")}</div>` : "",
  ];
}

/* ================= grafici ================= */
/** colonne: una per giorno, un colore solo. Il valore del giorno toccato si legge in alto a destra. */
export function colonne(titolo, punti, { img = "", unita = "", giorni = 30 } = {}) {
  const v = new Map(punti), l = Array.from({ length: giorni }, (_, i) => new Date(Date.now() - (giorni - 1 - i) * 864e5).toLocaleDateString("sv-SE")).map((g) => [g, v.has(g) ? v.get(g) : null]), pieni = l.filter((x) => x[1] !== null), mas = Math.max(1, ...pieni.map((x) => x[1])), u = pieni.at(-1); if (!u) return "";
  return `<article class="gra" data-ultimo="${e(nf(u[1]) + unita)}" data-quale="${e(giornoLungo(u[0]))}"><header>${img}<div><h3>${e(titolo)}</h3><span class="quale">${e(giornoLungo(u[0]))}</span></div><span class="val">${e(nf(u[1]) + unita)}</span></header><div class="col" role="img" aria-label="${e(titolo)}: ${e(nf(u[1]) + unita)}, massimo ${e(nf(mas) + unita)} negli ultimi ${giorni} giorni">${l.map(([g, x]) => `<i data-g="${g}"${x === null ? "" : ` data-v="${e(nf(x) + unita)}"`} style="--h:${x === null ? 0 : ((x / mas) * 100).toFixed(1)};--m:${x ? "2px" : "0"}"></i>`).join("")}</div><div class="assi"><span>${new Date(l[0][0] + "T12:00").toLocaleDateString("it-IT", { day: "numeric", month: "short" })}</span><span>oggi</span></div><details><summary>Tabella</summary><table><tr><th>Giorno</th><th>${e(titolo)}</th></tr>${[...pieni].reverse().map(([g, x]) => `<tr><td>${e(giornoLungo(g))}</td><td>${e(nf(x) + unita)}</td></tr>`).join("")}</table></details></article>`;
}
const barre = (l, unita = "") => { const m = Math.max(1, ...l.map((x) => x[1])); return `<div class="barre">${l.map(([a, n]) => `<div>${icona(a)}<span>${e(a.nome)}</span><b>${e(nf(n) + unita)}</b><i style="--w:${((n / m) * 100).toFixed(1)}"></i></div>`).join("")}</div>`; };
const pc = (x) => (x === null || x === undefined ? "Ancora nessun dato" : `${x.toLocaleString("it-IT", { maximumFractionDigits: 1 })}%`);

/* ================= un'app ================= */
export function unApp(id) {
  const d = D.dati, a = appDi(id); if (!a) return [seconda("App non trovata"), `<a class="b" href="#">Torna alla scacchiera</a>`];
  const i = a.info, k = d.app.indexOf(a), an = anomalieDi(id), forte = (i?.scudo?.forte || 0) > Date.now(), st = D.storie?.[id], fatti = d.fatti.filter((x) => x.app === id).slice(0, 8);
  const num = i ? [...i.oggi, ...i.fa.filter(([n]) => !i.oggi.some(([m]) => m === n))] : [], url = a.url + "/";
  return [
    rete() + `<div class="tit" style="margin-bottom:14px"><button type="button" class="tondo" data-su aria-label="Indietro">${ic("indietro", 22)}</button><h2 style="flex:1;font-size:24px">Tutte le app</h2></div><div class="app-testa ${[0, 3].includes(k % 4) ? "ara" : ""}">${icona(a)}<div><h1 tabindex="-1">${e(a.nome)}</h1><p>${e(a.cosa)}</p>${bollo(a)}</div><div class="fila"><a class="b apri" href="${e(url)}" target="_blank" rel="noopener">${ic("apri", 24)}Apri l’app</a><button type="button" class="b p" data-copia="${e(url)}">${ic("copia", 20)}Copia link</button><button type="button" class="b p" data-foglio="qr" data-app="${id}">${ic("qr", 20)}Codice QR</button><button type="button" class="b p" data-condividi="${id}">${ic("condividi", 20)}Condividi</button></div></div>`,
    an.length ? `<div class="lista">${an.map((x) => guaio(x, true)).join("")}</div>` : a.errore && !a.ok ? `<p class="rete">${ic("info", 22)}<span>${e(a.errore)}. Ci riprovo tra un minuto.</span></p>` : "",
    num.length ? `<h2 class="sez">Adesso</h2><div class="numeri">${num.map(([n, v]) => `<div><b>${e(nf(v))}</b><span>${e(n)}</span></div>`).join("")}${a.collegata ? `<div><b>${nf(i.attivi)}</b><span>Persone attive nelle ultime 24 ore</span></div><div><b>${nf(i.profili)}</b><span>${i.profili === 1 ? "Profilo" : "Profili"}</span></div>` : ""}</div>` : "",
    a.collegata && agisce() ? `<h2 class="sez">Comandi</h2><div class="comandi"><button type="button" data-comando="copia" data-app="${id}">${`<span class="quad">${ic("salva", 24)}</span>`}<span><strong>Copia di sicurezza</strong><small>${i.copia ? `L’ultima è di ${i.copia === new Date().toLocaleDateString("sv-SE") ? "oggi" : new Date(i.copia + "T12:00").toLocaleDateString("it-IT", { day: "numeric", month: "long" })}` : "Falla adesso"}</small></span></button><button type="button" data-foglio="scudo" data-app="${id}"><span class="quad">${ic("scudo", 24)}</span><span><strong>${forte ? "Scudo forte acceso" : "Scudo forte"}</strong><small>${forte ? `Fino a ${new Date(i.scudo.forte).toLocaleString("it-IT", { weekday: "long", hour: "2-digit", minute: "2-digit" })}` : "Se l’app è sotto attacco"}</small></span></button><button type="button" data-annuncio="${id}"><span class="quad">${ic("megafono", 24)}</span><span><strong>Manda un avviso</strong><small>Lo vede chi apre l’app</small></span></button><button type="button" data-comando="riavvia" data-app="${id}"><span class="quad">${ic("giro", 24)}</span><span><strong>Riavvia</strong><small>Resta ferma pochi secondi</small></span></button></div>` : "",
    `<h2 class="sez">Le ultime 24 ore</h2><div class="carta"><strong>Online: ${pc(a.su24)}</strong><div class="ore" role="img" aria-label="Online nelle ultime 24 ore: ${pc(a.su24)}">${a.ore.map((x) => `<i class="${x === null ? "v" : x >= 99 ? "" : x >= 60 ? "m" : "g"}"></i>`).join("")}</div><div class="assi"><span>24 ore fa</span><span>adesso</span></div><dl class="fatti" style="margin-top:14px"><dt>Ultimi 7 giorni</dt><dd>${pc(a.su7)}</dd><dt>Tempo di risposta</dt><dd>${a.media === null ? "Ancora nessun dato" : `${(a.media / 1000).toLocaleString("it-IT", { maximumFractionDigits: 2 })} secondi`}</dd><dt>Ultimo controllo</dt><dd>${vivo(a.ts)}</dd></dl></div>`,
    a.vie?.length ? `<h2 class="sez">Vai dritto a</h2><div class="fila">${a.vie.map(([n, v]) => `<a class="b p w" href="${e(a.url + v)}" target="_blank" rel="noopener">${e(n)}</a>`).join("")}</div>` : "",
    st ? grafici30(st) : a.collegata ? `<p class="t2">Leggo i grafici…</p>` : "",
    fatti.length ? `<h2 class="sez">Che cosa è successo</h2><div class="lista">${fatti.map(fatto).join("")}</div>` : "",
    i && !a.altra ? `<h2 class="sez">Dettagli</h2><div class="carta"><dl class="fatti"><dt>Versione</dt><dd>${e(i.versione || "Non indicata")}</dd>${i.avviato ? `<dt>Accesa da</dt><dd>${durata(Date.now() - i.avviato)}</dd>` : ""}${i.copie ? `<dt>Copie di sicurezza</dt><dd>${nf(i.copie)}</dd>` : ""}${i.salute ? `<dt>Archivio</dt><dd>${nf(i.salute.archivio)} MB</dd><dt>Memoria usata</dt><dd>${nf(i.salute.memoria)} MB</dd>${i.salute.disco?.totale ? `<dt>Spazio occupato</dt><dd>${Math.max(1, Math.round((i.salute.disco.usato / i.salute.disco.totale) * 100))}%</dd>` : ""}` : ""}${a.collegata ? `<dt>Errori nelle ultime 24 ore</dt><dd>${nf(i.errori)}</dd>` : ""}${i.scudo ? `<dt>Richieste sospette fermate</dt><dd>${nf(i.scudo.fermate)}</dd>` : ""}</dl></div>` : a.altra && capo() ? `<button type="button" class="b r l" data-togliapp="${id}">Togli da Dama Group</button>` : "",
  ];
}
function grafici30(st) {
  const via = new Set(["Memoria (MB)", "Profili"]), l = Object.entries(st.numeri).filter(([k, p]) => !via.has(k) && p.length > 1 && new Set(p.map((x) => x[1])).size > 1), t = st.tempi.filter((x) => x[1] !== null);
  const x = l.slice(0, 8).map(([k, p]) => colonne(k, p)).join("") + (t.length > 1 ? colonne("Tempo di risposta", t.map(([g, v]) => [g, Math.round(v) / 1000]), { unita: " s" }) : "");
  return x ? `<h2 class="sez">Ultimi 30 giorni</h2><div class="grafici">${x}</div>` : `<h2 class="sez">Ultimi 30 giorni</h2><p class="carta">I grafici si riempiono da soli: servono almeno due giorni di numeri.</p>`;
}

/* ================= avvisi ================= */
export function avvisi() {
  const d = D.dati, aperte = d.anomalie, segn = d.app.reduce((n, a) => n + (a.info?.segnalazioni?.aperte || 0), 0);
  return [
    rete() + `<div class="tit"><h1 tabindex="-1">Avvisi</h1></div>`,
    aperte.length ? `<h2 class="sez">Aperti${aperte.some((x) => !x.vista) ? `<button type="button" data-visti>Segna come visti</button>` : ""}</h2><div class="lista">${aperte.map((x) => guaio(x)).join("")}</div>` : `<div class="carta vuoto">${dama("felice")}<p><strong>Nessuna anomalia.</strong><br>Controllo le app ogni minuto e ti avviso io.</p></div>`,
    d.fare.length ? `<h2 class="sez">Da fare nelle app</h2><div class="lista">${d.fare.map(daFare).join("")}</div>` : "",
    agisce() ? `<div class="lista">${riga("posta", "Segnalazioni", segn ? "Rispondi o chiudile" : "Quello che ti scrivono dalle app", "#segnalazioni", segn)}</div>` : "",
    invitoAvvisi(),
    d.fatti.length ? `<h2 class="sez">Che cosa è successo</h2><div class="lista">${d.fatti.slice(0, 40).map(fatto).join("")}</div>` : "",
    D.passate?.length ? `<h2 class="sez">Anomalie risolte</h2><div class="lista">${D.passate.slice(0, 30).map((x) => { const a = appDi(x.app); return a ? `<div class="riga">${icona(a)}<div><strong>${e(a.nome)}: ${e(min(x.testo))}</strong><small>${vivo(x.dal)}, durata ${durata(x.al - x.dal)}</small></div>${ic("su", 22)}</div>` : ""; }).join("")}</div>` : "",
  ];
}
const TIPI = { problema: "Un problema", contenuto: "Un contenuto da togliere", dati: "Dati o account", idea: "Un’idea" };
export function segnalazioni() {
  const s = D.segn; return [
    rete() + seconda("Segnalazioni", "Arrivano da tutte le app. La risposta la legge chi ha scritto, dentro la sua app."),
    !s ? `<p class="carta">Le leggo dalle app…</p>` : (s.mancano?.length ? `<p class="rete">${ic("info", 22)}<span>Non sono riuscito a leggere quelle di ${e(s.mancano.join(", "))}.</span></p>` : "") + (s.segnalazioni.length ? s.segnalazioni.map((x) => { const a = appDi(x.app) || GRUPPO, mail = /^\S+@\S+\.\S+$/.test(x.contatto), tel = /^[+\d][\d\s./-]{6,}$/.test(x.contatto); return `<div class="carta segn"><div class="riga" style="padding:0 0 10px;min-height:0">${icona(a)}<div><strong>${e(TIPI[x.tipo] || x.tipo)}</strong><small>${e(a.nome)}, ${vivo(x.quando)}</small></div>${x.chiusa ? `<span class="stato" style="position:static;transform:none">${ic("su", 18)}Chiusa</span>` : ""}</div><p>${e(x.testo)}</p>${x.nome || x.contatto || x.cosa || x.dove ? `<small style="margin-top:8px">${[x.nome && e(x.nome), x.contatto && (mail ? `<a href="mailto:${e(x.contatto)}">${e(x.contatto)}</a>` : tel ? `<a href="tel:${e(x.contatto.replace(/[^+\d]/g, ""))}">${e(x.contatto)}</a>` : e(x.contatto)), x.cosa && `riguarda: ${e(x.cosa)}`, x.dove && `pagina: ${e(x.dove.replace(/^#\/?/, ""))}`].filter(Boolean).join("; ")}</small>` : ""}${x.risposta ? `<div class="risp"><small>La tua risposta${x.letta ? ", già letta" : ""}</small><p>${e(x.risposta)}</p></div>` : ""}<div class="fila">${x.dentro || x.contatto ? `<button type="button" class="b p" data-rispondi="${e(x.id)}" data-app="${x.app}">${x.risposta ? "Cambia risposta" : "Rispondi"}</button>` : ""}<button type="button" class="b p w" data-chiudi="${e(x.id)}" data-app="${x.app}" data-si="${x.chiusa ? 0 : 1}">${x.chiusa ? "Riapri" : "Chiudi"}</button>${x.chiusa ? `<button type="button" class="b p w" data-cancella="${e(x.id)}" data-app="${x.app}">Cancella</button>` : ""}</div></div>`; }).join("") : `<div class="carta vuoto">${dama("felice")}<p>Nessuna segnalazione. Quando qualcuno scrive da un’app, la trovi qui.</p></div>`),
  ];
}

/* ================= numeri ================= */
const METRICHE = [["Persone attive", ""], ["Tempo di risposta", " s"], ["Richieste fermate", ""], ["Archivio (MB)", " MB"], ["Errori", ""]];
export function numeri() {
  const d = D.dati, l = d.app.filter((a) => a.collegata), q = memo.get("metrica") || METRICHE[0][0], [, u] = METRICHE.find((x) => x[0] === q) || METRICHE[0], st = D.storie;
  const g = st ? l.map((a) => { const s = st[a.id]; if (!s) return ""; const p = q === "Tempo di risposta" ? s.tempi.filter((x) => x[1] !== null).map(([k, v]) => [k, Math.round(v) / 1000]) : s.numeri[q] || []; return p.length ? colonne(a.nome, p, { img: icona(a), unita: u }) : ""; }).join("") : "";
  return [
    rete() + `<div class="tit"><h1 tabindex="-1">Numeri</h1></div>`,
    l.length ? `<h2 class="sez">Persone attive oggi</h2><div class="carta">${barre([...l].map((a) => [a, a.info.attivi]).sort((x, y) => y[1] - x[1]))}</div>` : `<p class="carta">I numeri arrivano appena le app sono collegate.</p>`,
    l.length ? `<h2 class="sez">Ultimi 30 giorni</h2><div class="pillole" role="group" aria-label="Che cosa guardare">${METRICHE.map(([k]) => `<button type="button" data-metrica="${e(k)}" aria-pressed="${k === q}">${e(k.replace(" (MB)", ""))}</button>`).join("")}</div>${st ? (g ? `<div class="grafici">${g}</div>` : `<p class="carta">Per questo numero non c’è ancora niente da mostrare.</p>`) : `<p>Leggo i grafici…</p>`}` : "",
    `<h2 class="sez">Sempre online</h2><div class="carta"><table><tr><th>App</th><th>24 ore</th><th>7 giorni</th></tr>${d.app.map((a) => `<tr><td>${e(a.nome)}</td><td>${a.su24 === null ? "In arrivo" : pc(a.su24)}</td><td>${a.su7 === null ? "In arrivo" : pc(a.su7)}</td></tr>`).join("")}</table></div>`,
    `<h2 class="sez">Richieste sospette fermate</h2><div class="carta"><p style="margin-bottom:12px">Lo scudo le ferma da solo, da quando l’app è accesa.</p>${l.length ? barre([...l.map((a) => [a, a.info.scudo?.fermate || 0]), [GRUPPO, d.gruppo.scudo.fermate]].sort((x, y) => y[1] - x[1])) : ""}</div>`,
  ];
}

/* ================= il gruppo ================= */
export function gruppo() {
  const d = D.dati, segn = d.app.reduce((n, a) => n + (a.info?.segnalazioni?.aperte || 0), 0), tot = d.store ? Object.values(d.store.app.app).reduce((n, a) => n + a.da.length + d.store.app.comuni.length, 0) : 0, fatte = Object.keys(d.store?.fatti || {}).length;
  return [
    rete() + `<div class="tit"><h1 tabindex="-1">Gruppo</h1></div>`,
    `<h2 class="sez">Per tutte le app</h2><div class="lista">${agisce() ? riga("megafono", "Avviso a chi usa le app", d.annunci.length ? quante(d.annunci.length, "Uno in corso", "in corso") : "Compare dentro le app che scegli", "#annuncio") : ""}${riga("palazzo", "La società", d.societa.titolare || d.societa.email ? e(d.societa.nome || "Dama Group") : "Da completare: serve per privacy e App Store", "#societa")}${riga("qr", "Link e codici QR", "Da mandare o stampare", "#link")}${riga("scudo", "Sicurezza", d.scudo.forti.length ? "Scudo forte acceso" : `${nf(d.scudo.fermate + d.gruppo.scudo.fermate)} richieste sospette fermate`, "#sicurezza")}${riga("numeri", "Numeri", "Quante persone usano le app", "#numeri")}${agisce() ? riga("posta", "Segnalazioni", segn ? "Ci sono persone che aspettano" : "Nessuna da leggere", "#segnalazioni", segn) : ""}</div>`,
    `<h2 class="sez">Dama Group</h2><div class="lista">${riga("persone", "Persone", quante(d.persone.length, "Solo tu", "persone"), "#persone")}${riga("corona", "Il marchio", "Loghi, personaggio e colori", "#marchio")}${riga("bollino", "App Store", tot ? `${fatte} cose fatte su ${tot}` : "Che cosa manca", "#store")}${riga("piu", "Aggiungi un’app o un sito", "Ti dico se è online", 'data-foglio="aggiungi"')}</div>`,
    `<h2 class="sez">Questa app</h2><div class="lista">${riga("persona", "Il mio profilo", e(d.io.nome), 'data-insieme="profilo"')}${riga("campana", "Avvisi sul telefono", d.notifiche ? "Accesi" : "Spenti", "#notifiche")}${riga("tavolozza", "Colori", "", 'data-insieme="colori"')}${window.Installa?.dentro ? "" : riga("telefono", "Mettila sul telefono", "I passi giusti per il tuo", "data-installa")}${riga("info", "Privacy, condizioni e assistenza", "", 'data-gruppo="proprieta"')}</div>`,
    `<p style="text-align:center">${window.Gruppo.riga()}<br><small style="font-size:16px;color:var(--testo2)">Versione ${e(d.release)}</small></p>`,
  ];
}
export const agenti = () => [rete() + `<div class="tit"><h1 tabindex="-1">Uffici</h1></div>`, "<dama-agenti></dama-agenti>"];
export const social = () => [rete() + `<div class="tit"><h1 tabindex="-1">Social</h1></div>`, "<dama-social></dama-social>"];
export function notifiche() {
  const d = D.dati, a = { social: !(d.io.ruolo === "capo" && d.social.collegata), ...d.io.pref.avvisi }, l = (k, t, s) => `<label class="leva"><span>${t}<small>${s}</small></span><input type="checkbox" role="switch" data-avviso="${k}"${a[k] === false ? "" : " checked"}></label>`;
  return [rete() + seconda("Avvisi sul telefono"), d.notifiche ? `<div class="lista">${l("gravi", "Un’app si ferma", "E quando torna online")}${l("altre", "Qualcosa da guardare", "Copie vecchie, spazio, errori, attacchi")}${l("segnalazioni", "Nuova segnalazione", "Quando qualcuno scrive da un’app")}${l("social", "Post da pubblicare", d.io.ruolo === "capo" && d.social.collegata ? "All’ora giusta. A te li manda già Stelvio" : "All’ora che hai scelto")}${l("mattina", "Il riassunto del mattino", "Alle 8:30, in una riga")}</div><div class="fila" style="margin-top:18px"><button type="button" class="b" data-pushprova>Manda una prova</button><button type="button" class="b w" data-pushvia>Spegni su questo telefono</button></div>` : invitoAvvisi(true)];
}
export function societa() {
  const s = D.dati.societa || {}, c = (n, t, x = "", tipo = "text", altro = "") => `<label class="campo">${t}${x ? ` <small>${x}</small>` : ""}<input type="${tipo}" name="${n}" value="${e(s[n] || "")}" maxlength="160" ${capo() ? "" : "disabled"} ${altro}></label>`;
  return [rete() + seconda("La società", "Questi dati compaiono nelle pagine Privacy, Condizioni e Assistenza di tutte le app. Scrivi solo quello che vuoi rendere pubblico."), `<form class="carta" data-form="societa">${c("nome", "Nome", "", "text", 'placeholder="Dama Group"')}${c("titolare", "Titolare dei dati", "(chi risponde della privacy)")}${c("piva", "Partita IVA", "", "text", 'inputmode="numeric"')}${c("indirizzo", "Indirizzo della sede", "", "text", 'autocomplete="street-address"')}${c("email", "Email per l’assistenza", "", "email", 'autocomplete="email"')}${c("telefono", "Telefono", "", "tel")}${c("sito", "Sito", "", "text", 'inputmode="url" placeholder="https://"')}${capo() ? `<button class="b l">Salva e manda a tutte le app</button>` : "<p>Li può cambiare solo il responsabile.</p>"}<p class="er" role="alert"></p></form>`];
}
export function annuncio(scelta = "") {
  const d = D.dati, l = d.app.filter((a) => !a.altra); return [
    rete() + seconda("Avviso a chi usa le app", "Compare in alto quando una persona apre l’app, finché non tocca «Ho capito»."),
    `<form class="carta" data-form="annuncio"><fieldset><legend>In quali app</legend><div class="scelte">${l.map((a) => `<label><input type="checkbox" name="app" value="${a.id}"${!scelta || scelta === a.id ? " checked" : ""}><span>${icona(a)}${e(a.nome)}</span></label>`).join("")}</div></fieldset><label class="campo">Titolo <small>(facoltativo)</small><input type="text" name="titolo" maxlength="80"></label><label class="campo">Testo<textarea name="testo" required maxlength="400"></textarea></label><fieldset><legend>Quanto è importante</legend><div class="scelte"><label><input type="radio" name="tono" value="info" checked><span>Una notizia</span></label><label><input type="radio" name="tono" value="importante"><span>Importante</span></label></div></fieldset><label class="campo">Resta per<select name="ore"><option value="24">Un giorno</option><option value="72">Tre giorni</option><option value="168">Una settimana</option><option value="720">Un mese</option></select></label><button class="b l">${ic("megafono", 22)}Manda l’avviso</button><p class="er" role="alert"></p></form>`,
    d.annunci.length ? `<h2 class="sez">In corso</h2><div class="lista">${d.annunci.map((x) => `<div class="riga"><div><strong>${e(x.titolo || x.testo)}</strong><small>${x.app.map((k) => e(appDi(k)?.nome || k)).join(", ")}. Fino al ${new Date(x.fino).toLocaleDateString("it-IT", { day: "numeric", month: "long" })}</small></div><button type="button" class="b p w" data-togliannuncio="${e(x.id)}">Togli</button></div>`).join("")}</div>` : "",
  ];
}
export function persone() {
  const d = D.dati, io = d.io.id; return [
    rete() + seconda("Persone", "Chi può entrare in Dama Group."),
    `<div class="lista">${d.persone.map((p) => `<div class="riga">${p.foto ? `<img src="${e(p.foto)}" alt="" style="border-radius:50%">` : `<span class="quad" style="border-radius:50%;display:grid;place-items:center;font-weight:800;padding:0">${e(p.nome.slice(0, 1).toUpperCase())}</span>`}<div><strong>${e(p.nome)}${p.id === io ? " (tu)" : ""}</strong><small>${RUOLI[p.ruolo]}, ${p.visto > Date.now() - 12e4 ? "collegato adesso" : `visto ${vivo(p.visto)}`}</small></div>${capo() && p.id !== io ? `<button type="button" class="b p w" data-foglio="persona" data-id="${e(p.id)}">Cambia</button>` : ""}</div>`).join("")}</div>`,
    d.inviti.length ? `<h2 class="sez">Inviti aperti</h2><div class="lista">${d.inviti.map((x) => `<div class="riga"><div><strong>${e(x.nome)}</strong><small>${RUOLI[x.ruolo]}, vale fino a ${new Date(x.scade).toLocaleDateString("it-IT", { weekday: "long", day: "numeric", month: "long" })}</small></div><button type="button" class="b p w" data-togliinvito="${e(x.h)}">Togli</button></div>`).join("")}</div>` : "",
    capo() ? `<button type="button" class="b l" data-foglio="invita">${ic("piu", 22)}Invita una persona</button>` : "",
  ];
}
export function link() {
  const l = [...D.dati.app, { ...GRUPPO, url: location.origin }]; return [
    rete() + seconda("Link e codici QR"),
    `<div class="lista">${l.map((a) => `<div class="riga">${icona(a)}<div><strong>${e(a.nome)}</strong><small>${e(a.url.replace("https://", ""))}</small></div><button type="button" class="tondo" data-foglio="qr" data-app="${a.id}" aria-label="Codice QR di ${e(a.nome)}">${ic("qr", 22)}</button><button type="button" class="tondo" data-copia="${e(a.url)}/" aria-label="Copia il link di ${e(a.nome)}">${ic("copia", 22)}</button></div>`).join("")}</div>`,
    D.dati.siti?.length ? `<h2 class="sez">I siti</h2><div class="lista">${D.dati.siti.map((s) => `<div class="riga"><img src="/img/app/${s.icona}.webp" alt=""><div><strong>${e(s.nome)}</strong><small>${e(s.cosa)}</small></div><a class="tondo" href="${e(s.url)}" target="_blank" rel="noopener" aria-label="Apri ${e(s.nome)}">${ic("apri", 22)}</a><button type="button" class="tondo" data-copia="${e(s.url)}/" aria-label="Copia il link di ${e(s.nome)}">${ic("copia", 22)}</button></div>`).join("")}</div>` : "",
    `<div class="fila"><button type="button" class="b" data-copiatutti>${ic("copia", 22)}Copia tutti i link</button><button type="button" class="b w" data-condividi="tutte">${ic("condividi", 22)}Mandali a qualcuno</button></div>`,
  ];
}
const MARCHI = [["verticale", "Logo in verticale", ""], ["orizzontale", "Logo in orizzontale", "ara"], ["simbolo", "Solo lo stemma", ""], ["scritta", "Solo il nome", "blu"], ["icona", "Icona e foto profilo", ""]];
export function marchio() {
  return [rete() + seconda("Il marchio", "Vanno bene per telefono, social e documenti, con lo sfondo trasparente. Per insegne e magliette dai al tipografo i file del pacchetto loghi."), `<div class="marchi">${MARCHI.map(([f, t, c]) => `<figure><div class="fondo ${c}"><img src="/img/marchio/${f}.webp" alt="${t}" loading="lazy"></div><figcaption>${t}<div class="fila"><button type="button" class="b p" data-png="${f}">${ic("scarica", 20)}Scarica</button></div></figcaption></figure>`).join("")}</div>`, `<h2 class="sez">I colori</h2><div class="campioni">${[["Arancio", "#ff6d00"], ["Blu", "#0b3db8"], ["Blu notte", "#04123f"], ["Bianco", "#ffffff"]].map(([n, c]) => `<button type="button" data-copia="${c}" style="--c:${c}"><i></i><span>${n}<small>${c}, tocca per copiarlo</small></span></button>`).join("")}</div>`];
}
export function store(id = "") {
  const d = D.dati, s = d.store.app, f = d.store.fatti; if (!id || !s.app[id]) return [
    rete() + seconda("App Store", e(s.regole)),
    `<div class="lista">${Object.keys(s.app).map((k) => { const a = appDi(k) || GRUPPO, v = [...s.comuni, ...s.app[k].da], n = v.filter(([c]) => f[`${k}.${c}`]).length; return `<a class="riga" href="#store/${k}">${icona(a)}<div><strong>${e(a.nome)}</strong><small>${n} fatte su ${v.length} da fare fuori dall’app</small><div class="avanza" style="--w:${((n / v.length) * 100).toFixed(0)}"><i></i></div></div>${ic("avanti", 22)}</a>`; }).join("")}</div>`,
  ];
  const a = appDi(id) || GRUPPO, x = s.app[id]; return [
    rete() + seconda(e(a.nome) + " su App Store", e(x.via)),
    `<h2 class="sez">Già dentro l’app</h2><div class="carta">${id !== "gruppo" && !a.collegata ? `<p>Questa app non è ancora collegata a Dama Group: l’elenco compare appena si aggiorna.</p>` : `<ul class="voci">${x.pronte.map(([t, y]) => `<li>${ic("su", 28)}<div>${e(t)}${y ? `<small>${e(y)}</small>` : ""}</div></li>`).join("")}</ul>`}</div>`,
    `<h2 class="sez">Da fare fuori dall’app</h2><div class="carta"><ul class="voci">${[...s.comuni, ...x.da].map(([c, t, y]) => { const si = !!f[`${id}.${c}`]; return `<li><button type="button" data-voce="${c}" data-app="${id}" aria-pressed="${si}" aria-label="${si ? "Fatto" : "Da fare"}: ${e(t)}" ${agisce() ? "" : "disabled"}>${si ? ic("su", 24) : ""}</button><div>${e(t)}${y ? `<small>${e(y)}</small>` : ""}</div></li>`; }).join("")}</ul></div>`,
  ];
}
export function sicurezza() {
  const d = D.dati, l = d.app.filter((a) => a.collegata), t = Date.now(); return [
    rete() + seconda("Sicurezza", "Ogni app ha uno scudo che ferma da solo le raffiche di richieste e chi prova a indovinare i PIN."),
    `<div class="lista">${[...l.map((a) => [a, a.info.scudo]), [GRUPPO, d.gruppo.scudo]].map(([a, s]) => `<div class="riga">${icona(a)}<div><strong>${e(a.nome)}</strong><small>${s ? `${nf(s.fermate)} richieste fermate, ${s.bloccati === 1 ? "un indirizzo tenuto fuori" : `${nf(s.bloccati)} indirizzi tenuti fuori`}${(s.forte || 0) > t ? ". Scudo forte acceso" : ""}` : "Scudo non ancora collegato"}</small></div>${ic("scudo", 26)}</div>`).join("")}</div>`,
    agisce() ? `<div class="carta"><h2 class="sez" style="margin-bottom:6px">Scudo forte</h2><p>Accendilo se un’app è lenta per troppe richieste. Chi è già entrato continua come sempre; chi non è entrato aspetta un po’ di più.</p><div class="fila" style="margin-top:14px"><button type="button" class="b" data-scudo="60" data-app="tutte">Accendi per un’ora</button><button type="button" class="b w" data-scudo="1440" data-app="tutte">Per un giorno</button>${d.scudo.forti.length ? `<button type="button" class="b w" data-scudo="0" data-app="tutte">Spegni</button>` : ""}</div></div>` : "",
    `<div class="carta"><h2 class="sez" style="margin-bottom:6px">Se l’attacco è enorme</h2><p>Gli attacchi più grandi li ferma Railway, prima che arrivino alle app. Se un’app resta ferma, chi gestisce Railway può accendere «Under Attack Mode» nelle impostazioni di quel servizio.</p></div>`,
    `<div class="lista">${riga("persone", "Chi può entrare qui", quante(d.persone.length, "Solo tu", "persone"), "#persone")}${riga("telefono", "Telefoni collegati e PIN", "", 'data-insieme="profilo"')}</div>`,
  ];
}

/* ================= entrata ================= */
export function entra(q) {
  const testa = `<img class="insegna" src="/img/marchio/verticale.webp" width="560" height="843" alt="Dama Group">`, app = `<div class="insieme" aria-hidden="true">${["seatrade", "damalog", "zampa", "work", "shield", "stelvio", "home", "alfanauti"].map((x) => `<img src="/img/app/${x}.webp" alt="">`).join("")}</div>`;
  const pin = (n, t, ac) => `<label class="campo">${t}<input class="pin" type="password" name="${n}" inputmode="numeric" pattern="[0-9]*" maxlength="6" autocomplete="${ac}" required></label>`, nome = (v = "") => `<label class="campo">Il tuo nome<input type="text" name="nome" value="${e(v)}" maxlength="40" autocomplete="username" required></label>`, piede = `<div class="piede">${window.Insieme?.piede?.() || ""}${window.Gruppo.riga()}</div>`;
  let x;
  if (q.attiva || (q.nuova && q.manuale)) {
    const codice = q.attiva ? "" : `<label class="campo">Codice di attivazione<input type="password" name="codice" required minlength="12" maxlength="160" spellcheck="false" autocomplete="one-time-code" autocapitalize="off"></label>`;
    x = `<form class="carta" data-form="attiva" method="post"><h1 tabindex="-1">Attiva Dama Group</h1><p>${codice ? "Incolla il codice riservato al responsabile. " : ""}Scegli il nome e il PIN che userai per accedere.</p>${codice}${nome()}${pin("pin", "Scegli un PIN di 6 cifre", "new-password")}${pin("pin2", "Ripeti il PIN", "new-password")}<button class="b l">Attiva ed entra</button><p class="er" role="alert"></p></form>`;
  }
  else if (q.invito) x = `<form class="carta" data-form="invito"><h1 tabindex="-1">Sei stato invitato</h1><p>${q.nome ? `Ciao ${e(q.nome)}. ` : ""}Scegli un PIN di 6 cifre: ti servirà per entrare.</p>${nome(q.nome)}${pin("pin", "Scegli un PIN di 6 cifre", "new-password")}${pin("pin2", "Scrivilo di nuovo", "new-password")}<button class="b l">Entra</button><p class="er" role="alert"></p></form>`;
  else if (q.nuova) x = `<div class="carta"><h1 tabindex="-1">Attivazione in attesa</h1><p>Il codice del responsabile non è disponibile. Verifica la configurazione prima di riprovare.</p></div>`;
  else { const io = memo.get("nome"); x = `<form class="carta" data-form="entra">${io ? `<h1 tabindex="-1">Ciao ${e(io)}</h1><p>Scrivi il tuo PIN per entrare.</p><input type="hidden" name="nome" value="${e(io)}">` : `<h1 tabindex="-1">Entra</h1><p>Tutte le app di Dama Group in un posto solo.</p>${nome()}`}${pin("pin", "PIN", "current-password")}<button class="b l">Entra</button><p class="er" role="alert"></p>${io ? `<button type="button" class="b l w" data-altro>Non sono ${e(io)}</button>` : ""}</form>`; }
  return [`<div class="entra">${testa}${app}${x}${piede}</div>`];
}
