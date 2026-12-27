/* La scacchiera: tocchi una pedina, salta, e Mr Dama racconta di chi è. */
const $ = (s) => document.querySelector(s), D = JSON.parse($("#marchi-dati").textContent), F = $("#mossa");
const el = (t, x, c) => { const n = document.createElement(t); if (x) n.textContent = x; if (c) n.className = c; return n; };
$("#scacchiera").addEventListener("click", (ev) => {
  const a = ev.target.closest("[data-pedina]"); if (!a || ev.metaKey || ev.ctrlKey) return; ev.preventDefault();
  const m = D.find((x) => x.k === a.dataset.pedina); for (const x of document.querySelectorAll("[data-pedina][aria-current]")) x.removeAttribute("aria-current");
  a.setAttribute("aria-current", "true"); a.classList.remove("salta-pedina"); void a.offsetWidth; a.classList.add("salta-pedina");
  const t = el("div", "", "tasti"); t.innerHTML = m.tasti; F.replaceChildren(el("h2", m.nome), el("p", m.per, "d"), t);
  if (F.getBoundingClientRect().top < 70) F.scrollIntoView({ block: "center", behavior: matchMedia("(prefers-reduced-motion:reduce)").matches ? "auto" : "smooth" });
});
