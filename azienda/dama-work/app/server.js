'use strict';
/* Dama Work: server (accessi, archivio, sincronizzazione, copie, promemoria). Node 24, SQLite. */
const http = require('node:http'), fs = require('node:fs'), path = require('node:path'), crypto = require('node:crypto'), zlib = require('node:zlib');
const { DatabaseSync } = require('node:sqlite');
const { PASSO_CLOUD } = require('./public/js/intervallo.js');
let webpush = null; try { webpush = require('web-push'); } catch { console.error('web-push non installato: niente promemoria'); }

const RELEASE = '1.1 definitiva', PORTA = +process.env.PORT || 8090, DIR = process.env.DATA_DIR || path.join(__dirname, 'dati'), PUB = path.join(__dirname, 'public');
fs.mkdirSync(path.join(DIR, 'copie'), { recursive: true });
const FILE = path.join(DIR, 'damawork.sqlite'), db = new DatabaseSync(FILE);
db.exec(`PRAGMA journal_mode=WAL; PRAGMA synchronous=NORMAL; PRAGMA busy_timeout=4000;
CREATE TABLE IF NOT EXISTS voci(tipo TEXT NOT NULL,id TEXT NOT NULL,scheda TEXT NOT NULL,val TEXT,quando INTEGER NOT NULL,seq INTEGER NOT NULL,PRIMARY KEY(tipo,id));
CREATE INDEX IF NOT EXISTS voci_seq ON voci(seq);
CREATE TABLE IF NOT EXISTS storia(n INTEGER PRIMARY KEY AUTOINCREMENT,tipo TEXT,id TEXT,scheda TEXT,prima TEXT,dopo TEXT,chi TEXT,ts INTEGER);
CREATE TABLE IF NOT EXISTS sessioni(tok TEXT PRIMARY KEY,ruolo TEXT NOT NULL,scheda TEXT,nome TEXT,creata INTEGER,vista INTEGER,scade INTEGER);
CREATE TABLE IF NOT EXISTS pin(scheda TEXT PRIMARY KEY,sale TEXT NOT NULL,hash TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS tentativi(chiave TEXT NOT NULL,ts INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS richieste(id TEXT PRIMARY KEY,nome TEXT NOT NULL,sale TEXT NOT NULL,hash TEXT NOT NULL,chiave TEXT NOT NULL UNIQUE,dove TEXT,stato TEXT NOT NULL,scheda TEXT,quando INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS push(ep TEXT PRIMARY KEY,sub TEXT NOT NULL,tok TEXT,scheda TEXT,ora TEXT,ultimo TEXT);
CREATE TABLE IF NOT EXISTS meta(k TEXT PRIMARY KEY,v TEXT);`);
for (const t of ['pin', 'richieste']) if (!db.prepare(`SELECT 1 FROM pragma_table_info('${t}') WHERE name='cesto'`).get()) db.exec(`ALTER TABLE ${t} ADD COLUMN cesto INTEGER`);
if (!db.prepare("SELECT 1 FROM pragma_table_info('push') WHERE name='aste'").get()) db.exec('ALTER TABLE push ADD COLUMN aste INTEGER'); // 1 = avvisa mezz'ora prima delle aste
const pronte = new Map(), q = s => { let p = pronte.get(s); if (!p) pronte.set(s, p = db.prepare(s)); return p; };
const meta = (k, v) => { if (v === undefined) return q('SELECT v FROM meta WHERE k=?').get(k)?.v ?? null; q('INSERT OR REPLACE INTO meta(k,v) VALUES(?,?)').run(k, String(v)); return v; };
const insieme = f => { db.exec('BEGIN IMMEDIATE'); try { const r = f(); db.exec('COMMIT'); return r; } catch (e) { db.exec('ROLLBACK'); throw e; } };
const sha = s => crypto.createHash('sha256').update(s).digest('hex'), caso = (n = 32) => crypto.randomBytes(n).toString('base64url');
if (!meta('epoca')) meta('epoca', caso(9));
if (!meta('seq')) meta('seq', 0);
if (!meta('pepe')) meta('pepe', caso());
const nuovaSeq = () => +meta('seq', +meta('seq') + 1);
const log = (...a) => console.log(new Date().toISOString().slice(0, 19), ...a);

/* ---------- regole di validità ---------- */
let Voc, VOC; // messaggi vocali della chat (vocali.mjs è lo stesso in tutte le app Dama)
let C, A; // calcoli condivisi con l'app: ore (calcoli.js) e aste (aste.js)
const ID = /^[A-Za-z0-9_-]{1,64}$/, testo = (v, n) => typeof v === 'string' ? v.replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, '').slice(0, n) : '', int = (v, a, b, d) => Number.isInteger(v) && v >= a && v <= b ? v : d;
const TIPI = ['scheda', 'turno', 'timbro', 'kg', 'chat', 'gruppo', 'persona', 'accesso', 'ittico'];
const HEX = /^#[0-9a-f]{6}$/i;
const perc = v => typeof v === 'number' && v >= 0 && v <= 500 ? Math.round(v * 100) / 100 : 0;
const pulisci = {
  scheda(v) {
    const nome = testo(v.nome, 40).trim(); if (!nome) return null;
    const regole = (Array.isArray(v.regole) ? v.regole : []).slice(0, 60).filter(r => r && /^\d{4}-\d\d$/.test(r.dal)).map(r => ({
      dal: r.dal, tipo: ['settimana', 'giornata', 'libero'].includes(r.tipo) ? r.tipo : 'settimana', oreSett: int(r.oreSett, 0, 10080, 2400), giorniSett: int(r.giorniSett, 1, 7, 5), notteDa: int(r.notteDa, 0, 1439, 1320), notteA: int(r.notteA, 0, 1439, 300),
      paga: { modo: ['no', 'ora', 'giorno', 'mese'].includes(r.paga?.modo) ? r.paga.modo : 'no', base: int(r.paga?.base, 0, 1e8, 0), extra: perc(r.paga?.extra), notte: perc(r.paga?.notte), festivo: perc(r.paga?.festivo), oraExtra: int(r.paga?.oraExtra, 0, 1e7, 0) }
    }));
    return { nome, azienda: testo(v.azienda, 80).trim(), contratto: testo(v.contratto, 160).trim(), note: testo(v.note, 1000), colore: /^#[0-9a-f]{6}$/i.test(v.colore) ? v.colore.toLowerCase() : '#ff7a1a', ordine: int(v.ordine, 0, 9999, 0), archiviata: v.archiviata === true, regole,
      preferiti: (Array.isArray(v.preferiti) ? v.preferiti : []).slice(0, 12).filter(p => p && C.okOra(p.da) && C.okOra(p.a)).map(p => ({ nome: testo(p.nome, 24).trim(), da: p.da, a: p.a, pausa: int(p.pausa, 0, 1439, 0), pausaNotte: int(p.pausaNotte, 0, 1439, 0) })),
      kg: { attivo: v.kg?.attivo === true, tariffe: (Array.isArray(v.kg?.tariffe) ? v.kg.tariffe : [10, 20]).filter(n => Number.isInteger(n) && n > 0 && n <= 100000).slice(0, 6) } };
  },
  turno(v) {
    if (!ID.test(v.scheda) || !C.okGiorno(v.giorno) || !Object.hasOwn(C.TIPI, v.tipo)) return null;
    const o = { scheda: v.scheda, giorno: v.giorno, tipo: v.tipo, note: testo(v.note, 500) };
    if (v.tipo === 'lavoro') { if (!C.okOra(v.da) || !C.okOra(v.a)) return null; Object.assign(o, { nome: testo(v.nome, 40).trim(), da: v.da, a: v.a, pausa: int(v.pausa, 0, 1439, 0), pausaNotte: int(v.pausaNotte, 0, 1439, 0) }); }
    else if (Number.isInteger(v.ore)) o.ore = int(v.ore, 0, 1440, 0);
    return o;
  },
  timbro(v) { return ID.test(v.scheda) && int(v.inizio, 1e12, 1e13, 0) ? { scheda: v.scheda, inizio: v.inizio, pause: (Array.isArray(v.pause) ? v.pause : []).slice(0, 40).filter(p => p && int(p.da, 1e12, 1e13, 0)).map(p => ({ da: p.da, a: int(p.a, 1e12, 1e13, null) })) } : null; },
  kg(v) { const o = { scheda: v.scheda, giorno: v.giorno, g: v.g, tariffa: v.tariffa }; return ID.test(v.scheda) && C.okKg(o) ? o : null; },
  // colori scelti da una persona (id = la sua scheda, o "capo"); "tutti" = quelli che il responsabile dà alla squadra
  persona(v) {
    const c = v.colori; if (!ID.test(v.scheda || '') || !c || typeof c !== 'object') return null; const o = { q: int(c.q, 0, 1e14, 0) };
    if (/^[a-z]{2,12}$/.test(c.p || '')) o.p = c.p; if (['chiaro', 'scuro'].includes(c.t)) o.t = c.t; for (const k of ['f', 'm', 'a']) if (HEX.test(c[k] || '')) o[k] = c[k];
    if (c.s && typeof c.s === 'object') o.s = Object.fromEntries(Object.entries(c.s).slice(0, 40).filter(([k, x]) => /^[a-z0-9]{1,16}$/i.test(k) && HEX.test(x || ''))); return { scheda: v.scheda, colori: o };
  },
  // chi vede la sezione Ittico: lo decide il responsabile, persona per persona (id = la sua scheda)
  accesso(v) { return ID.test(v.scheda || '') ? { scheda: v.scheda, ittico: v.ittico === true } : null; },
  ittico(v) { return A.pulisci(v); }, // aste, mercati, richieste, contatti, prezzi: le regole sono in public/js/aste.js
  chat(v) { const t = testo(v.testo, 1000).trim(), vocale = Voc.pulito(v.vocale); return t && ID.test(v.scheda || '') ? { scheda: v.scheda, testo: t, ts: int(v.ts, 1e12, 1e13, Date.now()), ...(vocale && { vocale }) } : null; },
  // gruppo WhatsApp: "link" lo vedono tutti, "nomi" (chi è chi nel gruppo) solo il responsabile
  gruppo(v) { if (v.mappa && typeof v.mappa === 'object') return { mappa: Object.fromEntries(Object.entries(v.mappa).filter(([k, x]) => k && k.length <= 60 && ID.test(x)).slice(-200).map(([k, x]) => [testo(k, 60), x])) }; return { nome: testo(v.nome, 40).trim(), link: /^https:\/\/chat\.whatsapp\.com\/(?:invite\/)?[A-Za-z0-9_-]{8,60}$/.test(v.link || '') ? v.link : '' }; }
};
const schede = () => q("SELECT id,val FROM voci WHERE tipo='scheda' AND val IS NOT NULL").all().map(r => ({ id: r.id, ...JSON.parse(r.val) }));

/* ---------- scritture ---------- */
function scrivi(tipo, id, val, quando, chi, forza) {
  const p = q('SELECT * FROM voci WHERE tipo=? AND id=?').get(tipo, id), t = val === null ? null : JSON.stringify(val);
  if (p && p.val === t) return false;
  if (p && !forza && p.quando > quando) return false; // vale la modifica più recente
  const scheda = tipo === 'scheda' ? id : val?.scheda || p?.scheda || '';
  q('INSERT OR REPLACE INTO voci(tipo,id,scheda,val,quando,seq) VALUES(?,?,?,?,?,?)').run(tipo, id, scheda, t, quando, nuovaSeq());
  if (!['timbro', 'chat', 'gruppo', 'persona', 'accesso'].includes(tipo)) q('INSERT INTO storia(tipo,id,scheda,prima,dopo,chi,ts) VALUES(?,?,?,?,?,?,?)').run(tipo, id, scheda, p?.val ?? null, t, chi, Date.now());
  return true;
}
/* schede iniziali: una sola volta, da variabile privata */
function primaVolta() {
  if (meta('avviata')) return; let n = 0;
  try { for (const [i, s] of JSON.parse(process.env.SCHEDE_INIZIALI || '[]').entries()) { const v = pulisci.scheda({ ordine: i, ...s }); if (v) insieme(() => scrivi('scheda', ID.test(s.id) ? s.id : caso(9), v, Date.now(), 'avvio')) && n++; } } catch (e) { console.error('SCHEDE_INIZIALI non valide:', e.message); }
  meta('avviata', Date.now()); log('archivio nuovo, schede iniziali:', n);
}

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
// il telefono già usato da una persona della squadra entra anche mentre qualcuno, da fuori, prova PIN a caso: per lui contano solo i suoi errori
const telNoto = tel => { const t = /^[a-z0-9]{8,40}$/i.test(String(tel || '')) ? sha(String(tel)).slice(0, 24) : ''; return t && q('SELECT 1 FROM in_telefoni WHERE tel=? LIMIT 1').get(t) ? 't:' + t : ''; };
function bloccato(ip, tel) {
  q('DELETE FROM tentativi WHERE ts<?').run(Date.now() - G); const n = quanti, t = telNoto(tel);
  return n(ip, Q15) >= 5 || n(ip, G) >= 25 || (t ? n(t, G) >= 10 : n('*', Q15) >= 30 || n('*', G) >= 150);
}
const sbagliato = (ip, tel) => { for (const k of [ip, '*', telNoto(tel)]) if (k) q('INSERT INTO tentativi VALUES(?,?)').run(k, Date.now()); };

/* ---------- profili nuovi: chi non ha un PIN si presenta dall'ingresso, il responsabile conferma ---------- */
const MAX_ATTESA = 200; // i profili sono illimitati; c'è un tetto solo alle richieste non ancora confermate, contro chi ne manda a raffica
const inAttesa = () => q("SELECT id,nome,dove,quando FROM richieste WHERE stato='attesa' ORDER BY quando").all();
const pinRichiesto = pin => q("SELECT sale,hash FROM richieste WHERE stato='attesa' AND (cesto=? OR cesto IS NULL)").all(cesto(pin)).some(r => uguale(scrypt(pin, r.sale), r.hash));
const schedaNuova = nome => { const l = schede(), id = caso(9); scrivi('scheda', id, pulisci.scheda({ nome, colore: C.COLORI.find(c => !l.some(x => x.colore === c)) || C.COLORI[l.length % C.COLORI.length], ordine: l.reduce((a, x) => Math.max(a, x.ordine + 1), 0) }), Date.now(), 'capo'); return id; };
const pinFacile = p => /^(\d)\1{5}$|^(\d\d)\2\2$|^(\d{3})\3$/.test(p) || '01234567890'.includes(p) || '09876543210'.includes(p);

const vedute = new Map();
function sessione(req) {
  const t = /^Bearer ([A-Za-z0-9_-]{40,60})$/.exec(req.headers.authorization || '')?.[1]; if (!t) return null;
  const k = sha(t), s = q('SELECT * FROM sessioni WHERE tok=?').get(k), ora = Date.now(); if (!s) return null;
  if (s.scade < ora) { q('DELETE FROM sessioni WHERE tok=?').run(k); return null; }
  if (ora - (vedute.get(k) || 0) > 6e5) { vedute.set(k, ora); q('UPDATE sessioni SET vista=?,scade=max(scade,?) WHERE tok=?').run(ora, s.scade - s.creata > 2 * G ? ora + 180 * G : s.scade, k); }
  return s;
}

/* ---------- aggiornamenti in tempo reale ---------- */
const ascolto = new Map();
const avvisa = () => { const s = 'data: ' + meta('seq') + '\n\n'; for (const r of ascolto.keys()) r.write(s); };
setInterval(() => { for (const r of ascolto.keys()) r.write(': \n\n'); }, 2e4).unref();

/* ---------- sincronizzazione ---------- */
const vedeIttico = s => s.ruolo === 'capo' || !!q("SELECT 1 FROM voci WHERE tipo='accesso' AND id=? AND val IS NOT NULL AND json_extract(val,'$.ittico')=1").get(s.scheda || '');
const puoIttico = (s, id, val, vecchia) => vedeIttico(s) && id !== 'conf' && val?.cosa !== 'conf' && vecchia?.cosa !== 'conf'; // margini e costi li cambia solo il responsabile
const puo = (s, tipo, id, val, vecchia) => s.ruolo === 'capo' || (tipo === 'ittico' ? puoIttico(s, id, val, vecchia && JSON.parse(vecchia.val || 'null')) : tipo !== 'accesso' && tipo !== 'scheda' && (val === null || val.scheda === s.scheda) && (!vecchia || vecchia.scheda === s.scheda) && (!['timbro', 'persona'].includes(tipo) || id === s.scheda));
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
      if (c.tipo === 'ittico' && val) { const p = JSON.parse(v?.val || 'null'); if ((c.id === 'conf') !== (val.cosa === 'conf') || (p && p.cosa !== val.cosa)) { no('dato non valido'); continue; } val.di = p?.di || chi; } // di = chi l'ha segnato la prima volta
      if (!puo(s, c.tipo, c.id, val, v)) { no('non hai il permesso'); continue; }
      if (c.tipo === 'chat' && v && val) { fatti.push(c.op); continue; }
      if (c.tipo === 'scheda' && val === null) for (const r of q('SELECT tipo,id FROM voci WHERE scheda=? AND tipo<>? AND val IS NOT NULL').all(c.id, 'scheda')) scrivi(r.tipo, r.id, null, ora, chi, true);
      if (c.tipo === 'scheda' && val === null) { q('DELETE FROM pin WHERE scheda=? AND scheda<>?').run(c.id, ''); scollega(c.id); I.dimentica(c.id); GRU.dimentica(c.id); }
      if (scrivi(c.tipo, c.id, val, Math.min(ora, int(c.quando, 1e12, 1e13, ora)), chi)) { mosso = true; if (c.tipo === 'chat' && val) chat.push(val); }
      fatti.push(c.op);
    }
  });
  if (mosso) setImmediate(avvisa);
  for (const m of chat) setImmediate(avvisaChat, m, s.tok);
  // chi riceve o perde l'accesso a Ittico rilegge tutto da capo: così i dati arrivano, o spariscono dal suo telefono
  const ittico = vedeIttico(s), epoca = meta('epoca') + (s.ruolo !== 'capo' && ittico ? '~i' : ''), dopo = b.epoca === epoca ? int(b.dopo, 0, 1e15, 0) : 0;
  const righe = s.ruolo === 'capo' ? q('SELECT * FROM voci WHERE seq>? AND (? OR val IS NOT NULL) ORDER BY seq LIMIT 5000').all(dopo, dopo ? 1 : 0) : q("SELECT * FROM voci WHERE seq>? AND (? OR val IS NOT NULL) AND (scheda=? OR tipo='chat' OR (tipo='gruppo' AND id='link') OR (tipo='persona' AND id='tutti') OR (tipo='ittico' AND ?)) ORDER BY seq LIMIT 5000").all(dopo, dopo ? 1 : 0, s.scheda, ittico ? 1 : 0);
  const pieno = righe.length === 5000;
  return { adesso: Date.now(), epoca, seq: pieno ? righe.at(-1).seq : +meta('seq'), altro: pieno, da: dopo, righe: righe.map(r => [r.tipo, r.id, r.val === null ? null : JSON.parse(r.val), r.quando]), fatti, rifiutati, v: VERSIONE, ruolo: s.ruolo, scheda: s.scheda, conPin: s.ruolo === 'capo' ? q("SELECT scheda FROM pin WHERE scheda<>''").all().map(r => r.scheda) : [], nomi: nomiChat(), richieste: s.ruolo === 'capo' ? inAttesa() : [], gr: +meta('gruppo') || 0 };
}
const nomiChat = () => { const f = I.foto(); return { ...Object.fromEntries(schede().map(x => [x.id, [x.nome, x.colore, f[x.id] || '']])), capo: ['Responsabile', '#ff7a1a', f.capo || ''] }; };

/* ---------- copie giornaliere ---------- */
function copia(etichetta, rifai) {
  const nome = (etichetta || C.oggi()) + '.sqlite', f = path.join(DIR, 'copie', nome), n = f + '.nuova'; if (fs.existsSync(f) && !rifai) return nome;
  fs.rmSync(n, { force: true }); db.exec(`VACUUM INTO '${n.replaceAll("'", "''")}'`); fs.renameSync(n, f); // prima si scrive da parte: se si ferma a metà, la copia di prima resta buona
  const l = fs.readdirSync(path.join(DIR, 'copie')).filter(x => /^\d{4}-\d\d-\d\d\.sqlite$/.test(x)).sort(); for (const x of l.slice(0, -21)) fs.unlinkSync(path.join(DIR, 'copie', x));
  const m = fs.readdirSync(path.join(DIR, 'copie')).filter(x => /^prima-/.test(x)).sort(); for (const [i, x] of m.entries()) if (i < m.length - 10 || Date.now() - +/(\d+)\.sqlite$/.exec(x)?.[1] > 29 * G) fs.unlinkSync(path.join(DIR, 'copie', x));
  log('copia', nome); return nome;
}
const copie = () => fs.readdirSync(path.join(DIR, 'copie')).filter(x => x.endsWith('.sqlite')).sort();

/* ---------- promemoria sul telefono ---------- */
let VAPID = null;
if (webpush) { let k = meta('vapid'); if (!k) meta('vapid', k = JSON.stringify(webpush.generateVAPIDKeys())); VAPID = JSON.parse(k); webpush.setVapidDetails('https://' + (process.env.RAILWAY_PUBLIC_DOMAIN || 'dama-work.app'), VAPID.publicKey, VAPID.privateKey); }
const manda = (r, titolo, corpo, dove) => webpush && webpush.sendNotification(JSON.parse(r.sub), JSON.stringify({ titolo, corpo, dove }), { TTL: 6 * 3600 }).catch(e => { if (e.statusCode === 404 || e.statusCode === 410) q('DELETE FROM push WHERE ep=?').run(r.ep); else console.error('promemoria non inviato', e.statusCode || e.message); });
const avvisaCapo = (titolo, corpo, dove) => { for (const r of q("SELECT p.* FROM push p JOIN sessioni s ON s.tok=p.tok WHERE s.ruolo='capo'").all()) manda(r, titolo, corpo, dove); };
function avvisaChat(m, tok) { // solo ai telefoni ancora collegati, e mai a chi ha bloccato la persona che scrive
  const nome = nomiChat()[m.scheda]?.[0] || 'Responsabile'; for (const r of q('SELECT p.*, s.ruolo r, s.scheda su FROM push p JOIN sessioni s ON s.tok=p.tok WHERE s.scade>?').all(Date.now())) if (r.tok !== tok && !GRU.bloccati(uidDi({ ruolo: r.r, scheda: r.su })).includes(m.scheda)) manda(r, nome, m.testo.slice(0, 160), '#chat');
}
function promemoria() {
  if (!webpush) return; const g = C.oggi(), o = C.oraRoma();
  for (const r of q('SELECT * FROM push WHERE ora IS NOT NULL').all()) {
    if (r.ultimo === g || !r.scheda || o < r.ora) continue; q('UPDATE push SET ultimo=? WHERE ep=?').run(g, r.ep); if (C.min(o) - C.min(r.ora) > 60) continue;
    const s = schede().find(x => x.id === r.scheda); if (!s || s.archiviata) continue;
    const t = q("SELECT val FROM voci WHERE tipo='timbro' AND id=? AND val IS NOT NULL").get(s.id), oggi = q("SELECT 1 FROM voci WHERE tipo='turno' AND scheda=? AND val IS NOT NULL AND json_extract(val,'$.giorno')=?").get(s.id, g);
    if (t) manda(r, 'Sei ancora in turno', 'La timbratura di ' + s.nome + ' è aperta: ricordati di uscire.', '#oggi'); else if (!oggi) manda(r, 'Ore di oggi', s.nome + ', oggi non hai ancora segnato niente. Bastano due tocchi.', '#oggi');
  }
}

/* mezz'ora prima che apra un'asta: solo a chi l'ha chiesto e vede ancora la sezione Ittico */
function promemoriaAste() {
  if (!webpush) return; const g = C.oggi(), T = Object.fromEntries(q("SELECT id,val FROM voci WHERE tipo='ittico' AND val IS NOT NULL AND json_extract(val,'$.cosa') IN ('mercato','chiusura','lotto')").all().map(r => [r.id, JSON.parse(r.val)])), ch = A.di(T, 'chiusura');
  const [gv, l] = (meta('avvisiAste') || '|').split('|'), fatte = new Set(gv === g ? l.split(',') : []), ora = A.di(T, 'mercato').filter(m => { const s = A.statoMercato(m, ch, g); return s.s === 'dopo' && s.fra <= 30 && !fatte.has(m.id); }); if (!ora.length) return;
  for (const m of ora) fatte.add(m.id); meta('avvisiAste', g + '|' + [...fatte].join(','));
  const n = A.di(T, 'lotto').filter(x => x.giorno === g && x.stato === 'seguire').length, corpo = ora.map(m => m.nome + ' apre alle ' + m.da).join(', ') + (n ? '. ' + (n === 1 ? 'Un lotto' : n + ' lotti') + ' da battere.' : '.');
  for (const r of q('SELECT p.*, s.ruolo r, s.scheda su FROM push p JOIN sessioni s ON s.tok=p.tok WHERE p.aste=1').all()) if (vedeIttico({ ruolo: r.r, scheda: r.su })) manda(r, 'Asta tra poco', corpo, '#ittico');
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
const scollega = (uid, tranne) => { const [w, ...a] = DI(uid); for (const r of q('SELECT s.tok FROM sessioni s WHERE ' + w).all(...a)) if (r.tok !== tranne) chiudi(r.tok); };
const usato = (pin, scheda) => { const c = trova(pin); return !!(c && (c.scheda || '') !== scheda) || pinRichiesto(pin); };
const pinNo = (pin, scheda) => !pinOk(pin) ? 'Il PIN deve avere 6 cifre.' : pinFacile(pin) ? 'Questo PIN è troppo facile da indovinare: scegline un altro.' : usato(pin, scheda) ? 'Questo PIN non si può usare: scegline un altro.' : '';
const preparaInsieme = M => { apparecchio = M.apparecchio; I = M.insieme({ db, email: process.env.RESET_EMAIL, indirizzo: process.env.INDIRIZZO, trova: chiE, nome: nomeDi, valido: (p, uid) => pinNo(p, uid === 'capo' ? '' : uid), sessioni: sessioniDi, chiudi,
  imposta: async (uid, p) => { salvaPin(uid === 'capo' ? '' : uid, p); for (const s of sessioniDi(uid)) chiudi(s.h); nuovaSeq(); avvisa(); },
  avvisa: (t, x) => avvisaCapo(t, x, '#dimenticati'), avvisaLui: (uid, t, x) => { const [w, ...a] = DI(uid); for (const r of q('SELECT p.* FROM push p JOIN sessioni s ON s.tok=p.tok WHERE ' + w).all(...a)) manda(r, t, x, '#oggi'); } }); };

/* ---------- Dama Group e Dama Shield: scudo, privacy, condizioni, segnalazioni, persone bloccate, avvisi.
   scudo.mjs, gruppo.mjs, gruppo.js e gruppo.svg sono gli stessi in tutte le app Dama: qui si collegano a Dama Work ---------- */
let SCUDO, GRU, ferma; const CHIAVE_G = sha(process.env.GRUPPO_KEY || caso());
const preparaGruppo = (S, M, testi) => {
  SCUDO = S.scudo({
    nome: 'Dama Work', flussi: /^\/api\/eventi$/, pesanti: /^\/api\/(entra|profilo|pin|pin\/mio|elimina|svuota|insieme\/(dimenticato|nuovo)|legame\/(collega|permessi))$/,
    corpi: [[/^\/api\/importa$/, 2.01e7], [/^\/api\/vocale$/, 2.6e6], [/^\/api\/sinc$/, 2.01e6], [/^\/api\/foto$/, 5.2e5], [/./, 4e4]],
    gettone: leggi => /^Bearer (\S{20,200})$/.exec(leggi('authorization') || '')?.[1] || '',
    persona: g => { const k = sha(g), s = q('SELECT ruolo,scheda FROM sessioni WHERE tok=? AND scade>?').get(k, Date.now()); return s ? uidDi(s) : k === CHIAVE_G ? 'gruppo' : LEG?.persona(g) || null; },
    avvisa: ({ fermate }) => avvisaCapo('Traffico insolito', 'Lo scudo ha fermato ' + fermate + ' richieste in un minuto. Chi è già entrato continua a lavorare.', '#oggi')
  });
  const novita = () => { meta('gruppo', (+meta('gruppo') || 0) + 1); nuovaSeq(); avvisa(); }; // i telefoni aperti rileggono avvisi e risposte
  GRU = M.gruppo({ app: 'work', nome: 'Dama Work', db, chiave: process.env.GRUPPO_KEY || '', cartella: DIR, archivi: [FILE], scudo: SCUDO, dati: numeri, testi, novita, copia: () => copia(null, true), riavvia: () => ferma(1),
    avvisa: (t, x) => avvisaCapo(t, x, '#oggi'), avvisaLui: (uid, t, x) => { const [w, ...a] = DI(uid); for (const r of q('SELECT p.* FROM push p JOIN sessioni s ON s.tok=p.tok WHERE ' + w).all(...a)) manda(r, t, x, '#segnalazioni'); } });
};
/* ---------- Stelvio, l'assistente: vede e fa solo quello che il responsabile gli permette dal suo profilo (legame.mjs è lo stesso in tutte le app Dama, collegata.mjs dice che cosa c'è qui) ---------- */
let LEG;
const preparaLegame = M => { LEG = M.collegata({ db, C, A, schede, nome: nomeDi, verifica: async (uid, pin) => pinOk(pin) && trova(pin)?.ruolo === 'capo', attesa: inAttesa, dimenticati: () => I.richieste(),
  voci: tipo => q('SELECT id,val FROM voci WHERE tipo=? AND val IS NOT NULL').all(tipo).map(r => ({ id: r.id, ...JSON.parse(r.val) })),
  segna: t => { const v = pulisci.turno(t); if (!v) return false; insieme(() => scrivi('turno', caso(9), v, Date.now(), 'capo')); avvisa(); return true; } }); };
/* ---------- DamaLog, l'app dei trasporti: i turni di guida arrivano da soli nelle schede (regole in damalog.mjs) ---------- */
let LOG; const daLog = r => Promise.resolve(r).catch(e => errore('damalog', e.message));
const preparaDamaLog = M => { LOG = M.damalog({ db, C, meta, schede, insieme, avvisa, avvisaCapo, base: process.env.DAMALOG_URL, pulisci: pulisci.turno, scrivi: (id, val) => scrivi('turno', id, val, Date.now(), 'damalog', true) }); };
/* via PIN, telefoni, foto, colori, permessi, messaggi e vocali di una persona. La scheda con le ore resta: serve ai conti del lavoro, e può eliminarla il responsabile */
function eliminaPersona(id) {
  const voci = []; insieme(() => {
    for (const r of q("SELECT tipo,id,val FROM voci WHERE val IS NOT NULL AND ((tipo='chat' AND scheda=?) OR (tipo IN ('persona','accesso') AND id=?))").all(id, id)) { const v = JSON.parse(r.val).vocale?.id; if (v) voci.push(v); scrivi(r.tipo, r.id, null, Date.now(), id, true); }
    q('DELETE FROM pin WHERE scheda=? AND scheda<>?').run(id, ''); q('DELETE FROM richieste WHERE scheda=?').run(id); I.dimentica(id); GRU.dimentica(id); nuovaSeq();
  }); scollega(id); for (const v of voci) VOC.togli(v);
}
/* ---------- pagine e file ---------- */
const TIPO = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8', svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp', woff2: 'font/woff2', webmanifest: 'application/manifest+json; charset=utf-8', txt: 'text/plain; charset=utf-8' };
const FILES = new Map();
(function leggi(d, base) { for (const f of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, f.name); if (f.isDirectory()) leggi(p, base + f.name + '/'); else if (TIPO[f.name.split('.').pop()]) FILES.set(base + f.name, { b: fs.readFileSync(p), t: TIPO[f.name.split('.').pop()] }); } })(PUB, '/');
for (const f of ['gruppo.js', 'gruppo.svg']) FILES.set('/' + f, { b: fs.readFileSync(path.join(__dirname, f)), t: TIPO[f.split('.').pop()] }); // la parte di Dama Group, uguale in tutte le app
const VERSIONE = sha([...FILES].sort(([a], [b]) => a < b ? -1 : 1).map(([k, f]) => k + sha(f.b)).join()).slice(0, 12);
for (const k of ['/index.html', '/sw.js']) { const f = FILES.get(k); if (f) f.b = Buffer.from(f.b.toString().replaceAll('__VERSIONE__', VERSIONE).replaceAll('__RELEASE__', RELEASE).replaceAll('__FILE__', JSON.stringify([...FILES.keys()].filter(x => !/^\/(sw\.js|index\.html|lib\/|img\/(condividi|schermo|icona-(512|masch))|.*\.txt)/.test(x))))); }
for (const f of FILES.values()) { f.e = '"' + sha(f.b).slice(0, 20) + '"'; if (/text|javascript|json|svg/.test(f.t)) { f.br = zlib.brotliCompressSync(f.b, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 9 } }); f.gz = zlib.gzipSync(f.b); } }
const SICURO = { 'X-Content-Type-Options': 'nosniff', 'X-Robots-Tag': 'noindex, nofollow', 'Cross-Origin-Opener-Policy': 'same-origin', 'Referrer-Policy': 'no-referrer', 'X-Frame-Options': 'DENY', 'Strict-Transport-Security': 'max-age=31536000', 'Permissions-Policy': 'camera=(self), microphone=(self), geolocation=()',
  'Content-Security-Policy': "default-src 'self'; script-src 'self' 'wasm-unsafe-eval' https://cdn.jsdelivr.net blob:; worker-src 'self' blob:; connect-src 'self' https://cdn.jsdelivr.net https://tessdata.projectnaptha.com data: blob:; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; font-src 'self'; media-src 'self' blob:; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'" };
function invia(req, res, f, stato = 200) {
  const h = { ...SICURO, 'Content-Type': f.t, ETag: f.e, 'Cache-Control': 'no-cache', Vary: 'Accept-Encoding' };
  if (req.headers['if-none-match'] === f.e) { res.writeHead(304, h); return res.end(); }
  const ae = req.headers['accept-encoding'] || ''; let b = f.b; if (f.br && /\bbr\b/.test(ae)) { b = f.br; h['Content-Encoding'] = 'br'; } else if (f.gz && /\bgzip\b/.test(ae)) { b = f.gz; h['Content-Encoding'] = 'gzip'; }
  h['Content-Length'] = b.length; res.writeHead(stato, h); res.end(req.method === 'HEAD' ? undefined : b);
}
const json = (res, o, stato = 200) => { const b = Buffer.from(JSON.stringify(o)); res.writeHead(stato, { ...SICURO, 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'Content-Length': b.length }); res.end(b); };
const grezzo = (req, max, troppo = 'Foto troppo pesante.') => new Promise((ok, no) => { let n = 0; const p = []; req.on('data', c => { n += c.length; if (n > max) { no(Object.assign(new Error(troppo), { stato: 413 })); req.destroy(); } else p.push(c); }); req.on('end', () => ok(Buffer.concat(p))); req.on('error', no); });
const corpo = (req, max = 2e6) => new Promise((ok, no) => { let n = 0; const p = []; req.on('data', c => { n += c.length; if (n > max) { no(Object.assign(new Error('troppo grande'), { stato: 413 })); req.destroy(); } else p.push(c); }); req.on('end', () => { try { const o = JSON.parse(Buffer.concat(p).toString() || '{}'); if (!o || typeof o !== 'object') throw 0; ok(o); } catch { no(Object.assign(new Error('richiesta non valida'), { stato: 400 })); } }); req.on('error', no); });

const API = {
  'POST /api/entra': { libero: true, async f(req, res) {
    const ip = ipDi(req), b = await corpo(req, 2000); if (bloccato(ip, b.tel)) return json(res, { errore: 'Troppi tentativi. Riprova tra 15 minuti.' }, 429);
    const chi = pinOk(b.pin) ? trova(b.pin) : null; if (!chi) { sbagliato(ip, b.tel); return json(res, { errore: 'PIN sbagliato.' }, 401); }
    const tok = caso(), t = Date.now(); q('DELETE FROM sessioni WHERE scade<?').run(t); q('DELETE FROM tentativi WHERE chiave=? OR chiave=?').run(ip, telNoto(b.tel));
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
    nuovaSeq(); avvisa(); avvisaCapo('Nuovo profilo', nome + ' vuole entrare in Dama Work.', '#oggi'); json(res, { chiave });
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
    if (id) { if (!attive.some(x => x.id === id)) return json(res, { errore: 'Scheda non trovata.' }, 404); if (q('SELECT 1 FROM pin WHERE scheda=?').get(id)) return json(res, { errore: 'Questa scheda ha già il suo PIN.' }, 409); }
    insieme(() => {
      if (!id) id = schedaNuova(r.nome); else nuovaSeq(); if (b.ittico === true) scrivi('accesso', id, { scheda: id, ittico: true }, Date.now(), 'capo', true);
      q('INSERT OR REPLACE INTO pin(scheda,sale,hash,cesto) VALUES(?,?,?,?)').run(id, r.sale, r.hash, r.cesto); q("UPDATE richieste SET stato='ok',scheda=? WHERE id=?").run(id, r.id);
    });
    avvisa(); json(res, { ok: 1, scheda: id });
  } },
  // il responsabile crea quanti profili vuole: nome, PIN (anche dopo) e se vede la sezione Ittico
  'POST /api/profili': { capo: true, async f(req, res) {
    const b = await corpo(req, 2000), nome = testo(b.nome, 40).trim(), pin = b.pin || ''; if (nome.length < 2) return json(res, { errore: 'Scrivi il nome.' }, 400);
    if (pin) { const no = pinNo(pin, null); if (no) return json(res, { errore: no }, usato(pin, null) ? 409 : 400); }
    const id = insieme(() => { const x = schedaNuova(nome); if (pin) salvaPin(x, pin); if (b.ittico === true) scrivi('accesso', x, { scheda: x, ittico: true }, Date.now(), 'capo', true); return x; }); avvisa(); json(res, { ok: 1, scheda: id });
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
  'POST /api/vocale': { async f(req, res, s) { json(res, VOC.salva(await grezzo(req, Voc.MAX, 'Il vocale è troppo lungo.'), uidDi(s))); } },
  'POST /api/pin': { capo: true, async f(req, res, s) {
    const b = await corpo(req, 2000); if (typeof b.scheda !== 'string') return json(res, { errore: 'Scheda mancante.' }, 400);
    if (b.scheda && !schede().some(x => x.id === b.scheda)) return json(res, { errore: 'Scheda non trovata.' }, 404);
    if (b.pin === null && b.scheda) { q('DELETE FROM pin WHERE scheda=?').run(b.scheda); scollega(b.scheda); return json(res, { ok: 1 }); }
    if (!pinOk(b.pin)) return json(res, { errore: 'Il PIN deve avere 6 cifre.' }, 400); if (pinFacile(b.pin)) return json(res, { errore: 'Questo PIN è troppo facile da indovinare: scegline un altro.' }, 400);
    const c = trova(b.pin); if ((c && (c.scheda || '') !== b.scheda) || pinRichiesto(b.pin)) return json(res, { errore: 'Questo PIN è già usato: scegline un altro.' }, 409);
    salvaPin(b.scheda, b.pin); scollega(b.scheda || 'capo', s.tok);
    json(res, { ok: 1 });
  } },
  'GET /api/accessi': { capo: true, async f(req, res, s) { json(res, { io: s.tok.slice(0, 16), lista: q('SELECT * FROM sessioni WHERE scade>? ORDER BY vista DESC LIMIT 400').all(Date.now()).map(r => ({ id: r.tok.slice(0, 16), ruolo: r.ruolo, scheda: r.scheda, nome: r.nome, creata: r.creata, vista: r.vista })) }); } },
  'POST /api/accessi': { capo: true, async f(req, res) { const b = await corpo(req, 2000); if (!/^[0-9a-f]{16}$/.test(b.id || '')) return json(res, { errore: 'Accesso non trovato.' }, 400); for (const r of q('SELECT tok FROM sessioni WHERE substr(tok,1,16)=?').all(b.id)) chiudi(r.tok); json(res, { ok: 1 }); } },
  'GET /api/storia': { capo: true, async f(req, res) { json(res, { lista: q('SELECT * FROM storia ORDER BY n DESC LIMIT 150').all().map(r => ({ ...r, prima: r.prima && JSON.parse(r.prima), dopo: r.dopo && JSON.parse(r.dopo) })) }); } },
  'POST /api/ripristina': { capo: true, async f(req, res) {
    const b = await corpo(req, 2000), r = q('SELECT * FROM storia WHERE n=?').get(int(b.n, 1, 1e12, 0)); if (!r) return json(res, { errore: 'Modifica non trovata.' }, 404);
    if (!['scheda', 'ittico'].includes(r.tipo) && !q("SELECT 1 FROM voci WHERE tipo='scheda' AND id=? AND val IS NOT NULL").get(r.scheda)) return json(res, { errore: 'Prima ripristina la scheda.' }, 409);
    insieme(() => scrivi(r.tipo, r.id, r.prima && JSON.parse(r.prima), Date.now(), 'capo', true)); avvisa(); json(res, { ok: 1 });
  } },
  'GET /api/copia': { capo: true, async f(req, res) { json(res, { app: 'Dama Work', formato: 1, data: new Date().toISOString(), voci: q('SELECT tipo,id,val,quando FROM voci WHERE val IS NOT NULL').all().map(r => ({ ...r, val: JSON.parse(r.val) })) }); } },
  'POST /api/importa': { capo: true, async f(req, res) {
    const b = await corpo(req, 2e7); if (b.app !== 'Dama Work' || !Array.isArray(b.voci)) return json(res, { errore: 'Non è una copia di Dama Work.' }, 400);
    copia('prima-importa-' + Date.now()); let n = 0, no = 0; const ora = Date.now();
    insieme(() => { for (const r of b.voci.slice(0, 200000)) { const v = r && TIPI.includes(r.tipo) && ID.test(r.id || '') && r.val ? pulisci[r.tipo](r.val) : null; if (v) { scrivi(r.tipo, r.id, v, ora, 'copia', true); n++; } else no++; } }); avvisa(); json(res, { ok: 1, n, no });
  } },
  'POST /api/svuota': { capo: true, async f(req, res, s) {
    const ip = ipDi(req), b = await corpo(req, 2000); if (bloccato(ip)) return json(res, { errore: 'Troppi tentativi. Riprova tra 15 minuti.' }, 429);
    if (!pinOk(b.pin) || trova(b.pin)?.ruolo !== 'capo') { sbagliato(ip); return json(res, { errore: 'PIN sbagliato.' }, 401); }
    const tipi = { ore: ['turno', 'timbro', 'kg'], chat: ['chat'], ittico: ['ittico'], tutto: TIPI }[b.cosa]; if (!tipi) return json(res, { errore: 'Scelta non valida.' }, 400);
    const c = copia('prima-svuota-' + Date.now()); let n = 0;
    insieme(() => { for (const t of tipi) for (const r of q('SELECT id FROM voci WHERE tipo=? AND val IS NOT NULL').all(t)) { q('UPDATE voci SET val=NULL,quando=?,seq=? WHERE tipo=? AND id=?').run(Date.now(), nuovaSeq(), t, r.id); n++; } if (b.cosa === 'tutto') { q('DELETE FROM richieste').run(); q("DELETE FROM pin WHERE scheda<>''").run(); for (const r of q("SELECT tok FROM sessioni WHERE ruolo='scheda'").all()) chiudi(r.tok); LEG.dimentica('capo'); LOG.dimentica(); } q('DELETE FROM storia').run(); });
    log('svuotato', b.cosa, n); avvisa(); json(res, { ok: 1, n, copia: c });
  } },
  // ognuno può cancellare il suo account: la finestra dice prima che cosa sparisce e che cosa resta
  'POST /api/elimina': { async f(req, res, s) {
    const ip = ipDi(req), b = await corpo(req, 2000); if (bloccato(ip)) return json(res, { errore: 'Troppi tentativi. Riprova tra 15 minuti.' }, 429);
    const c = pinOk(b.pin) ? trova(b.pin) : null; if (!c || uidDi(c) !== uidDi(s)) { sbagliato(ip); return json(res, { errore: 'PIN sbagliato.' }, 401); }
    if (s.ruolo === 'capo') return json(res, { errore: 'Il responsabile fa funzionare l’app per tutti: per cancellare ogni cosa apri Altro, «Copie e dati», «Ricomincia da zero».' }, 409);
    const nome = nomeDi(s.scheda) || 'Una persona'; eliminaPersona(s.scheda); log('account eliminato'); avvisa(); avvisaCapo('Account eliminato', nome + ' ha eliminato il suo account. Le ore restano nella scheda: se non servono più, eliminala.', '#schede'); json(res, { ok: 1 });
  } },
  // le ore da DamaLog: chiave, chi è chi, aggiorna adesso, scollega. Solo il responsabile
  'GET /api/damalog': { capo: true, async f(req, res) { json(res, await LOG.rispondi('GET')); } },
  'POST /api/damalog': { capo: true, async f(req, res) { json(res, await LOG.rispondi('POST', await corpo(req, 4e4))); } },
  'GET /api/push': { async f(req, res) { json(res, { chiave: VAPID?.publicKey || null }); } },
  'POST /api/push': { async f(req, res, s) {
    const b = await corpo(req, 8000), ep = b.sub?.endpoint; if (typeof ep !== 'string' || !/^https:\/\//.test(ep) || ep.length > 1000) return json(res, { errore: 'Telefono non riconosciuto.' }, 400);
    if (b.togli) { q('DELETE FROM push WHERE ep=?').run(ep); return json(res, { ok: 1 }); }
    const sc = s.ruolo === 'capo' ? (ID.test(b.scheda || '') ? b.scheda : null) : s.scheda; q('INSERT OR REPLACE INTO push(ep,sub,tok,scheda,ora,ultimo,aste) VALUES(?,?,?,?,?,?,?)').run(ep, JSON.stringify(b.sub), s.tok, sc, C.okOra(b.ora) ? b.ora : null, C.okOra(b.ora) && C.oraRoma() >= b.ora ? C.oggi() : null, b.aste === true && vedeIttico(s) ? 1 : 0);
    if (b.prova) manda({ ep, sub: JSON.stringify(b.sub) }, 'Dama Work', 'Promemoria attivi su questo telefono.', '#oggi'); json(res, { ok: 1 });
  } }
};
const stato = () => { const n = t => q('SELECT count(*) n FROM voci WHERE tipo=? AND val IS NOT NULL').get(t).n, m = C.oggi().slice(0, 7), l = copie().filter(x => /^\d/.test(x)); return { app: 'Dama Work', ok: true, pin: !!q("SELECT 1 FROM pin WHERE scheda=''").get() || /^[0-9a-f]{64}$/i.test(process.env.DAMA_PIN_HASH || ''), versione: VERSIONE, adesso: new Date().toISOString(), accesoDa: Math.round(process.uptime()), schede: n('scheda'), profiliDaConfermare: inAttesa().length, turni: n('turno'), turniMese: q("SELECT count(*) n FROM voci WHERE tipo='turno' AND val IS NOT NULL AND json_extract(val,'$.giorno') LIKE ?").get(m + '%').n, timbratureAperte: n('timbro'), messaggi: n('chat'), ittico: n('ittico'), vedonoIttico: q("SELECT count(*) n FROM voci WHERE tipo='accesso' AND val IS NOT NULL AND json_extract(val,'$.ittico')=1").get().n, dispositivi: q('SELECT count(*) n FROM sessioni WHERE scade>?').get(Date.now()).n, attivi24h: q('SELECT count(*) n FROM sessioni WHERE vista>?').get(Date.now() - G).n, promemoria: q('SELECT count(*) n FROM push').get().n, ultimaModifica: q('SELECT max(ts) t FROM storia').get().t, copie: l.length, ultimaCopia: l.at(-1) || null, archivioKB: Math.round(fs.statSync(FILE).size / 1024), pinErrati24h: q("SELECT count(*) n FROM tentativi WHERE chiave='*'").get().n }; };

/* numeri senza segreti, per chi controlla da fuori che tutto vada: li legge la Centrale di Stelvio */
const AVVIO = Date.now(), errori = [], errore = (...x) => { errori.push(Date.now()); if (errori.length > 500) errori.shift(); console.error(...x); };
// Verifica la lettura dell'archivio di sincronizzazione, senza esporre turni o profili.
// Non attesta che ogni dispositivo sia connesso o abbia già inviato le modifiche.
const salute = () => {
  let archivio = false, l = [], indirizzo = '';
  try {
    const seq = meta('seq');
    const ultima = q('SELECT max(seq) n FROM voci').get().n;
    archivio = fs.existsSync(FILE) && !!meta('epoca') && seq !== null && /^\d+$/.test(seq) &&
      Number.isSafeInteger(Number(seq)) && (ultima === null || ultima <= Number(seq));
    indirizzo = I ? I.indirizzi().vero : '';
  } catch { archivio = false; }
  try { l = copie().filter(x => /^\d/.test(x)); } catch {}
  return { app: 'Dama Work', ok: archivio, cloud: archivio, syncSeconds: PASSO_CLOUD / 1000, release: RELEASE, v: VERSIONE, indirizzo, avviato: new Date(AVVIO).toISOString(), archivio, errori24h: errori.filter(t => Date.now() - t < G).length, copie: l.length, ultimaCopia: (l.at(-1) || '').slice(0, 10) }; };

/* il cartellino per l'app Dama Group: solo numeri, mai nomi, ore di una persona, paghe o messaggi */
function numeri() {
  const s = stato(), c = SCUDO.conto(), g = C.oggi(), n = (t, ...a) => q(t).get(...a).n;
  return { ...salute(), profili: 1 + n("SELECT count(*) n FROM pin WHERE scheda<>''"), attivi24h: n("SELECT count(DISTINCT ruolo||coalesce(scheda,'')) n FROM sessioni WHERE vista>?", Date.now() - G), ultimaAttivita: q('SELECT max(quando) t FROM voci').get().t || 0,
    fa: [['Schede', s.schede], ['Turni segnati', s.turni], ['Turni di questo mese', s.turniMese], ['Voci di Ittico', s.ittico], ['Messaggi in chat', s.messaggi], ...(LOG.collegato() ? [['Turni arrivati da DamaLog', LOG.portati()]] : []), ['Telefoni collegati', s.dispositivi], ['Richieste sospette fermate, 24 ore', c.fermate]],
    oggi: [['Turni di oggi', n("SELECT count(*) n FROM voci WHERE tipo='turno' AND val IS NOT NULL AND json_extract(val,'$.giorno')=?", g)], ['Al lavoro adesso', s.timbratureAperte], ['Messaggi di oggi', q("SELECT json_extract(val,'$.ts') t FROM voci WHERE tipo='chat' AND val IS NOT NULL AND quando>?").all(Date.now() - 2 * G).filter(r => C.oggi(r.t) === g).length]],
    fare: [['Profili da confermare', s.profiliDaConfermare, '/#accessi'], ['PIN dimenticati', I.richieste().length, '/#dimenticati']].filter(x => x[1] > 0), accessiNo24h: c.accessiNo24h, bloccati24h: c.bloccati24h, scudo: c };
}

async function gestisci(req, res) {
  const u = new URL(req.url, 'http://x'), p = u.pathname;
  if (p === '/health') { const s = salute(); return json(res, s, s.ok ? 200 : 503); }
  if (p === '/api/versione') return json(res, { v: VERSIONE });
  if (p === '/api/stato') return process.env.STATUS_KEY && uguale(sha(u.searchParams.get('k') || ''), sha(process.env.STATUS_KEY)) ? json(res, stato()) : json(res, { errore: 'Chiave non valida.' }, 403);
  if (GRU.mia(p) && !FILES.has(p)) { const s = sessione(req), uid = s && uidDi(s); if (await GRU.node(req, res, { chi: s && { uid, nome: nomeDi(uid) }, ip: ipDi(req), sec: SICURO })) return; }
  const a = API[req.method + ' ' + p], comune = p === '/api/insieme' || p.startsWith('/api/insieme/'), leg = p === '/api/legame' || p.startsWith('/api/legame/');
  if ((a || comune || leg) && req.headers['sec-fetch-site'] && !['same-origin', 'none'].includes(req.headers['sec-fetch-site'])) return json(res, { errore: 'Origine non ammessa.' }, 403);
  if (comune) { const s = sessione(req), r = await I.rispondi(p, req.method, req.method === 'POST' ? await corpo(req, 4000) : null, s && { uid: uidDi(s), h: s.tok, capo: s.ruolo === 'capo' }, ipDi(req), req.headers.host); return r ? json(res, r) : json(res, { errore: 'Non trovato.' }, 404); }
  if (leg) { const s = sessione(req), r = await LEG.rispondi(p, req.method, req.method === 'POST' ? await corpo(req, 4000) : null, s && { uid: uidDi(s) }, /^Bearer (\S{20,200})$/.exec(req.headers.authorization || '')?.[1]); return r ? json(res, r) : json(res, { errore: 'Non trovato.' }, 404); }
  if (a) {
    const s = a.libero ? null : sessione(req); if (!a.libero && !s) return json(res, { errore: 'Accesso scaduto.', esci: 1 }, 401);
    if (a.capo && s.ruolo !== 'capo') return json(res, { errore: 'Solo il responsabile può farlo.' }, 403);
    return a.f(req, res, s);
  }
  if (p.startsWith('/api/vocale/') && req.method === 'GET') { // li sente solo chi è entrato
    if (!sessione(req)) return json(res, { errore: 'Accesso scaduto.', esci: 1 }, 401); const v = VOC.leggi(p.slice(12)); if (!v) return json(res, { errore: 'Questo vocale non c’è più.' }, 404);
    res.writeHead(200, { ...SICURO, ...Voc.testata(v) }); return res.end(v.b);
  }
  if (p.startsWith('/api/')) return json(res, { errore: 'Non trovato.' }, 404);
  if (req.method !== 'GET' && req.method !== 'HEAD') return json(res, { errore: 'Metodo non ammesso.' }, 405);
  if (p === '/' || p === '/index.html') return invia(req, res, FILES.get('/index.html'));
  if (p.startsWith('/foto/')) { const d = I.leggiFoto(p); if (!d) return json(res, { errore: 'Foto non trovata.' }, 404); res.writeHead(200, { ...SICURO, 'Content-Type': 'image/jpeg', 'Content-Length': d.length, 'Cache-Control': 'private, max-age=31536000, immutable' }); return res.end(req.method === 'HEAD' ? undefined : d); }
  const f = FILES.get(p); if (f) return invia(req, res, f);
  res.writeHead(302, { Location: '/' }); res.end();
}

(async () => {
  C = await import('./public/js/calcoli.js'); A = await import('./public/js/aste.js'); preparaInsieme(await import('./insieme.mjs')); Voc = await import('./vocali.mjs'); VOC = Voc.vocali({ cartella: path.join(DIR, 'vocali') });
  preparaGruppo(await import('./scudo.mjs'), await import('./gruppo.mjs'), (await import('./gruppo-testi.mjs')).TESTI); preparaLegame(await import('./collegata.mjs')); preparaDamaLog(await import('./damalog.mjs')); primaVolta(); try { copia(); } catch (e) { errore('copia', e.message); }
  const srv = http.createServer((req, res) => { if (!SCUDO.node(req, res)) gestisci(req, res).catch(e => { if (!e.stato) errore(req.method, req.url.split('?')[0], e); if (!res.headersSent) json(res, { errore: e.stato ? e.message : 'Errore del server.' }, e.stato || 500); else res.end(); }); });
  srv.keepAliveTimeout = 65e3; srv.listen(PORTA, () => log('Dama Work sulla porta', PORTA, 'versione', VERSIONE));
  // un messaggio eliminato si può ancora annullare: il suo vocale se ne va dopo un giorno
  const pulisciVocali = () => { try { VOC.pulisci(new Set(q("SELECT val FROM voci WHERE tipo='chat' AND val LIKE '%\"vocale\"%'").all().map(r => JSON.parse(r.val).vocale?.id).filter(Boolean))); } catch (e) { errore('vocali', e.message); } };
  setTimeout(pulisciVocali, 6e4).unref(); setInterval(pulisciVocali, 6 * 36e5).unref();
  setInterval(() => { try { copia(); promemoria(); promemoriaAste(); daLog(LOG.ogniMinuto()); q('DELETE FROM storia WHERE ts<?').run(Date.now() - 400 * G); q('DELETE FROM richieste WHERE quando<?').run(Date.now() - 30 * G); q('DELETE FROM tentativi WHERE ts<?').run(Date.now() - G); } catch (e) { errore('giro', e.message); } }, 6e4).unref();
  ferma = (codice = 0) => { for (const r of [...ascolto.keys()]) { ascolto.delete(r); r.end(); } srv.close(() => { try { db.exec('PRAGMA wal_checkpoint(TRUNCATE)'); db.close(); } catch {} process.exit(codice); }); srv.closeIdleConnections(); setTimeout(() => process.exit(codice), 3000).unref(); }; // con un codice diverso da 0 Railway riaccende l'app
  for (const s of ['SIGTERM', 'SIGINT']) process.on(s, () => ferma(0));
})();
