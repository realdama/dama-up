// Dama Home · gli animali di casa: schede, giornata da spuntare, salute, peso, spese, ricordi, documenti
import { S, $, e, n, ic, api, avviso, mem, persona, giorno, ora, dataB, prepara, grezzo, vibra, visibili } from "./base.js?v=__BUILD__";
import * as G from "./foglio.js?v=__BUILD__";
import { testa, piu, vuoto, osp } from "./viste.js?v=__BUILD__";
import { piastrella } from "./casa.js?v=__BUILD__";
import { ritaglia, TINTE } from "./persone.js?v=__BUILD__";
import { MUSO } from "./musi.js?v=__BUILD__";

/* quello che serve da app.js: fai (manda al server o in coda), disegna, vai (cambia linguetta senza tornare in cima) */
let D = {}; export const usaAnimali = (x) => { D = x; };

export const SPECIE = { cane: "Cane", gatto: "Gatto", coniglio: "Coniglio", uccello: "Uccellino", pesce: "Pesce", roditore: "Roditore", tartaruga: "Tartaruga", cavallo: "Cavallo", altro: "Altro" };
const GIRO = { pappa: ["utensils", "Pappa"], acqua: ["droplets", "Acqua"], passeggiata: ["footprints", "Passeggiata"], pulizia: ["broom", "Pulizia"], medicina: ["pill", "Medicina"], gioco: ["volleyball", "Gioco"], spazzola: ["brush", "Spazzola"], altro: ["paw-print", "Altro"] };
const CURE = { vaccino: ["syringe", "Vaccino"], antiparassitario: ["bug", "Antiparassitario"], farmaco: ["pill", "Medicina"], visita: ["stethoscope", "Visita"], toelettatura: ["scissors", "Toelettatura"], igiene: ["bath", "Bagno e unghie"], altro: ["heart-pulse", "Altro"] };
const SPESE = { cibo: ["bone", "Cibo"], veterinario: ["stethoscope", "Veterinario"], farmaci: ["pill", "Medicine"], toelettatura: ["scissors", "Toelettatura"], accessori: ["shopping-bag", "Accessori"], altro: ["paw-print", "Altro"] };
const OGNI = [["", "Non si ripete"], ["giorno", "Ogni giorno"], ["settimana", "Ogni settimana"], ["2settimane", "Ogni 2 settimane"], ["mese", "Ogni mese"], ["2mesi", "Ogni 2 mesi"], ["3mesi", "Ogni 3 mesi"], ["6mesi", "Ogni 6 mesi"], ["anno", "Ogni anno"]];
const PAPPE = [["Pappa della mattina", "pappa", "08:00"], ["Pappa della sera", "pappa", "19:30"], ["Acqua fresca", "acqua", ""]];
/* idee con un tocco, secondo l'animale */
const IDEE = {
  cane: [["Passeggiata della mattina", "passeggiata", "07:30"], ["Pappa della mattina", "pappa", "08:00"], ["Passeggiata del pomeriggio", "passeggiata", "17:00"], ["Pappa della sera", "pappa", "19:30"], ["Passeggiata della sera", "passeggiata", "22:00"], ["Acqua fresca", "acqua", ""]],
  gatto: [...PAPPE, ["Pulire la lettiera", "pulizia", "20:00"], ["Giocare un po'", "gioco", ""]],
  coniglio: [["Fieno e verdura", "pappa", "08:00"], ["Acqua fresca", "acqua", ""], ["Pulire la gabbia", "pulizia", ""], ["Un giro fuori dalla gabbia", "gioco", "18:00"]],
  uccello: [["Semi e frutta", "pappa", "08:00"], ["Acqua fresca", "acqua", ""], ["Pulire la gabbia", "pulizia", ""]],
  pesce: [["Mangime", "pappa", "08:30"], ["Guardare filtro e temperatura", "pulizia", ""]],
  roditore: [["Mangime e verdura", "pappa", "19:00"], ["Acqua fresca", "acqua", ""], ["Pulire la gabbia", "pulizia", ""]],
  tartaruga: [["Verdura fresca", "pappa", "10:00"], ["Acqua pulita", "acqua", ""], ["Controllare la lampada", "pulizia", ""]],
  cavallo: [["Fieno della mattina", "pappa", "07:00"], ["Fieno della sera", "pappa", "18:30"], ["Acqua pulita", "acqua", ""], ["Pulire il box", "pulizia", ""], ["Spazzola e zoccoli", "spazzola", ""]],
  altro: PAPPE,
};
const IDEE_SALUTE = [["Vaccino", "vaccino", "anno"], ["Antiparassitario", "antiparassitario", "mese"], ["Visita di controllo", "visita", "anno"], ["Toelettatura", "toelettatura", "2mesi"], ["Taglio delle unghie", "igiene", "mese"], ["Medicina", "farmaco", "giorno"]];
const RAZZE = "Meticcio,Labrador,Golden Retriever,Pastore Tedesco,Pastore Maremmano,Border Collie,Barboncino,Maltese,Maltipoo,Shih Tzu,Bichon Frisé,Volpino Italiano,Volpino di Pomerania,Chihuahua,Bassotto,Jack Russell Terrier,Yorkshire Terrier,West Highland White Terrier,Carlino,Bouledogue Francese,Bulldog Inglese,Beagle,Cocker Spaniel,Cavalier King Charles Spaniel,Setter Inglese,Setter Irlandese,Bracco Italiano,Spinone Italiano,Lagotto Romagnolo,Segugio Italiano,Cane Corso,Boxer,Rottweiler,Dobermann,Husky Siberiano,Akita,Shiba Inu,Australian Shepherd,Pinscher,Levriero Italiano,Dalmata,Pitbull,Amstaff,Europeo,Siamese,Persiano,Maine Coon,Ragdoll,British Shorthair,Scottish Fold,Bengala,Sphynx,Norvegese delle Foreste,Certosino,Sacro di Birmania".split(",");

/* ---- parole e numeri ---- */
const lui = (a) => a.sesso !== "f", oa = (a) => (lui(a) ? "o" : "a");
const euro = (x) => (x ? n(x, 2) + (Number.isInteger(+x) ? "" : (+x).toFixed(2).endsWith("0") ? "0" : "") : "0") + " €";
const pesoB = (x) => (x < 1 ? n(x * 1000, 0) + " g" : n(x, 2) + " kg");
const pesoG = (x) => pesoB(x).replace(/ (\S+)$/, ' <small class="unita">$1</small>'); // in grande: il numero spicca, l'unità resta piccola
export const elencoB = (l) => (l.length < 2 ? l[0] || "" : l.slice(0, -1).join(", ") + " e " + l.at(-1));
/** «ieri», «oggi», oppure «il 3 marzo», «l'8 marzo» */
const ilG = (d, corta) => { const b = dataB(d, corta); return /^(oggi|ieri|domani)$/.test(b) ? b : /^(8|11)\b/.test(b) ? "l'" + b : "il " + b; };
const aG = (d) => "a" + ilG(d).replace(/^il /, "l ").replace(/^l'/, "ll'").replace(/^(oggi|ieri|domani)$/, " $1");
export function eta(nascita, g = giorno()) {
  if (!nascita || nascita > g) return ""; const m = (+g.slice(0, 4) - +nascita.slice(0, 4)) * 12 + (+g.slice(5, 7) - +nascita.slice(5, 7)) - (g.slice(8) < nascita.slice(8) ? 1 : 0), a = Math.floor(m / 12);
  if (m < 1) { const s = Math.floor((Date.parse(g) - Date.parse(nascita)) / 6048e5); return s < 1 ? "appena nato" : s === 1 ? "1 settimana" : `${s} settimane`; }
  return m < 12 ? `${m} ${m === 1 ? "mese" : "mesi"}` : `${a} ${a === 1 ? "anno" : "anni"}${m % 12 && a < 3 ? ` e ${m % 12} ${m % 12 === 1 ? "mese" : "mesi"}` : ""}`;
}
const etaDi = (a) => { const x = eta(a.nascita); return x === "appena nato" ? "appena nat" + oa(a) : x; };
const natoOggi = (a) => a.nascita && a.nascita < giorno() && a.nascita.slice(5) === giorno().slice(5);
export const chiE = (a) => [a.razza || (a.specie !== "altro" ? SPECIE[a.specie] : ""), etaDi(a)].filter(Boolean).join(", ");
const nomeDi = (id) => { const p = id && persona(id); return !p ? "" : p.id === S.io.id ? "te" : p.nome.split(" ")[0]; };
/** La faccia dell'animale: la sua foto, oppure il musetto disegnato sul suo colore. */
export const muso = (a, cl = "") => `<span class="ava an ${cl}" style="background-color:${e(a?.tinta || TINTE[0])}">${a?.foto ? `<img src="/api/media/${e(a.foto)}" alt="" loading="lazy">` : `<svg viewBox="-10 -10 140 140" aria-hidden="true">${MUSO[a?.specie] || MUSO.altro}</svg>`}</span>`;

/* ---- chi c'è e cosa serve ---- */
const tutti = () => S.stato.animali || [], vivi = () => tutti().filter((a) => a.stato !== "ricordo");
const uno = (id) => tutti().find((a) => a.id === id || a.id === mem.leggi("codaId", {})[id]);
const CASSETTI = { giro: "giro", cura: "cure", peso: "pesi", spesa: "spese", diario: "diario", documento: "documenti" };
function trova(id) { const vero = mem.leggi("codaId", {})[id]; for (const a of tutti()) for (const [tipo, k] of Object.entries(CASSETTI)) { const r = a[k]?.find((x) => x.id === id || x.id === vero); if (r) return { a, r, tipo }; } return null; }
const fatto = (r) => r.fatto?.g === giorno();
const daVedere = (c) => !c.fatto && c.giorno, tardi = (c) => daVedere(c) && c.giorno < giorno(), entro = (c, gg) => daVedere(c) && c.giorno <= giorno(Date.now() + gg * 864e5);
/** quello che manca oggi, di tutti gli animali: prima quello con un orario */
function daOggi(l = vivi()) {
  return l.flatMap((a) => [...a.giro.filter((r) => !fatto(r)).map((r) => ({ a, r, tipo: "giro" })), ...a.cure.filter((c) => entro(c, 0)).map((r) => ({ a, r, tipo: "cura" }))]).sort((x, y) => (x.r.ora || "99").localeCompare(y.r.ora || "99"));
}
const riga = ({ a, r, tipo }, muso_) => (tipo === "giro" ? rigaGiro(a, r, muso_) : rigaCura(a, r, muso_));

function rigaGiro(a, r, conMuso) {
  const f = fatto(r), p = f && nomeDi(r.fatto.uid), tocca = r.chi && nomeDi(r.chi), scaduta = !f && r.ora && r.ora < ora(Date.now());
  const sotto = f ? `Fatto alle ${ora(r.fatto.ts)}${p ? " da " + e(p) : ""}` : [conMuso ? e(a.nome) : "", r.ora ? (scaduta ? `<span class="eti am">era alle ${e(r.ora)}</span>` : "alle " + e(r.ora)) : "in giornata", tocca ? "tocca a " + e(tocca) : "", r.attesa ? "parte appena torna la rete" : ""].filter(Boolean).join(", ");
  const dentro = `<b>${e(r.nome)}</b><small>${sotto}</small>`;
  return `<div class="${f ? "fatta" : ""}"><button class="tacca" role="checkbox" aria-checked="${f}" data-a="an-fatto" data-id="${e(r.id)}" aria-label="Segna come fatto: ${e(r.nome)}, ${e(a.nome)}">${ic("check")}</button>${osp() ? `<span class="sp">${dentro}</span>` : `<button class="sp" data-a="an-riga" data-id="${e(r.id)}">${dentro}</button>`}${conMuso ? muso(a, "s") : ic(GIRO[r.genere]?.[0] || "paw-print", "fr")}</div>`;
}
function rigaCura(a, c, conMuso) {
  const f = !!c.fatto, ogni = OGNI.find((o) => o[0] === c.ogni && o[0])?.[1].toLowerCase();
  const sotto = [conMuso ? e(a.nome) : "", f ? "fatto " + ilG(c.fatto) : !c.giorno ? "scegli una data" : tardi(c) ? `<span class="eti no">era per ${ilG(c.giorno, 1)}</span>` : ilG(c.giorno), !f && c.ora ? "alle " + e(c.ora) : "", ogni || "", c.attesa ? "parte appena torna la rete" : ""].filter(Boolean).join(", "), dentro = `<b>${e(c.nome)}</b><small>${sotto[0].toUpperCase() + sotto.slice(1)}${c.note ? `<br>${e(c.note.slice(0, 90))}` : ""}</small>`;
  return `<div class="${f ? "fatta" : ""}"><button class="tacca" role="checkbox" aria-checked="${f}" data-a="an-fatto" data-id="${e(c.id)}" aria-label="Segna come fatto: ${e(c.nome)}, ${e(a.nome)}">${ic("check")}</button>${osp() ? `<span class="sp">${dentro}</span>` : `<button class="sp" data-a="an-riga" data-id="${e(c.id)}">${dentro}</button>`}${conMuso ? muso(a, "s") : ic(CURE[c.genere]?.[0] || "heart-pulse", "fr")}</div>`;
}

/* ================= pagina con tutti gli animali ================= */
export function vistaAnimali(q) {
  const [id, quale] = (q || "").split("/"); if (id) { const a = uno(id); return a ? unaScheda(a, quale) : testa("Animali", "animali") + vuoto("paw-print", "Questa scheda non c'è più", "Forse qualcuno in famiglia l'ha tolta."); }
  const l = vivi(), via_ = tutti().filter((a) => a.stato === "ricordo"), app = visibili().filter((d) => d.tipo === "animali"), osp_ = osp();
  const apparecchi = app.length ? `<div class="titoletto"><h2>Ciotole e apparecchi</h2></div><div class="griglia">${app.map(piastrella).join("")}</div>` : "";
  if (!l.length) return testa("Animali") + (osp_ ? vuoto("paw-print", "Nessuna scheda per te", "Qui trovi gli animali che la famiglia ti affida.") : `<div class="fumetto">Chi vive con voi? Scegli il tipo e gli prepariamo la scheda: foto, pappa, passeggiate, vaccini, peso e spese. La vede tutta la famiglia.</div>${scegliSpecie()}`) + ricordo(via_) + apparecchi;
  const giro = l.flatMap((a) => a.giro.map((r) => ({ a, r, tipo: "giro" }))).sort((x, y) => (x.r.ora || "99").localeCompare(y.r.ora || "99")), oggi = [...l.flatMap((a) => a.cure.filter((c) => entro(c, 0)).map((r) => ({ a, r, tipo: "cura" }))), ...giro], poi = l.flatMap((a) => a.cure.filter((c) => daVedere(c) && !entro(c, 0) && entro(c, 60)).map((r) => ({ a, r, tipo: "cura" }))).sort((x, y) => x.r.giorno.localeCompare(y.r.giorno)).slice(0, 6), feste = l.filter(natoOggi);
  const mancano = oggi.filter((x) => x.tipo === "cura" || !fatto(x.r)), fatte = oggi.filter((x) => x.tipo === "giro" && fatto(x.r));
  return testa("Animali", "altro", osp_ ? "" : piu("an-nuovo", "Aggiungi un animale")) + feste.map((a) => `<a class="nota riga" href="#animali/${e(a.id)}" style="text-decoration:none">${ic("cake")}<span class="sp"><b>Oggi ${e(a.nome)} compie ${etaDi(a)}.</b> Tanti auguri!</span></a>`).join("") + `<div class="bestie">${l.map(tessera).join("")}</div>
  ${oggi.length ? `<div class="titoletto"><h2>Oggi</h2>${mancano.length ? "" : '<span class="eti ok">tutto fatto</span>'}</div><div class="lista">${[...mancano, ...fatte].map((x) => riga(x, l.length > 1)).join("")}</div>` : osp_ ? "" : `<div class="box centro" style="margin-top:20px"><p>Pappa, passeggiate, lettiera: aggiungi quello che fate ogni giorno. Chi lo fa lo spunta, così nessuno dà la pappa due volte.</p><a class="bot pieno" style="margin-top:14px" href="#animali/${e(l[0].id)}">${ic("plus")}Prepara la giornata</a></div>`}
  ${poi.length ? `<div class="titoletto"><h2>Prossime date</h2></div><div class="lista">${poi.map((x) => riga(x, l.length > 1)).join("")}</div>` : ""}${apparecchi}${ricordo(via_)}`;
}
const scegliSpecie = () => `<div class="bestie tipi">${Object.entries(SPECIE).map(([k, t], i) => `<button data-a="an-nuovo" data-specie="${k}" style="--t:${TINTE[i % TINTE.length]}">${muso({ specie: k, tinta: TINTE[i % TINTE.length] }, "m")}<b>${t}</b></button>`).join("")}</div>`;
const ricordo = (l) => (l.length ? `<div class="titoletto"><h2>Sempre nei ricordi</h2></div><div class="persone">${l.map((a) => `<a class="persona" href="#animali/${e(a.id)}">${muso(a, "g")}<b>${e(a.nome)}</b></a>`).join("")}</div>` : "");
function tessera(a) {
  const k = daOggi([a]).length, r = a.cure.filter(tardi).length, prossima = a.cure.filter(daVedere).sort((x, y) => x.giorno.localeCompare(y.giorno))[0];
  const eti = r ? `<span class="eti no">${r === 1 ? "una cosa in ritardo" : r + " cose in ritardo"}</span>` : k ? `<span class="eti am">${k === 1 ? "una cosa da fare" : k + " cose da fare"}</span>` : a.giro.length ? '<span class="eti ok">oggi tutto fatto</span>' : "";
  return `<a class="bestia" href="#animali/${e(a.id)}" style="--t:${e(a.tinta || TINTE[0])}">${muso(a, "g")}<span class="dati"><b>${e(a.nome)}</b><small>${e(chiE(a))}</small>${eti}${!k && prossima ? `<small>${e(prossima.nome)} ${ilG(prossima.giorno, 1)}</small>` : ""}</span></a>`;
}

/* ================= la scheda di un animale ================= */
const LINGUETTE = [["oggi", "Oggi", "calendar-check"], ["salute", "Salute", "stethoscope"], ["peso", "Peso", "weight"], ["spese", "Spese", "euro"], ["ricordi", "Ricordi", "camera"], ["scheda", "Scheda", "id-card"]];
function unaScheda(a, quale) {
  const passato = a.stato === "ricordo", lin = LINGUETTE.filter(([k]) => (osp() ? ["oggi", "scheda"].includes(k) : !passato || ["ricordi", "scheda"].includes(k))), qui = lin.some(([k]) => k === quale) ? quale : lin[0][0], io = !osp(), ult = a.pesi[0];
  const faccia = io ? `<label class="cambia" aria-label="Cambia la foto di ${e(a.nome)}">${muso(a, "xl")}<i>${ic("camera")}</i><input class="nasc" type="file" accept="image/*" data-c="animale-foto" data-id="${e(a.id)}"></label>` : muso(a, "xl");
  return testa(e(a.nome), "animali", io ? `<button class="tondo" data-a="an-modifica" data-id="${e(a.id)}" aria-label="Modifica la scheda di ${e(a.nome)}">${ic("pencil")}</button>` : "") + `<section class="bestia-testa" style="--t:${e(a.tinta || TINTE[0])}">${faccia}<div class="dati"><b>${e(a.razza || SPECIE[a.specie])}</b><p>${e([a.razza && a.specie !== "altro" ? SPECIE[a.specie] : "", a.sesso ? (lui(a) ? "maschio" : "femmina") : "", etaDi(a)].filter(Boolean).join(", ")).replace(/^./, (x) => x.toUpperCase())}</p><div class="targhe">${passato ? `<span class="eti">${ic("heart", "mini")} sempre nei ricordi</span>` : ""}${ult ? `<span class="eti">${pesoB(ult.kg)}</span>` : ""}${a.sterilizzato ? `<span class="eti">sterilizzat${oa(a)}</span>` : ""}${a.allergie ? '<span class="eti no">ha allergie</span>' : ""}</div></div></section>
  ${lin.length > 1 ? `<nav class="linguette n${lin.length}" aria-label="Parti della scheda">${lin.map(([k, t, i]) => `<a href="#animali/${e(a.id)}/${k}" data-a="an-vai" ${k === qui ? 'aria-current="page"' : ""}>${ic(i)}<span>${t}</span></a>`).join("")}</nav>` : ""}<div class="parte">${{ oggi: parteOggi, salute: parteSalute, peso: partePeso, spese: parteSpese, ricordi: parteRicordi, scheda: parteScheda }[qui](a)}</div>`;
}
const agg = (a, tipo, t, x = "") => `<button class="bot pieno largo" data-a="an-aggiungi" data-id="${e(a.id)}" data-tipo="${tipo}" ${x}>${ic("plus")}${t}</button>`;
const idee = (a, tipo, l, gia) => { const m = l.filter(([x]) => !gia.some((g) => g.toLowerCase() === x.toLowerCase())); return m.length ? `<div class="titoletto"><h2>Idee</h2></div><div class="scelte">${m.map(([x, gen, y]) => `<button data-a="an-aggiungi" data-id="${e(a.id)}" data-tipo="${tipo}" data-nome="${e(x)}" data-genere="${gen}" data-${tipo === "giro" ? "ora" : "ogni"}="${y}">${ic("plus", "mini")} ${e(x)}</button>`).join("")}</div>` : ""; };

function parteOggi(a) {
  const io = !osp(), scad = a.cure.filter((c) => entro(c, 0)), g = a.giro, no = g.filter((r) => !fatto(r)), si = g.filter(fatto), poi = a.cure.filter((c) => daVedere(c) && !entro(c, 0)).sort((x, y) => x.giorno.localeCompare(y.giorno))[0];
  return `${natoOggi(a) ? `<div class="nota riga">${ic("cake")}<span class="sp"><b>Oggi compie ${etaDi(a)}.</b> Tanti auguri, ${e(a.nome)}!</span></div>` : ""}${scad.length ? `<div class="lista" style="margin-bottom:16px">${scad.map((c) => rigaCura(a, c)).join("")}</div>` : ""}
  ${g.length ? `<div class="titoletto" style="margin-top:4px"><h2>La giornata</h2><span class="${no.length ? "tenue" : "eti ok"}">${no.length ? `${si.length} su ${g.length}` : "tutto fatto"}</span></div><div class="lista">${[...no, ...si].map((r) => rigaGiro(a, r)).join("")}</div>${io ? `<div style="margin-top:14px">${agg(a, "giro", "Aggiungi alla giornata")}</div>` : ""}` : io ? `<div class="fumetto" style="margin-top:14px">Che cosa si fa ogni giorno per ${e(a.nome)}? Tocca le idee qui sotto. Domani le spunte ripartono da capo, e se metti un orario ti avviso solo quando nessuno l'ha ancora fatto.</div>` : scad.length ? "" : vuoto("paw-print", "Oggi niente in elenco", "Quando la famiglia aggiunge qualcosa lo trovi qui.")}
  ${io ? idee(a, "giro", IDEE[a.specie] || PAPPE, g.map((r) => r.nome)) : ""}${poi && io ? `<div class="titoletto"><h2>Prossima data</h2></div><div class="lista">${rigaCura(a, poi)}</div>` : ""}`;
}
const chiama = (t) => `tel:${e(String(t).replace(/[^\d+]/g, ""))}`, wa = (t) => { let x = String(t || "").replace(/[^\d+]/g, ""); if (x.startsWith("+")) x = x.slice(1); else if (x.startsWith("00")) x = x.slice(2); else if (/^3\d{8,9}$/.test(x)) x = "39" + x; else return ""; return /^\d{8,15}$/.test(x) ? x : ""; };
const contatto = (i, nome, sotto, tel, dove) => `<div><span class="icona">${ic(i)}</span><span class="sp"><b>${e(nome)}</b><small>${e(sotto)}</small></span>${tel || dove ? `<span class="tasti">${tel ? `<a class="bot min" href="${chiama(tel)}">${ic("phone")}Chiama</a>${wa(tel) ? `<a class="bot min wa" href="https://wa.me/${wa(tel)}" target="_blank" rel="noopener">WhatsApp</a>` : ""}` : ""}${dove ? `<a class="bot min" href="https://maps.apple.com/?daddr=${encodeURIComponent(dove)}" target="_blank" rel="noopener">${ic("navigation")}Strada</a>` : ""}</span>` : ""}</div>`;
const contatti = (a) => { const l = [a.vetNome || a.vetTel ? contatto("stethoscope", a.vetNome || "Veterinario", ["Veterinario", a.vetTel, a.vetDove].filter((x) => x && x !== a.vetNome).join(", "), a.vetTel, a.vetDove) : "", a.emergenzaTel ? contatto("siren", "Pronto soccorso", `Aperto giorno e notte, ${a.emergenzaTel}`, a.emergenzaTel) : "", a.toelettaNome || a.toelettaTel ? contatto("scissors", a.toelettaNome || "Toelettatura", ["Toelettatura", a.toelettaTel].filter(Boolean).join(", "), a.toelettaTel) : ""].filter(Boolean); return l.length ? `<div class="lista contatti">${l.join("")}</div>` : ""; };
function parteSalute(a) {
  const l = a.cure.filter((c) => !c.fatto).sort((x, y) => (x.giorno || "9").localeCompare(y.giorno || "9")), fatte = [...a.cure.flatMap((c) => (c.storia || []).map((s, i) => ({ c, s, ultima: !i })))].sort((x, y) => y.s.g.localeCompare(x.s.g) || (y.s.ts || 0) - (x.s.ts || 0)).slice(0, 12), con = contatti(a);
  return `${a.allergie ? `<div class="nota r riga">${ic("triangle-alert")}<span class="sp"><b>Allergie:</b> ${e(a.allergie)}</span></div>` : ""}${l.length ? `<div class="lista">${l.map((c) => rigaCura(a, c)).join("")}</div><div style="margin-top:14px">${agg(a, "cura", "Aggiungi una data")}</div>` : `<div class="fumetto" style="margin-top:14px">Vaccini, antiparassitario, visite, medicine: scrivi la data e ti avviso io, una settimana prima e il giorno giusto.</div>`}
  ${idee(a, "cura", IDEE_SALUTE, a.cure.map((c) => c.nome))}${con ? `<div class="titoletto"><h2>Chi chiamare</h2></div>${con}` : `<div class="titoletto"><h2>Chi chiamare</h2></div><button class="bot largo" data-a="an-modifica" data-id="${e(a.id)}" data-tutto="1">${ic("phone")}Aggiungi il veterinario</button>`}
  ${fatte.length ? `<div class="titoletto"><h2>Fatto</h2></div><div class="lista">${fatte.map(({ c, s, ultima }) => `<div><span class="icona">${ic(CURE[c.genere]?.[0] || "heart-pulse")}</span><span class="sp"><b>${e(c.nome)}</b><small>${ilG(s.g).replace(/^./, (x) => x.toUpperCase())}${nomeDi(s.uid) ? ", segnato da " + e(nomeDi(s.uid)) : ""}${s.note ? `<br>${e(s.note)}` : ""}</small></span>${ultima ? `<button class="bot min" data-a="an-annulla" data-id="${e(c.id)}">Annulla</button>` : ""}</div>`).join("")}</div>` : ""}
  <p class="tenue piccolo" style="margin:18px 4px 0">L'app ricorda le date che scrivi tu. Ogni quanto fare vaccini e trattamenti, e le dosi delle medicine, lo decide il veterinario.</p>`;
}

/* ---- peso: una linea nel tempo ---- */
export const AN = { punto: "", mese: "", file: null, tutte: "" };
function partePeso(a) {
  const l = a.pesi.slice().reverse(); if (!l.length) return vuoto("weight", "Ancora nessun peso", `Segna quanto pesa ${e(a.nome)}: dalla seconda volta vedi come cambia nel tempo.`, agg(a, "peso", "Segna il peso"));
  const u = l.at(-1), p = l.at(-2), df = p ? Math.round((u.kg - p.kg) * 1000) / 1000 : 0, scelto = l.find((x) => x.id === AN.punto) || u;
  return `<div class="box"><div class="riga" style="align-items:baseline;flex-wrap:wrap"><span class="num" style="font-size:2.7rem">${pesoG(u.kg)}</span><span class="tenue">${ilG(u.giorno)}</span></div>${p ? `<p style="margin-top:4px">${df ? `${pesoB(Math.abs(df))} ${df > 0 ? "in più" : "in meno"} rispetto ${aG(p.giorno)}` : "Come l'ultima volta"}</p>${lineaPeso(l, scelto)}<p class="centro tenue piccolo" aria-live="polite">${scelto === u ? "Tocca un punto per leggere il peso di quel giorno" : `<b style="color:var(--testo)">${pesoB(scelto.kg)}</b> ${ilG(scelto.giorno)}`}</p>` : '<p class="tenue piccolo" style="margin-top:6px">Alla prossima pesata comincia il grafico.</p>'}</div>
  <div style="margin-top:16px">${agg(a, "peso", "Segna il peso")}</div><div class="titoletto"><h2>Tutte le volte</h2></div><div class="lista">${(AN.tutte === "peso" ? a.pesi : a.pesi.slice(0, 6)).map((x) => `<button data-a="an-riga" data-id="${e(x.id)}"><span class="sp"><b>${pesoB(x.kg)}</b><small>${ilG(x.giorno).replace(/^./, (y) => y.toUpperCase())}${nomeDi(x.uid) ? ", segnato da " + e(nomeDi(x.uid)) : ""}</small></span>${ic("pencil", "fr")}</button>`).join("")}</div>${a.pesi.length > 6 && AN.tutte !== "peso" ? '<button class="bot largo" style="margin-top:12px" data-a="an-tutte" data-k="peso">Vedi tutte</button>' : ""}`;
}
/** passi tondi per l'asse: 0,5 1 2 5 10 … */
const passo = (x) => { const p = 10 ** Math.floor(Math.log10(x)), k = x / p; return (k <= 1 ? 1 : k <= 2 ? 2 : k <= 5 ? 5 : 10) * p; };
function lineaPeso(l, scelto) {
  const v = l.map((x) => x.kg), mn = Math.min(...v), mx = Math.max(...v), st = passo(Math.max((mx - mn) / 3, mx * 0.02)), y0 = Math.max(0, Math.floor(mn / st) * st - (mn % st ? 0 : st)), y1 = Math.ceil(mx / st) * st + (mx % st ? 0 : st), righe = []; for (let y = y0; y <= y1 + st / 100 && righe.length < 8; y += st) righe.push(Math.round(y * 1000) / 1000);
  const t = l.map((x) => Date.parse(x.giorno)), t0 = t[0], t1 = t.at(-1), X = (i) => 46 + (t1 > t0 ? (t[i] - t0) / (t1 - t0) : 0.5) * 280, Y = (k) => 148 - ((k - y0) / (y1 - y0)) * 130, pt = l.map((x, i) => [X(i), Y(x.kg)]);
  return `<svg class="graf peso" viewBox="0 0 340 176" role="img" aria-label="Il peso nel tempo: da ${pesoB(l[0].kg)} ${ilG(l[0].giorno)} a ${pesoB(l.at(-1).kg)} ${ilG(l.at(-1).giorno)}. Tutti i valori sono nell'elenco qui sotto.">${righe.map((y) => `<path class="gr" d="M46 ${Y(y)}H334"/><text x="38" y="${Y(y) + 4}" text-anchor="end">${mx < 1 ? n(y * 1000, 0) : n(y, 2)}</text>`).join("")}<text x="0" y="9">${mx < 1 ? "g" : "kg"}</text><path class="l" d="M${pt.map((p) => p.map((q) => q.toFixed(1)).join(" ")).join("L")}"/>${l.map((x, i) => `<circle class="pt ${x === scelto ? "si" : ""}" cx="${pt[i][0].toFixed(1)}" cy="${pt[i][1].toFixed(1)}" r="${x === scelto ? 7 : l.length > 24 ? 3.4 : 5}"/>`).join("")}<text x="46" y="171">${dataB(l[0].giorno, 1)}</text><text x="334" y="171" text-anchor="end">${dataB(l.at(-1).giorno, 1)}</text>${l.map((x, i) => { const s = i ? (pt[i - 1][0] + pt[i][0]) / 2 : 40, d = i < l.length - 1 ? (pt[i][0] + pt[i + 1][0]) / 2 : 340; return `<rect class="tocco" x="${s.toFixed(1)}" y="0" width="${Math.max(1, d - s).toFixed(1)}" height="156" data-a="an-punto" data-id="${e(x.id)}"><title>${pesoB(x.kg)}, ${dataB(x.giorno)}</title></rect>`; }).join("")}</svg>`;
}

/* ---- spese: dodici mesi ---- */
function parteSpese(a) {
  if (!a.spese.length) return vuoto("euro", "Ancora nessuna spesa", "Cibo, veterinario, toelettatura: segnale e vedi quanto costa ogni mese. Quando segni fatta una visita puoi scrivere lì il prezzo.", agg(a, "spesa", "Segna una spesa"));
  const g = giorno(), mesi = []; for (let i = 11; i >= 0; i--) { const d = new Date(Date.UTC(+g.slice(0, 4), +g.slice(5, 7) - 1 - i, 1)), m = d.toISOString().slice(0, 7); mesi.push({ m, v: a.mesi.find((x) => x.m === m)?.s || 0, t: d.toLocaleDateString("it-IT", { month: "short", timeZone: "UTC" }), lungo: d.toLocaleDateString("it-IT", { month: "long", year: "numeric", timeZone: "UTC" }) }); }
  const qui = mesi.at(-1), sc = mesi.find((x) => x.m === AN.mese) || qui, mx = Math.max(...mesi.map((x) => x.v), 1), st = passo(mx / 2), cima = Math.ceil(mx / st) * st, tot = a.generi.reduce((s, x) => s + x.s, 0), W = 286 / 12, l = AN.tutte === "spese" ? a.spese : a.spese.slice(0, 6);
  const svg = `<svg class="graf" viewBox="0 0 340 176" role="img" aria-label="Quanto avete speso ogni mese negli ultimi dodici mesi. Questo mese ${euro(qui.v)}.">${[0, 1, 2].filter((k) => k * st <= cima).map((k) => `<path class="gr" d="M50 ${148 - ((k * st) / cima) * 130}H336"/><text x="42" y="${152 - ((k * st) / cima) * 130}" text-anchor="end">${n(k * st, 0)}</text>`).join("")}<text x="0" y="9">€</text>${mesi.map((x, i) => { const h = x.v ? Math.max(3, (x.v / cima) * 130) : 0; return `<rect class="b ${x === sc ? "oggi" : ""}" x="${(50 + i * W + W * 0.16).toFixed(1)}" y="${(148 - h).toFixed(1)}" width="${(W * 0.68).toFixed(1)}" height="${h.toFixed(1)}" rx="${h ? 3.5 : 0}"/>${i % 2 ? `<text x="${(50 + i * W + W / 2).toFixed(1)}" y="171" text-anchor="middle">${x.t.slice(0, 3)}</text>` : ""}<rect class="tocco" x="${(50 + i * W).toFixed(1)}" y="0" width="${W.toFixed(1)}" height="160" data-a="an-mese" data-m="${x.m}"><title>${x.lungo}: ${euro(x.v)}</title></rect>`; }).join("")}</svg>`;
  return `<div class="box"><div class="riga" style="align-items:baseline;flex-wrap:wrap"><span class="num" style="font-size:2.7rem">${euro(sc.v)}</span><span class="tenue" aria-live="polite">${sc === qui ? "questo mese" : "a " + sc.lungo}</span></div>${svg}<p class="centro tenue piccolo">Tocca un mese per leggere quanto avete speso</p></div>
  <div style="margin-top:16px">${agg(a, "spesa", "Segna una spesa")}</div>${tot ? `<div class="titoletto"><h2>Nel ${g.slice(0, 4)}</h2><b>${euro(tot)}</b></div><div class="lista">${a.generi.map((x) => `<div><span class="icona">${ic(SPESE[x.k]?.[0] || "paw-print")}</span><span class="sp"><b>${SPESE[x.k]?.[1] || "Altro"}</b><span class="livello" style="display:block"><i style="width:${(x.s / a.generi[0].s) * 100}%;background:var(--cielo)"></i></span></span><b>${euro(x.s)}</b></div>`).join("")}</div>` : ""}
  <div class="titoletto"><h2>Ultime spese</h2></div><div class="lista">${l.map((x) => `<button data-a="an-riga" data-id="${e(x.id)}"><span class="icona">${ic(SPESE[x.genere]?.[0] || "paw-print")}</span><span class="sp"><b>${e(x.nome || SPESE[x.genere]?.[1] || "Spesa")}</b><small>${ilG(x.giorno).replace(/^./, (y) => y.toUpperCase())}${x.nome && x.genere !== "altro" ? ", " + SPESE[x.genere][1].toLowerCase() : ""}</small></span><b>${euro(x.importo)}</b></button>`).join("")}</div>${a.spese.length > 6 && AN.tutte !== "spese" ? '<button class="bot largo" style="margin-top:12px" data-a="an-tutte" data-k="spese">Vedi tutte</button>' : ""}`;
}

/* ---- ricordi ---- */
function parteRicordi(a) {
  if (!a.diario.length) return vuoto("camera", "Ancora nessun ricordo", `La prima volta al mare, il primo bagno, le facce buffe: metti qui le foto e i momenti di ${e(a.nome)}.`, agg(a, "diario", "Aggiungi un ricordo"));
  return `${agg(a, "diario", "Aggiungi un ricordo")}<div class="album">${a.diario.map((x) => `<button class="istantanea" data-a="an-riga" data-id="${e(x.id)}">${x.foto ? `<img src="/api/media/${e(x.foto)}" alt="" loading="lazy">` : ""}${x.testo ? `<p>${e(x.testo)}</p>` : ""}<small>${ilG(x.giorno).replace(/^./, (y) => y.toUpperCase())}${nomeDi(x.uid) ? ", da " + e(nomeDi(x.uid)) : ""}</small></button>`).join("")}</div>`;
}

/* ---- la scheda completa ---- */
function parteScheda(a) {
  const io = !osp(), passato = a.stato === "ricordo", voce = (i, t, v) => (v ? `<div><span class="icona">${ic(i)}</span><span class="sp"><small>${t}</small><b class="testo">${e(v)}</b></span></div>` : ""), chip = a.microchip ? a.microchip.replace(/(\d{3})(?=\d)/g, "$1 ") : "";
  const chi = [voce("cake", "Nascita", a.nascita ? `${a.nascita.split("-").reverse().join("/")}${etaDi(a) ? ", " + etaDi(a) : ""}` : ""), voce("palette", "Colore", a.colore), voce("search", "Segni particolari", a.segni), voce("cast", "Microchip", chip), voce("shield-check", "Assicurazione", a.polizza)].join(""), vive = [voce("bone", "Cosa mangia", a.cibo), voce("triangle-alert", "Allergie", a.allergie), voce("smile", "Carattere e abitudini", a.carattere), voce("notebook-pen", "Note", a.note)].join("");
  const manca = io && !passato ? [["nascita", "la data di nascita"], ["microchip", "il microchip"], ["cibo", "cosa mangia"], ["vetTel", "il veterinario"]].filter(([k]) => !a[k]).map(([, t]) => t) : [], con = contatti(a);
  return `${manca.length ? `<div class="nota v riga" style="flex-wrap:wrap"><span class="sp" style="min-width:180px">Per finirla manca ${elencoB(manca)}.</span><button class="bot min pieno" data-a="an-modifica" data-id="${e(a.id)}" data-tutto="1">Completa</button></div>` : ""}
  ${chi ? `<div class="lista fogli">${chi}</div>` : ""}${vive ? `<div class="lista fogli" ${chi ? 'style="margin-top:16px"' : ""}>${vive}</div>` : ""}${con ? `<div class="titoletto"><h2>Chi chiamare</h2></div>${con}` : ""}${!chi && !vive && !con && !io ? vuoto("id-card", "Scheda da completare", "Chiedi alla famiglia di aggiungere le notizie che ti servono.") : ""}
  ${io ? `<div class="titoletto"><h2>Documenti</h2></div>${a.documenti.length ? `<div class="album doc">${a.documenti.map((x) => `<button class="istantanea" data-a="an-riga" data-id="${e(x.id)}"><img src="/api/media/${e(x.foto)}" alt="" loading="lazy"><b>${e(x.nome)}</b></button>`).join("")}</div>` : '<p class="tenue" style="margin:0 4px 12px">Fotografa il libretto sanitario, il passaporto, le ricette e la polizza: li hai sempre con te. Li vede solo la famiglia.</p>'}<button class="bot largo" data-a="an-aggiungi" data-id="${e(a.id)}" data-tipo="documento">${ic("folder-open")}Aggiungi un documento</button>
  <div class="titoletto"><h2>Da mandare</h2></div><div class="lista"><button data-a="an-manda" data-id="${e(a.id)}"><span class="icona">${ic("send")}</span><span class="sp"><b>La scheda scritta</b><small>Per chi ${lui(a) ? "lo" : "la"} tiene: pappa, orari, medicine e numeri</small></span>${ic("chevron-right", "fr")}</button><button data-a="an-carta" data-id="${e(a.id)}"><span class="icona">${ic("id-card")}</span><span class="sp"><b>Carta d'identità</b><small>Un'immagine con la foto e i suoi dati</small></span>${ic("chevron-right", "fr")}</button>${passato ? "" : `<button data-a="an-perso" data-id="${e(a.id)}"><span class="icona">${ic("megaphone")}</span><span class="sp"><b>Si è pers${oa(a)}</b><small>Il volantino pronto da mandare e da stampare</small></span>${ic("chevron-right", "fr")}</button>`}</div>
  ${passato ? "" : `<div class="lista"><div><span class="icona">${ic("hand-heart")}</span><span class="sp"><b>${lui(a) ? "Lo" : "La"} vedono anche gli ospiti</b><small>Chi ${lui(a) ? "lo" : "la"} tiene legge la scheda e spunta pappa e passeggiate. Non vede spese, ricordi, documenti e microchip.</small></span><button class="leva" role="switch" aria-checked="${!!a.ospiti}" data-a="an-ospiti" data-id="${e(a.id)}" aria-label="${lui(a) ? "Lo" : "La"} vedono anche gli ospiti"></button></div></div>`}
  <div style="margin-top:22px;display:grid;gap:12px"><button class="bot largo" data-a="an-stato" data-id="${e(a.id)}" data-v="${passato ? "" : "ricordo"}">${ic("heart")}${passato ? "Rimettila tra gli animali" : "Non è più con noi"}</button><button class="bot rosso largo" data-a="an-elimina" data-id="${e(a.id)}">${ic("trash-2")}Elimina la scheda</button></div>` : ""}`;
}

/* ================= prima pagina ================= */
export function casaAnimali() {
  const l = vivi(); if (!l.length) return ""; const c = daOggi(l), giro = l.some((a) => a.giro.length), musi = `<span class="musi">${l.slice(0, 4).map((a) => muso(a, "s")).join("")}</span>`;
  return `<div class="titoletto"><h2>Animali</h2><a href="#animali">Vedi tutto</a></div>${c.length ? `<div class="lista">${c.slice(0, 4).map((x) => riga(x, true)).join("")}${c.length > 4 ? `<a href="#animali"><span class="sp"><b>${c.length - 4 === 1 ? "Un'altra cosa" : `Altre ${c.length - 4} cose`} da fare oggi</b></span>${ic("chevron-right", "fr")}</a>` : ""}</div>` : `<div class="lista"><a href="#animali">${musi}<span class="sp"><b>${e(elencoB(l.slice(0, 4).map((a) => a.nome)))}</b><small>${giro ? "Oggi è tutto fatto" : "Aggiungi pappa e passeggiate: chi le fa le spunta"}</small></span>${ic("chevron-right", "fr")}</a></div>`}`;
}
export const menuAnimali = () => { const l = vivi(); return l.length ? e(elencoB(l.slice(0, 3).map((a) => a.nome))) : osp() ? "Quelli che ti hanno affidato" : "Schede, pappa, visite e spese"; };

/* ================= moduli nel foglio ================= */
const sel = (nome, l, v) => `<select name="${nome}">${l.map(([k, t]) => `<option value="${e(k)}" ${String(k) === String(v ?? "") ? "selected" : ""}>${e(t)}</option>`).join("")}</select>`;
const campo = (nome, t, v, x = "", h = "") => `<label class="campo">${t}${h ? `<small>${h}</small>` : ""}<input name="${nome}" value="${e(v || "")}" autocomplete="off" ${x}></label>`, area = (nome, t, v, x = "", h = "") => `<label class="campo">${t}${h ? `<small>${h}</small>` : ""}<textarea name="${nome}" ${x}>${e(v || "")}</textarea></label>`;
const salva = (id, via_) => `<button class="bot pieno largo" style="margin-top:20px">Salva</button>${id ? `<button type="button" class="bot rosso largo" style="margin-top:10px" data-a="${via_}" data-id="${e(id)}">${ic("trash-2")}Elimina</button>` : ""}`;
export function apriAnimale(a = {}, tutto) {
  const nuovo = !a.id, i = Object.keys(SPECIE).indexOf(a.specie), t = a.tinta || TINTE[(i < 0 ? tutti().length : i) % TINTE.length], sp = a.specie || "cane", pieni = tutto || !nuovo;
  G.apri(nuovo ? "Nuova scheda" : "Modifica la scheda", `<form data-f="animale"><fieldset class="specie"><legend class="nasc">Che animale è</legend>${Object.entries(SPECIE).map(([k, x], j) => `<label><input type="radio" name="specie" value="${k}" ${k === sp ? "checked" : ""}>${muso({ specie: k, tinta: TINTE[j % TINTE.length] }, "m")}<b>${x}</b></label>`).join("")}</fieldset>
  ${campo("nome", "Come si chiama", a.nome, 'maxlength="40" required autocapitalize="words"')}${campo("razza", "Razza", a.razza, 'maxlength="60" list="razze" placeholder="Meticcio, Labrador, Europeo…"')}<datalist id="razze">${RAZZE.map((r) => `<option value="${e(r)}">`).join("")}</datalist>
  <div class="campo">Maschio o femmina<div class="tinte" style="gap:9px">${[["m", "Maschio"], ["f", "Femmina"], ["", "Non lo so"]].map(([k, x]) => `<label class="scelta"><input type="radio" name="sesso" value="${k}" ${(a.sesso || "") === k ? "checked" : ""}><span>${x}</span></label>`).join("")}</div></div>
  <label class="campo">Data di nascita<small>Se non la sai, va bene una data vicina.</small><input name="nascita" type="date" max="${giorno()}" value="${e(a.nascita || "")}"></label>
  <div class="campo">Il colore della sua scheda<div class="tinte">${TINTE.map((c) => `<label><input type="radio" name="tinta" value="${c}" ${t === c ? "checked" : ""} aria-label="Colore ${c}"><span style="background:${c}"></span></label>`).join("")}</div></div>
  <details class="altro" ${pieni ? "open" : ""}><summary>Pelo, microchip, cibo e veterinario${ic("chevron-down")}</summary>${campo("colore", "Colore del pelo", a.colore, 'maxlength="80" placeholder="Nero con il petto bianco"')}${campo("segni", "Segni particolari", a.segni, 'maxlength="300" placeholder="Un orecchio piegato"')}${campo("microchip", "Microchip", a.microchip, 'inputmode="numeric" maxlength="20"', "Sono 15 numeri: li trovi sul libretto.")}<label class="riga" style="min-height:62px;margin-top:8px;font-weight:700"><span class="sp">Ha fatto la sterilizzazione</span><input type="checkbox" class="spunta" name="sterilizzato" value="1" ${a.sterilizzato ? "checked" : ""}></label>
  ${area("cibo", "Cosa mangia e quanto", a.cibo, 'maxlength="800" placeholder="80 grammi di crocchette, due volte al giorno"')}${area("allergie", "Allergie e cose da evitare", a.allergie, 'maxlength="500"')}${area("carattere", "Carattere e abitudini", a.carattere, 'maxlength="600" placeholder="Ha paura dei tuoni, dorme sul divano"')}
  ${campo("vetNome", "Veterinario", a.vetNome, 'maxlength="80" placeholder="Nome o ambulatorio"')}${campo("vetTel", "Telefono del veterinario", a.vetTel, 'type="tel" maxlength="25"')}${campo("vetDove", "Indirizzo del veterinario", a.vetDove, 'maxlength="140"')}${campo("emergenzaTel", "Pronto soccorso aperto la notte", a.emergenzaTel, 'type="tel" maxlength="25"', "Cercalo adesso, con calma: quando serve ce l'hai già qui.")}
  ${campo("toelettaNome", "Toelettatura", a.toelettaNome, 'maxlength="60" placeholder="Dama Zampa"')}${campo("toelettaTel", "Telefono della toelettatura", a.toelettaTel, 'type="tel" maxlength="25"')}${campo("polizza", "Assicurazione", a.polizza, 'maxlength="140" placeholder="Compagnia e numero di polizza"')}${area("note", "Altre note", a.note, 'maxlength="1500"')}</details>${salva("")}</form>`, { tipo: "animale", id: a.id || "", dati: { ...a, nuovo } });
  if (tutto) setTimeout(() => $("#foglio details")?.scrollIntoView({ block: "start" }), 60);
}
const gente = (a) => S.stato.famiglia.filter((p) => p.attivo && (p.ruolo !== "ospite" || a.ospiti));
export function apriRiga(tipo, a, r = {}) {
  AN.file = null; const T = { giro: "La giornata", cura: "La salute", peso: "Il peso", spesa: "Una spesa", diario: "Un ricordo", documento: "Un documento" }[tipo], scegli = (M, v) => Object.entries(M).map(([k, x]) => [k, x[1]]);
  const quando = (t = "Quando") => `<label class="campo">${t}<input name="giorno" type="date" ${tipo === "cura" ? "" : `max="${giorno()}"`} value="${e(r.giorno || (tipo === "cura" && r.id ? "" : giorno()))}" ${tipo === "cura" ? "" : "required"}></label>`;
  const foto = (t) => `<div class="campo">Foto<label class="scatto">${r.foto ? `<img src="/api/media/${e(r.foto)}" alt="">` : `<span>${ic("camera")}${t}</span>`}<input class="nasc" type="file" accept="image/*" data-c="animale-allega"></label></div>`;
  const dentro = {
    giro: () => `${campo("nome", "Cosa c'è da fare", r.nome, 'maxlength="80" required placeholder="Pappa della sera"')}<label class="campo">Che cos'è${sel("genere", scegli(GIRO), r.genere || "pappa")}</label><label class="campo">A che ora<small>Puoi anche lasciarla vuota.</small><input name="ora" type="time" value="${e(r.ora || "")}"></label><label class="riga" style="min-height:62px;margin-top:8px;font-weight:700"><span class="sp">Avvisami a quell'ora, se nessuno l'ha ancora fatto</span><input type="checkbox" class="spunta" name="avvisa" value="1" ${r.id ? (r.avvisa ? "checked" : "") : "checked"}></label><label class="campo">A chi tocca<small>Se scegli una persona, l'avviso arriva solo a lei.</small>${sel("chi", [["", "A chi può"], ...gente(a).map((p) => [p.id, p.id === S.io.id ? "A me" : "A " + p.nome])], r.chi)}</label>`,
    cura: () => `${campo("nome", "Che cosa", r.nome, 'maxlength="80" required placeholder="Vaccino, visita, pastiglia…"')}<label class="campo">Che cos'è${sel("genere", scegli(CURE), r.genere || "visita")}</label><div class="coppia">${quando("Il giorno")}<label class="campo">Ora<input name="ora" type="time" value="${e(r.ora || "")}"></label></div><p class="tenue piccolo" style="margin:8px 4px 0">Con l'ora: le medicine avvisano a quell'ora, gli appuntamenti la mattina prima e un'ora prima.</p><label class="campo">Si ripete<small>Dopo che la segni fatta, preparo da sola la data dopo.</small>${sel("ogni", OGNI, r.ogni)}</label>${area("note", "Note", r.note, 'maxlength="400" placeholder="Dose, marca, chi lo fa"')}`,
    peso: () => `${campo("kg", "Peso in chili", r.kg ? String(r.kg).replace(".", ",") : "", 'inputmode="decimal" required placeholder="12,4" style="font:400 2rem Titoli;text-align:center"', "Per gli animali piccoli: 45 grammi si scrive 0,045.")}${quando()}`,
    spesa: () => `${campo("importo", "Quanto, in euro", r.importo ? n(r.importo, 2).replace(/\./g, "") : "", 'inputmode="decimal" required placeholder="24,90" style="font:400 2rem Titoli;text-align:center"')}<label class="campo">Per cosa${sel("genere", scegli(SPESE), r.genere || "cibo")}</label>${campo("nome", "Descrizione", r.nome, 'maxlength="80" placeholder="Sacco di crocchette da 12 kg"')}${quando()}`,
    diario: () => `${foto("Scegli una foto")}${area("testo", "Cosa è successo", r.testo, 'maxlength="1000" placeholder="La prima volta al mare"')}${quando()}`,
    documento: () => `${foto("Fotografa il documento")}${campo("nome", "Che documento è", r.nome, 'maxlength="80" list="doc" placeholder="Libretto sanitario"')}<datalist id="doc">${["Libretto sanitario", "Passaporto", "Ricetta", "Esami", "Assicurazione", "Iscrizione all'anagrafe", "Contratto di adozione"].map((x) => `<option value="${e(x)}">`).join("")}</datalist>`,
  }[tipo]();
  G.apri(`${T}${["giro", "cura", "diario"].includes(tipo) ? " di " + e(a.nome) : ""}`, `${(tipo === "documento" || tipo === "diario") && r.foto ? `<img class="intera" src="/api/media/${e(r.foto)}" alt="${e(r.nome || "Foto")}">` : ""}<form data-f="animale-riga">${dentro}${salva(r.id, "an-riga-via")}</form>`, { tipo: "animale-riga", id: r.id || "", dati: { tipo, a: a.id, foto: r.foto || "" } });
}
/** «Fatto» per vaccini, visite e trattamenti: il giorno vero, quanto è costato, una nota. */
function apriFatto(a, c) {
  G.apri(e(c.nome), `<form data-f="animale-fatto"><label class="campo" style="margin-top:4px">Quando è stato fatto<input name="giorno" type="date" max="${giorno()}" value="${giorno()}" required></label>${osp() ? "" : campo("costo", "Quanto è costato", "", 'inputmode="decimal" placeholder="45,00"', "Se lo scrivi finisce da solo tra le spese.")}${campo("note", "Nota", "", 'maxlength="300" placeholder="Marca, lotto, cosa ha detto il veterinario"')}<button class="bot pieno largo" style="margin-top:20px">${ic("check")}Segna come fatto</button></form>`, { tipo: "animale-fatto", id: c.id });
}

/* ================= tocchi e moduli, usati da app.js ================= */
const carte = () => import("./animali-carte.js?v=__BUILD__");
export const TOCCHI = {
  "an-nuovo": (b) => apriAnimale({ specie: b.dataset.specie || "" }), "an-modifica": (b) => { const a = uno(b.dataset.id); if (a) apriAnimale(a, !!b.dataset.tutto); },
  "an-vai": (b, ev) => { ev.preventDefault(); AN.tutte = AN.punto = AN.mese = ""; D.vai(b.getAttribute("href").slice(1)); },
  "an-aggiungi": (b) => { const a = uno(b.dataset.id), { tipo, nome, genere, ora: o, ogni } = b.dataset; if (a) apriRiga(tipo, a, nome ? { nome, genere, ora: o || "", ogni: ogni || "" } : {}); },
  "an-riga": (b) => { const x = trova(b.dataset.id); if (x) apriRiga(x.tipo, x.a, x.r); },
  "an-riga-via": async (b) => { if (await D.fai("animale-riga", { id: b.dataset.id, elimina: true }, "Tolto")) G.chiudi(); },
  "an-fatto": async (b) => {
    const x = trova(b.dataset.id); if (!x) return; const { a, r, tipo } = x, adesso = Date.now();
    if (tipo === "cura") { if (r.fatto) return TOCCHI["an-annulla"](b); if (!(r.ogni === "giorno" || (r.genere === "farmaco" && r.ora))) return apriFatto(a, r); }
    const si = tipo === "cura" || !fatto(r); if (!si && r.fatto.uid !== S.io.id && !confirm(`Lo ha segnato ${nomeDi(r.fatto.uid) || "un'altra persona"} alle ${ora(r.fatto.ts)}. Tolgo la spunta?`)) return;
    vibra(12); if (tipo === "giro") r.fatto = si ? { g: giorno(), uid: S.io.id, ts: adesso } : undefined; else r.fatto = giorno(); D.disegna();
    const z = await D.fai("animale-riga", { id: r.id, fatto: si, ts: adesso }); if (z?.gia) avviso(`Ci ha già pensato ${nomeDi(z.gia.uid) || "un'altra persona"}${z.gia.ts ? " alle " + ora(z.gia.ts) : ""}`); else if (z?.prossima) avviso(`Segnato. La prossima volta è ${ilG(z.prossima)}`); if (!z) D.disegna();
  },
  "an-annulla": async (b) => { if (await D.fai("animale-riga", { id: b.dataset.id, annulla: true }, "Annullato")) D.disegna(); },
  "an-punto": (b) => { AN.punto = b.dataset.id; D.disegna(); }, "an-mese": (b) => { AN.mese = b.dataset.m; D.disegna(); }, "an-tutte": (b) => { AN.tutte = b.dataset.k; D.disegna(); },
  "an-ospiti": (b) => { const a = uno(b.dataset.id), v = !a.ospiti; a.ospiti = v; D.disegna(); D.fai("animale", { id: a.id, ospiti: v }, v ? `Adesso ${lui(a) ? "lo" : "la"} vedono anche gli ospiti` : `Adesso ${lui(a) ? "lo" : "la"} vede solo la famiglia`); },
  "an-stato": async (b) => { const a = uno(b.dataset.id), v = b.dataset.v; if (v && !confirm(`La scheda di ${a.nome} resta tra i ricordi, con le foto e i momenti. I promemoria si fermano. Va bene?`)) return; if (await D.fai("animale", { id: a.id, dati: { stato: v } }, v ? "La scheda è tra i ricordi" : "Bentornat" + oa(a))) D.disegna(); },
  "an-elimina": async (b) => { const a = uno(b.dataset.id); if (!confirm(`Elimino la scheda di ${a.nome} con peso, spese, ricordi e documenti? Non si può tornare indietro.`)) return; if (await D.fai("animale", { id: a.id, elimina: true }, "Scheda eliminata")) location.hash = "animali"; },
  "an-manda": async (b) => { const t = (await carte()).testo(uno(b.dataset.id), { GIRO, CURE, OGNI, SPECIE, etaDi }); G.apri("La scheda scritta", `<p>Così arriva a chi la riceve. Puoi mandarla con WhatsApp, un messaggio o una mail.</p><pre class="cod" style="white-space:pre-wrap;max-height:46vh;font:inherit;font-size:1rem">${e(t)}</pre><div class="pulsanti" style="margin-top:14px"><button class="bot" data-a="copia" data-t="${e(t)}">${ic("copy")}Copia</button><button class="bot pieno" data-a="an-condividi">${ic("share")}Manda</button></div>`, { tipo: "manda", dati: { text: t } }); },
  "an-carta": async (b) => { const a = uno(b.dataset.id); immagine("Carta d'identità", `${a.nome} carta d'identità`, async () => (await carte()).identita(a, { SPECIE, MUSO, etaDi })); },
  "an-perso": (b) => { const a = uno(b.dataset.id), m = mem.leggi("perso", {}); G.apri(`${e(a.nome)} si è pers${oa(a)}`, `<p>Preparo un volantino con la foto, da mandare nei gruppi e da stampare.</p><form data-f="animale-perso">${campo("dove", "Dove l'hai vist" + oa(a) + " l'ultima volta", "", 'maxlength="90" required placeholder="Via dei Pini, vicino al parco"')}<label class="campo">Quando<input name="giorno" type="date" max="${giorno()}" value="${giorno()}" required></label>${campo("tel", "Numero da chiamare", m.tel, 'type="tel" maxlength="25" required', "Resta solo su questo telefono e sul volantino.")}${campo("nota", "Da sapere", "", 'maxlength="110" placeholder="Ha paura, non rincorrerl' + oa(a) + '"')}<button class="bot pieno largo" style="margin-top:20px">${ic("megaphone")}Prepara il volantino</button></form><p class="tenue piccolo" style="margin-top:16px">Avvisa subito il veterinario, la Polizia Locale e il servizio veterinario della ASL: leggono il microchip e sanno di chi è. Per un cane lo smarrimento va denunciato: tempi e moduli cambiano da Regione a Regione. Sul volantino non scrivo il numero del microchip, così ti serve per riconoscere chi l'ha trovat${oa(a)} davvero.</p>`, { tipo: "perso", id: a.id }); },
  "an-condividi": async () => { const d = G.foglio.dati; try { if (d.files && !navigator.canShare?.({ files: d.files })) { const l = document.createElement("a"); l.href = d.url; l.download = d.files[0].name; l.click(); return avviso("Immagine salvata"); } if (navigator.share) await navigator.share(d.files ? { files: d.files } : { text: d.text }); else { await navigator.clipboard.writeText(d.text); avviso("Copiata: incollala dove vuoi"); } } catch (x) { if (x.name !== "AbortError") avviso("Non è partita: riprova.", "no"); } },
};
/** Mostra l'immagine prima di mandarla: chi la manda sa che cosa parte. */
async function immagine(titolo, nome, fai) {
  G.apri(titolo, `<div class="vuoto">${ic("refresh-cw", "gira")}<b>La sto disegnando</b></div>`, { tipo: "immagine" });
  try { const b = await fai(); if (G.foglio.tipo !== "immagine") return; const f = new File([b], nome.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-") + ".jpg", { type: "image/jpeg" }), url = URL.createObjectURL(b); G.apri(titolo, `<img class="intera" src="${url}" alt="${e(titolo)}"><button class="bot pieno largo" data-a="an-condividi">${ic("share")}Manda o salva</button>`, { tipo: "immagine-pronta", dati: { files: [f], url } }); }
  catch (x) { console.error(x); G.apri(titolo, vuoto("triangle-alert", "Non sono riuscita a disegnarla", "Controlla la rete e riprova."), { tipo: "" }); }
}
export const MODULI = {
  async animale(d, f) {
    const { id, dati } = G.foglio, x = { ...d, sterilizzato: !!d.sterilizzato }, r = await D.fai("animale", { ...(id ? { id } : {}), dati: x }, id ? "Salvato" : "Scheda pronta", f.querySelector("button.pieno")); if (!r) return; G.chiudi(); D.disegna();
    if (dati.nuovo) location.hash = r.id ? "animali/" + r.id : "animali";
  },
  async "animale-riga"(d, f) {
    const { id, dati: { tipo, a, foto } } = G.foglio, b = f.querySelector("button.pieno"), { giorno: g, ...x } = d; if (tipo === "giro") x.avvisa = !!d.avvisa;
    if (tipo === "diario" || tipo === "documento") { x.foto = foto; if (AN.file) { b.disabled = true; try { x.foto = (await grezzo("carica", await prepara(AN.file, 1600))).foto; } catch (y) { b.disabled = false; return avviso(y.message, "no"); } } if (tipo === "documento" && !x.foto) { b.disabled = false; return avviso("Aggiungi la foto del documento.", "no"); } }
    if (await D.fai("animale-riga", { ...(id ? { id } : { animale: a, tipo }), dati: x, ...(tipo === "giro" ? {} : { giorno: g }) }, "Salvato", b)) { AN.file = null; G.chiudi(); D.disegna(); }
  },
  async "animale-fatto"(d, f) { const r = await D.fai("animale-riga", { id: G.foglio.id, fatto: true, ts: Date.now(), giorno: d.giorno, ...(d.costo ? { costo: d.costo } : {}), ...(d.note ? { note: d.note } : {}) }, "", f.querySelector("button")); if (!r) return; G.chiudi(); D.disegna(); if (!r.coda) avviso(r.prossima ? `Segnato. La prossima volta è ${ilG(r.prossima)}` : "Segnato"); },
  "animale-perso"(d) { const a = uno(G.foglio.id); mem.scrivi("perso", { tel: d.tel }); immagine("Il volantino", `${a.nome} smarrito`, async () => (await carte()).smarrito(a, d, { SPECIE, MUSO, ilG, etaDi })); },
};
/** Foto scelte dal telefono. */
export function suFile(t, file) {
  if (t.dataset.c === "animale-foto") { const a = uno(t.dataset.id); if (a) ritaglia(file, { titolo: `La foto di ${a.nome}`, lato: 960, salva: async (foto) => { await api("animale", { id: a.id, foto }); } }); return true; }
  if (t.dataset.c === "animale-allega") { AN.file = file; const l = t.closest(".scatto"), v = l.querySelector("img,span"), i = new Image(); i.alt = ""; i.src = URL.createObjectURL(file); v.replaceWith(i); return true; }
  return false;
}
