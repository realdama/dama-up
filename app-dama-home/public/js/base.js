// Dama Home · base: stato, rete, sincronizzazione ogni 10 secondi, avvisi
import { ic } from "./icone.js?v=__BUILD__";
export { ic };
export const BUILD = "__BUILD__";
export const $ = (s, r = document) => r.querySelector(s);
export const e = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
export const n = (x, d = 1) => (x == null || Number.isNaN(+x) ? "" : (Math.round(+x * 10 ** d) / 10 ** d).toLocaleString("it-IT"));
export const mem = { leggi(k, d) { try { return JSON.parse(localStorage.getItem("dh_" + k)) ?? d; } catch { return d; } }, scrivi(k, v) { try { localStorage.setItem("dh_" + k, JSON.stringify(v)); } catch {} } };
export const S = { stato: mem.leggi("stato", null), io: null, rete: true, ultimo: 0, chat: [], attese: new Set() };
export const giorno = (t = Date.now()) => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Rome" }).format(t);
export const ora = (t) => new Intl.DateTimeFormat("it-IT", { timeZone: "Europe/Rome", hour: "2-digit", minute: "2-digit" }).format(t);
export const dataB = (d, corta) => { if (!d) return ""; const o = giorno(); if (d === o) return "oggi"; if (d === giorno(Date.now() + 864e5)) return "domani"; if (d === giorno(Date.now() - 864e5)) return "ieri"; const x = new Date(d + "T12:00:00Z"); return x.toLocaleDateString("it-IT", { day: "numeric", month: corta ? "short" : "long", ...(d.slice(0, 4) !== o.slice(0, 4) ? { year: "numeric" } : {}) }); };
export const fa = (t) => { const s = Math.round((Date.now() - t) / 1000); return !t ? "mai" : s < 60 ? "adesso" : s < 3600 ? `${Math.floor(s / 60)} min fa` : s < 86400 ? `${Math.floor(s / 3600)} ${s < 7200 ? "ora" : "ore"} fa` : dataB(giorno(t)); };

export class ErroreRete extends Error {}
export async function api(via, corpo, opz = {}) {
  let r;
  try { r = await fetch("/api/" + via, { method: corpo ? "POST" : "GET", credentials: "same-origin", headers: corpo ? { "Content-Type": "application/json", "X-Dama": "1" } : {}, body: corpo ? JSON.stringify(corpo) : undefined, signal: AbortSignal.timeout(opz.tempo || 30000) }); }
  catch { throw new ErroreRete("Manca la rete. Controlla internet e riprova."); }
  const j = await r.json().catch(() => ({}));
  if (r.ok) return j;
  const x = new Error(j.errore || "C'è stato un errore. Riprova."); x.codice = r.status; x.conferma = j.conferma;
  if (r.status === 401 && S.io && !/entra|iscriviti|insieme\/nuovo/.test(via)) { S.io = null; for (const k of Object.keys(localStorage)) if (/^dh_(stato|chat|posta_)/.test(k)) localStorage.removeItem(k); dispatchEvent(new Event("fuori")); }
  throw x;
}
let tAvviso;
export function avviso(t, tipo = "", ms = 2000) { const d = document.createElement("div"); d.className = tipo; d.innerHTML = `${ic(tipo === "no" ? "triangle-alert" : tipo === "suona" ? "bell-ring" : "check")}<span>${e(t)}</span>`; d.onclick = () => d.remove(); const b = $("#avvisi"); for (const x of [...b.children]) if (!x.className || b.children.length > 2) x.remove(); b.append(d); setTimeout(() => d.remove(), tipo === "no" ? 5200 : ms); return d; }
/** Il tondo di una persona: la sua foto, oppure l'iniziale sul suo colore. */
export const ava = (p, cl = "", extra = "") => `<span class="ava ${cl}" ${extra} style="background-color:${e(p?.colore || "#FFD23F")}">${p?.foto ? `<img src="/api/media/${e(p.foto)}" alt="" loading="lazy">` : e((p?.nome || "?")[0].toUpperCase())}</span>`;
export const persona = (id) => S.stato?.famiglia?.find((x) => x.id === id);
/** Foto rimpicciolita sul telefono, poi mandata al server. */
export async function prepara(file, lato = 1600, q = 0.84) {
  const u = URL.createObjectURL(file); try { const i = new Image(); i.src = u; await i.decode(); const k = Math.min(1, lato / Math.max(i.naturalWidth, i.naturalHeight)), c = document.createElement("canvas"); c.width = Math.round(i.naturalWidth * k); c.height = Math.round(i.naturalHeight * k); c.getContext("2d").drawImage(i, 0, 0, c.width, c.height); return await new Promise((ok) => c.toBlob(ok, "image/jpeg", q)); } catch { throw new Error("Non riesco ad aprire questa foto: provane un'altra."); } finally { URL.revokeObjectURL(u); }
}
export async function grezzo(via, corpo, tempo = 60000) {
  let r; try { r = await fetch("/api/" + via, { method: "POST", credentials: "same-origin", headers: { "X-Dama": "1", "Content-Type": corpo.type || "application/octet-stream" }, body: corpo, signal: AbortSignal.timeout(tempo) }); } catch { throw new ErroreRete("Per questo serve internet: riprova appena torna."); }
  const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.errore || "Non è andato: riprova."); return j;
}

/* ---- senza rete: quello che scrivi resta sul telefono e parte appena torna internet ---- */
export const CODA = new Set(["voce", "memoria", "messaggio", "spesa-pulisci", "animale", "animale-riga"]);
export const coda = () => mem.leggi("coda", []).filter((q) => q.uid === S.io?.id);
const togli = (q) => mem.scrivi("coda", mem.leggi("coda", []).filter((x) => x.k !== q.k));
function applica({ via, corpo: b, tmp }) {
  const s = S.stato; if (!s) return; const d = b.dati ? { ...b.dati } : {}; if ("importo" in d) d.importo = Number(String(d.importo).replace(",", ".")) || undefined;
  if (via === "voce") { const v = s.voci.find((x) => x.id === (b.id || tmp)); if (!b.id) { if (!v) s.voci.push({ da: s.io.nome, fatto: false, mia: true, privata: !!b.privata, ...d, id: tmp, tipo: b.tipo, attesa: true }); } else if (v) { if (b.elimina) s.voci = s.voci.filter((x) => x !== v); else { Object.assign(v, d); if ("fatto" in b) v.fatto = !!b.fatto; if ("privata" in b) v.privata = !!b.privata; } } }
  if (via === "memoria") { const v = s.memoria.find((x) => x.id === (b.id || tmp)); if (!b.id) { if (!v) s.memoria.unshift({ id: tmp, testo: b.testo, da: s.io.nome, ts: Date.now(), fissata: 0 }); } else if (v) { if (b.elimina) s.memoria = s.memoria.filter((x) => x !== v); else { if (b.testo) v.testo = b.testo; if ("fissata" in b) v.fissata = b.fissata ? 1 : 0; } } }
  if (via === "spesa-pulisci") s.voci = s.voci.filter((x) => !(x.tipo === "spesa" && x.fatto));
  if (via === "animale" || via === "animale-riga") applicaAnimali(s, via, b, tmp);
}
/* gli animali scritti senza rete: la scheda, le spunte e tutto il resto si vedono subito */
const CASSETTI = { giro: "giro", cura: "cure", peso: "pesi", spesa: "spese", diario: "diario", documento: "documenti" };
function applicaAnimali(s, via, b, tmp) {
  s.animali ||= []; const d = { ...b.dati }; for (const k of ["kg", "importo"]) if (k in d) d[k] = Number(String(d[k]).replace(",", ".")) || 0;
  if (via === "animale") {
    const a = s.animali.find((x) => x.id === (b.id || tmp)); if (!b.id) { if (!a) s.animali.push({ specie: "altro", ...d, id: tmp, foto: "", giro: [], cure: [], pesi: [], spese: [], diario: [], documenti: [], mesi: [], generi: [], attesa: true }); return; }
    if (a) { if (b.elimina) s.animali = s.animali.filter((x) => x !== a); else { Object.assign(a, d); if ("ospiti" in b) a.ospiti = !!b.ospiti; if ("foto" in b) a.foto = b.foto; } } return;
  }
  if (!b.id) { const l = s.animali.find((x) => x.id === b.animale)?.[CASSETTI[b.tipo]]; if (l && !l.some((x) => x.id === tmp)) l[/^(giro|cura)$/.test(b.tipo) ? "push" : "unshift"]({ ...d, id: tmp, giorno: b.giorno || "", uid: s.io.id, attesa: true }); return; }
  for (const a of s.animali) for (const k of Object.values(CASSETTI)) {
    const r = a[k]?.find((x) => x.id === b.id); if (!r) continue;
    if (b.elimina) a[k] = a[k].filter((x) => x !== r); else if (b.annulla) { delete r.fatto; r.giorno = r.storia?.[0]?.era || r.giorno; r.storia = (r.storia || []).slice(1); }
    else if ("fatto" in b) { if (!b.fatto) delete r.fatto; else r.fatto = k === "giro" ? { g: giorno(b.ts), uid: s.io.id, ts: b.ts } : b.giorno || giorno(b.ts); } // la data dopo la calcola il server
    else { Object.assign(r, d); if ("giorno" in b) r.giorno = b.giorno; }
  }
}
/* una voce scritta senza rete ha un nome provvisorio: quando il server le dà quello vero si usa quello, anche nelle voci che la nominano */
const vero = (c) => { const m = mem.leggi("codaId", {}), o = { ...c }; for (const k of ["id", "animale"]) if (m[o[k]]) o[k] = m[o[k]]; return o; }, provvisorio = (c) => ["id", "animale"].some((k) => String(c[k] || "").startsWith("tmp"));
/** Scrive sul server; se manca la rete mette in coda e aggiorna subito la schermata. */
export async function scrivi(via, corpo) {
  if (S.rete && coda().length) await scarica();
  corpo = vero(corpo);
  if (!coda().length && !provvisorio(corpo)) { try { return await api(via, corpo, { tempo: 15000 }); } catch (x) { if (!(x instanceof ErroreRete)) throw x; S.rete = false; } }
  const q = { k: Date.now() + Math.random(), uid: S.io.id, via, corpo, tmp: corpo.id ? "" : "tmp" + Math.random().toString(36).slice(2, 10), ts: Date.now() };
  mem.scrivi("coda", [...mem.leggi("coda", []), q]); applica(q); mem.scrivi("stato", S.stato); dispatchEvent(new Event("stato")); dispatchEvent(new Event("polso")); return { ok: true, coda: true };
}
let scarico = false;
export async function scarica() {
  if (scarico) return; scarico = true; let fatte = 0;
  try { for (let q; (q = coda()[0]); ) {
    const nomi = mem.leggi("codaId", {}), corpo = vero(q.corpo); if (provvisorio(corpo)) { togli(q); continue; }
    try { const r = await api(q.via, corpo, { tempo: 15000 }), id = r.id?.id || r.id; if (q.tmp && id) mem.scrivi("codaId", Object.fromEntries([...Object.entries(nomi), [q.tmp, id]].slice(-80))); togli(q); fatte++; }
    catch (x) { if (x instanceof ErroreRete) { S.rete = false; break; } if (x.codice === 401 || x.codice >= 500 || x.codice === 429) break; togli(q); avviso("Una cosa scritta senza rete non è stata accettata: " + x.message, "no"); }
  } } finally { scarico = false; } return fatte;
}
export const vibra = (m = 8) => { try { navigator.vibrate?.(m); } catch {} };

/* ---- sincronizzazione: ogni 10 secondi, più il canale dal vivo quando c'è ---- */
export const PASSO = 10_000;
/* le case visitate da questo telefono, per passare da una famiglia all'altra */
function casaVista(j) { const l = mem.leggi("case", []).filter((x) => x.id !== (j.fam || "casa")); mem.scrivi("case", [...l, { id: j.fam || "casa", nome: j.casa.nome }].slice(-12)); }
let timer, canale, inCorso = false, dicci = false;
export async function sincronizza(forza) {
  if (inCorso) { dicci = true; return; }
  inCorso = true; clearTimeout(timer);
  try {
    if (coda().length && (await scarica())) forza = true;
    const v = !forza && S.stato?.build === BUILD ? S.stato.v : 0, j = await api(`stato?v=${v}&b=${BUILD}`, null, { tempo: 12000 });
    S.rete = true; S.ultimo = Date.now();
    if (!j.uguale) { S.stato = j; S.io = j.io; coda().forEach(applica); mem.scrivi("stato", S.stato); casaVista(j); dispatchEvent(new Event("stato")); if (j.build !== BUILD) dispatchEvent(new Event("nuova")); }
  } catch (x) { if (x.codice !== 401) S.rete = false; }
  inCorso = false; dispatchEvent(new Event("polso"));
  if (dicci) { dicci = false; return sincronizza(); }
  if (S.io && document.visibilityState === "visible") timer = setTimeout(sincronizza, PASSO);
}
export function apriCanale() {
  if (canale || !S.io || !window.EventSource) return;
  canale = new EventSource("/api/flusso");
  canale.onmessage = (m) => { try { const d = JSON.parse(m.data); if (d.v && d.v !== S.stato?.v) sincronizza(); if (d.gruppo) window.Gruppo?.aggiorna(); if (d.messaggio) dispatchEvent(new CustomEvent("messaggio", { detail: d.messaggio })); if (d.campanello) dispatchEvent(new CustomEvent("campanello", { detail: d })); if (d.allarme) dispatchEvent(new CustomEvent("allarme", { detail: d })); } catch {} };
  canale.onerror = () => { if (canale?.readyState === 2) { canale = null; setTimeout(apriCanale, 15000); } };
}
export function chiudiCanale() { canale?.close(); canale = null; clearTimeout(timer); }
document.addEventListener("visibilitychange", () => { if (!S.io) return; if (document.visibilityState === "visible") { sincronizza(); apriCanale(); } else chiudiCanale(); });
addEventListener("online", () => S.io && sincronizza()); addEventListener("offline", () => { S.rete = false; dispatchEvent(new Event("polso")); });

/* ---- dispositivi ---- */
export const disp = (id) => S.stato?.dispositivi.find((d) => d.id === id);
export const visibili = () => (S.stato?.dispositivi || []).filter((d) => !d.nascosto);
export const eTele = (d) => /telecamera|citofono/.test(d.tipo);
export const NOMI_TIPO = { luce: "Luci", presa: "Prese", interruttore: "Interruttori", clima: "Clima", termostato: "Termostati", riscaldamento: "Riscaldamento", tapparella: "Tapparelle", cancello: "Cancelli", telecamera: "Telecamere", citofono: "Citofono", tv: "TV", altoparlante: "Altoparlanti", elettrodomestico: "Elettrodomestici", cucina: "Cucina", ventilatore: "Ventilatori", umidificatore: "Umidificatori", deumidificatore: "Deumidificatori", purificatore: "Aria pulita", robot: "Robot", serratura: "Serrature", sensore: "Sensori", sirena: "Sirene", audio: "Audio", irrigazione: "Irrigazione", animali: "Animali", contatore: "Contatori", altro: "Altro" };
export function frase(d) {
  const s = d.stato, p = [];
  if (!d.online) return "Scollegato";
  if (eTele(d)) return s.privacy ? "In privacy" : s.dorme ? "In attesa" : s.batteria != null ? `Batteria ${s.batteria}%` : "Attiva";
  if (s.fumo) return "Fumo rilevato"; if (s.gas) return "Gas rilevato"; if (s.acqua) return "Perdita d'acqua";
  if (d.tipo === "tapparella") return s.posizione == null ? "Pronta" : s.posizione <= 1 ? "Chiusa" : s.posizione >= 99 ? "Aperta" : `Aperta al ${s.posizione}%`;
  if (s.chiusa != null) return s.chiusa ? "Chiusa a chiave" : "Aperta";
  if (s.aperto != null) return s.aperto ? "Aperto" : "Chiuso";
  if (d.tipo === "sensore") { if (s.temp != null) p.push(`${n(s.temp)}°`); if (s.umidita != null) p.push(`${n(s.umidita, 0)}% umidità`); if (s.movimento != null) p.push(s.movimento ? "Movimento" : "Tranquillo"); return p.join(" · ") || "Attivo"; }
  if (s.lavoro && /run/i.test(s.lavoro)) { const m = s.finisce ? Math.round((s.finisce - Date.now()) / 6e4) : 0; return m > 0 ? `Finisce tra ${m >= 60 ? Math.floor(m / 60) + " h " : ""}${m % 60} min` : "In funzione"; }
  if (s.acceso === false) return d.tipo === "deumidificatore" && s.umidita ? `Spento · ${n(s.umidita, 0)}%` : s.temp != null ? `Spento · ${n(s.temp)}°` : "Spento";
  if (s.tempImpostata != null) return `${n(s.tempImpostata)}°${s.temp != null ? ` · ora ${n(s.temp)}°` : ""}`;
  if (s.acceso && d.tipo === "luce" && s.luminosita != null) return `Accesa al ${s.luminosita}%`;
  if (/^(tv|altoparlante)$/.test(d.tipo) && (s.titolo || s.adesso)) return s.titolo || s.adesso;
  if (s.acceso) { p.push(d.tipo === "luce" ? "Accesa" : "Acceso"); if (s.potenza > 0.5) p.push(`${n(s.potenza, 0)} W`); if (s.umidita != null) p.push(`${n(s.umidita, 0)}%`); return p.join(" · "); }
  return "Pronto";
}
/** Manda un comando: la schermata cambia subito, poi il server conferma. */
export async function manda(id, k, v, conferma) {
  const d = disp(id); if (!d) return; const c = d.comandi.find((x) => x.k === k), prima = structuredClone(d.stato);
  if (!S.rete) await sincronizza(); if (!S.rete) { avviso("Senza internet non posso comandare la casa. Le note e la spesa invece funzionano.", "no"); return false; }
  if (c && c.t !== "pulsanti" && c.t !== "ptz") { d.stato[k] = v; if (["luminosita", "colore", "bianco"].includes(k)) d.stato.acceso = true; }
  S.attese.add(id); vibra(); dispatchEvent(new Event("stato"));
  try { const r = await api("comando", { id, k, v, conferma }); const x = disp(id); if (x && r.dispositivo) Object.assign(x, { stato: r.dispositivo.stato, online: r.dispositivo.online }); return true; }
  catch (x) { const y = disp(id); if (y) y.stato = prima; if (x.conferma) { if (confirm(x.message)) return manda(id, k, v, true); } else avviso(x.message, "no"); return false; }
  finally { S.attese.delete(id); dispatchEvent(new Event("stato")); }
}
