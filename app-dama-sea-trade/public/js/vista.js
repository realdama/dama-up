/* Dama Sea Trade: «Che pesce è?». La foto si guarda prima sul telefono (specie, senza rete), poi con i colori di branchie e occhio,
   poi con la risposta completa di Claude, ChatGPT o Gemini se il responsabile ha scritto una chiave. La foto non si salva mai. */
import { D, api } from './dati.js'; import { $, h, ic, avviso, chiedi } from './ui.js';
import { azioni, viste, capo, sotto, indietro, bott, ridisegna, messaggio, riga } from './comune.js';
import { NON_SA } from './catalogo.js'; import { S, P, mini, altre } from './enciclopedia.js';

const F = { img: null, url: '', zoom: 1, x: .5, y: .5, esito: null, fase: '', scarico: 0, risp: null, chiede: false, prova: '', colore: {}, n: 0, errore: '' }; let occhio = null, tm;

/* ---------- la foto: si rimpicciolisce subito, così resta leggera ---------- */
async function apri(file) {
  let b; try { b = await createImageBitmap(file, { imageOrientation: 'from-image' }); } catch { try { b = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = URL.createObjectURL(file); }); } catch { return avviso('Questa foto non si apre: provane un’altra.', { male: true }); } }
  const w = b.width || b.naturalWidth, a = b.height || b.naturalHeight, s = Math.min(1, 1500 / Math.max(w, a)), c = document.createElement('canvas'); c.width = Math.round(w * s); c.height = Math.round(a * s); const x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; x.drawImage(b, 0, 0, c.width, c.height); b.close?.(); const u = document.createElement('canvas'); u.width = u.height = 1; const m = u.getContext('2d'); m.drawImage(c, 0, 0, 1, 1); F.medio = `rgb(${[...m.getImageData(0, 0, 1, 1).data].slice(0, 3)})`;
  Object.assign(F, { img: c, zoom: 1, x: .5, y: .5, esito: null, risp: null, colore: {}, prova: '', errore: '', fase: '' }); ridisegna(); riconosci();
}
azioni.vFile = () => {}; // il campo è in un'etichetta: il tocco apre da solo la fotocamera o le foto
const lato = () => Math.min(F.img.width, F.img.height) / F.zoom, zona = () => { const l = lato(), m = (v, t) => l >= t ? (t - l) / 2 : Math.max(0, Math.min(t - l, v * t - l / 2)); return [m(F.x, F.img.width), m(F.y, F.img.height), l]; };
const largo = () => Math.min(F.img.width, F.img.height) / Math.max(F.img.width, F.img.height); // da qui in su la foto si vede tutta intera
const metti = (g, n) => { const [x, y, l] = zona(); if (F.zoom < 1) { g.fillStyle = F.medio; g.fillRect(0, 0, n, n); } g.imageSmoothingQuality = 'high'; g.drawImage(F.img, x, y, l, l, 0, 0, n, n); };
function dipingi() { const c = $('#v-tela'); if (!c || !F.img) return; const d = Math.min(3, devicePixelRatio || 1), l = Math.round(c.clientWidth * d); if (c.width !== l) c.width = c.height = l; metti(c.getContext('2d'), l); }
const quadro = (n, q = .9) => { const c = document.createElement('canvas'); c.width = c.height = Math.min(n, Math.round(lato())); metti(c.getContext('2d'), c.width); return new Promise(ok => c.toBlob(ok, 'image/jpeg', q)); };

/* ---------- il riconoscitore sul telefono: i pezzi stanno in /pesce/, si scaricano la prima volta ---------- */
async function riconosci() {
  if (!F.img) return; const n = ++F.n; F.fase = 'guardo'; F.errore = ''; aggiornaE();
  try { const b = await quadro(1100, .94); F.foto = quadro(1280); const m = await import('/pesce/riconosci.js'), { prime } = await m.riconosci(b, x => { F.scarico = x; const e = $('#v-bar'); if (e && x < 1) e.style.setProperty('--x', x); else aggiornaE(); }); if (n !== F.n) return; F.fase = 'visto'; F.esito = prime.filter(x => P[x.k]).map(x => [x.k, x.p]); }
  catch (e) { if (n !== F.n) return; F.fase = 'fermo'; F.errore = navigator.onLine ? 'Il riconoscitore non è partito su questo telefono: usa le tre domande o la risposta completa.' : 'Senza rete serve averlo scaricato prima: usa le tre domande.'; console.warn('riconoscitore', e); }
  aggiornaE();
}
const sicuro = p => p >= .9 ? 'Quasi sicuro' : p >= .7 ? 'Probabile' : p >= .25 ? 'Può essere' : 'Poco probabile'; // soglie misurate: da 0,9 in su ha ragione 97 volte su 100
const dubbio = () => ['gamberi', 'cefalopodi'].includes(P[F.esito[0][0]].sez) ? '<p class="nota"><b>Attento:</b> il telefono non conosce ancora gambero rosso, viola, argentino, calamaro e totano. Se può essere uno di questi, usa <a href="#pesci/domande">tre domande</a> o la risposta completa.</p>' : '';
const esitoT = () => F.fase === 'guardo' ? `<div class="quadro guardo"><b>${F.scarico < 1 && F.scarico > 0 ? 'Scarico il riconoscitore: 22 MB, solo la prima volta' : 'Guardo la foto…'}</b><span class="barra-v" id="v-bar" style="--x:${F.scarico < 1 ? F.scarico : 1}"${F.scarico < 1 ? '' : ' data-gira'}></span></div>`
  : F.fase === 'fermo' ? `<p class="err">${h(F.errore)}</p>`
  : F.esito ? `<div class="lista simili visti">${F.esito.slice(0, 3).map(([k, p]) => `<a href="#pesce/${k}">${mini(P[k])}<span class="t"><b>${h(P[k].nome)}</b><span>${sicuro(p)}</span><i class="barra-v" style="--x:${p.toFixed(3)}"></i></span>${ic('dx')}</a>`).join('')}</div>${F.esito[0][1] < .7 ? '<p class="nota"><b>Non sono sicuro.</b> Avvicinati, tieni il pesce intero di lato e togli mani e cassette dal riquadro.</p>' : `<p class="nota">Confronta sempre con i segni della scheda: ${h(S.SCHEDE[F.esito[0][0]].r[0].toLowerCase())}.</p>`}${dubbio()}` : '';
const aggiornaE = () => { const e = $('#v-e'); if (e) e.innerHTML = esitoT(); };

/* ---------- branchie e occhio: si tocca il punto e si legge il colore ---------- */
function leggiColore(e) {
  const c = $('#v-tela'), r = c.getBoundingClientRect(), g = c.getContext('2d', { willReadFrequently: true }), k = c.width / r.width, R = Math.max(3, Math.round(c.width * .018)), X = Math.round((e.clientX - r.left) * k), Y = Math.round((e.clientY - r.top) * k), d = g.getImageData(Math.max(0, X - R), Math.max(0, Y - R), R * 2, R * 2).data; let a = [0, 0, 0], n = 0; for (let i = 0; i < d.length; i += 4) { a[0] += d[i]; a[1] += d[i + 1]; a[2] += d[i + 2]; n++; } a = a.map(x => Math.round(x / n));
  const M = Math.max(...a), m = Math.min(...a), v = M / 255, s = M ? (M - m) / M : 0; let t = 0; if (M !== m) { t = M === a[0] ? (a[1] - a[2]) / (M - m) : M === a[1] ? 2 + (a[2] - a[0]) / (M - m) : 4 + (a[0] - a[1]) / (M - m); t = (t * 60 + 360) % 360; }
  F.colore[F.prova] = { c: `rgb(${a})`, ...(F.prova === 'branchie' ? branchie(t, s, v) : pupilla(s, v)) }; F.prova = ''; const y = scrollY; ridisegna(); scrollTo(0, y);
}
const branchie = (t, s, v) => (t >= 335 || t <= 14) && s > .42 && v > .25 ? { g: 3, t: 'Rosse: buon segno', d: 'Rosso vivo o porpora va bene. Controlla che non ci sia muco.' } : t > 14 && t < 42 && s > .22 && v < .7 ? { g: 1, t: 'Tendono al marrone', d: 'Il sangue è ossidato: di solito il pesce non è di giornata.' } : t >= 42 && t < 75 && s > .25 ? { g: 0, t: 'Giallastre', d: 'Se è così anche dal vivo, non comprarlo.' } : { g: 2, t: 'Pallide', d: 'Può essere stato dissanguato, lavato o decongelato: guarda occhio e carne.' };
const pupilla = (s, v) => v < .3 ? { g: 3, t: 'Pupilla scura: buon segno', d: 'Deve essere anche sporgente e lucida.' } : v < .55 && s < .35 ? { g: 1, t: 'Pupilla grigia', d: 'Non è di giornata: controlla le branchie.' } : { g: 1, t: 'Occhio velato', d: 'Vecchio, decongelato, oppure solo toccato dal ghiaccio: premi la carne con un dito.' };

/* ---------- la risposta completa ---------- */
const domanda = () => `Sei un esperto del mercato ittico italiano. Guarda la foto e rispondi in italiano semplice, senza inventare niente: 1) che specie è, con nome scientifico e quanto sei sicuro; 2) qualità secondo il Regolamento CE 2406/96 (Extra, A, B o da scartare) e da quali segni lo vedi; 3) difetti visibili e che cosa fare; 4) distingui i dati leggibili sull’etichetta dalle ipotesi e non attribuire origine, trattamento o metodo di produzione dall’aspetto; 5) quali dati del lotto verificare; 6) che cosa controllare dal vivo.${F.esito ? ' Il riconoscitore del mio telefono propone: ' + F.esito.slice(0, 3).map(([k]) => P[k].nome).join(', ') + '.' : ''}`;
azioni.vChiedi = async chi => {
  const t = domanda(), copia = navigator.clipboard?.writeText(t).catch(() => {}), f = new File([await (F.foto ||= quadro(1280))], 'pesce.jpg', { type: 'image/jpeg' });
  if (navigator.canShare?.({ files: [f] })) try { await navigator.share({ files: [f], text: t }); return; } catch (e) { if (e.name === 'AbortError') return; }
  await copia; window.open(chi === 'claude' ? 'https://claude.ai/new' : 'https://chatgpt.com/', '_blank', 'noopener'); avviso('Domanda copiata: aggiungi la foto e incolla.');
};
const stato = async () => { try { occhio = await api('GET', '/api/pesce'); } catch { occhio ||= { pronto: false }; } };
azioni.vCompleta = async () => {
  if (F.chiede || !F.img) return; if (!window.Gruppo.haPermesso() && !await window.Gruppo.permesso()) return; F.chiede = true; F.risp = null; mostraR();
  try { const b = await quadro(1280, .86), dati = await new Promise(ok => { const r = new FileReader(); r.onload = () => ok(r.result.split(',')[1]); r.readAsDataURL(b); }), o = await api('POST', '/api/pesce/foto', { foto: [dati], ipotesi: (F.esito || []).slice(0, 3).map(x => x[0]) }, 120000); if (o.errore) throw new Error(o.errore); F.risp = o.risposta; if (occhio) occhio.resta = o.resta; } catch (e) { avviso(e.message, { male: true }); } finally { F.chiede = false; mostraR(); }
};
const G = { 'Extra': 'extra', 'A': 'buono', 'B': 'cosi', 'Da scartare': 'no' }, Q = { bene: 3, attenzione: 1, male: 0 };
const risposta = r => `<div class="voto ${G[r.voto] || 'boh'}"><span>${r.specie[0] ? h(r.specie[0].nome) : 'Voto'}</span><b>${h(r.voto)}</b><p>${h(r.voto_perche)}</p><small>Risponde ${h(r.da)}</small></div>
  ${r.specie.length ? `<h3 class="stacco">Che pesce è</h3><div class="lista simili">${r.specie.map(s => { const x = `${mini(P[s.chiave])}<span class="t"><b>${h(s.nome || P[s.chiave]?.nome)}</b><span>${h(s.latino)}. Sicurezza ${h(s.sicurezza)}. ${h(s.perche)}</span></span>`; return s.chiave ? `<a href="#pesce/${s.chiave}">${x}${ic('dx')}</a>` : `<div>${x}</div>`; }).join('')}</div>` : ''}
  ${r.problemi.length ? `<h3 class="stacco">Problemi che si vedono</h3><div class="lista difetti aperti">${r.problemi.map(p => `<div><i class="g${{ molto: 0, medio: 1 }[p.grave] ?? 2}" aria-hidden="true"></i><span class="t"><b>${h(p.nome)}</b><span>${h(p.dove)}. ${h(p.che_fare)}</span></span></div>`).join('')}</div>` : '<p class="nota"><b>Nessun difetto evidente</b> in questa foto.</p>'}
  ${r.segni.length ? `<h3 class="stacco">Che cosa ho guardato</h3><div class="lista difetti aperti">${r.segni.map(s => `<div><i class="g${Q[s.giudizio] ?? 'b'}" aria-hidden="true"></i><span class="t"><b>${h(s.parte)}</b><span>${h(s.vedo)}</span></span></div>`).join('')}</div>` : ''}
  <div class="cifre"><div><span class="k">Stato</span><span class="v breve">${h(r.stato)}</span></div><div><span class="k">Origine</span><span class="v breve">${h(r.origine)}</span></div></div>${r.stato_perche ? `<p class="nota">${h(r.stato_perche)}</p>` : ''}
  ${r.provenienza.length ? `<h3 class="stacco">Da dove può venire</h3><div class="origini">${r.provenienza.map(p => `<div class="quadro"><p><b>${h(p.luogo)}</b><span class="fao">sicurezza ${h(p.sicurezza)}</span></p><p>${h(p.indizio)}</p></div>`).join('')}</div>` : ''}<p class="nota">Una foto dà indizi: la prova della provenienza è l’etichetta con zona FAO e lotto.</p>
  ${r.etichetta ? `<h3 class="stacco">Sull’etichetta c’è scritto</h3><div class="quadro"><p>${h(r.etichetta)}</p></div>` : ''}${r.consigli.length || r.altre_foto.length ? `<h3 class="stacco">Adesso fai così</h3><ul class="segni">${[...r.consigli, ...r.altre_foto.map(x => 'Altra foto: ' + x)].map(x => `<li>${h(x)}</li>`).join('')}</ul>` : ''}
  ${bott('vManda', 'Manda su WhatsApp', 'pieno', 'gruppo')}`;
azioni.vManda = () => { const r = F.risp; messaggio('Controllo del pesce', [`*${r.specie[0]?.nome || 'Pesce'}*, voto ${r.voto}`, r.voto_perche, ...(r.problemi.length ? ['', 'Problemi:', ...r.problemi.map(p => `- ${p.nome}: ${p.che_fare}`)] : []), ...(r.provenienza.length ? ['', 'Provenienza possibile: ' + r.provenienza.map(p => p.luogo).join(', ')] : [])].join('\n')); };
const pezzoR = () => F.chiede ? '<div class="quadro guardo"><b>Chiedo all’esperto: ci vuole circa mezzo minuto</b><span class="barra-v" style="--x:1" data-gira></span></div>' : F.risp ? risposta(F.risp) : occhio?.pronto ? `<p class="nota">${h(occhio.chi)} guarda la foto e ti dice qualità, difetti, provenienza e che cosa fare. Oggi puoi chiederlo ancora ${occhio.resta} volte.</p>${bott('vCompleta', 'Dimmi com’è messo', 'pieno largo', 'scudo')}` : `<p class="nota">Manda la foto alla tua app: la domanda giusta è già pronta, e se non la incolla da sola è copiata.</p><div class="gr2">${bott('vChiedi:chatgpt', 'ChatGPT', '', 'chat')}${bott('vChiedi:claude', 'Claude', '', 'chat')}</div>${capo() ? `<div class="lista">${riga({ i: 'chiave', t: 'Risposta dentro l’app', s: 'Scrivi una volta la chiave di Gemini, ChatGPT o Claude', href: '#pesci/chiavi' })}</div>` : ''}`;
const mostraR = () => { const e = $('#v-r'); if (e) e.innerHTML = pezzoR(); };

/* ---------- pagina ---------- */
const scatta = pieno => `<div class="gr2 tutta scatta"><label class="b ${pieno ? 'pieno' : ''}">${ic('foto')}Scatta<input type="file" accept="image/*" capture="environment" class="sr"></label><label class="b">${ic('copia')}Galleria<input type="file" accept="image/*" class="sr"></label></div>`;
altre.foto = () => sotto('Che pesce è?', F.img ? 'Trascina la foto e usa la lente: il pesce deve riempire il riquadro, intero.' : 'Pesce intero, di lato, alla luce. Per la qualità: branchie aperte e occhio da vicino.', F.img ? `
  <div class="tutta sez"><div class="tela${F.prova ? ' prova' : ''}"><canvas id="v-tela" role="img" aria-label="La tua foto"></canvas>${F.prova ? `<span>Tocca ${F.prova === 'occhio' ? 'la pupilla' : 'le branchie'}</span>` : ''}</div>
  <label class="ingr"><span>${ic('lente', 22)}</span><input type="range" id="v-z" min="${largo().toFixed(2)}" max="4" step="0.01" value="${F.zoom}" aria-label="Ingrandisci"></label></div>
  <section class="sez tutta"><h2>Può essere</h2><div id="v-e" aria-live="polite">${esitoT()}</div></section>
  <section class="sez tutta"><h2>Com’è messo?</h2><div id="v-r" class="sez" aria-live="polite">${pezzoR()}</div></section>
  <section class="sez tutta"><h2>I colori</h2><p class="nota">Tocca un pulsante, poi tocca quel punto nella foto. La luce cambia i colori: vale come indizio.</p><div class="gr2">${[['branchie', 'Branchie'], ['occhio', 'Occhio']].map(([k, n]) => `<button type="button" class="b ${F.prova === k ? 'pieno' : ''}" data-fai="vColore:${k}">${ic('mirino')}${n}</button>`).join('')}</div>${Object.keys(F.colore).length ? `<div class="lista difetti aperti">${Object.entries(F.colore).map(([k, c]) => `<div><i class="tinta" style="--c:${c.c}" aria-hidden="true"></i><span class="t"><b>${c.t}</b><span>${c.d}</span></span></div>`).join('')}</div>` : ''}</section>
  ${scatta(false)}<div class="lista tutta">${riga({ i: 'scudo', t: 'Controllo senza foto', s: 'Poche domande e il voto', href: '#pesci/qualita' })}${riga({ i: 'lente', t: 'Non è nessuno di questi', s: 'Trovalo con tre domande', href: '#pesci/domande' })}</div>` : `
  <div class="tutta mira">${ic('pesce', 120)}</div>${scatta(true)}
  <div class="quadro tutta"><ul class="segni"><li>Anche senza rete il telefono può proporre un nome. Riconosce ${Object.keys(P).length - NON_SA.length} specie su ${Object.keys(P).length}.</li><li>La foto dà indizi visivi. Controlla origine, metodo di produzione e lotto sui documenti.</li><li>Un filetto o un trancio quasi mai si riconosce con certezza: guarda l’etichetta.</li><li>La foto non viene salvata.</li></ul></div>
  <div class="lista tutta">${riga({ i: 'giuso', t: 'Usala anche senza rete', s: tutto(), fai: 'vTutto' })}${capo() ? riga({ i: 'chiave', t: 'Risposta dentro l’app', s: occhio?.pronto ? 'Accesa, risponde ' + occhio.chi : 'Gemini, ChatGPT o Claude', href: '#pesci/chiavi' }) : ''}</div>`, indietro('Pesci', '#pesci'));
altre.foto.dopo = (_, v, stessa) => {
  if (!stessa) stato().then(() => { mostraR(); }); v.querySelectorAll('.scatta input').forEach(i => i.onchange = () => { const f = i.files[0]; i.value = ''; if (f) { F.foto = null; apri(f); } });
  const c = $('#v-tela', v), z = $('#v-z', v); if (!c) return; dipingi(); const poi = () => { F.foto = null; clearTimeout(tm); tm = setTimeout(riconosci, 450); };
  z.oninput = () => { F.zoom = +z.value; dipingi(); poi(); }; let g = null;
  c.onpointerdown = e => { if (F.prova) return leggiColore(e); g = [e.clientX, e.clientY, F.x, F.y]; c.setPointerCapture(e.pointerId); };
  c.onpointermove = e => { if (!g) return; const l = lato(), k = l / c.clientWidth, lim = (x, t) => { const m = l / 2 / t; return m >= .5 ? .5 : Math.max(m, Math.min(1 - m, x)); }; F.x = lim(g[2] - (e.clientX - g[0]) * k / F.img.width, F.img.width); F.y = lim(g[3] - (e.clientY - g[1]) * k / F.img.height, F.img.height); dipingi(); };
  c.onpointerup = c.onpointercancel = () => { if (g && (g[2] !== F.x || g[3] !== F.y)) poi(); g = null; };
};
azioni.vColore = k => { F.prova = F.prova === k ? '' : k; ridisegna(); $('.tela')?.scrollIntoView({ block: 'center' }); };

/* ---------- tutto sul telefono: foto dei pesci e riconoscitore ---------- */
const versioneFoto = 'foto-' + Object.keys(P).length + '-1';
let gira = false;
const tutto = () => {
  try { if (localStorage.getItem('ds.pesci') === versioneFoto) return 'Scaricata su questo telefono · Tocca per verificare'; } catch {}
  return 'Foto e riconoscitore · Circa 61 MB sul telefono. Usa il Wi-Fi.';
};
const fotoValida = r => r?.ok && !r.redirected && r.headers.get('content-type')?.includes('image/webp');
azioni.vTutto = async (_, b) => {
  if (gira) return;
  if (!navigator.serviceWorker?.controller || !window.caches) return avviso('Riapri l’app con la rete attiva e riprova.', {male:true});
  gira = true;
  const s = b.querySelector('.t span');
  const mostra = testo => { if (s) s.textContent = testo; };
  const l = [...new Set(Object.values(P).flatMap(p => [p.foto, ...p.foti.map(f => f.f)]).filter(Boolean))], tot = l.length;
  let n = 0, male = 0;
  try {
    try { localStorage.removeItem('ds.pesci'); } catch {}
    const libreria = await caches.open('ds-lib-2');
    const uno = async () => {
      while (l.length) {
        const u = l.shift();
        try {
          if (!fotoValida(await libreria.match(u))) {
            const r = await fetch(u, {redirect:'error'});
            if (!fotoValida(r)) throw Error('foto');
            await r.arrayBuffer();
            if (!fotoValida(await libreria.match(u))) throw Error('memoria');
          }
        } catch { male++; }
        mostra(`Foto · ${++n} di ${tot}`);
      }
    };
    await Promise.all([uno(),uno(),uno(),uno()]);
    if (!male) {
      await (await import('/pesce/riconosci.js')).preparaOcchio(x => mostra(`Riconoscitore · ${Math.round(x*100)}%`));
      const motore = await caches.open('pesce-occhio-1');
      for (const f of ['dino.bin','ort-wasm-simd-threaded.wasm']) if (!(await motore.match('/pesce/'+f))?.ok) male++;
      for (const f of ['riconosci.js','lavoro.js','ort.wasm.min.mjs','ort-wasm-simd-threaded.mjs','testa.json']) if (!(await libreria.match('/pesce/'+f))?.ok) male++;
    }
    if (!male) localStorage.setItem('ds.pesci', versioneFoto);
  } catch { male++; }
  finally { gira = false; }
  mostra(male ? 'Download incompleto. Verifica rete e spazio libero, poi riprova.' : tutto());
  avviso(male ? 'Download incompleto. Tocca per riprovare.' : 'Foto e riconoscitore disponibili senza rete.', {male:!!male});
};

/* ---------- le chiavi: le scrive solo chi gestisce, una volta; restano sul server ---------- */
const DOVE = { gemini: ['Google AI Studio', 'https://aistudio.google.com/apikey', 'La più semplice: c’è una chiave gratuita. Con quella gratuita Google può usare le foto per migliorare i suoi servizi.'], openai: ['OpenAI', 'https://platform.openai.com/api-keys', 'Si paga a consumo, è separata dall’abbonamento ChatGPT.'], claude: ['Claude Console', 'https://console.anthropic.com/settings/keys', 'Si paga a consumo, è separata dall’abbonamento Claude.'] };
altre.chiavi = () => !capo() ? sotto('Risposta dentro l’app', '', '<p class="nota tutta">Le chiavi le scrive il responsabile.</p>', indietro('Foto', '#pesci/foto')) : sotto('Risposta dentro l’app', 'Basta una chiave. La scrivi una volta, resta sul server e non torna su nessun telefono.', `<div class="tutta sez">${(occhio?.servizi || []).sort((a, b) => ['gemini', 'openai', 'claude'].indexOf(a.k) - ['gemini', 'openai', 'claude'].indexOf(b.k)).map(s => `<div class="quadro"><h2>${h(s.nome)}</h2><p class="nota">${DOVE[s.k][2]}</p>${s.acceso ? `<p><b>Accesa.</b> ${s.ufficio ? 'Usa la chiave degli uffici.' : 'La chiave finisce con «' + h(s.fine) + '».'}${occhio.primo === s.k ? ' Risponde per prima.' : ''}</p>` : `<p class="nota">La chiave si crea qui: <a href="${DOVE[s.k][1]}" target="_blank" rel="noopener">${DOVE[s.k][0]}</a></p>`}<div class="gr2">${bott('vChiave:' + s.k, s.acceso && !s.ufficio ? 'Cambia' : 'Scrivi la chiave', s.acceso ? '' : 'pieno', 'chiave')}${s.acceso && !s.ufficio ? bott('vChiaveVia:' + s.k, 'Togli', 'rosso', 'cestino') : s.acceso && occhio.primo !== s.k ? bott('vPrimo:' + s.k, 'Usa questa', '', 'ok') : ''}</div></div>`).join('') || '<p class="nota">Leggo…</p>'}</div>`, indietro('Foto', '#pesci/foto'));
altre.chiavi.dopo = (_, v, stessa) => { if (!stessa) stato().then(ridisegna); };
const manda = async (corpo, ok) => { occhio = await api('POST', '/api/pesce/chiave', corpo, 60000); avviso(ok); ridisegna(); };
azioni.vChiave = async k => { const s = occhio.servizi.find(x => x.k === k), c = await chiedi({ tit: 'Chiave di ' + s.nome, txt: 'Incollala qui: la provo subito.', si: 'Prova e salva', campo: { nome: 'Chiave', attr: 'type="password" autocomplete="off" autocapitalize="none" spellcheck="false" maxlength="300"' } }); if (c) await manda({ chi: k, chiave: c.trim() }, 'Fatto: ora risponde ' + s.nome + '.'); };
azioni.vChiaveVia = async k => { if (await chiedi({ tit: 'Tolgo la chiave?', txt: 'Il riconoscimento sul telefono continua a funzionare.', si: 'Togli', male: true })) await manda({ chi: k, chiave: null }, 'Chiave tolta.'); };
azioni.vPrimo = k => manda({ primo: k }, 'Fatto.');
addEventListener('resize', dipingi); void viste; void D;
