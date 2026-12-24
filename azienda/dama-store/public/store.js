// Dama Store sul telefono: riconosce iPad e browser dentro le altre app, manda il link, installa dal computer.
(() => {
  'use strict';
  const h = document.documentElement, UA = navigator.userAgent, $ = (s, d = document) => d.querySelector(s), $$ = (s, d = document) => [...d.querySelectorAll(s)];
  // niente zoom involontario su iPhone
  for (const t of ['gesturestart', 'gesturechange']) document.addEventListener(t, (x) => x.preventDefault(), { passive: false });

  // l'iPad si presenta come un Mac: ha lo schermo a tocco
  const ipad = /Macintosh/.test(UA) && navigator.maxTouchPoints > 1;
  if (ipad) {
    h.dataset.dispositivo = 'iphone'; const m = $('.modo[data-modo="iphone"]'), c = $('.metti');
    if (m && c) { c.append($('.passi', m)); m.remove(); } else if (m) m.open = true; // nella pagina di un'app i passi stanno sotto i pulsanti, come su iPhone
  }
  if (ipad || /iPad/.test(UA)) { const g = $$('.metti .passi li, .modo[data-modo="iphone"] .passi li')[1]; if (g) $('p', g).innerHTML = 'Tocca <b>Condividi</b>, in alto a destra.'; } // sull'iPad il tasto è già lì
  const ios = ipad || /iPhone|iPod|iPad/.test(UA), android = /Android/.test(UA);

  let tempo; const detto = $('.detto');
  const di = (t) => { detto.textContent = t; detto.hidden = false; clearTimeout(tempo); tempo = setTimeout(() => { detto.hidden = true; }, 2600); };

  // dentro Instagram, Facebook, TikTok... non si installa niente: si passa al browser vero
  const dove = /Instagram/.test(UA) ? 'Instagram' : /FBAN|FBAV|FB_IAB/.test(UA) ? 'Facebook' : /musical_ly|Bytedance|TikTok/i.test(UA) ? 'TikTok' : /Snapchat/.test(UA) ? 'Snapchat' : /LinkedInApp/.test(UA) ? 'LinkedIn' : (ios && !navigator.standalone && !/Safari\//.test(UA)) || /; wv\)/.test(UA) ? 'un’altra app' : '';
  const box = $('[data-dentro]');
  if (dove && box) {
    const a = $('a', box), qui = location.href;
    $('p', box).textContent = `Sei dentro ${dove}: da qui non si installa. Apri la pagina in ${ios ? 'Safari' : 'Chrome'}.`;
    a.href = ios ? 'x-safari-' + qui : `intent://${location.host}${location.pathname}#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=${encodeURIComponent(qui)};end`;
    $('span', a).textContent = ios ? 'Apri in Safari' : 'Apri in Chrome'; box.hidden = false; h.dataset.ospite = ''; // un pulsante solo: prima si esce da lì
  }
  // aperto dall'icona sull'iPhone: i pulsanti devono finire in Safari, dove si può installare
  if (ios && navigator.standalone) $$('a[data-per="iphone"]').forEach((a) => { a.href = 'x-safari-' + a.href; });

  // manda il link: la finestra «Condividi» del telefono, altrimenti lo copia
  $$('[data-manda]').forEach((b) => b.addEventListener('click', async () => {
    const text = b.dataset.manda, url = b.dataset.url;
    if (navigator.share) { try { await navigator.share({ text, url }); return; } catch (x) { if (x.name === 'AbortError') return; } }
    try { await navigator.clipboard.writeText(`${text} ${url}`); di('Link copiato: incollalo in un messaggio'); } catch { di(url); }
  }));

  // Chrome ed Edge recenti installano un'app anche da un'altra pagina: un clic e basta
  if ('install' in navigator) $$('a[data-manifest]').forEach((a) => a.addEventListener('click', async (x) => {
    x.preventDefault(); a.setAttribute('aria-busy', 'true');
    try { await navigator.install({ manifest: a.dataset.manifest, manifestId: a.dataset.id }); di('Installata: la trovi tra le app'); } catch (y) { if (y.name !== 'AbortError') location.href = a.href; } finally { a.removeAttribute('aria-busy'); }
  }));
})();
