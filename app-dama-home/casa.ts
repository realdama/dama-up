// Dama Home 11 · server Bun + SQLite. I dati stanno nel volume /data/dama-home.
import { join, normalize } from "node:path";
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, unlinkSync } from "node:fs";
import { createHash, randomInt } from "node:crypto";
import { base, cambiato, CHI, cifraturaPronta, dono, FAMIGLIA, invia, PREFISSO, consumo, DATI, db, env, Errore, evento, fai, flusso, GIORNO, giornoRoma, guarda, J, meta, metaJ, MIN, minuti, nuovoId, oraRoma, prossima, qualcunoGuarda, scrivi, sha, SU_RAILWAY, tutte, una, VERSIONE, versioneDati, decifra, ORA } from "./servizi/base";
import * as M from "./motore";
import { alexaDice, avvia, avviaScena, cambiaModo, casa, collega, comanda, datiServizio, dispositivi, dispositivo, modo, MODI, regole, scene, sole } from "./motore";
import { aggiungiVoce, collegaAI, riassunto, rispondi, salvaRegola, statoAI } from "./cervello";
import { cercaCitta, meteo, meteoOra } from "./meteo";
import { codifica, daDirettiva, proprieta, scopri } from "./servizi/alexa";
import { cartellino } from "./servizi/cartellino";
import { ascolta, orecchio } from "./servizi/ascolta";
import { apparecchio, coloriOk, insieme, passwordDebole } from "./insieme.mjs";
import { bloccatiDi, haBloccato, permessoAI } from "./servizi/gruppo";
import { collegata } from "./collegata";
import { animaliPer, copiaAnimali, daAccudire, dimenticaNegliAnimali, strade as stradeAnimali } from "./servizi/animali";

const PUB = join(import.meta.dir, "public"), PORTA = Number(env.PORT || 3000), AVVIATO = Date.now();
/* ---- file dell'app, con l'impronta della versione ---- */
const elencoFile = (d: string): string[] => readdirSync(d, { withFileTypes: true }).flatMap((f) => (f.isDirectory() ? elencoFile(join(d, f.name)) : [join(d, f.name)]));
const FILE = new Map<string, { b: Buffer; gz: Buffer | null; e: string; t: string }>();
const TIPO: Record<string, string> = { html: "text/html; charset=utf-8", js: "text/javascript; charset=utf-8", css: "text/css; charset=utf-8", json: "application/json; charset=utf-8", png: "image/png", svg: "image/svg+xml", woff2: "font/woff2", webp: "image/webp", txt: "text/plain; charset=utf-8", py: "text/x-python; charset=utf-8", webmanifest: "application/manifest+json", ico: "image/png", jpg: "image/jpeg", m4a: "audio/mp4" };
const impronta = createHash("sha256");
const lista = elencoFile(PUB).sort(); for (const f of lista) impronta.update(f.slice(PUB.length)).update(readFileSync(f));
for (const f of ["casa.ts", "collegata.ts", "legame.mjs", "insieme.mjs", "motore.ts", "cervello.ts", "servizi/ponte.ts", "servizi/homeassistant.ts", "servizi/ascolta.ts", "servizi/gruppo.ts", "servizi/animali.ts", "gruppo.js", "gruppo.svg", "gruppo.mjs", "gruppo-testi.mjs"]) impronta.update(readFileSync(join(import.meta.dir, f)));
const BUILD = impronta.digest("hex").slice(0, 12);
for (const f of lista) { const est = f.split(".").pop()!; let b = readFileSync(f); if (["html", "js", "css", "webmanifest", "py"].includes(est) && !/hls/.test(f)) b = Buffer.from(b.toString("utf8").replaceAll("__BUILD__", BUILD).replaceAll("__VERSIONE__", VERSIONE).replaceAll("__PREFISSO__", PREFISSO)); FILE.set(f.slice(PUB.length), { b, gz: /html|js|css|json|svg|webmanifest|txt/.test(est) ? Buffer.from(Bun.gzipSync(b as any, { level: 9 })) : null, e: `"${sha(b.toString("latin1")).slice(0, 16)}"`, t: TIPO[est] || "application/octet-stream" }); }

const SIC: Record<string, string> = {
  "X-Content-Type-Options": "nosniff", "X-Frame-Options": "DENY", "Referrer-Policy": "no-referrer", "X-Robots-Tag": "noindex, nofollow", "Permissions-Policy": "geolocation=(self), microphone=(self), camera=()",
  "Strict-Transport-Security": "max-age=31536000", "Cross-Origin-Opener-Policy": "same-origin",
  "Content-Security-Policy": "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self' https:; media-src 'self' blob: https:; worker-src 'self' blob:; frame-ancestors 'none'; base-uri 'none'; object-src 'none'; form-action 'self'",
};
const json = (o: any, s = 200, h: any = {}) => new Response(JSON.stringify(o), { status: s, headers: { ...SIC, "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...h } });
const pagina = (titolo: string, testo: string, vai = "/", s = 200) => new Response(`<!doctype html><html lang="it"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${titolo}</title><link rel="stylesheet" href="/css/app.css?v=${BUILD}"><body class="foglio"><main class="foglio-in"><img src="/img/logo.svg" alt="Dama Home" width="84" height="84"><h1>${titolo}</h1><p>${testo}</p><a class="bot pieno" href="${PREFISSO}${vai}">Torna a Dama Home</a></main></body></html>`, { status: s, headers: { ...SIC, "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } });
const esc = (s: any) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/* ---- freno ai tentativi ---- */
const conti = new Map<string, { n: number; t: number }>();
function freno(k: string, max: number, ms = 10 * MIN) { const o = Date.now(); if (conti.size > 5000) for (const [a, b] of conti) if (b.t < o) conti.delete(a); let c = conti.get(k); if (!c || c.t < o) conti.set(k, (c = { n: 0, t: o + ms })); if (++c.n > max) throw new Errore("Troppi tentativi. Aspetta qualche minuto e riprova.", 429); }
const azzera = (k: string) => conti.delete(k);

/* ---- accesso ---- */
type U = { id: string; nome: string; login: string; ruolo: string; colore: string; foto: string };
const MAX_PERSONE = 20, BISCOTTO = "dh" + (FAMIGLIA ? "_" + FAMIGLIA : ""), quantePersone = () => una<{ n: number }>("SELECT COUNT(*) n FROM utenti WHERE attivo=1")!.n;
const MEDIA = join(DATI, "media"); mkdirSync(MEDIA, { recursive: true });
const viaMedia = (f: string | null) => { if (f && /^[a-f0-9]{32}\.(jpg|png|webp)$/.test(f)) try { unlinkSync(join(MEDIA, f)); } catch {} };
/** Una foto appena caricata. Se è già di qualcun altro (un messaggio, un profilo, un altro animale) non vale: chi la toglie cancellerebbe la sua. */
const fotoOk = (f: any, gia = "") => { f = String(f || ""); if (!f || f === gia) return f; if (!/^[a-f0-9]{32}\.(jpg|png|webp)$/.test(f) || !existsSync(join(MEDIA, f)) || (casa() as any).foto === f || una("SELECT 1 FROM messaggi WHERE foto=?1 UNION SELECT 1 FROM utenti WHERE foto=?1 UNION SELECT 1 FROM animali WHERE foto=?1 UNION SELECT 1 FROM animali_righe WHERE json_extract(dati,'$.foto')=?1", f)) throw new Errore("Foto non valida."); return f; };
const COLORI = ["#FFD23F", "#2EC4F1", "#FF7A93", "#3DDC84", "#B394FF", "#FF8A3D", "#FFB3D1", "#7FE0FF"];
const pubblico = (u: any): U => ({ id: u.id, nome: u.nome, login: u.login, ruolo: u.ruolo, colore: u.colore, foto: u.foto || "" });
const REC = new RegExp(`(?:^|;\\s*)${BISCOTTO}=([A-Za-z0-9_-]{30,80})`), cookie = (req: Request) => REC.exec(req.headers.get("cookie") || "")?.[1] || "";
function chi(req: Request): U | null {
  const t = cookie(req); if (!t) return null;
  const r = una("SELECT u.*, s.scade, s.vista FROM sessioni s JOIN utenti u ON u.id=s.uid WHERE s.h=? AND s.scade>? AND u.attivo=1", sha(t), Date.now());
  if (!r) return null;
  if (Date.now() - (r.visto || 0) > 5 * MIN) fai("UPDATE utenti SET visto=? WHERE id=?", Date.now(), r.id);
  if (Date.now() - (r.vista || 0) > 5 * MIN) fai("UPDATE sessioni SET vista=? WHERE h=?", Date.now(), sha(t));
  return pubblico(r);
}
/** un telefono da cui questa persona è già entrata ha il suo conto dei tentativi */
const telefonoNoto = (login: string, tel: any) => { const t = /^[a-z0-9]{8,40}$/i.test(String(tel || "")) ? sha(String(tel)).slice(0, 24) : ""; return t && una("SELECT 1 FROM in_telefoni t JOIN utenti u ON u.id=t.uid WHERE u.login=? AND t.tel=?", login, t) ? ":" + t : ""; };
function entra(uid: string, req: Request, tel = "") {
  const t = nuovoId() + nuovoId() + nuovoId(), scade = Date.now() + 365 * GIORNO;
  const dove = apparecchio(req.headers.get("user-agent") || ""); fai("INSERT INTO sessioni(h,uid,scade,creata,dove,vista) VALUES(?,?,?,?,?,?)", sha(t), uid, scade, Date.now(), dove, Date.now()); I.accesso(uid, sha(t), dove, tel);
  return `${BISCOTTO}=${t}; Path=/; HttpOnly; SameSite=Lax; Max-Age=31536000${SU_RAILWAY ? "; Secure" : ""}`;
}
const pulisci = (s: string) => String(s || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
const ALF = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789", codice = (n = 8) => Array.from({ length: n }, () => ALF[randomInt(ALF.length)]).join("");
const primo = () => !una("SELECT 1 FROM utenti LIMIT 1");

/* ---- parte comune delle app Dama: password dimenticata, telefoni collegati, avviso di accesso nuovo ---- */
const passwordOk = (p: string, uid = "", ...nomi: string[]) => { const x = uid ? una("SELECT nome,login FROM utenti WHERE id=?", uid) : null; return p.length < 8 ? "La password deve avere almeno 8 caratteri." : p.length > 200 ? "La password è troppo lunga." : passwordDebole(p, x?.nome, x?.login, ...nomi) ? "Questa password è troppo facile da indovinare: scegline un'altra." : ""; };
/** chiude un accesso: quel telefono esce subito e non riceve più avvisi */
function chiudi(h: string) { fai("DELETE FROM sessioni WHERE h=?", h); fai("DELETE FROM push WHERE h=?", h); cambiato(); }
const I = insieme({
  db, indirizzo: env.INDIRIZZO, email: FAMIGLIA ? "" : env.RESET_EMAIL, // nelle altre famiglie risponde il loro capofamiglia, dalla sua posta
  trova: (x: string) => { const t = x.trim().toLowerCase(), l = tutte("SELECT id,login,nome FROM utenti WHERE attivo=1"), n = l.filter((u) => u.nome.toLowerCase() === t); return l.find((u) => u.login === t)?.id || (n.length === 1 ? n[0].id : ""); },
  nome: (uid: string) => una("SELECT nome FROM utenti WHERE id=? AND attivo=1", uid)?.nome || "", utente: (uid: string) => una("SELECT login FROM utenti WHERE id=?", uid)?.login || "",
  valido: (p: string, uid: string) => passwordOk(p, uid), imposta: async (uid: string, p: string) => { fai("UPDATE utenti SET pw=? WHERE id=?", await Bun.password.hash(p), uid); for (const s of tutte("SELECT h FROM sessioni WHERE uid=?", uid)) chiudi(s.h); },
  sessioni: (uid: string) => tutte("SELECT h,dove,creata,vista FROM sessioni WHERE uid=? AND scade>?", uid, Date.now()).map((s) => ({ h: s.h, nome: s.dove, creata: s.creata, vista: s.vista || s.creata })), chiudi,
  avvisa: async (t: string, x: string) => { for (const c of tutte("SELECT id FROM utenti WHERE ruolo='capo' AND attivo=1")) await M.notifica(t, x, { uid: c.id, url: "/#dimenticati", tag: "accesso" }); },
  avvisaLui: (uid: string, t: string, x: string) => M.notifica(t, x, { uid, url: "/#profilo", tag: "accesso-nuovo" }),
});
M.chiediIndirizzo(() => I.indirizzi().vero);
/* ---- Stelvio, l'assistente: vede e fa solo quello che il capofamiglia gli permette dal suo profilo (legame.mjs è lo stesso in tutte le app Dama, collegata.ts dice che cosa c'è qui) ---- */
const LEG = collegata({
  persona: (uid) => una("SELECT * FROM utenti WHERE id=? AND attivo=1", uid), verifica: async (uid, p) => Bun.password.verify(p, una("SELECT pw FROM utenti WHERE id=? AND attivo=1", uid)?.pw || FINTA).catch(() => false),
  fatto: (uid, id) => V["POST voce"]({ u: pubblico(una("SELECT * FROM utenti WHERE id=?", uid)), b: { id, fatto: true } } as C), // le faccende che tornano vanno avanti come nell'app
});
{ const c = !FAMIGLIA && env.RIENTRO_HASH && una("SELECT id FROM utenti WHERE ruolo='capo' AND attivo=1 ORDER BY creato LIMIT 1"); if (c) I.emergenza(c.id, env.RIENTRO_HASH); } // solo se resta fuori il capofamiglia

/* ---- fotografia completa dello stato: quello che l'app riceve ogni 10 secondi ---- */
const stanzaCon = M.stanzaCon;
const senzaBloccati = (uid: string) => { const p = bloccatiDi(uid); return { p, q: p.length ? ` AND uid NOT IN (${p.map(() => "?").join(",")})` : "" }; };
function chatDi(u: U) { // per ogni conversazione: ultimo messaggio e quanti da leggere
  const letti = Object.fromEntries(tutte("SELECT stanza,fino FROM letti WHERE uid=?", u.id).map((r) => [r.stanza, r.fino])), via = senzaBloccati(u.id);
  const una_ = (stanza: string) => { const l = una("SELECT id,uid,ts,testo,foto FROM messaggi WHERE stanza=?" + via.q + " ORDER BY id DESC LIMIT 1", stanza, ...via.p); return { nuovi: una<{ n: number }>("SELECT COUNT(*) n FROM messaggi WHERE stanza=? AND id>? AND uid<>? AND via=0" + via.q, stanza, letti[stanza] || 0, u.id, ...via.p)!.n, ts: l?.ts || 0, da: l?.uid || "", testo: l ? (l.testo || (l.foto ? "Foto" : "Messaggio eliminato")).slice(0, 80) : "" }; };
  return Object.fromEntries([["tutti", una_("tutti")], ...tutte("SELECT id FROM utenti WHERE id<>? AND attivo=1 AND ruolo<>'ospite'", u.id).map((x) => [x.id, una_(stanzaCon(u.id, x.id))])]);
}
function tuttoLoStato(u: U) {
  const osp = u.ruolo === "ospite", capo = u.ruolo === "capo", s = sole() || sole(Date.now(), { lat: 41.9, lon: 12.5 });
  const bloccati = new Set(bloccatiDi(u.id)), VISTA = "(dev IS NULL OR dev NOT IN (SELECT id FROM dispositivi WHERE privato=1 AND di<>?)) AND (uid IS NULL OR uid=?)";
  return {
    v: versioneDati(), ora: Date.now(), build: BUILD, versione: VERSIONE, io: u, colori: { mio: metaJ("colori:" + u.id, null), tutti: metaJ("colori:tutti", null) }, casa: casa(), modo: modo(), modi: MODI, prova: meta("prova") === "1", fam: FAMIGLIA, gestore: !!env.GESTORE && capo, maxPersone: MAX_PERSONE, orecchio: orecchio(),
    dispositivi: dispositivi(true).filter((d) => capo || d.di === u.id || !d.nascosto).map((d) => ({ ...d, foto: /telecamera|citofono/.test(d.tipo) ? M.etaFoto(d.id) : undefined, rif: undefined })),
    stanze: tutte("SELECT nome,piano FROM stanze ORDER BY ordine,nome"), scene: scene(), servizi: osp ? [] : M.elencoServizi(),
    regole: osp ? [] : regole(), voci: osp ? [] : tutte("SELECT * FROM voci WHERE (fatto=0 OR cambiata>?) AND (privata=0 OR uid=?) ORDER BY creata", Date.now() - 2 * GIORNO, u.id).filter((v) => v.tipo !== "bacheca" || !bloccati.has(v.uid)).map((v) => ({ ...J<any>(v.dati, {}), ...(v.tipo === "bacheca" ? { uid: v.uid } : {}), id: v.id, tipo: v.tipo, fatto: !!v.fatto, da: v.da, privata: !!v.privata, mia: v.uid === u.id })),
    animali: animaliPer(u), memoria: osp ? [] : tutte("SELECT * FROM memoria ORDER BY fissata DESC, ts DESC LIMIT 300"), eventi: tutte(`SELECT * FROM eventi WHERE ${osp ? "tipo IN ('comando','scena') AND " : ""}${VISTA} ORDER BY id DESC LIMIT 80`, u.id, u.id),
    famiglia: osp ? [] : tutte("SELECT id,nome,login,ruolo,colore,visto,attivo,foto FROM utenti ORDER BY creato"), chat: osp ? {} : chatDi(u), apple: metaJ("apple:" + u.id, []), sole: s, meteo: meteoOra(), ai: statoAI(), opzioni: metaJ("opzioni", {}), sceneModo: metaJ("scene_modo", {}),
    modoDa: Number(meta("modo_da", "0")), pushAttive: una<{ n: number }>("SELECT COUNT(*) n FROM push WHERE uid=?", u.id)!.n,
  };
}

/* ================= API ================= */
type C = { req: Request; url: URL; u: U; b: any; p: string[] };
const capo = (c: C) => { if (c.u.ruolo !== "capo") throw new Errore("Solo il capofamiglia può farlo.", 403); };
const casaMia = (c: C) => { if (c.u.ruolo === "ospite") throw new Errore("Gli ospiti possono solo usare i dispositivi.", 403); };
const conto = (c: C) => { const b = c.b.servizio === "klarstein" ? "smartlife" : String(c.b.servizio || ""); return c.b.mio ? `${b}~${c.u.id}` : b; };
const puoCollegare = (c: C) => { if (c.b.mio) { casaMia(c); if (c.b.servizio === "alexa") throw new Errore("Alexa si collega per tutta la casa: chiedilo al capofamiglia."); } else capo(c); };
const V: Record<string, (c: C) => any> = {
  /* ---- chat di famiglia ---- */
  "GET messaggi": (c) => { casaMia(c); const a = c.url.searchParams.get("a") || "tutti", st = a === "tutti" ? a : stanzaCon(c.u.id, a), prima = Number(c.url.searchParams.get("prima")) || 1e15, via = senzaBloccati(c.u.id);
    const l = tutte("SELECT * FROM (SELECT * FROM messaggi WHERE stanza=? AND id<?" + via.q + " ORDER BY id DESC LIMIT 60) ORDER BY id", st, prima, ...via.p); const alt = a === "tutti" ? [] : tutte("SELECT fino FROM letti WHERE stanza=? AND uid=?", st, a);
    return { a, messaggi: l.map((m) => ({ id: m.id, da: m.uid, ts: m.ts, testo: m.via ? "" : m.testo, foto: m.via ? "" : m.foto || "", via: !!m.via })), letto: alt[0]?.fino || 0, altri: l.length === 60 }; },
  "POST messaggio": (c) => { casaMia(c); freno("msg:" + c.u.id, 200); const a = String(c.b.a || "tutti"), testo = String(c.b.testo || "").trim().slice(0, 3000), foto = /^[a-f0-9]{32}\.(jpg|png|webp)$/.test(c.b.foto || "") && existsSync(join(MEDIA, c.b.foto)) ? c.b.foto : null; return { id: M.mandaMessaggio(c.u, a, testo, foto) }; },
  "POST letto": (c) => { casaMia(c); const a = String(c.b.a || "tutti"), st = a === "tutti" ? a : stanzaCon(c.u.id, a), i = Number(c.b.fino) || 0, v = una("SELECT fino FROM letti WHERE uid=? AND stanza=?", c.u.id, st)?.fino || 0; if (i > v) { fai("INSERT INTO letti VALUES(?,?,?) ON CONFLICT(uid,stanza) DO UPDATE SET fino=excluded.fino", c.u.id, st, i); cambiato(); } return { ok: true }; },
  "POST messaggio-via": (c) => { const m = una("SELECT * FROM messaggi WHERE id=?", Number(c.b.id)); if (!m || (m.uid !== c.u.id && !(m.stanza === "tutti" && c.u.ruolo === "capo"))) throw new Errore("Puoi eliminare solo i tuoi messaggi.", 403); // nella chat di tutti anche il capofamiglia
    viaMedia(m.foto); fai("UPDATE messaggi SET via=1, testo='', foto=NULL WHERE id=?", m.id); cambiato(); invia({ messaggio: m.stanza }); return { ok: true }; },
  "POST avatar": (c) => { const f = c.b.foto ? String(c.b.foto) : ""; if (f && (!/^[a-f0-9]{32}\.(jpg|png|webp)$/.test(f) || !existsSync(join(MEDIA, f)))) throw new Errore("Foto non valida."); viaMedia(una("SELECT foto FROM utenti WHERE id=?", c.u.id)?.foto); fai("UPDATE utenti SET foto=? WHERE id=?", f || null, c.u.id); cambiato(); return { ok: true, foto: f }; },
  "POST foto-famiglia": (c) => { capo(c); const f = String(c.b.foto || ""), v = casa(); if (f && (!/^[a-f0-9]{32}\.(jpg|png|webp)$/.test(f) || !existsSync(join(MEDIA, f)))) throw new Errore("Foto non valida."); viaMedia((v as any).foto); scrivi("casa", { ...v, foto: f }); cambiato(); return { ok: true }; },
  "POST colori": (c) => { const v = coloriOk(c.b.colori), k = "colori:" + (c.b.tutti ? "tutti" : c.u.id); if (!v) throw new Errore("Colori non validi."); if (c.b.tutti) capo(c); if (v.q > (metaJ<any>(k, null)?.q || 0)) { scrivi(k, v); cambiato(); } return { ok: true }; },
  "POST apple": (c) => { const l = (Array.isArray(c.b.lista) ? c.b.lista : []).slice(0, 40).map((x: any) => ({ nome: String(x?.nome || "").trim().slice(0, 60), icona: String(x?.icona || "sparkles").replace(/[^a-z-]/g, "").slice(0, 30) })).filter((x: any) => x.nome); scrivi("apple:" + c.u.id, l); cambiato(); return { ok: true }; },
  /* ---- account: della casa o di una persona ---- */
  "POST condividi": (c) => { casaMia(c); const id = `${String(c.b.servizio)}~${c.u.id}`; if (!una("SELECT 1 FROM servizi WHERE id=?", id)) throw new Errore("Account non trovato.", 404); M.condividi(id, !!c.b.privato); return { ok: true }; },
  "POST ponte-codice": (c) => { puoCollegare({ ...c, b: { ...c.b, servizio: "ponte" } }); if (!cifraturaPronta) throw new Errore("Il server non è pronto a custodire le chiavi.", 503); const k = codice(); M.codicePonte(c.b.mio ? "ponte~" + c.u.id : "ponte", !!c.b.privato, k); return { codice: k, minuti: 30, indirizzo: M.origine() + "/ponte.py" }; },
  "POST ponte-fai": async (c) => { const id = c.b.mio ? "ponte~" + c.u.id : "ponte"; if (!c.b.mio) capo(c); const p = M.ponteDi(id); if (!p) throw new Errore("Prima collega il ponte di casa."); const k = String(c.b.k); if (!["cerca", "abbina", "pin", "mano"].includes(k)) throw new Errore("Comando non previsto."); freno("ponte:" + c.u.id, 60); await p.comanda(String(c.b.rif || ""), k, c.b.v == null ? null : String(c.b.v).slice(0, 40), k === "cerca" ? 28_000 : 22_000); await M.giroServizi(id).catch(() => {}); cambiato(); return { ok: true }; },
  "GET stato": (c) => { guarda(); M.sveglia(); meteo().catch(() => {}); const v = Number(c.url.searchParams.get("v") || 0); return v === versioneDati() && c.url.searchParams.get("b") === BUILD ? { v, ora: Date.now(), uguale: true } : tuttoLoStato(c.u); },
  "POST comando": async (c) => ({ dispositivo: await comanda(String(c.b.id), String(c.b.k), c.b.v, { chi: c.u.nome, conferma: !!c.b.conferma }), v: versioneDati() }),
  "POST scena": async (c) => ({ ...(await avviaScena(String(c.b.id), c.u.nome)) }),
  "POST modo": async (c) => { casaMia(c); await cambiaModo(String(c.b.modo), c.u.nome); return { ok: true }; },
  "POST aggiorna": async (c) => { casaMia(c); freno("agg:" + c.u.id, 12); await M.giroServizi(c.b.servizio ? conto(c) : "smartlife").catch((e) => { if (c.b.servizio) throw e; }); return { ok: true }; },
  "POST dispositivo": (c) => { casaMia(c); const d = una("SELECT * FROM dispositivi WHERE id=?", String(c.b.id)); if (!d || !M.vede(d)) throw new Errore("Dispositivo non trovato.", 404);
    if ("nome" in c.b) fai("UPDATE dispositivi SET nomeMio=? WHERE id=?", String(c.b.nome || "").trim().slice(0, 60) || null, d.id);
    if ("stanza" in c.b) { const s = String(c.b.stanza || "").trim().slice(0, 40); fai("UPDATE dispositivi SET stanzaMia=? WHERE id=?", s, d.id); if (s) fai("INSERT OR IGNORE INTO stanze(nome,ordine) VALUES(?,(SELECT COUNT(*) FROM stanze))", s); fai("DELETE FROM stanze WHERE nome NOT IN (SELECT COALESCE(stanzaMia,stanza) FROM dispositivi)"); }
    if ("tipo" in c.b) fai("UPDATE dispositivi SET tipoMio=? WHERE id=?", String(c.b.tipo || "") || null, d.id);
    for (const k of ["preferito", "nascosto", "guardia"]) if (k in c.b) fai(`UPDATE dispositivi SET ${k}=? WHERE id=?`, c.b[k] ? 1 : 0, d.id);
    cambiato(); return { ok: true }; },
  "GET dispositivo": (c) => { const id = c.url.searchParams.get("id") || ""; if (!dispositivo(id)) throw new Errore("Dispositivo non trovato.", 404); return { temp: M.grafico("temp", id, 2), umidita: M.grafico("umidita", id, 2), wh: M.grafico("wh", id, 7), eventi: tutte("SELECT * FROM eventi WHERE dev=? ORDER BY id DESC LIMIT 12", id) }; },
  "GET energia": (c) => { const g = Math.min(60, Number(c.url.searchParams.get("g")) || 7); return { ore: M.grafico("wh", null, g), chi: tutte("SELECT dev, SUM(somma) wh FROM storico WHERE k='wh' AND ora>=? GROUP BY dev ORDER BY wh DESC LIMIT 8", Math.floor(Date.now() / ORA) - g * 24), inizio: una("SELECT MIN(ora) o FROM storico WHERE k='wh'")?.o || null }; },

  "POST voce": (c) => { casaMia(c); const T = ["spesa", "faccenda", "scadenza", "manutenzione", "contatto", "bacheca", "dispensa", "nota", "ricordo"]; const { id, tipo, fatto } = c.b;
    if (id) { const v = una("SELECT * FROM voci WHERE id=?", String(id)); if (!v || (v.privata && v.uid !== c.u.id)) throw new Errore("Voce non trovata.", 404); if (c.b.elimina) { fai("DELETE FROM voci WHERE id=?", id); cambiato(); return { ok: true }; }
      const d = { ...J<any>(v.dati, {}), ...voce(c.b.dati || {}) };
      if ("privata" in c.b && v.uid === c.u.id) fai("UPDATE voci SET privata=? WHERE id=?", c.b.privata ? 1 : 0, id);
      if (fatto && d.ogni && ["faccenda", "scadenza", "manutenzione", "ricordo"].includes(v.tipo)) { d.ultima = giornoRoma(); d.data = prossima(d.data || giornoRoma(), d.ogni); if (Array.isArray(d.turni) && d.turni.length > 1) { const i = d.turni.indexOf(d.chi); d.chi = d.turni[(i + 1) % d.turni.length]; } fai("UPDATE voci SET dati=?,cambiata=? WHERE id=?", JSON.stringify(d), Date.now(), id); evento("casa", `Fatto: ${d.nome}`, `Da ${c.u.nome}. Prossima volta: ${d.data.split("-").reverse().join("/")}`); return { ok: true, prossima: d.data }; }
      fai("UPDATE voci SET dati=?,fatto=?,cambiata=? WHERE id=?", JSON.stringify(d), fatto == null ? v.fatto : fatto ? 1 : 0, Date.now(), id); if (fatto && !["spesa", "ricordo", "nota"].includes(v.tipo)) evento("casa", `Fatto: ${d.nome}`, `Da ${c.u.nome}`); cambiato(); return { ok: true }; }
    if (!T.includes(tipo)) throw new Errore("Tipo non valido."); const d = voce(c.b.dati || {}); if (!d.nome) { if (tipo === "nota" && d.note) d.nome = d.note.split("\n")[0].slice(0, 60); else throw new Errore("Scrivi il nome."); } const n = aggiungiVoce(tipo, d, c.u.nome); fai("UPDATE voci SET uid=?, privata=? WHERE id=?", c.u.id, c.b.privata ? 1 : 0, (n as any).id || n); if (tipo === "bacheca") for (const x of tutte("SELECT id FROM utenti WHERE attivo=1 AND ruolo<>'ospite' AND id<>?", c.u.id)) if (!haBloccato(x.id, c.u.id)) M.notifica(`Messaggio di ${c.u.nome}`, d.nome, { uid: x.id, url: "/#gestione/bacheca" }); return { ok: true, id: n }; },
  ...stradeAnimali({ fotoOk, viaFoto: viaMedia, freno }),
  "POST spesa-pulisci": (c) => { casaMia(c); fai("DELETE FROM voci WHERE tipo='spesa' AND fatto=1"); cambiato(); return { ok: true }; },

  "POST scena-salva": (c) => { casaMia(c); const s = c.b; if (s.elimina) { fai("DELETE FROM scene WHERE id=?", s.id); cambiato(); return { ok: true }; } const v = s.id && una("SELECT * FROM scene WHERE id=?", s.id); if (v && "preferita" in s && Object.keys(s).length === 2) { fai("UPDATE scene SET preferita=? WHERE id=?", s.preferita ? 1 : 0, s.id); cambiato(); return { ok: true }; } if (!String(s.nome || "").trim()) throw new Errore("Dai un nome alla scena."); if (!s.azioni?.length) throw new Errore("Aggiungi almeno una cosa da fare."); if (M.soloMiei(s.azioni)) throw new Errore("I dispositivi solo tuoi non entrano nelle scene di casa: prima condividili con la famiglia."); const id = v ? s.id : nuovoId(); fai("INSERT INTO scene(id,nome,icona,azioni,origine,preferita,ordine) VALUES(?,?,?,?,'',1,40) ON CONFLICT(id) DO UPDATE SET nome=excluded.nome,icona=excluded.icona,azioni=excluded.azioni,preferita=1", id, String(s.nome).trim().slice(0, 40), String(s.icona || "scena").slice(0, 20), JSON.stringify(s.azioni.slice(0, 40))); cambiato(); return { ok: true, id }; },
  "POST regola": (c) => { casaMia(c); if (c.b.elimina) { fai("DELETE FROM regole WHERE id=?", c.b.id); cambiato(); return { ok: true }; } if (Object.keys(c.b).length === 2 && "attiva" in c.b) { fai("UPDATE regole SET attiva=? WHERE id=?", c.b.attiva ? 1 : 0, c.b.id); cambiato(); return { ok: true }; } return { ok: true, id: salvaRegola(c.b) }; },
  "POST memoria": (c) => { casaMia(c); if (c.b.elimina) fai("DELETE FROM memoria WHERE id=?", c.b.id); else if (c.b.id) fai("UPDATE memoria SET testo=COALESCE(?,testo), fissata=COALESCE(?,fissata) WHERE id=?", c.b.testo ? String(c.b.testo).slice(0, 500) : null, c.b.fissata == null ? null : c.b.fissata ? 1 : 0, c.b.id); else { if (!String(c.b.testo || "").trim()) throw new Errore("Scrivi cosa devo ricordare."); fai("INSERT INTO memoria(id,testo,da,ts) VALUES(?,?,?,?)", nuovoId(), String(c.b.testo).trim().slice(0, 500), c.u.nome, Date.now()); } cambiato(); return { ok: true }; },

  "GET chat": (c) => ({ chat: tutte("SELECT * FROM (SELECT * FROM chat WHERE uid=? ORDER BY id DESC LIMIT 80) ORDER BY id", c.u.id).map((r) => ({ ...r, extra: J(r.extra, null) })) }),
  "POST chat": async (c) => { const t = String(c.b.testo || "").trim().slice(0, 1500); if (!t) throw new Errore("Scrivi qualcosa."); freno("chat:" + c.u.id, 80); const storia = tutte("SELECT chi,testo FROM (SELECT * FROM chat WHERE uid=? ORDER BY id DESC LIMIT 10) ORDER BY id", c.u.id); if (!c.b.conferma && !c.b.ripeti) fai("INSERT INTO chat(uid,ts,chi,testo) VALUES(?,?,'io',?)", c.u.id, Date.now(), t); const r = await rispondi(t, c.u, { conferma: !!c.b.conferma, storia, ai: permessoAI(c.u.id) }); const i = fai("INSERT INTO chat(uid,ts,chi,testo,extra) VALUES(?,?,'casa',?,?)", c.u.id, Date.now(), r.testo, r.azioni?.length ? JSON.stringify(r.azioni) : null); return { risposta: { id: Number(i.lastInsertRowid), chi: "casa", ts: Date.now(), testo: r.testo, extra: r.azioni || null } }; },
  "POST chat-pulisci": (c) => { fai("DELETE FROM chat WHERE uid=?", c.u.id); return { ok: true }; },
  "POST ai": async (c) => { capo(c); freno("ai:" + c.u.id, 15); await collegaAI(c.b); return { ok: true }; },

  "POST collega": async (c) => { puoCollegare(c); if (!cifraturaPronta) throw new Errore("Il server non è pronto a custodire le chiavi.", 503); freno("coll:" + c.u.id, 25); try { return await collega(conto(c), c.b, !!c.b.privato); } catch (e: any) { if (e?.dati?.quasi) return { ok: true, nota: e.message }; throw e; } },
  "POST scollega": async (c) => { puoCollegare(c); await M.spegniServizio(conto(c)); return { ok: true }; },
  "POST prova": (c) => { casaMia(c); c.b.attiva ? M.mettiProva() : M.togliProva(); return { ok: true }; },
  "POST alexa-dice": async (c) => { casaMia(c); freno("alexa:" + c.u.id, 30); await alexaDice(String(c.b.testo || "").slice(0, 400)); evento("alexa", "Alexa ha detto", c.b.testo); return { ok: true }; },
  "POST alexa-skill": (c) => { capo(c); const v = metaJ<any>("alexa_skill", {}); if (c.b.nuova || !v.id) { const s = nuovoId() + nuovoId(); scrivi("alexa_skill", { id: "dama-home", segreto: s }); return { id: "dama-home", segreto: s, base: M.origine() }; } return { id: v.id, segreto: v.segreto, base: M.origine() }; },

  "POST foto": async (c) => { freno("foto:" + c.u.id, 40); return { foto: await M.scattaFoto(String(c.b.id)) }; },
  "POST diretta": async (c) => { freno("dir:" + c.u.id, 200); return M.diretta(String(c.b.id)); },

  "POST casa": (c) => { capo(c); const v = casa(), n: any = { ...v }; if (c.b.nome != null) n.nome = String(c.b.nome).trim().slice(0, 40) || "Casa"; if (c.b.lat != null) { const a = Number(c.b.lat), o = Number(c.b.lon); if (!(Math.abs(a) <= 90 && Math.abs(o) <= 180)) throw new Errore("Posizione non valida."); n.lat = a; n.lon = o; n.citta = String(c.b.citta || "La mia posizione").slice(0, 60); } if (c.b.prezzo != null) n.prezzo = Math.max(0, Math.min(5, Number(String(c.b.prezzo).replace(",", ".")) || 0)); scrivi("casa", n); cambiato(); meteo().then(cambiato).catch(() => {}); return { ok: true }; },
  "GET citta": async (c) => { freno("citta:" + c.u.id, 40); const q = (c.url.searchParams.get("q") || "").trim(); return { citta: q.length > 1 ? await cercaCitta(q) : [] }; },
  "POST opzioni": (c) => { casaMia(c); const o = metaJ<any>("opzioni", {}); for (const k of ["guardiaNotte", "alexaCitofono", "alexaAllarme", "presenza"]) if (k in c.b) o[k] = !!c.b[k]; scrivi("opzioni", o); if (c.b.sceneModo) scrivi("scene_modo", { ...metaJ<any>("scene_modo", {}), ...c.b.sceneModo }); cambiato(); return { ok: true }; },
  "POST stanze": (c) => { casaMia(c); (Array.isArray(c.b.ordine) ? c.b.ordine : []).forEach((n: string, i: number) => fai("UPDATE stanze SET ordine=? WHERE nome=?", i, String(n))); cambiato(); return { ok: true }; },

  "POST invito": (c) => { capo(c); if (quantePersone() >= MAX_PERSONE) throw new Errore(`In famiglia siete già ${MAX_PERSONE}: è il massimo.`, 409); const r = ["famiglia", "ospite", "capo"].includes(c.b.ruolo) ? c.b.ruolo : "famiglia", k = codice(); fai("INSERT INTO inviti(h,ruolo,scade,da) VALUES(?,?,?,?)", sha(k), r, Date.now() + 7 * GIORNO, c.u.nome); return { codice: k.slice(0, 4) + "-" + k.slice(4), link: `${M.origine()}/#invito/${k}`, ruolo: r }; },
  "POST persona": (c) => { capo(c); const p = una("SELECT * FROM utenti WHERE id=?", String(c.b.id)); if (!p) throw new Errore("Persona non trovata.", 404); if (p.id === c.u.id) throw new Errore("Non puoi cambiare te stesso da qui."); if (c.b.ruolo && ["capo", "famiglia", "ospite"].includes(c.b.ruolo)) fai("UPDATE utenti SET ruolo=? WHERE id=?", c.b.ruolo, p.id); if ("attivo" in c.b) { fai("UPDATE utenti SET attivo=? WHERE id=?", c.b.attivo ? 1 : 0, p.id); if (!c.b.attivo) { fai("DELETE FROM sessioni WHERE uid=?", p.id); fai("DELETE FROM push WHERE uid=?", p.id); } } cambiato(); return { ok: true }; },
  "POST io": async (c) => { if (c.b.nome) fai("UPDATE utenti SET nome=? WHERE id=?", String(c.b.nome).trim().slice(0, 40), c.u.id); if (COLORI.includes(c.b.colore)) fai("UPDATE utenti SET colore=? WHERE id=?", c.b.colore, c.u.id); if (c.b.nuova) { freno("pw:" + c.u.id, 8); const r = una("SELECT pw FROM utenti WHERE id=?", c.u.id); if (!(await Bun.password.verify(String(c.b.vecchia || ""), r.pw))) throw new Errore("La password attuale non è giusta."); const no = passwordOk(String(c.b.nuova), c.u.id); if (no) throw new Errore(no); fai("UPDATE utenti SET pw=? WHERE id=?", await Bun.password.hash(String(c.b.nuova)), c.u.id); for (const s of tutte("SELECT h FROM sessioni WHERE uid=? AND h<>?", c.u.id, sha(cookie(c.req)))) chiudi(s.h); } cambiato(); return { ok: true }; },
  "POST elimina": async (c) => { // le notifiche, i telefoni, i messaggi, le foto, le note e gli account personali se ne vanno subito
    freno("pw:" + c.u.id, 8); if (!(await Bun.password.verify(String(c.b.password || ""), una("SELECT pw FROM utenti WHERE id=?", c.u.id).pw).catch(() => false))) throw new Errore("La password non è giusta.");
    const altri = tutte("SELECT id,ruolo FROM utenti WHERE attivo=1 AND id<>? AND ruolo<>'ospite' ORDER BY creato", c.u.id), esce = { "Set-Cookie": `${BISCOTTO}=; Path=/; Max-Age=0; HttpOnly; SameSite=Lax` };
    if (!altri.length && c.u.ruolo !== "ospite") return json({ ok: true, casa: true }, 200, esce); // era l'ultima persona di casa: la porta d'ingresso cancella la casa intera
    await dimenticaPersona(c.u); if (c.u.ruolo === "capo" && !altri.some((x) => x.ruolo === "capo")) { fai("UPDATE utenti SET ruolo='capo' WHERE id=?", altri[0].id); M.notifica("Ora sei capofamiglia", "Chi lo era prima ha eliminato il suo account.", { uid: altri[0].id, url: "/#famiglia" }).catch(() => {}); }
    evento("casa", "Una persona ha eliminato il suo account"); cambiato(); return json({ ok: true }, 200, esce); },
  "GET siri-dati": (c) => ({ indirizzo: `${M.origine()}/api/siri`, chiave: siriDi(c.u.id) }),
  "POST siri-nuova": (c) => { fai("UPDATE utenti SET siri=? WHERE id=?", nuovoId() + nuovoId(), c.u.id); return { indirizzo: `${M.origine()}/api/siri`, chiave: siriDi(c.u.id) }; },
  "GET push": () => ({ chiave: M.chiaviPush().pub }),
  "POST push": (c) => { const s = c.b.sub; if (c.b.togli) { fai("DELETE FROM push WHERE endpoint=?", String(c.b.endpoint || "")); cambiato(); return { ok: true }; } if (!/^https:\/\//.test(s?.endpoint || "") || !s.keys?.p256dh || !s.keys?.auth) throw new Errore("Notifiche non valide."); const h = sha(cookie(c.req)); if (una("SELECT 1 FROM push WHERE endpoint=? AND uid=? AND h=? AND auth=?", s.endpoint, c.u.id, h, s.keys.auth)) return { ok: true }; fai("INSERT INTO push(endpoint,uid,p256dh,auth,creata,h) VALUES(?,?,?,?,?,?) ON CONFLICT(endpoint) DO UPDATE SET uid=excluded.uid,p256dh=excluded.p256dh,auth=excluded.auth,h=excluded.h", s.endpoint, c.u.id, s.keys.p256dh, s.keys.auth, Date.now(), h); cambiato(); return { ok: true }; },
  "POST push-prova": async (c) => ({ inviate: await M.notifica("Dama Home", "Le notifiche funzionano. Ti avviso io se succede qualcosa.", { uid: c.u.id }) }),
  "GET copia": (c) => { capo(c); const o = { app: "Dama Home", versione: VERSIONE, quando: new Date().toISOString(), casa: casa(), stanze: tutte("SELECT * FROM stanze"), dispositivi: dispositivi(true).map(({ stato, comandi, ...d }) => d), scene: scene(), automazioni: regole(), voci: tutte("SELECT * FROM voci").map((v) => ({ ...v, dati: J(v.dati, {}) })), animali: copiaAnimali(), memoria: tutte("SELECT * FROM memoria"), eventi: tutte("SELECT * FROM eventi ORDER BY id DESC LIMIT 2000") }; return new Response(JSON.stringify(o, null, 1), { headers: { ...SIC, "Content-Type": "application/json", "Content-Disposition": `attachment; filename="dama-home-${giornoRoma()}.json"` } }); },
  "POST esci": (c) => { chiudi(sha(cookie(c.req))); return json({ ok: true }, 200, { "Set-Cookie": `${BISCOTTO}=; Path=/; Max-Age=0; HttpOnly; SameSite=Lax` }); },
};
/** Toglie dalla casa tutto quello che è di una persona. Le cose comuni (spesa, faccende, scadenze, contatti, ricordi) restano, senza il suo nome. */
async function dimenticaPersona(u: U) {
  for (const s of tutte("SELECT id FROM servizi")) if (dono(s.id) === u.id) await M.spegniServizio(s.id).catch(() => {});
  const stanze = tutte("SELECT DISTINCT stanza FROM messaggi").map((r) => r.stanza as string).filter((s) => s.split("+").includes(u.id)), foto = [una("SELECT foto FROM utenti WHERE id=?", u.id)?.foto, ...tutte("SELECT foto FROM messaggi WHERE foto IS NOT NULL AND uid=?", u.id).map((r) => r.foto), ...stanze.flatMap((s) => tutte("SELECT foto FROM messaggi WHERE foto IS NOT NULL AND stanza=?", s).map((r) => r.foto))];
  const omonimo = !!una("SELECT 1 FROM utenti WHERE nome=? AND id<>?", u.nome, u.id), nome = new RegExp(`(?<![\\p{L}\\p{N}])${u.nome.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\p{L}\\p{N}])`, "gu");
  db.transaction(() => {
    fai("DELETE FROM messaggi WHERE uid=?", u.id); for (const s of stanze) { fai("DELETE FROM messaggi WHERE stanza=?", s); fai("DELETE FROM letti WHERE stanza=?", s); }
    for (const t of ["sessioni", "push", "letti", "chat", "alexa", "eventi"]) fai(`DELETE FROM ${t} WHERE uid=?`, u.id); for (const k of ["colori:", "apple:"]) fai("DELETE FROM meta WHERE k=?", k + u.id);
    fai("DELETE FROM voci WHERE uid=? AND (privata=1 OR tipo IN ('nota','bacheca','ricordo'))", u.id); fai("UPDATE voci SET da='', uid='' WHERE uid=?", u.id);
    for (const v of tutte("SELECT id,da,dati FROM voci")) { const d = J<any>(v.dati, {}), prima = JSON.stringify(d); if (d.per === u.id) { fai("DELETE FROM voci WHERE id=?", v.id); continue; } if (!omonimo) { if (d.chi === u.nome) delete d.chi; if (Array.isArray(d.turni)) { d.turni = d.turni.filter((x: string) => x !== u.nome); if (d.turni.length < 2) delete d.turni; } if (v.da === u.nome) fai("UPDATE voci SET da='' WHERE id=?", v.id); } const dopo = JSON.stringify(d); if (dopo !== prima) fai("UPDATE voci SET dati=? WHERE id=?", dopo, v.id); }
    if (!omonimo) { fai("UPDATE memoria SET da='' WHERE da=?", u.nome); fai("DELETE FROM inviti WHERE da=?", u.nome); for (const e of tutte("SELECT id,titolo,testo FROM eventi WHERE instr(titolo,?) OR instr(testo,?)", u.nome, u.nome)) fai("UPDATE eventi SET titolo=?, testo=? WHERE id=?", e.titolo.replace(nome, "una persona"), e.testo.replace(nome, "una persona"), e.id); }
    dimenticaNegliAnimali(u.id); fai("DELETE FROM utenti WHERE id=?", u.id);
  })();
  I.dimentica(u.id); LEG.dimentica(u.id); for (const f of foto) viaMedia(f); invia({ messaggio: "tutti" });
}
const siriDi = (uid: string) => { let s = una("SELECT siri FROM utenti WHERE id=?", uid)?.siri; if (!s) { s = nuovoId() + nuovoId(); fai("UPDATE utenti SET siri=? WHERE id=?", s, uid); } return s as string; };
function voce(d: any) { const o: any = {}; for (const k of ["nome", "note", "categoria", "chi", "telefono", "quantita", "luogo", "colore", "per"]) if (k in d) o[k] = String(d[k] ?? "").trim().slice(0, k === "note" ? 4000 : k === "nome" ? 400 : 80); if ("ora" in d) o.ora = /^([01]\d|2[0-3]):[0-5]\d$/.test(d.ora || "") ? d.ora : undefined; if ("fissata" in d) o.fissata = !!d.fissata; if ("data" in d) o.data = /^\d{4}-\d\d-\d\d$/.test(d.data || "") ? d.data : undefined; if ("importo" in d) o.importo = d.importo === "" || d.importo == null ? undefined : Math.round(Number(String(d.importo).replace(",", ".")) * 100) / 100 || undefined; if ("ogni" in d) o.ogni = ["", "giorno", "settimana", "2settimane", "mese", "2mesi", "3mesi", "6mesi", "anno"].includes(d.ogni) ? d.ogni || undefined : undefined; if ("gruppo" in d) { const g = String(d.gruppo || "").trim(), x = /(?:https?:\/\/)?(chat\.whatsapp\.com\/(?:invite\/)?[A-Za-z0-9_-]{10,60})/i.exec(g); if (g && !x) throw new Errore("Incolla il link d'invito del gruppo WhatsApp."); o.gruppo = x ? "https://" + x[1] : undefined; } if (Array.isArray(d.turni)) o.turni = d.turni.map(String).slice(0, 10); if ("pagata" in d) o.pagata = !!d.pagata; return o; }

async function api(req: Request, url: URL, ip: string): Promise<Response> {
  const via = url.pathname.slice(5), POST = req.method === "POST";
  if (POST && Number(req.headers.get("content-length") || 0) > (/^(carica|ascolta)$/.test(via) ? 9_000_000 : 200_000)) throw new Errore("Richiesta troppo grande.", 413);
  if (via === "siri") return siri(req, url, ip);
  // chiamate dall'app soltanto: un altro sito non può usare la sessione
  if (POST && req.headers.get("x-dama") !== "1") throw new Errore("Richiesta non valida.", 403);
  if (POST && (via === "carica" || via === "ascolta")) return file(req, via, chi(req));
  const b = POST ? await req.json().catch(() => ({})) : {};
  if (via === "insieme" || via.startsWith("insieme/")) {
    const io = chi(req); let r: any;
    try { r = await I.rispondi("/api/" + via, req.method, b, io && { uid: io.id, h: sha(cookie(req)), capo: io.ruolo === "capo" }, ip, req.headers.get("x-indirizzo") || ""); } catch (e: any) { throw e.stato ? new Errore(e.message, e.stato) : e; }
    if (r) return json(r); throw new Errore("Percorso non disponibile.", 404);
  }
  if (via === "legame" || via.startsWith("legame/")) {
    const io = chi(req); let r: any; // «stelvio» non è nessuna delle persone: i dispositivi «solo miei» non li vede
    try { r = await CHI.run("stelvio", () => LEG.rispondi("/api/" + via, req.method, b, io && { uid: io.id }, /^Bearer (\S{20,200})$/.exec(req.headers.get("authorization") || "")?.[1])); } catch (e: any) { throw e.stato ? new Errore(e.message, e.stato) : e; }
    if (r) return json(r); throw new Errore("Percorso non disponibile.", 404);
  }
  if (via === "inizio") return json({ primo: primo(), nome: casa().nome, versione: VERSIONE, build: BUILD, io: chi(req) });
  if (POST && via === "entra") {
    const l = String(b.login || "").trim().toLowerCase(), k = "in:" + l + telefonoNoto(l, b.tel); freno("ip:" + ip, 40); freno(k, 10); // chi insiste con le password di un altro non lo chiude fuori dai suoi telefoni
    const r = una("SELECT * FROM utenti WHERE login=? AND attivo=1", l), ok = await Bun.password.verify(String(b.password || ""), r?.pw || FINTA).catch(() => false);
    if (!r || !ok) throw new Errore("Nome utente o password non corretti.", 401);
    azzera(k); return json({ io: pubblico(r) }, 200, { "Set-Cookie": entra(r.id, req, b.tel) });
  }
  if (POST && via === "iscriviti") {
    freno("isc:" + ip, 15); freno("isc*", 200);
    const nome = String(b.nome || "").trim().slice(0, 40), login = String(b.login || "").trim().toLowerCase(), pw = String(b.password || ""), k = pulisci(b.codice);
    if (nome.length < 2) throw new Errore("Scrivi il tuo nome."); if (!/^[a-z0-9._-]{3,30}$/.test(login)) throw new Errore("Il nome utente deve avere da 3 a 30 lettere o numeri, senza spazi."); if (pw.length < 8) throw new Errore("La password deve avere almeno 8 caratteri.");
    let ruolo = "";
    if (primo()) { const h = env.CODICE_CASA_HASH || (SU_RAILWAY ? "" : sha("PROVA")); if (!h || sha(k) !== h) throw new Errore("Il codice di attivazione non è giusto.", 401); ruolo = "capo"; }
    else { if (quantePersone() >= MAX_PERSONE) throw new Errore(`In questa famiglia ci sono già ${MAX_PERSONE} persone.`, 409); const i = una("SELECT * FROM inviti WHERE h=? AND scade>?", sha(k), Date.now()); if (!i) throw new Errore("Questo codice di invito non è valido o è scaduto.", 401); ruolo = i.ruolo; }
    const no = passwordOk(pw, "", nome, login); if (no) throw new Errore(no);
    if (una("SELECT 1 FROM utenti WHERE login=?", login)) throw new Errore("Questo nome utente è già usato: scegline un altro.");
    const pwh = await Bun.password.hash(pw), id = nuovoId();
    db.transaction(() => { fai("INSERT INTO utenti(id,login,nome,pw,ruolo,creato,visto,colore) VALUES(?,?,?,?,?,?,?,?)", id, login, nome, pwh, ruolo, Date.now(), Date.now(), COLORI[una<{ n: number }>("SELECT COUNT(*) n FROM utenti")!.n % COLORI.length]); fai("DELETE FROM inviti WHERE h=?", sha(k)); })();
    evento("casa", `${nome} ora fa parte di Dama Home`); return json({ io: pubblico(una("SELECT * FROM utenti WHERE id=?", id)) }, 200, { "Set-Cookie": entra(id, req, b.tel) });
  }
  const u = chi(req); if (!u) throw new Errore("Accedi di nuovo.", 401);
  if (via.startsWith("media/")) { const f = via.slice(6); if (!/^[a-f0-9]{32}\.(jpg|png|webp)$/.test(f) || !existsSync(join(MEDIA, f)) || (u.ruolo === "ospite" && (una("SELECT 1 FROM messaggi WHERE foto=?", f) || una("SELECT 1 FROM animali WHERE foto=? AND ospiti=0", f) || una("SELECT 1 FROM animali_righe WHERE json_extract(dati,'$.foto')=?", f)))) return new Response("Non c'è", { status: 404, headers: SIC }); return new Response(Bun.file(join(MEDIA, f)), { headers: { ...SIC, "Cache-Control": "private, max-age=31536000, immutable" } }); }
  if (via === "flusso") return flusso(req);
  if (via.startsWith("ce/")) return CHI.run(u.id, () => fileCE(via));
  if (via === "foto-file") { const id = url.searchParams.get("id") || "", f = M.fileFoto(id); if (!CHI.run(u.id, () => dispositivo(id)) || !existsSync(f)) return new Response("Non c'è", { status: 404, headers: SIC }); return new Response(Bun.file(f), { headers: { ...SIC, "Content-Type": "image/jpeg", "Cache-Control": "private, max-age=31536000, immutable" } }); }
  const f = V[`${POST ? "POST" : "GET"} ${via}`]; if (!f) throw new Errore("Percorso non disponibile.", 404);
  const r = await CHI.run(u.id, () => f({ req, url, u, b, p: [] }));
  return r instanceof Response ? r : json(r);
}
const FINTA = await Bun.password.hash("nessuno-ha-questa-password");
/** Foto e messaggi vocali: arrivano così come sono, senza JSON. */
async function file(req: Request, via: string, u: U | null) {
  if (!u) throw new Errore("Accedi di nuovo.", 401); freno(via + ":" + u.id, 80);
  const b = new Uint8Array(await req.arrayBuffer()); if (b.length > 9_000_000) throw new Errore("Il file è troppo grande.", 413);
  if (via === "ascolta") return json({ testo: await ascolta(b) });
  const est = b[0] === 0xff && b[1] === 0xd8 ? "jpg" : b[0] === 0x89 && b[1] === 0x50 ? "png" : String.fromCharCode(...b.slice(8, 12)) === "WEBP" ? "webp" : ""; if (!est) throw new Errore("Usa una foto JPG o PNG.", 415);
  const n = createHash("sha256").update(b).update(nuovoId()).digest("hex").slice(0, 32) + "." + est; await Bun.write(join(MEDIA, n), b); return json({ foto: n });
}
async function fileCE(via: string) {
  const [, sn, nome] = via.split("/").map(decodeURIComponent); if (!/^[\w.-]+\.(m3u8|m4s|mp4)$/.test(nome || "")) throw new Errore("File non valido.", 404);
  const f = join(await M.cartellaCE(sn), nome); if (!existsSync(f)) return new Response("Attendi", { status: 404, headers: SIC });
  return new Response(await Bun.file(f).arrayBuffer(), { headers: { ...SIC, "Content-Type": nome.endsWith("m3u8") ? "application/vnd.apple.mpegurl" : "video/mp4", "Cache-Control": "no-store" } });
}

/* ---- Siri: un Comando Rapido manda la frase e legge la risposta ---- */
async function siri(req: Request, url: URL, ip: string) {
  const T = (s: string, c = 200) => new Response(s, { status: c, headers: { ...SIC, "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" } });
  freno("siri:" + ip, 120); let b: any = {}; const testo = await req.text().catch(() => ""); try { b = JSON.parse(testo); } catch { b = Object.fromEntries(new URLSearchParams(testo)); }
  const k = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "").trim() || String(b.chiave || "");
  const r = k.length > 15 ? una("SELECT * FROM utenti WHERE siri=? AND attivo=1", k) : null;
  if (!r) { freno("siri-no:" + ip, 12); return T("La chiave di Siri non è giusta. Apri Dama Home, impostazioni, Siri, e copiala di nuovo.", 401); }
  const frase = String(b.testo || b.frase || "").trim().slice(0, 500); if (!frase) return T("Dimmi pure.");
  return T((await CHI.run(r.id, () => rispondi(frase, pubblico(r), { ai: permessoAI(r.id), siri: true }))).testo.replace(/^• /gm, ""));
}

/* ---- Alexa: skill Smart Home privata, con accesso OAuth ---- */
const skill = () => metaJ<any>("alexa_skill", {});
const RITORNI = /^https:\/\/(layla\.amazon\.com|pitangui\.amazon\.com|alexa\.amazon\.co\.jp)\/(api\/skill\/link|spa\/skill\/account-linking-status\.html)/;
async function alexaVia(req: Request, url: URL, ip: string): Promise<Response> {
  if (url.pathname === "/alexa/entra") {
    const q = url.searchParams, s = skill(); if (!s.id || q.get("client_id") !== s.id || !RITORNI.test(q.get("redirect_uri") || "")) return pagina("Collegamento non valido", "Riapri la skill nell'app Alexa e tocca di nuovo «Attiva».", "/", 400);
    let err = "";
    if (req.method === "POST") {
      freno("ax:" + ip, 12); const f = new URLSearchParams(await req.text()), r = una("SELECT * FROM utenti WHERE login=? AND attivo=1 AND ruolo<>'ospite'", (f.get("login") || "").trim().toLowerCase());
      if (r && (await Bun.password.verify(f.get("password") || "", r.pw).catch(() => false))) { const c = nuovoId() + nuovoId(); fai("INSERT INTO alexa(h,tipo,uid,scade,dati) VALUES(?,'codice',?,?,?)", sha(c), r.id, Date.now() + 5 * MIN, q.get("redirect_uri")); return new Response(null, { status: 302, headers: { ...SIC, "Cross-Origin-Opener-Policy": "unsafe-none", Location: `${q.get("redirect_uri")}${q.get("redirect_uri")!.includes("?") ? "&" : "?"}${new URLSearchParams({ state: q.get("state") || "", code: c })}` } }); }
      err = "<p class='errore'>Nome utente o password non corretti.</p>";
    }
    return new Response(`<!doctype html><html lang="it"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Collega Alexa</title><link rel="stylesheet" href="/css/app.css?v=${BUILD}"><body class="foglio"><form class="foglio-in" method="post"><img src="/img/logo.svg" alt="" width="84" height="84"><h1>Collega Alexa</h1><p>Entra con il tuo accesso di Dama Home. Alexa potrà comandare i dispositivi e le scene.</p>${err}<label class="campo">Nome utente<input name="login" autocapitalize="none" autocomplete="username" required></label><label class="campo">Password<input name="password" type="password" autocomplete="current-password" required></label><button class="bot pieno">Permetti ad Alexa</button></form></body></html>`, { headers: { ...SIC, "Cross-Origin-Opener-Policy": "unsafe-none", "Content-Security-Policy": SIC["Content-Security-Policy"].replace("form-action 'self'", "form-action 'self' https://layla.amazon.com https://pitangui.amazon.com https://alexa.amazon.co.jp"), "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } });
  }
  if (url.pathname === "/alexa/token" && req.method === "POST") {
    freno("at:" + ip, 60); const f = new URLSearchParams(await req.text()), s = skill(), ba = Buffer.from((req.headers.get("authorization") || "").replace(/^Basic /i, ""), "base64").toString().split(":"), id = f.get("client_id") || ba[0], se = f.get("client_secret") || ba[1];
    if (!s.id || id !== s.id || se !== s.segreto) return json({ error: "invalid_client" }, 401);
    const g = f.get("grant_type"), r = g === "authorization_code" ? una("SELECT * FROM alexa WHERE h=? AND tipo='codice' AND scade>?", sha(f.get("code") || ""), Date.now()) : g === "refresh_token" ? una("SELECT * FROM alexa WHERE h=? AND tipo='rinnovo'", sha(f.get("refresh_token") || "")) : null;
    if (!r) return json({ error: "invalid_grant" }, 400);
    if (r.tipo === "codice") fai("DELETE FROM alexa WHERE h=?", r.h);
    const a = nuovoId() + nuovoId() + nuovoId(); fai("INSERT INTO alexa(h,tipo,uid,scade) VALUES(?,'accesso',?,?)", sha(a), r.uid, Date.now() + ORA);
    let rin = f.get("refresh_token"); if (!rin) { rin = nuovoId() + nuovoId() + nuovoId(); fai("INSERT INTO alexa(h,tipo,uid,scade) VALUES(?,'rinnovo',?,?)", sha(rin), r.uid, Date.now() + 3650 * GIORNO); const inf = J<any>(una("SELECT info FROM servizi WHERE id='alexa'")?.info, {}); M.salvaServizio("alexa", datiServizio("alexa") || {}, "ok", "", { ...inf, voce: true }); evento("sistema", "Alexa può comandare la casa"); }
    return json({ access_token: a, token_type: "bearer", expires_in: 3600, refresh_token: rin });
  }
  if (url.pathname === "/alexa/casa" && req.method === "POST") return json(await direttiva(await req.json()));
  return new Response("Non trovato", { status: 404, headers: SIC });
}
async function direttiva(b: any) {
  const d = b.directive || {}, h = d.header || {}, tok = d.endpoint?.scope?.token || d.payload?.scope?.token || d.payload?.grantee?.token || "";
  const risp = (namespace: string, name: string, payload: any = {}, x: any = {}) => ({ event: { header: { namespace, name, messageId: crypto.randomUUID(), payloadVersion: "3", ...(h.correlationToken ? { correlationToken: h.correlationToken } : {}) }, ...(d.endpoint ? { endpoint: { endpointId: d.endpoint.endpointId } } : {}), payload }, ...x });
  const err = (type: string, message: string) => risp("Alexa", "ErrorResponse", { type, message });
  const a = una("SELECT * FROM alexa WHERE h=? AND tipo='accesso' AND scade>?", sha(tok), Date.now()), r = a && una("SELECT * FROM utenti WHERE id=? AND attivo=1", a.uid);
  if (h.namespace === "Alexa.Authorization") return r ? risp("Alexa.Authorization", "AcceptGrant.Response") : risp("Alexa.Authorization", "ErrorResponse", { type: "ACCEPT_GRANT_FAILED", message: "Accesso scaduto" });
  if (!r) return err("INVALID_AUTHORIZATION_CREDENTIAL", "Accesso scaduto");
  const chi_ = `${r.nome} (Alexa)`;
  if (h.namespace === "Alexa.Discovery") return { event: { header: { namespace: "Alexa.Discovery", name: "Discover.Response", messageId: crypto.randomUUID(), payloadVersion: "3" }, payload: { endpoints: scopri(dispositivi(), scene()) } } };
  const eid = d.endpoint?.endpointId || "";
  if (h.namespace === "Alexa.SceneController") { const s = scene().find((x) => codifica("scena:" + x.id) === eid); if (!s) return err("NO_SUCH_ENDPOINT", "Scena non trovata"); await avviaScena(s.id, chi_); return risp("Alexa.SceneController", "ActivationStarted", { cause: { type: "VOICE_INTERACTION" }, timestamp: new Date().toISOString() }, { context: {} }); }
  let x = dispositivi().find((y) => codifica(y.id) === eid); if (!x) return err("NO_SUCH_ENDPOINT", "Dispositivo non trovato");
  if (h.name === "ReportState") return risp("Alexa", "StateReport", {}, { context: { properties: proprieta(x) } });
  const m = daDirettiva(h, d.payload || {}, x); if (!m) return err("INVALID_DIRECTIVE", "Comando non previsto");
  // porte e cancelli non si aprono con la voce: chiunque potrebbe farlo da fuori
  if (/serratura|cancello/.test(x.tipo) && m.v !== false) return err("NOT_SUPPORTED_IN_CURRENT_MODE", "Le aperture si fanno solo dall'app");
  try { x = await comanda(x.id, m.k, m.v, { chi: chi_ }); } catch (e: any) { return err(e?.codice === 409 ? "ENDPOINT_UNREACHABLE" : e?.codice === 428 ? "NOT_SUPPORTED_IN_CURRENT_MODE" : "INTERNAL_ERROR", e?.message || "Errore"); }
  return risp("Alexa", "Response", {}, { context: { properties: proprieta(x) } });
}

/* ================= ponte di casa e Centrale delle app ================= */
async function ponte(req: Request, p: string, ip: string) {
  if (req.method !== "POST") throw new Errore("Metodo non previsto.", 405); if (Number(req.headers.get("content-length") || 0) > 300_000) throw new Errore("Troppi dati.", 413);
  const b: any = await req.json().catch(() => ({}));
  if (p === "/ponte/abbina") { freno("ponte:" + ip, 12); const t = await M.abbinaPonte(pulisci(b.codice), String(b.nome || "Computer di casa")); if (!t) throw new Errore("Questo codice non è valido o è scaduto: prendine uno nuovo dall'app.", 401); return json({ token: t }); }
  const x = M.pontePerToken((req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "")); if (!x) { freno("ponte-no:" + ip, 60); throw new Errore("Ponte non riconosciuto.", 401); }
  return json(await x.giro(b));
}
function mioCartellino() { // per la Centrale delle app dentro Stelvio: solo numeri
  const n = (q: string, ...a: any[]) => Number(una<{ n: number }>(q, ...a)?.n || 0), g = Date.now() - GIORNO, l = M.copie(); errori = errori.filter((x) => x > g);
  return { app: "home", versione: VERSIONE, avviato: AVVIATO, indirizzo: I.indirizzi().vero, archivio: n("SELECT 1 n") === 1, sincronia: 10, profili: quantePersone(), maxProfili: MAX_PERSONE, attivi24h: n("SELECT COUNT(*) n FROM utenti WHERE visto>?", g), ultimaAttivita: n("SELECT MAX(ts) n FROM eventi"),
    fa: [["Dispositivi collegati", n("SELECT COUNT(*) n FROM dispositivi WHERE servizio<>'prova' AND online=1")], ["Dispositivi spenti o scollegati", n("SELECT COUNT(*) n FROM dispositivi WHERE servizio<>'prova' AND online=0")], ["Account collegati", n("SELECT COUNT(*) n FROM servizi WHERE stato<>'attesa'")], ["Automazioni attive", n("SELECT COUNT(*) n FROM regole WHERE attiva=1")], ["Cose successe in casa, 24 ore", n("SELECT COUNT(*) n FROM eventi WHERE ts>?", g)], ["Messaggi in famiglia, 24 ore", n("SELECT COUNT(*) n FROM messaggi WHERE ts>?", g)], ["Animali con la scheda", n("SELECT COUNT(*) n FROM animali")]], errori24h: errori.length, ultimaCopia: l.at(-1) || null, copie: l.length };
}
let errori: number[] = [];
/** La porta di servizio: la apre solo la porta d'ingresso (server.ts), con un segreto che cambia a ogni avvio. */
async function servizio(req: Request, cosa: string) {
  const s = env.INTERNO || ""; if (s.length < 20 || req.headers.get("x-interno") !== s) throw new Errore("Non trovato", 404); const b: any = req.method === "POST" ? await req.json().catch(() => ({})) : {};
  if (cosa === "cartellino") return json({ ...mioCartellino(), ...oggiQui() });
  if (cosa === "copia") return json({ copia: M.copia(true) });
  if (cosa === "novita") { invia({ gruppo: 1 }); return json({ ok: true }); }
  if (cosa === "avviso") { const c = una("SELECT 1 FROM utenti WHERE id=? AND attivo=1", String(b.uid || "")); if (c) M.notifica(String(b.titolo || "Dama Group"), String(b.testo || ""), { uid: String(b.uid), url: "/#altro", tag: "gruppo" }).catch(() => {}); return json({ trovato: !!c }); }
  throw new Errore("Non trovato", 404);
}
/** per l'app Dama Group: la giornata in numeri e quello che aspetta qualcuno. Mai nomi, mai cose private. */
function oggiQui() {
  const n = (q: string, ...a: any[]) => Number(una<{ n: number }>(q, ...a)?.n || 0), g = giornoRoma(), da = Date.now() - (minuti(oraRoma()) + 1) * MIN; // dalla mezzanotte
  const v = tutte("SELECT tipo,dati FROM voci WHERE fatto=0 AND privata=0").map((r) => ({ t: r.tipo, d: J<any>(r.dati, {}).data || "" })), acc = dispositivi(true).filter((d) => d.servizio !== "prova" && d.online && d.stato?.acceso === true).length;
  return {
    oggi: [["Dispositivi accesi adesso", acc], ["Cose successe oggi", n("SELECT COUNT(*) n FROM eventi WHERE ts>?", da)], ["Messaggi in famiglia oggi", n("SELECT COUNT(*) n FROM messaggi WHERE ts>? AND via=0", da)], ["Da comprare", v.filter((x) => x.t === "spesa").length], ["Da fare oggi", v.filter((x) => x.t !== "spesa" && x.d === g).length], ["Per gli animali oggi", daAccudire()]],
    fare: [["Account da controllare", n("SELECT COUNT(*) n FROM servizi WHERE stato='errore'"), "/#account"], ["Dispositivi scollegati", n("SELECT COUNT(*) n FROM dispositivi WHERE servizio<>'prova' AND online=0 AND nascosto=0"), "/#dispositivi"], ["Cose in ritardo", v.filter((x) => x.d && x.d < g).length, "/#gestione"], ["Password da ripristinare", n("SELECT COUNT(*) n FROM in_richieste WHERE email<>'' AND codice=''"), "/#dimenticati"]].filter((x) => x[1]),
  };
}

/* ================= avvio ================= */
const STATO_KEY = env.STATUS_KEY || "";
const server = Bun.serve({
  port: PORTA, hostname: env.INDIRIZZO_RETE || "0.0.0.0", idleTimeout: 120,
  async fetch(req, srv) {
    const url = new URL(req.url), p = url.pathname, ip = (req.headers.get("x-real-ip") || req.headers.get("x-forwarded-for") || srv.requestIP(req)?.address || "?").split(",")[0].trim();
    try {
      if (p === "/health") return json({ ok: true, app: "Dama Home", versione: VERSIONE, build: BUILD, archivio: !!una("SELECT 1"), sincronia: 10 });
      if (p.startsWith("/interno/")) return await servizio(req, p.slice(9));
      if (p === "/api/centrale") return await cartellino(req, env.CENTRALE_KEY, mioCartellino, () => M.copia(true));
      if (p.startsWith("/ponte/")) { srv.timeout(req, 60); return await ponte(req, p, ip); }
      if (p === "/version.json") return json({ version: BUILD, label: VERSIONE });
      if (p === "/api/resoconto") { if (!STATO_KEY || url.searchParams.get("k") !== STATO_KEY) throw new Errore("Non trovato", 404); const n = (q: string, ...a: any[]) => una<{ n: number }>(q, ...a)!.n; return json({ app: "Dama Home", versione: VERSIONE, acceso: Math.round((Date.now() - AVVIATO) / 60000) + " minuti", persone: n("SELECT COUNT(*) n FROM utenti WHERE attivo=1"), dispositivi: n("SELECT COUNT(*) n FROM dispositivi WHERE servizio<>'prova'"), scollegati: n("SELECT COUNT(*) n FROM dispositivi WHERE online=0 AND servizio<>'prova'"), servizi: M.elencoServizi().map((s) => ({ nome: s.nome, stato: s.stato, chiamate: s.chiamate })), automazioni: n("SELECT COUNT(*) n FROM regole WHERE attiva=1"), eventi24: n("SELECT COUNT(*) n FROM eventi WHERE ts>?", Date.now() - GIORNO), archivio: una("PRAGMA integrity_check")?.integrity_check }); }
      if (p.startsWith("/api/")) { if (p === "/api/flusso") srv.timeout(req, 0); if (/collega|chat|diretta|foto|siri|scena|ascolta|ponte|carica/.test(p)) srv.timeout(req, 150); return await api(req, url, ip); }
      if (p.startsWith("/alexa/")) return await alexaVia(req, url, ip);
      if (p.startsWith("/ganci/imou/") && req.method === "POST") { const ok = M.gancioImou(p.slice(12), await req.json().catch(() => ({}))); return new Response(ok ? "ok" : "no", { status: ok ? 200 : 404 }); }
      if (p === "/ganci/smartthings") { const q = url.searchParams; if (q.get("error") || !q.get("code")) return pagina("Collegamento annullato", "Samsung non ha dato il permesso. Puoi riprovare quando vuoi dalla pagina degli account.", "/#account", 400); await M.ritornoST(q.get("code")!, q.get("state") || ""); return pagina("SmartThings è collegato", "Adesso trovi i tuoi dispositivi Samsung insieme a tutti gli altri.", "/#account"); }
      if (req.method !== "GET" && req.method !== "HEAD") throw new Errore("Metodo non previsto.", 405);
      const f = FILE.get(p === "/" ? "/index.html" : normalize(p === "/favicon.ico" ? "/img/favicon.png" : /^\/apple-touch-icon(-precomposed)?\.png$/.test(p) ? "/img/apple-touch-icon.png" : p));
      if (!f) return p.includes(".") ? new Response("Non trovato", { status: 404, headers: SIC }) : new Response(null, { status: 302, headers: { Location: "/" } });
      if (p === "/ponte.py") return new Response(f.b.toString("utf8").replaceAll("__INDIRIZZO__", M.origine()), { headers: { ...SIC, "Content-Type": f.t, "Cache-Control": "no-store" } }); // dentro c'è l'indirizzo di adesso
      const fermo = url.searchParams.has("v") || p.startsWith("/font/"), hd: any = { ...SIC, "Content-Type": f.t, ETag: f.e, "Cache-Control": fermo ? "public, max-age=31536000, immutable" : "no-cache", Vary: "Accept-Encoding" };
      if (req.headers.get("if-none-match") === f.e) return new Response(null, { status: 304, headers: hd });
      if (f.gz && /\bgzip\b/.test(req.headers.get("accept-encoding") || "")) return new Response(f.gz as any, { headers: { ...hd, "Content-Encoding": "gzip" } });
      return new Response(f.b as any, { headers: hd });
    } catch (e: any) {
      if (e instanceof Errore) return p.startsWith("/ganci/") ? pagina("Non ci sono riuscito", esc(e.message), "/#account", e.codice) : json({ errore: e.message, ...(e.dati?.conferma ? { conferma: true } : {}) }, e.codice);
      errori.push(Date.now()); console.error("Errore", p, e); return json({ errore: "C'è stato un errore. Riprova tra poco." }, 500);
    }
  },
});
await avvia();
console.log(`Dama Home ${VERSIONE} (${BUILD}) su :${server.port} · persone ${una<{ n: number }>("SELECT COUNT(*) n FROM utenti")!.n} · cifratura ${cifraturaPronta ? "pronta" : "MANCANTE"}`);
for (const s of ["SIGTERM", "SIGINT"] as const) process.on(s, () => { try { db.exec("PRAGMA wal_checkpoint(TRUNCATE)"); db.close(); } catch {} process.exit(0); });
// se la porta d'ingresso muore di colpo, questa casa non resta accesa da sola
if (env.INDIRIZZO_RETE) { const padre = process.ppid; setInterval(() => { if (process.ppid !== padre) process.exit(0); }, 3000); }
