/* Dama Sea Trade, Mappa: porti, mercati e contatti sulla carta, distanze. La carta è nostra (coste Natural Earth): niente servizi esterni, e la posizione resta sul telefono. */
import * as C from './calcoli.js'; import * as A from './aste.js'; import * as M from './commercio.js'; import { LUOGHI, luogo } from './luoghi.js';
import { $, h, ic, avviso, foglio } from './ui.js';
import { azioni, viste, vede, T, tutti, mercati, chiusure, riga, testata, plur, ridisegna, chiusa, vedeQualcosa } from './comune.js';

const S = { m: null, box: null, strato: null, linea: null, io: null, da: '', a: '', vedi: '' };
const num = n => n.toLocaleString('it-IT', { maximumFractionDigits: n < 20 ? 1 : 0 });
/* tutto quello che ha un posto sulla carta: [chiave, nome, tipo, lat, lon] */
const posti = () => {
  const l = []; if (S.io) l.push({ k: 'io', n: 'Dove sono', c: 'io', lat: S.io[0], lon: S.io[1] });
  for (const m of mercati()) { const p = luogo(m.nome) || luogo(m.dove) || LUOGHI.find(x => (m.nome + ' ' + m.dove).toLowerCase().includes(x[0].toLowerCase())); if (p) l.push({ k: 'm:' + m.id, n: m.nome, c: 'mercato', lat: p[1], lon: p[2], id: m.id, porto: p[0] }); }
  for (const x of tutti('contatto')) if ('lat' in x) l.push({ k: 'c:' + x.id, n: x.nome, c: x.tipo, lat: x.lat, lon: x.lon, id: x.id });
  const presi = new Set(l.filter(x => x.porto).map(x => x.porto)); for (const [n, lat, lon] of LUOGHI) if (!presi.has(n)) l.push({ k: 'p:' + n, n, c: n === 'Roma' || n === 'Milano' ? 'citta' : 'porto', lat, lon });
  return l;
};
const trova = k => posti().find(p => p.k === k);
const GR = [['', 'Tutto'], ['mercato', 'Mercati'], ['cliente', 'Clienti'], ['fornitore', 'Fornitori'], ['porto', 'Porti']];
const IC = { io: 'mirino', mercato: 'targa', porto: 'ancora', citta: 'righe', cliente: 'gente', fornitore: 'pesce', trasporto: 'camion', altro: 'nota', gruppo: 'gruppo' };
const scelta = (id, val, primo) => { const l = posti().sort((a, b) => a.n.localeCompare(b.n, 'it')), g = [['Tu', ['io']], ['I tuoi mercati', ['mercato']], ['I tuoi contatti', ['cliente', 'fornitore', 'trasporto', 'altro']], ['Porti e città', ['porto', 'citta']]]; return `<select id="${id}"><option value="">${primo}</option>${g.map(([t, c]) => { const v = l.filter(p => c.includes(p.c)); return v.length ? `<optgroup label="${t}">${v.map(p => `<option value="${h(p.k)}" ${p.k === val ? 'selected' : ''}>${h(p.n)}</option>`).join('')}</optgroup>` : ''; }).join('')}</select>`; };
const misura = () => { const a = trova(S.da), b = trova(S.a); if (!a || !b || a.k === b.k) return ''; const km = M.distanza([a.lat, a.lon], [b.lat, b.lon]); return `<div class="cifre"><div class="uno"><span class="k">In linea d’aria</span><span class="v">${num(km)} km</span><small>${h(a.n)}, ${h(b.n)}</small></div><div><span class="k">Per mare, minimo</span><span class="v">${num(km / 1.852)} <small>miglia</small></span></div><div><a class="b" href="${strada(b, a)}" target="_blank" rel="noopener">${ic('camion')}Strada</a></div></div>`; };
const strada = (b, a) => 'https://www.google.com/maps/dir/?api=1' + (a && a.k !== 'io' ? '&origin=' + a.lat + ',' + a.lon : '') + '&destination=' + b.lat + ',' + b.lon + '&travelmode=driving';

viste.mappa = () => { if (!vedeQualcosa()) return chiusa(); return testata('Mappa') + `<div class="scelte tutta" role="group" aria-label="Che cosa vedere">${GR.map(([k, n]) => `<button type="button" class="ch" aria-pressed="${S.vedi === k}" data-fai="mappaV:${k}">${n}</button>`).join('')}</div><div id="carta" class="carta tutta"><p class="nota">Apro la carta…</p></div>
  <section class="quadro tutta"><h2>Quanto dista?</h2><div class="gr2"><label class="campo">Da${scelta('mp-da', S.da, 'Scegli')}</label><label class="campo">A${scelta('mp-a', S.a, 'Scegli')}</label></div><div id="mp-r">${misura()}</div></section>`; };
azioni.mappaV = k => { S.vedi = k; ridisegna(); setTimeout(insieme, 60); };
viste.mappa.dopo = async (_, v) => {
  for (const [i, k] of [['mp-da', 'da'], ['mp-a', 'a']]) { const s = $('#' + i, v); if (s) s.onchange = () => { S[k] = s.value; $('#mp-r', v).innerHTML = misura(); disegnaP(); inquadra(); }; }
  const q = $('#carta', v); if (!q) return; if (S.box) { q.replaceWith(S.box); S.m.invalidateSize(); return disegnaP(); }
  try { await apri(q); } catch (e) { console.error(e); if (q.isConnected) q.innerHTML = `<div class="vuoto">${ic('mappa')}<b>La carta non si è aperta</b><span>Serve la rete la prima volta, poi resta sul telefono.</span><button type="button" class="b" data-fai="mappaV:">Riprova</button></div>`; }
};
const script = u => new Promise((si, no) => { if (window.L) return si(); const s = document.createElement('script'); s.src = u; s.onload = si; s.onerror = () => no(new Error('carta')); document.head.append(s); });
let apro = null;
async function apri(q) {
  if (!apro) apro = (async () => { if (!document.querySelector('link[href="/lib/leaflet.css"]')) { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = '/lib/leaflet.css'; document.head.prepend(l); } const [t] = await Promise.all([fetch('/lib/terra.json').then(r => { if (!r.ok) throw Error('carta'); return r.json(); }), script('/lib/leaflet.js')]); return t; })().catch(e => { apro = null; throw e; });
  const t = await apro; if (S.box || !q.isConnected) return; const L = window.L, box = q; box.innerHTML = ''; S.box = box;
  const m = S.m = L.map(box, { zoomControl: false, attributionControl: false, minZoom: 2, maxZoom: 12, zoomSnap: .5, worldCopyJump: true, renderer: L.canvas({ padding: .6 }), maxBounds: [[-75, -220], [84, 220]], maxBoundsViscosity: .8 }).setView(ITALIA, 5); insieme(false);
  L.control.zoom({ position: 'topright', zoomInTitle: 'Avvicina', zoomOutTitle: 'Allontana' }).addTo(m); const G = p => { const o = []; for (let i = 0; i < p.length; i += 2) o.push([p[i + 1], p[i]]); return o; };
  // reticolo della carta nautica, resto del mondo, Mediterraneo in dettaglio, confini
  for (let x = -180; x <= 180; x += 10) L.polyline([[-80, x], [84, x]], { color: '#0b4dff', weight: 1, opacity: .13, interactive: false }).addTo(m); for (let y = -70; y <= 80; y += 10) L.polyline([[y, -180], [y, 180]], { color: '#0b4dff', weight: 1, opacity: .13, interactive: false }).addTo(m);
  const [x0, y0, x1, y1] = t.riquadro, terra = { color: '#07143f', weight: 1.6, fillColor: '#ffe79a', fillOpacity: 1, interactive: false }, mondo = L.layerGroup(t.mondo.map(p => L.polygon(G(p), { ...terra, weight: 1 }))).addTo(m);
  L.rectangle([[y0, x0], [y1, x1]], { stroke: false, fillColor: '#a9e2ff', fillOpacity: 1, interactive: false }).addTo(m); for (let x = -10; x <= 40; x += 2) L.polyline([[y0, x], [y1, x]], { color: '#0b4dff', weight: 1, opacity: .1, interactive: false }).addTo(m); for (let y = 28; y <= 48; y += 2) L.polyline([[y, x0], [y, x1]], { color: '#0b4dff', weight: 1, opacity: .1, interactive: false }).addTo(m);
  L.layerGroup(t.med.map(p => L.polygon(G(p), { ...terra, stroke: false }))).addTo(m); L.layerGroup(t.med.map(p => L.polyline(taglio(G(p), t.riquadro), { color: '#07143f', weight: 1.6, interactive: false }))).addTo(m); L.layerGroup(t.confini.map(p => L.polyline(G(p), { color: '#07143f', weight: 1, opacity: .35, dashArray: '4 4', interactive: false }))).addTo(m);
  const io = L.control({ position: 'topleft' }); io.onAdd = () => { const b = L.DomUtil.create('button', 'qui'); b.type = 'button'; b.dataset.fai = 'mappaIo'; b.innerHTML = ic('mirino', 22) + '<span>Dove sono</span>'; L.DomEvent.disableClickPropagation(b); b.addEventListener('click', e => { e.stopPropagation(); azioni.mappaIo(); }); return b; }; io.addTo(m);
  S.strato = L.layerGroup().addTo(m); const z = () => { box.dataset.z = m.getZoom() >= 7 ? 'su' : m.getZoom() >= 5.5 ? 'medio' : 'giu'; }; m.on('zoomend', z); m.on('moveend', sfolla); z(); disegnaP(); void mondo;
}
/* il contorno non si disegna lungo i bordi del ritaglio: sembrerebbe una costa dritta */
const taglio = (l, [x0, y0, x1, y1]) => { const b = p => Math.abs(p[1] - x0) < .002 || Math.abs(p[1] - x1) < .002 || Math.abs(p[0] - y0) < .002 || Math.abs(p[0] - y1) < .002, o = []; let c = []; const g = [...l, l[0]]; for (let i = 0; i < g.length; i++) { if (c.length && b(g[i - 1]) && b(g[i])) { if (c.length > 1) o.push(c); c = []; } c.push(g[i]); } if (c.length > 1) o.push(c); return o; };
function disegnaP() {
  if (!S.m) return; const L = window.L; S.strato.clearLayers(); const g = C.oggi(), ch = chiusure();
  const a = trova(S.da), b = trova(S.a); if (a && b && a.k !== b.k) L.polyline([[a.lat, a.lon], [b.lat, b.lon]], { color: '#ff5a00', weight: 4, dashArray: '2 9', lineCap: 'round', interactive: false }).addTo(S.strato);
  for (const p of posti()) { if (S.vedi && p.c !== S.vedi && p.c !== 'io' && p.k !== S.da && p.k !== S.a) continue; let st = ''; if (p.c === 'mercato') { const m = T()[p.id], s = A.statoMercato(m, ch, g).s; st = ['chiusa', 'niente', 'finita'].includes(s) ? 'spento' : 'acceso'; }
    L.marker([p.lat, p.lon], { icon: L.divIcon({ className: 'pm ' + p.c + ' ' + st, html: `<i>${p.c === 'porto' || p.c === 'citta' ? '' : ic(IC[p.c], 18)}</i><b>${h(p.n)}</b>`, iconSize: [0, 0] }), keyboard: true, title: p.n, zIndexOffset: { io: 900, mercato: 600, porto: 0, citta: 0 }[p.c] ?? 400 }).on('click', () => azioni.posto(p.k)).addTo(S.strato).pm = p; }
  sfolla();
}
/* segni e scritte che si coprirebbero: il meno importante si fa da parte, o resta senza scritta finché non si avvicina la carta */
const PESO = { io: 0, mercato: 1, cliente: 2, fornitore: 2, trasporto: 3, altro: 3, gruppo: 3, citta: 4, porto: 5 }, LATO = [[0, 0], [36, 0], [-36, 0], [0, -36], [36, -36], [-36, -36], [72, 0], [-72, 0]];
function sfolla() {
  const l = [], segni = [], scritte = []; S.strato.eachLayer(x => { if (x.pm && x.getElement()) l.push(x); }); l.sort((a, b) => PESO[a.pm.c] - PESO[b.pm.c]);
  for (const x of l) { const el = x.getElement(), p = S.m.latLngToLayerPoint(x.getLatLng()), piccolo = x.pm.c === 'porto' || x.pm.c === 'citta', d = piccolo ? LATO[0] : LATO.find(([a, b]) => !segni.some(s => Math.hypot(p.x + a - s.x, p.y + b - s.y) < 34)) || LATO[0]; el.style.setProperty('--dx', d[0] + 'px'); el.style.setProperty('--dy', d[1] + 'px'); segni.push({ x: p.x + d[0], y: p.y + d[1], r: piccolo ? 8 : 18, l: x }); }
  for (const s of segni) { const b = s.l.getElement().querySelector('b'); b.classList.remove('zitta'); const w = b.offsetWidth; if (!w) continue; const c = S.m.layerPointToContainerPoint([s.x, s.y]).x, L0 = S.box.clientWidth, dentro = c > -s.r && c < L0 + s.r, lx = dentro ? Math.round(Math.max(0, 8 + w / 2 - c) - Math.max(0, c + w / 2 + 8 - L0)) : 0; b.style.setProperty('--lx', lx + 'px'); const q = { x: s.x - w / 2 + lx, y: s.y + s.r, w, h: 15 }, copre = scritte.some(t => q.x < t.x + t.w && t.x < q.x + q.w && q.y < t.y + t.h && t.y < q.y + q.h) || segni.some(t => t !== s && t.x + t.r > q.x && t.x - t.r < q.x + w && t.y + t.r > q.y + 2 && t.y - t.r < q.y + 15); if (copre) b.classList.add('zitta'); else scritte.push(q); }
}
/* quello che si sta guardando, tutto dentro la carta: i propri mercati e contatti, oppure l'Italia se non ce ne sono o si guardano i porti */
const ITALIA = [41.2, 12.6], insieme = (dolce = true) => { if (!S.m) return; const l = posti().filter(p => !['porto', 'citta', 'io'].includes(p.c) && (!S.vedi || S.vedi === p.c)); if (!l.length) return S.m.setView(ITALIA, S.box.clientWidth < 500 ? 5 : 5.5, { animate: dolce }); S.m.fitBounds(l.map(p => [p.lat, p.lon]), { padding: [62, 62], maxZoom: 8, animate: dolce }); };
const inquadra = () => { const a = trova(S.da), b = trova(S.a); if (!S.m) return; if (a && b && a.k !== b.k) S.m.fitBounds([[a.lat, a.lon], [b.lat, b.lon]], { padding: [46, 46], maxZoom: 9 }); else if (a || b) { const p = a || b; S.m.setView([p.lat, p.lon], Math.max(S.m.getZoom(), 7)); } };
azioni.mappaIo = () => { if (!navigator.geolocation) return avviso('Questo telefono non dà la posizione.', { male: true }); avviso('Cerco dove sei…'); navigator.geolocation.getCurrentPosition(g => { S.io = [g.coords.latitude, g.coords.longitude]; S.da = 'io'; if (S.a === 'io') S.a = ''; ridisegna(); setTimeout(inquadra, 60); }, () => avviso('Non riesco a leggere la posizione: controlla il permesso nelle impostazioni.', { male: true }), { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 }); };
azioni.posto = k => {
  const p = trova(k); if (!p) return; const vic = posti().filter(x => x.k !== k && x.c !== 'citta').map(x => ({ ...x, km: M.distanza([p.lat, p.lon], [x.lat, x.lon]) })).sort((a, b) => a.km - b.km).slice(0, 4), m = p.c === 'mercato' ? T()[p.id] : null, st = m && A.statoMercato(m, chiusure(), C.oggi());
  foglio({ disegna: () => ({ tit: p.n, corpo: `${st ? `<p class="stato ${st.s === 'chiusa' ? 'manca' : st.s === 'ora' ? 'ok' : 'incompleta'}">${h(st.t)}</p>` : ''}<p class="nota">${{ io: 'La tua posizione resta su questo telefono.', porto: 'Porto', citta: 'Mercato ittico all’ingrosso', mercato: 'Uno dei tuoi mercati' }[p.c] || M.CONTATTI[p.c]}</p>${p.id ? `<button type="button" class="b pieno" data-fai="chiudiE:${m ? 'itMercato' : 'contatto'}:${p.id}">${ic(IC[p.c])}Apri la scheda</button>` : ''}<div class="gr2"><button type="button" class="b" data-fai="chiudiE:mappaDa:${h(k)}">${ic('metro')}Misura da qui</button>${p.c === 'io' ? '' : `<a class="b" href="${strada(p)}" target="_blank" rel="noopener">${ic('camion')}Portami lì</a>`}</div><h3>Più vicini</h3><div class="lista">${vic.map(x => riga({ i: IC[x.c], t: x.n, s: num(x.km) + ' km, ' + num(x.km / 1.852) + ' miglia', fai: 'chiudiE:posto:' + x.k })).join('')}</div>` }) });
};
azioni.mappaDa = k => { S.da = k; if (S.a === k) S.a = ''; ridisegna(); $('#mp-da')?.scrollIntoView({ block: 'center', behavior: 'smooth' }); avviso('Scegli dove arrivi.'); };
export const contaPosti = () => plur(posti().filter(p => p.id).length, 'tuo posto', 'tuoi posti'); void vede;
