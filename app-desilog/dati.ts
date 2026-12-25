/* DesiLog · dati presi da internet per i preventivi. Li chiede sempre il server, mai il telefono:
   - indirizzi e coordinate: OpenStreetMap, servizio Nominatim (dati © OpenStreetMap, licenza ODbL);
   - percorsi stradali, km, tempi, tratti a pagamento e traghetti: OSRM su dati OpenStreetMap (server FOSSGIS);
   - prezzo del gasolio: MIMIT, Osservaprezzi carburanti (open data, licenza IODL 2.0), aggiornato ogni mattina;
   - meteo del giorno del viaggio: MET Norway, Locationforecast (licenza CC BY 4.0);
   - partite IVA: VIES della Commissione europea.
   Regole dei servizi gratuiti: al massimo una richiesta al secondo per servizio, un User-Agent che dice chi siamo,
   risposte salvate in cache (gli stessi dati non si chiedono due volte), crediti scritti nell'app.
   Gli indirizzi dei servizi si possono cambiare con le variabili d'ambiente (le prove usano un finto server). */
import { riga, no, Errore } from "./base.ts";
import { pivaOk } from "./public/js/calcolo.js";

const UA = process.env.DATI_UA || "Mozilla/5.0 (compatible; DesiLog/1.1; +https://desilog.up.railway.app)";
const via = (k: string, d: string) => (process.env[k] || d).replace(/\/+$/, "");
export const FONTI = {
  luogo: via("NOMINATIM_URL", "https://nominatim.openstreetmap.org"),
  percorso: via("PERCORSO_URL", "https://routing.openstreetmap.de/routed-car"),
  gasolio: via("MIMIT_URL", "https://www.mimit.gov.it/images/exportCSV"),
  meteo: via("METEO_URL", "https://api.met.no/weatherapi/locationforecast/2.0"),
  piva: via("VIES_URL", "https://ec.europa.eu/taxation_customs/vies/rest-api"),
};
export const CREDITI = { luogo: "© OpenStreetMap (ODbL) · Nominatim", percorso: "© OpenStreetMap (ODbL) · OSRM, server FOSSGIS", gasolio: "MIMIT · Osservaprezzi carburanti (IODL 2.0)", meteo: "MET Norway (CC BY 4.0)", piva: "VIES · Commissione europea" };
const MIN = 60_000, ORA = 60 * MIN, GIORNO = 24 * ORA;
const PAESI = "it,sm,va,ch,fr,at,si,hr,de,es,pt,be,nl,lu,pl,cz,sk,hu,dk,se,no,fi,gr,ro,bg,ie,gb,li,mc,ad,mt";

/** una richiesta alla volta per servizio, con almeno 1,1 secondi tra una e l'altra */
const code = new Map<string, Promise<void>>();
async function inFila<T>(chi: string, f: () => Promise<T>): Promise<T> {
  const prima = code.get(chi) || Promise.resolve(); let libera!: () => void; const mia = new Promise<void>((r) => (libera = r));
  code.set(chi, prima.then(() => mia)); await prima;
  try { return await f(); } finally { setTimeout(libera, 1100); }
}
async function chiedi(url: string, o: { csv?: boolean; ms?: number; max?: number } = {}): Promise<any> {
  const r = await fetch(url, { headers: { "User-Agent": UA, Accept: o.csv ? "text/csv,text/plain,*/*" : "application/json", "Accept-Language": "it" }, signal: AbortSignal.timeout(o.ms || 12_000), redirect: "follow" });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  const b = await r.arrayBuffer(); if (b.byteLength > (o.max || 3_000_000)) throw new Error("risposta troppo grande");
  const t = new TextDecoder(o.csv ? "latin1" : "utf-8").decode(b);
  return o.csv ? t : JSON.parse(t);
}
const tondo = (x: number, d = 1) => Math.round(x * 10 ** d) / 10 ** d;
const distanza = (a: number[], b: number[]) => { const R = 6371, r = Math.PI / 180, dLa = (b[1] - a[1]) * r, dLo = (b[0] - a[0]) * r, x = Math.sin(dLa / 2) ** 2 + Math.cos(a[1] * r) * Math.cos(b[1] * r) * Math.sin(dLo / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(x)); };

/* ---------------- indirizzi ---------------- */
function nomeBreve(r: any) {
  const a = r.address || {}, citta = a.city || a.town || a.village || a.municipality || a.hamlet || a.suburb || "";
  const strada = [a.road || a.pedestrian || a.square || a.industrial || "", a.house_number || ""].filter(Boolean).join(" ");
  const prov = provinciaDi(a), luogo = [citta, prov ? `(${prov})` : ""].filter(Boolean).join(" ");
  return [r.name && r.name !== a.road && !/^\d/.test(r.name) ? r.name : "", strada, luogo].filter(Boolean).join(", ") || String(r.display_name || "").split(",").slice(0, 3).join(",");
}
const provinciaDi = (a: any) => { const x = a?.["ISO3166-2-lvl6"] || ""; return /^IT-[A-Z]{2}$/.test(x) ? x.slice(3) : ""; };
async function luogo(q: string, mondo = false) {
  const r = await inFila("luogo", () => chiedi(`${FONTI.luogo}/search?format=jsonv2&addressdetails=1&limit=6&accept-language=it${mondo ? "" : "&countrycodes=" + PAESI}&q=${encodeURIComponent(q)}`));
  if (!Array.isArray(r)) throw new Error("risposta strana");
  return r.filter((x: any) => Number.isFinite(+x.lat) && Number.isFinite(+x.lon)).map((x: any) => ({ nome: riga(nomeBreve(x), 140), completo: riga(x.display_name, 220), lat: tondo(+x.lat, 5), lon: tondo(+x.lon, 5), citta: riga(x.address?.city || x.address?.town || x.address?.village || x.address?.municipality || "", 60), cap: riga(x.address?.postcode || "", 10), provincia: provinciaDi(x.address), paese: riga(x.address?.country_code || "", 2).toUpperCase() }));
}

/* ---------------- percorsi ---------------- */
async function percorso(punti: number[][]) {
  const coord = punti.map(([la, lo]) => `${lo.toFixed(5)},${la.toFixed(5)}`).join(";");
  const r = await inFila("percorso", () => chiedi(`${FONTI.percorso}/route/v1/driving/${coord}?overview=simplified&geometries=geojson&steps=true`, { ms: 15_000, max: 8_000_000 }));
  if (r?.code !== "Ok" || !r.routes?.length) no(422, r?.code === "NoRoute" ? "Non c’è una strada tra questi punti" : "Percorso non trovato: controlla gli indirizzi");
  const ro = r.routes[0], strade = new Map<string, number>();
  const tratti = (ro.legs || []).map((leg: any) => {
    let pedaggio = 0, traghetto = 0, autostrada = 0;
    for (const s of leg.steps || []) {
      const g = s.geometry?.coordinates || [], fine = g[g.length - 1], ints = (s.intersections || []).filter((i: any) => Array.isArray(i.location));
      // ogni incrocio dice com'è la strada che si prende da lì: si divide la distanza del passo tra i pezzi
      const pezzi = ints.map((i: any, k: number) => ({ cl: new Set<string>(i.classes || []), d: distanza(i.location, ints[k + 1]?.location || fine || i.location) }));
      const tot = pezzi.reduce((x: number, p: any) => x + p.d, 0);
      for (const p of pezzi.length ? pezzi : [{ cl: new Set<string>(), d: 1 }]) {
        const m = tot ? (p.d / tot) * s.distance : s.distance / Math.max(1, pezzi.length);
        if (s.mode === "ferry" || p.cl.has("ferry")) traghetto += m; else { if (p.cl.has("toll")) pedaggio += m; if (p.cl.has("motorway")) autostrada += m; }
        if (p.cl.has("toll") && s.ref) for (const x of String(s.ref).split(/[;,]/)) { const t = x.trim().replace(/\s+/g, ""); if (/^A\d{1,2}/.test(t)) strade.set(t, (strade.get(t) || 0) + m); }
      }
    }
    return { km: tondo(leg.distance / 1000), minuti: Math.round(leg.duration / 60), kmPedaggio: tondo(pedaggio / 1000), kmAutostrada: tondo(autostrada / 1000), kmTraghetto: tondo(traghetto / 1000) };
  });
  const g = ro.geometry?.coordinates || [], passo = Math.max(1, Math.ceil(g.length / 160));
  const linea = g.filter((_: any, i: number) => i % passo === 0 || i === g.length - 1).map(([lo, la]: number[]) => [tondo(la, 4), tondo(lo, 4)]);
  return { km: tondo(ro.distance / 1000), minuti: Math.round(ro.duration / 60), tratti, strade: [...strade].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([s]) => s), linea, fonte: "osrm", crediti: CREDITI.percorso };
}

/* ---------------- gasolio (MIMIT) ---------------- */
function tabella(t: string) {
  const righe = t.split(/\r?\n/).filter((x) => x.trim()), h = righe.findIndex((r) => /idimpianto/i.test(r));
  if (h < 0) throw new Error("il file del MIMIT ha cambiato forma");
  const sep = (righe[h].match(/\|/g) || []).length > (righe[h].match(/;/g) || []).length ? "|" : ";", pulito = (x: string) => x.trim().toLowerCase().replace(/[\s_]+/g, "");
  const testa = righe[h].split(sep).map(pulito), col = (...nomi: string[]) => { for (const x of nomi) { const i = testa.indexOf(pulito(x)); if (i >= 0) return i; } return -1; };
  const data = (righe.slice(0, h).join(" ").match(/(\d{4}-\d{2}-\d{2})/) || [])[1] || "";
  return { righe: righe.slice(h + 1).map((r) => r.split(sep)), col, data };
}
const mediana = (l: number[]) => { if (!l.length) return null; const s = l.slice().sort((a, b) => a - b), m = s.length >> 1; return Math.round((s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2) * 1000) / 1000; };
async function gasolioGrezzo() {
  const prezzi = tabella(await chiedi(`${FONTI.gasolio}/prezzo_alle_8.csv`, { csv: true, ms: 40_000, max: 40_000_000 }));
  let prov = new Map<string, string>();
  try { const a = tabella(await chiedi(`${FONTI.gasolio}/anagrafica_impianti_attivi.csv`, { csv: true, ms: 40_000, max: 40_000_000 })), ai = a.col("idImpianto"), ap = a.col("Provincia"); if (ai >= 0 && ap >= 0) prov = new Map(a.righe.map((r) => [String(r[ai] || "").trim(), String(r[ap] || "").trim().toUpperCase()])); } catch (e) { console.error("anagrafica MIMIT:", e); }
  const ii = prezzi.col("idImpianto"), ic = prezzi.col("descCarburante", "carburante"), ip = prezzi.col("prezzo"), is = prezzi.col("isSelf", "self"), id = prezzi.col("dtComu", "dataComunicazione");
  if (ic < 0 || ip < 0) throw new Error("colonne del MIMIT non trovate");
  const vecchio = Date.now() - 20 * GIORNO, g: Record<string, { self: number[]; servito: number[] }> = { IT: { self: [], servito: [] } };
  for (const r of prezzi.righe) {
    if (String(r[ic] || "").trim().toLowerCase() !== "gasolio") continue;
    const p = Number(String(r[ip] || "").replace(",", ".")); if (!(p > 0.8 && p < 3.5)) continue;
    const dt = String(r[id] || "").match(/(\d{2})\/(\d{2})\/(\d{4})/); if (dt && Date.parse(`${dt[3]}-${dt[2]}-${dt[1]}T12:00:00Z`) < vecchio) continue; // prezzi non aggiornati da settimane
    const k = String(r[is] || "").trim() === "1" ? "self" : "servito", pv = prov.get(String(r[ii] || "").trim()) || "";
    g.IT[k].push(p); if (/^[A-Z]{2}$/.test(pv)) (g[pv] ||= { self: [], servito: [] })[k].push(p);
  }
  if (g.IT.self.length + g.IT.servito.length < 50) throw new Error("troppi pochi prezzi nel file del MIMIT");
  const sintesi = (x: { self: number[]; servito: number[] }) => ({ self: mediana(x.self), servito: mediana(x.servito), n: x.self.length + x.servito.length });
  return { data: prezzi.data, nazionale: sintesi(g.IT), province: Object.fromEntries(Object.entries(g).filter(([k]) => k !== "IT").map(([k, v]) => [k, sintesi(v)])), fonte: CREDITI.gasolio, preso: Date.now() };
}

/* ---------------- meteo (MET Norway) ---------------- */
const SIMBOLI: [RegExp, string][] = [[/thunder/, "Temporali"], [/snow/, "Neve"], [/sleet/, "Nevischio"], [/heavyrain/, "Pioggia forte"], [/rain/, "Pioggia"], [/fog/, "Nebbia"], [/cloudy/, "Nuvoloso"], [/partlycloudy/, "Poco nuvoloso"], [/fair/, "Sereno o poco nuvoloso"], [/clearsky/, "Sereno"]];
async function meteo(lat: number, lon: number, giorno: string) {
  const r = await inFila("meteo", () => chiedi(`${FONTI.meteo}/compact?lat=${lat.toFixed(4)}&lon=${lon.toFixed(4)}`));
  const serie = (r?.properties?.timeseries || []).filter((x: any) => new Date(x.time).toLocaleDateString("sv-SE", { timeZone: "Europe/Rome" }) === giorno);
  if (!serie.length) return { giorno, lontano: true, fonte: CREDITI.meteo };
  let min = Infinity, max = -Infinity, vento = 0, pioggia = 0; const simboli: string[] = [];
  serie.forEach((x: any, i: number) => {
    const d = x.data?.instant?.details || {}, h1 = x.data?.next_1_hours, h6 = x.data?.next_6_hours, ora = new Date(x.time).getTime(), dopo = serie[i + 1] ? new Date(serie[i + 1].time).getTime() : ora + ORA;
    if (Number.isFinite(d.air_temperature)) { min = Math.min(min, d.air_temperature); max = Math.max(max, d.air_temperature); }
    if (Number.isFinite(d.wind_speed)) vento = Math.max(vento, d.wind_speed * 3.6, Number.isFinite(d.wind_speed_of_gust) ? d.wind_speed_of_gust * 3.6 : 0);
    if (h1 && dopo - ora <= ORA + 1000) { pioggia += h1.details?.precipitation_amount || 0; if (h1.summary?.symbol_code) simboli.push(h1.summary.symbol_code); }
    else if (h6) { if (dopo - ora >= 6 * ORA - 1000) pioggia += h6.details?.precipitation_amount || 0; if (h6.summary?.symbol_code) simboli.push(h6.summary.symbol_code); }
  });
  const tutti = simboli.join(" "), cielo = SIMBOLI.find(([re]) => re.test(tutti))?.[1] || "", avvisi: string[] = [];
  if (/snow|sleet/.test(tutti)) avvisi.push("Neve: catene a bordo o gomme invernali");
  if (min <= 1) avvisi.push("Possibile ghiaccio sulla strada");
  if (vento >= 50) avvisi.push(`Vento forte (fino a ${Math.round(vento)} km/h): attenzione ai mezzi alti e telonati`);
  if (/thunder/.test(tutti)) avvisi.push("Temporali");
  if (pioggia >= 10) avvisi.push(`Pioggia abbondante (${tondo(pioggia)} mm)`);
  if (/fog/.test(tutti)) avvisi.push("Nebbia");
  return { giorno, min: Number.isFinite(min) ? Math.round(min) : null, max: Number.isFinite(max) ? Math.round(max) : null, vento: Math.round(vento), pioggia: tondo(pioggia), cielo, avvisi, fonte: CREDITI.meteo };
}

/* ---------------- partite IVA (VIES) ---------------- */
function leggiPiva(x: string) {
  let s = String(x || "").toUpperCase().replace(/[\s.\-/]/g, ""), paese = "IT"; const m = s.match(/^([A-Z]{2})([0-9A-Z+*]{2,14})$/);
  if (m) { paese = m[1] === "GR" ? "EL" : m[1]; s = m[2]; }
  return { paese, numero: s };
}
async function piva(x: string) {
  const { paese, numero } = leggiPiva(x);
  if (!/^[0-9A-Z+*]{2,14}$/.test(numero)) no(400, "Partita IVA non valida");
  if (paese === "IT" && !pivaOk(numero)) return { valida: false, paese, numero, motivo: "Le cifre non tornano: controlla la partita IVA", fonte: "controllo della cifra finale" };
  const r = await inFila("piva", () => chiedi(`${FONTI.piva}/ms/${paese}/vat/${encodeURIComponent(numero)}`));
  const valida = typeof r?.isValid === "boolean" ? r.isValid : typeof r?.valid === "boolean" ? r.valid : null, errore = String(r?.userError || "");
  if (valida === null || (/UNAVAILABLE|TIMEOUT|BUSY|MAX_CONCURRENT/.test(errore) && !valida)) return { valida: null, paese, numero, motivo: "Il registro di quel Paese ora non risponde: riprova più tardi", fonte: CREDITI.piva };
  const pulito = (v: any) => { const t = String(v || "").trim(); return t && t !== "---" ? riga(t.replace(/\n+/g, ", "), 200) : ""; };
  return { valida, paese, numero, nome: pulito(r.name), indirizzo: pulito(r.address), fonte: CREDITI.piva };
}

/* ---------------- le vie /api/dati/... ---------------- */
export function dati(B: any) {
  const { db, uno, fai, json, serveChi } = B;
  db.exec("CREATE TABLE IF NOT EXISTS cache(k TEXT PRIMARY KEY, v TEXT NOT NULL, quando INTEGER NOT NULL)");
  const leggi = (k: string, eta: number) => { const r = uno("SELECT v, quando FROM cache WHERE k=?", k) as { v: string; quando: number } | null; return r && Date.now() - r.quando < eta ? { ...JSON.parse(r.v), daCache: true } : null; };
  const scrivi = (k: string, v: unknown) => fai("INSERT INTO cache(k,v,quando) VALUES(?,?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v, quando=excluded.quando", k, JSON.stringify(v), Date.now());
  async function conCache<T>(k: string, eta: number, f: () => Promise<T>): Promise<T> { const c = leggi(k, eta); if (c) return c; const v = await f(); scrivi(k, v); return v; }
  setInterval(() => { try { fai("DELETE FROM cache WHERE quando<?", Date.now() - 60 * GIORNO); } catch {} }, 6 * ORA);
  const usi = new Map<string, { n: number; t: number }>(), troppi = (uid: string) => { const t = Date.now(); let x = usi.get(uid); if (!x || x.t < t) { x = { n: 0, t: t + ORA }; usi.set(uid, x); } return ++x.n > 150; };

  let gasolioInCorso: Promise<any> | null = null;
  async function gasolio() {
    const c = leggi("gasolio", 6 * ORA); if (c) return c;
    gasolioInCorso ||= gasolioGrezzo().then((v) => { scrivi("gasolio", v); return v; }).finally(() => (gasolioInCorso = null));
    try { return await gasolioInCorso; } catch (e) { const vecchio = leggi("gasolio", 10 * GIORNO); if (vecchio) return { ...vecchio, vecchio: true }; throw e; }
  }
  /** prova dal vivo di ogni servizio (al massimo ogni 10 minuti): per vedere da fuori che tutto risponde */
  let prova: any = null, provaInCorso: Promise<any> | null = null;
  async function controlla() {
    if (prova && Date.now() - prova.quando < 10 * MIN) return prova;
    provaInCorso ||= (async () => {
      const esito: Record<string, any> = {}, passo = async (k: string, f: () => Promise<string>) => { const t = Date.now(); try { esito[k] = { ok: true, nota: await f(), ms: Date.now() - t }; } catch (e: any) { esito[k] = { ok: false, nota: String(e?.message || e).slice(0, 120), ms: Date.now() - t }; } };
      await passo("luogo", async () => { const l = await luogo("Piazza del Duomo, Milano"); if (!l.length) throw new Error("nessun risultato"); return `${l[0].nome} (${l[0].provincia || "?"})`; });
      await passo("percorso", async () => { const p = await percorso([[45.4642, 9.19], [44.4949, 11.3426]]); return `Milano → Bologna ${p.km} km, ${p.tratti[0]?.kmPedaggio ?? 0} km a pagamento`; });
      await passo("gasolio", async () => { const g = await gasolio(); return `${g.data || "oggi"}: self ${g.nazionale.self} €/L, ${g.nazionale.n} prezzi, ${Object.keys(g.province).length} province${g.vecchio ? " (dati vecchi)" : ""}`; });
      await passo("meteo", async () => { const oggi = new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Rome" }), m = await meteo(41.9028, 12.4964, oggi); if (m.lontano) throw new Error("nessuna previsione per oggi"); return `Roma oggi ${m.min}…${m.max} °C ${m.cielo}`; });
      await passo("piva", async () => { const r = await piva("IT00000010009"); return r.valida === null ? `risponde: ${r.motivo}` : `risponde (prova con un numero inventato: ${r.valida ? "valida" : "non valida"})`; });
      prova = { quando: Date.now(), fonti: esito, crediti: CREDITI }; return prova;
    })().finally(() => (provaInCorso = null));
    return provaInCorso;
  }
  const coordinate = (v: string | null) => { const [la, lo] = String(v || "").split(",").map(Number); return Number.isFinite(la) && Number.isFinite(lo) && Math.abs(la) <= 90 && Math.abs(lo) <= 180 ? [la, lo] : null; };

  return async function (req: Request, via: string): Promise<Response | null> {
    if (!via.startsWith("/api/dati/") || req.method !== "GET") return null;
    const q = new URL(req.url).searchParams;
    if (via === "/api/dati/fonti") return json(await controlla());
    const c = serveChi(req); if (troppi(c.id)) no(429, "Troppe ricerche in un’ora: riprova più tardi");
    const servizio = via.slice(10);
    try {
      if (servizio === "luogo") { const t = riga(q.get("q"), 160), mondo = q.get("mondo") === "1"; if (t.length < 3) no(400, "Scrivi almeno 3 lettere"); return json({ risultati: await conCache(`luogo:${mondo ? "mondo:" : ""}${t.toLowerCase()}`, 30 * GIORNO, () => luogo(t, mondo)), fonte: CREDITI.luogo }); }
      if (servizio === "percorso") {
        const punti = String(q.get("p") || "").split(";").map(coordinate); if (punti.length < 2 || punti.length > 25 || punti.some((x) => !x)) no(400, "Servono da 2 a 25 punti con le coordinate");
        const k = "perc:" + (punti as number[][]).map(([a, b]) => `${a.toFixed(4)},${b.toFixed(4)}`).join(";");
        return json(await conCache(k, 30 * GIORNO, () => percorso(punti as number[][])));
      }
      if (servizio === "gasolio") { const g = await gasolio(), pv = riga(q.get("prov"), 2).toUpperCase(); return json({ data: g.data, nazionale: g.nazionale, provincia: pv && g.province[pv] ? { sigla: pv, ...g.province[pv] } : null, vecchio: !!g.vecchio, fonte: g.fonte }); }
      if (servizio === "meteo") {
        const p = coordinate(`${q.get("lat")},${q.get("lon")}`), g = String(q.get("giorno") || ""); if (!p || !/^\d{4}-\d{2}-\d{2}$/.test(g)) no(400, "Coordinate o giorno non validi");
        return json(await conCache(`meteo:${p![0].toFixed(2)},${p![1].toFixed(2)}:${g}`, ORA, () => meteo(p![0], p![1], g)));
      }
      if (servizio === "piva") { const { paese, numero } = leggiPiva(q.get("n") || ""); return json(await conCache(`piva:${paese}${numero}`, 7 * GIORNO, () => piva(`${paese}${numero}`))); }
    } catch (e: any) {
      if (e instanceof Errore) throw e;
      console.error(`dati/${servizio}:`, e?.message || e);
      return json({ errore: { luogo: "La ricerca degli indirizzi ora non risponde: riprova tra poco", percorso: "Il calcolo del percorso ora non risponde: riprova tra poco o scrivi i km a mano", gasolio: "Il prezzo del gasolio del MIMIT ora non arriva: scrivilo a mano", meteo: "Il meteo ora non risponde", piva: "Il registro europeo delle partite IVA ora non risponde: riprova più tardi" }[servizio] || "Servizio non raggiungibile", fonte: (CREDITI as any)[servizio] || "" }, 502);
    }
    return null;
  };
}
