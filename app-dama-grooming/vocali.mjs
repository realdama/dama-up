/* Messaggi vocali delle app di Dama Group, lato server: lo stesso file in tutte le app (va con Bun e con Node).
   I vocali sono file dentro il volume dell'app, con un nome a caso. Non hanno un indirizzo pubblico: li consegna solo
   l'app, dopo aver controllato chi chiede. Il formato si riconosce dal contenuto, non da quello che dice il telefono. */
import { randomBytes } from "node:crypto";
import { mkdirSync, readdirSync, readFileSync, renameSync, statSync, unlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";

export const MAX = 2_500_000, SECONDI = 120;
const NOME = /^[a-f0-9]{32}\.(m4a|webm|ogg)$/, TIPI = { m4a: "audio/mp4", webm: "audio/webm", ogg: "audio/ogg" }, GIORNO = 864e5;
const no = (t, stato) => { throw Object.assign(new Error(t), { stato }); };

/** Che cosa è davvero il file: guarda i primi byte. */
export function formato(b) {
  if (b.length < 200) return "";
  if (b[0] === 0x1a && b[1] === 0x45 && b[2] === 0xdf && b[3] === 0xa3) return "webm";
  if (b[4] === 0x66 && b[5] === 0x74 && b[6] === 0x79 && b[7] === 0x70) return "m4a"; // ftyp
  if (b[0] === 0x4f && b[1] === 0x67 && b[2] === 0x67 && b[3] === 0x53) return "ogg"; // OggS
  return "";
}
/** Quello che un messaggio può dire del suo vocale: il resto si butta. null se non è un vocale. */
export function pulito(v) {
  if (!v || typeof v !== "object" || typeof v.id !== "string" || !NOME.test(v.id)) return null;
  return { id: v.id, sec: Math.min(SECONDI + 5, Math.max(1, Math.round(Number(v.sec)) || 1)), onda: /^[0-9a-z]{1,48}$/.test(v.onda) ? v.onda : "" };
}

/** Il testo che accompagna un vocale: lo leggono le notifiche e i telefoni con l'app non ancora aggiornata. */
export const testoVoce = (v) => `🎤 Messaggio vocale (${Math.floor(v.sec / 60)}:${String(v.sec % 60).padStart(2, "0")})`;

/** cartella = dove stanno i file; tetto = quanto spazio possono prendere in tutto. */
export function vocali({ cartella, tetto = 1e9 }) {
  mkdirSync(cartella, { recursive: true });
  const via = (id) => join(cartella, id), elenco = () => readdirSync(cartella).filter((f) => NOME.test(f));
  const misura = () => { let n = 0, peso = 0; for (const f of elenco()) try { peso += statSync(via(f)).size; n++; } catch {} return { n, peso }; };
  let ora = misura(); const freno = new Map(); // al massimo 60 vocali all'ora a persona
  const troppi = (chi) => { const t = Date.now(), l = (freno.get(chi) || []).filter((x) => t - x < 36e5); if (l.length >= 60) return true; l.push(t); if (freno.size > 2000) freno.clear(); freno.set(chi, l); return false; };
  return {
    salva(b, chi = "") {
      if (b.length > MAX) no("Il vocale è troppo lungo.", 413);
      const f = formato(b); if (!f) no("Questo vocale non si può leggere: registralo di nuovo.", 415);
      if (ora.peso + b.length > tetto) no("Lo spazio per i vocali è pieno: elimina quelli vecchi.", 507);
      if (troppi(chi)) no("Hai mandato tanti vocali: riprova tra un po’.", 429);
      const id = randomBytes(16).toString("hex") + "." + f; writeFileSync(via(id) + ".tmp", b, { mode: 0o600 }); renameSync(via(id) + ".tmp", via(id));
      ora.n++; ora.peso += b.length; return { id };
    },
    /** { b, tipo } oppure null */
    leggi(id) { if (!NOME.test(id)) return null; try { return { b: readFileSync(via(id)), tipo: TIPI[id.split(".")[1]] }; } catch { return null; } },
    esiste(id) { if (!NOME.test(id)) return false; try { return statSync(via(id)).isFile(); } catch { return false; } },
    togli(id) { if (NOME.test(id)) try { unlinkSync(via(id)); ora = misura(); } catch {} },
    /** Via i vocali che nessun messaggio usa più. Quelli dell'ultimo giorno restano: il messaggio può essere ancora in viaggio. */
    pulisci(usati, eta = GIORNO) {
      let tolti = 0; const limite = Date.now() - eta;
      for (const f of readdirSync(cartella)) try { if (!usati.has(f) && statSync(via(f)).mtimeMs < limite) { unlinkSync(via(f)); tolti++; } } catch {}
      ora = misura(); return tolti;
    },
    conto: () => ({ ...ora }),
  };
}
/** Intestazioni con cui consegnare un vocale: resta sul telefono di chi lo ascolta, mai in copie condivise. */
export const testata = (v) => ({ "Content-Type": v.tipo, "Content-Length": String(v.b.length), "Cache-Control": "private, max-age=31536000, immutable", "Content-Disposition": "inline", "X-Content-Type-Options": "nosniff" });
