// Prova dell'interfaccia di Dama Wallet come su un iPhone
const { chromium } = require('playwright'); const D = process.argv[2], BASE = 'http://localhost:3102';
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, acceptDownloads: true, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1' });
  const p = await ctx.newPage(); const errori = [];
  p.on('console', (m) => { if (m.type() === 'error') errori.push('console: ' + m.text()); }); p.on('pageerror', (x) => errori.push('pagina: ' + x.message));
  const premi = async (sel) => { await p.$eval(sel, (b) => b.scrollIntoView({ block: 'center' })); await p.waitForTimeout(80); try { await p.click(sel, { timeout: 3000, force: true }); } catch (er) { const i = await p.$eval(sel, (b) => { const r = b.getBoundingClientRect(), el = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return { r: [r.x, r.y, r.width, r.height].map(Math.round), hit: el && el.outerHTML.slice(0, 160), dis: b.disabled, pe: getComputedStyle(b).pointerEvents, op: getComputedStyle(b).opacity }; }); console.log('BLOCCATO', JSON.stringify(i)); await p.screenshot({ path: D + '/bloccato.png' }); throw er; } };
  const foto = async (n) => { await p.waitForTimeout(400); await p.screenshot({ path: `${D}/${n}.png` }); };
  await p.goto(BASE + '/', { waitUntil: 'networkidle' }); await p.waitForSelector('#f-attiva'); await foto('01-attiva');
  await p.fill('#f-attiva [name=codice]', 'PROVA1234'); await p.fill('#f-attiva [name=nome]', 'Manuel Rossi'); await p.fill('#f-attiva [name=pin]', '482916'); await p.click('#f-attiva [type=submit]');
  await p.waitForTimeout(1500); console.log('dopo attivazione:', await p.evaluate(() => location.hash));
  // carta: prima con il numero intero (deve essere bloccato), poi giusta
  await p.goto(BASE + '/#carte'); await p.click('[data-nuova-carta]'); await p.fill('#f-conto [name=nome]', 'Carta 4111 1111 1111 1111'); await premi('#f-conto [type=submit]'); await p.waitForTimeout(300);
  console.log('carta intera:', await p.textContent('.brindisi'));
  await p.fill('#f-conto [name=nome]', 'Intesa'); await p.selectOption('#f-conto [name=circuito]', 'visa'); await p.fill('#f-conto [name=banca]', 'Intesa Sanpaolo'); await p.fill('#f-conto [name=ultime4]', '4242'); await p.fill('#f-conto [name=scadenza]', '08/29'); await p.fill('#f-conto [name=iniziale]', '1.250,00'); await premi('#f-conto [type=submit]'); await foto('02-carte');
  // spesa dal tasto +
  await p.goto(BASE + '/#oggi'); await p.click('#fab'); await p.fill('#f-mov [name=importo]', '23,50'); await p.click('#f-mov [data-cat="cat-spesa"]'); await p.fill('#f-mov [name=nota]', 'Mercato del sabato'); await foto('03-nuova-spesa'); await premi('#f-mov [type=submit]'); await p.waitForTimeout(300); console.log('dopo spesa:', await p.evaluate(() => [document.querySelector('#foglio')?.open, document.querySelector('.brindisi')?.textContent]));
  await p.click('[data-nuovo="entrata"]'); await p.fill('#f-mov [name=importo]', '1800'); await p.click('#f-mov [data-cat="cat-stipendio"]'); await p.fill('#f-mov [name=nota]', 'Stipendio'); await premi('#f-mov [type=submit]'); await p.waitForTimeout(300);
  await p.click('#fab'); await p.fill('#f-mov [name=importo]', '64,90'); await p.click('#f-mov [data-cat="cat-ristoranti"]'); await p.click('#f-mov [data-vis="io"]'); await premi('#f-mov [type=submit]'); await p.waitForTimeout(300);
  await p.click('#fab'); await p.fill('#f-mov [name=importo]', '120'); await p.click('#f-mov [data-cat="cat-bollette"]'); await p.fill('#f-mov [name=nota]', 'Luce'); await premi('#f-mov [type=submit]'); await p.waitForTimeout(500);
  await foto('04-oggi');
  // budget
  await p.goto(BASE + '/#budget'); await p.click('[data-nuovo-budget]'); await p.fill('#f-bud [name=limite]', '400'); await premi('#f-bud [type=submit]');
  await p.click('[data-nuovo-budget]'); await p.selectOption('#f-bud [name=categoria]', 'cat-spesa'); await p.fill('#f-bud [name=limite]', '25'); await premi('#f-bud [type=submit]'); await foto('05-budget');
  // scadenza e pagata
  await p.goto(BASE + '/#scadenze'); await p.click('[data-nuova-ric]'); await p.fill('#f-ric [name=nome]', 'Netflix'); await p.fill('#f-ric [name=importo]', '13,99'); await premi('#f-ric [type=submit]'); await p.waitForTimeout(300); await p.click('[data-pagato]'); await foto('06-scadenze');
  // obiettivo
  await p.goto(BASE + '/#obiettivi'); await p.click('[data-nuovo-obi]'); await p.fill('#f-obi [name=nome]', 'Vacanze in Sicilia'); await p.fill('#f-obi [name=traguardo]', '1500'); await premi('#f-obi [type=submit]'); await p.waitForTimeout(300); await p.click('[data-metti]'); await p.click('[data-q="5000"]'); await premi('#f-metti [type=submit]'); await foto('07-obiettivi');
  await p.goto(BASE + '/#movimenti'); await foto('08-movimenti');
  await p.goto(BASE + '/#statistiche'); await foto('09-statistiche');
  await p.goto(BASE + '/#famiglia'); await p.waitForTimeout(500); await p.click('[data-invito="membro"]'); await p.waitForTimeout(500); await foto('10-famiglia'); console.log('invito:', (await p.textContent('#codice-inv')).slice(0, 30));
  await p.goto(BASE + '/#esporta'); const [dl] = await Promise.all([p.waitForEvent('download'), p.click('[data-csv="tutto"]')]); const f = await dl.path(); console.log('CSV:', require('fs').readFileSync(f, 'utf8').split('\n').slice(0, 3).join(' | '));
  await p.goto(BASE + '/#altro'); await foto('11-altro');
  await p.goto(BASE + '/#avvisi'); await p.waitForTimeout(500); await foto('12-avvisi'); console.log('avvisi:', await p.$$eval('#v-avvisi .voce b', (l) => l.map((x) => x.textContent)));
  await p.goto(BASE + '/#oggi'); await p.click('#occhio'); await foto('13-nascosti');
  // senza rete: la spesa resta in coda e parte dopo
  await ctx.setOffline(true); await p.click('#occhio'); await p.click('#fab'); await p.fill('#f-mov [name=importo]', '5'); await p.click('#f-mov [data-cat="cat-altro"]'); await premi('#f-mov [type=submit]'); await p.waitForTimeout(500);
  const coda = await p.evaluate(() => JSON.parse(localStorage.getItem(Object.keys(localStorage).find((k) => k.startsWith('wallet.dati.')))).coda.length); console.log('in coda senza rete:', coda);
  await ctx.setOffline(false); await p.evaluate(() => dispatchEvent(new Event('online'))); await p.waitForTimeout(1500);
  const coda2 = await p.evaluate(() => JSON.parse(localStorage.getItem(Object.keys(localStorage).find((k) => k.startsWith('wallet.dati.')))).coda.length); console.log('in coda dopo:', coda2);
  const s = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, colorScheme: 'dark', isMobile: true, storageState: await ctx.storageState() }); const q = await s.newPage(); q.on('pageerror', (x) => errori.push('scuro: ' + x.message));
  await q.goto(BASE + '/#oggi', { waitUntil: 'networkidle' }); await q.waitForTimeout(800); await q.screenshot({ path: `${D}/14-scuro.png` });
  console.log('ERRORI:', errori.length ? errori.join('\n') : 'nessuno'); await b.close();
})();
