// Kit grafico della serie "La famiglia del tonno" — INFOGRAFICA 3D MARINA (scelta dall'utente il 28/11/2026)
// + foto e video REALI verificati + esempi realistici. Tutto ciò che è 3D WebGL è pre-renderizzato (public/s3d),
// il resto usa trasformazioni CSS 3D (prospettiva, rotazioni, spessori), che costano poco nel render.
import React from 'react';
import {AbsoluteFill, Easing, Img, interpolate, Loop, OffthreadVideo, staticFile, useCurrentFrame} from 'remotion';
import {FPS, H, W} from '../theme';
import {Count, GOLD, GOLD_L, ORANGE, Seal, clamp, ease, fmt, loadFonts4, sp} from '../tonno4/Kit4';
import {Cam, Person, WP, WideBase, lerpCam, toS} from '../tonno/Kit';

loadFonts4();
export {Count, GOLD, GOLD_L, ORANGE, Seal, clamp, ease, fmt, sp};
export const CREAM = '#fbf3e2';
export const INK = '#0b1a33';
export const SEA = '#0d4f7a';
export const C_ROSSO = '#e0453a';
export const C_GIALLA = '#f2c230';
export const C_OBESO = '#5b8def';
export type P2 = [number, number];

// ---------- sfondo oceano: gradiente + raggi di luce + particelle (solo CSS, nessun blur) ----------
// crediti obbligatori delle foto CC BY / CC BY-SA: minuscoli SULLA foto (l'utente non vuole scritte sotto il logo finale)
export const CREDITO: Record<string, string> = {
  'serie/rosso_linguadoca.jpg': 'J. Renoult · iNaturalist CC BY', 'vr2_gialla.jpg': 'Z. Peterson · iNaturalist CC BY',
  'vr2_obeso.jpg': 'B. McCabe · iNaturalist CC BY', 'serie/gialla_padon.jpg': 'L. Padon · iNaturalist CC BY',
  'serie/gialla_superficie.jpg': 'J. C. Caicedo Hernández · iNaturalist CC BY', 'serie/rosso_provenza.jpg': 'D. Davesne · iNaturalist CC BY',
  'serie/rosso_pescato.jpg': 'K. Haddad · iNaturalist CC BY', 'serie/rosso_appeso.jpg': 'scaup · iNaturalist CC BY',
  'serie/toyosu.jpg': '江戸村のとくぞう · Wikimedia CC BY-SA 4.0', 'serie/asta_tokyo.jpg': '武藏 · Wikimedia CC BY-SA 4.0',
  'serie/tonnara_portoscuso.jpg': 'Marco C. · Wikimedia CC BY-SA 4.0', 'serie/rosso_barca.jpg': 'M. Honskus · iNaturalist CC BY',
  'serie/rosso_cassa.jpg': 'B. McCabe · iNaturalist CC BY', 'serie/ventresca.jpg': 'gerard cohen · Wikimedia CC BY-SA 3.0',
};
export const Credito: React.FC<{src: string; style?: React.CSSProperties}> = ({src, style}) => CREDITO[src] ? (
  <div style={{position: 'absolute', left: 14, bottom: 10, fontFamily: 'Inter', fontWeight: 600, fontSize: 17, color: 'rgba(255,255,255,.72)', textShadow: '0 1px 3px rgba(0,0,0,.95)', whiteSpace: 'nowrap', zIndex: 6, ...style}}>foto: {CREDITO[src]}</div>
) : null;

// sezione corrente del video (colore della specie + foto vera sfocata di sfondo): la fornisce Episodio con la prop `sez`
export type Sez = {t: number; col: string; bg?: string};
export const SezCtx = React.createContext<Sez | null>(null);

export const OceanBack: React.FC<{dark?: number}> = ({dark = 0}) => {
  const f = useCurrentFrame();
  const rays = [0, 1, 2, 3, 4];
  const sez = React.useContext(SezCtx);
  return (
    <AbsoluteFill style={{background: 'linear-gradient(180deg, #0e5a88 0%, #073157 34%, #04182f 70%, #020a16 100%)'}}>
      {sez?.bg && <>
        <Img src={staticFile(`img/serie/${sez.bg}.jpg`)} style={{position: 'absolute', width: W, height: H, objectFit: 'cover', transform: `scale(${1.05 + 0.03 * Math.sin(f / 90)})`}} />
        <AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(5,30,60,.62) 0%, rgba(4,20,44,.72) 40%, rgba(2,10,24,.88) 100%)'}} />
        <AbsoluteFill style={{background: `radial-gradient(ellipse at 50% 38%, ${sez.col}33 0%, ${sez.col}00 60%)`}} />
      </>}
      {rays.map((i) => (
        <div key={i} style={{position: 'absolute', top: -200, left: 120 + i * 210 + Math.sin(f / 55 + i) * 40, width: 120 + (i % 2) * 70, height: 1500,
          background: 'linear-gradient(180deg, rgba(190,235,255,.20), rgba(190,235,255,0) 85%)', transform: `rotate(${14 + i * 3}deg)`,
          transformOrigin: 'top center', opacity: 0.55 + 0.35 * Math.sin(f / 37 + i * 1.7)}} />
      ))}
      {Array.from({length: 34}).map((_, i) => {
        const x = (i * 263) % W, sp0 = 0.6 + ((i * 37) % 10) / 10;
        const y = H - (((f * sp0 * 1.6 + i * 157) % (H + 100)));
        return <div key={i} style={{position: 'absolute', left: x + Math.sin(f / 30 + i) * 12, top: y, width: 4 + (i % 3) * 2, height: 4 + (i % 3) * 2, borderRadius: 9, background: 'rgba(200,240,255,.45)'}} />;
      })}
      {dark > 0 && <AbsoluteFill style={{background: `rgba(1,6,14,${dark})`}} />}
    </AbsoluteFill>
  );
};

// ---------- tonno 3D pre-renderizzato (WebM con trasparenza, ciclo di 48 fotogrammi) ----------
export const Tuna: React.FC<{lf: number; sp3: 'rosso' | 'gialla' | 'obeso'; mode?: 'swim' | 'thermal'; x: number; y: number; w: number; flip?: boolean; glow?: string; dx?: number}> = ({lf, sp3, mode = 'swim', x, y, w, flip, glow, dx = 0}) => {
  if (lf < 0) return null;
  const k = sp(lf, 14, 120);
  const h = (w * 640) / 1080;
  const bob = Math.sin(lf / 22) * 10;
  const drift = (1 - Math.min(1, k)) * (flip ? 300 : -300) + dx * lf;
  return (
    <div style={{position: 'absolute', left: x - w / 2 + drift, top: y - h / 2 + bob, width: w, height: h, opacity: Math.min(1, lf / 6), transform: flip ? 'scaleX(-1)' : undefined, filter: glow ? `drop-shadow(0 0 28px ${glow})` : 'drop-shadow(0 30px 30px rgba(0,0,0,.45))', zIndex: 20}}>
      <Loop durationInFrames={48}>
        <OffthreadVideo src={staticFile(`s3d/${sp3}_${mode}.webm`)} transparent muted style={{width: w, height: h}} />
      </Loop>
    </div>
  );
};
// vista laterale ferma (PNG), per confronti in scala e sezioni
export const TunaSide: React.FC<{sp3: 'rosso' | 'gialla' | 'obeso'; x: number; y: number; w: number; style?: React.CSSProperties}> = ({sp3, x, y, w, style}) => (
  <Img src={staticFile(`s3d/${sp3}_side.png`)} style={{position: 'absolute', left: x, top: y, width: w, height: (w * 640) / 1080, ...style}} />
);

// ---------- foto REALE su scheda 3D inclinata (spessore oro, ombra profonda, etichetta "FOTO REALE") ----------
export const Card3D: React.FC<{lf: number; src: string; x?: number; y: number; w?: number; h: number; pos?: string; cap?: string; tilt?: number; zoom?: [number, number]; video?: {start: number; rate?: number}; dur?: number; badge?: string; origin?: string}> = ({lf, src, x = 70, y, w = 940, h, pos = '50% 50%', cap, tilt = 1, zoom = [1.02, 1.12], video, dur = 90, badge = 'FOTO REALE', origin = '50% 50%'}) => {
  if (lf < 0) return null;
  const k = sp(lf, 15, 140);
  const ry = (1 - Math.min(1, k)) * 38 * tilt + Math.sin(lf / 40) * 3 * tilt;
  const rx = (1 - Math.min(1, k)) * -12 + 4;
  const z = interpolate(lf, [0, dur], zoom, clamp);
  return (
    <div style={{position: 'absolute', left: x, top: y, width: w, height: h, perspective: 1800, zIndex: 25, opacity: Math.min(1, lf / 5)}}>
      <div style={{width: '100%', height: '100%', transform: `rotateY(${ry}deg) rotateX(${rx}deg)`, transformStyle: 'preserve-3d', borderRadius: 26,
        boxShadow: `0 2px 0 ${GOLD_L}, 0 6px 0 #b88f4b, 0 10px 0 #7a5a26, 0 40px 60px rgba(0,0,0,.6)`, border: `4px solid ${GOLD_L}`, overflow: 'hidden', background: '#000'}}>
        {video ? (
          <OffthreadVideo src={staticFile(`vid/${src}.mp4`)} startFrom={Math.round(video.start * FPS)} playbackRate={video.rate ?? 1} muted style={{width: '100%', height: '100%', objectFit: 'cover', objectPosition: pos, transform: `scale(${z})`}} />
        ) : (
          <Img src={staticFile(`img/${src}`)} style={{width: '100%', height: '100%', objectFit: 'cover', objectPosition: pos, transform: `scale(${z})`, transformOrigin: origin}} />
        )}
        <div style={{position: 'absolute', inset: 0, background: 'linear-gradient(115deg, rgba(255,255,255,.18) 0%, rgba(255,255,255,0) 35%)'}} />
        {!video && <Credito src={src} />}
        {badge && <div style={{position: 'absolute', left: 18, top: 16, background: 'rgba(5,14,28,.78)', color: GOLD_L, fontFamily: 'Inter', fontWeight: 800, fontSize: 22, letterSpacing: 3, padding: '6px 14px', borderRadius: 8, border: `1.5px solid ${GOLD}`}}>{badge}</div>}
      </div>
      {cap && <div style={{position: 'absolute', left: 8, top: h + 22, right: 8, textAlign: 'center', fontFamily: 'Inter', fontWeight: 700, fontSize: 28, color: '#dbe7f5', textShadow: '0 2px 8px rgba(0,0,0,.9)', opacity: Math.min(1, Math.max(0, lf - 6) / 6)}}>{cap}</div>}
    </div>
  );
};

// ---------- video reale a tutto schermo (sfondo) ----------
export const FullClip: React.FC<{lf: number; src: string; start?: number; rate?: number; dim?: number; z?: [number, number]; dur?: number; pos?: string}> = ({lf, src, start = 0, rate = 1, dim = 0.25, z = [1.05, 1.15], dur = 90, pos = '50% 50%'}) => (
  <AbsoluteFill style={{overflow: 'hidden'}}>
    <OffthreadVideo src={staticFile(`vid/${src}.mp4`)} startFrom={Math.round(start * FPS)} playbackRate={rate} muted style={{width: W, height: H, objectFit: 'cover', objectPosition: pos, transform: `scale(${interpolate(lf, [0, dur], z, clamp)})`}} />
    <AbsoluteFill style={{background: `linear-gradient(180deg, rgba(2,10,22,${dim + 0.25}) 0%, rgba(2,10,22,${dim}) 35%, rgba(2,10,22,${dim + 0.35}) 100%)`}} />
  </AbsoluteFill>
);
export const FullPhoto: React.FC<{lf: number; src: string; dim?: number; z?: [number, number]; dur?: number; pos?: string}> = ({lf, src, dim = 0.2, z = [1.04, 1.14], dur = 90, pos = '50% 50%'}) => (
  <AbsoluteFill style={{overflow: 'hidden'}}>
    <Img src={staticFile(`img/${src}`)} style={{width: W, height: H, objectFit: 'cover', objectPosition: pos, transform: `scale(${interpolate(lf, [0, dur], z, clamp)})`}} />
    <AbsoluteFill style={{background: `linear-gradient(180deg, rgba(2,10,22,${dim + 0.3}) 0%, rgba(2,10,22,${dim}) 35%, rgba(2,10,22,${dim + 0.4}) 100%)`}} />
    <Credito src={src} style={{left: 54, bottom: undefined, top: 1500}} />
  </AbsoluteFill>
);

// ---------- titolo a etichetta (regola del marchio: crema, testo blu notte, bordo arancione, entra da sinistra) ----------
export const Tag: React.FC<{lf: number; children: React.ReactNode; y?: number; size?: number; sub?: string}> = ({lf, children, y = 300, size: s0 = 54, sub}) => {
  const sez = React.useContext(SezCtx);
  if (lf < 0) return null;
  // mai oltre il bordo: Inter Black maiuscolo ≈ 0,68 em per carattere + bordi
  const size = typeof children === 'string' ? Math.min(s0, 900 / (children.length * 0.68 + 1.2)) : s0;
  const p = sp(lf, 15, 210);
  return (
    <div style={{position: 'absolute', left: 54, top: y, transform: `translateX(${(1 - Math.min(1, p)) * -760}px)`, zIndex: 40}}>
      <div style={{display: 'inline-block', position: 'relative', background: CREAM, color: INK, border: `5px solid ${ORANGE}`, borderRadius: 14, padding: `${size * 0.18}px ${size * 0.42}px`, paddingLeft: sez ? size * 0.42 + 12 : undefined, fontFamily: 'Inter', fontWeight: 900, fontSize: size, lineHeight: 1.05, boxShadow: '0 8px 0 #b56d14, 0 14px 30px rgba(0,0,0,.45)', whiteSpace: 'nowrap', overflow: 'hidden'}}>
        {sez && <div style={{position: 'absolute', left: 0, top: 0, bottom: 0, width: 12, background: sez.col}} />}
        {children}</div>
      {sub && <div style={{marginTop: 14, marginLeft: 6, fontFamily: 'Inter', fontWeight: 700, fontStyle: 'italic', fontSize: 30, color: '#e8eef8', textShadow: '0 2px 8px rgba(0,0,0,.8)'}}>{sub}</div>}
    </div>
  );
};

// ---------- testo 3D estruso (numeri e parole chiave) ----------
const extrude = (c: string, n = 9) => Array.from({length: n}).map((_, i) => `${0}px ${i + 1}px 0 ${c}`).join(', ') + ', 0 22px 30px rgba(0,0,0,.55)';
export const Big3D: React.FC<{lf: number; children: React.ReactNode; y: number; size?: number; color?: string; gold?: boolean; side?: string}> = ({lf, children, y, size: s0 = 170, color = '#fff', gold, side = '#8a5d1c'}) => {
  if (lf < 0) return null;
  const str = typeof children === 'string' ? children : '';
  const size = str ? Math.min(s0, 960 / (str.length * 0.62)) : s0;
  const p = sp(lf, 11, 210);
  return (
    <div style={{position: 'absolute', left: 0, right: 0, top: y - size / 2, textAlign: 'center', zIndex: 30, perspective: 900, opacity: Math.min(1, lf / 3)}}>
      <div style={{display: 'inline-block', transform: `rotateX(${(1 - Math.min(1, p)) * 70}deg) scale(${0.6 + 0.4 * Math.min(1.05, p)})`, fontFamily: 'Inter', fontWeight: 900, fontSize: size, lineHeight: 1, color: gold ? GOLD_L : color, textShadow: extrude(gold ? side : '#3a5f86'), whiteSpace: 'nowrap', letterSpacing: -1}}>{children}</div>
    </div>
  );
};
export const Small: React.FC<{lf: number; children: React.ReactNode; y: number; size?: number; color?: string}> = ({lf, children, y, size = 40, color = '#e8eef8'}) => {
  if (lf < 0) return null;
  return <div style={{position: 'absolute', left: 50, right: 50, top: y, textAlign: 'center', fontFamily: 'Inter', fontWeight: 800, fontSize: size, color, letterSpacing: 1, textShadow: '0 3px 10px rgba(0,0,0,.85)', opacity: Math.min(1, lf / 6), transform: `translateY(${(1 - ease(lf, 0, 10)) * 20}px)`, zIndex: 31}}>{children}</div>;
};

// ---------- mappa inclinata (tavolo 3D) con segnaposto in piedi e rotta ----------
export type Pin = {k?: keyof typeof WP; p?: P2; label: string; t?: number; color?: string; side?: 'l' | 'r'};
export const Map3D: React.FC<{f: number; at: (t: number) => number; camA: Cam; camB?: Cam; zA?: number; zB?: number; tropics?: number; pins?: Pin[]; route?: {from: P2; to: P2; t: number; bend?: number; km?: string}; tilt?: number}> = ({f, at, camA, camB, zA = 0, zB = 0, tropics = 0, pins = [], route, tilt = 32}) => {
  const z = camB ? interpolate(f, [zA, Math.max(zA + 1, zB)], [0, 1], {...clamp, easing: Easing.inOut(Easing.cubic)}) : 0;
  const cam = camB ? lerpCam(camA, camB, z) : camA;
  const tl = tilt * ease(f, 0, 24);
  let path = null, kmEl = null;
  if (route) {
    const a = toS(route.from, cam), b = toS(route.to, cam);
    const c: P2 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - (route.bend ?? 160)];
    const p = ease(f - at(route.t), 0, 30);
    path = (
      <svg width={W} height={H} style={{position: 'absolute', left: 0, top: 0}}>
        <path d={`M${a[0]} ${a[1]} Q${c[0]} ${c[1]} ${b[0]} ${b[1]}`} fill="none" stroke="rgba(255,180,71,.35)" strokeWidth={22} strokeLinecap="round" strokeDasharray="3000" strokeDashoffset={3000 * (1 - p)} />
        <path d={`M${a[0]} ${a[1]} Q${c[0]} ${c[1]} ${b[0]} ${b[1]}`} fill="none" stroke={ORANGE} strokeWidth={8} strokeLinecap="round" strokeDasharray="3000" strokeDashoffset={3000 * (1 - p)} />
      </svg>
    );
    if (route.km && p > 0.95) kmEl = <div style={{position: 'absolute', left: c[0] - 200, top: c[1] - 10, width: 400, textAlign: 'center', fontFamily: 'Inter', fontWeight: 900, fontSize: 56, color: GOLD_L, textShadow: extrude('#8a5d1c', 5)}}>{route.km}</div>;
  }
  return (
    <AbsoluteFill style={{perspective: 1500, perspectiveOrigin: '50% 30%'}}>
      <AbsoluteFill style={{transform: `rotateX(${tl}deg) scale(${1 + tl / 140})`, transformOrigin: '50% 62%', transformStyle: 'preserve-3d'}}>
        <WideBase cam={cam} tropics={tropics} />
        {path}
        {kmEl}
        {pins.map((pn, i) => {
          const pt = pn.p ?? (WP[pn.k as keyof typeof WP] as P2);
          const s = toS(pt, cam);
          const lf = pn.t === undefined ? f - 6 - 4 * i : f - at(pn.t) + 3;
          if (lf < 0) return null;
          const k = sp(lf, 12, 200);
          return (
            <div key={i} style={{position: 'absolute', left: s[0], top: s[1], transformStyle: 'preserve-3d'}}>
              <div style={{position: 'absolute', left: -22, top: -22, width: 44, height: 44, borderRadius: 22, border: `4px solid ${pn.color ?? ORANGE}`, opacity: 0.6, transform: `scale(${1 + (lf % 30) / 20})`}} />
              <div style={{position: 'absolute', left: 0, top: 0, transform: `rotateX(${-tl}deg)`, transformOrigin: '0 0'}}>
                <div style={{position: 'absolute', left: -3, top: -90 * Math.min(1, k), width: 6, height: 90 * Math.min(1, k), background: `linear-gradient(${pn.color ?? ORANGE}, rgba(255,255,255,.2))`}} />
                <div style={{position: 'absolute', left: -16, top: -106 * Math.min(1, k), width: 32, height: 32, borderRadius: 16, background: pn.color ?? ORANGE, border: '4px solid #fff', boxShadow: '0 0 20px rgba(255,180,71,.9)'}} />
                <div style={{position: 'absolute', ...((pn.side ? pn.side === 'l' : s[0] > 640) ? {right: 26} : {left: 26}), top: -128 * Math.min(1, k), whiteSpace: 'nowrap', background: CREAM, color: INK, border: `3px solid ${pn.color ?? ORANGE}`, borderRadius: 10, padding: '4px 14px', fontFamily: 'Inter', fontWeight: 900, fontSize: 34, opacity: Math.min(1, lf / 5), boxShadow: '0 6px 0 rgba(0,0,0,.3)'}}>{pn.label}</div>
              </div>
            </div>
          );
        })}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// ---------- barre 3D (cuboidi che crescono) ----------
export const Bars3D: React.FC<{lf: number; items: {label: string; v: number; color: string; sub?: string}[]; unit: string; y?: number; note?: string}> = ({lf, items, unit, y = 560, note}) => {
  if (lf < 0) return null;
  const max = Math.max(...items.map((i) => i.v));
  return (
    <div style={{position: 'absolute', left: 60, top: y, width: 960, zIndex: 25}}>
      {items.map((it, i) => {
        const p = ease(lf - 6 * i, 0, 26);
        const wd = 620 * (it.v / max) * p;
        return (
          <div key={i} style={{position: 'relative', height: 190, opacity: Math.min(1, (lf - 6 * i) / 5)}}>
            <div style={{fontFamily: 'Inter', fontWeight: 900, fontSize: 38, color: '#fff', textShadow: '0 3px 8px rgba(0,0,0,.7)'}}>{it.label}{it.sub && <span style={{fontWeight: 600, fontStyle: 'italic', fontSize: 26, color: '#b9cbe0'}}>  {it.sub}</span>}</div>
            <div style={{position: 'absolute', left: 0, top: 62, height: 70, width: wd, background: it.color, boxShadow: `inset 0 -10px 0 rgba(0,0,0,.25)`}} />
            <div style={{position: 'absolute', left: 14, top: 48, height: 14, width: wd, background: it.color, filter: 'brightness(1.35)', transform: 'skewX(-45deg)', transformOrigin: 'bottom left'}} />
            <div style={{position: 'absolute', left: wd, top: 48, width: 14, height: 70, background: it.color, filter: 'brightness(.65)', transform: 'skewY(-45deg)', transformOrigin: 'top left'}} />
            <div style={{position: 'absolute', left: wd + 36, top: 64, fontFamily: 'Inter', fontWeight: 900, fontSize: 56, color: it.color, textShadow: '0 4px 0 rgba(0,0,0,.4)'}}>{fmt(it.v * p)} {unit}</div>
          </div>
        );
      })}
      {note && <div style={{marginTop: 4, fontFamily: 'Inter', fontWeight: 600, fontSize: 24, color: '#9fb3c9'}}>{note}</div>}
    </div>
  );
};

// ---------- termometri (acqua vs muscoli del tonno) ----------
export const Thermo: React.FC<{lf: number; y?: number}> = ({lf, y = 560}) => {
  if (lf < 0) return null;
  const one = (x: number, label: string, v: number, col: string, d: number) => {
    const p = ease(lf - d, 0, 30);
    return (
      <div style={{position: 'absolute', left: x, top: y, width: 300, textAlign: 'center', opacity: Math.min(1, (lf - d) / 5)}}>
        <div style={{position: 'relative', margin: '0 auto', width: 70, height: 420, borderRadius: 35, background: 'rgba(255,255,255,.12)', border: '4px solid rgba(255,255,255,.7)'}}>
          <div style={{position: 'absolute', left: 12, right: 12, bottom: 12, height: 396 * v * p, borderRadius: 24, background: `linear-gradient(0deg, ${col}, #fff6c4)`}} />
        </div>
        <div style={{marginTop: 16, fontFamily: 'Inter', fontWeight: 900, fontSize: 40, color: '#fff'}}>{label}</div>
      </div>
    );
  };
  return (
    <div style={{position: 'absolute', inset: 0, zIndex: 25}}>
      {one(130, 'ACQUA', 0.25, '#3aa0ff', 0)}
      {one(650, 'TONNO ROSSO', 0.8, '#e8352a', 10)}
    </div>
  );
};

// ---------- profondimetro: la luce si spegne scendendo ----------
export const Depth: React.FC<{lf: number; to: number; marks?: {m: number; label: string; color: string}[]}> = ({lf, to, marks = []}) => {
  if (lf < 0) return null;
  const p = ease(lf, 0, 70);
  const m = to * p;
  return (
    <>
      <AbsoluteFill style={{background: `rgba(1,5,12,${0.75 * p})`, zIndex: 18}} />
      <div style={{position: 'absolute', right: 120, top: 380, width: 10, height: 800, background: 'rgba(255,255,255,.25)', zIndex: 26}}>
        {[0, 0.25, 0.5, 0.75, 1].map((q) => (
          <div key={q} style={{position: 'absolute', left: -20, top: 800 * q, width: 50, height: 3, background: 'rgba(255,255,255,.5)'}}>
            <div style={{position: 'absolute', right: 60, top: -18, fontFamily: 'Inter', fontWeight: 700, fontSize: 30, color: '#cfe3f7', whiteSpace: 'nowrap'}}>{Math.round(to * q)} m</div>
          </div>
        ))}
        <div style={{position: 'absolute', left: -14, top: 800 * p - 19, width: 38, height: 38, borderRadius: 19, background: ORANGE, border: '4px solid #fff', boxShadow: '0 0 20px rgba(255,180,71,.9)'}} />
        {marks.map((mk, i) => (
          <div key={i} style={{position: 'absolute', right: 40, top: (800 * mk.m) / to - 26, whiteSpace: 'nowrap', background: CREAM, color: INK, border: `3px solid ${mk.color}`, borderRadius: 10, padding: '4px 12px', fontFamily: 'Inter', fontWeight: 900, fontSize: 30, opacity: p * to >= mk.m ? 1 : 0}}>{mk.label}</div>
        ))}
      </div>
      <div style={{position: 'absolute', left: 70, top: 1050, fontFamily: 'Inter', fontWeight: 900, fontSize: 110, color: '#fff', textShadow: extrude('#1b3a5a', 7), zIndex: 26}}>-{fmt(m)} m</div>
    </>
  );
};

// ---------- documento digitale 3D (eBCD, carta d'identità) ----------
export const Doc3D: React.FC<{lf: number; title: string; rows: string[]; y?: number; photo?: string; side3?: 'rosso' | 'gialla' | 'obeso'; stamp?: string}> = ({lf, title, rows, y = 470, photo, side3, stamp}) => {
  if (lf < 0) return null;
  const k = sp(lf, 14, 150);
  return (
    <div style={{position: 'absolute', left: 90, top: y, width: 900, perspective: 1600, zIndex: 25}}>
      <div style={{transform: `rotateX(${(1 - Math.min(1, k)) * 60 + 10}deg) rotateZ(-2deg)`, transformOrigin: '50% 100%', background: CREAM, borderRadius: 22, padding: 34, boxShadow: '0 4px 0 #d8c9a8, 0 9px 0 #b8a77f, 0 40px 60px rgba(0,0,0,.6)', border: `3px solid ${GOLD}`}}>
        <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
          <div style={{fontFamily: 'Inter', fontWeight: 900, fontSize: 46, color: INK}}>{title}</div>
          <div style={{fontFamily: 'Inter', fontWeight: 800, fontSize: 20, letterSpacing: 3, color: '#a14a1c', border: '2px solid #a14a1c', borderRadius: 6, padding: '3px 10px'}}>ESEMPIO</div>
        </div>
        <div style={{display: 'flex', gap: 26, marginTop: 22}}>
          {photo && <Img src={staticFile(`img/${photo}`)} style={{width: 280, height: 210, objectFit: 'cover', borderRadius: 12}} />}
          {side3 && <Img src={staticFile(`s3d/${side3}_side.png`)} style={{width: 300, height: 178, objectFit: 'cover', borderRadius: 12, background: '#0d3557'}} />}
          <div style={{flex: 1}}>
            {rows.map((r, i) => (
              <div key={i} style={{fontFamily: 'Inter', fontWeight: 700, fontSize: 30, color: INK, padding: '8px 0', borderBottom: '2px dashed rgba(11,26,51,.18)', opacity: Math.min(1, Math.max(0, lf - 10 - 6 * i) / 5)}}>
                <span style={{color: '#1f9d55', fontWeight: 900}}>✓ </span>{r}
              </div>
            ))}
          </div>
        </div>
        {stamp && lf > 30 && <div style={{position: 'absolute', right: 40, bottom: 30, transform: `rotate(-12deg) scale(${Math.min(1, sp(lf - 30, 9, 260))})`, fontFamily: 'Inter', fontWeight: 900, fontSize: 40, color: '#c0392b', border: '5px solid #c0392b', borderRadius: 12, padding: '4px 16px', opacity: 0.9}}>{stamp}</div>}
      </div>
    </div>
  );
};

// ---------- catena 3D (cattura -> vendita) ----------
export const Flow3D: React.FC<{lf: number; steps: {t: string; icon: string}[]; y?: number}> = ({lf, steps, y = 560}) => (
  <div style={{position: 'absolute', left: 70, top: y, width: 940, zIndex: 25}}>
    {steps.map((s, i) => {
      const l = lf - 10 * i;
      if (l < 0) return null;
      const k = sp(l, 13, 200);
      return (
        <div key={i}>
          <div style={{display: 'flex', alignItems: 'center', gap: 26, background: 'rgba(5,20,40,.78)', border: `3px solid ${GOLD}`, borderRadius: 20, padding: '20px 30px', transform: `perspective(1200px) rotateY(${(1 - Math.min(1, k)) * -50}deg)`, boxShadow: '0 8px 0 rgba(0,0,0,.35)'}}>
            <div style={{fontSize: 64}}>{s.icon}</div>
            <div style={{fontFamily: 'Inter', fontWeight: 900, fontSize: 52, color: '#fff'}}>{s.t}</div>
          </div>
          {i < steps.length - 1 && <div style={{textAlign: 'center', fontSize: 50, color: ORANGE, lineHeight: '64px'}}>↓</div>}
        </div>
      );
    })}
  </div>
);

// ---------- confronto in scala reale: persona 1,75 m e tonno (vista laterale 3D) ----------
export const Scale3D: React.FC<{lf: number; meters: number; y?: number}> = ({lf, meters, y = 1080}) => {
  if (lf < 0) return null;
  const pxm = 255; // pixel per metro
  const tunaW = meters * pxm * 1.06; // il PNG ha un po' di margine attorno al pesce
  const p = ease(lf, 0, 24);
  return (
    <div style={{position: 'absolute', left: 0, top: 0, width: W, height: H, zIndex: 24}}>
      <div style={{position: 'absolute', left: 60, top: y - 1.75 * pxm, opacity: p}}>
        <Person h={1.75 * pxm} color="#dfe6f3" />
        <div style={{position: 'absolute', left: -6, top: 1.75 * pxm + 10, fontFamily: 'Inter', fontWeight: 900, fontSize: 34, color: '#fff', whiteSpace: 'nowrap'}}>1,75 m</div>
      </div>
      <TunaSide sp3="rosso" x={200 + (1 - p) * 300} y={y - ((tunaW * 640) / 1080) * 0.78} w={tunaW} style={{opacity: p}} />
      <div style={{position: 'absolute', left: 230, top: y + 30, width: meters * pxm, height: 4, background: ORANGE, transform: `scaleX(${ease(lf - 12, 0, 20)})`, transformOrigin: 'left'}} />
      <div style={{position: 'absolute', left: 230, top: y + 46, width: meters * pxm, textAlign: 'center', fontFamily: 'Inter', fontWeight: 900, fontSize: 56, color: ORANGE, opacity: ease(lf - 20, 0, 8)}}>OLTRE {fmt(meters, 0)} METRI</div>
    </div>
  );
};

// ---------- sezione del tonno rosso: akami, chutoro, otoro (zone indicative) ----------
export const Cutaway: React.FC<{lf: number; on: number; y?: number}> = ({lf, on, y = 420}) => {
  if (lf < 0) return null;
  const w = 1000, h = (w * 640) / 1080, x = 40;
  const zones = [
    {k: 'AKAMI', d: 'magra e rossa', col: '#c0283a', path: 'M300 250 C420 205 640 200 830 238 L830 285 C640 262 420 268 300 300 Z'},
    {k: 'CHUTORO', d: 'semigrassa', col: '#e0707e', path: 'M300 300 C420 268 640 262 830 285 L820 330 C640 330 420 340 300 352 Z'},
    {k: 'OTORO', d: 'la pancia, la più pregiata', col: '#f3b4bc', path: 'M300 352 C420 340 640 330 820 330 C700 380 470 405 330 400 Z'},
  ];
  return (
    <div style={{position: 'absolute', left: 0, top: 0, width: W, height: H, zIndex: 24}}>
      <TunaSide sp3="rosso" x={x} y={y} w={w} />
      <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} style={{position: 'absolute', left: x, top: y}}>
        {zones.map((z, i) => <path key={z.k} d={z.path} fill={z.col} opacity={on > i ? 0.92 : 0} stroke="#fff" strokeWidth={2} />)}
      </svg>
      {zones.map((z, i) => (on > i ? (
        <div key={z.k} style={{position: 'absolute', left: 90, top: y + h + 10 + i * 82, fontFamily: 'Inter', fontWeight: 900, fontSize: 50, color: '#fff'}}>
          <span style={{display: 'inline-block', width: 34, height: 34, borderRadius: 6, background: z.col, marginRight: 18, verticalAlign: 'middle'}} />{z.k}
          <span style={{fontWeight: 600, fontStyle: 'italic', fontSize: 34, color: '#c9d8ea'}}>  {z.d}</span>
        </div>
      ) : null))}
      <div style={{position: 'absolute', left: 90, top: y - 50, fontFamily: 'Inter', fontWeight: 700, fontSize: 24, color: '#9fb3c9'}}>zone indicative</div>
    </div>
  );
};

// ---------- tre tonni in fila (gancio, ripasso e sondaggio) ----------
export const Lineup: React.FC<{lf: number; y?: number; labels?: boolean; crown?: number; dim?: ('rosso' | 'gialla' | 'obeso')[]; gap?: number; w?: number}> = ({lf, y = 800, labels = true, crown = -1, dim = [], gap = 290, w = 740}) => {
  const L: {s: 'rosso' | 'gialla' | 'obeso'; n: string; c: string}[] = [{s: 'rosso', n: 'TONNO ROSSO', c: C_ROSSO}, {s: 'gialla', n: 'PINNA GIALLA', c: C_GIALLA}, {s: 'obeso', n: 'TONNO OBESO', c: C_OBESO}];
  return (
    <>
      {L.map((t, i) => (
        <div key={t.s} style={{opacity: dim.includes(t.s) ? 0.3 : 1}}>
          <Tuna lf={lf - 5 * i} sp3={t.s} x={540} y={y + (i - 1) * gap} w={w} flip={i % 2 === 1} />
          {labels && lf - 5 * i > 8 && <div style={{position: 'absolute', left: 0, right: 0, top: y + (i - 1) * gap + w * 0.13, textAlign: 'center', zIndex: 30}}>
            <span style={{background: 'rgba(5,14,28,.8)', border: `3px solid ${t.c}`, color: '#fff', fontFamily: 'Inter', fontWeight: 900, fontSize: 36, padding: '6px 18px', borderRadius: 12}}>{t.n}</span>
          </div>}
          {crown === i && lf > 0 && <div style={{position: 'absolute', left: 500, top: y + (i - 1) * gap - w * 0.27, fontSize: 90, transform: `translateY(${(1 - Math.min(1, sp(lf, 10, 200))) * -200}px)`, zIndex: 31}}>👑</div>}
        </div>
      ))}
    </>
  );
};

// ---------- distintivo dell'episodio e cartolina "prossimo episodio" ----------
export const EpBadge: React.FC<{n: number; title: string; until: number}> = ({n, title, until}) => {
  const f = useCurrentFrame();
  if (f > until * FPS) return null;
  const o = interpolate(f, [until * FPS - 8, until * FPS], [1, 0], clamp);
  return (
    <div style={{position: 'absolute', left: 54, top: 196, zIndex: 72, opacity: o, display: 'flex', alignItems: 'center', gap: 14}}>
      <div style={{background: ORANGE, color: INK, fontFamily: 'Inter', fontWeight: 900, fontSize: 30, padding: '6px 14px', borderRadius: 10}}>EP. {n}/3</div>
      <div style={{fontFamily: 'Inter', fontWeight: 800, fontSize: 28, color: '#fff', textShadow: '0 2px 8px rgba(0,0,0,.8)'}}>{title}</div>
    </div>
  );
};
export const NextEp: React.FC<{lf: number; n: number; title: string; sp3: 'rosso' | 'gialla' | 'obeso'}> = ({lf, n, title, sp3}) => {
  if (lf < 0) return null;
  return (
    <AbsoluteFill style={{zIndex: 50}}>
      <OceanBack dark={0.2} />
      <Small lf={lf} y={430} size={44} color={GOLD_L}>SEGUI LA SERIE</Small>
      <Big3D lf={lf - 4} y={620} size={150} gold>EPISODIO {n}</Big3D>
      <Small lf={lf - 10} y={760} size={56} color="#fff">{title}</Small>
      <Tuna lf={lf - 6} sp3={sp3} x={540} y={1120} w={900} />
    </AbsoluteFill>
  );
};

// ---------- crediti piccoli delle foto CC BY (solo sulla schermata del logo, mai nella descrizione) ----------
export const Credits: React.FC<{lf: number; text: string}> = ({lf, text}) => (lf < 0 ? null : (
  <div style={{position: 'absolute', left: 60, right: 60, top: 1500, textAlign: 'center', fontFamily: 'Inter', fontWeight: 500, fontSize: 17, color: 'rgba(220,230,245,.7)', zIndex: 90, opacity: Math.min(1, lf / 8)}}>{text}</div>
));

export const SealFlip: React.FC<{lf: number; x: number; y: number; size?: number; top: string; main: string; bottom?: string}> = (p) => {
  if (p.lf < 0) return null;
  const k = sp(p.lf, 10, 160);
  return <div style={{position: 'absolute', inset: 0, transform: `perspective(1200px) rotateY(${(1 - Math.min(1, k)) * 180}deg)`, transformOrigin: `${p.x}px ${p.y}px`, zIndex: 30}}><Seal {...p} /></div>;
};

// ---------- mappa del mondo dall'Atlantico al Giappone (public/img/serie/mondo_asia.png, 20 px per grado) ----------
const MA = {lon0: -100, lon1: 160, lat0: 72, lat1: -20, k: 20};
export type GCam = {lon: number; lat: number; span: number};
export type GPin = {lon: number; lat: number; label: string; t?: number; color?: string};
export const GlobeMap: React.FC<{f: number; at: (t: number) => number; cam: GCam; pins?: GPin[]; route?: {from: GPin; to: GPin; t: number; bend?: number; km?: string}; tilt?: number}> = ({f, at, cam, pins = [], route, tilt = 30}) => {
  const s = W / cam.span;
  const X = (lon: number) => W / 2 + (lon - cam.lon) * s, Y = (lat: number) => H / 2 - (lat - cam.lat) * s;
  const tl = tilt * ease(f, 0, 24);
  let path = null, kmEl = null;
  if (route) {
    const a: P2 = [X(route.from.lon), Y(route.from.lat)], b: P2 = [X(route.to.lon), Y(route.to.lat)];
    const c: P2 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - (route.bend ?? 200)];
    const p = ease(f - at(route.t), 0, 32);
    path = (
      <svg width={W} height={H} style={{position: 'absolute', left: 0, top: 0}}>
        <path d={`M${a[0]} ${a[1]} Q${c[0]} ${c[1]} ${b[0]} ${b[1]}`} fill="none" stroke="rgba(255,180,71,.35)" strokeWidth={22} strokeLinecap="round" strokeDasharray="4000" strokeDashoffset={4000 * (1 - p)} />
        <path d={`M${a[0]} ${a[1]} Q${c[0]} ${c[1]} ${b[0]} ${b[1]}`} fill="none" stroke={ORANGE} strokeWidth={8} strokeLinecap="round" strokeDasharray="4000" strokeDashoffset={4000 * (1 - p)} />
      </svg>
    );
    if (route.km && p > 0.95) kmEl = <div style={{position: 'absolute', left: c[0] - 220, top: c[1] - 16, width: 440, textAlign: 'center', fontFamily: 'Inter', fontWeight: 900, fontSize: 60, color: GOLD_L, textShadow: extrude('#8a5d1c', 5)}}>{route.km}</div>;
  }
  return (
    <AbsoluteFill style={{perspective: 1500, perspectiveOrigin: '50% 30%'}}>
      <OceanBack />
      <AbsoluteFill style={{transform: `rotateX(${tl}deg) scale(${1 + tl / 140})`, transformOrigin: '50% 62%', transformStyle: 'preserve-3d'}}>
        <Img src={staticFile('img/serie/mondo_asia.png')} style={{position: 'absolute', left: X(MA.lon0), top: Y(MA.lat0), width: (MA.lon1 - MA.lon0) * s, height: (MA.lat0 - MA.lat1) * s}} />
        {path}
        {kmEl}
        {pins.map((pn, i) => {
          const sx = X(pn.lon), sy = Y(pn.lat);
          const lf = pn.t === undefined ? f - 6 - 4 * i : f - at(pn.t) + 3;
          if (lf < 0) return null;
          const k2 = Math.min(1, sp(lf, 12, 200));
          return (
            <div key={i} style={{position: 'absolute', left: sx, top: sy, transformStyle: 'preserve-3d'}}>
              <div style={{position: 'absolute', left: -22, top: -22, width: 44, height: 44, borderRadius: 22, border: `4px solid ${pn.color ?? ORANGE}`, opacity: 0.6, transform: `scale(${1 + (lf % 30) / 20})`}} />
              <div style={{position: 'absolute', left: 0, top: 0, transform: `rotateX(${-tl}deg)`, transformOrigin: '0 0'}}>
                <div style={{position: 'absolute', left: -3, top: -90 * k2, width: 6, height: 90 * k2, background: `linear-gradient(${pn.color ?? ORANGE}, rgba(255,255,255,.2))`}} />
                <div style={{position: 'absolute', left: -16, top: -106 * k2, width: 32, height: 32, borderRadius: 16, background: pn.color ?? ORANGE, border: '4px solid #fff', boxShadow: '0 0 20px rgba(255,180,71,.9)'}} />
                <div style={{position: 'absolute', ...(sx > 640 ? {right: 26} : {left: 26}), top: -128 * k2, whiteSpace: 'nowrap', background: CREAM, color: INK, border: `3px solid ${pn.color ?? ORANGE}`, borderRadius: 10, padding: '4px 14px', fontFamily: 'Inter', fontWeight: 900, fontSize: 34, opacity: Math.min(1, lf / 5), boxShadow: '0 6px 0 rgba(0,0,0,.3)'}}>{pn.label}</div>
              </div>
            </div>
          );
        })}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
