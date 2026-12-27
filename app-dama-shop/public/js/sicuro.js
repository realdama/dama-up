/* «Messaggio sospetto?»: il motore di Dama Shield gira qui, sul telefono. Quello che incolli non parte. */
import { $, esc } from "./comune.js";
import { aggiungiDama, analizza } from "./motore.js";
const TITOLI = { pericolo: "Sembra una truffa", attenzione: "Vai piano", sicuro: "Non vediamo segni di truffa" };
export function avvia() {
  const f = $("#controlla"), v = $("#verdetto"); if (!f) return; aggiungiDama(location.hostname, document.querySelector('meta[property="og:site_name"]')?.content || "questo negozio");
  f.onsubmit = (e) => {
    e.preventDefault(); const r = analizza(new FormData(f).get("testo")), mot = (r.motivi || []).filter((m) => m.testo).sort((a, b) => b.peso - a.peso).slice(0, 4), con = (r.consigli || []).filter((x) => !/qui in Dama Shield/.test(x)).slice(0, 4);
    v.innerHTML = `<div class="verdetto ${esc(r.livello)}"><h2>${TITOLI[r.livello] || TITOLI.attenzione}</h2>${mot.length ? `<ul>${mot.map((m) => `<li>${esc(m.testo)}</li>`).join("")}</ul>` : ""}${con.length ? `<h3 style="margin-top:16px">Che cosa fare</h3><ul>${con.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>` : ""}</div>`; v.scrollIntoView({ block: "nearest", behavior: "smooth" });
  };
}
