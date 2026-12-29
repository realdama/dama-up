'use strict';
/* Dama Sea Trade: server (accessi, archivio, sincronizzazione, copie, avvisi). Node 24, SQLite.
   Una "scheda" è il profilo di una persona. Le voci di lavoro stanno tutte nel tipo "mare": il campo "cosa" dice cos'è e quindi chi la vede. */
const http = require('node:http'), fs = require('node:fs'), path = require('node:path'), crypto = require('node:crypto'), zlib = require('node:zlib');
const { DatabaseSync } = require('node:sqlite');
const { PASSO_CLOUD } = require('./public/js/intervallo.js');
let webpush = null; try { webpush = require('web-push'); } catch { console.error('web-push non installato: niente avvisi'); }

const PORTA = +process.env.PORT || 8092, DIR = process.env.DATA_DIR || path.join(__dirname, 'dati'), PUB = path.join(__dirname, 'public');
fs.mkdirSync(path.join(DIR, 'copie'), { recursive: true });
const FILE = path.join(DIR, 'seatrade.sqlite'), db = new DatabaseSync(FILE);
db.exec(`PRAGMA journal_mode=WAL; PRAGMA synchronous=NORMAL; PRAGMA busy_timeout=4000;
CREATE TABLE IF NOT EXISTS voci(tipo TEXT NOT NULL,id TEXT NOT NULL,scheda TEXT NOT NULL,val TEXT,quando INTEGER NOT NULL,seq INTEGER NOT NULL,PRIMARY KEY(tipo,id));
CREATE INDEX IF NOT EXISTS voci_seq ON voci(seq);
CREATE TABLE IF NOT EXISTS storia(n INTEGER PRIMARY KEY AUTOINCREMENT,tipo TEXT,id TEXT,scheda TEXT,prima TEXT,dopo TEXT,chi TEXT,ts INTEGER);
CREATE TABLE IF NOT EXISTS sessioni(tok TEXT PRIMARY KEY,ruolo TEXT NOT NULL,scheda TEXT,nome TEXT,creata INTEGER,vista INTEGER,scade INTEGER);
CREATE TABLE IF NOT EXISTS pin(scheda TEXT PRIMARY KEY,sale TEXT NOT NULL,hash TEXT NOT NULL,cesto INTEGER);
CREATE TABLE IF NOT EXISTS tentativi(chiave TEXT NOT NULL,ts INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS richieste(id TEXT PRIMARY KEY,nome TEXT NOT NULL,sale TEXT NOT NULL,hash TEXT NOT NULL,chiave TEXT NOT NULL UNIQUE,dove TEXT,stato TEXT NOT NULL,scheda TEXT,quando INTEGER NOT NULL,cesto INTEGER);
CREATE TABLE IF NOT EXISTS push(ep TEXT PRIMARY KEY,sub TEXT NOT NULL,tok TEXT,ora TEXT,ultimo TEXT,aste INTEGER,note INTEGER);
CREATE TABLE IF NOT EXISTS avvisati(k TEXT PRIMARY KEY,ts INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS meta(k TEXT PRIMARY KEY,v TEXT);`);
const pronte = new Map(), q = s => { let p = pronte.get(s); if (!p) pronte.set(s, p = db.prepare(s)); return p; };
const meta = (k, v) => { if (v === undefined) return q('SELECT v FROM meta WHERE k=?').get(k)?.v ?? null; q('INSERT OR REPLACE INTO meta(k,v) VALUES(?,?)').run(k, String(v)); return v; };
const insieme = f => { db.exec('BEGIN IMMEDIATE'); try { const r = f(); db.exec('COMMIT'); return r; } catch (e) { db.exec('ROLLBACK'); throw e; } };
const sha = s => crypto.createHash('sha256').update(s).digest('hex'), caso = (n = 32) => crypto.randomBytes(n).toString('base64url');
if (!meta('epoca')) meta('epoca', caso(9));
if (!meta('seq')) meta('seq', 0);
if (!meta('pepe')) meta('pepe', caso());
const nuovaSeq = () => +meta('seq', +meta('seq') + 1);
const RELEASE = require('./package.json').version.replace(/\.0$/, ''); // la versione che si legge: «1.0»
const log = (...a) => console.log(new Date().toISOString().slice(0, 19), ...a);

/* ---------- regole di validità ---------- */
let C, A, M; // condivisi con l'app: giorni e ore (calcoli.js), aste (aste.js), ordini e conti (commercio.js)
const ID = /^[A-Za-z0-9_-]{1,64}$/, testo = (v, n) => typeof v === 'string' ? v.replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, '').slice(0, n) : '', int = (v, a, b, d) => Number.isInteger(v) && v >= a && v <= b ? v : d;
const TIPI = ['scheda', 'chat', 'persona', 'accesso', 'mare'];
const HEX = /^#[0-9a-f]{6}$/i;
const pulisci = {
  scheda(v) { const nome = testo(v.nome, 40).trim(); return nome ? { nome, ruolo: testo(v.ruolo, 60).trim(), note: testo(v.note, 500), colore: HEX.test(v.colore || '') ? v.colore.toLowerCase() : '#ffd400', ordine: int(v.ordine, 0, 9999, 0), archiviata: v.archiviata === true } : null; },
  // le scelte di una persona (id = la sua scheda, o "capo"): colori e il suo numero WhatsApp; "tutti" = i colori che il responsabile dà alla squadra
  persona(v) {
    if (!ID.test(v.scheda || '')) return null; const c = v.colori, out = { scheda: v.scheda }, tel = testo(v.tel, 30).trim(); if (tel) out.tel = tel;
    if (c && typeof c === 'object') { const o = { q: int(c.q, 0, 1e14, 0) }; if (/^[a-z]{2,12}$/.test(c.p || '')) o.p = c.p; if (['chiaro', 'scuro'].includes(c.t)) o.t = c.t; for (const k of ['f', 'm', 'a']) if (HEX.test(c[k] || '')) o[k] = c[k]; if (c.s && typeof c.s === 'object') o.s = Object.fromEntries(Object.entries(c.s).slice(0, 40).filter(([k, x]) => /^[a-z0-9]{1,16}$/i.test(k) && HEX.test(x || ''))); out.colori = o; }
    return out;
  },
  // quali parti dell'app vede una persona: lo decide il responsabile (id = la sua scheda)
  accesso(v) { return ID.test(v.scheda || '') ? { scheda: v.scheda, aree: Object.keys(M.AREE).filter(a => Array.isArray(v.aree) && v.aree.includes(a)), ...(v.guarda === true && { guarda: true }) } : null; },
  mare(v) { return M.pulisci(v); }, // lotti, mercati, ordini, contatti, prezzi, movimenti, note…: le regole sono in public/js/commercio.js
  chat(v) { const t = testo(v.testo, 1000).trim(); return t && ID.test(v.scheda || '') ? { scheda: v.scheda, testo: t, ts: int(v.ts, 1e12, 1e13, Date.now()) } : null; }
};
const schede = () => q("SELECT id,val FROM voci WHERE tipo='scheda' AND val IS NOT NULL").all().map(r => ({ id: r.id, ...JSON.parse(r.val) }));

/* ---------- scritture ---------- */
function scrivi(tipo, id, val, quando, chi, forza) {
  const p = q('SELECT * FROM voci WHERE tipo=? AND id=?').get(tipo, id), t = val === null ? null : JSON.stringify(val);
  if (p && p.val === t) return false;
  if (p && !forza && p.quando > quando) return false; // vale la modifica più recente
  const scheda = tipo === 'scheda' ? id : tipo === 'mare' ? val?.cosa || p?.scheda || '' : val?.scheda || p?.scheda || ''; // per le voci di lavoro la colonna dice cosa sono: serve a mandarle solo a chi le può vedere
  q('INSERT OR REPLACE INTO voci(tipo,id,scheda,val,quando,seq) VALUES(?,?,?,?,?,?)').run(tipo, id, scheda, t, quando, nuovaSeq());
  if (!['chat', 'persona', 'accesso'].includes(tipo)) q('INSERT INTO storia(tipo,id,scheda,prima,dopo,chi,ts) VALUES(?,?,?,?,?,?,?)').run(tipo, id, scheda, p?.val ?? null, t, chi, Date.now());
  return true;
}
function primaVolta() { if (!meta('avviata')) { meta('avviata', Date.now()); log('archivio nuovo'); } }

/* ---------- accessi ---------- */
const uguale = (a, b) => { const x = Buffer.from(a), y = Buffer.from(b); return x.length === y.length && crypto.timingSafeEqual(x, y); };
const scrypt = (pin, sale) => crypto.scryptSync(pin, sale, 32).toString('hex');
const pinOk = p => typeof p === 'string' && /^\d{6}$/.test(p);
// i PIN sono divisi in 256 cesti: per riconoscerne uno si controllano solo quelli del suo cesto, così l'ingresso resta veloce anche con centinaia di profili
const cesto = pin => crypto.createHmac('sha256', meta('pepe')).update(pin).digest()[0];
const salvaPin = (scheda, pin) => { const sale = caso(12); q('INSERT OR REPLACE INTO pin(scheda,sale,hash,cesto) VALUES(?,?,?,?)').run(scheda, sale, scrypt(pin, sale), cesto(pin)); };
function trova(pin) { // '' = responsabile
  const k = cesto(pin); for (const r of q('SELECT * FROM pin WHERE cesto=? OR cesto IS NULL').all(k)) if (uguale(scrypt(pin, r.sale), r.hash)) { if (r.cesto === null) q('UPDATE pin SET cesto=? WHERE scheda=?').run(k, r.scheda); return { ruolo: r.scheda ? 'scheda' : 'capo', scheda: r.scheda || null }; }
  if (!q("SELECT 1 FROM pin WHERE scheda=''").get() && /^[0-9a-f]{64}$/i.test(process.env.DAMA_PIN_HASH || '') && uguale(sha(pin), process.env.DAMA_PIN_HASH.toLowerCase())) return { ruolo: 'capo', scheda: null };
  return null;
}
const ipDi = r => String(r.headers['x-real-ip'] || r.headers['x-forwarded-for'] || r.socket.remoteAddress || '').split(',').pop().trim().slice(0, 80);
const G = 864e5, Q15 = 9e5;
const quanti = (k, d) => q('SELECT count(*) n FROM tentativi WHERE chiave=? AND ts>?').get(k, Date.now() - d).n;
function bloccato(ip) {
  q('DELETE FROM tentativi WHERE ts<?').run(Date.now() - G); const n = quanti;
  return n(ip, Q15) >= 5 || n(ip, G) >= 25 || n('*', Q15) >= 30 || n('*', G) >= 150;
}
const sbagliato = ip => { q('INSERT INTO tentativi VALUES(?,?)').run(ip, Date.now()); q('INSERT INTO tentativi VALUES(?,?)').run('*', Date.now()); };

/* ---------- profili nuovi: chi non ha un PIN si presenta dall'ingresso, il responsabile conferma ---------- */
const MAX_ATTESA = 200; // i profili sono illimitati; c'è un tetto solo alle richieste non ancora confermate, contro chi ne manda a raffica
const inAttesa = () => q("SELECT id,nome,dove,quando FROM richieste WHERE stato='attesa' ORDER BY quando").all();
const pinRichiesto = pin => q("SELECT sale,hash FROM richieste WHERE stato='attesa' AND (cesto=? OR cesto IS NULL)").all(cesto(pin)).some(r => uguale(scrypt(pin, r.sale), r.hash));
const schedaNuova = nome => { const l = schede(), id = caso(9); scrivi('scheda', id, pulisci.scheda({ nome, colore: C.COLORI.find(c => !l.some(x => x.colore === c)) || C.COLORI[l.length % C.COLORI.length], ordine: l.reduce((a, x) => Math.max(a, x.ordine + 1), 0) }), Date.now(), 'capo'); return id; };
const pinFacile = p => /^(\d)\1{5}$|^(\d\d)\2\2$|^(\d{3})\3$/.test(p) || '01234567890'.includes(p) || '09876543210'.includes(p);

const vedute = new Map();
/* un profilo messo da parte non entra, ma il suo lavoro resta */
const daParte = id => !!id && !!q("SELECT json_extract(val,'$.archiviata') a FROM voci WHERE tipo='scheda' AND id=?").get(id)?.a;
function sessione(req) {
  const t = /^Bearer ([A-Za-z0-9_-]{40,60})$/.exec(req.headers.authorization || '')?.[1]; if (!t) return null;
  const k = sha(t), s = q('SELECT * FROM sessioni WHERE tok=?').get(k), ora = Date.now(); if (!s) return null;
  if (s.scade < ora || daParte(s.scheda)) { q('DELETE FROM sessioni WHERE tok=?').run(k); return null; }
  if (ora - (vedute.get(k) || 0) > 6e5) { vedute.set(k, ora); q('UPDATE sessioni SET vista=?,scade=max(scade,?) WHERE tok=?').run(ora, s.scade - s.creata > 2 * G ? ora + 180 * G : s.scade, k); }
  return s;
}

/* ---------- aggiornamenti in tempo reale ---------- */
const ascolto = new Map();
const avvisa = () => { const s = 'data: ' + meta('seq') + '\n\n'; for (const r of ascolto.keys()) r.write(s); };
setInterval(() => { for (const r of ascolto.keys()) r.write(': \n\n'); }, 2e4).unref();

/* ---------- sincronizzazione ---------- */
const accessoDi = id => JSON.parse(q("SELECT val FROM voci WHERE tipo='accesso' AND id=? AND val IS NOT NULL").get(id || '')?.val || 'null');
const areeDi = s => s.ruolo === 'capo' ? Object.keys(M.AREE) : (accessoDi(s.scheda)?.aree || []), guarda = s => s.ruolo !== 'capo' && !!accessoDi(s.scheda)?.guarda;
const cose = aree => aree.length ? Object.keys(M.DI).filter(c => M.DI[c].some(a => a === 'tutti' || aree.includes(a))) : ['nota']; // le voci che una persona può vedere
const puo = (s, tipo, id, val, vecchia) => s.ruolo === 'capo' || (tipo === 'mare' ? !guarda(s) && id !== 'conf' && [val?.cosa, vecchia?.scheda].filter(Boolean).every(c => cose(areeDi(s)).includes(c)) : ['chat', 'persona'].includes(tipo) && (val === null || val.scheda === s.scheda) && (!vecchia || vecchia.scheda === s.scheda) && (tipo !== 'persona' || id === s.scheda));
function sincronizza(s, b) {
  const chi = s.ruolo === 'capo' ? 'capo' : s.scheda, ora = Date.now(), fatti = [], rifiutati = []; let mosso = false; const chat = [];
  const cambi = Array.isArray(b.cambi) ? b.cambi.slice(0, 500) : [];
  if (cambi.length) insieme(() => {
    for (const c of cambi) {
      const no = m => rifiutati.push({ op: c?.op, perche: m });
      if (!c || typeof c.op !== 'string' || !TIPI.includes(c.tipo) || !ID.test(c.id || '')) { no('dato non valido'); continue; }
      const val = c.val === null ? null : c.val && typeof c.val === 'object' ? pulisci[c.tipo](c.val) : undefined;
      if (val === undefined || (val === null && c.val !== null)) { no('dato non valido'); continue; }
      const v = q('SELECT * FROM voci WHERE tipo=? AND id=?').get(c.tipo, c.id);
      if (c.tipo === 'mare' && val) { const p = JSON.parse(v?.val || 'null'); if ((c.id === 'conf') !== (val.cosa === 'conf') || (p && p.cosa !== val.cosa)) { no('dato non valido'); continue; } val.di = p?.di || chi; } // di = chi l'ha segnato la prima volta
      if (!puo(s, c.tipo, c.id, val, v)) { no('non hai il permesso'); continue; }
      if (c.tipo === 'chat' && v && val) { fatti.push(c.op); continue; }
      if (c.tipo === 'scheda' && val === null) for (const r of q('SELECT tipo,id FROM voci WHERE scheda=? AND tipo<>? AND val IS NOT NULL').all(c.id, 'scheda')) scrivi(r.tipo, r.id, null, ora, chi, true);
      if (c.tipo === 'scheda' && val === null) { q('DELETE FROM pin WHERE scheda=? AND scheda<>?').run(c.id, ''); q("DELETE FROM sessioni WHERE scheda=? AND ruolo='scheda'").run(c.id); I.dimentica(c.id); GR.dimentica(c.id); }
      if (scrivi(c.tipo, c.id, val, Math.min(ora, int(c.quando, 1e12, 1e13, ora)), chi)) { mosso = true; if (c.tipo === 'chat' && val) chat.push(val); }
      fatti.push(c.op);
    }
  });
  if (mosso) setImmediate(avvisa);
  for (const m of chat) setImmediate(avvisaChat, m, s.tok);
  // se cambia quello che una persona può vedere, il suo telefono rilegge tutto da capo: i dati arrivano, o spariscono
  const aree = areeDi(s), epoca = meta('epoca') + (s.ruolo === 'capo' ? '' : '~' + (aree.join('.') || '-') + (guarda(s) ? '~g' : '')), dopo = b.epoca === epoca ? int(b.dopo, 0, 1e15, 0) : 0;
  const righe = s.ruolo === 'capo' ? q('SELECT * FROM voci WHERE seq>? AND (? OR val IS NOT NULL) ORDER BY seq LIMIT 5000').all(dopo, dopo ? 1 : 0) : q("SELECT * FROM voci WHERE seq>? AND (? OR val IS NOT NULL) AND ((tipo<>'mare' AND scheda=?) OR tipo='chat' OR (tipo='persona' AND id='tutti') OR (tipo='mare' AND scheda IN (SELECT value FROM json_each(?)))) ORDER BY seq LIMIT 5000").all(dopo, dopo ? 1 : 0, s.scheda, JSON.stringify(cose(aree)));
  const pieno = righe.length === 5000;
  return { adesso: Date.now(), epoca, seq: pieno ? righe.at(-1).seq : +meta('seq'), altro: pieno, da: dopo, righe: righe.map(r => [r.tipo, r.id, r.val === null ? null : JSON.parse(r.val), r.quando]), fatti, rifiutati, v: VERSIONE, ruolo: s.ruolo, scheda: s.scheda, aree, guarda: guarda(s), conPin: s.ruolo === 'capo' ? q("SELECT scheda FROM pin WHERE scheda<>''").all().map(r => r.scheda) : [], nomi: nomiChat(), richieste: s.ruolo === 'capo' ? inAttesa() : [] };
}
const nomiChat = () => { const f = I.foto(); return { ...Object.fromEntries(schede().map(x => [x.id, [x.nome, x.colore, f[x.id] || '']])), capo: ['Responsabile', '#ffd400', f.capo || ''] }; };

/* ---------- copie giornaliere ---------- */
function copia(etichetta) {
  const nome = (etichetta || C.oggi()) + '.sqlite', f = path.join(DIR, 'copie', nome); if (fs.existsSync(f)) return nome;
  db.exec(`VACUUM INTO '${f.replaceAll("'", "''")}'`);
  const l = fs.readdirSync(path.join(DIR, 'copie')).filter(x => /^\d{4}-\d\d-\d\d\.sqlite$/.test(x)).sort(); for (const x of l.slice(0, -21)) fs.unlinkSync(path.join(DIR, 'copie', x));
  const m = fs.readdirSync(path.join(DIR, 'copie')).filter(x => /^prima-/.test(x)).sort(); for (const x of m.slice(0, -10)) fs.unlinkSync(path.join(DIR, 'copie', x));
  log('copia', nome); return nome;
}
const copie = () => fs.readdirSync(path.join(DIR, 'copie')).filter(x => x.endsWith('.sqlite')).sort();

/* ---------- avvisi sul telefono ---------- */
let VAPID = null;
if (webpush) { let k = meta('vapid'); if (!k) meta('vapid', k = JSON.stringify(webpush.generateVAPIDKeys())); VAPID = JSON.parse(k); webpush.setVapidDetails('https://' + (process.env.RAILWAY_PUBLIC_DOMAIN || 'dama-sea-trade.app'), VAPID.publicKey, VAPID.privateKey); }
const manda = (r, titolo, corpo, dove) => webpush && webpush.sendNotification(JSON.parse(r.sub), JSON.stringify({ titolo, corpo, dove }), { TTL: 6 * 3600 }).catch(e => { if (e.statusCode === 404 || e.statusCode === 410) q('DELETE FROM push WHERE ep=?').run(r.ep); else console.error('avviso non inviato', e.statusCode || e.message); });
const avvisaCapo = (titolo, corpo, dove) => { for (const r of q("SELECT p.* FROM push p JOIN sessioni s ON s.tok=p.tok WHERE s.ruolo='capo'").all()) manda(r, titolo, corpo, dove); };
function avvisaChat(m, tok) { const nome = nomiChat()[m.scheda]?.[0] || 'Responsabile'; for (const r of q(SESS).all()) if (r.tok !== tok && !GR.bloccati(uidDi({ ruolo: r.r, scheda: r.su })).includes(m.scheda)) manda(r, nome, m.testo.slice(0, 160), '#chat'); } // chi ha bloccato quella persona non riceve l'avviso
const SESS = "SELECT p.*, s.ruolo r, s.scheda su FROM push p JOIN sessioni s ON s.tok=p.tok", archivio = (...c) => Object.fromEntries(q("SELECT id,val FROM voci WHERE tipo='mare' AND val IS NOT NULL AND scheda IN (SELECT value FROM json_each(?))").all(JSON.stringify(c)).map(r => [r.id, JSON.parse(r.val)]));
const unaVolta = k => { if (q('SELECT 1 FROM avvisati WHERE k=?').get(k)) return false; q('INSERT INTO avvisati VALUES(?,?)').run(k, Date.now()); return true; };
/* il punto della giornata all'ora scelta da ognuno: solo le cose che quella persona può vedere */
function buongiorno() {
  if (!webpush) return; const g = C.oggi(), o = C.oraRoma(); let T;
  for (const r of q(SESS + ' WHERE p.ora IS NOT NULL').all()) {
    if (r.ultimo === g || o < r.ora) continue; q('UPDATE push SET ultimo=? WHERE ep=?').run(g, r.ep); if (C.min(o) - C.min(r.ora) > 60) continue;
    T ??= archivio(...Object.keys(M.DI)); const c = cose(areeDi({ ruolo: r.r, scheda: r.su })), l = M.daFare(Object.fromEntries(Object.entries(T).filter(([, v]) => c.includes(v.cosa))), g); if (l.length) manda(r, 'Oggi sul molo', l.slice(0, 5).map(x => x.breve).join(' · '), '#oggi');
  }
}
/* mezz'ora prima che apra un'asta: solo a chi l'ha chiesto e vede le aste */
function promemoriaAste() {
  if (!webpush) return; const g = C.oggi(), T = archivio('mercato', 'chiusura', 'lotto'), ch = A.di(T, 'chiusura'), ora = A.di(T, 'mercato').filter(m => { const s = A.statoMercato(m, ch, g); return s.s === 'dopo' && s.fra <= 30 && unaVolta('asta|' + g + '|' + m.id); }); if (!ora.length) return;
  const n = A.di(T, 'lotto').filter(x => x.giorno === g && x.stato === 'seguire').length, corpo = ora.map(m => m.nome + ' apre alle ' + m.da).join(', ') + (n ? '. ' + (n === 1 ? 'Un lotto' : n + ' lotti') + ' da battere.' : '.');
  for (const r of q(SESS + ' WHERE p.aste=1').all()) if (areeDi({ ruolo: r.r, scheda: r.su }).includes('aste')) manda(r, 'Asta tra poco', corpo, '#aste');
}
/* le note con un'ora suonano al momento giusto (e non più tardi di due ore dopo) */
function promemoriaNote() {
  if (!webpush) return; const g = C.oggi(), o = C.min(C.oraRoma());
  for (const n of A.di(archivio('nota'), 'nota')) { if (n.fatta || n.giorno !== g || !n.ora) continue; const d = o - C.min(n.ora); if (d < 0 || d > 120 || !unaVolta('nota|' + n.id + '|' + n.giorno + n.ora)) continue; for (const r of q(SESS + ' WHERE p.note=1').all()) manda(r, 'Da fare adesso', n.testo.slice(0, 160), '#note'); }
}

/* ---------- profilo: foto, PIN dimenticato, telefoni collegati (insieme.mjs è lo stesso in tutte le app Dama) ---------- */
let I, apparecchio;
const uidDi = s => s.ruolo === 'capo' ? 'capo' : s.scheda, nomeDi = uid => uid === 'capo' ? 'Responsabile' : schede().find(x => x.id === uid && !x.archiviata)?.nome || '';
const liscio = t => String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
function chiE(t) { // il nome scritto da chi non riesce a entrare: vale solo se indica una persona sola
  t = liscio(t); if (!t) return ''; if (/^(il |la )?(responsabile|capo|titolare)$/.test(t)) return 'capo';
  const l = schede().filter(x => !x.archiviata), solo = f => { const r = l.filter(f); return r.length === 1 ? r[0].id : ''; }; return solo(x => liscio(x.nome) === t) || solo(x => liscio(x.nome).split(' ')[0] === t);
}
const DI = uid => uid === 'capo' ? ["s.ruolo='capo'"] : ["s.ruolo='scheda' AND s.scheda=?", uid];
const sessioniDi = uid => { const [w, ...a] = DI(uid); return q('SELECT * FROM sessioni s WHERE s.scade>? AND ' + w).all(Date.now(), ...a).map(r => ({ h: r.tok, nome: r.nome, creata: r.creata, vista: r.vista })); };
const chiudi = tok => { q('DELETE FROM push WHERE tok=?').run(tok); q('DELETE FROM sessioni WHERE tok=?').run(tok); vedute.delete(tok); for (const [r, t] of ascolto) if (t === tok) { ascolto.delete(r); r.end(); } }; // via dall'elenco prima di chiudere: scrivere a un flusso chiuso ferma il server
const usato = (pin, scheda) => { const c = trova(pin); return !!(c && (c.scheda || '') !== scheda) || pinRichiesto(pin); };
const pinNo = (pin, scheda) => !pinOk(pin) ? 'Il PIN deve avere 6 cifre.' : pinFacile(pin) ? 'Questo PIN è troppo facile da indovinare: scegline un altro.' : usato(pin, scheda) ? 'Questo PIN non si può usare: scegline un altro.' : '';
const preparaInsieme = M => { apparecchio = M.apparecchio; I = M.insieme({ db, email: process.env.RESET_EMAIL, trova: chiE, nome: nomeDi, valido: (p, uid) => pinNo(p, uid === 'capo' ? '' : uid), sessioni: sessioniDi, chiudi,
  imposta: async (uid, p) => { salvaPin(uid === 'capo' ? '' : uid, p); for (const s of sessioniDi(uid)) chiudi(s.h); nuovaSeq(); avvisa(); },
  avvisa: (t, x) => avvisaCapo(t, x, '#dimenticati'), avvisaLui: (uid, t, x) => { const [w, ...a] = DI(uid); for (const r of q('SELECT p.* FROM push p JOIN sessioni s ON s.tok=p.tok WHERE ' + w).all(...a)) manda(r, t, x, '#oggi'); } }); };

/* ---------- pagine e file ---------- */
const TIPO = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8', svg: 'image/svg+xml', png: 'image/png', woff2: 'font/woff2', webmanifest: 'application/manifest+json; charset=utf-8', txt: 'text/plain; charset=utf-8', json: 'application/json; charset=utf-8', webp: 'image/webp', mjs: 'text/javascript; charset=utf-8', wasm: 'application/wasm', bin: 'application/octet-stream' };
const FILES = new Map();
(function leggi(d, base) { for (const f of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, f.name); if (f.isDirectory()) leggi(p, base + f.name + '/'); else if (/\.(wasm|bin)\.br$/.test(f.name)) { const b = fs.readFileSync(p); FILES.set(base + f.name.slice(0, -3), { p, n: b.length, h: sha(b), t: TIPO[f.name.split('.').at(-2)] }); } // i file grandi del riconoscitore stanno già compressi: si leggono dal disco quando servono, non restano in memoria
  else if (TIPO[f.name.split('.').pop()]) FILES.set(base + f.name, { b: fs.readFileSync(p), t: TIPO[f.name.split('.').pop()] }); } })(PUB, '/');
const VERSIONE = sha([...FILES].sort(([a], [b]) => a < b ? -1 : 1).map(([k, f]) => k + (f.h || sha(f.b))).join()).slice(0, 12);
for (const k of ['/index.html', '/sw.js']) { const f = FILES.get(k); if (f) f.b = Buffer.from(f.b.toString().replaceAll('__VERSIONE__', VERSIONE).replaceAll('__FILE__', JSON.stringify([...FILES.keys()].filter(x => !/^\/(sw\.js|index\.html|lib\/|pesci\/|pesce\/|agenti\/|img\/(definitivo|orizzontale|icona-(512|masch))|.*\.txt)/.test(x)).concat('/gruppo.js', '/gruppo.svg')))); }
for (const f of FILES.values()) { f.e = '"' + (f.h || sha(f.b)).slice(0, 20) + '"'; if (!f.p && /text|javascript|json|svg/.test(f.t)) { f.br = zlib.brotliCompressSync(f.b, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 9 } }); f.gz = zlib.gzipSync(f.b); } }
const SICURO = { 'X-Content-Type-Options': 'nosniff', 'X-Robots-Tag': 'noindex, nofollow', 'Cross-Origin-Opener-Policy': 'same-origin', 'Referrer-Policy': 'no-referrer', 'X-Frame-Options': 'DENY', 'Strict-Transport-Security': 'max-age=31536000', 'Permissions-Policy': 'camera=(), microphone=(), geolocation=(self)',
  'Content-Security-Policy': "default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; worker-src 'self'; connect-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; font-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'" };
function invia(req, res, f, stato = 200) {
  const h = { ...SICURO, 'Content-Type': f.t, ETag: f.e, 'Cache-Control': 'no-cache', Vary: 'Accept-Encoding' };
  if (req.headers['if-none-match'] === f.e) { res.writeHead(304, h); return res.end(); }
  const ae = req.headers['accept-encoding'] || ''; if (f.p) { const br = /\bbr\b/.test(ae); if (br) Object.assign(h, { 'Content-Encoding': 'br', 'Content-Length': f.n }); res.writeHead(stato, h); if (req.method === 'HEAD') return res.end(); const l = fs.createReadStream(f.p); l.on('error', () => res.destroy()); res.on('close', () => l.destroy()); return void (br ? l.pipe(res) : l.pipe(zlib.createBrotliDecompress()).pipe(res)); }
  let b = f.b; if (f.br && /\bbr\b/.test(ae)) { b = f.br; h['Content-Encoding'] = 'br'; } else if (f.gz && /\bgzip\b/.test(ae)) { b = f.gz; h['Content-Encoding'] = 'gzip'; }
  h['Content-Length'] = b.length; res.writeHead(stato, h); res.end(req.method === 'HEAD' ? undefined : b);
}
const json = (res, o, stato = 200) => { const b = Buffer.from(JSON.stringify(o)); res.writeHead(stato, { ...SICURO, 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'Content-Length': b.length }); res.end(b); };
const grezzo = (req, max) => new Promise((ok, no) => { let n = 0; const p = []; req.on('data', c => { n += c.length; if (n > max) { no(Object.assign(new Error('Foto troppo pesante.'), { stato: 413 })); req.destroy(); } else p.push(c); }); req.on('end', () => ok(Buffer.concat(p))); req.on('error', no); });
const corpo = (req, max = 2e6) => new Promise((ok, no) => { let n = 0; const p = []; req.on('data', c => { n += c.length; if (n > max) { no(Object.assign(new Error('troppo grande'), { stato: 413 })); req.destroy(); } else p.push(c); }); req.on('end', () => { try { const o = JSON.parse(Buffer.concat(p).toString() || '{}'); if (!o || typeof o !== 'object') throw 0; ok(o); } catch { no(Object.assign(new Error('richiesta non valida'), { stato: 400 })); } }); req.on('error', no); });

const API = {
  'POST /api/entra': { libero: true, async f(req, res) {
    const ip = ipDi(req), b = await corpo(req, 2000); if (bloccato(ip)) return json(res, { errore: 'Troppi tentativi. Riprova tra 15 minuti.' }, 429);
    const chi = pinOk(b.pin) ? trova(b.pin) : null; if (!chi) { sbagliato(ip); return json(res, { errore: 'PIN sbagliato.' }, 401); }
    if (daParte(chi.scheda)) return json(res, { errore: 'Il tuo profilo è stato messo da parte: parla con il responsabile.' }, 403);
    const tok = caso(), t = Date.now(); q('DELETE FROM sessioni WHERE scade<?').run(t); q('DELETE FROM tentativi WHERE chiave=?').run(ip);
    q('INSERT INTO sessioni VALUES(?,?,?,?,?,?,?)').run(sha(tok), chi.ruolo, chi.scheda, testo(b.nome, 60), t, t, t + (b.ricorda === false ? G / 2 : 180 * G)); I.accesso(uidDi(chi), sha(tok), testo(b.nome, 60) || apparecchio(req.headers['user-agent']), b.tel); json(res, { token: tok, ...chi });
  } },
  // chi non ha un profilo: nome e PIN scelti da lui. Un PIN già preso vale come un tentativo sbagliato, così non si può usare per indovinarli
  'POST /api/profilo': { libero: true, async f(req, res) {
    const ip = ipDi(req), b = await corpo(req, 2000), nome = testo(b.nome, 40).trim();
    if (bloccato(ip) || quanti('r:' + ip, G) >= 6 || quanti('r:*', G) >= 40) return json(res, { errore: 'Troppi tentativi. Riprova più tardi.' }, 429);
    if (nome.length < 2) return json(res, { errore: 'Scrivi il tuo nome.' }, 400); if (!pinOk(b.pin)) return json(res, { errore: 'Il PIN deve avere 6 cifre.' }, 400);
    if (pinFacile(b.pin)) return json(res, { errore: 'Questo PIN è troppo facile da indovinare: scegline un altro.' }, 400);
    if (inAttesa().length >= MAX_ATTESA) return json(res, { errore: 'Ci sono troppe richieste da confermare: parla con il responsabile.' }, 409);
    if (trova(b.pin) || pinRichiesto(b.pin)) { sbagliato(ip); return json(res, { errore: 'Questo PIN non si può usare: scegline un altro.' }, 409); }
    const chiave = caso(), sale = caso(12), t = Date.now(); for (const k of ['r:' + ip, 'r:*']) q('INSERT INTO tentativi VALUES(?,?)').run(k, t);
    q('INSERT INTO richieste(id,nome,sale,hash,chiave,dove,stato,quando,cesto) VALUES(?,?,?,?,?,?,?,?,?)').run(caso(9), nome, sale, scrypt(b.pin, sale), sha(chiave), testo(b.dove, 60), 'attesa', t, cesto(b.pin));
    nuovaSeq(); avvisa(); avvisaCapo('Nuovo profilo', nome + ' vuole entrare in Dama Sea Trade.', '#oggi'); json(res, { chiave });
  } },
  'POST /api/profilo/stato': { libero: true, async f(req, res) {
    const b = await corpo(req, 2000), r = typeof b.chiave === 'string' ? q('SELECT * FROM richieste WHERE chiave=?').get(sha(b.chiave)) : null; if (!r) return json(res, { stato: 'no' });
    if (b.annulla === true && r.stato === 'attesa') { q('DELETE FROM richieste WHERE id=?').run(r.id); nuovaSeq(); avvisa(); return json(res, { stato: 'no' }); }
    if (r.stato !== 'ok') return json(res, { stato: 'attesa' }); q('DELETE FROM richieste WHERE id=?').run(r.id); if (!schede().some(x => x.id === r.scheda)) return json(res, { stato: 'no' });
    const tok = caso(), t = Date.now(); q('INSERT INTO sessioni VALUES(?,?,?,?,?,?,?)').run(sha(tok), 'scheda', r.scheda, r.dove, t, t, t + 180 * G); I.accesso(r.scheda, sha(tok), r.dove, b.tel); json(res, { stato: 'ok', token: tok, ruolo: 'scheda', scheda: r.scheda });
  } },
  'POST /api/richieste': { capo: true, async f(req, res) {
    const b = await corpo(req, 2000), r = q("SELECT * FROM richieste WHERE id=? AND stato='attesa'").get(testo(b.id, 64)); if (!r) return json(res, { errore: 'Questa richiesta non c’è più.' }, 404);
    if (b.ok !== true) { q('DELETE FROM richieste WHERE id=?').run(r.id); nuovaSeq(); avvisa(); return json(res, { ok: 1 }); }
    const attive = schede().filter(x => !x.archiviata); let id = typeof b.scheda === 'string' ? b.scheda : '';
    if (id) { if (!attive.some(x => x.id === id)) return json(res, { errore: 'Profilo non trovato.' }, 404); if (q('SELECT 1 FROM pin WHERE scheda=?').get(id)) return json(res, { errore: 'Questo profilo ha già il suo PIN.' }, 409); }
    insieme(() => {
      if (!id) id = schedaNuova(r.nome); else nuovaSeq(); const acc = pulisci.accesso({ ...b, scheda: id }); if (acc) scrivi('accesso', id, acc, Date.now(), 'capo', true);
      q('INSERT OR REPLACE INTO pin(scheda,sale,hash,cesto) VALUES(?,?,?,?)').run(id, r.sale, r.hash, r.cesto); q("UPDATE richieste SET stato='ok',scheda=? WHERE id=?").run(id, r.id);
    });
    avvisa(); json(res, { ok: 1, scheda: id });
  } },
  // il responsabile crea quanti profili vuole: nome, PIN (anche dopo) e quali parti dell'app vede
  'POST /api/profili': { capo: true, async f(req, res) {
    const b = await corpo(req, 2000), nome = testo(b.nome, 40).trim(), pin = b.pin || ''; if (nome.length < 2) return json(res, { errore: 'Scrivi il nome.' }, 400);
    if (pin) { const no = pinNo(pin, null); if (no) return json(res, { errore: no }, usato(pin, null) ? 409 : 400); }
    const id = insieme(() => { const x = schedaNuova(nome); if (pin) salvaPin(x, pin); const acc = pulisci.accesso({ ...b, scheda: x }); if (acc) scrivi('accesso', x, acc, Date.now(), 'capo', true); return x; }); avvisa(); json(res, { ok: 1, scheda: id });
  } },
  'POST /api/esci': { async f(req, res, s) { q('DELETE FROM push WHERE tok=?').run(s.tok); q('DELETE FROM sessioni WHERE tok=?').run(s.tok); json(res, { ok: 1 }); } },
  'POST /api/sinc': { async f(req, res, s) { json(res, sincronizza(s, await corpo(req))); } },
  'GET /api/eventi': { async f(req, res, s) { res.writeHead(200, { ...SICURO, 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store', 'X-Accel-Buffering': 'no' }); res.write('data: ' + meta('seq') + '\n\n'); ascolto.set(res, s.tok); req.on('close', () => ascolto.delete(res)); } },
  // ognuno cambia il suo PIN, scrivendo prima quello di adesso
  'POST /api/pin/mio': { async f(req, res, s) {
    const ip = ipDi(req), b = await corpo(req, 2000), mia = s.ruolo === 'capo' ? '' : s.scheda; if (bloccato(ip)) return json(res, { errore: 'Troppi tentativi. Riprova tra 15 minuti.' }, 429);
    const c = pinOk(b.vecchio) ? trova(b.vecchio) : null; if (!c || uidDi(c) !== uidDi(s)) { sbagliato(ip); return json(res, { errore: 'Il PIN di adesso è sbagliato.' }, 401); }
    const no = pinNo(b.nuovo, mia); if (no) { if (pinOk(b.nuovo) && !pinFacile(b.nuovo)) sbagliato(ip); return json(res, { errore: no }, 400); }
    salvaPin(mia, b.nuovo); for (const x of sessioniDi(uidDi(s))) if (x.h !== s.tok) chiudi(x.h); json(res, { ok: 1 });
  } },
  // foto già ritagliata dal telefono; senza niente dentro la toglie. Il responsabile può mettere anche quella di una scheda
  'POST /api/foto': { async f(req, res, s) {
    const di = new URL(req.url, 'http://x').searchParams.get('di') || uidDi(s), b = await grezzo(req, 5e5); if (di !== uidDi(s) && (s.ruolo !== 'capo' || !schede().some(x => x.id === di))) return json(res, { errore: 'Puoi cambiare solo la tua foto.' }, 403);
    const foto = b.length ? I.mettiFoto(di, b) : I.togliFoto(di); nuovaSeq(); avvisa(); json(res, { ok: 1, foto });
  } },
  // la persona elimina il suo profilo: spariscono nome, PIN, foto, telefoni, avvisi e messaggi. Il lavoro fatto resta all'azienda, senza il suo nome
  'POST /api/elimina': { async f(req, res, s) {
    const ip = ipDi(req), b = await corpo(req, 2000); if (bloccato(ip)) return json(res, { errore: 'Troppi tentativi. Riprova tra 15 minuti.' }, 429); const c = pinOk(b.pin) ? trova(b.pin) : null; if (!c || uidDi(c) !== uidDi(s)) { sbagliato(ip); return json(res, { errore: 'PIN sbagliato.' }, 401); }
    if (s.ruolo === 'capo') return json(res, { errore: 'Il responsabile non può eliminarsi: per cancellare tutto usa Altro, Copie e dati, «Ricomincia da zero».' }, 409); const id = s.scheda;
    insieme(() => { for (const r of q("SELECT tipo,id FROM voci WHERE scheda=? AND tipo IN ('chat','persona','accesso') AND val IS NOT NULL").all(id)) scrivi(r.tipo, r.id, null, Date.now(), 'capo', true); scrivi('scheda', id, null, Date.now(), 'capo', true); q("UPDATE storia SET prima=NULL,dopo=NULL WHERE tipo='scheda' AND id=?").run(id); q('DELETE FROM pin WHERE scheda=?').run(id); });
    I.dimentica(id); GR.dimentica(id); for (const x of sessioniDi(id)) chiudi(x.h); avvisa(); json(res, { ok: 1 });
  } },
  'POST /api/pin': { capo: true, async f(req, res, s) {
    const b = await corpo(req, 2000); if (typeof b.scheda !== 'string') return json(res, { errore: 'Scheda mancante.' }, 400);
    if (b.scheda && !schede().some(x => x.id === b.scheda)) return json(res, { errore: 'Profilo non trovato.' }, 404);
    if (b.pin === null && b.scheda) { q('DELETE FROM pin WHERE scheda=?').run(b.scheda); q("DELETE FROM sessioni WHERE scheda=? AND ruolo='scheda'").run(b.scheda); return json(res, { ok: 1 }); }
    if (!pinOk(b.pin)) return json(res, { errore: 'Il PIN deve avere 6 cifre.' }, 400); if (pinFacile(b.pin)) return json(res, { errore: 'Questo PIN è troppo facile da indovinare: scegline un altro.' }, 400);
    const c = trova(b.pin); if ((c && (c.scheda || '') !== b.scheda) || pinRichiesto(b.pin)) return json(res, { errore: 'Questo PIN è già usato: scegline un altro.' }, 409);
    salvaPin(b.scheda, b.pin); if (b.scheda) q("DELETE FROM sessioni WHERE scheda=? AND ruolo='scheda'").run(b.scheda); else q("DELETE FROM sessioni WHERE ruolo='capo' AND tok<>?").run(s.tok);
    json(res, { ok: 1 });
  } },
  'GET /api/accessi': { capo: true, async f(req, res, s) { json(res, { io: s.tok.slice(0, 16), lista: q('SELECT * FROM sessioni WHERE scade>? ORDER BY vista DESC LIMIT 400').all(Date.now()).map(r => ({ id: r.tok.slice(0, 16), ruolo: r.ruolo, scheda: r.scheda, nome: r.nome, creata: r.creata, vista: r.vista })) }); } },
  'POST /api/accessi': { capo: true, async f(req, res) { const b = await corpo(req, 2000); if (!/^[0-9a-f]{16}$/.test(b.id || '')) return json(res, { errore: 'Accesso non trovato.' }, 400); q('DELETE FROM push WHERE substr(tok,1,16)=?').run(b.id); q('DELETE FROM sessioni WHERE substr(tok,1,16)=?').run(b.id); json(res, { ok: 1 }); } },
  'GET /api/storia': { capo: true, async f(req, res) { json(res, { lista: q('SELECT * FROM storia ORDER BY n DESC LIMIT 150').all().map(r => ({ ...r, prima: r.prima && JSON.parse(r.prima), dopo: r.dopo && JSON.parse(r.dopo) })) }); } },
  'POST /api/ripristina': { capo: true, async f(req, res) {
    const b = await corpo(req, 2000), r = q('SELECT * FROM storia WHERE n=?').get(int(b.n, 1, 1e12, 0)); if (!r) return json(res, { errore: 'Modifica non trovata.' }, 404);
        insieme(() => scrivi(r.tipo, r.id, r.prima && JSON.parse(r.prima), Date.now(), 'capo', true)); avvisa(); json(res, { ok: 1 });
  } },
  'GET /api/copia': { capo: true, async f(req, res) { json(res, { app: 'Dama Sea Trade', formato: 1, data: new Date().toISOString(), voci: q('SELECT tipo,id,val,quando FROM voci WHERE val IS NOT NULL').all().map(r => ({ ...r, val: JSON.parse(r.val) })) }); } },
  'POST /api/importa': { capo: true, async f(req, res) {
    const b = await corpo(req, 2e7); if (b.app !== 'Dama Sea Trade' || !Array.isArray(b.voci)) return json(res, { errore: 'Non è una copia di Dama Sea Trade.' }, 400);
    copia('prima-importa-' + Date.now()); let n = 0, no = 0; const ora = Date.now();
    insieme(() => { for (const r of b.voci.slice(0, 200000)) { const v = r && TIPI.includes(r.tipo) && ID.test(r.id || '') && r.val ? pulisci[r.tipo](r.val) : null; if (v) { scrivi(r.tipo, r.id, v, ora, 'copia', true); n++; } else no++; } }); avvisa(); json(res, { ok: 1, n, no });
  } },
  'POST /api/svuota': { capo: true, async f(req, res, s) {
    const ip = ipDi(req), b = await corpo(req, 2000); if (bloccato(ip)) return json(res, { errore: 'Troppi tentativi. Riprova tra 15 minuti.' }, 429);
    if (!pinOk(b.pin) || trova(b.pin)?.ruolo !== 'capo') { sbagliato(ip); return json(res, { errore: 'PIN sbagliato.' }, 401); }
    const tipi = { lavoro: ['mare'], chat: ['chat'], tutto: TIPI }[b.cosa]; if (!tipi) return json(res, { errore: 'Scelta non valida.' }, 400);
    const c = copia('prima-svuota-' + Date.now()); let n = 0;
    insieme(() => { for (const t of tipi) for (const r of q('SELECT id FROM voci WHERE tipo=? AND val IS NOT NULL').all(t)) { q('UPDATE voci SET val=NULL,quando=?,seq=? WHERE tipo=? AND id=?').run(Date.now(), nuovaSeq(), t, r.id); n++; } if (b.cosa === 'tutto') { q('DELETE FROM richieste').run(); q("DELETE FROM pin WHERE scheda<>''").run(); q("DELETE FROM sessioni WHERE ruolo='scheda'").run(); } q('DELETE FROM storia').run(); });
    log('svuotato', b.cosa, n); avvisa(); json(res, { ok: 1, n, copia: c });
  } },
  /* la foto di un pesce, con la risposta di Claude, ChatGPT o Gemini (occhio.mjs). La foto non si salva; prima serve il permesso della persona, come per ogni uso dell'AI */
  'GET /api/pesce': { async f(req, res, s) { json(res, vediOcchio(s)); } },
  'POST /api/pesce/chiave': { capo: true, async f(req, res, s) { const b = await corpo(req, 2000); if (b.primo !== undefined) OC.primo(b.primo); else await OC.scrivi(b.chi, b.chiave === undefined ? '' : b.chiave); json(res, vediOcchio(s)); } },
  'POST /api/pesce/foto': { async f(req, res, s) {
    const b = await corpo(req, 2e6), io = uidDi(s), foto = (Array.isArray(b.foto) ? b.foto : []).slice(0, 3); if (!GR.consenso(io, 'ai')) return json(res, { errore: 'Prima serve il tuo permesso per mandare la foto.', permesso: 1 }, 403);
    if (!foto.length || !foto.every(x => typeof x === 'string' && x.length < 9e5 && /^[A-Za-z0-9+/]+={0,2}$/.test(x) && Buffer.from(x.slice(0, 8), 'base64').subarray(0, 3).equals(Buffer.from([255, 216, 255])))) return json(res, { errore: 'Questa foto non si legge: scattane un’altra.' }, 400);
    if (!OC.pronto()) return json(res, { errore: 'La risposta completa non è ancora accesa: il responsabile deve scrivere una chiave.' }, 409); if (quantiOcchi(io) >= OCCHI.uno || quantiOcchi('*') >= OCCHI.tutti) return json(res, { errore: 'Per oggi le foto con risposta completa sono finite: il riconoscimento sul telefono continua a funzionare.' }, 429); if (inOcchio >= 4) return json(res, { errore: 'Ci sono già altre foto in esame: riprova tra qualche secondo.' }, 429);
    for (const k of [io, '*']) q('INSERT INTO tentativi VALUES(?,?)').run('occhio:' + k, Date.now()); inOcchio++;
    // la risposta può volere mezzo minuto: uno spazio ogni tanto tiene aperto il collegamento del telefono, e in JSON gli spazi non contano
    res.writeHead(200, { ...SICURO, 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Accel-Buffering': 'no' }); res.write(' '); const vivo = setInterval(() => res.write(' '), 7000);
    let o; try { o = { ok: 1, risposta: await OC.guarda({ foto, ipotesi: Array.isArray(b.ipotesi) ? b.ipotesi.filter(x => typeof x === 'string') : [], nota: testo(b.nota, 200).trim() }), resta: Math.max(0, OCCHI.uno - quantiOcchi(io)) }; } catch (e) { if (!e.stato) { errori.push(Date.now()); console.error('occhio', e.message); } o = { errore: e.stato ? e.message : 'Non ha funzionato: riprova.' }; } finally { clearInterval(vivo); inOcchio--; } res.end(JSON.stringify(o));
  } },
  'GET /api/push': { async f(req, res) { json(res, { chiave: VAPID?.publicKey || null }); } },
  'POST /api/push': { async f(req, res, s) {
    const b = await corpo(req, 8000), ep = b.sub?.endpoint; if (typeof ep !== 'string' || !/^https:\/\//.test(ep) || ep.length > 1000) return json(res, { errore: 'Telefono non riconosciuto.' }, 400);
    if (b.togli) { q('DELETE FROM push WHERE ep=?').run(ep); return json(res, { ok: 1 }); }
    q('INSERT OR REPLACE INTO push(ep,sub,tok,ora,ultimo,aste,note) VALUES(?,?,?,?,?,?,?)').run(ep, JSON.stringify(b.sub), s.tok, C.okOra(b.ora) ? b.ora : null, C.okOra(b.ora) && C.oraRoma() >= b.ora ? C.oggi() : null, b.aste === true ? 1 : 0, b.note === false ? 0 : 1);
    if (b.prova) manda({ ep, sub: JSON.stringify(b.sub) }, 'Dama Sea Trade', 'Avvisi attivi su questo telefono.', '#oggi'); json(res, { ok: 1 });
  } }
};
const OCCHI = { uno: 40, tutti: 150 }; let OC, inOcchio = 0; // quante foto al giorno con la risposta completa: per persona e in tutto, così nessuno consuma il credito degli altri
const quantiOcchi = k => quanti('occhio:' + k, G), vediOcchio = s => ({ pronto: OC.pronto(), chi: OC.chi(), resta: Math.max(0, OCCHI.uno - quantiOcchi(uidDi(s))), ...(s.ruolo === 'capo' && OC.stato()) });
const chiaveUffici = () => { try { const c = k => JSON.parse(q('SELECT dati FROM ag_conf WHERE id=?').get(k)?.dati || '{}'); return c('g:ai').si ? c('g:chiave').k || process.env.GEMINI_API_KEY || '' : ''; } catch { return ''; } }; // la chiave Gemini degli uffici vale anche per le foto, se il responsabile l'ha accesa
const errori = []; // istanti degli errori: ai cruscotti va solo il numero
const conta = c => q("SELECT count(*) n FROM voci WHERE tipo='mare' AND scheda=? AND val IS NOT NULL").get(c).n;
/* quante cose sono successe nell'app: solo numeri, mai nomi o importi */
const numeri = () => { const g = C.oggi(); return [['Lotti', conta('lotto')], ['Lotti di oggi', q("SELECT count(*) n FROM voci WHERE tipo='mare' AND scheda='lotto' AND val IS NOT NULL AND json_extract(val,'$.giorno')=?").get(g).n], ['Righe d’ordine', conta('richiesta')], ['Ordini aperti', q("SELECT count(*) n FROM voci WHERE tipo='mare' AND scheda='richiesta' AND val IS NOT NULL AND json_extract(val,'$.chiusa')=0").get().n], ['Contatti', conta('contatto')], ['Prezzi', conta('prezzo')], ['Movimenti', conta('movimento')], ['Mercati', conta('mercato')]]; };
// Il controllo pubblico legge l'indice dell'archivio e la versione della sincronizzazione.
// Non apre gli ordini. La presenza di un telefono connesso non è necessaria.
const avviato = new Date(Date.now() - process.uptime() * 1000).toISOString();
function salute() {
  let archivio = false, copieDisponibili = null, ultima = null;
  try {
    const seq = meta('seq'), max = q('SELECT max(seq) n FROM voci').get().n;
    archivio = fs.existsSync(FILE) && !!meta('epoca') && seq !== null && /^\d+$/.test(seq) &&
      Number.isSafeInteger(Number(seq)) && (max === null || max <= Number(seq));
  } catch { archivio = false; }
  try {
    const lista = copie();
    copieDisponibili = lista.length;
    ultima = lista.filter(x => /^\d/.test(x)).at(-1)?.slice(0, 10) || null;
  } catch { /* Il controllo delle copie è distinto dalla disponibilità dell'archivio. */ }
  return { ok: archivio, app: 'Dama Sea Trade', release: RELEASE, versione: VERSIONE, avviato,
    archivio, cloud: archivio, syncSeconds: PASSO_CLOUD / 1000,
    errori24h: errori.filter(t => t > Date.now() - G).length, copie: copieDisponibili, ultimaCopia: ultima };
}
const cartellino = () => ({ ...salute(), indirizzo: I.indirizzi().vero, sincronia: 'in tempo reale e ogni ' + PASSO_CLOUD / 1000 + ' secondi ad app aperta', profili: schede().filter(x => !x.archiviata).length, maxProfili: 0, attivi24h: q('SELECT count(*) n FROM sessioni WHERE vista>?').get(Date.now() - G).n, ultimaAttivita: q('SELECT max(ts) t FROM storia').get().t || 0, fa: numeri(), scudo: SC.conto() });
const stato = () => { const { fa, scudo, ...x } = cartellino(); return { ...x, pin: !!q("SELECT 1 FROM pin WHERE scheda=''").get() || /^[0-9a-f]{64}$/i.test(process.env.DAMA_PIN_HASH || ''), adesso: new Date().toISOString(), accesoDa: Math.round(process.uptime()), profiliDaConfermare: inAttesa().length, ...Object.fromEntries(fa), messaggi: q("SELECT count(*) n FROM voci WHERE tipo='chat' AND val IS NOT NULL").get().n, dispositivi: q('SELECT count(*) n FROM sessioni WHERE scade>?').get(Date.now()).n, avvisi: q('SELECT count(*) n FROM push').get().n, archivioKB: Math.round(fs.statSync(FILE).size / 1024), pinErrati24h: q("SELECT count(*) n FROM tentativi WHERE chiave='*'").get().n }; };

let SC, GR; // scudo contro le raffiche di richieste e parte di Dama Group: scudo.mjs e gruppo.mjs sono uguali in tutte le app
function preparaGruppo(S, GG, T) {
  SC = S.scudo({ nome: 'Dama Sea Trade', gettone: leggi => /^Bearer ([A-Za-z0-9_-]{40,60})$/.exec(leggi('authorization') || '')?.[1] || '', persona: t => { const s = q('SELECT ruolo,scheda FROM sessioni WHERE tok=? AND scade>?').get(sha(t), Date.now()); return s ? uidDi(s) : null; }, flussi: /^\/api\/eventi$/, pesanti: /^\/api\/(entra|profilo|pin|svuota|insieme\/|pesce\/)/, corpi: [[/^\/api\/importa$/, 2e7], [/./, 2e6]], avvisa: () => avvisaCapo('Troppe richieste', 'Lo scudo sta fermando un attacco: l’app resta aperta.', '#oggi') });
  GR = GG.gruppo({ app: 'seatrade', nome: 'Dama Sea Trade', db, chiave: process.env.GRUPPO_KEY || '', dati: cartellino, copia: async () => copia('prima-gruppo-' + Date.now()), scudo: SC, archivi: [FILE], cartella: DIR, avvisa: (t, x) => avvisaCapo(t, x, '#oggi'), avvisaLui: (uid, t, x) => { const [w, ...a] = DI(uid); for (const r of q('SELECT p.* FROM push p JOIN sessioni s ON s.tok=p.tok WHERE ' + w).all(...a)) manda(r, t, x, '#oggi'); }, novita: () => { nuovaSeq(); avvisa(); }, testi: T });
}

/* ---------- agenti: quattro persone nei loro uffici. agenti.mjs è lo stesso in tutte le app Dama, agenti-squadra.mjs è di questa ---------- */
let AG;
const preparaAgenti = (motore, mia) => { AG = motore.agenti({ db, app: 'seatrade', nome: 'Dama Sea Trade', colore: ['#0b4dff', '#ffffff'], gruppo: process.env.GRUPPO_KEY || '', chiave: () => process.env.GEMINI_API_KEY || '', cambia: avvisa, avvisa: (t, x, dove) => avvisaCapo(t, x, dove),
  squadra: mia.squadra({ M, A, oggi: () => C.oggi(), T: () => archivio(...Object.keys(M.DI)), scrivi(id, v, chi) { const p = v && pulisci.mare(v); if (v && !p) throw Object.assign(new Error('Questa voce non è valida.'), { stato: 400 }); insieme(() => scrivi('mare', id, p, Date.now(), 'agente:' + chi, true)); avvisa(); } }) }); };
async function uffici(req, res, u) {
  if (req.method === 'POST' && u.pathname !== '/api/agenti/gruppo' && req.headers['sec-fetch-site'] && !['same-origin', 'none'].includes(req.headers['sec-fetch-site'])) return json(res, { errore: 'Origine non ammessa.' }, 403);
  const s = sessione(req), r = await AG.rispondi({ metodo: req.method, via: u.pathname, ip: ipDi(req), cerca: u.searchParams, corpo: () => corpo(req, 2e4), chi: s && { uid: uidDi(s), nome: nomeDi(uidDi(s)), capo: s.ruolo === 'capo' }, testa: n => req.headers[n.toLowerCase()] || '' }); json(res, r.corpo, r.stato);
}

async function gestisci(req, res) {
  const u = new URL(req.url, 'http://x'), p = u.pathname;
  if (p === '/health') { const esito = salute(); return json(res, esito, esito.ok ? 200 : 503); }
  if (SC.node(req, res)) return; // troppe richieste: ha già risposto lo scudo
  if (p === '/api/versione') return json(res, { v: VERSIONE });
  if (p === '/api/stato') return process.env.STATUS_KEY && uguale(sha(u.searchParams.get('k') || ''), sha(process.env.STATUS_KEY)) ? json(res, stato()) : json(res, { errore: 'Chiave non valida.' }, 403);
  if (p === '/api/centrale') { const k = process.env.CENTRALE_KEY || '', b = String(req.headers.authorization || '').replace(/^Bearer /, ''); return k.length >= 24 && uguale(sha(b), sha(k)) ? json(res, cartellino()) : json(res, { errore: 'Non trovato.' }, 404); }
  if (GR.mia(p)) { const s = sessione(req); if (await GR.node(req, res, { chi: s && { uid: uidDi(s), nome: nomeDi(uidDi(s)) }, ip: ipDi(req) })) return; }
  if (p === '/api/agenti' || p.startsWith('/api/agenti/')) return uffici(req, res, u);
  const a = API[req.method + ' ' + p], comune = p === '/api/insieme' || p.startsWith('/api/insieme/');
  if ((a || comune) && req.headers['sec-fetch-site'] && !['same-origin', 'none'].includes(req.headers['sec-fetch-site'])) return json(res, { errore: 'Origine non ammessa.' }, 403);
  if (comune) { const s = sessione(req), r = await I.rispondi(p, req.method, req.method === 'POST' ? await corpo(req, 4000) : null, s && { uid: uidDi(s), h: s.tok, capo: s.ruolo === 'capo' }, ipDi(req), req.headers.host); return r ? json(res, r) : json(res, { errore: 'Non trovato.' }, 404); }
  if (a) {
    const s = a.libero ? null : sessione(req); if (!a.libero && !s) return json(res, { errore: 'Accesso scaduto.', esci: 1 }, 401);
    if (a.capo && s.ruolo !== 'capo') return json(res, { errore: 'Solo il responsabile può farlo.' }, 403);
    return a.f(req, res, s);
  }
  if (p.startsWith('/api/')) return json(res, { errore: 'Non trovato.' }, 404);
  if (req.method !== 'GET' && req.method !== 'HEAD') return json(res, { errore: 'Metodo non ammesso.' }, 405);
  if (p === '/' || p === '/index.html') return invia(req, res, FILES.get('/index.html'));
  if (p.startsWith('/foto/')) { const d = I.leggiFoto(p); if (!d) return json(res, { errore: 'Foto non trovata.' }, 404); res.writeHead(200, { ...SICURO, 'Content-Type': 'image/jpeg', 'Content-Length': d.length, 'Cache-Control': 'private, max-age=31536000, immutable' }); return res.end(req.method === 'HEAD' ? undefined : d); }
  const f = FILES.get(p); if (f) return invia(req, res, f);
  res.writeHead(302, { Location: '/' }); res.end();
}

(async () => {
  C = await import('./public/js/calcoli.js'); A = await import('./public/js/aste.js'); M = await import('./public/js/commercio.js'); preparaInsieme(await import('./insieme.mjs'));
  // Solo l'impronta di un codice generato dal proprietario, mai il PIN. L'app
  // applica la scadenza, i limiti e l'uso singolo del recupero già previsto.
  const recupero = process.env.DAMA_RECUPERO_HASH;
  delete process.env.DAMA_RECUPERO_HASH;
  if (recupero && I.emergenza('capo', recupero)) log('Avviato recupero monouso del responsabile');
  preparaGruppo(await import('./scudo.mjs'), await import('./gruppo.mjs'), (await import('./gruppo-testi.mjs')).default); preparaAgenti(await import('./agenti.mjs'), await import('./agenti-squadra.mjs')); OC = (await import('./occhio.mjs')).occhio({ meta, riserva: chiaveUffici, sapere: { ...await import('./public/js/schede.js'), PESCI: (await import('./public/js/catalogo.js')).PESCI } }); primaVolta(); try { copia(); } catch (e) { console.error('copia', e.message); }
  const srv = http.createServer((req, res) => gestisci(req, res).catch(e => { if (!e.stato) { errori.push(Date.now()); if (errori.length > 500) errori.splice(0, 100); console.error(req.method, req.url.split('?')[0], e); } if (!res.headersSent) json(res, { errore: e.stato ? e.message : 'Errore del server.' }, e.stato || 500); else res.end(); }));
  srv.keepAliveTimeout = 65e3; srv.listen(PORTA, () => log('Dama Sea Trade', RELEASE, 'sulla porta', PORTA, 'versione', VERSIONE));
  setInterval(() => { try { copia(); buongiorno(); promemoriaAste(); promemoriaNote(); q('DELETE FROM avvisati WHERE ts<?').run(Date.now() - 9 * G); q('DELETE FROM storia WHERE ts<?').run(Date.now() - 400 * G); q('DELETE FROM richieste WHERE quando<?').run(Date.now() - 30 * G); } catch (e) { console.error('giro', e.message); } }, 6e4).unref();
  for (const s of ['SIGTERM', 'SIGINT']) process.on(s, () => { for (const r of ascolto.keys()) r.end(); srv.close(() => { try { db.exec('PRAGMA wal_checkpoint(TRUNCATE)'); db.close(); } catch {} process.exit(0); }); setTimeout(() => process.exit(0), 3000).unref(); });
})();
