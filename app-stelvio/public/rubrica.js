// Rubrica WhatsApp delle app Dama: il mio numero, altri numeri e gruppi. Sta nella cassetta, quindi nel cloud e su tutti i telefoni.
(() => {
const e = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const numero = (t) => { let s = String(t || "").replace(/[^\d+]/g, "").replace(/(?!^)\+/g, ""); if (s.startsWith("00")) s = "+" + s.slice(2); if (s && !s.startsWith("+")) s = (/^39\d{9,10}$/.test(s) ? "+" : "+39") + s; return /^\+\d{8,15}$/.test(s) ? s : ""; };
const bello = (t) => numero(t).replace(/^\+39(3\d\d)(\d{3})(\d{3,4})$/, "+39 $1 $2 $3").replace(/^\+39(0\d+)$/, "+39 $1");
// solo indirizzi veri di WhatsApp, anche se si incolla tutto il messaggio d'invito
const gruppo = (x) => { const m = /(?:https?:\/\/)?(chat\.whatsapp\.com\/(?:invite\/)?[A-Za-z0-9_-]{10,60}|(?:www\.)?whatsapp\.com\/channel\/[A-Za-z0-9_-]{10,60})/i.exec(String(x || "")); return m ? "https://" + m[1] : ""; };
const eGruppo = (d) => d.tipo === "Gruppo";
const chat = (d, testo) => (numero(d.tel) ? `https://wa.me/${numero(d.tel).slice(1)}${testo ? "?text=" + encodeURIComponent(testo) : ""}` : "");
let fonte = () => [], stile = { link: "btnlike sm", tasto: "sm gd" };
const voci = () => { try { return fonte().filter((d) => (eGruppo(d) ? gruppo(d.link) : numero(d.tel))); } catch { return []; } };
const ordine = { "Il mio numero": 0, Gruppo: 1 };
const attrezzo = ({ avvisi = false } = {}) => ({
  id: "whatsapp", nome: "WhatsApp", icona: "💬", desc: "Numeri e gruppi, a un tocco", nuovo: "Aggiungi numero o gruppo",
  spiega: "Salva qui il tuo numero, quelli che usi di più e i gruppi. Per un gruppo: in WhatsApp apri il gruppo, tocca il nome, «Invita tramite link», copia e incolla qui.",
  campi: [{ k: "tipo", n: "Che cosa aggiungi", t: "scelta", opz: ["Numero", "Il mio numero", "Gruppo"] }, { k: "nome", n: "Nome", obb: 1, es: "Es. Fornitore shampoo" },
    { k: "tel", n: "Numero di telefono", t: "tel", es: "333 123 4567", se: (d) => !eGruppo(d) }, { k: "link", n: "Link d'invito del gruppo", es: "https://chat.whatsapp.com/…", se: eGruppo },
    ...(avvisi ? [{ k: "uso", n: "Dove lo vuoi", t: "scelta", opz: ["Solo in rubrica", "Anche per ordini e avvisi"] }] : [])],
  controlla: (v) => { if (eGruppo(v)) { v.link = gruppo(v.link); v.tel = ""; return v.link ? "" : "Incolla il link d'invito del gruppo WhatsApp."; } v.tel = bello(v.tel) || numero(v.tel); v.link = ""; return v.tel ? "" : "Controlla il numero: sembra incompleto."; },
  titolo: (d) => d.nome, sotto: (d) => [eGruppo(d) ? "Gruppo WhatsApp" : bello(d.tel), d.tipo === "Il mio numero" && "Il mio numero", d.uso === "Anche per ordini e avvisi" && "Compare negli avvisi del team"],
  ordina: (a, b) => (ordine[a.tipo] ?? 2) - (ordine[b.tipo] ?? 2) || String(a.nome).localeCompare(String(b.nome), "it"),
  filtri: { Numeri: (d) => !eGruppo(d), Gruppi: eGruppo },
  azioni: [{ n: "Scrivi", se: (d) => !eGruppo(d) && numero(d.tel), href: (d) => chat(d) }, { n: "Chiama", se: (d) => !eGruppo(d) && numero(d.tel), href: (d) => "tel:" + numero(d.tel) },
    { n: "Apri il gruppo", se: (d) => eGruppo(d) && gruppo(d.link), href: (d) => gruppo(d.link) }, { n: "Invita qualcuno", se: (d) => eGruppo(d) && gruppo(d.link), href: (d) => "https://wa.me/?text=" + encodeURIComponent(`Entra nel gruppo WhatsApp «${d.nome}»: ${gruppo(d.link)}`) }],
});
// pulsanti da mettere nelle pagine. Con un testo: ai numeri arriva già scritto, per i gruppi si copia e si incolla (WhatsApp non permette altro)
const pulsanti = (testo = "", soloAvvisi = false) => voci().filter((d) => !soloAvvisi || d.uso === "Anche per ordini e avvisi").sort((a, b) => (ordine[a.tipo] ?? 2) - (ordine[b.tipo] ?? 2)).map((d) => `<a class="${stile.link}" href="${e(eGruppo(d) ? gruppo(d.link) : chat(d, testo))}" ${eGruppo(d) && testo ? `data-copia="${e(testo)}"` : ""} target="_blank" rel="noopener noreferrer">${eGruppo(d) ? "👥" : d.tipo === "Il mio numero" ? "📱" : "💬"} ${e(d.nome)}</a>`).join("");
const riquadro = () => `<span data-rubrica style="display:contents">${pulsanti()}</span><button type="button" class="${stile.tasto}" data-cassetta="whatsapp">+ Numero o gruppo</button>`;
const aggiorna = () => { for (const x of document.querySelectorAll("[data-rubrica]")) { const h = pulsanti(x.dataset.testo || "", x.dataset.rubrica === "avvisi"); if (x.dataset.fatto !== h) { x.dataset.fatto = h; x.innerHTML = h; } } };
document.addEventListener("click", (ev) => { const a = ev.target.closest?.("a[data-copia]"); if (a) navigator.clipboard?.writeText(a.dataset.copia).then(() => window.toast?.("Messaggio copiato: incollalo nel gruppo"), () => {}); });
window.DamaRubrica = { attrezzo, pulsanti, riquadro, aggiorna, numero, gruppo, collega: (f, s) => { fonte = f; stile = { ...stile, ...s }; aggiorna(); } };
})();
