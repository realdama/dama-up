/* Il cuore dei negozi di Dama Group: catalogo, conti, ordini, tessera punti, sconti, recensioni, recesso e pannello di gestione.
   I prezzi li calcola sempre il server: dal telefono arrivano solo codici e quantità. */
import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { id, riga, testo, no } from "./base.ts";
import type { Marca, Prodotto } from "./marche.ts";

const MIN = 60_000, ORA = 60 * MIN, GIORNO = 24 * ORA;
const sha = (s: string) => createHash("sha256").update(s).digest("hex");
const LETTERE = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
export const codice = (n: number) => { let c = ""; while (c.length < n) for (const b of randomBytes(24)) if (b < 248 && c.length < n) c += LETTERE[b % 31]; return c; };
export const euro = (c: number) => (c / 100).toLocaleString("it-IT", { style: "currency", currency: "EUR" });
const emailOk = (x: unknown) => { const s = String(x ?? "").trim().toLowerCase(); return s.length <= 120 && /^[a-z0-9._%+-]+@(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,24}$/.test(s) && !s.includes("..") ? s : ""; };
const ibanOk = (x: string) => { const s = x.replace(/\s+/g, "").toUpperCase(); if (!/^[A-Z]{2}\d{2}[A-Z0-9]{10,30}$/.test(s)) return false; let r = 0; for (const c of (s.slice(4) + s.slice(0, 4)).replace(/[A-Z]/g, (l) => String(l.charCodeAt(0) - 55))) r = (r * 10 + +c) % 97; return r === 1; };
/* indirizzi usa e getta più comuni: non bloccano l'ordine, lo segnano da controllare */
const USA_E_GETTA = /@(mailinator|yopmail|guerrillamail|10minutemail|tempmail|temp-mail|trashmail|sharklasers|getnada|dispostable|maildrop|throwawaymail|fakeinbox|mohmal)\./;
export const STATI: Record<string, string> = { nuovo: "Ricevuto", pagato: "Pagato", preparo: "In preparazione", spedito: "Spedito", pronto: "Pronto da ritirare", consegnato: "Consegnato", annullato: "Annullato", reso: "Reso" };
export const PAGAMENTI: Record<string, string> = { carta: "Carta", bonifico: "Bonifico", paypal: "PayPal", contrassegno: "Alla consegna", ritiro: "Quando ritiri" };

export type Impostazioni = {
  aperto: boolean; annuncio: string;
  societa: { nome: string; piva: string; rea: string; indirizzo: string; email: string; telefono: string; responsabile: string };
  spedizione: { attiva: boolean; costo: number; gratisDa: number; tempi: string; ritiro: boolean; ritiroDove: string };
  pagamenti: { bonifico: boolean; intestatario: string; iban: string; contrassegno: boolean; contrassegnoCosto: number; paypal: boolean; paypalLink: string };
  pedine: { attive: boolean; soglia: number; valore: number }; creaPrezzo: number; cofanettoSconto: number;
  social: { instagram: string; tiktok: string };
};
export type Riga = { k: string; n: number; fatta?: any };
type Conto = { righe: { k: string; n: number; nome: string; sotto: string; prezzo: number; totale: number; img: string; via: string; errore?: string; fatta?: any }[]; subtotale: number; sconto: number; scontoNome: string; pedine: number; buono: number; spedizione: number; contrassegno: number; totale: number; errori: string[]; mancaGratis: number };

/** «89», «89,00», «€ 1.250,00», «89.50»: sempre centesimi; vuoto o senza numeri = null */
export function centesimi(x: unknown): number | null {
  let s = String(x ?? "").replace(/[^\d,.]/g, ""); if (!/\d/.test(s)) return null; const v = s.lastIndexOf(","), p = s.lastIndexOf(".");
  if (v >= 0 && p >= 0) s = v > p ? s.replace(/\./g, "").replace(",", ".") : s.replace(/,/g, ""); else if (v >= 0) s = s.replace(",", "."); else if (p >= 0 && !/\.\d{1,2}$/.test(s)) s = s.replace(/\./g, "");
  const n = Math.round(Number(s) * 100); return Number.isFinite(n) && n >= 0 && n < 10_000_000 ? n : null;
}
export const codiceArticolo = (x: unknown) => riga(x, 40).toUpperCase().replace(/^['"]+|['"]+$/g, "");
const COLONNE: [string, RegExp][] = [["codice", /^(cod(ice)?|sku|articolo|art|barcode|ean|rif(erimento)?)\b/], ["nome", /^(nome|modello|prodotto|descrizione|borsa)\b/], ["prezzo", /^(prezzo|listino|euro|€|costo)/], ["scorte", /^(quant|q\.?t|scort|pezzi|disponibil|giacenza|n\b)/], ["materiale", /^material/], ["misure", /^(misur|dimension)/], ["paese", /^(paese|fatt[oa] in|origine|made)/], ["colore", /^colou?r/]];
/** un elenco incollato da un messaggio o da un foglio: codice, nome, prezzo, quantità. Se la prima riga dà i nomi alle colonne, l'ordine è libero */
export function leggiElenco(t: unknown) {
  const righe = String(t ?? "").replace(/^\ufeff/, "").split(/\r?\n/).filter((x) => x.trim()).slice(0, 600), conta = (c: string) => righe.filter((r) => r.includes(c)).length;
  const sep = ["\t", ";", "|"].map((c) => [c, conta(c)] as const).sort((a, b) => b[1] - a[1])[0], taglia = (r: string) => (sep && sep[1] ? r.split(sep[0]) : r.split(/,(?!\d{2}(?:\D|$))/)).map((x) => x.trim().replace(/^"(.*)"$/s, "$1").replace(/""/g, '"').trim());
  let ordine = ["codice", "nome", "prezzo", "scorte"]; if (righe.length) { const nomi = taglia(righe[0]).map((x) => COLONNE.find(([, re]) => re.test(x.toLowerCase()))?.[0] || ""); if (nomi.includes("codice") && nomi.filter(Boolean).length > 1 && !/\d{2}/.test(righe[0])) { ordine = nomi; righe.shift(); } }
  return righe.map((r) => { const o: Record<string, string> = {}; taglia(r).forEach((x, i) => { if (ordine[i] && x) o[ordine[i]] = x; }); const q = (o.scorte || "").replace(/\D/g, ""); return { codice: codiceArticolo(o.codice), nome: riga(o.nome, 60), prezzo: centesimi(o.prezzo), scorte: q ? Math.min(100000, Number(q)) : null, materiale: riga(o.materiale, 300), misure: riga(o.misure, 120), paese: riga(o.paese, 60), colore: riga(o.colore, 20) }; });
}
export function apri(B: any, M: Marca, o: { stripe?: string; stripeSegreto?: string; resend?: string; mailDa?: string; indirizzo: () => string; anomalia: (t: string, d: string, l?: string) => void }) {
  const { db, uno, tutti, fai, conf, metti, json, corpo } = B;
  for (const q of [
    "prodotti(k TEXT PRIMARY KEY, slug TEXT NOT NULL UNIQUE, nome TEXT NOT NULL, cat TEXT NOT NULL, prezzo INTEGER NOT NULL, prima INTEGER NOT NULL DEFAULT 0, scorte INTEGER, stato TEXT NOT NULL DEFAULT 'presto', ordine INTEGER NOT NULL DEFAULT 0, tipo TEXT NOT NULL, dati TEXT NOT NULL DEFAULT '{}', foto TEXT NOT NULL DEFAULT '[]', venduti INTEGER NOT NULL DEFAULT 0, creato INTEGER NOT NULL, agg INTEGER NOT NULL)",
    "foto(id TEXT PRIMARY KEY, tipo TEXT NOT NULL, dati BLOB NOT NULL, quando INTEGER NOT NULL)",
    "clienti(id TEXT PRIMARY KEY, h TEXT NOT NULL UNIQUE, tessera TEXT NOT NULL UNIQUE, nome TEXT NOT NULL DEFAULT '', email TEXT NOT NULL DEFAULT '', punti INTEGER NOT NULL DEFAULT 0, dati TEXT NOT NULL DEFAULT '{}', creato INTEGER NOT NULL, visto INTEGER NOT NULL)",
    "punti(id INTEGER PRIMARY KEY AUTOINCREMENT, cid TEXT NOT NULL, quando INTEGER NOT NULL, n INTEGER NOT NULL, perche TEXT NOT NULL)",
    "ordini(id TEXT PRIMARY KEY, numero TEXT NOT NULL UNIQUE, t TEXT NOT NULL UNIQUE, cid TEXT NOT NULL DEFAULT '', quando INTEGER NOT NULL, stato TEXT NOT NULL, pagamento TEXT NOT NULL, pagato INTEGER NOT NULL DEFAULT 0, consegna TEXT NOT NULL, cliente TEXT NOT NULL, conto TEXT NOT NULL, totale INTEGER NOT NULL, storia TEXT NOT NULL DEFAULT '[]', spedito TEXT NOT NULL DEFAULT '{}', rischio INTEGER NOT NULL DEFAULT 0, motivi TEXT NOT NULL DEFAULT '', ip TEXT NOT NULL DEFAULT '', nota TEXT NOT NULL DEFAULT '', agg INTEGER NOT NULL)",
    "sconti(codice TEXT PRIMARY KEY, tipo TEXT NOT NULL, valore INTEGER NOT NULL, minimo INTEGER NOT NULL DEFAULT 0, fino INTEGER NOT NULL DEFAULT 0, massimo INTEGER NOT NULL DEFAULT 0, usi INTEGER NOT NULL DEFAULT 0, attivo INTEGER NOT NULL DEFAULT 1, nota TEXT NOT NULL DEFAULT '', creato INTEGER NOT NULL)",
    "avvisami(email TEXT NOT NULL, k TEXT NOT NULL DEFAULT '', quando INTEGER NOT NULL, PRIMARY KEY(email, k))",
    "messaggi(id TEXT PRIMARY KEY, quando INTEGER NOT NULL, nome TEXT NOT NULL, contatto TEXT NOT NULL, testo TEXT NOT NULL, letto INTEGER NOT NULL DEFAULT 0)",
    "recensioni(id TEXT PRIMARY KEY, k TEXT NOT NULL, ordine TEXT NOT NULL, voto INTEGER NOT NULL, testo TEXT NOT NULL, nome TEXT NOT NULL, quando INTEGER NOT NULL, stato TEXT NOT NULL DEFAULT 'nuova', risposta TEXT NOT NULL DEFAULT '', UNIQUE(k, ordine))",
    "recessi(id TEXT PRIMARY KEY, ordine TEXT NOT NULL, quando INTEGER NOT NULL, nome TEXT NOT NULL, email TEXT NOT NULL, righe TEXT NOT NULL, stato TEXT NOT NULL DEFAULT 'nuovo')",
    "sedi(id TEXT PRIMARY KEY, nome TEXT NOT NULL, indirizzo TEXT NOT NULL, citta TEXT NOT NULL, orari TEXT NOT NULL DEFAULT '', telefono TEXT NOT NULL DEFAULT '', ordine INTEGER NOT NULL DEFAULT 0)",
  ]) db.exec("CREATE TABLE IF NOT EXISTS " + q);
  db.exec("CREATE INDEX IF NOT EXISTS ordini_q ON ordini(quando)"); db.exec("CREATE INDEX IF NOT EXISTS punti_c ON punti(cid)");

  /* catalogo di partenza: ogni prodotto entra una volta sola, poi comanda il pannello */
  const seme: string[] = JSON.parse(conf("seme") || "[]");
  M.prodotti.forEach((x, i) => { if (seme.includes(x.k)) return; const { k, slug, nome, cat, prezzo, tipo, ...d } = x; fai("INSERT OR IGNORE INTO prodotti(k,slug,nome,cat,prezzo,ordine,tipo,dati,creato,agg) VALUES(?,?,?,?,?,?,?,?,?,?)", k, slug, nome, cat, prezzo, i * 10, tipo, JSON.stringify(d), Date.now(), Date.now()); seme.push(k); });
  metti("seme", JSON.stringify(seme));

  const BASE: Impostazioni = {
    aperto: false, annuncio: "", societa: { nome: "", piva: "", rea: "", indirizzo: "", email: "", telefono: "", responsabile: "" },
    spedizione: { attiva: true, costo: 590, gratisDa: 4900, tempi: "", ritiro: false, ritiroDove: "" },
    pagamenti: { bonifico: false, intestatario: "", iban: "", contrassegno: false, contrassegnoCosto: 0, paypal: false, paypalLink: "" },
    pedine: { attive: true, soglia: M.pedine.soglia, valore: M.pedine.valore }, creaPrezzo: M.crea?.prezzo || 0, cofanettoSconto: M.cofanetto?.sconto || 0, social: { instagram: "", tiktok: "" },
  };
  const imp = (): Impostazioni => { const x = JSON.parse(conf("negozio") || "{}"); const u: any = { ...BASE, ...x }; for (const g of ["societa", "spedizione", "pagamenti", "pedine", "social"] as const) u[g] = { ...BASE[g], ...(x[g] || {}) }; return u; };

  /* ---------------- prodotti ---------------- */
  type P = { k: string; slug: string; nome: string; cat: string; prezzo: number; prima: number; scorte: number | null; stato: string; ordine: number; tipo: Prodotto["tipo"]; foto: string[]; venduti: number } & Record<string, any>;
  const daRiga = (r: any): P => ({ ...JSON.parse(r.dati), k: r.k, slug: r.slug, nome: r.nome, cat: r.cat, prezzo: r.prezzo, prima: r.prima, scorte: r.scorte, stato: r.stato, ordine: r.ordine, tipo: r.tipo, foto: JSON.parse(r.foto), venduti: r.venduti });
  let memoria: P[] | null = null; const scorda = () => { memoria = null; };
  const prodotti = () => (memoria ||= tutti("SELECT * FROM prodotti ORDER BY ordine, nome").map(daRiga));
  const prodotto = (k: string) => prodotti().find((x) => x.k === k);
  const DISEGNI = new Set(M.prodotti.map((x) => x.k)), img = (x: P, i = 0) => (x.foto[i] ? `/foto/${x.foto[i]}` : `/m/${M.k}/p/${DISEGNI.has(x.k) ? x.k : "senza"}.webp`);
  const conCodice = (c: string) => (c ? prodotti().find((x) => (x.codice || "") === c) : undefined), indirizzo = (nome: string, k: string) => { const s = nome.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || k; return prodotti().some((x) => x.slug === s && x.k !== k) ? s + "-" + k.slice(-3) : s; };
  /** che cosa manca per poterlo vendere davvero: obblighi di legge e consigli */
  function mancano(x: P) {
    const v = (c: string) => String(x[c] ?? "").trim() !== "", l: string[] = [], c: string[] = [];
    if (!(x.prezzo > 0)) l.push("il prezzo");
    if (x.tipo === "cosmetico") { if (!v("inci")) l.push("l’elenco degli ingredienti (INCI)"); if (!v("peso")) l.push("quanto contiene"); if (!v("pao")) l.push("i mesi dopo l’apertura o la scadenza"); if (!v("paese")) l.push("dove è fatto"); if (!x.cpnp) l.push("la notifica al portale europeo dei cosmetici (CPNP)"); if (!imp().societa.responsabile) l.push("la persona responsabile del cosmetico (Impostazioni)"); }
    if (x.tipo === "borsa") { if (!v("materiale")) l.push("il materiale"); if (!v("misure")) l.push("le misure"); if (!v("paese")) l.push("dove è fatta"); }
    if (x.tipo === "casa") { if (!v("avvertenze")) l.push("le avvertenze dell’etichetta (CLP)"); if (!v("peso")) l.push("quanto pesa"); }
    if (x.tipo === "oggetto" && !v("materiale")) l.push("il materiale");
    if (!x.foto.length && !x.vera) c.push(DISEGNI.has(x.k) ? "la foto vera: per ora c’è un disegno" : "la foto"); if (x.scorte === null) c.push("le scorte: ora sono senza limite");
    if (x.sembraCibo && !x.formaOk) l.push("il controllo della forma: un bambino non deve poterlo scambiare per cibo (direttiva 87/357/CEE)");
    return { obblighi: l, consigli: c };
  }
  const vendibile = (x: P) => x.stato === "vendita" && !mancano(x).obblighi.length && (x.scorte === null || x.scorte > 0);
  const voti = (k: string) => uno("SELECT COUNT(*) AS n, COALESCE(AVG(voto),0) AS m FROM recensioni WHERE k=? AND stato='online'", k);
  const pubblico = (x: P) => { const r = voti(x.k); return { k: x.k, slug: x.slug, nome: x.nome, codice: x.codice || "", cat: x.cat, prezzo: x.prezzo, prima: x.prima, peso: x.peso || "", riga: x.riga, testo: x.testo, profumo: x.profumo || "", occasione: x.occasione || "", dentro: x.dentro || "", mossa: x.mossa || "", tag: x.tag || [], tono: x.tono, tipo: x.tipo, img: img(x), foto: x.foto.length ? x.foto.map((_, i) => img(x, i)) : [img(x)], disegno: !x.foto.length && !x.vera, senza: !x.foto.length && !DISEGNI.has(x.k), vendita: imp().aperto && vendibile(x), finito: x.stato === "vendita" && x.scorte !== null && x.scorte <= 0, poche: x.scorte !== null && x.scorte > 0 && x.scorte <= 5 ? x.scorte : 0, voti: r.n, voto: Math.round(r.m * 10) / 10, via: `/p/${x.slug}` }; };
  const inVetrina = () => prodotti().filter((x) => x.stato !== "nascosto");

  /* ---------------- negozio pronto? ---------------- */
  const pagamentiAttivi = (i = imp()) => [o.stripe && "carta", i.pagamenti.bonifico && ibanOk(i.pagamenti.iban) && i.pagamenti.intestatario && "bonifico", i.pagamenti.paypal && /^https:\/\/(www\.)?paypal\.(me|com)\//.test(i.pagamenti.paypalLink) && "paypal", i.pagamenti.contrassegno && "contrassegno", i.spedizione.ritiro && "ritiro"].filter(Boolean) as string[];
  function mancaPerAprire() {
    const i = imp(), l: [string, string][] = [];
    if (!i.societa.nome) l.push(["Il nome della ditta", "impostazioni"]); if (!/^\d{11}$/.test(i.societa.piva.replace(/\D/g, ""))) l.push(["La partita IVA", "impostazioni"]); if (!i.societa.indirizzo) l.push(["L’indirizzo della sede", "impostazioni"]); if (!emailOk(i.societa.email)) l.push(["L’email per i clienti", "impostazioni"]);
    if (!i.spedizione.attiva && !i.spedizione.ritiro) l.push(["Spedizione o ritiro in negozio", "impostazioni"]); if (i.spedizione.attiva && !i.spedizione.tempi) l.push(["I tempi di spedizione", "impostazioni"]);
    if (!pagamentiAttivi(i).length) l.push(["Almeno un modo per pagare", "impostazioni"]); if (!prodotti().some(vendibile)) l.push(["Almeno un prodotto pronto per la vendita", "prodotti"]);
    return l;
  }

  /* ---------------- conti: sempre rifatti qui ---------------- */
  function conti(righe: Riga[], x: { codice?: string; consegna?: string; pagamento?: string; dama?: boolean }, cl: any): Conto {
    const i = imp(), errori: string[] = [], out: Conto["righe"] = [], presi = new Map<string, number>();
    const prendi = (p: P, n: number) => { const t = (presi.get(p.k) || 0) + n; presi.set(p.k, t); return p.scorte === null || p.scorte >= t; };
    for (const r of (Array.isArray(righe) ? righe : []).slice(0, 40)) {
      const n = Math.max(1, Math.min(20, Math.floor(Number(r?.n) || 1)));
      if (r.k === "crea" && M.crea) {
        const f = r.fatta || {}, c1 = M.crea.colori.find((c) => c[2] === f.c1), c2 = M.crea.colori.find((c) => c[2] === f.c2), pr = M.crea.profumi.find((c) => c[0] === f.pr), so = M.crea.sopra.find((c) => c[0] === f.so), nome = riga(f.nome, 18);
        if (!c1 || !c2 || !pr || !so) { errori.push("La bomba creata da te non è completa: rifalla"); continue; }
        const ok = i.aperto && conf("crea.vendita") === "1"; out.push({ k: "crea", n, nome: nome ? `Bomba «${nome}»` : "La tua bomba", sotto: `${c1[0]} e ${c2[0].toLowerCase()}, ${pr[1].toLowerCase()}${so[0] === "niente" ? "" : `, ${so[1].toLowerCase()}`}`, prezzo: i.creaPrezzo, totale: i.creaPrezzo * n, img: "", via: "/crea", fatta: { c1: c1[2], c2: c2[2], pr: pr[0], so: so[0], nome }, ...(ok ? {} : { errore: "Non ancora in vendita" }) }); continue;
      }
      if (r.k === "cofanetto" && M.cofanetto) {
        const l = (Array.isArray(r.fatta?.pezzi) ? r.fatta.pezzi : []).slice(0, M.cofanetto.pezzi).map((k: string) => prodotto(String(k))).filter((p: P | undefined) => p && p.cat === M.cofanetto!.cat) as P[];
        if (l.length !== M.cofanetto.pezzi) { errori.push("Il cofanetto non è pieno: finiscilo prima di ordinare"); continue; }
        const pieno = l.reduce((s, p) => s + p.prezzo, 0), prezzo = Math.round((pieno * (100 - i.cofanettoSconto)) / 100), ok = i.aperto && l.every(vendibile) && l.map((p) => prendi(p, n)).every(Boolean);
        out.push({ k: "cofanetto", n, nome: "Il tuo cofanetto", sotto: l.map((p) => p.nome).join(", "), prezzo, totale: prezzo * n, img: img(l[0]), via: "/cofanetto", fatta: { pezzi: l.map((p) => p.k), biglietto: testo(r.fatta?.biglietto, 200) }, ...(ok ? {} : { errore: "Uno dei pezzi non è disponibile" }) }); continue;
      }
      const p = prodotto(String(r?.k || "")); if (!p || p.stato === "nascosto") { errori.push("Un prodotto non c’è più: l’abbiamo tolto dal carrello"); continue; }
      const c = prendi(p, n), e = !i.aperto ? "Il negozio apre tra poco" : !vendibile(p) ? (p.scorte !== null && p.scorte <= 0 ? "Finito" : "Non ancora in vendita") : !c ? `Ne restano ${p.scorte}` : "";
      out.push({ k: p.k, n, nome: p.nome, ...(p.codice ? { codice: p.codice } : {}), sotto: p.peso || "", prezzo: p.prezzo, totale: p.prezzo * n, img: img(p), via: `/p/${p.slug}`, ...(e ? { errore: e } : {}) });
    }
    const subtotale = out.reduce((s, r) => s + r.totale, 0); let sconto = 0, scontoNome = "", spedGratis = false, buono = 0;
    const s = x.codice ? uno("SELECT * FROM sconti WHERE codice=? AND attivo=1", riga(x.codice, 24).toUpperCase().replace(/[^A-Z0-9]/g, "")) : null;
    if (x.codice && !s) errori.push("Questo codice non esiste o è finito");
    else if (s) {
      if (s.fino && s.fino < Date.now()) errori.push("Questo codice è scaduto"); else if (s.massimo && s.usi >= s.massimo) errori.push("Questo codice è già stato usato"); else if (subtotale < s.minimo) errori.push(`Il codice vale da ${euro(s.minimo)} di spesa`);
      else { scontoNome = s.codice; if (s.tipo === "percento") sconto = Math.round((subtotale * s.valore) / 100); else if (s.tipo === "euro") sconto = Math.min(subtotale, s.valore); else if (s.tipo === "spedizione") spedGratis = true; else if (s.tipo === "buono") buono = s.valore; }
    }
    const pedine = x.dama && cl && i.pedine.attive && cl.punti >= i.pedine.soglia ? Math.min(subtotale - sconto, i.pedine.valore) : 0, netto = subtotale - sconto - pedine;
    const ritiro = x.consegna === "ritiro" && i.spedizione.ritiro, soloBuoni = out.length > 0 && out.every((r) => prodotto(r.k)?.tipo === "buono");
    const spedizione = !out.length || ritiro || spedGratis || soloBuoni || (i.spedizione.gratisDa > 0 && netto >= i.spedizione.gratisDa) ? 0 : i.spedizione.costo, contrassegno = x.pagamento === "contrassegno" && !ritiro ? i.pagamenti.contrassegnoCosto : 0;
    const prima = netto + spedizione + contrassegno, usato = Math.min(prima, buono);
    return { righe: out, subtotale, sconto, scontoNome, pedine, buono: usato, spedizione, contrassegno, totale: prima - usato, errori, mancaGratis: !ritiro && !spedGratis && !soloBuoni && i.spedizione.gratisDa > 0 && out.length ? Math.max(0, i.spedizione.gratisDa - netto) : 0 };
  }

  /* ---------------- clienti: una tessera senza password, legata al telefono ---------------- */
  const cookieDi = (req: Request) => (req.headers.get("cookie") || "").match(/(?:^|;\s*)cli=([a-f0-9]{48})/)?.[1] || "";
  const cliente = (req: Request) => { const t = cookieDi(req); if (!t) return null; const c = uno("SELECT * FROM clienti WHERE h=?", sha(t)); if (c && c.visto < Date.now() - ORA) fai("UPDATE clienti SET visto=? WHERE id=?", Date.now(), c.id); return c; };
  const biscotto = (t: string) => `cli=${t}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${400 * 86400}`;
  function nuovoCliente() { const t = randomBytes(24).toString("hex"), c = id(8); fai("INSERT INTO clienti(id,h,tessera,creato,visto) VALUES(?,?,?,?,?)", c, sha(t), codice(8), Date.now(), Date.now()); return { c: uno("SELECT * FROM clienti WHERE id=?", c), t }; }
  const conCliente = (req: Request) => { const c = cliente(req); return c ? { c, h: {} as Record<string, string> } : (() => { const n = nuovoCliente(); return { c: n.c, h: { "Set-Cookie": biscotto(n.t) } as Record<string, string> }; })(); };
  const datiCl = (c: any) => JSON.parse(c.dati || "{}");
  const punti = (cid: string, n: number, perche: string) => { if (!cid || !n) return; fai("UPDATE clienti SET punti=MAX(0,punti+?) WHERE id=?", n, cid); fai("INSERT INTO punti(cid,quando,n,perche) VALUES(?,?,?,?)", cid, Date.now(), n, riga(perche, 80)); };
  const vistaCl = (c: any) => { const d = datiCl(c), i = imp(); return { tessera: c.tessera, nome: c.nome, punti: c.punti, soglia: i.pedine.soglia, valore: i.pedine.valore, attive: i.pedine.attive, preferiti: d.preferiti || [], indirizzo: d.indirizzo || null, avvisi: !!uno("SELECT 1 AS x FROM push WHERE uid=?", "c:" + c.id), ordini: tutti("SELECT numero, t, quando, stato, totale FROM ordini WHERE cid=? ORDER BY quando DESC LIMIT 30", c.id).map((r: any) => ({ ...r, stato: STATI[r.stato] })), mosse: tutti("SELECT quando, n, perche FROM punti WHERE cid=? ORDER BY id DESC LIMIT 20", c.id) }; };

  /* ---------------- email (solo se c'è un servizio collegato) e avvisi ---------------- */
  async function manda(a: string, oggetto: string, corpoT: string) {
    if (!o.resend || !o.mailDa || !emailOk(a)) return false;
    try { const r = await fetch("https://api.resend.com/emails", { method: "POST", headers: { Authorization: `Bearer ${o.resend}`, "Content-Type": "application/json" }, body: JSON.stringify({ from: o.mailDa, to: [a], subject: oggetto, text: corpoT }), signal: AbortSignal.timeout(8000) }); return r.ok; } catch { return false; }
  }
  const link = (or: any) => `${o.indirizzo()}/ordine/${or.t}`;
  function diAlCliente(or: any, titolo: string, corpoT: string) { if (or.cid) B.avvisa("c:" + or.cid, titolo, corpoT, `/ordine/${or.t}`); const c = JSON.parse(or.cliente); manda(c.email, `${titolo} (${or.numero})`, `Ciao ${c.nome},\n\n${corpoT}\n\nIl tuo ordine: ${link(or)}\n\n${M.nome}`); }

  /* ---------------- ordini ---------------- */
  const ordine = (t: string) => (/^[a-f0-9]{32}$/.test(t) ? uno("SELECT * FROM ordini WHERE t=?", t) : null);
  const freni = new Map<string, number[]>(); const troppo = (k: string, max: number, ms: number) => { const t = Date.now(), l = (freni.get(k) || []).filter((x) => x > t - ms); l.push(t); freni.set(k, l); if (freni.size > 4000) freni.clear(); return l.length > max; };
  function rischio(cl: any, totale: number, ip: string) {
    const m: string[] = [], u = tutti("SELECT cliente, stato FROM ordini WHERE ip=? AND quando>?", ip, Date.now() - GIORNO);
    if (u.length >= 3) m.push("tanti ordini dallo stesso posto in un giorno"); if (USA_E_GETTA.test(cl.email)) m.push("email usa e getta"); if (totale > 40000) m.push("importo alto"); if (/https?:|www\.|t\.me\//i.test(cl.note + cl.indirizzo)) m.push("un link nelle note");
    if (uno("SELECT 1 AS x FROM ordini WHERE stato IN ('annullato','reso') AND cliente LIKE ? LIMIT 1", `%"${cl.email.replace(/[%_]/g, "")}"%`)) m.push("un ordine annullato o reso in passato"); return m;
  }
  const passo = (or: any, stato: string, nota = "") => { const s = JSON.parse(or.storia); s.push([stato, Date.now(), riga(nota, 120)]); return JSON.stringify(s.slice(-30)); };
  const muoviScorte = (righe: any[], segno: 1 | -1) => { for (const r of righe) for (const k of r.k === "cofanetto" ? r.fatta.pezzi : [r.k]) if (k !== "crea") fai("UPDATE prodotti SET scorte=CASE WHEN scorte IS NULL THEN NULL ELSE scorte+? END, venduti=MAX(0,venduti-?) WHERE k=?", segno * r.n, segno * r.n, k); scorda(); };
  async function nuovoOrdine(b: any, req: Request, ip: string) {
    if (b.sito) return { ok: true }; const i = imp(); if (!i.aperto) no(409, "Il negozio non è ancora aperto");
    const ipH = sha("ip:" + ip).slice(0, 16); if (troppo("ord:" + ipH, 60, ORA)) no(429, "Troppi tentativi: riprova più tardi o scrivici"); // chi sbaglia a scrivere un campo può riprovare con calma
    const c = b.cliente || {}, consegna = b.consegna === "ritiro" && i.spedizione.ritiro ? "ritiro" : "spedizione"; if (consegna === "spedizione" && !i.spedizione.attiva) no(400, "Per ora si ritira solo in negozio");
    const cl = { nome: riga(c.nome, 60), email: emailOk(c.email), telefono: riga(c.telefono, 24), indirizzo: riga(c.indirizzo, 120), cap: riga(c.cap, 5), citta: riga(c.citta, 60), prov: riga(c.prov, 2).toUpperCase(), note: testo(c.note, 400) };
    if (cl.nome.length < 3) no(400, "Scrivi nome e cognome"); if (!cl.email) no(400, "Controlla l’email: serve per seguire l’ordine"); if (!/^\+?[\d ./-]{8,20}$/.test(cl.telefono)) no(400, "Controlla il numero di telefono: serve al corriere");
    if (consegna === "spedizione") { if (cl.indirizzo.length < 5 || !/\d/.test(cl.indirizzo)) no(400, "Scrivi via e numero civico"); if (!/^\d{5}$/.test(cl.cap)) no(400, "Il CAP ha cinque cifre"); if (cl.citta.length < 2) no(400, "Scrivi la città"); if (!/^[A-Z]{2}$/.test(cl.prov)) no(400, "La provincia sono due lettere"); }
    if (b.accetto !== true) no(400, "Per ordinare devi accettare le condizioni di vendita");
    const pag = String(b.pagamento || ""); if (!pagamentiAttivi(i).includes(pag) || (pag === "ritiro") !== (consegna === "ritiro" && pag === "ritiro")) no(400, "Scegli come pagare"); if (pag === "contrassegno" && consegna === "ritiro") no(400, "In negozio si paga al ritiro");
    const { c: cli, h } = conCliente(req), ct = conti(b.righe, { codice: b.codice, consegna, pagamento: pag, dama: b.dama === true }, cli);
    if (!ct.righe.length) no(400, "Il carrello è vuoto"); if (ct.errori.length) no(409, ct.errori[0]); const male = ct.righe.find((r) => r.errore); if (male) no(409, `${male.nome}: ${male.errore!.toLowerCase()}`);
    if (Number(b.totale) !== ct.totale) no(409, "I conti sono cambiati: ricontrolla il totale e riprova");
    if (troppo("fatti:" + ipH, 8, ORA)) { o.anomalia("ordini-a-raffica", "Più di 8 ordini in un’ora dallo stesso indirizzo"); no(429, "Hai fatto tanti ordini in poco tempo: riprova più tardi o scrivici"); }
    const oid = id(8), t = randomBytes(16).toString("hex"), motivi = rischio(cl, ct.totale, ipH), gratis = ct.totale === 0; let numero = "";
    db.transaction(() => {
      const anno = new Date().getFullYear(), n = Number(conf("numero." + anno) || 0) + 1; metti("numero." + anno, String(n)); numero = `${M.prefisso}-${String(anno).slice(2)}-${String(n).padStart(4, "0")}`;
      fai("INSERT INTO ordini(id,numero,t,cid,quando,stato,pagamento,pagato,consegna,cliente,conto,totale,storia,rischio,motivi,ip,agg) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)", oid, numero, t, cli.id, Date.now(), gratis ? "pagato" : "nuovo", pag, gratis ? 1 : 0, consegna, JSON.stringify(cl), JSON.stringify(ct), ct.totale, JSON.stringify([["nuovo", Date.now(), ""]]), motivi.length, motivi.join(", "), ipH, Date.now());
      muoviScorte(ct.righe, -1); if (ct.pedine) punti(cli.id, -i.pedine.soglia, `Usate per ${numero}`);
      if (ct.scontoNome) { fai("UPDATE sconti SET usi=usi+1 WHERE codice=?", ct.scontoNome); if (ct.buono) fai("UPDATE sconti SET valore=valore-?, attivo=CASE WHEN valore-?>0 THEN 1 ELSE 0 END WHERE codice=?", ct.buono, ct.buono, ct.scontoNome); }
      const d = datiCl(cli); if (b.ricorda !== false) d.indirizzo = { ...cl, note: "" }; fai("UPDATE clienti SET nome=?, email=?, dati=? WHERE id=?", cl.nome.split(" ")[0], cl.email, JSON.stringify(d), cli.id);
    })();
    const or = uno("SELECT * FROM ordini WHERE id=?", oid); if (gratis) buoniDi(or);
    B.avvisaCapi(`Nuovo ordine ${numero}`, `${cl.nome}, ${euro(ct.totale)}, ${PAGAMENTI[pag].toLowerCase()}${motivi.length ? ". Da controllare: " + motivi.join(", ") : ""}`, "/gestione#ordini"); if (motivi.length >= 2) o.anomalia("ordine-sospetto", `Ordine da controllare: ${motivi.join(", ")}`);
    diAlCliente(or, "Ordine ricevuto", `Abbiamo ricevuto il tuo ordine da ${euro(ct.totale)}.`);
    let vai = `/ordine/${t}?grazie`; if (pag === "carta" && !gratis) vai = (await stripeApri(or, cl)) || vai;
    return { dati: { ok: true, numero, vai }, h };
  }
  async function stripeApri(or: any, cl: any) {
    const f = new URLSearchParams({ mode: "payment", locale: "it", client_reference_id: or.id, customer_email: cl.email, success_url: `${link(or)}?pagato`, cancel_url: `${link(or)}?riprova`, "line_items[0][quantity]": "1", "line_items[0][price_data][currency]": "eur", "line_items[0][price_data][unit_amount]": String(or.totale), "line_items[0][price_data][product_data][name]": `${M.nome}, ordine ${or.numero}`, "metadata[ordine]": or.id });
    try { const r = await fetch("https://api.stripe.com/v1/checkout/sessions", { method: "POST", headers: { Authorization: `Bearer ${o.stripe}`, "Content-Type": "application/x-www-form-urlencoded", "Idempotency-Key": `${or.id}-${Math.floor(Date.now() / 600000)}` }, body: f, signal: AbortSignal.timeout(12000) }), j: any = await r.json(); if (r.ok && /^https:\/\/checkout\.stripe\.com\//.test(j.url)) return j.url as string; console.error("stripe", r.status, j?.error?.type); } catch (e: any) { console.error("stripe", e?.name); }
    return "";
  }
  /** la notizia del pagamento arriva da Stripe con la sua firma: senza firma giusta non si guarda nemmeno */
  async function stripeDice(req: Request) {
    const t = await req.text(), f = req.headers.get("stripe-signature") || "", q = f.match(/t=(\d+)/)?.[1] || "", v = [...f.matchAll(/v1=([a-f0-9]{64})/g)].map((x) => x[1]); if (!o.stripeSegreto || !q || !v.length || t.length > 200_000) return json({ errore: "Non trovato" }, 404);
    const a = createHmac("sha256", o.stripeSegreto).update(`${q}.${t}`).digest(); if (Math.abs(Date.now() / 1000 - +q) > 300 || !v.some((x) => { const b = Buffer.from(x, "hex"); return b.length === a.length && timingSafeEqual(a, b); })) { o.anomalia("pagamento-falso", "Una notizia di pagamento senza la firma giusta", "pericolo"); return json({ errore: "Firma sbagliata" }, 400); }
    const e = JSON.parse(t), s = e?.data?.object; if (e.type === "checkout.session.completed" && s?.payment_status === "paid") { const or = uno("SELECT * FROM ordini WHERE id=?", String(s.metadata?.ordine || "")); if (or && !or.pagato) { if (s.amount_total === or.totale && s.currency === "eur") segnaPagato(or, "Carta"); else o.anomalia("importo-diverso", `Pagamento diverso dal totale per ${or.numero}`, "pericolo"); } }
    return json({ ok: true });
  }
  /** i buoni regalo comprati diventano codici appena l'ordine è pagato */
  function buoniDi(or: any) { const c = JSON.parse(or.conto) as Conto, l: string[] = []; for (const r of c.righe) if (prodotto(r.k)?.tipo === "buono") for (let i = 0; i < r.n; i++) { const k = "B" + codice(9); fai("INSERT INTO sconti(codice,tipo,valore,massimo,nota,creato,fino) VALUES(?,?,?,0,?,?,?)", k, "buono", r.prezzo, or.numero, Date.now(), Date.now() + 730 * GIORNO); l.push(k); } return l; }
  function segnaPagato(or: any, come: string) { const st = or.stato === "nuovo" ? "pagato" : or.stato; fai("UPDATE ordini SET pagato=1, stato=?, storia=?, agg=? WHERE id=?", st, passo(or, "pagato", come), Date.now(), or.id); const i = imp(); if (or.cid && i.pedine.attive) punti(or.cid, Math.floor(or.totale / 100), `Ordine ${or.numero}`); const l = buoniDi(or); diAlCliente(or, "Pagamento ricevuto", `Il pagamento è arrivato${l.length ? `. Il tuo buono regalo: ${l.join(", ")}` : ": ora prepariamo il pacco"}.`); B.avvisaCapi(`Pagato ${or.numero}`, euro(or.totale), "/gestione#ordini"); }
  const buoniOrdine = (or: any) => tutti("SELECT codice, valore FROM sconti WHERE tipo='buono' AND nota=?", or.numero);
  /** fino a quando si può recedere: 14 giorni dalla consegna (se non sappiamo quando è arrivato, resta aperto) */
  const finoRecesso = (or: any) => { const c = (JSON.parse(or.storia) as any[]).filter((s) => s[0] === "consegnato").pop(); return c ? c[1] + 14 * GIORNO : 0; };
  const puoRecedere = (or: any) => !["annullato", "reso"].includes(or.stato) && (!finoRecesso(or) || Date.now() < finoRecesso(or) + GIORNO);
  function vistaOrdine(or: any) { const c = JSON.parse(or.cliente), i = imp(); return { ...or, cliente: c, conto: JSON.parse(or.conto) as Conto, storia: JSON.parse(or.storia) as [string, number, string][], spedito: JSON.parse(or.spedito), nomeStato: STATI[or.stato], recesso: puoRecedere(or), finoRecesso: finoRecesso(or), recessi: tutti("SELECT id, quando, nome, email, righe, stato FROM recessi WHERE ordine=? ORDER BY quando DESC", or.id).map((r: any) => ({ ...r, righe: JSON.parse(r.righe) })), buoni: or.pagato ? buoniOrdine(or) : [], recensiti: tutti("SELECT k FROM recensioni WHERE ordine=?", or.id).map((r: any) => r.k), bonifico: or.pagamento === "bonifico" && !or.pagato ? { intestatario: i.pagamenti.intestatario, iban: i.pagamenti.iban } : null, paypal: or.pagamento === "paypal" && !or.pagato ? i.pagamenti.paypalLink : "" }; }

  /* ---------------- vie per chi compra ---------------- */
  async function perTutti(req: Request, via: string, ip: string): Promise<Response | null> {
    const m = req.method, scrive = m === "POST", mio = () => { const og = req.headers.get("origin"); if (req.headers.get("x-dama") !== "1" || (og && new URL(og).host !== req.headers.get("host"))) no(403, "Richiesta non permessa"); };
    if (via === "/api/catalogo" && m === "GET") { const i = imp(); return json({ marca: M.k, nome: M.nome, aperto: i.aperto, categorie: M.categorie, prodotti: inVetrina().map(pubblico) }, 200, { "Access-Control-Allow-Origin": "*", "Cross-Origin-Resource-Policy": "cross-origin", "Cache-Control": "public, max-age=120" }); }
    const f = via.match(/^\/foto\/([a-f0-9]{16})$/); if (f && (m === "GET" || m === "HEAD")) { const r = uno("SELECT tipo, dati FROM foto WHERE id=?", f[1]); return r ? new Response(r.dati, { headers: { "Content-Type": r.tipo, "Cache-Control": "public, max-age=31536000, immutable", "X-Content-Type-Options": "nosniff", "Cross-Origin-Resource-Policy": "cross-origin" } }) : json({ errore: "Non trovata" }, 404); }
    if (via === "/api/pagamenti/stripe" && scrive) return stripeDice(req);
    if (via === "/api/carrello" && scrive) { mio(); const b = await corpo(req, 20_000), i = imp(), c = cliente(req); return json({ conto: conti(b.righe, b, c), aperto: i.aperto, tempi: i.spedizione.tempi, gratisDa: i.spedizione.gratisDa, spedisce: i.spedizione.attiva, ritiro: i.spedizione.ritiro ? i.spedizione.ritiroDove || "In negozio" : "", pagamenti: pagamentiAttivi(i), contrassegno: i.pagamenti.contrassegnoCosto, cliente: c ? vistaCl(c) : null }); }
    if (via === "/api/ordini" && scrive) { mio(); const r: any = await nuovoOrdine(await corpo(req, 30_000), req, ip); return json(r.dati || r, 200, r.h || {}); }
    const po = via.match(/^\/api\/ordini\/([a-f0-9]{32})\/(paga|recesso|recensione)$/);
    if (po && scrive) {
      mio(); const or = ordine(po[1]) || no(404, "Ordine non trovato"), b = await corpo(req, 8000), c = JSON.parse(or.cliente);
      if (po[2] === "paga") { if (or.pagato || or.pagamento !== "carta" || or.stato !== "nuovo") no(409, "Questo ordine non è da pagare con la carta"); const u = await stripeApri(or, c); return u ? json({ vai: u }) : json({ errore: "Il pagamento non risponde: riprova tra poco" }, 502); }
      if (po[2] === "recesso") {
        if (!puoRecedere(or)) no(409, "Il tempo per il recesso è finito: scrivici e vediamo insieme"); const ct = JSON.parse(or.conto) as Conto, nome = riga(b.nome, 60), em = emailOk(b.email), sc = (Array.isArray(b.righe) ? b.righe : []).map(Number).filter((x: number) => ct.righe[x]).slice(0, 40), righe = (sc.length ? sc : ct.righe.map((_, i) => i)).map((x: number) => `${ct.righe[x].n} × ${ct.righe[x].nome}`);
        if (nome.length < 3) no(400, "Scrivi nome e cognome"); if (!em) no(400, "Scrivi l’email dove vuoi la ricevuta"); if (b.conferma !== true) return json({ riepilogo: { numero: or.numero, nome, email: em, righe } });
        if (uno("SELECT 1 AS x FROM recessi WHERE ordine=? AND quando>?", or.id, Date.now() - 5 * MIN)) no(409, "Il recesso è già arrivato: trovi la ricevuta qui sotto"); const rid = id(8), q = Date.now(); fai("INSERT INTO recessi(id,ordine,quando,nome,email,righe) VALUES(?,?,?,?,?,?)", rid, or.id, q, nome, em, JSON.stringify(righe));
        const ric = ricevuta({ quando: q, nome, email: em, righe }, or), spedita = await manda(em, `Ricevuta del recesso, ordine ${or.numero}`, ric); B.avvisaCapi(`Recesso per ${or.numero}`, `${nome}: ${righe.join(", ")}${spedita ? "" : `. Manda la ricevuta a ${em}`}`, "/gestione#ordini"); return json({ ok: true, ricevuta: ric, spedita, quando: q });
      }
      if (or.stato !== "consegnato") no(409, "La recensione si scrive quando il pacco è arrivato"); const ct = JSON.parse(or.conto) as Conto, k = String(b.k || ""), voto = Math.round(Number(b.voto)); if (!ct.righe.some((r) => r.k === k)) no(400, "Questo prodotto non è nel tuo ordine"); if (!(voto >= 1 && voto <= 5)) no(400, "Dai un voto da 1 a 5");
      fai("INSERT INTO recensioni(id,k,ordine,voto,testo,nome,quando) VALUES(?,?,?,?,?,?,?) ON CONFLICT(k,ordine) DO UPDATE SET voto=excluded.voto, testo=excluded.testo, quando=excluded.quando, stato='nuova'", id(8), k, or.id, voto, testo(b.testo, 600), riga(b.nome, 24) || c.nome.split(" ")[0], Date.now()); B.avvisaCapi("Nuova recensione", `${voto} su 5 per ${prodotto(k)?.nome || k}`, "/gestione#recensioni"); return json({ ok: true });
    }
    if (via === "/api/avvisami" && scrive) { mio(); const b = await corpo(req, 2000), em = emailOk(b.email); if (b.sito) return json({ ok: true }); if (troppo("avv:" + ip, 12, ORA)) no(429, "Riprova più tardi"); if (!em) no(400, "Controlla l’email"); const k = b.k && prodotto(String(b.k)) ? String(b.k) : ""; fai("INSERT OR IGNORE INTO avvisami(email,k,quando) VALUES(?,?,?)", em, k, Date.now()); return json({ ok: true }); }
    if (via === "/api/messaggi" && scrive) { mio(); const b = await corpo(req, 6000); if (b.sito) return json({ ok: true }); if (troppo("msg:" + ip, 6, ORA)) no(429, "Hai scritto tante volte: riprova più tardi"); const t = testo(b.testo, 1500), c = riga(b.contatto, 120); if (t.length < 5) no(400, "Scrivi il messaggio"); if (c.length < 5) no(400, "Lascia un’email o un telefono, così ti rispondiamo"); fai("INSERT INTO messaggi(id,quando,nome,contatto,testo) VALUES(?,?,?,?,?)", id(8), Date.now(), riga(b.nome, 60), c, t); B.avvisaCapi("Nuovo messaggio", t.slice(0, 120), "/gestione#messaggi"); return json({ ok: true }); }
    if (via === "/api/cliente" && m === "GET") { const c = cliente(req); return json({ cliente: c ? vistaCl(c) : null, push: JSON.parse(conf("vapid")).publicKey }); }
    if (via === "/api/cliente" && scrive) {
      mio(); const b = await corpo(req, 6000);
      if (b.azione === "recupera") { if (troppo("rec:" + ip, 6, ORA)) { o.anomalia("tessere-provate", "Troppi tentativi di recuperare una tessera"); no(429, "Troppi tentativi: riprova tra un’ora"); } const ts = riga(b.tessera, 12).toUpperCase().replace(/[^A-Z0-9]/g, ""), em = emailOk(b.email), c = ts.length === 8 && em ? uno("SELECT * FROM clienti WHERE tessera=? AND email=?", ts, em) : null; if (!c) no(404, "Tessera o email non corrispondono"); const t = randomBytes(24).toString("hex"); fai("UPDATE clienti SET h=?, visto=? WHERE id=?", sha(t), Date.now(), c.id); return json({ cliente: vistaCl(uno("SELECT * FROM clienti WHERE id=?", c.id)) }, 200, { "Set-Cookie": biscotto(t) }); }
      if (b.azione === "elimina") { const c = cliente(req); if (c) { fai("DELETE FROM clienti WHERE id=?", c.id); fai("DELETE FROM punti WHERE cid=?", c.id); fai("DELETE FROM push WHERE uid=?", "c:" + c.id); fai("DELETE FROM avvisi WHERE uid=?", "c:" + c.id); fai("DELETE FROM avvisami WHERE email=? AND email<>''", c.email); fai("UPDATE ordini SET cid='' WHERE cid=?", c.id); } return json({ ok: true, cliente: null }, 200, { "Set-Cookie": "cli=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0" }); }
      if (troppo("cli:" + ip, 60, ORA)) no(429, "Riprova più tardi"); const { c, h } = conCliente(req), d = datiCl(c);
      if (b.azione === "preferito") { const k = String(b.k || ""); if (!prodotto(k)) no(400, "Prodotto sconosciuto"); const l = new Set<string>(d.preferiti || []); b.si ? l.add(k) : l.delete(k); d.preferiti = [...l].slice(-60); }
      else if (b.azione === "nome") fai("UPDATE clienti SET nome=? WHERE id=?", riga(b.nome, 24), c.id);
      else if (b.azione === "avvisi") { const s = b.iscrizione; if (!s?.endpoint || !/^https:\/\//.test(s.endpoint) || JSON.stringify(s).length > 2000) no(400, "Avvisi non attivati"); fai("INSERT INTO push(endpoint,uid,dati,creato) VALUES(?,?,?,?) ON CONFLICT(endpoint) DO UPDATE SET uid=excluded.uid, dati=excluded.dati", s.endpoint, "c:" + c.id, JSON.stringify(s), Date.now()); }
      else if (b.azione === "avvisi-via") fai("DELETE FROM push WHERE uid=?", "c:" + c.id); else if (b.azione !== "tessera") no(400, "Azione sconosciuta");
      fai("UPDATE clienti SET dati=? WHERE id=?", JSON.stringify(d), c.id); return json({ cliente: vistaCl(uno("SELECT * FROM clienti WHERE id=?", c.id)) }, 200, h);
    }
    return null;
  }
  const quandoT = (t: number) => new Date(t).toLocaleString("it-IT", { timeZone: "Europe/Rome", day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" });
  const ricevuta = (r: any, or: any) => { const s = imp().societa; return `RICEVUTA DEL RECESSO\n\n${M.nome}${s.nome ? `, ${s.nome}` : ""}${s.indirizzo ? `, ${s.indirizzo}` : ""}\n\nCon questa comunicazione ${r.nome} recede dal contratto dell'ordine ${or.numero} del ${quandoT(or.quando)}.\nProdotti: ${r.righe.join(", ")}\nEmail per la ricevuta: ${r.email}\nRicevuto il ${quandoT(r.quando)} (ora italiana).\n\nOra hai 14 giorni per rimandare i prodotti. Il rimborso arriva entro 14 giorni dal recesso, con lo stesso modo di pagamento, appena i prodotti tornano o ci mandi la prova della spedizione.`; };

  /* ---------------- pannello di gestione (dopo l'accesso con nome e PIN) ---------------- */
  function numeri() {
    const g = Date.now() - 30 * GIORNO, buoni = "stato NOT IN ('annullato','reso')", v = uno(`SELECT COUNT(*) AS n, COALESCE(SUM(totale),0) AS t FROM ordini WHERE quando>? AND ${buoni}`, g);
    return { ordini30: v.n, vendite30: v.t, daFare: uno("SELECT COUNT(*) AS n FROM ordini WHERE stato IN ('nuovo','pagato','preparo')").n, daPagare: uno("SELECT COUNT(*) AS n FROM ordini WHERE stato='nuovo' AND pagato=0").n, messaggi: uno("SELECT COUNT(*) AS n FROM messaggi WHERE letto=0").n, recessi: uno("SELECT COUNT(*) AS n FROM recessi WHERE stato='nuovo'").n, recensioni: uno("SELECT COUNT(*) AS n FROM recensioni WHERE stato='nuova'").n, attesa: uno("SELECT COUNT(DISTINCT email) AS n FROM avvisami").n, clienti: uno("SELECT COUNT(*) AS n FROM clienti").n, prodotti: prodotti().length, vendita: prodotti().filter(vendibile).length, poche: prodotti().filter((x) => x.stato === "vendita" && x.scorte !== null && x.scorte <= 5).length,
      giorni: tutti(`SELECT date(quando/1000,'unixepoch','localtime') AS g, COUNT(*) AS n, SUM(totale) AS t FROM ordini WHERE quando>? AND ${buoni} GROUP BY g ORDER BY g`, g) };
  }
  const esempio = (x: P) => DISEGNI.has(x.k) && !x.vera && !x.codice && !x.foto.length;
  const vistaG = (x: P) => ({ ...x, img: img(x), senza: !x.foto.length && !DISEGNI.has(x.k), esempio: esempio(x), manca: mancano(x), vendibile: vendibile(x) });
  async function gestione(req: Request, via: string): Promise<Response | null> {
    if (!via.startsWith("/api/g/")) return null; const c = B.serveChi(req), m = req.method, q = via.slice(7), capo = () => B.serveCapo(req);
    if (m === "GET" && q === "tutto") return json({ marca: { k: M.k, nome: M.nome, voce: M.voce, categorie: M.categorie, crea: !!M.crea, creaVendita: conf("crea.vendita") === "1", cofanetto: !!M.cofanetto, pedine: M.pedine.nome }, negozio: imp(), manca: mancaPerAprire(), carta: !!o.stripe, posta: !!(o.resend && o.mailDa), stati: STATI, pagamenti: PAGAMENTI, numeri: numeri(), prodotti: prodotti().map(vistaG),
      ordini: tutti("SELECT * FROM ordini ORDER BY quando DESC LIMIT 200").map(vistaOrdine), sconti: tutti("SELECT * FROM sconti ORDER BY creato DESC LIMIT 200"), messaggi: tutti("SELECT * FROM messaggi ORDER BY quando DESC LIMIT 100"), recensioni: tutti("SELECT * FROM recensioni ORDER BY quando DESC LIMIT 200"), sedi: tutti("SELECT * FROM sedi ORDER BY ordine, nome"), attesa: c.ruolo === "capo" ? tutti("SELECT email, k, quando FROM avvisami ORDER BY quando DESC LIMIT 1000") : [] });
    if (m === "GET" && q === "ordini.csv") { capo(); const r = tutti("SELECT * FROM ordini ORDER BY quando").map((x: any) => { const k = JSON.parse(x.cliente), t = JSON.parse(x.conto); return [x.numero, new Date(x.quando).toISOString().slice(0, 16).replace("T", " "), STATI[x.stato], PAGAMENTI[x.pagamento], x.pagato ? "sì" : "no", k.nome, k.email, k.telefono, `${k.indirizzo} ${k.cap} ${k.citta} ${k.prov}`.trim(), t.righe.map((y: any) => `${y.n} ${y.nome}${y.codice ? ` (${y.codice})` : ""}`).join(" + "), (t.spedizione / 100).toFixed(2), (x.totale / 100).toFixed(2)].map((y) => { const s = String(y).replace(/"/g, '""'); return `"${/^[=+\-@]/.test(s) ? "'" + s : s}"`; }).join(";"); }); return new Response("\ufeff" + ["numero;data;stato;pagamento;pagato;nome;email;telefono;indirizzo;prodotti;spedizione;totale", ...r].join("\r\n"), { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="ordini-${M.k}.csv"`, "Cache-Control": "no-store" } }); }
    if (m !== "POST") return json({ errore: "Non trovato" }, 404);
    if (q === "foto") { const k = new URL(req.url).searchParams.get("k") || "", p = prodotto(k) || no(404, "Prodotto sconosciuto"); if (p.foto.length >= 6) no(400, "Sei foto bastano: togline una"); const d = new Uint8Array(await req.arrayBuffer()); if (d.length > 3_000_000) no(413, "La foto è troppo grande"); const tipo = d[0] === 0xff && d[1] === 0xd8 ? "image/jpeg" : d[0] === 0x52 && d[8] === 0x57 ? "image/webp" : d[0] === 0x89 && d[1] === 0x50 ? "image/png" : no(400, "Serve una foto JPEG, PNG o WebP"); const f = id(8); fai("INSERT INTO foto(id,tipo,dati,quando) VALUES(?,?,?,?)", f, tipo, d, Date.now()); fai("UPDATE prodotti SET foto=?, agg=? WHERE k=?", JSON.stringify([...p.foto, f]), Date.now(), k); scorda(); return json({ prodotto: vistaG(prodotto(k)!) }); }
    const b = await corpo(req, 60_000), int = (x: any, max = 10_000_000) => Math.max(0, Math.min(max, Math.round(Number(x) || 0)));
    if (q === "prodotto") {
      const v = b.prodotto || {}, gia = v.k ? prodotto(String(v.k)) : null, nome = riga(v.nome, 60); if (nome.length < 2) no(400, "Scrivi il nome del prodotto"); if (!M.categorie.some((x) => x.k === v.cat)) no(400, "Scegli la categoria"); const tipo = ["cosmetico", "borsa", "casa", "regalo", "oggetto", "buono"].includes(v.tipo) ? v.tipo : "oggetto", stato = ["presto", "vendita", "nascosto"].includes(v.stato) ? v.stato : "presto";
      const d: any = { ...(gia ? Object.fromEntries(Object.entries(gia).filter(([k]) => ["tag", "tono", "vera"].includes(k))) : { tag: [], tono: M.categorie.find((x) => x.k === v.cat)!.tono }) }; for (const [k, n] of Object.entries({ peso: 40, riga: 90, testo: 900, profumo: 120, uso: 400, occasione: 120, dentro: 160, mossa: 140, inci: 3000, pao: 60, paese: 60, materiale: 300, misure: 120, avvertenze: 900 })) d[k] = testo(v[k], n as number); d.codice = codiceArticolo(v.codice); const doppio = conCodice(d.codice); if (doppio && doppio.k !== gia?.k) no(409, `Il codice ${d.codice} è già di «${doppio.nome}»`); d.cpnp = v.cpnp === true; d.sembraCibo = v.sembraCibo === true; d.formaOk = v.formaOk === true; if (Array.isArray(v.tag)) d.tag = v.tag.map((x: any) => riga(x, 20)).filter(Boolean).slice(0, 12);
      const k = gia?.k || "x" + id(5), scorte = v.scorte === null || v.scorte === "" || v.scorte === undefined ? null : int(v.scorte, 100000), foto = Array.isArray(v.foto) && gia ? v.foto.filter((x: string) => gia.foto.includes(x)) : gia?.foto || [], slug = indirizzo(nome, k);
      for (const x of gia?.foto || []) if (!foto.includes(x)) fai("DELETE FROM foto WHERE id=?", x);
      fai("INSERT INTO prodotti(k,slug,nome,cat,prezzo,prima,scorte,stato,ordine,tipo,dati,foto,creato,agg) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(k) DO UPDATE SET slug=excluded.slug,nome=excluded.nome,cat=excluded.cat,prezzo=excluded.prezzo,prima=excluded.prima,scorte=excluded.scorte,stato=excluded.stato,ordine=excluded.ordine,tipo=excluded.tipo,dati=excluded.dati,foto=excluded.foto,agg=excluded.agg", k, slug, nome, v.cat, int(v.prezzo), int(v.prima), scorte, stato, v.ordine === undefined ? (gia?.ordine ?? 9999) : int(v.ordine, 99999), tipo, JSON.stringify(d), JSON.stringify(foto), Date.now(), Date.now()); scorda(); B.registra(c.id, gia ? "prodotto cambiato" : "prodotto nuovo", nome);
      const x = prodotto(k)!; return json({ prodotto: vistaG(x), ...(stato === "vendita" && mancano(x).obblighi.length ? { avviso: `Salvato. Prima di venderlo serve: ${mancano(x).obblighi.join(", ")}` } : {}) });
    }
    if (q === "codici") { // tanti prodotti insieme: prima si guarda che cosa succede (prova), poi si carica
      const cat = M.categorie.find((x) => x.k === b.cat) || M.categorie[0], visti = new Set<string>(), tipo = M.k === "ilovebags" ? "borsa" : M.k === "damessence" ? "cosmetico" : "oggetto", toni = [...new Set(M.prodotti.map((x) => x.tono))];
      const l = leggiElenco(b.elenco).map((r) => { const gia = conCodice(r.codice), male = !/[A-Z0-9]/.test(r.codice) ? "Manca il codice" : visti.has(r.codice) ? "Codice ripetuto nell’elenco" : ""; visti.add(r.codice); return { ...r, nome: r.nome || gia?.nome || `${M.k === "ilovebags" ? "Borsa" : "Prodotto"} ${r.codice}`, gia: gia?.k || "", fa: male ? "salta" : gia ? "cambia" : "nuovo", male, incompleto: !gia && (!r.nome || !r.prezzo) }; }); if (!l.length) no(400, "Incolla almeno una riga: codice, nome, prezzo, quantità");
      const conto = { nuovi: l.filter((x) => x.fa === "nuovo").length, cambiati: l.filter((x) => x.fa === "cambia").length, saltati: l.filter((x) => x.fa === "salta").length }; if (b.prova === true) return json({ righe: l, conto });
      const ora = Date.now(); let i = 0; db.transaction(() => { for (const r of l) { if (r.fa === "salta") continue; const extra = Object.fromEntries((["materiale", "misure", "paese"] as const).filter((x) => r[x]).map((x) => [x, r[x]])), colore = r.colore ? [r.colore.toLowerCase()] : [];
        if (r.gia) { const p = prodotto(r.gia)!, d = { ...JSON.parse(uno("SELECT dati FROM prodotti WHERE k=?", p.k).dati), ...extra }; if (colore.length) d.tag = [...new Set([...(d.tag || []), ...colore])].slice(0, 12); fai("UPDATE prodotti SET nome=?, slug=?, prezzo=?, scorte=?, dati=?, agg=? WHERE k=?", r.nome, indirizzo(r.nome, p.k), r.prezzo ?? p.prezzo, r.scorte ?? p.scorte, JSON.stringify(d), ora, p.k); }
        else { const k = "x" + id(5); fai("INSERT INTO prodotti(k,slug,nome,cat,prezzo,scorte,stato,ordine,tipo,dati,creato,agg) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)", k, indirizzo(r.nome, k), r.nome, cat.k, r.prezzo ?? 0, r.scorte, r.incompleto ? "nascosto" : "presto", 5000 + i, tipo, JSON.stringify({ codice: r.codice, riga: "", testo: "", tag: colore, tono: toni[i % toni.length], ...extra }), ora, ora); i++; }
        scorda(); } })(); B.registra(c.id, "elenco caricato", `${conto.nuovi} nuovi, ${conto.cambiati} cambiati`); return json({ righe: l, conto, prodotti: prodotti().map(vistaG) });
    }
    if (q === "esempi") { capo(); const da = b.nascondi === false ? "nascosto" : "presto", a = b.nascondi === false ? "presto" : "nascosto", l = prodotti().filter((x) => esempio(x) && x.stato === da); for (const x of l) fai("UPDATE prodotti SET stato=?, agg=? WHERE k=?", a, Date.now(), x.k); scorda(); B.registra(c.id, a === "nascosto" ? "esempi nascosti" : "esempi di nuovo visibili", String(l.length)); return json({ quanti: l.length, prodotti: prodotti().map(vistaG) }); }
    if (q === "prodotto/elimina") { capo(); const x = prodotto(String(b.k || "")) || no(404, "Prodotto sconosciuto"); for (const f of x.foto) fai("DELETE FROM foto WHERE id=?", f); fai("DELETE FROM prodotti WHERE k=?", x.k); scorda(); B.registra(c.id, "prodotto eliminato", x.nome); return json({ ok: true }); }
    if (q === "ordine") {
      const or = uno("SELECT * FROM ordini WHERE id=?", String(b.id || "")) || no(404, "Ordine non trovato");
      if (b.nota !== undefined) fai("UPDATE ordini SET nota=? WHERE id=?", testo(b.nota, 600), or.id); if (b.pagato === true && !or.pagato) segnaPagato(or, `Segnato da ${c.nome}`);
      if (b.stato && STATI[b.stato] && b.stato !== or.stato) { const ora = uno("SELECT * FROM ordini WHERE id=?", or.id), chiuso = ["annullato", "reso"]; if (chiuso.includes(ora.stato)) no(409, "Questo ordine è chiuso"); const sp = b.stato === "spedito" ? { corriere: riga(b.corriere, 40), codice: riga(b.codice, 60), link: /^https:\/\//.test(b.link || "") ? riga(b.link, 300) : "" } : JSON.parse(ora.spedito); fai("UPDATE ordini SET stato=?, spedito=?, storia=?, agg=? WHERE id=?", b.stato, JSON.stringify(sp), passo(ora, b.stato, sp.codice && b.stato === "spedito" ? `${sp.corriere} ${sp.codice}`.trim() : ""), Date.now(), or.id); B.registra(c.id, "ordine " + b.stato, or.numero);
        const ct = JSON.parse(ora.conto) as Conto; if (chiuso.includes(b.stato)) { muoviScorte(ct.righe, 1); if (ct.pedine) punti(ora.cid, imp().pedine.soglia, `Rese da ${or.numero}`); if (ora.pagato) punti(ora.cid, -Math.floor(ora.totale / 100), `Annullate con ${or.numero}`); if (ct.buono && ct.scontoNome) fai("UPDATE sconti SET valore=valore+?, attivo=1 WHERE codice=?", ct.buono, ct.scontoNome); fai("UPDATE sconti SET attivo=0 WHERE tipo='buono' AND nota=?", or.numero); fai("UPDATE recessi SET stato='chiuso' WHERE ordine=?", or.id); }
        const t: Record<string, string> = { preparo: "Stiamo preparando il tuo pacco.", spedito: `Il pacco è partito${sp.corriere ? ` con ${sp.corriere}` : ""}${sp.codice ? `, codice ${sp.codice}` : ""}.`, pronto: "Il tuo ordine è pronto: puoi passare a ritirarlo.", consegnato: "Il pacco è arrivato. Se ti va, racconta com’è andata.", annullato: "L’ordine è stato annullato.", reso: "Il reso è chiuso." }; if (t[b.stato]) diAlCliente(or, STATI[b.stato], t[b.stato]); }
      return json({ ordine: vistaOrdine(uno("SELECT * FROM ordini WHERE id=?", or.id)) });
    }
    if (q === "negozio") {
      capo(); const v = b.negozio || {}, i = imp(), s = v.societa || {}, sp = v.spedizione || {}, pa = v.pagamenti || {}, pe = v.pedine || {}, so = v.social || {};
      const n: Impostazioni = { aperto: i.aperto, annuncio: riga(v.annuncio, 120), societa: { nome: riga(s.nome, 100), piva: riga(s.piva, 20), rea: riga(s.rea, 60), indirizzo: riga(s.indirizzo, 160), email: emailOk(s.email), telefono: riga(s.telefono, 30), responsabile: riga(s.responsabile, 160) },
        spedizione: { attiva: sp.attiva !== false, costo: int(sp.costo, 100000), gratisDa: int(sp.gratisDa, 1_000_000), tempi: riga(sp.tempi, 80), ritiro: sp.ritiro === true, ritiroDove: riga(sp.ritiroDove, 160) }, pagamenti: { bonifico: pa.bonifico === true, intestatario: riga(pa.intestatario, 80), iban: riga(pa.iban, 42).toUpperCase(), contrassegno: pa.contrassegno === true, contrassegnoCosto: int(pa.contrassegnoCosto, 5000), paypal: pa.paypal === true, paypalLink: riga(pa.paypalLink, 160) },
        pedine: { attive: pe.attive !== false, soglia: Math.max(1, int(pe.soglia, 100000)), valore: int(pe.valore, 100000) }, creaPrezzo: int(v.creaPrezzo, 100000), cofanettoSconto: int(v.cofanettoSconto, 90), social: { instagram: riga(so.instagram, 60).replace(/^@/, ""), tiktok: riga(so.tiktok, 60).replace(/^@/, "") } };
      if (n.pagamenti.bonifico && !ibanOk(n.pagamenti.iban)) no(400, "L’IBAN non è giusto: ricontrollalo"); if (n.pagamenti.paypal && !/^https:\/\/(www\.)?paypal\.(me|com)\//.test(n.pagamenti.paypalLink)) no(400, "Il link PayPal deve cominciare con https://paypal.me/");
      metti("negozio", JSON.stringify(n)); if (typeof b.creaVendita === "boolean") metti("crea.vendita", b.creaVendita ? "1" : ""); if (n.pagamenti.iban !== i.pagamenti.iban || n.pagamenti.paypalLink !== i.pagamenti.paypalLink) { B.registra(c.id, "pagamenti cambiati"); B.avvisaCapi("Dati per i pagamenti cambiati", `${c.nome} ha cambiato IBAN o PayPal. Se non sei stato tu, controlla subito.`, "/gestione#impostazioni"); o.anomalia("pagamenti-cambiati", "Cambiati i dati per ricevere i pagamenti", "info"); }
      return json({ negozio: imp(), manca: mancaPerAprire() });
    }
    if (q === "apri") { capo(); const l = mancaPerAprire(); if (b.si && l.length) no(409, `Prima serve: ${l.map((x) => x[0].toLowerCase()).join(", ")}`); const i = imp(); i.aperto = b.si === true; metti("negozio", JSON.stringify(i)); B.registra(c.id, i.aperto ? "negozio aperto" : "negozio chiuso"); if (i.aperto && o.resend && !conf("avvisati")) { metti("avvisati", "1"); (async () => { for (const r of tutti("SELECT DISTINCT email FROM avvisami WHERE k=''")) { await manda(r.email, `${M.nome} è aperto`, `Ciao!\n\nIl negozio è aperto: ${o.indirizzo()}\n\nTi scriviamo solo questa volta, come promesso.\n\n${M.nome}`); await new Promise((z) => setTimeout(z, 600)); } })(); } return json({ negozio: i, manca: l }); }
    if (q === "sconto") { capo(); const k = riga(b.codice, 24).toUpperCase().replace(/[^A-Z0-9]/g, "") || codice(7), tipo = ["percento", "euro", "spedizione", "buono"].includes(b.tipo) ? b.tipo : "percento", val = tipo === "percento" ? int(b.valore, 100) : int(b.valore, 1_000_000); if (k.length < 3) no(400, "Il codice deve avere almeno 3 lettere"); if (tipo !== "spedizione" && !val) no(400, "Scrivi quanto vale"); fai("INSERT INTO sconti(codice,tipo,valore,minimo,fino,massimo,attivo,creato) VALUES(?,?,?,?,?,?,?,?) ON CONFLICT(codice) DO UPDATE SET tipo=excluded.tipo,valore=excluded.valore,minimo=excluded.minimo,fino=excluded.fino,massimo=excluded.massimo,attivo=excluded.attivo", k, tipo, val, int(b.minimo), int(b.fino, 4e12), int(b.massimo, 1e6), b.attivo === false ? 0 : 1, Date.now()); B.registra(c.id, "sconto", k); return json({ sconti: tutti("SELECT * FROM sconti ORDER BY creato DESC LIMIT 200") }); }
    if (q === "sconto/elimina") { capo(); fai("DELETE FROM sconti WHERE codice=?", String(b.codice || "")); return json({ sconti: tutti("SELECT * FROM sconti ORDER BY creato DESC LIMIT 200") }); }
    if (q === "messaggio") { if (b.elimina) fai("DELETE FROM messaggi WHERE id=?", String(b.id)); else fai("UPDATE messaggi SET letto=1 WHERE id=?", String(b.id)); return json({ messaggi: tutti("SELECT * FROM messaggi ORDER BY quando DESC LIMIT 100") }); }
    if (q === "recensione") { const s = ["online", "nascosta", "nuova"].includes(b.stato) ? b.stato : "online"; fai("UPDATE recensioni SET stato=?, risposta=? WHERE id=?", s, testo(b.risposta, 400), String(b.id)); return json({ recensioni: tutti("SELECT * FROM recensioni ORDER BY quando DESC LIMIT 200") }); }
    if (q === "sede") { capo(); const s = b.sede || {}; if (b.elimina) fai("DELETE FROM sedi WHERE id=?", String(s.id)); else { if (riga(s.nome, 60).length < 2 || riga(s.citta, 60).length < 2) no(400, "Servono almeno nome e città"); fai("INSERT INTO sedi(id,nome,indirizzo,citta,orari,telefono,ordine) VALUES(?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET nome=excluded.nome,indirizzo=excluded.indirizzo,citta=excluded.citta,orari=excluded.orari,telefono=excluded.telefono", /^[a-f0-9]{12}$/.test(s.id || "") ? s.id : id(6), riga(s.nome, 60), riga(s.indirizzo, 120), riga(s.citta, 60), testo(s.orari, 300), riga(s.telefono, 30), int(s.ordine, 999)); } return json({ sedi: tutti("SELECT * FROM sedi ORDER BY ordine, nome") }); }
    if (q === "tessera") { const c2 = uno("SELECT * FROM clienti WHERE tessera=?", riga(b.tessera, 60).toUpperCase().replace(/^.*[=/]/, "").replace(/[^A-Z0-9]/g, "")) || no(404, "Tessera non trovata"); const n = Math.round(Number(b.punti) || 0); if (n) { if (Math.abs(n) > 2000) no(400, "Troppe in una volta"); punti(c2.id, n, n > 0 ? "Acquisto in negozio" : "Usate in negozio"); B.registra(c.id, "punti", `${n} a ${c2.tessera}`); if (n > 0) B.avvisa("c:" + c2.id, `+${n} ${M.pedine.nome}`, "Grazie di essere passato in negozio.", "/io"); } const v = uno("SELECT nome, tessera, punti FROM clienti WHERE id=?", c2.id); return json({ cliente: v, soglia: imp().pedine.soglia, valore: imp().pedine.valore }); }
    return json({ errore: "Non trovato" }, 404);
  }

  /* pulizia: gli indirizzi di rete degli ordini si cancellano dopo 30 giorni, le tessere vuote e abbandonate dopo un anno */
  const pulisci = () => { fai("UPDATE ordini SET ip='' WHERE ip<>'' AND quando<?", Date.now() - 30 * GIORNO); fai("DELETE FROM clienti WHERE visto<? AND punti=0 AND id NOT IN (SELECT cid FROM ordini)", Date.now() - 365 * GIORNO); }; pulisci(); setInterval(pulisci, 12 * ORA).unref?.();
  return { perTutti, gestione, imp, prodotti, inVetrina, pubblico, prodotto, daSlug: (s: string) => inVetrina().find((x) => x.slug === s), ordine, vistaOrdine, cliente, vistaCl, numeri, mancano, mancaPerAprire, pagamentiAttivi, ricevuta, sedi: () => tutti("SELECT * FROM sedi ORDER BY ordine, nome"), recensioni: (k: string) => tutti("SELECT voto, testo, nome, quando, risposta FROM recensioni WHERE k=? AND stato='online' ORDER BY quando DESC LIMIT 40", k) };
}
