// Stelvio · Strade: autovelox, tutor, semafori con telecamera, ZTL, lavori, strade chiuse e pericoli.
// Dati di OpenStreetMap (© contributori OpenStreetMap, licenza ODbL): il server li scarica ogni settimana e li tiene nel volume; lavori e pericoli si chiedono zona per zona.
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { join } from "node:path";
export type Punto = [la: number, lo: number, tipo: string, limite: number, nome: string, id: string];
export type Zona = { id: string; nome: string; tipo: "ztl" | "lez"; orari: string; box: [number, number, number, number]; forma: [number, number][][] };
/* a autovelox · t tutor · s semaforo con telecamera · z varco ZTL · c altri controlli · l lavori · x strada chiusa · p pericolo · g guado · r passaggio a livello · i incidente */
const MIN = 60_000, ORA = 60 * MIN, GIORNO = 24 * ORA, RT = 6371008, RAD = Math.PI / 180, r5 = (n: number) => Math.round(n * 1e5) / 1e5;
const testo = (s: unknown, n = 80) => String(s ?? "").replace(/[\u0000-\u001f<>]/g, " ").replace(/\s+/g, " ").trim().slice(0, n);
export const distanza = (a: number, b: number, c: number, d: number) => { const x = Math.sin(((c - a) * RAD) / 2), y = Math.sin(((d - b) * RAD) / 2); return 2 * RT * Math.asin(Math.min(1, Math.sqrt(x * x + Math.cos(a * RAD) * Math.cos(c * RAD) * y * y))); };
/** «70», «50 mph», «IT:urban»… in km/h; 0 se non si sa. */
export function velocita(s: unknown) {
  const t = String(s ?? "").toLowerCase(), f: Record<string, number> = { "it:urban": 50, "it:rural": 90, "it:trunk": 110, "it:motorway": 130 }; if (f[t]) return f[t];
  const m = /(\d{2,3})/.exec(t); if (!m) return 0; const n = +m[1] * (/mph/.test(t) ? 1.609 : 1); return n >= 10 && n <= 150 ? Math.round(n) : 0;
}
const TIPO_ENF: Record<string, string> = { maxspeed: "a", average_speed: "t", traffic_signals: "s", access: "z", maxweight: "c", maxheight: "c", mindistance: "c", check: "c" };
const daParole = (g: any) => { const s = `${g.name || ""} ${g.description || ""} ${g.note || ""} ${g.enforcement || ""} ${g.operator || ""}`.toLowerCase(); return /average_speed|\btutor\b|vergilius|sicve/.test(s) ? "t" : /traffic_signals|t-?red|photored|foto ?red|rosso|semafor/.test(s) ? "s" : /\bztl\b|varco|traffico limitato/.test(s) ? "z" : ""; };
/** Autovelox, tutor, semafori e varchi: i nodi e le relazioni «enforcement» di Overpass diventano punti senza doppioni. */
export function leggiControlli(j: any): Punto[] {
  const nodi = new Map<number, any>(), out = new Map<number, Punto>(), el = j?.elements || [];
  for (const e of el) if (e.type === "node") nodi.set(e.id, e);
  const metti = (n: any, tipo: string, v: number, nome: string) => { const p = out.get(n.id), q: Punto = [r5(n.lat), r5(n.lon), tipo, v, testo(nome), "n" + n.id]; if (!p) out.set(n.id, q); else { if (!p[3] && v) p[3] = v; if (!p[4] && nome) p[4] = testo(nome); if (p[2] === "a" && tipo !== "a") p[2] = tipo; } };
  for (const e of el) if (e.type === "relation" && e.tags?.type === "enforcement") {
    const t = e.tags, tipo = TIPO_ENF[t.enforcement] || ""; if (!tipo) continue; // pedaggi e altro: non sono un problema
    const v = velocita(t.maxspeed), nome = t.name || t.ref || "", m = (e.members || []).filter((x: any) => x.type === "node" && nodi.has(x.ref)), disp = m.filter((x: any) => x.role === "device");
    if (disp.length) for (const x of disp) metti(nodi.get(x.ref), tipo, v || velocita(nodi.get(x.ref).tags?.maxspeed), nome || nodi.get(x.ref).tags?.name || "");
    else if (tipo === "t") for (const x of m) { if (x.role === "from") metti(nodi.get(x.ref), "t", v, nome ? `${nome}, inizio` : "Inizio del tratto"); if (x.role === "to") metti(nodi.get(x.ref), "t", v, nome ? `${nome}, fine` : "Fine del tratto"); }
    else { const x = m.find((y: any) => y.role === "force") || m.find((y: any) => y.role === "to") || m[0]; if (x) metti(nodi.get(x.ref), tipo, v, nome); }
  }
  for (const n of nodi.values()) { const g = n.tags || {}; if (g.disused === "yes" || g.abandoned === "yes") { out.delete(n.id); continue; }
    if (g.highway === "speed_camera") metti(n, daParole(g) || "a", velocita(g.maxspeed), g.name || g.ref || "");
    else if (g.man_made === "surveillance" && /ALPR|ANPR/i.test(g["surveillance:type"] || "")) metti(n, daParole(g) || "c", 0, g.name || "Lettore di targhe"); }
  return [...out.values()].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
}
/** Riduce una linea togliendo i punti che non si vedono (Douglas-Peucker, tolleranza in metri). */
export function semplifica(l: [number, number][], tol = 8): [number, number][] {
  if (l.length < 3) return l.slice(); const k = Math.cos(l[0][0] * RAD), t = tol / (RT * RAD), tieni = new Uint8Array(l.length); tieni[0] = tieni[l.length - 1] = 1;
  const pila: [number, number][] = [[0, l.length - 1]];
  while (pila.length) { const [a, b] = pila.pop()!; let m = 0, im = -1; const ax = l[a][1] * k, ay = l[a][0], bx = l[b][1] * k - ax, by = l[b][0] - ay, q = bx * bx + by * by;
    for (let i = a + 1; i < b; i++) { const px = l[i][1] * k - ax, py = l[i][0] - ay, u = q ? Math.max(0, Math.min(1, (px * bx + py * by) / q)) : 0, d = Math.hypot(px - u * bx, py - u * by); if (d > m) { m = d; im = i; } }
    if (m > t && im > 0) { tieni[im] = 1; pila.push([a, im], [im, b]); } }
  return l.filter((_, i) => tieni[i]);
}
/** Unisce i pezzi di confine di una relazione in anelli chiusi. */
export function anelli(pezzi: [number, number][][]): [number, number][][] {
  const uguali = (a: number[], b: number[]) => a[0] === b[0] && a[1] === b[1], resto = pezzi.filter((p) => p.length > 1).map((p) => p.slice()), out: [number, number][][] = [];
  while (resto.length) { const a = resto.shift()!; let ancora = true;
    while (ancora && !uguali(a[0], a[a.length - 1])) { ancora = false; for (let i = 0; i < resto.length; i++) { const p = resto[i], f = a[a.length - 1]; if (uguali(p[0], f)) a.push(...p.slice(1)); else if (uguali(p[p.length - 1], f)) a.push(...p.reverse().slice(1)); else continue; resto.splice(i, 1); ancora = true; break; } }
    if (a.length > 3) out.push(a); }
  return out;
}
export function leggiZone(j: any): Zona[] {
  const out: Zona[] = [];
  for (const e of j?.elements || []) {
    const g = e.tags || {}, linea = (x: any): [number, number][] => (x.geometry || []).filter(Boolean).map((p: any) => [r5(p.lat), r5(p.lon)]);
    const forma = (e.type === "way" ? [linea(e)] : e.type === "relation" ? anelli((e.members || []).filter((m: any) => m.type === "way" && m.role !== "inner").map(linea)) : []).map((a) => semplifica(a, 8)).filter((a) => a.length > 3); if (!forma.length) continue;
    const tutti = forma.flat(), la = tutti.map((p) => p[0]), lo = tutti.map((p) => p[1]);
    out.push({ id: e.type[0] + e.id, nome: testo(g.name || g.description || (g.boundary === "low_emission_zone" ? "Area con limiti per le auto più inquinanti" : "Zona a traffico limitato")), tipo: g.boundary === "low_emission_zone" ? "lez" : "ztl", orari: testo(g.opening_hours || g["motor_vehicle:conditional"] || g["vehicle:conditional"] || g["access:conditional"] || "", 160), box: [Math.min(...la), Math.min(...lo), Math.max(...la), Math.max(...lo)], forma });
  }
  return out;
}
const PERICOLI: Record<string, string> = { landslide: "Rischio frana", rockfall: "Caduta massi", falling_rocks: "Caduta massi", animal_crossing: "Attraversamento animali", wild_animals: "Animali selvatici", curve: "Curva pericolosa", dangerous_junction: "Incrocio pericoloso", flood: "Si può allagare", flooding: "Si può allagare", ice: "Ghiaccio", slippery: "Fondo scivoloso", bump: "Dosso", side_winds: "Vento forte di lato", steep: "Strada ripida", fog: "Nebbia", school_zone: "Zona scuola", children: "Attenzione ai bambini", cyclists: "Attraversamento bici", loose_gravel: "Ghiaia", low_flying_aircraft: "" };
export function leggiLavori(j: any): Punto[] {
  const out: Punto[] = [];
  for (const e of j?.elements || []) {
    const g = e.tags || {}, la = e.lat ?? e.center?.lat, lo = e.lon ?? e.center?.lon; if (la == null) continue;
    const via = g.name || g.ref || "", fine = g["opening_date"] || g["construction:end_date"] || g["check_date"] || "";
    let t = "", n = "";
    if (g.highway === "construction" || g.construction === "yes" || g.construction === "minor") { t = "l"; n = `${via || "Strada in lavori"}${/^\d{4}-\d\d/.test(fine) && g.opening_date ? `, fine prevista ${fine.slice(0, 10).split("-").reverse().join("/")}` : ""}`; }
    else if (g.railway === "level_crossing") { t = "r"; n = g["crossing:barrier"] === "no" ? "Senza sbarre" : via; }
    else if (g.ford && g.ford !== "no") { t = "g"; n = via || "La strada attraversa l’acqua"; }
    else if (g.hazard) { const h = String(g.hazard).split(";")[0]; n = PERICOLI[h] ?? ""; if (!n && h in PERICOLI) continue; t = "p"; n ||= testo(g.description || h.replace(/_/g, " ")); if (via) n += `, ${via}`; }
    else if (g.highway && g.access === "no" && !g["access:conditional"]) { t = "x"; n = via || "Strada chiusa al traffico"; }
    if (t) out.push([r5(la), r5(lo), t, velocita(g.maxspeed), testo(n), e.type[0] + e.id]);
  }
  return out;
}
export const dentro = (la: number, lo: number, z: Zona) => { if (la < z.box[0] || la > z.box[2] || lo < z.box[1] || lo > z.box[3]) return false; let d = false; for (const f of z.forma) for (let i = 0, j = f.length - 1; i < f.length; j = i++) if (f[i][0] > la !== f[j][0] > la && lo < ((f[j][1] - f[i][1]) * (la - f[i][0])) / (f[j][0] - f[i][0]) + f[i][1]) d = !d; return d; };
/** I punti a meno di `metri` dalla linea, con il chilometro a cui si incontrano. */
export function lungo(linea: [number, number][], punti: Punto[], metri = 35) {
  const km = [0]; for (let i = 1; i < linea.length; i++) km.push(km[i - 1] + distanza(...linea[i - 1], ...linea[i]));
  const C = 0.02, g = new Map<string, Set<number>>(), k = (a: number, b: number) => Math.floor(a / C) + "_" + Math.floor(b / C); // griglia dei tratti: si confrontano solo i vicini
  for (let i = 1; i < linea.length; i++) { const a = linea[i - 1], b = linea[i], n = Math.max(1, Math.ceil(Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1])) / C)); for (let s = 0; s <= n; s++) { const y = Math.floor((a[0] + ((b[0] - a[0]) * s) / n) / C), x = Math.floor((a[1] + ((b[1] - a[1]) * s) / n) / C); for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const q = y + dy + "_" + (x + dx); (g.get(q) || g.set(q, new Set()).get(q)!).add(i); } } }
  const out: { p: Punto; km: number; m: number }[] = [];
  for (const p of punti) { const v = g.get(k(p[0], p[1])); if (!v) continue; let m = Infinity, d = 0; const c = Math.cos(p[0] * RAD), M = RT * RAD;
    for (const i of v) { const ax = (linea[i - 1][1] - p[1]) * c * M, ay = (linea[i - 1][0] - p[0]) * M, bx = (linea[i][1] - p[1]) * c * M - ax, by = (linea[i][0] - p[0]) * M - ay, q = bx * bx + by * by, u = q ? Math.max(0, Math.min(1, -(ax * bx + ay * by) / q)) : 0, h = Math.hypot(ax + u * bx, ay + u * by); if (h < m) { m = h; d = km[i - 1] + u * (km[i] - km[i - 1]); } }
    if (m <= metri) out.push({ p, km: Math.round(d / 100) / 10, m: Math.round(m) }); }
  return { trovati: out.sort((a, b) => a.km - b.km), metri: km[km.length - 1] };
}
/** Dalle previsioni ora per ora ai pericoli per chi guida. */
export function rischiMeteo(h: any): { tipo: string; testo: string; da: string; a: string }[] {
  const n = (h?.time || []).length, out: any[] = [], ora = (i: number) => String(h.time[i]).slice(11, 16);
  const cerca = (tipo: string, frase: (i: number[]) => string, se: (i: number) => boolean) => { const i = [...Array(n).keys()].filter(se); if (i.length) out.push({ tipo, testo: frase(i), da: ora(i[0]), a: ora(i[i.length - 1]) }); };
  const v = (k: string, i: number) => h[k]?.[i] ?? null, max = (k: string, l: number[]) => Math.max(...l.map((i) => v(k, i) ?? 0)), min = (k: string, l: number[]) => Math.min(...l.map((i) => v(k, i) ?? 1e9));
  cerca("neve", () => "Possibile neve", (i) => (v("snowfall", i) ?? 0) > 0);
  cerca("ghiaccio", (l) => `Possibile ghiaccio: si scende a ${Math.round(min("temperature_2m", l))}°`, (i) => (v("temperature_2m", i) ?? 99) <= 2);
  cerca("nebbia", (l) => (min("visibility", l) < 200 ? "Nebbia fitta" : "Nebbia"), (i) => (v("visibility", i) ?? 1e9) < 1000);
  cerca("pioggia", (l) => `Pioggia forte, fino a ${Math.round(max("precipitation", l))} mm in un’ora`, (i) => (v("precipitation", i) ?? 0) >= 5);
  cerca("vento", (l) => `Raffiche fino a ${Math.round(max("wind_gusts_10m", l))} km/h`, (i) => (v("wind_gusts_10m", i) ?? 0) >= 60);
  return out;
}

const AREA = `area["ISO3166-1"="IT"]["boundary"="administrative"]["admin_level"="2"]->.it;`;
const Q_CONTROLLI = `[out:json][timeout:240][maxsize:268435456];${AREA}node["highway"="speed_camera"](area.it)->.c;node["man_made"="surveillance"]["surveillance:type"~"^(ALPR|ANPR)$"](area.it)->.l;rel["type"="enforcement"](area.it)->.r;(.c;.l;node(r.r););out body qt;.r out body qt;`;
const Q_ZONE = `[out:json][timeout:240][maxsize:268435456];${AREA}(way["boundary"~"^(limited_traffic_zone|low_emission_zone)$"](area.it);rel["boundary"~"^(limited_traffic_zone|low_emission_zone)$"](area.it););out geom qt;`;
const STRADE_VERE = `^(motorway|trunk|primary|secondary|tertiary|unclassified|residential|motorway_link|trunk_link|primary_link|secondary_link|tertiary_link)$`;
const qLavori = (f: string, tutto = true) => `[out:json][timeout:50];(way["highway"="construction"]${f};way["highway"]["construction"~"^(yes|minor)$"]${f};way["highway"~"${STRADE_VERE}"]["access"="no"]${f};nwr["hazard"]${f};node["ford"="yes"]${f};${tutto ? `node["railway"="level_crossing"]${f};` : ""});out tags center qt;`;
const UA = { "User-Agent": "StelvioConcierge/1 (assistente personale, poche richieste)", "Accept-Language": "it" };

type Opz = { db: any; bloccati?: (uid: string) => string[]; cartella: string; leggi: (k: string, d: any) => any; scrivi: (k: string, v: any) => void; basi?: Partial<Record<"overpass" | "osrm" | "nominatim" | "meteo", string>> };
export function strade(o: Opz) {
  const { db } = o, F = join(o.cartella, "strade"), FILE = join(F, "italia.json"), basi = o.basi || {};
  const SPECCHI = basi.overpass ? [basi.overpass] : ["https://overpass-api.de/api/interpreter", "https://overpass.private.coffee/api/interpreter", "https://overpass.kumi.systems/api/interpreter"];
  mkdirSync(F, { recursive: true });
  db.exec(`CREATE TABLE IF NOT EXISTS strade_celle(k TEXT PRIMARY KEY, ts INTEGER, dati TEXT);
  CREATE TABLE IF NOT EXISTS strade_mie(id INTEGER PRIMARY KEY AUTOINCREMENT, uid TEXT, nome TEXT, t TEXT, la REAL, lo REAL, nota TEXT, ts INTEGER, fino INTEGER);`);
  let D: { ts: number; punti: Punto[]; zone: Zona[] } = { ts: 0, punti: [], zone: [] }, gz: Uint8Array | null = null, et = "";
  const pronti = () => { const s = JSON.stringify(D); gz = Bun.gzipSync(Buffer.from(s)); et = `"${Bun.hash(s).toString(36)}"`; };
  if (existsSync(FILE)) try { D = JSON.parse(readFileSync(FILE, "utf8")); } catch {} pronti();
  const no = (m: string, stato = 400): never => { throw Object.assign(new Error(m), { stato }); };
  let errore = "", coda: Promise<any> = Promise.resolve();
  const inFila = <T>(f: () => Promise<T>): Promise<T> => { const p = coda.then(f, f); coda = p.catch(() => {}); return p; }; // una domanda alla volta: i servizi gratuiti si usano con garbo
  async function chiedi(q: string, ms: number): Promise<any> {
    let e = "";
    for (const s of SPECCHI) try { const r = await fetch(s, { method: "POST", headers: { ...UA, "Content-Type": "application/x-www-form-urlencoded" }, body: "data=" + encodeURIComponent(q), signal: AbortSignal.timeout(ms) }); if (!r.ok) { e = "errore " + r.status; await r.body?.cancel().catch(() => {}); continue; } const j: any = await r.json(); if (/error|timed out|out of memory/i.test(j.remark || "")) { e = "ricerca interrotta"; continue; } return j; } catch (x: any) { e = /timeout|timed/i.test(String(x)) ? "tempo scaduto" : "non raggiungibile"; }
    throw new Error("OpenStreetMap: " + e);
  }
  let corso: Promise<void> | null = null;
  function aggiorna() { return (corso ||= (async () => {
    const c = leggiControlli(await inFila(() => chiedi(Q_CONTROLLI, 260_000))); if (c.length < 50 || (D.punti.length > 500 && c.length < D.punti.length / 2)) throw new Error("OpenStreetMap ha mandato dati incompleti: tengo quelli di prima");
    let z = D.zone; try { const n = leggiZone(await inFila(() => chiedi(Q_ZONE, 260_000))); if (n.length >= D.zone.length / 2) z = n; } catch (e: any) { if (!z.length) console.warn("Strade, zone ZTL:", e.message); }
    D = { ts: Date.now(), punti: c, zone: z }; pronti(); writeFileSync(FILE + ".tmp", JSON.stringify(D)); renameSync(FILE + ".tmp", FILE); errore = ""; console.log(`Strade: ${c.length} controlli e ${z.length} zone aggiornati`);
  })().catch((e) => { errore = String(e?.message || e).slice(0, 120); console.warn("Strade:", errore); throw e; }).finally(() => { corso = null; })); }
  const cella = (la: number, lo: number) => Math.floor(la * 4) + "_" + Math.floor(lo * 4), celle = new Map<string, Promise<Punto[]>>();
  async function zona(k: string): Promise<Punto[]> {
    const [y, x] = k.split("_").map(Number); if (!Number.isInteger(y) || !Number.isInteger(x) || y < 35 * 4 || y > 47.5 * 4 || x < 6 * 4 || x > 19 * 4) return [];
    const r = db.query("SELECT ts, dati FROM strade_celle WHERE k=?").get(k) as any; if (r && Date.now() - r.ts < 2 * GIORNO) return JSON.parse(r.dati);
    if (!celle.has(k)) celle.set(k, inFila(() => chiedi(qLavori(`(${y / 4},${x / 4},${(y + 1) / 4},${(x + 1) / 4})`), 55_000)).then((j) => { const l = leggiLavori(j).slice(0, 1500); db.query("INSERT OR REPLACE INTO strade_celle(k,ts,dati) VALUES(?,?,?)").run(k, Date.now(), JSON.stringify(l)); return l; }).finally(() => celle.delete(k)));
    try { return await celle.get(k)!; } catch (e) { if (r) return JSON.parse(r.dati); throw e; }
  }
  const DURA: Record<string, number> = { a: 365 * GIORNO, z: 365 * GIORNO, l: 30 * GIORNO, x: 7 * GIORNO, p: 30 * GIORNO, i: 4 * ORA };
  // chi: di quale altra persona è, per segnalarla o bloccarla; il telefono nasconde da sé quelle delle persone bloccate
  const mie = (u: { uid: string; admin: boolean }) => (db.query("SELECT id,uid,nome,t,la,lo,nota,ts,fino FROM strade_mie WHERE fino>? ORDER BY id DESC LIMIT 500").all(Date.now()) as any[]).map((r) => ({ id: r.id, t: r.t, la: r.la, lo: r.lo, nota: r.nota, da: r.nome, ts: r.ts, fino: r.fino, mia: r.uid === u.uid || u.admin, chi: r.uid === u.uid ? "" : r.uid }));
  const coord = (p: any) => { const la = Number(p?.la), lo = Number(p?.lo); return la >= 35 && la <= 48 && lo >= 6 && lo <= 19 ? { la: r5(la), lo: r5(lo) } : null; };
  const prendi = async (u: string, ms = 15000) => { const r = await fetch(u, { headers: UA, signal: AbortSignal.timeout(ms) }); if (!r.ok) { await r.body?.cancel().catch(() => {}); throw new Error("errore " + r.status); } return r.json() as Promise<any>; };
  const cercati = new Map<string, any[]>(), vie = new Map<string, string>(); let ultimaRicerca = 0;
  const nominatim = (via: string) => inFila(async () => { const m = 1100 - (Date.now() - ultimaRicerca); if (m > 0) await new Promise((s) => setTimeout(s, m)); ultimaRicerca = Date.now(); return prendi((basi.nominatim || "https://nominatim.openstreetmap.org") + via); }); // al massimo una domanda al secondo
  /** la via di un punto, per «Posizioni»: OpenStreetMap riceve solo le coordinate */
  async function indirizzo(la: number, lo: number): Promise<string> {
    if (!(la >= -90 && la <= 90 && lo >= -180 && lo <= 180)) no("Punto non valido"); const k = `${r5(la)},${r5(lo)}`; if (vie.has(k)) return vie.get(k)!;
    const j = await nominatim(`/reverse?format=jsonv2&zoom=18&accept-language=it&lat=${r5(la)}&lon=${r5(lo)}`), a = (j as any)?.address || {}, v = a.road || a.pedestrian || a.square || a.footway || a.path || (j as any)?.name || a.neighbourhood || a.suburb || "", c = a.city || a.town || a.village || a.municipality || a.hamlet || a.county || "";
    const s = testo([v && a.house_number ? `${v} ${a.house_number}` : v, c].filter(Boolean).join(", "), 110); if (vie.size > 500) vie.clear(); vie.set(k, s); return s;
  }
  async function cerca(q: string) {
    q = testo(q, 120); if (q.length < 3) no("Scrivi un posto o un indirizzo"); const k = q.toLowerCase(); if (cercati.has(k)) return cercati.get(k)!;
    const j = await nominatim(`/search?format=jsonv2&countrycodes=it&limit=5&accept-language=it&q=${encodeURIComponent(q)}`).catch(() => no("La ricerca dei posti non risponde: riprova tra poco", 503));
    const l = (j as any[]).map((x) => ({ la: r5(+x.lat), lo: r5(+x.lon), nome: testo(String(x.display_name || x.name).replace(/, Italia$/, ""), 110) })).filter((x) => coord(x)); if (cercati.size > 300) cercati.clear(); cercati.set(k, l); return l;
  }
  const meteoCache = new Map<string, { ts: number; v: any[] }>();
  async function meteo(la: number, lo: number) {
    const a = la.toFixed(1), b = lo.toFixed(1), k = a + "," + b, c = meteoCache.get(k); if (c && Date.now() - c.ts < 30 * MIN) return c.v; // posizione arrotondata a una decina di chilometri
    const j = await prendi(`${basi.meteo || "https://api.open-meteo.com"}/v1/forecast?latitude=${a}&longitude=${b}&hourly=temperature_2m,precipitation,snowfall,visibility,wind_gusts_10m&forecast_hours=12&timezone=Europe%2FRome`), v = rischiMeteo(j.hourly); if (meteoCache.size > 300) meteoCache.clear(); meteoCache.set(k, { ts: Date.now(), v }); return v;
  }
  async function posto(x: any) { const c = coord(x); if (c) return { ...c, nome: testo(x.nome, 110) || "La tua posizione" }; const l = await cerca(typeof x === "string" ? x : x?.nome || ""); if (!l.length) no(`Non trovo «${testo(typeof x === "string" ? x : x?.nome, 60)}»: prova ad aggiungere la città`, 404); return l[0]; }
  async function percorso(b: any, u: { uid: string; admin: boolean }) {
    const da = await posto(b.da), a = await posto(b.a);
    const j = await inFila(() => prendi(`${basi.osrm || "https://router.project-osrm.org"}/route/v1/driving/${da.lo},${da.la};${a.lo},${a.la}?overview=full&geometries=geojson&steps=false&alternatives=false`, 25000)).catch(() => no("Il calcolo della strada non risponde: riprova tra poco", 503));
    const r = (j as any).routes?.[0]; if (!r) no("Non trovo una strada in auto tra questi due posti", 404);
    const piena = (r.geometry.coordinates as number[][]).map((c) => [r5(c[1]), r5(c[0])] as [number, number]), linea = semplifica(piena, 6), L = lungo(linea, D.punti, 35);
    // zone a traffico limitato attraversate o all'arrivo
    const ztl: any[] = []; let km = 0; const viste = new Set<string>();
    for (let i = 0; i < piena.length; i++) { if (i) km += distanza(...piena[i - 1], ...piena[i]); for (const z of D.zone) if (!viste.has(z.id) && dentro(piena[i][0], piena[i][1], z)) { viste.add(z.id); ztl.push({ nome: z.nome, tipo: z.tipo, orari: z.orari, km: Math.round(km / 100) / 10 }); } }
    for (const z of D.zone) if (dentro(a.la, a.lo, z)) { const x = ztl.find((q) => q.nome === z.nome); if (x) x.arrivo = true; else ztl.push({ nome: z.nome, tipo: z.tipo, orari: z.orari, km: Math.round(L.metri / 100) / 10, arrivo: true }); }
    // lavori, chiusure e pericoli proprio lungo la strada
    let lavori: Punto[] = [], lavoriOk = true; let tol = 10, corda = semplifica(linea, tol); while (corda.length > 140) { tol *= 1.7; corda = semplifica(linea, tol); } // la corda resta a meno di `tol` metri dalla strada vera
    try { lavori = leggiLavori(await inFila(() => chiedi(qLavori(`(around:${Math.round(tol + 40)},${corda.map((p) => p.join(",")).join(",")})`, false), 55_000))); } catch { lavoriOk = false; }
    const T = [...L.trovati, ...lungo(linea, lavori, 45).trovati, ...lungo(linea, mie(u).filter((m) => !m.chi || !(o.bloccati?.(u.uid) || []).includes(m.chi)).map((m) => [m.la, m.lo, m.t, 0, m.nota || "Segnalato da " + m.da, "m" + m.id] as Punto), 60).trovati].sort((x, y) => x.km - y.km);
    const meta = linea[Math.floor(linea.length / 2)], M = await Promise.all([[da.la, da.lo, "partenza"], [meta[0], meta[1], "a metà strada"], [a.la, a.lo, "arrivo"]].map(([x, y, d]) => meteo(x as number, y as number).then((v) => v.map((q: any) => ({ ...q, dove: d }))).catch(() => [])));
    return { da, a, km: Math.round(r.distance / 100) / 10, minuti: Math.round(r.duration / 60), linea: linea.length > 900 ? semplifica(piena, 25) : linea, trovati: T.slice(0, 300).map((x) => ({ km: x.km, t: x.p[2], v: x.p[3], n: x.p[4], la: x.p[0], lo: x.p[1] })), ztl, meteo: M.flat().filter((x, i, l) => l.findIndex((y) => y.tipo === x.tipo) === i), lavoriOk, dati: D.ts };
  }
  const freni = new Map<string, number[]>(), freno = (k: string, max: number, ms: number) => { const t = Date.now(), l = (freni.get(k) || []).filter((x) => t - x < ms); if (l.length >= max) no("Troppe richieste: aspetta un minuto", 429); l.push(t); freni.set(k, l); };
  const J = (v: any, s = 200) => ({ v, s });
  return {
    aggiorna, indirizzo, stato: () => ({ punti: D.punti.length, zone: D.zone.length, aggiornati: D.ts, ...(errore ? { errore } : {}) }), tutteLeMie: () => db.query("SELECT * FROM strade_mie").all(),
    /** quelle di una persona, per la copia dei suoi dati */
    di: (uid: string) => (db.query("SELECT t,la,lo,nota,ts FROM strade_mie WHERE uid=? ORDER BY id").all(uid) as any[]).map((r) => ({ tipo: r.t, la: r.la, lo: r.lo, nota: r.nota, quando: new Date(r.ts).toISOString() })),
    dimentica: (uid: string) => { db.query("DELETE FROM strade_mie WHERE uid=?").run(uid); },
    avvia() { let t = 0; const passo = async () => { const vecchi = Date.now() - D.ts > 7 * GIORNO; if (!vecchi || Date.now() < t) return; try { await aggiorna(); } catch { t = Date.now() + (D.punti.length ? 6 * ORA : 30 * MIN); } }; setTimeout(passo, 20_000); setInterval(passo, 10 * MIN); setInterval(() => { db.query("DELETE FROM strade_mie WHERE fino<?").run(Date.now() - 30 * GIORNO); db.query("DELETE FROM strade_celle WHERE ts<?").run(Date.now() - 60 * GIORNO); }, 6 * ORA); },
    punti: (req: Request, h: Record<string, string>) => (req.headers.get("if-none-match") === et ? new Response(null, { status: 304, headers: { ...h, ETag: et } }) : new Response(gz as any, { headers: { ...h, "Content-Type": "application/json", "Content-Encoding": "gzip", "Cache-Control": "no-cache", ETag: et } })),
    async api(via: string, m: string, q: URLSearchParams, b: any, u: { uid: string; nome: string; admin: boolean }): Promise<{ v: any; s: number }> {
      if (m === "GET" && via === "vivo") { const k = [...new Set((q.get("c") || "").split(",").filter((x) => /^\d{2,3}_\d{2,3}$/.test(x)))].slice(0, 4); if (k.length) freno("c:" + u.uid, 60, 10 * MIN); const r = await Promise.allSettled(k.map(zona)); return J({ celle: Object.fromEntries(k.map((x, i) => [x, r[i].status === "fulfilled" ? (r[i] as any).value : null])), mie: mie(u) }); }
      if (m === "GET" && via === "cerca") { freno("q:" + u.uid, 20, MIN); return J({ posti: await cerca(q.get("q") || "") }); }
      if (m === "GET" && via === "indirizzo") { freno("i:" + u.uid, 20, MIN); const la = Number(q.get("la") || NaN), lo = Number(q.get("lo") || NaN); return J({ via: await indirizzo(la, lo).catch((e: any) => { if (e.stato) throw e; return ""; }) }); }
      if (m === "GET" && via === "meteo") { const c = coord({ la: q.get("la"), lo: q.get("lo") }) || no("Posizione fuori dall’Italia"); return J({ rischi: await meteo(c.la, c.lo).catch(() => no("Il meteo non risponde: riprova tra poco", 503)) }); }
      if (m === "POST" && via === "percorso") { freno("p:" + u.uid, 8, 5 * MIN); return J(await percorso(b, u)); }
      if (m === "POST" && via === "segnala") { const c = coord(b) || no("Posizione fuori dall’Italia"), t = String(b.t || ""); if (!DURA[t]) no("Scegli che cosa segnalare"); freno("s:" + u.uid, 20, ORA); db.query("INSERT INTO strade_mie(uid,nome,t,la,lo,nota,ts,fino) VALUES(?,?,?,?,?,?,?,?)").run(u.uid, testo(u.nome, 40), t, c.la, c.lo, testo(b.nota, 100), Date.now(), Date.now() + DURA[t]); return J({ mie: mie(u) }); }
      if (m === "POST" && via === "togli") { const r = db.query("SELECT uid FROM strade_mie WHERE id=?").get(Number(b.id) || 0) as any; if (!r || (r.uid !== u.uid && !u.admin)) no("Puoi togliere solo le tue segnalazioni", 403); db.query("UPDATE strade_mie SET fino=0 WHERE id=?").run(Number(b.id)); return J({ mie: mie(u) }); }
      if (m === "POST" && via === "aggiorna") { if (!u.admin) no("Lo può fare solo chi gestisce Stelvio", 403); freno("a", 3, ORA); await aggiorna().catch((e) => no(e.message, 503)); return J({ ...{ punti: D.punti.length, zone: D.zone.length, aggiornati: D.ts } }); }
      return J({ error: "Non trovato" }, 404);
    },
  };
}
