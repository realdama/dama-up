/* prova del server su un archivio temporaneo */
import assert from 'node:assert/strict'; import { spawn } from 'node:child_process'; import { mkdtempSync, rmSync, readdirSync, existsSync, readFileSync } from 'node:fs'; import { tmpdir } from 'node:os'; import path from 'node:path'; import { createHash } from 'node:crypto';
const D = mkdtempSync(path.join(tmpdir(), 'dw-')), P = 8791, U = 'http://127.0.0.1:' + P, qui = new URL('..', import.meta.url).pathname;
const accendi = async () => { const p = spawn('node', ['server.js'], { cwd: qui, env: { ...process.env, PORT: P, DATA_DIR: D, STATUS_KEY: 'chiave', DAMA_PIN_HASH: createHash('sha256').update('123456').digest('hex'), SCHEDE_INIZIALI: JSON.stringify([{ id: 'uno', nome: 'Uno', regole: [{ dal: '0000-00', oreSett: 1800 }] }, { id: 'due', nome: 'Due' }]) }, stdio: ['ignore', 'pipe', 'inherit'] }); for (let i = 0; i < 60; i++) { try { if ((await fetch(U + '/health')).ok) return p; } catch {} await new Promise(r => setTimeout(r, 100)); } throw Error('non parte'); };
let ip = 1; const f = async (m, p, b, tok, h = {}) => { const r = await fetch(U + p, { method: m, headers: { ...(tok && { Authorization: 'Bearer ' + tok }), 'x-real-ip': '10.0.0.' + ip, ...h }, ...(b && { body: JSON.stringify(b) }) }); return { s: r.status, ...(await r.json().catch(() => ({}))) }; };
let p = await accendi();
try {
  const salute = await f('GET', '/health');
  assert.equal(salute.s, 200); assert.equal(salute.ok, true); assert.equal(salute.archivio, true); assert.equal(salute.cloud, true);
  assert.ok(!('turni' in salute || 'schede' in salute || 'epoca' in salute || 'seq' in salute));
  assert.equal((await f('POST', '/api/sinc', {})).s, 401); assert.equal((await f('POST', '/api/entra', { pin: '000000' })).s, 401); assert.equal((await f('GET', '/api/stato?k=no')).s, 403);
  const A = (await f('POST', '/api/entra', { pin: '123456' })).token, B = (await f('POST', '/api/entra', { pin: '123456' })).token; assert.ok(A && B && A !== B);
  let r = await f('POST', '/api/sinc', { dopo: 0 }, A); assert.equal(r.righe.length, 2); assert.equal(r.ruolo, 'capo'); let sa = r.seq, ep = r.epoca;
  const t = { scheda: 'uno', giorno: '2026-12-22', tipo: 'lavoro', da: '08:00', a: '16:00', pausa: 30 }, c = (op, id, val, quando = Date.now(), tipo = 'turno') => ({ op, tipo, id, val, quando });
  r = await f('POST', '/api/sinc', { dopo: sa, epoca: ep, cambi: [c('1', 't1', t), c('2', 't2', { ...t, giorno: '2026-02-30' }), c('3', '../x', t)] }, A); assert.deepEqual(r.fatti, ['1']); assert.equal(r.rifiutati.length, 2);
  // secondo telefono: riceve solo il nuovo
  r = await f('POST', '/api/sinc', { dopo: sa, epoca: ep }, B); assert.equal(r.righe.length, 1); assert.equal(r.righe[0][2].da, '08:00');
  // stessa operazione due volte: nessun doppione
  const s1 = r.seq; r = await f('POST', '/api/sinc', { dopo: s1, epoca: ep, cambi: [c('1', 't1', t)] }, A); assert.equal(r.seq, s1);
  // vince la modifica più recente, non l'ultima arrivata
  const ora = Date.now(); await f('POST', '/api/sinc', { cambi: [c('4', 't1', { ...t, a: '17:00' }, ora)] }, A); r = await f('POST', '/api/sinc', { dopo: s1, epoca: ep, cambi: [c('5', 't1', { ...t, a: '18:00' }, ora - 60000)] }, B); assert.equal(r.righe[0][2].a, '17:00');
  // PIN personale: vede e scrive solo la sua scheda
  for (const q of ['12', '123456', '222222']) assert.equal((await f('POST', '/api/pin', { scheda: 'due', pin: q }, A)).s, 400); assert.equal((await f('POST', '/api/pin', { scheda: 'due', pin: '204060' }, A)).s, 200); assert.equal((await f('POST', '/api/pin', { scheda: 'uno', pin: '204060' }, A)).s, 409);
  const Z = await f('POST', '/api/entra', { pin: '204060' }); assert.equal(Z.ruolo, 'scheda'); assert.equal(Z.scheda, 'due');
  // gruppo WhatsApp: il link lo vedono tutti, "chi è chi" solo il responsabile; scrive solo il responsabile
  const gr = (op, id, val) => c(op, id, val, Date.now(), 'gruppo'), sinc = (b, k) => f('POST', '/api/sinc', b, k), LG = 'https://chat.whatsapp.com/AbCdEf1234567890';
  let w = await sinc({ cambi: [gr('g1', 'link', { nome: 'Banco', link: LG }), gr('g2', 'nomi', { mappa: { '+39 333': 'due', male: '../x' } }), gr('g3', 'altro', { nome: '', link: 'javascript:alert(1)' })] }, A); assert.deepEqual(w.fatti, ['g1', 'g2', 'g3']);
  w = await sinc({ dopo: 0 }, B); const gg = Object.fromEntries(w.righe.filter(x => x[0] === 'gruppo').map(x => [x[1], x[2]])); assert.deepEqual(gg.link, { nome: 'Banco', link: LG }); assert.deepEqual(gg.nomi, { mappa: { '+39 333': 'due' } }); assert.equal(gg.altro.link, '');
  w = await sinc({ dopo: 0 }, Z.token); assert.deepEqual(w.righe.filter(x => x[0] === 'gruppo').map(x => x[1]), ['link']);
  w = await sinc({ cambi: [gr('g4', 'link', { nome: 'Mio', link: LG }), gr('g5', 'link', null)] }, Z.token); assert.equal(w.rifiutati.length, 2);
  await sinc({ cambi: [gr('g6', 'link', null), gr('g7', 'nomi', null), gr('g8', 'altro', null)] }, A);
  r = await f('POST', '/api/sinc', { cambi: [c('6', 't1', null), c('7', 't9', { ...t }), c('8', 't8', { ...t, scheda: 'due' }), c('9', 'due', { nome: 'X' }, ora, 'scheda'), c('10', 'uno', { scheda: 'due', inizio: ora }, ora, 'timbro')] }, Z.token);
  assert.deepEqual(r.fatti, ['8']); assert.equal(r.rifiutati.length, 4); assert.ok(r.righe.every(x => x[0] === 'scheda' ? x[1] === 'due' : x[2].scheda === 'due')); assert.equal(r.conPin.length, 0);
  for (const [m, u] of [['GET', '/api/copia'], ['GET', '/api/storia'], ['POST', '/api/svuota'], ['POST', '/api/pin'], ['GET', '/api/accessi']]) assert.equal((await f(m, u, m === 'POST' ? {} : null, Z.token)).s, 403);
  assert.equal((await f('POST', '/api/pin', { scheda: 'due', pin: null }, A)).s, 200); assert.equal((await f('POST', '/api/sinc', {}, Z.token)).s, 401);
  // origine esterna rifiutata
  assert.equal((await f('POST', '/api/sinc', {}, A, { 'sec-fetch-site': 'cross-site' })).s, 403);
  // cronologia e ripristino
  await f('POST', '/api/sinc', { cambi: [c('11', 't1', null)] }, A); r = await f('GET', '/api/storia', null, A); assert.equal(r.lista[0].dopo, null); assert.equal((await f('POST', '/api/ripristina', { n: r.lista[0].n }, A)).s, 200);
  r = await f('GET', '/api/copia', null, A); assert.equal(r.voci.find(v => v.id === 't1').val.a, '17:00'); const salvata = r;
  // avviso in tempo reale
  const ev = await fetch(U + '/api/eventi', { headers: { Authorization: 'Bearer ' + B } }), rd = ev.body.getReader(), dec = new TextDecoder(); await rd.read(); setTimeout(() => f('POST', '/api/sinc', { cambi: [c('12', 't3', { ...t, giorno: '2026-12-21' })] }, A), 50); assert.match(dec.decode((await rd.read()).value), /data: \d+/); await rd.cancel();
  // svuota (con PIN) e reimporta
  assert.equal((await f('POST', '/api/svuota', { cosa: 'ore', pin: '999999' }, A)).s, 401); r = await f('POST', '/api/svuota', { cosa: 'ore', pin: '123456' }, A); assert.equal(r.n, 3);
  r = await f('POST', '/api/sinc', { dopo: 0 }, A); assert.equal(r.righe.filter(x => x[0] === 'turno').length, 0); assert.equal(r.righe.filter(x => x[0] === 'scheda').length, 2);
  r = await f('POST', '/api/importa', { app: salvata.app, voci: salvata.voci }, A); assert.equal(r.no, 0); r = await f('POST', '/api/sinc', { dopo: 0 }, A); assert.equal(r.righe.filter(x => x[0] === 'turno').length, 2);
  // eliminare una scheda porta via i suoi dati
  await f('POST', '/api/sinc', { cambi: [c('13', 'uno', null, Date.now(), 'scheda')] }, A); r = await f('POST', '/api/sinc', { dopo: 0 }, A); assert.ok(r.righe.every(x => x[0] !== 'turno' || x[2].scheda === 'due'));
  // cambio PIN del responsabile: gli altri telefoni escono
  assert.equal((await f('POST', '/api/pin', { scheda: '', pin: '275918' }, A)).s, 200); assert.equal((await f('POST', '/api/sinc', {}, B)).s, 401); assert.equal((await f('POST', '/api/sinc', {}, A)).s, 200); assert.equal((await f('POST', '/api/entra', { pin: '123456' })).s, 401); assert.equal((await f('POST', '/api/entra', { pin: '275918' })).s, 200);
  // blocco dopo 5 errori
  ip = 77; for (let i = 0; i < 5; i++) assert.equal((await f('POST', '/api/entra', { pin: '000001' })).s, 401); assert.equal((await f('POST', '/api/entra', { pin: '275918' })).s, 429); ip = 78; assert.equal((await f('POST', '/api/entra', { pin: '275918' })).s, 200);
  // profilo nuovo: chi non ha un PIN lo chiede, il responsabile conferma, il telefono entra da solo
  ip = 90; const N = (nome, pin) => f('POST', '/api/profilo', { nome, pin, dove: 'iPhone' }), st = (chiave, x) => f('POST', '/api/profilo/stato', { chiave, ...x }), lista = async () => (await f('POST', '/api/sinc', { dopo: 0 }, A)).richieste, decidi = (id, ok, scheda) => f('POST', '/api/richieste', { id, ok, scheda }, A);
  for (const [n, q] of [['', '739164'], ['Tre', '7391'], ['Tre', '111111'], ['Tre', '123456'], ['Tre', '252525'], ['Tre', '654321']]) assert.equal((await N(n, q)).s, 400);
  const t3 = await N('Tre', '739164'); assert.equal(t3.s, 200); assert.equal((await st(t3.chiave)).stato, 'attesa'); assert.equal((await f('POST', '/api/entra', { pin: '739164' })).s, 401); ip = 91; assert.equal((await N('Copione', '739164')).s, 409); assert.equal((await f('POST', '/api/pin', { scheda: '', pin: '739164' }, A)).s, 409);
  let ri = await lista(); assert.deepEqual(ri.map(x => x.nome), ['Tre']); assert.ok(!JSON.stringify(ri).match(/hash|sale|chiave/)); assert.equal((await f('POST', '/api/richieste', { id: ri[0].id, ok: true })).s, 401);
  const co = await decidi(ri[0].id, true); assert.equal(co.s, 200); assert.equal((await lista()).length, 0); r = await st(t3.chiave); assert.equal(r.stato, 'ok'); assert.equal((await st(t3.chiave)).stato, 'no');
  let mio = await f('POST', '/api/sinc', { dopo: 0 }, r.token); assert.equal(mio.ruolo, 'scheda'); assert.equal(mio.scheda, co.scheda); assert.deepEqual(mio.righe.filter(x => x[0] === 'scheda').map(x => x[2].nome), ['Tre']); assert.deepEqual(mio.richieste, []); assert.equal((await f('POST', '/api/richieste', { id: 'x', ok: true }, r.token)).s, 403); ip = 92; assert.equal((await f('POST', '/api/entra', { pin: '739164' })).scheda, co.scheda);
  // scheda già presente senza PIN: la persona ritrova la sua; rifiutata e annullata spariscono; al massimo 6 richieste al giorno per rete
  await f('POST', '/api/sinc', { cambi: [c('20', 'sei', { nome: 'Sei', regole: [] }, Date.now(), 'scheda')] }, A); const t6 = await N('Sei S.', '905172'); assert.equal((await decidi((await lista())[0].id, true, 'nonce')).s, 404); assert.equal((await decidi((await lista())[0].id, true, 'sei')).scheda, 'sei'); assert.equal((await st(t6.chiave)).scheda, 'sei');
  const t7 = await N('Sette', '640285'); assert.equal((await decidi((await lista())[0].id, true, 'sei')).s, 409); await decidi((await lista())[0].id, false); assert.equal((await st(t7.chiave)).stato, 'no'); const t8 = await N('Otto', '518407'); assert.equal((await st(t8.chiave, { annulla: true })).stato, 'no'); assert.equal((await lista()).length, 0);
  for (const q of ['518406', '518405', '518404']) assert.equal((await N('Altro', q)).s, 200); assert.equal((await N('Altro', '518403')).s, 429); for (const x of await lista()) await decidi(x.id, false);
  // i profili sono illimitati: con 40 schede si entra ancora
  await f('POST', '/api/sinc', { cambi: Array.from({ length: 40 }, (_, i) => c('p' + i, 'pieno' + i, { nome: 'P' + i, regole: [] }, Date.now(), 'scheda')) }, A); ip = 93; const t9 = await N('Un altro', '386150'); assert.equal(t9.s, 200); assert.equal((await decidi((await lista())[0].id, true)).s, 200); assert.equal((await st(t9.chiave)).stato, 'ok'); await f('POST', '/api/sinc', { cambi: Array.from({ length: 40 }, (_, i) => c('v' + i, 'pieno' + i, null, Date.now(), 'scheda')) }, A);
  // riavvio: i dati restano
  p.kill('SIGTERM'); await new Promise(z => p.on('exit', z)); p = await accendi(); r = await f('POST', '/api/sinc', { dopo: 0 }, A); assert.equal(r.epoca, ep); assert.ok(r.righe.length >= 2);
  r = await f('GET', '/api/stato?k=chiave'); assert.equal(r.ok, true); assert.equal(r.copie, 1); assert.ok(!JSON.stringify(r).includes('Due')); assert.ok(readdirSync(D + '/copie').some(x => x.startsWith('prima-svuota')));
  // si installa: manifest completo, icone e schermate che esistono davvero, foglio «Installa l'app» identico a quello di Dama Store
  const pag = async v => { const r = await fetch(U + v, { redirect: 'manual' }); return { s: r.status, t: r.headers.get('content-type') || '', b: Buffer.from(await r.arrayBuffer()) }; }, m = JSON.parse((await pag('/app.webmanifest')).b);
  assert.equal(m.id, '/'); assert.equal(m.display, 'standalone'); assert.ok(m.icons.some(i => i.sizes === '192x192') && m.icons.some(i => i.sizes === '512x512' && !i.purpose) && m.icons.some(i => i.purpose === 'maskable'));
  const misura = b => b.subarray(1, 4).toString() === 'PNG' ? b.readUInt32BE(16) + 'x' + b.readUInt32BE(20) : b.subarray(12, 16).toString() === 'VP8 ' ? (b.readUInt16LE(26) & 0x3fff) + 'x' + (b.readUInt16LE(28) & 0x3fff) : '';
  for (const x of [...m.icons, ...m.screenshots]) { const r = await pag(x.src); assert.equal(r.s, 200, x.src); assert.equal(r.t, x.type, x.src); assert.equal(misura(r.b), x.sizes, x.src); }
  assert.ok(m.screenshots.filter(x => x.form_factor === 'narrow').length >= 3 && m.screenshots.some(x => x.form_factor === 'wide')); assert.match((await pag('/')).b.toString(), /<script src="\/js\/installa\.js" defer>/);
  const foglio = path.join(import.meta.dirname, '../../../dama-store/per-le-app/installa.js'); if (existsSync(foglio)) assert.ok(readFileSync(foglio).equals((await pag('/js/installa.js')).b), 'installa.js è diverso da quello di Dama Store');
  console.log('server: tutto ok');
} finally { p.kill('SIGKILL'); rmSync(D, { recursive: true, force: true }); }
