/* Uguale per tutti i siti: il modulo per scrivere e il menu del telefono. Senza questo file le pagine funzionano lo stesso. */
const $ = (s, d = document) => d.querySelector(s);
for (const f of document.querySelectorAll("[data-scrivi]")) f.addEventListener("submit", async (ev) => {
  ev.preventDefault(); const b = $("button[type=submit]", f), x = $(".esito", f); if (b.disabled) return; b.disabled = true; x.className = "esito pieno"; x.textContent = "";
  try {
    const r = await fetch("/scrivi", { method: "POST", headers: { Accept: "application/json" }, body: new URLSearchParams(new FormData(f)) }), j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.errore || "Non siamo riusciti a mandarlo: riprova tra poco");
    x.textContent = "Arrivato. Ti rispondiamo al contatto che hai lasciato."; f.classList.add("fatto"); x.tabIndex = -1; x.focus({ preventScroll: true });
  } catch (e) { x.classList.add("male"); x.textContent = e instanceof TypeError ? "Manca la rete: il messaggio è ancora qui, riprova." : e.message.replace(/\.?$/, "."); }
  b.disabled = false;
});
const m = $(".menu");
if (m) {
  m.addEventListener("click", (e) => { if (e.target.closest("a")) m.open = false; });
  document.addEventListener("click", (e) => { if (m.open && !m.contains(e.target)) m.open = false; });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && m.open) { m.open = false; $("summary", m).focus(); } });
}
