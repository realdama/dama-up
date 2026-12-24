// Scudo delle app di Dama Group: ferma chi manda troppe richieste (anti-DDoS) e tiene aperta l'app a chi è già entrato.
// È lo stesso file in tutte le app: cambiano solo le misure passate da fuori. Gli indirizzi restano in memoria e non vengono salvati.
const MIN = 60_000, ORA = 60 * MIN;
const PENE = [1, 5, 15, 60].map((m) => m * MIN); // chi insiste resta fuori sempre più a lungo
const METODI = new Set(["GET", "HEAD", "POST", "OPTIONS"]);
// indirizzi cercati solo dai programmi che provano a entrare nei siti
const TRAPPOLE = /(^|\/)(\.(?!well-known\/)|wp-|wordpress|xmlrpc|phpmyadmin|pma\/|cgi-bin|vendor\/|actuator|server-status|\w+\.(php\d?|aspx?|jsp|cgi|env|sql|bak|ini|ya?ml)$)/i;

/** Indirizzo vero di chi chiama. Quello scritto da Railway viene prima: gli altri li può inventare chiunque. */
export const indirizzo = (leggi, diretto) => ((leggi("x-real-ip") || "").trim() || (leggi("x-forwarded-for") || "").split(",").map((x) => x.trim()).filter(Boolean).pop() || diretto || "?").slice(0, 80);
/** Con IPv6 una persona ha miliardi di indirizzi: si conta la sua rete, non il singolo indirizzo. */
export function rete(ip) {
  const a = String(ip).replace(/^::ffff:(?=\d+\.)/i, "").split("%")[0]; if (!a.includes(":")) return a;
  const [su, giu] = a.split("::"), s = su ? su.split(":") : [], g = giu ? giu.split(":") : [];
  return (giu === undefined ? s : [...s, ...Array(Math.max(0, 8 - s.length - g.length)).fill("0"), ...g]).slice(0, 4).map((x) => (parseInt(x, 16) || 0).toString(16)).join(":") + "::/64";
}

/**
 * nome      nome dell'app, per la pagina di attesa
 * persona   (gettone) => id di chi è entrato, oppure null
 * gettone   (leggi, via) => la parte di richiesta che dice chi sei (biscotto o intestazione)
 * uno, tutti, utente   { scorta, alSecondo }: richieste concesse a un indirizzo, a tutti gli sconosciuti insieme, a chi è entrato
 * api, flussi, pesanti  quali indirizzi dell'app sono dati, collegamenti sempre aperti, accessi che costano al server
 * corpi     [[indirizzi, byte]]: quanto può pesare quello che si manda
 * avvisa    chiamata quando comincia un attacco, al massimo una volta ogni 3 ore
 */
export function scudo(o = {}) {
  const O = {
    nome: "L'app", uno: { scorta: 1200, alSecondo: 30 }, tutti: { scorta: 9000, alSecondo: 220 }, utente: { scorta: 600, alSecondo: 15 }, insieme: 300, schede: 20_000, pazienza: 150, url: 6000,
    api: /^\/api\//, flussi: /^$/, flussiUno: 60, flussiPersona: 24, flussiTutti: 1500, pesanti: /^$/, pesantiUno: 4, pesantiTutti: 12, pesantiMinuto: 40, corpi: [[/./, 1_000_000]],
    esenti: /^\/health$/, persona: () => null, gettone: () => "", avvisa: null, allarme: 3000, ora: () => Date.now(), ...o,
  };
  const reti = new Map(), noti = new Map(), conti = new Map(), aperti = new Set(), ore = new Map(), oreBlocchi = new Map(), oreNo = new Map(), tutti = { n: O.tutti.scorta, t: O.ora() };
  let inCorso = 0, pesantiOra = 0, minuto = { t: 0, n: 0 }, avvisato = -Infinity, forteFino = 0;
  // scudo forte, da accendere durante un attacco: agli sconosciuti resta un quarto delle richieste, a chi è entrato non cambia niente
  const quarto = (m) => ({ scorta: Math.ceil(m.scorta / 4), alSecondo: m.alSecondo / 4 }), stretto = { uno: quarto(O.uno), tutti: quarto(O.tutti) };

  const togli = (c, m, quante, ora) => { c.n = Math.min(m.scorta, c.n + Math.max(0, ora - c.t) * m.alSecondo / 1000); c.t = ora; if (c.n < quante) return false; c.n -= quante; return true; };
  // gli elenchi in memoria non crescono mai oltre il limite: esce chi non si vede da più tempo
  const prendi = (elenco, k, nuovo, ora) => { let c = elenco.get(k); if (!c) { if (elenco.size >= O.schede) elenco.delete(elenco.keys().next().value); elenco.set(k, (c = nuovo())); c.v = ora; } else if (ora - c.v > 5000) { elenco.delete(k); elenco.set(k, c); c.v = ora; } return c; };
  const flussiDi = (k, ora) => { let n = 0; for (const f of aperti) if (ora - f.t > 16 * MIN) aperti.delete(f); else if (f.k === k) n++; return n; }; // Railway chiude da sé dopo 15 minuti
  // quante cose sono successe, ora per ora, nelle ultime 24 ore
  const segna = (m, ora) => { const h = Math.floor(ora / ORA); m.set(h, (m.get(h) || 0) + 1); for (const k of m.keys()) if (k <= h - 24) m.delete(k); }, somma = (m, ora) => { let n = 0; const h = Math.floor(ora / ORA); for (const [k, v] of m) if (k > h - 24) n += v; return n; };
  function colpa(r, ora, peso = 1) {
    if (ora - r.tc > MIN) { r.tc = ora; r.colpe = 0; } if (ora - r.fermo > 6 * ORA) r.pena = 0;
    if ((r.colpe += peso) >= O.pazienza && r.fermo <= ora) { r.fermo = ora + PENE[r.pena]; r.pena = Math.min(r.pena + 1, PENE.length - 1); r.colpe = 0; segna(oreBlocchi, ora); }
  }
  function chi(q, r, ora) { // chi è già entrato si riconosce dal suo gettone: il controllo vale un minuto
    const g = q.gettone(); if (!g) return null; const n = noti.get(g); if (n && n.fino > ora) return n.id;
    if (ora - r.tf > MIN) { r.tf = ora; r.falsi = 0; } if (r.falsi >= 30) return null; // troppi gettoni inventati: non li guardo più
    let id = null; try { id = O.persona(g) || null; } catch {} if (!id) { r.falsi++; return null; }
    noti.delete(g); if (noti.size >= 5000) noti.delete(noti.keys().next().value); noti.set(g, { id, fino: ora + MIN }); return id;
  }
  function ferma(stato, attesa, ora) {
    segna(ore, ora);
    if (ora - minuto.t > MIN) { if (minuto.n > 20) console.warn(`scudo: ${minuto.n} richieste fermate in un minuto`); minuto = { t: ora, n: 0 }; }
    if (++minuto.n >= O.allarme && ora - avvisato > 3 * ORA) { avvisato = ora; try { O.avvisa?.({ fermate: minuto.n }); } catch {} }
    return { stato, attesa };
  }
  /** Risponde null se la richiesta può passare, altrimenti { stato, attesa }. Chi passa deve chiamare esci() alla fine. */
  function entra(q) {
    const ora = O.ora(); if (O.esenti.test(q.via)) return null;
    if (!METODI.has(q.metodo)) return ferma(405, 0, ora); if (q.lungo > O.url) return ferma(414, 0, ora);
    if (q.corpo > (O.corpi.find(([v]) => v.test(q.via)) || [0, 1_000_000])[1]) return ferma(413, 0, ora);
    const k = rete(q.ip), r = prendi(reti, k, () => ({ n: O.uno.scorta, t: ora, colpe: 0, tc: ora, fermo: 0, pena: 0, falsi: 0, tf: ora, pes: 0, pm: 0, pt: ora }), ora);
    if (TRAPPOLE.test(q.via)) { r.n -= 40; colpa(r, ora, 15); return ferma(404, 0, ora); }
    const forte = forteFino > ora, M = forte ? stretto : O, api = O.api.test(q.via), flusso = O.flussi.test(q.via), costo = api || q.metodo !== "GET" ? 2 : q.pagina ? 4 : 1; let persona;
    const amico = () => (persona === undefined ? (persona = chi(q, r, ora)) : persona);
    if (!(api || flusso) || !amico()) {
      const no = r.fermo > ora ? [429, Math.ceil((r.fermo - ora) / 1000)] : !togli(r, M.uno, costo, ora) ? [429, Math.ceil(costo / M.uno.alSecondo) + 5] : !togli(tutti, M.tutti, costo, ora) || inCorso >= (forte ? O.insieme / 2 : O.insieme) ? [503, 15] : null;
      if (no && !amico()) { if (no[0] === 429 && r.fermo <= ora) colpa(r, ora); return ferma(...no, ora); }
    }
    // chi è entrato ha un conto tutto suo: non paga per gli altri collegati alla stessa rete
    if (persona && !togli(prendi(conti, persona, () => ({ n: O.utente.scorta, t: ora }), ora), O.utente, 1, ora)) return ferma(429, 5, ora);
    if (flusso) { const f = { k: persona ? "p:" + persona : k, t: ora }; if (flussiDi(f.k, ora) >= (persona ? O.flussiPersona : O.flussiUno) || aperti.size >= O.flussiTutti) return ferma(429, 30, ora); aperti.add(f); q.esci = () => aperti.delete(f); return null; }
    if (O.pesanti.test(q.via) && q.metodo === "POST") {
      if (ora - r.pt > MIN) { r.pt = ora; r.pm = 0; } const alMinuto = forte ? O.pesantiMinuto / 4 : O.pesantiMinuto; if (r.pes >= O.pesantiUno || r.pm >= alMinuto) { colpa(r, ora); return ferma(429, r.pm >= alMinuto ? 60 : 3, ora); } if (pesantiOra >= O.pesantiTutti) return ferma(503, 3, ora);
      r.pes++; r.pm++; pesantiOra++; inCorso++; q.esci = () => { r.pes--; pesantiOra--; inCorso--; }; return null;
    }
    inCorso++; q.esci = () => { inCorso--; }; return null;
  }

  const FRASI = { 404: "Non trovato.", 405: "Richiesta non prevista.", 413: "Il file è troppo grande.", 414: "Indirizzo troppo lungo.", 429: "Troppe richieste insieme: riprova tra poco.", 503: "In questo momento ci sono troppe richieste: riprova tra poco." };
  function risposta(no, q) { // le app aperte dalla loro icona, con un 503, mostrano la copia salvata sul telefono
    const h = { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff", "Referrer-Policy": "no-referrer", ...(no.attesa ? { "Retry-After": String(no.attesa) } : {}) };
    if (q.pagina && no.attesa) return [503, { ...h, "Content-Type": "text/html; charset=utf-8", "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'" }, `<!doctype html><html lang="it"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="refresh" content="${Math.min(60, no.attesa)}"><title>${O.nome}</title><body style="margin:0;min-height:100vh;display:grid;place-items:center;background:#0A2E9C;color:#fff;font:600 18px/1.5 system-ui,sans-serif;text-align:center"><main style="padding:32px;max-width:340px"><h1 style="font-size:26px;margin:0 0 12px">Un momento</h1><p style="margin:0">Stanno arrivando troppe richieste tutte insieme. ${O.nome} si riapre da sola tra poco.</p></main>`];
    const t = FRASI[no.stato]; return [no.stato, { ...h, "Content-Type": "application/json; charset=utf-8" }, JSON.stringify({ errore: t, error: t })];
  }
  const numero = (v) => { const n = Number(v); return v && Number.isFinite(n) ? n : 0; };
  const conto = () => { const ora = O.ora(); let bloccati = 0; for (const r of reti.values()) if (r.fermo > ora) bloccati++; return { fermate: somma(ore, ora), bloccati, bloccati24h: somma(oreBlocchi, ora), accessiNo24h: somma(oreNo, ora), inCorso, flussi: aperti.size, reti: reti.size, forte: forteFino > ora ? forteFino : 0 }; };

  return {
    entra, risposta, conto,
    /** un PIN o una password sbagliati: chi va e viene con Bun e con Node li conta già da sé (risposta 401 a un accesso) */
    sbagliato: () => segna(oreNo, O.ora()),
    /** Scudo forte fino a quell'ora (in millisecondi), 0 per spegnerlo. Al massimo una settimana. */
    forte: (fino) => (forteFino = Math.min(Number(fino) || 0, O.ora() + 7 * 24 * ORA)),
    /** Per Bun: avvolge la funzione che risponde. */
    bun: (gestisci) => async (req, srv) => {
      const leggi = (n) => req.headers.get(n), u = req.url, i = u.indexOf("://") < 0 ? 0 : u.indexOf("/", u.indexOf("://") + 3), f = u.indexOf("?", i), via = i < 0 ? "/" : u.slice(i, f < 0 ? undefined : f);
      const q = { ip: indirizzo(leggi, srv?.requestIP?.(req)?.address), metodo: req.method, via, lungo: u.length, corpo: numero(leggi("content-length")), pagina: req.method === "GET" && /text\/html/.test(leggi("accept") || ""), gettone: () => O.gettone(leggi, via) || "" };
      const no = entra(q); if (no) { const [s, h, b] = risposta(no, q); return new Response(b, { status: s, headers: h }); }
      if (!q.esci) return gestisci(req, srv); if (O.flussi.test(via)) { req.signal.addEventListener("abort", q.esci, { once: true }); let r; try { r = await gestisci(req, srv); } finally { if (!r || r.status !== 200) q.esci(); } return r; }
      try { const r = await gestisci(req, srv); if (r?.status === 401 && O.pesanti.test(via)) segna(oreNo, O.ora()); return r; } finally { q.esci(); }
    },
    /** Per Node: risponde true se ha già chiuso lui la richiesta. */
    node: (req, res) => {
      const leggi = (n) => { const v = req.headers[n]; return Array.isArray(v) ? v.join(",") : v; }, u = req.url || "/", via = u.split("?")[0];
      const q = { ip: indirizzo(leggi, req.socket.remoteAddress), metodo: req.method, via, lungo: u.length, corpo: numero(leggi("content-length")), pagina: req.method === "GET" && /text\/html/.test(leggi("accept") || ""), gettone: () => O.gettone(leggi, via) || "" };
      const no = entra(q); if (no) { const [s, h, b] = risposta(no, q); res.writeHead(s, { ...h, "Content-Length": Buffer.byteLength(b) }); res.end(req.method === "HEAD" ? undefined : b); return true; }
      if (q.esci) { let fatto = false; res.on("close", () => { if (!fatto) { fatto = true; q.esci(); if (res.statusCode === 401 && O.pesanti.test(via)) segna(oreNo, O.ora()); } }); } return false;
    },
  };
}
