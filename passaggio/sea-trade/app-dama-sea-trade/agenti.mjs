/* Gli agenti di Dama: ognuno ha un volto, un ufficio e i suoi compiti, e il responsabile li gestisce tutti da un palazzo solo.
   Lo stesso file sta in Dama Zampa, Dama Sea Trade, DamaLog e Dama Group (Bun o Node 24): cambia solo agenti-squadra.mjs.
   Regola: un agente fa solo quello che il responsabile gli permette. Ogni compito è «fa da solo», «chiede prima» o «spento»;
   i messaggi WhatsApp li prepara e basta, li manda sempre una persona con un tocco. */
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';

const MIN = 60e3, GIORNO = 864e5, GEM = 'https://generativelanguage.googleapis.com/v1beta';
export const MODI = { solo: 'Fa da solo', chiede: 'Chiede prima', spento: 'Spento' };
export const CARATTERI = {
  gentile: { nome: 'Gentile', stile: 'gentile, calmo e premuroso', ciao: ['Ciao! Come posso aiutarti?', 'Eccomi, dimmi pure.'], ok: ['Certo, fatto.', 'Ci ho pensato io.'], nulla: ['È tutto a posto, puoi stare tranquillo.', 'Per ora non serve niente.'], libero: ['Tutto in ordine', 'Ci penso io'] },
  diretto: { nome: 'Diretto', stile: 'diretto, essenziale, frasi corte', ciao: ['Dimmi.', 'Ci sono.'], ok: ['Fatto.', 'Ok, a posto.'], nulla: ['Niente da fare.', 'Tutto a posto.'], libero: ['Nessun problema', 'Tutto fatto'] },
  simpatico: { nome: 'Simpatico', stile: 'allegro e spiritoso, mai sopra le righe', ciao: ['Capo! Che si combina oggi?', 'Eccomi, col caffè in mano.'], ok: ['Fatto, e senza sudare!', 'Detto, fatto!'], nulla: ['Tutto liscio: mi godo il caffè.', 'Calma piatta, capo.'], libero: ['Caffè e si riparte', 'Tutto liscio, capo'] },
  preciso: { nome: 'Preciso', stile: 'preciso e ordinato, con numeri e date esatte', ciao: ['Buongiorno. Ho i dati sotto mano.', 'Sono pronto: che cosa controlliamo?'], ok: ['Registrato.', 'Fatto e verificato.'], nulla: ['Ho controllato: nessuna voce aperta.', 'Controllo finito, nessuna anomalia.'], libero: ['Controlli in regola', 'Dati aggiornati'] }
};
export const VOLTI = Object.fromEntries('giada:f marco:m sara:f nico:m salvo:m elena:f tito:m noemi:f bruno:m greta:f dario:m ines:f vittoria:f leo:m rita:f ivan:m'.split(' ').map((x) => x.split(':')));
export const UFFICI = { reception: 'Accoglienza', salone: 'Salone', cuccia: 'La cuccia', campo: 'Campo prove', porto: 'Il porto', asta: 'Sala aste', mare: 'Vista mare', rete: 'Le reti', sala: 'Sala controllo', celle: 'Celle frigo', officina: 'Officina', deposito: 'Deposito', attico: 'Attico', studio: 'Studio creativo', archivio: 'Archivio', server: 'Sala server' };
const SETT = ['lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato', 'domenica'], MESI = 'gennaio febbraio marzo aprile maggio giugno luglio agosto settembre ottobre novembre dicembre'.split(' ');

/* ---------- ora di Roma ---------- */
const FR = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Rome', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
export function orologio(ms) { const p = Object.fromEntries(FR.formatToParts(ms).map((x) => [x.type, x.value])), giorno = `${p.year}-${p.month}-${p.day}`; return { giorno, ora: `${p.hour}:${p.minute}`, sett: settimana(giorno) }; }
export const settimana = (g) => (new Date(g + 'T12:00:00Z').getUTCDay() + 6) % 7; // 0 = lunedì
export const piu = (g, n) => new Date(Date.parse(g + 'T12:00:00Z') + n * GIORNO).toISOString().slice(0, 10);
export const dataBella = (g) => `${SETT[settimana(g)]} ${+g.slice(8)} ${MESI[+g.slice(5, 7) - 1]}`;
/** nei fumetti piccoli «di venerdì 25 dicembre» diventa «del 25/12» */
export const dataCorta = (t) => String(t).replace(new RegExp(`(\\b(?:di|per) )?(?:${SETT.join('|')}) (\\d{1,2}) (${MESI.join('|')})`, 'gi'), (_, pre, g, m) => { const d = `${g}/${MESI.indexOf(m.toLowerCase()) + 1}`, v = /^(8|11)$/.test(g); return !pre ? d : /^di/i.test(pre) ? `${v ? 'dell’' : 'del '}${d}` : `per ${v ? 'l’' : 'il '}${d}`; });
export const plur = (n, uno, tanti) => (n === 1 ? `1 ${uno}` : `${n} ${tanti}`);
const okOra = (x) => /^([01]\d|2[0-3]):[0-5]\d$/.test(x), okGiorno = (x) => /^\d{4}-\d\d-\d\d$/.test(x) && !isNaN(Date.parse(x + 'T12:00:00Z'));
const riga = (x, n = 80) => String(x ?? '').replace(/[\u0000-\u001f\u007f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n), testo = (x, n = 2000) => String(x ?? '').replace(/\r\n?/g, '\n').replace(/[\u0000-\u0009\u000b-\u001f\u007f]+/g, ' ').trim().slice(0, n);
const no = (t, stato = 400) => { throw Object.assign(new Error(t), { stato }); }, leggiJ = (s, d) => { try { return JSON.parse(s) ?? d; } catch { return d; } }, caso = (l, n) => l[Math.abs(n) % l.length];
export const telefono = (t) => { let n = String(t ?? '').replace(/[^\d+]/g, '').replace(/^00/, '+'); if (!n) return ''; if (n[0] === '+') n = n.slice(1); else if (/^3\d{8,9}$/.test(n) || /^0\d{5,10}$/.test(n)) n = '39' + n; return /^\d{8,15}$/.test(n) ? n : ''; };

/** «ricordami di chiamare Anna domani alle 15» → { testo, giorno, ora } oppure, se si ripete, { testo, giorni, ora } */
export function capisciQuando(frase, t) {
  let s = ' ' + riga(frase, 400) + ' ', giorno = '', giorni = null, ora = ''; const togli = (r, f) => { const m = s.match(r); if (!m) return false; f(m); s = s.replace(m[0], ' '); return true; };
  togli(/\s(?:alle|per le|ore)\s+(\d{1,2})(?:[:.](\d\d))?(?:\s*e\s*(mezza))?(?=[\s,.;!?])/i, (m) => { const h = +m[1]; if (h < 24) ora = `${String(h).padStart(2, '0')}:${m[3] ? '30' : m[2] || '00'}`; });
  const G = SETT.map((x) => x.replace('ì', '[ìi]')).join('|'), quale = (x) => SETT.findIndex((y) => y.slice(0, 3) === x.toLowerCase().slice(0, 3));
  togli(/\s(?:ogni giorno|tutti i giorni|ogni mattina|ogni sera)(?=[\s,.;!?])/i, (m) => { giorni = [0, 1, 2, 3, 4, 5, 6]; if (!ora) ora = /sera/i.test(m[0]) ? '19:00' : '08:00'; }) || togli(new RegExp(`\\s(?:ogni|tutti i|tutte le)\\s+(${G})(?=[\\s,.;!?])`, 'i'), (m) => { giorni = [quale(m[1])]; });
  if (!giorni) togli(/\sdopodomani(?=[\s,.;!?])/i, () => { giorno = piu(t.giorno, 2); }) || togli(/\sdomani(?:\s+(mattina|sera|pomeriggio))?(?=[\s,.;!?])/i, (m) => { giorno = piu(t.giorno, 1); if (!ora && m[1]) ora = { mattina: '09:00', pomeriggio: '15:00', sera: '19:00' }[m[1].toLowerCase()]; }) || togli(/\s(?:oggi|stasera|stamattina)(?=[\s,.;!?])/i, (m) => { giorno = t.giorno; if (!ora && /sera/i.test(m[0])) ora = '19:00'; })
    || togli(/\stra\s+(\d{1,3})\s+(giorni|settimane)(?=[\s,.;!?])/i, (m) => { giorno = piu(t.giorno, +m[1] * (/sett/i.test(m[2]) ? 7 : 1)); }) || togli(new RegExp(`\\s(?:il\\s+)?(\\d{1,2})\\s+(${MESI.join('|')})(?=[\\s,.;!?])`, 'i'), (m) => { const mm = MESI.indexOf(m[2].toLowerCase()) + 1, x = `${t.giorno.slice(0, 4)}-${String(mm).padStart(2, '0')}-${String(+m[1]).padStart(2, '0')}`; if (okGiorno(x)) giorno = x < t.giorno ? `${+x.slice(0, 4) + 1}${x.slice(4)}` : x; })
    || togli(new RegExp(`\\s(?:di\\s+|il\\s+)?(${G})(?:\\s+prossimo)?(?=[\\s,.;!?])`, 'i'), (m) => { const d = (quale(m[1]) - t.sett + 7) % 7 || 7; giorno = piu(t.giorno, d); });
  if (!giorni && !giorno && ora) giorno = ora > t.ora ? t.giorno : piu(t.giorno, 1);
  const x = riga(s.replace(/^\s*(?:e\s+|ok\s+|puoi\s+|per favore\s+)?(?:ricordami|ricordamelo|ricorda|fammi ricordare|promemoria)\s*(?:di|che|:)?\s*/i, '').replace(/\s+([,.;!?])/g, '$1').replace(/[\s,.;]+$/, ''), 200);
  return { testo: x && x[0].toUpperCase() + x.slice(1), giorno, giorni, ora: ora || '09:00' };
}

export function agenti(c) {
  const { db } = c, S = c.squadra, COMP = S.compiti, adesso = c.adesso || Date.now;
  for (const q of ['CREATE TABLE IF NOT EXISTS ag_conf(id TEXT PRIMARY KEY, dati TEXT NOT NULL, agg INTEGER NOT NULL)',
    "CREATE TABLE IF NOT EXISTS ag_cose(id INTEGER PRIMARY KEY AUTOINCREMENT, agente TEXT NOT NULL, compito TEXT NOT NULL, chiave TEXT NOT NULL, stato TEXT NOT NULL, titolo TEXT NOT NULL, testo TEXT NOT NULL DEFAULT '', azione TEXT NOT NULL DEFAULT '{}', esito TEXT NOT NULL DEFAULT '', toccata INTEGER NOT NULL DEFAULT 0, creata INTEGER NOT NULL, chiusa INTEGER NOT NULL DEFAULT 0, chi TEXT NOT NULL DEFAULT '', UNIQUE(compito, chiave))",
    'CREATE INDEX IF NOT EXISTS ag_cose_i ON ag_cose(agente, stato, chiusa)', "CREATE TABLE IF NOT EXISTS ag_giri(compito TEXT PRIMARY KEY, quando INTEGER NOT NULL, giorno TEXT NOT NULL, errore TEXT NOT NULL DEFAULT '')",
    'CREATE TABLE IF NOT EXISTS ag_parole(id INTEGER PRIMARY KEY AUTOINCREMENT, agente TEXT NOT NULL, io INTEGER NOT NULL, testo TEXT NOT NULL, quando INTEGER NOT NULL)']) db.exec(q);
  const fai = (q, ...v) => db.prepare(q).run(...v), uno = (q, ...v) => db.prepare(q).get(...v) ?? null, tutti = (q, ...v) => db.prepare(q).all(...v);
  const conf = (id) => leggiJ(uno('SELECT dati FROM ag_conf WHERE id=?', id)?.dati, null), tieni = (id, d) => fai('INSERT INTO ag_conf(id,dati,agg) VALUES(?,?,?) ON CONFLICT(id) DO UPDATE SET dati=excluded.dati, agg=excluded.agg', id, JSON.stringify(d), adesso());
  const cambia = () => { try { c.cambia?.(); } catch {} };

  const chiave = () => conf('g:chiave')?.k || c.chiave?.() || ''; // quella scritta dal responsabile nell'app, o quella del server
  const cervello = () => !!chiave() && conf('g:ai')?.si === true; // la chiave non basta: serve il permesso del responsabile

  /* ---------- squadra e impostazioni ---------- */
  const BASE = { carattere: 'gentile', istruzioni: '', giorni: [0, 1, 2, 3, 4, 5, 6], dalle: '07:00', alle: '21:00', pausa: false, avvisi: true, via: false, compiti: [], miei: [] };
  function squadra() {
    const m = new Map(tutti("SELECT id, dati FROM ag_conf WHERE id LIKE 'a:%'").map((r) => [r.id.slice(2), leggiJ(r.dati, {})]));
    const l = S.agenti.map((a) => ({ ...BASE, ...a, ...m.get(a.id), id: a.id, fisso: true })); for (const [id, d] of m) if (!S.agenti.some((a) => a.id === id)) l.push({ ...BASE, ...d, id, fisso: false });
    for (const a of l) { a.g = VOLTI[a.volto] || 'f'; a.compiti = a.compiti.filter((k) => COMP[k]); } return l;
  }
  const agente = (id) => squadra().find((a) => a.id === id) || no('Questo agente non c’è', 404);
  function compito(id) { const k = COMP[id], s = conf('c:' + id) || {}, opz = {}; for (const o of k.opzioni || []) opz[o.id] = s.opz?.[o.id] ?? o.base; return { modo: k.modi.includes(s.modo) ? s.modo : k.modo, ora: k.ogni ? '' : okOra(s.ora) ? s.ora : k.ora, opz }; }
  function pulisciOpz(k, x) {
    const out = {}; for (const o of k.opzioni || []) { let v = x?.[o.id] ?? o.base; if (o.tipo === 'numero') { v = Math.round(Number(v)); v = Number.isFinite(v) ? Math.min(o.max ?? 999, Math.max(o.min ?? 0, v)) : o.base; } else if (o.tipo === 'scelta') v = o.scelte.some((y) => y[0] === v) ? v : o.base; else if (o.tipo === 'si') v = v === true; else v = testo(v, 700) || o.base; out[o.id] = v; } return out;
  }
  const inOrario = (a, t) => a.giorni.includes(t.sett) && (a.dalle <= a.alle ? t.ora >= a.dalle && t.ora < a.alle : t.ora >= a.dalle || t.ora < a.alle);

  /* ---------- il lavoro ---------- */
  const COSA = 'SELECT * FROM ag_cose WHERE id=?', attesa = (id) => tutti("SELECT * FROM ag_cose WHERE agente=? AND stato='attesa' ORDER BY id DESC", id);
  function metti(a, comp, v) {
    const az = JSON.stringify(v.azione || {}), r = uno('SELECT * FROM ag_cose WHERE compito=? AND chiave=?', comp, String(v.chiave));
    if (r) { if (r.stato === 'attesa' && !r.toccata && (r.titolo !== v.titolo || r.testo !== (v.testo || '') || r.azione !== az)) fai('UPDATE ag_cose SET titolo=?, testo=?, azione=?, agente=? WHERE id=?', riga(v.titolo, 160), testo(v.testo), az, a.id, r.id); return null; }
    fai("INSERT INTO ag_cose(agente,compito,chiave,stato,titolo,testo,azione,creata) VALUES(?,?,?,'attesa',?,?,?,?)", a.id, comp, String(v.chiave).slice(0, 200), riga(v.titolo, 160), testo(v.testo), az, adesso()); return uno('SELECT * FROM ag_cose WHERE compito=? AND chiave=?', comp, String(v.chiave).slice(0, 200));
  }
  const ESITI = { whatsapp: 'Aperto su WhatsApp', testo: 'Testo pronto da usare', apri: 'Visto' };
  async function concludi(id, chi, daSolo) {
    const r = uno(COSA, id); if (!r) no('Questa cosa non c’è più', 404); if (r.stato !== 'attesa') no('Questa cosa è già a posto', 409); const az = leggiJ(r.azione, {}); let esito = ESITI[az.tipo] || 'Letto', indietro = null;
    fai("UPDATE ag_cose SET stato='corso' WHERE id=?", id);
    try { const x = az.tipo === 'fai' ? az : az.dopo; if (x) { const o = await azione(x.cosa, x.dati, { agente: agente(r.agente), chi, daSolo, testo: r.testo }); if (az.tipo === 'fai') esito = o?.testo || 'Fatto'; indietro = o?.annulla || null; } }
    catch (x) { fai("UPDATE ag_cose SET stato='attesa', esito=? WHERE id=?", riga(x.message, 200), id); throw x; }
    fai("UPDATE ag_cose SET stato='fatto', esito=?, chiusa=?, chi=?, azione=? WHERE id=?", riga(esito, 300), adesso(), daSolo ? '' : riga(chi, 60) || 'tu', JSON.stringify({ ...az, ...(indietro && { annulla: indietro }) }), id); return uno(COSA, id);
  }
  async function azione(cosa, dati, o) { const f = S.azioni?.[cosa]; if (!f) no('Non so ancora fare questa cosa'); return f(dati || {}, o); }
  async function svolgi(a, id, t, forza) {
    const k = COMP[id], s = compito(id), nuove = []; let voci; if (s.modo === 'spento') return nuove;
    try { voci = (await k.fai({ opz: s.opz, oggi: t.giorno, ora: t.ora, adesso: adesso(), agente: a, forza: !!forza,
        gia: (chiave) => uno('SELECT stato, titolo, testo FROM ag_cose WHERE compito=? AND chiave=?', id, String(chiave)), // c'è già? così una cosa scritta con l'AI non si riscrive a ogni giro
        pensa: async (richiesta) => { if (!cervello()) return ''; try { return await pensa(a, [{ io: 1, testo: richiesta }], t, true); } catch (x) { console.error(`agenti: ${id}, AI`, x.message); return ''; } } })) || []; } catch (x) { console.error(`agenti: ${id}`, x); fai("INSERT INTO ag_giri(compito,quando,giorno,errore) VALUES(?,?,?,?) ON CONFLICT(compito) DO UPDATE SET quando=excluded.quando, giorno=excluded.giorno, errore=excluded.errore", id, adesso(), t.giorno, riga(x.message, 200) || 'errore'); return nuove; }
    const viste = new Set(voci.slice(0, 80).map((v) => String(v.chiave).slice(0, 200)));
    // quello che non serve più sparisce da solo (appuntamento tolto, ordine arrivato…)
    if (k.vivo !== false) for (const r of tutti("SELECT id, chiave FROM ag_cose WHERE compito=? AND stato='attesa'", id)) if (!viste.has(r.chiave)) fai("UPDATE ag_cose SET stato='superata', esito='Non serve più', chiusa=? WHERE id=?", adesso(), r.id);
    for (const v of voci.slice(0, 80)) { const r = metti(a, id, v); if (r) nuove.push(r); }
    if (s.modo === 'solo') for (const r of attesa(a.id).filter((x) => x.compito === id && leggiJ(x.azione, {}).tipo === 'fai')) try { const f = await concludi(r.id, a.nome, true); const n = nuove.findIndex((x) => x.id === r.id); if (n >= 0) nuove[n] = f; } catch (x) { console.error(`agenti: ${id}`, x); }
    fai("INSERT INTO ag_giri(compito,quando,giorno,errore) VALUES(?,?,?,'') ON CONFLICT(compito) DO UPDATE SET quando=excluded.quando, giorno=excluded.giorno, errore=''", id, adesso(), t.giorno); return nuove;
  }
  async function propri(a, t) { // i compiti scritti dal responsabile: promemoria, una volta o ogni settimana
    const nuove = []; let cambiati = false; const resta = [];
    for (const m of a.miei) {
      const tocca = m.giorno ? t.giorno > m.giorno || (t.giorno === m.giorno && t.ora >= m.ora) : m.giorni?.includes(t.sett) && t.ora >= m.ora; if (!tocca) { resta.push(m); continue; } const chiave = `${m.id}:${m.giorno || t.giorno}`;
      if (!uno('SELECT 1 AS n FROM ag_cose WHERE compito=? AND chiave=?', 'mio', chiave)) { let corpo = ''; if (m.pensa && cervello()) try { corpo = await pensa(a, [{ io: 1, testo: m.testo }], t, true); } catch (x) { console.error('agenti: compito tuo', x); } const r = metti(a, 'mio', { chiave, titolo: m.testo, testo: corpo, azione: {} }); if (r) nuove.push(r); }
      if (m.giorno) cambiati = true; else resta.push(m);
    }
    if (cambiati) salvaConf(a, { miei: resta }); return nuove;
  }
  let occupato = null;
  /** ogni minuto; con «solo» (id di un agente) lavora subito lui, anche fuori orario */
  function giro(solo) { return (occupato = (occupato || Promise.resolve()).catch(() => {}).then(() => lavora(solo))); }
  async function lavora(solo) {
    const t = orologio(adesso()); let tot = 0;
    for (const a of squadra()) {
      if (a.via || (solo ? a.id !== solo : a.pausa)) continue; const nuove = [], dentro = inOrario(a, t);
      for (const id of a.compiti) { const k = COMP[id], g = uno('SELECT * FROM ag_giri WHERE compito=?', id), s = compito(id), tocca = solo || (k.ogni ? dentro && adesso() - (g?.quando || 0) >= k.ogni * MIN - 5e3 : a.giorni.includes(t.sett) && t.ora >= s.ora && g?.giorno !== t.giorno); if (tocca) nuove.push(...await svolgi(a, id, t, solo)); }
      const miei = await propri(a, t); for (const m of miei) try { await c.avvisa?.(`${a.nome}: ${m.titolo}`, m.testo.slice(0, 140) || 'Me l’avevi chiesto tu', `${c.dove || '#agenti'}/${a.id}`); } catch (x) { console.error('agenti: avviso', x); }
      tot += nuove.length + miei.length; const da = nuove.filter((x) => x.stato === 'attesa');
      if (da.length && a.avvisi && !solo) try { await c.avvisa?.(da.length === 1 ? `${a.nome}: ${da[0].titolo}` : `${a.nome} ha ${da.length} cose per te`, da.length === 1 ? da[0].testo.slice(0, 140) || a.ruolo : da.slice(0, 3).map((x) => x.titolo).join(' · '), `${c.dove || '#agenti'}/${a.id}`); } catch (x) { console.error('agenti: avviso', x); }
    }
    if (tot || solo) cambia(); return tot;
  }
  function pulizia() { fai("DELETE FROM ag_cose WHERE stato<>'attesa' AND chiusa<?", adesso() - 45 * GIORNO); fai('DELETE FROM ag_parole WHERE id NOT IN (SELECT id FROM ag_parole ORDER BY id DESC LIMIT 1500)'); fai("UPDATE ag_cose SET stato='attesa' WHERE stato='corso'"); }
  let batti = 0; pulizia(); const orol = c.fermo ? 0 : setInterval(() => { giro().catch((x) => console.error('agenti', x)); if (++batti % 5 === 1) vicini().catch((x) => console.error('agenti', x)); if (batti % 720 === 0) pulizia(); }, MIN); orol?.unref?.();

  /* ---------- che cosa si vede ---------- */
  function stato(a, t, n) { if (a.pausa) return 'pausa'; if (!inOrario(a, t)) return n ? 'aspetta' : 'riposa'; return n ? 'aspetta' : 'lavora'; }
  function fumetto(a, l, t) {
    if (a.pausa) return 'In pausa'; if (l.length) { const per = {}; for (const r of l) per[r.compito] = (per[r.compito] || 0) + 1; const [k, n] = Object.entries(per).sort((x, y) => y[1] - x[1])[0], b = COMP[k]?.breve; return b ? plur(n, b[0], b[1]) : n === 1 ? riga(dataCorta(l[0].titolo), 46) : plur(n, 'cosa per te', 'cose per te'); }
    return inOrario(a, t) ? caso(CARATTERI[a.carattere].libero, a.id.length + +t.giorno.slice(8)) : `Torno alle ${a.dalle}`;
  }
  const vedi = (r) => { const z = leggiJ(r.azione, {}); return { id: r.id, agente: r.agente, compito: r.compito, stato: r.stato, titolo: r.titolo, testo: r.testo, tipo: z.tipo || 'letto', ...(z.bottone && { bottone: z.bottone }), ...(z.scrivi && { scrivi: true }), ...(z.tel && { tel: z.tel }), ...(z.dove && { dove: z.dove }), ...(r.esito && { esito: r.esito }), creata: r.creata, chiusa: r.chiusa, chi: r.chi, ...(z.annulla && adesso() - r.chiusa < 2 * GIORNO && { annulla: true }) }; };
  function faccia(a, t) { const l = attesa(a.id), oggi = Date.parse(t.giorno + 'T00:00:00+01:00'); return { id: a.id, nome: a.nome, ruolo: a.ruolo, volto: a.volto, ufficio: a.ufficio, g: a.g, stato: stato(a, t, l.length), fumetto: fumetto(a, l, t), attesa: l.length, oggi: uno("SELECT COUNT(*) AS n FROM ag_cose WHERE agente=? AND stato='fatto' AND chiusa>=?", a.id, oggi).n }; }
  function palazzo() { const t = orologio(adesso()), l = squadra(); return { app: c.app, nome: c.nome, ...(c.colore && { colore: c.colore }), conAvvisi: !!c.avvisa, ultima: uno("SELECT MAX(id) AS n FROM ag_cose WHERE stato='attesa'")?.n || 0, ora: t, agenti: l.filter((a) => !a.via).map((a) => faccia(a, t)), liberi: l.filter((a) => a.via).map((a) => ({ id: a.id, nome: a.nome, ruolo: a.ruolo, volto: a.volto, ufficio: a.ufficio })), ai: { pronta: !!chiave(), si: cervello() } }; }
  function catalogo() { const chi = {}; for (const a of squadra()) if (!a.via) for (const k of a.compiti) chi[k] = a.id; return Object.entries(COMP).map(([id, k]) => ({ id, nome: k.nome, spiega: k.spiega, modi: k.modi, ogni: k.ogni || 0, opzioni: k.opzioni || [], di: chi[id] || '', ...compito(id), errore: uno('SELECT errore FROM ag_giri WHERE compito=?', id)?.errore || '' })); }
  function dentro(id) {
    const t = orologio(adesso()), a = agente(id);
    return { agente: { ...a, ...faccia(a, t) }, cose: attesa(id).map(vedi), fatte: tutti("SELECT * FROM ag_cose WHERE agente=? AND stato IN ('fatto','no') ORDER BY chiusa DESC LIMIT 40", id).map(vedi), parole: tutti('SELECT * FROM (SELECT id, io, testo, quando FROM ag_parole WHERE agente=? ORDER BY id DESC LIMIT 60) ORDER BY id', id).map((p) => ({ io: !!p.io, testo: p.testo, quando: p.quando })), compiti: catalogo(), modi: MODI, caratteri: Object.fromEntries(Object.entries(CARATTERI).map(([k, v]) => [k, v.nome])), volti: VOLTI, uffici: UFFICI, prova: esempi(a), conAvvisi: !!c.avvisa, ai: { pronta: !!chiave(), si: cervello() } };
  }
  const esempi = (a) => [...new Set([...(S.domande || []).filter((d) => !d.di || a.compiti.some((k) => d.di.includes(k))).map((d) => d.esempio), 'Che cosa hai fatto oggi?', 'Ricordami di chiamare il commercialista lunedì alle 10'].filter(Boolean))].slice(0, 5);

  /* ---------- salvare le impostazioni ---------- */
  function salvaConf(a, d) { const v = conf('a:' + a.id) || (a.fisso ? {} : Object.fromEntries(['nome', 'ruolo', 'volto', 'ufficio', ...Object.keys(BASE)].map((k) => [k, a[k]]))); tieni('a:' + a.id, { ...v, ...d }); }
  function leggiConf(b, a) {
    const d = {}; if (b.nome !== undefined) d.nome = riga(b.nome, 24) || no('Scrivi il nome dell’agente'); if (b.ruolo !== undefined) d.ruolo = riga(b.ruolo, 40) || a?.ruolo || 'Assistente'; if (b.volto in VOLTI) d.volto = b.volto; if (b.ufficio in UFFICI) d.ufficio = b.ufficio; if (b.carattere in CARATTERI) d.carattere = b.carattere;
    if (b.istruzioni !== undefined) d.istruzioni = testo(b.istruzioni, 1500); if (Array.isArray(b.giorni)) { d.giorni = [...new Set(b.giorni.map(Number))].filter((x) => x >= 0 && x < 7 && Number.isInteger(x)).sort(); if (!d.giorni.length) no('Scegli almeno un giorno di lavoro'); } if (okOra(b.dalle)) d.dalle = b.dalle; if (okOra(b.alle)) d.alle = b.alle; for (const k of ['pausa', 'avvisi']) if (typeof b[k] === 'boolean') d[k] = b[k];
    if (Array.isArray(b.compiti)) d.compiti = [...new Set(b.compiti)].filter((k) => COMP[k]); if (Array.isArray(b.miei)) d.miei = b.miei.slice(0, 30).map((m) => ({ id: riga(m.id, 20) || randomBytes(4).toString('hex'), testo: riga(m.testo, 300), ora: okOra(m.ora) ? m.ora : '09:00', ...(okGiorno(m.giorno) ? { giorno: m.giorno } : { giorni: (Array.isArray(m.giorni) ? m.giorni : []).map(Number).filter((x) => x >= 0 && x < 7) }), ...(m.pensa === true && { pensa: true }) })).filter((m) => m.testo && (m.giorno || m.giorni.length)); return d;
  }
  function prendi(id, lista) { for (const x of squadra()) if (x.id !== id && x.compiti.some((k) => lista.includes(k))) salvaConf(x, { compiti: x.compiti.filter((k) => !lista.includes(k)) }); for (const k of lista) fai("UPDATE ag_cose SET agente=? WHERE compito=? AND stato='attesa'", id, k); } // un compito ha un solo agente
  function salva(b) {
    const a = agente(b.id), d = leggiConf(b, a); if (b.via === false) d.via = false; salvaConf(a, d); if (d.compiti) prendi(a.id, d.compiti);
    if (b.imposta && typeof b.imposta === 'object') for (const [k, v] of Object.entries(b.imposta)) if (COMP[k] && v) { const s = compito(k); tieni('c:' + k, { modo: COMP[k].modi.includes(v.modo) ? v.modo : s.modo, ora: okOra(v.ora) ? v.ora : s.ora, opz: pulisciOpz(COMP[k], { ...s.opz, ...v.opz }) }); if (v.modo === 'spento') fai("UPDATE ag_cose SET stato='superata', esito='Compito spento', chiusa=? WHERE compito=? AND stato='attesa'", adesso(), k); }
    cambia(); return dentro(a.id);
  }
  function assumi(b) { if (squadra().filter((a) => !a.fisso).length >= 12) no('Il palazzo è pieno: togli prima un agente'); const id = 'x' + randomBytes(4).toString('hex'), d = { ...BASE, volto: 'giada', ufficio: 'archivio', ruolo: 'Assistente', ...leggiConf({ ...b, nome: b.nome ?? '' }) }; tieni('a:' + id, d); prendi(id, d.compiti); cambia(); return dentro(id); }
  function licenzia(id) { const a = agente(id); if (a.fisso) salvaConf(a, { via: true }); else { fai('DELETE FROM ag_conf WHERE id=?', 'a:' + id); fai('DELETE FROM ag_parole WHERE agente=?', id); } fai("UPDATE ag_cose SET stato='superata', esito='Agente non più in ufficio', chiusa=? WHERE agente=? AND stato='attesa'", adesso(), id); cambia(); return palazzo(); }

  /* ---------- parlare ---------- */
  const dico = (id, io, x) => fai('INSERT INTO ag_parole(agente,io,testo,quando) VALUES(?,?,?,?)', id, io ? 1 : 0, testo(x, 3000), adesso());
  const elenco = (l, n = 6) => l.slice(0, n).map((x) => '• ' + x.titolo + (x.esito && x.stato === 'fatto' ? `: ${x.esito.toLowerCase()}` : '')).join('\n') + (l.length > n ? `\n…e altre ${l.length - n}` : '');
  async function regole(a, x, t, chi) { // senza intelligenza artificiale: poche cose, ma sicure
    const T = CARATTERI[a.carattere], n = adesso() / 1000 | 0, s = x.toLowerCase(), ok = caso(T.ok, n);
    if (/ricord|promemoria per me/.test(s) && !/promemoria di/.test(s)) { const q = capisciQuando(x, t); if (!q.testo) return 'Che cosa ti devo ricordare? Scrivimi per esempio: «ricordami di chiamare Anna domani alle 15».'; if (!q.giorno && !q.giorni) return `Quando te lo ricordo? Scrivimi per esempio: «ricordami di ${q.testo[0].toLowerCase() + q.testo.slice(1)} domani alle 9».`; if (a.miei.length >= 30) return 'Ho già 30 promemoria tuoi: toglimene qualcuno dalle impostazioni.'; const m = { id: randomBytes(4).toString('hex'), testo: q.testo, ora: q.ora, ...(q.giorni ? { giorni: q.giorni } : { giorno: q.giorno }) }; salvaConf(a, { miei: [...a.miei, m] }); return `${ok} Te lo ricordo ${q.giorni ? (q.giorni.length === 7 ? 'ogni giorno' : 'ogni ' + SETT[q.giorni[0]]) : q.giorno === t.giorno ? 'oggi' : q.giorno === piu(t.giorno, 1) ? 'domani' : dataBella(q.giorno)} alle ${q.ora}: ${q.testo}.`; }
    if (/\b(pausa|ferie|riposat|vai a casa|stacca)/.test(s)) { salvaConf(a, { pausa: true }); return 'Va bene, mi fermo. Quando vuoi scrivimi «torna al lavoro».'; }
    if (/(torna al lavoro|riprendi|svegliat|ricomincia)/.test(s)) { salvaConf(a, { pausa: false }); return `${ok} Sono di nuovo al lavoro.`; }
    for (const d of S.domande || []) if ((!d.di || a.compiti.some((k) => d.di.includes(k))) && d.se.test(s)) { const r = await d.dice(s, t, a); if (r) return r; }
    if (/(approva|fai|manda|conferma).{0,12}tutt/.test(s)) { const l = attesa(a.id).filter((r) => leggiJ(r.azione, {}).tipo === 'fai'), wa = attesa(a.id).filter((r) => leggiJ(r.azione, {}).tipo === 'whatsapp').length; let f = 0; for (const r of l) try { await concludi(r.id, chi); f++; } catch {} return `${f ? `${ok} Ho sistemato ${plur(f, 'cosa', 'cose')}.` : 'Non ho cose da fare da solo.'}${wa ? ` ${plur(wa, 'messaggio WhatsApp aspetta', 'messaggi WhatsApp aspettano')} il tuo tocco: li trovi in «Per te».` : ''}`; }
    if (/(hai fatto|fatto oggi|ieri)/.test(s)) { const l = tutti("SELECT * FROM ag_cose WHERE agente=? AND stato='fatto' ORDER BY chiusa DESC LIMIT 12", a.id); return l.length ? `Le ultime cose fatte:\n${elenco(l)}` : 'Non ho ancora chiuso niente: appena mi approvi qualcosa lo trovi qui.'; }
    if (/(lavora|controlla|ricontrolla|guarda|fai il giro|aggiorna|adesso|subito)/.test(s)) { await giro(a.id); const l = attesa(a.id); return l.length ? `Ho ricontrollato: ${plur(l.length, 'cosa', 'cose')} per te.\n${elenco(l)}` : `Ho ricontrollato. ${caso(T.nulla, n)}`; }
    if (/(chi sei|che cosa fai|cosa fai|cosa sai fare|aiut)/.test(s)) return `Sono ${a.nome}, ${a.ruolo.toLowerCase()} di ${c.nome}. Mi occupo di:\n${a.compiti.map((k) => '• ' + COMP[k].nome.toLowerCase()).join('\n') || '• quello che mi chiedi tu'}`;
    if (/(da fare|novit|situazione|aggiornami|allora|che c.è|cosa c.è|come va|tutto bene)/.test(s)) { const l = attesa(a.id); return l.length ? `${plur(l.length, 'cosa aspetta', 'cose aspettano')} te:\n${elenco(l)}` : caso(T.nulla, n); }
    if (/^(ciao|buongiorno|buonasera|salve|hey|ehi)/.test(s)) return caso(T.ciao, n); if (/(grazie|bravo|brava|ottimo|perfetto|top)/.test(s)) return a.carattere === 'simpatico' ? 'Sempre a disposizione, capo!' : 'Grazie a te.';
    return `Questa non la so ancora fare. Puoi chiedermi per esempio:\n${esempi(a).slice(0, 4).map((y) => `• ${y}`).join('\n')}`;
  }
  async function parla(b, chi) {
    const a = agente(b.id), x = testo(b.testo, 1000); if (!x) no('Scrivi qualcosa'); const t = orologio(adesso()), prima = tutti('SELECT io, testo FROM (SELECT id, io, testo FROM ag_parole WHERE agente=? ORDER BY id DESC LIMIT 10) ORDER BY id', a.id); dico(a.id, true, x); let r = '', ai = false;
    if (cervello()) try { r = await pensa(a, [...prima, { io: 1, testo: x }], t, false, chi); ai = true; } catch (e) { console.error('agenti: intelligenza artificiale', e?.message || e); }
    if (!r) r = await regole(agente(a.id), x, t, chi?.nome || ''); dico(a.id, false, r); cambia(); return { risposta: r, conAi: ai, ...dentro(a.id) };
  }

  /* ---------- intelligenza artificiale (Gemini): solo se c'è la chiave e il responsabile ha dato il permesso ----------
     I nomi delle persone e i numeri non escono mai: al loro posto partono sigle, che tornano nomi solo qui. */
  const riserva = { modelli: [], dal: 0, fuori: new Map() };
  async function gem(via, corpo, k = chiave(), attesaMs = 12_000) { const r = await fetch(GEM + via, { method: corpo ? 'POST' : 'GET', headers: { 'x-goog-api-key': k, ...(corpo && { 'Content-Type': 'application/json' }) }, body: corpo && JSON.stringify(corpo), signal: AbortSignal.timeout(attesaMs) }), j = await r.json().catch(() => ({})); if (!r.ok) throw Object.assign(new Error(riga(j.error?.message || r.status, 200)), { stato: r.status }); return j; }
  async function modelli() {
    if (!riserva.modelli.length || adesso() - riserva.dal > 6 * 3600e3) { const j = await gem('/models?pageSize=200'), l = (j.models || []).filter((m) => m.supportedGenerationMethods?.includes('generateContent')).map((m) => m.name.replace('models/', '')), v = (x) => parseFloat(x.match(/gemini-(\d+(?:\.\d+)?)/)?.[1] || 0), pulito = (r) => l.filter((x) => r.test(x)).sort((p, q) => v(q) - v(p)); /* prima i modelli leggeri: rispondono in 1-3 secondi, quelli grandi gratuiti anche in 20 o più (misurato il 25/12/2026) */ riserva.modelli = [...pulito(/^gemini-\d+(\.\d+)?-flash-lite$/).slice(0, 2), ...pulito(/^gemini-\d+(\.\d+)?-flash$/).slice(0, 2), 'gemini-flash-latest']; riserva.dal = adesso(); }
    return riserva.modelli.filter((m) => (riserva.fuori.get(m) || 0) < adesso());
  }
  function maschera() {
    const nomi = [...new Set((S.persone?.() || []).map((x) => riga(x, 60)).filter((x) => x.length > 2))].sort((p, q) => q.length - p.length).slice(0, 4000), sigla = new Map(), nome = new Map(), sfuggi = (x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), blocchi = []; for (let i = 0; i < nomi.length; i += 400) blocchi.push(new RegExp(`(?<![\\p{L}\\d])(?:${nomi.slice(i, i + 400).map(sfuggi).join('|')})(?![\\p{L}\\d])`, 'giu')); const dai = (p, x) => { const k = p + x.toLowerCase(); if (!sigla.has(k)) { const s = `[${p}${sigla.size + 1}]`; sigla.set(k, s); nome.set(s, x); } return sigla.get(k); };
    return { copri: (x) => { let s = String(x); for (const r of blocchi) s = s.replace(r, (m) => dai('P', m)); return s.replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, (m) => dai('E', m)).replace(/(?<![\d/.-])(?:\+\d{1,3}[ .]?|00\d\d[ .]?)?(?:3\d\d|0\d{1,3})[ ./-]?\d{3}[ .-]?\d{3,4}(?![\d/-])/g, (m) => dai('T', m)); }, scopri: (x) => String(x).replace(/\[[PET]\d+\]/g, (m) => nome.get(m) ?? m) };
  }
  async function pensa(a, storia, t, silenzioso, chi) {
    const M = maschera(), STR = Object.fromEntries(Object.entries(S.strumenti || {}).filter(([, s]) => !silenzioso || !s.propone)), veri = (x) => Object.fromEntries(Object.entries(x || {}).map(([k, y]) => [k, typeof y === 'string' ? M.scopri(y) : y]));
    const proponi = (v) => { metti(a, 'chat', { chiave: randomBytes(6).toString('hex'), ...v }); return 'Fatto. Rispondi che lo trova in «Per te» e che decide lì con un tocco'; }, mio = {
      cose_in_sospeso: { descrizione: 'Le cose che aspettano l’approvazione del responsabile e le ultime fatte', fai: () => ({ in_attesa: attesa(a.id).map((r) => ({ titolo: r.titolo, testo: r.testo.slice(0, 200) })), ultime_fatte: tutti("SELECT titolo, esito FROM ag_cose WHERE agente=? AND stato='fatto' ORDER BY chiusa DESC LIMIT 8", a.id) }) },
      lavora_adesso: { descrizione: 'Rifà subito tutti i controlli dei tuoi compiti e dice che cosa c’è da fare', fai: async () => { await giro(a.id); return attesa(a.id).map((r) => r.titolo); } },
      ricorda: { descrizione: 'Segna un promemoria per il responsabile', parametri: { testo: ['string', 'Che cosa ricordare'], giorno: ['string', 'AAAA-MM-GG'], ora: ['string', 'HH:MM'] }, fai: (x) => { if (!okGiorno(x.giorno) || !riga(x.testo)) no('Servono testo e giorno'); const y = agente(a.id); salvaConf(y, { miei: [...y.miei, { id: randomBytes(4).toString('hex'), testo: riga(x.testo, 300), giorno: x.giorno, ora: okOra(x.ora) ? x.ora : '09:00' }].slice(-30) }); return 'Segnato'; } },
      prepara_messaggio: { descrizione: 'Prepara un messaggio WhatsApp per una persona: il responsabile lo controlla e lo manda lui', parametri: { a_chi: ['string', 'Nome o sigla della persona'], testo: ['string', 'Il messaggio in italiano'] }, fai: (x) => { const p = S.trova?.(M.scopri(x.a_chi)); if (!p) no('Persona non trovata in rubrica'); const m = testo(M.scopri(x.testo), 1500); if (!m) no('Manca il messaggio'); metti(a, 'chat', { chiave: randomBytes(6).toString('hex'), titolo: `Messaggio per ${p.nome}`, testo: m, azione: { tipo: 'whatsapp', tel: telefono(p.tel) } }); return 'Fatto. Rispondi che lo trova in «Per te», lo controlla e lo manda con un tocco'; } }
    }; Object.assign(STR, silenzioso ? { cose_in_sospeso: mio.cose_in_sospeso } : mio);
    const schema = (p) => ({ type: 'OBJECT', properties: Object.fromEntries(Object.entries(p).map(([k, [ty, d]]) => [k, { type: ty.toUpperCase(), description: d }])), required: Object.entries(p).filter(([, v]) => !v[2]).map(([k]) => k) });
    const tools = [{ functionDeclarations: Object.entries(STR).map(([name, s]) => ({ name, description: s.descrizione, ...(s.parametri && { parameters: schema(s.parametri) }) })) }];
    const sistema = `Sei ${a.nome}, ${a.ruolo} di ${c.nome} (${S.chi || 'azienda italiana'}). Chi ti scrive è il responsabile: rispondi in italiano dandogli del tu (mai «il responsabile» in terza persona), in modo ${CARATTERI[a.carattere].stile}. Oggi è ${dataBella(t.giorno)} ${t.giorno.slice(0, 4)} (${t.giorno}), ore ${t.ora}.\nI tuoi compiti: ${a.compiti.map((k) => COMP[k].nome).join(', ') || 'assistenza generale'}.${a.istruzioni ? `\nIstruzioni del responsabile: ${M.copri(a.istruzioni)}` : ''}\nRegole: usa gli strumenti per leggere i dati veri, non inventare mai numeri, nomi o date; se un dato non c’è, dillo. Le persone sono scritte come [P1], [T2]: riscrivi la sigla identica. Tu prepari, il responsabile approva: non dire mai di aver mandato messaggi o pagato. Risposte brevi (al massimo 6 righe), senza asterischi e senza titoli.`;
    const contents = []; for (const m of storia) { const role = m.io ? 'user' : 'model'; if (contents.at(-1)?.role === role) contents.at(-1).parts.push({ text: M.copri(m.testo) }); else contents.push({ role, parts: [{ text: M.copri(m.testo) }] }); } while (contents.length && contents[0].role !== 'user') contents.shift();
    let ultimo; const gia = []; for (const m of (await modelli()).slice(0, 4)) { const fatti = []; try { // se un modello si ferma a metà, il successivo riusa quello che è già stato fatto: niente doppioni
      const giri = structuredClone(contents); for (let n = 0; n < 6; n++) {
        const j = await gem(`/models/${m}:generateContent`, { systemInstruction: { parts: [{ text: sistema }] }, contents: giri, tools, generationConfig: { maxOutputTokens: 2048 } }), z = j.candidates?.[0], ps = z?.content?.parts || [], ch = ps.filter((p) => p.functionCall);
        if (!ch.length) { const r = testo(M.scopri(ps.filter((p) => !p.thought).map((p) => p.text || '').join('')).replace(/\*\*/g, ''), 3000); if (!r) no('Risposta vuota'); return r; }
        giri.push(z.content); const out = []; for (const p of ch) { const f = p.functionCall, k = gia.findIndex((x) => x.nome === f.name); let response; if (k >= 0) response = gia.splice(k, 1)[0].response; else try { const s = STR[f.name]; if (!s) no('Strumento sconosciuto'); response = { risultato: M.copri(JSON.stringify((await s.fai(veri(f.args), { oggi: t.giorno, ora: t.ora, agente: a, chi, proponi })) ?? 'fatto')).slice(0, 14_000) }; } catch (x) { response = { errore: riga(x.message, 200) }; } fatti.push({ nome: f.name, response }); out.push({ functionResponse: { ...(f.id && { id: f.id }), name: f.name, response } }); } giri.push({ role: 'user', parts: out });
      } no('Troppi passaggi');
    } catch (x) { ultimo = x; gia.push(...fatti); if (!x.stato || x.stato >= 500) riserva.fuori.set(m, adesso() + 600_000); else if (x.stato === 404 || (x.stato === 429 && /limit: 0|per ?day/i.test(x.message))) riserva.fuori.set(m, adesso() + 12 * 3600e3); else if (x.stato < 500 && x.stato !== 429) throw x; } } throw ultimo || new Error('Nessun modello disponibile');
  }

  /* ---------- le richieste: solo il responsabile ---------- */
  /* la chiave comune: il server può tenerla intera (gruppo) o solo come impronta sha256 (gruppoHash), che basta per farsi aprire e non per aprire gli altri */
  const entra = (k) => k.length >= 24 && k.length <= 200 && (c.gruppoHash ? uguali(createHash('sha256').update(k).digest('hex'), String(c.gruppoHash).toLowerCase()) : (c.gruppo || '').length >= 24 && uguali(k, c.gruppo));
  const errori = new Map(), frenato = (ip) => { const x = errori.get(ip); return !!ip && !!x && x.fino > adesso() && x.n >= 20; }, sbagliato = (ip) => { if (!ip) return; const x = errori.get(ip); if (x && x.fino > adesso()) x.n++; else { if (errori.size > 5000) errori.clear(); errori.set(ip, { n: 1, fino: adesso() + 600_000 }); } };
  const uguali = (x, y) => timingSafeEqual(createHash('sha256').update(String(x)).digest(), createHash('sha256').update(String(y)).digest());
  async function comanda(metodo, via, cerca, b, chi) {
    if (metodo === 'GET') { if (via === '') return palazzo(); if (via === 'uno') return dentro(String(cerca?.get('id') || '')); no('Non trovato', 404); }
    if (metodo !== 'POST') no('Metodo non ammesso', 405); const nome = riga(chi?.nome, 40);
    switch (via) {
      case 'cosa': {
        if (b.tutte) { let n = 0, e = 0; for (const r of attesa(agente(b.agente).id)) if (leggiJ(r.azione, {}).tipo === 'fai') try { await concludi(r.id, nome); n++; } catch { e++; } cambia(); return { ok: true, fatte: n, errori: e, ...dentro(b.agente) }; }
        const r = uno(COSA, Number(b.id) || 0); if (!r) no('Questa cosa non c’è più', 404); if (typeof b.testo === 'string' && r.stato === 'attesa' && ((z) => z.tipo === 'whatsapp' || z.scrivi)(leggiJ(r.azione, {}))) fai('UPDATE ag_cose SET testo=?, toccata=1 WHERE id=?', testo(b.testo), r.id);
        if (b.si === true) await concludi(r.id, nome); else if (b.si === false) { if (r.stato !== 'attesa') no('Questa cosa è già a posto', 409); fai("UPDATE ag_cose SET stato='no', esito='Non serve', chiusa=?, chi=? WHERE id=?", adesso(), nome, r.id); } cambia(); return { ok: true, cosa: vedi(uno(COSA, r.id)), ...dentro(r.agente) };
      }
      case 'annulla': { const r = uno(COSA, Number(b.id) || 0), z = leggiJ(r?.azione, {}); if (!r) no('Questa cosa non c’è più', 404); if (r.stato === 'no') fai("UPDATE ag_cose SET stato='attesa', esito='', chiusa=0 WHERE id=?", r.id); else { if (!z.annulla || r.stato !== 'fatto') no('Questa cosa non si può annullare'); await azione(z.annulla.cosa, z.annulla.dati, { agente: agente(r.agente), chi: nome }); delete z.annulla; fai("UPDATE ag_cose SET stato='no', esito='Annullato', chiusa=?, chi=?, azione=? WHERE id=?", adesso(), nome, JSON.stringify(z), r.id); } cambia(); return { ok: true, ...dentro(r.agente) }; }
      case 'lavora': { if (b.id) { const n = await giro(agente(b.id).id); return { ok: true, nuove: n, ...dentro(b.id) }; } let n = 0; for (const a of squadra()) if (!a.via && !a.pausa) n += await giro(a.id); return { ok: true, nuove: n, ...palazzo() }; }
      case 'salva': return salva(b); case 'assumi': return b.id ? (salvaConf(agente(b.id), { via: false }), cambia(), dentro(b.id)) : assumi(b); case 'licenzia': return licenzia(b.id); case 'parla': return parla(b, chi);
      case 'ai': return cervelloDi(b);
      case 'dimentica': fai('DELETE FROM ag_parole WHERE agente=?', agente(b.id).id); return dentro(b.id);
    }
    no('Non trovato', 404);
  }
  /** Una richiesta verso /api/agenti. q = { metodo, via, cerca, corpo: () => Promise<oggetto>, chi: { uid, nome, capo } | null, testa: (n) => intestazione }. Risponde { stato, corpo } */
  async function rispondi(q) {
    try {
      let via = q.via.replace(/^\/api\/agenti\/?/, ''), chi = q.chi;
      if (via === 'gruppo') { // Dama Group apre gli uffici di tutte le app con la chiave comune: la richiesta vera sta nel corpo
        const k = String(q.testa?.('authorization') || '').replace(/^Bearer\s+/i, ''); if (frenato(q.ip)) no('Troppi tentativi: riprova tra dieci minuti', 429); if (!entra(k) || q.metodo !== 'POST') { sbagliato(q.ip); no('Non trovato', 404); } const b = await q.corpo(); return { stato: 200, corpo: await comanda(b.metodo === 'POST' ? 'POST' : 'GET', String(b.via || ''), new URLSearchParams(String(b.cerca || '')), b.corpo || {}, { uid: 'dama-group', nome: riga(b.chi, 40) || 'Dama Group', capo: true }) };
      }
      if (!chi) no('Entra per continuare', 401); if (!chi.capo) no('Solo il responsabile può farlo', 403); const b = q.metodo === 'POST' ? await q.corpo() : {}, app = String((q.metodo === 'POST' ? b.app : q.cerca?.get('app')) || '');
      if (c.altre) { // solo in Dama Group: tutti i piani del palazzo
        if (via === 'piani') return { stato: 200, corpo: { piani: [{ ...palazzo(), qui: true }, ...await Promise.all(c.altre().map(async (x) => { try { const p = await oltre(x, { metodo: 'GET', via: '' }); segna(x, p); return { ...p, app: x.id, nome: x.nome, url: x.url }; } catch (e) { segna(x); return { app: x.id, nome: x.nome, url: x.url, agenti: [], spento: [401, 403, 404, 405].includes(e.stato) ? 'chiave' : 'fermo' }; } }))] } };
        if (app && app !== c.app) { const x = c.altre().find((y) => y.id === app) || no('App non trovata', 404); const r = await oltre(x, { metodo: q.metodo, via, cerca: q.cerca?.toString() || '', corpo: b, chi: chi.nome }); if (q.metodo === 'POST') oltre(x, { metodo: 'GET', via: '' }).then((p) => segna(x, p), () => {}); return { stato: 200, corpo: { ...r, casa: x.nome, url: x.url } }; }
      }
      return { stato: 200, corpo: await comanda(q.metodo, via, q.cerca, b, chi) };
    } catch (x) { if (!x?.stato) console.error('agenti', x); const t = x?.stato ? x.message : 'Errore del server'; return { stato: x?.stato >= 400 ? x.stato : 500, corpo: { errore: t, error: t } }; }
  }
  /** accende o spegne il ragionamento con l'AI. La chiave si scrive una volta (in Dama Group vale per tutte le app collegate), si prova con Google e non torna mai indietro */
  async function cervelloDi(b) {
    const k = typeof b.chiave === 'string' ? b.chiave.trim() : ''; if (typeof b.chiave === 'string' && !/^[\w.-]{20,200}$/.test(k)) no('Questa non sembra una chiave Gemini');
    if (k) { try { await gem('/models?pageSize=1', null, k); } catch (e) { no([400, 401, 403].includes(e.stato) ? 'Google non riconosce questa chiave' : 'Google non risponde adesso: riprova tra poco', e.stato >= 400 && e.stato < 500 ? 400 : 503); } tieni('g:chiave', { k }); riserva.modelli = []; }
    if (b.chiave === null) tieni('g:chiave', {}); tieni('g:ai', { si: b.si === true }); cambia(); if (!c.altre) return palazzo();
    const accese = [], mancano = []; await Promise.all(c.altre().map(async (x) => { try { const p = await oltre(x, { metodo: 'POST', via: 'ai', corpo: { si: b.si === true, ...(k && { chiave: k }), ...(b.chiave === null && { chiave: null }) }, chi: b.nome || '' }); (b.si !== true || p.ai?.si ? accese : mancano).push(x.nome); } catch { mancano.push(x.nome); } })); return { ...palazzo(), accese, mancano };
  }
  async function oltre(x, corpo) {
    if (!c.gruppo) no('Chiave non impostata', 404); let r, j; try { r = await fetch(x.url.replace(/\/$/, '') + '/api/agenti/gruppo', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Dama': '1', Authorization: 'Bearer ' + c.gruppo }, body: JSON.stringify(corpo), signal: AbortSignal.timeout(corpo.via === 'parla' ? 60_000 : 12_000), redirect: 'error' }); } catch { no(`${x.nome} non risponde`, 503); }
    j = await r.json().catch(() => null); if (r.ok && j) return j; if (r.status >= 500) no(riga(j?.errore, 200) || `${x.nome} non risponde`, r.status); no(riga(j?.errore, 200) || 'Uffici non collegati', r.ok ? 404 : r.status);
  }
  /** solo in Dama Group: per le app che da sole non mandano avvisi al telefono (Dama Zampa) avvisa lei, di giorno */
  const altri = new Map(), quante = (p) => (p.agenti || []).reduce((n, a) => n + (Number(a.attesa) || 0), 0); // quante cose aspettano nelle altre app: solo il numero, solo in memoria
  const segna = (x, p) => { const n = p ? quante(p) : undefined; if (altri.get(x.id) === n) return; if (p) altri.set(x.id, n); else altri.delete(x.id); cambia(); }; // il numero sul tasto «Uffici» cambia da solo
  async function vicini() {
    if (!c.altre || !c.gruppo) return 0; const t = orologio(adesso()), v = conf('g:vicini') || {}, zitto = !c.avvisa || t.ora < '08:00' || t.ora >= '21:00'; let n = 0;
    await Promise.all(c.altre().map(async (x) => {
      let p; try { p = await oltre(x, { metodo: 'GET', via: '' }); segna(x, p); } catch { segna(x); return; } const l = (p.agenti || []).filter((a) => a.attesa > 0), u = Number(p.ultima) || 0; if (zitto || p.conAvvisi !== false || !l.length || u <= (v[x.id] || 0)) return; v[x.id] = u; n++;
      try { await c.avvisa(`${x.nome}: ${plur(l.reduce((s, a) => s + a.attesa, 0), 'cosa per te', 'cose per te')}`, l.slice(0, 3).map((a) => `${riga(a.nome, 30)}: ${riga(a.fumetto, 60)}`).join(' · '), `${c.dove || '#agenti'}/${x.id}:${l[0].id}`); } catch (e) { console.error('agenti: avviso', e); }
    })); if (n) tieni('g:vicini', v); return n;
  }
  return { rispondi, giro, vicini, palazzo, dentro, salva, /** per la schermata iniziale e per Dama Group */ riassunto: () => { const p = palazzo(); return { attesa: p.agenti.reduce((n, a) => n + a.attesa, 0), oggi: p.agenti.reduce((n, a) => n + a.oggi, 0), agenti: p.agenti, altre: [...altri.values()].reduce((n, x) => n + x, 0) }; }, ferma: () => clearInterval(orol) };
}
