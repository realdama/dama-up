// Dama Home · quello che si manda degli animali: la scheda scritta, la carta d'identità e il volantino «Smarrito»
const INK = "#1B1230", CARTA = "#FFFCF5";

/* ================= la scheda scritta ================= */
export function testo(a, { GIRO, CURE, OGNI, SPECIE, etaDi }) {
  const r = [], pezzo = (t, l) => { l = l.filter(Boolean); if (l.length) r.push("", ...(t ? [t] : []), ...l); }, data = (d) => d.split("-").reverse().join("/");
  r.push(a.nome.toUpperCase(), [a.specie !== "altro" ? SPECIE[a.specie] : "", a.razza, a.sesso ? (a.sesso === "f" ? "femmina" : "maschio") : "", etaDi(a), a.pesi[0] ? String(a.pesi[0].kg).replace(".", ",") + " kg" : "", a.sterilizzato ? "sterilizzat" + (a.sesso === "f" ? "a" : "o") : ""].filter(Boolean).join(", "));
  pezzo("", [a.allergie && `ALLERGIE E COSE DA EVITARE: ${a.allergie}`]);
  pezzo("OGNI GIORNO", a.giro.map((x) => `- ${x.ora ? x.ora + " " : ""}${x.nome}`));
  pezzo("MEDICINE", a.cure.filter((c) => c.genere === "farmaco" && !c.fatto).map((c) => `- ${c.nome}${c.ora ? " alle " + c.ora : ""}${c.ogni ? ", " + OGNI.find((o) => o[0] === c.ogni)[1].toLowerCase() : c.giorno ? ", il " + data(c.giorno) : ""}${c.note ? ` (${c.note})` : ""}`));
  pezzo("COSA MANGIA", [a.cibo]); pezzo("CARATTERE E ABITUDINI", [a.carattere]);
  pezzo("CHI CHIAMARE", [a.vetNome || a.vetTel ? `Veterinario: ${[a.vetNome, a.vetTel, a.vetDove].filter(Boolean).join(", ")}` : "", a.emergenzaTel && `Pronto soccorso aperto la notte: ${a.emergenzaTel}`]);
  pezzo("", [a.microchip && `Microchip: ${a.microchip}`]); return r.join("\n");
}

/* ================= attrezzi per disegnare ================= */
async function caratteri() { try { await Promise.all([document.fonts.load('400 80px Titoli', "Aà1"), document.fonts.load('700 40px Testo', "Aà1"), document.fonts.load('500 40px Testo', "Aà1")]); } catch {} }
const carica = async (src) => { const i = new Image(); i.src = src; await i.decode(); return i; };
/** La foto dell'animale; se manca, il musetto disegnato. */
async function faccia(a, MUSO) {
  if (a.foto) try { return { foto: await carica("/api/media/" + a.foto) }; } catch {}
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-12 -12 144 144" width="900" height="900"><style>:is(path,circle,ellipse){stroke:${INK};stroke-width:3.6;stroke-linejoin:round;stroke-linecap:round}.nb,.nb *{stroke-width:0;stroke:none}</style>${MUSO[a.specie] || MUSO.altro}</svg>`;
  return { muso: await carica("data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg)) };
}
const via = (x, X, Y, W, H, r) => { x.beginPath(); x.roundRect(X, Y, W, H, r); };
/** riquadro con ombra dura e contorno d'inchiostro */
function riquadro(x, X, Y, W, H, r, colore, { ombra = 12, bordo = 8 } = {}) { if (ombra) { x.fillStyle = INK; via(x, X + ombra, Y + ombra, W, H, r); x.fill(); } x.fillStyle = colore; via(x, X, Y, W, H, r); x.fill(); if (bordo) { x.strokeStyle = INK; x.lineWidth = bordo; x.stroke(); } }
/** puntini da stampa, come lo sfondo dell'app */
function puntini(x, X, Y, W, H, colore, passo = 34, raggio = 7) { x.save(); x.beginPath(); x.rect(X, Y, W, H); x.clip(); x.fillStyle = colore; for (let r = 0, y = Y; y < Y + H + passo; y += passo / 2, r++) for (let c = X + (r % 2 ? passo / 2 : 0); c < X + W + passo; c += passo) { x.beginPath(); x.arc(c, y, raggio, 0, 7); x.fill(); } x.restore(); }
function foto(x, f, X, Y, W, H, r, fondo) {
  riquadro(x, X, Y, W, H, r, fondo); x.save(); via(x, X, Y, W, H, r); x.clip();
  if (f.foto) { const i = f.foto, k = Math.max(W / i.naturalWidth, H / i.naturalHeight), w = i.naturalWidth * k, h = i.naturalHeight * k; x.drawImage(i, X + (W - w) / 2, Y + (H - h) / 2, w, h); }
  else { puntini(x, X, Y, W, H, "#ffffff66", 30, 6); const l = Math.min(W, H) * 0.94; x.drawImage(f.muso, X + (W - l) / 2, Y + (H - l) / 2, l, l); }
  x.restore(); x.strokeStyle = INK; x.lineWidth = 8; via(x, X, Y, W, H, r); x.stroke();
}
/** manda a capo; se non ci sta nelle righe date rimpicciolisce: niente resta tagliato */
function scritta(x, t, X, Y, W, { font = "500 {}px Testo", px = 40, min = 18, righe = 1, alta = 1.2, colore = INK, contorno = 0, centro = false } = {}) {
  let l = [], s = px; t = String(t ?? "").replace(/[ \t\r\n]+/g, " ").trim();
  for (; s >= min; s -= s > 60 ? 4 : 2) { x.font = font.replace("{}", s); l = [""]; for (const p of t.split(" ")) { const q = l.at(-1) ? l.at(-1) + " " + p : p; if (x.measureText(q).width <= W || !l.at(-1)) l[l.length - 1] = q; else l.push(p); } if (l.length <= righe && l.every((k) => x.measureText(k).width <= W)) break; }
  if (s < min) { s = min; x.font = font.replace("{}", s); if (l.length > righe) { l = l.slice(0, righe); let u = l.at(-1); while (u && x.measureText(u + "…").width > W) u = u.slice(0, -1); l[righe - 1] = u.trimEnd() + "…"; } }
  x.textAlign = centro ? "center" : "left"; x.textBaseline = "alphabetic"; x.lineJoin = "round"; const px0 = centro ? X + W / 2 : X;
  l.forEach((k, i) => { const y = Y + s * 0.8 + i * s * alta; if (contorno) { x.strokeStyle = INK; x.lineWidth = contorno * (s / px); x.strokeText(k, px0, y); } x.fillStyle = colore; x.fillText(k, px0, y); });
  return { alto: s * 0.8 + (l.length - 1) * s * alta + s * 0.22, s, righe: l.length };
}
const foglio = (W, H) => { const c = document.createElement("canvas"); c.width = W; c.height = H; return [c, c.getContext("2d")]; };
const file = (c) => new Promise((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error("immagine"))), "image/jpeg", 0.93));
async function firma(x, X, Y, colore) { try { const i = await carica("/img/logo.svg"); x.drawImage(i, X, Y, 54, 54); } catch {} scritta(x, "Dama Home", X + 66, Y + 12, 300, { font: "400 {}px Titoli", px: 34, colore }); }

/* ================= carta d'identità ================= */
/** Alta quanto serve: prima si misura, poi si disegna, così non resta né un vuoto né una scritta tagliata. */
export async function identita(a, { SPECIE, MUSO, etaDi }) {
  await caratteri(); const f = await faccia(a, MUSO), prova = foglio(1080, 1700)[1], H = Math.round(tessera(prova, 1700, a, f, { SPECIE, etaDi })), [c, x] = foglio(1080, H); tessera(x, H, a, f, { SPECIE, etaDi }); await firma(x, 96, H - 144, INK); return file(c);
}
function tessera(x, H, a, f, { SPECIE, etaDi }) {
  const W = 1080, t = a.tinta || "#FFD23F", data = (d) => d.split("-").reverse().join("/"), etichetta = (k, X, Y, L) => scritta(x, k, X, Y, L, { font: "700 {}px Testo", px: 27, colore: "#4B4164" });
  x.fillStyle = "#55CDF5"; x.fillRect(0, 0, W, H); puntini(x, 0, 0, W, H, "#39BDEB");
  riquadro(x, 48, 48, 972, H - 108, 54, CARTA, { ombra: 16, bordo: 10 });
  x.save(); via(x, 53, 53, 962, H - 118, 50); x.clip(); x.fillStyle = t; x.fillRect(48, 48, 972, 176); puntini(x, 48, 48, 972, 176, "#ffffff59", 30, 6); x.fillStyle = INK; x.fillRect(48, 220, 972, 9); x.restore();
  scritta(x, "Carta d'identità", 96, 98, 720, { font: "400 {}px Titoli", px: 104, colore: "#fff", contorno: 18 });
  x.save(); x.translate(918, 136); x.rotate(0.22); x.scale(1.02, 1.02); x.translate(-60, -60); x.fillStyle = "#fff"; x.strokeStyle = INK; x.lineWidth = 6; for (const [px, py, rx, ry, g] of [[27, 51, 11, 15, -18], [47, 29, 11.5, 16, -6], [73, 29, 11.5, 16, 6], [93, 51, 11, 15, 18]]) { x.beginPath(); x.ellipse(px, py, rx, ry, (g * Math.PI) / 180, 0, 7); x.fill(); x.stroke(); } const z = new Path2D("M60 54c17 0 34 20 34 36 0 11-8 16-17 15-7 0-11-3-17-3s-10 3-17 3c-9 1-17-4-17-15 0-16 17-36 34-36Z"); x.fill(z); x.stroke(z); x.restore();
  foto(x, f, 96, 280, 430, 430, 40, t);
  let y = 286; y += scritta(x, a.nome, 566, y, 406, { font: "400 {}px Titoli", px: 118, min: 46, righe: 2, alta: 1.02 }).alto + 20;
  for (const [k, v] of [["Razza", a.razza || (a.specie !== "altro" ? SPECIE[a.specie] : "")], ["Nascita", a.nascita ? data(a.nascita) : ""], ["Età", etaDi(a)], ["Sesso", a.sesso ? (a.sesso === "f" ? "Femmina" : "Maschio") : ""]].filter((d) => d[1])) { etichetta(k, 566, y, 406); y += 33; y += scritta(x, v, 566, y, 406, { font: "700 {}px Testo", px: 38, min: 26, righe: 2 }).alto + 13; }
  const altri = [["Colore", a.colore], ["Segni particolari", a.segni], ["Peso", a.pesi[0] ? (a.pesi[0].kg < 1 ? Math.round(a.pesi[0].kg * 1000) + " g" : String(a.pesi[0].kg).replace(".", ",") + " kg") : ""], ["Sterilizzazione", a.sterilizzato ? "Fatta" : ""], ["Microchip", a.microchip ? a.microchip.replace(/(\d{3})(?=\d)/g, "$1 ") : ""], ["Veterinario", [a.vetNome, a.vetTel?.replace(/ /g, "\u00a0")].filter(Boolean).join(", ")], ["Allergie", a.allergie]].filter((d) => d[1]);
  y = Math.max(754, y + 18); altri.forEach(([k, v], i) => { // a coppie; l'ultimo da solo prende tutta la riga
    const solo = altri.length % 2 && i === altri.length - 1, L = solo ? 888 : 432, X = 96 + (solo || !(i % 2) ? 0 : 456), alta = 132; riquadro(x, X, y, L, alta, 24, k === "Allergie" ? "#FFC2CE" : "#fff", { ombra: 6, bordo: 5 }); etichetta(k, X + 22, y + 17, L - 44);
    x.font = "700 34px Testo"; const una = x.measureText(v).width <= L - 44; scritta(x, v, X + 22, y + (una ? 57 : 50), L - 44, { font: "700 {}px Testo", px: una ? 34 : 29, min: 19, righe: una ? 1 : 2, alta: 1.12 }); if (solo || i % 2) y += alta + 22; });
  return y + 178;
}

/* ================= volantino ================= */
export async function smarrito(a, d, { SPECIE, MUSO, ilG, etaDi }) {
  await caratteri(); const W = 1080, H = 1350, [c, x] = foglio(W, H), f = await faccia(a, MUSO), fem = a.sesso === "f";
  x.fillStyle = "#E11D48"; x.fillRect(0, 0, W, H); puntini(x, 0, 0, W, H, "#C4123A");
  x.save(); x.translate(W / 2, 128); x.rotate(-0.025); scritta(x, fem ? "SMARRITA" : "SMARRITO", -490, -82, 980, { font: "400 {}px Titoli", px: 218, colore: "#FFD23F", contorno: 32, centro: true }); x.restore();
  foto(x, f, 60, 252, 560, 560, 44, a.tinta || "#FFD23F");
  riquadro(x, 652, 252, 356, 560, 44, CARTA, { ombra: 12, bordo: 8 }); let y = 280; y += scritta(x, a.nome, 680, y, 300, { font: "400 {}px Titoli", px: 92, min: 40, righe: 2, alta: 1.02 }).alto + 16;
  const dati = [a.razza || (a.specie !== "altro" ? SPECIE[a.specie] : ""), a.sesso ? (fem ? "Femmina" : "Maschio") : "", etaDi(a), a.colore, a.segni].filter(Boolean), resto = () => 784 - y;
  dati.forEach((v, i) => { const posto = resto() / (dati.length - i); if (posto < 24) return; y += scritta(x, v[0].toUpperCase() + v.slice(1), 680, y, 300, { font: i ? "500 {}px Testo" : "700 {}px Testo", px: 36, min: 20, righe: Math.max(1, Math.floor(posto / 36)), alta: 1.14 }).alto + 12; });
  riquadro(x, 60, 846, 948, 244, 36, CARTA, { ombra: 12, bordo: 8 }); y = 872; y += scritta(x, `Vist${fem ? "a" : "o"} l'ultima volta ${ilG(d.giorno)}`, 96, y, 876, { font: "700 {}px Testo", px: 32, colore: "#4B4164" }).alto + 8;
  y += scritta(x, d.dove, 96, y, 876, { font: "700 {}px Testo", px: 46, min: 28, righe: 2, alta: 1.1 }).alto + 8; if (d.nota) scritta(x, d.nota, 96, y, 876, { font: "500 {}px Testo", px: 34, min: 20, righe: Math.max(1, Math.floor((1078 - y) / 40)) });
  riquadro(x, 60, 1124, 948, 150, 36, "#FFD23F", { ombra: 12, bordo: 8 }); scritta(x, `Chiama ${d.tel}`, 90, 1154, 888, { font: "400 {}px Titoli", px: 100, min: 50, centro: true }); return file(c);
}
