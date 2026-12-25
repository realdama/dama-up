/* Dama Shield · CONTROLLO DEI FILE, tutto sul telefono: il file non viene caricato da nessuna parte.
   Guarda i trucchi più usati nei file che arrivano per email, WhatsApp o Telegram:
   - programmi e installatori (Windows, Android, Mac, script), anche con il nome cambiato;
   - doppie estensioni («fattura.pdf.exe») e lettere che girano il nome al contrario;
   - il contenuto che non corrisponde all'estensione (un «PDF» che in realtà è un programma);
   - documenti Office con macro o con collegamenti esterni nascosti, PDF con codice o file allegati,
     pagine HTML e immagini SVG con moduli di accesso o codice, archivi con programmi dentro o con password;
   - i link scritti dentro il file, controllati con lo stesso motore dei messaggi.
   Non è un antivirus completo: non conosce le «firme» dei virus. Calcola però l'impronta SHA-256,
   che si può cercare su VirusTotal senza caricare il file. */
import { analizzaLink } from "./motore.js";

export const MAX_LETTURA = 8 * 1024 * 1024; // del file si leggono al massimo 8 MB dall'inizio (e la fine, per gli archivi)

const PROGRAMMI = new Set(["apk", "xapk", "apks", "aab", "exe", "msi", "msix", "msixbundle", "appx", "appxbundle", "scr", "pif", "bat", "cmd", "com", "vbs", "vbe", "js", "jse", "wsf", "wsh", "ws", "ps1", "psm1", "jar", "class", "dmg", "pkg", "mpkg", "app", "command", "sh", "iso", "img", "vhd", "vhdx", "lnk", "url", "hta", "reg", "cpl", "inf", "scf", "chm", "ipa", "gadget", "msc", "xll", "application", "elf", "bin", "run", "deb", "rpm"]);
const MACRO = new Set(["docm", "dotm", "xlsm", "xltm", "xlam", "xlsb", "pptm", "potm", "ppam", "ppsm", "sldm"]);
const ARCHIVI = new Set(["zip", "rar", "7z", "tar", "gz", "tgz", "bz2", "xz", "cab", "arj", "lzh", "ace", "z"]);
const OFFICE_ZIP = new Set(["docx", "dotx", "xlsx", "xltx", "pptx", "potx", "ppsx", "docm", "dotm", "xlsm", "xltm", "xlam", "pptm", "potm", "ppam", "ppsm", "odt", "ods", "odp", "vsdx"]);
const IMMAGINI = new Set(["jpg", "jpeg", "png", "gif", "webp", "heic", "heif", "bmp", "tif", "tiff", "avif"]);
const DOC_INNOCUI = new Set(["pdf", "doc", "docx", "xls", "xlsx", "ppt", "pptx", "txt", "csv", "odt", "ods", "rtf", "jpg", "jpeg", "png", "gif", "webp", "heic", "mp3", "mp4", "mov", "m4a", "wav", "zip"]);
const NOMI_TIPO = { exe: "un programma per Windows", elf: "un programma per Linux o Android", macho: "un programma per Mac o iPhone", dex: "codice di un’app Android", apk: "un’app Android (APK)", ipa: "un’app per iPhone fuori dall’App Store", jar: "un programma Java", script: "uno script (comandi da eseguire)", lnk: "un collegamento di Windows che avvia comandi", msi: "un installatore di Windows", cab: "un archivio di installazione di Windows", iso: "un’immagine disco", vhd: "un disco virtuale", dmg: "un’immagine disco per Mac", pdf: "un PDF", zip: "un archivio ZIP", office: "un documento Office", ole: "un documento Office del vecchio formato", rar: "un archivio RAR", "7z": "un archivio 7-Zip", gzip: "un archivio compresso", html: "una pagina web", svg: "un’immagine SVG", rtf: "un documento RTF", jpeg: "una foto JPEG", png: "un’immagine PNG", gif: "un’immagine GIF", webp: "un’immagine WebP", heic: "una foto HEIC", mp4: "un video o un audio", testo: "un testo", sconosciuto: "un file di tipo non riconosciuto" };

const latin1 = (b) => { let s = ""; for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000)); return s; };
const inizia = (b, ...x) => x.every((v, i) => b[i] === v);
const u16 = (b, i) => b[i] | (b[i + 1] << 8), u32 = (b, i) => (b[i] | (b[i + 1] << 8) | (b[i + 2] << 16) | (b[i + 3] << 24)) >>> 0;
/** l'estensione vera (l'ultima) e quella che fa finta (la penultima, se c'è) */
export function estensioni(nome) {
  const pulito = String(nome || "").normalize("NFC").replace(/[\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g, "").trim().toLowerCase();
  const p = pulito.split("."); const ext = p.length > 1 ? p[p.length - 1].replace(/\s+/g, "") : ""; const finta = p.length > 2 ? p[p.length - 2].trim() : "";
  return { ext, finta, spazi: /\s{4,}\.[a-z0-9]{2,6}$/i.test(String(nome || "")) };
}

/** che cos'è davvero il file, dai primi byte (non dal nome) */
export function tipoVero(b) {
  if (b.length < 4) return "sconosciuto";
  if (inizia(b, 0x4d, 0x5a)) return "exe";
  if (inizia(b, 0x7f, 0x45, 0x4c, 0x46)) return "elf";
  if (inizia(b, 0xcf, 0xfa, 0xed, 0xfe) || inizia(b, 0xce, 0xfa, 0xed, 0xfe) || inizia(b, 0xfe, 0xed, 0xfa, 0xcf) || inizia(b, 0xfe, 0xed, 0xfa, 0xce) || (inizia(b, 0xca, 0xfe, 0xba, 0xbe) && b[7] < 30)) return "macho";
  if (inizia(b, 0x64, 0x65, 0x78, 0x0a)) return "dex";
  if (inizia(b, 0x25, 0x50, 0x44, 0x46, 0x2d)) return "pdf";
  if (inizia(b, 0x50, 0x4b, 0x03, 0x04) || inizia(b, 0x50, 0x4b, 0x05, 0x06)) return "zip";
  if (inizia(b, 0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1)) return "ole";
  if (inizia(b, 0x52, 0x61, 0x72, 0x21, 0x1a, 0x07)) return "rar";
  if (inizia(b, 0x37, 0x7a, 0xbc, 0xaf, 0x27, 0x1c)) return "7z";
  if (inizia(b, 0x1f, 0x8b)) return "gzip";
  if (inizia(b, 0x4d, 0x53, 0x43, 0x46)) return "cab";
  if (inizia(b, 0x4c, 0x00, 0x00, 0x00, 0x01, 0x14, 0x02, 0x00)) return "lnk";
  if (inizia(b, 0xff, 0xd8, 0xff)) return "jpeg";
  if (inizia(b, 0x89, 0x50, 0x4e, 0x47)) return "png";
  if (inizia(b, 0x47, 0x49, 0x46, 0x38)) return "gif";
  if (inizia(b, 0x52, 0x49, 0x46, 0x46) && latin1(b.subarray(8, 12)) === "WEBP") return "webp";
  if (latin1(b.subarray(4, 8)) === "ftyp") { const marca = latin1(b.subarray(8, 12)); return /heic|heix|mif1|msf1|heim|heis|avif/.test(marca) ? "heic" : "mp4"; }
  if (latin1(b.subarray(0, 8)) === "conectix") return "vhd";
  for (const o of [0x8001, 0x8801, 0x9001]) if (b.length > o + 5 && latin1(b.subarray(o, o + 5)) === "CD001") return "iso";
  const t = latin1(b.subarray(0, 1024)).replace(/^\ufeff|^\xef\xbb\xbf/, "").trimStart().toLowerCase();
  if (t.startsWith("{\\rtf")) return "rtf";
  if (t.startsWith("#!") || /^@echo off|^(?:set|rem) /.test(t)) return "script";
  if (/^<\?xml[^>]*>\s*(?:<!--[\s\S]*?-->\s*)*<svg|^<svg/.test(t)) return "svg";
  if (/^<!doctype html|^<html|^<head|^<body|^<script|^<meta|^<form|^<iframe/.test(t) || /<html[\s>]/.test(t)) return "html";
  let testo = 0; const n = Math.min(b.length, 2048); for (let i = 0; i < n; i++) { const c = b[i]; if (c === 9 || c === 10 || c === 13 || (c >= 32 && c !== 127)) testo++; }
  return testo / n > 0.95 ? "testo" : "sconosciuto";
}

/** i nomi dei file dentro uno ZIP (dalla «directory centrale» in fondo al file), con le password */
export function leggiZip(coda, codaDa, leggi) {
  // cerca la fine della directory centrale (PK\5\6) negli ultimi byte
  let e = -1; for (let i = coda.length - 22; i >= Math.max(0, coda.length - 65557); i--) if (coda[i] === 0x50 && coda[i + 1] === 0x4b && coda[i + 2] === 0x05 && coda[i + 3] === 0x06) { e = i; break; }
  if (e < 0) return null;
  const quanti = u16(coda, e + 10), dim = u32(coda, e + 12), da = u32(coda, e + 16);
  return { quanti, dim, da, leggiVoci: async () => {
    const cd = da >= codaDa && da + dim <= codaDa + coda.length ? coda.subarray(da - codaDa, da - codaDa + dim) : await leggi(da, da + Math.min(dim, 4 * 1024 * 1024));
    const voci = []; let i = 0;
    while (i + 46 <= cd.length && voci.length < 5000 && u32(cd, i) === 0x02014b50) {
      const flag = u16(cd, i + 8), metodo = u16(cd, i + 10), compresso = u32(cd, i + 20), lungo = u32(cd, i + 24), ln = u16(cd, i + 28), lx = u16(cd, i + 30), lc = u16(cd, i + 32), locale = u32(cd, i + 42);
      const nome = new TextDecoder(flag & 0x800 ? "utf-8" : "latin1").decode(cd.subarray(i + 46, i + 46 + ln));
      voci.push({ nome, password: !!(flag & 1), metodo, compresso, lungo, locale }); i += 46 + ln + lx + lc;
    }
    return voci;
  } };
}
/** apre una voce piccola dello ZIP (per leggere i collegamenti dei documenti Office) */
async function leggiVoce(v, leggi, gonfia) {
  if (v.password || v.compresso > 256 * 1024 || v.lungo > 512 * 1024) return "";
  const h = await leggi(v.locale, v.locale + 30); if (u32(h, 0) !== 0x04034b50) return "";
  const inizio = v.locale + 30 + u16(h, 26) + u16(h, 28), dati = await leggi(inizio, inizio + v.compresso);
  if (v.metodo === 0) return new TextDecoder().decode(dati);
  if (v.metodo === 8 && gonfia) { try { return new TextDecoder().decode(await gonfia(dati)); } catch { return ""; } }
  return "";
}
/** come gonfiare il «deflate» nel browser (DecompressionStream); nelle prove si passa zlib */
export const gonfiaBrowser = typeof DecompressionStream === "function" ? async (b) => { const s = new Blob([b]).stream().pipeThrough(new DecompressionStream("deflate-raw")); return new Uint8Array(await new Response(s).arrayBuffer()); } : null;

const LINK_RE = /\bhttps?:\/\/[^\s"'<>()\\\]{}]{4,300}/gi;
function linkDentro(testo, max = 40) { const v = new Set(); for (const m of testo.matchAll(LINK_RE)) { v.add(m[0].replace(/[.,;:!?)]+$/, "")); if (v.size >= max) break; } return [...v]; }
/** l'impronta SHA-256 di tutto il file (a pezzi, per non riempire la memoria non serve: crypto.subtle vuole tutto) */
export async function impronta(buf) { const h = await crypto.subtle.digest("SHA-256", buf); return [...new Uint8Array(h)].map((x) => x.toString(16).padStart(2, "0")).join(""); }

/**
 * Controlla un file. f = { nome, dimensione, testa: Uint8Array (i primi byte), coda: Uint8Array (gli ultimi), codaDa, leggi(da, a) → Promise<Uint8Array> }
 * Restituisce { livello, punteggio, motivi: [{peso, testo}], consigli, tipo, link: [...], dentro: [...] } come il motore dei messaggi.
 */
export async function analizzaFile(f, gonfia = gonfiaBrowser) {
  const { ext, finta, spazi } = estensioni(f.nome), r = { tipo: "file", nome: String(f.nome || "").slice(0, 200), dimensione: f.dimensione || 0, ext, vero: tipoVero(f.testa), motivi: [], consigli: [], link: [], dentro: [] };
  const m = (peso, testo) => r.motivi.push({ peso, testo });
  const vero = r.vero;
  r.descrizione = NOMI_TIPO[vero] || NOMI_TIPO.sconosciuto;

  // il nome
  if (/[\u202a-\u202e\u2066-\u2069]/.test(f.nome || "")) m(80, "Nel nome c’è un carattere invisibile che fa leggere l’estensione al contrario: è un trucco per nascondere un programma.");
  if (finta && DOC_INNOCUI.has(finta) && (PROGRAMMI.has(ext) || MACRO.has(ext))) m(85, `Il nome finisce con «.${finta}.${ext}»: sembra un ${finta.toUpperCase()}, ma è un file .${ext}. È il trucco della doppia estensione.`);
  else if (spazi) m(50, "Prima dell’estensione ci sono tanti spazi: servono a nasconderla.");

  // programmi, dal nome o dal contenuto
  const programma = ["exe", "elf", "macho", "dex", "script", "lnk", "msi", "cab"].includes(vero) || PROGRAMMI.has(ext);
  if (programma) m(70, `È ${vero !== "sconosciuto" && vero !== "testo" && NOMI_TIPO[vero] ? NOMI_TIPO[vero] : `un file .${ext}, cioè un programma o qualcosa che avvia comandi`}. Aperto, può installare un virus o rubare dati.`);
  if (["iso", "vhd"].includes(vero) || ["iso", "img", "vhd", "vhdx"].includes(ext)) m(25, "Le immagini disco si usano spesso per far passare programmi pericolosi senza controlli.");
  if (["apk", "xapk", "apks"].includes(ext)) r.consigli.push("Le app si installano solo da Google Play o dall’App Store, mai da un file arrivato in un messaggio.");

  // il contenuto non è quello che dice il nome
  const atteso = { pdf: ["pdf"], jpg: ["jpeg"], jpeg: ["jpeg"], png: ["png"], gif: ["gif"], webp: ["webp"], heic: ["heic"], docx: ["zip"], xlsx: ["zip"], pptx: ["zip"], doc: ["ole", "rtf"], xls: ["ole"], ppt: ["ole"], zip: ["zip"], rar: ["rar"], "7z": ["7z"], mp4: ["mp4"], mov: ["mp4"], txt: ["testo"], csv: ["testo"], html: ["html"], htm: ["html"], svg: ["svg"] }[ext];
  if (atteso && vero !== "sconosciuto" && !atteso.includes(vero)) {
    const grave = ["exe", "elf", "macho", "dex", "script", "lnk", "msi", "html", "svg"].includes(vero);
    m(grave ? 75 : 30, `Si chiama «.${ext}» ma dentro è ${NOMI_TIPO[vero]}: il nome non dice la verità.`);
  }

  const testo = vero === "pdf" || vero === "html" || vero === "svg" || vero === "testo" || vero === "rtf" || vero === "script" ? latin1(f.testa) : "";
  // PDF
  if (vero === "pdf") {
    const t = testo + (f.coda && f.codaDa > f.testa.length ? latin1(f.coda) : "");
    const c = (re) => (t.match(re) || []).length;
    if (c(/\/JavaScript\b|\/JS\s*[(<\/\[]/g)) m(45, "Il PDF contiene codice (JavaScript) che parte quando lo apri: nei PDF normali non serve.");
    if (c(/\/Launch\b/g)) m(60, "Il PDF prova ad avviare un programma sul telefono o sul computer.");
    if (c(/\/EmbeddedFile\b/g)) m(30, "Dentro al PDF c’è un altro file nascosto.");
    if (c(/\/OpenAction\b|\/AA\s*<</g) && c(/\/JavaScript\b|\/Launch\b|\/URI\b/g)) m(15, "Il PDF fa qualcosa da solo appena lo apri.");
    if (c(/\/RichMedia\b|\/XFA\b/g)) m(15, "Il PDF usa moduli o contenuti speciali che a volte servono a nascondere codice.");
    if (c(/\/ObjStm\b/g) && !c(/\/JavaScript\b/g)) r.nota = "Parte del PDF è compressa: guardiamo quello che si vede senza aprirlo del tutto.";
    r.link = [...new Set([...t.matchAll(/\/URI\s*\(([^)]{4,300})\)/g)].map((x) => x[1].replace(/\\\)/g, ")")))].slice(0, 40);
  }
  // pagine web e SVG
  if (vero === "html" || vero === "svg" || ["html", "htm", "shtml", "xhtml", "mht", "mhtml", "svg"].includes(ext)) {
    const t = (testo || latin1(f.testa)).toLowerCase();
    if (/<input[^>]+type\s*=\s*["']?password/.test(t)) m(70, "È una pagina con un modulo per scrivere la password: quelle che arrivano allegate sono quasi sempre pagine di accesso false.");
    else if (/<form[\s>]/.test(t)) m(30, "La pagina ha un modulo per mandare dati.");
    if (/<form[^>]+action\s*=\s*["']?https?:\/\//.test(t)) m(25, "Il modulo manda quello che scrivi a un altro sito.");
    if (/<script[\s>]|on(?:load|error|click|mouseover)\s*=/.test(t)) m(vero === "svg" ? 60 : 20, vero === "svg" ? "L’immagine SVG contiene codice: un’immagine vera non ne ha bisogno." : "La pagina contiene codice.");
    if (/atob\(|unescape\(|eval\(|fromcharcode|document\.write\(|\\x[0-9a-f]{2}\\x[0-9a-f]{2}/.test(t)) m(30, "Il codice è scritto in modo nascosto (offuscato), come fanno le pagine truffa.");
    if (/http-equiv\s*=\s*["']?refresh|window\.location|location\.(?:href|replace)\s*[=(]/.test(t)) m(20, "Appena la apri ti porta su un altro sito.");
    if (/<foreignobject|javascript:/.test(t)) m(25, "Contiene trucchi per far partire codice o pagine nascoste.");
    if (/<iframe/.test(t)) m(10, "Dentro c’è un altro sito incorporato.");
  }
  // RTF con oggetti dentro
  if (vero === "rtf" && /\\objdata|\\object\b|\\objupdate/.test(testo)) m(45, "Il documento RTF contiene oggetti incorporati: è un modo noto per far partire virus.");
  // documenti Office vecchi (OLE)
  if (vero === "ole") {
    const t = latin1(f.testa), u16le = (s) => [...s].map((c) => c + "\0").join("");
    if (t.includes(u16le("_VBA_PROJECT")) || t.includes(u16le("VBA")) && t.includes(u16le("PROJECT")) || t.includes(u16le("Macros"))) m(55, "Il documento contiene macro: se le abiliti possono installare un virus.");
    if (/\x01Ole10Native|O\0b\0j\0e\0c\0t\0P\0o\0o\0l/.test(t)) m(20, "Nel documento ci sono oggetti incorporati (file o programmi dentro il documento).");
    if (ext === "msi") m(10, "È un pacchetto di installazione.");
  }
  if (MACRO.has(ext)) m(45, `È un documento Office con le macro (.${ext}): non abilitarle se non sai esattamente cosa fanno.`);

  // archivi e documenti Office nuovi (ZIP)
  if (vero === "zip" && f.coda) {
    const z = leggiZip(f.coda, f.codaDa, f.leggi);
    if (z) {
      const voci = await z.leggiVoci(); r.dentro = voci.slice(0, 200).map((v) => v.nome);
      const nomi = voci.map((v) => v.nome), ha = (re) => nomi.some((n) => re.test(n));
      if (ha(/^AndroidManifest\.xml$/) && ha(/(^|\/)classes\d*\.dex$/)) { m(75, "Dentro è un’app Android (APK), anche se il nome dice altro."); r.descrizione = NOMI_TIPO.apk; }
      else if (ha(/^Payload\/[^/]+\.app\//)) { m(70, "Dentro è un’app per iPhone (IPA) fuori dall’App Store."); r.descrizione = NOMI_TIPO.ipa; }
      else if (ha(/^META-INF\/MANIFEST\.MF$/) && ha(/\.class$/)) { m(65, "Dentro è un programma Java."); r.descrizione = NOMI_TIPO.jar; }
      const office = ha(/^\[Content_Types\]\.xml$/) || ha(/^(word|xl|ppt)\//) || ha(/^mimetype$/);
      if (office) r.descrizione = NOMI_TIPO.office;
      if (ha(/(^|\/)vbaProject\.bin$/i)) m(MACRO.has(ext) ? 15 : 55, `Il documento contiene macro${OFFICE_ZIP.has(ext) && !MACRO.has(ext) ? ", ma il nome dice che non dovrebbe averne" : ""}: non abilitarle.`);
      if (ha(/(^|\/)activeX\//i) || ha(/(^|\/)embeddings\/.*\.(bin|exe|ole)$/i)) m(25, "Nel documento ci sono controlli o oggetti incorporati che possono avviare programmi.");
      // collegamenti esterni nascosti nei documenti Office (modelli scaricati da internet, trucco «Follina»)
      if (office) for (const v of voci.filter((v) => /\.rels$/.test(v.nome)).slice(0, 30)) {
        const x = await leggiVoce(v, f.leggi, gonfia);
        if (/TargetMode\s*=\s*"External"/i.test(x)) {
          if (/attachedTemplate|oleObject|frame|subDocument/i.test(x) && /Target\s*=\s*"(?:https?|mhtml|ms-msdt|file|\\\\)/i.test(x)) { m(60, "Il documento scarica da internet un modello o un oggetto quando lo apri: è un trucco usato per i virus."); break; }
          if (/Target\s*=\s*"(?:mhtml|ms-msdt|search-ms|ms-officecmd):/i.test(x)) { m(70, "Il documento contiene un collegamento che avvia comandi di Windows."); break; }
        }
      }
      // dentro un archivio
      const prog = voci.filter((v) => { const e2 = estensioni(v.nome.split("/").pop()); return PROGRAMMI.has(e2.ext) && !/\.(?:app|bin|url)$/i.test(v.nome); });
      const doppie = voci.filter((v) => { const e2 = estensioni(v.nome.split("/").pop()); return e2.finta && DOC_INNOCUI.has(e2.finta) && PROGRAMMI.has(e2.ext); });
      if (!office && !r.descrizione.includes("app") && prog.length) m(doppie.length ? 80 : 55, `Nell’archivio ci sono programmi: ${prog.slice(0, 3).map((v) => "«" + v.nome.split("/").pop().slice(0, 50) + "»").join(", ")}${prog.length > 3 ? ` e altri ${prog.length - 3}` : ""}.`);
      else if (doppie.length) m(80, "Nell’archivio c’è un file con la doppia estensione, per sembrare un documento.");
      const conPassword = voci.some((v) => v.password);
      if (conPassword) m(prog.length ? 25 : 30, "L’archivio è chiuso con una password: è un modo per non farlo controllare. Se te l’hanno mandata nello stesso messaggio, è un brutto segno.");
      if (voci.some((v) => /\.(zip|rar|7z|iso|img)$/i.test(v.nome))) m(10, "Dentro c’è un altro archivio o un’immagine disco.");
      if (voci.some((v) => v.lungo > 0 && v.compresso > 0 && v.lungo / v.compresso > 1000 && v.lungo > 500 * 1024 * 1024)) m(40, "Un file dentro l’archivio diventa enorme quando lo apri: può bloccare il telefono (bomba zip).");
      if (ha(/\.(html?|svg)$/i) && !office) m(15, "Nell’archivio ci sono pagine web: a volte sono pagine di accesso false.");
    }
  }
  if (["rar", "7z"].includes(vero) || ARCHIVI.has(ext) && vero !== "zip") r.nota = r.nota || "Di questo tipo di archivio non possiamo vedere il contenuto: controlla i file dopo averlo aperto, uno per uno.";

  // i link scritti nel file
  if (testo && vero !== "pdf") r.link = linkDentro(testo);
  if (r.link.length) {
    const visti = r.link.map((l) => ({ l, a: analizzaLink(l) })).sort((a, b) => b.a.punteggio - a.a.punteggio);
    const brutti = visti.filter((x) => x.a.livello !== "sicuro");
    r.linkControllati = visti.slice(0, 12).map(({ l, a }) => ({ link: l.slice(0, 200), livello: a.livello, host: a.host }));
    if (brutti.length) m(brutti[0].a.livello === "pericolo" ? 45 : 20, `Dentro c’è ${brutti.length === 1 ? "un link" : brutti.length + " link"} ${brutti[0].a.livello === "pericolo" ? "pericoloso" : "sospetto"}: ${brutti[0].a.host || brutti[0].l.slice(0, 60)}.`);
  }
  // le immagini
  if (["jpeg", "png", "gif", "webp", "heic"].includes(vero) && !r.motivi.length) r.consigli.push("È un’immagine normale: le foto da sole non installano virus. Se contiene un QR, controllalo nella scheda QR.");

  // il conto
  r.punteggio = Math.max(0, Math.min(100, Math.round(r.motivi.reduce((s, x) => s + x.peso, 0))));
  r.livello = r.punteggio >= 60 ? "pericolo" : r.punteggio >= 25 ? "attenzione" : "sicuro";
  r.motivi.sort((a, b) => b.peso - a.peso);
  if (r.livello === "pericolo") r.consigli.unshift("Non aprirlo. Cancellalo e, se te l’ha mandato qualcuno che conosci, chiedigli con una telefonata se è stato davvero lui.");
  else if (r.livello === "attenzione") r.consigli.unshift("Aprilo solo se lo aspettavi e sai chi te l’ha mandato. Non abilitare macro o contenuti.");
  else r.consigli.unshift("Non vediamo i trucchi più usati. Non è una garanzia: se non aspettavi il file, chiedi a chi l’ha mandato.");
  return r;
}

/** legge un File del browser e lo controlla, con l'impronta SHA-256 */
export async function controllaFile(file) {
  const dim = file.size, testa = new Uint8Array(await file.slice(0, Math.min(dim, MAX_LETTURA)).arrayBuffer());
  const codaDa = Math.max(0, dim - 70 * 1024), coda = codaDa === 0 ? testa : new Uint8Array(await file.slice(codaDa, dim).arrayBuffer());
  const leggi = async (da, a) => new Uint8Array(await file.slice(da, Math.min(a, dim)).arrayBuffer());
  const r = await analizzaFile({ nome: file.name, dimensione: dim, testa, coda, codaDa, leggi });
  try { r.sha256 = dim <= 200 * 1024 * 1024 ? await impronta(await file.arrayBuffer()) : ""; } catch { r.sha256 = ""; }
  r.letto = dim > MAX_LETTURA ? `Del file (${Math.round(dim / 1048576)} MB) abbiamo guardato l’inizio e la fine.` : "";
  return r;
}
