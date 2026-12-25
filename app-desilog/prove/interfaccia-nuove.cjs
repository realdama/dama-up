// Prova nel browser (come su un iPhone) delle schermate nuove di DamaLog 1.2: preventivo con dati da internet (finti),
// stampa A4, tariffe, Direzione (recapiti, messaggi, busta paga in PDF solo per la persona giusta), mappamondo, musica rock.
// Avvia da sola il server e un finto internet. node prove/interfaccia-nuove.cjs <cartella foto>
const { chromium } = require('playwright'); const { spawn } = require('node:child_process'); const http = require('node:http');
const fs = require('node:fs'), path = require('node:path'), os = require('node:os'), crypto = require('node:crypto');
const D = process.argv[2] || fs.mkdtempSync(path.join(os.tmpdir(), 'dl-foto-')), PORTA = 3400 + Math.floor(Math.random() * 300), BASE = 'http://localhost:' + PORTA;
fs.mkdirSync(D, { recursive: true });
const oggi = new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Rome' }), [aaaa, mm, gg] = oggi.split('-');
const IPHONE = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, acceptDownloads: true, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1' };
const POSTI = { car: { lat: '41.95120', lon: '12.65030', name: 'Centro Agroalimentare Roma', road: 'Via Tenuta del Cavaliere', town: 'Guidonia Montecelio', pv: 'RM' }, milano: { lat: '45.46420', lon: '9.19000', name: 'Mercato ittico di Milano', road: 'Via Lombroso', town: 'Milano', pv: 'MI' }, palomba: { lat: '41.70340', lon: '12.57090', name: 'Santa Palomba', road: 'Via della Stazione di Santa Palomba', town: 'Pomezia', pv: 'RM' }, tokyo: { lat: '35.68950', lon: '139.69170', name: 'Tokyo', road: '', town: 'Tokyo', pv: '' } };
const finto = http.createServer((q, r) => {
  const u = new URL(q.url, 'http://x'), js = (o) => { r.setHeader('Content-Type', 'application/json'); r.end(JSON.stringify(o)); };
  if (u.pathname === '/search') { const t = (u.searchParams.get('q') || '').toLowerCase(), k = /milano/.test(t) ? 'milano' : /palomba|pomezia/.test(t) ? 'palomba' : /tokyo/.test(t) ? 'tokyo' : 'car', p = POSTI[k]; return js([{ lat: p.lat, lon: p.lon, name: p.name, display_name: `${p.name}, ${p.road}, ${p.town}, Italia`, address: { road: p.road, town: p.town, 'ISO3166-2-lvl6': p.pv ? 'IT-' + p.pv : '' } }]); }
  if (u.pathname.startsWith('/route/v1/driving/')) return js({ code: 'Ok', routes: [{ distance: 575000, duration: 21600, geometry: { coordinates: [[12.65, 41.95], [12.2, 42.9], [11.25, 43.77], [11.34, 44.49], [9.19, 45.46]] }, legs: [{ distance: 575000, duration: 21600, steps: [{ distance: 15000, mode: 'driving', geometry: { coordinates: [[12.65, 41.95], [12.6, 42.0]] }, intersections: [{ location: [12.65, 41.95], classes: [] }] }, { distance: 560000, mode: 'driving', ref: 'A1', geometry: { coordinates: [[12.6, 42.0], [9.19, 45.46]] }, intersections: [{ location: [12.6, 42.0], classes: ['motorway', 'toll'] }] }] }] }] });
  if (u.pathname === '/prezzo_alle_8.csv') return r.end(`Estrazione del ${oggi}\nidImpianto|descCarburante|prezzo|isSelf|dtComu\n` + Array.from({ length: 80 }, (_, i) => `${1000 + i}|Gasolio|${(1.64 + (i % 10) / 100).toFixed(3)}|${i % 2}|${gg}/${mm}/${aaaa} 07:00:00`).join('\n'));
  if (u.pathname === '/anagrafica_impianti_attivi.csv') return r.end(`Estrazione del ${oggi}\nidImpianto|Gestore|Provincia\n` + Array.from({ length: 80 }, (_, i) => `${1000 + i}|G|${i < 40 ? 'RM' : 'MI'}`).join('\n'));
  if (u.pathname === '/compact') return js({ properties: { timeseries: [8, 12, 16].map((h) => ({ time: `${oggi}T${h}:00:00Z`, data: { instant: { details: { air_temperature: h - 2, wind_speed: 3 } }, next_1_hours: { summary: { symbol_code: 'fair_day' }, details: { precipitation_amount: 0 } } } })) } });
  if (u.pathname.startsWith('/ms/')) return js({ isValid: true, name: 'PESCHERIA ROSSI SRL', address: 'VIA DEL PORTO 1\n00100 ROMA RM' });
  r.statusCode = 404; r.end('no');
});

(async () => {
  await new Promise((ok) => finto.listen(0, '127.0.0.1', ok)); const F = 'http://127.0.0.1:' + finto.address().port;
  const DATI = fs.mkdtempSync(path.join(os.tmpdir(), 'dl-ui-'));
  const srv = spawn('bun', [path.join(__dirname, '../server.ts')], { env: { ...process.env, PORT: String(PORTA), DATA_DIR: DATI, ATTIVAZIONE_HASH: crypto.createHash('sha256').update('PROVA1234').digest('hex'), NOMINATIM_URL: F, PERCORSO_URL: F, MIMIT_URL: F, METEO_URL: F, VIES_URL: F, SHIELD_KEY: '', CENTRALE_KEY: '' }, stdio: ['ignore', 'ignore', 'inherit'] });
  for (let i = 0; i < 80; i++) { try { if ((await fetch(BASE + '/health')).ok) break; } catch {} await new Promise((x) => setTimeout(x, 100)); }
  const b = await chromium.launch(), errori = [], esiti = [];
  const fine = async (codice) => { await b.close().catch(() => {}); srv.kill(); finto.close(); fs.rmSync(DATI, { recursive: true, force: true }); process.exit(codice); };
  const ok = (cosa, vero, extra = '') => { esiti.push(`${vero ? 'OK ' : 'NO '} ${cosa}${extra ? ' · ' + extra : ''}`); if (!vero) errori.push('controllo fallito: ' + cosa); };
  const pagina = async (nome) => { const ctx = await b.newContext(IPHONE), p = await ctx.newPage(); p.on('console', (m) => { if (m.type() === 'error' && !/ERR_INTERNET_DISCONNECTED|Failed to load resource/.test(m.text())) errori.push(nome + ' console: ' + m.text()); }); p.on('pageerror', (x) => errori.push(nome + ' errore: ' + x.message)); return { ctx, p }; };
  const premi = async (p, sel) => { await p.waitForSelector(sel, { timeout: 6000 }); await p.$eval(sel, (x) => x.scrollIntoView({ block: 'center' })); await p.waitForTimeout(60); await p.click(sel, { timeout: 3000, force: true }); };
  const foto = async (p, n, intera = false) => { await p.waitForTimeout(400); const lw = await p.evaluate(() => [document.documentElement.scrollWidth, innerWidth]); if (lw[0] > lw[1] + 1) errori.push(`${n}: la pagina esce dallo schermo (${lw[0]} > ${lw[1]})`); await p.screenshot({ path: path.join(D, n + '.png'), fullPage: intera }); };
  const testo = (p, sel) => p.$eval(sel, (x) => x.textContent.replace(/\s+/g, ' ').trim()).catch(() => '');
  try {
    // ---------- chi gestisce entra e invita Anna ----------
    const { p: c } = await pagina('capo');
    await c.goto(BASE + '/', { waitUntil: 'networkidle' }); await c.waitForSelector('#f-attiva');
    await c.fill('#f-attiva [name=codice]', 'PROVA-1234'); await c.fill('#f-attiva [name=nome]', 'Direzione'); await c.fill('#f-attiva [name=pin]', '482916'); await c.click('#f-attiva [type=submit]'); await c.waitForSelector('[data-inizia]');
    ok('intestazione DamaLog con la scritta Logistics sotto', (await testo(c, '.cima .marchio b')) === 'DamaLog' && (await testo(c, '#rete-t')).toLowerCase() === 'logistics', (await testo(c, '.cima .marchio')));
    await c.goto(BASE + '/#squadra'); await premi(c, '#v-squadra details:has([data-invito]) summary'); await premi(c, '[data-invito="membro"]'); await c.waitForSelector('#codice-inv .codice'); const codice = (await c.textContent('#codice-inv .codice')).trim();
    const { p: a } = await pagina('anna');
    await a.goto(BASE + '/', { waitUntil: 'networkidle' }); await a.waitForSelector('#f-entra'); await a.click('details.carta summary');
    await a.fill('#f-invito [name=codice]', codice); await a.fill('#f-invito [name=nome]', 'Anna Verdi'); await a.fill('#f-invito [name=pin]', '739154'); await a.click('#f-invito [type=submit]'); await a.waitForSelector('[data-inizia]');

    // ---------- preventivo: CAR → Milano, con km, gasolio e meteo da internet ----------
    await c.goto(BASE + '/#preventivi'); await c.waitForSelector('#v-preventivi.su'); await foto(c, '30-preventivi-vuoto');
    await premi(c, '#fab'); await c.waitForSelector('#f-prev');
    await c.fill('#f-prev [name=clienteNome]', 'Pescheria Rossi'); await c.fill('#f-prev [name=piva]', 'IT00000010009'); await premi(c, '#f-prev [data-vies]');
    await c.waitForFunction(() => /PESCHERIA ROSSI/.test(document.querySelector('#esito-vies')?.textContent || ''), null, { timeout: 8000 }).catch(() => {});
    ok('partita IVA controllata al VIES', /PESCHERIA ROSSI/.test(await testo(c, '#esito-vies')), await testo(c, '#esito-vies'));
    // con un solo risultato l'app lo sceglie da sola; con più risultati si tocca il primo
    const tappa = async (i, t) => { await c.fill(`#f-prev [data-tappa-testo="${i}"]`, t); await premi(c, `#f-prev [data-tappa-cerca="${i}"]`); await c.waitForTimeout(1500); if (await c.$(`#f-prev [data-scegli="${i}:0"]`)) await premi(c, `#f-prev [data-scegli="${i}:0"]`); };
    await tappa(0, 'CAR Guidonia'); await tappa(1, 'Mercato ittico Milano');
    ok('due tappe trovate', (await c.$$eval('#prev-tappe .tappa-prev.trovata', (l) => l.length)) === 2);
    await premi(c, '#f-prev [data-percorso]'); await c.waitForFunction(() => /575/.test(document.querySelector('#prev-perc')?.textContent || ''), null, { timeout: 8000 }).catch(() => {});
    ok('km e pedaggi dal calcolo del percorso', /575/.test(await testo(c, '#prev-perc')), (await testo(c, '#prev-perc')).slice(0, 90));
    await premi(c, '#f-prev [data-gasolio]'); await c.waitForFunction(() => /MIMIT|€/.test(document.querySelector('#prev-gasolio')?.textContent || ''), null, { timeout: 8000 }).catch(() => {});
    ok('prezzo del gasolio di oggi', (await c.inputValue('#f-prev [name=gasolio]')) !== '', await c.inputValue('#f-prev [name=gasolio]'));
    await c.fill('#f-prev [name=viaggio]', oggi); await premi(c, '#f-prev [data-meteo]'); await c.waitForFunction(() => (document.querySelector('#prev-meteo')?.textContent || '').length > 5, null, { timeout: 8000 }).catch(() => {});
    ok('meteo del giorno del viaggio', /°/.test(await testo(c, '#prev-meteo')), await testo(c, '#prev-meteo'));
    await c.fill('#f-prev [name=descrizione]', ''); await c.check('#f-prev [name=frigo]'); await c.selectOption('#f-prev [name=freddo]', 'pesce'); await c.fill('#f-prev [name=pallet]', '6');
    ok('regola di legge per il pesce fresco', /853\/2004/.test(await testo(c, '#legge-freddo')), await testo(c, '#legge-freddo'));
    await foto(c, '31-preventivo-form');
    const somma = await testo(c, '#prev-somma'); ok('totale calcolato', /€/.test(somma), somma.slice(0, 60));
    await premi(c, '#f-prev [type=submit]'); await c.waitForSelector('#v-preventivo.su', { timeout: 6000 }); await foto(c, '32-preventivo', true);
    ok('mappa del percorso nel preventivo', !!(await c.$('#v-preventivo .mappa-prev svg polyline.strada')));
    await premi(c, '#v-preventivo a[href^="#stampa"]'); await c.waitForSelector('#v-stampa.su .foglio-stampa'); await foto(c, '33-stampa', true);
    await c.emulateMedia({ media: 'print' }); await c.waitForTimeout(200);
    const st = await c.evaluate(() => [getComputedStyle(document.querySelector('.cima')).display, getComputedStyle(document.querySelector('#v-stampa .non-stampa')).display, getComputedStyle(document.querySelector('.foglio-stampa')).backgroundColor]);
    ok('in stampa restano solo il foglio bianco', st[0] === 'none' && st[1] === 'none' && st[2] === 'rgb(255, 255, 255)', st.join(' / '));
    await c.pdf?.({ path: path.join(D, '34-preventivo.pdf'), format: 'A4' }).catch(() => {}); await c.emulateMedia({ media: 'screen' });
    await c.goto(BASE + '/#tariffe'); await c.waitForSelector('#f-tariffe'); await foto(c, '35-tariffe');

    // ---------- Direzione: recapiti, messaggi, busta paga ----------
    await c.goto(BASE + '/#direzione'); await c.waitForSelector('#v-direzione.su'); await premi(c, '[data-tab="recapiti"]'); await premi(c, '[data-modifica-dir]'); await c.waitForSelector('#f-dir');
    await c.fill('#f-dir [name=telefono]', '06 1234567'); await c.fill('#f-dir [name=cellulare]', '333 1234567'); await c.fill('#f-dir [name=email]', 'direzione@example.it'); await c.fill('#f-dir [name=emailPaghe]', 'paghe@example.it'); await c.fill('#f-dir [name=orari]', 'lun-ven 8-17');
    await premi(c, '#f-dir [data-sede-base]'); await foto(c, '36-recapiti-form'); await premi(c, '#f-dir [type=submit]'); await c.waitForTimeout(700);
    await a.waitForTimeout(800); await a.evaluate(() => dispatchEvent(new Event('online'))); await a.goto(BASE + '/#direzione'); await a.waitForSelector('#v-direzione.su #f-msg', { timeout: 8000 });
    await a.selectOption('#f-msg [name=argomento]', 'paghe'); await a.fill('#f-msg [name=testo]', 'Buongiorno, nella busta di novembre mancano gli straordinari del 14.'); await foto(a, '37-scrivi-direzione'); await premi(a, '#f-msg [type=submit]'); await a.waitForTimeout(900);
    ok('il messaggio di Anna compare nella chat', /straordinari/.test(await testo(a, '#v-direzione .chat')));
    await premi(a, '[data-tab="recapiti"]'); await a.waitForTimeout(300); const tel = await a.$$eval('#v-direzione .contatti a', (l) => l.map((x) => x.getAttribute('href')));
    ok('recapiti con chiamata, WhatsApp, SMS ed email', tel.some((h) => h.startsWith('tel:')) && tel.some((h) => h.startsWith('https://wa.me/39')) && tel.some((h) => h.startsWith('sms:')) && tel.some((h) => h.startsWith('mailto:')), tel.join(' '));
    await foto(a, '38-recapiti-autista');
    await c.waitForTimeout(1500); await c.evaluate(() => dispatchEvent(new Event('online'))); await c.goto(BASE + '/#direzione'); await c.waitForTimeout(900); await foto(c, '39-messaggi-capo');
    ok('chi gestisce vede la conversazione di Anna', /Anna Verdi/.test(await testo(c, '#v-direzione')));
    // busta paga in PDF solo per Anna
    const pdf = path.join(DATI, 'Verdi Anna novembre.pdf'); fs.writeFileSync(pdf, '%PDF-1.4\n1 0 obj << /Type /Catalog >> endobj\ntrailer << /Root 1 0 R >>\n%%EOF\n' + ' '.repeat(200));
    await premi(c, '[data-tab="documenti"]'); await premi(c, '[data-buste]'); await c.waitForSelector('#f-buste'); await c.setInputFiles('#f-buste [name=file]', pdf); await c.waitForTimeout(400); await foto(c, '40-buste');
    const scelto = await c.$eval('#f-buste select[name=p0]', (x) => x.options[x.selectedIndex]?.textContent || '').catch(() => '');
    ok('la busta trova da sola la persona dal nome del file', /Anna/.test(scelto), scelto);
    await premi(c, '#f-buste [type=submit]'); await c.waitForTimeout(2500);
    const docs = await c.evaluate(async () => (await (await fetch('/api/sync?da=0', { headers: { 'X-Dama': '1' } })).json()).docs.filter((d) => d.tipo === 'documento').map((d) => d.dati));
    ok('busta paga salvata sul server', docs.length === 1 && docs[0].categoria === 'busta', JSON.stringify(docs.map((d) => d.titolo)));
    await a.waitForTimeout(1500); await a.evaluate(() => dispatchEvent(new Event('online'))); await a.goto(BASE + '/#direzione?tab=documenti'); await a.waitForTimeout(1200); await premi(a, '[data-tab="documenti"]'); await a.waitForTimeout(400); await foto(a, '41-documenti-autista');
    ok('Anna vede la sua busta paga', !!(await a.$('#v-direzione #dir-corpo [data-apri-doc]')) && /novembre/i.test(await testo(a, '#v-direzione #dir-corpo')), (await testo(a, '#v-direzione #dir-corpo')).slice(0, 90));
    const st2 = docs[0] ? await a.evaluate(async (id) => (await fetch('/allegati/' + id)).status, docs[0].allegato) : 0; ok('Anna scarica il PDF', st2 === 200, String(st2));

    // ---------- mappamondo ----------
    await c.goto(BASE + '/#mappamondo'); await c.waitForSelector('#globo'); await c.waitForTimeout(1200); await foto(c, '42-mappamondo');
    const pix = await c.$eval('#globo', (x) => { const g = x.getContext('2d'), d = g.getImageData(0, 0, x.width, x.height).data; let n = 0; for (let i = 0; i < d.length; i += 16) if (d[i] + d[i + 1] + d[i + 2] > 60) n++; return n; });
    ok('il mappamondo è disegnato', pix > 1000, pix + ' punti chiari');
    await premi(c, '[data-vista="roma"]'); await c.waitForTimeout(1400); await foto(c, '43-mappamondo-roma');
    const piatt = await c.$('[data-aggiungi-piatt]'); if (piatt) { await premi(c, '[data-aggiungi-piatt]'); await c.waitForTimeout(2500); }
    ok('il CAR si aggiunge come piattaforma', /CAR/.test(await testo(c, '#globo-elenco')), (await testo(c, '#globo-elenco')).slice(0, 120));
    await c.fill('#globo-cerca [name=q]', 'Tokyo').catch(async () => { await c.fill('#globo-cerca input', 'Tokyo'); }); await c.press('#globo-cerca input', 'Enter'); await c.waitForTimeout(1600); await foto(c, '44-mappamondo-tokyo');
    ok('ricerca di un posto nel mondo', /Tokyo/.test(await testo(c, '#globo-info')), await testo(c, '#globo-info'));

    // ---------- musica rock ----------
    // la musica parte da sola al primo tocco nell'app (qui: il tasto per entrare)
    await c.goto(BASE + '/#musica'); await c.waitForSelector('#mu-si'); await c.waitForTimeout(600);
    const st0 = await c.evaluate(() => window.DamaMusica?.stato?.()); ok('la musica rock parte da sola', st0?.suona === true, `${st0?.nome} · ${st0?.bpm} bpm in ${st0?.tono}`);
    ok('il tasto della musica in alto è acceso', await c.$eval('#musica-tasto', (x) => !x.hidden && x.classList.contains('suona')).catch(() => false));
    const eq = await c.$$eval('#mu-eq i', (l) => l.filter((x) => /scaleY\((0\.[1-9]|1)/.test(x.style.transform)).length); ok('l’equalizzatore si muove', eq > 0, eq + ' barre su 16');
    await foto(c, '45-musica'); await premi(c, '#mu-si'); await c.waitForTimeout(400);
    ok('la musica si spegne', (await c.evaluate(() => window.DamaMusica?.stato?.().suona)) === false);
    await premi(c, '#mu-salta'); await c.waitForTimeout(800); const st1 = await c.evaluate(() => window.DamaMusica?.stato?.());
    ok('un altro brano la riaccende', st1?.suona === true && st1?.nome !== '', st1?.nome);
    await premi(c, '#musica-tasto'); await c.waitForTimeout(300); ok('il tasto in alto la spegne', (await c.evaluate(() => window.DamaMusica?.stato?.().suona)) === false);
    await c.goto(BASE + '/#integrazioni'); await c.waitForTimeout(500); await foto(c, '46-integrazioni');
    await c.goto(BASE + '/#altro'); await c.waitForTimeout(500); await foto(c, '47-altro', true);
    // tema chiaro sulle schermate nuove
    await c.evaluate(() => localStorage.setItem('colori.desilog', JSON.stringify({ q: Date.now(), t: 'chiaro' }))); await c.goto(BASE + '/#direzione'); await c.reload({ waitUntil: 'networkidle' }); await c.waitForTimeout(900); await foto(c, '48-direzione-chiaro');
  } catch (x) { errori.push('PROVA INTERROTTA: ' + x.message); }
  console.log(esiti.join('\n')); console.log('ERRORI:', errori.length ? '\n' + errori.join('\n') : 'nessuno'); console.log('foto in', D);
  await fine(errori.length ? 1 : 0);
})().catch((x) => { console.error('PROVA FALLITA:', x.message); process.exit(1); });
