// Stelvio · Anomalie: che cosa non va nelle app Dama, detto con parole semplici, e l'avviso sul telefono di chi gestisce Stelvio.
// Le regole sono funzioni pure (si provano senza rete: prove/anomalie.mjs). Non passano mai dati personali: i testi tecnici vengono ripuliti.
export type Livello = "grave" | "attenzione" | "nota";
export type Anomalia = { id: string; app: string; livello: Livello; titolo: string; testo: string; fare?: string; copia?: boolean };
type Fatti = { // quello che si sa oltre alla vista della Centrale
  lenti?: Record<string, number>; riavvii?: Record<string, number>; cali?: Record<string, { nome: string; da: number; a: number }[]>;
  pagine?: Record<string, { rotti: string[]; volte: number }>; uscite?: Record<string, { stato: string; dal: number }>;
  shield?: { anomalie: { quando: number; app: string; tipo: string; livello: string; dettagli: string }[]; nuove: number } | null;
  mio?: { telefoni: number; ai: { nome: string; testo: string }[]; disco?: { usato: number; totale: number }; integro?: boolean };
};
const MIN = 60_000, ORA = 60 * MIN, GIORNO = 24 * ORA, PESO: Record<Livello, number> = { grave: 0, attenzione: 1, nota: 2 };
const quanti = (n: number, uno: string, tanti: string) => `${n.toLocaleString("it-IT")} ${n === 1 ? uno : tanti}`;
export const durata = (ms: number) => { const m = Math.max(1, Math.round(ms / MIN)); return m < 60 ? quanti(m, "minuto", "minuti") : m < 2880 ? quanti(Math.round(m / 60), "ora", "ore") : quanti(Math.round(m / 1440), "giorno", "giorni"); };
/** Da un testo tecnico toglie quello che può essere personale: indirizzi, email, numeri lunghi, frasi tra virgolette. */
export const pulito = (s: unknown) => String(s ?? "").replace(/https?:\/\/\S+/g, "[link]").replace(/[\w.+-]+@[\w-]+\.[\w.-]+/g, "[email]")
  .replace(/(["'`«“])((?:(?!["'`»”]).){1,300})["'`»”]/g, (t, v, x) => (/["'`]/.test(v) && /^[a-z_$][\w.$:/-]{0,40}$/.test(x) && !/\d{5,}/.test(x) ? t : "[…]")).replace(/\+?\d[\d .-]{5,}\d/g, "[numero]").replace(/\s+/g, " ").trim().slice(0, 180);
const giornoDi = (x: unknown) => { if (typeof x === "number" && x > 1e12) return x; const m = /(20\d\d)-?(\d\d)-?(\d\d)/.exec(String(x ?? "")); return m ? Date.UTC(+m[1], +m[2] - 1, +m[3], 12) : 0; };

/** Tutte le regole. v = vista della Centrale, x = il resto, ora = adesso. */
export function regole(v: any, x: Fatti = {}, ora = Date.now()): Anomalia[] {
  const out: Anomalia[] = [], CLAUDE = "Tocca «Copia per Claude» e incolla il testo nella chat.";
  const metti = (app: string, cod: string, livello: Livello, titolo: string, testo: string, fare = "", copia = false) => out.push({ id: `${app}:${cod}`, app, livello, titolo, testo, fare, ...(copia ? { copia } : {}) });
  if (!v.chiave) metti("stelvio", "chiave", "grave", "Non posso leggere le altre app", "Sul server di Stelvio manca la chiave della Centrale (CENTRALE_KEY).", CLAUDE);
  for (const a of v.app) {
    const i = a.info || {}, n = a.nome, u = x.uscite?.[a.id];
    if (u && /^(failure|error)$/.test(u.stato)) metti(a.id, "uscita", "grave", "Ultimo aggiornamento non riuscito", `Il nuovo aggiornamento di ${n} si è fermato ${durata(ora - u.dal)} fa: online c’è ancora la versione di prima.`, CLAUDE);
    if (u && u.stato === "pending" && ora - u.dal > 45 * MIN) metti(a.id, "uscita", "attenzione", "Aggiornamento bloccato", `L’aggiornamento di ${n} è in corso da ${durata(ora - u.dal)}: di solito bastano pochi minuti.`, CLAUDE);
    if (a.giuDa) { metti(a.id, "giu", "grave", "Non risponde", `${n} è ferma da ${durata(ora - a.giuDa)}. ${pulito(a.errore)}`.trim(), a.aggiunta || a.solo ? "" : "Prova prima «Riavvia» nella Centrale. Se tra cinque minuti è ancora ferma, copia il testo per Claude."); continue; }
    if (!a.controllata || !a.ok) continue; // un controllo andato male non basta: si aspetta il terzo di fila
    const rotti = x.pagine?.[a.id]?.rotti || [];
    if (rotti.length && x.pagine![a.id].volte >= 2) metti(a.id, "pagina", "grave", "La pagina non si apre bene", `${n} è accesa, ma ${rotti.length === 1 ? "un pezzo della pagina non si carica" : rotti.length + " pezzi della pagina non si caricano"}: ${rotti.slice(0, 3).join(", ")}.`, CLAUDE);
    if (a.persi24 >= 10) metti(a.id, "instabile", a.persi24 >= 60 ? "grave" : "attenzione", "Ogni tanto si ferma", `Nelle ultime 24 ore ${n} non ha risposto per ${durata(a.persi24 * MIN)} in tutto.`, a.persi24 >= 60 ? CLAUDE : "Se succede ancora, copia il testo per Claude.");
    if ((x.lenti?.[a.id] || 0) > 3000) metti(a.id, "lenta", "attenzione", "Risponde lentamente", `Negli ultimi controlli ${n} ha impiegato in media ${(x.lenti![a.id] / 1000).toLocaleString("it-IT", { maximumFractionDigits: 1 })} secondi.`, "Se resta lenta per più di un’ora, prova «Riavvia» nella Centrale.");
    if ((x.riavvii?.[a.id] || 0) >= 3) metti(a.id, "riavvii", "grave", "Si riaccende da sola", `${n} si è riaccesa ${x.riavvii![a.id]} volte in due ore senza nuovi aggiornamenti.`, CLAUDE);
    if (a.aggiunta) continue; // di un sito aggiunto a mano si sa solo se risponde
    if (!i.fa && i.errori24h == null) { metti(a.id, "cieca", "nota", "Vedo solo se è accesa", `${n} non mi manda ancora i suoi numeri: errori e copie di sicurezza qui non li posso controllare.`); continue; }
    if (i.archivio === false) metti(a.id, "archivio", "grave", "L’archivio dei dati non si legge", `${n} è accesa ma non riesce a leggere i dati salvati nel cloud.`, "Non cancellare niente. " + CLAUDE);
    const e = Number(i.errori24h) || 0, ult = (Array.isArray(i.errori) ? i.errori : []).slice(0, 3).map((r: any) => [pulito(r.dove).slice(0, 60), pulito(r.cosa)].filter(Boolean).join(": ")).filter(Boolean);
    if (e) metti(a.id, "errori", e >= 20 ? "grave" : e >= 3 ? "attenzione" : "nota", e === 1 ? "Un errore del server" : "Errori del server", `${n}: ${quanti(e, "errore", "errori")} nelle ultime 24 ore.${ult.length ? " " + (ult.length === 1 ? "Dettaglio: " : "Dettagli: ") + ult.join("; ") + "." : ""}`, e >= 3 ? CLAUDE : "");
    const g = giornoDi(i.ultimaCopia), vecchia = g ? Math.floor((ora - g) / GIORNO) : 0, acc = i.avviato ? ora - new Date(i.avviato).getTime() : 0;
    if (g && vecchia >= 2) metti(a.id, "copia", vecchia >= 4 ? "grave" : "attenzione", "Copia di sicurezza vecchia", `L’ultima copia dei dati di ${n} è di ${vecchia} giorni fa.`, "Tocca «Fai una copia».", !a.solo);
    if (i.copie === 0 && acc > 26 * ORA) metti(a.id, "copia", "attenzione", "Nessuna copia di sicurezza", `${n} è accesa da più di un giorno e non ha ancora una copia dei dati.`, "Tocca «Fai una copia».", !a.solo);
    const d = i.salute?.disco, p = d?.totale ? Math.round((d.usato / d.totale) * 100) : 0;
    if (p >= 85) metti(a.id, "disco", p >= 95 ? "grave" : "attenzione", "Spazio quasi finito", `Il disco di ${n} è pieno al ${p}%.`, CLAUDE);
    if (i.maxProfili && i.profili >= i.maxProfili) metti(a.id, "profili", "nota", "Profili finiti", `${n} ha già ${i.profili} profili su ${i.maxProfili}: per aggiungere una persona bisogna toglierne un’altra.`);
    for (const c of x.cali?.[a.id] || []) metti(a.id, "calo-" + c.nome.toLowerCase().replace(/[^a-z]+/g, "-").slice(0, 24), "attenzione", "Dati diminuiti di colpo", `${n}: «${c.nome}» è passato da ${c.da.toLocaleString("it-IT")} a ${c.a.toLocaleString("it-IT")}. Se nessuno ha cancellato, va guardato subito.`, CLAUDE);
    const st = i.strade; if (st && !st.punti && acc > 3 * ORA) metti(a.id, "strade", "attenzione", "Mappa strade vuota", "Non sono ancora riuscito a scaricare autovelox e ZTL da OpenStreetMap: riprovo da solo ogni mezz’ora.", CLAUDE);
    else if (st?.punti && ora - st.aggiornati > 21 * GIORNO) metti(a.id, "strade", "nota", "Mappa strade da aggiornare", `Autovelox e ZTL sono fermi a ${durata(ora - st.aggiornati)} fa: OpenStreetMap non risponde, riprovo da solo.`);
    const s = i.scudo; if (s && (s.accessiNo24h || 0) >= 20) metti(a.id, "accessi", "attenzione", "Tanti accessi sbagliati", `${n}: ${quanti(s.accessiNo24h, "tentativo", "tentativi")} con il PIN sbagliato nelle ultime 24 ore.`, "Se non sei stato tu o qualcuno che conosci, cambia il PIN.");
    if (s && (s.bloccati24h || 0) >= 8) metti(a.id, "scudo", "nota", "Lo scudo ha fermato qualcuno", `${n}: ${quanti(s.bloccati24h, "indirizzo bloccato", "indirizzi bloccati")} perché facevano troppe richieste. L’app è protetta.`);
  }
  // le segnalazioni di Dama Shield: errori nelle pagine e cose sospette, raccolte per app e tipo
  const gruppi = new Map<string, any[]>(); for (const r of x.shield?.anomalie || []) if (ora - r.quando < GIORNO && !/^app-(spenta|tornata)$/.test(r.tipo)) { const k = r.app + "|" + r.tipo; (gruppi.get(k) || gruppi.set(k, []).get(k)!).push(r); }
  for (const [k, l] of gruppi) { const [nome, tipo] = k.split("|"), a = v.app.find((z: any) => nome.toLowerCase().startsWith(z.nome.toLowerCase().split(" club")[0])), liv: Livello = l.some((r) => r.livello === "pericolo") ? "grave" : l.length >= 5 || l.some((r) => r.livello === "attenzione") ? "attenzione" : "nota";
    metti(a?.id || "shield", "shield-" + tipo.replace(/[^\w-]/g, "").slice(0, 24), liv, tipo === "errore-pagina" ? (l.length === 1 ? "Errore su un telefono" : "Errori sui telefoni") : tipo === "link-fermato" ? "Link pericoloso fermato" : "Segnalato da Dama Shield", `${pulito(nome)}: ${l.length === 1 ? "" : l.length + " volte in 24 ore. "}${pulito(l[0].dettagli)}`, tipo === "errore-pagina" ? CLAUDE : ""); }
  if (x.shield?.nuove) metti("shield", "segnalazioni", "attenzione", "Segnalazioni da leggere", `Su Dama Shield ${x.shield.nuove === 1 ? "c’è una segnalazione nuova" : `ci sono ${x.shield.nuove} segnalazioni nuove`}.`, "Apri Dama Shield, Gestione.");
  const m = x.mio; if (m) {
    if (m.integro === false) metti("stelvio", "integro", "grave", "L’archivio di Stelvio ha un difetto", "Il controllo giornaliero dell’archivio non è andato bene.", "Non cancellare niente. " + CLAUDE);
    if (!m.telefoni) metti("stelvio", "avvisi", "attenzione", "Nessun telefono riceve gli avvisi", "Se un’app si ferma non te lo posso dire con una notifica.", "Apri Altro, Permessi e collegamenti, e attiva le notifiche.");
    for (const q of m.ai) metti("stelvio", "ai-" + q.nome.toLowerCase(), "nota", `${q.nome} da controllare`, pulito(q.testo), "Apri Impostazioni, Cervelli AI.");
  }
  return out.sort((a, b) => PESO[a.livello] - PESO[b.livello] || a.app.localeCompare(b.app));
}
/** Frase per la chat, Siri e il bollettino. */
export function racconto(l: Anomalia[], nomi: Record<string, string>, tot: number) {
  const serie = l.filter((a) => a.livello !== "nota"); if (!serie.length) return `Le ${tot} app funzionano e non ci sono anomalie.${l.length ? ` ${l.length === 1 ? "C’è una nota" : `Ci sono ${l.length} note`} senza urgenza nella pagina Anomalie.` : ""}`;
  return `${serie.length === 1 ? "C’è un’anomalia" : `Ci sono ${serie.length} anomalie`}. ${serie.slice(0, 4).map((a) => `${nomi[a.app] || a.app}: ${a.titolo.charAt(0).toLowerCase() + a.titolo.slice(1)}`).join("; ")}.${serie.length > 4 ? " Le altre sono nella pagina Anomalie." : ""}`;
}

type Opz = { db: any; leggi: (k: string, d: any) => any; scrivi: (k: string, v: any) => void; vista: () => any; chiave?: string; mio: () => Fatti["mio"]; avvisa: (t: string, x: string) => void; oraRoma: () => string; repo: string; rami: Record<string, [ramo: string, contesto: string]>; git?: string; shield?: string };
export function anomalie(o: Opz) {
  const { db } = o;
  db.exec(`CREATE TABLE IF NOT EXISTS anomalie(id TEXT PRIMARY KEY, app TEXT, livello TEXT, titolo TEXT, testo TEXT, fare TEXT, copia INTEGER, dal INTEGER, vista INTEGER, fine INTEGER DEFAULT 0, letta INTEGER DEFAULT 0, avvisata INTEGER DEFAULT 0);
  CREATE TABLE IF NOT EXISTS anomalie_conti(app TEXT, nome TEXT, giorno TEXT, n INTEGER, PRIMARY KEY(app,nome,giorno));
  CREATE TABLE IF NOT EXISTS anomalie_avvii(app TEXT, avviato INTEGER, versione TEXT, PRIMARY KEY(app,avviato));`);
  const lenti = new Map<string, number[]>(), prova = new Map<string, string>(), F: Fatti = { lenti: {}, riavvii: {}, cali: {}, pagine: {}, uscite: {}, shield: null }, quando: Record<string, number> = {}, et: Record<string, string> = {};
  const ogni = (k: string, ms: number) => { if (Date.now() - (quando[k] || 0) < ms) return false; quando[k] = Date.now(); return true; };
  const prendi = async (u: string, h: any = {}) => { const r = await fetch(u, { headers: { "User-Agent": "Stelvio-Centrale", ...h }, redirect: "follow", signal: AbortSignal.timeout(12000) }); return r; };
  /** La pagina si apre davvero? La prima pagina ogni 15 minuti; i pezzi che le servono solo quando cambia versione o ogni sei ore (così non si spreca traffico). */
  async function pagina(a: any) {
    const rotti: string[] = [], prima = F.pagine![a.id], ver = String(a.info?.build || a.info?.versione || ""), tutti = prima?.rotti.length || prova.get(a.id) !== ver || ogni("pz:" + a.id, 6 * ORA);
    try {
      const r = await prendi(a.url + "/"), t = (await r.text()).slice(0, 600_000);
      if (!r.ok) rotti.push(`pagina iniziale (errore ${r.status})`); else {
        if (!/<\/html>/i.test(t) || t.length < 400) rotti.push("pagina iniziale incompleta");
        if (tutti) for (const m of new Set([...t.replace(/<!--[\s\S]*?-->/g, "").matchAll(/<(?:script|link)\b[^>]*?\b(?:src|href)=["']([^"'#]+)["'][^>]*>/gi)].filter((m) => !/rel=["'](?:canonical|preconnect|dns-prefetch|alternate|me)/i.test(m[0])).map((m) => m[1].replace(/&amp;/g, "&")).slice(0, 50))) {
          let u: URL; try { u = new URL(m, a.url + "/"); } catch { continue; } if (u.origin !== new URL(a.url).origin) continue;
          const q = await prendi(u.href); await q.body?.cancel().catch(() => {}); if (q.status >= 400) rotti.push(u.pathname);
        }
      }
    } catch { return; } // rete ballerina: se l'app è ferma lo dice già la Centrale
    if (tutti) prova.set(a.id, ver);
    const volte = rotti.length ? (prima?.volte || 0) + 1 : 0; F.pagine![a.id] = { rotti, volte };
    if (volte === 1) quando["p:" + a.id] = Date.now() - 13 * MIN; // può essere un aggiornamento in corso: si riprova tra due minuti prima di dirlo
  }
  async function uscite() {
    for (const ramo of new Set(Object.values(o.rami).map((r) => r[0]))) try {
      const r = await prendi(`${o.git || "https://api.github.com"}/repos/${o.repo}/commits/${ramo}/status`, { Accept: "application/vnd.github+json", ...(et[ramo] ? { "If-None-Match": et[ramo] } : {}) });
      if (!r.ok) { await r.arrayBuffer(); if (r.status === 304) continue; return; } // limite di GitHub: si riprova più tardi
      et[ramo] = r.headers.get("etag") || ""; const j: any = await r.json();
      for (const [app, [b, contesto]] of Object.entries(o.rami)) if (b === ramo) { const s = (j.statuses || []).find((x: any) => x.context === contesto); if (s) F.uscite![app] = { stato: s.state, dal: Date.parse(s.updated_at || s.created_at) || Date.now() }; else delete F.uscite![app]; }
    } catch { return; }
  }
  async function shield(v: any) {
    const base = o.shield || v.app.find((a: any) => a.id === "shield" && a.ok)?.url; if (!base || !o.chiave) { F.shield = null; return; }
    try { const r = await prendi(base + "/api/shield/riepilogo", { Authorization: "Bearer " + o.chiave }); if (!r.ok) { await r.arrayBuffer(); return; } const j: any = await r.json(); F.shield = { anomalie: (j.anomalie?.ultime || []).slice(0, 30), nuove: Number(j.segnalazioni?.nuove) || 0 }; } catch {}
  }
  function misura(v: any) {
    const ora = Date.now(), giorno = new Date(ora).toISOString().slice(0, 10);
    for (const a of v.app) {
      if (a.ok && a.ms) { const l = lenti.get(a.id) || []; l.push(a.ms); if (l.length > 5) l.shift(); lenti.set(a.id, l); F.lenti![a.id] = l.length === 5 ? l.reduce((x, y) => x + y, 0) / 5 : 0; }
      const i = a.info; if (!a.ok || !i) continue;
      const acc = i.avviato ? new Date(i.avviato).getTime() : 0;
      if (acc) { db.query("INSERT OR IGNORE INTO anomalie_avvii(app,avviato,versione) VALUES(?,?,?)").run(a.id, acc, String(i.build || i.versione || "")); const r = db.query("SELECT COUNT(*) n FROM anomalie_avvii WHERE app=? AND avviato>? AND versione=?").get(a.id, ora - 2 * ORA, String(i.build || i.versione || "")) as any; F.riavvii![a.id] = Math.max(0, r.n - 1 - (chiesti.get(a.id) || []).filter((t) => t > ora - 2 * ORA).length); }
      const cali: any[] = []; // solo i totali: i numeri di oggi o della settimana salgono e scendono da soli
      for (const [nome, n] of i.fa || []) { if (typeof n !== "number" || /24 ore|oggi|settimana|mese|attiv|corso|apert|prossim|adesso|tessera|telefoni|colleg|spent|da (?:vedere|leggere|fare)|attrezzi/i.test(nome)) continue; db.query("INSERT INTO anomalie_conti(app,nome,giorno,n) VALUES(?,?,?,?) ON CONFLICT(app,nome,giorno) DO UPDATE SET n=MAX(n,excluded.n)").run(a.id, nome, giorno, n); const m = db.query("SELECT MAX(n) n FROM anomalie_conti WHERE app=? AND nome=? AND giorno>=?").get(a.id, nome, new Date(ora - 3 * GIORNO).toISOString().slice(0, 10)) as any; if (m.n >= 10 && n <= m.n / 2) cali.push({ nome, da: m.n, a: n }); }
      F.cali![a.id] = cali;
    }
    if (ogni("pulizia", 6 * ORA)) { db.query("DELETE FROM anomalie_conti WHERE giorno<?").run(new Date(ora - 10 * GIORNO).toISOString().slice(0, 10)); db.query("DELETE FROM anomalie_avvii WHERE avviato<?").run(ora - 7 * GIORNO); db.query("DELETE FROM anomalie WHERE fine>0 AND fine<?").run(ora - 30 * GIORNO); }
  }
  const chiesti = new Map<string, number[]>(), nomi = (v: any): Record<string, string> => ({ shield: "Dama Shield", ...Object.fromEntries(v.app.map((a: any) => [a.id, a.nome])) });
  const aperte = () => (db.query("SELECT * FROM anomalie WHERE fine=0").all() as any[]).sort((a, b) => PESO[a.livello as Livello] - PESO[b.livello as Livello] || a.dal - b.dal);
  /** Confronta quello che c'è adesso con quello di prima: apre, aggiorna, chiude. Poi avvisa. */
  function registra(l: Anomalia[], v: any, ora = Date.now()) {
    const ids = new Set(l.map((a) => a.id));
    for (const a of l) {
      const p = db.query("SELECT * FROM anomalie WHERE id=?").get(a.id) as any;
      if (!p) db.query("INSERT INTO anomalie(id,app,livello,titolo,testo,fare,copia,dal,vista) VALUES(?,?,?,?,?,?,?,?,?)").run(a.id, a.app, a.livello, a.titolo, a.testo, a.fare || "", a.copia ? 1 : 0, ora, ora);
      else { const nuova = p.fine > 0 && ora - p.fine > ORA, peggio = PESO[a.livello] < PESO[p.livello as Livello]; // tornata entro un'ora: è sempre la stessa, non si avvisa di nuovo
        db.query("UPDATE anomalie SET livello=?, titolo=?, testo=?, fare=?, copia=?, vista=?, fine=0, dal=?, letta=?, avvisata=? WHERE id=?").run(a.livello, a.titolo, a.testo, a.fare || "", a.copia ? 1 : 0, ora, nuova ? ora : p.dal, nuova || peggio ? 0 : p.letta, nuova || peggio ? 0 : p.avvisata, a.id); }
    }
    for (const p of db.query("SELECT id, vista FROM anomalie WHERE fine=0").all() as any[]) if (!ids.has(p.id) && ora - p.vista > 2 * MIN) db.query("UPDATE anomalie SET fine=? WHERE id=?").run(ora, p.id);
    // avvisi: subito le gravi; le altre tutte insieme, di giorno, al massimo una volta ogni tre ore. Le note non suonano mai.
    const nn = nomi(v), da = aperte().filter((a) => !a.avvisata && a.livello !== "nota"), segna = (x: any[]) => { for (const a of x) db.query("UPDATE anomalie SET avvisata=? WHERE id=?").run(ora, a.id); };
    const giu = da.filter((a) => a.id.endsWith(":giu")); segna(giu); // della app ferma avvisa già la Centrale
    const gravi = da.filter((a) => a.livello === "grave" && !giu.includes(a)); for (const a of gravi.slice(0, 3)) o.avvisa(`🔴 ${nn[a.app] || a.app}: ${a.titolo.toLowerCase()}`, a.testo); if (gravi.length > 3) o.avvisa(`🔴 Altre ${gravi.length - 3} anomalie gravi`, "Apri la pagina Anomalie."); segna(gravi);
    const altre = da.filter((a) => a.livello === "attenzione"), h = o.oraRoma();
    if (altre.length && h >= "08:00" && h < "22:00" && ora - Number(o.leggi("anomalie_avviso", 0)) > 3 * ORA) { o.scrivi("anomalie_avviso", ora); o.avvisa(altre.length === 1 ? `🛠️ ${nn[altre[0].app] || altre[0].app}: ${altre[0].titolo.toLowerCase()}` : `🛠️ ${altre.length} cose da guardare nelle app`, altre.length === 1 ? altre[0].testo : altre.slice(0, 5).map((a) => `${nn[a.app] || a.app}: ${a.titolo.toLowerCase()}`).join(" · ")); segna(altre); }
  }
  let corso: Promise<void> | null = null;
  function giro(tutto = false) { return (corso ||= (async () => {
    const v = o.vista(); misura(v); if (tutto) for (const k of Object.keys(quando)) if (k !== "pulizia" && k !== "uscite") delete quando[k];
    const lavori: Promise<any>[] = []; if (ogni("shield", 2 * MIN)) lavori.push(shield(v)); if (ogni("uscite", 12 * MIN)) lavori.push(uscite());
    for (const a of v.app) if (a.ok && !a.aggiunta && ogni("p:" + a.id, 15 * MIN)) lavori.push(pagina(a));
    await Promise.all(lavori); if (ogni("mio", 5 * MIN) || !F.mio) F.mio = o.mio(); registra(regole(o.vista(), F), v); quando.ultimo = Date.now();
  })().catch((e) => console.error("Anomalie", e)).finally(() => { corso = null; })); }
  const vista = () => { const v = o.vista(), l = aperte(); return { ts: quando.ultimo || 0, tot: v.app.length, app: v.app.map((a: any) => ({ id: a.id, nome: a.nome, icona: a.icona, url: a.url, ok: a.ok, solo: !!a.solo, aggiunta: !!a.aggiunta, legge: !!a.info?.fa || a.info?.errori24h != null, versione: a.info?.versione || "" })), aperte: l, risolte: db.query("SELECT id,app,titolo,dal,fine FROM anomalie WHERE fine>0 ORDER BY fine DESC LIMIT 12").all(), pagine: quando.ultimo ? Object.keys(quando).filter((k) => k.startsWith("p:")).length : 0, shield: !!F.shield }; };
  return {
    giro, vista, chiesto: (app: string) => chiesti.set(app, [...(chiesti.get(app) || []), Date.now()].slice(-10)),
    conto: () => { const r = db.query("SELECT livello, letta, COUNT(*) n FROM anomalie WHERE fine=0 GROUP BY livello, letta").all() as any[], s = (f: (x: any) => boolean) => r.filter(f).reduce((t, x) => t + x.n, 0); return { gravi: s((x) => x.livello === "grave"), attenzione: s((x) => x.livello === "attenzione"), note: s((x) => x.livello === "nota"), nuove: s((x) => !x.letta && x.livello !== "nota") }; },
    racconto: () => { const v = o.vista(); return racconto(aperte(), nomi(v), v.app.length); },
    async fai(b: any) { if (b.azione === "letta") db.query("UPDATE anomalie SET letta=? WHERE fine=0" + (b.id ? " AND id=?" : "")).run(...(b.id ? [Date.now(), String(b.id)] : [Date.now()])); else if (b.azione === "controlla") { await corso; await giro(true); } else throw new Error("Azione sconosciuta."); return vista(); },
  };
}
