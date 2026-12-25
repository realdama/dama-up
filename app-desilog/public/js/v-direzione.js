/* DesiLog · DIREZIONE. Chi lavora scrive alla direzione per argomento (paghe, ferie, turni, mezzo…), la chiama,
   le manda un WhatsApp, un SMS o un'email, e trova i suoi documenti: buste paga, CU, contratti. Un documento lo vedono
   solo la persona a cui è destinato e chi gestisce (il server controlla ogni download). Chi gestisce risponde,
   carica i documenti, anche tutte le buste paga del mese insieme, vede chi li ha aperti e scrive i recapiti. */
import { $, $$, e, st, capo, ic, api, aggiornaProfili, lista, doc, datiDi, metti, togli, nomeDi, persone, quando, dataCorta, oggiG, apriFoglio, chiudiFoglio, campo, sel, inp, area, opz, brindisi, vai, campoFoto, fotoDa, imgA, salvaBlob, navigaUrl } from "./base.js";
import { ARGOMENTI, CATEGORIE_DOC } from "./voci.js";
import { ID_DIREZIONE, SEDE_BASE } from "./mappamondo.js";
import { foglioBach } from "./v-registri.js";

/* ---------- letti e non letti (sul telefono) ---------- */
const LK = () => "desilog.letti." + (st.io?.id || "");
const letti = () => { try { return JSON.parse(localStorage.getItem(LK()) || "{}"); } catch { return {}; } };
const segna = (k, t) => { const l = letti(); if ((l[k] || 0) >= t) return; l[k] = t; try { localStorage.setItem(LK(), JSON.stringify(l)); } catch {} };
const dallAltro = (m) => (capo() ? m.autore === m.dati.persona : m.autore !== st.io.id);
const chiave = (m) => (capo() ? m.dati.persona : "io");
/** quanti messaggi e documenti nuovi ci sono per me (per i pallini) */
export function daLeggere() {
  if (!st.io) return 0; const l = letti(); let n = 0;
  for (const m of lista("messaggio")) if (dallAltro(m) && m.agg > (l[chiave(m)] || 0)) n++;
  if (!capo()) for (const d of lista("documento")) if (!l["doc:" + d.id]) n++;
  return n;
}
const nuoviDoc = () => { const l = letti(); return capo() ? 0 : lista("documento").filter((d) => !l["doc:" + d.id]).length; };
const nuoviMsg = (k) => { const l = letti(); return lista("messaggio").filter((m) => dallAltro(m) && (!k || chiave(m) === k) && m.agg > (l[chiave(m)] || 0)).length; };

/* ---------- numeri e collegamenti ---------- */
const cifre = (t) => String(t || "").replace(/[^\d+]/g, "");
function numeroWa(t) { let n = cifre(t).replace(/^\+/, ""); if (n.startsWith("00")) n = n.slice(2); if ((/^3\d{8,9}$/.test(n) || /^0\d{5,10}$/.test(n))) n = "39" + n; return /^\d{8,15}$/.test(n) ? n : ""; }
const meseIt = (m) => (m ? new Date(m + "-15T12:00").toLocaleDateString("it-IT", { month: "long", year: "numeric" }) : "");
const meseScorso = () => { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - 1); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`; };
const peso = (b) => (b > 1048576 ? `${(b / 1048576).toFixed(1).replace(".", ",")} MB` : `${Math.max(1, Math.round(b / 1024))} KB`);
export const contatti = () => datiDi(ID_DIREZIONE) || {};

function tastiContatto(c, grandi = true) {
  const io = st.io?.nome || "", wa = numeroWa(c.whatsapp || c.cellulare), sms = cifre(c.cellulare || c.whatsapp), l = [];
  if (c.telefono) l.push([`tel:${cifre(c.telefono)}`, "chiama", "Chiama l’ufficio", c.telefono, "Ufficio"]);
  if (c.cellulare) l.push([`tel:${cifre(c.cellulare)}`, "chiama", "Chiama il cellulare", c.cellulare, "Cellulare"]);
  if (wa) l.push([`https://wa.me/${wa}?text=${encodeURIComponent(`Ciao, sono ${io} (DesiLog). `)}`, "messaggio", "WhatsApp", "+" + wa, "WhatsApp"]);
  if (sms) l.push([`sms:${sms}`, "telefono", "SMS", c.cellulare || c.whatsapp, "SMS"]);
  if (c.email) l.push([`mailto:${encodeURIComponent(c.email).replace("%40", "@")}?subject=${encodeURIComponent("DesiLog · " + io)}`, "posta", "Email", c.email, "Email"]);
  if (c.emailPaghe) l.push([`mailto:${encodeURIComponent(c.emailPaghe).replace("%40", "@")}?subject=${encodeURIComponent("Busta paga · " + io)}`, "euro", "Ufficio paghe", c.emailPaghe, "Paghe"]);
  if (!l.length) return "";
  return `<div class="contatti${grandi ? "" : " stretti"}">${l.map(([h, i, t, s, breve]) => `<a class="b${h.startsWith("tel:") && !l.some((y) => y[0].startsWith("tel:") && y !== l.find((z) => z[0].startsWith("tel:"))) ? " primo" : h === l[0][0] ? " primo" : ""}" href="${e(h)}"${h.startsWith("http") ? ' target="_blank" rel="noopener"' : ""}${grandi ? "" : ` aria-label="${e(t)}"`}>${ic(i, 20)}<span>${e(grandi ? t : breve)}${grandi ? `<small>${e(s)}</small>` : ""}</span></a>`).join("")}</div>`;
}

/* ---------- la vista ---------- */
let bozza = { testo: "", argomento: "" };
export function vistaDirezione(q) {
  const v = $("#v-direzione"), C = capo(), T = C ? [["messaggi", "Messaggi"], ["documenti", "Documenti"], ["recapiti", "Recapiti"], ["comunicazioni", "Comunicazioni"]] : [["scrivi", "Scrivi"], ["documenti", "I miei documenti"], ["recapiti", "Recapiti"], ["comunicazioni", "Comunicazioni"]];
  let tab = q?.get("tab") || ""; const con = C ? q?.get("con") || "" : ""; if (!T.some((t) => t[0] === tab)) tab = con ? "messaggi" : T[0][0];
  if (C) aggiornaProfili().then((x) => { if (x && $("#v-direzione.su")) vistaDirezione(new URLSearchParams(location.hash.split("?")[1] || "")); });
  const pall = (k) => { const n = k === "documenti" ? nuoviDoc() : k === "messaggi" || k === "scrivi" ? nuoviMsg() : 0; return n ? ` <i class="bollino">${n}</i>` : ""; };
  v.innerHTML = `<h1 id="t-direzione">Dire<em>zione</em></h1><p class="sotto">${C ? "Le domande della squadra, i documenti di ognuno (buste paga, CU, contratti), i recapiti e le comunicazioni." : "Scrivi alla direzione, chiama, manda un WhatsApp o un SMS. Qui trovi anche le tue buste paga e i tuoi documenti."}</p>
  ${!C ? tastiContatto(contatti(), false) : ""}
  <div class="filtri" role="group" aria-label="Sezioni">${T.map(([k, n]) => `<button type="button" data-tab="${k}" aria-pressed="${k === tab}">${n}${pall(k)}</button>`).join("")}</div><div id="dir-corpo"></div>`;
  const corpo = $("#dir-corpo");
  if (tab === "scrivi") conversazione(corpo, st.io.id);
  else if (tab === "messaggi") { if (con) conversazione(corpo, con); else conversazioni(corpo); }
  else if (tab === "documenti") (C ? documentiCapo : documentiMiei)(corpo);
  else if (tab === "recapiti") recapiti(corpo);
  else comunicazioni(corpo);
  v.onclick = (x) => {
    const b = x.target.closest("[data-tab]"); if (b) { vai("#direzione?tab=" + b.dataset.tab); return; }
    const a = x.target.closest("[data-apri-doc]"); if (a) { segna("doc:" + a.dataset.apriDoc, 1); setTimeout(() => vistaDirezione(new URLSearchParams("tab=documenti")), 400); }
  };
}

/* ---------- messaggi ---------- */
function conversazione(box, persona) {
  const C = capo(), l = lista("messaggio").filter((m) => m.dati.persona === persona).sort((a, b) => a.agg - b.agg), ultimo = l[l.length - 1];
  if (l.length) segna(C ? persona : "io", Math.max(...l.map((m) => m.agg)));
  const arg = bozza.argomento || ultimo?.dati.argomento || "altro";
  box.innerHTML = `${C ? `<div class="riga fra" style="margin-bottom:10px"><a class="b piccolo" href="#direzione?tab=messaggi">${ic("sx", 18)} Tutte</a><b>${e(nomeDi(persona))}</b></div>` : ""}
  ${l.length ? `<div class="chat">${l.map((m) => { const mio = m.autore === st.io.id, dir = m.autore !== m.dati.persona; return `<div class="bolla ${mio ? "mia" : ""} ${dir ? "dir" : ""}"><small>${dir ? (mio ? "Tu, per la direzione" : `Direzione · ${e(nomeDi(m.autore))}`) : mio ? "Tu" : e(nomeDi(m.autore))} · ${e(ARGOMENTI[m.dati.argomento] || "")}</small><p>${e(m.dati.testo)}</p>${m.dati.foto?.length ? `<div class="galleria">${m.dati.foto.map((f) => imgA(f)).join("")}</div>` : ""}<time>${e(quando(m.agg))}${m.via === false && !m.seq ? " · da inviare" : ""}</time>${mio && Date.now() - m.agg < 15 * 6e4 ? `<button type="button" class="b fantasma piccolo" data-togli-msg="${e(m.id)}">Annulla</button>` : ""}</div>`; }).join("")}</div>`
    : `<div class="vuoto">${ic("messaggio", 34)}${C ? "Nessun messaggio con questa persona." : "Scrivi qui alla direzione: risponde chi gestisce e ti arriva una notifica."}</div>`}
  <form id="f-msg" class="carta">
    ${campo(C ? `Rispondi a ${e(nomeDi(persona))}` : "Argomento", sel("argomento", opz(ARGOMENTI), arg))}
    ${campo("Messaggio", area("testo", bozza.persona === persona ? bozza.testo : "", 'maxlength="2000" required rows="4" placeholder="Scrivi qui…"'))}
    ${campoFoto([], 3, "Foto (facoltative)")}
    <button class="b primo grande largo" type="submit">${ic("dx", 20)} Invia</button>
    ${!C && contatti().email ? `<p class="piccolo" style="margin:10px 0 0">Preferisci l’email? <a href="mailto:${e(contatti().email)}">${e(contatti().email)}</a></p>` : ""}
  </form>`;
  const f = $("#f-msg");
  f.testo.oninput = () => { bozza = { persona, testo: f.testo.value, argomento: f.argomento.value }; };
  f.argomento.onchange = () => { bozza = { persona, testo: f.testo.value, argomento: f.argomento.value }; };
  f.onsubmit = (x) => {
    x.preventDefault(); const t = f.testo.value.trim(); if (!t) return;
    metti("messaggio", { persona, argomento: f.argomento.value, testo: t, foto: fotoDa(f) }); bozza = { testo: "", argomento: "" };
    brindisi(st.inRete ? (C ? "Risposta inviata" : "Inviato: la direzione riceve una notifica") : "Partirà appena torna la rete");
    vistaDirezione(new URLSearchParams(C ? "tab=messaggi&con=" + persona : "tab=scrivi"));
  };
  box.onclick = (x) => { const t = x.target.closest("[data-togli-msg]"); if (t && confirm("Annullare questo messaggio?")) { togli(t.dataset.togliMsg); vistaDirezione(new URLSearchParams(C ? "tab=messaggi&con=" + persona : "tab=scrivi")); } };
  box.querySelector(".chat .bolla:last-child")?.scrollIntoView({ block: "nearest" });
}
function conversazioni(box) {
  const per = new Map(); for (const m of lista("messaggio")) { const k = m.dati.persona; const x = per.get(k) || { ultimo: m, n: 0 }; if (m.agg > x.ultimo.agg) x.ultimo = m; per.set(k, x); }
  const l = [...per.entries()].sort((a, b) => b[1].ultimo.agg - a[1].ultimo.agg), altri = persone().filter((p) => p.id !== st.io.id && !per.has(p.id));
  box.innerHTML = `${l.length ? `<div class="elenco">${l.map(([k, x]) => { const n = nuoviMsg(k), m = x.ultimo; return `<a class="voce" href="#direzione?tab=messaggi&con=${e(k)}" style="--c:${n ? "var(--main)" : "#8fd3ff"}"><span class="ic">${ic("persona")}</span><span class="tx"><b>${e(nomeDi(k))}</b><small class="uno">${m.autore === k ? "" : "Tu: "}${e(m.dati.testo)}</small><small>${e(ARGOMENTI[m.dati.argomento] || "")} · ${e(quando(m.agg))}</small></span>${n ? `<span class="dx"><i class="bollino">${n}</i></span>` : ""}</a>`; }).join("")}</div>` : `<div class="vuoto">${ic("messaggio", 34)}Ancora nessun messaggio dalla squadra.</div>`}
  ${altri.length ? `<div class="carta"><h3>Scrivi a qualcuno</h3><div class="riga" style="flex-wrap:wrap">${altri.map((p) => `<a class="b piccolo" href="#direzione?tab=messaggi&con=${e(p.id)}">${e(p.nome)}</a>`).join("")}</div></div>` : ""}`;
}

/* ---------- documenti ---------- */
const ordina = (l) => l.sort((a, b) => (b.dati.mese || "").localeCompare(a.dati.mese || "") || b.agg - a.agg);
const rigaDoc = (d, extra = "") => `<a class="voce" href="/allegati/${e(d.dati.allegato)}" target="_blank" rel="noopener" data-apri-doc="${e(d.id)}" style="--c:${d.dati.categoria === "busta" ? "var(--main)" : "#8fd3ff"}"><span class="ic">${ic(d.dati.categoria === "busta" ? "euro" : "documento")}</span><span class="tx"><b>${e(d.dati.titolo)}</b><small>${e(CATEGORIE_DOC[d.dati.categoria] || "")}${d.dati.mese ? " · " + e(meseIt(d.dati.mese)) : ""}${d.dati.byte ? " · " + peso(d.dati.byte) : ""}${d.dati.tipoFile === "application/pdf" ? " · PDF" : ""}</small>${d.dati.nota ? `<small>${e(d.dati.nota)}</small>` : ""}${extra}</span><span class="dx">${ic("dx", 20)}</span></a>`;
function documentiMiei(box) {
  const l = ordina(lista("documento")), nuovi = letti();
  box.innerHTML = l.length ? `<div class="elenco">${l.map((d) => rigaDoc(d, nuovi["doc:" + d.id] ? "" : `<small><span class="etichetta lime">Nuovo</span></small>`)).join("")}</div><p class="piccolo">I documenti li vedi solo tu e chi gestisce. Si aprono con la rete; scaricali se ti servono senza.</p>`
    : `<div class="vuoto">${ic("documento", 34)}Nessun documento per ora. Quando la direzione carica una busta paga o un documento per te, ti arriva una notifica.</div>`;
}
async function documentiCapo(box) {
  const l = ordina(lista("documento")), chi = persone().filter((p) => p.ruolo !== "capo" || p.id !== st.io.id);
  box.innerHTML = `<div class="riga" style="flex-wrap:wrap;margin-bottom:12px"><button class="b primo" type="button" data-buste>${ic("euro", 20)} Buste paga del mese</button><button class="b" type="button" data-nuovo-doc>${ic("piu", 20)} Un documento</button></div>
  ${l.length ? `<div class="elenco" id="doc-l">${l.map((d) => `<div class="doc-riga">${rigaDoc(d, `<small>Per <b>${e(d.dati.persona ? nomeDi(d.dati.persona) : "tutta la squadra")}</b> · <span data-visto="${e(d.id)}">…</span></small>`)}<button type="button" class="b fantasma" data-togli-doc="${e(d.id)}" aria-label="Elimina il documento">${ic("cestino", 20)}</button></div>`).join("")}</div>` : `<div class="vuoto">${ic("documento", 34)}Nessun documento caricato. Le buste paga in PDF vanno ognuna alla sua persona: l’app riconosce il nome nel nome del file.</div>`}
  <p class="piccolo">Ogni documento lo vede solo la persona scelta (e chi gestisce): il server controlla ogni download. ${chi.length} ${chi.length === 1 ? "profilo" : "profili"} nella squadra.</p>`;
  box.onclick = (x) => {
    if (x.target.closest("[data-buste]")) foglioBuste(); if (x.target.closest("[data-nuovo-doc]")) foglioDoc();
    const t = x.target.closest("[data-togli-doc]"); if (t && confirm("Eliminare il documento? La persona non lo vedrà più.")) { togli(t.dataset.togliDoc); vistaDirezione(new URLSearchParams("tab=documenti")); }
  };
  if (!l.length) return;
  try {
    const { visti } = await api("GET", "/api/documenti/visti"), m = new Map(); for (const v of visti) { if (!m.has(v.doc)) m.set(v.doc, []); m.get(v.doc).push(v); }
    for (const s of $$("[data-visto]", box)) { const v = m.get(s.dataset.visto) || [], d = doc(s.dataset.visto); s.textContent = !v.length ? "non ancora aperto" : d?.dati.persona ? `aperto ${quando(v[v.length - 1].quando)}` : `aperto da ${v.length}`; s.style.color = v.length ? "var(--ok)" : "var(--forse)"; }
  } catch { for (const s of $$("[data-visto]", box)) s.textContent = "senza rete"; }
}
async function preparaFile(f) {
  const pdf = f.type === "application/pdf" || /\.pdf$/i.test(f.name);
  if (pdf) {
    if (f.size > 5e6) throw new Error(`${f.name}: troppo grande (al massimo 5 MB)`);
    const t = new Uint8Array(await f.slice(0, 5).arrayBuffer()); if (String.fromCharCode(...t) !== "%PDF-") throw new Error(`${f.name}: non è un PDF`);
    return { id: await salvaBlob(f.slice(0, f.size, "application/pdf"), "application/pdf"), tipo: "application/pdf", byte: f.size, nome: f.name };
  }
  if (!f.type.startsWith("image/")) throw new Error(`${f.name}: si caricano PDF o foto`);
  const u = URL.createObjectURL(f), img = new Image(); img.src = u; await img.decode();
  for (const [lato, q] of [[2200, 0.82], [1700, 0.72], [1300, 0.62]]) {
    const k = Math.min(1, lato / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement("canvas"); c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
    c.getContext("2d").drawImage(img, 0, 0, c.width, c.height); const b = await new Promise((ok) => c.toBlob(ok, "image/jpeg", q));
    if (b && b.size <= 880_000) { URL.revokeObjectURL(u); return { id: await salvaBlob(b, "image/jpeg"), tipo: "image/jpeg", byte: b.size, nome: f.name.replace(/\.[^.]+$/, "") + ".jpg" }; }
  }
  URL.revokeObjectURL(u); throw new Error(`${f.name}: la foto è troppo pesante`);
}
const opzPersone = (vuoto) => [["", vuoto], ...persone().filter((p) => p.id !== st.io.id).map((p) => [p.id, p.nome])];
const titoloDi = (cat, m) => `${CATEGORIE_DOC[cat] || "Documento"}${m ? " di " + meseIt(m) : ""}`;
function foglioDoc() {
  apriFoglio("Nuovo documento", `<form id="f-doc">
    ${campo("Per chi", sel("persona", opzPersone("Tutta la squadra"), ""))}
    <div class="due-c">${campo("Tipo", sel("categoria", opz(CATEGORIE_DOC), "busta"))}${campo("Mese", inp("mese", meseScorso(), 'type="month"'), "Se serve")}</div>
    ${campo("Titolo", inp("titolo", titoloDi("busta", meseScorso()), 'maxlength="80" required'))}
    <label class="campo">File<small>PDF fino a 5 MB, oppure una foto</small><input class="in" type="file" name="file" accept="application/pdf,image/*" required></label>
    ${campo("Nota", area("nota", "", 'maxlength="400" placeholder="Es. con il conguaglio delle ferie"'))}
    <p class="piccolo">Lo vede solo la persona scelta e chi gestisce. Riceve una notifica.</p>
    <button class="b primo grande largo" type="submit">${ic("dx", 20)} Carica e invia</button></form>`);
  const f = $("#f-doc"); let auto = true;
  const tit = () => { if (auto) f.titolo.value = titoloDi(f.categoria.value, f.mese.value); };
  f.categoria.onchange = tit; f.mese.onchange = tit; f.titolo.oninput = () => { auto = false; };
  f.onsubmit = async (x) => {
    x.preventDefault(); const file = f.file.files?.[0]; if (!file) return; const b = f.querySelector("[type=submit]"); b.disabled = true;
    try {
      const p = await preparaFile(file);
      metti("documento", { persona: f.persona.value, categoria: f.categoria.value, mese: f.mese.value, titolo: f.titolo.value.trim() || titoloDi(f.categoria.value, f.mese.value), allegato: p.id, nomeFile: p.nome, tipoFile: p.tipo, byte: p.byte, nota: f.nota.value.trim() });
      chiudiFoglio(); brindisi("Documento inviato"); vistaDirezione(new URLSearchParams("tab=documenti"));
    } catch (er) { brindisi(er.message, "male"); b.disabled = false; }
  };
}
/* tante buste paga insieme: la persona si riconosce dal nome del file (es. «Rossi Mario 11-2026.pdf») */
const piano = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
export function indovinaPersona(nomeFile, profili) {
  const f = ` ${piano(nomeFile)} `; let best = null, pari = false;
  for (const p of profili) {
    const pezzi = piano(p.nome).split(" ").filter((x) => x.length >= 3); if (!pezzi.length) continue;
    const presi = pezzi.filter((x) => f.includes(` ${x} `)).length; if (!presi) continue;
    const punti = presi * 10 + (presi === pezzi.length ? 5 : 0);
    if (!best || punti > best.punti) { best = { id: p.id, punti }; pari = false; } else if (punti === best.punti) pari = true;
  }
  return best && !pari ? best.id : "";
}
async function foglioBuste() {
  await aggiornaProfili(); // i nomi di chi è entrato da poco servono per riconoscere le buste
  apriFoglio("Buste paga del mese", `<form id="f-buste">
    <div class="due-c">${campo("Tipo", sel("categoria", opz(CATEGORIE_DOC), "busta"))}${campo("Mese", inp("mese", meseScorso(), 'type="month" required'))}</div>
    <label class="campo">I file PDF<small>Scegline tanti insieme: l’app trova la persona dal nome del file. Controlla prima di inviare.</small><input class="in" type="file" name="file" accept="application/pdf" multiple required></label>
    <div id="buste-l"></div>
    <button class="b primo grande largo" type="submit" disabled>${ic("dx", 20)} Invia</button></form>`);
  const f = $("#f-buste"), btn = f.querySelector("[type=submit]"), prof = persone().filter((p) => p.id !== st.io.id);
  const conta = () => { const n = $$("#buste-l select", f).filter((s) => s.value).length; btn.disabled = !n; btn.innerHTML = `${ic("dx", 20)} ${n ? `Invia ${n} ${n === 1 ? "documento" : "documenti"}` : "Invia"}`; };
  f.file.onchange = () => {
    const l = [...(f.file.files || [])].slice(0, 120);
    $("#buste-l").innerHTML = l.length ? `<table class="tab-dati"><tbody>${l.map((x, i) => `<tr><td><b>${e(x.name)}</b><br><small class="piccolo">${peso(x.size)}${x.size > 5e6 ? " · troppo grande" : ""}</small></td><td style="width:46%">${sel("p" + i, opzPersone("Non inviare"), x.size > 5e6 ? "" : indovinaPersona(x.name, prof))}</td></tr>`).join("")}</tbody></table>` : "";
    $$("#buste-l select", f).forEach((s) => { s.onchange = conta; }); conta();
  };
  f.onsubmit = async (x) => {
    x.preventDefault(); btn.disabled = true; const l = [...(f.file.files || [])]; let ok = 0; const male = [];
    for (let i = 0; i < l.length; i++) {
      const p = f["p" + i]?.value; if (!p) continue;
      try { const r = await preparaFile(l[i]); metti("documento", { persona: p, categoria: f.categoria.value, mese: f.mese.value, titolo: titoloDi(f.categoria.value, f.mese.value), allegato: r.id, nomeFile: r.nome, tipoFile: r.tipo, byte: r.byte, nota: "" }); ok++; }
      catch (er) { male.push(er.message); }
    }
    chiudiFoglio(); brindisi(male.length ? `${ok} inviati, ${male.length} con problemi: ${male[0]}` : `${ok} ${ok === 1 ? "documento inviato" : "documenti inviati"}`, male.length ? "male" : ""); vistaDirezione(new URLSearchParams("tab=documenti"));
  };
}

/* ---------- recapiti ---------- */
function recapiti(box) {
  const c = contatti(), vuoto = !Object.entries(c).some(([k, x]) => k !== "sede" && x);
  box.innerHTML = `<div class="carta lime"><div class="riga fra"><h3 style="margin:0">${e(c.nome || "Direzione")}</h3>${capo() ? `<button class="b piccolo" type="button" data-modifica-dir>${ic("matita", 18)} Modifica</button>` : ""}</div>
    ${vuoto ? `<p class="piccolo">${capo() ? "Scrivi telefono, cellulare, WhatsApp ed email: la squadra li trova qui e in cima alla pagina." : "La direzione non ha ancora scritto i recapiti: intanto puoi mandare un messaggio da «Scrivi»."}</p>` : ""}
    ${tastiContatto(c)}
    ${c.orari ? `<p class="piccolo">${ic("orologio", 16)} ${e(c.orari)}</p>` : ""}${c.indirizzo ? `<p class="piccolo">${ic("pin", 16)} ${e(c.indirizzo)} · <a href="${e(navigaUrl({ indirizzo: c.indirizzo, pos: c.sede }))}" target="_blank" rel="noopener">Naviga</a></p>` : ""}${c.nota ? `<p class="nota">${e(c.nota)}</p>` : ""}</div>
  <a class="menu-voce" href="#mappamondo"><span class="ic">${ic("mappa")}</span><span>Sede sul mappamondo<small>${e((c.sede || SEDE_BASE).nome)} · piattaforme e clienti</small></span><span class="freccia">${ic("dx", 20)}</span></a>`;
  box.onclick = (x) => { if (x.target.closest("[data-modifica-dir]")) foglioRecapiti(); };
}
export function foglioRecapiti() {
  if (!capo()) return; const d = contatti(); let sede = d.sede || null;
  const scritta = () => (sede ? `${sede.nome} (${String(sede.lat).replace(".", ",")}, ${String(sede.lon).replace(".", ",")})` : `${SEDE_BASE.nome}, finché non cerchi l’indirizzo`);
  apriFoglio("Recapiti della direzione", `<form id="f-dir">
    ${campo("Nome", inp("nome", d.nome || "Direzione", 'maxlength="60"'))}
    <div class="due-c">${campo("Telefono ufficio", inp("telefono", d.telefono, 'type="tel" maxlength="30"'))}${campo("Cellulare", inp("cellulare", d.cellulare, 'type="tel" maxlength="30"'))}</div>
    <div class="due-c">${campo("WhatsApp", inp("whatsapp", d.whatsapp, 'type="tel" maxlength="30"'), "Se diverso dal cellulare")}${campo("Orari", inp("orari", d.orari, 'maxlength="120" placeholder="Es. lun-ven 8-17"'))}</div>
    <div class="due-c">${campo("Email", inp("email", d.email, 'type="email" maxlength="80"'))}${campo("Email paghe", inp("emailPaghe", d.emailPaghe, 'type="email" maxlength="80"'), "Ufficio paghe o consulente")}</div>
    ${campo("Indirizzo della sede", inp("indirizzo", d.indirizzo, 'maxlength="160" placeholder="Via, numero, città"'))}
    <div class="campo">Sede sul mappamondo<small id="sede-t">${e(scritta())}</small><div class="riga" style="margin-top:6px;flex-wrap:wrap"><button class="b piccolo" type="button" data-cerca-sede>${ic("cerca", 18)} Cerca l’indirizzo</button><button class="b piccolo" type="button" data-sede-base>${ic("pin", 18)} Santa Palomba</button></div></div>
    ${campo("Nota per la squadra", area("nota", d.nota, 'maxlength="400" placeholder="Es. per le urgenze fuori orario chiama il cellulare"'))}
    <button class="b primo grande largo" type="submit">Salva</button></form>`);
  const f = $("#f-dir");
  f.addEventListener("click", async (x) => {
    if (x.target.closest("[data-sede-base]")) { sede = { ...SEDE_BASE }; $("#sede-t").textContent = scritta(); }
    if (x.target.closest("[data-cerca-sede]")) {
      const q = f.indirizzo.value.trim(); if (q.length < 3) { brindisi("Scrivi prima l’indirizzo", "male"); return; }
      try { const r = (await api("GET", "/api/dati/luogo?q=" + encodeURIComponent(q))).risultati[0]; if (!r) { brindisi("Indirizzo non trovato", "male"); return; } sede = { nome: r.nome || q, lat: r.lat, lon: r.lon }; $("#sede-t").textContent = scritta(); brindisi("Trovato: " + (r.completo || r.nome)); }
      catch (er) { brindisi(er.message, "male"); }
    }
  });
  f.onsubmit = (x) => { x.preventDefault(); const v = Object.fromEntries(new FormData(f)); metti("direzione", { ...v, sede }, ID_DIREZIONE); chiudiFoglio(); brindisi("Recapiti salvati"); vistaDirezione(new URLSearchParams("tab=recapiti")); };
}

/* ---------- comunicazioni (la bacheca) ---------- */
function comunicazioni(box) {
  const oggi = oggiG(), l = lista("bacheca").filter((b) => !b.dati.scade || b.dati.scade >= oggi).sort((a, b) => b.dati.importante - a.dati.importante || b.agg - a.agg).slice(0, 8);
  box.innerHTML = `${capo() ? `<button class="b primo largo" type="button" data-nuova-com style="margin-bottom:12px">${ic("megafono", 22)} Nuova comunicazione</button>` : ""}
  ${l.length ? l.map((b) => `<div class="carta ${b.dati.importante ? "lime" : ""}">${b.dati.importante ? `<span class="etichetta lime">Importante</span>` : ""}<h3 style="margin-top:${b.dati.importante ? "8px" : "0"}">${e(b.dati.titolo)}</h3>${b.dati.testo ? `<p style="white-space:pre-line">${e(b.dati.testo)}</p>` : ""}<p class="piccolo">${e(nomeDi(b.autore))} · ${e(quando(b.agg))}${b.dati.scade ? ` · fino a ${e(dataCorta(b.dati.scade))}` : ""}</p></div>`).join("") : `<div class="vuoto">${ic("megafono", 34)}Nessuna comunicazione.</div>`}
  <a class="b largo" href="#bacheca">Tutta la bacheca</a>`;
  box.onclick = (x) => { if (x.target.closest("[data-nuova-com]")) foglioBach(null); };
}
