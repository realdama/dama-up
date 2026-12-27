/* Parte comune delle app Dama, lato server: lo stesso file in tutte le app.
   PIN o password dimenticati, telefoni collegati, avviso di accesso nuovo, foto profilo, indirizzi dell'app.
   Ogni app dice solo come sono fatti i suoi utenti e le sue sessioni; le tabelle qui sotto iniziano tutte per in_. */
import { createHash, randomBytes } from "node:crypto";

const MIN = 60e3, ORA = 60 * MIN, GIORNO = 24 * ORA;
const sha = (s) => createHash("sha256").update(s).digest("hex");
const LETTERE = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"; // senza I, L, O, 0 e 1: si confondono
const codice = () => { let c = ""; while (c.length < 8) for (const b of randomBytes(16)) if (b < 248 && c.length < 8) c += LETTERE[b % 31]; return c; };
const pulito = (x) => String(x ?? "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 20);
const no = (testo, stato = 400) => { throw Object.assign(new Error(testo), { stato }); };
const riga = (x, max) => String(x ?? "").replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, " ").replace(/\s+/g, " ").trim().slice(0, max);
/** indirizzo email scritto bene, minuscolo; altrimenti stringa vuota */
export const emailOk = (x) => { const s = String(x ?? "").trim().toLowerCase(); return s.length <= 120 && /^[a-z0-9._%+-]+@(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,24}$/.test(s) && !s.includes("..") ? s : ""; };
/** «app.miodominio.it:443» => «app.miodominio.it»; vuoto per gli indirizzi interni, di prova o fatti di numeri */
export const hostOk = (x) => { const h = String(x ?? "").trim().toLowerCase().replace(/:\d{1,5}$/, ""); return h.length <= 120 && /^(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z][a-z0-9-]*[a-z0-9]$/.test(h) && !/(^|\.)(internal|local|localhost|localdomain|test|invalid|example)$|^healthcheck\./.test(h) ? h : ""; };
/** PIN troppo facili da indovinare: cifre uguali, in fila, a coppie o a blocchi ripetuti */
export const pinDebole = (p) => /^(\d)\1+$/.test(p) || "01234567890123456789".includes(p) || "98765432109876543210".includes(p) || /^(\d\d)\1\1$/.test(p) || /^(\d{3})\1$/.test(p) || /^(\d)\1(\d)\2(\d)\3$/.test(p);
/** password troppo facili: parole che usano tutti (con o senza numeri in fondo), tasti o lettere in fila, il proprio nome */
const IN_FILA = ["abcdefghijklmnopqrstuvwxyz", "01234567890123456789", "98765432109876543210", "qwertyuiopasdfghjklzxcvbnm", "1q2w3e4r5t6y7u8i9o0p", "qazwsxedcrfvtgbyhnujm", "1qaz2wsx3edc4rfv"];
const USATE = /^(password|passw0rd|passwd|parola|parolachiave|segreto|ciao|ciaociao|amore|amoremio|tesoro|benvenut[oi]|welcome|iloveyou|tiamo|juventus|inter|milan|napoli|roma|lazio|admin|administrator|master|dragon|football|calcio|sunshine|princess|principessa|stella|letmein|changeme|dama(home|work|zampa)|stelvio|alfanauti|alfaromeo)$/;
export const passwordDebole = (p, ...nomi) => {
  const s = String(p).toLowerCase(), t = s.replace(/[\d!.?_-]+$/, ""), n = nomi.map((x) => String(x ?? "").toLowerCase().trim()).filter((x) => x.length > 2);
  return s.length < 8 || /^(.{1,3})\1+$/.test(s) || IN_FILA.some((f) => f.includes(s) || (t.length > 4 && f.includes(t))) || USATE.test(t) || n.some((x) => s === x || s === x + x);
};
/** colori scelti nella finestra Colori: passano solo i campi previsti (null = niente di buono) */
export const coloriOk = (v) => {
  if (!v || typeof v !== "object" || Array.isArray(v)) return null; const hex = (x) => /^#[0-9a-f]{6}$/i.test(x) && x.toLowerCase(), o = { q: Math.round(Math.min(Math.max(Number(v.q) || 0, 0), Date.now() + GIORNO)) };
  if (/^[a-z]{2,12}$/.test(v.p)) o.p = v.p; if (v.t === "chiaro" || v.t === "scuro") o.t = v.t; for (const k of ["f", "m", "a"]) if (hex(v[k])) o[k] = hex(v[k]);
  if (v.s && typeof v.s === "object") o.s = Object.fromEntries(Object.entries(v.s).filter(([k, x]) => /^[a-z0-9]{1,16}$/i.test(k) && hex(x)).slice(0, 40).map(([k, x]) => [k, hex(x)])); return o;
};
/** «iPhone», «Mac · Chrome»: il nome del telefono o del computer, dal browser */
export const apparecchio = (ua = "") => {
  ua = String(ua); const t = /iPhone/.test(ua) ? "iPhone" : /iPad/.test(ua) ? "iPad" : /Android/.test(ua) ? (/Mobile/.test(ua) ? "Telefono Android" : "Tablet Android") : /Macintosh/.test(ua) ? "Mac" : /Windows/.test(ua) ? "Computer Windows" : /CrOS/.test(ua) ? "Chromebook" : /Linux/.test(ua) ? "Computer Linux" : "";
  const b = /EdgA?\//.test(ua) ? "Edge" : /SamsungBrowser/.test(ua) ? "Samsung Internet" : /Firefox|FxiOS/.test(ua) ? "Firefox" : /Chrome|CriOS/.test(ua) ? "Chrome" : /Safari/.test(ua) ? "Safari" : "";
  return t ? (b && !/^i(Phone|Pad)$/.test(t) ? `${t} · ${b}` : b && b !== "Safari" ? `${t} · ${b}` : t) : "Dispositivo";
};

/**
 * c.db        archivio SQLite (Bun o Node: serve solo prepare)
 * c.email     indirizzo che manda le istruzioni (variabile RESET_EMAIL)
 * c.trova     (testo scritto) => id del profilo, o "" se non c'è o se ce ne sono due
 * c.nome      (id) => nome del profilo, o "" se non esiste più
 * c.utente    (id) => nome utente, se per entrare serve anche quello (facoltativo): chi ha il codice lo ritrova
 * c.valido    (segreto, id) => "" se va bene, altrimenti la frase da mostrare
 * c.imposta   async (id, segreto) => cambia PIN o password e chiude le sessioni di quel profilo
 * c.sessioni  (id) => [{ h, nome, creata, vista }]
 * c.chiudi    (h) => chiude quella sessione
 * c.avvisa    (titolo, testo) => avviso a chi gestisce l'app (facoltativo)
 * c.avvisaLui (id, titolo, testo) => avviso alla persona (facoltativo)
 * c.indirizzo indirizzo principale, se si vuole fissarlo a mano (facoltativo): di solito si riconosce da solo
 */
export function insieme(c) {
  const { db } = c, uno = (q, ...a) => db.prepare(q).get(...a) ?? null, tutti = (q, ...a) => db.prepare(q).all(...a), fai = (q, ...a) => db.prepare(q).run(...a);
  for (const q of [
    "in_richieste(id TEXT PRIMARY KEY, chi TEXT NOT NULL, uid TEXT NOT NULL DEFAULT '', email TEXT NOT NULL, creato INTEGER NOT NULL, codice TEXT NOT NULL DEFAULT '', scade INTEGER NOT NULL DEFAULT 0)",
    "in_email(uid TEXT PRIMARY KEY, email TEXT NOT NULL, quando INTEGER NOT NULL)",
    "in_freno(k TEXT PRIMARY KEY, n INTEGER NOT NULL, reset INTEGER NOT NULL)",
    "in_telefoni(uid TEXT NOT NULL, tel TEXT NOT NULL, ultimo INTEGER NOT NULL, PRIMARY KEY(uid, tel))",
    "in_accessi(id TEXT PRIMARY KEY, uid TEXT NOT NULL, sessione TEXT NOT NULL, nome TEXT NOT NULL, quando INTEGER NOT NULL)",
    "in_foto(id TEXT PRIMARY KEY, uid TEXT NOT NULL UNIQUE, dati BLOB NOT NULL, quando INTEGER NOT NULL)",
    "in_indirizzi(host TEXT PRIMARY KEY, primo INTEGER NOT NULL, ultimo INTEGER NOT NULL)",
  ]) db.exec("CREATE TABLE IF NOT EXISTS " + q);

  const troppi = (k, max) => { const r = uno("SELECT n, reset FROM in_freno WHERE k=?", k); return !!r && r.reset > Date.now() && r.n >= max; };
  const conta = (k, ms) => { const t = Date.now(), r = uno("SELECT reset FROM in_freno WHERE k=?", k); if (!r || r.reset <= t) fai("INSERT INTO in_freno(k,n,reset) VALUES(?,1,?) ON CONFLICT(k) DO UPDATE SET n=1, reset=excluded.reset", k, t + ms); else fai("UPDATE in_freno SET n=n+1 WHERE k=?", k); };
  const utente = (uid) => { const u = c.utente?.(uid); return u ? { utente: String(u) } : {}; };
  const segno = (h) => sha("sessione:" + h).slice(0, 16); // alla pagina va un segno, mai l'impronta vera della sessione
  const avvisa = (...a) => { try { Promise.resolve(c.avvisa?.(...a)).catch(() => {}); } catch {} };
  const pulizia = () => { const t = Date.now(); fai("DELETE FROM in_richieste WHERE creato<? AND scade<?", t - 7 * GIORNO, t); fai("DELETE FROM in_freno WHERE reset<?", t); fai("DELETE FROM in_accessi WHERE quando<?", t - 14 * GIORNO); fai("DELETE FROM in_telefoni WHERE ultimo<?", t - 400 * GIORNO); };
  const giro = () => { try { pulizia(); } catch {} }; giro(); setInterval(giro, ORA).unref?.(); // l'indirizzo internet di chi ha chiesto aiuto non resta scritto più del necessario
  const passati = new Map(); // indirizzo => ultima volta scritta nell'archivio

  const I = {
    email: emailOk(c.email),

    /* ---- PIN o password dimenticati ---- */
    /** la persona scrive chi è e la sua email. La risposta è sempre la stessa, che il profilo esista o no */
    chiedi(b, ip) {
      const chi = riga(b?.chi, 60), email = emailOk(b?.email); if (!chi) no("Scrivi chi sei"); if (!email) no("Controlla la tua email: non è scritta bene");
      if (troppi("r:" + ip, 5) || troppi("r:*", 60)) no("Hai già mandato più richieste: riprova tra un’ora", 429); conta("r:" + ip, ORA); conta("r:*", ORA); pulizia();
      const uid = String(c.trova(chi) || ""), gia = uno("SELECT id FROM in_richieste WHERE email=? AND (chi=? COLLATE NOCASE OR (uid<>'' AND uid=?))", email, chi, uid);
      if (gia) fai("UPDATE in_richieste SET creato=? WHERE id=?", Date.now(), gia.id);
      else {
        if (uno("SELECT COUNT(*) AS n FROM in_richieste").n >= 40) no("Ci sono troppe richieste aperte: scrivi a chi gestisce l’app", 429);
        fai("INSERT INTO in_richieste(id,chi,uid,email,creato) VALUES(?,?,?,?,?)", randomBytes(9).toString("hex"), chi, uid, email, Date.now());
        avvisa("Accesso da ripristinare", `${uid ? c.nome(uid) : chi} non riesce a entrare e aspetta le istruzioni.`);
      }
      return { ok: true, email: I.email };
    },
    /** solo per chi gestisce l'app */
    richieste() {
      pulizia();
      return tutti("SELECT * FROM in_richieste WHERE email<>'' ORDER BY creato DESC").map((r) => { const s = r.uid && uno("SELECT email FROM in_email WHERE uid=?", r.uid)?.email; return { id: r.id, chi: r.chi, uid: r.uid, nome: (r.uid && c.nome(r.uid)) || "", email: r.email, creato: r.creato, scade: r.scade > Date.now() ? r.scade : 0, solita: s ? (s === r.email ? 1 : -1) : 0 }; });
    },
    /** crea il codice da mandare: si vede una volta sola, nell'archivio resta solo l'impronta */
    codice(b) {
      const r = uno("SELECT * FROM in_richieste WHERE id=?", String(b?.id || "")); if (!r) no("Questa richiesta non c’è più", 404);
      const uid = r.uid || String(b.uid || ""), nome = uid && c.nome(uid); if (!nome) no("Scegli di chi è la richiesta");
      const cod = codice(), scade = Date.now() + 2 * GIORNO; fai("UPDATE in_richieste SET codice=?, scade=?, uid=? WHERE id=?", sha(cod), scade, uid, r.id);
      return { codice: cod.slice(0, 4) + "-" + cod.slice(4), scade, email: r.email, nome, ...utente(uid) };
    },
    togli(b) { fai("DELETE FROM in_richieste WHERE id=?", String(b?.id || "")); return { ok: true }; },
    /** la persona scrive il codice e sceglie il PIN o la password nuova */
    async nuovo(b, ip) {
      if (troppi("n:" + ip, 8) || troppi("n:*", 60)) no("Troppi tentativi: riprova tra 15 minuti", 429);
      const cod = pulito(b?.codice), r = cod.length === 8 ? uno("SELECT * FROM in_richieste WHERE codice=? AND scade>?", sha(cod), Date.now()) : null;
      if (!r || !r.uid || !c.nome(r.uid)) { conta("n:" + ip, 15 * MIN); conta("n:*", 15 * MIN); no("Codice sbagliato o scaduto", 401); }
      const s = String(b?.segreto ?? ""), male = c.valido(s, r.uid);
      // dove si entra solo con il PIN, provarne tanti direbbe quali sono già presi: dopo 10 il codice non vale più
      if (male) { conta("c:" + r.id, 2 * GIORNO); if (troppi("c:" + r.id, 10)) fai("DELETE FROM in_richieste WHERE id=?", r.id); no(male); }
      fai("DELETE FROM in_richieste WHERE id=?", r.id); // vale una volta sola, anche se arrivano due richieste insieme
      await c.imposta(r.uid, s); fai("DELETE FROM in_richieste WHERE uid=?", r.uid); fai("DELETE FROM in_accessi WHERE uid=?", r.uid);
      if (r.email) fai("INSERT INTO in_email(uid,email,quando) VALUES(?,?,?) ON CONFLICT(uid) DO UPDATE SET email=excluded.email, quando=excluded.quando", r.uid, r.email, Date.now());
      avvisa("Accesso ripristinato", `${c.nome(r.uid)} ha di nuovo l’accesso.`);
      return { ok: true, uid: r.uid, nome: c.nome(r.uid), ...utente(r.uid) };
    },

    /** se resta fuori proprio chi gestisce l'app: sul server si mette l'impronta sha256 di un codice di 8 caratteri; vale 2 giorni e una volta sola */
    emergenza(uid, impronta) {
      const k = "e:" + impronta; if (!/^[a-f0-9]{64}$/.test(impronta || "") || !c.nome(uid) || uno("SELECT 1 AS x FROM in_freno WHERE k=?", k)) return false;
      fai("INSERT INTO in_freno(k,n,reset) VALUES(?,1,?)", k, Date.now() + 3650 * GIORNO); fai("INSERT INTO in_richieste(id,chi,uid,email,creato,codice,scade) VALUES(?,?,?,'',?,?,?)", randomBytes(9).toString("hex"), c.nome(uid), uid, Date.now(), impronta, Date.now() + 2 * GIORNO); return true;
    },

    /* ---- telefoni collegati e accessi nuovi ---- */
    /** da chiamare a ogni accesso riuscito: se il telefono è nuovo, gli altri telefoni della stessa persona lo sanno */
    accesso(uid, h, nome, tel) {
      const t = Date.now(), T = /^[a-z0-9]{8,40}$/i.test(String(tel || "")) ? String(tel) : "", noto = T && uno("SELECT 1 AS x FROM in_telefoni WHERE uid=? AND tel=?", uid, sha(T).slice(0, 24)), altri = c.sessioni(uid).some((s) => s.h !== h);
      if (T) fai("INSERT INTO in_telefoni(uid,tel,ultimo) VALUES(?,?,?) ON CONFLICT(uid,tel) DO UPDATE SET ultimo=excluded.ultimo", uid, sha(T).slice(0, 24), t);
      if (noto || !altri) return false;
      fai("INSERT INTO in_accessi(id,uid,sessione,nome,quando) VALUES(?,?,?,?,?)", randomBytes(9).toString("hex"), uid, segno(h), riga(nome, 60) || "Dispositivo", t);
      try { Promise.resolve(c.avvisaLui?.(uid, "Nuovo accesso al tuo profilo", `${riga(nome, 60) || "Un dispositivo"} è entrato adesso. Se non sei tu, apri il profilo e scollegalo.`)).catch(() => {}); } catch {}
      return true;
    },
    telefoni: (uid, h) => c.sessioni(uid).map((s) => ({ id: segno(s.h), nome: riga(s.nome, 60) || "Dispositivo", creata: s.creata || 0, vista: s.vista || 0, questo: s.h === h })).sort((a, b) => b.questo - a.questo || b.vista - a.vista),
    /** id di un telefono, oppure «altri» per lasciare solo quello in uso */
    scollega(uid, h, id) {
      let n = 0; for (const s of c.sessioni(uid)) if (id === "altri" ? s.h !== h : segno(s.h) === id) { c.chiudi(s.h); n++; }
      fai("DELETE FROM in_accessi WHERE uid=? AND (sessione=? OR ?='altri')", uid, String(id), String(id)); return { ok: true, scollegati: n };
    },
    visto(uid, id) { fai("DELETE FROM in_accessi WHERE uid=? AND id=?", uid, String(id || "")); return { ok: true }; },

    /* ---- foto profilo ---- */
    /** immagine già ritagliata dal telefono: si controlla che sia davvero una foto */
    mettiFoto(uid, dati) {
      const d = new Uint8Array(dati); if (d.length < 200) no("La foto non è arrivata intera"); if (d.length > 400e3) no("Foto troppo pesante", 413);
      if (!(d[0] === 0xff && d[1] === 0xd8 && d[2] === 0xff)) no("Questa foto non va bene: provane un’altra");
      const id = randomBytes(16).toString("hex"); fai("INSERT INTO in_foto(id,uid,dati,quando) VALUES(?,?,?,?) ON CONFLICT(uid) DO UPDATE SET id=excluded.id, dati=excluded.dati, quando=excluded.quando", id, uid, d, Date.now()); return `/foto/${id}.jpg`;
    },
    togliFoto(uid) { fai("DELETE FROM in_foto WHERE uid=?", uid); return ""; },
    fotoDi: (uid) => { const r = uno("SELECT id FROM in_foto WHERE uid=?", uid); return r ? `/foto/${r.id}.jpg` : ""; },
    foto: () => Object.fromEntries(tutti("SELECT uid, id FROM in_foto").map((r) => [r.uid, `/foto/${r.id}.jpg`])),
    /** «/foto/….jpg» => i dati della foto, o null. L'indirizzo non si indovina e cambia a ogni foto nuova */
    leggiFoto: (via) => { const m = /^\/foto\/([a-f0-9]{32})\.jpg$/.exec(via); return m ? uno("SELECT dati FROM in_foto WHERE id=?", m[1])?.dati || null : null; },

    /* ---- indirizzi dell'app: un dominio nuovo si riconosce da solo e quello di prima continua a valere ---- */
    /** l'indirizzo con cui è arrivata una richiesta. Fin qui arrivano solo quelli collegati al servizio da chi gestisce l'app: gli altri li ferma Railway */
    passa(host) {
      const h = hostOk(host), t = Date.now(); if (!h || t - (passati.get(h) || 0) < 12 * ORA) return h; const prima = uno("SELECT 1 AS x FROM in_indirizzi LIMIT 1"), nuovo = !uno("SELECT 1 AS x FROM in_indirizzi WHERE host=?", h);
      fai("INSERT INTO in_indirizzi(host,primo,ultimo) VALUES(?,?,?) ON CONFLICT(host) DO UPDATE SET ultimo=excluded.ultimo", h, t, t); passati.set(h, t);
      if (prima && nuovo) avvisa("Indirizzo nuovo", `L’app adesso si apre anche da ${h}. Chi ce l’ha già non deve fare niente.`); return h;
    },
    /** vero = quello da scrivere nei messaggi: un dominio tuo, se c'è, altrimenti quello di Railway */
    indirizzi() {
      const R = tutti("SELECT host FROM in_indirizzi WHERE ultimo>? ORDER BY primo DESC, length(host)", Date.now() - 60 * GIORNO).map((r) => r.host), fisso = hostOk(c.indirizzo);
      return { vero: fisso || R.find((h) => !/\.railway\.app$/.test(h)) || R[0] || "", tutti: fisso && !R.includes(fisso) ? [fisso, ...R] : R };
    },

    /** tutto quello che serve alla finestra del profilo */
    stato: (uid, h, capo) => ({ email: I.email, indirizzi: I.indirizzi(), telefoni: I.telefoni(uid, h), accessi: tutti("SELECT id, sessione, nome, quando FROM in_accessi WHERE uid=? AND sessione<>? ORDER BY quando DESC LIMIT 5", uid, segno(h)), ...(capo ? { richieste: I.richieste() } : {}) }),
    /** quando un profilo viene eliminato */
    dimentica(uid) { for (const t of ["in_richieste", "in_email", "in_telefoni", "in_accessi", "in_foto"]) fai(`DELETE FROM ${t} WHERE uid=?`, uid); },

    /** le richieste della pagina: /api/insieme/…  chi = { uid, h, capo } oppure null; host = intestazione Host. Torna un oggetto, o null se la via non è sua */
    async rispondi(via, metodo, corpo, chi, ip, host) {
      const p = via.replace(/^\/api\/insieme\/?/, ""); if (p === via) return null; I.passa(host); const S = () => chi || no("Entra per continuare", 401), capo = () => S().capo || no("Questo lo può fare solo chi gestisce l’app", 403);
      if (metodo === "GET") { if (!p) { S(); return I.stato(chi.uid, chi.h, chi.capo); } return p === "indirizzi" ? I.indirizzi() : null; }
      if (metodo !== "POST") return null;
      switch (p) {
        case "dimenticato": return I.chiedi(corpo, ip);
        case "nuovo": return I.nuovo(corpo, ip);
        case "codice": capo(); return I.codice(corpo);
        case "togli": capo(); return I.togli(corpo);
        case "scollega": S(); return I.scollega(chi.uid, chi.h, corpo?.id);
        case "visto": S(); return I.visto(chi.uid, corpo?.id);
      }
      return null;
    },
  };
  return I;
}
