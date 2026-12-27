// Dama Home · la facciata della casa e la prima pagina
import { S, e, n, ic, ava, coda, visibili, eTele, frase, dataB, giorno, ora, disp, NOMI_TIPO, mem } from "./base.js?v=__BUILD__";
import { Gruppo } from "./societa.js?v=__BUILD__";
import { casaAnimali } from "./animali.js?v=__BUILD__";
export const ICONA_MODO = { casa: "house", notte: "moon", fuori: "footprints", vacanza: "plane" };
const NOME_MODO = { casa: "In casa", notte: "Notte", fuori: "Fuori", vacanza: "Vacanza" };

export function fase(t = Date.now()) {
  const s = S.stato?.sole, g = giorno(t); let a = s?.alba, b = s?.tramonto;
  if (!a) { const z = new Date(g + "T00:00:00Z").getTime() - 36e5; a = z + 6.7 * 36e5 + 0; b = z + 18.4 * 36e5; }
  const m = 42 * 6e4;
  return { nome: Math.abs(t - a) < m ? "alba" : Math.abs(t - b) < m ? "tramonto" : t > a && t < b ? "giorno" : "notte", q: t > a && t < b ? (t - a) / (b - a) : ((t < a ? t + 864e5 : t) - b) / (864e5 - (b - a)) };
}
/* cielo a raggi, muri, tetto, vetri, persiane, colline, prato, porta, chioma */
const PAL = {
  notte: { c: ["#3A25A0", "#442DB4"], m: "#9B8CFF", m2: "#7A69E6", t: "#FF4D6D", t2: "#D6315A", v: "#2A1B75", p: "#2EC4F1", colle: "#5B3FD0", colle2: "#4A31B5", terra: "#1FA968", porta: "#FF8A3D", ch: "#24B870", ch2: "#3DDC84" },
  alba: { c: ["#FFA9C4", "#FFBDD2"], m: "#FFF0C9", m2: "#FFD98A", t: "#8A5CF6", t2: "#6F42DB", v: "#A9DDF0", p: "#FF4D6D", colle: "#FF8FB0", colle2: "#FF7A9E", terra: "#3DDC84", porta: "#2EC4F1", ch: "#24B870", ch2: "#7BEFAE" },
  giorno: { c: ["#4DD0F5", "#6BDBF9"], m: "#FFF6DC", m2: "#FFDD7A", t: "#FF4D6D", t2: "#E0305A", v: "#BFEFFF", p: "#8A5CF6", colle: "#7BEFAE", colle2: "#52E396", terra: "#2BC772", porta: "#FF8A3D", ch: "#1FB56C", ch2: "#7BEFAE" },
  tramonto: { c: ["#FF7E3D", "#FF9552"], m: "#FFE1B0", m2: "#FFC067", t: "#8A2FA8", t2: "#6D1F8A", v: "#7A5BD6", p: "#2EC4F1", colle: "#D9468F", colle2: "#B5327F", terra: "#5B3FD0", porta: "#FFD23F", ch: "#8A2FA8", ch2: "#B455D1" },
};
/** Una riga per stanza: che cosa succede dentro. */
export function stanze() {
  const l = visibili(), nomi = [...(S.stato?.stanze || []).map((s) => s.nome), ...l.map((d) => d.stanza)].filter((x, i, a) => x && a.indexOf(x) === i);
  return nomi.map((nome) => { const d = l.filter((x) => x.stanza === nome), on = d.filter((x) => x.online), t = on.filter((x) => typeof x.stato.temp === "number"); return { nome, d, luci: on.filter((x) => x.tipo === "luce" && x.stato.acceso), luciTot: d.filter((x) => x.tipo === "luce").length, clima: on.find((x) => /clima|termostato|riscaldamento/.test(x.tipo) && x.stato.acceso), tv: on.some((x) => x.tipo === "tv" && x.stato.acceso), aperto: on.some((x) => x.stato.aperto === true || x.stato.chiusa === false), tapp: on.find((x) => x.tipo === "tapparella" && x.stato.posizione != null)?.stato.posizione, temp: t.length ? t.reduce((a, x) => a + x.stato.temp, 0) / t.length : null, allarme: on.some((x) => x.stato.fumo || x.stato.gas || x.stato.acqua) }; }).filter((s) => s.d.length);
}
const casuale = (i) => { const x = Math.sin(i * 91.7) * 1e4; return x - Math.floor(x); };
export function facciata() {
  const f = fase(), P = PAL[f.nome], tutte = stanze(), st = tutte.filter((s) => !/giardin|cortil|balcon|terrazz|garage|box|ingress|estern/i.test(s.nome)).slice(0, 8), fuori = tutte.filter((s) => /ingress|estern/i.test(s.nome));
  const N = Math.max(st.length, 4), col = N <= 4 ? 2 : N <= 6 ? 3 : 4, rig = 2, fw = 42, fh = 52, px = col === 4 ? 66 : 76, W = col * px + 26, H = rig * 76 + 20, X = 200 - (W + 58) / 2, Y = 262 - H;
  const buio = f.nome !== "giorno", r = [];
  // cielo
  if (f.nome === "notte") for (let i = 0; i < 26; i++) { const x = n1(casuale(i) * 400), y = n1(26 + casuale(i + 50) * 130), k = 1.6 + casuale(i + 9) * 3; r.push(`<path class="nb" d="M${x} ${n1(y - k)}Q${x} ${y} ${n1(x + k)} ${y}Q${x} ${y} ${x} ${n1(y + k)}Q${x} ${y} ${n1(x - k)} ${y}Q${x} ${y} ${x} ${n1(y - k)}Z" fill="#FFE99B"/>`); }
  const sx = 34 + f.q * 332, sy = 122 - Math.sin(Math.max(0, Math.min(1, f.q)) * Math.PI) * 82;
  if (f.nome === "notte") r.push(`<path d="M${n1(sx + 6)} ${n1(sy - 17)}a19 19 0 1 0 12 27 15 15 0 0 1-12-27Z" fill="#FFE99B"/>`);
  else { const raggi = Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * 2 * Math.PI; return `<path d="M${n1(sx + Math.cos(a - 0.17) * 23)} ${n1(sy + Math.sin(a - 0.17) * 23)}L${n1(sx + Math.cos(a) * 34)} ${n1(sy + Math.sin(a) * 34)}L${n1(sx + Math.cos(a + 0.17) * 23)} ${n1(sy + Math.sin(a + 0.17) * 23)}Z" fill="#FFD23F"/>`; }).join(""); r.push(`${raggi}<circle cx="${n1(sx)}" cy="${n1(sy)}" r="18" fill="#FFD23F"/><circle class="nb" cx="${n1(sx - 6)}" cy="${n1(sy - 6)}" r="4.5" fill="#FFF3B8"/>`); }
  const me = S.stato?.meteo?.icona; if (/nube|pioggia|neve|temporale|nebbia/.test(me || "")) for (const [x, y, k] of [[66, 66, 1], [284, 50, 0.85], [352, 92, 0.66]].slice(0, me === "sole-nube" ? 2 : 3)) r.push(`<g transform="translate(${x} ${y}) scale(${k})"><path d="M-32 14c-16 0-15-21 1-21 2-18 27-21 33-6 12-8 27 2 23 14 15 1 11 13 0 13Z" fill="${f.nome === "notte" ? "#C9BEFF" : "#fff"}"/></g>`);
  if (/pioggia|temporale/.test(me || "")) for (let i = 0; i < 20; i++) { const x = casuale(i) * 400, y = 80 + casuale(i + 7) * 120; r.push(`<path class="nb" d="M${n1(x)} ${n1(y)}l-4 13" stroke="#fff" stroke-width="3" stroke-linecap="round"/>`); }
  if (me === "neve") for (let i = 0; i < 30; i++) r.push(`<circle class="nb" cx="${n1(casuale(i) * 400)}" cy="${n1(40 + casuale(i + 7) * 200)}" r="3" fill="#fff"/>`);
  // colline, prato, albero
  r.push(`<path d="M-806 298V206q100-34 200-8t200-6 200 8 200 14q76-44 156-16t140-8 116 12q100 14 200-6t200 6 200-8V298Z" fill="${P.colle}"/><path d="M-806 298V236q100-24 200-8t200-6 200 8 200 8q96-28 196-10t216-10q100-6 200 8t200-6 200 8V298Z" fill="${P.colle2}"/><path d="M-806 261H1006v37H-806Z" fill="${P.terra}"/>`);
  const ax = Math.max(15, X - 27); r.push(`<path d="M${n1(ax - 5)} 206h10v56h-10Z" fill="#B0662F"/><path d="M${n1(ax)} 134c17 0 23 15 19 25 12 9 8 27-3 31 3 15-11 25-16 21-6 4-19-6-16-21-11-4-15-22-3-31-4-10 2-25 19-25Z" fill="${P.ch}"/><path class="nb" d="M${n1(ax - 8)} 150q-6 5-4 12" stroke="${P.ch2}" stroke-width="5" stroke-linecap="round" fill="none"/>`);
  // casa
  r.push(`<path d="M${n1(X + W * 0.74)} ${Y - 44}h18v40h-18Z" fill="${P.m2}"/><path d="M${n1(X + W * 0.74 - 4)} ${Y - 51}h26v9h-26Z" fill="${P.t2}"/>`);
  r.push(`<rect x="${X}" y="${Y}" width="${W}" height="${H}" fill="${P.m}"/><rect class="nb" x="${X + W - 13}" y="${Y + 4}" width="11.5" height="${H - 5}" fill="${P.m2}"/>`);
  r.push(`<path d="M${X - 15} ${Y + 7} ${X + W / 2} ${Y - 60} ${X + W + 15} ${Y + 7}Z" fill="${P.t}"/><path class="nb" d="M${X + 6} ${Y - 0.5} ${X + W / 2} ${Y - 50}" stroke="#fff" stroke-opacity=".55" stroke-width="4.5" stroke-linecap="round" stroke-dasharray="26 9 200"/>`);
  r.push(`<circle cx="${X + W / 2}" cy="${Y - 20}" r="11" fill="${S.stato && S.rete ? "#FFD23F" : P.v}"/>`);
  // finestre
  for (let i = 0; i < col * rig; i++) {
    const s = st[i], c = i % col, g = Math.floor(i / col), x = X + 13 + c * px + (px - fw) / 2, y = Y + 15 + g * 76;
    const acc = s?.luci.length, tv = s?.tv && !acc, forza = acc ? Math.max(...s.luci.map((d) => d.stato.luminosita ?? 100)) / 100 : 0, tin = acc ? s.luci.find((d) => d.stato.colore?.s > 25)?.stato.colore : null, luce = tin ? `hsl(${Math.round(tin.h)} 95% 66%)` : "#FFE14D";
    r.push(`<g class="fin" ${s ? `data-a="stanza" data-nome="${e(s.nome)}" role="button" tabindex="0" aria-label="${e(s.nome)}: ${acc ? "luce accesa" : "luce spenta"}"` : ""}>`);
    r.push(`<rect class="nb" x="${x - 14}" y="${y - 6}" width="${fw + 28}" height="${fh + 18}" fill="#0000"/>`);
    r.push(`<g fill="${P.p}"><rect x="${x - 13}" y="${y - 1}" width="12" height="${fh + 2}" rx="2"/><rect x="${x + fw + 1}" y="${y - 1}" width="12" height="${fh + 2}" rx="2"/></g>`);
    r.push(`<rect class="vetro" x="${x}" y="${y}" width="${fw}" height="${fh}" rx="3" fill="${acc ? luce : tv ? "#8FB4FF" : P.v}" ${acc ? `fill-opacity="${n1(0.6 + forza * 0.4)}"` : ""}/>`);
    if (acc) r.push(`<path class="nb" d="M${x + 6} ${y + 15}l9-9M${x + 6} ${y + 25}l5-5" stroke="#fff" stroke-width="3" stroke-linecap="round"/>`);
    if (tv) r.push(`<rect class="nb" x="${x + 2}" y="${y + 2}" width="${fw - 4}" height="${fh - 4}" fill="#fff" opacity=".4"><animate attributeName="opacity" values=".4;.05;.55;.15;.4" dur="2.6s" repeatCount="indefinite"/></rect>`);
    if (s?.tapp != null && s.tapp < 99) { const h = Math.max(4, fh * (1 - s.tapp / 100)); r.push(`<rect x="${x}" y="${y}" width="${fw}" height="${n1(h)}" fill="${P.p}"/>`); for (let k = 8; k < h - 2; k += 8) r.push(`<path class="nb" d="M${x + 2} ${y + k}h${fw - 4}" stroke="#1B1230" stroke-opacity=".5" stroke-width="1.6"/>`); }
    else r.push(`<path d="M${x + fw / 2} ${y}v${fh}M${x} ${y + 21}h${fw}" fill="none"/>`);
    r.push(`<rect x="${x - 5}" y="${y + fh}" width="${fw + 10}" height="6" rx="2" fill="${P.m2}"/>`);
    if (s?.clima) { const caldo = /hot|heat|cald/i.test(s.clima.stato.modalita || "") || s.clima.tipo !== "clima"; r.push(`<circle cx="${x + fw}" cy="${y + fh - 1}" r="9.5" fill="${caldo ? "#FF8A3D" : "#2EC4F1"}"/>${caldo ? `<path class="nb" d="M${x + fw} ${y + fh - 7}c3.9 3.6 4.7 5.2 4.7 7.200a4.7 4.7 0 0 1-9.4 0c0-1.6.9-2.7 2-3.7.2 1 .9 1.7 1.5 1.9.2-2.1.4-3.8 1.2-5.400Z" fill="#fff"/>` : `<path class="nb" d="M${x + fw} ${y + fh - 6.2}v10.400M${x + fw - 4.5} ${y + fh - 3.6}l9 5.200M${x + fw + 4.5} ${y + fh - 3.6}l-9 5.2" stroke="#fff" stroke-width="2" stroke-linecap="round"/>`}`); }
    if (s?.aperto || s?.allarme) r.push(`<circle cx="${x + 1}" cy="${y + 1}" r="8.5" fill="#FF4D6D"/><path class="nb" d="M${x + 1} ${y - 3}v4.200M${x + 1} ${y + 4.7}v.2" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/>`);
    r.push("</g>");
  }
  // ingresso con lanterna: racconta la modalità
  const ix = X + W, iy = 186, m = S.stato?.modo || "casa", ap = fuori.some((s) => s.aperto), lant = fuori.some((s) => s.luci.length) || (buio && m !== "vacanza" && m !== "notte");
  r.push(`<g class="fin" ${fuori[0] ? `data-a="stanza" data-nome="${e(fuori[0].nome)}" role="button" tabindex="0" aria-label="Ingresso: ${ap ? "aperto" : "chiuso"}"` : ""}><rect x="${ix}" y="${iy}" width="56" height="76" fill="${P.m2}"/><path d="M${ix - 1} ${iy + 4}v-12l64 11v7h-64Z" fill="${P.t}"/>`);
  r.push(ap ? `<path d="M${ix + 14} ${iy + 76}v-38a14 14 0 0 1 28 0v38Z" fill="#1B1230"/><path d="M${ix + 14} ${iy + 34}l-10 6v44l10-8Z" fill="${P.porta}"/><circle cx="${ix + 44}" cy="${iy + 24}" r="8" fill="#FF4D6D"/><path class="nb" d="M${ix + 44} ${iy + 20}v4.500M${ix + 44} ${iy + 28}v.2" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/>` : `<path d="M${ix + 14} ${iy + 76}v-38a14 14 0 0 1 28 0v38Z" fill="${P.porta}"/><circle class="nb" cx="${ix + 36}" cy="${iy + 54}" r="2.6" fill="#1B1230"/>`);
  r.push(`<rect x="${ix + 23}" y="${iy + 8}" width="10" height="11" rx="2.5" fill="${lant ? "#FFE14D" : "#fff"}"/></g>`);
  if (m === "fuori" || m === "vacanza" || (m === "notte" && S.stato?.opzioni?.guardiaNotte !== false)) r.push(`<g transform="translate(${X + W / 2} ${Y - 20}) scale(1.35)"><path d="M0-13 11-9v8c0 7-5 11-11 14-6-3-11-7-11-14v-8Z" fill="#3DDC84" style="stroke-width:1.9"/><path class="nb" d="m-4.5 0 3.2 3.400L4.7-3.5" fill="none" stroke="#1B1230" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/></g>`);
  return { svg: `<svg class="facciata" viewBox="0 18 400 256" preserveAspectRatio="xMidYMax meet" role="group" aria-label="La tua casa">${r.join("")}</svg>`, cielo: `repeating-conic-gradient(from 4deg at ${n1((sx / 400) * 100)}% ${n1(((sy + 90) / 360) * 100)}%,${P.c[0]} 0 11.25deg,${P.c[1]} 11.25deg 22.5deg)`, fase: f.nome };
}
const n1 = (x) => Math.round(x * 10) / 10;

/* ---- piastrella di un dispositivo ---- */
const FREDDO = (d) => (d.tipo === "clima" && /cold|cool|freddo/i.test(d.stato.modalita || "")) || /deumidificatore|umidificatore|purificatore|ventilatore/.test(d.tipo);
export function piastrella(d) {
  const s = d.stato, puo = d.comandi.some((c) => c.k === "acceso"), on = d.online && (s.acceso === true || (d.tipo === "tapparella" && s.posizione > 1) || (d.tipo === "sensore" && s.movimento)), male = d.online && (s.aperto === true || s.chiusa === false || s.fumo || s.gas || s.acqua || s.guasto);
  const lv = d.tipo === "luce" && on && s.luminosita != null ? s.luminosita : d.tipo === "tapparella" && s.posizione != null ? s.posizione : null, ico = d.tipo === "sensore" ? (s.aperto != null ? (s.aperto ? "door-open" : "door-closed") : s.temp != null ? "thermometer" : "radar") : d.tipo === "serratura" && s.chiusa === false ? "lock-open" : d.tipo;
  return `<div data-t="${e(d.tipo)}" class="pia ${on ? "on" : ""} ${on && FREDDO(d) ? "freddo" : ""} ${male ? "guasto" : ""} ${d.online ? "" : "via"} ${S.attese.has(d.id) ? "attesa" : ""}"><button class="apri" data-a="dispositivo" data-id="${e(d.id)}" aria-label="${e(d.nome)}, ${e(frase(d))}"></button>
  <div class="su">${puo ? `<button class="icona" data-a="accendi" data-id="${e(d.id)}" role="switch" aria-checked="${!!s.acceso}" aria-label="${s.acceso ? "Spegni" : "Accendi"} ${e(d.nome)}">${ic(ico)}</button>` : `<span class="icona">${ic(ico)}</span>`}${!d.online ? ic("wifi-off", "tenue") : typeof s.batteria === "number" && s.batteria <= 20 ? ic("battery-low", "stelo") : d.privato ? `<span class="eti" aria-label="Lo vedi solo tu">${ic("lock", "mini")}</span>` : d.di && d.di !== S.stato.io.id ? ava(S.stato.famiglia.find((x) => x.id === d.di), "s") : d.servizio === "prova" ? '<span class="eti">prova</span>' : ""}</div>
  <b>${e(d.nome)}</b><small>${e(frase(d))}</small>${lv != null ? `<div class="livello"><i style="width:${lv}%"></i></div>` : ""}</div>`;
}
export function quadroTele(d, extra = "") {
  const f = d.foto ? `/api/foto-file?id=${encodeURIComponent(d.id)}&t=${d.foto}` : "";
  const dentro = d.stato.privacy ? `<div class="buio">${ic("eye-off")}In privacy</div>` : !d.online ? `<div class="buio">${ic("wifi-off")}Scollegata</div>` : f ? `<img src="${f}" alt="" loading="lazy">` : d.servizio === "prova" ? scenaFinta(d) : `<div class="buio">${ic(d.tipo)}Tocca per la diretta</div>`;
  return `<button class="tele" data-a="dispositivo" data-id="${e(d.id)}" ${extra}>${dentro}<span class="velo"><span class="sp">${e(d.nome)}<small>${f ? `Foto di ${ora(d.foto)}` : e(frase(d))}</small></span>${d.stato.ultimoMovimento && Date.now() - d.stato.ultimoMovimento < 6e5 ? '<span class="vivo">movimento</span>' : ic("play")}</span></button>`;
}
/** Immagine disegnata per la casa di prova: non è una telecamera vera, e lo dice. */
export function scenaFinta(d) {
  const nt = fase().nome === "notte", g = /garage/i.test(d.nome), i = /citof|ingress/i.test(d.nome);
  return `<svg class="finta" viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice"><rect width="320" height="180" fill="${nt ? "#16252C" : g ? "#8E9A9C" : "#A9CBD8"}"/>${g ? `<path d="M0 120h320v60H0Z" fill="#5A6668"/><path d="M84 128c4-26 16-34 40-34h50c22 0 36 12 46 30l18 4v18H76v-14Z" fill="#B5432F"/><circle cx="112" cy="146" r="14" fill="#1E2628"/><circle cx="206" cy="146" r="14" fill="#1E2628"/><path d="M112 118l10-16h34v16Zm52-16h16l16 16h-32Z" fill="#CFE3EA"/>` : i ? `<path d="M0 134h320v46H0Z" fill="#7E8C84"/><path d="M206 30h84v110h-84Z" fill="#6E4A30"/><circle cx="218" cy="92" r="4" fill="#E8C27A"/><path d="M40 134c0-34 12-52 34-52s34 18 34 52Z" fill="#35525E"/><circle cx="74" cy="62" r="19" fill="#D9A989"/>` : `<path d="M0 118q80-26 160-8t160-10v80H0Z" fill="#6F9C7C"/><rect x="224" y="62" width="10" height="66" fill="#5B4632"/><circle cx="229" cy="52" r="32" fill="#4C7F62"/><path d="M0 128h320" stroke="#E9EFEA" stroke-width="4" stroke-dasharray="4 14"/><circle cx="60" cy="38" r="15" fill="#FFE28A"/>`}<text stroke="#1B1230" stroke-width="3" paint-order="stroke" stroke-linejoin="round" x="12" y="24" font-family="Testo" font-size="13" font-weight="600" fill="#fff">Immagine di prova</text></svg>`;
}
const buon = () => { const h = +ora(Date.now()).slice(0, 2); return h < 5 ? "Buonanotte" : h < 13 ? "Buongiorno" : h < 18 ? "Buon pomeriggio" : "Buonasera"; };
export function polso() {
  if (!S.rete) return `<span class="polso fermo">${ic("wifi-off")}Senza rete${coda().length ? ` · ${coda().length} da mandare` : ""}</span>`;
  return `<span class="polso" title="Si aggiorna ogni 10 secondi"><svg viewBox="0 0 20 20"><circle class="g" cx="10" cy="10" r="7"/><circle class="r" cx="10" cy="10" r="7"/></svg>In diretta</span>`;
}
function racconto() {
  const l = visibili().filter((d) => d.online), lu = l.filter((d) => d.tipo === "luce" && d.stato.acceso), t = l.filter((d) => typeof d.stato.temp === "number" && d.stanza), a = l.filter((d) => d.stato.aperto === true || d.stato.chiusa === false), haS = l.some((d) => d.stato.aperto != null || d.stato.chiusa != null), w = l.reduce((x, d) => x + (d.stato.potenza || 0), 0), p = [];
  if (l.some((d) => d.tipo === "luce")) p.push(lu.length ? (lu.length === 1 ? `È accesa ${/^luc/i.test(lu[0].nome) ? "" : "la luce "}<b>${e(lu[0].nome)}</b>.` : `Ci sono <b>${lu.length} luci accese</b>.`) : "Le luci sono spente.");
  if (t.length) p.push(`In casa ci sono <b>${n(t.reduce((x, d) => x + d.stato.temp, 0) / t.length)} gradi</b>${S.stato.meteo ? `, fuori ${S.stato.meteo.gradi}` : ""}.`); else if (S.stato.meteo) p.push(`Fuori ci sono <b>${S.stato.meteo.gradi} gradi</b>, ${e(S.stato.meteo.testo)}.`);
  if (haS) p.push(a.length ? `<b style="color:var(--rosso)">${a.length === 1 ? "È aperto: " + e(a[0].nome) : a.length + " cose sono aperte"}.</b>` : "È tutto chiuso.");
  if (w > 5) p.push(`Stai consumando ${n(w, 0)} watt.`);
  return p.join(" ");
}
export const daFare = () => (S.stato.voci || []).filter((v) => !v.fatto && ["scadenza", "faccenda", "manutenzione", "ricordo"].includes(v.tipo) && v.data).sort((a, b) => a.data.localeCompare(b.data));
/** Le note come foglietti attaccati, su due colonne. */
export function foglietti(l, righe = 9) {
  const uno = (x) => `<button class="foglietto n-${/^(giallo|rosa|cielo|verde|viola|arancio)$/.test(x.colore) ? x.colore : "giallo"}" data-a="voce" data-id="${e(x.id)}">${x.fissata ? ic("pin") : ""}<b>${e(x.nome)}</b>${x.note && x.note !== x.nome ? `<p style="-webkit-line-clamp:${righe}">${e(x.note)}</p>` : ""}<small>${x.attesa ? ic("wifi-off") + "da mandare" : x.privata ? ic("lock") + "solo tua" : e(x.da || "")}</small></button>`;
  return `<div class="foglietti">${[0, 1].map((k) => `<div>${l.filter((_, i) => i % 2 === k).map(uno).join("")}</div>`).join("")}</div>`;
}
export function vistaCasa() {
  const s = S.stato, l = visibili(), f = facciata(), sc = s.scene.filter((x) => x.preferita), pf = l.filter((d) => d.preferito), te = l.filter(eTele), g = giorno(), df = daFare().filter((v) => v.data <= giorno(Date.now() + 2 * 864e5)).slice(0, 4), osp = s.io.ruolo === "ospite";
  const rotti = (s.servizi || []).filter((x) => x.stato === "errore"), st = stanze(), fam = (s.famiglia || []).filter((p) => p.attivo && p.ruolo !== "ospite" && p.id !== s.io.id), note = (s.voci || []).filter((v) => v.tipo === "nota" && v.fissata), scelti = pf.length ? pf : l.filter((d) => !eTele(d) && d.tipo !== "sensore").slice(0, 6), bach = (s.voci || []).filter((v) => v.tipo === "bacheca" && !v.fatto).at(-1);
  return `<section class="cielo" data-fase="${f.fase}" style="background:${f.cielo}"><header class="testa"><div class="sp"><h1>${buon()}, ${e(s.io.nome.split(" ")[0])}</h1><p>${s.meteo ? `${s.meteo.gradi}° · ` : ""}<span id="polso">${polso()}</span></p></div><div class="tre_"><button type="button" class="ins-av" data-insieme="profilo" aria-label="Profilo"></button>${s.io.ruolo === "ospite" ? "" : `<a class="tondo" href="#altro" aria-label="Menu">${ic("menu")}</a>`}<button type="button" class="ins-au" data-insieme="audio" aria-label="Musica e suoni"></button></div></header>${f.svg}</section>
  ${osp ? "<div style='height:14px'></div>" : `<div class="modi" role="group" aria-label="Modalità della casa">${Object.keys(NOME_MODO).map((m) => `<button data-a="modo" data-m="${m}" aria-pressed="${s.modo === m}">${ic(ICONA_MODO[m])}${NOME_MODO[m]}</button>`).join("")}</div>`}
  ${l.length ? `<div class="fumetto dice">${racconto()}</div>` : ""}
  ${!osp && fam.length ? `<div class="scorri" style="margin-bottom:6px;gap:16px">${[{ id: "tutti", nome: "Tutti", foto: s.casa.foto, colore: "#FF4D6D" }, ...fam].map((p) => `<a class="persona" style="width:66px" href="#messaggi/${e(p.id)}">${ava(p, "m")}${s.chat?.[p.id]?.nuovi ? `<span class="bollo" style="right:0">${s.chat[p.id].nuovi}</span>` : ""}<small>${e(p.nome.split(" ")[0])}</small></a>`).join("")}</div>` : ""}
  ${s.prova && !osp ? `<div class="nota riga"><span class="sp">Questa è una <b>casa di prova</b>, con dispositivi finti. Collega i tuoi account per vedere i tuoi.</span><a class="bot min pieno" href="#account">Collega</a></div>` : ""}
  ${rotti.map((r) => `<a class="nota r riga" href="#account/${r.id}" style="text-decoration:none;margin-top:12px">${ic("triangle-alert")}<span class="sp"><b>${e(r.nome)}</b>: ${e(r.messaggio)}</span></a>`).join("")}
  ${!l.length ? (osp ? `<div class="box centro" style="margin-top:4px"><h2>Ancora niente da vedere</h2><p class="tenue" style="margin-top:8px">Quando la famiglia collega i dispositivi, li trovi qui.</p></div>` : `<div class="box centro" style="margin-top:4px"><h2>Portiamo dentro la tua casa</h2><p class="tenue" style="margin:8px 0 18px">Luci, TV, telecamere, clima, Alexa e Siri: ti accompagno un passo alla volta. Oppure guarda prima come funziona con una casa di prova.</p><a class="bot pieno largo" href="#account">${ic("link")}Collega i dispositivi</a><button class="bot largo" style="margin-top:10px" data-a="prova" data-v="1">${ic("sparkles")}Apri la casa di prova</button></div>`) : ""}
  ${bach ? `<a class="nota v riga" href="#gestione/bacheca" style="text-decoration:none;margin-top:12px">${ic("megaphone")}<span class="sp"><b>${e(bach.da || "Bacheca")}:</b> ${e(Gruppo.pulito(bach.nome))}</span></a>` : ""}
  ${note.length ? `<div style="margin-top:18px">${foglietti(note.slice(0, 4), 3)}</div>` : ""}
  ${s.apple?.length ? `<div class="titoletto"><h2>I miei comandi iPhone</h2><a href="#account/apple">Modifica</a></div><div class="scorri">${s.apple.map((x) => `<a class="scena" style="color:inherit;text-decoration:none" href="shortcuts://run-shortcut?name=${encodeURIComponent(x.nome)}"><i>${ic(x.icona || "apple")}</i>${e(x.nome)}</a>`).join("")}</div>` : ""}
  ${sc.length ? `<div class="titoletto"><h2>Scene</h2>${osp ? "" : '<a href="#scene">Modifica</a>'}</div><div class="scorri">${sc.map((x) => `<button class="scena" data-a="scena" data-id="${e(x.id)}"><i>${ic(ICONE_SCENA[x.icona] || "sparkles")}</i>${e(x.nome)}</button>`).join("")}</div>` : ""}
  ${scelti.length ? `<div class="titoletto"><h2>${pf.length ? "Preferiti" : "Dispositivi"}</h2><a href="#dispositivi">Vedi tutti</a></div><div class="griglia">${scelti.map(piastrella).join("")}</div>` : ""}
  ${te.length ? `<div class="titoletto"><h2>Telecamere</h2><a href="#telecamere">Vedi tutte</a></div><div class="scorri">${te.map((d) => quadroTele(d)).join("")}</div>` : ""}
  ${casaAnimali()}
  ${df.length ? `<div class="titoletto"><h2>Da fare</h2><a href="#gestione">Vedi tutto</a></div><div class="lista">${df.map((v) => rigaVoce(v)).join("")}</div>` : ""}
  ${st.length ? `<div class="titoletto"><h2>Stanze</h2></div><div class="lista">${st.map((x) => `<button data-a="stanza" data-nome="${e(x.nome)}"><span class="icona">${ic(x.luci.length ? "lightbulb" : "door-closed")}</span><span class="sp"><b>${e(x.nome)}</b><small>${[x.luciTot ? (x.luci.length ? `${x.luci.length} ${x.luci.length === 1 ? "luce accesa" : "luci accese"}` : "Luci spente") : `${x.d.length} ${x.d.length === 1 ? "dispositivo" : "dispositivi"}`, x.aperto ? "qualcosa è aperto" : ""].filter(Boolean).join(" · ")}</small></span>${x.temp != null ? `<span class="num" style="font-size:1.15rem">${n(x.temp)}°</span>` : ""}${ic("chevron-right", "fr")}</button>`).join("")}</div>` : ""}`;
}
export const ICONE_SCENA = { sole: "sun", porta: "footprints", casa: "house", luna: "moon", film: "clapperboard", scena: "sparkles", cena: "utensils", libro: "book-open", musica: "music", letto: "bed", festa: "party-popper", caffe: "coffee", fuoco: "flame", fresco: "snowflake", fulmine: "zap" };
export function rigaVoce(v) {
  const sc = v.data && !v.fatto && v.data < giorno(), ico = { scadenza: "receipt", faccenda: "broom", manutenzione: "wrench", ricordo: "bell-ring" }[v.tipo];
  return `<div class="${v.fatto ? "fatta" : ""}"><button class="tacca" role="checkbox" aria-checked="${!!v.fatto}" data-a="fatto" data-id="${e(v.id)}" aria-label="Segna come fatto: ${e(v.nome)}">${ic("check")}</button><button class="sp" data-a="voce" data-id="${e(v.id)}"><b>${e(v.nome)}</b><small>${[v.data ? (sc ? `<span class="eti no">era per ${dataB(v.data, 1)}</span>` : dataB(v.data)) : "", v.ora ? "alle " + e(v.ora) : "", v.privata ? "solo tuo" : "", v.per ? "per " + e(v.per === S.stato.io.id ? "te" : S.stato.famiglia.find((p) => p.id === v.per)?.nome || "tutti") : "", v.attesa ? "parte appena torna la rete" : "", v.importo ? n(v.importo, 2) + " €" : "", v.chi ? "tocca a " + e(v.chi) : "", v.quantita ? e(v.quantita) : "", v.note ? e(v.note.slice(0, 60)) : ""].filter(Boolean).join(" · ")}</small></button>${ico ? ic(ico, "fr") : ""}</div>`;
}
