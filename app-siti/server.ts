/* I siti di Dama Group in un server solo: / è Dama Group, poi /zampa, /sea-trade, /damalog e /work.
   Damessence, I love Bags e Dama Shop hanno il loro negozio, che fa anche da sito (cartella app-dama-shop).
   I messaggi di chi scrive finiscono nell'app Dama Group. Le visite si contano senza cookie e senza indirizzi: solo un numero al giorno.
   DOMINI (facoltativa): {"damazampa.it":"/zampa"} porta un dominio vero alla sua pagina. Proprietà di Dama Group. */
import { join } from "node:path";
import { existsSync } from "node:fs";
import { base, sbaglio } from "./base.ts";
import { TIPI } from "./gruppo.mjs";
import { cornice, e, MARCHI, type Pagina, type Sito } from "./comune.ts";
import * as gruppo from "./pagine/gruppo.ts";
import * as zampa from "./pagine/zampa.ts";
import * as trade from "./pagine/trade.ts";
import * as log from "./pagine/log.ts";
import * as work from "./pagine/work.ts";
import { privacy, condizioni } from "./pagine/regole.ts";

export const VERSIONE = "1.0";
const DATI = process.env.DATA_DIR || "/data";
if (!process.env.DATA_DIR && !existsSync("/data") && process.env.NODE_ENV === "production") { console.error("Manca il volume /data: senza, i messaggi sparirebbero. Il server non parte."); process.exit(1); }
const CSP = "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'; object-src 'none'; upgrade-insecure-requests";
const SITI: Record<string, Sito> = Object.fromEntries([gruppo.sito, zampa.sito, trade.sito, log.sito, work.sito].map((s) => [s.k, s]));
let DOMINI: Record<string, string> = {}; try { DOMINI = JSON.parse(process.env.DOMINI || "{}"); } catch { console.error("DOMINI non è un JSON valido"); }
(TIPI as any).messaggio = "Un messaggio dal sito";

const B: any = base({
  app: "siti", nome: "Siti Dama Group", versione: VERSIONE, dataDir: DATI, pubblico: join(import.meta.dir, "public"), cookie: "st_s", maxProfili: 0, csp: CSP,
  permessi: "camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()",
  attivazioneHash: "", email: "", centraleKey: process.env.CENTRALE_KEY, vapidMail: "https://dama-group.up.railway.app", passaggi: 3000, sigla: "siti", gruppoChiave: process.env.GRUPPO_KEY, gruppoHash: process.env.GRUPPO_HASH,
  numeri: () => ({ visite30: somma(30), visite7: somma(7), messaggi: aperti() }),
  bella: () => ({ fa: [["Pagine viste negli ultimi 30 giorni", somma(30)], ["Pagine viste negli ultimi 7 giorni", somma(7)]], oggi: per30().map((r: any) => [SITI[r.sito]?.nome || r.sito, r.n]), fare: (aperti() ? [["Messaggi a cui rispondere", aperti(), "/"]] : []) as any }),
});

/* ---------------- quante pagine si vedono: un numero al giorno per sito, niente altro ---------------- */
B.db.exec("CREATE TABLE IF NOT EXISTS visite(giorno TEXT NOT NULL, sito TEXT NOT NULL, n INTEGER NOT NULL, PRIMARY KEY(giorno, sito))");
const giorno = (t = Date.now()) => new Date(t).toLocaleDateString("sv-SE", { timeZone: "Europe/Rome" }), attesa = new Map<string, number>();
const ROBOT = /bot|crawl|spider|slurp|preview|facebookexternalhit|whatsapp|telegram|curl|wget|python|headless|monitor|railway/i;
function scarica() { for (const [k, n] of attesa) { const [g, s] = k.split("|"); B.fai("INSERT INTO visite(giorno,sito,n) VALUES(?,?,?) ON CONFLICT(giorno,sito) DO UPDATE SET n=n+excluded.n", g, s, n); } attesa.clear(); }
function conta(req: Request, s: string) { if (req.method !== "GET" || ROBOT.test(req.headers.get("user-agent") || "bot") || req.headers.get("sec-purpose")?.includes("prefetch")) return; const k = giorno() + "|" + s; attesa.set(k, (attesa.get(k) || 0) + 1); }
setInterval(() => { if (attesa.size) try { scarica(); } catch (x) { console.error("visite", x); } }, 20_000).unref?.();
for (const s of ["SIGTERM", "SIGINT"] as const) process.on(s, () => { try { scarica(); } catch {} process.exit(0); });
const da = (g: number) => giorno(Date.now() - (g - 1) * 864e5), somma = (g: number) => { scarica(); return B.uno("SELECT COALESCE(SUM(n),0) AS n FROM visite WHERE giorno>=?", da(g)).n as number; };
const per30 = () => B.tutti("SELECT sito, SUM(n) AS n FROM visite WHERE giorno>=? GROUP BY sito ORDER BY n DESC", da(30));
const aperti = () => B.uno("SELECT COUNT(*) AS n FROM gr_segnalazioni WHERE chiusa=0 AND risposto=0").n as number;

/* ---------------- le pagine ---------------- */
const indirizzo = () => { const h = B.insieme.indirizzi().vero; return h ? "https://" + String(h).replace(/^https?:\/\//, "").replace(/\/$/, "") : ""; };
const serviDa = (s: Sito, via: string, p: Pagina) => cornice(s, via, p, { base: indirizzo(), v: VERSIONE, csp: CSP, sicure: B.SICURE, societa: B.gruppo.societa() });
const FISSE: Record<string, [Sito, () => Pagina]> = {
  "/": [gruppo.sito, gruppo.home], "/zampa": [zampa.sito, zampa.home], "/zampa/listino": [zampa.sito, zampa.listino], "/sea-trade": [trade.sito, trade.home], "/sea-trade/foto": [trade.sito, trade.crediti],
  "/damalog": [log.sito, log.home], "/work": [work.sito, work.home], "/privacy": [gruppo.sito, () => privacy(B.gruppo.societa())], "/condizioni": [gruppo.sito, () => condizioni(B.gruppo.societa())],
};
const ALTRE: Record<string, string> = { "/dama-zampa": "/zampa", "/seatrade": "/sea-trade", "/dama-sea-trade": "/sea-trade", "/log": "/damalog", "/dama-work": "/work", "/assistenza": "/#scrivi", "/gruppo": "/" };
const vie = () => [...Object.keys(FISSE).filter((v) => v !== "/sea-trade/foto"), "/sea-trade/pesci", "/sea-trade/fresco", ...trade.PESCI.map((p) => `/sea-trade/pesci/${p.k}`)];
const testo = (t: string, tipo: string) => new Response(t, { headers: { ...B.SICURE, "Content-Type": tipo + "; charset=utf-8", "Cache-Control": "public, max-age=3600" } });

function pagina(req: Request, via: string, url: URL): Response | null {
  if (req.method !== "GET" && req.method !== "HEAD") return null;
  if (via !== "/" && via.endsWith("/")) return Response.redirect(url.origin.replace(/^http:/, "https:") + via.slice(0, -1) + url.search, 301);
  const d = DOMINI[(req.headers.get("host") || "").toLowerCase().replace(/^www\./, "")]; if (d && via === "/") return new Response(null, { status: 302, headers: { ...B.SICURE, Location: d } });
  if (ALTRE[via]) return new Response(null, { status: 301, headers: { ...B.SICURE, Location: ALTRE[via] } });
  let r: [Sito, Pagina] | null = FISSE[via] ? [FISSE[via][0], FISSE[via][1]()] : null;
  if (via === "/sea-trade/pesci") r = [trade.sito, trade.elenco((url.searchParams.get("q") || "").slice(0, 60))];
  else if (via === "/sea-trade/fresco") r = [trade.sito, trade.fresco(url.searchParams.get("tipo") || "")];
  else if (via.startsWith("/sea-trade/pesci/")) { const p = trade.pesce(via.slice(17)); if (p) r = [trade.sito, p]; }
  if (r) { conta(req, r[0].k); return serviDa(r[0], via, r[1]); }
  if (via === "/sea-trade/pesci.json") return testo(JSON.stringify(trade.PESCI.map((p) => [p.k, p.nome, p.altri, p.latino, p.carta ? 1 : 0])), "application/json");
  if (via === "/robots.txt") return testo(`User-agent: *\nAllow: /\nDisallow: /api/\n${indirizzo() ? `Sitemap: ${indirizzo()}/sitemap.xml\n` : ""}`, "text/plain");
  if (via === "/sitemap.xml") return testo(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${vie().map((v) => `<url><loc>${indirizzo()}${v}</loc></url>`).join("")}</urlset>`, "application/xml");
  return null;
}
const persa = (via: string) => { const s = Object.values(SITI).find((x) => x.via !== "/" && via.startsWith(x.via)) || gruppo.sito; return serviDa(s, via, { titolo: "Pagina non trovata", indice: false, stato: 404, classe: "interna", corpo: `<section class="persa"><div class="dentro"><h1>Qui non c’è niente</h1><p>L’indirizzo è cambiato, oppure c’è un errore di battitura.</p><a class="b primo grande" href="${s.via}">Torna a ${e(s.nome)}</a></div></section>` }); };

/* ---------------- chi scrive dal sito ---------------- */
async function scrive(req: Request, ip: string): Promise<Response> {
  const o = req.headers.get("origin"), host = req.headers.get("host"), js = /json/.test(req.headers.get("accept") || ""); if (o && host && new URL(o).host !== host) return B.json({ errore: "Richiesta non permessa" }, 403);
  const t = await req.text(); if (t.length > 8000) return B.json({ errore: "Il messaggio è troppo lungo" }, 413);
  const f = Object.fromEntries(new URLSearchParams(t)), s = SITI[f.da] || gruppo.sito; let errore = "", stato = 200;
  try {
    if (!String(f.nome || "").trim() || !String(f.contatto || "").trim()) throw Object.assign(new Error("Scrivi il tuo nome e come risponderti"), { stato: 400 });
    if (!/@.+\.|\d[\d\s./-]{6,}/.test(f.contatto)) throw Object.assign(new Error("Controlla l’email o il numero: così non riusciamo a risponderti"), { stato: 400 });
    if (!f.sito) B.gruppo.segnala({ tipo: "messaggio", testo: [f.cosa && `Che cosa serve: ${f.cosa}`, f.cane && `Cane: ${f.cane}`, f.testo].filter(Boolean).join("\n"), nome: f.nome, contatto: f.contatto, dove: `Sito ${s.nome}` }, null, ip);
  } catch (x: any) { if (!x?.stato) console.error("messaggio", x); errore = x?.stato ? x.message : "Non siamo riusciti a prendere il messaggio: riprova tra poco"; stato = x?.stato || 500; }
  if (js) return errore ? B.json({ errore }, stato) : B.json({ ok: true });
  return serviDa(s, "/scrivi", { titolo: errore ? "Manca qualcosa" : "Messaggio arrivato", indice: false, stato, classe: "interna", corpo: `<section class="persa"><div class="dentro"><h1>${errore ? "Manca qualcosa" : "Messaggio arrivato"}</h1><p>${errore ? e(errore) + "." : "Grazie. Ti rispondiamo al contatto che hai lasciato."}</p><a class="b primo grande" href="${s.via}#scrivi">${errore ? "Torna al modulo" : `Torna a ${e(s.nome)}`}</a></div></section>` });
}

const server = Bun.serve({
  port: Number(process.env.PORT || 3000), maxRequestBodySize: 200_000, idleTimeout: 30,
  async fetch(req, server) {
    const url = new URL(req.url), via = url.pathname, ip = B.ipDi(req, server);
    try {
      const f = B.freno(req, ip, via.startsWith("/api/")); if (f) return f;
      if (via === "/scrivi" && req.method === "POST") return await scrive(req, ip);
      return pagina(req, via, url) || (/^\/(health|version\.json|gruppo\.svg|api\/(gruppo|centrale))(\/|$)/.test(via) ? await B.comuni(req, via, ip) : null) || B.statico(req, via) || (via.startsWith("/api/") ? B.json({ errore: "Non trovato" }, 404) : persa(via));
    } catch (x) { return sbaglio(x, B.json, via); }
  },
  error(x) { console.error(x); return new Response("Errore", { status: 500 }); },
});
/* il server dorme quando nessuno lo usa: la copia del giorno si fa al risveglio */
setTimeout(() => { const d = new Date().toISOString().slice(0, 10); if (B.conf("copia") !== d) try { B.copia(); B.metti("copia", d); } catch (x) { console.error("copia non riuscita", x); } }, 4000).unref?.();
console.log(`Siti Dama Group ${VERSIONE} pronti sulla porta ${server.port}: ${Object.keys(SITI).length} siti, ${MARCHI.length} marchi, ${trade.PESCI.length} pesci`);
