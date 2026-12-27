/* Dama Work · le ore che arrivano da DamaLog, l'app dei trasporti. Il responsabile incolla la chiave di sola lettura fatta in DamaLog
   (Altro, «Dama Work»), dice chi è chi, e i turni chiusi vanno da soli nella scheda giusta. Quattro regole:
   1. un turno cambiato o tolto a mano qui non si tocca più: vale la mano;
   2. se nella scheda c'è già un turno a mano che si accavalla, quello di DamaLog resta fuori: mai ore doppie;
   3. se DamaLog corregge o toglie un turno, cambia o sparisce anche qui;
   4. la chiave resta sul server: non arriva ai telefoni e non finisce nelle copie scaricate. */
import { createHash } from 'node:crypto';

const G = 864e5, MIN = 6e4, GIRO = 20 * MIN, INDIETRO = 35, LONTANO = 60, AVANTI = 30;
export const CHIAVE = /^dl_[A-Za-z0-9_-]{20,90}$/;
const codice = (pre, ...x) => pre + createHash('sha256').update(x.join('|')).digest('hex').slice(0, 24);
const no = (testo, stato = 400) => { throw Object.assign(new Error(testo), { stato }); };
const liscio = t => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const ASSENZE = { riposo: 'riposo', ferie: 'ferie', malattia: 'malattia', permesso: 'permesso' };

/** un turno di DamaLog con le ore di Dama Work: null se non è chiuso, { troppo } se dura un giorno o più */
export function converti(t, scheda, C, { disponibile = false } = {}) {
  const a = Date.parse(t?.inizio), b = Date.parse(t?.fine || ''); if (t?.aperto || !(b - a >= MIN)) return null;
  const da = C.oraRoma(a), fine = C.oraRoma(b), giorno = C.oggi(a); if (b - a >= G || (da === fine && b - a > G / 2)) return { troppo: true, giorno, da, a: fine }; if (da === fine) return null;
  const r = C.regolaPer(scheda, giorno.slice(0, 7)), x = C.min(da), y = C.min(fine) + (C.min(fine) < x ? 1440 : 0), notte = C.inFascia(x, y, r), o = t.ore || {}; let p = 0, pn = 0;
  if (Array.isArray(t.soste)) for (const [i, f, s] of t.soste) { if (s !== 'pausa' && !(disponibile && s === 'disponibile')) continue; const u = x + (Date.parse(i) - a) / MIN, v = x + (Date.parse(f) - a) / MIN; if (!(v > u)) continue; p += v - u; pn += C.inFascia(u, v, r); }
  else p = ((+o.pause || 0) + (disponibile ? +o.disponibilita || 0 : 0)) * 60;
  p = Math.max(0, Math.min(Math.round(p), y - x - 1)); pn = Math.max(p - (y - x - notte), Math.min(Math.round(pn), p, notte), 0);
  const h = n => C.hm(Math.round((+n || 0) * 60)), dette = [+o.guida > 0 && 'guida ' + h(o.guida), +o.altroLavoro > 0 && 'altro lavoro ' + h(o.altroLavoro), +o.disponibilita > 0 && 'disponibilità ' + h(o.disponibilita), t.km > 0 && t.km + ' km', String(t.mezzo || '').slice(0, 60)].filter(Boolean);
  return { scheda: scheda.id, giorno, tipo: 'lavoro', note: 'Da DamaLog' + (dette.length ? ': ' + dette.join(', ') : ''), nome: 'DamaLog', da, a: fine, pausa: p, pausaNotte: pn };
}

/** o = { db, C, meta(k, v), schede(), pulisci(turno), scrivi(id, val), insieme(f), avvisa(), avvisaCapo(titolo, testo, dove), base, chiama } */
export function damalog(o) {
  const { db, C } = o, q = s => db.prepare(s), base = (o.base || 'https://damalog.up.railway.app').replace(/\/$/, ''), chiama = o.chiama || fetch;
  db.exec('CREATE TABLE IF NOT EXISTS da_damalog(id TEXT PRIMARY KEY, persona TEXT NOT NULL, giorno TEXT NOT NULL, val TEXT NOT NULL)'); // com'era ogni turno l'ultima volta che è arrivato
  const metti = q('INSERT OR REPLACE INTO da_damalog(id,persona,giorno,val) VALUES(?,?,?,?)'), via = q('DELETE FROM da_damalog WHERE id=?'), voce = q("SELECT val FROM voci WHERE tipo='turno' AND id=?");
  const vuota = { chiave: '', mappa: {}, dal: '', disponibile: false, assenze: true, persone: [], attivo: false, ultimo: 0, provato: 0, esito: '', errore: '', conti: null };
  let S; try { S = { ...vuota, ...JSON.parse(o.meta('damalog') || '{}') }; } catch { S = { ...vuota }; }
  const salva = () => o.meta('damalog', JSON.stringify(S)), attive = () => o.schede().filter(x => !x.archiviata), pronto = () => !!S.chiave && S.attivo && Object.values(S.mappa).some(Boolean); // attivo = il responsabile ha confermato chi è chi
  let corso = null;

  async function leggi(chiave, da, a) {
    let r; try { r = await chiama(`${base}/api/integrazioni/turni?da=${da}&a=${a}`, { headers: { Authorization: 'Bearer ' + chiave }, redirect: 'error', signal: AbortSignal.timeout(15e3) }); } catch { no('DamaLog non risponde: riprovo da solo tra poco.', 502); }
    if (r.status === 401) no('DamaLog non riconosce questa chiave. Creane una nuova in DamaLog: Altro, «Dama Work».', 409);
    const testo = r.ok ? await r.text().catch(() => '') : ''; let j = null; if (testo.length < 6e6) try { j = JSON.parse(testo); } catch {}
    if (j?.app !== 'DamaLog' || !Array.isArray(j.turni) || !Array.isArray(j.persone)) no('DamaLog non risponde: riprovo da solo tra poco.', 502);
    return j;
  }
  const persone = j => j.persone.filter(p => typeof p?.id === 'string' && p.id && p.id.length <= 80).slice(0, 200).map(p => ({ id: p.id, nome: String(p.nome || '').slice(0, 60) }));
  /** chi è chi, se il nome lo dice da solo: uguale per intero, oppure lo stesso primo nome quando è uno solo */
  function proposta(l) {
    const s = attive(), m = {}, solo = (x, f) => { const r = x.filter(f); return r.length === 1 ? r[0] : null; };
    for (const p of l) { const n = liscio(p.nome), primo = n.split(' ')[0]; if (!n) continue; m[p.id] = (solo(s, x => liscio(x.nome) === n) || (solo(l, x => liscio(x.nome).split(' ')[0] === primo) && solo(s, x => liscio(x.nome).split(' ')[0] === primo)))?.id || ''; }
    return m;
  }

  /** porta qui i turni e le assenze del periodo, seguendo le quattro regole */
  function importa(j, da, a) {
    const schede = new Map(attive().map(x => [x.id, x])), di = p => schede.get(S.mappa[p]), visti = new Set(), conti = { turni: 0, assenze: 0, nuovi: 0, cambiati: 0, tolti: 0, doppi: [], lunghi: [], mano: 0 };
    const presenti = new Map(), giorni = s => { let l = presenti.get(s); if (!l) presenti.set(s, l = q("SELECT id,val FROM voci WHERE tipo='turno' AND scheda=? AND val IS NOT NULL AND json_extract(val,'$.giorno') BETWEEN ? AND ?").all(s, C.piu(da, -1), C.piu(a, 1)).map(r => ({ id: r.id, ...JSON.parse(r.val) }))); return l; };
    const assoluti = t => { const g = C.data(t.giorno).getTime() / MIN, x = g + C.min(t.da), y = g + C.min(t.a); return [x, y > x ? y : y + 1440]; };
    const accavalla = (l, v) => { const [x, y] = assoluti(v); return l.some(t => t.tipo === 'lavoro' && !t.id.startsWith('dl-') && Math.abs(C.data(t.giorno) - C.data(v.giorno)) < 1.5 * G && (([u, w]) => u < y && w > x)(assoluti(t))); };
    let mosso = false;
    const porta = (id, persona, v) => { // vero se la voce adesso è nella scheda come la vuole DamaLog
      const val = o.pulisci(v), t = val && JSON.stringify(val); if (!t) return false; visti.add(id); const prima = q('SELECT val FROM da_damalog WHERE id=?').get(id)?.val, ora = voce.get(id)?.val ?? null;
      if (prima === undefined) { if (o.scrivi(id, val)) mosso = true; metti.run(id, persona, v.giorno, t); conti.nuovi++; return true; }
      if (ora !== prima) { conti.mano++; return false; } // l'ha cambiata o tolta qualcuno qui: vale la mano
      if (prima !== t) { o.scrivi(id, val); metti.run(id, persona, v.giorno, t); mosso = true; conti.cambiati++; } return true;
    };
    o.insieme(() => {
      const lavoro = new Set();
      for (const t of j.turni) {
        const s = di(t?.persona); if (!s) continue; const v = converti(t, s, C, S); if (!v || v.giorno < da || v.giorno > a) continue; lavoro.add(s.id + v.giorno);
        if (v.troppo) { if (conti.lunghi.length < 20) conti.lunghi.push({ nome: s.nome, giorno: v.giorno, da: v.da, a: v.a }); continue; }
        const id = codice('dl-', t.persona, t.inizio, s.id); if (accavalla(giorni(s.id), v)) { /* vale anche se era già arrivato: allora se ne va lui */ if (conti.doppi.length < 20) conti.doppi.push({ nome: s.nome, giorno: v.giorno, da: v.da, a: v.a }); continue; }
        if (porta(id, t.persona, v)) conti.turni++;
      }
      if (S.assenze) for (const p of Array.isArray(j.piano) ? j.piano : []) {
        const s = di(p?.persona), tipo = Object.hasOwn(ASSENZE, p?.tipo || '') ? ASSENZE[p.tipo] : ''; if (!s || !tipo || !C.okGiorno(p.data) || p.data < da || p.data > a) continue;
        const id = codice('dl-', p.persona, p.data, tipo, s.id); if (visti.has(id) || lavoro.has(s.id + p.data) || giorni(s.id).some(t => t.giorno === p.data && t.id !== id && !t.id.startsWith('dl-'))) continue; // quel giorno c'è già altro
        if (porta(id, p.persona, { scheda: s.id, giorno: p.data, tipo, note: 'Da DamaLog' })) conti.assenze++;
      }
      // quello che DamaLog non ha più sparisce anche qui, se nessuno l'ha toccato; chi non è più abbinato tiene le ore che ha già
      for (const r of q('SELECT id,persona,val FROM da_damalog WHERE giorno BETWEEN ? AND ?').all(da, a)) { if (visti.has(r.id) || !di(r.persona)) continue; if (voce.get(r.id)?.val === r.val) { o.scrivi(r.id, null); mosso = true; conti.tolti++; } via.run(r.id); }
    });
    if (mosso) o.avvisa(); return conti;
  }
  /** un giro intero: legge gli ultimi 35 giorni (la prima volta da quando ha scelto il responsabile) */
  function giro(tutto) {
    return corso ||= (async () => {
      const oggi = C.oggi(), indietro = C.piu(oggi, tutto ? -LONTANO : -INDIETRO), da = indietro < S.dal ? S.dal : indietro, a = C.piu(oggi, AVANTI); S.provato = Date.now();
      try { const j = await leggi(S.chiave, C.piu(da, -1), C.piu(a, 1)); S.persone = persone(j); const conti = importa(j, da, a); Object.assign(S, { ultimo: Date.now(), esito: '', errore: '', conti }); }
      catch (e) { const chiave = e.stato === 409; if (chiave && S.esito !== 'chiave') o.avvisaCapo('Ore da DamaLog ferme', 'DamaLog non riconosce più la chiave: creane una nuova e incollala qui.', '#damalog'); S.esito = chiave ? 'chiave' : 'rete'; if (!e.stato) throw e; S.errore = e.message; }
      finally { salva(); corso = null; }
    })();
  }
  const conta = (come = '') => q("SELECT count(*) n FROM da_damalog d JOIN voci v ON v.tipo='turno' AND v.id=d.id AND v.val IS NOT NULL" + come).get().n, casa = () => conta(" AND json_extract(v.val,'$.tipo')<>'lavoro'");
  const stato = () => S.chiave ? { collegato: true, chiave: S.chiave.slice(-4), dal: S.dal, disponibile: S.disponibile, assenze: S.assenze, persone: S.persone.map(p => ({ ...p, scheda: attive().some(s => s.id === S.mappa[p.id]) ? S.mappa[p.id] : '' })), pronto: pronto(), ultimo: S.ultimo, esito: S.esito, errore: S.errore, conti: S.conti, portati: conta(), casa: casa() } : { collegato: false, portati: conta(), casa: casa() };

  return {
    /** dal giro di ogni minuto del server */
    ogniMinuto() { const passo = S.esito === 'chiave' ? 6 * 36e5 : S.esito ? 5 * MIN : GIRO; if (pronto() && !corso && Date.now() - S.provato >= passo) return giro(); },
    collegato: () => !!S.chiave, portati: () => conta(),
    /** «Ricomincia da zero»: via la chiave, gli abbinamenti e la memoria di quello che era arrivato */
    dimentica() { S = { ...vuota }; salva(); q('DELETE FROM da_damalog').run(); },
    async rispondi(metodo, b) {
      if (metodo === 'GET') return stato();
      if (b?.cosa === 'collega') {
        const chiave = String(b.chiave || '').trim(); if (!CHIAVE.test(chiave)) no('Questa non è una chiave di DamaLog: comincia con «dl_». Copiala da DamaLog, Altro, «Dama Work».');
        const oggi = C.oggi(), j = await leggi(chiave, C.piu(oggi, -31), oggi), l = persone(j); S = { ...S, chiave, persone: l, mappa: Object.values(S.mappa).some(Boolean) ? S.mappa : proposta(l), dal: S.dal || oggi.slice(0, 7) + '-01', esito: '', errore: '' }; salva(); return stato();
      }
      if (!S.chiave) no('Prima collega DamaLog con la sua chiave.', 409);
      if (b?.cosa === 'salva') {
        const s = new Set(attive().map(x => x.id)), m = {}; for (const p of S.persone) { const v = b.mappa?.[p.id]; m[p.id] = typeof v === 'string' && s.has(v) ? v : ''; }
        const usate = Object.values(m).filter(Boolean); if (new Set(usate).size !== usate.length) no('Due persone di DamaLog hanno la stessa scheda: scegline una per ognuna.');
        const oggi = C.oggi(), dal = C.okGiorno(b.dal) ? b.dal : S.dal; if (dal !== S.dal && (dal > oggi || dal < C.piu(oggi, -LONTANO))) no(`Scegli un giorno degli ultimi ${LONTANO}.`);
        await corso; Object.assign(S, { mappa: m, dal, disponibile: b.disponibile === true, assenze: b.assenze !== false, attivo: true }); salva(); if (pronto()) await giro(true); return stato();
      }
      if (b?.cosa === 'ora') { if (!pronto()) no('Prima scegli almeno una persona.', 409); await giro(true); return stato(); }
      if (b?.cosa === 'scollega') {
        await corso; let tolti = 0; if (b.ore === 'togli') { o.insieme(() => { for (const r of q('SELECT id,val FROM da_damalog').all()) if (voce.get(r.id)?.val === r.val) { o.scrivi(r.id, null); tolti++; } q('DELETE FROM da_damalog').run(); }); if (tolti) o.avvisa(); }
        S = { ...vuota }; salva(); return { ...stato(), tolti };
      }
      no('Richiesta non valida.');
    }
  };
}
