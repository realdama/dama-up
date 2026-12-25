/* DamaLog · il disegno del mezzo visto da cinque lati, per segnare i danni col dito.
   Un solo foglio di 1000 per 700: ogni lato ne occupa un pezzo, così un punto segnato qui ha la stessa posizione nel controllo,
   nella scheda dell'incidente e nella stampa. I punti si salvano da 0 a 1000 sia in largo sia in alto. */
export const LATI = { sx: ["Sinistra", [0, 0, 620, 232]], dx: ["Destra", [0, 234, 620, 232]], sopra: ["Sopra", [0, 468, 620, 232]], davanti: ["Davanti", [630, 0, 370, 346]], dietro: ["Dietro", [630, 354, 370, 346]] };
const FORMA = { furgone: "furgone", frigo: "furgone", altro: "furgone", camion: "camion", motrice: "camion", rimorchio: "traino", semirimorchio: "traino", auto: "auto" };
export const formaDi = (tipo) => FORMA[tipo] || "furgone";
export const latoDi = (p) => { const x = p.x, y = p.y * 0.7; return Object.keys(LATI).find((k) => { const [a, b, w, h] = LATI[k][1]; return x >= a && x <= a + w && y >= b && y <= b + h; }) || "sx"; };

const P = (d, c = "c") => `<path class="sag-${c}" d="${d}"/>`, R = (x, y, w, h, r = 4, c = "c") => `<rect class="sag-${c}" x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}"/>`;
const ruota = (x, y, r = 30) => `<circle class="sag-r" cx="${x}" cy="${y}" r="${r}"/><circle class="sag-m" cx="${x}" cy="${y}" r="${r * 0.52}"/><circle class="sag-l" cx="${x}" cy="${y}" r="${r * 0.16}"/>`;
const L = (d) => P(d, "l"), V = (d) => P(d, "v");

/* di fianco: il muso guarda a sinistra; il lato destro è lo stesso disegno girato */
const FIANCO = {
  furgone: () => P("M28 176 V142 Q28 122 48 117 L112 104 L164 50 Q176 38 194 38 H566 Q594 38 594 64 V164 Q594 176 582 176 Z") + V("M126 104 L170 58 Q175 53 184 53 H228 V104 Z") + L("M240 46 V172 M240 112 H258 M262 54 H404 V164 H262 M404 112 H388 M424 54 V164 M116 112 Q150 116 150 176 M168 164 H438") + P("M31 132 L58 126 L62 142 L31 148 Z", "f") + R(583, 96, 11, 38, 3, "f") + R(140, 92, 20, 26, 5, "c") + ruota(128, 178) + ruota(486, 178),
  camion: () => R(120, 16, 34, 50, 5, "c") + P("M26 176 V100 L44 46 Q48 34 62 34 H142 V176 Z") + V("M46 98 L62 50 H116 V98 Z") + L("M42 106 H120 V170 M52 120 H66 M120 60 V106") + R(152, 14, 444, 146, 5) + L("M263 14 V160 M374 14 V160 M485 14 V160 M152 146 H596") + R(142, 160, 454, 12, 2) + L("M196 172 V194 H372 V172 M196 183 H372") + P("M28 142 H50 V156 H28 Z", "f") + R(586, 160, 10, 12, 2, "f") + ruota(88, 182, 27) + ruota(432, 182, 27) + ruota(498, 182, 27),
  traino: () => R(22, 14, 576, 146, 5) + L("M118 14 V160 M214 14 V160 M310 14 V160 M406 14 V160 M502 14 V160 M22 146 H598") + R(40, 160, 556, 12, 2) + L("M150 172 V204 M132 206 H168 M220 172 V194 H372 V172 M220 183 H372") + R(588, 160, 10, 12, 2, "f") + ruota(424, 182, 27) + ruota(490, 182, 27) + ruota(556, 182, 27),
  auto: () => P("M24 170 V142 Q26 126 50 122 L132 110 L200 64 Q210 57 228 57 H396 Q418 57 434 67 L504 108 L568 118 Q594 122 596 146 V170 Z") + V("M150 110 L206 72 Q212 68 224 68 H300 V110 Z") + V("M312 68 H392 Q408 68 420 76 L474 110 H312 Z") + L("M306 62 V164 M152 116 V164 M456 118 V160 M186 164 H430 M206 126 H226 M336 126 H356") + P("M27 140 L56 133 L60 146 L27 150 Z", "f") + R(582, 130, 13, 20, 4, "f") + R(156, 100, 20, 16, 5) + ruota(124, 172) + ruota(498, 172),
};
/* visto da sopra, il muso a sinistra */
const SOPRA = {
  furgone: () => R(112, 30, 16, 22, 4) + R(112, 180, 16, 22, 4) + P("M62 46 H566 Q594 46 594 72 V160 Q594 186 566 186 H62 Q28 176 28 116 Q28 56 62 46 Z") + V("M100 60 Q84 116 100 172 L146 164 V68 Z") + L("M166 60 V172 M166 60 H574 V172 H166 M302 60 V172 M438 60 V172 M44 88 Q38 116 44 144"),
  camion: () => R(62, 22, 14, 20, 4) + R(62, 190, 14, 20, 4) + P("M52 40 H142 V192 H52 Q28 184 28 116 Q28 48 52 40 Z") + V("M58 54 Q46 116 58 178 L82 172 V60 Z") + R(154, 34, 442, 164, 5) + L("M264 34 V198 M374 34 V198 M485 34 V198") + R(128, 74, 28, 84, 4),
  traino: () => R(24, 34, 572, 164, 5) + L("M119 34 V198 M214 34 V198 M310 34 V198 M405 34 V198 M500 34 V198"),
  auto: () => R(160, 26, 14, 20, 4) + R(160, 186, 14, 20, 4) + P("M78 44 H532 Q596 52 596 116 Q596 180 532 188 H78 Q26 176 26 116 Q26 56 78 44 Z") + V("M168 60 Q146 116 168 172 L220 162 V70 Z") + V("M476 62 Q494 116 476 170 L430 160 V72 Z") + L("M220 70 H430 M220 162 H430 M326 70 V162 M54 78 Q44 116 54 154"),
};
/* davanti e dietro: dentro un riquadro di 370 per 346 */
const targa = (y) => R(144, y, 82, 24, 3, "m"), piedi = (y) => R(82, y, 40, 30, 6, "r") + R(248, y, 40, 30, 6, "r");
const DAVANTI = {
  furgone: () => piedi(286) + R(44, 132, 24, 48, 7) + R(302, 132, 24, 48, 7) + P("M76 298 V146 Q80 62 112 48 Q185 34 258 48 Q290 62 294 146 V298 Z") + V("M100 142 L120 68 Q185 56 250 68 L270 142 Q185 158 100 142 Z") + P("M84 196 H132 V220 H88 Z M286 196 H238 V220 H282 Z", "f") + L("M142 204 H228 M142 214 H228 M142 224 H228 M80 246 H290") + targa(258),
  camion: () => R(62, 14, 246, 240, 5) + piedi(286) + R(42, 116, 22, 58, 7) + R(306, 116, 22, 58, 7) + P("M80 298 V92 Q82 74 102 74 H268 Q288 74 290 92 V298 Z") + V("M96 170 V104 Q97 92 110 92 H260 Q273 92 274 104 V170 Z") + L("M112 190 H258 M112 202 H258 M112 214 H258 M80 238 H290") + P("M92 246 H132 V268 H92 Z M278 246 H238 V268 H278 Z", "f") + targa(256),
  traino: () => R(62, 20, 246, 254, 5) + R(118, 34, 134, 74, 5) + L("M118 60 H252 M118 82 H252 M62 252 H308") + L("M120 274 V316 M106 318 H134 M250 274 V316 M236 318 H264"),
  auto: () => piedi(262) + P("M68 278 V206 Q70 178 96 170 L122 108 Q128 94 146 92 Q185 88 224 92 Q242 94 248 108 L274 170 Q300 178 302 206 V278 Z") + V("M112 168 L134 112 Q136 106 146 105 Q185 101 224 105 Q234 106 236 112 L258 168 Q185 178 112 168 Z") + P("M80 200 L124 206 V222 H82 Z M290 200 L246 206 V222 H288 Z", "f") + L("M136 212 H234 M72 246 H298") + targa(228) + R(50, 150, 34, 18, 7) + R(286, 150, 34, 18, 7),
};
const DIETRO = {
  furgone: () => piedi(286) + P("M76 298 V74 Q78 44 108 42 H262 Q292 44 294 74 V298 Z") + V("M96 72 H176 V134 H96 Z M194 72 H274 V134 H194 Z") + L("M185 48 V262 M92 58 H278 V262 H92 Z M172 176 H164 M198 176 H206") + R(78, 176, 14, 64, 4, "f") + R(278, 176, 14, 64, 4, "f") + targa(266),
  camion: () => piedi(290) + R(62, 16, 246, 250, 5) + L("M185 16 V266 M74 28 H173 V254 H74 Z M197 28 H296 V254 H197 Z M160 60 V230 M210 60 V230 M152 146 H168 M202 146 H218") + R(62, 266, 246, 28, 4) + R(70, 272, 44, 16, 3, "f") + R(256, 272, 44, 16, 3, "f") + targa(268),
  traino: () => piedi(290) + R(62, 16, 246, 250, 5) + L("M185 16 V266 M74 28 H173 V254 H74 Z M197 28 H296 V254 H197 Z M160 60 V230 M210 60 V230 M152 146 H168 M202 146 H218") + R(62, 266, 246, 28, 4) + R(70, 272, 44, 16, 3, "f") + R(256, 272, 44, 16, 3, "f") + targa(268),
  auto: () => piedi(262) + P("M68 278 V206 Q70 176 94 168 L120 106 Q126 92 146 90 Q185 86 224 90 Q244 92 250 106 L276 168 Q300 176 302 206 V278 Z") + V("M112 164 L132 110 Q134 104 146 103 Q185 99 224 103 Q236 104 238 110 L258 164 Q185 172 112 164 Z") + P("M78 192 L122 196 V218 H78 Z M292 192 L248 196 V218 H292 Z", "f") + L("M72 248 H298 M168 184 H202") + targa(208),
};
const disegno = (forma, lato) => {
  const [x, y, w] = LATI[lato][1];
  if (lato === "sx") return `<g transform="translate(${x} ${y})">${FIANCO[forma]()}</g>`;
  if (lato === "dx") return `<g transform="translate(${x + w} ${y}) scale(-1 1)">${FIANCO[forma]()}</g>`;
  return `<g transform="translate(${x} ${y})">${(lato === "sopra" ? SOPRA : lato === "davanti" ? DAVANTI : DIETRO)[forma]()}</g>`;
};
const punto = (p, i, oggi) => `<g class="sag-p${p.g === oggi ? " nuovo" : ""}" transform="translate(${p.x} ${(p.y * 0.7).toFixed(1)})"><circle r="17"/><text y="7">${i + 1}</text></g>`;
/** il disegno di un lato solo (con i suoi punti) o, senza lato, tutto il foglio con le scritte: serve per la stampa */
export function sagoma(tipo, lato, punti = [], oggi = "", attr = "") {
  const f = formaDi(tipo), quali = lato ? [lato] : Object.keys(LATI), v = lato ? LATI[lato][1] : [0, 0, 1000, 700];
  return `<svg class="sagoma" viewBox="${v.join(" ")}" role="img" aria-label="${lato ? "Il mezzo visto " + { sx: "da sinistra", dx: "da destra", sopra: "da sopra", davanti: "da davanti", dietro: "da dietro" }[lato] : "Il mezzo visto da tutti i lati"}" ${attr}>${quali.map((k) => disegno(f, k)).join("")}${punti.map((p, i) => (!lato || latoDi(p) === lato ? punto(p, i, oggi) : "")).join("")}</svg>`;
}
