/* Dama Sea Trade: la ricerca sui 173 pesci, la stagione, il controllo di freschezza e l'app per aste e ordini.
   I testi dei pesci arrivano dall'enciclopedia dell'app (strumenti/pesci.mjs). I prezzi restano nell'app. */
import { readFileSync } from "node:fs";
import { dati, e, ic, MESI, scrivi, type Pagina, type Sito } from "../comune.ts";

type Foto = { f: string; chi: string; lic: string; oss: number; w: number; a: number };
export type Pesce = { k: string; nome: string; altri: string; latino: string; fao: string; gruppo: string; sez: string; carta: string; foto: Foto[]; r: string[]; x: [string, string][]; q: string; t: string; z: string; c: string; u: string; n: string; s: number[] };
const leggi = (f: string) => JSON.parse(readFileSync(new URL("../dati/" + f, import.meta.url), "utf8"));
export const { sez: SEZ, pesci: PESCI } = leggi("pesci.json") as { sez: [string, string][]; pesci: Pesce[] };
const FRESCO = leggi("fresco.json") as { k: string; nome: string; es: string; d: string[][] }[];
const P = new Map(PESCI.map((p) => [p.k, p]));

export const sito: Sito = {
  k: "sea-trade", via: "/sea-trade", css: "trade", nome: "Dama Sea Trade", titolo: `Dama Sea Trade: aste, ordini e ${PESCI.length} pesci spiegati`, tema: "#0b2f96", largo: [760, 322], app: "https://dama-sea-trade.up.railway.app",
  descr: `Cerca un pesce e scopri come si riconosce, quando è di stagione e se è fresco: ${PESCI.length} specie con foto vere. E un’app per aste, ordini e conti.`,
  riga: '<img src="/m/sea-trade/riga.webp" alt="Dama Sea Trade" width="760" height="322">',
  voci: [["/sea-trade/pesci", "I pesci"], ["/sea-trade/fresco", "È fresco?"], ["/sea-trade#app", "L’app"]], azione: ["https://dama-sea-trade.up.railway.app", "Apri l’app"],
};

const meseOra = () => Number(new Date().toLocaleString("en-US", { month: "numeric", timeZone: "Europe/Rome" }));
const via = (p: Pesce) => `/sea-trade/pesci/${p.k}`;
const carta = (p: Pesce, pigra = true) => `<a class="pesce" href="${via(p)}" data-cerca="${e([p.nome, p.altri, p.latino].join(" ").toLowerCase())}" data-sez="${p.sez}">${p.carta ? `<img src="${p.carta}" alt="${e(p.nome)}" width="360" height="270"${pigra ? ' loading="lazy"' : ""} decoding="async">` : '<span class="senza" aria-hidden="true"></span>'}<b>${e(p.nome)}</b></a>`;
/** di stagione adesso: prima quelli che hanno pochi mesi buoni, che sono i più interessanti */
export const stagione = (m = meseOra()) => PESCI.filter((p) => p.carta && p.s.includes(m) && p.s.length <= 8).sort((a, b) => a.s.length - b.s.length || a.nome.localeCompare(b.nome, "it"));
const cerca = (id: string) => `<form class="cerca" action="/sea-trade/pesci" method="get" role="search" data-cerca-pesce><label class="nascosto" for="${id}">Cerca un pesce</label><input id="${id}" type="search" name="q" autocomplete="off" placeholder="Gallinella, totano, papalina…" enterkeyhint="search"><button class="b primo" type="submit" aria-label="Cerca">${ic("cerca", 26)}</button><div class="trovati" hidden></div></form>`;
const credito = (f: Foto) => `${f.oss ? `<a href="https://www.inaturalist.org/observations/${f.oss}" rel="noopener nofollow">` : ""}Foto ${!f.chi ? "libera" : /iNaturalist/.test(f.chi) ? "da iNaturalist" : "di " + e(f.chi)}, ${f.lic}${f.oss ? "</a>" : ""}, rimpicciolita`;

/** l'occhio del pesce nei quattro stati del regolamento: si muove con il cursore */
const OCCHIO = [["Extra", "Sporgente, pupilla nera e lucida. Appena pescato."], ["A", "Appena infossato, pupilla un po’ spenta. Ancora fresco."], ["B", "Piatto, con un velo sopra. Va cotto subito."], ["Da scartare", "Infossato al centro, pupilla grigia. Lascialo dov’è."]];
const occhio = () => `<div class="occhio" data-stato="0"><svg viewBox="0 0 320 320" role="img" aria-label="Un occhio di pesce"><circle class="o1" cx="160" cy="160" r="142"/><circle class="o2" cx="160" cy="160" r="112"/><circle class="o3" cx="160" cy="160" r="66"/><path class="o4" d="M118 122a62 62 0 0 1 40-26"/><circle class="o5" cx="190" cy="134" r="15"/><circle class="velo" cx="160" cy="160" r="112"/></svg></div>`;

export function home(): Pagina {
  const m = meseOra(), st = stagione(m).slice(0, 14);
  return {
    js: ["trade"],
    corpo: `<section class="apri"><div class="dentro"><div class="testo"><h1>Il pesce, senza sorprese</h1><p class="sotto">Cerca una specie: come si riconosce, quando è di stagione, se è fresca.</p>${cerca("q")}<p class="oppure"><a href="/sea-trade/pesci">Tutte le ${PESCI.length} specie</a></p></div><img class="lampuga" src="/m/sea-trade/lampuga.webp" alt="La lampuga del logo che salta fuori dall’acqua" width="1074" height="962" fetchpriority="high"></div><div class="mare" aria-hidden="true"><i></i><i></i><i></i></div></section>
<section class="stagione"><div class="dentro"><h2>Di stagione a ${MESI[m - 1]}</h2></div><div class="striscia" tabindex="0" role="group" aria-label="Pesci di stagione">${st.map((p, i) => carta(p, i > 4)).join("")}</div></section>
<section class="fresco" id="fresco"><div class="dentro">${occhio()}<div><h2>Guardalo negli occhi</h2><p>L’occhio è il primo segno: più passa il tempo, più si spegne. Muovi il cursore.</p><input type="range" min="0" max="3" step="1" value="0" id="giorni" aria-label="Freschezza, da appena pescato a da scartare"><p class="voto" id="voto" aria-live="polite"><b>${OCCHIO[0][0]}</b><span>${OCCHIO[0][1]}</span></p><a class="b" href="/sea-trade/fresco">Fai il controllo completo</a></div></div></section>
<section class="app" id="app"><div class="dentro"><div class="testa"><h2>L’asta parte. Tu sai già dove fermarti.</h2><p>Segni gli ordini dei clienti, anche incollandoli da WhatsApp: l’app fa i conti e ti dice fino a che prezzo salire.</p><a class="b primo grande" href="${sito.app}">Apri l’app</a></div>
<figure><img src="/m/sea-trade/schermata-2.webp" alt="La pagina delle aste con il prezzo massimo per ogni lotto" width="600" height="1298" loading="lazy"><figcaption>Il prezzo massimo di ogni lotto</figcaption></figure><figure><img src="/m/sea-trade/schermata-1.webp" alt="La giornata con ordini, incassi e prossima asta" width="600" height="1298" loading="lazy"><figcaption>La giornata a colpo d’occhio</figcaption></figure><figure><img src="/m/sea-trade/schermata-3.webp" alt="La scheda dell’orata con la foto e i segni per riconoscerla" width="600" height="1298" loading="lazy"><figcaption>Una scheda per ogni pesce</figcaption></figure></div></section>
${scrivi(sito, { titolo: "Compri o vendi pesce?", testo: "Raccontaci come lavori: ti diciamo se l’app fa per te e ti aiutiamo a partire.", tasto: "Manda il messaggio", esempio: "Ho una pescheria e compro all’asta di…" })}
${dati("occhio-dati", OCCHIO)}`,
  };
}

export function elenco(q: string): Pagina {
  const m = meseOra();
  return {
    titolo: `${PESCI.length} pesci, crostacei e molluschi`, descr: "L’elenco completo: pesci, gamberi, calamari e conchiglie, ognuno con foto vere, segni per riconoscerlo, stagione e cucina.", js: ["trade"], classe: "interna",
    corpo: `<section class="elenco"><div class="dentro"><h1>Che pesce cerchi?</h1>${cerca("q2").replace('type="search"', `type="search" value="${e(q)}"`)}<nav class="gruppi" aria-label="Gruppi">${SEZ.map(([k, n]) => `<a href="#${k}">${e(n)}</a>`).join("")}</nav><p class="niente" hidden>Non l’ho trovato. Prova con un altro nome, o con quello che si usa dalle tue parti.</p>${SEZ.map(([k, n]) => `<section class="sez" id="${k}"><h2>${e(n)}</h2><div class="griglia">${PESCI.filter((p) => p.sez === k).map((p) => carta(p)).join("")}</div></section>`).join("")}</div></section>${dati("ora", { m })}`,
  };
}

const TIPO = (p: Pesce) => (p.sez === "azzurro" || p.sez === "tonni" ? "azzurro" : p.sez === "squali" ? "squali" : p.gruppo === "crostacei" ? "crostacei" : p.sez === "cefalopodi" ? "molluschi" : p.gruppo === "molluschi" || p.sez === "altro" ? "conchiglie" : "pesce");
export function pesce(k: string): Pagina | null {
  const p = P.get(k); if (!p) return null;
  const m = meseOra(), sez = SEZ.find((s) => s[0] === p.sez)![1], [buona, male] = (() => { const i = p.q.search(/Da scartare/); return i > 0 ? [p.q.slice(0, i).trim(), p.q.slice(i).trim()] : [p.q, ""]; })();
  return {
    titolo: `${p.nome}: come si riconosce, stagione e cucina`, descr: `${p.nome} (${p.latino}). ${p.r.slice(0, 2).join(". ")}. ${p.t ? "Taglie: " + p.t + "." : ""}`.slice(0, 290), img: p.foto[0]?.f, classe: "interna",
    corpo: `<article class="scheda"><div class="dentro"><p class="torna"><a href="/sea-trade/pesci#${p.sez}">${ic("sx", 18)}${e(sez)}</a></p>
<header><h1>${e(p.nome)}</h1><p class="latino" lang="la">${e(p.latino)}</p>${p.altri ? `<p>Si chiama anche ${e(minuscolo(p.altri))}.</p>` : ""}</header>
${p.foto.length ? `<div class="foto n${p.foto.length}">${p.foto.map((f, i) => `<figure><img src="${f.f}" alt="${e(p.nome)}${i ? ", altra foto" : ""}" width="${f.w}" height="${f.a}"${i ? ' loading="lazy"' : ' fetchpriority="high"'}><figcaption>${credito(f)}</figcaption></figure>`).join("")}</div>` : ""}
<div class="corpo"><section><h2>Come si riconosce</h2><ul class="segni">${p.r.map((x) => `<li>${e(x)}</li>`).join("")}</ul></section>
<section class="qualita"><h2>È buono?</h2><p class="si">${ic("ok")}<span>${e(buona)}</span></p>${male ? `<p class="no">${ic("no")}<span>${e(male)}</span></p>` : ""}<a class="b" href="/sea-trade/fresco?tipo=${TIPO(p)}">Fai il controllo completo</a></section>
${p.x.length ? `<section class="simili"><h2>Non confonderlo con</h2><ul>${p.x.map(([q, d]) => { const o = P.get(q)!; return `<li><a href="${via(o)}">${o.carta ? `<img src="${o.carta}" alt="" width="360" height="270" loading="lazy">` : ""}<span><b>${e(o.nome)}</b>${e(d)}.</span></a></li>`; }).join("")}</ul></section>` : ""}
<section><h2>Quando</h2><ol class="mesi">${MESI.map((n, i) => `<li class="${p.s.includes(i + 1) ? "si" : ""}${i + 1 === m ? " ora" : ""}"><abbr title="${n}${p.s.includes(i + 1) ? ", di stagione" : ""}">${n.slice(0, 3)}</abbr></li>`).join("")}</ol><p>${p.s.length === 12 ? "Si trova tutto l’anno." : p.s.includes(m) ? `${MESI[m - 1][0].toUpperCase() + MESI[m - 1].slice(1)} è uno dei suoi mesi.` : `A ${MESI[m - 1]} non è nel suo momento migliore.`}</p></section>
<section><h2>Taglie e provenienza</h2><p>${e(p.t)}.</p><p>${e(p.z)}.</p>${p.fao ? `<p class="fao">Codice FAO <b>${p.fao}</b></p>` : ""}</section>
<section><h2>In cucina</h2><p>${e(p.c)}.</p>${p.n ? `<p>${e(p.n)}</p>` : ""}</section></div>
${p.u ? `<blockquote class="curioso"><p>${e(p.u)}</p></blockquote>` : ""}
<p class="invito-app">All’asta e al banco ti serve anche il prezzo? <a href="${sito.app}">Nell’app ci sono i prezzi indicativi, con la fonte e il mese.</a></p></div></article>`,
  };
}
const minuscolo = (s: string) => s[0].toLowerCase() + s.slice(1);

export function fresco(tipo: string): Pagina {
  const t = FRESCO.find((x) => x.k === tipo) || FRESCO[0];
  return {
    titolo: `È fresco? Il controllo per ${minuscolo(t.nome)}`, descr: "Guarda, tocca e annusa: poche domande e sai se il pesce è Extra, A, B o da scartare. I gradi sono quelli del Regolamento (CE) 2406/96.", js: ["trade"], classe: "interna",
    corpo: `<section class="controllo"><div class="dentro"><h1>È fresco?</h1><p>Scegli che cosa hai davanti, poi rispondi guardando, toccando e annusando.</p><nav class="gruppi" aria-label="Che cosa hai davanti">${FRESCO.map((x) => `<a href="/sea-trade/fresco?tipo=${x.k}"${x === t ? ' aria-current="page"' : ""}>${e(x.nome)}</a>`).join("")}</nav>
<form id="quiz" data-domande="${t.d.length}">${t.d.map(([, dom, ...r], i) => `<fieldset><legend>${e(dom)}</legend>${r.map((x, j) => (x ? `<label class="g${3 - j}"><input type="radio" name="d${i}" value="${3 - j}"><span>${e(x)}</span></label>` : "")).join("")}</fieldset>`).join("")}</form>
<div class="esito-f" id="esito" aria-live="polite"><p>Rispondi ad almeno due domande.</p></div>
<div class="gradi"><h2>I quattro gradi</h2><dl><dt class="g3">Extra</dt><dd>Appena pescato, senza un difetto.</dd><dt class="g2">A</dt><dd>Fresco, con qualche segno leggero.</dd><dt class="g1">B</dt><dd>Si può vendere, ma ha perso qualità.</dd><dt class="g0">Da scartare</dt><dd>Non si vende.</dd></dl><p>Le categorie sono quelle del Regolamento (CE) 2406/96. Questo voto è un aiuto: decide chi ha il pesce in mano.</p></div></div></section>`,
  };
}

export function crediti(): Pagina {
  const per = new Map<string, number>(); for (const p of PESCI) for (const f of p.foto) { const k = `${f.chi || "Autore non indicato"}|${f.lic}`; per.set(k, (per.get(k) || 0) + 1); }
  const l = [...per].map(([k, n]) => [...k.split("|"), n] as [string, string, number]).sort((a, b) => b[2] - a[2] || a[0].localeCompare(b[0], "it")), tot = l.reduce((n, x) => n + x[2], 0);
  return {
    titolo: "Chi ha fatto le foto", descr: `Gli autori delle ${tot} foto dei pesci e le loro licenze.`, classe: "interna", indice: false,
    corpo: `<section class="crediti"><div class="dentro"><h1>Chi ha fatto le foto</h1><p>Le ${tot} foto sono state scattate da ${l.length} persone e pubblicate su iNaturalist con una licenza libera. Le abbiamo solo rimpicciolite. In ogni scheda il nome dell’autore porta all’osservazione originale.</p><ul>${l.map(([a, b, n]) => `<li><b>${e(a)}</b> ${e(b)}, ${n} ${n === 1 ? "foto" : "foto"}</li>`).join("")}</ul></div></section>`,
  };
}
