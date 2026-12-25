/* DesiLog · i conti dei preventivi (gli stessi sul telefono, sul server e nelle prove). Importi in euro con i decimali,
   arrotondati solo alla fine. I prezzi alla pompa e i pedaggi comprendono l'IVA, che la ditta recupera: nei costi si usa
   il prezzo senza IVA. I tempi di guida seguono il Regolamento (CE) 561/2006 (pausa di 45 minuti ogni 4 ore e 30 di guida,
   al massimo 9 ore di guida al giorno). Sono stime per fare un prezzo: i km e i pedaggi veri li dicono il viaggio e la fattura. */

/** tariffe di partenza: chi gestisce le cambia in «Tariffe e ditta» */
export const TARIFFE = {
  costoOra: 26, fissoGiorno: 120, usuraKm: 0.12, margine: 20, iva: "22", validita: 15, perKm: 1.6, perPallet: 45, minimo: 150,
  frigoOra: 3.5, caricoMin: 30, trasferta: 60, rimborsoAccise: 0, clausolaSoglia: 5, orarioSettimanale: 39, minimoAutisti: 0,
  pedaggi: { A: 0.08, B: 0.082, 3: 0.106, 4: 0.162, 5: 0.191 },
  extra: { carico: 40, attesa: 35, sponda: 30, facchinaggio: 30, traghetto: 0, ztl: 25, festivo: 30, notturno: 20, urgente: 25, altro: 0 },
  ditta: { nome: "", indirizzo: "", piva: "", telefono: "", email: "", iban: "" },
  condizioni: "Prezzi IVA esclusa salvo diversa indicazione. Compresi carico e scarico fino a 30 minuti per tappa: oltre si applica la sosta. Pagamento con bonifico a 30 giorni data fattura. Non è compreso quanto non scritto nel preventivo.",
  listini: [],
};
/** km per litro di solito, ore vere rispetto a un'auto (i mezzi pesanti vanno più piano), classe di pedaggio */
export const CONSUMI = { auto: 15, furgone: 10, frigo: 8, camion: 5, motrice: 4, rimorchio: 3.2, semirimorchio: 3, altro: 6 };
export const LENTEZZA = { auto: 1, furgone: 1.1, frigo: 1.15, camion: 1.25, motrice: 1.3, rimorchio: 1.35, semirimorchio: 1.35, altro: 1.2 };
export const CLASSE = { auto: "A", furgone: "B", frigo: "B", camion: "3", motrice: "3", rimorchio: "4", semirimorchio: "5", altro: "B" };
export const PESANTI = ["camion", "motrice", "rimorchio", "semirimorchio"];

const n = (x, d = 0) => (Number.isFinite(+x) && x !== "" && x !== null ? +x : d);
export const r2 = (x) => Math.round((x + Number.EPSILON) * 100) / 100;

/** le tariffe della ditta sopra quelle di partenza */
export function tariffeDi(t) {
  const pieni = (o) => Object.fromEntries(Object.entries(o && typeof o === "object" ? o : {}).filter(([, v]) => v !== null && v !== undefined && v !== "")), x = pieni(t);
  return { ...TARIFFE, ...x, pedaggi: { ...TARIFFE.pedaggi, ...pieni(x.pedaggi) }, extra: { ...TARIFFE.extra, ...pieni(x.extra) }, ditta: { ...TARIFFE.ditta, ...pieni(x.ditta) }, condizioni: x.condizioni || TARIFFE.condizioni, listini: Array.isArray(x.listini) ? x.listini : [] };
}

/** partita IVA italiana: 11 cifre con la cifra di controllo giusta */
export function pivaOk(v) {
  const s = String(v || "").replace(/\D/g, ""); if (!/^\d{11}$/.test(s) || /^0+$/.test(s)) return false;
  let t = 0; for (let i = 0; i < 11; i++) { let c = +s[i]; if (i % 2) { c *= 2; if (c > 9) c -= 9; } t += c; }
  return t % 10 === 0;
}

/** domenica di Pasqua (calendario gregoriano) */
export function pasqua(y) {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  const mese = Math.floor((h + l - 7 * m + 114) / 31), giorno = ((h + l - 7 * m + 114) % 31) + 1;
  return `${y}-${String(mese).padStart(2, "0")}-${String(giorno).padStart(2, "0")}`;
}
/** feste nazionali italiane dell'anno (il 4 ottobre è festa dal 2026, legge 151/2025) */
export function festivi(y) {
  const p = pasqua(y), l = new Date(p + "T12:00:00Z"); l.setUTCDate(l.getUTCDate() + 1);
  const f = { [`${y}-01-01`]: "Capodanno", [`${y}-01-06`]: "Epifania", [p]: "Pasqua", [l.toISOString().slice(0, 10)]: "Lunedì dell’Angelo", [`${y}-04-25`]: "Festa della Liberazione", [`${y}-05-01`]: "Festa del Lavoro", [`${y}-06-02`]: "Festa della Repubblica", [`${y}-08-15`]: "Ferragosto", [`${y}-11-01`]: "Ognissanti", [`${y}-12-08`]: "Immacolata", [`${y}-12-25`]: "Natale", [`${y}-12-26`]: "Santo Stefano" };
  if (y >= 2026) f[`${y}-10-04`] = "San Francesco d’Assisi";
  return f;
}
/** che giorno è: festa, domenica */
export function giornoSpeciale(g) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(g || "")) return { festa: "", domenica: false, festivo: false };
  const festa = festivi(+g.slice(0, 4))[g] || "", domenica = new Date(g + "T12:00:00Z").getUTCDay() === 0;
  return { festa, domenica, festivo: !!festa || domenica };
}

/** km per litro veri di un mezzo, dai rifornimenti fatti col pieno (servono almeno due pieni e 300 km) */
export function consumoReale(rif) {
  const l = (rif || []).filter((r) => r && r.km && r.litri && !["adblue", "elettrico", "altro"].includes(r.tipo)).sort((a, b) => a.km - b.km), pieni = l.filter((r) => r.pieno);
  if (pieni.length < 2) return null;
  const a = pieni[0], b = pieni[pieni.length - 1], km = b.km - a.km; if (km < 300) return null;
  const litri = l.filter((r) => r.km > a.km && r.km <= b.km).reduce((s, r) => s + r.litri, 0);
  const x = litri > 0 ? km / litri : 0; return x >= 1 && x <= 40 ? Math.round(x * 100) / 100 : null;
}

/** numero del prossimo preventivo dell'anno: PRV-2026-0001 */
export function prossimoNumero(numeri, anno) {
  let max = 0; const re = new RegExp(`^PRV-${anno}-(\\d+)$`);
  for (const x of numeri || []) { const m = re.exec(String(x || "")); if (m) max = Math.max(max, +m[1]); }
  return `PRV-${anno}-${String(max + 1).padStart(4, "0")}`;
}
/** fino a quando vale (data + giorni di validità) */
export function scadenzaPrev(d) {
  if (!d?.data) return ""; const x = new Date(d.data + "T12:00:00Z"); x.setUTCDate(x.getUTCDate() + n(d.validita, 15)); return x.toISOString().slice(0, 10);
}
/** lo stato vero: un preventivo inviato e non accettato entro la validità è scaduto */
export const statoPrev = (d, oggi) => (d?.stato === "inviato" && scadenzaPrev(d) < oggi ? "scaduto" : d?.stato || "bozza");

/** il conto del preventivo: costi della ditta, prezzo, IVA, margine e avvisi */
export function calcola(p, tariffe, mezzo) {
  const t = tariffeDi(tariffe), P = p?.percorso || {}, merce = p?.merce || {};
  const tipo = mezzo?.tipo || p?.tipoMezzo || "camion", classe = String(p?.classe || CLASSE[tipo] || "B");
  const R = p?.ritorno && p.ritorno !== "no" && P.rit ? P.rit : { km: 0, minuti: 0, kmPedaggio: 0 };
  const quota = p?.ritorno === "vuoto" ? Math.min(100, Math.max(0, n(p.percRitorno, 100))) / 100 : 0;
  const kmAndata = n(P.km), kmRitorno = n(R.km), km = kmAndata + kmRitorno * quota;
  const consumo = n(p?.consumo) > 0 ? n(p.consumo) : CONSUMI[tipo] || 5, prezzoL = n(p?.gasolio) > 0 ? n(p.gasolio) : 1.75;
  const pesante = PESANTI.includes(tipo) || ["3", "4", "5"].includes(classe);
  const gasolioNetto = Math.max(0, prezzoL / 1.22 - (pesante && n(t.rimborsoAccise) > 0 ? n(t.rimborsoAccise) / 1000 : 0));
  const litri = km / consumo, cGasolio = litri * gasolioNetto;
  const kmPedaggio = n(P.kmPedaggio) + n(R.kmPedaggio) * quota, cPedaggi = (kmPedaggio * n(t.pedaggi[classe], 0.1)) / 1.22;
  const oreGuida = ((n(P.minuti) + n(R.minuti) * quota) / 60) * (LENTEZZA[tipo] || 1.2);
  const pause = oreGuida > 4.5 ? Math.floor(oreGuida / 4.5) * 0.75 : 0;
  const tappe = Math.max(2, (p?.tappe || []).length || 2), oreCarico = (tappe * n(t.caricoMin, 30)) / 60;
  const ex = (p?.extra || []).filter((x) => x && x.tipo), quanti = (k) => ex.filter((x) => x.tipo === k).reduce((s, x) => s + n(x.qta, 1), 0);
  const oreAttesa = quanti("attesa"), oreLavoro = oreGuida + pause + oreCarico + oreAttesa;
  const giorni = Math.max(1, Math.ceil(oreGuida / 9 - 1e-9)), notti = giorni - 1;
  const cAutista = oreLavoro * n(t.costoOra), cMezzo = n(t.fissoGiorno) * (oreLavoro <= 4 ? 0.5 : Math.max(giorni, Math.ceil(oreLavoro / 12))), cUsura = km * n(t.usuraKm);
  const cFrigo = merce.frigo ? oreLavoro * n(t.frigoOra) : 0, cTrasferta = notti * n(t.trasferta);
  // extra: quelli in euro (traghetto, altro) passano al cliente come sono e sono anche un costo; gli altri sono a prezzo di tariffa
  let fissi = 0, perc = 0, cExtra = 0; const righeExtra = [];
  for (const x of ex) {
    const unita = { festivo: "%", notturno: "%", urgente: "%", traghetto: "€", altro: "€" }[x.tipo] || "q", prezzo = x.importo !== undefined && x.importo !== null && x.importo !== "" ? n(x.importo) : n(t.extra[x.tipo]);
    if (unita === "%") { perc += prezzo; righeExtra.push({ tipo: x.tipo, testo: x.descrizione || "", perc: prezzo }); }
    else if (unita === "€") { fissi += prezzo; cExtra += prezzo; righeExtra.push({ tipo: x.tipo, testo: x.descrizione || "", importo: prezzo }); }
    else { const q = n(x.qta, 1); fissi += q * prezzo; righeExtra.push({ tipo: x.tipo, testo: x.descrizione || "", qta: q, prezzo, importo: q * prezzo }); }
  }
  const costo = cGasolio + cPedaggi + cAutista + cMezzo + cUsura + cFrigo + cTrasferta + cExtra;
  const listino = p?.modo === "listino" ? t.listini.find((l) => l && l.cliente && l.cliente === p.cliente) || null : null;
  const margine = p?.margine !== undefined && p.margine !== null && p.margine !== "" ? n(p.margine) : n(t.margine);
  // l'attesa si fa pagare con il suo extra: qui non entra, se no si conterebbe due volte
  const daCosti = (costo - cExtra - oreAttesa * (n(t.costoOra) + (merce.frigo ? n(t.frigoOra) : 0))) * (1 + margine / 100);
  let base, comeBase;
  switch (p?.modo) {
    case "km": base = km * (n(p.perKm) || n(t.perKm)); comeBase = `${fmt(km, 0)} km × ${fmt(n(p.perKm) || n(t.perKm))} €`; break;
    case "pallet": base = n(merce.pallet) * (n(p.perPallet) || n(t.perPallet)); comeBase = `${n(merce.pallet)} pallet × ${fmt(n(p.perPallet) || n(t.perPallet))} €`; break;
    case "forfait": base = n(p.forfait); comeBase = "A corpo"; break;
    case "listino":
      if (listino && n(listino.perKm)) { base = km * n(listino.perKm); comeBase = `Listino: ${fmt(km, 0)} km × ${fmt(n(listino.perKm))} €`; }
      else if (listino && n(listino.perPallet)) { base = n(merce.pallet) * n(listino.perPallet); comeBase = `Listino: ${n(merce.pallet)} pallet × ${fmt(n(listino.perPallet))} €`; }
      else { base = daCosti; comeBase = `Costi + ${fmt(margine, 0)}% (nessun listino per questo cliente)`; }
      break;
    default: base = daCosti; comeBase = `Costi + margine ${fmt(margine, 0)}%`;
  }
  const sconto = listino && n(listino.sconto) ? n(listino.sconto) : n(p?.sconto);
  let prezzo = (base * (1 + perc / 100) + fissi) * (1 - Math.min(100, sconto) / 100);
  const minimo = n(p?.minimo) || n(t.minimo), alMinimo = prezzo > 0 && prezzo < minimo; if (alMinimo) prezzo = minimo;
  const imponibile = r2(Math.max(0, prezzo)), aliquota = String(p?.iva || t.iva) === "22" ? 22 : 0, iva = r2((imponibile * aliquota) / 100), totale = r2(imponibile + iva);
  const guadagno = imponibile - costo, marginePerc = imponibile ? (guadagno / imponibile) * 100 : 0, euroKm = km ? imponibile / km : 0;
  const voci = [
    ["Gasolio", cGasolio, `${fmt(litri, 0)} L × ${fmt(gasolioNetto, 3)} €/L senza IVA (${fmt(consumo, 1)} km/L)`],
    ["Pedaggi (stima)", cPedaggi, kmPedaggio ? `${fmt(kmPedaggio, 0)} km a pagamento in classe ${classe}` : "Nessun tratto a pagamento"],
    ["Autista", cAutista, `${fmt(oreLavoro, 1)} h × ${fmt(n(t.costoOra))} €/h (guida ${fmt(oreGuida, 1)} h, pause ${fmt(pause, 2)} h, carico e scarico ${fmt(oreCarico, 1)} h${oreAttesa ? `, attesa ${fmt(oreAttesa, 1)} h` : ""})`],
    ["Mezzo", cMezzo, `${fmt(cMezzo / Math.max(1, n(t.fissoGiorno)), 1)} giorni × ${fmt(n(t.fissoGiorno))} €`],
    ["Usura e manutenzione", cUsura, `${fmt(km, 0)} km × ${fmt(n(t.usuraKm), 3)} €`],
  ];
  if (cFrigo) voci.push(["Gruppo frigo", cFrigo, `${fmt(oreLavoro, 1)} h × ${fmt(n(t.frigoOra))} €`]);
  if (cTrasferta) voci.push(["Trasferta", cTrasferta, `${notti} ${notti === 1 ? "notte" : "notti"} × ${fmt(n(t.trasferta))} €`]);
  if (cExtra) voci.push(["Spese anticipate (traghetto, altro)", cExtra, ""]);
  const avvisi = [];
  if (!kmAndata) avvisi.push(["info", "Calcola il percorso per avere km, tempi e pedaggi."]);
  if (P.fonte === "stima" && kmAndata) avvisi.push(["attenzione", "Km stimati in linea d’aria (+25%): ricalcola quando c’è rete."]);
  if (oreGuida > 9) avvisi.push(["attenzione", `Servono ${giorni} giorni di guida per un autista (al massimo 9 ore al giorno): ${notti} ${notti === 1 ? "notte" : "notti"} di trasferta nei costi, oppure due autisti.`]);
  else if (pause) avvisi.push(["info", `Nei tempi ci sono le pause obbligatorie: ${fmt(pause * 60, 0)} minuti.`]);
  if (mezzo?.portata && n(merce.kg) > mezzo.portata) avvisi.push(["male", `Il carico (${fmt(n(merce.kg), 0)} kg) supera la portata del mezzo (${fmt(mezzo.portata, 0)} kg).`]);
  if (n(P.kmTraghetto) && !ex.some((x) => x.tipo === "traghetto")) avvisi.push(["attenzione", "Il percorso usa un traghetto: aggiungi il biglietto negli extra."]);
  const g = giornoSpeciale(p?.viaggio);
  if (g.festivo) avvisi.push([pesante ? "attenzione" : "info", `${g.festa || "Domenica"}: ${pesante ? "i mezzi oltre 7,5 t di solito non possono circolare in certe ore (calendario dei divieti del Ministero dei Trasporti). " : ""}Valuta il supplemento festivo.`]);
  if (imponibile && guadagno < 0) avvisi.push(["male", `Sei sotto costo di ${fmt(-guadagno)} €.`]);
  else if (imponibile && marginePerc < 8) avvisi.push(["attenzione", `Margine basso: ${fmt(marginePerc, 1)}%.`]);
  if (alMinimo) avvisi.push(["info", `Applicato il prezzo minimo di ${fmt(minimo)} €.`]);
  if (p?.modo === "listino" && !listino) avvisi.push(["info", "Questo cliente non ha un listino: uso costi + margine."]);
  return { tipo, classe, pesante, km, kmAndata, kmRitorno, quota, consumo, prezzoL, gasolioNetto, litri, cGasolio, kmPedaggio, cPedaggi, oreGuida, pause, oreCarico, oreAttesa, oreLavoro, giorni, notti, cAutista, cMezzo, cUsura, cFrigo, cTrasferta, cExtra, costo, base, comeBase, fissi, perc, sconto, minimo, alMinimo, imponibile, aliquota, iva, totale, guadagno, marginePerc, euroKm, quotaCarburante: imponibile ? (cGasolio / imponibile) * 100 : 0, voci, righeExtra, avvisi, listino };
}

/** testo della clausola carburante, con il prezzo del giorno */
export function clausola(p, r, soglia = 5) {
  return `Il prezzo è calcolato con il gasolio a ${fmt(n(p.gasolio) || 1.75, 3)} €/L${p.gasolioFonte ? ` (${p.gasolioFonte})` : ""}. Se al giorno del viaggio il prezzo medio nazionale del gasolio (MIMIT) è cambiato di oltre il ${fmt(soglia, 0)}%, il corrispettivo si adegua della stessa percentuale sulla quota carburante, che è il ${fmt(r.quotaCarburante, 0)}% del prezzo.`;
}

/** 1234,5 → «1.234,50» */
export function fmt(x, dec = 2) { return (Number.isFinite(+x) ? +x : 0).toLocaleString("it-IT", { minimumFractionDigits: dec, maximumFractionDigits: dec }); }
