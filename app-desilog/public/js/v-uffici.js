/* DamaLog · gli uffici degli agenti (solo chi gestisce). La pagina è quella di tutte le app Dama (agenti.js), qui si collega a questa */
import { $, api, brindisi, capo } from "./base.js";
window.DamaAgenti?.avvia({ immagini: "/agenti/", versione: "1", avviso: (t, male) => brindisi(t, male ? "male" : ""), chiedi: (metodo, via, corpo) => api(metodo, "/api/agenti" + via, corpo) });
export function vistaUffici() { const v = $("#v-agenti"); if (!v.querySelector("dama-agenti")) v.innerHTML = `<h1 id="t-agenti">Gli <em>uffici</em></h1><dama-agenti></dama-agenti>`; }
/** nella schermata Turno di chi gestisce: gli agenti e quante cose aspettano */
export function conUffici(dove, vista) { vista(); if (capo()) $(dove).querySelector(".carta")?.insertAdjacentHTML("afterend", "<dama-agenti-scheda></dama-agenti-scheda>"); }
const s = document.createElement("style"); s.textContent = `dama-agenti-scheda{display:block;margin:14px 0}dama-agenti,dama-agenti-scheda{--ag-testo:var(--testo);--ag-tenue:var(--testo2);--ag-carta:var(--piano);--ag-carta2:var(--piano2);--ag-campo:var(--piano2);--ag-bordo:var(--k);--ag-main:var(--main);--ag-su-main:var(--su-main);--ag-sole:#ffd400;--ag-su-sole:#0a0c00;--ag-verde:#35d07f;--ag-rosso:var(--rosso);--ag-legno:#23272d;--ag-titoli:var(--titolo);--ag-peso-titoli:400;--ag-corpo:var(--font)}`; document.head.append(s);
