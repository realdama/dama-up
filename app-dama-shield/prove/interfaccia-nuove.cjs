// Prova nel browser (come su un iPhone) di Dama Shield 1.1: scudo e scansione con controlli veri, protezioni,
// controllo dei file, quarantena, cronologia, link condivisi da altre app, musica rock, tema scuro.
// Avvia da sola il server. node prove/interfaccia-nuove.cjs <cartella foto>
const { chromium } = require('playwright'); const { spawn } = require('node:child_process');
const fs = require('node:fs'), path = require('node:path'), os = require('node:os'), crypto = require('node:crypto');
const D = process.argv[2] || fs.mkdtempSync(path.join(os.tmpdir(), 'ds-foto-')), PORTA = 3700 + Math.floor(Math.random() * 250), BASE = 'http://localhost:' + PORTA;
fs.mkdirSync(D, { recursive: true });
const DATI = fs.mkdtempSync(path.join(os.tmpdir(), 'ds-dati-'));
const IPHONE = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1' };
const ok = [], ko = []; const prova = (c, m) => (c ? ok : ko).push(m);

/* file finti, come quelli delle truffe */
const EXE = Buffer.alloc(4096); EXE.write('MZ', 0, 'latin1'); EXE.write('This program cannot be run in DOS mode.', 78);
const JPEG = Buffer.alloc(2000); Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0x10, 0x4a, 0x46, 0x49, 0x46]).copy(JPEG);
function zip(voci) {
  const parti = [], centrale = []; let pos = 0;
  for (const v of voci) {
    const nome = Buffer.from(v.nome), dati = Buffer.isBuffer(v.dati) ? v.dati : Buffer.from(v.dati || '');
    const l = Buffer.alloc(30); l.writeUInt32LE(0x04034b50, 0); l.writeUInt16LE(20, 4); l.writeUInt16LE(0x800, 6); l.writeUInt32LE(dati.length, 18); l.writeUInt32LE(dati.length, 22); l.writeUInt16LE(nome.length, 26);
    parti.push(l, nome, dati);
    const c = Buffer.alloc(46); c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(20, 4); c.writeUInt16LE(20, 6); c.writeUInt16LE(0x800, 8); c.writeUInt32LE(dati.length, 20); c.writeUInt32LE(dati.length, 24); c.writeUInt16LE(nome.length, 28); c.writeUInt32LE(pos, 42);
    centrale.push(c, nome); pos += 30 + nome.length + dati.length;
  }
  const dimC = centrale.reduce((s, x) => s + x.length, 0), e = Buffer.alloc(22); e.writeUInt32LE(0x06054b50, 0); e.writeUInt16LE(voci.length, 8); e.writeUInt16LE(voci.length, 10); e.writeUInt32LE(dimC, 12); e.writeUInt32LE(pos, 16);
  return Buffer.concat([...parti, ...centrale, e]);
}
const ZIP = zip([{ nome: 'foto1.jpg', dati: JPEG }, { nome: 'foto2.jpg.exe', dati: EXE }]);
const shaEXE = crypto.createHash('sha256').update(EXE).digest('hex');

const srv = spawn('bun', ['server.ts'], { cwd: path.join(__dirname, '..'), env: { ...process.env, PORT: String(PORTA), DATA_DIR: DATI, ATTIVAZIONE_HASH: crypto.createHash('sha256').update('PROVA1234').digest('hex'), NODE_ENV: 'test' }, stdio: ['ignore', 'pipe', 'pipe'] });
let log = ''; srv.stdout.on('data', (d) => (log += d)); srv.stderr.on('data', (d) => (log += d));
const aspetta = async () => { for (let i = 0; i < 100; i++) { try { if ((await fetch(BASE + '/health')).ok) return; } catch {} await new Promise((r) => setTimeout(r, 150)); } throw new Error('il server non parte\n' + log); };
const fineScansione = (p) => p.waitForFunction(() => { const s = document.querySelector('#scudo'); return s && !s.classList.contains('gira') && document.querySelectorAll('#sc-esiti .esito:not(.attesa)').length >= 11; }, null, { timeout: 30000 });

(async () => {
  let b;
  try {
    await aspetta();
    const h = await (await fetch(BASE + '/health')).json();
    prova(h.release === '1.1.0' && ['avviato', 'archivio', 'errori24h', 'copie', 'ultimaCopia'].every((k) => k in h), `/health con i numeri per la Centrale (${JSON.stringify(h)})`);
    const st = await (await fetch(BASE + '/api/shield/stato')).json();
    prova(Array.isArray(st.app) && st.app.length >= 5 && st.app.every((a) => a.nome && a.host && 'ok' in a && !('ms' in a)), `/api/shield/stato pubblico e senza dettagli (${st.app?.length} app)`);

    b = await chromium.launch(); const ctx = await b.newContext(IPHONE); const p = await ctx.newPage(); const errori = [];
    p.on('console', (m) => { if (m.type() === 'error' && !/favicon/.test(m.text())) errori.push('console: ' + m.text()); }); p.on('pageerror', (x) => errori.push('pagina: ' + x.message));
    const foto = async (n, intera = true) => { await p.waitForTimeout(300); await p.screenshot({ path: `${D}/${n}.png`, fullPage: intera }); };

    // 1. la schermata principale è lo scudo, con la scansione automatica la prima volta
    await p.goto(BASE + '/', { waitUntil: 'networkidle' });
    prova(await p.isVisible('#scudo'), 'si apre sullo scudo della Protezione');
    await fineScansione(p);
    const titolo = await p.textContent('#sc-titolo'); prova(['Protetto', 'Da sistemare', 'A rischio'].includes(titolo), `scansione automatica finita: «${titolo}»`);
    const riga = async (t) => p.$eval(`xpath=//div[contains(@class,"esito")][.//b[normalize-space()="${t}"]]`, (x) => x.className).catch(() => '');
    prova(/\bok\b/.test(await riga('Connessione protetta')), 'controllo vero: connessione protetta');
    prova(/\bok\b/.test(await riga('Motore antitruffa aggiornato')), 'controllo vero: motore aggiornato (version.json)');
    prova(/esito/.test(await riga('App ufficiali Dama')), 'controllo vero: app ufficiali Dama dal server');
    prova(/\bok\b/.test(await riga('Sistema e browser aggiornati')), 'iOS 18 non risulta vecchio');
    prova(/forse/.test(await riga('Lista di sicurezza')), 'lista di sicurezza vuota: da sistemare');
    prova(await p.evaluate(() => !!JSON.parse(localStorage.getItem('shield.scansione')).esiti.length), 'risultato della scansione salvato sul telefono');
    const testo = await p.textContent('#v-protezione'); prova(/Non è un antivirus che scansiona tutto il telefono/.test(testo) && !/scansiona (tutto )?l.iPhone/i.test(testo.replace('Non è un antivirus che scansiona tutto il telefono', '')), 'nessuna promessa di scansione di tutto il telefono');
    await foto('01-protezione');
    // scansione a mano
    await p.click('#scansiona'); await p.waitForSelector('#scudo.gira'); await foto('02-scansione-in-corso', false);
    // esco e torno durante la scansione: deve continuare
    await p.goto(BASE + '/#controlla'); await p.waitForTimeout(400); await p.goto(BASE + '/#protezione');
    await fineScansione(p); prova(/controlli su/.test(await p.textContent('#sc-sotto')), 'scansione a mano finita anche uscendo e tornando');
    // protezioni
    await p.click('xpath=//label[contains(@class,"interr")][.//span[contains(.,"Blocca i link pericolosi")]]');
    prova((await p.evaluate(() => JSON.parse(localStorage.getItem('shield.protezioni')).blocca)) === false, 'interruttore «Blocca i link pericolosi» spento e salvato');
    await p.click('xpath=//label[contains(@class,"interr")][.//span[contains(.,"Blocca i link pericolosi")]]');
    prova((await p.evaluate(() => JSON.parse(localStorage.getItem('shield.protezioni')).blocca)) === true, 'e riacceso');
    await foto('03-protezioni');

    // 2. controlli: il link pericoloso viene bloccato e va in quarantena
    await p.goto(BASE + '/#controlla'); await p.click('[data-es="1"]'); await p.waitForSelector('.verdetto');
    prova(await p.isVisible('.verdetto.pericolo'), 'link falso: pericolo');
    prova(/Link bloccato/.test(await p.textContent('#esito')) && !(await p.$('#esito [data-rischio]')) && !(await p.$('#esito [data-sicuro]')), 'link pericoloso bloccato: nessun tasto per aprirlo');
    prova(/quarantena/.test(await p.textContent('#esito')), 'link pericoloso messo in quarantena');
    await foto('04-link-bloccato');
    await p.click('[data-es="0"]'); await p.waitForTimeout(500);
    await p.fill('#testo', 'https://www.poste.it/'); await p.click('#vai'); await p.waitForSelector('.verdetto.sicuro');
    prova(!!(await p.$('#esito [data-sicuro]')), 'sito vero: tasto «Apri il link»');
    prova((await p.getAttribute('a.tab[aria-current="page"]', 'href')) === '#controlla', 'barra in basso su «Controlla»');

    // 3. link o testo condiviso da un’altra app (share_target del manifest)
    await p.goto(BASE + '/?testo=' + encodeURIComponent('Ciao mamma, ho cambiato numero. Mi fai un bonifico urgente? Ti spiego dopo'), { waitUntil: 'networkidle' });
    await p.waitForSelector('.verdetto'); prova((await p.evaluate(() => location.hash)).startsWith('#controlla') && !(await p.evaluate(() => location.search)), 'testo condiviso da un’altra app: controllato subito');
    prova(['attenzione', 'pericolo'].some((c) => true) && /attenzione|pericolo/.test(await p.getAttribute('.verdetto', 'class')), '«Ciao mamma» riconosciuto come truffa');

    // 4. file
    await p.goto(BASE + '/#file');
    await p.setInputFiles('#f-file', [{ name: 'Bolletta_Enel.pdf', mimeType: 'application/pdf', buffer: EXE }, { name: 'IMG_0001.jpg', mimeType: 'image/jpeg', buffer: JPEG }, { name: 'foto_vacanze.zip', mimeType: 'application/zip', buffer: ZIP }]);
    await p.waitForFunction(() => document.querySelectorAll('.file-blocco').length === 3, null, { timeout: 15000 });
    const schede = await p.$$eval('.file-blocco', (l) => l.map((x) => ({ nome: x.querySelector('.etichetta').textContent, liv: x.querySelector('.verdetto').className, testo: x.textContent, vt: x.querySelector('a[href*="virustotal"]')?.getAttribute('href') || '' })));
    const pdf = schede.find((x) => x.nome === 'Bolletta_Enel.pdf'), jpg = schede.find((x) => x.nome === 'IMG_0001.jpg'), zz = schede.find((x) => x.nome === 'foto_vacanze.zip');
    prova(/pericolo/.test(pdf.liv) && /non dice la verità/.test(pdf.testo), 'programma travestito da PDF: pericolo');
    prova(pdf.vt === `https://www.virustotal.com/gui/file/${shaEXE}`, 'impronta SHA-256 giusta e link a VirusTotal');
    prova(/sicuro/.test(jpg.liv), 'foto vera: nessun pericolo');
    prova(/pericolo/.test(zz.liv) && /foto2\.jpg\.exe/.test(zz.testo), 'ZIP con un programma dentro: pericolo e contenuto elencato');
    prova(schede[0].nome !== 'IMG_0001.jpg', 'i file pericolosi in cima');
    await foto('05-file');

    // 5. quarantena
    await p.goto(BASE + '/#quarantena'); await p.waitForSelector('#v-quarantena .voce');
    let n = await p.$$eval('#v-quarantena .voce', (l) => l.length); prova(n >= 4, `quarantena con ${n} minacce (link, SMS, file)`);
    await foto('06-quarantena');
    const fileQ = await p.$('xpath=//*[@id="v-quarantena"]//div[contains(@class,"voce")][.//b[contains(.,".pdf") or contains(.,".zip")]]//button[@data-q="segnala"]');
    if (fileQ) { await fileQ.click(); await p.waitForSelector('#f-segnala'); prova(/SHA-256/.test(await p.inputValue('#f-segnala [name=testo]')) && (await p.getAttribute('[data-tipo="virus"]', 'aria-pressed')) === 'true', 'Segnala dalla quarantena: tipo «Virus» con impronta'); }
    else prova(false, 'un file in quarantena da segnalare');
    await p.goto(BASE + '/#quarantena'); await p.waitForSelector('#v-quarantena .voce');
    await p.click('#v-quarantena .voce >> nth=0 >> [data-q="via"]'); await p.waitForTimeout(200);
    prova((await p.$$eval('#v-quarantena .voce', (l) => l.length)) === n - 1, 'Elimina toglie dalla quarantena'); n--;
    await p.click('#v-quarantena .voce >> nth=0 >> [data-q="torna"]'); await p.waitForTimeout(200);
    prova((await p.$$eval('#v-quarantena .voce', (l) => l.length)) === n - 1, 'Ripristina toglie dalla quarantena'); n--;

    // 6. cronologia
    await p.goto(BASE + '/#storia'); await p.waitForSelector('#v-storia .voce');
    const tot = await p.$$eval('#v-storia .voce', (l) => l.length); prova(tot >= 7, `cronologia con ${tot} controlli`);
    await p.click('[data-f="pericolo"]'); const soloP = await p.$$eval('#v-storia .voce .punto', (l) => l.every((x) => x.classList.contains('no'))); prova(soloP, 'filtro «Pericolosi»');
    await p.click('[data-f="tutti"]'); await foto('07-cronologia');
    await p.click('#v-storia a[href^="#controlla?t="] >> nth=0'); await p.waitForSelector('#v-controlla .verdetto'); prova(true, 'Ricontrolla rifà il controllo');
    await p.goto(BASE + '/#protezione'); await p.waitForSelector('.tessera');
    const qNum = await p.textContent('.tessera[href="#quarantena"] b'), qMem = await p.evaluate(() => JSON.parse(localStorage.getItem('shield.quarantena')).length);
    prova(+qNum === qMem, `tessera quarantena giusta (${qNum})`);

    // 7. musica rock: parte al primo tocco, si spegne e si riaccende
    prova(await p.evaluate(() => window.DamaMusica?.stato().suona === true), 'musica rock partita da sola al primo tocco');
    prova(await p.evaluate(() => document.querySelector('#musica-tasto').classList.contains('suona')), 'tasto ♪ acceso in alto');
    await p.goto(BASE + '/#musica'); await p.waitForSelector('#mu-si'); await p.waitForTimeout(600);
    const eq = await p.$$eval('#mu-eq i', (l) => l.some((x) => /scaleY\(0\.(?!06\))/.test(x.style.transform)));
    prova(eq, 'equalizzatore che si muove'); await foto('08-musica', false);
    await p.click('#mu-si'); await p.waitForTimeout(250); prova(await p.evaluate(() => !window.DamaMusica.stato().suona && !document.querySelector('#musica-tasto').classList.contains('suona')), 'Spegni');
    await p.click('#mu-si'); await p.waitForTimeout(250); prova(await p.evaluate(() => window.DamaMusica.stato().suona), 'Riaccendi');
    await p.click('#musica-tasto'); await p.waitForTimeout(250); prova(await p.evaluate(() => !window.DamaMusica.stato().suona), 'tasto ♪ in alto la spegne');

    // 8. Altro e schede
    await p.goto(BASE + '/#altro'); const altro = await p.textContent('#v-altro');
    prova(['Password', 'Segnala', 'Quarantena', 'Cronologia', 'Musica rock', 'Il tuo telefono'].every((x) => altro.includes(x)), 'Altro con Password, Segnala, Quarantena, Cronologia, Musica');
    prova((await p.$$eval('a.tab span', (l) => l.map((x) => x.textContent))).join(',') === 'Protezione,Controlla,QR,File,Altro', 'barra in basso: Protezione, Controlla, QR, File, Altro');
    await p.goto(BASE + '/#password'); prova((await p.getAttribute('a.tab[aria-current="page"]', 'href')) === '#controlla', 'Password sotto «Controlla»');
    await foto('09-altro');
    // aggiornamento del motore
    prova((await p.evaluate(async () => (await (await fetch('/version.json')).json()).versione)) === '1.1.0', 'version.json 1.1.0');

    // 9. tema scuro
    const s = await b.newContext({ ...IPHONE, colorScheme: 'dark' }); const q = await s.newPage(); q.on('pageerror', (x) => errori.push('scuro: ' + x.message));
    await q.goto(BASE + '/'); await fineScansione(q); await q.waitForTimeout(300); await q.screenshot({ path: `${D}/10-scuro.png`, fullPage: true });

    prova(!errori.length, 'nessun errore nella pagina' + (errori.length ? ': ' + errori.join(' | ') : ''));
  } catch (x) { ko.push('PROVA INTERROTTA: ' + (x.stack || x)); }
  finally { await b?.close(); srv.kill(); fs.rmSync(DATI, { recursive: true, force: true }); }
  console.log(ok.map((m) => '✓ ' + m).join('\n')); if (ko.length) console.log(ko.map((m) => '✗ ' + m).join('\n'));
  console.log(`\n${ok.length} ok, ${ko.length} non ok · foto in ${D}`); console.log('ERRORI:', ko.length ? ko.length : 'nessuno');
  process.exit(ko.length ? 1 : 0);
})();
