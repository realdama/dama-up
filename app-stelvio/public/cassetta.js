// Cassetta degli attrezzi delle app Dama: funzioni con i dati nel cloud, sincronizzati ogni 10 secondi, anche senza rete.
(() => {
const e = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const oggi = (t = Date.now()) => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Rome" }).format(t);
const num = (v) => { const n = Number(String(v ?? "").replace(",", ".")); return Number.isFinite(n) ? n : 0; };
const it = (n, d = 2) => num(n).toLocaleString("it-IT", { maximumFractionDigits: d });
const eur = (n) => num(n).toLocaleString("it-IT", { style: "currency", currency: "EUR" });
const mancano = (d) => Math.round((Date.parse(d + "T12:00Z") - Date.parse(oggi() + "T12:00Z")) / 864e5);
const data = (d) => { if (!d) return ""; const m = mancano(d); if (m === 0) return "oggi"; if (m === 1) return "domani"; if (m === -1) return "ieri"; return new Date(d + "T12:00Z").toLocaleDateString("it-IT", { day: "numeric", month: "long", ...(d.slice(0, 4) !== oggi().slice(0, 4) ? { year: "numeric" } : {}) }); };
const scade = (d) => { if (!d) return ""; const m = mancano(d); return m < 0 ? `scaduto da ${-m} ${m === -1 ? "giorno" : "giorni"}` : m === 0 ? "scade oggi" : m === 1 ? "scade domani" : `tra ${m} giorni`; };
const piuGiorni = (d, n) => oggi(Date.parse((d || oggi()) + "T12:00Z") + n * 864e5);
const mese = (d) => (d || "").slice(0, 7);
const wa = (tel, testo) => { let t = String(tel || "").replace(/[^\d+]/g, ""); if (/^3\d{8,9}$/.test(t)) t = "39" + t; return `https://wa.me/${t.replace("+", "")}?text=${encodeURIComponent(testo || "")}`; };
const mappa = (x) => "https://maps.apple.com/?q=" + encodeURIComponent(x);
const id = () => { const a = crypto.getRandomValues(new Uint8Array(12)); return btoa(String.fromCharCode(...a)).replace(/\+/g, "-").replace(/\//g, "_"); };
const U = { oggi, num, it, eur, mancano, data, scade, piuGiorni, mese, wa, mappa };

window.DamaCassetta = { U, crea(C) {
  /* C: {app, titolo, tema, chi:()=>({id,nome,capo}), api:(corpo|null, da)=>Promise, attrezzi:[...]}
     facoltativi, per le voci in comune scritte dagli altri: pulito(testo), nascosto(riga)=>true se la persona è bloccata, segnala({id,chi,nome,cosa}) */
  const K = () => `cas.${C.app}.${C.chi()?.id || "x"}`;
  const L = { leggi(k, d) { try { return JSON.parse(localStorage.getItem(K() + k)) ?? d; } catch { return d; } }, scrivi(k, v) { try { localStorage.setItem(K() + k, JSON.stringify(v)); } catch {} } };
  let righe = new Map(), seq = 0, coda = [], chiave = "", inCorso = false, stato = "", pag = "", forma = null, filtro = "", timer = 0;
  const T = Object.fromEntries(C.attrezzi.map((t) => [t.id, t]));
  function carica() { if (chiave === K()) return; chiave = K(); righe = new Map(L.leggi("", { r: [] }).r.map((x) => [x.id, x])); seq = L.leggi("", { s: 0 }).s || 0; coda = L.leggi(".coda", []); }
  const salva = () => { if (chiave !== K()) return; L.scrivi("", { s: seq, r: [...righe.values()] }); L.scrivi(".coda", coda); }; // se intanto è entrata un'altra persona, le voci di prima non finiscono tra le sue
  const di = (t) => [...righe.values()].filter((r) => r.tool === t && !r.del && !C.nascosto?.(r));

  /* i dati delle funzioni 10.0, che stavano solo su questo telefono, viaggiano anche loro nel cloud */
  function ponte() {
    const prima = L.leggi(".d10", {}); let mosso = false;
    try {
      for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (!k?.startsWith("d10.")) continue; const v = localStorage.getItem(k); if (v === prima[k] || v.length > 7000) continue; const idr = "d10-" + btoa(unescape(encodeURIComponent(k))).replace(/[^A-Za-z0-9]/g, "").slice(0, 70); if (prima[k] === undefined && righe.has(idr) && !righe.get(idr).del) continue; metti({ id: idr, tool: "d10", dati: { k, v } }); prima[k] = v; mosso = true; }
      for (const r of di("d10")) { const { k, v } = r.dati; if (!k?.startsWith("d10.") || coda.some((c) => c.id === r.id)) continue; if (localStorage.getItem(k) !== v) { localStorage.setItem(k, v); prima[k] = v; mosso = true; } }
    } catch {}
    if (mosso) L.scrivi(".d10", prima);
  }
  function metti(r) { righe.set(r.id, { ...righe.get(r.id), ts: Date.now(), da: C.chi()?.nome || "", mio: true, ...r }); coda = coda.filter((c) => c.id !== r.id); coda.push({ id: r.id, tool: r.tool, dati: r.dati, del: !!r.del }); salva(); }
  async function sincronizza() {
    if (inCorso || !C.chi()?.id) return; carica(); inCorso = true;
    try {
      ponte(); let g = 0;
      while (coda.length && g++ < 10) { const lotto = coda.slice(0, 40); const r = await C.api({ righe: lotto }); coda = coda.filter((c) => !lotto.includes(c)); for (const x of r.rifiutate || []) { righe.delete(x.id); avvisa(x.perche || "Una modifica non è stata accettata."); seq = 0; } }
      const j = await C.api(null, seq); let nuovo = false;
      for (const r of j.righe || []) { if (coda.some((c) => c.id === r.id)) continue; r.del ? righe.delete(r.id) : righe.set(r.id, r); nuovo = true; }
      if (j.seq < seq) { seq = 0; } else seq = j.seq; if (nuovo) ponte(); salva(); const s = stato; stato = "ok"; if ((nuovo || s !== stato) && aperto() && !forma) disegna();
    } catch (x) { const s = stato; stato = "no"; if (s !== stato && aperto() && !forma) disegna(); }
    inCorso = false; C.conto?.(avvisi());
  }
  setInterval(() => { if (document.visibilityState === "visible" && navigator.onLine !== false) sincronizza(); }, 10_000); setTimeout(sincronizza, 1500);
  addEventListener("online", sincronizza); document.addEventListener("visibilitychange", () => document.visibilityState === "visible" && sincronizza());
  const avvisi = () => C.attrezzi.reduce((a, t) => a + (t.avviso ? di(t.id).filter((r) => t.avviso(r.dati)).length : 0), 0);

  /* ---- aspetto ---- */
  const t = { fondo: "#12141C", carta: "#1D2130", carta2: "#2A3045", testo: "#F6F4EF", tenue: "#B4BACB", accento: "#FFB54A", su: "#1A1206", riga: "#343B52", font: "inherit", ...C.tema };
  const ospite = document.createElement("div"); ospite.id = "cassetta-" + C.app; document.body.append(ospite); const R = ospite.attachShadow({ mode: "open" });
  R.innerHTML = `<style>
  *{box-sizing:border-box;-webkit-tap-highlight-color:transparent}dialog{font:400 16px/1.48 ${t.font},system-ui,-apple-system,sans-serif;font-variant-numeric:tabular-nums;border:0;padding:0;margin:auto auto 0;width:100%;max-width:640px;height:94dvh;max-height:94dvh;background:${t.fondo};color:${t.testo};border-radius:26px 26px 0 0;overflow:hidden;color-scheme:dark}
  dialog[open]{display:flex;flex-direction:column;animation:su .3s cubic-bezier(.2,.85,.25,1)}@keyframes su{from{transform:translateY(40%);opacity:.4}}dialog::backdrop{background:#04060cb8}
  header{display:flex;align-items:center;gap:10px;padding:14px 14px 10px 18px}h2{flex:1;margin:0;font-size:22px;line-height:1.2;font-weight:700;letter-spacing:-.01em;outline:0;overflow-wrap:anywhere}h3{margin:20px 0 10px;font-size:17px}p{margin:0 0 12px;color:${t.tenue}}
  button,input,select,textarea{font:inherit;color:inherit}button{border:0;background:none;padding:0;cursor:pointer;text-align:left;touch-action:manipulation}
  .t{width:44px;height:44px;border-radius:50%;background:${t.carta};display:grid;place-items:center;flex:none;font-size:20px;line-height:1;text-align:center}
  main{flex:1;overflow:auto;overscroll-behavior:contain;padding:4px 18px calc(30px + env(safe-area-inset-bottom,0px))}
  .g{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,150px),1fr));gap:12px}.a{background:${t.carta};border-radius:20px;padding:15px;min-height:124px;display:flex;flex-direction:column;gap:4px;position:relative}.a i{font-style:normal;font-size:27px;line-height:1;margin-bottom:auto}.a b{line-height:1.22;margin-top:10px}.a small{color:${t.tenue};font-size:14px;line-height:1.3}.a em{position:absolute;right:12px;top:12px;font:700 13px/22px inherit;font-style:normal;background:${t.accento};color:${t.su};min-width:22px;border-radius:11px;text-align:center;padding:0 7px}
  .k{display:grid;grid-template-columns:repeat(auto-fit,minmax(118px,1fr));gap:10px;margin:0 0 14px}.k div{background:${t.carta};border-radius:16px;padding:12px 14px}.k small{display:block;color:${t.tenue};font-size:14px}.k b{font-size:21px;letter-spacing:-.02em}
  .r{background:${t.carta};border-radius:18px;padding:13px 14px;margin-bottom:10px;display:flex;gap:12px;align-items:flex-start;flex-wrap:wrap}.r .m{flex:1;min-width:55%;display:block}.r b{display:block;line-height:1.3;overflow-wrap:anywhere}.r small{display:block;color:${t.tenue};font-size:14.5px;overflow-wrap:anywhere}.r .z{color:${t.accento};font-weight:650}.r .q{display:flex;flex-wrap:wrap;gap:8px;width:100%}
  .c{width:30px;height:30px;border-radius:10px;border:2.4px solid ${t.tenue};flex:none;display:grid;place-items:center;color:transparent;font-weight:800}.c[aria-checked=true]{background:${t.accento};border-color:${t.accento};color:${t.su}}.f b{text-decoration:line-through;opacity:.6}
  .b{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:44px;padding:9px 16px;border-radius:14px;background:${t.carta2};color:${t.testo};font-weight:650;text-decoration:none;text-align:center;font-size:15px}.b.p{background:${t.accento};color:${t.su};min-height:52px;font-size:16px}.b.w{width:100%;margin-top:10px}.b.x{background:#4D2329;color:#FFB3AB}
  label{display:block;font-weight:620;margin:0 0 14px}label small{display:block;font-weight:400;color:${t.tenue}}input,select,textarea{width:100%;min-height:52px;margin-top:6px;border-radius:14px;border:1.6px solid ${t.riga};background:${t.carta};padding:11px 14px;font-size:16px;font-weight:400;appearance:none;-webkit-appearance:none}textarea{min-height:88px}input:focus,select:focus,textarea:focus{outline:0;border-color:${t.accento}}
  .o{border:1.6px dashed ${t.riga};border-radius:18px;padding:26px 18px;text-align:center;color:${t.tenue}}.v{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:12px}.s{font-size:14px;color:${t.tenue};padding:0 18px 8px;display:flex;gap:7px;align-items:center}.s i{width:8px;height:8px;border-radius:50%;background:#46C98B}.s.no i{background:#F2A03D}
  .y{position:relative;display:block;width:100%;background:${t.carta2};border-radius:12px;padding:11px 14px;margin-top:7px;overflow:hidden;isolation:isolate}.y::before{content:"";position:absolute;inset:0;width:var(--w);background:${t.accento};opacity:.3;z-index:-1}.y[aria-pressed=true]{outline:2px solid ${t.accento}}.l{height:7px;border-radius:9px;background:${t.carta2};width:100%;overflow:hidden}.l i{display:block;height:100%;background:${t.accento}}
  .n{position:absolute;left:14px;right:14px;bottom:calc(16px + env(safe-area-inset-bottom,0px));background:${t.testo};color:${t.fondo};border-radius:16px;padding:13px 16px;font-weight:650;text-align:center}.n:empty{display:none}:focus-visible{outline:3px solid ${t.accento};outline-offset:2px}h2:focus-visible{outline:0}
  @media(min-width:700px){dialog{margin:auto;height:86dvh;border-radius:26px}}@media(prefers-reduced-motion:reduce){dialog[open]{animation:none}}</style><dialog><header></header><div class="s"></div><main></main><div class="n" role="status"></div></dialog>`;
  const $ = (s) => R.querySelector(s), D = $("dialog"), M = $("main"), aperto = () => D.open;
  let tn; function avvisa(x) { const n = $(".n"); n.textContent = x; clearTimeout(tn); tn = setTimeout(() => (n.textContent = ""), 2600); }
  const campo = (c, v) => { const w = v ?? (typeof c.def === "function" ? c.def() : c.def) ?? "", a = `name="${c.k}" ${c.obb ? "required" : ""}`; let i; if (c.t === "scelta") i = `<select ${a}>${(typeof c.opz === "function" ? c.opz(ctx) : c.opz).map((o) => { const [k, x] = Array.isArray(o) ? o : [o, o]; return `<option value="${e(k)}" ${String(k) === String(w) ? "selected" : ""}>${e(x)}</option>`; }).join("")}</select>`; else if (c.t === "nota") i = `<textarea ${a} maxlength="600">${e(w)}</textarea>`; else i = `<input ${a} type="${{ data: "date", ora: "time", tel: "tel", mese: "month", link: "url" }[c.t] || "text"}" ${["num", "euro"].includes(c.t) ? 'inputmode="decimal"' : ""} value="${e(["num", "euro"].includes(c.t) && w !== "" ? String(w).replace(".", ",") : w)}" placeholder="${e(c.es || "")}" maxlength="160" autocomplete="off">`; return `<label>${e(c.n)}${c.aiuto ? `<small>${e(c.aiuto)}</small>` : ""}${i}</label>`; };
  const ctx = { di: (x) => di(x).map((r) => ({ id: r.id, ...r.dati })), chi: C.chi, U };
  function disegna() {
    const a = T[pag], sy = M.scrollTop, kk = pag + (forma ? "f" : ""); $(".s").className = "s " + (stato === "no" ? "no" : ""); $(".s").innerHTML = stato === "no" ? `<i></i>Senza rete: salvo qui e poi mando${coda.length ? ` (${coda.length})` : ""}` : `<i></i>Nel cloud, si aggiorna ogni 10 secondi`;
    $("header").innerHTML = `${pag ? '<button class="t" data-x="dietro" aria-label="Indietro">‹</button>' : ""}<h2 tabindex="-1">${e(forma ? (forma.id ? "Modifica" : a.nuovo || "Aggiungi") : a ? a.nome : C.titolo)}</h2><button class="t" data-x="chiudi" aria-label="Chiudi">✕</button>`;
    if (!a) { M.innerHTML = `<div class="g">${C.attrezzi.map((x) => { const l = di(x.id), av = x.avviso ? l.filter((r) => x.avviso(r.dati)).length : 0; return `<button class="a" data-x="apri" data-i="${x.id}">${av ? `<em>${av}</em>` : ""}<i aria-hidden="true">${x.icona}</i><b>${e(x.nome)}</b><small>${e(x.desc)}</small></button>`; }).join("")}</div>`; }
    else if (forma) M.innerHTML = `<form>${a.campi.filter((c) => !c.se || c.se(forma.dati)).map((c) => campo(c, forma.dati[c.k])).join("")}<button class="b p w">Salva</button>${forma.id ? '<button type="button" class="b x w" data-x="elimina">Elimina</button>' : ""}</form>`;
    else if (a.tipo === "calcolo") { const v = righe.get("calc-" + a.id + "-" + C.chi().id)?.dati || {}; M.innerHTML = `<p>${e(a.spiega || a.desc)}</p><form data-c>${a.campi.map((c) => campo(c, v[c.k])).join("")}</form><div class="k" id="ris"></div>`; conto(a); }
    else {
      const l = di(a.id).sort((x, y) => (a.ordina ? a.ordina(x.dati, y.dati) : 0) || y.ts - x.ts), dd = l.map((r) => r.dati), fl = typeof a.filtri === "function" ? a.filtri(ctx) : a.filtri, viste = fl ? l.filter((r) => !filtro || fl[filtro]?.(r.dati, r)) : l;
      M.innerHTML = `${a.spiega ? `<p>${e(a.spiega)}</p>` : ""}${a.riepilogo && l.length ? `<div class="k">${a.riepilogo(dd, ctx).filter(Boolean).map(([n, v]) => `<div><small>${e(n)}</small><b>${e(v)}</b></div>`).join("")}</div>` : ""}${fl && l.length > 2 ? `<div class="v">${["", ...Object.keys(fl)].map((f) => `<button class="b ${f === filtro ? "p" : ""}" style="min-height:42px;font-size:15px" data-x="filtra" data-f="${e(f)}">${e(f || "Tutti")}</button>`).join("")}</div>` : ""}<button class="b p w" style="margin:0 0 14px" data-x="nuovo">＋ ${e(a.nuovo || "Aggiungi")}</button>${viste.map((r) => riga(a, r)).join("") || `<div class="o">${e(a.vuoto || "Ancora niente qui.")}</div>`}${a.idee && l.length < 4 ? `<h3>Idee</h3><div class="v">${a.idee.map((x, i) => `<button class="b" data-x="idea" data-n="${i}">${e(a.titolo(x))}</button>`).join("")}</div>` : ""}${l.length ? `<div class="v" style="margin-top:14px"><button class="b" data-x="manda">Manda l'elenco</button><button class="b" data-x="csv">Scarica per Excel</button></div>` : ""}`;
    }
    M.scrollTop = kk === M.dataset.k ? sy : 0; M.dataset.k = kk;
  }
  const puo = (r) => r.mio !== false || C.chi()?.capo;
  function riga(a, r) {
    const p = (x) => e(r.mio === false && C.pulito ? C.pulito(String(x ?? "")) : x), segna = a.comune && r.chi && r.mio === false && C.segnala ? `<button class="b" data-x="segnala" data-id="${r.id}">Segnala</button>` : "";
    const d = r.dati, av = a.avviso?.(d), io = C.chi()?.id, tot = a.sondaggio ? Object.keys(d.voti || {}).length : 0;
    return `<div class="r ${a.fatto && d[a.fatto] ? "f" : ""}">${a.fatto ? `<button class="c" role="checkbox" aria-checked="${!!d[a.fatto]}" data-x="spunta" data-id="${r.id}" aria-label="Fatto: ${e(a.titolo(d))}">✓</button>` : ""}<${puo(r) ? `button data-x="modifica" data-id="${r.id}"` : "div"} class="m"><b>${p(a.titolo(d))}</b>${(a.sotto?.(d, ctx) || []).filter(Boolean).map((x) => `<small>${p(x)}</small>`).join("")}${av ? `<small class="z">${e(av)}</small>` : ""}${a.comune && r.da ? `<small>di ${p(r.da)}</small>` : ""}</${puo(r) ? "button" : "div"}>${a.barra ? `<div class="l"><i style="width:${Math.max(0, Math.min(100, a.barra(d)))}%"></i></div>` : ""}${a.sondaggio ? `<div style="width:100%">${String(d.opzioni || "").split(/[,\n]/).map((x) => x.trim()).filter(Boolean).slice(0, 8).map((o, i) => { const n = Object.values(d.voti || {}).filter((v) => v === i).length; return `<button class="y" style="--w:${tot ? (n / tot) * 100 : 0}%" data-x="vota" data-id="${r.id}" data-n="${i}" aria-pressed="${d.voti?.[io] === i}">${p(o)} · ${n}</button>`; }).join("")}</div>` : ""}${a.azioni || segna ? `<div class="q">${(a.azioni || []).map((z, i) => (z.se && !z.se(d, r) ? "" : z.href ? `<a class="b" href="${e(z.href(d))}" target="_blank" rel="noopener">${e(z.n)}</a>` : puo(r) ? `<button class="b" data-x="azione" data-id="${r.id}" data-n="${i}">${e(typeof z.n === "function" ? z.n(d) : z.n)}</button>` : "")).join("")}${segna}</div>` : ""}</div>`;
  }
  const leggiForma = (a, f) => { const o = {}; for (const c of a.campi) { const x = f.elements[c.k]; if (!x) continue; const v = x.value.trim(); o[c.k] = ["num", "euro"].includes(c.t) ? (v === "" ? "" : num(v)) : v; } return o; };
  function conto(a) { const f = M.querySelector("form"), v = leggiForma(a, f); let r = []; try { r = a.risultato(v, U) || []; } catch {} $("#ris").innerHTML = r.map(([n, x]) => `<div><small>${e(n)}</small><b>${e(x)}</b></div>`).join(""); return v; }
  const breve = (a, r) => [a.titolo(r.dati), ...(a.sotto?.(r.dati, ctx) || [])].filter(Boolean).join(", ");
  const testo = (a) => `${a.nome}\n` + di(a.id).sort((x, y) => (a.ordina ? a.ordina(x.dati, y.dati) : 0)).map((r) => "• " + breve(a, r)).join("\n");
  const X = {
    chiudi: () => D.close(), dietro: () => { if (forma) forma = null; else pag = ""; filtro = forma ? filtro : ""; disegna(); }, apri: (b) => { pag = b.dataset.i; filtro = ""; disegna(); }, filtra: (b) => { filtro = b.dataset.f; disegna(); },
    nuovo: () => { forma = { dati: {} }; disegna(); }, idea: (b) => { forma = { dati: { ...T[pag].idee[+b.dataset.n] } }; disegna(); }, modifica: (b) => { forma = { id: b.dataset.id, dati: { ...righe.get(b.dataset.id).dati } }; disegna(); },
    elimina: () => { if (!confirm("Elimino questa voce?")) return; metti({ ...righe.get(forma.id), del: true }); righe.delete(forma.id); salva(); forma = null; disegna(); avvisa("Eliminata"); sincronizza(); },
    spunta: (b) => { const r = righe.get(b.dataset.id), a = T[pag], v = !r.dati[a.fatto]; metti({ ...r, dati: { ...r.dati, [a.fatto]: v, ...(v && a.quandoFatto ? a.quandoFatto(r.dati, U) : {}) } }); disegna(); sincronizza(); },
    azione: (b) => { const r = righe.get(b.dataset.id), z = T[pag].azioni[+b.dataset.n], n = z.fa(r.dati, U); if (!n) return; metti({ ...r, dati: { ...r.dati, ...n } }); disegna(); avvisa(z.detto || "Fatto"); sincronizza(); },
    segnala: (b) => { const r = righe.get(b.dataset.id), a = T[pag]; if (r) C.segnala({ id: r.id, chi: r.chi, nome: r.da, cosa: `${a.nome}: ${breve(a, r)}` }); },
    vota: async (b) => { try { await C.api({ voto: { id: b.dataset.id, scelta: +b.dataset.n } }); await sincronizza(); disegna(); avvisa("Voto registrato"); } catch (x) { avvisa(x.message); } },
    manda: async () => { const x = testo(T[pag]); try { navigator.share ? await navigator.share({ text: x }) : (await navigator.clipboard.writeText(x), avvisa("Elenco copiato")); } catch {} },
    csv: () => { const a = T[pag], q = (v) => `"${String(typeof v === "number" ? String(v).replace(".", ",") : v ?? "").replace(/^([=+@-])/, "'$1").replace(/"/g, '""')}"`, s = "\uFEFF" + [a.campi.map((c) => q(c.n)), ...di(a.id).map((r) => a.campi.map((c) => q(r.dati[c.k])))].map((r) => r.join(";")).join("\r\n"), l = document.createElement("a"); l.href = URL.createObjectURL(new Blob([s], { type: "text/csv;charset=utf-8" })); l.download = `${C.app}-${a.id}.csv`; l.click(); setTimeout(() => URL.revokeObjectURL(l.href), 30000); },
  };
  R.addEventListener("click", (ev) => { if (ev.target === D) return D.close(); const b = ev.target.closest("[data-x]"); if (b) X[b.dataset.x]?.(b); });
  R.addEventListener("submit", (ev) => { ev.preventDefault(); const a = T[pag]; if (ev.target.dataset.c != null) return; const v = leggiForma(a, ev.target), er = a.controlla?.(v); if (er) return avvisa(er); metti({ id: forma.id || id(), tool: a.id, dati: { ...forma.dati, ...v } }); forma = null; disegna(); avvisa("Salvato"); sincronizza(); });
  R.addEventListener("input", (ev) => { const a = T[pag]; if (a?.tipo === "calcolo") { const v = conto(a); clearTimeout(timer); timer = setTimeout(() => { metti({ id: "calc-" + a.id + "-" + C.chi().id, tool: a.id, dati: v }); sincronizza(); }, 900); } });
  R.addEventListener("change", (ev) => { const a = T[pag]; if (forma && a.campi.some((c) => c.se) && ev.target.tagName === "SELECT") { forma.dati = { ...forma.dati, ...leggiForma(a, M.querySelector("form")) }; disegna(); } });
  D.addEventListener("close", () => { pag = ""; forma = null; C.chiuso?.(); });
  const apri = (x = "") => { if (!C.chi()?.id) return C.senza?.(); carica(); pag = T[x] ? x : ""; forma = null; if (!D.open) D.showModal(); disegna(); $("h2").focus(); sincronizza(); };
  document.addEventListener("click", (ev) => { const b = ev.target.closest?.("[data-cassetta]"); if (b) { ev.preventDefault(); ev.stopPropagation(); apri(b.dataset.cassetta); } }, true);
  /** chi ha scritto le voci in comune, anche se è bloccato: serve all'elenco delle persone bloccate */
  const persone = () => [...righe.values()].filter((r) => r.chi && r.mio === false).map((r) => ({ id: r.chi, nome: r.da }));
  return { apri, avvisi, sincronizza, di: (x) => { carica(); return ctx.di(x); }, metti: (r) => { carica(); metti(r); return sincronizza(); }, persone, ridisegna: () => { if (aperto() && !forma) disegna(); C.conto?.(avvisi()); } };
} };
})();
