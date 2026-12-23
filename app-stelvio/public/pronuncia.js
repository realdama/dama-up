/* Stelvio — orari, date, importi e sigle scritti come li direbbe una persona. Usato dal telefono e dal server. */
(() => {
"use strict";
const UN = ["zero", "uno", "due", "tre", "quattro", "cinque", "sei", "sette", "otto", "nove", "dieci", "undici", "dodici", "tredici", "quattordici", "quindici", "sedici", "diciassette", "diciotto", "diciannove"], DE = ["", "", "venti", "trenta", "quaranta", "cinquanta", "sessanta", "settanta", "ottanta", "novanta"];
function lettere(n) {
  n = Math.floor(n); if (n < 0) return "meno " + lettere(-n); if (n < 20) return UN[n];
  if (n < 100) { const d = Math.floor(n / 10), u = n % 10; return (u === 1 || u === 8 ? DE[d].slice(0, -1) : DE[d]) + (u === 3 ? "tré" : u ? UN[u] : "") }
  if (n < 1000) { const c = Math.floor(n / 100), r = n % 100; return (c > 1 ? UN[c] : "") + "cento" + (r ? lettere(r) : "") }
  if (n < 1e6) { const m = Math.floor(n / 1000), r = n % 1000; return (m === 1 ? "mille" : lettere(m) + "mila") + (r ? (r < 100 ? "" : " ") + lettere(r) : "") }
  if (n < 1e9) { const m = Math.floor(n / 1e6), r = n % 1e6; return (m === 1 ? "un milione" : lettere(m) + " milioni") + (r ? " e " + lettere(r) : "") }
  return String(n);
}
const ME = ["gennaio", "febbraio", "marzo", "aprile", "maggio", "giugno", "luglio", "agosto", "settembre", "ottobre", "novembre", "dicembre"];
const ora = (h, m) => { h = +h; m = +m; const H = h === 0 ? "mezzanotte" : lettere(h); return H + (m === 0 ? "" : m === 30 ? " e mezza" : m === 15 ? " e un quarto" : m === 45 ? " e quarantacinque" : " e " + lettere(m)) };
function pronuncia(t) {
  return String(t || "")
    .replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{FE0F}\u{200D}\u{20E3}]/gu, " ")
    .replace(/https?:\/\/\S+/g, "il link").replace(/[«»"“”*_#•`]/g, " ").replace(/[’‘]/g, "'").replace(/…/g, ".").replace(/\s[–—-]\s/g, ", ").replace(/\s·\s/g, ", ").replace(/·/g, ",")
    .replace(/\b(\d{1,2})\/(\d{1,2})\/(\d{4})\b/g, (m, g, n, a) => +n >= 1 && +n <= 12 ? `${+g === 1 ? "primo" : lettere(+g)} ${ME[n - 1]} ${lettere(+a)}` : m)
    .replace(/\b(\d{4})-(\d{2})-(\d{2})\b/g, (m, a, n, g) => +n >= 1 && +n <= 12 ? `${+g === 1 ? "primo" : lettere(+g)} ${ME[n - 1]} ${lettere(+a)}` : m)
    .replace(/(^|[:;,.]\s+)((?:[01]?\d|2[0-3]):[0-5]\d)\s+(?=[A-ZÀ-Ú])/g, "$1alle $2, ")
    .replace(/\b([01]?\d|2[0-3])[:.]([0-5]\d)\b(?!\s*(?:€|euro|%|kg|km|g\b|ml))/g, (m, h, mi) => ora(h, mi))
    .replace(/(?:€\s*)(\d[\d.]*)(?:,(\d{1,2}))?|\b(\d[\d.]*)(?:,(\d{1,2}))?\s*(?:€|euro\b)/gi, (m, a, b, c, d) => { const i = +String(a || c).replace(/\./g, ""), k = +((b || d || "") + ((b || d || "").length === 1 ? "0" : "")) || 0; return (i === 1 ? "un euro" : lettere(i) + " euro") + (k ? " e " + lettere(k) : "") })
    .replace(/\b1°/g, "primo").replace(/(\d)\s*%/g, "$1 per cento").replace(/\b(\d+)\s*°\s*C?\b/g, "$1 gradi")
    .replace(/\b(\d+),(\d+)\b/g, (m, a, b) => lettere(+a) + " virgola " + (b.length < 3 && b[0] !== "0" ? lettere(+b) : [...b].map(x => UN[+x]).join(" ")))
    .replace(/\b\d{1,3}(?:\.\d{3})+\b/g, m => lettere(+m.replace(/\./g, ""))).replace(/\b\d{1,9}\b/g, m => m.length > 1 && m[0] === "0" ? [...m].map(x => UN[+x]).join(" ") : lettere(+m))
    .replace(/\bIA\b|\bAI\b/g, "i a").replace(/\bPIN\b/g, "pin").replace(/\bSMS\b/g, "esse emme esse").replace(/\bOK\b/gi, "okei").replace(/@/g, " chiocciola ").replace(/\s&\s/g, " e ").replace(/\+/g, " più ")
    .replace(/\b(\d+|[a-zùé]+)\.(?=(?:zero|uno|due|tre|quattro|cinque|sei|sette|otto|nove|dieci)\b)/g, "$1 punto ")
    .replace(/\balle uno\b/g, "all'una").replace(/\bdalle uno\b/g, "dall'una").replace(/\b([Ss]ono) le uno\b/g, "è l'una").replace(/\b(entro|verso|per) le uno\b/g, "$1 l'una").replace(/\b[Ss]ono le mezzanotte\b/g, "È mezzanotte").replace(/\b([Aa])lle mezzanotte\b/g, "$1 mezzanotte")
    .replace(/\s*\n+\s*/g, ". ").replace(/\s+([,.;:!?])/g, "$1").replace(/([.!?;:,])(?:\s*[.,;:])+/g, "$1").replace(/\s+/g, " ").trim().replace(/([^.!?])$/, "$1.");
}
globalThis.Pronuncia = pronuncia;
})();
