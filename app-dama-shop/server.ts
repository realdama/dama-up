/* I negozi di Dama Group: Damessence, I love Bags e Dama Shop. Lo stesso motore, tre insegne: decide la variabile MARCA.
   Pagine fatte dal server (si leggono anche senza JavaScript), carrello e ordini nel server, pannello di gestione in /gestione.
   Proprietà di Dama Group. */
import { join } from "node:path";
import { existsSync } from "node:fs";
import { base, sbaglio } from "./base.ts";
import { MARCHE } from "./marche.ts";
import { apri } from "./negozio.ts";
import { pagine } from "./pagine.ts";

export const VERSIONE = "1.3";
const M = MARCHE[process.env.MARCA || ""];
if (!M) { console.error("Manca MARCA: damessence, ilovebags o shop."); process.exit(1); }
const DATI = process.env.DATA_DIR || "/data";
if (!process.env.DATA_DIR && !existsSync("/data") && process.env.NODE_ENV === "production") { console.error("Manca il volume /data: senza, gli ordini sparirebbero. Il server non parte."); process.exit(1); }
const SHIELD = process.env.SHIELD_URL || "https://dama-shield.up.railway.app", CHIAVE_SHIELD = process.env.SHIELD_KEY || "";
const aShield = (tipo: string, dettagli: string, livello = "attenzione") => { if (CHIAVE_SHIELD.length < 20) return; fetch(SHIELD + "/api/shield/anomalia", { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + CHIAVE_SHIELD }, body: JSON.stringify({ app: M.nome, tipo, dettagli, livello }), signal: AbortSignal.timeout(6000) }).catch(() => {}); };
export const CSP = "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self'; media-src 'self' blob:; worker-src 'self'; manifest-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self' https://checkout.stripe.com; object-src 'none'; upgrade-insecure-requests";

const B: any = base({
  app: M.k, nome: M.nome, versione: VERSIONE, dataDir: DATI, pubblico: join(import.meta.dir, "public"), cookie: "ng_s", maxProfili: 12, csp: CSP,
  permessi: "camera=(self), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()",
  attivazioneHash: process.env.ATTIVAZIONE_HASH, email: process.env.RESET_EMAIL, centraleKey: process.env.CENTRALE_KEY, vapidMail: "https://dama-group.up.railway.app", passaggi: 3000,
  sigla: M.k, gruppoChiave: process.env.GRUPPO_KEY, gruppoHash: process.env.GRUPPO_HASH,
  numeri: () => { const n = N.numeri(); return { ordini30: n.ordini30, daFare: n.daFare, prodotti: n.prodotti, inAttesa: n.attesa }; },
  bella: () => { const n = N.numeri(); return { fa: [["Ordini negli ultimi 30 giorni", n.ordini30], ["Profili dei clienti", n.profili], ["Prodotti in vetrina", n.prodotti]], oggi: [["In attesa dell’apertura", n.attesa]], fare: [["Ordini da preparare", n.daFare, "/gestione#ordini"], ["Messaggi da leggere", n.messaggi, "/gestione#messaggi"], ["Recessi da chiudere", n.recessi, "/gestione#ordini"]].filter((x) => x[1] as number > 0) as any }; },
  anomalia: aShield,
});
const N: any = apri(B, M, { stripe: process.env.STRIPE_KEY, stripeSegreto: process.env.STRIPE_WEBHOOK, resend: process.env.RESEND_KEY, mailDa: process.env.MAIL_DA, indirizzo: () => "https://" + String(B.insieme.indirizzi().vero || "").replace(/^https?:\/\//, "").replace(/\/$/, ""), anomalia: (t, d, l) => B.anomalia(t, d, l) });
const pagina = pagine(N, M, B, { versione: VERSIONE, csp: CSP, siti: { damessence: process.env.URL_DAMESSENCE || "", ilovebags: process.env.URL_ILOVEBAGS || "", shop: process.env.URL_SHOP || "" } });

const server = Bun.serve({
  port: Number(process.env.PORT || 3000), maxRequestBodySize: 4_000_000, idleTimeout: 30,
  async fetch(req, server) {
    const url = new URL(req.url), via = url.pathname, ip = B.ipDi(req, server);
    try {
      const f = B.freno(req, ip, via.startsWith("/api/")); if (f) return f;
      return (await N.perTutti(req, via, ip)) || (await N.gestione(req, via)) || (await B.comuni(req, via, ip)) || pagina(req, via, url) || B.statico(req, via) || (via.startsWith("/api/") ? B.json({ errore: "Non trovato" }, 404) : pagina(req, "/404", url)!);
    } catch (e) { return sbaglio(e, B.json, via); }
  },
  error(e) { console.error(e); return new Response("Errore", { status: 500 }); },
});
/* il server dorme quando nessuno lo usa: la copia del giorno si fa al risveglio */
setTimeout(() => { const d = new Date().toISOString().slice(0, 10); if (B.conf("copia") !== d) try { B.copia(); B.metti("copia", d); } catch (e) { console.error("copia non riuscita", e); } }, 4000).unref?.();
console.log(`${M.nome} ${VERSIONE} pronto sulla porta ${server.port}${process.env.ATTIVAZIONE_HASH ? "" : ", manca ATTIVAZIONE_HASH: il primo profilo non si può creare"}`);
