import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module';
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const R = path.resolve('../passa/pesci/riconosci'), usaBr = process.argv[3] === 'br', N = +process.argv[2] || 40, vera = process.argv[4] === 'vera';
const T = { js: 'text/javascript', mjs: 'text/javascript', json: 'application/json', html: 'text/html', jpg: 'image/jpeg', wasm: 'application/wasm', bin: 'application/octet-stream' };
const csp = "default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; worker-src 'self'; connect-src 'self'; img-src 'self' blob: data:; object-src 'none'";
let byte = 0; const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]); let f = u.startsWith('/foto/') ? '.' + u : u === '/' ? null : path.join(R, path.basename(u)); const h = { 'Content-Security-Policy': csp, 'Cache-Control': 'no-store', 'Content-Type': T[u.split('.').pop()] || 'text/html' };
  if (!f) { r.writeHead(200, h); return r.end('<!doctype html><title>prova</title>'); }
  if (u.endsWith('testa.json') && !vera) f = 'dati/testa-prova.json';
  if (/\.(wasm|bin)$/.test(u)) { if (usaBr) { f = path.join(R, path.basename(u) + '.br'); h['Content-Encoding'] = 'br'; } else f = u.endsWith('.bin') ? 'mod/dino_q.onnx' : 'ort/package/dist/ort-wasm-simd-threaded.wasm'; }
  fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); return r.end(); } byte += b.length; r.writeHead(200, h); r.end(b); }); }).listen(0);
const P = srv.address().port, lista = JSON.parse(fs.readFileSync('dati/lista-prova.json')).slice(0, N);
const b = await chromium.launch(), c = await b.newContext({ viewport: { width: 390, height: 844 } }), p = await c.newPage(); const err = []; p.on('console', m => m.type() === 'error' && err.push(m.text().slice(0, 200))); p.on('pageerror', e => err.push(String(e).slice(0, 200)));
await p.goto(`http://localhost:${P}/`);
const o = await p.evaluate(async lista => { const m = await import('/riconosci.js'); const av = []; const t = performance.now(); await m.preparaOcchio(x => av.push(+x.toFixed(2))); const pronto = Math.round(performance.now() - t); const out = [];
  for (const [k, id] of lista) { const f = await (await fetch(`/foto/${k}/${id}.jpg`)).blob(); try { const r = await m.riconosci(f); out.push([k, id, r.prime.map(x => [x.k, +x.p.toFixed(3)]), r.ms]); } catch (e) { out.push([k, id, [], 0, String(e)]); } }
  return { av: [av[0], av.length, av.at(-1)], pronto, out }; }, lista);
const g1 = o.out.filter(x => x[2][0]?.[0] === x[0]).length, g3 = o.out.filter(x => x[2].slice(0, 3).some(y => y[0] === x[0])).length, ms = o.out.map(x => x[3]).sort((a, b) => a - b);
console.log(JSON.stringify({ modo: usaBr ? 'br' : 'intero', foto: o.out.length, giuste1: g1, giuste3: g3, msMediana: ms[ms.length >> 1], msMax: ms.at(-1), pronto: o.pronto, avanza: o.av, scaricatiMB: +(byte / 1e6).toFixed(1), errori: err.slice(0, 4), rotte: o.out.filter(x => x[4]).slice(0, 3) }));
fs.writeFileSync(`dati/browser-${usaBr ? 'br' : 'intero'}.json`, JSON.stringify(o.out));
// seconda apertura senza rete: deve funzionare dalla cassa del telefono
if (usaBr) { await p.close(); const p2 = await c.newPage(); let grosse = 0; p2.on('request', r => /\.(wasm|bin)$/.test(r.url()) && grosse++); await p2.goto(`http://localhost:${P}/`); const t = await p2.evaluate(async ([k, id]) => { const m = await import('/riconosci.js'); const f = await (await fetch(`/foto/${k}/${id}.jpg`)).blob(); const t = performance.now(); const r = await m.riconosci(f); return [r.prime[0], Math.round(performance.now() - t)]; }, lista[0]); console.log('seconda volta', JSON.stringify(t), 'scarichi grossi', grosse); }
await b.close(); srv.close(); process.exit(0);
