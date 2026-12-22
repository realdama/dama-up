// Dama Home · i fogli che salgono dal basso: dispositivo, telecamera, scene, automazioni, voci
import { S, $, e, n, ic, api, avviso, disp, visibili, eTele, frase, dataB, giorno, ora, manda, NOMI_TIPO, sincronizza } from "./base.js?v=__BUILD__";
import { scenaFinta, ICONE_SCENA } from "./casa.js?v=__BUILD__";
import { azioneInParole } from "./viste.js?v=__BUILD__";
const D = () => $("#foglio");
export const foglio = { tipo: "", id: "", dati: null, disegna: null };
export function apri(titolo, corpo, o = {}) {
  const d = D(); Object.assign(foglio, { tipo: "", id: "", dati: null, disegna: null }, o);
  d.innerHTML = `<div class="f-testa"><h2 class="sp" tabindex="-1" autofocus>${titolo}</h2><button class="tondo" data-a="chiudi" aria-label="Chiudi">${ic("x")}</button></div><div class="f-corpo">${corpo}</div>`;
  if (!d.open) d.showModal();
}
export function chiudi() { fermaVideo(); Object.assign(foglio, { tipo: "", id: "", disegna: null }); const d = D(); if (d.open) d.close(); }
export const osp = () => S.stato.io.ruolo === "ospite";

/* ---- comandi di un dispositivo ---- */
const slider = (d, c) => { const v = d.stato[c.k] ?? c.min, p = ((v - c.min) / (c.max - c.min || 1)) * 100, u = c.u === "s" ? "" : c.u || ""; return `<div class="blocco"><div class="testa2"><span>${e(c.n)}</span><span class="num" data-mostra="${e(c.k)}">${c.u === "s" ? tempo(v) : n(v) + u}</span></div><input type="range" class="${c.stile === "bianco" ? "bianchi" : ""}" min="${c.min}" max="${c.max}" step="${c.u === "s" && c.max > 3600 ? 60 : c.step || 1}" value="${v}" style="--p:${p}" data-r="${e(c.k)}" data-u="${e(c.u || "")}" aria-label="${e(c.n)}"></div>`; };
export const tempo = (s) => (!+s ? "Spento" : s < 60 ? `${s} s` : `${s >= 3600 ? Math.floor(s / 3600) + " h " : ""}${Math.round((s % 3600) / 60)} min`);
function comando(d, c) {
  const s = d.stato;
  if (c.t === "interruttore") return c.k === "acceso" ? `<button class="grande" role="switch" aria-checked="${!!s.acceso}" data-a="cmd" data-k="acceso" data-v="${s.acceso ? 0 : 1}" data-b="1"><span class="icona">${ic(d.tipo)}</span><span class="sp">${s.acceso ? (d.tipo === "luce" ? "Accesa" : "Acceso") : d.tipo === "luce" ? "Spenta" : "Spento"}</span><span class="leva" aria-hidden="true" ${s.acceso ? 'aria-checked="true"' : ""}></span></button>` : `<div class="riga" style="min-height:56px"><span class="sp" style="font-weight:600">${e(c.n)}</span><button class="leva" role="switch" aria-checked="${!!s[c.k]}" data-a="cmd" data-k="${e(c.k)}" data-v="${s[c.k] ? 0 : 1}" data-b="1" aria-label="${e(c.n)}"></button></div>`;
  if (c.stile === "gradi") { const v = s.tempImpostata ?? c.min; return `<div class="gradi"><button data-a="grado" data-d="-1" aria-label="Meno">${ic("minus")}</button><span class="num" aria-live="polite">${n(v)}<sup>°</sup></span><button data-a="grado" data-d="1" aria-label="Più">${ic("plus")}</button></div>${s.temp != null ? `<p class="centro tenue">In stanza ci sono ${n(s.temp)} gradi</p>` : ""}`; }
  if (c.t === "cursore") return slider(d, c);
  if (c.t === "scelta") return `<div class="blocco"><h3>${e(c.n)}</h3><div class="scelte">${c.opz.map((o) => `<button data-a="cmd" data-k="${e(c.k)}" data-v="${e(o.v)}" aria-pressed="${String(s[c.k]) === String(o.v)}">${e(o.n)}</button>`).join("")}</div></div>`;
  if (c.t === "pulsanti") return `<div class="blocco"><h3>${e(c.n)}</h3><div class="pulsanti">${c.opz.map((o) => `<button class="bot" data-a="cmd" data-k="${e(c.k)}" data-v="${e(o.v)}">${ic({ open: "arrow-up", close: "arrow-down", stop: "square", suona: "siren", lock: "lock", unlock: "lock-open", play: "play", pause: "square" }[o.v] || "zap")}${e(o.n)}</button>`).join("")}</div></div>`;
  if (c.t === "colore") { const h = s.colore?.h ?? 30; return `<div class="blocco"><div class="testa2"><span>${e(c.n)}</span><span style="width:30px;height:30px;border-radius:10px;background:hsl(${h} 90% 58%)" data-tinta></span></div><input type="range" class="tinta" min="0" max="359" value="${h}" data-r="colore" aria-label="Colore"></div>`; }
  if (c.t === "ptz") return `<div class="blocco"><h3>Muovi la telecamera</h3><div class="croce"><i></i><button data-a="cmd" data-k="ptz" data-v="su" aria-label="Su">${ic("arrow-up")}</button><i></i><button data-a="cmd" data-k="ptz" data-v="sinistra" aria-label="Sinistra">${ic("arrow-left")}</button><i></i><button data-a="cmd" data-k="ptz" data-v="destra" aria-label="Destra">${ic("arrow-right")}</button><i></i><button data-a="cmd" data-k="ptz" data-v="giu" aria-label="Giù">${ic("arrow-down")}</button></div></div>`;
  return "";
}
function letture(d) {
  const s = d.stato, r = []; const p = (t, v) => r.push(`<div class="riga" style="min-height:46px"><span class="sp tenue">${t}</span><b>${v}</b></div>`);
  if (s.aperto != null) p("Stato", s.aperto ? "Aperto" : "Chiuso"); if (s.movimento != null) p("Movimento", s.movimento ? "Sì, adesso" : "No"); if (s.temp != null && !d.comandi.some((c) => c.stile === "gradi")) p("Temperatura", n(s.temp) + "°"); if (s.umidita != null) p("Umidità", n(s.umidita, 0) + "%");
  if (s.potenza != null) p("Consumo adesso", n(s.potenza, 1) + " W"); if (s.energia != null) p("Energia totale", n(s.energia, 1) + " kWh"); if (typeof s.batteria === "number") p("Batteria", s.batteria + "%"); if (s.lavoro) p("Programma", frase(d)); if (s.fumo != null) p("Fumo", s.fumo ? "Rilevato" : "No"); if (s.gas != null) p("Gas", s.gas ? "Rilevato" : "No"); if (s.acqua != null) p("Acqua", s.acqua ? "Rilevata" : "No");
  return r.length ? `<div style="margin-top:14px">${r.join("")}</div>` : "";
}
function linea(l, u) { if (!l || l.length < 3) return ""; const a = l.map((x) => x.v), mi = Math.min(...a), ma = Math.max(...a), k = ma - mi || 1, o0 = l[0].ora, oo = l.at(-1).ora - o0 || 1, P = l.map((x) => [((x.ora - o0) / oo) * 340, 96 - ((x.v - mi) / k) * 76]); return `<svg class="graf" viewBox="0 0 340 118" role="img" aria-label="Da ${n(mi)} a ${n(ma)}${u}"><path class="ar" d="M${P.map((p) => p.map((z) => Math.round(z)).join(" ")).join("L")}L340 104L0 104Z"/><path class="l" d="M${P.map((p) => p.map((z) => Math.round(z * 10) / 10).join(" ")).join("L")}"/><text x="0" y="12">massima ${n(ma)}${u}</text><text x="340" y="12" text-anchor="end">minima ${n(mi)}${u}</text><text x="0" y="116">${ora(o0 * 36e5)}</text><text x="340" y="116" text-anchor="end">adesso</text></svg>`; }
export function corpoDispositivo(d) {
  const x = foglio.dati || {}, base = d.comandi.filter((c) => !c.extra), extra = d.comandi.filter((c) => c.extra), tele = eTele(d), on = d.stato.acceso !== false || !d.comandi.some((c) => c.k === "acceso"), ordine = ["acceso", "tempImpostata", "apri", "serratura", "luminosita"];
  base.sort((a, b) => (ordine.indexOf(a.k) + 1 || 9) - (ordine.indexOf(b.k) + 1 || 9));
  const vedi = base.filter((c) => on || ["acceso", "apri", "posizione", "serratura"].includes(c.k) || c.stile === "gradi" || c.t === "interruttore");
  return `<p class="tenue">${[e(d.stanza), e(d.marca), d.servizio === "prova" ? "dispositivo di prova" : e(frase(d))].filter(Boolean).join(" · ")}</p>
  ${d.online ? "" : `<div class="nota r" style="margin-top:14px">È scollegato. Controlla che sia acceso e che il Wi-Fi funzioni.</div>`}
  ${tele ? "" : `<div ${d.online ? "" : 'style="opacity:.5;pointer-events:none"'}>${vedi.map((c) => comando(d, c)).join("")}</div>`}
  ${tele ? `<div class="pulsanti" style="margin-top:12px">${d.servizio === "imou" ? `<button class="bot" data-a="foto">${ic("camera")}Scatta foto</button>` : ""}<button class="bot" data-a="schermo">${ic("maximize")}Schermo intero</button></div>${base.map((c) => comando(d, c)).join("")}` : ""}
  ${letture(d)}
  ${x.temp?.length > 2 ? `<div class="blocco"><h3>Temperatura</h3>${linea(x.temp, "°")}</div>` : ""}${x.umidita?.length > 2 ? `<div class="blocco"><h3>Umidità</h3>${linea(x.umidita, "%")}</div>` : ""}
  ${extra.length ? `<details class="altro" data-d="extra"><summary>Altri comandi${ic("chevron-down")}</summary>${extra.map((c) => comando(d, c)).join("")}</details>` : ""}
  ${x.eventi?.length ? `<details class="altro" data-d="storia"><summary>Cosa ha fatto${ic("chevron-down")}</summary>${x.eventi.map((v) => `<div class="riga" style="min-height:44px"><span class="sp">${e(v.titolo)}</span><small class="tenue">${dataB(giorno(v.ts), 1)} ${ora(v.ts)}</small></div>`).join("")}</details>` : ""}
  ${osp() ? "" : `<details class="altro" data-d="imposta"><summary>Nome, stanza e opzioni${ic("chevron-down")}</summary><form data-f="dispositivo"><label class="campo" style="margin-top:4px">Nome<input name="nome" value="${e(d.nome)}" maxlength="60"></label><label class="campo">Stanza<input name="stanza" value="${e(d.stanza)}" list="stanze" maxlength="40" placeholder="Salotto"></label><datalist id="stanze">${[...new Set([...S.stato.stanze.map((s) => s.nome), "Salotto", "Cucina", "Camera", "Cameretta", "Bagno", "Ingresso", "Studio", "Garage", "Giardino", "Balcone"])].map((s) => `<option value="${e(s)}">`).join("")}</datalist><label class="campo">Che cos'è<select name="tipo">${Object.entries(NOMI_TIPO).map(([k, v]) => `<option value="${k}" ${k === d.tipo ? "selected" : ""}>${v}</option>`).join("")}</select></label><button class="bot pieno largo" style="margin-top:14px">Salva</button></form>
  <div style="margin-top:14px">${[["preferito", "Nella prima pagina"], ...(tele || d.stato.aperto != null || d.stato.movimento != null ? [["guardia", "Avvisa quando la casa è protetta"]] : []), ["nascosto", "Nascondi dall'app"]].map(([k, t]) => `<div class="riga" style="min-height:56px"><span class="sp" style="font-weight:600">${t}</span><button class="leva" role="switch" aria-checked="${!!d[k]}" data-a="segna" data-k="${k}" data-v="${d[k] ? 0 : 1}" aria-label="${t}"></button></div>`).join("")}</div></details>`}`;
}
export function apriDispositivo(id) {
  const d = disp(id); if (!d) return avviso("Dispositivo non trovato.", "no");
  fermaVideo();
  apri(e(d.nome), `${eTele(d) ? '<div class="tele" id="video" style="margin:4px 0 0"></div>' : ""}<div id="f-disp"></div>`, { tipo: "dispositivo", id });
  aggiornaDispositivo(); if (eTele(d)) avviaVideo(d);
  api("dispositivo?id=" + encodeURIComponent(id)).then((x) => { if (foglio.id === id) { foglio.dati = x; aggiornaDispositivo(); } }).catch(() => {});
}
export function aggiornaDispositivo() {
  const b = $("#f-disp"), d = disp(foglio.id); if (!b || !d || foglio.tipo !== "dispositivo" || S.trascina || b.contains(document.activeElement) && /INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName) && document.activeElement.type !== "range") return;
  const h = corpoDispositivo(d); if (b._h === h) return; const ap = [...b.querySelectorAll("details[open]")].map((x) => x.dataset.d); b._h = h; b.innerHTML = h; for (const k of ap) { const x = b.querySelector(`details[data-d="${k}"]`); if (x) x.open = true; }
}

/* ---- diretta ---- */
let hls = null, giro = 0, tFine = 0;
export function fermaVideo() { giro++; clearTimeout(tFine); hls?.destroy(); hls = null; const v = $("#video video"); if (v) { v.pause(); v.removeAttribute("src"); v.load(); } }
const buio = (i, t, b = "") => { const q = $("#video"); if (q) q.innerHTML = `<div class="buio" style="padding-bottom:16px">${ic(i[0], i[1] || "")}${t}${b}</div>`; };
export async function avviaVideo(d) {
  const g = ++giro, q = $("#video"); if (!q) return;
  if (d.stato.privacy) return buio(["eye-off"], "La telecamera è in privacy.<br>Spegni la privacy qui sotto per vederla."); if (!d.online) return buio(["wifi-off"], "La telecamera è scollegata.");
  buio(["refresh-cw", "gira"], d.servizio === "cloudedge" ? "Sveglio la telecamera, ci vuole un po'." : "Apro la diretta.");
  try {
    let r; const inizio = Date.now();
    for (;;) { r = await api("diretta", { id: d.id }, { tempo: 60000 }); if (g !== giro) return; if (!r.attesa) break; if (Date.now() - inizio > 75000) throw new Error("La telecamera non si è svegliata. Riprova tra poco."); await new Promise((x) => setTimeout(x, 2000)); if (g !== giro) return; }
    if (r.prova) { $("#video").innerHTML = scenaFinta(d) + `<span class="velo"><span class="sp">Casa di prova<small>Qui vedrai la diretta vera della tua telecamera</small></span></span>`; return; }
    const v = document.createElement("video"); Object.assign(v, { muted: true, autoplay: true, playsInline: true, controls: true }); v.setAttribute("playsinline", "");
    $("#video").replaceChildren(v);
    const male = () => { if (g !== giro) return; fermaVideo(); buio(["triangle-alert"], "La diretta non parte.", '<button class="bot min" data-a="riprova-video">Riprova</button>'); };
    if (v.canPlayType("application/vnd.apple.mpegurl")) { v.src = r.url; v.onerror = male; }
    else { if (!window.Hls) await new Promise((ok, no) => { const s = document.createElement("script"); s.src = "/hls.min.js?v=__BUILD__"; s.onload = ok; s.onerror = no; document.head.append(s); }); if (g !== giro) return; hls = new window.Hls({ liveSyncDurationCount: 2, maxBufferLength: 12 }); let rip = 0; hls.on(window.Hls.Events.ERROR, (_, x) => { if (x.fatal && ++rip < 5) setTimeout(() => { try { hls?.startLoad(); } catch {} }, 1500); else if (x.fatal) male(); }); hls.loadSource(r.url); hls.attachMedia(v); }
    v.play().catch(() => {});
    if (d.servizio === "imou" || d.servizio === "smartlife") tFine = setTimeout(() => { if (g === giro) { fermaVideo(); buio(["play"], "Diretta in pausa, per non consumare i dati gratuiti.", '<button class="bot min pieno" data-a="riprova-video">Continua</button>'); } }, 120000);
    if (d.servizio === "cloudedge") { const batti = async () => { if (g !== giro) return; await api("diretta", { id: d.id }).catch(() => {}); setTimeout(batti, 12000); }; setTimeout(batti, 12000); }
  } catch (x) { if (g === giro) buio(["triangle-alert"], e(x.message), '<button class="bot min" data-a="riprova-video">Riprova</button>'); }
}

/* ---- scelta delle azioni, per scene e automazioni ---- */
const bozza = { tipo: "", o: null };
const sel = (nome, l, v, extra = "") => `<select ${extra} name="${nome}">${l.map(([k, t]) => `<option value="${e(k)}" ${String(k) === String(v) ? "selected" : ""}>${e(t)}</option>`).join("")}</select>`;
const comandabili = () => visibili().filter((d) => d.comandi.some((c) => c.t !== "ptz" && !c.extra));
const valoreIniziale = (d, c) => (c.t === "interruttore" ? true : c.t === "cursore" ? d.stato[c.k] ?? c.min : c.t === "colore" ? d.stato.colore || { h: 30, s: 90, v: 100 } : c.opz[0].v);
function editorAzione(a, i) {
  const T = [["dispositivo", "Un dispositivo"], ["gruppo", "Tutte le luci o tutto"], ["modo", "Modalità della casa"], ["scena", "Una scena"], ["notifica", "Mandami un avviso"], ...(S.stato.servizi.find((x) => x.id === "alexa")?.annunci ? [["alexa", "Fai parlare Alexa"]] : []), ["attesa", "Aspetta un po'"]];
  let c = "";
  if (a.t === "dispositivo") { const l = comandabili(), d = disp(a.id), cc = d?.comandi.filter((x) => x.t !== "ptz") || [], k = cc.find((x) => x.k === a.k); c = `<label class="campo">Dispositivo${sel("id", l.map((x) => [x.id, `${x.nome}${x.stanza ? ` (${x.stanza})` : ""}`]), a.id)}</label>${cc.length > 1 ? `<label class="campo">Cosa${sel("k", cc.map((x) => [x.k, x.n]), a.k)}</label>` : ""}${!k ? "" : k.t === "interruttore" ? `<label class="campo">Come${sel("v", [["1", k.k === "acceso" ? "Accendi" : "Attiva"], ["0", k.k === "acceso" ? "Spegni" : "Disattiva"]], a.v ? "1" : "0")}</label>` : k.t === "cursore" ? `<label class="campo">Valore${k.u ? ` (${k.u})` : ""}<input name="v" type="number" inputmode="decimal" min="${k.min}" max="${k.max}" step="${k.step || 1}" value="${a.v}"></label>` : k.t === "colore" ? `<label class="campo">Colore<input class="tinta" type="range" min="0" max="359" name="h" value="${a.v?.h ?? 30}"></label>` : `<label class="campo">Come${sel("v", k.opz.map((o) => [o.v, o.n]), a.v)}</label>`}`; }
  if (a.t === "gruppo") c = `<div class="coppia"><label class="campo">Cosa${sel("tipo", [["luci", "Le luci"], ["clima", "Il clima"], ["tutto", "Tutto"]], a.tipo)}</label><label class="campo">Come${sel("v", [["0", "Spegni"], ["1", "Accendi"]], a.v ? "1" : "0")}</label></div><label class="campo">Dove${sel("stanza", [["", "In tutta la casa"], ...S.stato.stanze.map((s) => [s.nome, s.nome])], a.stanza || "")}</label>`;
  if (a.t === "modo") c = `<label class="campo">Modalità${sel("v", Object.entries(S.stato.modi), a.v)}</label>`;
  if (a.t === "scena") c = `<label class="campo">Scena${sel("id", S.stato.scene.filter((s) => s.id !== bozza.o.id).map((s) => [s.id, s.nome]), a.id)}</label>`;
  if (a.t === "notifica" || a.t === "alexa") c = `<label class="campo">${a.t === "alexa" ? "Frase da dire" : "Testo dell'avviso"}<input name="testo" value="${e(a.testo || "")}" maxlength="200" placeholder="${a.t === "alexa" ? "La porta è aperta" : "Si è aperta la porta"}"></label>`;
  if (a.t === "attesa") c = `<label class="campo">Secondi<input name="s" type="number" inputmode="numeric" min="1" max="120" value="${a.s || 5}"></label>`;
  return `<fieldset class="box" data-i="${i}" style="border:0;margin:12px 0 0;min-width:0"><div class="riga"><label class="campo sp" style="margin:0"><span class="nasc">Azione ${i + 1}</span>${sel("t", T, a.t)}</label><button type="button" class="tondo vuoto" data-a="via-azione" data-i="${i}" aria-label="Togli">${ic("trash-2")}</button></div>${c}</fieldset>`;
}
export function apriEditor(tipo, o) {
  bozza.tipo = tipo; bozza.o = structuredClone(o); apri(o.id ? "Modifica" : tipo === "scena" ? "Nuova scena" : "Nuova automazione", '<div id="ed"></div>', { tipo: "editor" }); disegnaEditor();
}
export function disegnaEditor() {
  const o = bozza.o, q = o.quando, s = o.se || {}, sc = bozza.tipo === "scena"; let quando = "";
  if (!sc) {
    const sens = visibili().filter((d) => eTele(d) || ["aperto", "movimento", "temp", "umidita", "potenza", "acceso", "fumo", "acqua", "gas"].some((k) => d.stato[k] != null)), d = disp(q.id), K = d ? [...(d.stato.aperto != null ? [["aperto|1", "si apre"], ["aperto|0", "si chiude"]] : []), ...(d.stato.movimento != null || eTele(d) ? [["movimento|1", "vede un movimento"]] : []), ...(eTele(d) ? [["persona|1", "vede una persona"]] : []), ...(d.tipo === "citofono" ? [["campanello|1", "suona"]] : []), ...(d.stato.acceso != null ? [["acceso|1", "si accende"], ["acceso|0", "si spegne"]] : []), ...(d.stato.temp != null ? [["temp|>", "è più caldo di"], ["temp|<", "è più freddo di"]] : []), ...(d.stato.umidita != null ? [["umidita|>", "è più umido di"], ["umidita|<", "è meno umido di"]] : []), ...(d.stato.potenza != null ? [["potenza|>", "consuma più di"], ["potenza|<", "consuma meno di"]] : []), ...["fumo", "acqua", "gas"].filter((k) => d.stato[k] != null).map((k) => [k + "|1", "sente " + k])] : [], kk = q.op === ">" || q.op === "<" ? `${q.k}|${q.op}` : `${q.k}|${q.v ? 1 : 0}`, g = ["L", "M", "M", "G", "V", "S", "D"];
    quando = `<div class="titoletto" style="margin-top:20px"><h2>Quando</h2></div><div class="box" data-q><label class="campo" style="margin:0">Parte${sel("qt", [["orario", "A un orario"], ["tramonto", "Al tramonto"], ["alba", "All'alba"], ...(sens.length ? [["dispositivo", "Quando succede qualcosa"]] : [])], q.t)}</label>
    ${q.t === "orario" ? `<label class="campo">Ora<input type="time" name="ora" value="${e(q.ora || "20:00")}"></label>` : ""}${q.t === "alba" || q.t === "tramonto" ? `<label class="campo">Anticipo o ritardo${sel("scarto", [[-60, "1 ora prima"], [-30, "30 minuti prima"], [-15, "15 minuti prima"], [0, "In quel momento"], [15, "15 minuti dopo"], [30, "30 minuti dopo"], [60, "1 ora dopo"]], q.scarto || 0)}</label>` : ""}
    ${q.t === "dispositivo" ? `<label class="campo">Dispositivo${sel("qid", sens.map((x) => [x.id, `${x.nome}${x.stanza ? ` (${x.stanza})` : ""}`]), q.id)}</label><label class="campo">Succede che${sel("qk", K, kk)}</label>${q.op === ">" || q.op === "<" ? `<label class="campo">Valore<input name="qv" type="number" inputmode="decimal" step="0.5" value="${q.v}"></label>` : ""}` : `<div class="campo">Giorni<div class="scelte">${g.map((t, i) => { const z = (i + 1) % 7; return `<button type="button" data-a="giorno" data-g="${z}" aria-pressed="${!q.giorni?.length || q.giorni.includes(z)}" style="min-width:42px;padding:9px 0;text-align:center" aria-label="${["domenica", "lunedì", "martedì", "mercoledì", "giovedì", "venerdì", "sabato"][z]}">${t}</button>`; }).join("")}</div></div>`}</div>
    <details class="altro" style="border:0;margin-top:8px" ${s.modi?.length || s.dalle || s.buio ? "open" : ""}><summary>Solo in certi casi${ic("chevron-down")}</summary><div class="box" data-se><label class="campo" style="margin:0">Quando la casa è${sel("modi", [["", "In qualsiasi modalità"], ["casa", "In casa"], ["notte", "Notte"], ["fuori,vacanza", "Fuori o in vacanza"], ["casa,notte", "In casa o notte"]], (s.modi || []).join(","))}</label><div class="coppia"><label class="campo">Dalle<input type="time" name="dalle" value="${e(s.dalle || "")}"></label><label class="campo">Alle<input type="time" name="alle" value="${e(s.alle || "")}"></label></div><div class="riga" style="min-height:58px"><span class="sp" style="font-weight:600">Solo quando è buio</span><button type="button" class="leva" role="switch" aria-checked="${!!s.buio}" data-a="se-buio" aria-label="Solo quando è buio"></button></div></div></details>`;
  }
  $("#ed").innerHTML = `<form data-f="editor"><label class="campo" style="margin-top:4px">Nome<input name="nome" value="${e(o.nome || "")}" maxlength="40" placeholder="${sc ? "Serata film" : "Luci al tramonto"}" required></label>${sc ? `<div class="campo">Simbolo<div class="scelte">${Object.entries(ICONE_SCENA).map(([k, i]) => `<button type="button" data-a="icona-scena" data-k="${k}" aria-pressed="${o.icona === k}" style="padding:10px 12px" aria-label="${k}">${ic(i)}</button>`).join("")}</div></div>` : quando}
  <div class="titoletto"><h2>Cosa fa</h2></div>${o.azioni.map(editorAzione).join("") || '<p class="tenue">Aggiungi la prima cosa da fare.</p>'}<button type="button" class="bot largo" style="margin-top:12px" data-a="piu-azione">${ic("plus")}Aggiungi un'azione</button>
  <button class="bot pieno largo" style="margin-top:22px">Salva</button>${o.id ? `<button type="button" class="bot rosso largo" style="margin-top:10px" data-a="elimina-bozza">${ic("trash-2")}Elimina</button>` : ""}</form>`;
}
export const ED = {
  b: bozza,
  nuovaAzione() { const l = comandabili(), d = l.find((x) => x.tipo === "luce") || l[0]; if (!d) return { t: "gruppo", tipo: "luci", v: false, stanza: "" }; const c = d.comandi.find((x) => !x.extra && x.t !== "ptz"); return { t: "dispositivo", id: d.id, k: c.k, v: valoreIniziale(d, c) }; },
  leggi(el) {
    const o = bozza.o, f = el.closest("fieldset"), nm = el.name, v = el.value; let rif = false;
    if (nm === "nome") { o.nome = v; return false; }
    if (f) {
      const i = +f.dataset.i, a = o.azioni[i];
      if (nm === "t") { o.azioni[i] = v === "dispositivo" ? ED.nuovaAzione() : v === "gruppo" ? { t: v, tipo: "luci", v: false, stanza: "" } : v === "modo" ? { t: v, v: "casa" } : v === "scena" ? { t: v, id: S.stato.scene.find((s) => s.id !== o.id)?.id } : v === "attesa" ? { t: v, s: 5 } : { t: v, testo: "" }; return true; }
      if (a.t === "dispositivo") { const d = disp(nm === "id" ? v : a.id); if (nm === "id") { const c = d.comandi.find((x) => !x.extra && x.t !== "ptz"); Object.assign(a, { id: v, k: c.k, v: valoreIniziale(d, c) }); rif = true; } else if (nm === "k") { a.k = v; a.v = valoreIniziale(d, d.comandi.find((x) => x.k === v)); rif = true; } else if (nm === "h") a.v = { h: +v, s: 95, v: 100 }; else { const c = d.comandi.find((x) => x.k === a.k); a.v = c.t === "interruttore" ? v === "1" : c.t === "cursore" ? +v : c.opz.find((x) => String(x.v) === v)?.v ?? v; } }
      else if (a.t === "gruppo") a[nm] = nm === "v" ? v === "1" : v; else if (nm === "s") a.s = +v; else a[nm] = v;
      return rif;
    }
    const q = o.quando;
    if (nm === "qt") { o.quando = v === "orario" ? { t: v, ora: "20:00", giorni: [] } : v === "dispositivo" ? ED.primoSensore() : { t: v, scarto: 0, giorni: [] }; return true; }
    if (nm === "ora") q.ora = v; else if (nm === "scarto") q.scarto = +v; else if (nm === "qid") { o.quando = ED.sensore(disp(v)); return true; } else if (nm === "qk") { const [k, x] = v.split("|"), d = disp(q.id); if (x === ">" || x === "<") Object.assign(q, { k, op: x, v: Math.round(d.stato[k] ?? 25) }); else Object.assign(q, { k, op: "=", v: x === "1" }); return true; } else if (nm === "qv") q.v = +v;
    else { o.se ||= {}; if (nm === "modi") o.se.modi = v ? v.split(",") : []; else o.se[nm] = v; }
    return false;
  },
  sensore: (d) => ({ t: "dispositivo", id: d.id, ...(d.tipo === "citofono" ? { k: "campanello", op: "=", v: true } : d.stato.aperto != null ? { k: "aperto", op: "=", v: true } : d.stato.movimento != null || eTele(d) ? { k: "movimento", op: "=", v: true } : d.stato.temp != null ? { k: "temp", op: ">", v: 27 } : { k: "acceso", op: "=", v: true }) }),
  primoSensore() { const l = visibili(); const d = l.find((x) => x.stato.aperto != null) || l.find(eTele) || l.find((x) => x.stato.temp != null) || l.find((x) => x.stato.acceso != null); return d ? ED.sensore(d) : { t: "orario", ora: "20:00", giorni: [] }; },
};
export function idea(k) {
  const l = visibili(), luci = l.filter((d) => d.tipo === "luce").slice(0, 2).map((d) => ({ t: "dispositivo", id: d.id, k: "acceso", v: true }));
  if (k === "tramonto") return { nome: "Luci al tramonto", quando: { t: "tramonto", scarto: 0, giorni: [] }, se: { modi: ["casa", "notte"] }, azioni: luci.length ? luci : [{ t: "gruppo", tipo: "luci", v: true, stanza: "" }] };
  if (k === "notte") return { nome: "Buonanotte", quando: { t: "orario", ora: "23:30", giorni: [] }, se: { modi: ["casa"] }, azioni: [{ t: "gruppo", tipo: "luci", v: false, stanza: "" }, { t: "modo", v: "notte" }] };
  if (k === "porta") { const d = l.find((x) => x.stato.aperto != null); return { nome: "Porta aperta", quando: d ? ED.sensore(d) : ED.primoSensore(), se: {}, azioni: [{ t: "notifica", testo: "Si è aperta la porta" }] }; }
  const t = l.find((x) => x.stato.temp != null), c = l.find((x) => x.tipo === "clima"); return { nome: "Clima se fa caldo", quando: t ? { t: "dispositivo", id: t.id, k: "temp", op: ">", v: 27 } : { t: "orario", ora: "15:00", giorni: [] }, se: { modi: ["casa"] }, azioni: c ? [{ t: "dispositivo", id: c.id, k: "acceso", v: true }] : [{ t: "notifica", testo: "In casa fa caldo" }] };
}

/* ---- voci di gestione ---- */
const OGNI = [["", "Una volta sola"], ["giorno", "Ogni giorno"], ["settimana", "Ogni settimana"], ["2settimane", "Ogni 2 settimane"], ["mese", "Ogni mese"], ["2mesi", "Ogni 2 mesi"], ["3mesi", "Ogni 3 mesi"], ["6mesi", "Ogni 6 mesi"], ["anno", "Ogni anno"]];
export function apriVoce(v) {
  const T = { faccenda: "faccenda", scadenza: "scadenza", manutenzione: "manutenzione", contatto: "contatto", bacheca: "messaggio", spesa: "cosa da comprare" }, fam = S.stato.famiglia.filter((p) => p.attivo && p.ruolo !== "ospite").map((p) => p.nome), t = v.tipo, rip = ["faccenda", "scadenza", "manutenzione"].includes(t);
  apri(v.id ? "Modifica" : `${t === "contatto" || t === "messaggio" || t === "bacheca" ? "Nuovo" : "Nuova"} ${T[t]}`, `<form data-f="voce"><label class="campo" style="margin-top:4px">${t === "bacheca" ? "Messaggio" : t === "contatto" ? "Nome" : "Cosa"}${t === "bacheca" ? `<textarea name="nome" maxlength="400" required>${e(v.nome || "")}</textarea>` : `<input name="nome" value="${e(v.nome || "")}" maxlength="120" required>`}</label>
  ${t === "contatto" ? `<label class="campo">Telefono<input name="telefono" type="tel" value="${e(v.telefono || "")}"></label><label class="campo">Che lavoro fa<input name="categoria" value="${e(v.categoria || "")}" placeholder="Idraulico"></label>` : ""}${t === "spesa" ? `<label class="campo">Quantità<input name="quantita" value="${e(v.quantita || "")}" placeholder="2 bottiglie"></label>` : ""}
  ${rip ? `<label class="campo">Quando<input name="data" type="date" value="${e(v.data || giorno())}" required></label><label class="campo">Si ripete${sel("ogni", OGNI, v.ogni || "")}</label>` : ""}${t === "scadenza" ? `<label class="campo">Importo in euro<input name="importo" inputmode="decimal" value="${v.importo ? n(v.importo, 2).replace(".", "") : ""}" placeholder="85,50"></label>` : ""}
  ${t === "faccenda" ? `<label class="campo">Chi la fa<small>Se scegli «A turno», ogni volta tocca a una persona diversa.</small>${sel("chi", [["", "Chi può"], ...(fam.length > 1 ? [["*", "A turno"]] : []), ...fam.map((x) => [x, x])], v.turni?.length ? "*" : v.chi || "")}</label>` : ""}${t !== "bacheca" && t !== "spesa" ? `<label class="campo">Note<textarea name="note" maxlength="400">${e(v.note || "")}</textarea></label>` : ""}
  <button class="bot pieno largo" style="margin-top:20px">Salva</button>${v.id ? `<button type="button" class="bot rosso largo" style="margin-top:10px" data-a="elimina-voce" data-id="${e(v.id)}">${ic("trash-2")}Elimina</button>` : ""}</form>`, { tipo: "voce", id: v.id || "", dati: { ...v, fam } });
}
