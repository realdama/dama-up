/* Pezzi usati da tutte le pagine del negozio: richieste al server, carrello sul telefono, messaggi brevi. */
export const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
export const euro = (c) => (c / 100).toLocaleString("it-IT", { style: "currency", currency: "EUR" });
export const marca = document.body.dataset.marca, borse = marca === "ilovebags", nomePunti = borse ? "cuori" : "pedine";
export const memo = { get(k, v = null) { try { return JSON.parse(localStorage.getItem(marca + "." + k)) ?? v; } catch { return v; } }, set(k, v) { try { v === null ? localStorage.removeItem(marca + "." + k) : localStorage.setItem(marca + "." + k, JSON.stringify(v)); } catch {} } };
export const letti = (id) => { try { return JSON.parse(document.getElementById(id)?.textContent || "null"); } catch { return null; } };
const DIS = {
  foto: '<path d="M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13.500" r="3.600"/>', persona: '<circle cx="12" cy="8" r="4"/><path d="M4.500 20.500c.6-4.300 3.500-6.500 7.500-6.500s6.900 2.200 7.500 6.500"/>',
  piu: '<path d="M12 5v14M5 12h14"/>', meno: '<path d="M5 12h14"/>', via: '<path d="m6 6 12 12M18 6 6 18"/>', cuore: '<path d="M12 20S4 15 4 9.300A4.300 4.300 0 0 1 12 7a4.300 4.300 0 0 1 8 2.300C20 15 12 20 12 20z"/>',
  stella: '<path d="m12 3 2.800 5.800 6.200.900-4.500 4.400 1.100 6.300-5.600-3-5.600 3 1.100-6.300L3 9.700l6.200-.900z"/>', avanti: '<path d="m9 5 7 7-7 7"/>',
};
export const ic = (n, s = 24) => `<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${DIS[n]}</svg>`;

export async function api(metodo, via, corpo) {
  const file = corpo instanceof Blob; let r; try { r = await fetch(via, { method: metodo, credentials: "same-origin", headers: { "x-dama": "1", ...(corpo === undefined ? {} : { "Content-Type": file ? corpo.type : "application/json" }) }, body: corpo === undefined || file ? corpo : JSON.stringify(corpo) }); }
  catch { throw Object.assign(Error("Non c’è rete: riprova tra un momento."), { rete: true }); }
  const j = await r.json().catch(() => ({})); if (!r.ok) throw Object.assign(Error(j.errore || "Non ha funzionato: riprova."), { stato: r.status }); return j;
}

let timer = 0;
export function brindisi(testo, via = "", scritta = "") { const b = $("#brindisi"); b.innerHTML = `${esc(testo)}${via ? ` <a href="${via}">${esc(scritta)}</a>` : ""}`; b.classList.add("su"); clearTimeout(timer); timer = setTimeout(() => b.classList.remove("su"), via ? 5000 : 3600); }

/* il carrello vive sul telefono: codici e quantità. I prezzi li rifà il server */
const ascolta = new Set();
export const cesto = {
  righe: () => (memo.get("carrello", []) || []).filter((r) => r && typeof r.k === "string"),
  scrivi(l) { memo.set("carrello", l.slice(0, 40)); disegnaConta(true); ascolta.forEach((f) => f()); },
  metti(k, n = 1, fatta) {
    const l = cesto.righe(), g = JSON.stringify(fatta || null), x = l.find((r) => r.k === k && JSON.stringify(r.fatta || null) === g); x ? (x.n = Math.min(20, x.n + n)) : l.push({ k, n, ...(fatta ? { fatta } : {}) }); cesto.scrivi(l);
  },
  cambia(i, n) { const l = cesto.righe(); if (!l[i]) return; n > 0 ? (l[i].n = Math.min(20, n)) : l.splice(i, 1); cesto.scrivi(l); },
  quanti: () => cesto.righe().reduce((s, r) => s + (r.n || 1), 0), suCambio: (f) => { ascolta.add(f); return () => ascolta.delete(f); },
};
export function disegnaConta(salta = false) { const n = cesto.quanti(); for (const b of $$("[data-conta]")) { b.hidden = !n; b.textContent = n > 99 ? "99" : n; if (salta && n) { b.classList.remove("salta-su"); void b.offsetWidth; b.classList.add("salta-su"); } } }
addEventListener("storage", (x) => { if (x.key === marca + ".carrello") { disegnaConta(); ascolta.forEach((f) => f()); } });

/* la tessera o il profilo: si chiede al server una volta per visita, poi si aggiorna con le risposte. La faccia resta sul telefono, così la barra la mostra subito */
let scheda, attesa = null; const guarda = new Set();
export const tessera = {
  get ora() { return scheda || null; }, push: "", posta: false,
  metti(c) { scheda = c || null; memo.set("preferiti", c ? c.preferiti : memo.get("preferiti", [])); memo.set("volto", c?.profilo ? { ...c.profilo.volto, nome: c.nome } : null); guarda.forEach((f) => f(scheda)); return scheda; },
  leggi(forza = false) { if (scheda !== undefined && !forza) return Promise.resolve(scheda); return (attesa ||= api("GET", "/api/cliente").then((j) => { tessera.push = j.push; tessera.posta = j.posta; return tessera.metti(j.cliente); }).catch(() => null).finally(() => { attesa = null; })); },
  async fai(b) { return tessera.metti((await api("POST", "/api/cliente", b)).cliente); },
  async profilo(via, b = {}) { const j = await api("POST", "/api/profilo/" + via, b); if ("cliente" in j) tessera.metti(j.cliente); return j; },
  suCambio: (f) => { guarda.add(f); return () => guarda.delete(f); },
};
/** la faccia di un profilo: una figura del negozio sul suo colore, oppure la foto */
export const faccia = (v, classe = "") => `<span class="volto t-${esc(v.tono)}${v.foto ? " f" : ""} ${classe}"><img src="${esc(v.img)}" alt="" width="240" height="240"></span>`;
/** la scacchiera dei punti: una pedina (o un cuore) per ogni euro */
export function riempi(el, n) { const c = [...el.children], nere = c.map((_, i) => i).filter((i) => true), tot = Math.min(n, c.length), prima = Number(el.dataset.piene || 0); c.forEach((x, i) => { const si = i < tot; x.classList.toggle("p", si); x.classList.toggle("nuova", si && i >= prima); if (si && i >= prima) x.style.setProperty("--d", `${Math.min(900, (i - prima) * 22)}ms`); }); el.dataset.piene = tot; return nere.length; }
/** mentre aspetta, il pulsante lo dice; gli errori vanno accanto */
export async function conAttesa(b, scritta, f, esito) { const t = b.innerHTML; if (b.classList.contains("aspetta")) return; b.classList.add("aspetta"); b.setAttribute("aria-busy", "true"); if (scritta) b.textContent = scritta; if (esito) { esito.textContent = ""; esito.classList.remove("male"); } try { return await f(); } catch (e) { if (esito) { esito.textContent = e.message; esito.classList.add("male"); } else brindisi(e.message); } finally { b.classList.remove("aspetta"); b.removeAttribute("aria-busy"); if (scritta) b.innerHTML = t; } }
