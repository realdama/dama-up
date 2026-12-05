'use strict';
/* Argo Maris: server dell'app (dati, accessi, chat clienti, notifiche). Node 24, nessun framework. */
const http = require('node:http'), fs = require('node:fs'), path = require('node:path'), crypto = require('node:crypto');
const { DatabaseSync } = require('node:sqlite');
let webpush = null; try { webpush = require('web-push'); } catch (e) { console.error('web-push non installato: niente notifiche'); }

const PORT = +process.env.PORT || 8080;
const DIR = process.env.DATA_DIR || path.join(__dirname, 'data');
const PUB = path.join(__dirname, 'public');
fs.mkdirSync(DIR, { recursive: true });
const db = new DatabaseSync(path.join(DIR, 'argo.db'));
db.exec(`PRAGMA journal_mode=WAL;
CREATE TABLE IF NOT EXISTS docs(col TEXT NOT NULL,id TEXT NOT NULL,data TEXT NOT NULL,ts INTEGER NOT NULL,PRIMARY KEY(col,id));
CREATE TABLE IF NOT EXISTS sess(tok TEXT PRIMARY KEY,role TEXT NOT NULL,nome TEXT,inv TEXT,ts INTEGER);
CREATE TABLE IF NOT EXISTS inviti(tok TEXT PRIMARY KEY,nome TEXT,ts INTEGER);
CREATE TABLE IF NOT EXISTS push(ep TEXT PRIMARY KEY,sub TEXT NOT NULL,sess TEXT,ts INTEGER);
CREATE TABLE IF NOT EXISTS meta(k TEXT PRIMARY KEY,v TEXT);`);
const q = s => db.prepare(s);
const meta = (k, v) => { if (v === undefined) { const r = q('SELECT v FROM meta WHERE k=?').get(k); return r ? r.v : null; } q('INSERT OR REPLACE INTO meta(k,v) VALUES(?,?)').run(k, String(v)); };
const COLS = ['forn', 'listini', 'clienti', 'ordini', 'note', 'acquisti', 'vendita', 'config', 'pub', 'chat'];
const ID = /^[A-Za-z0-9_.~:@+-]{1,120}$/;
const rnd = (n = 24) => crypto.randomBytes(n).toString('base64url');
const clip = (v, n) => String(v ?? '').slice(0, n);
const num = v => { const n = parseFloat(String(v ?? '').replace(',', '.')); return isFinite(n) ? n : 0; };

/* ---------- documenti + aggiornamenti in tempo reale ---------- */
const subs = new Map(); // risposta SSE -> sessione
function emit(m) { const s = 'data: ' + JSON.stringify(m) + '\n\n'; for (const r of subs.keys()) r.write(s); }
setInterval(() => { for (const r of subs.keys()) r.write(': ping\n\n'); }, 25000);
const getDoc = (c, id) => { const r = q('SELECT data FROM docs WHERE col=? AND id=?').get(c, id); return r ? JSON.parse(r.data) : null; };
const setDoc = (c, id, d) => { q('INSERT OR REPLACE INTO docs(col,id,data,ts) VALUES(?,?,?,?)').run(c, id, JSON.stringify(d), Date.now()); emit({ col: c, id, data: d }); };
const delDoc = (c, id) => { q('DELETE FROM docs WHERE col=? AND id=?').run(c, id); emit({ col: c, id, data: null }); };
const list = c => q('SELECT id,data FROM docs WHERE col=?').all(c).map(r => ({ ...JSON.parse(r.data), id: r.id }));

/* dati iniziali (una sola volta): JSON in SEED_JSON, es. i clienti già inseriti */
if (!meta('seeded')) {
  try {
    const s = JSON.parse(process.env.SEED_JSON || '{}'); let n = 0;
    for (const c of COLS) for (const d of (s[c] || [])) if (d && ID.test(String(d.id))) {
      const { id, ...x } = d; q('INSERT OR IGNORE INTO docs(col,id,data,ts) VALUES(?,?,?,?)').run(c, id, JSON.stringify(x), Date.now()); n++;
    }
    console.log('dati iniziali:', n);
  } catch (e) { console.error('SEED_JSON non valido:', e.message); }
  meta('seeded', 1);
}

/* ---------- notifiche push ---------- */
let VAPID = null;
if (webpush) {
  let k = meta('vapid'); if (!k) { k = JSON.stringify(webpush.generateVAPIDKeys()); meta('vapid', k); }
  VAPID = JSON.parse(k);
  webpush.setVapidDetails('https://' + (process.env.RAILWAY_PUBLIC_DOMAIN || 'argo-maris.app'), VAPID.publicKey, VAPID.privateKey);
}
function pushTo(rows, title, body, url) {
  if (!webpush) return 0;
  for (const r of rows) webpush.sendNotification(JSON.parse(r.sub), JSON.stringify({ title, body, url: url || '/' }), { TTL: 6 * 3600 })
    .catch(e => { if (e.statusCode === 404 || e.statusCode === 410) q('DELETE FROM push WHERE ep=?').run(r.ep); else console.error('push', e.statusCode || e.message); });
  return rows.length;
}
const pushAll = (t, b, u) => pushTo(q('SELECT ep,sub FROM push').all(), t, b, u);

/* ---------- stato del giorno (ora di Roma) ---------- */
function rome() {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Rome', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date()).map(x => [x.type, x.value]));
  return { d: `${p.year}-${p.month}-${p.day}`, hm: `${p.hour}:${p.minute}` };
}
const tot = o => (o.righe || []).reduce((a, r) => a + num(r.kg) * num(r.e), 0);
const eur = n => n.toLocaleString('it-IT', { style: 'currency', currency: 'EUR' });
function stato() {
  const { d, hm } = rome(), O = list('ordini'), C = list('chat');
  const oggi = O.filter(o => o.data === d), ni = O.filter(o => !o.pagato), nc = O.filter(o => !o.consegnato && o.data <= d);
  const nl = C.reduce((a, c) => a + (c.msgs || []).filter(m => m.da === 'cliente' && m.ts > (c.letto || 0)).length, 0);
  return { data: d, ora: hm, ordiniOggi: oggi.length, totaleOggi: Math.round(oggi.reduce((a, o) => a + tot(o), 0) * 100) / 100,
    daConsegnare: nc.length, daIncassare: Math.round(ni.reduce((a, o) => a + tot(o), 0) * 100) / 100, ordiniNonPagati: ni.length,
    messaggiDaLeggere: nl, conversazioni: C.length, clienti: list('clienti').length, fornitori: list('forn').length, note: list('note').length };
}
const statoTxt = s => `Ordini oggi ${s.ordiniOggi} · da consegnare ${s.daConsegnare} · da incassare ${eur(s.daIncassare)}` + (s.messaggiDaLeggere ? ` · ${s.messaggiDaLeggere} messaggi clienti da leggere` : '');
setInterval(() => {
  const { d, hm } = rome(); if (hm !== '06:45' && hm !== '18:45') return;
  const k = d + ' ' + hm; if (meta('stato_last') === k) return; meta('stato_last', k);
  pushAll('Argo Maris – stato delle ' + hm, statoTxt(stato()), '/#riepilogo');
}, 20000);

/* ---------- accessi ---------- */
const cookies = req => Object.fromEntries((req.headers.cookie || '').split(';').map(x => x.trim()).filter(Boolean).map(x => { const i = x.indexOf('='); return [x.slice(0, i), decodeURIComponent(x.slice(i + 1))]; }));
const who = req => { const t = cookies(req).am; return t ? q('SELECT tok,role,nome FROM sess WHERE tok=?').get(t) || null : null; };
function newSess(res, role, nome, inv) {
  const t = rnd(); q('INSERT INTO sess(tok,role,nome,inv,ts) VALUES(?,?,?,?,?)').run(t, role, nome || '', inv || null, Date.now());
  res.setHeader('Set-Cookie', `am=${t}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${400 * 86400}`);
}
const same = (a, b) => crypto.timingSafeEqual(crypto.createHash('sha256').update(String(a)).digest(), crypto.createHash('sha256').update(String(b)).digest());
const hashPin = (p, s = rnd(12)) => s + ':' + crypto.scryptSync(String(p), s, 32).toString('hex');
function pinOk(p) {
  p = String(p || ''); if (!p) return false;
  const h = meta('pin'); if (h) { const [s, x] = h.split(':'); return same(x, crypto.scryptSync(p, s, 32).toString('hex')); }
  const e = String(process.env.OWNER_PIN || ''); return !!e && same(p, e);
}
const RL = new Map();
function limited(key, max, ms) { const n = Date.now(), r = RL.get(key) || { c: 0, t: n }; if (n - r.t > ms) { r.c = 0; r.t = n; } r.c++; RL.set(key, r); return r.c > max; }
setInterval(() => { const n = Date.now(); for (const [k, r] of RL) if (n - r.t > 3600e3) RL.delete(k); }, 600e3);
const ipOf = req => String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim();

/* ---------- risposte ---------- */
const SEC = { 'x-content-type-options': 'nosniff', 'referrer-policy': 'same-origin', 'x-frame-options': 'DENY' };
function send(res, code, obj) { res.writeHead(code, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...SEC }); res.end(obj === undefined ? '' : JSON.stringify(obj)); }
const body = req => new Promise((ok, ko) => { let s = ''; req.setEncoding('utf8'); req.on('data', c => { s += c; if (s.length > 1e6) { ko(new Error('troppo grande')); req.destroy(); } }); req.on('end', () => { try { ok(s ? JSON.parse(s) : {}); } catch (e) { ko(e); } }); req.on('error', ko); });
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.ico': 'image/x-icon' };
function file(res, f) {
  const p = path.join(PUB, f);
  if (!p.startsWith(PUB + path.sep)) return send(res, 404, { error: 'non trovato' });
  fs.readFile(p, (e, b) => {
    if (e) return send(res, 404, { error: 'non trovato' });
    const x = path.extname(p);
    res.writeHead(200, { 'content-type': MIME[x] || 'application/octet-stream', 'cache-control': /\.(html|js|webmanifest)$/.test(p) ? 'no-cache' : 'public, max-age=86400', ...SEC });
    res.end(b);
  });
}
const redirect = (res, to) => { res.writeHead(302, { location: to, 'cache-control': 'no-store' }); res.end(); };
const KEY = /^[A-Za-z0-9_.~:@+-]{1,120}$/;

const server = http.createServer(async (req, res) => {
  try {
    const u = new URL(req.url, 'http://x'), P = u.pathname, M = req.method, me = who(req), team = !!me, owner = !!me && me.role === 'owner';
    if (!P.startsWith('/api/')) {
      if (M !== 'GET' && M !== 'HEAD') return send(res, 405, {});
      const m = P.match(/^\/invito\/([A-Za-z0-9_-]{10,64})$/);
      if (m) { const v = q('SELECT nome FROM inviti WHERE tok=?').get(m[1]); if (!v) return redirect(res, '/ordina'); if (!me) newSess(res, 'socio', v.nome, m[1]); return redirect(res, '/'); }
      if (P === '/' || P === '/ordina') return file(res, 'index.html');
      return file(res, P.slice(1));
    }
    /* pubblico */
    if (P === '/api/me') return send(res, 200, { role: me ? me.role : null, nome: me ? me.nome : '' });
    if (P === '/api/login' && M === 'POST') {
      if (limited('l' + ipOf(req), 8, 15 * 60e3)) return send(res, 429, {});
      const b = await body(req); if (!pinOk(b.pin)) return send(res, 401, {});
      newSess(res, 'owner', ''); return send(res, 200, { ok: true });
    }
    if (P === '/api/logout' && M === 'POST') { if (me) { q('DELETE FROM push WHERE sess=?').run(me.tok); q('DELETE FROM sess WHERE tok=?').run(me.tok); } res.setHeader('Set-Cookie', 'am=; Path=/; Max-Age=0'); return send(res, 200, { ok: true }); }
    if (P === '/api/pub') return send(res, 200, getDoc('pub', 'info') || {});
    if (P === '/api/push/key') return send(res, 200, { key: VAPID ? VAPID.publicKey : '' });
    if (P === '/api/chat' && M === 'POST') {
      if (limited('c' + ipOf(req), 40, 3600e3)) return send(res, 429, {});
      const b = await body(req), t = clip(b.testo, 4000).trim(); if (!t) return send(res, 400, {});
      let k = String(b.k || ''), c = KEY.test(k) ? getDoc('chat', k) : null;
      if (!c) { k = rnd(18); c = { nome: '', tel: '', msgs: [], letto: 0, creato: Date.now() }; }
      if (b.nome) c.nome = clip(b.nome, 80).trim(); if (b.tel) c.tel = clip(b.tel, 40).trim();
      const msg = { da: 'cliente', t, ts: Date.now() };
      if (b.ordine && typeof b.ordine === 'object') {
        const o = b.ordine;
        msg.ordine = { per: /^\d{4}-\d{2}-\d{2}$/.test(o.per) ? o.per : '', note: clip(o.note, 500), righe: (Array.isArray(o.righe) ? o.righe : []).slice(0, 40).map(r => ({ p: clip(r && r.p, 60), q: clip(r && r.q, 30) })) };
      }
      c.msgs = [...(c.msgs || []), msg].slice(-200); c.ts = msg.ts; setDoc('chat', k, c);
      pushAll((msg.ordine ? 'Nuovo ordine da ' : 'Messaggio da ') + (c.nome || 'un cliente'), t.split('\n').slice(msg.ordine ? 1 : 0).join(' · ').slice(0, 180), '/#chat-' + k);
      return send(res, 200, { k });
    }
    let m = P.match(/^\/api\/chat\/([A-Za-z0-9_.~:@+-]{1,120})$/);
    if (m && M === 'GET') { const c = getDoc('chat', m[1]); return c ? send(res, 200, { nome: c.nome, msgs: c.msgs || [] }) : send(res, 404, {}); }
    if (P === '/api/stato' && (team || (process.env.STATUS_KEY && same(u.searchParams.get('k') || '', process.env.STATUS_KEY)))) return send(res, 200, stato());
    if (!team) return send(res, 401, {});
    /* squadra: proprietario e soci */
    if (P === '/api/all') { const o = {}; for (const c of COLS) o[c] = list(c); return send(res, 200, o); }
    if (P === '/api/events') {
      res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-store', connection: 'keep-alive', 'x-accel-buffering': 'no' });
      res.write(': ok\n\n'); subs.set(res, me.tok); req.on('close', () => subs.delete(res)); return;
    }
    m = P.match(/^\/api\/doc\/([a-z]+)\/([^/]+)$/);
    if (m) {
      const c = m[1], id = decodeURIComponent(m[2]); if (!COLS.includes(c) || !ID.test(id)) return send(res, 400, {});
      if (M === 'PUT') { const b = await body(req); if (!b || typeof b !== 'object' || Array.isArray(b)) return send(res, 400, {}); delete b.id; setDoc(c, id, b); return send(res, 200, { ok: true }); }
      if (M === 'DELETE') { delDoc(c, id); return send(res, 200, { ok: true }); }
      return send(res, 405, {});
    }
    m = P.match(/^\/api\/(risposta|letto)\/([A-Za-z0-9_.~:@+-]{1,120})$/);
    if (m && M === 'POST') {
      const c = getDoc('chat', m[2]); if (!c) return send(res, 404, {});
      if (m[1] === 'letto') { c.letto = Date.now(); setDoc('chat', m[2], c); return send(res, 200, { ok: true }); }
      const b = await body(req), t = clip(b.t, 4000).trim(), e = Math.round(num(b.e) * 100) / 100;
      if (!t && !(e > 0)) return send(res, 400, {});
      const msg = { da: 'noi', t, ts: Date.now(), chi: me.nome || '' }; if (e > 0) msg.e = e;
      c.msgs = [...(c.msgs || []), msg].slice(-200); c.ts = msg.ts; c.letto = msg.ts; setDoc('chat', m[2], c);
      return send(res, 200, { ok: true });
    }
    if (P === '/api/push/sub' && M === 'POST') {
      const b = await body(req); if (!b || !/^https:\/\//.test(String(b.endpoint || ''))) return send(res, 400, {});
      q('INSERT OR REPLACE INTO push(ep,sub,sess,ts) VALUES(?,?,?,?)').run(b.endpoint, JSON.stringify(b), me.tok, Date.now()); return send(res, 200, { ok: true });
    }
    if (P === '/api/push/test' && M === 'POST') return send(res, 200, { n: pushTo(q('SELECT ep,sub FROM push WHERE sess=?').all(me.tok), 'Argo Maris', 'Le notifiche funzionano su questo dispositivo.', '/') });
    if (!owner) return send(res, 403, {});
    /* solo proprietario */
    if (P === '/api/wipe' && M === 'POST') { q('DELETE FROM docs').run(); emit({ reload: true }); return send(res, 200, { ok: true }); }
    if (P === '/api/inviti' && M === 'GET') return send(res, 200, q('SELECT i.tok,i.nome,(SELECT COUNT(*) FROM sess s WHERE s.inv=i.tok) AS disp FROM inviti i ORDER BY i.ts').all());
    if (P === '/api/inviti' && M === 'POST') { const b = await body(req), nome = clip(b.nome, 60).trim(); if (!nome) return send(res, 400, {}); const tok = rnd(18); q('INSERT INTO inviti(tok,nome,ts) VALUES(?,?,?)').run(tok, nome, Date.now()); return send(res, 200, { tok }); }
    m = P.match(/^\/api\/inviti\/([A-Za-z0-9_-]{10,64})$/);
    if (m && M === 'DELETE') {
      const toks = q('SELECT tok FROM sess WHERE inv=?').all(m[1]).map(r => r.tok);
      for (const t of toks) { q('DELETE FROM push WHERE sess=?').run(t); for (const [r, s] of subs) if (s === t) { r.end(); subs.delete(r); } }
      q('DELETE FROM sess WHERE inv=?').run(m[1]); q('DELETE FROM inviti WHERE tok=?').run(m[1]); return send(res, 200, { ok: true });
    }
    if (P === '/api/pin' && M === 'POST') {
      if (limited('p' + ipOf(req), 8, 15 * 60e3)) return send(res, 429, {});
      const b = await body(req); if (!pinOk(b.vecchio)) return send(res, 401, {});
      const n = String(b.nuovo || ''); if (!/^\d{6,12}$/.test(n)) return send(res, 400, {});
      meta('pin', hashPin(n)); return send(res, 200, { ok: true });
    }
    return send(res, 404, {});
  } catch (e) { console.error(e); if (!res.headersSent) send(res, e instanceof SyntaxError ? 400 : 500, { error: 'errore' }); }
});
server.listen(PORT, () => console.log('Argo Maris in ascolto sulla porta ' + PORT));
