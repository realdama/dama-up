import React from 'react';
import {AbsoluteFill, Img, interpolate, Easing, spring, staticFile, useCurrentFrame, continueRender, delayRender, random} from 'remotion';
import {FPS, H, W} from '../theme';
import {MAPS, Cam, P, toS} from '../tonno/Kit';
import {Tuna} from '../tonno/Tuna';

// ---------------- Caratteri del "diario di bordo" ----------------
const FONTS: [string, string, string, string?][] = [
  ['Inter', 'inter-latin-900-normal.woff2', '900'],
  ['Inter', 'inter-latin-800-normal.woff2', '800'],
  ['Cinzel', 'cinzel-latin-700-normal.woff2', '700'],
  ['Hand', 'caveat-latin-700-normal.woff2', '700'],
  ['Hand', 'caveat-latin-ext-700-normal.woff2', '700', 'U+0100-024F, U+1E00-1EFF'],
  ['Type', 'special-elite-latin-400-normal.woff2', '400'],
  ['Serif', 'playfair-display-latin-900-normal.woff2', '900'],
  ['SerifI', 'playfair-display-latin-900-italic.woff2', '900'],
  ['JP', 'noto-serif-jp-7-700-normal.woff2', '700', 'U+9BAA'],
  ['JP', 'noto-serif-jp-107-700-normal.woff2', '700', 'U+8D64'],
  ['JP', 'noto-serif-jp-112-700-normal.woff2', '700', 'U+8EAB'],
  ['JP', 'noto-serif-jp-117-700-normal.woff2', '700', 'U+672C, U+4E2D, U+5927'],
  ['JP', 'noto-serif-jp-119-700-normal.woff2', '700', 'U+30A0-30FF'],
];
let loaded = false;
export const loadFonts3 = () => {
  if (loaded || typeof document === 'undefined') return;
  loaded = true;
  const h = delayRender('fonts3');
  Promise.all(
    FONTS.map(([fam, file, weight, range]) => {
      const f = new FontFace(fam, `url(${staticFile('fonts/' + file)}) format('woff2')`, {weight, ...(range ? {unicodeRange: range} : {})});
      return f.load().then((ff) => document.fonts.add(ff));
    }),
  ).then(() => continueRender(h));
};

export const INK = '#0d2b4c'; // inchiostro blu notte
export const RED = '#d2412f'; // corallo
export const BLUE = '#1565a8'; // oceano
export const GREEN = '#138a6c'; // verde mare
export const GOLD = '#b8862b'; // ottone
export const SLATE = '#3f6587'; // note secondarie
export const NAVY = '#06213d';
export const SHADOW = 'rgba(6,33,61,.34)';
export const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
export const sp = (f: number, d = 12, s = 190) => spring({frame: f, fps: FPS, config: {damping: d, stiffness: s}});

// ---------------- Pagina = CARTA NAUTICA (azzurrata, reticolo, scala delle latitudini, rosa dei venti) ----------------
const SOUND: [number, number, string][] = [[160, 520, '38'], [940, 470, '52'], [900, 900, '120'], [110, 1190, '27'], [970, 1260, '85'], [520, 1560, '200'], [210, 1660, '64'], [880, 1620, '310'], [620, 240, '15'], [330, 990, '44'], [700, 1720, '450'], [90, 820, '19']];
const ChartLines: React.FC<{rose: [number, number, number]}> = ({rose}) => {
  const [rx, ry, rs] = rose;
  const segs = [];
  for (let y = 214; y < H - 40; y += 46) segs.push(y);
  return (
    <svg width={W} height={H} style={{position: 'absolute', left: 0, top: 0}}>
      {/* reticolo di latitudine/longitudine */}
      {[270, 540, 810].map((x) => <line key={x} x1={x} x2={x} y1={200} y2={H} stroke={INK} strokeOpacity={0.09} strokeWidth={2} />)}
      {[520, 900, 1280, 1660].map((y) => <line key={y} x1={0} x2={W} y1={y} y2={y} stroke={INK} strokeOpacity={0.09} strokeWidth={2} />)}
      {[520, 900, 1280, 1660].map((y, i) => <text key={y} x={50} y={y - 8} fontFamily="Type" fontSize={19} fill={INK} fillOpacity={0.4}>{`${40 - i * 0.5 === Math.floor(40 - i * 0.5) ? 40 - i * 0.5 + '°00′' : Math.floor(40 - i * 0.5) + '°30′'} N`}</text>)}
      {/* linee lossodromiche + rosa dei venti */}
      {new Array(16).fill(0).map((_, i) => {
        const a = (i / 16) * Math.PI * 2;
        return <line key={i} x1={rx} y1={ry} x2={rx + Math.cos(a) * 2600} y2={ry + Math.sin(a) * 2600} stroke={INK} strokeOpacity={i % 2 ? 0.045 : 0.07} strokeWidth={1.6} />;
      })}
      <g transform={`translate(${rx} ${ry})`} opacity={0.13}>
        <circle r={rs / 2} fill="none" stroke={INK} strokeWidth={3} />
        <circle r={rs / 2 - 16} fill="none" stroke={INK} strokeWidth={1.5} strokeDasharray="3 7" />
        {new Array(32).fill(0).map((_, i) => <line key={i} x1={0} y1={-rs / 2 + 4} x2={0} y2={-rs / 2 + (i % 4 ? 14 : 30)} stroke={INK} strokeWidth={2} transform={`rotate(${i * 11.25})`} />)}
        {[0, 90, 180, 270].map((a) => <path key={a} d={`M0 ${-rs * 0.44} L${rs * 0.06} 0 L0 ${rs * 0.06} L${-rs * 0.06} 0 Z`} fill={a === 0 ? RED : INK} transform={`rotate(${a})`} />)}
        {[45, 135, 225, 315].map((a) => <path key={a} d={`M0 ${-rs * 0.3} L${rs * 0.04} 0 L0 ${rs * 0.04} L${-rs * 0.04} 0 Z`} fill={INK} transform={`rotate(${a})`} />)}
      </g>
      {/* scandagli (profondità in metri) */}
      {SOUND.map(([x, y, n]) => <text key={x + '-' + y} x={x} y={y} fontFamily="SerifI" fontSize={22} fill={INK} fillOpacity={0.26}>{n}</text>)}
      {/* cornice della carta con scala graduata bianca/blu */}
      <rect x={22} y={206} width={W - 44} height={H - 228} fill="none" stroke={INK} strokeWidth={3} strokeOpacity={0.75} />
      <rect x={36} y={206} width={W - 72} height={H - 242} fill="none" stroke={INK} strokeWidth={1.5} strokeOpacity={0.6} />
      {segs.map((y, i) => (i % 2 ? null : <React.Fragment key={y}><rect x={22} y={y} width={14} height={23} fill={INK} fillOpacity={0.7} /><rect x={W - 36} y={y} width={14} height={23} fill={INK} fillOpacity={0.7} /></React.Fragment>))}
    </svg>
  );
};
export const ChartPaper: React.FC<{rose?: [number, number, number]}> = ({rose = [760, 1330, 560]}) => (
  <AbsoluteFill>
    <Img src={staticFile('img/paper.jpg')} style={{position: 'absolute', width: W, height: H, filter: 'grayscale(1) brightness(1.12) contrast(.9)'}} />
    <AbsoluteFill style={{background: 'linear-gradient(170deg, #dcf2fb 0%, #c6e8f6 50%, #a9d9ef 100%)', mixBlendMode: 'multiply'}} />
    <AbsoluteFill style={{background: 'radial-gradient(ellipse at 22% 18%, rgba(255,252,236,.55), rgba(255,252,236,0) 55%), radial-gradient(ellipse at 50% 55%, rgba(0,0,0,0) 62%, rgba(13,79,140,.22) 100%)'}} />
    <ChartLines rose={rose} />
  </AbsoluteFill>
);
// macchia d'acqua salata (al posto del caffè)
const WaterStain: React.FC<{x: number; y: number; s: number}> = ({x, y, s}) => (
  <div style={{position: 'absolute', left: x, top: y, width: s, height: s * 0.86, borderRadius: '48% 52% 45% 55%', background: 'radial-gradient(ellipse at 46% 54%, rgba(21,101,168,.09) 0%, rgba(21,101,168,.06) 50%, rgba(21,101,168,.11) 62%, rgba(21,101,168,.03) 70%, rgba(21,101,168,0) 76%)', transform: 'rotate(18deg)'}} />
);
export const Page: React.FC<{dur: number; children: React.ReactNode; stain?: [number, number, number]; rose?: [number, number, number]}> = ({dur, children, stain, rose = [760, 1330, 560]}) => {
  const f = useCurrentFrame();
  const out = interpolate(f, [dur - 13, dur - 1], [0, 1], {...clamp, easing: Easing.in(Easing.cubic)});
  const ang = -105 * out;
  return (
    <AbsoluteFill style={{perspective: 2600, zIndex: out > 0 ? 50 : 1}}>
      <AbsoluteFill style={{transformOrigin: '0% 50%', transform: `rotateY(${ang}deg)`, boxShadow: out > 0 ? `${-40 * out}px 0 80px rgba(0,10,25,${0.5 * out})` : undefined, overflow: 'hidden'}}>
        {/* carta nautica PRE-RENDERIZZATA (Still Tn3ChartA/B): filtri e fusioni costano troppo a ogni fotogramma */}
        <Img src={staticFile(`img/${rose[0] < 400 ? 'tn3_chart_b' : 'tn3_chart_a'}.jpg`)} style={{position: 'absolute', width: W, height: H}} />
        {stain && <WaterStain x={stain[0]} y={stain[1]} s={stain[2]} />}
        {children}
        {out > 0 && <AbsoluteFill style={{background: `linear-gradient(90deg, rgba(0,10,25,${0.35 * out}), rgba(0,10,25,${0.05 * out}))`}} />}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// ---------------- Testo scritto a mano che compare come se si scrivesse ----------------
export const Hand: React.FC<{lf: number; children: React.ReactNode; x: number; y: number; size?: number; color?: string; rot?: number; speed?: number; w?: number; align?: 'left' | 'center'}> = ({lf, children, x, y, size = 64, color = INK, rot = -2, speed = 18, w, align = 'left'}) => {
  if (lf < 0) return null;
  const p = interpolate(lf, [0, speed], [0, 1], {...clamp, easing: Easing.out(Easing.quad)});
  return (
    <div style={{position: 'absolute', left: x, top: y, width: w, textAlign: align, transform: `rotate(${rot}deg)`, fontFamily: 'Hand', fontWeight: 700, fontSize: size, lineHeight: 1.05, color, clipPath: `inset(-20% ${(1 - p) * 100}% -20% 0)`}}>
      {children}
    </div>
  );
};

// ---------------- Linea a inchiostro che si disegna ----------------
export const Ink: React.FC<{lf: number; d: string; color?: string; width?: number; dur?: number; dash?: string}> = ({lf, d, color = INK, width = 6, dur = 18, dash}) => {
  if (lf < 0) return null;
  const p = interpolate(lf, [0, dur], [0, 1], {...clamp, easing: Easing.inOut(Easing.quad)});
  return dash ? (
    <path d={d} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" strokeDasharray={dash} style={{clipPath: `inset(0 ${(1 - p) * 100}% 0 0)`}} />
  ) : (
    <path d={d} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - p} />
  );
};

// ---------------- Foto reale incollata col nastro ----------------
export const Taped: React.FC<{lf: number; src: string; x: number; y: number; w: number; h?: number; rot?: number; pos?: string; caption?: string; filter?: string; children?: React.ReactNode}> = ({lf, src, x, y, w, h, rot = -3, pos = '50% 50%', caption, filter, children}) => {
  if (lf < 0) return null;
  const p = sp(lf, 13, 160);
  const hh = h ?? w * 0.68;
  return (
    <div style={{position: 'absolute', left: x, top: y, width: w, padding: 14, paddingBottom: caption ? 0 : 14, background: '#ffffff', boxShadow: `0 14px 30px ${SHADOW}`, transform: `translateY(${(1 - p) * 60}px) rotate(${rot + (1 - p) * 8}deg) scale(${0.9 + 0.1 * p})`, opacity: Math.min(1, lf / 4)}}>
      <div style={{position: 'absolute', left: -28, top: -16, width: 120, height: 40, background: 'rgba(236,246,250,.72)', border: '1px solid rgba(255,255,255,.8)', transform: 'rotate(-28deg)'}} />
      <div style={{position: 'absolute', right: -28, top: -16, width: 120, height: 40, background: 'rgba(236,246,250,.72)', border: '1px solid rgba(255,255,255,.8)', transform: 'rotate(28deg)'}} />
      <div style={{width: '100%', height: hh, overflow: 'hidden', position: 'relative'}}>
        <Img src={staticFile(`img/${src}.jpg`)} style={{width: '100%', height: '100%', objectFit: 'cover', objectPosition: pos, filter: filter ?? 'saturate(1.12) contrast(1.06)'}} />
        {children}
      </div>
      {caption && <div style={{height: 64, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'Hand', fontWeight: 700, fontSize: 40, color: INK}}>{caption}</div>}
    </div>
  );
};

// ---------------- Timbro che "sbatte" sulla pagina ----------------
export const Stamp: React.FC<{lf: number; x: number; y: number; txt: string; sub?: string; color?: string; rot?: number; size?: number; round?: boolean}> = ({lf, x, y, txt, sub, color = RED, rot = -12, size = 54, round}) => {
  if (lf < 0) return null;
  const p = interpolate(lf, [0, 5], [0, 1], {...clamp, easing: Easing.in(Easing.quad)});
  const sc = 1.8 - 0.8 * p;
  const shake = lf >= 5 && lf < 10 ? Math.sin(lf * 3) * (10 - lf) * 0.6 : 0;
  const mask = {WebkitMaskImage: `url(${staticFile('img/stampmask.png')})`, WebkitMaskSize: '420px 420px', maskImage: `url(${staticFile('img/stampmask.png')})`, maskSize: '420px 420px'} as React.CSSProperties;
  return (
    <div style={{position: 'absolute', left: x, top: y, transform: `translate(-50%,-50%) scale(${sc}) rotate(${rot}deg) translateX(${shake}px)`, opacity: Math.min(1, p * 1.3) * 0.9, ...mask}}>
      {round ? (
        <div style={{width: size * 4.2, height: size * 4.2, borderRadius: '50%', border: `${size * 0.12}px solid ${color}`, boxShadow: `inset 0 0 0 ${size * 0.08}px transparent, inset 0 0 0 ${size * 0.16}px ${color}`, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color, fontFamily: 'Inter', fontWeight: 900, textAlign: 'center'}}>
          <div style={{fontSize: size, lineHeight: 1}}>{txt}</div>
          {sub && <div style={{fontSize: size * 0.34, letterSpacing: 3, marginTop: 6}}>{sub}</div>}
        </div>
      ) : (
        <div style={{border: `${size * 0.12}px solid ${color}`, borderRadius: size * 0.18, padding: `${size * 0.18}px ${size * 0.4}px`, color, fontFamily: 'Inter', fontWeight: 900, fontSize: size, letterSpacing: 3, whiteSpace: 'nowrap', textAlign: 'center', lineHeight: 1}}>
          {txt}
          {sub && <div style={{fontSize: size * 0.34, letterSpacing: 4, marginTop: 6}}>{sub}</div>}
        </div>
      )}
    </div>
  );
};

// ---------------- Sigillo giapponese (hanko) con il nome in giapponese ----------------
export const Hanko: React.FC<{lf: number; x: number; y: number; jp: string; read: string; size?: number}> = ({lf, x, y, jp, read, size = 70}) => {
  if (lf < 0) return null;
  const p = sp(lf, 9, 220);
  return (
    <div style={{position: 'absolute', left: x, top: y, transform: `scale(${1.6 - 0.6 * Math.min(1, p)}) rotate(4deg)`, opacity: Math.min(1, lf / 4), textAlign: 'center'}}>
      <div style={{display: 'inline-block', writingMode: 'vertical-rl', background: RED, color: '#fff7ea', fontFamily: 'JP', fontWeight: 700, fontSize: size, padding: `${size * 0.22}px ${size * 0.12}px`, borderRadius: size * 0.14, letterSpacing: 2, boxShadow: 'inset 0 0 0 4px rgba(255,247,234,.6)'}}>{jp}</div>
      <div style={{fontFamily: 'Hand', fontWeight: 700, fontSize: 34, color: RED, marginTop: 6}}>{read}</div>
    </div>
  );
};

// ---------------- Testo battuto a macchina ----------------
export const Typed: React.FC<{lf: number; txt: string; x: number; y: number; size?: number; color?: string; w?: number}> = ({lf, txt, x, y, size = 40, color = INK, w}) => {
  if (lf < 0) return null;
  const n = Math.min(txt.length, Math.floor(lf / 1.2));
  return <div style={{position: 'absolute', left: x, top: y, width: w, fontFamily: 'Type', fontSize: size, color, whiteSpace: 'pre-wrap'}}>{txt.slice(0, n)}{n < txt.length && Math.floor(lf / 6) % 2 === 0 ? '▌' : ''}</div>;
};

// ---------------- Post-it ----------------
export const PostIt: React.FC<{lf: number; x: number; y: number; txt: React.ReactNode; color?: string; rot?: number; w?: number; size?: number}> = ({lf, x, y, txt, color = '#ffe873', rot = 4, w = 330, size = 46}) => {
  if (lf < 0) return null;
  const p = sp(lf, 11, 180);
  return (
    <div style={{position: 'absolute', left: x, top: y, width: w, padding: '22px 22px 28px', background: color, boxShadow: `0 16px 26px ${SHADOW}`, transform: `rotate(${rot}deg) scale(${p})`, transformOrigin: '50% 0%', fontFamily: 'Hand', fontWeight: 700, fontSize: size, lineHeight: 1.05, color: INK}}>
      <div style={{position: 'absolute', left: '50%', top: -14, marginLeft: -60, width: 120, height: 34, background: 'rgba(255,255,255,.55)'}} />
      {txt}
    </div>
  );
};

// ---------------- Capitolo = BANDIERA NAUTICA a coda di rondine che sventola ----------------
export const Ribbon: React.FC<{label: string; color: string; lf: number}> = ({label, color, lf}) => {
  const f = useCurrentFrame();
  const p = Math.min(1, sp(lf, 14, 150));
  const L = 150 + label.length * 17;
  const Hh = 58;
  const a = (x: number) => (x / L) * 6 * Math.sin(x / 70 - f / 5);
  let d = 'M0 0';
  for (let x = 0; x <= L; x += 12) d += ` L${x} ${a(x).toFixed(1)}`;
  d += ` L${L - 36} ${(Hh / 2 + a(L - 36)).toFixed(1)} L${L} ${(Hh + a(L)).toFixed(1)}`;
  for (let x = L; x >= 0; x -= 12) d += ` L${x} ${(Hh + a(x)).toFixed(1)}`;
  d += ' Z';
  return (
    <div style={{position: 'absolute', left: 0, top: 208, zIndex: 60, transform: `translateX(${(1 - p) * -(L + 40)}px)`, filter: 'drop-shadow(0 6px 8px rgba(3,15,30,.35))'}}>
      <svg width={L + 10} height={Hh + 16} style={{overflow: 'visible'}}>
        <path d={d} fill={color} />
        <path d={`M0 6 L${L * 0.86} 6`} stroke="rgba(255,255,255,.35)" strokeWidth={3} />
        <rect x={0} y={-4} width={44} height={Hh + 8} fill={NAVY} />
        {/* ancora */}
        <g transform="translate(22 30) scale(0.9)" stroke="#f2d58f" strokeWidth={3.4} fill="none" strokeLinecap="round">
          <circle cx={0} cy={-14} r={4} />
          <path d="M0 -10 L0 16 M-8 -4 L8 -4 M-13 6 Q-11 17 0 17 Q11 17 13 6" />
        </g>
      </svg>
      <div style={{position: 'absolute', left: 58, top: 15 + a(L / 2) * 0.6, fontFamily: 'Inter', fontWeight: 900, fontSize: 24, letterSpacing: 3, color: '#ffffff', whiteSpace: 'nowrap', textShadow: '0 2px 0 rgba(0,0,0,.25)'}}>{label}</div>
    </div>
  );
};

// ---------------- Fascia del marchio: plancia blu notte con rivetti d'ottone e cima ----------------
const Rope: React.FC<{y: number}> = ({y}) => (
  <svg width={W} height={24} style={{position: 'absolute', left: 0, top: y}}>
    <rect x={0} y={4} width={W} height={15} rx={7} fill="#d4b47a" />
    {new Array(Math.ceil(W / 13) + 1).fill(0).map((_, i) => <path key={i} d={`M${i * 13 - 2} 19 L${i * 13 + 9} 4`} stroke="#8d6a34" strokeWidth={3.6} strokeLinecap="round" />)}
    <rect x={0} y={5} width={W} height={4} fill="rgba(255,255,255,.22)" />
  </svg>
);
export const Leather: React.FC<{logoAt: number; total: number}> = ({logoAt, total}) => {
  const f = useCurrentFrame();
  const o = interpolate(f, [Math.round((logoAt - 0.3) * FPS), Math.round(logoAt * FPS)], [1, 0], clamp);
  const p = Math.min(1, f / (total * FPS));
  const sh = ((f % 180) / 180) * 160 - 30; // riflesso che scorre sul marchio
  return (
    <div style={{position: 'absolute', left: 0, top: 0, width: W, height: 200, opacity: o, zIndex: 70}}>
      <div style={{position: 'absolute', inset: 0, background: 'linear-gradient(180deg, #0c3a68 0%, #082a4e 55%, #051b34 100%)', boxShadow: '0 12px 26px rgba(3,15,30,.45)'}} />
      <div style={{position: 'absolute', inset: 0, background: 'repeating-linear-gradient(180deg, rgba(255,255,255,.04) 0 1px, transparent 1px 11px)'}} />
      {[[24, 24], [W - 24, 24], [24, 146], [W - 24, 146]].map(([x, y], i) => <div key={i} style={{position: 'absolute', left: x - 10, top: y - 10, width: 20, height: 20, borderRadius: '50%', background: 'radial-gradient(circle at 35% 35%, #fff4c8, #c8932e 55%, #5e400e)', boxShadow: '0 2px 3px rgba(0,0,0,.5)'}} />)}
      <div style={{position: 'absolute', top: 50, width: '100%', textAlign: 'center', fontFamily: 'Cinzel', fontWeight: 700, fontSize: 50, letterSpacing: 10, color: '#e9ecf1', textShadow: '0 2px 0 rgba(0,0,0,.6), 0 -1px 0 rgba(255,255,255,.25)'}}>DAMA RESERVÈE</div>
      <div style={{position: 'absolute', top: 50, width: '100%', textAlign: 'center', fontFamily: 'Cinzel', fontWeight: 700, fontSize: 50, letterSpacing: 10, color: 'transparent', backgroundImage: `linear-gradient(100deg, rgba(255,255,255,0) ${sh - 12}%, rgba(255,255,255,.95) ${sh}%, rgba(255,255,255,0) ${sh + 12}%)`, WebkitBackgroundClip: 'text', backgroundClip: 'text'}}>DAMA RESERVÈE</div>
      <div style={{position: 'absolute', top: 114, width: '100%', textAlign: 'center', fontFamily: 'Inter', fontWeight: 800, fontSize: 18, letterSpacing: 7, color: 'rgba(233,236,241,.82)'}}>— EXCLUSIVE SEAFOOD —</div>
      <Rope y={164} />
      {/* barra di avanzamento argento */}
      <div style={{position: 'absolute', left: 0, bottom: 0, height: 8, width: `${p * 100}%`, background: 'linear-gradient(90deg,#9aa3b1,#f3f5f8,#c4cad3)'}} />
    </div>
  );
};

// ---------------- Sottotitoli "evidenziatore" su carta ----------------
type Wd = {t: string; s: number; e: number};
export const SubsMarker: React.FC<{groups: Wd[][]; hide: [number, number][]}> = ({groups, hide}) => {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  if (hide.some(([a, b]) => t >= a && t < b)) return null;
  let gi = -1;
  for (let i = 0; i < groups.length; i++) {
    const g = groups[i];
    const next = groups[i + 1];
    const endT = next ? Math.min(next[0].s, g[g.length - 1].e + 0.45) : g[g.length - 1].e + 0.45;
    if (t >= g[0].s - 0.03 && t < endT) gi = i;
  }
  if (gi < 0) return null;
  const g = groups[gi];
  const len = g.map((w) => w.t).join(' ').length;
  const fs = Math.min(88, 660 / (len * 0.66 + g.length * 0.8));
  const f = frame - Math.round((g[0].s - 0.03) * FPS);
  const pop = sp(f, 13, 240);
  return (
    <div style={{position: 'absolute', top: 1400 - fs / 2, left: 40, right: 40, textAlign: 'center', zIndex: 65, transform: `translateY(${(1 - pop) * 18}px)`, opacity: Math.min(1, pop * 1.5)}}>
      <span style={{display: 'inline-block', padding: '12px 22px 18px', background: 'linear-gradient(180deg, rgba(10,48,88,.95), rgba(5,27,52,.95))', borderRadius: 16, border: '3px solid #d4b47a', boxShadow: '0 12px 26px rgba(3,15,30,.4), inset 0 1px 0 rgba(255,255,255,.15)'}}>
        {g.map((w, i) => {
          const active = t >= w.s - 0.03 && (t < w.e + 0.08 || i === g.length - 1);
          const k = interpolate(frame - Math.round((w.s - 0.03) * FPS), [0, 5], [0, 1], clamp);
          let wv = 'M0 6';
          for (let x = 0; x <= 100; x += 5) wv += ` L${x} ${(6 + Math.sin(x / 8 + frame / 3) * 3.5).toFixed(1)}`;
          return (
            <span key={i} style={{position: 'relative', display: 'inline-block', margin: '0 0.14em', fontFamily: 'Inter', fontWeight: 900, fontSize: fs, lineHeight: 1.05, color: active ? '#FFB447' : '#ffffff', transform: active ? `scale(${1 + 0.1 * k})` : undefined, textShadow: '0 3px 0 rgba(0,0,0,.35)'}}>
              {w.t}
              {active && <svg viewBox="0 0 100 12" preserveAspectRatio="none" style={{position: 'absolute', left: 0, bottom: -fs * 0.13, width: `${k * 100}%`, height: fs * 0.14}}><path d={wv} fill="none" stroke="#5fd0e6" strokeWidth={3} vectorEffect="non-scaling-stroke" strokeLinecap="round" /></svg>}
            </span>
          );
        })}
      </span>
    </div>
  );
};

// ---------------- Mappa antica (seppia) ----------------
export const MAPS3 = {world: {...MAPS.world, src: 'tn3_map_world.png'}, med: {...MAPS.med, src: 'tn3_map_med.png'}};
export const MapSvg3: React.FC<{m: 'world' | 'med'; d: {land: string; italy: string}}> = ({m, d}) => {
  const {x0, y0, w, h, k} = MAPS3[m];
  return (
    <svg width={w * k} height={h * k} viewBox={`${x0} ${y0} ${w} ${h}`} style={{position: 'absolute', left: 0, top: 0}}>
      <path d={d.land} fill="#f4ebd3" stroke="#0d2b4c" strokeWidth={1.8 / k} />
      <path d={d.italy} fill="#f2d58f" stroke="#0d2b4c" strokeWidth={2.6 / k} />
    </svg>
  );
};
export const OldMap: React.FC<{cam: Cam}> = ({cam}) => {
  const k = W / cam.w;
  const m = cam.w < 2600 && cam.cx > -1000 ? MAPS3.med : MAPS3.world;
  const s0 = toS([m.x0, m.y0] as P, cam);
  return (
    <AbsoluteFill style={{overflow: 'hidden'}}>
      {/* tratteggio del mare */}
      <AbsoluteFill style={{background: 'linear-gradient(180deg, #8ccbe2 0%, #5fb0d4 100%)'}} />
      <AbsoluteFill style={{background: 'repeating-linear-gradient(0deg, rgba(255,255,255,.16) 0 2px, transparent 2px 16px)'}} />
      <Img src={staticFile('img/' + m.src)} style={{position: 'absolute', left: s0[0], top: s0[1], width: m.w * k, height: m.h * k, maxWidth: 'none'}} />
    </AbsoluteFill>
  );
};

// Rosa dei venti
export const Compass: React.FC<{x: number; y: number; size: number; f: number}> = ({x, y, size, f}) => (
  <svg width={size} height={size} viewBox="-50 -50 100 100" style={{position: 'absolute', left: x, top: y, transform: `rotate(${Math.sin(f / 50) * 4}deg)`}}>
    <circle r="46" fill="none" stroke={INK} strokeWidth="1.5" />
    <circle r="38" fill="none" stroke={INK} strokeWidth="0.8" strokeDasharray="2 3" />
    {[0, 90, 180, 270].map((a) => <path key={a} d="M0 -44 L7 0 L0 7 L-7 0 Z" fill={a === 0 ? RED : INK} transform={`rotate(${a})`} />)}
    {[45, 135, 225, 315].map((a) => <path key={a} d="M0 -30 L4 0 L0 4 L-4 0 Z" fill={INK} opacity={0.6} transform={`rotate(${a})`} />)}
    <text y="-36" fontFamily="Serif" fontSize="9" textAnchor="middle" fill="#fff">N</text>
  </svg>
);

export const rnd = random;

// =====================================================================================
//                               ELEMENTI MARINI
// =====================================================================================

// ---------------- OBLÒ d'ottone con foto reale (vetro, bulloni, riflesso) ----------------
export const Porthole: React.FC<{lf: number; src: string; x: number; y: number; size: number; pos?: string; caption?: string; filter?: string; zoom?: number; children?: React.ReactNode}> = ({lf, src, x, y, size, pos = '50% 50%', caption, filter, zoom = 1, children}) => {
  if (lf < 0) return null;
  const p = sp(lf, 12, 170);
  const ring = size * 0.095;
  const bolts = 10;
  return (
    <div style={{position: 'absolute', left: x, top: y, width: size, height: size, transform: `scale(${0.55 + 0.45 * p}) rotate(${(1 - Math.min(1, p)) * -50}deg)`, opacity: Math.min(1, lf / 4)}}>
      <div style={{position: 'absolute', inset: 0, borderRadius: '50%', background: 'conic-gradient(from 210deg, #7a5516, #f5d985, #b8862b, #fff0b8, #8f6419, #e9c066, #7a5516)', boxShadow: `0 20px 36px rgba(3,20,40,.5), inset 0 0 0 3px rgba(70,45,8,.7)`}} />
      <div style={{position: 'absolute', inset: ring * 0.42, borderRadius: '50%', border: '2px solid rgba(80,52,10,.55)'}} />
      {new Array(bolts).fill(0).map((_, i) => {
        const a = (i / bolts) * Math.PI * 2;
        const r = size / 2 - ring / 2;
        const b = ring * 0.34;
        return <div key={i} style={{position: 'absolute', left: size / 2 + Math.cos(a) * r - b / 2, top: size / 2 + Math.sin(a) * r - b / 2, width: b, height: b, borderRadius: '50%', background: 'radial-gradient(circle at 35% 35%, #fff6d2, #c8932e 55%, #5a3c0c)', boxShadow: '0 1px 2px rgba(0,0,0,.5)'}} />;
      })}
      <div style={{position: 'absolute', inset: ring, borderRadius: '50%', overflow: 'hidden', background: '#0b2a4a', boxShadow: 'inset 0 0 0 5px #5e400e'}}>
        <Img src={staticFile(`img/${src}.jpg`)} style={{width: '100%', height: '100%', objectFit: 'cover', objectPosition: pos, filter: filter ?? 'saturate(1.15) contrast(1.06)', transform: `scale(${zoom})`}} />
        {children}
        <div style={{position: 'absolute', inset: 0, borderRadius: '50%', boxShadow: 'inset 0 0 44px rgba(0,18,40,.6)'}} />
        <div style={{position: 'absolute', left: '10%', top: '6%', width: '52%', height: '30%', borderRadius: '50%', background: 'linear-gradient(165deg, rgba(255,255,255,.5), rgba(255,255,255,0) 75%)', transform: 'rotate(-22deg)'}} />
      </div>
      {caption && (
        <div style={{position: 'absolute', top: size + 8, left: '50%', transform: 'translateX(-50%)', background: 'linear-gradient(180deg, #f6dd92, #c39537)', border: '2px solid #6b4a12', borderRadius: 10, padding: '2px 20px 4px', fontFamily: 'Hand', fontWeight: 700, fontSize: 42, color: '#2b1c05', whiteSpace: 'nowrap', boxShadow: '0 6px 12px rgba(3,15,30,.35)'}}>{caption}</div>
      )}
    </div>
  );
};

// ---------------- MESSAGGIO IN BOTTIGLIA (sostituisce la busta): open 0→1 stappa ----------------
export const Bottle: React.FC<{x: number; y: number; w: number; f: number; open?: number}> = ({x, y, w: ww, f, open = 0}) => {
  const bob = Math.sin(f / 11) * 10;
  const rk = Math.sin(f / 15) * 5;
  return (
    <svg width={ww} height={ww * 0.62} viewBox="0 0 440 272" style={{position: 'absolute', left: x, top: y, overflow: 'visible'}}>
      <g transform={`translate(0 ${bob}) rotate(${-14 + rk} 220 130)`}>
        {/* tappo che salta via */}
        <g transform={`translate(${open * 120} ${-open * 90}) rotate(${open * 160} 392 124)`} opacity={1 - open * 0.9}>
          <rect x={372} y={108} width={46} height={32} rx={7} fill="#b5834a" stroke={INK} strokeWidth={4} />
          <path d="M382 112 L382 136 M396 112 L396 136 M408 112 L408 136" stroke="#8a5d2c" strokeWidth={3} />
        </g>
        <path d="M60 70 Q34 70 34 124 Q34 178 60 178 L282 178 Q318 178 338 152 L374 142 L374 106 L338 96 Q318 70 282 70 Z" fill="rgba(110,200,190,.38)" stroke={INK} strokeWidth={5} />
        {/* pergamena arrotolata dentro */}
        <g transform={`translate(${open * 40} 0)`}>
          <rect x={86} y={102} width={210} height={44} rx={22} fill="#f6ead0" stroke="#9a7432" strokeWidth={3} />
          <path d="M106 108 Q112 124 106 140" stroke="#9a7432" strokeWidth={2} fill="none" />
          <rect x={180} y={99} width={20} height={50} fill={RED} />
        </g>
        <path d="M70 86 L268 86" stroke="rgba(255,255,255,.75)" strokeWidth={7} strokeLinecap="round" />
        <path d="M70 100 L120 100" stroke="rgba(255,255,255,.5)" strokeWidth={4} strokeLinecap="round" />
      </g>
      {/* onde a inchiostro */}
      {[0, 1].map((k) => {
        let d = `M-30 ${226 + k * 26}`;
        for (let xx = -30; xx <= 470; xx += 10) d += ` L${xx} ${(226 + k * 26 + Math.sin(xx / 28 + f / 7 + k * 2) * 7).toFixed(1)}`;
        return <path key={k} d={d} fill="none" stroke={k ? '#5fb0d4' : BLUE} strokeWidth={6} strokeLinecap="round" />;
      })}
    </svg>
  );
};

// ---------------- Barchetta a vela (stile incisione) — da usare dentro un <svg> ----------------
export const Ship: React.FC<{x: number; y: number; s?: number; rot?: number}> = ({x, y, s = 1, rot = 0}) => (
  <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`}>
    <path d="M0 -4 L0 -104" stroke={INK} strokeWidth={5} />
    <path d="M5 -100 Q56 -56 7 -10 Z" fill="#fffdf6" stroke={INK} strokeWidth={4} />
    <path d="M-5 -90 Q-44 -52 -7 -12 Z" fill="#f1ead8" stroke={INK} strokeWidth={4} />
    <path d="M0 -104 L28 -95 L0 -88 Z" fill={RED} />
    <path d="M-66 -4 L66 -4 L48 22 L-50 22 Z" fill="#8c4524" stroke={INK} strokeWidth={4} strokeLinejoin="round" />
    <path d="M-60 4 L58 4" stroke="#f2d58f" strokeWidth={4} />
  </g>
);

// ---------------- MARE in fondo allo schermo: onde vive + barchetta che avanza col video + tonni che saltano ----------------
type Jump = [number, 'rosso' | 'gialla' | 'obeso'];
export const SeaBand: React.FC<{logoAt: number; jumps?: Jump[]}> = ({logoAt, jumps = []}) => {
  const f = useCurrentFrame();
  const t = f / FPS;
  const o = interpolate(t, [logoAt - 0.3, logoAt], [1, 0], clamp);
  if (o <= 0) return null;
  const wave = (y0: number, amp: number, len: number, ph: number, spd: number) => {
    let d = `M-20 ${H}`;
    for (let x = -20; x <= W + 20; x += 20) d += ` L${x} ${(y0 + Math.sin(x / len + ph + t * spd) * amp).toFixed(1)}`;
    return d + ` L${W + 20} ${H} Z`;
  };
  const yOf = (x: number) => 1800 + Math.sin(x / 80 + t * 1.5) * 9;
  const bx = 90 + Math.min(1, t / logoAt) * (W - 230);
  const by = yOf(bx);
  const slope = (yOf(bx + 5) - yOf(bx - 5)) / 10;
  const jmp = jumps.map(([tm, s]) => ({lt: t - tm, s})).find((j) => j.lt >= 0 && j.lt < 2);
  let fish: React.ReactNode = null;
  if (jmp && jmp.lt < 1.4) {
    const u = jmp.lt / 1.4;
    const fx = 330 + u * 420;
    const fy = 1815 - Math.sin(u * Math.PI) * 240;
    const ang = Math.atan2(-Math.cos(u * Math.PI) * 240 * Math.PI, 420) * 57.3;
    fish = (
      <div style={{position: 'absolute', left: fx - 135, top: fy - 60, transform: `rotate(${ang}deg) scaleX(-1)`, transformOrigin: '50% 50%'}}>
        <Tuna sp={jmp.s} w={270} f={f} />
      </div>
    );
  }
  const splash = (cx: number, lt: number) => lt >= 0 && lt < 0.6 ? (
    <g opacity={1 - lt / 0.6}>
      {new Array(7).fill(0).map((_, i) => { const a = -Math.PI * (0.15 + 0.7 * (i / 6)); const r = 20 + lt * 160; return <circle key={i} cx={cx + Math.cos(a) * r} cy={1800 + Math.sin(a) * r * 0.9 + lt * lt * 300} r={7 - i % 3} fill="#e8f6fb" />; })}
    </g>
  ) : null;
  return (
    <AbsoluteFill style={{zIndex: 62, pointerEvents: 'none', opacity: o}}>
      <svg width={W} height={H} style={{position: 'absolute'}}>
        <path d={wave(1770, 8, 110, 1.4, -1.1)} fill="#7cc4de" opacity={0.85} />
      </svg>
      {fish}
      <svg width={W} height={H} style={{position: 'absolute'}}>
        <Ship x={bx} y={by - 6} s={0.66} rot={Math.atan(slope) * 57.3} />
        <path d={wave(1800, 9, 80, 0, 1.5)} fill={BLUE} />
        <path d={wave(1800, 9, 80, 0, 1.5).replace(/ L\d+ 1920 Z$/, '')} fill="none" stroke="#e8f6fb" strokeWidth={4} opacity={0.75} />
        <path d={wave(1840, 7, 60, 2.1, 1.9)} fill="#0b3a66" />
        <path d={wave(1876, 6, 50, 3.3, 2.3)} fill={NAVY} />
        {jmp && splash(330, jmp.lt)}
        {jmp && splash(750, jmp.lt - 1.3)}
      </svg>
    </AbsoluteFill>
  );
};

// ---------------- Rollio della nave: tutta la scena oscilla appena ----------------
export const Rock: React.FC<{children: React.ReactNode}> = ({children}) => {
  const f = useCurrentFrame();
  const t = f / FPS;
  const r = Math.sin(t * 0.8) * 0.32 + Math.sin(t * 0.37 + 1) * 0.12;
  const y = Math.sin(t * 0.8 + 1.2) * 4;
  return <AbsoluteFill style={{transform: `translateY(${y.toFixed(2)}px) rotate(${r.toFixed(3)}deg) scale(1.022)`}}>{children}</AbsoluteFill>;
};
