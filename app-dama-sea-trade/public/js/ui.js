/* Dama Sea Trade: pezzi dell'interfaccia (icone, fogli, avvisi) */
export const h = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const P = {
  oggi: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.4 2.4"/>', schede: '<path d="M3.500 8.500 6 6h12a2.500 2.500 0 0 1 2.500 2.500V18a2.500 2.500 0 0 1-2.500 2.500H6A2.500 2.500 0 0 1 3.500 18Z"/><path d="M8 3h9M8 12h8M8 16h4.500"/>',
  conti: '<path d="M4 20.500h16M6.500 17v-5M12 17V5.500M17.500 17V9.500"/>', altro: '<rect x="4" y="4" width="6.500" height="6.500" rx="2"/><rect x="13.500" y="4" width="6.500" height="6.500" rx="2"/><rect x="4" y="13.500" width="6.500" height="6.500" rx="2"/><path d="M16.750 13.500v6.500M13.500 16.750H20"/>',
  piu: '<path d="M12 5v14M5 12h14"/>', x: '<path d="m6 6 12 12M18 6 6 18"/>', su: '<path d="m6 15 6-6 6 6"/>', giu: '<path d="m6 9 6 6 6-6"/>', dx: '<path d="m9 6 6 6-6 6"/>', sx: '<path d="m15 6-6 6 6 6"/>',
  mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.500 11.500a6.500 6.500 0 0 0 13 0M12 18v3"/>', chat: '<path d="M4 6.500A2.500 2.500 0 0 1 6.500 4h11A2.500 2.500 0 0 1 20 6.500v7a2.500 2.500 0 0 1-2.500 2.500H10l-4.500 4v-4A2 2 0 0 1 4 14Z"/>',
  pesce: '<path d="M3 12c3-5 8.500-6.500 13-3.500L20.500 6v12L16 15.500C11.500 18.500 6 17 3 12Z"/><path d="M7.500 11.300v.1"/>', metro: '<path d="M3 8.500h18v7H3Z"/><path d="M7 8.500v3M11 8.500v4M15 8.500v3M18.500 8.500v3"/>', bilancia: '<path d="M5 20.500h14l-1.500-11h-11Z"/><path d="M9 9.500a3 3 0 1 1 6 0M12 16l1.700-2.600"/>', scudo: '<path d="M12 3.500 5 6v5.500c0 4.300 2.900 7.400 7 9 4.100-1.600 7-4.700 7-9V6Z"/><path d="m9 11.800 2.200 2.200L15.200 10"/>',
  nuvola: '<path d="M7 18.500a4 4 0 0 1-.5-8 5.500 5.500 0 0 1 10.600-.8 4.400 4.400 0 0 1-.1 8.800Z"/><path d="M12 11v5M9.800 13.800 12 16l2.200-2.200"/>', storia: '<path d="M4 12a8 8 0 1 0 2.500-5.800L4 8.500"/><path d="M4 4v4.500h4.500M12 8v4.300l3 1.700"/>', chiave: '<circle cx="8" cy="15.500" r="4.500"/><path d="m11.300 12.200 8.200-8.200M16 7.500l3 3"/>',
  camion: '<path d="M3 6.500h11v10H3ZM14 10h3.800L21 13.300v3.200h-7"/><circle cx="7.500" cy="17.500" r="2"/><circle cx="17.500" cy="17.500" r="2"/>', nota: '<path d="M6 3.500h12a1.500 1.500 0 0 1 1.500 1.500v14a1.500 1.500 0 0 1-1.500 1.500H6A1.500 1.500 0 0 1 4.500 19V5A1.500 1.500 0 0 1 6 3.500Z"/><path d="m8 9 1.200 1.200L11.500 8M14 9.200h2.500M8 15l1.200 1.200 2.300-2.200M14 15.200h2.500"/>',
  mappa: '<path d="M4 6.200 9 4l6 2.200L20 4v13.800L15 20l-6-2.200L4 20Z"/><path d="M9 4v13.800M15 6.200V20"/>', ancora: '<circle cx="12" cy="5.300" r="2.200"/><path d="M12 7.500V20.500M8 10.500h8M4.500 13.500c.4 4 3.300 7 7.500 7s7.100-3 7.500-7"/>', lente: '<circle cx="10.500" cy="10.500" r="6"/><path d="m15 15 5 5"/>', soldi: '<rect x="3.500" y="6.500" width="17" height="11.500" rx="2"/><circle cx="12" cy="12.200" r="2.600"/><path d="M6.500 9.500v.1M17.500 15v.1"/>',
  perc: '<path d="M18.500 5.500 5.500 18.500"/><circle cx="7.500" cy="7.500" r="2.500"/><circle cx="16.500" cy="16.500" r="2.500"/>', targa: '<path d="M3.500 11.500V5a1.500 1.500 0 0 1 1.500-1.500h6.500l9 9-8 8Z"/><path d="M8 8v.1"/>', righe: '<path d="M8.500 6.500H20M8.500 12H20M8.500 17.500H20M4.200 6.500v.1M4.200 12v.1M4.200 17.500v.1"/>', mail: '<rect x="3.500" y="5.500" width="17" height="13" rx="2"/><path d="m4.500 7 7.500 6 7.500-6"/>', mirino: '<circle cx="12" cy="12" r="6.500"/><path d="M12 2.800v4M12 17.200v4M2.800 12h4M17.200 12h4"/>',
  tema: '<circle cx="12" cy="12" r="8.500"/><path d="M12 3.500v17a8.500 8.500 0 0 0 0-17Z" fill="currentColor"/>', campana: '<path d="M6 16.500V11a6 6 0 1 1 12 0v5.500l1.500 1.500h-15Z"/><path d="M10 20.500h4"/>', giuso: '<path d="M12 4v11M7.500 10.800 12 15.300l4.500-4.500M5 20h14"/>', manda: '<path d="M12 15.500V4M7.500 8.200 12 3.700l4.500 4.500M5 13v5.500A1.500 1.500 0 0 0 6.500 20h11a1.500 1.500 0 0 0 1.500-1.500V13"/>',
  gruppo: '<path d="M4 19.500 5.200 16A8 8 0 1 1 8 18.700Z"/><path d="M9 10.500h6M9 13.500h4"/>',
  tel: '<path d="M6.500 4h3l1.500 4-2 1.500a11 11 0 0 0 5.500 5.500l1.500-2 4 1.500v3a2 2 0 0 1-2.200 2A15.500 15.500 0 0 1 4.500 6.200 2 2 0 0 1 6.500 4Z"/>',
  cestino: '<path d="M5 7h14M10 4h4M7 7l.8 12.500h8.400L17 7M10.500 11v5M13.500 11v5"/>', penna: '<path d="M5 19l.8-3.800L16 5l3 3L8.800 18.200Z"/><path d="m14 7 3 3"/>', via: '<path d="M8 5.500v13l10.500-6.500Z" fill="currentColor"/>', pausa: '<path d="M8.500 6v12M15.500 6v12" stroke-width="3.400"/>', stop: '<rect x="6.500" y="6.500" width="11" height="11" rx="2" fill="currentColor"/>',
  copia: '<rect x="8.500" y="8.500" width="11" height="11" rx="2.500"/><path d="M15.500 5.500a1.500 1.500 0 0 0-1.500-1H6.500a2 2 0 0 0-2 2V14a1.500 1.500 0 0 0 1 1.500"/>', cal: '<rect x="4" y="5.500" width="16" height="15" rx="3"/><path d="M4 10.500h16M8.500 3v4M15.500 3v4"/>', ok: '<path d="m5 12.500 4.700 4.700L19.500 7"/>', foto: '<path d="M4 8.500A2 2 0 0 1 6 6.500h2L9.500 4h5L16 6.500h2a2 2 0 0 1 2 2V17a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2Z"/><circle cx="12" cy="12.500" r="3.500"/>',
  uscita: '<path d="M14 4.500H7a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h7M10.500 12H20M16.500 8.500 20 12l-3.500 3.500"/>', suono: '<path d="M4.500 9.500v5h3.500l4.500 4v-13l-4.500 4Z"/><path d="M16 9a4.200 4.200 0 0 1 0 6M18.500 6.500a8 8 0 0 1 0 11"/>', aggiorna: '<path d="M19.500 12a7.500 7.500 0 1 1-2.300-5.400L19.500 9"/><path d="M19.500 4v5h-5"/>', gente: '<circle cx="9" cy="8.500" r="3.500"/><path d="M3 19.500c.5-3.500 3-5.300 6-5.300s5.500 1.800 6 5.300M15.500 5.300a3.500 3.500 0 0 1 0 6.400M17.500 14.700c2 .7 3.200 2.300 3.500 4.800"/>', canc: '<path d="M9 6h11v12H9l-5.500-6Z"/><path d="m12 9.800 4.400 4.400M16.400 9.800 12 14.200"/>', doc: '<path d="M6 3.500h8l4.500 4.500v12.500H6Z"/><path d="M13.500 3.500v5h5M9 13h6M9 16.500h4"/>', lampo: '<path d="M9.500 17.500h5M10.500 20.500h3"/><path d="M12 3.500a6 6 0 0 0-3.600 10.800c.7.6 1.100 1.300 1.100 2.200v1h5v-1c0-.9.4-1.600 1.100-2.200A6 6 0 0 0 12 3.500Z"/>', notte: '<path d="M19.500 14.500A8 8 0 0 1 9.500 4.500a8 8 0 1 0 10 10Z"/>'
};
export const ic = (n, s = 24) => `<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[n] || ''}</svg>`;

/* avvisi brevi, con un'azione se serve */
export function avviso(t, { az, fai, male, tempo } = {}) {
  const b = $('#avvisi'); while (b.children.length > 1) b.firstChild.remove();
  const e = document.createElement('div'); e.className = 'avviso' + (male ? ' male' : ''); const s = document.createElement('span'); s.textContent = t; e.append(s);
  if (az) { const k = document.createElement('button'); k.type = 'button'; k.textContent = az; k.onclick = () => { e.remove(); fai(); }; e.append(k); } else e.style.paddingRight = '17px';
  b.append(e); (document.querySelector('dialog[open]:last-of-type') || document.body).append(b); setTimeout(() => e.remove(), tempo || (az ? 7000 : male ? 6000 : 3200));
}
export const vibra = (n = 18) => { try { navigator.vibrate?.(n); } catch {} };

/* foglio dal basso: disegna() restituisce {tit, corpo, piede}; ridisegna mantiene lo scorrimento */
let pila = [];
export const aperti = () => pila.length;
export function foglio({ disegna, pronto, chiudi }) {
  const d = document.createElement('dialog'); d.className = 'foglio'; document.body.append(d); const F = { d, dati: {} };
  F.ridisegna = () => { const v = disegna(F), y = $('.corpo', d)?.scrollTop || 0; const id = document.activeElement?.id, sel = document.activeElement?.closest?.('dialog') === d ? id : ''; d.setAttribute('aria-label', v.tit); d.innerHTML = `<header><h2>${h(v.tit)}</h2><button type="button" class="tondo" data-fai="chiudi" aria-label="Chiudi">${ic('x')}</button></header><div class="corpo">${v.corpo}</div>${v.piede ? `<footer>${v.piede}</footer>` : ''}`; $('.corpo', d).scrollTop = y; if (sel) document.getElementById(sel)?.focus({ preventScroll: true }); pronto?.(F); };
  F.chiudi = () => d.close(); d.addEventListener('close', () => { pila = pila.filter(x => x !== F); if (d.contains($('#avvisi'))) document.body.append($('#avvisi')); d.remove(); document.documentElement.style.overflow = pila.length ? 'hidden' : ''; chiudi?.(F); });
  d.addEventListener('click', e => { if (e.target === d) { const r = d.getBoundingClientRect(); if (e.clientY < r.top || e.clientX < r.left || e.clientX > r.right || e.clientY > r.bottom) F.fuori ? F.fuori() : d.close(); } }); if (F.fuori) d.addEventListener('cancel', e => { e.preventDefault(); F.fuori(); });
  F.ridisegna(); pila.push(F); d.showModal(); document.documentElement.style.overflow = 'hidden'; d.focus?.(); return F;
}
export const inCima = () => pila.at(-1);
/* domanda sì/no, o con un campo */
export function chiedi({ tit, txt = '', si = 'Conferma', no = 'Annulla', male = false, campo }) {
  return new Promise(ok => {
    let r = null; const F = foglio({ disegna: () => ({ tit, corpo: `${txt ? `<p>${h(txt)}</p>` : ''}${campo ? `<label class="campo">${h(campo.nome)}<input id="chiedi-v" ${campo.attr || ''} value="${h(campo.val || '')}"></label>` : ''}`, piede: `<button type="button" class="b" data-r="no">${h(no)}</button><button type="button" class="b ${male ? 'rosso' : 'pieno'}" data-r="si">${h(si)}</button>` }), chiudi: () => ok(r) });
    F.d.addEventListener('click', e => { const b = e.target.closest('[data-r]'); if (!b) return; if (b.dataset.r === 'si') r = campo ? $('#chiedi-v', F.d).value : true; F.chiudi(); });
    if (campo) { const i = $('#chiedi-v', F.d); i.focus(); i.addEventListener('keydown', e => { if (e.key === 'Enter') { r = i.value; F.chiudi(); } }); }
  });
}
export async function scarica(nome, dati, tipo, condividi) {
  const b = dati instanceof Blob ? dati : new Blob([dati], { type: tipo }), f = new File([b], nome, { type: (tipo || b.type).split(';')[0] });
  if (condividi && navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f], title: nome }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  const a = document.createElement('a'), u = URL.createObjectURL(b); a.href = u; a.download = nome; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000);
}
export const numero = v => { v = String(v ?? '').trim().replace(/\s|€/g, ''); if (v.includes(',')) v = v.replace(/\./g, '').replace(',', '.'); return /^\d+(\.\d+)?$/.test(v) ? Number(v) : NaN; };
