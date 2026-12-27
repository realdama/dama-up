/* Dama Group: la scacchiera con una pedina per ogni marchio, l'elenco e le regole uguali per tutti. */
import { MARCHI, dati, e, ic, scrivi, type Pagina, type Sito } from "../comune.ts";

const NUMERI = ["zero", "un", "due", "tre", "quattro", "cinque", "sei", "sette", "otto", "nove", "dieci", "undici", "dodici", "tredici", "quattordici", "quindici", "sedici"];
const quanti = NUMERI[MARCHI.length] || String(MARCHI.length), Quanti = quanti[0].toUpperCase() + quanti.slice(1);

export const sito: Sito = {
  k: "gruppo", via: "/", css: "gruppo", nome: "Dama Group", titolo: `Dama Group: ${quanti} marchi, una sola Dama`, tema: "#ff6d00", largo: [760, 178],
  descr: `App, siti e negozi di proprietà di Dama Group: ${MARCHI.slice(0, 5).map((m) => m.nome).join(", ")} e gli altri marchi del gruppo.`,
  riga: '<img src="/m/gruppo/riga.webp" alt="Dama Group" width="760" height="178">',
  voci: [["/#marchi", "I marchi"], ["/#regole", "Le regole della casa"]], azione: ["#scrivi", "Scrivici"],
};

const vai = (m: (typeof MARCHI)[number]) => m.sito || m.app!;
const tasti = (m: (typeof MARCHI)[number]) => [m.sito ? `<a class="b" href="${m.sito}">Vai al sito</a>` : "", m.app ? `<a class="b${m.sito ? "" : " pieno"}" href="${m.app}">${m.tasto || "Apri l’app"}</a>` : ""].join("");

/** una pedina per marchio: i posti sulle caselle scure li dà il foglio di stile, 8×4 sullo schermo largo e 4×8 sul telefono */
const scacchiera = () => `<ul class="scacchiera" id="scacchiera">${MARCHI.map((m) => `<li><a href="#m-${m.k}" data-pedina="${m.k}"><img src="/m/icone/${m.k}.webp" alt="${e(m.nome)}" width="112" height="112"></a></li>`).join("")}</ul>`;

const REGOLE: [string, string][] = [
  ["Un profilo a testa", "Ognuno entra con il suo PIN o la sua password. Quello che fai resta con il tuo nome."],
  ["I dati non stanno sul telefono", "Cambi telefono, entri, e ritrovi tutto dov’era."],
  ["Si aggiornano da sole", "Non devi scaricare niente: la volta dopo apri già la versione nuova."],
  ["Niente pubblicità", "Non vendiamo dati e non seguiamo quello che fai altrove."],
  ["Dama Shield fa la guardia", "Lo stesso scudo protegge ogni app da accessi sospetti e link pericolosi."],
  ["Te ne vai quando vuoi", "Elimini il tuo profilo da solo, dal telefono, con tutto quello che c’è dentro."],
];

export function home(): Pagina {
  const gruppi = [...new Set(MARCHI.map((m) => m.gruppo))];
  return {
    js: ["gruppo"], ld: { "@context": "https://schema.org", "@type": "Organization", name: "Dama Group", brand: MARCHI.map((m) => ({ "@type": "Brand", name: m.nome })) },
    corpo: `<section class="apri"><div class="dentro">
<div class="testo"><h1>${Quanti} marchi, una sola Dama</h1><p class="sotto">App, siti e negozi per il lavoro, la casa e il tempo libero.</p><div class="tasti"><a class="b primo grande" href="#marchi">Guarda i marchi</a><a class="b grande" href="#scrivi">Scrivici</a></div></div>
<div class="gioco"><img class="mr" src="/m/gruppo/mr-dama.webp" alt="Mr Dama, il personaggio del gruppo, con otto tessere colorate in mano" width="908" height="1000" fetchpriority="high">${scacchiera()}
<div class="mossa" id="mossa" aria-live="polite"><p>Tocca una pedina e scopri chi è.</p></div></div></div></section>
<section class="marchi" id="marchi"><div class="dentro"><h2>Tocca a te scegliere</h2>${gruppi.map((g) => `<div class="fila"><h3>${e(g)}</h3><ul>${MARCHI.filter((m) => m.gruppo === g).map((m) => `<li id="m-${m.k}" style="--c:${m.colore};--s:${m.su}"><a class="grande" href="${vai(m)}"><img src="/m/icone/${m.k}.webp" alt="" width="96" height="96" loading="lazy" decoding="async"><span><b>${e(m.nome)}</b><span>${e(m.per)}</span></span>${ic("dx", 28)}</a></li>`).join("")}</ul></div>`).join("")}</div></section>
<section class="regole" id="regole"><div class="dentro"><h2>Le regole della casa</h2><p>Valgono per tutte le app del gruppo, dalla prima all’ultima.</p><ol>${REGOLE.map(([t, x]) => `<li><h3>${e(t)}</h3><p>${e(x)}</p></li>`).join("")}</ol></div></section>
${scrivi(sito, { titolo: "La prossima mossa è tua", testo: "Un’app per il tuo lavoro, una domanda, una proposta: scrivi due righe e ti rispondiamo.", tasto: "Manda il messaggio", esempio: "Ciao, vorrei sapere se…" })}
${dati("marchi-dati", MARCHI.map((m) => ({ k: m.k, nome: m.nome, riga: m.riga, per: m.per, c: m.colore, s: m.su, tasti: tasti(m) })))}`,
  };
}
