import React from 'react';
import {AbsoluteFill, Img, interpolate, Easing, spring, staticFile, useCurrentFrame, continueRender, delayRender, random} from 'remotion';
import {FPS, H, W} from '../theme';
import {MAPS, Cam, P, toS} from '../tonno/Kit';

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

export const INK = '#1f1a14';
export const RED = '#b8322a';
export const BLUE = '#1f4e8c';
export const GREEN = '#2f7d4f';
export const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
export const sp = (f: number, d = 12, s = 190) => spring({frame: f, fps: FPS, config: {damping: d, stiffness: s}});

// ---------------- Pagina: carta + girata di pagina in uscita ----------------
export const Page: React.FC<{dur: number; children: React.ReactNode; stain?: [number, number, number]}> = ({dur, children, stain}) => {
  const f = useCurrentFrame();
  const out = interpolate(f, [dur - 13, dur - 1], [0, 1], {...clamp, easing: Easing.in(Easing.cubic)});
  const ang = -105 * out;
  return (
    <AbsoluteFill style={{perspective: 2600, zIndex: out > 0 ? 50 : 1}}>
      <AbsoluteFill style={{transformOrigin: '0% 50%', transform: `rotateY(${ang}deg)`, boxShadow: out > 0 ? `${-40 * out}px 0 80px rgba(0,0,0,${0.5 * out})` : undefined, overflow: 'hidden'}}>
        <Img src={staticFile('img/paper.jpg')} style={{position: 'absolute', width: W, height: H}} />
        {stain && <Img src={staticFile('img/coffee.png')} style={{position: 'absolute', left: stain[0], top: stain[1], width: stain[2], opacity: 0.55, transform: 'rotate(20deg)'}} />}
        {/* righe del quaderno a margine */}
        <div style={{position: 'absolute', left: 38, top: 200, bottom: 0, width: 3, background: 'rgba(184,50,42,.35)'}} />
        {children}
        {out > 0 && <AbsoluteFill style={{background: `linear-gradient(90deg, rgba(0,0,0,${0.35 * out}), rgba(0,0,0,${0.05 * out}))`}} />}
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
    <div style={{position: 'absolute', left: x, top: y, width: w, padding: 14, paddingBottom: caption ? 0 : 14, background: '#fbf8f1', boxShadow: '0 14px 30px rgba(60,40,20,.35)', transform: `translateY(${(1 - p) * 60}px) rotate(${rot + (1 - p) * 8}deg) scale(${0.9 + 0.1 * p})`, opacity: Math.min(1, lf / 4)}}>
      <div style={{position: 'absolute', left: -28, top: -16, width: 120, height: 40, background: 'rgba(240,222,170,.8)', transform: 'rotate(-28deg)'}} />
      <div style={{position: 'absolute', right: -28, top: -16, width: 120, height: 40, background: 'rgba(240,222,170,.8)', transform: 'rotate(28deg)'}} />
      <div style={{width: '100%', height: hh, overflow: 'hidden', position: 'relative'}}>
        <Img src={staticFile(`img/${src}.jpg`)} style={{width: '100%', height: '100%', objectFit: 'cover', objectPosition: pos, filter: filter ?? 'sepia(.15) contrast(1.05)'}} />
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
    <div style={{position: 'absolute', left: x, top: y, width: w, padding: '22px 22px 28px', background: color, boxShadow: '0 16px 26px rgba(60,40,20,.3)', transform: `rotate(${rot}deg) scale(${p})`, transformOrigin: '50% 0%', fontFamily: 'Hand', fontWeight: 700, fontSize: size, lineHeight: 1.05, color: INK}}>
      <div style={{position: 'absolute', left: '50%', top: -14, marginLeft: -60, width: 120, height: 34, background: 'rgba(255,255,255,.55)'}} />
      {txt}
    </div>
  );
};

// ---------------- Etichetta di capitolo (segnalibro di stoffa) ----------------
export const Ribbon: React.FC<{label: string; color: string; lf: number}> = ({label, color, lf}) => {
  const p = sp(lf, 14, 160);
  return (
    <div style={{position: 'absolute', left: 60, top: 196, transform: `translateY(${(1 - p) * -70}px)`, zIndex: 60}}>
      <div style={{background: color, color: '#fff8ec', fontFamily: 'Inter', fontWeight: 900, fontSize: 24, letterSpacing: 3, padding: '12px 22px 22px', clipPath: 'polygon(0 0, 100% 0, 100% 100%, 50% 78%, 0 100%)', boxShadow: '0 8px 16px rgba(0,0,0,.3)'}}>{label}</div>
    </div>
  );
};

// ---------------- Copertina in cuoio in alto con il marchio ----------------
export const Leather: React.FC<{logoAt: number; total: number}> = ({logoAt, total}) => {
  const f = useCurrentFrame();
  const o = interpolate(f, [Math.round((logoAt - 0.3) * FPS), Math.round(logoAt * FPS)], [1, 0], clamp);
  const p = Math.min(1, f / (total * FPS));
  return (
    <div style={{position: 'absolute', left: 0, top: 0, width: W, height: 200, opacity: o, zIndex: 70}}>
      <Img src={staticFile('img/leather.jpg')} style={{position: 'absolute', width: W, height: 200, objectFit: 'cover'}} />
      <div style={{position: 'absolute', left: 14, right: 14, top: 12, bottom: 12, border: '2px dashed rgba(230,210,170,.55)', borderRadius: 10}} />
      <div style={{position: 'absolute', top: 70, width: '100%', textAlign: 'center', fontFamily: 'Cinzel', fontWeight: 700, fontSize: 48, letterSpacing: 10, color: '#e9ecf1', textShadow: '0 2px 0 rgba(0,0,0,.6), 0 -1px 0 rgba(255,255,255,.25)'}}>DAMA RESERVÈE</div>
      <div style={{position: 'absolute', top: 128, width: '100%', textAlign: 'center', fontFamily: 'Inter', fontWeight: 800, fontSize: 18, letterSpacing: 7, color: 'rgba(233,236,241,.8)'}}>— EXCLUSIVE SEAFOOD —</div>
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
      <span style={{display: 'inline-block', padding: '10px 18px 14px', background: 'rgba(251,248,241,.92)', borderRadius: 10, boxShadow: '0 10px 24px rgba(60,40,20,.25)'}}>
        {g.map((w, i) => {
          const active = t >= w.s - 0.03 && (t < w.e + 0.08 || i === g.length - 1);
          const k = interpolate(frame - Math.round((w.s - 0.03) * FPS), [0, 5], [0, 1], clamp);
          return (
            <span key={i} style={{position: 'relative', display: 'inline-block', margin: '0 0.14em', fontFamily: 'Inter', fontWeight: 900, fontSize: fs, lineHeight: 1.05, color: INK}}>
              {active && <span style={{position: 'absolute', left: '-0.08em', right: `${-0.08 + (1 - k) * 100}%`, top: '0.38em', bottom: '-0.04em', background: 'rgba(255,212,40,.85)', transform: 'skewX(-12deg) rotate(-1.5deg)', borderRadius: 6, zIndex: -1}} />}
              {w.t}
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
      <path d={d.land} fill="#e6d8b6" stroke="#5b4630" strokeWidth={1.6 / k} />
      <path d={d.italy} fill="#d9c391" stroke="#5b4630" strokeWidth={2.4 / k} />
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
      <AbsoluteFill style={{background: 'repeating-linear-gradient(0deg, rgba(31,78,140,.07) 0 2px, transparent 2px 14px)'}} />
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
