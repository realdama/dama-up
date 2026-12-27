/* La ricerca dei pesci, l'occhio che si spegne e il voto di freschezza. */
const $ = (s, d = document) => d.querySelector(s), $$ = (s, d = document) => [...d.querySelectorAll(s)];
const semplice = (s) => String(s).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f’']/g, "").trim();
const el = (t, c, x) => { const n = document.createElement(t); if (c) n.className = c; if (x) n.textContent = x; return n; };
const piano = () => (matchMedia("(prefers-reduced-motion:reduce)").matches ? "auto" : "smooth");

let lista;
const carica = () => (lista ||= fetch("/sea-trade/pesci.json").then((r) => r.json())
  .then((l) => l.map(([k, nome, altri, latino, f]) => ({ k, nome, altri, latino, f, s: semplice([nome, altri, latino].join(" | ")), n: semplice(nome) })))
  .catch(() => { lista = null; return []; }));
const cerca = (l, q) => { const s = semplice(q); return l.filter((p) => p.s.includes(s)).sort((a, b) => b.n.startsWith(s) - a.n.startsWith(s) || b.n.includes(s) - a.n.includes(s) || a.n.localeCompare(b.n)); };

function carta(p) {
  const a = el("a"), t = el("span", "", p.nome); a.href = "/sea-trade/pesci/" + p.k;
  if (p.f) { const g = el("img"); g.src = `/pesci/carte/${p.k}.webp`; g.alt = ""; g.width = 64; g.height = 48; a.append(g); }
  t.append(el("small", "", p.altri || p.latino)); a.append(t); return a;
}
/** nella pagina con tutti i pesci si filtrano le carte che ci sono già */
function filtro(f, i) {
  const filtra = () => {
    const s = semplice(i.value); let n = 0;
    for (const z of $$(".sez")) { let m = 0; for (const c of $$(".pesce", z)) { const si = !s || semplice(c.dataset.cerca).includes(s); c.hidden = !si; if (si) m++; } z.hidden = !m; n += m; }
    $(".niente").hidden = n > 0; $(".gruppi").hidden = !!s;
  };
  i.addEventListener("input", filtra); f.addEventListener("submit", (e) => { e.preventDefault(); i.blur(); }); if (i.value) filtra();
}
function suggerisci(f, i, box) {
  let su = -1; const chiudi = () => { box.hidden = true; su = -1; }, segna = () => $$("a", box).forEach((a, k) => a.setAttribute("aria-selected", String(k === su)));
  i.addEventListener("focus", carica, { once: true });
  i.addEventListener("input", async () => {
    const q = i.value; if (semplice(q).length < 2) return chiudi(); const l = cerca(await carica(), q).slice(0, 6); if (i.value !== q) return; su = -1;
    box.replaceChildren(...(l.length ? l.map(carta) : [el("p", "", "Non l’ho trovato. Prova con un altro nome.")])); box.hidden = false;
  });
  i.addEventListener("keydown", (e) => {
    const a = $$("a", box); if (box.hidden || !a.length) return;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); su = (su + (e.key === "ArrowDown" ? 1 : -1) + a.length) % a.length; segna(); } else if (e.key === "Enter" && su >= 0) { e.preventDefault(); a[su].click(); } else if (e.key === "Escape") chiudi();
  });
  document.addEventListener("click", (e) => { if (!f.contains(e.target)) chiudi(); });
}
for (const f of $$("[data-cerca-pesce]")) { const i = $("input", f); if ($(".elenco")) filtro(f, i); else suggerisci(f, i, $(".trovati", f)); }

const g = $("#giorni");
if (g) {
  const D = JSON.parse($("#occhio-dati").textContent), o = $(".occhio"), v = $("#voto");
  const muovi = () => { const n = Number(g.value); o.dataset.stato = n; v.replaceChildren(el("b", "", D[n][0]), el("span", "", D[n][1])); };
  g.addEventListener("input", muovi); muovi();
}

const q = $("#quiz");
if (q) {
  const E = $("#esito"), VOTI = [["Da scartare", "Un segno da scartare basta: non comprarlo.", "#ffb3b8"], ["B", "Si può ancora vendere, ma va cotto subito.", "#ffe08a"], ["A", "È buono: tienilo nel ghiaccio e usalo presto.", "#d5f2a8"], ["Extra", "Il massimo, senza un difetto.", "#a5ecc4"]];
  const conta = () => {
    const r = $$("input:checked", q).map((x) => Number(x.value)); if (r.length < 2) return;
    const m = r.reduce((a, x) => a + x, 0) / r.length, v = r.includes(0) ? 0 : Math.min(...r) === 1 && m < 2.2 ? 1 : m >= 2.6 ? 3 : m >= 1.6 ? 2 : 1;
    E.dataset.v = v; E.style.setProperty("--e", VOTI[v][2]); E.replaceChildren(el("b", "", VOTI[v][0]), el("p", "", `${VOTI[v][1]} ${r.length} domande su ${q.dataset.domande}.`));
  };
  q.addEventListener("change", (e) => { conta(); const f = e.target.closest("fieldset").nextElementSibling; if (f && !$("input:checked", f)) f.scrollIntoView({ block: "center", behavior: piano() }); });
  conta();
}
