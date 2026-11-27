import React from 'react';
import {AbsoluteFill, Img, OffthreadVideo, interpolate, Easing, spring, staticFile, useCurrentFrame, continueRender, delayRender} from 'remotion';
import {FPS, H, W} from '../theme';
import {MAPS, Cam, P, toS} from '../tonno/Kit';

// =====================================================================================
//  "DOCUMENTARIO PREMIUM" — kit grafico del video Tonno4
//  Video reali con correzione colore, tipografia editoriale (Playfair + Inter), oro champagne,
//  vetro scuro, numeri che contano, niente elementi da cartone animato.
// =====================================================================================

const FONTS: [string, string, string, string?, string?][] = [
  ['Inter', 'inter-latin-300-normal.woff2', '300'],
  ['Inter', 'inter-latin-400-normal.woff2', '400'],
  ['Inter', 'inter-latin-500-normal.woff2', '500'],
  ['Inter', 'inter-latin-600-normal.woff2', '600'],
  ['Inter', 'inter-latin-700-normal.woff2', '700'],
  ['Inter', 'inter-latin-800-normal.woff2', '800'],
  ['Inter', 'inter-latin-900-normal.woff2', '900'],
  ['Cinzel', 'cinzel-latin-700-normal.woff2', '700'],
  ['Play', 'playfair-display-latin-500-normal.woff2', '500'],
  ['Play', 'playfair-display-latin-600-normal.woff2', '600'],
  ['Play', 'playfair-display-latin-700-normal.woff2', '700'],
  ['Play', 'playfair-display-latin-900-normal.woff2', '900'],
  ['Play', 'playfair-display-latin-500-italic.woff2', '500', undefined, 'italic'],
  ['Play', 'playfair-display-latin-600-italic.woff2', '600', undefined, 'italic'],
  ['JP', 'noto-serif-jp-7-700-normal.woff2', '700', 'U+9BAA'],
  ['JP', 'noto-serif-jp-107-700-normal.woff2', '700', 'U+8D64'],
  ['JP', 'noto-serif-jp-112-700-normal.woff2', '700', 'U+8EAB'],
  ['JP', 'noto-serif-jp-117-700-normal.woff2', '700', 'U+672C, U+4E2D, U+5927'],
  ['JP', 'noto-serif-jp-119-700-normal.woff2', '700', 'U+30A0-30FF'],
];
let loaded = false;
export const loadFonts4 = () => {
  if (loaded || typeof document === 'undefined') return;
  loaded = true;
  const h = delayRender('fonts4');
  Promise.all(
    FONTS.map(([fam, file, weight, range, style]) => {
      const f = new FontFace(fam, `url(${staticFile('fonts/' + file)}) format('woff2')`, {weight, ...(range ? {unicodeRange: range} : {}), ...(style ? {style} : {})});
      return f.load().then((ff) => document.fonts.add(ff));
    }),
  ).then(() => continueRender(h));
};

// ---------------- Palette ----------------
export const NAVY = '#050f1d';
export const GOLD = '#d4b47a';
export const GOLD_L = '#f3e2b8';
export const GOLD_D = '#a8833f';
export const SILVER = '#e9ecf1';
export const ROSSO = '#e0453a';
export const GIALLA = '#f2c230';
export const OBESO = '#5b8def';
export const ORANGE = '#FFB447';
export const GOLD_GRAD = 'linear-gradient(180deg, #fbefcf 0%, #e3c68d 45%, #b88f4b 100%)';
export const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
export const sp = (f: number, d = 14, s = 160) => spring({frame: f, fps: FPS, config: {damping: d, stiffness: s}});
export const ease = (f: number, a: number, b: number) => interpolate(f, [a, b], [0, 1], {...clamp, easing: Easing.out(Easing.cubic)});

// ---------------- Sfondi ----------------
// Video reale verticale (già tagliato e corretto in /public/vid), con lento avvicinamento
export const Footage: React.FC<{src: string; start?: number; rate?: number; dur: number; z0?: number; z1?: number; dim?: number; y0?: number; y1?: number}> = ({src, start = 0, rate = 1, dur, z0 = 1.04, z1 = 1.12, dim = 0, y0 = 0, y1 = 0}) => {
  const f = useCurrentFrame();
  const p = interpolate(f, [0, dur], [0, 1], clamp);
  return (
    <AbsoluteFill style={{overflow: 'hidden', backgroundColor: NAVY}}>
      <OffthreadVideo src={staticFile(`vid/${src}.mp4`)} startFrom={Math.round(start * FPS)} playbackRate={rate} muted style={{width: W, height: H, objectFit: 'cover', transform: `translateY(${y0 + (y1 - y0) * p}px) scale(${z0 + (z1 - z0) * p})`}} />
      {dim > 0 && <AbsoluteFill style={{background: `rgba(4,12,24,${dim})`}} />}
    </AbsoluteFill>
  );
};
// Foto a tutto schermo con Ken Burns
export const PhotoBg: React.FC<{src: string; dur: number; pos?: string; z0?: number; z1?: number; dim?: number}> = ({src, dur, pos = '50% 50%', z0 = 1.05, z1 = 1.15, dim = 0}) => {
  const f = useCurrentFrame();
  const p = interpolate(f, [0, dur], [0, 1], clamp);
  return (
    <AbsoluteFill style={{overflow: 'hidden', backgroundColor: NAVY}}>
      <Img src={staticFile(`img/${src}.jpg`)} style={{width: W, height: H, objectFit: 'cover', objectPosition: pos, transform: `scale(${z0 + (z1 - z0) * p})`}} />
      {dim > 0 && <AbsoluteFill style={{background: `rgba(4,12,24,${dim})`}} />}
    </AbsoluteFill>
  );
};
// Dissolvenza d'ingresso di una inquadratura (cross-fade con quella sotto)
export const FadeIn: React.FC<{children: React.ReactNode; frames?: number; zoom?: boolean}> = ({children, frames = 10, zoom = true}) => {
  const f = useCurrentFrame();
  const o = interpolate(f, [0, frames], [0, 1], clamp);
  return <AbsoluteFill style={{opacity: o, transform: zoom ? `scale(${1.03 - 0.03 * o})` : undefined}}>{children}</AbsoluteFill>;
};
// Ombreggiature fisse: sfumatura alta (marchio), bassa (sottotitoli), vignettatura
// Ombreggiature PRE-RENDERIZZATE in un'unica immagine (Still Tn4Shade → img/tn4_shade.png): un solo livello per fotogramma
export const Shade: React.FC = () => <Img src={staticFile('img/tn4_shade.png')} style={{position: 'absolute', left: 0, top: 0, width: W, height: H, pointerEvents: 'none'}} />;
export const ShadeLive: React.FC = () => (
  <AbsoluteFill style={{pointerEvents: 'none'}}>
    <AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(3,9,18,.88) 0%, rgba(3,9,18,.55) 12%, rgba(3,9,18,0) 26%)'}} />
    <AbsoluteFill style={{background: 'linear-gradient(0deg, rgba(3,9,18,.92) 0%, rgba(3,9,18,.6) 22%, rgba(3,9,18,0) 44%)'}} />
    <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 55%, rgba(0,0,0,.45) 100%)'}} />
  </AbsoluteFill>
);
// Grana pellicola leggerissima
export const Grain: React.FC = () => {
  const f = useCurrentFrame();
  const x = ((f * 73) % 211) - 105, y = ((f * 131) % 197) - 98;
  return <AbsoluteFill style={{pointerEvents: 'none', opacity: 0.045, backgroundImage: `url(${staticFile('img/grain.png')})`, backgroundPosition: `${x}px ${y}px`}} />;
};

// ---------------- Tipografia ----------------
export const Kicker: React.FC<{lf: number; children: React.ReactNode; x?: number; y: number; color?: string; align?: 'left' | 'center'; size?: number}> = ({lf, children, x = 72, y, color = GOLD, align = 'left', size = 28}) => {
  if (lf < 0) return null;
  const p = ease(lf, 0, 14);
  return (
    <div style={{position: 'absolute', left: align === 'center' ? 0 : x, right: align === 'center' ? 0 : undefined, top: y, display: 'flex', justifyContent: align === 'center' ? 'center' : 'flex-start', alignItems: 'center', gap: 16, opacity: p, transform: `translateY(${(1 - p) * 14}px)`}}>
      <div style={{width: 56 * p, height: 2, background: color}} />
      <div style={{fontFamily: 'Inter', fontWeight: 700, fontSize: size, letterSpacing: size * 0.3, color, whiteSpace: 'nowrap'}}>{children}</div>
      {align === 'center' && <div style={{width: 56 * p, height: 2, background: color}} />}
    </div>
  );
};
// Titolo editoriale: ogni riga sale da una maschera
export const Head: React.FC<{lf: number; lines: string[]; x?: number; y: number; size?: number; weight?: number; italic?: boolean; color?: string; gold?: boolean; align?: 'left' | 'center'; lh?: number; family?: string}> = ({lf, lines, x = 72, y, size = 96, weight = 700, italic, color = '#ffffff', gold, align = 'left', lh = 1.14, family = 'Play'}) => {
  if (lf < 0) return null;
  return (
    <div style={{position: 'absolute', left: align === 'center' ? 40 : x, right: align === 'center' ? 40 : undefined, top: y, textAlign: align}}>
      {lines.map((l, i) => {
        const p = interpolate(lf - i * 4, [0, 16], [0, 1], {...clamp, easing: Easing.out(Easing.cubic)});
        return (
          <div key={i} style={{overflow: 'hidden', height: size * lh + 6, marginBottom: -6}}>
            <div style={{transform: `translateY(${(1 - p) * 105}%)`, fontFamily: family, fontWeight: weight, fontStyle: italic ? 'italic' : 'normal', fontSize: size, lineHeight: lh, letterSpacing: size * 0.012, color: gold ? 'transparent' : color, backgroundImage: gold ? GOLD_GRAD : undefined, WebkitBackgroundClip: gold ? 'text' : undefined, backgroundClip: gold ? 'text' : undefined, textShadow: gold ? undefined : '0 3px 12px rgba(0,0,0,.45)', whiteSpace: 'nowrap'}}>{l}</div>
          </div>
        );
      })}
    </div>
  );
};
export const Rule: React.FC<{lf: number; x?: number; y: number; w?: number; color?: string}> = ({lf, x = 72, y, w = 220, color = GOLD}) => (lf < 0 ? null : <div style={{position: 'absolute', left: x, top: y, width: w * ease(lf, 0, 18), height: 2, background: color}} />);

// numero che conta, con separatore delle migliaia all'italiana
export const fmt = (n: number, dec = 0) => n.toFixed(dec).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, '.');
export const Count: React.FC<{lf: number; to: number; from?: number; frames?: number; dec?: number}> = ({lf, to, from = 0, frames = 26, dec = 0}) => {
  const p = interpolate(lf, [0, frames], [0, 1], {...clamp, easing: Easing.out(Easing.cubic)});
  return <>{fmt(from + (to - from) * p, dec)}</>;
};

// ---------------- Pannelli ----------------
export const Glass: React.FC<{lf: number; x: number; y: number; w: number; h?: number; children?: React.ReactNode; r?: number; pad?: number; style?: React.CSSProperties}> = ({lf, x, y, w, h, children, r = 26, pad = 30, style}) => {
  if (lf < 0) return null;
  const p = sp(lf, 16, 150);
  return (
    <div style={{position: 'absolute', left: x, top: y, width: w, height: h, padding: pad, boxSizing: 'border-box', borderRadius: r, background: 'linear-gradient(180deg, rgba(14,32,56,.78), rgba(5,14,28,.82))', border: '1.5px solid rgba(212,180,122,.45)', boxShadow: '0 14px 28px rgba(0,0,0,.4), inset 0 1px 0 rgba(255,255,255,.08)', opacity: Math.min(1, lf / 6), transform: `translateY(${(1 - Math.min(1, p)) * 40}px)`, ...style}}>
      {children}
    </div>
  );
};
// Tessera statistica: numero grande dorato + etichetta
export const Stat: React.FC<{lf: number; x: number; y: number; w: number; h?: number; value: React.ReactNode; unit?: string; label: string; sub?: string}> = ({lf, x, y, w, h = 200, value, unit, label, sub}) => (
  <Glass lf={lf} x={x} y={y} w={w} h={h} pad={22}>
    <div style={{fontFamily: 'Inter', fontWeight: 700, fontSize: 19, letterSpacing: 5, color: GOLD}}>{label}</div>
    <div style={{marginTop: 6, display: 'flex', alignItems: 'baseline', gap: 8}}>
      <span style={{fontFamily: 'Play', fontWeight: 700, fontSize: 76, lineHeight: 1, color: 'transparent', backgroundImage: GOLD_GRAD, WebkitBackgroundClip: 'text', backgroundClip: 'text'}}>{value}</span>
      {unit && <span style={{fontFamily: 'Play', fontWeight: 600, fontSize: 38, color: GOLD_L}}>{unit}</span>}
    </div>
    {sub && <div style={{marginTop: 8, fontFamily: 'Inter', fontWeight: 500, fontSize: 24, color: 'rgba(233,236,241,.85)'}}>{sub}</div>}
  </Glass>
);
// Foto incorniciata (bordo oro sottile, angoli arrotondati, lento zoom)
export const Frame: React.FC<{lf: number; src: string; x: number; y: number; w: number; h: number; pos?: string; zoom?: number; children?: React.ReactNode}> = ({lf, src, x, y, w, h, pos = '50% 50%', zoom = 1, children}) => {
  if (lf < 0) return null;
  const p = ease(lf, 0, 18);
  return (
    <div style={{position: 'absolute', left: x, top: y, width: w, height: h, borderRadius: 26, overflow: 'hidden', border: '1.5px solid rgba(212,180,122,.6)', boxShadow: '0 16px 32px rgba(0,0,0,.5)', opacity: p, transform: `translateY(${(1 - p) * 50}px)`}}>
      <Img src={staticFile(`img/${src}.jpg`)} style={{width: '100%', height: '100%', objectFit: 'cover', objectPosition: pos, transform: `scale(${zoom * (1.02 + 0.06 * interpolate(lf, [0, 300], [0, 1], clamp))})`}} />
      <div style={{position: 'absolute', inset: 0, background: 'linear-gradient(0deg, rgba(3,9,18,.55), rgba(3,9,18,0) 45%)'}} />
      {children}
    </div>
  );
};
// Riga con spunta dorata
export const Feature: React.FC<{lf: number; x?: number; y: number; title: string; sub?: string; color?: string; w?: number}> = ({lf, x = 72, y, title, sub, color = GOLD, w = 860}) => {
  if (lf < 0) return null;
  const p = ease(lf, 0, 14);
  return (
    <div style={{position: 'absolute', left: x, top: y, width: w, display: 'flex', alignItems: 'center', gap: 22, opacity: p, transform: `translateX(${(1 - p) * -40}px)`}}>
      <svg width={54} height={54} viewBox="0 0 54 54" style={{flex: 'none'}}>
        <circle cx={27} cy={27} r={25} fill="rgba(212,180,122,.14)" stroke={color} strokeWidth={2} />
        <path d="M16 28 L24 36 L39 19" fill="none" stroke={color} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - ease(lf, 4, 14)} />
      </svg>
      <div>
        <div style={{fontFamily: 'Inter', fontWeight: 700, fontSize: 42, color: '#fff', lineHeight: 1.1}}>{title}</div>
        {sub && <div style={{fontFamily: 'Inter', fontWeight: 400, fontSize: 28, color: 'rgba(233,236,241,.78)', marginTop: 2}}>{sub}</div>}
      </div>
    </div>
  );
};
// Etichetta a pillola
export const Pill: React.FC<{lf: number; x?: number; y: number; children: React.ReactNode; color?: string; fg?: string; align?: 'left' | 'center'; size?: number}> = ({lf, x = 72, y, children, color = GOLD, fg = '#0b1222', align = 'left', size = 30}) => {
  if (lf < 0) return null;
  const p = sp(lf, 12, 200);
  return (
    <div style={{position: 'absolute', left: align === 'center' ? 0 : x, right: align === 'center' ? 0 : undefined, top: y, display: 'flex', justifyContent: align === 'center' ? 'center' : 'flex-start'}}>
      <div style={{background: color, color: fg, fontFamily: 'Inter', fontWeight: 800, fontSize: size, letterSpacing: 2, padding: `${size * 0.36}px ${size * 0.8}px`, borderRadius: 999, transform: `scale(${0.85 + 0.15 * Math.min(1, p)})`, opacity: Math.min(1, lf / 4), boxShadow: '0 8px 18px rgba(0,0,0,.35)', whiteSpace: 'nowrap'}}>{children}</div>
    </div>
  );
};
// Sigillo circolare elegante (certificazioni)
export const Seal: React.FC<{lf: number; x: number; y: number; size?: number; top: string; main: string; bottom?: string; color?: string}> = ({lf, x, y, size = 220, top, main, bottom, color = GOLD}) => {
  if (lf < 0) return null;
  const p = sp(lf, 11, 170);
  const r = size / 2;
  return (
    <div style={{position: 'absolute', left: x - r, top: y - r, width: size, height: size, transform: `scale(${0.6 + 0.4 * Math.min(1.05, p)}) rotate(${(1 - Math.min(1, p)) * -30}deg)`, opacity: Math.min(1, lf / 5)}}>
      <svg width={size} height={size} viewBox="-100 -100 200 200">
        <defs>
          <path id={`sa${main}`} d="M -72 0 A 72 72 0 0 1 72 0" />
          <path id={`sb${main}`} d="M -76 0 A 76 76 0 0 0 76 0" />
        </defs>
        <circle r={96} fill="rgba(5,14,28,.88)" stroke={color} strokeWidth={3} />
        <circle r={86} fill="none" stroke={color} strokeWidth={1} strokeDasharray="2 4" />
        <circle r={56} fill="none" stroke={color} strokeWidth={1.5} />
        <text fontFamily="Inter" fontWeight={700} fontSize={15} letterSpacing={3} fill={color}><textPath href={`#sa${main}`} startOffset="50%" textAnchor="middle">{top}</textPath></text>
        {bottom && <text fontFamily="Inter" fontWeight={700} fontSize={14} letterSpacing={3} fill={color}><textPath href={`#sb${main}`} startOffset="50%" textAnchor="middle">{bottom}</textPath></text>}
        <text y={main.length > 5 ? 9 : 12} textAnchor="middle" fontFamily="Play" fontWeight={700} fontSize={main.length > 5 ? 26 : 38} fill="#fff">{main}</text>
      </svg>
    </div>
  );
};

// ---------------- Marchio in alto (regola fissa) ----------------
export const Brand: React.FC<{logoAt: number; total: number}> = ({logoAt, total}) => {
  const f = useCurrentFrame();
  const o = interpolate(f, [Math.round((logoAt - 0.3) * FPS), Math.round(logoAt * FPS)], [1, 0], clamp);
  const p = Math.min(1, f / (total * FPS));
  return (
    <div style={{position: 'absolute', left: 0, top: 0, width: W, height: 180, opacity: o, zIndex: 70}}>
      <div style={{position: 'absolute', left: 0, top: 0, height: 8, width: `${p * 100}%`, background: 'linear-gradient(90deg,#9aa3b1,#f3f5f8,#c4cad3)'}} />
      <div style={{position: 'absolute', top: 54, width: '100%', textAlign: 'center', fontFamily: 'Cinzel', fontWeight: 700, fontSize: 46, letterSpacing: 11, color: SILVER, textShadow: '0 2px 12px rgba(0,0,0,.6)'}}>DAMA RESERVÈE</div>
      <div style={{position: 'absolute', top: 114, width: '100%', textAlign: 'center', fontFamily: 'Inter', fontWeight: 600, fontSize: 17, letterSpacing: 7, color: 'rgba(233,236,241,.82)'}}>— EXCLUSIVE SEAFOOD —</div>
    </div>
  );
};

// ---------------- Sottotitoli (regola del marchio: Inter Black, parola attiva arancione al 115 %) ----------------
type Wd = {t: string; s: number; e: number};
export const Subs4: React.FC<{groups: Wd[][]; hide: [number, number][]}> = ({groups, hide}) => {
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
  // spazio tra le parole proporzionale alla lunghezza: la parola attiva ingrandita al 115 % non tocca mai la vicina
  const mg = (t: string) => 0.3 + 0.05 * t.length;
  const em = g.reduce((a, w) => a + w.t.length * 0.64 + 2 * mg(w.t), 0);
  const fs = Math.min(92, 1000 / em);
  const f = frame - Math.round((g[0].s - 0.03) * FPS);
  const pop = sp(f, 14, 260);
  return (
    <div style={{position: 'absolute', top: 1400 - fs / 2, left: 30, right: 30, textAlign: 'center', zIndex: 65, transform: `translateY(${(1 - Math.min(1, pop)) * 16}px)`, opacity: Math.min(1, pop * 1.6)}}>
      {g.map((w, i) => {
        const active = t >= w.s - 0.03 && (t < w.e + 0.08 || i === g.length - 1);
        const k = interpolate(frame - Math.round((w.s - 0.03) * FPS), [0, 4], [0, 1], clamp);
        return (
          <span key={i} style={{display: 'inline-block', margin: `0 ${mg(w.t)}em`, fontFamily: 'Inter', fontWeight: 900, fontSize: fs, lineHeight: 1.08, color: active ? ORANGE : '#ffffff', transform: active ? `scale(${1 + 0.15 * k})` : undefined, textShadow: '0 4px 0 rgba(0,0,0,.45), 0 6px 14px rgba(0,0,0,.6)'}}>{w.t}</span>
        );
      })}
    </div>
  );
};

// ---------------- Silhouette realistica del tonno (vettoriale, profilo laterale) ----------------
export const TUNA_BODY = 'M40 200 C110 128 300 96 520 100 C690 104 805 142 884 188 L906 200 L884 212 C805 258 690 296 520 300 C300 304 110 272 40 200 Z';
export const TUNA_TAIL = 'M884 200 L990 92 C968 150 962 178 960 200 C962 222 968 250 990 308 Z';
export const TUNA_FINS = 'M372 104 L428 34 L474 103 Z M560 106 L604 56 L628 112 Z M580 294 L618 352 L642 288 Z';
export const TUNA_FINLETS = [0, 1, 2, 3, 4, 5, 6].map((i) => `M${660 + i * 30} ${126 + i * 8} l12 -16 l6 17 Z M${660 + i * 30} ${274 - i * 8} l12 16 l6 -17 Z`).join(' ');
export const TUNA_PEC = 'M250 206 C320 198 384 214 434 242 C372 236 312 230 250 222 Z';

// ---------------- Mappa notturna (terre blu scure, coste argento, Italia evidenziata) ----------------
export const MAPS4 = {world: {...MAPS.world, src: 'tn4_map_world.png'}, med: {...MAPS.med, src: 'tn4_map_med.png'}};
export const MapSvg4: React.FC<{m: 'world' | 'med'; d: {land: string; italy: string}}> = ({m, d}) => {
  const {x0, y0, w, h, k} = MAPS4[m];
  return (
    <svg width={w * k} height={h * k} viewBox={`${x0} ${y0} ${w} ${h}`} style={{position: 'absolute', left: 0, top: 0}}>
      <path d={d.land} fill="#14304f" stroke="rgba(214,229,245,.55)" strokeWidth={1.6 / k} />
      <path d={d.italy} fill="#1d4673" stroke="#d4b47a" strokeWidth={2.6 / k} />
    </svg>
  );
};
export const NightMap: React.FC<{cam: Cam}> = ({cam}) => {
  const k = W / cam.w;
  const m = cam.w < 2600 && cam.cx > -1000 ? MAPS4.med : MAPS4.world;
  const s0 = toS([m.x0, m.y0] as P, cam);
  return (
    <AbsoluteFill style={{overflow: 'hidden', background: 'radial-gradient(ellipse at 50% 40%, #0c2747 0%, #061428 70%)'}}>
      <AbsoluteFill style={{backgroundImage: 'linear-gradient(rgba(212,180,122,.07) 1px, transparent 1px), linear-gradient(90deg, rgba(212,180,122,.07) 1px, transparent 1px)', backgroundSize: '120px 120px'}} />
      <Img src={staticFile('img/' + m.src)} style={{position: 'absolute', left: s0[0], top: s0[1], width: m.w * k, height: m.h * k, maxWidth: 'none'}} />
    </AbsoluteFill>
  );
};

// ---------------- Riflesso di luce dorata che attraversa lo schermo (inizio capitolo) ----------------
export const LightSweep: React.FC<{times: number[]}> = ({times}) => {
  const f = useCurrentFrame();
  for (const tm of times) {
    const lf = f - Math.round(tm * FPS);
    if (lf < 0 || lf > 26) continue;
    const p = interpolate(lf, [0, 26], [0, 1], {easing: Easing.inOut(Easing.quad)});
    const o = interpolate(lf, [0, 6, 20, 26], [0, 1, 1, 0], clamp);
    return (
      <AbsoluteFill style={{pointerEvents: 'none', opacity: o}}>
        <AbsoluteFill style={{background: 'linear-gradient(115deg, rgba(255,236,190,0) 35%, rgba(255,236,190,.26) 47%, rgba(255,250,235,.42) 50%, rgba(255,236,190,.26) 53%, rgba(255,236,190,0) 65%)', transform: `translateX(${-110 + 220 * p}%)`}} />
      </AbsoluteFill>
    );
  }
  return null;
};
