/* Dama: il foglio «Installa l'app». È lo stesso file in tutte le app: si copia così com'è, non si modifica.
   In pagina, prima possibile:  <script src="/js/installa.js" defer></script>
   - si apre da solo quando l'indirizzo finisce con ?installa (è quello che usano i pulsanti di Dama Store);
   - dall'app si apre con Installa.apri(); Installa.dentro dice se l'app è già aperta dalla sua icona.
   Nome e icona li legge dal manifest. I colori si cambiano dal foglio di stile dell'app:
     dama-installa { --i-titolo: Bangers; --i-colore: #ff6d00; --i-su: #0b1020; --i-sfondo: #fff; --i-testo: #0b1020; --i-bordo: #0b1020; }
   Senza --i-titolo il titolo va in grassetto nel carattere dell'app.
   Va bene anche con una Content-Security-Policy severa: niente stili o script scritti nella pagina, niente indirizzi esterni. */
(() => {
  'use strict';
  if (window.Installa) return;
  const UA = navigator.userAgent, N = navigator;
  const ipad = /iPad/.test(UA) || (/Macintosh/.test(UA) && N.maxTouchPoints > 1), ios = ipad || /iPhone|iPod/.test(UA), android = /Android/.test(UA), mac = !ios && /Macintosh/.test(UA);
  const dentro = () => N.standalone === true || ['standalone', 'fullscreen', 'minimal-ui', 'window-controls-overlay'].some((m) => matchMedia(`(display-mode: ${m})`).matches);
  const altro = /CriOS|EdgiOS|FxiOS|OPT\/|OPiOS|DuckDuckGo|Brave/.test(UA), safari = /Version\/(\d+)[\d.]* .*Safari\//.test(UA) && !/Chrome|Chromium|Android/.test(UA) ? +RegExp.$1 : 0;
  const ospite = /Instagram/.test(UA) ? 'Instagram' : /FBAN|FBAV|FB_IAB/.test(UA) ? 'Facebook' : /musical_ly|Bytedance|TikTok/i.test(UA) ? 'TikTok' : /Snapchat/.test(UA) ? 'Snapchat' : /LinkedInApp/.test(UA) ? 'LinkedIn' : /; wv\)/.test(UA) || (ios && !altro && !/Safari\//.test(UA)) ? 'un’altra app' : '';

  let evento = null, stato = '', host = null, D = null, app = { nome: document.title, icona: '' };
  addEventListener('beforeinstallprompt', (x) => { x.preventDefault(); evento = x; if (D?.open && stato !== 'fatto') disegna(); });
  addEventListener('appinstalled', () => { evento = null; stato = 'fatto'; if (D?.open) disegna(); });

  const T = {
    condividi: '<path d="M12 15V3.500M8 7.500l4-4 4 4"/><path d="M8 10.500H5.500v10h13v-10H16"/>', punti: '<path d="M5.500 12h.01M12 12h.01M18.500 12h.01" stroke-width="3.600"/>', puntiv: '<path d="M12 5.500v.01M12 12v.01M12 18.500v.01" stroke-width="3.600"/>', righe: '<path d="M4.500 7h15M4.500 12h15M4.500 17h15"/>',
    piu: '<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 8.500v7M8.500 12h7"/>', fatto: '<path d="m5 12.500 4.500 4.500L19 7"/>', giu: '<path d="M12 4v11M7.500 11l4.500 4.500 4.500-4.500"/><path d="M5 20h14"/>', freccia: '<path d="M12 4v15M5 12.500l7 7 7-7"/>', finestra: '<path d="M13.500 4.500h6v6M19.500 4.500l-9 9"/><path d="M17.500 14v5.500h-13v-13H10"/>', x: '<path d="m6 6 12 12M18 6 6 18"/>',
  };
  const ic = (n) => `<svg viewBox="0 0 24 24" aria-hidden="true">${T[n]}</svg>`, h = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const HOME = ['piu', 'Scegli <b>Aggiungi alla schermata Home</b>', 'Se non c’è, scorri fino in fondo'];

  /** Che cosa scrivere, secondo il telefono e il browser che si hanno in mano. dove = l'angolo in cui sta il tasto da toccare. */
  function guida() {
    if (stato === 'fatto') return { testo: `Fatto: trovi l’icona tra le tue app. Chiudi questa pagina e apri ${h(app.nome)} da lì.`, passi: [] };
    if (dentro()) return { testo: 'È già installata su questo dispositivo.', passi: [] };
    if (ospite) return { testo: `Sei dentro ${ospite}: da qui non si installa.`, tasto: ios ? 'Apri in Safari' : 'Apri in Chrome', fai: 'browser', copia: true, passi: [['punti', `Non si apre? Tocca <b>•••</b> e scegli <b>Apri nel browser</b>`]] };
    if (evento || (!ios && 'install' in N && stato !== 'no')) return { testo: 'Avrà la sua icona, come tutte le altre app.', tasto: 'Installa', fai: 'subito', passi: [] };
    if (ios && altro) return { dove: 'ad', passi: [['condividi', 'Tocca <b>Condividi</b>', 'In Chrome è in alto, accanto all’indirizzo'], HOME, ['fatto', 'Tocca <b>Aggiungi</b>']], copia: true };
    if (ios && (safari >= 26)) return { dove: ipad ? 'ad' : 'bd', passi: [ipad ? ['condividi', 'Tocca <b>Condividi</b>, in alto a destra'] : ['punti', 'Tocca <b>•••</b> in basso a destra, poi <b>Condividi</b>', 'Se vedi già Condividi, tocca subito quello'], HOME, ['fatto', 'Lascia acceso <b>Apri come app web</b> e tocca <b>Aggiungi</b>']] };
    if (ios) return { dove: ipad ? 'ad' : 'bc', passi: [['condividi', `Tocca <b>Condividi</b>, ${ipad ? 'in alto a destra' : 'in basso al centro'}`], HOME, ['fatto', 'Tocca <b>Aggiungi</b>, in alto a destra']] };
    if (android && /SamsungBrowser/.test(UA)) return { dove: 'bd', passi: [['righe', 'Tocca il menu <b>☰</b> in basso a destra'], ['piu', 'Scegli <b>Aggiungi pagina a</b>, poi <b>Schermata Home</b>'], ['fatto', 'Conferma con <b>Aggiungi</b> o <b>Installa</b>']] };
    if (android && /Firefox/.test(UA)) return { passi: [['puntiv', 'Tocca <b>⋮</b> accanto all’indirizzo'], ['giu', 'Scegli <b>Installa</b> o <b>Aggiungi a schermata Home</b>', 'Può essere dentro Altro'], ['fatto', 'Conferma con <b>Aggiungi</b>']] };
    if (android) return { dove: 'ad', passi: [['puntiv', 'Tocca <b>⋮</b> in alto a destra'], ['giu', 'Scegli <b>Installa app</b> o <b>Aggiungi a schermata Home</b>'], ['fatto', 'Conferma con <b>Installa</b>']] };
    if (mac && safari) return { passi: [['righe', 'Nel menu in alto apri <b>File</b>'], ['piu', 'Scegli <b>Aggiungi al Dock</b>'], ['fatto', 'Conferma con <b>Aggiungi</b>']] };
    if (/Firefox/.test(UA)) return { testo: 'Firefox sul computer non installa le app: apri questa pagina con Chrome o Edge.', copia: true, passi: [] };
    return { dove: 'ad', passi: [['giu', 'Clicca il segno di installazione in fondo alla barra dell’indirizzo'], ['puntiv', 'Non c’è? Apri il menu <b>⋮</b> e cerca <b>Installa</b>', 'In Edge: App, poi Installa questo sito come app']] };
  }

  const STILE = `:host{all:initial;font-family:inherit;--c:var(--i-colore,#ff6d00);--su:var(--i-su,#0b1020);--sf:var(--i-sfondo,#fff);--t:var(--i-testo,#0b1020);--b:var(--i-bordo,#0b1020);--f:var(--i-filo,3px)}
*{box-sizing:border-box;-webkit-tap-highlight-color:transparent;touch-action:manipulation}
dialog{border:0;padding:0;margin:auto auto 0;width:100%;max-width:560px;max-height:none;background:none;color:var(--t);overflow:visible;font-size:18px;line-height:1.35}
dialog::backdrop{background:#04081ac4}
.s{position:relative;background:var(--sf);border:var(--f) solid var(--b);border-bottom:0;border-radius:26px 26px 0 0;padding:20px 20px calc(env(safe-area-inset-bottom,0px) + 22px);max-height:calc(100dvh - env(safe-area-inset-top,0px) - 70px);overflow-y:auto;overscroll-behavior:contain}
.i{display:grid;grid-template-columns:68px minmax(0,1fr) 46px;gap:14px;align-items:center}
.i img{width:68px;height:68px;border-radius:17px;border:var(--f) solid var(--b);object-fit:cover;background:var(--b);display:block}
h2{margin:0;font-family:var(--i-titolo,inherit);font-weight:400;font-size:32px;line-height:1.04;letter-spacing:.01em;overflow-wrap:break-word;text-wrap:balance}h2.g{font-weight:800;font-size:25px;letter-spacing:0}
p{margin:0}.i+p{margin-top:16px}
.x{align-self:start;justify-self:end;width:46px;height:46px;border-radius:50%;border:var(--f) solid var(--b);background:var(--sf);color:var(--t);display:grid;place-items:center;padding:0;cursor:pointer}
svg{width:25px;height:25px;fill:none;stroke:currentColor;stroke-width:2.5;stroke-linecap:round;stroke-linejoin:round;display:block;flex:none}
ol{list-style:none;margin:18px 0 0;padding:0;display:grid;gap:14px}
li{display:grid;grid-template-columns:50px minmax(0,1fr);gap:14px;align-items:center}
li>span{position:relative;width:50px;height:50px;border-radius:50%;background:var(--c);color:var(--su);border:var(--f) solid var(--b);display:grid;place-items:center}
small{display:block;font-size:15.500px;opacity:.78}b{font-weight:800}
.b{display:flex;align-items:center;justify-content:center;gap:10px;width:100%;min-height:58px;margin-top:18px;padding:10px 18px;border:var(--f) solid var(--b);border-radius:16px;background:var(--c);color:var(--su);font-family:inherit;font-weight:800;font-size:19px;line-height:1.2;text-decoration:none;cursor:pointer;box-shadow:0 4px 0 var(--b);transition:transform .12s ease-out}
.b.c{background:var(--sf);color:var(--t)}.b:active{transform:translateY(3px)}
:focus-visible{outline:4px solid var(--c);outline-offset:3px}h2:focus{outline:0}
.d{position:fixed;z-index:2;width:58px;height:58px;border-radius:50%;background:var(--c);color:var(--su);border:var(--f) solid var(--b);display:grid;place-items:center;pointer-events:none;animation:q 1s ease-in-out infinite alternate}
.d svg{width:32px;height:32px;stroke-width:3.2}
.d.ad{top:calc(env(safe-area-inset-top,0px) + 14px);right:14px;--g:180deg}.d.bd{bottom:calc(env(safe-area-inset-bottom,0px) + 14px);right:16px}.d.bc{bottom:calc(env(safe-area-inset-bottom,0px) + 14px);left:calc(50% - 29px)}
.s:has(+.d.bd),.s:has(+.d.bc){padding-bottom:calc(env(safe-area-inset-bottom,0px) + 90px)}
@keyframes q{from{transform:rotate(var(--g,0deg)) translateY(-7px)}to{transform:rotate(var(--g,0deg)) translateY(5px)}}
@media (min-width:640px){dialog{margin:auto}.s{border-bottom:var(--f) solid var(--b);border-radius:26px;padding:26px}}
@media (prefers-reduced-motion:reduce){.d{animation:none;transform:rotate(var(--g,0deg))}.b{transition:none}}`;

  function disegna() {
    const g = guida(), t = host.shadowRoot;
    D.innerHTML = `<div class="s"><div class="i"><img src="${h(app.icona)}" alt="" width="68" height="68"><h2 tabindex="-1" id="t">Installa ${h(app.nome)}</h2><button class="x" type="button" data-f="chiudi" aria-label="Chiudi">${ic('x')}</button></div>
${g.testo ? `<p>${g.testo}</p>` : ''}${g.tasto ? (g.fai === 'browser' ? `<a class="b" href="${h(fuori())}">${ic('finestra')}${g.tasto}</a>` : `<button class="b" type="button" data-f="${g.fai}">${ic('giu')}${g.tasto}</button>`) : ''}
${g.passi.length ? `<ol>${g.passi.map(([i, a, b]) => `<li><span>${ic(i)}</span><p>${a}${b ? `<small>${b}</small>` : ''}</p></li>`).join('')}</ol>` : ''}${g.copia ? `<button class="b c" type="button" data-f="copia">Copia l’indirizzo</button>` : ''}</div>${g.dove ? `<div class="d ${g.dove}" aria-hidden="true">${ic('freccia')}</div>` : ''}`;
    // senza un carattere da titolo suo, il nome va in grassetto
    if (!getComputedStyle(host).getPropertyValue('--i-titolo').trim()) t.querySelector('h2').className = 'g';
  }
  const fuori = () => ios ? 'x-safari-' + location.origin + '/?installa' : `intent://${location.host}/?installa#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=${encodeURIComponent(location.origin + '/?installa')};end`;

  const azioni = {
    chiudi: () => D.close(),
    async subito() {
      try { if (evento) { const x = evento; evento = null; await x.prompt(); const { outcome } = await x.userChoice; if (outcome !== 'accepted') return D.close(); } else await N.install(); stato = 'fatto'; } catch (x) { if (x.name === 'AbortError') return; stato = 'no'; }
      disegna();
    },
    async copia(b) { try { await N.clipboard.writeText(location.origin + '/?installa'); b.textContent = 'Copiato: incollalo nel browser'; } catch { b.textContent = location.host; } },
  };

  async function monta() {
    if (host) return;
    host = document.createElement('dama-installa'); const t = host.attachShadow({ mode: 'open' });
    try { const f = new CSSStyleSheet(); f.replaceSync(STILE); t.adoptedStyleSheets = [f]; } catch { t.append(Object.assign(document.createElement('style'), { textContent: STILE })); }
    D = document.createElement('dialog'); D.setAttribute('aria-labelledby', 't'); t.append(D); document.body.append(host);
    D.addEventListener('click', (x) => { const b = x.target.closest('[data-f]'); if (b) azioni[b.dataset.f](b); else if (x.target === D) D.close(); });
    const l = document.querySelector('link[rel="manifest"]');
    try { const m = await (await fetch(l.href)).json(), i = (m.icons || []).filter((x) => !/maskable|monochrome/.test(x.purpose || '')).sort((a, b) => Math.abs(parseInt(a.sizes) - 192) - Math.abs(parseInt(b.sizes) - 192))[0]; app = { nome: m.short_name && m.name.length > 16 ? m.short_name : m.name, icona: i ? new URL(i.src, l.href).href : '' }; } catch { app.icona = document.querySelector('link[rel="apple-touch-icon"]')?.href || ''; }
  }
  async function apri() { await monta(); disegna(); if (!D.open) D.showModal(); host.shadowRoot.querySelector('h2').focus({ preventScroll: true }); }

  window.Installa = { apri, get dentro() { return dentro(); }, get subito() { return !!evento || (!ios && 'install' in N); } };

  const q = new URLSearchParams(location.search);
  if (q.has('installa')) {
    q.delete('installa'); const r = q.toString(); history.replaceState(history.state, '', location.pathname + (r ? '?' + r : '') + location.hash);
    if (!dentro()) { if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', apri); else apri(); }
  }
})();
