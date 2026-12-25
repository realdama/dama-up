// Prova dell'interfaccia di Dama Shield come su un iPhone: controlli, password, attivazione, segnalazione, gestione
const { chromium } = require('playwright'); const D = process.argv[2], BASE = process.argv[3] || 'http://localhost:3101';
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1' });
  const p = await ctx.newPage(); const errori = [];
  p.on('console', (m) => { if (m.type() === 'error') errori.push('console: ' + m.text()); }); p.on('pageerror', (x) => errori.push('pagina: ' + x.message));
  const foto = async (n) => { await p.waitForTimeout(350); await p.screenshot({ path: `${D}/${n}.png`, fullPage: true }); };
  await p.goto(BASE + '/#controlla', { waitUntil: 'networkidle' }); await foto('01-controlla');
  await p.click('[data-es="0"]'); await p.waitForSelector('.verdetto'); await foto('02-verdetto-pacco');
  console.log('verdetto pacco:', await p.textContent('.verdetto .testa b'));
  await p.fill('#testo', 'https://www.poste.it/'); await p.click('#vai'); await p.waitForTimeout(400); console.log('verdetto poste:', await p.textContent('.verdetto .testa b'));
  await p.goto(BASE + '/#password'); await p.fill('#pw', 'juventus1'); await foto('03-password'); console.log('password:', (await p.textContent('#forza')).slice(0, 60));
  await p.goto(BASE + '/#allerta'); await foto('04-allerta');
  await p.goto(BASE + '/#entra'); await p.waitForSelector('#f-attiva'); await foto('05-attiva');
  await p.fill('#f-attiva [name=codice]', 'PROVA1234'); await p.fill('#f-attiva [name=nome]', 'Manuel'); await p.fill('#f-attiva [name=pin]', '482916'); await p.click('#f-attiva [type=submit]');
  await p.waitForTimeout(1200); console.log('dopo attivazione hash:', await p.evaluate(() => location.hash), 'avatar:', await p.textContent('#io-tasto'));
  await p.goto(BASE + '/#segnala'); await p.click('[data-tipo="whatsapp"]'); await p.fill('#f-segnala [name=testo]', 'Ciao mamma ho cambiato numero, mi fai un bonifico urgente?'); await p.click('#f-segnala [type=submit]'); await p.waitForTimeout(800); await foto('06-segnalato');
  await p.goto(BASE + '/#sicurezza'); await p.waitForSelector('#v-sicurezza .spunta'); await p.click('#v-sicurezza .spunta >> nth=0'); await p.click('#v-sicurezza .spunta >> nth=3'); await foto('07-sicurezza');
  await p.goto(BASE + '/#gestione'); await p.waitForTimeout(900); await foto('08-gestione');
  await p.click('[data-s="app"]'); await p.waitForTimeout(600); await foto('09-stato-app');
  await p.click('[data-s="numeri"]'); await p.waitForTimeout(600); await foto('10-numeri');
  await p.click('[data-s="profili"]'); await p.waitForTimeout(500); await p.click('[data-inv="membro"]'); await p.waitForTimeout(500); await foto('11-profili'); console.log('invito:', (await p.textContent('#codice')).slice(0, 40));
  await p.goto(BASE + '/#altro'); await foto('12-altro');
  await p.goto(BASE + '/#qr'); await foto('13-qr');
  await p.goto(BASE + '/#app'); await foto('14-app');
  await p.goto(BASE + '/privacy.html'); await foto('15-privacy');
  // tema scuro
  const s = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, colorScheme: 'dark', isMobile: true }); const q = await s.newPage(); q.on('pageerror', (x) => errori.push('scuro: ' + x.message));
  await q.goto(BASE + '/#controlla'); await q.click('[data-es="1"]'); await q.waitForSelector('.verdetto'); await q.waitForTimeout(300); await q.screenshot({ path: `${D}/16-scuro.png`, fullPage: true });
  console.log('ERRORI:', errori.length ? errori.join('\n') : 'nessuno'); await b.close();
})();
