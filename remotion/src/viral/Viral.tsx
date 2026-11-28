import React from 'react';
import {AbsoluteFill, Easing, Img, interpolate, OffthreadVideo, Sequence, staticFile, useCurrentFrame} from 'remotion';
import {FPS, H, W} from '../theme';
import {Outro} from '../Scenes';
import {Brand, Count, GOLD, GOLD_L, NAVY, ORANGE, Seal, Shade, clamp, ease, loadFonts4, sp} from '../tonno4/Kit4';
import {Species, TC, Tuna} from '../tonno/Tuna';
import {Person, WideBase, lerpCam} from '../tonno/Kit';
import PAROLE from './parole.json';
import GRUPPI from './gruppi.json';

// "La famiglia del tonno" — versione VIRALE (74 s): tagli netti ogni 1,5-3 s, ogni immagine mostra ciò che dice la voce.
loadFonts4();
type Wd = {w: string; t: string; s: number; e: number};
const WD = PAROLE as Wd[];
const fr = (s: number) => Math.round(s * FPS);
export const w = (word: string, n = 1): number => {
  const m = WD.filter((x) => x.w === word);
  if (!m[n - 1]) throw new Error(`parola mancante: ${word} #${n}`);
  return m[n - 1].s;
};
const wAfter = (word: string, t: number): number => {
  const x = WD.find((y) => y.w === word && y.s >= t);
  if (!x) throw new Error(`parola mancante dopo ${t}: ${word}`);
  return x.s;
};
const T = (word: string, n = 1) => w(word, n) - 0.08; // il taglio cade un attimo prima della parola
export const VR_LOGO = w('Dama Reservèe') - 0.12;
export const VR_TOTAL = VR_LOGO + 2.5;

export const CREAM = '#f4f1ea';
export const INK = '#0b1a33';
export const RED = '#e2452f';

// ---------- elementi grafici ----------
// etichetta del marchio: crema, testo blu notte, bordo arancione, entra da sinistra (y≈318)
export const Tag: React.FC<{lf: number; children: React.ReactNode; y?: number; size?: number; sub?: string}> = ({lf, children, y = 300, size = 54, sub}) => {
  if (lf < 0) return null;
  const p = sp(lf, 15, 210);
  return (
    <div style={{position: 'absolute', left: 54, top: y, transform: `translateX(${(1 - Math.min(1, p)) * -700}px)`, zIndex: 40}}>
      <div style={{display: 'inline-block', background: CREAM, color: INK, border: `5px solid ${ORANGE}`, borderRadius: 14, padding: `${size * 0.18}px ${size * 0.42}px`, fontFamily: 'Inter', fontWeight: 900, fontSize: size, lineHeight: 1.05, boxShadow: '0 10px 0 rgba(0,0,0,.25), 0 14px 30px rgba(0,0,0,.45)', whiteSpace: 'nowrap'}}>{children}</div>
      {sub && <div style={{marginTop: 12, marginLeft: 6, fontFamily: 'Inter', fontWeight: 700, fontStyle: 'italic', fontSize: 30, color: '#e8eef8', textShadow: '0 2px 8px rgba(0,0,0,.8)'}}>{sub}</div>}
    </div>
  );
};
// testo gigante centrale (numeri, parole chiave)
export const Big: React.FC<{lf: number; children: React.ReactNode; y: number; size?: number; color?: string; gold?: boolean}> = ({lf, children, y, size: size0 = 170, color = '#fff', gold}) => {
  if (lf < 0) return null;
  const size = typeof children === 'string' ? Math.min(size0, 940 / (children.length * 0.6)) : size0;
  const p = sp(lf, 11, 230);
  return (
    <div style={{position: 'absolute', left: 0, right: 0, top: y - size / 2, textAlign: 'center', zIndex: 30, transform: `scale(${0.55 + 0.45 * Math.min(1.06, p)})`, opacity: Math.min(1, lf / 3)}}>
      <span style={{fontFamily: 'Inter', fontWeight: 900, fontSize: size, lineHeight: 1, letterSpacing: -2, color: gold ? 'transparent' : color, backgroundImage: gold ? 'linear-gradient(180deg,#fff6d8 0%,#f1cf86 45%,#c3923f 100%)' : undefined, WebkitBackgroundClip: gold ? 'text' : undefined, backgroundClip: gold ? 'text' : undefined, textShadow: gold ? undefined : '0 6px 0 rgba(0,0,0,.35), 0 10px 30px rgba(0,0,0,.55)', filter: gold ? 'drop-shadow(0 6px 0 rgba(0,0,0,.35))' : undefined}}>{children}</span>
    </div>
  );
};
export const Small: React.FC<{lf: number; children: React.ReactNode; y: number; size?: number; color?: string}> = ({lf, children, y, size = 40, color = '#e8eef8'}) => (lf < 0 ? null : (
  <div style={{position: 'absolute', left: 40, right: 40, top: y, textAlign: 'center', zIndex: 30, opacity: ease(lf, 0, 6), transform: `translateY(${(1 - ease(lf, 0, 8)) * 20}px)`, fontFamily: 'Inter', fontWeight: 800, fontSize: size, letterSpacing: 2, color, textShadow: '0 3px 10px rgba(0,0,0,.8)'}}>{children}</div>
));
// timbro (es. NO!, RECORD)
export const Stamp: React.FC<{lf: number; txt: string; x: number; y: number; color?: string; size?: number; rot?: number}> = ({lf, txt, x, y, color = RED, size = 150, rot = -12}) => {
  if (lf < 0) return null;
  const p = sp(lf, 9, 260);
  return (
    <div style={{position: 'absolute', left: x, top: y, transform: `translate(-50%,-50%) rotate(${rot}deg) scale(${2.2 - 1.2 * Math.min(1, p)})`, opacity: Math.min(1, lf / 2), zIndex: 45}}>
      <div style={{border: `${size * 0.07}px solid ${color}`, borderRadius: size * 0.16, padding: `${size * 0.05}px ${size * 0.22}px`, fontFamily: 'Inter', fontWeight: 900, fontSize: size, color, letterSpacing: 4, background: 'rgba(5,12,24,.35)'}}>{txt}</div>
    </div>
  );
};
// sfondo: video reale verticale
export const Clip: React.FC<{src: string; start?: number; rate?: number; dur: number; z0?: number; z1?: number; dim?: number; pos?: string}> = ({src, start = 0, rate = 1, dur, z0 = 1.0, z1 = 1.1, dim = 0.18, pos = '50% 50%'}) => {
  const f = useCurrentFrame();
  const p = interpolate(f, [0, dur], [0, 1], clamp);
  return (
    <AbsoluteFill style={{overflow: 'hidden', backgroundColor: NAVY}}>
      <OffthreadVideo src={staticFile(`vid/${src}.mp4`)} startFrom={Math.round(start * FPS)} playbackRate={rate} muted style={{width: W, height: H, objectFit: 'cover', objectPosition: pos, transform: `scale(${z0 + (z1 - z0) * p})`}} />
      {dim > 0 && <AbsoluteFill style={{background: `rgba(4,12,24,${dim})`}} />}
    </AbsoluteFill>
  );
};
// sfondo: foto a tutto schermo
export const Photo: React.FC<{src: string; dur: number; z0?: number; z1?: number; dim?: number; pos?: string}> = ({src, dur, z0 = 1.02, z1 = 1.14, dim = 0.15, pos = '50% 50%'}) => {
  const f = useCurrentFrame();
  const p = interpolate(f, [0, dur], [0, 1], clamp);
  return (
    <AbsoluteFill style={{overflow: 'hidden', backgroundColor: NAVY}}>
      <Img src={staticFile(`img/${src}`)} style={{width: W, height: H, objectFit: 'cover', objectPosition: pos, transform: `scale(${z0 + (z1 - z0) * p})`}} />
      {dim > 0 && <AbsoluteFill style={{background: `rgba(4,12,24,${dim})`}} />}
    </AbsoluteFill>
  );
};
// foto orizzontale in verticale: sfondo sfocato pre-renderizzato + foto nitida al centro
export const PhotoCard: React.FC<{src: string; bg: string; dur: number; y?: number; wd?: number; ratio: number; z0?: number; z1?: number; pos?: string; children?: React.ReactNode}> = ({src, bg, dur, y = 560, wd = 1000, ratio, z0 = 1.0, z1 = 1.12, pos = '50% 50%', children}) => {
  const f = useCurrentFrame();
  const p = interpolate(f, [0, dur], [0, 1], clamp);
  const h = wd / ratio;
  return (
    <AbsoluteFill style={{backgroundColor: NAVY}}>
      <Img src={staticFile(`img/${bg}`)} style={{width: W, height: H, objectFit: 'cover'}} />
      <div style={{position: 'absolute', left: (W - wd) / 2, top: y, width: wd, height: h, borderRadius: 26, overflow: 'hidden', boxShadow: '0 30px 70px rgba(0,0,0,.6), 0 0 0 4px rgba(244,241,234,.9)'}}>
        <Img src={staticFile(`img/${src}`)} style={{width: '100%', height: '100%', objectFit: 'cover', objectPosition: pos, transformOrigin: pos, transform: `scale(${z0 + (z1 - z0) * p})`}} />
        {children}
      </div>
    </AbsoluteFill>
  );
};
// sfondo blu notte con luce
export const Navy: React.FC<{tint?: string}> = ({tint = '#163a6e'}) => <AbsoluteFill style={{background: `radial-gradient(ellipse at 50% 40%, ${tint} 0%, #081631 55%, #030a16 100%)`}} />;
// corona del re
export const Crown: React.FC<{lf: number; x: number; y: number; size?: number}> = ({lf, x, y, size = 220}) => {
  if (lf < 0) return null;
  const p = sp(lf, 10, 200);
  return (
    <svg width={size} height={size * 0.72} viewBox="0 0 100 72" style={{position: 'absolute', left: x - size / 2, top: y - size * 0.36 - (1 - Math.min(1, p)) * 160, opacity: Math.min(1, lf / 3), zIndex: 35, filter: 'drop-shadow(0 8px 10px rgba(0,0,0,.5))'}}>
      <defs><linearGradient id="crg" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#fff2c4" /><stop offset="55%" stopColor="#e6b85a" /><stop offset="100%" stopColor="#a8762c" /></linearGradient></defs>
      <path d="M8 62 L4 18 L28 40 L50 6 L72 40 L96 18 L92 62 Z" fill="url(#crg)" stroke="#7a5316" strokeWidth="2" />
      <rect x="8" y="58" width="84" height="10" rx="3" fill="url(#crg)" stroke="#7a5316" strokeWidth="2" />
      {[[50, 6], [4, 18], [96, 18]].map(([cx, cy], i) => <circle key={i} cx={cx} cy={cy} r="5" fill="#ff5a4e" stroke="#7a5316" />)}
    </svg>
  );
};
// tessera di una specie (foto vera o illustrazione) con nome
export const SpCard: React.FC<{lf: number; sp: Species; x: number; y: number; wd: number; h: number; n?: number; q?: boolean; dimmed?: boolean; pulse?: number; noName?: boolean}> = ({lf, sp: s, x, y, wd, h, n, q, dimmed, pulse, noName}) => {
  if (lf < 0) return null;
  const pu = pulse === undefined || pulse < 0 ? 0 : interpolate(pulse, [0, 4, 12], [0, 1, 0], clamp);
  const p = sp(lf, 13, 220) + 0.07 * pu;
  const name = {rosso: 'TONNO ROSSO', gialla: 'PINNA GIALLA', obeso: 'TONNO OBESO'}[s];
  const img = {rosso: 'vr2_rosso.jpg', gialla: 'vr2_gialla.jpg', obeso: 'vr2_obeso.jpg'}[s];
  const pos = wd < 500 ? {rosso: '57% 50%', gialla: '26% 50%', obeso: '84% 40%'}[s] : {rosso: '55% 45%', gialla: '50% 50%', obeso: '50% 55%'}[s];
  return (
    <div style={{position: 'absolute', left: x, top: y, width: wd, height: h, transform: `scale(${0.7 + 0.3 * Math.min(1.04, p)})`, opacity: Math.min(1, lf / 3), zIndex: 20}}>
      <div style={{position: 'absolute', inset: 0, borderRadius: 22, overflow: 'hidden', border: `5px solid ${TC[s]}`, background: '#0c2142', boxShadow: '0 16px 36px rgba(0,0,0,.5)'}}>
        <Img src={staticFile(`img/${img}`)} style={{width: '100%', height: '100%', objectFit: 'cover', objectPosition: pos, filter: dimmed ? 'brightness(.45)' : undefined}} />
        {!noName && <div style={{position: 'absolute', left: 0, right: 0, bottom: 0, padding: '8px 18px', background: 'linear-gradient(0deg, rgba(3,10,22,.92), rgba(3,10,22,0))', fontFamily: 'Inter', fontWeight: 900, fontSize: Math.min(44, wd / 9), color: '#fff', letterSpacing: 1}}>{n ? <span style={{color: TC[s]}}>{n} · </span> : null}{name}</div>}
      </div>
      {q && <div style={{position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'Inter', fontWeight: 900, fontSize: h * 0.62, color: ORANGE, textShadow: '0 6px 0 rgba(0,0,0,.4)'}}>?</div>}
    </div>
  );
};
// icone persone (confronti di peso)
export const People: React.FC<{lf: number; n: number; y: number; h?: number}> = ({lf, n, y, h = 170}) => (lf < 0 ? null : (
  <div style={{position: 'absolute', left: 0, right: 0, top: y, display: 'flex', justifyContent: 'center', gap: 14, zIndex: 25}}>
    {Array.from({length: n}).map((_, i) => <div key={i} style={{opacity: ease(lf - i * 2, 0, 5), transform: `translateY(${(1 - ease(lf - i * 2, 0, 6)) * 30}px)`}}><Person h={h} color={CREAM} /></div>)}
  </div>
));
// sottotitoli del marchio (Inter Black, 1-2 parole, parola attiva arancione al 115 %, y≈1400)
const Subs: React.FC<{hide: [number, number][]}> = ({hide}) => {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  if (hide.some(([a, b]) => t >= a && t < b)) return null;
  const G = GRUPPI as {t: string; s: number; e: number}[][];
  let gi = -1;
  for (let i = 0; i < G.length; i++) {
    const next = G[i + 1];
    const endT = next ? Math.min(next[0].s, G[i][G[i].length - 1].e + 0.4) : G[i][G[i].length - 1].e + 0.4;
    if (t >= G[i][0].s - 0.03 && t < endT) gi = i;
  }
  if (gi < 0) return null;
  const g = G[gi];
  const mg = (s: string) => 0.3 + 0.05 * s.length;
  const em = g.reduce((a, x) => a + x.t.length * 0.64 + 2 * mg(x.t), 0);
  const fs = Math.min(106, 980 / em);
  const pop = sp(frame - Math.round((g[0].s - 0.03) * FPS), 13, 300);
  return (
    <div style={{position: 'absolute', top: 1400 - fs / 2, left: 30, right: 30, textAlign: 'center', zIndex: 65, transform: `scale(${0.86 + 0.14 * Math.min(1, pop)})`, opacity: Math.min(1, pop * 2)}}>
      {g.map((x, i) => {
        const active = t >= x.s - 0.03 && (t < x.e + 0.08 || i === g.length - 1);
        const k = interpolate(frame - Math.round((x.s - 0.03) * FPS), [0, 4], [0, 1], clamp);
        return <span key={i} style={{display: 'inline-block', margin: `0 ${mg(x.t)}em`, fontFamily: 'Inter', fontWeight: 900, fontSize: fs, lineHeight: 1.08, color: active ? ORANGE : '#fff', transform: active ? `scale(${1 + 0.15 * k})` : undefined, textShadow: '0 5px 0 rgba(0,0,0,.5), 0 8px 18px rgba(0,0,0,.65)', WebkitTextStroke: '2px rgba(0,0,0,.35)'}}>{x.t}</span>;
      })}
    </div>
  );
};

// ---------- inquadrature ----------
export type ShotFn = (f: number, at: (t: number) => number, dur: number) => React.ReactNode;
export type Shot = {a: number; render: ShotFn; flash?: boolean};
export const Punch: React.FC<{children: React.ReactNode; flash?: boolean}> = ({children, flash}) => {
  const f = useCurrentFrame();
  const s = interpolate(f, [0, 7], [1.07, 1], {...clamp, easing: Easing.out(Easing.cubic)});
  return (
    <AbsoluteFill style={{transform: `scale(${s})`}}>
      {children}
      {flash && <AbsoluteFill style={{background: '#fff', opacity: interpolate(f, [0, 4], [0.35, 0], clamp)}} />}
    </AbsoluteFill>
  );
};
export const Local: React.FC<{a: number; dur: number; render: ShotFn}> = ({a, dur, render}) => {
  const f = useCurrentFrame();
  return <>{render(f, (t) => fr(t) - fr(a), dur)}</>;
};

const SHOTS: Shot[] = [
  // 0 · gancio: un tonno vero, titolo grande
  {a: 0, flash: true, render: (f, at, d) => (<>
    <Clip src="cut" start={7.5} dur={d} z0={1.05} z1={1.18} dim={0.15} />
    <Shade />
    <Big lf={f} y={560} size={150}>IL TONNO</Big>
    <Big lf={f - at(w('tutto'))} y={760} size={118} color={ORANGE}>È TUTTO UGUALE?</Big>
  </>)},
  // 1 · tre tonni affiancati con "=" → "uguale?"
  {a: w('uguale') + 0.6, render: (f, at) => (<>
    <Navy />
    <SpCard lf={f} sp="rosso" x={70} y={300} wd={940} h={300} />
    <SpCard lf={f - 3} sp="gialla" x={70} y={660} wd={940} h={300} />
    <SpCard lf={f - 6} sp="obeso" x={70} y={1020} wd={940} h={300} />
    {[630, 990].map((y, i) => <div key={i} style={{position: 'absolute', left: 0, right: 0, top: y - 40, textAlign: 'center', fontFamily: 'Inter', fontWeight: 900, fontSize: 90, color: '#fff', zIndex: 30, opacity: ease(f - 6, 0, 5)}}>{f >= at(w('assolutamente')) ? '≠' : '='}</div>)}
    <Stamp lf={f - at(w('no'))} txt="NO!" x={W / 2} y={810} size={190} />
  </>)},
  // 2 · la famiglia: 3 specie diverse, una per parola
  {a: T('oggi'), flash: true, render: (f, at) => (<>
    <Navy tint="#1b4a86" />
    <Tag lf={f} y={250} size={50}>LA FAMIGLIA DEL TONNO</Tag>
    <SpCard lf={f} sp="rosso" n={1} x={70} y={390} wd={940} h={290} pulse={f - at(w('tre'))} />
    <SpCard lf={f - 4} sp="gialla" n={2} x={70} y={705} wd={940} h={290} pulse={f - at(w('tonni'))} />
    <SpCard lf={f - 8} sp="obeso" n={3} x={70} y={1020} wd={940} h={290} pulse={f - at(w('diversi'))} />
  </>)},
  // 3 · uno di loro costa...
  {a: T('uno'), render: (f) => (<>
    <Navy tint="#3a2a10" />
    <Tag lf={f} y={250} size={56}>UNO COSTA PIÙ DI...</Tag>
    <SpCard lf={99} sp="rosso" x={70} y={390} wd={940} h={290} q dimmed />
    <SpCard lf={99} sp="gialla" x={70} y={705} wd={940} h={290} q dimmed />
    <SpCard lf={99} sp="obeso" x={70} y={1020} wd={940} h={290} q dimmed />
  </>)},
  // 4 · ...una villa con la piscina
  {a: T('villa'), flash: true, render: (f, at) => (<>
    <Clip src="villa" start={4} dur={60} z0={1.05} z1={1.15} dim={0.12} />
    <Shade />
    <Tag lf={f} y={250} size={56}>UNA VILLA CON PISCINA</Tag>
    <Small lf={f - at(w('piscina'))} y={1180} size={40} color={GOLD_L}>QUALE? LO SCOPRI ALLA FINE</Small>
  </>)},
  // 5 · il capofamiglia: tonno rosso vero
  {a: T('partiamo'), flash: true, render: (f, at, d) => (<>
    <PhotoCard src="vr2_rosso.jpg" bg="vr2_rosso_bg.jpg" dur={d} y={540} ratio={1772 / 1014} pos="52% 50%" />
    <Tag lf={f} y={250} size={54} sub="Thunnus thynnus">1 · TONNO ROSSO</Tag>
  </>)},
  // 6 · il re del mare
  {a: T('considerato'), render: (f, at, d) => (<>
    <PhotoCard src="vr2_rosso3.jpg" bg="vr2_rosso3_bg.jpg" dur={d} y={430} wd={900} ratio={2048 / 1365} z0={1.3} z1={1.45} pos="74% 52%" />
    <Crown lf={f - at(w('re')) + 2} x={W / 2} y={400} size={240} />
    <Big lf={f - at(w('re'))} y={1150} size={116} gold>IL RE DEL MARE</Big>
  </>)},
  // 7 · più di 3 metri: confronto con una persona di 1,75 m
  {a: T('lungo'), render: (f, at) => {
    const g = ease(f - at(w('metri')) + 4, 0, 14);
    return (<>
      <Navy />
      <Tag lf={f} y={250} size={50}>PIÙ DI 3 METRI</Tag>
      <div style={{position: 'absolute', left: 60, top: 760, zIndex: 10}}><Person h={360} color={CREAM} /></div>
      <div style={{position: 'absolute', left: 60, top: 1130, width: 130, textAlign: 'center', fontFamily: 'Inter', fontWeight: 800, fontSize: 30, color: CREAM}}>1,75 m</div>
      <div style={{position: 'absolute', left: 230, top: 700, opacity: ease(f, 0, 6)}}><Tuna sp="rosso" w={820} f={f} /></div>
      <div style={{position: 'absolute', left: 250, top: 1120, width: 780 * g, height: 8, background: ORANGE, borderRadius: 4}} />
      <div style={{position: 'absolute', left: 250, top: 1140, width: 780, textAlign: 'center', fontFamily: 'Inter', fontWeight: 900, fontSize: 64, color: ORANGE, opacity: g}}>3 METRI</div>
    </>);
  }},
  // 8 · più di 600 kg = 8 persone
  {a: T('pesa'), flash: true, render: (f, at) => (<>
    <Navy tint="#4a2a12" />
    <Big lf={f} y={560} size={200} gold><Count lf={f - 2} to={600} frames={18} /> KG</Big>
    <Small lf={f - at(w('600')) + 4} y={720} size={44}>COME 8 PERSONE</Small>
    <People lf={f - at(w('600')) + 6} n={8} y={850} h={190} />
  </>)},
  // 9 · fino a 40 anni
  {a: T('vivere'), render: (f, at, d) => (<>
    <Clip src="rays" start={2} dur={d} dim={0.35} />
    <Shade />
    <Big lf={f + 2} y={560} size={90}>FINO A</Big>
    <Big lf={f - at(w('40')) + 6} y={760} size={240} gold><Count lf={f - at(w('40')) + 6} to={40} frames={14} /></Big>
    <Big lf={f - at(w('40')) + 8} y={950} size={90}>ANNI DI VITA</Big>
  </>)},
  // 10 · il superpotere
  {a: T('superpotere') - 0.6, flash: true, render: (f, at, d) => (<>
    <Photo src="vr2_rosso_sub.jpg" dur={d} z0={1.0} z1={1.12} dim={0.05} pos="58% 45%" />
    <Shade />
    <Tag lf={f - at(w('superpotere')) + 4} y={250} size={64}>SUPERPOTERE</Tag>
  </>)},
  // 11 · sangue caldo: termocamera (esempio)
  {a: T('pochi') - 0.3, render: (f, at) => {
    const heat = ease(f - at(w('sangue')), 0, 16);
    return (<>
      <AbsoluteFill style={{background: 'linear-gradient(180deg,#0a1f55,#06123a)'}} />
      <Tag lf={f} y={250} size={50}>TERMOCAMERA · ESEMPIO</Tag>
      <div style={{position: 'absolute', left: 90, top: 620}}><Tuna sp="rosso" w={900} f={f} /></div>
      <div style={{position: 'absolute', left: 90, top: 620, opacity: heat, filter: 'hue-rotate(-200deg) saturate(2.5) brightness(1.25)'}}><Tuna sp="rosso" w={900} f={f} glow="rgba(255,120,40,.7)" /></div>
      <Big lf={f - at(w('sangue'))} y={1130} size={130} color="#ff8a3d">SANGUE CALDO</Big>
      <Small lf={f - at(w('caldo')) - 2} y={1215} size={40} color={GOLD_L}>FINO A +21 °C RISPETTO ALL'ACQUA</Small>
    </>);
  }},
  // 12 · dal nostro mare ai mari tropicali (mappa)
  {a: T('lasciamo'), flash: true, render: (f, at) => {
    const z = interpolate(f, [at(w('andiamo')) - 6, at(w('tropicali')) + 6], [0, 1], {...clamp, easing: Easing.inOut(Easing.cubic)});
    const cam = lerpCam({cx: 650, cy: -4650, w: 4200}, {cx: -2000, cy: -2600, w: 15000}, z);
    return (<>
      <WideBase cam={cam} tropics={ease(f - at(w('tropicali')), 0, 12)} />
      <Tag lf={f} y={250} size={50}>IL NOSTRO MARE</Tag>
      <Tag lf={f - at(w('tropicali'))} y={380} size={56}>MARI TROPICALI</Tag>
    </>);
  }},
  // 13 · il cugino: rosso + pinna gialla
  {a: T('cugino') - 0.3, render: (f, at) => (<>
    <Navy tint="#3d3a0e" />
    <Tag lf={f} y={250} size={56}>IL CUGINO</Tag>
    <SpCard lf={f} sp="rosso" x={70} y={470} wd={940} h={330} />
    <div style={{position: 'absolute', left: 0, right: 0, top: 815, textAlign: 'center', fontFamily: 'Inter', fontWeight: 900, fontSize: 80, color: ORANGE, zIndex: 30, opacity: ease(f - 4, 0, 5)}}>+</div>
    {f < at(w('pinna')) - 1 ? <SpCard lf={f - 3} sp="gialla" x={70} y={920} wd={940} h={330} q dimmed noName /> : <SpCard lf={99} sp="gialla" x={70} y={920} wd={940} h={330} n={2} pulse={f - at(w('pinna')) + 1} />}
  </>)},
  // 14 · tonno pinna gialla vero
  {a: T('pinna') + 0.05, flash: true, render: (f, at, d) => (<>
    <PhotoCard src="vr2_gialla.jpg" bg="vr2_gialla_bg.jpg" dur={d} y={600} ratio={2048 / 1152} z0={1.0} z1={1.06} />
    <Tag lf={f} y={250} size={54} sub="Thunnus albacares">2 · PINNA GIALLA</Tag>
    <Small lf={f + 4} y={1185} size={40} color="#ffd84a">↑ PINNE GIALLE</Small>
  </>)},
  // 15 · carne chiara e magra
  {a: T('carne') - 0.35, render: (f, at, d) => (<>
    <Clip src="sear" start={1} dur={d} z0={1.0} z1={1.08} dim={0.1} />
    <Shade />
    <Tag lf={f + 2} y={250} size={54}>CARNE CHIARA E MAGRA</Tag>
  </>)},
  // 16 · il più comune dal pescivendolo
  {a: T('trovi') - 0.3, flash: true, render: (f, at, d) => (<>
    <PhotoCard src="vr2_gialla_porto.jpg" bg="vr2_gialla_porto_bg.jpg" dur={d} y={540} ratio={2048 / 1365} z0={1.0} z1={1.1} pos="60% 60%" />
    <Tag lf={f} y={250} size={50}>IL PIÙ COMUNE</Tag>
    <Tag lf={f - at(w('pescivendolo')) + 2} y={370} size={50}>DAL PESCIVENDOLO</Tag>
  </>)},
  // 17 · ...e in scatoletta
  {a: T('anche', 2), render: (f, at, d) => (<>
    <PhotoCard src="vr_scatoletta.jpg" bg="vr_scatoletta_bg.jpg" dur={d} y={560} ratio={1920 / 1281} z0={1.05} z1={1.18} />
    <Tag lf={f - at(w('scatolette')) + 4} y={250} size={60}>E IN SCATOLETTA</Tag>
  </>)},
  // 18 · il pinna gialla vicino alla superficie
  {a: T('pinna', 2), flash: true, render: (f, at, d) => (<>
    <Photo src="tn_gialla_mare.jpg" dur={d} z0={1.0} z1={1.12} dim={0.08} pos="45% 50%" />
    <Shade />
    <Tag lf={f - at(w('nuota')) + 4} y={250} size={56}>VICINO ALLA SUPERFICIE</Tag>
    <Small lf={f + 6} y={1180} size={34} color={GOLD_L}>PINNA GIALLA A CACCIA IN SUPERFICIE</Small>
  </>)},
  // 19 · scendiamo in profondità (acqua fredda, poca luce)
  {a: T('scendiamo') - 0.3, render: (f, at, d) => {
    const dk = interpolate(f, [0, d], [0.15, 0.82], clamp);
    const depth = interpolate(f, [0, d], [0, 1], clamp);
    return (<>
      <Clip src="rays" start={6} dur={d} z0={1.0} z1={1.3} dim={dk} />
      <div style={{position: 'absolute', right: 70, top: 420, width: 16, height: 820, borderRadius: 8, background: 'rgba(255,255,255,.18)'}}>
        <div style={{position: 'absolute', left: -14, top: depth * 800, width: 44, height: 44, borderRadius: 22, background: ORANGE, boxShadow: '0 0 20px rgba(255,180,71,.8)'}} />
      </div>
      <Tag lf={f + 2} y={250} size={56}>↓ IN PROFONDITÀ</Tag>
      <Small lf={f - at(w('fredda')) + 3} y={760} size={52} color="#9fd2ff">ACQUA PIÙ FREDDA</Small>
      <Small lf={f - at(w('luce')) + 3} y={880} size={52} color={GOLD_L}>POCA LUCE</Small>
      <Small lf={f - at(w('profondità')) + 10} y={1010} size={36} color="#c9d6ea">CENTINAIA DI METRI</Small>
    </>);
  }},
  // 20 · il membro più misterioso: tonno obeso (illustrazione)
  {a: T('troviamo'), render: (f, at) => {
    const rev = ease(f - at(w('obeso')) + 4, 0, 10);
    return (<>
      <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 50%, #0e2b5a 0%, #020814 75%)'}} />
      <Tag lf={f - at(w('misterioso')) + 4} y={250} size={56}>IL PIÙ MISTERIOSO</Tag>
      <div style={{position: 'absolute', left: 40, top: 640, width: 1000, height: 375, borderRadius: 22, overflow: 'hidden', filter: `brightness(${0.06 + 0.94 * rev})`, boxShadow: '0 30px 70px rgba(0,0,0,.6), 0 0 0 4px rgba(244,241,234,.85)'}}><Img src={staticFile('img/vr2_obeso.jpg')} style={{width: '100%', height: '100%', objectFit: 'cover'}} /></div>
      {rev < 0.95 && <div style={{position: 'absolute', left: 0, right: 0, top: 640, textAlign: 'center', fontFamily: 'Inter', fontWeight: 900, fontSize: 300, lineHeight: '375px', color: ORANGE, opacity: 1 - rev}}>?</div>}
      <Tag lf={f - at(w('obeso')) + 2} y={1120} size={58} sub="Thunnus obesus">3 · TONNO OBESO</Tag>
      <Stamp lf={f - at(w('chiama')) + 2} txt="SI CHIAMA DAVVERO COSÌ" x={W / 2} y={520} color={ORANGE} size={58} rot={-6} />
    </>);
  }},
  // 21 · si chiama così: occhi enormi per vedere nel buio
  {a: T('occhi') - 0.35, flash: true, render: (f, at) => {
    const zz = interpolate(f, [at(w('occhi')) - 4, at(w('occhi')) + 12], [0, 1], {...clamp, easing: Easing.inOut(Easing.cubic)});
    const sc = 1 + 2.4 * zz;
    const wd = 1000, hh = 375, x0 = 40, y0 = 640, ex = x0 + 0.862 * wd, ey = y0 + 0.341 * hh;
    return (<>
      <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 50%, #12306a 0%, #020814 80%)'}} />
      <div style={{position: 'absolute', left: 0, top: 0, width: W, height: H, transformOrigin: `${ex}px ${ey}px`, transform: `translate(${(W / 2 - ex) * zz}px, ${(860 - ey) * zz}px) scale(${sc})`}}>
        <div style={{position: 'absolute', left: x0, top: y0, width: wd, height: hh, borderRadius: 22, overflow: 'hidden'}}><Img src={staticFile('img/vr2_obeso.jpg')} style={{width: '100%', height: '100%', objectFit: 'cover'}} /></div>
      </div>
      <Tag lf={f} y={250} size={50}>TONNO OBESO</Tag>
      {zz > 0.6 && <div style={{position: 'absolute', left: W / 2 - 110, top: 860 - 110, width: 220, height: 220, borderRadius: 110, border: `8px solid ${ORANGE}`, boxShadow: '0 0 30px rgba(255,180,71,.6)', opacity: ease(f - at(w('enormi')), 0, 6), zIndex: 30}} />}
      <Big lf={f - at(w('enormi')) + 2} y={1140} size={110} color={ORANGE}>OCCHI ENORMI</Big>
      <Small lf={f - at(w('buio')) + 4} y={1230} size={44}>PER VEDERE NEL BUIO</Small>
    </>);
  }},
  // 22 · il tonno che vale una villa...
  {a: wAfter('il', w('buio')) - 0.08, flash: true, render: (f) => (<>
    <Clip src="villa" start={9} dur={60} z0={1.1} z1={1.2} dim={0.25} />
    <Shade />
    <Big lf={f + 2} y={620} size={92} gold>IL TONNO</Big>
    <Big lf={f + 2} y={740} size={92} gold>CHE VALE UNA VILLA</Big>
  </>)},
  // 23 · ...è proprio il re: il tonno rosso
  {a: T('proprio', 2), flash: true, render: (f, at, d) => (<>
    <PhotoCard src="vr2_rosso.jpg" bg="vr2_rosso_bg.jpg" dur={d} y={620} ratio={1772 / 1014} z0={1.1} z1={1.22} pos="52% 50%" />
    <Crown lf={f - at(w('re', 2)) + 3} x={W / 2} y={520} size={240} />
    <Tag lf={f + 2} y={250} size={60}>È IL TONNO ROSSO</Tag>
  </>)},
  // 24 · Tokyo, gennaio 2026
  {a: T('gennaio') - 0.2, render: (f, at, d) => (<>
    <Clip src="tokyo2" start={2} rate={0.8} dur={d} z0={1.0} z1={1.1} dim={0.2} />
    <Shade />
    <Tag lf={f} y={250} size={56}>GENNAIO 2026</Tag>
    <Tag lf={f - at(w('tokyo')) + 2} y={370} size={56}>TOKYO</Tag>
  </>)},
  // 25 · 243 kg ≈ 3 persone
  {a: T('243') - 0.15, flash: true, render: (f) => (<>
    <AbsoluteFill><Img src={staticFile('img/vr_asta_bg.jpg')} style={{width: W, height: H}} /></AbsoluteFill>
    <Big lf={f + 2} y={600} size={210} gold><Count lf={f} to={243} frames={16} /> KG</Big>
    <Small lf={f + 8} y={770} size={44}>QUANTO 3 PERSONE</Small>
    <People lf={f + 10} n={3} y={880} h={260} />
  </>)},
  // 26 · venduto all'asta (asta del tonno in Giappone)
  {a: T('venduto') - 0.2, render: (f, at, d) => (<>
    <PhotoCard src="tn_asta.jpg" bg="vr_asta_bg.jpg" dur={d} y={560} ratio={1024 / 576} z0={1.0} z1={1.1} />
    <Tag lf={f - at(w("all'asta")) + 4} y={250} size={64}>ALL'ASTA</Tag>
  </>)},
  // 27 · più di 3 milioni di dollari
  {a: T('3') - 0.3, flash: true, render: (f, at) => (<>
    <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 42%, #5a4210 0%, #1a1204 60%, #050301 100%)'}} />
    <Big lf={f} y={700} size={138} gold>$ <Count lf={f} to={3000000} frames={22} />+</Big>
    <Small lf={f - at(w('dollari')) + 2} y={820} size={46} color={GOLD_L}>PIÙ DI 3 MILIONI DI DOLLARI</Small>
    <Small lf={f - at(w('dollari')) + 8} y={890} size={34} color="#cdbb92">510 MILIONI DI YEN · PER UN SOLO PESCE</Small>
  </>)},
  // 28 · record
  {a: T('record') - 0.35, render: (f, at) => (<>
    <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 42%, #4a3a12 0%, #120c03 70%)'}} />
    <Seal lf={f + 3} x={W / 2} y={760} size={520} top="TOYOSU · TOKYO" main="RECORD" bottom="GENNAIO 2026" />
    <Big lf={f - at(w('storia')) + 2} y={1150} size={84} gold>IL PIÙ ALTO DELLA STORIA</Big>
  </>)},
  // 29 · sondaggio finale
  {a: T('tu') - 0.12, flash: true, render: (f, at) => (<>
    <Navy tint="#1b4a86" />
    <Big lf={f} y={330} size={80}>E TU, QUALE</Big>
    <Big lf={f} y={430} size={80}>HAI ASSAGGIATO?</Big>
    <SpCard lf={f - 2} sp="rosso" x={60} y={560} wd={300} h={420} />
    <SpCard lf={f - 5} sp="gialla" x={390} y={560} wd={300} h={420} />
    <SpCard lf={f - 8} sp="obeso" x={720} y={560} wd={300} h={420} />
    <Big lf={f - at(w('scrivilo')) + 2} y={1120} size={70} color={ORANGE}>SCRIVILO NEI COMMENTI</Big>
  </>)},
];

const HIDE: [number, number][] = [[0, w('assolutamente') - 0.05], [w('tu') + 0.2, 999]];
export const VR_CUTS = SHOTS.map((s) => Math.max(0, s.a));

export const TonnoViral: React.FC = () => (
  <AbsoluteFill style={{backgroundColor: NAVY}}>
    {SHOTS.map((s, i) => {
      const a = Math.max(0, s.a);
      const b = i + 1 < SHOTS.length ? SHOTS[i + 1].a : VR_LOGO;
      const dur = fr(b) - fr(a);
      return (
        <Sequence key={i} from={fr(a)} durationInFrames={dur}>
          <Punch flash={s.flash}><Local a={a} dur={dur} render={s.render} /></Punch>
        </Sequence>
      );
    })}
    <Subs hide={HIDE} />
    <Brand logoAt={VR_LOGO} total={VR_TOTAL} />
    <Sequence from={fr(VR_LOGO)}>
      <Outro />
      <div style={{position: 'absolute', left: 60, right: 60, top: 1470, textAlign: 'center', fontFamily: 'Inter', fontWeight: 600, fontSize: 19, lineHeight: 1.4, color: 'rgba(233,236,241,.5)'}}>Foto iNaturalist CC BY: T. S. Jeppesen, S. Austin, D. Davesne, Z. Peterson, luluchouette, B. McCabe · Pexels</div>
    </Sequence>
  </AbsoluteFill>
);
