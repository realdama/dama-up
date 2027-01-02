/* La pagina dell'ordine: pagamento, recesso in due passi, recensione. */
import { $, api, borse, brindisi, conAttesa, esc, ic, tessera } from "./comune.js";
const aggiorna = () => document.dispatchEvent(new CustomEvent("dama:vai", { detail: location.pathname }));
export function avvia() {
  const el = $("#ordine"); if (!el) return; const t = el.dataset.t, q = new URLSearchParams(location.search); if (q.has("grazie")) brindisi("Ordine ricevuto. Grazie!"); else if (q.has("pagato")) brindisi("Grazie! Appena arriva la conferma del pagamento la vedi qui."); else if (q.has("riprova")) brindisi("Il pagamento non è partito: puoi riprovare da qui.");
  if (q.has("grazie") || q.has("pagato") || q.has("riprova")) history.replaceState(history.state, "", location.pathname);
  if (location.hash === "#recesso") $("#recesso", el)?.scrollIntoView();
  /* chi ha appena comprato senza profilo può farselo adesso: l'ordine ci entra da solo */
  tessera.leggi(true).then((c) => { if (!c || c.profilo || !el.isConnected || !c.ordini.some((o) => o.t === t)) return; const d = document.createElement("div"); d.className = "riquadro"; d.innerHTML = `<h2>Ritrovalo su ogni telefono</h2><p>Crea il tuo profilo: ci trovi quest’ordine${c.attive ? ` e ${borse ? "i tuoi cuori" : "le tue pedine"}` : ""}.</p><p style="margin-top:14px"><a class="b primo" href="/io">Crea il profilo</a></p>`; ($(".due > :last-child", el) || el).append(d); });
  el.onclick = (e) => {
    const b = e.target.closest("button"); if (!b) return;
    if ("paga" in b.dataset) conAttesa(b, "Apro Stripe", async () => { location.href = (await api("POST", `/api/ordini/${t}/paga`, {})).vai; }, $(".esito", b.parentElement));
    else if ("recesso" in b.dataset) { b.hidden = true; const f = $("[data-modulo-recesso]", el); f.hidden = false; $("input", f).focus(); }
    else if (b.dataset.recensione) recensione(t, b.dataset.recensione, b.dataset.nome);
  };
  const f = $("[data-modulo-recesso]", el); if (f) f.onsubmit = (e) => { e.preventDefault(); const d = new FormData(f), righe = d.getAll("riga").map(Number), es = $(".esito", f); if (!righe.length) { es.textContent = "Scegli almeno un prodotto."; es.classList.add("male"); return; } conAttesa($("button[type=submit]", f), "Registro il recesso", async () => { const r = await api("POST", `/api/ordini/${t}/recesso`, { nome: d.get("nome"), email: d.get("email"), righe, conferma: true }); f.outerHTML = `<p><b>Recesso registrato.</b> ${r.spedita ? "La ricevuta è nella tua email." : "La ricevuta è qui sotto: salvala o stampala."}</p><pre style="margin-top:12px">${esc(r.ricevuta)}</pre><p style="margin-top:12px"><button type="button" class="b" data-scarica>Salva la ricevuta</button></p>`; $("[data-scarica]", el).onclick = () => { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([r.ricevuta], { type: "text/plain;charset=utf-8" })); a.download = "ricevuta-recesso.txt"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }; }, es); };
}
function recensione(t, k, nome) {
  const d = document.createElement("dialog"); d.className = "foglio"; let voto = 0;
  d.innerHTML = `<form method="dialog"><h2>Com’è ${esc(nome)}?</h2><div class="stelle" role="group" aria-label="Voto">${[1, 2, 3, 4, 5].map((n) => `<button type="button" data-v="${n}" aria-label="${n} su 5">${ic("stella", 36)}</button>`).join("")}</div><label class="campo">Due righe, se ti va<textarea name="testo" rows="4" maxlength="600"></textarea></label><label class="campo">Il nome da mostrare<input name="nome" maxlength="24" autocomplete="given-name"></label><p class="esito" role="alert"></p><div class="azioni" style="margin-top:8px"><button type="submit" class="b primo">Manda</button><button type="button" class="b" data-chiudi>Chiudi</button></div></form>`;
  document.body.append(d); d.showModal(); d.onclose = () => d.remove();
  d.onclick = (e) => { const b = e.target.closest("button"); if (e.target === d || (b && "chiudi" in b.dataset)) return d.close(); if (b?.dataset.v) { voto = +b.dataset.v; [...b.parentElement.children].forEach((x, i) => { x.classList.toggle("si", i < voto); x.setAttribute("aria-pressed", i < voto); }); } };
  $("form", d).onsubmit = (e) => { e.preventDefault(); const f = new FormData(e.target), es = $(".esito", d); if (!voto) { es.textContent = "Tocca una stella."; es.classList.add("male"); return; } conAttesa($("button[type=submit]", d), "Mando", async () => { await api("POST", `/api/ordini/${t}/recensione`, { k, voto, testo: f.get("testo"), nome: f.get("nome") }); d.close(); brindisi("Grazie! La vedrai nella pagina del prodotto dopo un controllo."); aggiorna(); }, es); };
}
