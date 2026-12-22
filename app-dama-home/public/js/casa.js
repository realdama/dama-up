// Dama Home · la facciata della casa e la prima pagina
import { S, e, n, ic, visibili, eTele, frase, dataB, giorno, ora, disp, NOMI_TIPO, mem } from "./base.js?v=__BUILD__";
export const ICONA_MODO = { casa: "house", notte: "moon", fuori: "footprints", vacanza: "plane" };
const NOME_MODO = { casa: "In casa", notte: "Notte", fuori: "Fuori", vacanza: "Vacanza" };

export function fase(t = Date.now()) {
  const s = S.stato?.sole, g = giorno(t); let a = s?.alba, b = s?.tramonto;
  if (!a) { const z = new Date(g + "T00:00:00Z").getTime() - 36e5; a = z + 6.7 * 36e5 + 0; b = z + 18.4 * 36e5; }
  const m = 42 * 6e4;
  return { nome: Math.abs(t - a) < m ? "alba" : Math.abs(t - b) < m ? "tramonto" : t > a && t < b ? "giorno" : "notte", q: t > a && t < b ? (t - a) / (b - a) : ((t < a ? t + 864e5 : t) - b) / (864e5 - (b - a)) };
}
const PAL = {
  notte: { c: ["#0A1730", "#173049", "#2A4B62"], m: "#3D5566", m2: "#33495A", t: "#20343F", t2: "#182932", v: "#13242F", p: "#1D4A4C", colle: "#122A35", colle2: "#0E2029", terra: "#0E1F27", porta: "#5B3B26", tronco: "#1C2B2E" },
  alba: { c: ["#41538A", "#DE8F82", "#F9CF9B"], m: "#EBC9A5", m2: "#D9B08D", t: "#8F4433", t2: "#7A392C", v: "#7E8FA6", p: "#2E6A68", colle: "#8A7A86", colle2: "#5E6B72", terra: "#46575A", porta: "#7A4A2B", tronco: "#4B4038" },
  giorno: { c: ["#79B9DC", "#B9DDEA", "#E3F1EE"], m: "#F6E4C8", m2: "#E8D0AC", t: "#B9593C", t2: "#A04A31", v: "#9DBFCB", p: "#2F7F78", colle: "#93BDA6", colle2: "#6FA38B", terra: "#5C8E77", porta: "#8A5230", tronco: "#6B5138" },
  tramonto: { c: ["#2C3B6C", "#B65A7B", "#F6A866"], m: "#D6A184", m2: "#C28B71", t: "#6E3331", t2: "#5B2A2B", v: "#4C5470", p: "#26595A", colle: "#64476A", colle2: "#40385A", terra: "#2C3448", porta: "#5E3822", tronco: "#33293A" },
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
  if (f.nome === "notte") for (let i = 0; i < 34; i++) r.push(`<circle cx="${n1(casuale(i) * 400)}" cy="${n1(casuale(i + 50) * 150)}" r="${n1(0.6 + casuale(i + 9) * 1.1)}" fill="#fff" opacity="${n1(0.3 + casuale(i + 3) * 0.6)}"/>`);
  const sx = 26 + f.q * 348, sy = 120 - Math.sin(Math.max(0, Math.min(1, f.q)) * Math.PI) * 88;
  if (f.nome === "notte") r.push(`<circle cx="${n1(sx)}" cy="${n1(sy)}" r="13" fill="#F5EBD0"/><circle cx="${n1(sx + 5.5)}" cy="${n1(sy - 3.5)}" r="11.5" fill="#142C45"/>`);
  else { const c = f.nome === "giorno" ? "#FFE28A" : "#FFD9A0"; r.push(`<circle cx="${n1(sx)}" cy="${n1(sy)}" r="34" fill="${c}" opacity=".25"/><circle cx="${n1(sx)}" cy="${n1(sy)}" r="16" fill="${c}"/>`); }
  const me = S.stato?.meteo?.icona; if (/nube|pioggia|neve|temporale|nebbia/.test(me || "")) for (const [x, y, k] of [[70, 58, 1], [262, 40, 0.85], [340, 84, 0.7]].slice(0, me === "sole-nube" ? 2 : 3)) r.push(`<g fill="#fff" opacity="${buio ? 0.17 : 0.8}" transform="translate(${x} ${y}) scale(${k})"><ellipse rx="34" ry="11" cy="9"/><circle cx="-11" r="13"/><circle cx="9" cy="-5" r="16"/></g>`);
  if (/pioggia|temporale/.test(me || "")) for (let i = 0; i < 26; i++) { const x = casuale(i) * 400, y = 70 + casuale(i + 7) * 130; r.push(`<path d="M${n1(x)} ${n1(y)}l-3 11" stroke="#BFE0EE" stroke-width="1.5" opacity=".55"/>`); }
  if (me === "neve") for (let i = 0; i < 34; i++) r.push(`<circle cx="${n1(casuale(i) * 400)}" cy="${n1(40 + casuale(i + 7) * 200)}" r="1.8" fill="#fff" opacity=".85"/>`);
  // colline, terra, albero
  r.push(`<path d="M0 214q70-44 150-16t140-8 110 12v70H0Z" fill="${P.colle}"/><path d="M0 236q90-28 190-10t210-10v60H0Z" fill="${P.colle2}"/><rect y="260" width="400" height="22" fill="${P.terra}"/>`);
  const ax = X - 26; r.push(`<rect x="${n1(ax - 3)}" y="214" width="6" height="48" fill="${P.tronco}"/><path d="M${n1(ax)} 128c17 0 21 34 21 60s-9 36-21 36-21-10-21-36 4-60 21-60Z" fill="${P.p}" opacity=".95"/>`);
  // casa
  r.push(`<path d="M${X + W * 0.76} ${Y - 40}h15v34h-15Z" fill="${P.m2}"/><path d="M${X + W * 0.76 - 3} ${Y - 45}h21v7h-21Z" fill="${P.t}"/>`);
  r.push(`<rect x="${X}" y="${Y}" width="${W}" height="${H}" fill="${P.m}"/><rect x="${X + W - 14}" y="${Y}" width="14" height="${H}" fill="${P.m2}" opacity=".6"/>`);
  r.push(`<path d="M${X - 13} ${Y + 5} ${X + W / 2} ${Y - 56} ${X + W + 13} ${Y + 5}Z" fill="${P.t}"/><path d="M${X + W / 2} ${Y - 56} ${X + W + 13} ${Y + 5}h-26Z" fill="${P.t2}"/>`);
  r.push(`<circle cx="${X + W / 2}" cy="${Y - 19}" r="9.5" fill="${P.m2}"/><circle cx="${X + W / 2}" cy="${Y - 19}" r="6.5" fill="${S.stato && S.rete ? "#FFC860" : P.v}"/>`);
  // finestre
  for (let i = 0; i < col * rig; i++) {
    const s = st[i], c = i % col, g = Math.floor(i / col), x = X + 13 + c * px + (px - fw) / 2, y = Y + 15 + g * 76;
    const acc = s?.luci.length, tv = s?.tv && !acc, forza = acc ? Math.max(...s.luci.map((d) => d.stato.luminosita ?? 100)) / 100 : 0;
    r.push(`<g class="fin" ${s ? `data-a="stanza" data-nome="${e(s.nome)}" role="button" tabindex="0" aria-label="${e(s.nome)}: ${acc ? "luce accesa" : "luce spenta"}"` : ""}>`);
    r.push(`<rect x="${x - 14}" y="${y - 6}" width="${fw + 28}" height="${fh + 18}" fill="#0000"/>`);
    r.push(`<circle class="alone" cx="${x + fw / 2}" cy="${y + fh / 2}" r="46" fill="url(#gl)" opacity="${acc ? (buio ? 0.35 + forza * 0.6 : 0.3) : 0}"/>`);
    r.push(`<rect x="${x - 3}" y="${y - 3}" width="${fw + 6}" height="${fh + 6}" rx="3" fill="${P.m2}"/><rect class="vetro" x="${x}" y="${y}" width="${fw}" height="${fh}" fill="${acc ? "url(#lu)" : tv ? "#7FA7F5" : P.v}" fill-opacity="${acc ? 0.55 + forza * 0.45 : 1}"/>`);
    if (tv) r.push(`<rect x="${x}" y="${y}" width="${fw}" height="${fh}" fill="#DCE7FF" opacity=".3"><animate attributeName="opacity" values=".3;.05;.45;.15;.3" dur="2.6s" repeatCount="indefinite"/></rect>`);
    if (s?.tapp != null && s.tapp < 99) { const h = fh * (1 - s.tapp / 100); r.push(`<rect x="${x}" y="${y}" width="${fw}" height="${n1(h)}" fill="${P.p}"/>`); for (let k = 5; k < h; k += 6) r.push(`<path d="M${x} ${y + k}h${fw}" stroke="#0003" stroke-width="1.2"/>`); }
    r.push(`<path d="M${x + fw / 2} ${y}v${fh}M${x} ${y + 19}h${fw}" stroke="${P.m2}" stroke-width="2.6"/>`);
    r.push(`<g fill="${P.p}"><rect x="${x - 14}" y="${y - 2}" width="10" height="${fh + 4}" rx="1.5"/><rect x="${x + fw + 4}" y="${y - 2}" width="10" height="${fh + 4}" rx="1.5"/></g><rect x="${x - 6}" y="${y + fh + 3}" width="${fw + 12}" height="4.5" rx="1" fill="${P.m2}"/>`);
    if (s?.clima) { const caldo = /hot|heat|cald/i.test(s.clima.stato.modalita || "") || s.clima.tipo !== "clima"; r.push(`<circle cx="${x + fw - 1}" cy="${y + fh - 1}" r="8.5" fill="${caldo ? "#F0683C" : "#4DA3D8"}" stroke="${P.m}" stroke-width="2"/>${caldo ? `<path d="M${x + fw - 1} ${y + fh - 6.4}c3.6 3.4 4.4 5 4.4 6.8a4.4 4.4 0 0 1-8.8 0c0-1.5.8-2.5 1.9-3.5.2 1 .8 1.6 1.4 1.8.2-2 .3-3.600 1.100-5.100Z" fill="#fff"/>` : `<path d="M${x + fw - 1} ${y + fh - 6}v10M${x + fw - 5.4} ${y + fh - 3.500}l8.800 5M${x + fw + 3.4} ${y + fh - 3.500}l-8.800 5" stroke="#fff" stroke-width="1.700" stroke-linecap="round"/>`}`); }
    if (s?.aperto || s?.allarme) r.push(`<circle cx="${x + 1}" cy="${y + 1}" r="7" fill="#E5402B" stroke="${P.m}" stroke-width="2"/><path d="M${x + 1} ${y - 2.600}v3.600M${x + 1} ${y + 3.700}v.2" stroke="#fff" stroke-width="2" stroke-linecap="round"/>`);
    r.push("</g>");
  }
  // ingresso con lanterna: racconta la modalità
  const ix = X + W, iy = 186, m = S.stato?.modo || "casa", ap = fuori.some((s) => s.aperto), lant = fuori.some((s) => s.luci.length) || (buio && m !== "vacanza" && m !== "notte");
  r.push(`<g class="fin" ${fuori[0] ? `data-a="stanza" data-nome="${e(fuori[0].nome)}" role="button" tabindex="0" aria-label="Ingresso: ${ap ? "aperto" : "chiuso"}"` : ""}><rect x="${ix}" y="${iy}" width="56" height="76" fill="${P.m2}"/><path d="M${ix - 2} ${iy + 3}v-9l62 9v5h-62Z" fill="${P.t}"/>`);
  r.push(`<rect x="${ix + 13}" y="${iy + 20}" width="30" height="56" rx="15" fill="${P.m}"/>` + (ap ? `<rect x="${ix + 16}" y="${iy + 23}" width="24" height="53" rx="12" fill="#1A120C"/><path d="M${ix + 16} ${iy + 30}l-9 6v44l9-4Z" fill="${P.porta}" stroke="#E5402B" stroke-width="2"/>` : `<rect x="${ix + 16}" y="${iy + 23}" width="24" height="53" rx="12" fill="${P.porta}"/><circle cx="${ix + 36}" cy="${iy + 52}" r="1.900" fill="#FFD58A"/>`));
  r.push(`<circle class="alone" cx="${ix + 28}" cy="${iy + 14}" r="26" fill="url(#gl)" opacity="${lant ? 0.85 : 0}"/><rect x="${ix + 25}" y="${iy + 9}" width="6" height="9" rx="1.500" fill="${lant ? "#FFD98C" : P.t2}"/></g>`);
  if (m === "fuori" || m === "vacanza" || (m === "notte" && S.stato?.opzioni?.guardiaNotte !== false)) r.push(`<g transform="translate(${X + W / 2} ${Y - 19}) scale(1.12)"><path d="M0-13 11-9v8c0 7-5 11-11 14-6-3-11-7-11-14v-8Z" fill="#5CC7B8" stroke="#fff" stroke-opacity=".85" stroke-width="1.800"/><path d="m-4.500 0 3.200 3.400L4.700-3.500" fill="none" stroke="#06312C" stroke-width="2.400" stroke-linecap="round" stroke-linejoin="round"/></g>`);
  return { svg: `<svg class="facciata" viewBox="0 22 400 252" preserveAspectRatio="xMidYMax slice" role="group" aria-label="La tua casa"><defs><radialGradient id="gl"><stop offset="0" stop-color="#FFC45A" stop-opacity=".9"/><stop offset=".45" stop-color="#FFB03B" stop-opacity=".32"/><stop offset="1" stop-color="#FFB03B" stop-opacity="0"/></radialGradient><linearGradient id="lu" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFF0C2"/><stop offset="1" stop-color="#FFB94D"/></linearGradient></defs>${r.join("")}</svg>`, cielo: `linear-gradient(${P.c[0]},${P.c[1]} 62%,${P.c[2]})`, fase: f.nome };
}
const n1 = (x) => Math.round(x * 10) / 10;

/* ---- piastrella di un dispositivo ---- */
const FREDDO = (d) => (d.tipo === "clima" && /cold|cool|freddo/i.test(d.stato.modalita || "")) || /deumidificatore|umidificatore|purificatore|ventilatore/.test(d.tipo);
export function piastrella(d) {
  const s = d.stato, puo = d.comandi.some((c) => c.k === "acceso"), on = d.online && (s.acceso === true || (d.tipo === "tapparella" && s.posizione > 1) || (d.tipo === "sensore" && s.movimento)), male = d.online && (s.aperto === true || s.chiusa === false || s.fumo || s.gas || s.acqua || s.guasto);
  const lv = d.tipo === "luce" && on && s.luminosita != null ? s.luminosita : d.tipo === "tapparella" && s.posizione != null ? s.posizione : null, ico = d.tipo === "sensore" ? (s.aperto != null ? (s.aperto ? "door-open" : "door-closed") : s.temp != null ? "thermometer" : "radar") : d.tipo === "serratura" && s.chiusa === false ? "lock-open" : d.tipo;
  return `<div class="pia ${on ? "on" : ""} ${on && FREDDO(d) ? "freddo" : ""} ${male ? "guasto" : ""} ${d.online ? "" : "via"} ${S.attese.has(d.id) ? "attesa" : ""}"><button class="apri" data-a="dispositivo" data-id="${e(d.id)}" aria-label="${e(d.nome)}, ${e(frase(d))}"></button>
  <div class="su">${puo ? `<button class="icona" data-a="accendi" data-id="${e(d.id)}" role="switch" aria-checked="${!!s.acceso}" aria-label="${s.acceso ? "Spegni" : "Accendi"} ${e(d.nome)}">${ic(ico)}</button>` : `<span class="icona">${ic(ico)}</span>`}${!d.online ? ic("wifi-off", "tenue") : typeof s.batteria === "number" && s.batteria <= 20 ? ic("battery-low", "stelo") : d.servizio === "prova" ? '<span class="eti">prova</span>' : ""}</div>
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
  return `<svg class="finta" viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice"><rect width="320" height="180" fill="${nt ? "#16252C" : g ? "#8E9A9C" : "#A9CBD8"}"/>${g ? `<path d="M0 120h320v60H0Z" fill="#5A6668"/><path d="M84 128c4-26 16-34 40-34h50c22 0 36 12 46 30l18 4v18H76v-14Z" fill="#B5432F"/><circle cx="112" cy="146" r="14" fill="#1E2628"/><circle cx="206" cy="146" r="14" fill="#1E2628"/><path d="M112 118l10-16h34v16Zm52-16h16l16 16h-32Z" fill="#CFE3EA"/>` : i ? `<path d="M0 134h320v46H0Z" fill="#7E8C84"/><path d="M206 30h84v110h-84Z" fill="#6E4A30"/><circle cx="218" cy="92" r="4" fill="#E8C27A"/><path d="M40 134c0-34 12-52 34-52s34 18 34 52Z" fill="#35525E"/><circle cx="74" cy="62" r="19" fill="#D9A989"/>` : `<path d="M0 118q80-26 160-8t160-10v80H0Z" fill="#6F9C7C"/><rect x="224" y="62" width="10" height="66" fill="#5B4632"/><circle cx="229" cy="52" r="32" fill="#4C7F62"/><path d="M0 128h320" stroke="#E9EFEA" stroke-width="4" stroke-dasharray="4 14"/><circle cx="60" cy="38" r="15" fill="#FFE28A"/>`}<text x="12" y="24" font-family="Testo" font-size="13" font-weight="600" fill="#fff">Immagine di prova</text></svg>`;
}
const buon = () => { const h = +ora(Date.now()).slice(0, 2); return h < 5 ? "Buonanotte" : h < 13 ? "Buongiorno" : h < 18 ? "Buon pomeriggio" : "Buonasera"; };
export function polso() {
  if (!S.rete) return `<span class="polso fermo">${ic("wifi-off")}Senza rete</span>`;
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
export const daFare = () => (S.stato.voci || []).filter((v) => !v.fatto && ["scadenza", "faccenda", "manutenzione"].includes(v.tipo) && v.data).sort((a, b) => a.data.localeCompare(b.data));
export function vistaCasa() {
  const s = S.stato, l = visibili(), f = facciata(), sc = s.scene.filter((x) => x.preferita), pf = l.filter((d) => d.preferito), te = l.filter(eTele), g = giorno(), df = daFare().filter((v) => v.data <= giorno(Date.now() + 2 * 864e5)).slice(0, 4), osp = s.io.ruolo === "ospite";
  const rotti = (s.servizi || []).filter((x) => x.stato === "errore"), st = stanze(), scelti = pf.length ? pf : l.filter((d) => !eTele(d) && d.tipo !== "sensore").slice(0, 6), bach = (s.voci || []).filter((v) => v.tipo === "bacheca" && !v.fatto).at(-1);
  return `<section class="cielo" data-fase="${f.fase}" style="background:${f.cielo}"><header class="testa"><div class="sp"><h1>${buon()}, ${e(s.io.nome.split(" ")[0])}</h1><p>${s.meteo ? `${s.meteo.gradi}° ${e(s.meteo.testo)} · ` : ""}<span id="polso">${polso()}</span></p></div><a class="tondo io" href="#altro" aria-label="Menu e impostazioni" style="background:${e(s.io.colore)}">${e(s.io.nome[0])}</a></header>${f.svg}</section>
  ${osp ? "<div style='height:14px'></div>" : `<div class="modi" role="group" aria-label="Modalità della casa">${Object.keys(NOME_MODO).map((m) => `<button data-a="modo" data-m="${m}" aria-pressed="${s.modo === m}">${ic(ICONA_MODO[m])}${NOME_MODO[m]}</button>`).join("")}</div>`}
  ${l.length ? `<p class="dice">${racconto()}</p>` : ""}
  ${s.prova ? `<div class="nota riga"><span class="sp">Questa è una <b>casa di prova</b>, con dispositivi finti. Collega i tuoi account per vedere i tuoi.</span><a class="bot min pieno" href="#account">Collega</a></div>` : ""}
  ${rotti.map((r) => `<a class="nota r riga" href="#account/${r.id}" style="text-decoration:none;margin-top:12px">${ic("triangle-alert")}<span class="sp"><b>${e(r.nome)}</b>: ${e(r.messaggio)}</span></a>`).join("")}
  ${!l.length ? `<div class="box centro" style="margin-top:4px"><h2>Portiamo dentro la tua casa</h2><p class="tenue" style="margin:8px 0 18px">Collega Smart Life, Klarstein, Imou, CloudEdge, SmartThings e Alexa. Oppure guarda prima come funziona con una casa di prova.</p><a class="bot pieno largo" href="#account">${ic("link")}Collega i miei account</a>${osp ? "" : `<button class="bot largo" style="margin-top:10px" data-a="prova" data-v="1">${ic("sparkles")}Apri la casa di prova</button>`}</div>` : ""}
  ${bach ? `<a class="nota v riga" href="#gestione/bacheca" style="text-decoration:none;margin-top:12px">${ic("megaphone")}<span class="sp"><b>${e(bach.da)}:</b> ${e(bach.nome)}</span></a>` : ""}
  ${sc.length ? `<div class="titoletto"><h2>Scene</h2>${osp ? "" : '<a href="#scene">Modifica</a>'}</div><div class="scorri">${sc.map((x) => `<button class="scena" data-a="scena" data-id="${e(x.id)}"><i>${ic(ICONE_SCENA[x.icona] || "sparkles")}</i>${e(x.nome)}</button>`).join("")}</div>` : ""}
  ${scelti.length ? `<div class="titoletto"><h2>${pf.length ? "Preferiti" : "Dispositivi"}</h2><a href="#dispositivi">Vedi tutti</a></div><div class="griglia">${scelti.map(piastrella).join("")}</div>` : ""}
  ${te.length ? `<div class="titoletto"><h2>Telecamere</h2><a href="#telecamere">Vedi tutte</a></div><div class="scorri">${te.map((d) => quadroTele(d)).join("")}</div>` : ""}
  ${df.length ? `<div class="titoletto"><h2>Da fare</h2><a href="#gestione">Vedi tutto</a></div><div class="lista">${df.map((v) => rigaVoce(v)).join("")}</div>` : ""}
  ${st.length ? `<div class="titoletto"><h2>Stanze</h2></div><div class="lista">${st.map((x) => `<button data-a="stanza" data-nome="${e(x.nome)}"><span class="icona" ${x.luci.length ? 'style="background:var(--acceso);color:#3A1D02"' : ""}>${ic(x.luci.length ? "lightbulb" : "door-closed")}</span><span class="sp"><b>${e(x.nome)}</b><small>${[x.luciTot ? (x.luci.length ? `${x.luci.length} ${x.luci.length === 1 ? "luce accesa" : "luci accese"}` : "Luci spente") : `${x.d.length} ${x.d.length === 1 ? "dispositivo" : "dispositivi"}`, x.aperto ? "qualcosa è aperto" : ""].filter(Boolean).join(" · ")}</small></span>${x.temp != null ? `<span class="num" style="font-size:1.15rem">${n(x.temp)}°</span>` : ""}${ic("chevron-right", "fr")}</button>`).join("")}</div>` : ""}`;
}
export const ICONE_SCENA = { sole: "sun", porta: "footprints", casa: "house", luna: "moon", film: "clapperboard", scena: "sparkles", cena: "utensils", libro: "book-open", musica: "music", letto: "bed", festa: "party-popper", caffe: "coffee", fuoco: "flame", fresco: "snowflake", fulmine: "zap" };
export function rigaVoce(v) {
  const sc = v.data && !v.fatto && v.data < giorno(), ico = { scadenza: "receipt", faccenda: "broom", manutenzione: "wrench" }[v.tipo];
  return `<div class="${v.fatto ? "fatta" : ""}"><button class="tacca" role="checkbox" aria-checked="${!!v.fatto}" data-a="fatto" data-id="${e(v.id)}" aria-label="Segna come fatto: ${e(v.nome)}">${ic("check")}</button><button class="sp" data-a="voce" data-id="${e(v.id)}"><b>${e(v.nome)}</b><small>${[v.data ? (sc ? `<span class="eti no">era per ${dataB(v.data, 1)}</span>` : dataB(v.data)) : "", v.importo ? n(v.importo, 2) + " €" : "", v.chi ? "tocca a " + e(v.chi) : "", v.quantita ? e(v.quantita) : "", v.note ? e(v.note.slice(0, 60)) : ""].filter(Boolean).join(" · ")}</small></button>${ico ? ic(ico, "fr") : ""}</div>`;
}
