// Prova dell'interfaccia di DamaLog come su un iPhone: chi gestisce (mezzi, clienti, giro, invito) e un autista
// (turno, guida, consegna con firma, problema, rifornimento senza rete, fine turno). node prove/interfaccia.cjs <cartella foto> <porta>
const { chromium } = require('playwright'); const D = process.argv[2], BASE = 'http://localhost:' + (process.argv[3] || 3111);
const IPHONE = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, acceptDownloads: true, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1' };
(async () => {
  const b = await chromium.launch(), errori = [];
  const pagina = async (nome) => { const ctx = await b.newContext(IPHONE), p = await ctx.newPage(); p.on('console', (m) => { if (m.type() === 'error' && !/ERR_INTERNET_DISCONNECTED|Failed to load resource/.test(m.text())) errori.push(nome + ' console: ' + m.text()); }); p.on('pageerror', (x) => errori.push(nome + ' pagina: ' + x.message)); p.on('dialog', (d) => d.accept()); return { ctx, p }; };
  const premi = async (p, sel) => { await p.waitForSelector(sel, { timeout: 5000 }); await p.$eval(sel, (x) => x.scrollIntoView({ block: 'center' })); await p.waitForTimeout(60); await p.click(sel, { timeout: 3000, force: true }); };
  const foto = async (p, n) => { await p.waitForTimeout(350); const lw = await p.evaluate(() => [document.documentElement.scrollWidth, innerWidth]); if (lw[0] > lw[1] + 1) errori.push(`${n}: la pagina esce dallo schermo (${lw[0]} > ${lw[1]})`); const fw = await p.evaluate(() => { const d = document.querySelector('#foglio[open]'); return d ? [d.scrollWidth, d.clientWidth] : null; }); if (fw && fw[0] > fw[1] + 1) errori.push(`${n}: il foglio esce dallo schermo`); await p.screenshot({ path: `${D}/${n}.png` }); };
  const brindisi = async (p) => (await p.$('.brindisi')) ? (await p.textContent('.brindisi')) : '';
  // ---------- chi gestisce ----------
  const { p: c } = await pagina('capo');
  await c.goto(BASE + '/', { waitUntil: 'networkidle' }); await c.waitForSelector('#f-attiva'); await foto(c, '01-attiva');
  await c.fill('#f-attiva [name=codice]', 'PROVA-1234'); await c.fill('#f-attiva [name=nome]', 'Manuel'); await c.fill('#f-attiva [name=pin]', '482916'); await c.click('#f-attiva [type=submit]');
  await c.waitForSelector('[data-inizia]'); await foto(c, '02-turno-fuori');
  await c.goto(BASE + '/#mezzi'); await premi(c, '#fab'); await c.fill('#f-mezzo [name=nome]', 'Iveco Daily frigo'); await c.fill('#f-mezzo [name=targa]', 'FX 482 LM'); await c.selectOption('#f-mezzo [name=tipo]', 'frigo'); await c.check('#f-mezzo [name=frigo]'); await c.fill('#f-mezzo [name=tmin]', '0'); await c.fill('#f-mezzo [name=tmax]', '2'); await c.fill('#f-mezzo [name=km]', '182450'); await c.fill('#f-mezzo [name=s_revisione]', '2027-01-08'); await c.fill('#f-mezzo [name=s_assicurazione]', '2027-06-30'); await premi(c, '#f-mezzo [type=submit]');
  await c.waitForSelector('#v-mezzo.su h1'); await foto(c, '03-mezzo');
  await c.goto(BASE + '/#clienti');
  for (const [n, cit, ind, tel, tipo] of [['Mercato ittico di Palermo', 'Palermo', 'Via Messina Marine 32', '091 6161616', 'cliente'], ['Pescheria del Porto', 'Mazara del Vallo', 'Lungomare Fata Morgana 5', '0923 943210', 'entrambi'], ['Ristorante Il Delfino', 'Sferracavallo', 'Via Torretta 80', '091 530282', 'cliente']]) {
    await premi(c, '#fab'); await c.fill('#f-cliente [name=nome]', n); await c.selectOption('#f-cliente [name=tipo]', tipo); await c.fill('#f-cliente [name=indirizzo]', ind); await c.fill('#f-cliente [name=citta]', cit); await c.fill('#f-cliente [name=telefono]', tel); await c.fill('#f-cliente [name=orari]', 'lun-sab 5:00-11:00'); await premi(c, '#f-cliente [type=submit]'); await c.waitForTimeout(200);
  }
  await foto(c, '04-clienti');
  await c.goto(BASE + '/#squadra'); await c.waitForSelector('#v-squadra details:has([data-invito]) summary'); await c.click('#v-squadra details:has([data-invito]) summary'); await c.click('[data-invito="membro"]'); await c.waitForSelector('#codice-inv .codice'); const codice = (await c.textContent('#codice-inv .codice')).trim(); await foto(c, '05-squadra'); console.log('invito:', codice);
  // ---------- l'autista entra con l'invito ----------
  const { ctx: ca, p: a } = await pagina('autista');
  await a.goto(BASE + '/', { waitUntil: 'networkidle' }); await a.waitForSelector('#f-entra'); await foto(a, '06-entra');
  await a.click('details.carta summary'); await a.fill('#f-invito [name=codice]', codice); await a.fill('#f-invito [name=nome]', 'Luca'); await a.fill('#f-invito [name=pin]', '739154'); await a.click('#f-invito [type=submit]'); await a.waitForSelector('[data-inizia]');
  // ---------- chi gestisce prepara il giro per Luca ----------
  await c.goto(BASE + '/#giri'); await c.waitForTimeout(400); await c.evaluate(() => fetch('/api/profili', { headers: { 'X-Dama': '1' } }));
  await c.reload({ waitUntil: 'networkidle' }); await c.goto(BASE + '/#giri'); await premi(c, '#fab'); await c.fill('#f-giro [name=nome]', 'Giro Palermo nord'); await c.fill('#f-giro [name=partenza]', '05:30');
  await c.selectOption('#f-giro [name=autista]', { label: 'Luca' }); await c.selectOption('#f-giro [name=mezzo]', { index: 1 });
  const tappe = [['Mercato ittico di Palermo', '12', '120', '12 casse di gambero rosso', '150'], ['Ristorante Il Delfino', '3', '25', 'Ricciola e tonno', ''], ['Pescheria del Porto', '', '', 'Ritiro cassette vuote', '']];
  for (const [n, colli, kg, merce, inc] of tappe) { await premi(c, '#f-giro [data-tappa-mod="-1"]'); await c.selectOption('#f-tappa [name=cliente]', await c.$eval('#f-tappa [name=cliente]', (x, n) => [...x.options].find((o) => o.textContent.startsWith(n))?.value, n)); if (merce.startsWith('Ritiro')) await c.click('#f-tappa [data-tt="ritiro"]'); await c.fill('#f-tappa [name=colli]', colli); await c.fill('#f-tappa [name=kg]', kg); await c.fill('#f-tappa [name=merce]', merce); await c.fill('#f-tappa [name=incasso]', inc); await c.fill('#f-tappa [name=dalle]', '06:00'); await c.fill('#f-tappa [name=alle]', '09:00'); await premi(c, '#f-tappa [type=submit]'); await c.waitForSelector('#f-giro'); }
  await foto(c, '07-nuovo-giro'); await premi(c, '#f-giro [type=submit]'); await c.waitForSelector('#v-giro.su .tappa'); await foto(c, '08-giro-capo');
  // ---------- l'autista: turno, guida, consegna ----------
  await a.waitForTimeout(500); await a.evaluate(() => dispatchEvent(new Event('online'))); await a.goto(BASE + '/#turno'); await a.waitForTimeout(1200);
  await premi(a, '[data-inizia]'); await a.waitForSelector('#f-inizio'); await a.selectOption('#f-inizio [name=mezzo]', { index: 1 }); await foto(a, '09-inizia'); await premi(a, '#f-inizio [type=submit]');
  await a.waitForSelector('[data-stato="guida"]'); await premi(a, '[data-stato="guida"]'); await a.waitForTimeout(300); await foto(a, '10-in-guida');
  await a.goto(BASE + '/#giri'); await a.waitForTimeout(500); await foto(a, '11-giri-autista'); await premi(a, '#v-giri a.voce'); await a.waitForSelector('#v-giro.su [data-esito]'); await foto(a, '12-giro-autista');
  await premi(a, '#v-giro [data-esito]'); await a.waitForSelector('#f-esito'); await a.fill('#f-esito [name=nome]', 'Sig. Rizzo');
  const bx = await a.$eval('#firma', (x) => { const r = x.getBoundingClientRect(); return [r.x, r.y, r.width, r.height]; }); await a.mouse.move(bx[0] + 30, bx[1] + 100); await a.mouse.down(); for (let i = 0; i < 30; i++) await a.mouse.move(bx[0] + 30 + i * 9, bx[1] + 100 + Math.sin(i / 3) * 30); await a.mouse.up();
  await a.fill('#f-esito [name=gradi]', '1,5'); await foto(a, '13-esito'); await premi(a, '#f-esito [type=submit]'); await a.waitForTimeout(500); console.log('esito:', await brindisi(a));
  await premi(a, '#v-giro [data-esito]:not(.b:not(.primo))'); await a.waitForTimeout(200);
  const esiti = await a.$$('#v-giro button.primo[data-esito]'); await esiti[0].scrollIntoViewIfNeeded(); await esiti[0].click({ force: true }); await a.waitForSelector('#f-esito'); await a.click('#f-esito [data-st="problema"]'); await a.selectOption('#f-esito [name=motivo]', 'chiuso'); await a.fill('#f-esito [name=note]', 'Saracinesca abbassata, richiamare'); await premi(a, '#f-esito [type=submit]'); await a.waitForTimeout(600); await foto(a, '14-giro-dopo');
  // ---------- senza rete ----------
  await ca.setOffline(true); await a.evaluate(() => dispatchEvent(new Event('offline'))); await a.goto(BASE + '/#rifornimenti'); await a.waitForTimeout(300); await premi(a, '#fab'); await a.fill('#f-rif [name=litri]', '62,4'); await a.fill('#f-rif [name=importo]', '104,20'); await a.fill('#f-rif [name=luogo]', 'Q8 Bagheria'); await premi(a, '#f-rif [type=submit]'); await a.waitForTimeout(800);
  console.log('senza rete:', await a.textContent('#rete-t')); await foto(a, '15-senza-rete');
  await ca.setOffline(false); await a.evaluate(() => dispatchEvent(new Event('online'))); await a.waitForTimeout(2000); console.log('con la rete:', await a.textContent('#rete-t'));
  // ---------- fine turno ----------
  await a.goto(BASE + '/#turno'); await a.waitForTimeout(400); await premi(a, '[data-fine]'); await a.waitForSelector('#f-fine'); await a.fill('#f-fine [name=kmFine]', '182690'); await foto(a, '16-fine'); await premi(a, '#f-fine [type=submit]'); await a.waitForTimeout(600); console.log('fine turno:', await brindisi(a)); await foto(a, '17-turno-dopo');
  await a.goto(BASE + '/#piano'); await a.waitForTimeout(300); await foto(a, '18-piano-autista');
  // ---------- chi gestisce vede tutto ----------
  await c.waitForTimeout(800); await c.goto(BASE + '/#turno'); await c.waitForTimeout(1500); await foto(c, '19-turno-capo');
  await c.goto(BASE + '/#avvisi'); await c.waitForTimeout(800); console.log('avvisi capo:', await c.$$eval('#v-avvisi .voce b', (l) => l.map((x) => x.textContent))); await foto(c, '20-avvisi');
  await c.goto(BASE + '/#riepilogo'); await c.waitForTimeout(500); await foto(c, '21-riepilogo');
  await c.goto(BASE + '/#piano'); await c.waitForTimeout(300); await premi(c, '[data-nuovo-piano]'); await c.selectOption('#f-piano [name=persona]', { label: 'Luca' }); await premi(c, '#f-piano [type=submit]'); await c.waitForTimeout(300); await foto(c, '22-piano');
  await c.goto(BASE + '/#altro'); await foto(c, '23-altro');
  await c.goto(BASE + '/#esporta'); const [dl] = await Promise.all([c.waitForEvent('download'), c.click('[data-csv="turni"]')]); console.log('CSV turni:', require('fs').readFileSync(await dl.path(), 'utf8').split('\n').slice(0, 2).join(' | '));
  const [dl2] = await Promise.all([c.waitForEvent('download'), c.click('[data-csv="giri"]')]); console.log('CSV giri:', require('fs').readFileSync(await dl2.path(), 'utf8').split('\n').length - 1, 'righe');
  const g = await c.evaluate(async () => (await (await fetch('/api/sync?da=0', { headers: { 'X-Dama': '1' } })).json()).docs.filter((d) => d.tipo === 'esito').map((d) => [d.dati.stato, d.dati.nome, !!d.dati.firma]));
  console.log('esiti sul server:', JSON.stringify(g));
  // ---------- tema chiaro ----------
  await c.evaluate(() => { localStorage.setItem('colori.desilog', JSON.stringify({ q: Date.now(), t: 'chiaro' })); }); await c.goto(BASE + '/#turno'); await c.reload({ waitUntil: 'networkidle' }); await c.waitForTimeout(800); await foto(c, '24-chiaro');
  console.log('ERRORI:', errori.length ? errori.join('\n') : 'nessuno'); await b.close();
})().catch((x) => { console.error('PROVA FALLITA:', x.message); process.exit(1); });
