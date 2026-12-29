/* Dama Work: archivio sul telefono + sincronizzazione. Si scrive subito qui, poi parte verso il server. */
import { turniCambiati } from './calcoli.js';
const K = 'dw.dati', KC = 'dw.coda', KA = 'dw.accesso', KP = 'dw.profilo';
const leggi = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
export const uid = () => { const b = crypto.getRandomValues(new Uint8Array(12)); return [...b].map(x => 'abcdefghijkmnpqrstuvwxyz23456789'[x & 31]).join(''); };
const vuoto = () => ({ scheda: {}, turno: {}, timbro: {}, kg: {}, chat: {}, gruppo: {}, persona: {}, accesso: {}, ittico: {} });
const FORMA = 2; // quando nascono tipi nuovi si aumenta: il telefono rilegge tutto, così non gli manca niente
export const D = { ...vuoto(), seq: 0, epoca: '', ruolo: '', io: null, conPin: [], nomi: {}, richieste: [], gr: 0, stato: 'attesa', ultimo: 0, pieno: false, coda: [], token: '' };
const ascoltatori = new Set(); export const quando = f => ascoltatori.add(f);
const avvisa = m => { for (const f of ascoltatori) f(m); };

export function carica() {
  const a = leggi(KA, null) || (() => { try { return JSON.parse(sessionStorage.getItem(KA)); } catch { return null; } })();
  D.token = a?.token || ''; const d = leggi(K, null);
  if (D.token && d) Object.assign(D, { ...vuoto(), ...d, ...(d.forma !== FORMA && { epoca: '' }) }); D.coda = D.token ? leggi(KC, []) : [];
}
let tSalva = 0;
function salva(subito) {
  clearTimeout(tSalva);
  const f = () => { try { const { scheda, turno, timbro, kg, chat, gruppo, persona, accesso, ittico, seq, epoca, ruolo, io, conPin, nomi, ultimo } = D; localStorage.setItem(K, JSON.stringify({ forma: FORMA, scheda, turno, timbro, kg, chat, gruppo, persona, accesso, ittico, seq, epoca, ruolo, io, conPin, nomi, ultimo })); localStorage.setItem(KC, JSON.stringify(D.coda)); D.pieno = false; } catch { D.pieno = true; } };
  if (subito) f(); else tSalva = setTimeout(f, 60);
}
addEventListener('pagehide', () => D.token && salva(true));

let scarto = 0; // differenza con l'orologio del server
/* cambi: [tipo, id, valore|null] */
export function scrivi(...cambi) {
  const t = Date.now() + scarto;
  for (const [tipo, id, val] of cambi) {
    if (val === null) delete D[tipo][id]; else D[tipo][id] = val;
    if (tipo === 'scheda' && val === null) for (const k of ['turno', 'timbro', 'kg', 'chat', 'persona', 'accesso']) for (const [i, v] of Object.entries(D[k])) if (v.scheda === id) delete D[k][i];
    if (tipo === 'turno' || tipo === 'scheda') turniCambiati(D.turno);
    const i = D.coda.findIndex(c => c.tipo === tipo && c.id === id && !c.via); if (i >= 0) D.coda.splice(i, 1);
    D.coda.push({ op: uid(), tipo, id, val, quando: t });
  }
  salva(true); avvisa('dati'); sinc();
}

export async function api(metodo, via, corpo, tempo = 20000) {
  const c = new AbortController(), t = setTimeout(() => c.abort(), tempo);
  try {
    const r = await fetch(via, { method: metodo, cache: 'no-store', signal: c.signal, headers: { ...(D.token && { Authorization: 'Bearer ' + D.token }), ...(corpo && { 'Content-Type': 'application/json' }) }, ...(corpo && { body: JSON.stringify(corpo) }) });
    const o = await r.json().catch(() => null); if (!r.ok || !o) throw Object.assign(new Error(o?.errore || 'Il server non risponde.'), { stato: r.status, esci: r.status === 401 && o?.esci }); return o;
  } catch (e) { if (e.stato) throw e; throw Object.assign(new Error(navigator.onLine ? 'Il server non risponde. Riprova tra poco.' : 'Sei senza connessione.'), { rete: true }); } finally { clearTimeout(t); }
}

import { PASSO_CLOUD } from './intervallo.js';
export { PASSO_CLOUD };
const tipiRicevuti = new Set(Object.keys(vuoto()));
let inCorso = false, ancora = false, attesa = 0, prossimo = 0;
export async function sinc() {
  if (!D.token) return; if (inCorso) { ancora = true; return; }
  const inizio = Date.now(); inCorso = true; ancora = false; const invio = D.coda.slice(0, 400), tok = D.token; for (const c of invio) c.via = 1; if (invio.length) { D.stato = 'invio'; avvisa('stato'); }
  try {
    const r = await api('POST', '/api/sinc', { dopo: D.seq, epoca: D.epoca, cambi: invio.map(({ via, ...c }) => c) }); if (tok !== D.token) return;
    // Una risposta incompleta non deve spostare il cursore né svuotare la coda.
    const attesi = new Set(invio.map(c => c.op));
    if (!Array.isArray(r.fatti) || !Array.isArray(r.rifiutati) || !Array.isArray(r.righe) ||
        !Number.isSafeInteger(r.seq) || r.seq < 0 || !Number.isFinite(r.adesso) ||
        typeof r.epoca !== 'string' || !r.epoca || !Number.isSafeInteger(r.da) || r.da < 0 ||
        r.da !== (D.epoca === r.epoca ? D.seq : 0) || r.seq < r.da ||
        typeof r.altro !== 'boolean' || (r.altro && (!r.righe.length || r.seq === r.da)) ||
        !['capo', 'scheda'].includes(r.ruolo) || !Array.isArray(r.conPin) ||
        !r.nomi || typeof r.nomi !== 'object' || Array.isArray(r.nomi) ||
        r.righe.some(x => !Array.isArray(x) || !tipiRicevuti.has(x[0]) ||
          typeof x[1] !== 'string' || !x[1] || x[1] === '__proto__' ||
          (x[2] !== null && (!x[2] || typeof x[2] !== 'object' || Array.isArray(x[2])))) ||
        [...r.fatti, ...r.rifiutati.map(x => x?.op)].some(op => !attesi.delete(op)) || attesi.size) {
      throw new Error('Conferma incompleta dal cloud. Nuovo tentativo automatico.');
    }
    scarto = Math.abs(r.adesso - Date.now()) > 3000 ? r.adesso - Date.now() : 0;
    const fatte = new Set(invio); D.coda = D.coda.filter(c => !fatte.has(c)); let mosso = false;
    if (r.da === 0) { Object.assign(D, vuoto()); mosso = true; }
    const attese = new Set(D.coda.map(c => c.tipo + '|' + c.id));
    for (const [tipo, id, val] of r.righe) { if (attese.has(tipo + '|' + id) || !D[tipo]) continue; if (JSON.stringify(D[tipo][id] ?? null) === JSON.stringify(val)) continue; mosso = true; if (val === null) delete D[tipo][id]; else D[tipo][id] = val; }
    if (r.da === 0) for (const c of D.coda) if (c.val === null) delete D[c.tipo][c.id]; else D[c.tipo][c.id] = c.val;
    if (mosso) turniCambiati(D.turno);
    if (D.ruolo !== r.ruolo || D.io !== r.scheda || JSON.stringify([D.conPin, D.nomi, D.richieste]) !== JSON.stringify([r.conPin, r.nomi, r.richieste || []])) mosso = true;
    Object.assign(D, { seq: r.seq, epoca: r.epoca, ruolo: r.ruolo, io: r.scheda, conPin: r.conPin, nomi: r.nomi, richieste: r.richieste || [], stato: 'ok', ultimo: Date.now() }); attesa = 0; salva();
    if (D.gr !== (r.gr || 0)) { D.gr = r.gr || 0; avvisa({ gruppo: 1 }); }
    if (r.rifiutati.length) { D.epoca = ''; ancora = true; avvisa({ rifiutati: r.rifiutati }); } // rilegge tutto dal server
    if (r.altro || D.coda.length) ancora = true; avvisa(mosso ? 'dati' : 'stato'); avvisa({ versione: r.v });
    if (!flusso) ascolta();
  } catch (e) {
    if (tok !== D.token) return; for (const c of invio) delete c.via;
    if (e.esci) return esciQui('Accesso scaduto: rimetti il PIN.'); D.stato = e.rete ? 'offline' : 'errore'; attesa = Math.min(60000, (attesa || 2000) * 2); avvisa('stato');
  } finally {
    inCorso = false; clearTimeout(prossimo);
    const pausa = Math.max(100, PASSO_CLOUD - Math.max(0, Date.now() - inizio));
    if (D.token) prossimo = setTimeout(sinc, ancora ? 50 : D.stato === 'ok' ? (document.hidden ? 60000 : pausa) : attesa || 5000);
  }
}

/* avvisi in tempo reale: appena un altro telefono salva, qui si aggiorna */
let flusso = null;
async function ascolta() {
  if (flusso || document.hidden || !D.token) return; const c = flusso = new AbortController();
  try {
    const r = await fetch('/api/eventi', { headers: { Authorization: 'Bearer ' + D.token }, signal: c.signal, cache: 'no-store' }); if (!r.ok || !r.body) throw 0;
    const l = r.body.getReader(), t = new TextDecoder(); let b = '';
    for (;;) { const { value, done } = await l.read(); if (done) { setTimeout(sinc, 200 + Math.random() * 600); break; } // chiuso dal server: forse questo telefono è stato scollegato
      b += t.decode(value, { stream: true }); const p = b.split('\n\n'); b = p.pop(); if (p.some(x => { const m = /^data: (\d+)/.exec(x); return m && +m[1] !== D.seq; })) sinc(); }
  } catch {} finally { if (flusso === c) flusso = null; }
}
const ferma = () => { flusso?.abort(); flusso = null; };
document.addEventListener('visibilitychange', () => { if (document.hidden) ferma(); else sinc(); });
addEventListener('online', () => sinc()); addEventListener('focus', () => sinc()); addEventListener('offline', () => { D.stato = 'offline'; avvisa('stato'); });

const dispositivo = () => {
  const ua = navigator.userAgent; return (/iPhone/.test(ua) ? 'iPhone' : /iPad/.test(ua) ? 'iPad' : /Android/.test(ua) ? 'Android' : /Mac/.test(ua) ? 'Mac' : /Windows/.test(ua) ? 'Computer Windows' : 'Dispositivo') + (/CriOS|Chrome/.test(ua) ? ' · Chrome' : /Safari/.test(ua) ? ' · Safari' : /Firefox/.test(ua) ? ' · Firefox' : '');
};
async function entrato(r, ricorda) {
  Object.assign(D, vuoto(), { seq: 0, epoca: '', coda: [], token: r.token, ruolo: r.ruolo, io: r.scheda });
  const a = JSON.stringify({ token: r.token }); try { (ricorda ? localStorage : sessionStorage).setItem(KA, a); localStorage.removeItem(KP); } catch {} await sinc();
}
export async function entra(pin, ricorda) { D.token = ''; await entrato(await api('POST', '/api/entra', { pin, ricorda, nome: dispositivo(), tel: window.Insieme.telefono }), ricorda); }
/* chi non ha un profilo: lo chiede da qui, il responsabile conferma, poi il telefono entra da solo */
export const richiesta = () => leggi(KP, null);
export async function chiediProfilo(nome, pin) { const r = await api('POST', '/api/profilo', { nome, pin, dove: dispositivo() }); try { localStorage.setItem(KP, JSON.stringify({ chiave: r.chiave, nome })); } catch {} }
export async function controllaProfilo(annulla) {
  const x = richiesta(); if (!x) return 'no'; const r = await api('POST', '/api/profilo/stato', { chiave: x.chiave, tel: window.Insieme.telefono, ...(annulla && { annulla: true }) }); if (r.stato === 'attesa') return r.stato;
  if (r.stato === 'ok') await entrato(r, true); else try { localStorage.removeItem(KP); } catch {} return r.stato;
}
export function esciQui(perche) { ferma(); clearTimeout(prossimo); clearTimeout(tSalva); Object.assign(D, vuoto(), { seq: 0, epoca: '', coda: [], token: '', ruolo: '', io: null, richieste: [], stato: 'attesa' }); for (const k of [K, KC, KA]) { localStorage.removeItem(k); sessionStorage.removeItem(k); } avvisa({ uscito: perche || '' }); }
export async function esci() { try { await api('POST', '/api/esci', {}); } catch {} esciQui(); }
