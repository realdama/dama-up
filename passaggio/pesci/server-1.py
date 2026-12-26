import re
P='/tmp/claude-0/s/866451060960/scratchpad/app/trade/app-dama-sea-trade/'
f=P+'server.js'; s=open(f,encoding='utf8').read()
def cambia(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a[:90]); s=s.replace(a,b)
cambia("txt: 'text/plain; charset=utf-8', json: 'application/json; charset=utf-8', webp: 'image/webp' };",
 "txt: 'text/plain; charset=utf-8', json: 'application/json; charset=utf-8', webp: 'image/webp', mjs: 'text/javascript; charset=utf-8', wasm: 'application/wasm', bin: 'application/octet-stream' };")
cambia("""else if (TIPO[f.name.split('.').pop()]) FILES.set(base + f.name, { b: fs.readFileSync(p), t: TIPO[f.name.split('.').pop()] }); } })(PUB, '/');
const VERSIONE = sha([...FILES].sort(([a], [b]) => a < b ? -1 : 1).map(([k, f]) => k + sha(f.b)).join()).slice(0, 12);""",
"""else if (/\\.(wasm|bin)\\.br$/.test(f.name)) { const b = fs.readFileSync(p); FILES.set(base + f.name.slice(0, -3), { p, n: b.length, h: sha(b), t: TIPO[f.name.split('.').at(-2)] }); } // i file grandi del riconoscitore stanno già compressi: si leggono dal disco quando servono, non restano in memoria
  else if (TIPO[f.name.split('.').pop()]) FILES.set(base + f.name, { b: fs.readFileSync(p), t: TIPO[f.name.split('.').pop()] }); } })(PUB, '/');
const VERSIONE = sha([...FILES].sort(([a], [b]) => a < b ? -1 : 1).map(([k, f]) => k + (f.h || sha(f.b))).join()).slice(0, 12);""")
cambia("for (const f of FILES.values()) { f.e = '\"' + sha(f.b).slice(0, 20) + '\"'; if (","for (const f of FILES.values()) { f.e = '\"' + (f.h || sha(f.b)).slice(0, 20) + '\"'; if (!f.p && ")
cambia("if (!f.p && /text|javascript|json|svg/.test(f.t)) {","if (!f.p && /text|javascript|json|svg/.test(f.t)) {")
cambia("script-src 'self'; worker-src 'self';","script-src 'self' 'wasm-unsafe-eval'; worker-src 'self';")
cambia("""  const ae = req.headers['accept-encoding'] || ''; let b = f.b;""","""  const ae = req.headers['accept-encoding'] || ''; if (f.p) { const br = /\\bbr\\b/.test(ae); if (br) Object.assign(h, { 'Content-Encoding': 'br', 'Content-Length': f.n }); res.writeHead(stato, h); if (req.method === 'HEAD') return res.end(); const l = fs.createReadStream(f.p); l.on('error', () => res.destroy()); res.on('close', () => l.destroy()); return void (br ? l.pipe(res) : l.pipe(zlib.createBrotliDecompress()).pipe(res)); }
  let b = f.b;""")
# rotte della foto
cambia("""  'GET /api/push': { async f(req, res) {""","""  /* la foto di un pesce, con la risposta di Claude, ChatGPT o Gemini (occhio.mjs). La foto non si salva; prima serve il permesso della persona, come per ogni uso dell'AI */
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
  'GET /api/push': { async f(req, res) {""")
cambia("const errori = []; // istanti degli errori","""const OCCHI = { uno: 40, tutti: 150 }; let OC, inOcchio = 0; // quante foto al giorno con la risposta completa: per persona e in tutto, così nessuno consuma il credito degli altri
const quantiOcchi = k => quanti('occhio:' + k, G), vediOcchio = s => ({ pronto: OC.pronto(), chi: OC.chi(), resta: Math.max(0, OCCHI.uno - quantiOcchi(uidDi(s))), ...(s.ruolo === 'capo' && OC.stato()) });
const chiaveUffici = () => { try { const c = k => JSON.parse(q('SELECT v FROM ag_conf WHERE id=?').get(k)?.v || '{}'); return c('g:ai').si ? c('g:chiave').k || process.env.GEMINI_API_KEY || '' : ''; } catch { return ''; } }; // la chiave Gemini degli uffici vale anche per le foto, se il responsabile l'ha accesa
const errori = []; // istanti degli errori""")
cambia("pesanti: /^\\/api\\/(entra|profilo|pin|svuota|insieme\\/)/","pesanti: /^\\/api\\/(entra|profilo|pin|svuota|insieme\\/|pesce\\/)/")
cambia("await import('./agenti-squadra.mjs')); primaVolta();","await import('./agenti-squadra.mjs')); OC = (await import('./occhio.mjs')).occhio({ meta, riserva: chiaveUffici, sapere: { ...await import('./public/js/schede.js'), PESCI: (await import('./public/js/catalogo.js')).PESCI } }); primaVolta();")
open(f,'w',encoding='utf8').write(s)
g=P+'occhio.mjs'; t=open(g,encoding='utf8').read(); a="if (e instanceof Anthropic.BadRequestError && /credit balance/i.test(e.message)) no("; assert t.count(a)==1; t=t.replace(a,"if (e instanceof Anthropic.PaymentRequiredError || (e instanceof Anthropic.BadRequestError && /credit balance/i.test(e.message))) no("); open(g,'w',encoding='utf8').write(t)
print('ok')
