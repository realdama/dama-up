/* Il negozio sul telefono. Le pagine le fa il server: qui ci sono i gesti, e il passaggio da una pagina all'altra senza ricaricare,
   così la musica non si ferma e l'app sembra un'app. Se qualcosa non va, il collegamento normale funziona lo stesso. */
import { $, $$, api, borse, brindisi, cesto, conAttesa, disegnaConta, esc, euro, faccia, ic, letti, marca, memo, nomePunti, riempi, tessera } from "./comune.js";

const dentro = navigator.standalone === true || matchMedia("(display-mode: standalone)").matches;
for (const x of ["gesturestart", "gesturechange"]) document.addEventListener(x, (e) => e.preventDefault(), { passive: false });

/* ---------------- pagine ---------------- */
const togli = []; const fine = (f) => f && togli.push(f);
const PAGINE = {
  "p-casa"() {
    const b = $("[data-bomba-prova]"); if (b) { const col = $$(".bottega .tinta"); let giro = 1; for (const t of col) t.onclick = () => { giro ^= 1; $(giro ? ".c2" : ".c1", b).style.fill = t.style.getPropertyValue("--c"); for (const q of col) q.setAttribute("aria-pressed", q === t); }; }
    const d = $("[data-damiera]"); if (d) { const metti = (c) => { d.dataset.punti = c?.punti || 0; riempi(d, c?.punti || 0); }; tessera.leggi().then((c) => { if (c?.punti) metti(c); else if ("IntersectionObserver" in window) { const o = new IntersectionObserver((v) => { if (v.some((x) => x.isIntersecting)) { o.disconnect(); riempi(d, 23); } }, { threshold: 0.4 }); o.observe(d); fine(() => o.disconnect()); } }); }
    const a = $(".asta"); if (a) trascina(a);
  },
  "p-negozio"() {
    const g = $("#griglia"), q = $("#cerca"), o = $("#ordina"), carte = [...g.children], pulito = (s) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
    const fai = () => {
      const t = pulito(q.value).split(/\s+/).filter(Boolean), pref = memo.get("preferiti", []) || [], l = [...carte];
      if (o.value === "su") l.sort((a, b) => a.dataset.prezzo - b.dataset.prezzo); else if (o.value === "giu") l.sort((a, b) => b.dataset.prezzo - a.dataset.prezzo); else if (o.value === "nome") l.sort((a, b) => $("h3", a).textContent.localeCompare($("h3", b).textContent, "it")); else if (o.value === "cuore") l.sort((a, b) => pref.includes(b.dataset.k) - pref.includes(a.dataset.k));
      let n = 0; for (const c of l) { const si = t.every((x) => pulito(c.dataset.cerca).includes(x)); c.hidden = !si; n += si; g.append(c); } $("#niente").hidden = n > 0;
    };
    q.oninput = fai; o.onchange = fai; if (q.value) fai(); if (location.hash === "#cerca") q.focus();
  },
  "p-scheda"() { const g = $("#foto-grande"); for (const b of $$("[data-foto]")) b.onclick = () => { g.src = b.dataset.foto; }; },
  "p-crea"() {
    const f = $("#crea"), T = letti("toni") || {}, s = $(".bomba"), eti = $("[data-targhetta]"), G = { niente: "" }; const vecchia = memo.get("bomba"); if (vecchia) for (const n of ["c1", "c2", "pr", "so"]) { const r = $(`[name=${n}][value="${CSS.escape(vecchia[n] || "")}"]`, f); if (r) r.checked = true; } if (vecchia?.nome) f.nome.value = vecchia.nome;
    const v = () => { const d = Object.fromEntries(new FormData(f)); return { c1: d.c1, c2: d.c2, pr: d.pr, so: d.so, nome: (d.nome || "").trim().slice(0, 18) }; };
    const disegna = () => { const x = v(); $(".c1", s).style.fill = T[x.c1]; $(".c2", s).style.fill = T[x.c2]; $("[data-sopra]", s).innerHTML = SOPRA[x.so] ?? G.niente; eti.hidden = !x.nome; eti.textContent = x.nome; memo.set("bomba", x); };
    f.oninput = disegna; disegna(); f.onsubmit = (e) => { e.preventDefault(); cesto.metti("crea", 1, v()); brindisi("La tua bomba è nel carrello.", "/carrello", "Vai al carrello"); };
  },
  "p-cofanetto"() {
    const c = $("#cofano"), tutte = letti("bombe") || [], N = +c.dataset.pezzi, posti = $$("[data-posto]", c), ch = $("[data-chiudi-cofano]", c), tot = $("[data-totale]", c); let scelte = (memo.get("cofanetto", []) || []).filter((k) => tutte.some((x) => x.k === k)).slice(0, N);
    const disegna = () => { posti.forEach((p, i) => { const x = tutte.find((y) => y.k === scelte[i]); p.innerHTML = x ? `<img src="${x.img}" alt="" width="200" height="200">` : ""; p.setAttribute("aria-label", x ? `Posto ${i + 1}: ${x.nome}. Tocca per toglierla` : `Posto ${i + 1}, vuoto`); }); const pieno = scelte.reduce((s, k) => s + tutte.find((x) => x.k === k).prezzo, 0); tot.textContent = euro(Math.round((pieno * (100 - c.dataset.sconto)) / 100)); ch.disabled = scelte.length < N; ch.textContent = scelte.length < N ? `Ne mancano ${N - scelte.length}` : "Metti nel carrello"; if (N - scelte.length === 1) ch.textContent = "Ne manca una"; memo.set("cofanetto", scelte); };
    for (const b of $$("[data-pezzo]", c)) b.onclick = () => { if (scelte.length >= N) return brindisi("Il cofanetto è pieno: tocca una bomba per toglierla."); scelte.push(b.dataset.pezzo); disegna(); }; posti.forEach((p, i) => { p.onclick = () => { if (scelte[i]) { scelte.splice(i, 1); disegna(); } }; });
    ch.onclick = () => { cesto.metti("cofanetto", 1, { pezzi: [...scelte], biglietto: $("#biglietto").value.trim().slice(0, 200) }); scelte = []; $("#biglietto").value = ""; disegna(); brindisi("Il cofanetto è nel carrello.", "/carrello", "Vai al carrello"); }; disegna();
  },
  "p-quiz"() {
    const q = $("#quiz"), D = letti("quiz-dati"); if (!q || !D) return; const risp = []; const prima = q.dataset.r; if (prima && D.domande[0].r.some((r) => r[1] === prima)) risp.push(prima);
    const mostra = (fuoco = true) => {
      if (risp.length < D.domande.length) { const d = D.domande[risp.length]; q.innerHTML = `<div class="domanda"><div class="avanza" role="img" aria-label="Domanda ${risp.length + 1} di ${D.domande.length}">${D.domande.map((_, i) => `<i class="${i <= risp.length ? "si" : ""}"></i>`).join("")}</div><h2 tabindex="-1">${esc(d.t)}</h2><div class="scelte">${d.r.map(([t, k]) => `<button type="button" class="b grande" data-r="${esc(k)}">${esc(t)}</button>`).join("")}</div>${risp.length ? '<button type="button" class="testo" data-torna>Torna indietro</button>' : ""}</div>`; }
      else {
        const punti = D.prodotti.map((p) => [risp.reduce((s, k, i) => s + (p.tag.includes(k) ? 3 - i * 0.2 : 0), 0), p]).sort((a, b) => b[0] - a[0]), [p, ...altri] = punti.map((x) => x[1]);
        q.innerHTML = `<div class="risultato t-${esc(p.tono)}"><div class="palco"><img src="${p.img}" alt="${esc(p.nome)}" width="640" height="640"></div><div><p>La tua mossa è</p><h2 tabindex="-1">${esc(p.nome)}</h2><p class="riga-p">${esc(p.riga)}</p><blockquote class="mossa"><p>${esc(p.mossa)}</p><cite>${esc(D.voce)}</cite></blockquote><div class="azioni"><a class="b primo grande" href="${p.via}">Guardala da vicino</a><button type="button" class="b grande" data-daccapo>Rigioca</button></div>${altri.length ? `<p style="margin-top:20px">Ci vanno vicino <a href="${altri[0].via}">${esc(altri[0].nome)}</a>${altri[1] ? ` e <a href="${altri[1].via}">${esc(altri[1].nome)}</a>` : ""}.</p>` : ""}</div></div>`;
      }
      if (fuoco) $("h2", q)?.focus({ preventScroll: true });
    };
    q.onclick = (e) => { const b = e.target.closest("button"); if (!b) return; if (b.dataset.r) risp.push(b.dataset.r); else if ("torna" in b.dataset) risp.pop(); else if ("daccapo" in b.dataset) risp.length = 0; else return; mostra(); }; mostra(false);
  },
  "p-aiuto"() { const f = $("#messaggio"); f.onsubmit = (e) => { e.preventDefault(); const d = Object.fromEntries(new FormData(f)), es = $(".esito", f); conAttesa($("button[type=submit]", f), "Mando", async () => { await api("POST", "/api/messaggi", d); f.reset(); es.textContent = "Ricevuto. Ti rispondiamo al contatto che hai lasciato."; }, es); }; },
  "p-carrello": () => import("./cassa.js").then((m) => m.avvia()), "p-io": () => import("./profilo.js").then((m) => m.avvia()), "p-ordine": () => import("./ordine.js").then((m) => m.avvia()), "p-sicuro": () => import("./sicuro.js").then((m) => m.avvia()),
};
const SOPRA = { corona: '<path d="M176 96l12 46h84l12-46-28 20-26-34-26 34z" fill="#ffe11a" stroke="#1a0014" stroke-width="9" stroke-linejoin="round"/>', cuore: '<path d="M230 150s-44-26-44-56a25 25 0 0 1 44-15 25 25 0 0 1 44 15c0 30-44 56-44 56z" fill="#ff2a4d" stroke="#1a0014" stroke-width="9" stroke-linejoin="round"/>', stelle: '<g fill="#fff" stroke="#1a0014" stroke-width="7" stroke-linejoin="round"><path d="M230 60l12 26 28 3-21 19 6 28-25-14-25 14 6-28-21-19 28-3z"/><path d="M130 150l8 17 18 2-14 13 4 18-16-9-16 9 4-18-14-13 18-2z"/><path d="M330 150l8 17 18 2-14 13 4 18-16-9-16 9 4-18-14-13 18-2z"/></g>', petali: '<g fill="#ff9be4" stroke="#1a0014" stroke-width="7"><ellipse cx="180" cy="110" rx="30" ry="17" transform="rotate(-24 180 110)"/><ellipse cx="238" cy="92" rx="30" ry="17" transform="rotate(12 238 92)"/><ellipse cx="292" cy="118" rx="30" ry="17" transform="rotate(38 292 118)"/></g>', niente: "" };

/** l'asta delle borse si trascina anche con il mouse */
function trascina(a) { let da = null, mosso = 0; a.onpointerdown = (e) => { if (e.pointerType === "mouse") { da = [e.clientX, a.scrollLeft]; mosso = 0; } }; const su = (e) => { if (!da) return; mosso = Math.abs(e.clientX - da[0]); if (mosso > 4) a.scrollLeft = da[1] - (e.clientX - da[0]); }, giu = () => { da = null; }; addEventListener("pointermove", su); addEventListener("pointerup", giu); fine(() => { removeEventListener("pointermove", su); removeEventListener("pointerup", giu); }); a.addEventListener("click", (e) => { if (mosso > 6) { e.preventDefault(); e.stopPropagation(); } }, true); a.ondragstart = (e) => e.preventDefault(); }

/** chi è dentro vede la sua faccia nella barra e il suo nome nell'invito della pagina iniziale */
function volto() {
  const v = memo.get("volto"); for (const a of $$('.barra a[href="/io"], .cima .tasti a[href="/io"]')) { const s = $("svg, .volto", a); if (!s) continue; const mia = s.matches(".volto"); if (v && !(mia && $("img", s).getAttribute("src") === v.img)) s.outerHTML = faccia(v, "p"); else if (!v && mia) s.outerHTML = ic("persona", 24); }
  const i = $("[data-invito]"); if (!i || !v || i.dataset.fatto) return; i.dataset.fatto = 1;
  tessera.leggi().then((c) => { if (!c?.profilo || !i.isConnected) return; const n = c.preferiti.length, ha = [c.attive && c.punti && `${c.punti} ${c.punti === 1 ? "cuore" : "cuori"}`, n && `${n === 1 ? "una borsa" : `${n} borse`} tra i preferiti`].filter(Boolean); i.innerHTML = `<h2>Ciao ${esc(c.nome)}</h2><p>${ha.length ? `Hai ${ha.join(" e ")}.` : "Il tuo profilo è pronto: tocca il cuore sulle borse che ami."}</p><a class="b primo grande" href="/io">Apri il profilo</a>`; });
}
tessera.suCambio(volto);
function cuori() { const l = memo.get("preferiti", []) || []; for (const b of $$("[data-cuore]")) b.setAttribute("aria-pressed", l.includes(b.dataset.cuore)); }
function avvia() {
  while (togli.length) togli.pop()(); disegnaConta(); cuori(); volto(); const r = $("[data-gruppo-riga]"); if (r && window.Gruppo && !r.firstChild) r.innerHTML = Gruppo.riga();
  for (const c of document.body.classList) if (PAGINE[c]) try { Promise.resolve(PAGINE[c]()).catch((e) => console.error(e)); } catch (e) { console.error(e); }
}

/* ---------------- da una pagina all'altra senza ricaricare ---------------- */
let giro = 0, versioneNuova = false; const viste = new Map();
async function vai(url, indietro = false) {
  if (versioneNuova) { location.href = url; return; } // è uscito un aggiornamento: la pagina che apri adesso è già quella nuova
  const n = ++giro, u = new URL(url, location.href), dove = u.pathname + u.search; if (!indietro) { viste.set(location.pathname + location.search, scrollY); }
  document.documentElement.classList.add("va"); let h; try { const r = await fetch(dove, { credentials: "same-origin", headers: { Accept: "text/html" } }); if (!/text\/html/.test(r.headers.get("content-type") || "") || new URL(r.url).origin !== location.origin) throw 0; h = await r.text(); } catch { location.href = url; return; }
  if (n !== giro) return; const d = new DOMParser().parseFromString(h, "text/html"), m = d.querySelector("#pagina"); if (!m || d.body.dataset.marca !== marca) { location.href = url; return; }
  const cambia = () => { if (!indietro) history.pushState({}, "", u.href); document.title = d.title; document.body.className = d.body.className; document.body.dataset.aperto = d.body.dataset.aperto; $("#pagina").replaceWith(document.adoptNode(m)); for (const s of [".barra", ".cima .largo"]) { const a = $(s), b = d.querySelector(s); if (a && b) a.innerHTML = b.innerHTML; } for (const s of ['meta[name="description"]', 'link[rel="canonical"]']) { const a = $(s, document.head), b = d.head.querySelector(s); if (a && b) a.replaceWith(document.adoptNode(b)); else if (a) a.remove(); else if (b) document.head.append(document.adoptNode(b)); } document.documentElement.classList.remove("va"); avvia(); const t = u.hash && document.getElementById(u.hash.slice(1)); if (t) t.scrollIntoView(); else scrollTo(0, indietro ? viste.get(dove) || 0 : 0); $("#pagina").focus({ preventScroll: true }); };
  if (document.startViewTransition && !matchMedia("(prefers-reduced-motion: reduce)").matches) document.startViewTransition(cambia); else cambia();
}
addEventListener("popstate", () => { if (location.pathname + location.search !== ultima) { ultima = location.pathname + location.search; vai(location.href, true); } }); let ultima = location.pathname + location.search; if ("scrollRestoration" in history) history.scrollRestoration = "manual";
export const naviga = (u) => { ultima = new URL(u, location.href).pathname + new URL(u, location.href).search; return vai(u); };
document.addEventListener("dama:vai", (e) => naviga(e.detail));

document.addEventListener("click", (e) => {
  const a = e.target.closest("a[href]");
  if (a && !e.defaultPrevented && e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && a.origin === location.origin && !a.target && !a.hasAttribute("download") && !/^\/(gestione|privacy|condizioni|assistenza|api|foto)/.test(a.pathname)) {
    if (a.pathname + a.search === location.pathname + location.search) { if (!a.hash) { e.preventDefault(); scrollTo({ top: 0, behavior: "smooth" }); } return; } e.preventDefault(); $("#brindisi").classList.remove("su"); naviga(a.href); return;
  }
  const b = e.target.closest("button"); if (!b) return;
  if (b.dataset.metti) { const o = $("[data-quanti] output", b.closest(".cassa") || document.createElement("i")); cesto.metti(b.dataset.metti, o ? +o.textContent : 1); brindisi("Nel carrello.", "/carrello", "Vai al carrello"); vibra(); suono("carrello"); }
  else if (b.dataset.cuore) { const k = b.dataset.cuore, si = b.getAttribute("aria-pressed") !== "true", l = (memo.get("preferiti", []) || []).filter((x) => x !== k); memo.set("preferiti", si ? [...l, k] : l); cuori(); vibra(); suono(si ? "cuore" : "via"); tessera.fai({ azione: "preferito", k, si }).then(cuori).catch(() => {}); }
  else if (b.closest("[data-quanti]")) { const q = b.closest("[data-quanti]"), o = $("output", q); o.textContent = Math.max(1, Math.min(20, +o.textContent + (b === q.lastElementChild ? 1 : -1))); }
  else if (b.dataset.copia) navigator.clipboard?.writeText(b.dataset.copia).then(() => brindisi("Copiato.")).catch(() => brindisi("Tieni premuto sul testo per copiarlo."));
  else if ("installa" in b.dataset) window.Installa?.apri();
});
document.addEventListener("submit", (e) => {
  const f = e.target; if (f.dataset.avvisami !== undefined && f.classList.contains("avvisami")) { e.preventDefault(); const es = $(".esito", f), d = Object.fromEntries(new FormData(f)); conAttesa($("button", f), "Un attimo", async () => { await api("POST", "/api/avvisami", { email: d.email, sito: d.sito, k: f.dataset.avvisami || undefined }); f.reset(); es.textContent = "Fatto. Ti scriviamo una volta sola."; }, es); }
  else if (f.id === "trova-ordine") { e.preventDefault(); const m = String(new FormData(f).get("link")).match(/[a-f0-9]{32}/); if (m) naviga(`/ordine/${m[0]}#recesso`); else { const es = $(".esito", f); es.textContent = "Il link dell’ordine contiene un codice lungo: copialo intero."; es.classList.add("male"); } }
});
const vibra = () => { try { navigator.vibrate?.(12); } catch {} };
/** due campanelle intonate con la musica che sta suonando (solo I love Bags) */
const suono = (tipo) => { if (borse && window.DamaMusica) DamaMusica.riff(tipo); };

/* ---------------- musica, gruppo, installazione, avvisi ---------------- */
if (window.DamaMusica) {
  /* I love Bags ha la sua musica pop e parte al primo tocco, sul sito e nell'app. Negli altri negozi sul sito parte solo se la accendi, nell'app parte da sola */
  const subito = dentro || borse; let scelta = null; try { scelta = localStorage.getItem("dama.musica"); } catch {} if (!subito && !scelta) { DamaMusica.imposta({ riff: false }); DamaMusica.spegni(); memo.set("musica-sito", 1); } else if (subito && memo.get("musica-sito")) { memo.set("musica-sito", null); DamaMusica.imposta({ riff: true }); DamaMusica.accendi(); }
  DamaMusica.prepara({ app: marca, tasto: "#musica-tasto", dice: (t) => brindisi(t) });
}
const st = getComputedStyle(document.documentElement);
window.Gruppo?.prepara({ nome: document.querySelector('meta[property="og:site_name"]')?.content || document.title, api, io: () => null, dove: () => location.pathname, font: "Nunito", titolo: st.getPropertyValue("--titolo").split(",")[0].trim(), titoloPeso: "400", dice: brindisi, stile: { bordo: "#16121c" } });
document.addEventListener("click", (e) => { const a = e.target.closest('a[href="/privacy"],a[href="/condizioni"]'); if (a && window.Gruppo) { e.preventDefault(); Gruppo.apri(a.pathname.slice(1)); } });
if ("serviceWorker" in navigator) { let prima = navigator.serviceWorker.controller; navigator.serviceWorker.addEventListener("controllerchange", () => { versioneNuova = !!prima; prima = navigator.serviceWorker.controller; }); addEventListener("load", () => navigator.serviceWorker.register("/sw.js").catch(() => {})); }
avvia();
export { borse, ic, nomePunti };
