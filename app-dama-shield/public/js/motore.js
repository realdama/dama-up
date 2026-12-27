/* Dama Shield: il motore che riconosce link falsi, messaggi truffa, numeri a pagamento e IBAN sospetti.
   Lo stesso file gira sul server (Bun) e nel telefono (anche senza rete). Nessun dato esce da qui.
   Il risultato è sempre una stima: segnali trovati, mai una garanzia. */

const pulisci = (s) => String(s ?? "").normalize("NFKC").replace(/[\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g, "").trim();

/* ---------- domini ufficiali (dominio registrato, senza sottodomini) ---------- */
export const UFFICIALI = {
  "Poste Italiane": ["poste.it", "posteitaliane.it", "postepay.it", "bancoposta.it"],
  PayPal: ["paypal.com", "paypal.me", "paypal.it", "paypalobjects.com"],
  Amazon: ["amazon.it", "amazon.com", "amazon.de", "amazon.fr", "amazon.es", "amazon.co.uk", "amzn.to", "amzn.eu", "amazon.eu"],
  Apple: ["apple.com", "icloud.com", "apple.co", "me.com"],
  Google: ["google.com", "google.it", "gmail.com", "youtube.com", "youtu.be", "goo.gl", "g.co", "googleusercontent.com"],
  Microsoft: ["microsoft.com", "live.com", "outlook.com", "office.com", "microsoftonline.com", "hotmail.com", "xbox.com", "aka.ms"],
  Netflix: ["netflix.com"],
  Meta: ["facebook.com", "fb.com", "instagram.com", "whatsapp.com", "wa.me", "messenger.com", "meta.com"],
  INPS: ["inps.it"],
  "Agenzia delle Entrate": ["agenziaentrate.gov.it", "agenziaentrateriscossione.gov.it"],
  pagoPA: ["pagopa.gov.it", "pagopa.it"],
  SPID: ["spid.gov.it"],
  "App IO": ["io.italia.it", "ioapp.it"],
  "Intesa Sanpaolo": ["intesasanpaolo.com", "intesasanpaolo.it", "isybank.com"],
  UniCredit: ["unicredit.it", "unicredit.eu", "unicreditgroup.eu"],
  BNL: ["bnl.it"],
  Fineco: ["finecobank.com", "fineco.it"],
  Mediolanum: ["bancamediolanum.it"],
  BPER: ["bper.it"],
  "Banco BPM": ["bancobpm.it"],
  Credem: ["credem.it"],
  "Monte dei Paschi": ["mps.it"],
  ING: ["ing.it"],
  N26: ["n26.com"],
  Revolut: ["revolut.com"],
  Hype: ["hype.it"],
  Nexi: ["nexi.it"],
  Satispay: ["satispay.com"],
  Mooney: ["mooney.it"],
  "Crédit Agricole": ["credit-agricole.it"],
  BRT: ["brt.it"],
  GLS: ["gls-italy.com", "gls-group.eu", "gls-group.com"],
  DHL: ["dhl.com", "dhl.it", "dhl.de"],
  SDA: ["sda.it"],
  UPS: ["ups.com"],
  FedEx: ["fedex.com"],
  TIM: ["tim.it", "telecomitalia.com"],
  Vodafone: ["vodafone.it", "vodafone.com"],
  WindTre: ["windtre.it"],
  Iliad: ["iliad.it"],
  Fastweb: ["fastweb.it"],
  Enel: ["enel.it", "enel.com"],
  Eni: ["eni.com", "eniplenitude.com"],
  Telepass: ["telepass.com"],
  Autostrade: ["autostrade.it"],
  Libero: ["libero.it"],
  Aruba: ["aruba.it"],
  "Polizia di Stato": ["poliziadistato.it", "commissariatodips.it"],
  Carabinieri: ["carabinieri.it"],
  "Ministero della Salute": ["salute.gov.it"], "Sistema Tessera Sanitaria": ["sistemats.it"], INAIL: ["inail.it"], "Governo Italiano": ["governo.it"], ACI: ["aci.it"],
  "Banca d’Italia": ["bancaditalia.it"], Consob: ["consob.it"], "Garante Privacy": ["garanteprivacy.it"],
  Trenitalia: ["trenitalia.com", "trenitalia.it"], Italo: ["italotreno.com", "italotreno.it"], Ryanair: ["ryanair.com"], Booking: ["booking.com"], Airbnb: ["airbnb.it", "airbnb.com"],
  Vinted: ["vinted.it", "vinted.com"], Subito: ["subito.it"], eBay: ["ebay.it", "ebay.com"], Zalando: ["zalando.it", "zalando.com"], AliExpress: ["aliexpress.com"], Temu: ["temu.com"], Shein: ["shein.com"],
  Esselunga: ["esselunga.it"], Lidl: ["lidl.it", "lidl.com"], Decathlon: ["decathlon.it", "decathlon.com"], MediaWorld: ["mediaworld.it"], Unieuro: ["unieuro.it"], IKEA: ["ikea.com"], InPost: ["inpost.it"],
  Spotify: ["spotify.com"], "Disney+": ["disneyplus.com"], Sky: ["sky.it"], DAZN: ["dazn.com"], TikTok: ["tiktok.com"], Telegram: ["telegram.org", "telegram.me", "t.me"], LinkedIn: ["linkedin.com"], X: ["x.com", "twitter.com"],
  OpenAI: ["openai.com", "chatgpt.com"], Binance: ["binance.com"], Coinbase: ["coinbase.com"], A2A: ["a2a.it"], Edison: ["edison.it", "edisonenergia.it"], Hera: ["gruppohera.it"], Sorgenia: ["sorgenia.it"],
  Unipol: ["unipol.it", "unipolsai.it"], Generali: ["generali.it"], Allianz: ["allianz.it"],
};
/* parole che fanno pensare a un marchio: le corte, e quelle con «=», valgono solo da sole, tra trattini o punti */
const MARCHI = [
  ["Poste Italiane", ["poste", "postepay", "bancoposta", "posteitaliane", "posteit"]], ["PayPal", ["paypal"]], ["Amazon", ["amazon", "amzn"]],
  ["Apple", ["apple", "icloud", "appleid", "itunes"]], ["Google", ["google", "gmail"]], ["Microsoft", ["microsoft", "outlook", "office365", "hotmail", "onedrive"]],
  ["Netflix", ["netflix"]], ["Meta", ["facebook", "instagram", "whatsapp"]], ["INPS", ["inps"]], ["Agenzia delle Entrate", ["agenziaentrate", "agenziadelleentrate", "entrateriscossione", "=entrate"]],
  ["pagoPA", ["pagopa"]], ["SPID", ["spid"]], ["Intesa Sanpaolo", ["intesasanpaolo", "isybank", "=intesa"]], ["UniCredit", ["unicredit"]],
  ["BNL", ["bnl"]], ["Fineco", ["fineco", "finecobank"]], ["Mediolanum", ["mediolanum"]], ["BPER", ["bper"]], ["Banco BPM", ["bancobpm"]], ["Credem", ["credem"]],
  ["N26", ["n26"]], ["Revolut", ["revolut"]], ["Nexi", ["nexi"]], ["Satispay", ["satispay"]], ["Mooney", ["mooney"]], ["BRT", ["brt", "bartolini"]],
  ["GLS", ["gls"]], ["DHL", ["dhl"]], ["SDA", ["sda"]], ["UPS", ["ups"]], ["FedEx", ["fedex"]], ["Vodafone", ["vodafone"]], ["WindTre", ["windtre"]],
  ["Iliad", ["iliad"]], ["Fastweb", ["fastweb"]], ["Enel", ["enel"]], ["Telepass", ["telepass"]], ["Autostrade", ["autostrade"]], ["Libero", ["liberomail", "liberopec", "liberopay"]],
  ["Ministero della Salute", ["tesserasanitaria", "fascicolosanitario"]], ["Trenitalia", ["trenitalia"]], ["Vinted", ["vinted"]], ["eBay", ["ebay"]], ["Zalando", ["zalando"]], ["AliExpress", ["aliexpress"]],
  ["Temu", ["temu"]], ["Shein", ["=shein"]], ["Esselunga", ["esselunga"]], ["Lidl", ["lidl"]], ["Decathlon", ["decathlon"]], ["MediaWorld", ["mediaworld"]], ["Unieuro", ["unieuro"]], ["IKEA", ["ikea"]],
  ["InPost", ["inpost"]], ["Spotify", ["spotify"]], ["Disney+", ["disneyplus"]], ["DAZN", ["dazn"]], ["TikTok", ["tiktok"]], ["Telegram", ["telegram"]], ["LinkedIn", ["linkedin"]], ["OpenAI", ["chatgpt", "openai"]],
  ["Binance", ["binance"]], ["Coinbase", ["coinbase"]], ["Sorgenia", ["sorgenia"]], ["Ryanair", ["ryanair"]], ["Airbnb", ["airbnb"]],
];
/* parole italiane e siti veri che contengono per caso il nome di un marchio o gli somigliano: «proposte» non è Poste, «money» non è Mooney */
const INNOCUE = /(?:pro|ris|ri|im|com|sup|es|dis|de|ap|op|sovrap|contrap|predis|pre)poste|poster|posteggi|laposte|pineapple|grapple|snapple|applebee|amazonia|amazonas|telegramma|linkedindata/g;
const VERI = new Set(["money", "honey", "libera", "liberi", "minted", "finance", "intensa", "revolt", "autostrada", "autostradale", "crede", "credere", "intese", "tempo", "goggle", "enter", "ilpost", "impost"]);
const SITI_VERI = new Set(["gls.de", "riello-ups.com", "sdabocconi.it", "money.it", "libera.it", "minted.com", "liberoquotidiano.it", "laposte.fr", "intesa.it", "apple-tree.it"]);
/* le app vere di Dama Group: chi le usa deve poterle riconoscere al volo */
export const DAMA = {
  "dama-shield.up.railway.app": "Dama Shield", "damalog.up.railway.app": "DamaLog", "desilog.up.railway.app": "DamaLog", "app-production-4073aa21.up.railway.app": "Dama Zampa",
  "dama-home.up.railway.app": "Dama Home", "dama-work-production.up.railway.app": "Dama Work", "stelvio-production.up.railway.app": "Stelvio",
  "alfanauti-club.up.railway.app": "Alfanauti", "app-dama-production.up.railway.app": "Le app di Dama",
  "dama-sea-trade.up.railway.app": "Dama Sea Trade", "dama-group.up.railway.app": "Dama Group", "le-app-dama.up.railway.app": "Dama Store",
};
/* nomi di proprietà di Dama Group: un sito che li usa e non è nell'elenco qui sopra è un'imitazione */
const NOMI_DAMA = [["Dama Shield", "damashield"], ["DamaLog", "damalog"], ["Dama Zampa", "damazampa"], ["Dama Home", "damahome"], ["Dama Work", "damawork"], ["Dama Sea Trade", "damaseatrade"], ["Dama Group", "damagroup"], ["Dama Store", "damastore"], ["Damessence", "damessence"], ["Alfanauti", "alfanauti"], ["I love Bags", "ilovebagsdama"]];
export const aggiungiDama = (host, nome) => { if (/^[a-z0-9.-]+$/.test(host)) DAMA[host] = nome; };

const ACCORCIATORI = ["bit.ly", "bitly.com", "tinyurl.com", "t.co", "ow.ly", "is.gd", "buff.ly", "cutt.ly", "rb.gy", "shorturl.at", "t.ly", "tiny.cc", "rebrand.ly", "s.id", "v.gd", "qrco.de", "lnkd.in", "surl.li", "short.gy", "shrtco.de", "u.to", "clck.ru", "x.gd"];
const SPIA = ["grabify.link", "iplogger.org", "iplogger.com", "iplogger.ru", "2no.co", "yip.su", "ps3cfw.com", "blasze.com"];
/* piattaforme dove chiunque apre un sito gratis: il sottodominio è di uno qualunque */
const PIATTAFORME = ["github.io", "pages.dev", "vercel.app", "netlify.app", "web.app", "firebaseapp.com", "herokuapp.com", "glitch.me", "repl.co", "replit.app", "weebly.com", "wixsite.com", "wordpress.com", "blogspot.com", "r2.dev", "workers.dev", "ngrok.io", "ngrok-free.app", "trycloudflare.com", "azurewebsites.net", "web.core.windows.net", "blob.core.windows.net", "cloudfront.net", "appspot.com", "square.site", "myshopify.com", "carrd.co", "up.railway.app", "onrender.com", "fly.dev", "surge.sh", "000webhostapp.com", "webflow.io", "framer.app", "godaddysites.com", "jimdosite.com", "s3.amazonaws.com", "translate.goog"];
const TLD_RISCHIO = { zip: 20, mov: 20, top: 14, xyz: 12, click: 14, link: 10, live: 8, icu: 16, cfd: 16, sbs: 16, rest: 14, monster: 14, quest: 14, cam: 12, buzz: 14, gq: 18, tk: 18, ml: 18, ga: 18, cf: 18, su: 14, work: 10, loan: 16, win: 14, bid: 14, stream: 12, download: 16, racing: 14, review: 12, country: 14, kim: 12, party: 12, date: 14, faith: 14, science: 12, men: 12, cricket: 14, accountant: 14, lol: 10, bond: 12, cyou: 14, beauty: 10, hair: 10, makeup: 10, skin: 10, autos: 10, boats: 10, pics: 10, online: 6, site: 6, shop: 4, store: 4, info: 5, ru: 6, cn: 6 };
const SUFFISSI2 = ["co.uk", "org.uk", "ac.uk", "gov.uk", "com.au", "net.au", "org.au", "co.jp", "or.jp", "ne.jp", "co.nz", "com.br", "com.ar", "com.mx", "co.za", "com.tr", "com.cn", "gov.it", "co.in", "net.in", "org.in", "com.sg", "com.hk", "com.tw", "co.kr", "com.es", "com.pl", "co.il", "com.ua", "com.ru", "gob.es", "gouv.fr", "co.at", "or.at", "com.pt", "edu.it"];
const ESEGUIBILI = /\.(apk|xapk|apks|exe|msi|scr|bat|cmd|com|vbs|vbe|js|jse|wsf|ps1|jar|dmg|pkg|iso|img|lnk|hta|reg|cpl|appx|msix|ipa)$/i;
const ARCHIVI = /\.(zip|rar|7z|tar|gz)$/i;
const PAROLE_URL = ["login", "signin", "sign-in", "accedi", "accesso", "verifica", "verify", "verification", "conferma", "confirm", "aggiorna", "update", "sblocca", "unlock", "sospes", "suspend", "sicurezza", "security", "secure", "account", "recupero", "recover", "rimborso", "refund", "premio", "prize", "vincita", "pagamento", "payment", "fattura", "invoice", "tracking", "spedizione", "consegna", "pacco", "giacenza", "dazi", "otp", "password", "credenziali", "carta", "card", "iban", "seed", "mnemonic", "airdrop", "claim", "bonus", "gift", "wallet", "authorize", "autorizza", "bloccat", "limitat"];

/* lettere che si confondono: tutto diventa la lettera normale che imita */
const SOSIA = { "0": "o", "1": "l", "3": "e", "4": "a", "5": "s", "7": "t", "8": "b", "9": "g", "@": "a", "$": "s", "!": "i", "|": "l",
  "а": "a", "е": "e", "о": "o", "р": "p", "с": "c", "у": "y", "х": "x", "і": "i", "ј": "j", "ѕ": "s", "ԁ": "d", "ɡ": "g", "ӏ": "l", "һ": "h", "ո": "n", "ս": "u", "ν": "v", "ο": "o", "α": "a", "ε": "e", "ι": "i", "κ": "k", "ρ": "p", "τ": "t", "υ": "u", "χ": "x" };
export const scheletro = (s) => [...String(s).toLowerCase()].map((c) => SOSIA[c] ?? c).join("").replace(/rn/g, "m").replace(/vv/g, "w").replace(/[^a-z0-9]/g, "");
/** «xn--pple-43d» → «аpple»: il nome scritto con lettere di altri alfabeti, come lo mostra il telefono */
export function daPuny(pezzo) {
  if (!/^xn--/i.test(pezzo)) return pezzo; const s = pezzo.slice(4).toLowerCase(), t = s.lastIndexOf("-"), out = t > 0 ? [...s.slice(0, t)] : []; let i = 0, n = 128, sposta = 72;
  for (let k0 = t > 0 ? t + 1 : 0; k0 < s.length; ) {
    const vecchio = i; let w = 1;
    for (let k = 36; ; k += 36) { const c = s.charCodeAt(k0++), d = c >= 97 && c < 123 ? c - 97 : c >= 48 && c < 58 ? c - 22 : 36; if (d >= 36 || out.length > 80) return pezzo; i += d * w; const soglia = k <= sposta ? 1 : k >= sposta + 26 ? 26 : k - sposta; if (d < soglia) break; w *= 36 - soglia; }
    const l = out.length + 1; let d = vecchio ? (i - vecchio) >> 1 : Math.floor((i - vecchio) / 700), k = 0; d += Math.floor(d / l); while (d > 455) { d = Math.floor(d / 35); k += 36; } sposta = k + Math.floor((36 * d) / (d + 38));
    n += Math.floor(i / l); i %= l; if (n > 0x10ffff) return pezzo; out.splice(i++, 0, String.fromCodePoint(n));
  }
  return out.join("");
}
/** distanza di Damerau-Levenshtein, ferma oltre max */
export function distanza(a, b, max = 3) {
  if (Math.abs(a.length - b.length) > max) return max + 1; const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]); for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) { let min = 99; for (let j = 1; j <= b.length; j++) { const c = a[i - 1] === b[j - 1] ? 0 : 1; d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + c); if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1); min = Math.min(min, d[i][j]); } if (min > max) return max + 1; }
  return d[a.length][b.length];
}

/** il dominio che qualcuno ha comprato: «login.poste.it» → «poste.it»; sulle piattaforme gratuite anche il sottodominio */
export function registrato(host) {
  const h = host.toLowerCase().replace(/\.$/, ""); const p = PIATTAFORME.find((x) => h === x || h.endsWith("." + x));
  if (p) { const resto = h.slice(0, h.length - p.length - 1).split(".").filter(Boolean); return { dominio: resto.length ? resto.pop() + "." + p : p, piattaforma: p }; }
  const pezzi = h.split("."); if (pezzi.length <= 2) return { dominio: h, piattaforma: "" };
  const due = pezzi.slice(-2).join("."); return { dominio: SUFFISSI2.includes(due) ? pezzi.slice(-3).join(".") : due, piattaforma: "" };
}
const ufficialeDi = (dominio) => Object.entries(UFFICIALI).find(([, l]) => l.includes(dominio))?.[0] || "";
const ipv4 = (h) => /^\d{1,3}(\.\d{1,3}){3}$/.test(h) || /^0x[0-9a-f]+$/i.test(h) || /^\d{8,10}$/.test(h);

function livello(p) { return p >= 60 ? "pericolo" : p >= 25 ? "attenzione" : "sicuro"; }
/** quale marchio imita questo nome? host intero e pezzo comprato («poste-verifica») */
function chiImita(host, etichetta) {
  const h = host.split(".").map(daPuny).join("."), et = daPuny(etichetta), parti = h.split(/[.-]/).filter(Boolean), tutto = h.replace(/[.-]/g, "").replace(INNOCUE, "·"), sch = scheletro(et), puliti = parti.map((x) => x.replace(INNOCUE, "·"));
  for (const [nome, parole] of MARCHI) for (const p0 of parole) {
    const sola = p0[0] === "=", p = sola ? p0.slice(1) : p0, corta = sola || p.length <= 4;
    if (corta ? parti.includes(p) : tutto.includes(p) || puliti.some((x) => x.includes(p))) return nome;
    if (corta || VERI.has(sch) || VERI.has(et)) continue;
    if (sch.length >= 5 && (sch === p || (sch.replace(INNOCUE, "·").includes(p) && sch !== et))) return nome;
    if (p.length >= 6 && sch.length >= 5 && distanza(sch, p, 2) <= (p.length >= 8 ? 2 : 1)) return nome;
  }
  return "";
}
function chiudi(r) {
  r.punteggio = Math.max(0, Math.min(100, Math.round(r.motivi.reduce((s, m) => s + m.peso, 0))));
  if (r.ufficiale && r.punteggio < 60) r.punteggio = Math.min(r.punteggio, 10);
  r.livello = r.dama ? "sicuro" : livello(r.punteggio); r.motivi.sort((a, b) => b.peso - a.peso); return r;
}

/* ================= link ================= */
export function analizzaLink(testo) {
  let s = pulisci(testo); const r = { tipo: "link", input: s.slice(0, 400), host: "", dominio: "", motivi: [], consigli: [], ufficiale: "", dama: "" };
  const m = (peso, t) => r.motivi.push({ peso, testo: t });
  if (/^(javascript|data|vbscript|file|blob):/i.test(s)) { m(90, "Non è un sito: è un comando nascosto dentro il link."); r.consigli.push("Non aprirlo."); return chiudi(r); }
  if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(s)) s = "http://" + s.replace(/^\/+/, "");
  let u; try { u = new URL(s); } catch { m(30, "Il link è scritto in modo strano e non si capisce dove porta."); return chiudi(r); }
  const host = u.hostname.toLowerCase().replace(/^\[|\]$/g, ""); r.host = host;
  if (!/^https?:$/.test(u.protocol)) m(40, `Usa «${u.protocol.replace(":", "")}» invece di un normale indirizzo web.`);
  if (DAMA[host]) { r.dama = DAMA[host]; r.ufficiale = "Dama Group"; m(0, `È ${DAMA[host]}, un’app ufficiale di Dama Group.`); if (u.protocol !== "https:") m(20, "Manca la connessione protetta (https)."); return chiudi(r); }
  if (u.username || u.password) m(55, "Contiene una «@»: quello che vedi prima della @ è finto, il sito vero è dopo.");
  if (ipv4(host) || host.includes(":")) m(45, "Al posto del nome del sito c’è un numero (indirizzo IP): i siti veri non si presentano così.");
  if (u.port && !["80", "443"].includes(u.port)) m(15, `Usa una porta insolita (${u.port}).`);
  const asciiHost = host.startsWith("xn--") || host.includes(".xn--");
  if (asciiHost) m(35, `Il nome del sito usa lettere di altri alfabeti: si legge «${host.split(".").map(daPuny).join(".").slice(0, 60)}» ma non è quel sito.`);
  const { dominio, piattaforma } = registrato(host); r.dominio = dominio; const etichetta = dominio.split(".")[0], tld = host.split(".").pop() || "";
  const uff = ufficialeDi(dominio); if (uff) r.ufficiale = uff;
  if (SPIA.includes(dominio)) m(70, "È un servizio che registra chi clicca (indirizzo, posizione, telefono).");
  if (ACCORCIATORI.includes(dominio) || ACCORCIATORI.includes(host)) { m(28, "È un link accorciato: non si vede dove porta davvero."); r.consigli.push("Chiedi a chi te l’ha mandato il link intero, o non aprirlo."); }
  if (piattaforma && !uff) m(26, `È su una piattaforma dove chiunque apre un sito gratis (${piattaforma}).`);
  if (!uff && TLD_RISCHIO[tld]) m(TLD_RISCHIO[tld], `Finisce con «.${tld}», molto usato per siti truffa.`);
  if (u.protocol === "http:" && !ipv4(host)) m(12, "Non usa la connessione protetta (https).");
  /* marchi imitati: nel dominio, nei sottodomini o nel percorso */
  if (!uff && !piattaforma.startsWith("translate")) {
    const imitato = SITI_VERI.has(dominio) ? "" : chiImita(host, etichetta), damaFinta = imitato ? "" : (NOMI_DAMA.find(([, p]) => scheletro(host.split(".").map(daPuny).join("")).includes(p)) || [])[0];
    if (damaFinta) { m(50, `Usa il nome ${damaFinta}, ma non è un’app di Dama Group.`); r.consigli.push("Gli indirizzi veri sono in «App ufficiali Dama»."); r.imita = damaFinta; }
    if (imitato) { m(48, `Usa il nome di ${imitato}, ma il sito non è di ${imitato}.`); r.consigli.push(`Per ${imitato} scrivi tu l’indirizzo ufficiale o usa la sua app.`); r.imita = imitato; }
    else if (scheletro(host).length && /[0-9]/.test(etichetta) && /[a-z]/.test(etichetta) && scheletro(etichetta) !== etichetta.replace(/[^a-z0-9]/g, "")) m(8, "Il nome mescola lettere e numeri come «0» al posto di «o».");
  }
  const sotto = host.split(".").length - dominio.split(".").length;
  if (sotto >= 3) m(12, "Ha tanti pezzi prima del nome vero del sito.");
  if (!uff && (etichetta.match(/-/g) || []).length >= 2) m(12, "Il nome ha tanti trattini, come fanno i siti falsi.");
  if (!uff && etichetta.length >= 22) m(8, "Il nome del sito è lunghissimo.");
  if (!uff && /[bcdfghjklmnpqrstvwxz]{6,}/.test(etichetta)) m(8, "Il nome del sito sembra scritto a caso.");
  const via = decodeURIComponent((u.pathname + u.search).toLowerCase()).slice(0, 600);
  if (ESEGUIBILI.test(u.pathname)) { m(u.pathname.toLowerCase().endsWith(".apk") ? 60 : 50, "Fa scaricare un programma o un’app da fuori dagli store ufficiali."); r.consigli.push("Installa app solo da App Store o Google Play."); }
  else if (ARCHIVI.test(u.pathname)) m(18, "Fa scaricare un archivio compresso, dove si nascondono spesso i virus.");
  const parole = PAROLE_URL.filter((p) => via.includes(p) || (!uff && host.includes(p)));
  if (parole.length) m(Math.min(24, parole.length * 7) * (uff ? 0.3 : 1), `Parla di ${parole.slice(0, 3).map((p) => "«" + p + "»").join(", ")}, come le pagine che rubano i dati.`);
  if (/[?&](url|redirect|redir|next|continue|return|returnurl|goto|dest|destination|target)=https?/i.test(u.search)) m(14, "Ti rimanda subito a un altro sito.");
  if (s.length > 160) m(5, "Il link è lunghissimo.");
  if (uff) {
    const altrui = /^(docs|sites|drive|forms|script|storage)\.google(apis)?\.com$/.test(host) || ["forms.gle", "googleusercontent.com"].includes(dominio) || /^(1drv\.ms|onedrive\.live\.com)$/.test(host), chatAltrui = ["t.me", "telegram.me", "wa.me"].includes(dominio) || host === "chat.whatsapp.com";
    if (chatAltrui) { m(dominio === "wa.me" ? 12 : 26, `Apre una chat ${dominio === "wa.me" || host === "chat.whatsapp.com" ? "WhatsApp" : "Telegram"}: dall’altra parte può esserci chiunque.`); r.consigli.push("Non mandare soldi, codici o documenti a chi conosci solo in chat."); r.altrui = true; r.ufficiale = ""; }
    if (altrui) {
      m(28, `È su ${r.ufficiale}, ma la pagina la può creare chiunque: non scriverci password o dati della carta.`); r.altrui = true;
      const marchio = MARCHI.find(([nome, parole]) => nome !== r.ufficiale && parole.some((p) => p.length > 4 && via.includes(p)));
      if (marchio) { m(35, `Parla di ${marchio[0]} ma è una pagina fatta da qualcuno su ${r.ufficiale}.`); r.imita = marchio[0]; }
      r.ufficiale = "";
    }
  }
  if (r.punteggio === undefined) chiudi(r);
  if (r.livello === "pericolo") r.consigli.unshift("Non aprire il link e non scrivere niente in quella pagina.");
  else if (r.livello === "attenzione") r.consigli.unshift("Aprilo solo se sai chi te l’ha mandato e perché.");
  else if (r.ufficiale) r.consigli.unshift(`Il dominio è quello ufficiale di ${r.ufficiale}. Controlla comunque che la pagina chieda solo quello che ti aspetti.`);
  else r.consigli.unshift("Non vediamo segnali di truffa. Non è una garanzia: se ti chiede dati, password o pagamenti, fermati e controlla.");
  return chiudi(r);
}

/* ================= numeri di telefono ================= */
export function analizzaNumero(testo) {
  const grezzo = pulisci(testo), r = { tipo: "numero", input: grezzo.slice(0, 40), motivi: [], consigli: [] }, m = (peso, t) => r.motivi.push({ peso, testo: t });
  let n = grezzo.replace(/[\s.()/-]/g, ""); if (n.startsWith("00")) n = "+" + n.slice(2);
  r.numero = n; if (!/^\+?\d{3,15}$/.test(n)) { m(0, "Non sembra un numero di telefono."); return chiudi(r); }
  const it = n.startsWith("+39") ? n.slice(3) : n.startsWith("+") ? null : n;
  if (it === null) {
    m(30, "È un numero estero."); r.consigli.push("Se hai una chiamata persa da un numero estero che non conosci, non richiamare: può costare molto.");
    if (/^\+88[1-3]/.test(n)) m(45, "È un numero satellitare o internazionale speciale: chiamarlo costa moltissimo.");
    return chiudi(r);
  }
  if (/^(899|892|893|894|895|166|144)/.test(it) && it.length >= 6) { m(65, `Inizia con ${it.slice(0, 3)}: è un numero a pagamento, spesso molto caro.`); r.consigli.push("Non chiamarlo e non rispondere ai messaggi che ti chiedono di chiamarlo."); }
  else if (/^(800|803)/.test(it)) m(0, "È un numero verde, gratuito.");
  else if (/^3\d{8,9}$/.test(it)) m(0, "È un numero di cellulare italiano.");
  else if (/^0\d{5,10}$/.test(it)) m(0, "È un numero fisso italiano.");
  else if (/^4\d{3,8}$/.test(it)) m(30, "È un numero breve che può essere a pagamento (servizi via SMS).");
  else if (it.length <= 6) m(10, "È un numero breve: controlla di che servizio si tratta.");
  if (!r.consigli.length) r.consigli.push("Un numero normale non vuol dire che chi chiama sia chi dice di essere. Per la banca, chiama tu il numero sul retro della carta.");
  return chiudi(r);
}

/* ================= IBAN ================= */
const LUNGHEZZE = { IT: 27, SM: 27, DE: 22, FR: 27, ES: 24, GB: 22, NL: 18, BE: 16, AT: 20, CH: 21, PT: 25, IE: 22, LT: 20, LV: 21, EE: 20, MT: 31, CY: 28, GR: 27, PL: 28, RO: 24, HR: 21, SI: 19, SK: 24, CZ: 24, HU: 28, BG: 22, DK: 18, SE: 24, FI: 18, NO: 15, LU: 20 };
export function ibanValido(iban) { const s = iban.replace(/\s+/g, "").toUpperCase(); if (!/^[A-Z]{2}\d{2}[A-Z0-9]{10,30}$/.test(s)) return false; const r = (s.slice(4) + s.slice(0, 4)).replace(/[A-Z]/g, (c) => String(c.charCodeAt(0) - 55)); let x = 0; for (const c of r) x = (x * 10 + +c) % 97; return x === 1 && (!LUNGHEZZE[s.slice(0, 2)] || LUNGHEZZE[s.slice(0, 2)] === s.length); }
export function analizzaIban(testo) {
  const s = pulisci(testo).replace(/\s+/g, "").toUpperCase(), r = { tipo: "iban", input: s.slice(0, 40), motivi: [], consigli: [] }, m = (peso, t) => r.motivi.push({ peso, testo: t });
  if (!ibanValido(s)) { m(45, "Questo IBAN non è valido: i numeri di controllo non tornano."); r.consigli.push("Non fare bonifici a un IBAN sbagliato o inventato."); return chiudi(r); }
  const paese = s.slice(0, 2); r.paese = paese;
  if (paese === "IT" || paese === "SM") m(0, "È un IBAN italiano valido."); else m(20, `È un IBAN valido ma estero (${paese}).`);
  r.consigli.push("Un IBAN valido non dice di chi è il conto. Se ti hanno scritto che l’IBAN è cambiato, chiama tu la persona o la ditta al numero che conosci.");
  return chiudi(r);
}

/* ================= messaggi (SMS, WhatsApp, email) ================= */
const REGOLE = [
  ["urgenza", 15, /(urgente|urgentemente|immediatamente|subito|entro (le )?\d+ ?(ore|h|minuti)|entro oggi|entro domani|ultimo avviso|ultima possibilit|scade (oggi|domani)|in scadenza|tempo limitato|solo per oggi|non perdere tempo)/, "Mette fretta: è il trucco più usato per non farti pensare."],
  ["minaccia", 25, /(conto|carta|account|profilo|utenza|bancoposta|postepay|app|sim|linea)[^.!?\n]{0,40}(sospes|bloccat|limitat|disattivat|chius|congelat|scadut|disabilitat)/, "Dice che il tuo conto o la tua carta sono bloccati."],
  ["anomalia", 25, /(accesso|login|operazione|pagamento|bonifico|addebito|movimento|transazione)[^.!?\n]{0,30}(anomal|sospett|non autorizzat|insolit|non riconosciut|fraudolent)/, "Parla di un accesso o di un pagamento «sospetto» per spaventarti."],
  ["dati", 30, /(inserisci|inserire|conferma|confermare|verifica|verificare|aggiorna|aggiornare|comunica|comunicare|invia|inviare|fornisci|fornire|dammi|mandami|dettami|digita)[^.!?\n]{0,45}(dati|credenziali|password|pin|codice|otp|cvv|numero (della |di )?carta|iban|spid|documento)/, "Ti chiede dati personali, password o codici."],
  ["otp", 35, /(codice|otp|sms)[^.!?\n]{0,30}(che (ti )?(è |e' )?(arrivat|ricevut)|appena ricevut|ti arriver|riceverai)|((?<!non )(?<!mai )(dimmi|leggimi|dettami|girami|inoltrami|mandami|inviami|rimandami|passami|dammi)|mi (mandi|invii|giri|inoltri|dai|passi|leggi|detti|rimandi)|me (lo|la|li) (puoi|potresti|mandi|invii|giri|inoltri|dici|leggi|rimandi)|(puoi|potresti|riesci a) (mandar|inviar|girar|inoltrar|dir|dar|legger|rimandar)(mi|melo))[^.!?\n]{0,40}(codice|\d[- ]?cifre|sms)|(codice|cifre|sms)[^.!?\n]{0,40}(me (lo|la)|mi) (puoi|potresti|mandi|invii|giri|inoltri|dici|leggi|rimandi)/, "Ti chiede un codice arrivato a te: serve a entrare nel tuo conto o nel tuo WhatsApp."],
  ["per sbaglio", 45, /(codice|cifre|sms)[^\n]{0,60}(per (sbaglio|errore)|erroneamente)|(per (sbaglio|errore)|erroneamente)[^\n]{0,60}(codice|cifre|sms)/, "Dice che un codice è arrivato a te «per sbaglio»: è il trucco per rubarti WhatsApp."],
  ["seme", 60, /(seed ?phrase|frase (di recupero|segreta|seme)|(12|24|dodici|ventiquattro) parole (segrete|del wallet|di recupero)|chiave privata)/, "Ti chiede la frase segreta del portafoglio: chi ce l’ha prende tutto."],
  ["arma", 65, /(incidente|arrest|in stato di fermo|in caserma|maresciallo|avvocato)[^\n]{0,140}(cauzione|contanti|gioielli|\boro\b|consegnare i soldi|mandiamo (un|una) (collega|incaricat|persona))/, "Racconta un incidente o un arresto e chiede soldi o gioielli: è la truffa del finto carabiniere."],
  ["ricatto", 40, /(ti ho (registrat|ripres|filmat)|ho (accesso|hackerato|installato|infettato)|webcam|video (intim|compromettent)|siti? per adulti|tuoi contatti)[^\n]{0,200}(bitcoin|btc|pag|euro|dollari|diffond|pubblic|invier|manderò)/, "Ti ricatta con un video: quasi sempre è un bluff mandato a migliaia di persone."],
  ["voto", 40, /(vota|votare|votarla|votarlo|votami|un voto|il tuo voto)[^\n]{0,120}(ballerin|danza|concors|borsa di studio|nipot|figlia di|figlio di|mia amica|nostra)/, "Ti chiede un voto per un concorso: è il trucco per farti collegare il tuo WhatsApp al telefono di un altro."],
  ["curriculum", 12, /(ricevuto|visto|letto|trovato) il (tuo|suo|vostro) (curriculum|cv)\b/, "Dice di avere il tuo curriculum: è un gancio molto usato per finti lavori."],
  ["annulla", 30, /(se (tu |lei )?non (sei|è|e') stat[oa] (tu|lei)|se non (riconosc|hai (autorizzat|effettuat|richiest)|ha (autorizzat|effettuat|richiest))|per (annullar|bloccar|disconoscer|stornar))[^\n]{0,60}(chiam|contatt|clicc|tocca|link|numero|http)/, "Ti spinge a chiamare un numero o aprire un link per «bloccare» un pagamento."],
  ["abbonamento", 20, /(abbonament|iscrizione|spazio|archiviazione|memoria|membership|account)[^.!?\n]{0,50}(scadut|scade|sospes|pien[oa]|esaurit|terminat|non (è|e') stato rinnovat|sarà (cancellat|eliminat))/, "Dice che un abbonamento o lo spazio stanno per finire."],
  ["vendita", 35, /(ho (già )?(pagat|inviato il pagamento|effettuato il pagamento)|per ricever(e|lo) (il pagamento|i soldi|il denaro)|ricevi (il pagamento|i soldi|il denaro)|incassa(re)? (il pagamento|i soldi))[^\n]{0,100}(link|carta|iban|qui|conferm|corriere)/, "Dice che per ricevere i soldi devi aprire un link o dare la carta: per incassare non serve mai."],
  ["cup", 25, /(contattar|chiamar|richiamar|rivolgersi)[^\n]{0,80}(centro unico|\bcup\b|uffici|segreteria|comunicazioni? (urgent|important|che la riguard))/, "Dice di richiamare un ufficio per una comunicazione importante."],
  ["pacco", 25, /(pacco|spedizione|consegna|corriere|giacenza|tracking|dazi|sdoganament)[^\n]{0,80}(non (è |e' )?(riuscit|stat)|in attesa|sospes|bloccat|indirizzo (incomplet|errat|non valid)|pagar|paga |tassa|costo|spese di|ritirare|confermare)/, "Parla di un pacco da sbloccare o da pagare."],
  ["premio", 15, /(hai vinto|vincitor|sei stat[oa] (scelt|selezionat)|premio|rimborso|bonus|regalo|omaggio|cashback|credito di|gratis)/, "Promette premi, rimborsi o regali."],
  ["famiglia", 35, /((mamma|mam|papà|papa|pà|nonn[ao]|zi[ao])\b[^\n]{0,120}(numero|telefono|cellulare|bonifico|ricarica|soldi|pagament|urgen)|ho cambiato (numero|telefono|cellulare)|nuovo numero|questo (è|e'?) il mio (nuovo )?numero|(mi si (è|e'?) )?rotto il (telefono|cellulare)|(ho perso|mi (è|e'?) caduto) il (telefono|cellulare))/, "Sembra un familiare con un «numero nuovo»: è la truffa più diffusa su WhatsApp."],
  ["soldi", 15, /(bonifico|ricarica|ricaricare|paysafecard|gift ?card|carta regalo|buono amazon|western union|moneygram|prestito|mi servono (dei )?soldi|anticipare|anticipo)/, "Chiede soldi, ricariche o bonifici."],
  ["cripto", 25, /(criptovalut|bitcoin|btc|usdt|ethereum|binance|wallet cripto|token)/, "Parla di criptovalute: i soldi mandati così non tornano più."],
  ["investimento", 20, /(investiment|rendiment|guadagn[ao]? (facile|sicur|garantit|veloc)|trading|forex|raddoppi|profitt[oi] garantit|opportunità unica|rendita passiva)/, "Promette guadagni facili o sicuri."],
  ["lavoro", 28, /(lavor[aoi] (facile |semplice |comodamente )?(da casa|online|part.?time|da remoto|dal telefono)|(guadagn[aio]\w*|\d+) .{0,25}(al giorno|ogni giorno|a settimana)|mett(i|endo|ere) (dei |un )?(mi piace|like)|recensioni pagate|compiti online|task online|ti pagheremo per|(€|euro) (al|ogni) giorno)/, "Offre un lavoro facile e pagato troppo bene."],
  ["chat", 10, /(scriv(i|imi|ici|etemi)|contatta(mi|ci|temi)?|aggiungi(mi|ci)?|passiamo|continuiamo)[^.!?\n]{0,30}(whatsapp|telegram|signal)/, "Ti chiede di spostarti su un’altra chat."],
  ["app", 25, /(scarica|installa|aggiorna)[^.!?\n]{0,35}(app|applicazione|apk|programma|aggiornamento di sicurezza)/, "Ti chiede di installare un’app da un link."],
  ["garantito", 25, /(rendiment|guadagn|profitt|interess|entrat)\w*[^.!?\n]{0,24}(garantit|sicur[oi]|cert[oi]\b|senza rischi)/, "Promette un guadagno garantito: nessun guadagno lo è."],
  ["tecnico", 20, /((assistenza|supporto|tecnic[oi]|operatore)[^\n]{0,80}(microsoft|windows|apple|google|banca|computer|telefono|virus|infett)|(computer|telefono|dispositivo)[^.!?\n]{0,30}(infett|hackerat|compromess|virus))/, "Si presenta come un tecnico che ha trovato un problema."],
  ["remoto", 45, /(anydesk|teamviewer|quicksupport|rustdesk|supremo|ammyy|accesso remoto|controllo remoto|condividi(re)? lo schermo)/, "Ti chiede di installare un programma per controllare il telefono da lontano."],
  ["conto sicuro", 60, /(conto (di )?sicurezza|conto protett|conto sicuro|spostare i (tuoi )?(soldi|risparmi)|mettere al sicuro i (tuoi )?(soldi|risparmi)|trasferire i (tuoi )?fondi)/, "Ti chiede di spostare i soldi su un «conto sicuro»: nessuna banca lo fa."],
  ["ente", 10, /(\binps\b|agenzia (delle )?entrate|polizia|carabinieri|guardia di finanza|tribunale|ministero|equitalia|riscossione|poste italiane|bancoposta|ufficio postale|banca d'italia|tessera sanitaria|fascicolo sanitario|motorizzazione|\bspid\b|carta d'identit)/, "Dice di essere un ente pubblico o la tua banca."],
  ["documento", 25, /(tessera sanitaria|\bspid\b|patente|carta d'identit|fascicolo sanitario|identità digitale|firma digitale)[^.!?\n]{0,60}(scad|rinnov|sospes|aggiorn|bloccat|disattivat)/, "Dice che un tuo documento o lo SPID sta per scadere."],
  ["nuovo iban", 40, /(nuovo iban|iban (è |e' )?cambiat|cambio (di )?iban|coordinate (bancarie )?(sono )?(cambiat|aggiornat)|nuove coordinate)/, "Dice che l’IBAN è cambiato: è il modo per farti pagare un truffatore."],
  ["saluto", 8, /^(gentile|caro|cara|egregio) (cliente|utente|titolare|correntista)/, "Ti chiama «gentile cliente»: chi ti conosce usa il tuo nome."],
  ["multa", 20, /(multa|sanzione|verbale|contravvenzione|pagopa|cartella esattoriale|pignorament)[^\n]{0,60}(pagar|paga|scaden|entro|link|clicca)/, "Parla di una multa o una cartella da pagare con un link."],
];
const CONSIGLI = {
  otp: "Nessuna banca, ente o corriere ti chiede mai il codice arrivato per SMS: non darlo a nessuno.",
  famiglia: "Chiama il numero vecchio della persona, o falle una domanda che solo lei sa. Non mandare soldi prima.",
  pacco: "Controlla la spedizione solo sul sito o sull’app ufficiale del corriere, scrivendo tu l’indirizzo.",
  minaccia: "Apri tu l’app ufficiale della banca o chiama il numero sul retro della carta.",
  anomalia: "Apri tu l’app ufficiale della banca o chiama il numero sul retro della carta.",
  dati: "Non scrivere password, PIN o codici dopo aver aperto un link ricevuto.",
  remoto: "Non installare programmi di controllo remoto su richiesta di qualcuno che ti ha chiamato o scritto.",
  "conto sicuro": "Riattacca e chiama tu la banca: nessuna banca ti chiede di spostare i soldi.",
  investimento: "Controlla sul sito della Consob se la società è autorizzata, prima di versare qualsiasi cifra.",
  cripto: "Non mandare criptovalute a sconosciuti: non si possono riavere indietro.",
  lavoro: "Un lavoro vero non ti chiede di pagare per cominciare né di fare like a pagamento.",
  "nuovo iban": "Prima di pagare, chiama la persona o la ditta al numero che conosci già.",
  app: "Installa app solo da App Store o Google Play.",
  multa: "Controlla multe e cartelle solo sui siti ufficiali (pagoPA, app IO, Comune), mai dal link nel messaggio.",
  "per sbaglio": "Non mandare il codice nemmeno se lo chiede un amico: il suo profilo può essere già stato rubato. Chiamalo a voce.",
  seme: "Le parole di recupero non si scrivono in nessun sito, chat o modulo.",
  arma: "Riattacca e chiama il 112 da un altro telefono, o tuo parente al suo numero. Nessuna forza dell’ordine chiede soldi o gioielli.",
  ricatto: "Non pagare e non rispondere. Tieni il messaggio come prova e fai denuncia alla Polizia Postale.",
  voto: "Non aprire il link e non scrivere codici. Avvisa a voce chi te l’ha mandato: forse gli hanno rubato il profilo.",
  curriculum: "Se non hai mandato tu un curriculum a quell’azienda, non rispondere.",
  annulla: "Non chiamare quel numero. Apri tu l’app della banca, oppure chiama il numero sul retro della carta.",
  documento: "SPID, tessera sanitaria e documenti non si rinnovano da un link in un messaggio. Entra tu dal sito ufficiale.",
  abbonamento: "Controlla l’abbonamento dentro l’app o sul sito che usi di solito, non dal link.",
  vendita: "Per ricevere soldi basta il tuo IBAN o l’incasso dentro l’app degli annunci: mai la carta, mai un codice.",
  cup: "Cerca tu il numero dell’ufficio sul sito ufficiale. I prefissi 89 si pagano cari.",
};
/* le truffe più comuni in Italia: quando i segni combaciano si dice il nome, così la prossima volta si riconosce da soli */
const SCHEMI = [
  ["Il codice «per sbaglio»", (s, r) => s.has("per sbaglio") || (s.has("otp") && /whatsapp|telegram|instagram|facebook/.test(r.basso)), "Con quel codice qualcuno entra nel tuo profilo e scrive ai tuoi contatti fingendosi te."],
  ["Il finto figlio con il numero nuovo", (s) => s.has("famiglia"), "Chi scrive finge di essere un parente e dopo poco chiede un pagamento urgente."],
  ["Il finto carabiniere", (s) => s.has("arma"), "Chi chiama racconta un guaio di un parente e manda qualcuno a ritirare soldi o gioielli."],
  ["Il conto «sicuro»", (s) => s.has("conto sicuro"), "Ti fanno spostare i risparmi su un conto che è dei truffatori."],
  ["Il finto tecnico", (s) => s.has("remoto") || (s.has("tecnico") && s.has("annulla")), "Con quel programma vedono e comandano il tuo telefono, banca compresa."],
  ["Il voto per il concorso", (s) => s.has("voto"), "Il link serve a collegare il tuo WhatsApp a un altro telefono."],
  ["Il ricatto via email", (s) => s.has("ricatto"), "Il messaggio è uguale per migliaia di persone: il video quasi sempre non esiste."],
  ["Il portafoglio svuotato", (s) => s.has("seme"), "Chi ha le parole segrete sposta tutte le criptovalute in un attimo."],
  ["L’IBAN cambiato", (s) => s.has("nuovo iban"), "Qualcuno si mette in mezzo alle email e fa pagare la fattura sul suo conto."],
  ["Il finto lavoro", (s) => s.has("lavoro") || s.has("curriculum"), "Prima pagano pochi euro, poi chiedono di versare soldi per continuare."],
  ["Il finto investimento", (s) => s.has("investimento") || s.has("garantito") || (s.has("cripto") && s.has("soldi")), "I guadagni si vedono solo sullo schermo: i soldi non si possono ritirare."],
  ["Il finto compratore", (s) => s.has("vendita"), "Il link «per ricevere i soldi» serve a prendere quelli della tua carta."],
  ["Il finto corriere", (s) => s.has("pacco"), "Chiede pochi euro per avere i dati della carta."],
  ["Il finto rimborso", (s) => s.has("ente") && s.has("premio"), "Copia il nome di un ente per avere i dati della carta: i rimborsi veri arrivano da soli."],
  ["Il documento in scadenza", (s) => s.has("documento"), "Raccoglie foto del documento e dati per aprire conti e SPID a nome tuo."],
  ["La multa falsa", (s) => s.has("multa"), "Copia i siti dei pagamenti pubblici per prendere i dati della carta."],
  ["La finta banca", (s) => (s.has("minaccia") || s.has("anomalia") || s.has("annulla")) && !s.has("abbonamento"), "Ti spaventano, poi chiedono i codici per svuotare il conto."],
  ["L’ufficio che ti fa richiamare", (s, r) => s.has("cup") && r.trovati.numeri.some((n) => n.punteggio >= 60), "Il numero da richiamare costa molto e la telefonata viene fatta durare."],
  ["L’abbonamento scaduto", (s) => s.has("abbonamento"), "Copia la pagina di un servizio famoso per avere la carta."],
  ["Il finto premio", (s) => s.has("premio"), "Il premio non esiste: vogliono i tuoi dati o un piccolo pagamento."],
];
const EMAIL_RE = /[a-z0-9._%+'-]{1,64}@[a-z0-9-]{1,63}(?:\.[a-z0-9-]{1,63})*\.[a-z]{2,18}/gi;
const CRIPTO_RE = /\b(?:bc1[ac-hj-np-z02-9]{25,60}|0x[a-fA-F0-9]{40}|T[1-9A-HJ-NP-Za-km-z]{33})\b|(?<![A-Za-z0-9])[13][a-km-zA-HJ-NP-Z1-9]{25,34}(?![A-Za-z0-9])/;
/* caselle gratuite: chiunque ne apre una con il nome che vuole */
const CASELLE = ["gmail.com", "googlemail.com", "outlook.com", "outlook.it", "hotmail.com", "hotmail.it", "live.com", "live.it", "msn.com", "yahoo.com", "yahoo.it", "ymail.com", "libero.it", "virgilio.it", "tiscali.it", "alice.it", "tim.it", "email.it", "icloud.com", "me.com", "proton.me", "protonmail.com", "gmx.com", "mail.com", "aol.com", "zoho.com", "tutanota.com", "inwind.it", "iol.it", "fastwebnet.it"];

/* ================= mittente di un'email ================= */
export function analizzaMittente(testo) {
  const t = pulisci(testo).slice(0, 300), mail = ((t.match(EMAIL_RE) || [])[0] || "").toLowerCase(), r = { tipo: "mittente", input: t.slice(0, 200), motivi: [], consigli: [], indirizzo: mail }, m = (peso, x) => r.motivi.push({ peso, testo: x });
  const [locale, host] = mail.split("@"), { dominio } = registrato(host || ""), nome = t.slice(0, t.toLowerCase().indexOf(mail)).replace(/^(da|from|mittente)\s*:\s*/i, "").replace(/[<"'()]/g, " ").trim(); r.host = host || "";
  const uff = ufficialeDi(dominio), casella = CASELLE.includes(host), sembra = (x) => { const parti = x.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean), tutto = parti.join("").replace(INNOCUE, "·"); return (MARCHI.find(([, l]) => l.some((p0) => { const p = p0.replace("=", ""); return p0[0] === "=" || p.length <= 4 ? parti.includes(p) : tutto.includes(p); })) || [])[0] || ""; };
  const dice = sembra(nome) || (casella ? sembra(locale || "") : "");
  if (casella) { if (dice && dice !== uff) { m(62, `Si presenta come ${dice}, ma scrive da una casella gratuita (${host}) che apre chiunque.`); r.imita = dice; } else m(0, `È una casella personale su ${host}: può averla aperta chiunque.`); }
  else if (uff) { if (dice && dice !== uff) { m(45, `Si presenta come ${dice}, ma l’indirizzo è di ${uff}.`); r.imita = dice; } else { r.ufficiale = uff; m(0, `L’indirizzo è quello di ${uff}, ma il mittente di un’email si può falsificare.`); } }
  else {
    const l = analizzaLink("https://" + host); for (const x of l.motivi) if (x.peso > 0) m(x.peso, x.testo.replace(/^È su una piattaforma/, "L’indirizzo è su una piattaforma")); r.imita = l.imita;
    if (dice && !l.imita) { m(60, `Si presenta come ${dice}, ma l’indirizzo non è di ${dice}.`); r.imita = dice; } else if (l.imita) m(15, "Un’azienda vera scrive dal suo dominio, non da uno che gli somiglia.");
  }
  chiudi(r); if (r.livello === "pericolo") r.consigli.push("Non rispondere, non aprire link o allegati di questa email."); else if (r.ufficiale) r.consigli.push("Se l’email chiede soldi, dati o di aprire un link, entra tu dal sito o dall’app: l’indirizzo giusto da solo non basta.");
  else r.consigli.push("Guarda il dominio dopo la @: deve essere proprio quello dell’azienda. Se hai un dubbio, chiama al numero che conosci già.");
  if (r.imita) r.consigli.push(`Per ${r.imita} usa solo il sito o l’app ufficiale.`); return r;
}

/* ================= indirizzo di un portafoglio di criptovalute ================= */
export function analizzaCripto(testo) {
  const r = { tipo: "cripto", input: pulisci(testo).slice(0, 90), motivi: [{ peso: 40, testo: "È l’indirizzo di un portafoglio di criptovalute." }, { peso: 5, testo: "Un pagamento in criptovalute non si può annullare né farsi rimborsare." }], consigli: ["Manda criptovalute solo a chi conosci di persona, dopo averlo sentito a voce.", "Banche, enti pubblici, corrieri e aziende serie non chiedono mai di pagare così."] };
  return chiudi(r);
}
const LINK_RE = /\b((?:https?:\/\/|www\.)[^\s<>"'«»]+|[a-z0-9][a-z0-9-]{1,62}(?:\.[a-z0-9-]{1,62})*\.(?:it|com|net|org|info|xyz|top|click|link|live|online|site|shop|store|app|io|me|co|eu|ru|cn|icu|cfd|sbs|rest|monster|quest|cam|buzz|gq|tk|ml|ga|cf|su|zip|mov|lol|bond|cyou|ly|gl|gd|at|to|cc|us|de|fr|es|uk)(?:\/[^\s<>"'«»]*)?)/gi;
const NUM_RE = /(?:\+|00)\d[\d\s.-]{6,16}\d|\b(?:899|892|893|894|895|166|144)\s?\d[\d\s.-]{2,10}\d|\b3\d{2}[\s.-]?\d{3}[\s.-]?\d{3,4}\b|\b0\d{1,3}[\s.-]?\d{5,8}\b/g;
const IBAN_RE = /\b[A-Z]{2}\d{2}(?:\s?[A-Z0-9]{4}){2,7}(?:\s?[A-Z0-9]{1,4})?\b/g;

export function analizzaMessaggio(testo) {
  const t = pulisci(testo).slice(0, 5000), basso = t.toLowerCase(), r = { tipo: "messaggio", input: t.slice(0, 200), motivi: [], consigli: [], trovati: { link: [], numeri: [], iban: [] }, segni: [] };
  const m = (peso, x) => r.motivi.push({ peso, testo: x });
  const segni = new Set(); r.basso = basso;
  for (const [k, peso, re, frase] of REGOLE) if (re.test(basso)) { segni.add(k); m(peso, frase); }
  if (segni.has("ente") && !["minaccia", "anomalia", "dati", "otp", "multa", "premio", "pacco"].some((x) => segni.has(x))) r.motivi = r.motivi.filter((x) => !x.testo.startsWith("Dice di essere un ente"));
  if (segni.has("famiglia") && (segni.has("soldi") || /(mi serve|mi servono|puoi pagare|puoi fare|favore)/.test(basso))) m(20, "Chiede subito un favore o dei soldi.");
  if (segni.has("famiglia") && /(mamma|\bmam\b|papà|\bpapa\b|\bpà\b|nonn[ao]|\bzi[ao]\b)/.test(basso) && /(nuovo numero|cambiato numero|rotto|ho perso|caduto)/.test(basso)) m(20, "Dice di essere tuo figlio o un parente, ma scrive da un numero nuovo.");
  if (segni.has("cripto") && segni.has("soldi")) m(10, "Vuole i soldi in un modo che non si può annullare.");
  if (segni.has("investimento") && (segni.has("cripto") || segni.has("chat"))) m(15, "Guadagni promessi, criptovalute e chat privata: è lo schema delle truffe sugli investimenti.");
  if (segni.has("per sbaglio") && segni.has("otp")) m(10, "Un codice arrivato a te non riguarda mai un’altra persona.");
  if ((segni.has("lavoro") || segni.has("curriculum")) && (segni.has("chat") || /(whatsapp|telegram)/.test(basso))) m(20, "Lavoro facile e chat privata: è lo schema delle truffe dei «like».");
  if (segni.has("curriculum") && segni.has("chat")) m(18, "Un’azienda vera non sceglie le persone su WhatsApp senza un colloquio.");
  if (segni.has("ente") && segni.has("documento")) m(10, "Usa il nome di un servizio pubblico per farti mandare i documenti.");
  if (CRIPTO_RE.test(t)) { m(25, "Contiene l’indirizzo di un portafoglio di criptovalute: i pagamenti lì non si possono annullare."); segni.add("cripto"); }
  // un codice vero, mandato da un servizio: non è una truffa, ma non va dato a nessuno
  const codice = !segni.has("otp") && !segni.has("per sbaglio") && /(codice|code|otp|password temporanea)[^\n]{0,40}\b(\d{3}[- ]?\d{3}|\d{4,8})\b|\b(\d{3}[- ]?\d{3}|\d{4,8})\b[^\n]{0,40}(codice|code|otp)/.test(basso); if (codice) r.codice = true;
  const conLink = LINK_RE.test(t); LINK_RE.lastIndex = 0;
  if (/(clicca|clic|tocca|premi|apri)[^.!?\n]{0,15}(qui|sul link|il link|questo link|al link)/.test(basso)) m(10, "Ti spinge a cliccare un link.");
  if (conLink && ["premio", "pacco", "minaccia", "anomalia", "multa", "dati", "documento", "voto", "abbonamento", "vendita", "annulla"].some((x) => segni.has(x))) m(15, "Unisce una storia che spaventa o attira con un link da aprire.");
  if ((t.match(/!/g) || []).length >= 4 || (t.length > 30 && t.replace(/[^A-Z]/g, "").length > t.replace(/[^a-zA-Z]/g, "").length * 0.6)) m(5, "Usa tanti punti esclamativi o tutto maiuscolo.");
  const visti = new Set(), senzaIban = t.replace(IBAN_RE, " ");
  for (const x of t.match(LINK_RE) || []) { const pulito = x.replace(/[).,;:!?]+$/, ""); if (visti.has(pulito) || /@/.test(pulito.split("/")[0])) continue; visti.add(pulito); if (visti.size > 5) break; r.trovati.link.push(analizzaLink(pulito)); }
  for (const x of senzaIban.match(NUM_RE) || []) { if (r.trovati.numeri.length >= 4) break; r.trovati.numeri.push(analizzaNumero(x)); }
  for (const x of t.match(IBAN_RE) || []) { if (r.trovati.iban.length >= 3) break; if (/\d{6,}/.test(x.replace(/\s/g, "").slice(4)) || ibanValido(x)) r.trovati.iban.push(analizzaIban(x)); }
  const peggiore = (l) => l.reduce((a, b) => (b.punteggio > (a?.punteggio ?? -1) ? b : a), null);
  const pl = peggiore(r.trovati.link), pn = peggiore(r.trovati.numeri), pi = peggiore(r.trovati.iban);
  if (r.trovati.link.length) {
    const tuttiDama = r.trovati.link.every((l) => l.dama);
    if (!tuttiDama) m(r.motivi.length ? 12 : 6, "Contiene un link da aprire.");
    if (segni.has("ente") && ["premio", "dati", "documento", "multa"].some((x) => segni.has(x)) && r.trovati.link.some((l) => !l.ufficiale && !l.dama)) m(15, "Usa il nome di un ente pubblico, ma il link non è di quell’ente.");
    if (pl && pl.punteggio >= 25) m(Math.round(pl.punteggio * 0.7), `Il link «${pl.host || pl.input}» ha segnali di pericolo.`);
  }
  if (pn && pn.punteggio >= 25) m(Math.round(pn.punteggio * 0.6), `Il numero ${pn.numero} è ${pn.punteggio >= 60 ? "a pagamento" : "da controllare"}.`);
  if (pn && pn.punteggio >= 60 && /(chiam|contatt|telefon)/.test(basso)) m(15, "Vuole farti chiamare un numero che costa molto.");
  const da = t.match(/^(?:da|from|mittente)\s*:[^\n]{3,200}/im); if (da && EMAIL_RE.test(da[0])) { const x = analizzaMittente(da[0]); if (x.punteggio >= 25) m(Math.round(x.punteggio * 0.7), x.motivi[0].testo); } EMAIL_RE.lastIndex = 0;
  if (pi && pi.punteggio >= 20) m(Math.round(pi.punteggio * 0.5), "Contiene un IBAN da controllare.");
  r.segni = [...segni]; const nome = SCHEMI.find(([, se]) => se(segni, r)); delete r.basso;
  for (const k of r.segni) if (CONSIGLI[k] && !r.consigli.includes(CONSIGLI[k])) r.consigli.push(CONSIGLI[k]);
  chiudi(r); if (nome && r.livello !== "sicuro") r.schema = { nome: nome[0], spiega: nome[2] };
  if (r.codice) { r.motivi.push({ peso: 0, testo: "Contiene un codice personale." }); if (r.livello === "sicuro") { r.consigli.unshift("Questo codice serve solo a te: non darlo a nessuno, nemmeno a un amico o alla banca.", "Se non l’hai chiesto tu, qualcuno sta provando a entrare nel tuo profilo: cambia la password di quel servizio."); return r; } }
  if (r.livello === "pericolo") r.consigli.unshift("Non rispondere, non aprire i link e non chiamare i numeri del messaggio.");
  else if (r.livello === "attenzione") r.consigli.unshift("Fermati: controlla chi l’ha mandato usando un numero o un sito che conosci già.");
  else r.consigli.unshift("Non vediamo i segnali tipici delle truffe. Non è una garanzia: se ti chiede soldi o dati, controlla prima.");
  if (r.livello !== "sicuro") r.consigli.push("Puoi segnalarlo con «Segnala» qui in Dama Shield, e alla Polizia Postale su commissariatodips.it.");
  return r;
}

/* ================= che cosa ha incollato? ================= */
export function analizza(testo) {
  const t = pulisci(testo); if (!t) return { tipo: "vuoto", livello: "sicuro", punteggio: 0, motivi: [], consigli: ["Incolla un link, un messaggio o un numero."] };
  const una = !/\s/.test(t.replace(/^\s+|\s+$/g, "")), cifre = t.replace(/\D/g, "");
  if (/^[\d\s-]{13,24}$/.test(t) && contieneCarta(t)) return { tipo: "carta", livello: "attenzione", punteggio: 40, motivi: [{ peso: 40, testo: "Sembra il numero di una carta di pagamento." }], consigli: ["Non mandarlo a nessuno in chat, per email o al telefono: si scrive solo nella pagina di pagamento di un sito che conosci.", "Se l’hai già dato a uno sconosciuto, blocca subito la carta dall’app della banca."], input: "" };
  if (/^(?:tel\.?:?\s*)?(?:\+|00)?[\d\s().\/-]{3,24}$/i.test(t) && cifre.length >= 3 && cifre.length <= 15) return analizzaNumero(t.replace(/^tel\.?:?\s*/i, ""));
  if (una && new RegExp("^(?:" + CRIPTO_RE.source + ")$").test(t)) return analizzaCripto(t);
  EMAIL_RE.lastIndex = 0; if (t.length <= 260 && !/\n/.test(t) && EMAIL_RE.test(t)) { EMAIL_RE.lastIndex = 0; const resto = t.replace(EMAIL_RE, "").replace(/^(da|from|mittente)\s*:/i, "").replace(/[<>"'()\s]/g, ""); if (resto.length <= 60 && !/[.!?]\s|\b(clicca|scrivi|manda|chiama|ciao)\b/i.test(t)) return analizzaMittente(t); } EMAIL_RE.lastIndex = 0;
  if (/^[A-Za-z]{2}\d{2}[\sA-Za-z0-9]{10,40}$/.test(t) && t.replace(/\s/g, "").length >= 15 && t.replace(/\s/g, "").length <= 34 && /\d{8,}/.test(t.replace(/\s/g, ""))) return analizzaIban(t);
  if (una && (/^[a-z][a-z0-9+.-]*:/i.test(t) || /^www\./i.test(t) || /^[^\s@]+\.[a-z]{2,}(?:[/:?#]|$)/i.test(t))) return analizzaLink(t);
  return analizzaMessaggio(t);
}

/* ================= password ================= */
const COMUNI = ["123456", "123456789", "12345678", "password", "qwerty", "12345", "1234567", "111111", "123123", "000000", "abc123", "password1", "iloveyou", "1234567890", "qwerty123", "admin", "welcome", "monkey", "dragon", "letmein", "football", "baseball", "sunshine", "princess", "starwars", "ciao", "ciao123", "amore", "amore123", "juventus", "napoli", "milan", "inter", "roma", "lazio", "forzainter", "forzanapoli", "forzajuve", "francesco", "alessandro", "andrea", "giuseppe", "antonio", "giovanni", "mario", "luca", "marco", "matteo", "lorenzo", "martina", "giulia", "chiara", "sara", "federica", "valentina", "francesca", "tesoro", "cucciolo", "stella", "italia", "password123", "passw0rd", "qwertyuiop", "asdfghjkl", "zxcvbnm", "1q2w3e4r", "q1w2e3r4", "987654321", "654321", "666666", "777777", "888888", "121212", "112233", "pippo", "pluto", "topolino", "superman", "batman", "calcio", "dama", "dama123", "manuel", "manuel123"];
export function analizzaPassword(p) {
  const s = String(p ?? ""), basso = s.toLowerCase(), r = { tipo: "password", lunghezza: [...s].length, motivi: [], consigli: [] }, m = (peso, t) => r.motivi.push({ peso, testo: t });
  if (!s) return { ...r, forza: 0, giudizio: "Scrivi una password", livello: "attenzione" };
  const classi = [/[a-z]/, /[A-Z]/, /\d/, /[^A-Za-z0-9]/].filter((re) => re.test(s)).length;
  let bit = [...s].length * Math.log2([26, 26, 10, 33].reduce((t, n, i) => t + ([/[a-z]/, /[A-Z]/, /\d/, /[^A-Za-z0-9]/][i].test(s) ? n : 0), 0) || 1);
  if (COMUNI.includes(basso) || COMUNI.includes(basso.replace(/\d+$/, "")) || COMUNI.some((c) => c.length >= 6 && basso.includes(c))) { bit = Math.min(bit, 10); m(60, "È una delle password più usate: si indovina in un attimo."); }
  if (/^(\d)\1+$|^(.)\2{3,}/.test(s)) { bit = Math.min(bit, 8); m(40, "È lo stesso carattere ripetuto."); }
  if (/(0123|1234|2345|3456|4567|5678|6789|abcd|qwer|asdf|zxcv)/i.test(s)) { bit -= 12; m(20, "Contiene una sequenza facile (1234, qwer…)."); }
  if (/(19[3-9]\d|20[0-3]\d)/.test(s)) { bit -= 8; m(12, "Contiene un anno: spesso è una data di nascita."); }
  if (/^[a-z]+\d{1,4}$/i.test(s)) { bit -= 10; m(15, "È una parola con dei numeri in fondo: è lo schema più facile da indovinare."); }
  if ([...s].length < 8) m(40, "È troppo corta: servono almeno 12 caratteri.");
  else if ([...s].length < 12) m(15, "Meglio almeno 12 caratteri.");
  if (classi < 3 && [...s].length < 16) m(10, "Mescola lettere, numeri e simboli, oppure usa più parole.");
  bit = Math.max(0, bit); r.bit = Math.round(bit);
  r.forza = bit >= 80 ? 4 : bit >= 60 ? 3 : bit >= 40 ? 2 : bit >= 25 ? 1 : 0;
  r.giudizio = ["Debolissima", "Debole", "Così così", "Buona", "Fortissima"][r.forza];
  r.livello = r.forza >= 3 ? "sicuro" : r.forza === 2 ? "attenzione" : "pericolo";
  r.tempo = tempoDi(bit);
  if (r.forza < 3) r.consigli.push("Prova una frase di 4 parole a caso, come «Gatto-Bici-Mare-Limone-7».");
  r.consigli.push("Usa una password diversa per ogni sito e attiva la verifica in due passaggi.");
  return r;
}
function tempoDi(bit) { const s = 2 ** bit / 1e10; return s < 1 ? "meno di un secondo" : s < 60 ? `${Math.round(s)} secondi` : s < 3600 ? `${Math.round(s / 60)} minuti` : s < 86400 ? `${Math.round(s / 3600)} ore` : s < 31536000 ? `${Math.round(s / 86400)} giorni` : s < 31536000 * 100 ? `${Math.round(s / 31536000)} anni` : "più di cento anni"; }

const PAROLE = ["mare", "sole", "gatto", "cane", "luna", "bici", "pane", "vento", "fiore", "rosa", "treno", "nave", "monte", "lago", "fiume", "stella", "nuvola", "limone", "arancia", "mela", "pera", "uva", "tigre", "leone", "orso", "volpe", "lupo", "falco", "aquila", "delfino", "balena", "polpo", "granchio", "tonno", "sardina", "faro", "porto", "vela", "remo", "ancora", "isola", "sabbia", "conchiglia", "onda", "corallo", "perla", "piuma", "sasso", "legno", "ferro", "oro", "argento", "rame", "seta", "lana", "neve", "pioggia", "tuono", "lampo", "alba", "tramonto", "notte", "giorno", "estate", "inverno", "autunno", "primavera", "ponte", "torre", "piazza", "strada", "giardino", "bosco", "prato", "campo", "collina", "valle", "grotta", "castello", "chiave", "porta", "finestra", "tetto", "sedia", "tavolo", "libro", "penna", "carta", "matita", "zaino", "ombrello", "cappello", "scarpa", "guanto", "sciarpa", "chitarra", "tamburo", "violino", "flauto", "pizza", "pasta", "gelato", "biscotto", "torta", "caffè", "latte", "miele"];
/** frase di parole a caso: facile da ricordare, difficile da indovinare */
export function generaPassword(parole = 4) {
  const caso = (n) => { const a = new Uint32Array(1); crypto.getRandomValues(a); return a[0] % n; };
  const p = Array.from({ length: parole }, () => { const w = PAROLE[caso(PAROLE.length)]; return w[0].toUpperCase() + w.slice(1); });
  return p.join("-") + "-" + (10 + caso(90));
}

/* ================= numero di carta scritto per intero (per non salvarlo per sbaglio) ================= */
export function luhn(n) { let s = 0, d = false; for (let i = n.length - 1; i >= 0; i--) { let x = +n[i]; if (d) { x *= 2; if (x > 9) x -= 9; } s += x; d = !d; } return s % 10 === 0; }
export function contieneCarta(testo) { for (const x of String(testo ?? "").match(/(?:\d[ -]?){13,19}/g) || []) { const n = x.replace(/\D/g, ""); if (n.length >= 13 && n.length <= 19 && luhn(n) && !/^(\d)\1+$/.test(n)) return true; } return false; }
