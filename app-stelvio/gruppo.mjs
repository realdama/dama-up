/* Dama Group dentro ogni app, lato server: lo stesso file in tutte le app (va con Bun e con Node).
   - Per l'app Dama Group, con la chiave GRUPPO_KEY: salute, numeri, copie, riavvio, dati della società, avvisi a tutti, scudo, segnalazioni.
   - Per chi usa l'app: dati della società, avviso, «Segnala un problema» e le risposte, persone bloccate, permesso per l'AI.
   - Tre pagine pubbliche, uguali a quelle dentro l'app: /privacy, /condizioni, /assistenza.
   Le tabelle iniziano tutte per gr_. Le segnalazioni restano nell'archivio di questa app: Dama Group le legge quando servono. */
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { readFileSync, statfsSync, statSync } from "node:fs";

const MIN = 60e3, ORA = 60 * MIN, GIORNO = 24 * ORA, AVVIO = Date.now();
const impronta = (s) => createHash("sha256").update(String(s)).digest();
const e = (s) => String(s ?? "").replace(/[&<>"']/g, (x) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[x]);
const NASCOSTI = /[\u0000-\u0009\u000b-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g; // tutti i segni invisibili, tranne l'a capo
const testo = (x, max) => String(x ?? "").replace(/\r\n?/g, "\n").replace(NASCOSTI, " ").replace(/\n{3,}/g, "\n\n").trim().slice(0, max);
const riga = (x, max) => testo(x, max * 2).replace(/\s+/g, " ").trim().slice(0, max);
const no = (t, stato = 400) => { throw Object.assign(new Error(t), { stato }); };
const file = (n) => { try { return readFileSync(new URL(n, import.meta.url)); } catch { return null; } };
const mega = (n) => Math.round(n / 1e4) / 100;

export const TIPI = { problema: "Un problema con l’app", contenuto: "Un contenuto da togliere", dati: "I miei dati o il mio account", idea: "Un’idea" };
const CAMPI = { nome: 80, titolare: 120, piva: 40, indirizzo: 160, email: 120, telefono: 40, sito: 160 };

/**
 * c.app, c.nome   sigla e nome dell'app
 * c.db            archivio SQLite (Bun o Node: serve prepare ed exec)
 * c.chiave        chiave del gruppo; senza chiave /api/gruppo non esiste
 * c.impronta      al posto della chiave basta la sua impronta sha256 (GRUPPO_HASH): si legge nel registro di avvio di Dama Group
 * c.dati          () => i numeri dell'app (lo stesso cartellino della Centrale: mai dati personali)
 * c.copia         async () => fa una copia di sicurezza
 * c.riavvia       () => riavvia l'app (facoltativo: di suo chiude il processo e l'hosting lo riaccende)
 * c.scudo         lo scudo dell'app (facoltativo)
 * c.archivi       file dell'archivio, per sapere quanto pesano; c.cartella = il disco dove stanno
 * c.avvisa        (titolo, testo) => avviso a chi gestisce l'app (facoltativo)
 * c.novita        () => qualcosa è cambiato: l'app lo dica ai telefoni aperti (facoltativo)
 * c.testi         i testi di questa app per privacy e condizioni (gruppo-testi.mjs)
 */
export function gruppo(c) {
  const { db } = c, uno = (q, ...a) => db.prepare(q).get(...a) ?? null, tutti = (q, ...a) => db.prepare(q).all(...a), fai = (q, ...a) => db.prepare(q).run(...a), T = c.testi || {};
  db.exec("CREATE TABLE IF NOT EXISTS gr_meta(k TEXT PRIMARY KEY, v TEXT NOT NULL)");
  db.exec("CREATE TABLE IF NOT EXISTS gr_segnalazioni(id TEXT PRIMARY KEY, uid TEXT NOT NULL DEFAULT '', nome TEXT NOT NULL DEFAULT '', tipo TEXT NOT NULL, testo TEXT NOT NULL, contatto TEXT NOT NULL DEFAULT '', dove TEXT NOT NULL DEFAULT '', cosa TEXT NOT NULL DEFAULT '', quando INTEGER NOT NULL, chiusa INTEGER NOT NULL DEFAULT 0, risposta TEXT NOT NULL DEFAULT '', risposto INTEGER NOT NULL DEFAULT 0, letta INTEGER NOT NULL DEFAULT 0)");
  db.exec("CREATE TABLE IF NOT EXISTS gr_bloccati(uid TEXT NOT NULL, chi TEXT NOT NULL, quando INTEGER NOT NULL, PRIMARY KEY(uid, chi))");
  db.exec("CREATE TABLE IF NOT EXISTS gr_consensi(uid TEXT NOT NULL, cosa TEXT NOT NULL, quando INTEGER NOT NULL, PRIMARY KEY(uid, cosa))");
  const leggi = (k, d) => { const r = uno("SELECT v FROM gr_meta WHERE k=?", k); if (!r) return d; try { return JSON.parse(r.v); } catch { return d; } };
  const scrivi = (k, v) => fai("INSERT INTO gr_meta(k,v) VALUES(?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v", k, JSON.stringify(v));
  const forte = leggi("scudo", 0); if (forte > Date.now()) c.scudo?.forte?.(forte);
  const STEMMA = file("./gruppo.svg"), PEZZO = file("./gruppo.js"), segno = (b) => (b ? '"' + createHash("sha256").update(b).digest("hex").slice(0, 16) + '"' : ""), ETAG = { "/gruppo.svg": segno(STEMMA), "/gruppo.js": segno(PEZZO) };
  const freno = new Map(), troppe = (k, max, ms) => { const t = Date.now(), r = freno.get(k); if (freno.size > 5000) freno.clear(); if (!r || r.fino < t) { freno.set(k, { n: 1, fino: t + ms }); return false; } return ++r.n > max; };

  const societa = () => ({ nome: "Dama Group", ...leggi("societa", {}) });
  const avviso = () => { const a = leggi("avviso", null); return a && a.fino > Date.now() ? a : null; };
  const pubblica = () => { const s = societa(); return Object.fromEntries(Object.keys(CAMPI).map((k) => [k, s[k] || ""])); };
  const mia = (r) => ({ id: r.id, tipo: r.tipo, testo: r.testo, quando: r.quando, chiusa: !!r.chiusa, risposta: r.risposta, risposto: r.risposto, letta: !!r.letta });

  /** chi ha bloccato uid: i messaggi di quelle persone non gli si mostrano e non gli mandano avvisi */
  const bloccati = (uid) => tutti("SELECT chi FROM gr_bloccati WHERE uid=?", String(uid)).map((r) => r.chi);
  /** uid ha detto sì a questa cosa? (per esempio "ai": mandare quello che scrive a un servizio di intelligenza artificiale) */
  const consenso = (uid, cosa) => !!uno("SELECT 1 AS n FROM gr_consensi WHERE uid=? AND cosa=?", String(uid), String(cosa));

  function salute() {
    const o = { memoria: mega(process.memoryUsage().rss), accesa: Date.now() - AVVIO };
    let n = 0; for (const f of c.archivi || []) for (const x of [f, f + "-wal"]) try { n += statSync(x).size; } catch {} if (n) o.archivio = mega(n);
    if (c.cartella) try { const d = statfsSync(c.cartella); o.disco = { usato: mega((d.blocks - d.bavail) * d.bsize), totale: mega(d.blocks * d.bsize) }; } catch {}
    return o;
  }
  async function stato() {
    let d = {}, errore; try { d = await c.dati(); } catch (x) { errore = String(x?.message || x).slice(0, 160); }
    const s = uno("SELECT COUNT(*) AS n, MAX(quando) AS u FROM gr_segnalazioni WHERE chiusa=0");
    return { ok: !errore, ...(errore ? { errore } : {}), ...d, gruppo: 1, app: c.app, nome: c.nome, salute: salute(), scudo: c.scudo?.conto?.() || null, segnalazioni: { aperte: s.n, ultima: s.u || 0 }, societa: leggi("societa_v", ""), avviso: avviso()?.id || "", ora: Date.now() };
  }
  /** quello che chiede l'app Dama Group: qui la chiave è già stata controllata */
  async function comando(b) {
    switch (b?.azione) {
      case "copia": return { ok: true, copia: (await c.copia?.()) || null };
      case "riavvia": console.log("Riavvio chiesto da Dama Group"); setTimeout(() => (c.riavvia ? c.riavvia() : process.exit(1)), 600); return { ok: true };
      case "societa": { const v = {}; for (const [k, m] of Object.entries(CAMPI)) { const x = riga(b.dati?.[k], m); if (x) v[k] = x; } scrivi("societa", v); scrivi("societa_v", String(b.versione || "").slice(0, 40)); c.novita?.(); return { ok: true }; }
      case "avviso": { const t = testo(b.testo, 400), tit = riga(b.titolo, 80); if (!t && !tit) no("L’avviso è vuoto"); scrivi("avviso", { id: riga(b.id, 40) || randomBytes(6).toString("hex"), titolo: tit, testo: t, tono: b.tono === "importante" ? "importante" : "info", dal: Date.now(), fino: Math.min(Number(b.fino) || Date.now() + GIORNO, Date.now() + 60 * GIORNO) }); c.novita?.(); return { ok: true }; }
      case "avviso-via": fai("DELETE FROM gr_meta WHERE k='avviso'"); c.novita?.(); return { ok: true };
      case "scudo": { if (!c.scudo?.forte) no("Qui lo scudo forte non c’è"); const f = c.scudo.forte(Number(b.fino) || 0); scrivi("scudo", f); return { ok: true, forte: f }; }
      case "segnalazione": {
        const r = uno("SELECT * FROM gr_segnalazioni WHERE id=?", String(b.id || "")); if (!r) no("Questa segnalazione non c’è più", 404); const t = testo(b.risposta, 1000);
        if (t) fai("UPDATE gr_segnalazioni SET risposta=?, risposto=?, letta=0 WHERE id=?", t, Date.now(), r.id); if (b.chiudi !== undefined) fai("UPDATE gr_segnalazioni SET chiusa=? WHERE id=?", b.chiudi ? Date.now() : 0, r.id);
        if (b.cancella) fai("DELETE FROM gr_segnalazioni WHERE id=?", r.id); else if (t && r.uid) try { Promise.resolve(c.avvisaLui?.(r.uid, "Dama Group ti ha risposto", t)).catch(() => {}); } catch {} c.novita?.(); return { ok: true };
      }
    }
    no("Azione sconosciuta");
  }
  function segnala(b, chi, ip) {
    const t = testo(b?.testo, 1500); if (t.length < 3) no("Scrivi che cosa succede"); if (troppe("s:" + ip, 6, ORA) || troppe("s:*", 200, GIORNO)) no("Hai già mandato più segnalazioni: riprova tra un’ora", 429);
    fai("DELETE FROM gr_segnalazioni WHERE chiusa>0 AND chiusa<?", Date.now() - 180 * GIORNO); if (uno("SELECT COUNT(*) AS n FROM gr_segnalazioni").n >= 2000) no("Ci sono troppe segnalazioni aperte: scrivici per email", 429);
    const id = randomBytes(8).toString("hex"), tipo = b.tipo in TIPI ? b.tipo : "problema";
    fai("INSERT INTO gr_segnalazioni(id,uid,nome,tipo,testo,contatto,dove,cosa,quando) VALUES(?,?,?,?,?,?,?,?,?)", id, String(chi?.uid || ""), riga(chi?.nome || b.nome, 60), tipo, t, riga(b.contatto, 120), riga(b.dove, 80), testo(b.cosa, 600), Date.now());
    try { Promise.resolve(c.avvisa?.(tipo === "contenuto" ? "Contenuto segnalato" : "Nuova segnalazione", `${TIPI[tipo]}: ${t.slice(0, 120)}`)).catch(() => {}); } catch {} return { ok: true, id };
  }

  /* ================= pagine pubbliche ================= */
  const elenco = (l) => `<ul>${l.map((x) => (Array.isArray(x) ? `<li><b>${e(x[0])}</b>: ${e(x[1])}</li>` : `<li>${e(x)}</li>`)).join("")}</ul>`, p = (t) => `<p>${e(t)}</p>`;
  function chiSiamo(s) { const l = [s.titolare, s.indirizzo, s.piva && `P. IVA ${s.piva}`].filter(Boolean).join(", "); return l ? ` (${e(l)})` : ""; }
  function contatti(s) {
    const l = []; if (s.email) l.push(`email <a href="mailto:${e(s.email)}">${e(s.email)}</a>`); if (s.telefono) l.push(`telefono <a href="tel:${e(s.telefono.replace(/[^+\d]/g, ""))}">${e(s.telefono)}</a>`); if (/^https:\/\//.test(s.sito || "")) l.push(`sito <a href="${e(s.sito)}" rel="noopener">${e(s.sito.replace(/^https:\/\//, "").replace(/\/$/, ""))}</a>`);
    return l.join(", ");
  }
  const TESTI = {
    "/privacy": (s) => [`Privacy di ${c.nome}`, `<p>Qui trovi quali dati usa l’app, perché, e come puoi cancellarli. Ultimo aggiornamento: ${e(T.data || "23 dicembre 2026")}.</p>
<h2>Di chi è l’app</h2><p>${e(c.nome)} è un’app di proprietà di <b>${e(s.nome)}</b>${chiSiamo(s)}, che è anche il titolare del trattamento dei dati. Per ogni domanda sui tuoi dati ${contatti(s) ? `scrivi a ${e(s.nome)}: ${contatti(s)}, oppure usa` : "usa"} la pagina <a href="/assistenza">Assistenza</a>.</p>
<h2>I dati che usa</h2>${elenco(T.raccoglie || [])}
<h2>A che cosa servono</h2><p>Solo a far funzionare l’app che hai chiesto di usare. Non c’è pubblicità, non vendiamo i dati e non seguiamo quello che fai in altre app o in altri siti. Dove serve il tuo consenso, l’app te lo chiede prima, e puoi toglierlo quando vuoi.</p>
<h2>Chi li vede</h2>${p(T.vede || "Li vede solo chi usa l’app insieme a te e chi la gestisce.")}
<h2>Dove stanno</h2><p>I dati stanno sul server dell’app, ospitato da Railway${T.dove ? " " + e(T.dove) : " negli Stati Uniti"}. Il collegamento è cifrato. PIN e password non si possono leggere: il server ne conserva solo un’impronta. Ogni giorno si fa una copia di sicurezza.</p>
<h2>Servizi esterni</h2>${T.terzi?.length ? `<p>${e(T.terziPrima || "Alcune funzioni usano un servizio esterno. Riceve solo quello che serve, e solo quando usi quella funzione:")}</p>${elenco(T.terzi)}` : "<p>L’app non manda i tuoi dati ad altri servizi.</p>"}
<h2>Per quanto tempo</h2>${p(T.durata || "I dati restano finché usi l’app. Quando elimini il tuo account vengono cancellati subito; dalle copie di sicurezza spariscono da soli entro un mese.")}
<h2>I tuoi diritti</h2><p>Puoi chiedere di vedere, correggere, ricevere o cancellare i tuoi dati, e puoi opporti al loro uso. Per cancellare tutto apri ${e(T.elimina || "il Profilo e tocca «Elimina il mio account»")}. Se pensi che qualcosa non vada puoi rivolgerti anche al Garante per la protezione dei dati personali (garanteprivacy.it).</p>
<h2>Ragazzi</h2>${p(T.minori || "L’app non è pensata per chi ha meno di 14 anni.")}
<h2>Se cambia qualcosa</h2><p>Se cambiano i dati che usiamo, aggiorniamo questa pagina e lo diciamo dentro l’app.</p>`],
    "/condizioni": (s) => [`Condizioni d’uso di ${c.nome}`, `<p>Usando ${e(c.nome)} accetti queste regole, scritte apposta in poche righe. Ultimo aggiornamento: ${e(T.data || "23 dicembre 2026")}.</p>
<h2>Di chi è l’app</h2><p>${e(c.nome)} è di proprietà di <b>${e(s.nome)}</b>${chiSiamo(s)}. Nome, disegni, testi e programma appartengono a ${e(s.nome)} e non si possono copiare o rivendere senza il suo permesso. Quello che scrivi o carichi resta tuo.${T.marchi ? " " + e(T.marchi) : ""}</p>
<h2>Il tuo profilo</h2>${p(T.profilo || "Ogni persona ha il suo profilo. Tieni per te PIN e password: quello che si fa con il tuo profilo risulta fatto da te.")}
<h2>Rispetto per gli altri</h2><p>Non è ammesso nessun contenuto offensivo, violento, sessuale, falso o illegale, né dati e foto di altri senza il loro permesso. Non c’è tolleranza per chi insulta o disturba: il contenuto viene tolto e il profilo può essere chiuso.</p>
<h2>Segnalare</h2><p>Ogni contenuto o comportamento sbagliato si può segnalare dall’app o dalla pagina <a href="/assistenza">Assistenza</a>. Guardiamo le segnalazioni il prima possibile.</p>
${T.attenzione?.length ? `<h2>Da sapere</h2>${elenco(T.attenzione)}` : ""}
<h2>Quando qualcosa non va</h2><p>Facciamo il possibile perché l’app sia sempre accesa e sicura, ma non possiamo garantire che lo sia in ogni momento. Nei limiti della legge, ${e(s.nome)} non risponde dei danni nati da un uso sbagliato dell’app.</p>
<h2>Legge</h2><p>Vale la legge italiana. Restano sempre validi i diritti che la legge dà ai consumatori.</p>`],
    "/assistenza": (s) => [`Assistenza di ${c.nome}`, `<p>Scrivici per un problema, per far togliere un contenuto, per i tuoi dati o per un’idea. Il messaggio arriva a ${e(s.nome)}.</p>${contatti(s) ? `<p>Puoi anche usare: ${contatti(s)}.</p>` : ""}
<form method="post" action="/assistenza"><label>Di che cosa si tratta<select name="tipo">${Object.entries(TIPI).map(([k, v]) => `<option value="${k}">${e(v)}</option>`).join("")}</select></label><label>Che cosa succede<textarea name="testo" required minlength="3" maxlength="1500" rows="5"></textarea></label><label>Il tuo nome (facoltativo)<input name="nome" maxlength="60" autocomplete="name"></label><label>Email o telefono, se vuoi una risposta<input name="contatto" maxlength="120" autocomplete="email"></label><label class="no" aria-hidden="true">Lascia vuoto<input name="sito" tabindex="-1" autocomplete="off"></label><button>Invia</button></form>`],
  };
  const CSS = `:root{color-scheme:light dark;--f:#eef3ff;--t:#0b1533;--t2:#3d4a73;--c:#fff;--k:#04123f;--l:#0b3db8;--a:#ff6d00}@media(prefers-color-scheme:dark){:root{--f:#04123f;--t:#fff;--t2:#c3cff5;--c:#0a2272;--k:#01081f;--l:#ffb066}}*{box-sizing:border-box}body{margin:0;background:var(--f);color:var(--t);font:17px/1.6 system-ui,-apple-system,"Segoe UI",sans-serif;-webkit-text-size-adjust:100%}header{background:#0a2e9c;color:#fff;border-bottom:8px solid;border-image:repeating-linear-gradient(90deg,#ff6d00 0 24px,#fff 24px 48px) 8;padding:calc(18px + env(safe-area-inset-top,0px)) 20px 18px}header div,main,footer{max-width:720px;margin:0 auto}header div{display:flex;align-items:center;gap:14px}header img{width:46px;height:52px}header b{display:block;font-size:20px;line-height:1.2}header span{font-size:15px;opacity:.95}main{padding:26px 20px 10px}h1{font-size:30px;line-height:1.15;margin:0 0 14px}h2{font-size:20px;line-height:1.25;margin:28px 0 6px}p{margin:0 0 12px}ul{margin:0 0 12px;padding-left:22px}li{margin:0 0 7px}a{color:var(--l);font-weight:600}form{display:grid;gap:16px;background:var(--c);border:3px solid var(--k);border-radius:18px;padding:18px;margin:18px 0}label{display:grid;gap:6px;font-weight:700}input,select,textarea{font:inherit;font-weight:500;width:100%;min-height:50px;padding:11px 13px;border:2px solid var(--k);border-radius:12px;background:#fff;color:#0b1533}button{font:inherit;font-weight:800;min-height:52px;border:3px solid var(--k);border-radius:14px;background:#ff6d00;color:#04123f;cursor:pointer}.no{position:absolute;left:-9999px}footer{padding:18px 20px calc(34px + env(safe-area-inset-bottom,0px));color:var(--t2);font-size:15px}footer a{margin-right:16px;display:inline-block;padding:6px 0}`;
  function pagina(via, corpoAlPosto) {
    const s = pubblica(), [t, x] = TESTI[via](s);
    return `<!doctype html><html lang="it"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>${e(t)}</title><meta name="description" content="${e(c.nome)}, app di proprietà di ${e(s.nome)}"><link rel="icon" href="/gruppo.svg"><style>${CSS}</style></head><body><header><div><img src="/gruppo.svg" alt="" width="46" height="52"><p style="margin:0"><b>${e(c.nome)}</b><span>App di proprietà di ${e(s.nome)}</span></p></div></header><main><h1>${e(t)}</h1>${corpoAlPosto || x}</main><footer>${Object.entries({ "/": "Apri l’app", "/privacy": "Privacy", "/condizioni": "Condizioni", "/assistenza": "Assistenza" }).filter(([k]) => k !== via).map(([k, v]) => `<a href="${k}">${v}</a>`).join("")}</footer></body></html>`;
  }
  const CSP = "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'";

  /** Risponde { s, h, corpo } se la richiesta è sua, altrimenti null. q = { via, metodo, cerca, testa(nome), corpo(): testo, chi: { uid, nome } | null, ip } */
  async function rispondi(q) {
    const { via, metodo } = q, get = metodo === "GET" || metodo === "HEAD", json = (o, s = 200) => ({ s, h: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" }, corpo: JSON.stringify(o) });
    const html = (x, s = 200) => ({ s, h: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-cache", "Content-Security-Policy": CSP }, corpo: x });
    try {
      if (get && (via === "/gruppo.svg" || via === "/gruppo.js")) { const b = via.endsWith("svg") ? STEMMA : PEZZO; if (!b) return null; const h = { "Content-Type": via.endsWith("svg") ? "image/svg+xml" : "text/javascript; charset=utf-8", "Cache-Control": "no-cache", ETag: ETAG[via] }; return q.testa("if-none-match") === ETAG[via] ? { s: 304, h, corpo: null } : { s: 200, h, corpo: b }; }
      if (TESTI[via]) {
        if (get) { if (q.cerca?.get("solo")) { const [t, x] = TESTI[via](pubblica()); return json({ titolo: t, testo: x }); } return html(pagina(via)); }
        if (metodo !== "POST" || via !== "/assistenza") return null; const f = new URLSearchParams(await q.corpo()), b = Object.fromEntries(f);
        try { if (!b.sito) segnala({ ...b, dove: "pagina Assistenza" }, q.chi, q.ip); } catch (x) { return html(pagina(via, `<p><b>${e(x.message)}.</b></p><p><a href="/assistenza">Torna indietro</a></p>`), x.stato || 400); }
        return html(pagina(via, `<p><b>Grazie, il messaggio è arrivato.</b></p><p>Se hai lasciato un’email o un telefono, ti rispondiamo lì.</p>`));
      }
      if (via !== "/api/gruppo" && !via.startsWith("/api/gruppo/")) return null;
      const dati = async () => { const t = await q.corpo(); let b; try { b = JSON.parse(t || "{}"); } catch { no("Richiesta non valida"); } return b && typeof b === "object" ? b : {}; };
      if (via === "/api/gruppo") {
        const k = impronta(String(q.testa("authorization") || "").replace(/^Bearer\s+/i, "")), buona = c.chiave?.length >= 24 ? impronta(c.chiave) : /^[0-9a-f]{64}$/i.test(c.impronta || "") ? Buffer.from(c.impronta, "hex") : null; if (!buona || !timingSafeEqual(k, buona)) no("Non trovato", 404);
        if (metodo === "POST") return json(await comando(await dati())); if (!get) return null;
        if (q.cerca?.get("segnalazioni")) return json({ ok: true, segnalazioni: tutti("SELECT id, nome, tipo, testo, contatto, dove, cosa, quando, chiusa, risposta, risposto, letta, uid<>'' AS dentro FROM gr_segnalazioni ORDER BY chiusa>0, quando DESC LIMIT 100") });
        return json(await stato());
      }
      const p2 = via.slice(12);
      if (get && p2 === "mio") return json({ societa: pubblica(), avviso: q.chi ? avviso() : null, bloccati: q.chi ? bloccati(q.chi.uid) : [], consensi: q.chi ? tutti("SELECT cosa FROM gr_consensi WHERE uid=?", String(q.chi.uid)).map((r) => r.cosa) : [], mie: q.chi ? tutti("SELECT * FROM gr_segnalazioni WHERE uid=? ORDER BY quando DESC LIMIT 20", String(q.chi.uid)).map(mia) : [] });
      if (metodo === "POST" && !/^application\/json\b/i.test(q.testa("content-type") || "")) no("Richiesta non valida", 415);
      if (metodo === "POST" && p2 === "segnala") return json(segnala(await dati(), q.chi, q.ip));
      if (metodo === "POST" && (p2 === "blocca" || p2 === "consenso")) { // una persona da non vedere più, oppure un permesso dato o tolto
        if (!q.chi) no("Entra per continuare", 401); const b = await dati(), io = String(q.chi.uid), k = riga(p2 === "blocca" ? b.chi : b.cosa, 80); if (!k || (p2 === "blocca" && k === io)) no("Richiesta non valida"); const [t, c2] = p2 === "blocca" ? ["gr_bloccati", "chi"] : ["gr_consensi", "cosa"];
        if (b.si) { if (uno(`SELECT COUNT(*) AS n FROM ${t} WHERE uid=?`, io).n >= 200) no("L’elenco è pieno"); fai(`INSERT INTO ${t}(uid,${c2},quando) VALUES(?,?,?) ON CONFLICT DO NOTHING`, io, k, Date.now()); } else fai(`DELETE FROM ${t} WHERE uid=? AND ${c2}=?`, io, k); return json({ ok: true });
      }
      if (metodo === "POST" && p2 === "letta") { if (!q.chi) no("Entra per continuare", 401); fai("UPDATE gr_segnalazioni SET letta=1 WHERE uid=? AND id=?", String(q.chi.uid), String((await dati()).id || "")); return json({ ok: true }); }
      no("Non trovato", 404);
    } catch (x) { if (!x?.stato) console.error("gruppo", x); const t = x?.stato ? x.message : "Errore del server"; return json({ errore: t, error: t }, x?.stato || 500); }
  }

  const MIE = /^\/(api\/gruppo(\/|$)|gruppo\.(js|svg)$|privacy$|condizioni$|assistenza$)/, limite = 40_000;
  return {
    /** la via è di questo file? Così l'app chiede chi è entrato solo quando serve */
    mia: (via) => MIE.test(via), rispondi, segnala, avviso, societa: pubblica, TIPI, bloccati, consenso,
    /** quando una persona elimina il suo account: le sue segnalazioni restano senza nome */
    dimentica: (uid) => { fai("DELETE FROM gr_segnalazioni WHERE uid=? AND chiusa>0", String(uid)); fai("UPDATE gr_segnalazioni SET uid='', nome='' WHERE uid=?", String(uid)); fai("DELETE FROM gr_consensi WHERE uid=?", String(uid)); fai("DELETE FROM gr_bloccati WHERE uid=? OR chi=?", String(uid), String(uid)); },
    /** Per Bun: una Response, o null. o = { chi, ip, sec: intestazioni di sicurezza dell'app } */
    async bun(req, o = {}) {
      const u = new URL(req.url); if (!MIE.test(u.pathname)) return null;
      const r = await rispondi({ via: u.pathname, metodo: req.method, cerca: u.searchParams, testa: (n) => req.headers.get(n), corpo: async () => { const t = await req.text(); if (t.length > limite) no("Il messaggio è troppo lungo", 413); return t; }, chi: o.chi || null, ip: o.ip || "?" });
      return r && new Response(req.method === "HEAD" ? null : r.corpo, { status: r.s, headers: { "X-Content-Type-Options": "nosniff", "Referrer-Policy": "same-origin", ...o.sec, ...r.h } });
    },
    /** Per Node: true se ha risposto lui. */
    async node(req, res, o = {}) {
      const u = new URL(req.url, "http://x"); if (!MIE.test(u.pathname)) return false;
      const corpo = () => new Promise((si, male) => { let t = "", n = 0; req.setEncoding("utf8"); req.on("data", (x) => { n += x.length; if (n <= limite) t += x; else { req.removeAllListeners("data"); req.pause(); res.setHeader("Connection", "close"); res.on("finish", () => req.destroy()); male(Object.assign(new Error("Il messaggio è troppo lungo"), { stato: 413 })); } }); req.on("end", () => si(t)); req.on("error", male); });
      const r = await rispondi({ via: u.pathname, metodo: req.method, cerca: u.searchParams, testa: (n) => req.headers[n], corpo, chi: o.chi || null, ip: o.ip || "?" }); if (!r) return false;
      res.writeHead(r.s, { "X-Content-Type-Options": "nosniff", "Referrer-Policy": "same-origin", ...o.sec, ...r.h }); res.end(req.method === "HEAD" ? undefined : r.corpo ?? undefined); return true;
    },
  };
}
