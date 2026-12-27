/* Dama Zampa: il listino vero (lo stesso della locandina), le tariffe dell'addestramento e la richiesta di appuntamento. */
import { readFileSync } from "node:fs";
import { dati, e, euro, ic, scrivi, type Pagina, type Sito } from "../comune.ts";

export const LISTINO = JSON.parse(readFileSync(new URL("../dati/listino.json", import.meta.url), "utf8")) as { taglie: { k: string; nome: string; razze: string[] }[]; peli: { k: string; nome: string; che: string }[]; pack: { k: string; che: string }[]; lezioni: Record<string, number>; ore: [number, number] };
/** come sulla locandina: si parte da 10 €, 10 in più per ogni taglia, per ogni pelo più lungo e per il Pack B */
export const prezzo = (t: number, p: number, b: boolean) => 10 * (t + 1) + 10 * p + (b ? 10 : 0);
const LOCANDINA = "https://app-production-4073aa21.up.railway.app/public/listino-zampa-stampa.pdf";

export const sito: Sito = {
  k: "zampa", via: "/zampa", css: "zampa", nome: "Dama Zampa", titolo: "Dama Zampa: toelettatura e addestramento per cani", tema: "#0c0d0b", largo: [900, 324],
  descr: "Toelettatura per ogni taglia, con il listino completo, e addestramento con istruttori cinofili ENCI. Scegli la razza e vedi subito il prezzo.",
  riga: '<img src="/m/zampa/riga.webp" alt="Dama Zampa Grooming" width="900" height="324">',
  voci: [["/zampa#prezzi", "Prezzi"], ["/zampa/listino", "Listino per razza"], ["/zampa#lezioni", "Addestramento"]], azione: ["/zampa#scrivi", "Appuntamento"],
};
const minuscolo = (s: string) => s[0].toLowerCase() + s.slice(1);

export function home(): Pagina {
  const L = LISTINO, durate = [30, 45, 60, 90];
  return {
    js: ["zampa"],
    corpo: `<section class="apri"><div class="dentro"><div class="testo"><h1>Profumato fuori, educato dentro</h1><p class="sotto">Toelettatura per ogni taglia e addestramento con istruttori cinofili ENCI.</p><div class="tasti"><a class="b primo grande" href="#prezzi">Quanto costa?</a><a class="b grande" href="#scrivi">Chiedi un appuntamento</a></div></div>
<img class="logo" src="/m/zampa/logo.webp" alt="Il logo di Dama Zampa: due toelettatori, un pastore tedesco e un gatto dentro un cerchio verde lime" width="1100" height="1100" fetchpriority="high"></div></section>
<section class="prezzi" id="prezzi"><div class="dentro"><h2>Quanto costa il suo bagno?</h2>
<form id="conto" action="/zampa/listino" method="get"><label class="cerca-razza"><span>Che razza è?</span><input id="razza" list="razze" autocomplete="off" placeholder="Labrador, barboncino, maltese…"><datalist id="razze">${L.taglie.flatMap((t) => t.razze.map((r) => `<option value="${e(r)}">${e(t.nome)}</option>`)).join("")}</datalist></label>
<fieldset class="cani"><legend>Oppure scegli la taglia</legend>${L.taglie.map((t, i) => `<label class="cane t-${t.k}"><input type="radio" name="taglia" value="${i}"${i === 2 ? " checked" : ""}><img src="/m/zampa/${t.k}.webp" alt="" height="380" width="${[424, 468, 493, 476, 495][i]}"><b>${e(t.nome)}</b><small>da ${euro(prezzo(i, 0, false))}</small></label>`).join("")}</fieldset>
<div class="scelte"><fieldset><legend>Il pelo</legend><div class="tre">${L.peli.map((p, i) => `<label><input type="radio" name="pelo" value="${i}"${i === 1 ? " checked" : ""}><span><b>${e(p.nome)}</b><small>${e(p.che)}</small></span></label>`).join("")}</div></fieldset>
<fieldset><legend>Il trattamento</legend><div class="due">${L.pack.map((p, i) => `<label><input type="radio" name="pack" value="${i}"${i === 0 ? " checked" : ""}><span><b>Pack ${p.k}</b><small>${e(p.che)}</small></span></label>`).join("")}</div></fieldset></div>
<div class="totale" aria-live="polite"><p id="dice">Taglia media, pelo medio, Pack A</p><strong id="tot">${euro(prezzo(2, 1, false))}</strong><a class="b primo" href="#scrivi" id="chiedi">Chiedi questo appuntamento</a></div></form>
<p class="nota">Sono prezzi di partenza: possono cambiare con la taglia effettiva, lo stato del mantello e il comportamento. Per i casi complessi si lavora a tempo, ${L.ore[0]}/${L.ore[1]} € l’ora. Il premio finale è compreso, salvo intolleranze.</p></div></section>
<section class="lezioni" id="lezioni"><div class="dentro"><div class="testo"><h2>A lezione di buone maniere</h2><p>Seduto, resta, richiamo, guinzaglio. Si parte dagli obiettivi che scegli tu e si segna ogni progresso, lezione dopo lezione.</p><img src="/m/zampa/addestramento.webp" alt="Un pastore tedesco con il fischietto dell’istruttore" width="640" height="640" loading="lazy"></div>
<table><caption>Prezzo per taglia e durata</caption><thead><tr><th scope="col">Taglia</th>${durate.map((d) => `<th scope="col">${d} min</th>`).join("")}</tr></thead><tbody>${L.taglie.map((t) => `<tr class="t-${t.k}"><th scope="row">${e(t.nome.replace(/^Taglia /, ""))}</th>${durate.map((d) => `<td>${euro((L.lezioni[t.k] * d) / 60)}</td>`).join("")}</tr>`).join("")}</tbody></table></div></section>
<section class="locandina"><div class="dentro"><a class="foglio" href="${LOCANDINA}"><img src="/m/zampa/listino.webp" alt="La locandina con il listino prezzi dei cani, taglia per taglia" width="620" height="877" loading="lazy"></a><div><h2>Il listino, tutto in un foglio</h2><p>Cento razze divise per taglia, con il prezzo per ogni pelo. Lo stampi in alta qualità o lo mandi a chi vuoi.</p><div class="tasti"><a class="b primo" href="${LOCANDINA}">${ic("scarica")}Scarica il PDF</a><a class="b" href="/zampa/listino">Leggilo qui</a></div></div></div></section>
${scrivi(sito, { titolo: "Chiedi un appuntamento", testo: "Dicci chi è il cane e quando ti va bene. Ti rispondiamo con il giorno e l’ora.", tasto: "Manda la richiesta", esempio: "Si chiama Birba, è una beagle. Mi andrebbe bene sabato mattina…", campi: `<label class="campo"><span>Che cosa ti serve</span><select name="cosa"><option>Toelettatura</option><option>Addestramento</option><option>Tutti e due</option></select></label><label class="campo"><span>Razza o taglia</span><input name="cane" maxlength="80" id="cane"></label>` })}
${dati("listino", { taglie: L.taglie, peli: L.peli.map((p) => p.nome), pack: L.pack.map((p) => p.k) })}`,
  };
}

export function listino(): Pagina {
  const L = LISTINO;
  return {
    titolo: "Listino della toelettatura per razza", descr: `Quanto costa la toelettatura del cane, taglia per taglia: ${L.taglie.map((t, i) => `${minuscolo(t.nome)} da ${euro(prezzo(i, 0, false))}`).join(", ")}.`, classe: "interna",
    corpo: `<section class="tabelle"><div class="dentro"><h1>Il listino, razza per razza</h1><p>Il Pack A comprende ${minuscolo(L.pack[0].che)} Il Pack B aggiunge la pulizia di orecchie e unghie.</p>${L.taglie.map((t, i) => `<article class="taglia t-${t.k}" id="${t.k}"><img src="/m/zampa/${t.k}.webp" alt="" width="${[424, 468, 493, 476, 495][i]}" height="380" loading="lazy"><div><h2>${e(t.nome)}</h2><table><thead><tr><th scope="col">Pelo</th><th scope="col">Pack A</th><th scope="col">Pack B</th></tr></thead><tbody>${L.peli.map((p, j) => `<tr><th scope="row">${e(p.nome)}</th><td>${euro(prezzo(i, j, false))}</td><td>${euro(prezzo(i, j, true))}</td></tr>`).join("")}</tbody></table><p>${t.razze.map(e).join(", ")}.</p></div></article>`).join("")}<p class="nota">Razze e taglie sono indicative: conta il cane vero, non il nome. Un cane non di razza va nella taglia che gli somiglia. I prezzi di partenza possono cambiare con lo stato del mantello e il comportamento.</p><a class="b primo grande" href="/zampa#scrivi">Chiedi un appuntamento</a></div></section>`,
  };
}
