/* DesiLog · tempi di guida, lavoro e pause (lo stesso file sul telefono e sul server).
   Le soglie seguono il Regolamento (CE) n. 561/2006 per i mezzi pesanti: dopo 4 ore e 30 di guida serve una pausa
   di almeno 45 minuti (anche divisa in 15 + 30, in quest'ordine); guida al giorno 9 ore (10 ore al massimo due volte
   a settimana); 56 ore a settimana; 90 ore in due settimane; riposo giornaliero 11 ore (9 ore ridotto).
   È un aiuto per organizzarsi: non sostituisce il cronotachigrafo. */
export const MIN = 60_000, ORA = 60 * MIN;
export const LIMITI = { blocco: 4.5 * ORA, pausa: 45 * MIN, pausa1: 15 * MIN, pausa2: 30 * MIN, giorno: 9 * ORA, giornoMax: 10 * ORA, settimana: 56 * ORA, dueSettimane: 90 * ORA, riposo: 11 * ORA, riposoRidotto: 9 * ORA };
export const STATI = { guida: "Guida", lavoro: "Altro lavoro", pausa: "Pausa", disponibile: "Disponibilità" };

/** gli eventi [{t, s}] diventano pezzi {s, a, b}: ogni stato vale fino al successivo, l'ultimo fino alla fine del turno (o adesso) */
export function pezzi(eventi, fine, ora = Date.now()) {
  const l = (eventi || []).filter((x) => x && Number.isFinite(x.t) && STATI[x.s]).slice().sort((x, y) => x.t - y.t), out = [];
  for (let i = 0; i < l.length; i++) {
    const a = l[i].t, b = i + 1 < l.length ? l[i + 1].t : fine || ora;
    if (b <= a) continue;
    const ult = out[out.length - 1];
    if (ult && ult.s === l[i].s && ult.b === a) ult.b = b; else out.push({ s: l[i].s, a, b });
  }
  return out;
}

/** quanto si è guidato, lavorato, in pausa; e la guida dall'ultima pausa valida (il «blocco» di 4 ore e 30) */
export function conta(eventi, fine, ora = Date.now()) {
  const p = pezzi(eventi, fine, ora), r = { guida: 0, lavoro: 0, pausa: 0, disponibile: 0, blocco: 0, inizioBlocco: p[0]?.a || 0, primaParte: false, stato: "" };
  for (const x of p) {
    const d = x.b - x.a; r[x.s] += d;
    if (x.s === "guida") r.blocco += d;
    else if (x.s === "pausa") {
      if (d >= LIMITI.pausa || (r.primaParte && d >= LIMITI.pausa2)) { r.blocco = 0; r.primaParte = false; r.inizioBlocco = x.b; }
      else if (d >= LIMITI.pausa1) r.primaParte = true;
    }
  }
  const ultimo = (eventi || []).slice().sort((x, y) => y.t - x.t)[0];
  r.stato = fine ? "" : ultimo?.s || "";
  r.totale = (fine || ora) - (eventi?.length ? Math.min(...eventi.map((x) => x.t)) : ora);
  r.manca = Math.max(0, LIMITI.blocco - r.blocco); // guida che resta prima della pausa obbligatoria
  r.pausaServe = r.primaParte ? LIMITI.pausa2 : LIMITI.pausa;
  return r;
}

/** guida fatta tra due istanti, sommando i turni (taglia i pezzi a cavallo) */
export function guidaTra(turni, da, a, ora = Date.now()) {
  let t = 0;
  for (const x of turni) for (const y of pezzi(x.eventi, x.fine, ora)) if (y.s === "guida") t += Math.max(0, Math.min(a, y.b) - Math.max(da, y.a));
  return t;
}

/** lunedì alle 00:00 della settimana di t (ora locale) */
export function inizioSettimana(t = Date.now()) { const d = new Date(t); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d.getTime(); }

/** «3 h 05», «45 min» */
export function durata(ms) { const m = Math.max(0, Math.round(ms / MIN)), h = Math.floor(m / 60); return h ? `${h} h ${String(m % 60).padStart(2, "0")}` : `${m} min`; }

/* Orario di lavoro dei lavoratori mobili (D.Lgs. 234/2007): non si lavora più di 6 ore di fila senza una pausa; le pause
   sono almeno 30 minuti se si lavora tra 6 e 9 ore, 45 minuti oltre le 9 (anche in pezzi da almeno 15 minuti); se c'è
   lavoro notturno (tra mezzanotte e le 7) si lavora al massimo 10 ore nelle 24 ore; la settimana arriva al massimo a 60 ore,
   con una media di 48 ore su 4 mesi. Lavoro = guida + altro lavoro: pause e disponibilità non contano. */
export const ORARIO = { fila: 6 * ORA, pausa6: 30 * MIN, pausa9: 45 * MIN, pezzo: 15 * MIN, notte: 10 * ORA, settimana: 60 * ORA, media: 48 * ORA, settimaneMedia: 17 };
const lavora = (s) => s === "guida" || s === "lavoro";

/** quanto del pezzo [a, b) cade tra mezzanotte e le 7 (ora locale) */
export function notturne(a, b) {
  let t = 0; const g = new Date(a); g.setHours(0, 0, 0, 0);
  while (g.getTime() < b) { const m = g.getTime(), s = new Date(g); s.setHours(7, 0, 0, 0); t += Math.max(0, Math.min(b, s.getTime()) - Math.max(a, m)); g.setDate(g.getDate() + 1); g.setHours(0, 0, 0, 0); }
  return t;
}

/** l'orario di lavoro di un turno: lavoro fatto, lavoro di fila dall'ultima pausa valida, pause, ore notturne e cosa manca */
export function orario(eventi, fine, ora = Date.now()) {
  const p = pezzi(eventi, fine, ora); let lavoro = 0, fila = 0, maxFila = 0, pause = 0, notte = 0, inizioFila = p[0]?.a || 0;
  for (const x of p) {
    const d = x.b - x.a;
    if (lavora(x.s)) { lavoro += d; fila += d; maxFila = Math.max(maxFila, fila); notte += notturne(x.a, x.b); }
    else if (x.s === "pausa" && d >= ORARIO.pezzo) { pause += d; fila = 0; inizioFila = x.b; }
  }
  const serve = lavoro > 9 * ORA ? ORARIO.pausa9 : lavoro > ORARIO.fila ? ORARIO.pausa6 : 0, problemi = [];
  if (maxFila > ORARIO.fila) problemi.push("fila");
  if (serve && pause < serve) problemi.push("pause");
  if (notte > 0 && lavoro > ORARIO.notte) problemi.push("notte");
  return { lavoro, fila, maxFila, pause, notte, serve, inizioFila, mancaPausa: Math.max(0, serve - pause), prossimaPausa: Math.max(0, ORARIO.fila - fila), limite: notte > 0 ? ORARIO.notte : 0, problemi };
}

/** lavoro (guida + altro lavoro) tra due istanti, sommando i turni */
export function lavoroTra(turni, da, a, ora = Date.now()) {
  let t = 0;
  for (const x of turni) for (const y of pezzi(x.eventi, x.fine, ora)) if (lavora(y.s)) t += Math.max(0, Math.min(a, y.b) - Math.max(da, y.a));
  return t;
}
/** ore notturne tra due istanti */
export function notturneTra(turni, da, a, ora = Date.now()) {
  let t = 0;
  for (const x of turni) for (const y of pezzi(x.eventi, x.fine, ora)) if (lavora(y.s)) { const aa = Math.max(da, y.a), bb = Math.min(a, y.b); if (bb > aa) t += notturne(aa, bb); }
  return t;
}
/** lavoro delle ultime n settimane, dalla più recente; la media conta solo dalla prima settimana con un turno */
export function settimaneLavoro(turni, n = ORARIO.settimaneMedia, ora = Date.now()) {
  const l = []; let fine = ora, inizio = inizioSettimana(ora); const primo = Math.min(...turni.map((x) => x.inizio), ora);
  for (let i = 0; i < n && fine > primo; i++) { l.push({ da: inizio, lavoro: lavoroTra(turni, inizio, fine, ora) }); fine = inizio; inizio = inizioSettimana(inizio - 1); }
  return { settimane: l, media: l.length ? l.reduce((s, x) => s + x.lavoro, 0) / l.length : 0, massimo: Math.max(0, ...l.map((x) => x.lavoro)) };
}
