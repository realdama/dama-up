// Disegni dell'app: tessere, strumenti, timbri, divise, icone. Tutto in SVG, con il logo del club.
import { tessera, MESI } from "./club.js?v=__VERSIONE__";
import { qrcode } from "./qr.js?v=__VERSIONE__";

export const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
let conto = 0;
const uid = (p) => p + (++conto).toString(36);
const FIRMA = "M895 -434Q895 -374 846 -289Q798 -204 722 -125Q646 -46 538 10Q430 66 326 67Q320 67 306 62Q293 56 284 48Q262 27 262 -14Q269 -51 293 -74Q301 -82 301 -84H300Q298 -84 290 -79L109 56Q91 76 74 76Q69 76 63 73L39 50Q36 48 36 40Q36 31 46 12Q56 -7 87 -52Q118 -98 176 -174Q235 -250 328 -342Q422 -435 527 -513Q548 -533 567 -533Q572 -533 584 -526Q600 -518 600 -510Q600 -502 595 -498L525 -430Q279 -176 213 -85Q205 -76 205 -72Q205 -69 208 -69Q210 -69 213 -72Q292 -125 387 -169Q394 -173 400 -173Q405 -173 408 -169L427 -146Q431 -140 431 -134Q431 -129 427 -126L416 -114Q357 -56 355 -40Q356 -35 360 -35Q419 -35 534 -106Q649 -177 744 -274Q839 -372 839 -436Q839 -458 816 -481Q794 -504 769 -518Q707 -551 615 -551Q523 -551 439 -530Q355 -510 290 -480Q226 -450 174 -416Q121 -383 93 -356Q65 -328 65 -315Q65 -312 68 -312Q99 -312 186 -355Q272 -398 300 -425Q325 -443 332 -443Q336 -443 336 -436Q336 -428 323 -409Q310 -390 285 -364Q260 -337 230 -312Q200 -286 161 -268Q122 -250 92 -250Q62 -250 29 -276Q-4 -303 -4 -343Q-4 -422 97 -494Q198 -566 332 -605Q465 -644 559 -644Q653 -644 713 -626Q773 -608 806 -583Q838 -558 860 -526Q892 -478 895 -434ZM954 -42 962 -106Q962 -109 960 -109Q959 -109 955 -105Q942 -91 922 -70Q902 -50 854 -16Q805 19 775 19Q770 18 762 16Q755 13 743 -1Q731 -15 731 -41Q731 -67 770 -120Q810 -174 865 -226Q920 -277 988 -315Q1055 -353 1105 -353Q1124 -352 1135 -326Q1145 -336 1153 -336Q1161 -336 1172 -324Q1178 -323 1184 -318Q1190 -312 1190 -302Q1190 -292 1176 -280Q1155 -254 1127 -221Q1099 -188 1087 -174Q1075 -159 1062 -141Q1040 -110 1038 -91Q1140 -140 1359 -302Q1368 -295 1368 -285Q1368 -275 1360 -268Q1352 -261 1340 -251Q1329 -241 1295 -212Q1261 -183 1230 -156Q1198 -130 1158 -98Q1117 -65 1085 -42Q1008 13 989 13Q970 13 962 1Q954 -11 954 -42ZM852 -84Q864 -84 926 -133Q987 -182 1042 -231L1098 -280Q1102 -284 1102 -286Q1102 -287 1099 -287Q1061 -287 1000 -244Q939 -200 894 -152Q850 -103 850 -86Q850 -84 852 -84ZM1610 -62Q1610 -53 1622 -53Q1633 -53 1664 -67Q1694 -81 1736 -110Q1779 -139 1850 -192Q1920 -246 1973 -283Q1982 -276 1982 -266Q1982 -256 1973 -248Q1941 -217 1892 -170Q1843 -124 1742 -46Q1642 32 1602 32Q1525 32 1525 -50Q1525 -81 1549 -115L1592 -174Q1598 -183 1598 -184Q1598 -186 1592 -181Q1418 -36 1370 -11Q1362 -6 1350 -6Q1317 -6 1317 -36Q1317 -46 1322 -54Q1380 -138 1411 -167L1428 -184Q1430 -186 1430 -188Q1430 -190 1428 -190Q1426 -190 1422 -186L1315 -102Q1222 -29 1214 -24Q1205 -20 1198 -20Q1191 -20 1176 -28Q1161 -37 1161 -48Q1161 -51 1164 -56Q1262 -164 1307 -234Q1326 -264 1340 -288Q1355 -311 1364 -321Q1372 -331 1382 -331Q1392 -331 1404 -320Q1417 -308 1417 -296Q1417 -284 1409 -271Q1375 -210 1356 -192Q1353 -189 1353 -186Q1353 -184 1355 -184L1358 -185L1492 -278Q1543 -313 1553 -313Q1563 -313 1574 -306Q1586 -300 1586 -292Q1586 -284 1581 -276L1516 -187Q1503 -171 1503 -169Q1503 -167 1504 -167L1509 -170Q1634 -255 1678 -288Q1723 -321 1732 -330Q1746 -340 1756 -340Q1765 -340 1768 -338L1790 -321Q1800 -316 1800 -308Q1800 -300 1796 -295Q1737 -231 1702 -193Q1666 -155 1650 -137Q1624 -106 1618 -87Q1610 -73 1610 -62ZM1987 -42 1995 -106Q1995 -109 1994 -109Q1992 -109 1988 -105Q1975 -91 1955 -70Q1935 -50 1886 -16Q1838 19 1808 19Q1803 18 1796 16Q1788 13 1776 -1Q1764 -15 1764 -41Q1764 -67 1804 -120Q1843 -174 1898 -226Q1953 -277 2020 -315Q2088 -353 2138 -353Q2157 -352 2168 -326Q2178 -336 2186 -336Q2194 -336 2205 -324Q2211 -323 2217 -318Q2223 -312 2223 -302Q2223 -292 2209 -280Q2188 -254 2160 -221Q2132 -188 2120 -174Q2108 -159 2095 -141Q2073 -110 2071 -91Q2173 -140 2392 -302Q2401 -295 2401 -285Q2401 -275 2393 -268Q2385 -261 2374 -251Q2362 -241 2328 -212Q2294 -183 2262 -156Q2231 -130 2190 -98Q2150 -65 2118 -42Q2041 13 2022 13Q2003 13 1995 1Q1987 -11 1987 -42ZM1885 -84Q1897 -84 1958 -133Q2020 -182 2075 -231L2131 -280Q2135 -284 2135 -286Q2135 -287 2132 -287Q2094 -287 2033 -244Q1972 -200 1928 -152Q1883 -103 1883 -86Q1883 -84 1885 -84Z";
export const firma = (colore = "currentColor", classe = "") => `<svg class="firma ${classe}" viewBox="-20 -660 2440 760" aria-hidden="true"><path d="${FIRMA}" fill="${colore}"/></svg>`;

/* ---------- icone ---------- */
const I = {
  home: '<path d="M4 15a8 8 0 1 1 16 0"/><path d="M12 15l4-5"/><path d="M4 19h16"/>',
  strada: '<path d="M18 3c0 5-12 4-12 9s12 4 12 9"/><path d="M6 3h.01M18 21h.01" stroke-width="3"/>',
  tessera: '<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="M3 10h18M7 15h4"/>',
  tavolozza: '<path d="M12 3a9 9 0 1 0 0 18c1.5 0 2-1 1.5-2.2-.6-1.5.4-2.8 2-2.8H18a3 3 0 0 0 3-3c0-5.5-4-10-9-10z"/><circle cx="7.5" cy="12" r="1"/><circle cx="10" cy="7.7" r="1"/><circle cx="15" cy="7.7" r="1"/>',
  telefono: '<rect x="6" y="2.5" width="12" height="19" rx="2.5"/><path d="M10.5 18.5h3"/>',
  maglia: '<path d="M8 4l-5 3 2 4 2-1v10h10V10l2 1 2-4-5-3c-.6 1.6-2 2.4-4 2.4S8.600 5.600 8 4z"/>',
  storia: '<path d="M5 4h10a4 4 0 0 1 4 4v12H9a4 4 0 0 1-4-4z"/><path d="M5 16a4 4 0 0 1 4-4h10"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h10"/>',
  io: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-5 4-7 8-7s7 2 8 7"/>',
  indietro: '<path d="M15 5l-7 7 7 7"/>', avanti: '<path d="M9 5l7 7-7 7"/>', chiudi: '<path d="M6 6l12 12M18 6L6 18"/>',
  cuore: '<path d="M12 20s-8-4.700-8-10.500A4.500 4.500 0 0 1 12 7a4.500 4.500 0 0 1 8 2.500C20 15.300 12 20 12 20z"/>',
  invia: '<path d="M4 12l16-8-6 16-3-7z"/>', foto: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.500"/>',
  copia: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V4H4v12h4"/>', fuori: '<path d="M14 4h6v6M20 4l-9 9M18 14v6H4V6h6"/>',
  ok: '<path d="M4 12.500l5 5L20 6.500"/>', piu: '<path d="M12 5v14M5 12h14"/>', matita: '<path d="M4 20l1-4L16 5l3 3L8 19z"/>', cestino: '<path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"/>',
  cerca: '<circle cx="11" cy="11" r="6"/><path d="M16 16l5 5"/>', stella: '<path d="M12 3l2.700 6 6.300.600-4.800 4.200 1.500 6.200L12 16.700 6.300 20l1.500-6.200L3 9.600 9.300 9z"/>',
  chiuso: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>', qr: '<path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2M20 14v6h-6"/>',
  auto: '<path d="M3 16v-3l2-1 2-4.500h9L19 12l2 1v3z"/><circle cx="7.500" cy="16.500" r="2"/><circle cx="16.500" cy="16.500" r="2"/>',
  mano: '<path d="M3 12l4-5 5 2 5-2 4 5-3 4-5 3-6-3z"/><path d="M12 9l-3 4 3 1 2-2"/>', luogo: '<path d="M12 21s-7-6-7-11a7 7 0 0 1 14 0c0 5-7 11-7 11z"/><circle cx="12" cy="10" r="2.500"/>',
  busta: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M4 7l8 6 8-6"/>', ingr: '<circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.600 5.600l2.200 2.200M16.200 16.200l2.200 2.200M5.600 18.400l2.200-2.200M16.200 7.800l2.200-2.200"/>',
  esci: '<path d="M10 4H5v16h5M14 8l4 4-4 4M18 12H9"/>', scarica: '<path d="M12 4v11M7 11l5 5 5-5M5 20h14"/>', coppa: '<path d="M7 4h10v5a5 5 0 0 1-10 0zM7 5H4c0 4 1.500 5 3 5M17 5h3c0 4-1.500 5-3 5M12 14v4M8 20h8"/>',
  chiave: '<path d="M14.500 6.500a4 4 0 0 0-5 5L4 17l3 3 5.500-5.500a4 4 0 0 0 5-5L15 12l-3-3z"/>', bandiera: '<path d="M5 21V4h13l-2 4 2 4H5"/>', bacheca: '<rect x="4" y="4" width="16" height="13" rx="1.500"/><path d="M8 8h8M8 12h5M12 17v4"/>',
  passaporto: '<rect x="5" y="3" width="14" height="18" rx="2"/><circle cx="12" cy="10" r="3.500"/><path d="M9 17h6"/>', persone: '<circle cx="9" cy="8" r="3.500"/><path d="M2.500 20c.700-4.500 3-6 6.500-6s5.800 1.500 6.500 6M16 5a3.500 3.500 0 0 1 0 6.500M18 14.500c2 .700 3 2.500 3.500 5.500"/>',
  tel: '<path d="M5 4h4l1.500 4.500-2.200 1.600a13 13 0 0 0 5.600 5.600l1.600-2.200L20 15v4a1.500 1.500 0 0 1-1.600 1.500A15.500 15.500 0 0 1 3.500 5.600 1.500 1.500 0 0 1 5 4z"/>',
  orologio: '<circle cx="12" cy="12" r="8.500"/><path d="M12 7v5l3.500 2"/>', documento: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M9 12h6M9 16h6"/>', euro: '<path d="M18 6a7 7 0 1 0 0 12M4 10h9M4 14h9"/>', lampo: '<path d="M13 3L5 14h6l-1 7 8-11h-6z"/>',
};
export const ic = (n, classe = "") => `<svg class="ic ${classe}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.800" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${I[n] || ""}</svg>`;

/* ---------- QR ---------- */
export function qr(testo, classe = "") {
  const q = qrcode(0, "M"); q.addData(testo); q.make();
  const n = q.getModuleCount(); let d = "";
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) { let l = 1; while (c + l < n && q.isDark(r, c + l)) l++; d += `M${c} ${r}h${l}v1h-${l}z`; c += l - 1; }
  return { n, d, svg: `<svg class="${classe}" viewBox="-3 -3 ${n + 6} ${n + 6}" shape-rendering="crispEdges" role="img" aria-label="Codice QR della tessera"><rect x="-3" y="-3" width="${n + 6}" height="${n + 6}" fill="#fff"/><path d="${d}" fill="#0c0c12"/></svg>` };
}

/* ---------- tessera ---------- */
export const numero = (t, n) => (n == null ? "000" : (t === "friend" ? "F " : "") + String(n).padStart(3, "0"));
const tricolore = (x, y, w = 27, h = 15, s = 8) => ["#0a9247", "#f4f5f7", "#d5121f"].map((c, i) => `<path d="M${x + i * w + s} ${y}h${w}l-${s} ${h}h-${w}z" fill="${c}"/>`).join("");
function fondo(t, g) {
  const c = t.c, chiara = t.c.trama === "#000000" && ["junior", "friend"].includes(t.id);
  return `<defs>
  <linearGradient id="${g}b" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c.base}"/><stop offset="1" stop-color="${c.base2}"/></linearGradient>
  <linearGradient id="${g}t" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c.titolo[0]}"/><stop offset="1" stop-color="${c.titolo[1]}"/></linearGradient>
  <linearGradient id="${g}o" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c.bordo}"/><stop offset=".5" stop-color="${c.titolo[0]}"/><stop offset="1" stop-color="${c.bordo}"/></linearGradient>
  <linearGradient id="${g}c" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${["president", "fondatore"].includes(t.id) ? "#f3dd92" : "#f2f3f6"}"/><stop offset="1" stop-color="${["president", "fondatore"].includes(t.id) ? "#b98f24" : "#8f939d"}"/></linearGradient>
  <pattern id="${g}w" width="14" height="14" patternUnits="userSpaceOnUse"><path d="${chiara || t.id === "pro" ? "M0 3.500h14M0 10.500h14" : "M0 0h7v7H0zM7 7h7v7H7z"}" ${chiara || t.id === "pro" ? `stroke="${c.trama}" stroke-width="1"` : `fill="${c.trama}"`}/></pattern>
  <clipPath id="${g}k"><rect width="856" height="540" rx="36"/></clipPath></defs>
  <g clip-path="url(#${g}k)"><rect width="856" height="540" fill="url(#${g}b)"/><rect width="856" height="540" fill="url(#${g}w)" opacity="${chiara || t.id === "pro" ? ".07" : ".035"}"/>`;
}
export function cartaFronte(tipo, o = {}) {
  const t = tessera(tipo), c = t.c, g = uid("c"), nome = (o.nome || "Nome Cognome").toUpperCase(), corpo = Math.min(35, 620 / Math.max(nome.length, 1) + 4), titolo = t.nome.toUpperCase();
  return `<svg class="carta" viewBox="0 0 856 540" role="img" aria-label="Tessera ${t.nome}${o.nome ? " di " + esc(o.nome) : ""}">${fondo(t, g)}
  <image href="/img/logo-512.webp" x="420" y="-110" width="620" height="620" opacity="${t.c.trama === "#ffffff" ? ".10" : ".08"}"/>
  <path d="M0 330L80 300l60 22 96-58 70 34 92-62 70 78 60-26 120 60" fill="none" stroke="${c.testo}" stroke-width="2.500" opacity=".2"/>
  <path d="M727 0h61L619 540h-62z" fill="${c.banda}"/><path d="M804 0h22L656 540h-19z" fill="${c.banda2}"/>
  <g font-family="Saira, sans-serif" fill="${c.testo}">
  <text x="56" y="76" font-weight="800" font-size="29" letter-spacing="5.500" font-stretch="112%">ALFANAUTI CLUB</text>
  <text x="57" y="107" font-weight="600" font-size="16.500" letter-spacing="3.400" font-stretch="78%" opacity=".95">MEMBER CARD · ANNO SOCIALE ${o.anno || 2027}</text>
  ${t.riga ? `<text x="56" y="308" font-weight="600" font-size="18" letter-spacing="3.400" font-stretch="78%" opacity=".9">${t.riga.toUpperCase()}</text>` : ""}
  <text x="56" y="462" font-weight="700" font-size="${corpo.toFixed(1)}" letter-spacing="2">${esc(nome)}</text>
  <text x="57" y="502" font-weight="600" font-size="24" letter-spacing="3" font-stretch="80%" opacity=".9">N° ${numero(tipo, o.numero)}</text>
  <text x="808" y="476" text-anchor="end" font-weight="600" font-size="13" letter-spacing="1.500" font-stretch="76%" opacity=".9">VALIDA FINO AL</text>
  <text x="808" y="505" text-anchor="end" font-weight="700" font-size="25" letter-spacing="1" font-stretch="92%">12 / ${o.anno || 2027}</text></g>
  <g stroke="${c.titolo[1]}" stroke-width="5" stroke-linecap="round"><path d="M14 366h30M22 384h22M30 402h14"/></g>
  <text x="54" y="404" font-family="Saira, sans-serif" font-style="italic" font-weight="900" font-size="78" fill="url(#${g}t)">${titolo}</text>
  <g transform="translate(57 150)"><rect width="98" height="72" rx="12" fill="url(#${g}c)"/><path d="M0 24h34v24H0M98 24H64v24h34M34 0v72M64 0v72M34 36h30" fill="none" stroke="#0006" stroke-width="2"/></g>
  <g transform="translate(176 186)" fill="none" stroke="${c.testo}" stroke-width="4.500" stroke-linecap="round" opacity=".85"><path d="M4-12a20 20 0 0 1 0 24M16-19a34 34 0 0 1 0 38M28-26a48 48 0 0 1 0 52"/></g>
  ${tricolore(758, 40)}
  <circle cx="703" cy="226" r="121" fill="url(#${g}o)"/><image href="/img/logo-512.webp" x="588" y="111" width="230" height="230"/></g>
  <rect x="2" y="2" width="852" height="536" rx="34" fill="none" stroke="url(#${g}o)" stroke-width="4"/></svg>`;
}
export function cartaRetro(tipo, o = {}) {
  const t = tessera(tipo), c = t.c, g = uid("r"), q = o.url ? qr(o.url) : null;
  return `<svg class="carta" viewBox="0 0 856 540" role="img" aria-label="Retro della tessera ${t.nome}">${fondo(t, g)}
  <rect y="38" width="856" height="84" fill="#060608"/><path d="M0 122h856" stroke="#fff" stroke-opacity=".12" stroke-width="2"/>
  <g font-family="Saira, sans-serif" fill="${c.testo}"><text x="56" y="176" font-weight="700" font-size="19" letter-spacing="3.400" font-stretch="80%">VANTAGGI ${t.nome.toUpperCase()}</text>
  ${t.retro.map((r, i) => `<path d="M58 ${206 + i * 36}l7 7-7 7" fill="none" stroke="#e0131f" stroke-width="4"/><text x="76" y="${220 + i * 36}" font-weight="600" font-size="${r.length > 34 ? 21 : 23.500}">${esc(r)}</text>`).join("")}
  <text x="56" y="386" font-weight="600" font-size="14" letter-spacing="2.600" font-stretch="80%" opacity=".85">FIRMA DEL SOCIO</text><text x="470" y="386" font-weight="600" font-size="14" letter-spacing="2.600" font-stretch="80%" opacity=".85">IL PRESIDENTE</text>
  <text x="56" y="508" font-weight="500" font-size="14.500" opacity=".85">Tessera personale e non cedibile. Club indipendente, non collegato ad Alfa Romeo o Stellantis.</text></g>
  <rect x="56" y="398" width="378" height="56" rx="6" fill="#f3efe4"/><path d="M62 412h366M62 426h366M62 440h366" stroke="#0001" stroke-width="5"/>
  <g transform="translate(470 398) scale(.072)"><path transform="translate(20 660)" d="${FIRMA}" fill="${c.titolo[0]}"/></g>
  ${q ? `<rect x="628" y="150" width="176" height="176" rx="12" fill="#fff"/><g transform="translate(638 160) scale(${156 / q.n})" shape-rendering="crispEdges"><path d="${q.d}" fill="#0c0c12"/></g><text x="716" y="350" text-anchor="middle" font-family="Saira, sans-serif" font-weight="600" font-size="14" letter-spacing="2.400" font-stretch="80%" fill="${c.testo}" opacity=".85">VERIFICA LA TESSERA</text>` : `<image href="/img/medaglione.webp" x="636" y="152" width="168" height="168"/>`}
  <defs><linearGradient id="${g}h" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#8fe3ff"/><stop offset=".35" stop-color="#c9a2ff"/><stop offset=".65" stop-color="#ffd58f"/><stop offset="1" stop-color="#8fffc4"/></linearGradient></defs>
  <rect x="712" y="396" width="92" height="60" rx="8" fill="url(#${g}h)" opacity=".85"/><image href="/img/medaglione.webp" x="734" y="402" width="48" height="48" opacity=".55"/></g>
  <rect x="2" y="2" width="852" height="536" rx="34" fill="none" stroke="url(#${g}o)" stroke-width="4"/></svg>`;
}

/* ---------- strumenti del cruscotto ---------- */
const pol = (a, r, cx = 110, cy = 110) => { const t = ((a - 90) * Math.PI) / 180; return [cx + r * Math.cos(t), cy + r * Math.sin(t)].map((v) => +v.toFixed(2)); };
const arco = (a, b, r) => { const [x1, y1] = pol(a, r), [x2, y2] = pol(b, r); return `M${x1} ${y1}A${r} ${r} 0 ${b - a > 180 ? 1 : 0} 1 ${x2} ${y2}`; };
export function strumento({ tacche, etichette, rossi = [], vivo = null, angolo, titolo, centro, sotto, classe = "" }) {
  const g = uid("s"), A = 135;
  const tk = tacche.map((x) => { const [a, b] = [pol(x.a, 88), pol(x.a, x.g ? 74 : 81)]; return `<path d="M${a}L${b}" stroke="#eef0f6" stroke-width="${x.g ? 2.600 : 1.300}" opacity="${x.g ? 1 : 0.550}"/>`; }).join("");
  const et = etichette.map((x) => { const [a, b] = pol(x.a, 59); return `<text x="${a}" y="${b + 5.500}" text-anchor="middle" font-size="${x.f || 16}" font-weight="700" fill="${x.r ? "#ff4b55" : "#f3f4f8"}">${x.t}</text>`; }).join("");
  return `<svg class="strum ${classe}" viewBox="0 0 220 220" role="img" aria-label="${esc(titolo)}"><defs>
  <radialGradient id="${g}q" cx=".5" cy=".42" r=".62"><stop offset="0" stop-color="#262a45"/><stop offset=".7" stop-color="#121426"/><stop offset="1" stop-color="#06070d"/></radialGradient>
  <linearGradient id="${g}m" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fdfdfe"/><stop offset=".3" stop-color="#8b8f9c"/><stop offset=".55" stop-color="#3c3f4b"/><stop offset=".8" stop-color="#a5a9b5"/><stop offset="1" stop-color="#eceef3"/></linearGradient>
  <linearGradient id="${g}a" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ff5a50"/><stop offset=".5" stop-color="#ff2a30"/><stop offset="1" stop-color="#9c0712"/></linearGradient></defs>
  <circle cx="110" cy="110" r="106" fill="url(#${g}m)"/><circle cx="110" cy="110" r="99" fill="#050509"/><circle cx="110" cy="110" r="97" fill="url(#${g}q)"/>
  <path d="${arco(-A, A, 92)}" fill="none" stroke="#ffffff22" stroke-width="1.500"/>${rossi.map(([a, b]) => `<path d="${arco(a, b, 92)}" fill="none" stroke="#b3101c" stroke-width="6"/>`).join("")}${vivo ? `<path class="vivo" d="${arco(vivo[0], vivo[1], 92)}" fill="none" stroke="#ff2f3b" stroke-width="8"/>` : ""}
  ${tk}<g font-family="Saira, sans-serif" font-stretch="82%">${et}
  <text x="110" y="171" text-anchor="middle" font-size="18" font-weight="800" fill="#ffb27d">${esc(centro)}</text><text x="110" y="186" text-anchor="middle" font-size="11" font-weight="600" fill="#c3c7d8">${esc(sotto || "")}</text></g>
  <g class="ago" data-a="${angolo.toFixed(1)}" style="--a:${angolo.toFixed(1)}deg"><path d="M110 24L114.500 112 110 132 105.500 112z" fill="url(#${g}a)"/></g><circle cx="110" cy="110" r="14" fill="#15161f"/><circle cx="110" cy="110" r="13" fill="none" stroke="#6b6f7d" stroke-width="1.500"/><circle cx="110" cy="110" r="5" fill="#33364a"/>
  <path d="M26 78A90 90 0 0 1 194 78 100 78 0 0 0 26 78z" fill="#fff" opacity=".06"/></svg>`;
}

/* ---------- icone delle tappe ---------- */
const E = {
  bandiera: '<path d="M16 54V10" /><path d="M16 12c10-6 18 6 32 0v24c-14 6-22-6-32 0z"/><path d="M16 12c4-2.400 7-2 10.500-1v12c-3.500-1-6.500-1.400-10.500 1zM37 14.500v12c4 .700 7 .600 11-1.500V12c-4 2.100-7 3-11 2.500zM26.500 23v12c3.500 1 6.700 2.600 10.500 3.500v-12c-3.800-.900-7-2.500-10.500-3.500z" fill="currentColor"/>',
  neve: '<path d="M32 8v48M11 20l42 24M53 20L11 44"/><path d="M26 12l6 6 6-6M26 52l6-6 6 6M12 28l8-2-2-8M52 36l-8 2 2 8M46 18l-2 8 8 2M18 46l2-8-8-2"/>',
  chiave: '<path d="M44 10a12 12 0 0 0-15 15L9 45l10 10 20-20a12 12 0 0 0 15-15l-8 8-8-2-2-8z"/><circle cx="16" cy="48" r="2" fill="currentColor"/>',
  vetta: '<path d="M4 54L24 14l10 18 6-9 20 31z"/><path d="M24 14l-6.500 13 4.500 3 3-3 4 2.500" fill="currentColor"/><path d="M30 54c-2-5 8-6 5-10-2-3-7-3-5-7"/>',
  pista: '<path d="M12 40V24c0-8 4-12 12-12h20c7 0 11 5 11 10.500S51 33 45 33h-9c-4 0-6 2-6 5s2 5 6 5h9c4 0 6 2 6 5s-2 5-6 5H24c-8 0-12-5-12-13z"/><path d="M6 30h12" stroke-width="5"/>',
  museo: '<path d="M8 24L32 10l24 14zM10 54h44M12 48h40M16 28v16M27 28v16M37 28v16M48 28v16"/>',
  mare: '<circle cx="32" cy="24" r="9"/><path d="M32 7v4M15 24h4M45 24h4M20 12l3 3M44 12l-3 3"/><path d="M6 42c5-4 8-4 13 0s8 4 13 0 8-4 13 0 8 4 13 0M6 52c5-4 8-4 13 0s8 4 13 0 8-4 13 0 8 4 13 0"/>',
  castello: '<path d="M14 54V22h6v5h6v-5h12v5h6v-5h6v32z"/><path d="M26 54V42a6 6 0 0 1 12 0v12M32 22V8l10 4-10 4"/>',
  cuore: '<path d="M32 53S9 40 9 24a12 12 0 0 1 23-5 12 12 0 0 1 23 5c0 16-23 29-23 29z"/><path d="M12 32h11l4-8 6 15 4-7h15"/>',
  voto: '<path d="M10 34h44v20H10zM10 34l7-10M54 34l-7-10M24 34h16"/><path d="M24 34V10h18v24M28 18l4 4 7-8"/>',
  calice: '<path d="M20 8h24c2 14-2 24-12 24S18 22 20 8zM32 32v20M22 54h20M20.500 18h23"/><path d="M50 10l3-4M54 16l5-1M14 10l-3-4M10 16l-5-1"/>',
  caffe: '<path d="M12 26h32v12a12 12 0 0 1-12 12h-8a12 12 0 0 1-12-12zM44 29h4a6 6 0 0 1 0 12h-4M8 55h40"/><path d="M22 18c-3-4 3-5 0-9M32 18c-3-4 3-5 0-9"/>',
};
export const icTappa = (n, classe = "") => `<svg class="ict ${classe}" viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${E[n] || E.bandiera}</svg>`;
export function timbro(e, preso = false) {
  const g = uid("t"), giro = ((e.titolo || "").length * 7) % 17 - 8, anno = (e.data || "").slice(0, 4) || "", quando = e.mese ? MESI[e.mese] + (anno ? " " + anno : "") : "tutto l’anno", lung = Math.min(19, 250 / Math.max(e.titolo.length, 8));
  return `<svg class="timbro ${preso ? "preso" : ""}" viewBox="0 0 200 200" style="--giro:${giro}deg" role="img" aria-label="Timbro ${esc(e.titolo)}${preso ? "" : ", ancora da prendere"}"><defs><path id="${g}a" d="M28 100a72 72 0 0 1 144 0"/><path id="${g}b" d="M22 100a78 78 0 0 0 156 0"/>
  <filter id="${g}f" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency=".55" numOctaves="2" seed="${e.titolo.length}"/><feColorMatrix values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 -2.200 2.150"/><feComposite in="SourceGraphic" operator="in"/></filter></defs>
  <g ${preso ? `filter="url(#${g}f)"` : ""} fill="none" stroke="currentColor"><circle cx="100" cy="100" r="94" stroke-width="${preso ? 5 : 2.500}" ${preso ? "" : 'stroke-dasharray="7 6"'}/><circle cx="100" cy="100" r="60" stroke-width="2.500" ${preso ? "" : 'stroke-dasharray="4 5"'}/>
  <g transform="translate(62 62) scale(1.190)" stroke-width="2.800" stroke-linecap="round" stroke-linejoin="round">${E[e.icona] || E.bandiera}</g>
  <g fill="currentColor" stroke="none" font-family="Saira, sans-serif" font-weight="800" text-anchor="middle"><text font-size="${lung.toFixed(1)}" letter-spacing="1.500"><textPath href="#${g}a" startOffset="50%">${esc(e.titolo.toUpperCase())}</textPath></text><text font-size="13" letter-spacing="2.500" font-weight="600"><textPath href="#${g}b" startOffset="50%" side="left">${esc(quando.toUpperCase())}</textPath></text></g></g></svg>`;
}

/* ---------- divise e gadget ---------- */
const ombra = (g) => `<linearGradient id="${g}v" x1="0" x2="1"><stop offset="0" stop-color="#000" stop-opacity=".42"/><stop offset=".22" stop-color="#000" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".08"/><stop offset=".78" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".42"/></linearGradient>`;
const sc = (id) => (["junior", "friend"].includes(id) ? "#1d1e22" : "#ffffff");
const dst = (d, f) => `<g>${d}</g><g transform="matrix(-1 0 0 1 400 0)">${f || d}</g>`;
const petto = (t, x, y, s = 1) => `<g font-family="Saira, sans-serif" text-anchor="middle" fill="${t.c.titolo[0] === "#ffffff" ? "#fff" : t.c.testo}"><text x="${x}" y="${y}" font-style="italic" font-weight="900" font-size="${(t.nome.length > 7 ? 15.500 : 18) * s}">${t.nome.toUpperCase()}</text><text x="${x}" y="${y + 13 * s}" font-weight="600" font-size="${7.200 * s}" letter-spacing="1.200" font-stretch="80%" opacity=".85">ALFANAUTI CLUB</text></g>`;
const tinta = (t) => ({ ...t.c, corpo: t.id === "pro" ? "#c9121e" : t.id === "expert" ? "#5d6068" : t.id === "junior" ? "#b4b8c0" : t.id === "friend" ? "#eef0f3" : "#1c1d21" });
const corpoG = "M140 70C120 84 96 92 72 100Q62 104 64 116L74 214 70 440Q71 462 98 465 150 470 200 470T302 465Q329 462 330 440L326 214 336 116Q338 104 328 100C304 92 280 84 260 70 240 92 160 92 140 70Z";
const manica = (c) => `<path d="M330 101Q352 106 358 132L388 402Q389 422 370 423L344 422Q333 421 332 408L318 190Q322 140 330 101Z" fill="${c.corpo}" stroke="#0008" stroke-width="1.500"/><path d="M341 112Q350 118 353 138L378 392H366L343 138Q342 122 337 110Z" fill="${c.striscia}"/><path d="M332 118L357 392h-4L329 140Z" fill="${c.striscia}" opacity=".9"/><path d="M331 392L387 390 388 402Q389 422 370 423L344 422Q333 421 332 408Z" fill="${c.polso}"/>`;
function giacca(t, dietro) {
  const c = tinta(t), g = uid("g");
  const lato = `<path d="M74 214L110 226 114 432 70 432Z" fill="${c.pannello}"/><path d="M138 72C118 86 94 94 72 101Q64 104 64 116L66 134 158 104Z" fill="${c.pannello}"/>`;
  return `<svg class="capo" viewBox="0 0 400 490" role="img" aria-label="Giacca ${t.nome}${dietro ? ", dietro" : ""}"><defs>${ombra(g)}<path id="${g}a" d="M104 262a98 98 0 0 1 192 0"/></defs><ellipse cx="200" cy="472" rx="150" ry="12" fill="#000" opacity=".35"/>
  ${dst(manica(c))}<path d="${corpoG}" fill="${c.corpo}"/>${dst(lato)}<path d="M70 430h260v10Q329 462 302 465 250 470 200 470T98 465Q71 462 70 440Z" fill="${c.polso}"/><path d="${corpoG}" fill="url(#${g}v)" stroke="#0008" stroke-width="1.500"/>
  <path d="M132 72C134 42 146 26 166 24H234C254 26 266 42 268 72 250 92 150 92 132 72Z" fill="${t.id === "friend" ? "#f8f9fb" : t.id === "junior" ? "#9da1aa" : t.id === "expert" ? "#43464e" : t.id === "pro" ? "#a50d17" : "#101114"}" stroke="#0008" stroke-width="1.500"/><path d="M140 70Q200 88 260 70" fill="none" stroke="${c.striscia}" stroke-width="4"/>
  ${dietro ? `<g font-family="Saira, sans-serif" font-weight="800" fill="${c.titolo[0] === "#ffffff" ? "#fff" : c.testo}" text-anchor="middle"><text font-size="22" letter-spacing="3.500"><textPath href="#${g}a" startOffset="50%">ALFANAUTI CLUB</textPath></text><text x="200" y="372" font-size="${t.nome.length > 7 ? 24 : 31}" font-style="italic" font-weight="900">${t.nome.toUpperCase()}</text></g><image href="/img/logo-256.webp" x="142" y="206" width="116" height="116"/>${tricolore(166, 388, 20, 11, 6)}`
    : `<path d="M200 84V470" stroke="${c.striscia}" stroke-width="5"/><path d="M200 92V470" stroke="#0006" stroke-width="1" stroke-dasharray="3 3"/><rect x="195" y="78" width="10" height="20" rx="3" fill="${c.striscia}" stroke="#0007"/>${dst(`<path d="M124 236V462" stroke="#fff5" stroke-width="1" stroke-dasharray="4 4"/><path d="M134 336L114 396" stroke="${c.striscia}" stroke-width="3" opacity=".8"/>`)}<image href="/img/logo-256.webp" x="119" y="142" width="54" height="54"/>${petto(t, 255, 168)}`}</svg>`;
}
function felpa(t) {
  const c = tinta(t), g = uid("g"), m = `<path d="M330 101Q352 106 358 132L388 402Q389 424 370 425L344 424Q333 423 332 410L318 190Q322 140 330 101Z" fill="${c.corpo}" stroke="#0008" stroke-width="1.500"/><path d="M331 386L386 384 388 404Q389 424 370 425L344 424Q333 423 332 410Z" fill="${c.pannello}"/><path d="M340 390v32M352 389v34M364 388v35M376 387v34" stroke="#0005"/>`;
  return `<svg class="capo" viewBox="0 0 400 490" role="img" aria-label="Felpa ${t.nome}"><defs>${ombra(g)}</defs><ellipse cx="200" cy="472" rx="150" ry="12" fill="#000" opacity=".35"/>${dst(m)}<path d="${corpoG}" fill="${c.corpo}"/><path d="M70 428h260v12Q329 462 302 465 250 470 200 470T98 465Q71 462 70 440Z" fill="${c.pannello}"/><path d="${corpoG}" fill="url(#${g}v)" stroke="#0008" stroke-width="1.500"/>
  ${dst('<path d="M196 330H140L104 404H196Z" fill="#0002" stroke="#0006" stroke-width="1.500"/>')}<path d="M126 82C112 40 150 8 200 8S288 40 274 82C262 118 226 134 200 134S138 118 126 82Z" fill="${c.corpo}" stroke="#0008" stroke-width="1.500"/><path d="M144 76C140 44 168 26 200 26S260 44 256 76C248 104 222 118 200 118S152 104 144 76Z" fill="${c.pannello}"/><path d="M150 78C150 52 174 38 200 38S250 52 250 78C242 100 220 110 200 110S158 100 150 78Z" fill="#0007"/>
  <path d="M200 118V470" stroke="${c.striscia}" stroke-width="4"/>${dst(`<path d="M186 124Q180 160 184 196" fill="none" stroke="${sc(t.id)}" stroke-width="3.500" stroke-linecap="round" opacity=".85"/>`)}<image href="/img/logo-256.webp" x="112" y="166" width="62" height="62"/>${petto(t, 268, 200, 0.92)}</svg>`;
}
const cortaG = "M146 62C124 76 98 84 76 94L26 172Q22 180 30 185L74 212Q82 216 86 208L96 188 92 442Q92 458 108 459 150 464 200 464T292 459Q308 458 308 442L304 188 314 208Q318 216 326 212L370 185Q378 180 374 172L324 94C302 84 276 76 254 62 240 84 160 84 146 62Z";
function tshirt(t, polo) {
  const c = tinta(t), g = uid("g");
  return `<svg class="capo" viewBox="0 0 400 490" role="img" aria-label="${polo ? "Polo" : "T-shirt"} ${t.nome}"><defs>${ombra(g)}<clipPath id="${g}k"><path d="${cortaG}"/></clipPath></defs><ellipse cx="200" cy="468" rx="130" ry="11" fill="#000" opacity=".35"/><path d="${cortaG}" fill="${c.corpo}"/>
  <g clip-path="url(#${g}k)">${dst(polo ? `<path d="M20 176L92 218 98 206 26 164Z" fill="${c.pannello}"/>` : `<path d="M76 94L20 180 40 196 112 92Z" fill="${c.pannello}"/><path d="M92 200Q122 260 112 470H84Z" fill="${c.pannello}"/>`)}</g><path d="${cortaG}" fill="url(#${g}v)" stroke="#0008" stroke-width="1.500"/>
  ${polo ? `<path d="M184 74h32v92h-32z" fill="${c.pannello}" stroke="#0006"/><g fill="${sc(t.id)}" opacity=".85"><circle cx="200" cy="100" r="3"/><circle cx="200" cy="124" r="3"/><circle cx="200" cy="148" r="3"/></g>${dst(`<path d="M146 62Q160 44 200 46L200 62 178 106 136 80Z" fill="${c.corpo}" stroke="#0008" stroke-width="1.500"/><path d="M140 80L178 103 184 90" fill="none" stroke="${c.pannello}" stroke-width="4"/>`)}` : `<path d="M146 62C160 84 240 84 254 62L246 58C236 74 164 74 154 58Z" fill="${c.pannello}" stroke="#0006"/>`}
  <image href="/img/logo-256.webp" x="${polo ? 222 : 220}" y="${polo ? 120 : 112}" width="56" height="56"/><g transform="translate(${polo ? -124 : -116} ${polo ? 16 : 8})">${petto(t, 262, 148, polo ? 0.8 : 1)}</g></svg>`;
}
function cappellino(t) {
  const c = tinta(t), g = uid("g");
  return `<svg class="capo basso" viewBox="0 0 400 300" role="img" aria-label="Cappellino ${t.nome}"><defs>${ombra(g)}</defs><ellipse cx="206" cy="268" rx="170" ry="13" fill="#000" opacity=".4"/><path d="M50 206C48 90 118 34 204 34S360 90 356 206C300 192 110 192 50 206Z" fill="${c.corpo}"/><path d="M50 206C50 130 78 82 122 54 108 96 102 150 106 196 84 198 66 202 50 206ZM356 206C356 130 328 82 284 54 298 96 304 150 300 196 322 198 340 202 356 206Z" fill="${c.pannello}"/><path d="M204 34V196M122 54C108 96 102 150 106 196M284 54C298 96 304 150 300 196" fill="none" stroke="#0007" stroke-width="1.500"/><path d="M50 206C48 90 118 34 204 34S360 90 356 206C300 192 110 192 50 206Z" fill="url(#${g}v)" stroke="#0008" stroke-width="1.500"/><circle cx="204" cy="33" r="9" fill="${c.striscia}"/>
  <path d="M34 214C90 188 320 188 374 214 396 236 384 262 362 258 300 238 108 238 46 258 24 262 12 236 34 214Z" fill="${c.polso}" stroke="#0008" stroke-width="1.500"/><path d="M40 222C100 198 308 198 368 222" fill="none" stroke="${c.striscia}" stroke-width="4"/><image href="/img/logo-256.webp" x="150" y="76" width="108" height="108"/><text x="204" y="234" text-anchor="middle" font-family="Saira, sans-serif" font-style="italic" font-weight="900" font-size="19" fill="${c.titolo[0] === "#ffffff" ? "#fff" : ["junior"].includes(t.id) ? "#fff" : t.id === "friend" ? "#4a4d55" : c.testo}">${t.nome.toUpperCase()}</text></svg>`;
}
export function disegno(tipo, t = tessera("pro"), o = {}) {
  const g = uid("d");
  switch (tipo) {
    case "giacca": return giacca(t, o.dietro);
    case "felpa": return felpa(t);
    case "polo": return tshirt(t, true);
    case "tshirt": return tshirt(t, false);
    case "cappellino": return cappellino(t);
    case "adesivo-numero": return `<svg class="capo basso" viewBox="0 0 300 300" role="img" aria-label="Adesivo con numero"><circle cx="152" cy="156" r="132" fill="#000" opacity=".35"/><circle cx="150" cy="150" r="132" fill="#f8f9fb"/><circle cx="150" cy="150" r="118" fill="none" stroke="#d5121f" stroke-width="7"/><g font-family="Saira, sans-serif" text-anchor="middle"><text x="150" y="94" font-weight="800" font-size="20" letter-spacing="4" fill="#d5121f">ALFANAUTI</text><text x="146" y="190" font-style="italic" font-weight="900" font-size="92" fill="#15161a">${esc(o.numero || "027")}</text></g>${tricolore(108, 216, 26, 15, 8)}</svg>`;
    case "adesivo-tessera": return `<svg class="capo basso" viewBox="0 0 420 200" role="img" aria-label="Adesivo ${t.nome}"><defs><linearGradient id="${g}b" x1="0" x2="1" y1="0" y2="1"><stop stop-color="${t.c.titolo[0]}"/><stop offset=".5" stop-color="${t.c.bordo}"/><stop offset="1" stop-color="${t.c.titolo[0]}"/></linearGradient></defs><path d="M50 34H412L382 176H20Z" fill="#000" opacity=".35"/><path d="M46 28H408L378 170H16Z" fill="url(#${g}b)"/><path d="M52 36H398L372 162H26Z" fill="${t.id === "pro" ? "#c9121e" : t.id === "expert" ? "#5d6068" : t.id === "junior" ? "#b4b8c0" : t.id === "friend" ? "#f3f4f6" : "#131417"}"/><image href="/img/logo-256.webp" x="50" y="50" width="98" height="98"/><g font-family="Saira, sans-serif" fill="${t.c.titolo[0] === "#ffffff" ? "#fff" : t.c.testo}"><text x="156" y="112" font-style="italic" font-weight="900" font-size="${t.nome.length > 7 ? 36 : 46}">${t.nome.toUpperCase()}</text><text x="159" y="138" font-weight="600" font-size="16" letter-spacing="3" font-stretch="80%">ALFANAUTI CLUB</text></g></svg>`;
    case "portachiavi": return `<svg class="capo basso" viewBox="0 0 300 340" role="img" aria-label="Portachiavi"><defs><linearGradient id="${g}m" x1="0" x2="1" y1="0" y2="1"><stop stop-color="#fff"/><stop offset=".4" stop-color="#8b8f9c"/><stop offset=".7" stop-color="#e9ebf0"/><stop offset="1" stop-color="#6b6f7d"/></linearGradient></defs><ellipse cx="156" cy="322" rx="80" ry="9" fill="#000" opacity=".4"/><circle cx="150" cy="46" r="34" fill="none" stroke="url(#${g}m)" stroke-width="8"/><g fill="none" stroke="url(#${g}m)" stroke-width="6"><ellipse cx="150" cy="92" rx="9" ry="15"/><ellipse cx="150" cy="114" rx="6" ry="14"/><ellipse cx="150" cy="136" rx="9" ry="13"/></g><circle cx="150" cy="226" r="90" fill="url(#${g}m)"/><image href="/img/medaglione.webp" x="64" y="140" width="172" height="172"/></svg>`;
    case "spilla": return `<svg class="capo basso" viewBox="0 0 300 300" role="img" aria-label="Spilla"><defs><linearGradient id="${g}m" x1="0" x2="1" y1="0" y2="1"><stop stop-color="#ffefb4"/><stop offset=".5" stop-color="#c79a2c"/><stop offset="1" stop-color="#ffe08a"/></linearGradient></defs><circle cx="156" cy="160" r="104" fill="#000" opacity=".4"/><circle cx="150" cy="150" r="104" fill="url(#${g}m)"/><image href="/img/medaglione.webp" x="54" y="54" width="192" height="192"/><path d="M76 96A92 92 0 0 1 168 60" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".5"/></svg>`;
    case "laccetto": return `<svg class="capo basso" viewBox="0 0 300 340" role="img" aria-label="Laccetto"><defs><linearGradient id="${g}m" x1="0" x2="1"><stop stop-color="#eceef3"/><stop offset=".5" stop-color="#8b8f9c"/><stop offset="1" stop-color="#eceef3"/></linearGradient><path id="${g}s" d="M74 6L143 214"/><path id="${g}d" d="M157 214L226 6"/></defs><path d="M60 0H92L160 214H138Z" fill="#b80f1a"/><path d="M240 0H208L140 214H162Z" fill="#d5121f"/><g font-family="Saira, sans-serif" font-weight="800" font-size="14" letter-spacing="3" fill="#fff"><text dy="5"><textPath href="#${g}s" startOffset="4%">ALFANAUTI CLUB</textPath></text><text dy="5"><textPath href="#${g}d" startOffset="6%">ALFANAUTI CLUB</textPath></text></g><rect x="132" y="206" width="36" height="22" rx="4" fill="url(#${g}m)"/><path d="M150 228v10M142 238h16v16a8 8 0 0 1-16 0z" fill="none" stroke="url(#${g}m)" stroke-width="5"/><g transform="translate(86 258) scale(.15)">${cartaFronte("expert", { numero: 112 }).replace(/^<svg[^>]*>/, "").replace(/<\/svg>$/, "")}</g></svg>`;
    default: return `<svg class="capo basso" viewBox="0 0 300 300" role="img" aria-label="Adesivo tondo"><circle cx="154" cy="158" r="136" fill="#000" opacity=".35"/><circle cx="150" cy="150" r="138" fill="#f8f9fb"/><image href="/img/logo-512.webp" x="20" y="20" width="260" height="260"/></svg>`;
  }
}

/* ---------- motori ---------- */
const pist = (x, y, r, d, k = 1) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${k})"><rect x="-13" y="-58" width="26" height="58" rx="3" fill="#1b1d30" stroke="#8b90a8" stroke-width="2"/><rect class="pist" style="--r:${d}s" x="-10" y="-30" width="20" height="16" rx="3" fill="#e0e3ec"/></g>`;
export function motore(n) {
  const b = { bialbero: () => [0, 1, 2, 3].map((i) => pist(78 + i * 48, 150, 0, i % 3 ? 0 : -0.6)).join("") + `<g fill="none" stroke="#ff4b55" stroke-width="4"><circle class="ruota" cx="118" cy="66" r="15" stroke-dasharray="6 5.800"/><circle class="ruota" cx="182" cy="66" r="15" stroke-dasharray="6 5.800"/></g><path d="M60 152h180v16H60z" fill="#3a3d55"/>`,
    boxer: () => pist(146, 92, -90, 0) + pist(154, 92, 90, 0) + pist(146, 132, -90, -0.6) + pist(154, 132, 90, -0.6) + `<rect x="138" y="64" width="24" height="96" rx="6" fill="#3a3d55"/><circle class="ruota" cx="150" cy="112" r="9" fill="none" stroke="#ff4b55" stroke-width="4" stroke-dasharray="5 4"/>`,
    v6: () => [0, 1, 2].map((i) => pist(80 + i * 70, 150, -30, -i * 0.4, 0.92) + pist(88 + i * 70, 150, 30, -i * 0.4 - 0.2, 0.92)).join("") + `<g fill="none" stroke="#f3f4f8" stroke-width="7" stroke-linecap="round">${[0, 1, 2].map((i) => `<path d="M${56 + i * 70} 92q4-38 28-38t28 38"/>`).join("")}</g><path d="M62 150h184v16H62z" fill="#3a3d55"/>`,
    transaxle: () => `<path d="M44 116c0-28 14-40 34-42 40-5 104-5 144 0 20 2 34 14 34 42s-14 40-34 42c-40 5-104 5-144 0-20-2-34-14-34-42z" fill="#1b1d30" stroke="#8b90a8" stroke-width="2"/><g fill="#0c0d16" stroke="#8b90a8" stroke-width="2"><rect x="72" y="62" width="34" height="13" rx="4"/><rect x="72" y="157" width="34" height="13" rx="4"/><rect x="196" y="62" width="34" height="13" rx="4"/><rect x="196" y="157" width="34" height="13" rx="4"/></g><rect x="66" y="98" width="46" height="36" rx="5" fill="#e0e3ec"/><path class="scorre" d="M112 116h78" stroke="#ff4b55" stroke-width="6" stroke-dasharray="9 6"/><path d="M190 96h30l10 20-10 20h-30z" fill="#ff4b55"/><path d="M213 75v82" stroke="#8b90a8" stroke-width="5"/>`,
    twinspark: () => `<rect x="98" y="60" width="104" height="112" rx="8" fill="#1b1d30" stroke="#8b90a8" stroke-width="2"/><rect class="pist lungo" style="--r:0s" x="104" y="116" width="92" height="30" rx="5" fill="#e0e3ec"/><g stroke="#e0e3ec" stroke-width="9" stroke-linecap="round"><path d="M122 30v34M178 30v34"/></g><g class="scint" fill="#ffb27d"><path d="M122 66l7 12-6 1 5 12-14-15 6-1zM178 66l7 12-6 1 5 12-14-15 6-1z"/></g>`,
    jtd: () => `<rect x="54" y="62" width="192" height="20" rx="10" fill="#ff4b55"/><path class="scorre" d="M62 72h176" stroke="#ffd0c0" stroke-width="4" stroke-dasharray="10 8"/><g stroke="#e0e3ec" stroke-width="7" stroke-linecap="round"><path d="M82 84v44M128 84v44M174 84v44M220 84v44"/></g><g class="scint" stroke="#ffb27d" stroke-width="3" stroke-linecap="round">${[82, 128, 174, 220].map((x) => `<path d="M${x} 138v16M${x - 8} 137l-7 13M${x + 8} 137l7 13"/>`).join("")}</g>` }[n];
  return `<svg class="mot" viewBox="0 0 300 200" aria-hidden="true">${b ? b() : ""}</svg>`;
}

/* ---------- montagne ---------- */
export function montagne(semi = 3, classe = "") {
  const strato = (s, y, h, n) => { let x = 0, d = `M0 400L0 ${y}`, r = s; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647; const cime = []; for (let i = 0; i <= n; i++) { const py = y - (i % 2 ? h * (0.55 + rnd() * 0.45) : h * rnd() * 0.25); x = (8400 / n) * i; d += `L${x.toFixed(0)} ${py.toFixed(0)}`; if (i % 2) cime.push([x, py]); } return [d + "L8400 400Z", cime, 8400 / n]; }; // larga anche per gli schermi grandi
  const [a, ca, pa] = strato(semi * 7919, 250, 190, 70), [b] = strato(semi * 104729, 310, 120, 98), [c] = strato(semi * 1299709, 370, 70, 126);
  return `<svg class="monti ${classe}" viewBox="0 0 8400 400" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><path class="m1" d="${a}"/><g class="neve">${ca.map(([x, y]) => `<path d="M${x.toFixed(0)} ${y.toFixed(0)}l${(pa * 0.28).toFixed(0)} 46-${(pa * 0.1).toFixed(0)}-8-${(pa * 0.1).toFixed(0)} 12-${(pa * 0.11).toFixed(0)}-14-${(pa * 0.16).toFixed(0)} 8z"/>`).join("")}</g><path class="m2" d="${b}"/><path class="m3" d="${c}"/></svg>`;
}
