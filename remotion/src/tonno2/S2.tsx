import React from 'react';
import {AbsoluteFill, Img, interpolate, Easing, staticFile, random} from 'remotion';
import {C, H, W} from '../theme';
import {Tuna, TC, TNAME, TLATIN, Species} from '../tonno/Tuna';
import {BlurPhoto, Check, Chip, NavyBg, P, Person, Pill, SceneWrap, WP, WideBase, clamp, fmt, lerpCam, sp, toS, useAt} from '../tonno/Kit';
import WT from './wt.json';
import {Sparkles} from '../rv/Fx';

// tempo (s) della n-esima occorrenza di una parola nella voce finale
export const w = (word: string, n = 1): number => {
  let c = 0;
  for (const x of WT as {w: string; s: number}[]) if (x.w === word && ++c === n) return x.s;
  throw new Error('parola non trovata: ' + word + ' #' + n);
};
type SP = {dur: number; t0: number};
const SPC: Species[] = ['rosso', 'gialla', 'obeso'];
const fg = (s: Species) => (s === 'gialla' ? C.navy : '#fff');


// Sfondo cinematografico: foto reale con movimento lento, colore per scena, grana pellicola, vignetta
export const Cine: React.FC<{src: string; tint: string; pos?: string; dark?: number}> = ({src, tint, pos = '50% 50%', dark = 0.55}) => {
  const {f} = useAt(0);
  return (
    <AbsoluteFill style={{overflow: 'hidden', background: '#05080f'}}>
      <Img src={staticFile(`img/${src}.jpg`)} style={{width: W, height: H, objectFit: 'cover', objectPosition: pos, transform: `scale(${1.12 + f * 0.0007}) translateX(${Math.sin(f / 90) * 14}px)`, filter: `brightness(${dark}) saturate(1.15) contrast(1.08)`}} />
      <AbsoluteFill style={{background: `linear-gradient(160deg, ${tint}cc 0%, ${tint}33 45%, rgba(5,8,15,.85) 100%)`, mixBlendMode: 'multiply'}} />
      <AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(5,8,15,.85) 0%, rgba(5,8,15,0) 22%, rgba(5,8,15,0) 62%, rgba(5,8,15,.9) 100%)'}} />
      <Img src={staticFile('img/grain.png')} style={{position: 'absolute', width: W * 1.2, height: H * 1.2, left: -((f * 37) % 200), top: -((f * 53) % 300), opacity: 0.55, mixBlendMode: 'overlay'}} />
      <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 55%, rgba(0,0,0,.55) 100%)'}} />
    </AbsoluteFill>
  );
};


// ---------- Sigillo di certificazione (generico, non logo ufficiale) ----------
export const Seal: React.FC<{lf: number; top: string; mid: string; color?: string; x: number; y: number; size?: number}> = ({lf, top, mid, color = '#d4a63a', x, y, size = 260}) => {
  if (lf < 0) return null;
  const p = sp(lf, 8, 200);
  const ring = (top + ' · ').repeat(3);
  return (
    <div style={{position: 'absolute', left: x, top: y, width: size, height: size, transform: `scale(${2.2 - 1.2 * Math.min(1, p)}) rotate(${-12 + (1 - p) * 40}deg)`, opacity: Math.min(1, lf / 4), filter: 'drop-shadow(0 18px 30px rgba(0,0,0,.6))'}}>
      <svg width={size} height={size} viewBox="-100 -100 200 200">
        <defs><path id={'sr' + top} d="M -72 0 A 72 72 0 1 1 72 0 A 72 72 0 1 1 -72 0" /><radialGradient id={'sg' + top}><stop offset="0%" stopColor="#fff3c4" /><stop offset="70%" stopColor={color} /><stop offset="100%" stopColor="#8a6418" /></radialGradient></defs>
        {new Array(24).fill(0).map((_, i) => <path key={i} d="M0 -98 L8 -84 L-8 -84 Z" fill={color} transform={`rotate(${i * 15})`} />)}
        <circle r="86" fill={`url(#sg${top})`} stroke="#fff6d8" strokeWidth="3" />
        <circle r="58" fill="none" stroke="#5a3f0c" strokeWidth="2" strokeDasharray="3 4" />
        <text fontFamily="Inter" fontWeight={900} fontSize="13" fill="#4a3208" letterSpacing="2" transform={`rotate(${lf * 1.5})`}><textPath href={'#sr' + top}>{ring}</textPath></text>
        <text y="8" textAnchor="middle" fontFamily="Inter" fontWeight={900} fontSize={mid.length > 6 ? 22 : 30} fill="#3a2606">{mid}</text>
        <path d="M-22 22 l14 14 l30 -32" stroke="#3a2606" strokeWidth="7" fill="none" strokeLinecap="round" strokeLinejoin="round" transform="translate(0 4) scale(.55)" />
      </svg>
    </div>
  );
};

// ---------- Polaroid con nastro adesivo ----------
export const Polaroid: React.FC<{lf: number; src: string; x: number; y: number; w?: number; rot?: number; caption?: string; pos?: string}> = ({lf, src, x, y, w: ww = 420, rot = -6, caption, pos = '50% 50%'}) => {
  if (lf < 0) return null;
  const p = sp(lf, 11, 150);
  return (
    <div style={{position: 'absolute', left: x, top: y, width: ww, padding: '16px 16px 0', background: '#fbfaf6', boxShadow: '0 30px 60px rgba(0,0,0,.55)', transform: `translateY(${(1 - p) * -500}px) rotate(${rot + (1 - p) * 25}deg)`, opacity: Math.min(1, lf / 3)}}>
      <div style={{position: 'absolute', left: '50%', top: -18, width: 130, height: 38, marginLeft: -65, background: 'rgba(255,230,160,.75)', transform: 'rotate(-3deg)'}} />
      <div style={{width: '100%', height: ww * 0.72, overflow: 'hidden'}}><Img src={staticFile(`img/${src}.jpg`)} style={{width: '100%', height: '100%', objectFit: 'cover', objectPosition: pos}} /></div>
      <div style={{height: 70, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'Inter', fontWeight: 900, fontSize: 30, color: '#1b2a44', letterSpacing: 1}}>{caption}</div>
    </div>
  );
};

// ---------- Luci da pellicola (light leak) ----------
export const LightLeak: React.FC = () => {
  const {f} = useAt(0);
  return (
    <AbsoluteFill style={{pointerEvents: 'none', mixBlendMode: 'screen', opacity: 0.55}}>
      <div style={{position: 'absolute', left: -300 + Math.sin(f / 70) * 260, top: 200 + Math.cos(f / 90) * 300, width: 900, height: 900, borderRadius: '50%', background: 'radial-gradient(circle, rgba(255,150,60,.35), rgba(255,150,60,0) 65%)'}} />
      <div style={{position: 'absolute', right: -350 + Math.cos(f / 80) * 240, top: 900 + Math.sin(f / 60) * 280, width: 1000, height: 1000, borderRadius: '50%', background: 'radial-gradient(circle, rgba(60,200,255,.25), rgba(60,200,255,0) 65%)'}} />
    </AbsoluteFill>
  );
};


// Titolo di scena (stile esclusivo di questo video): testo grande su vetro scuro + linea d'oro che si disegna
export const TopCard: React.FC<{txt: string; f: number}> = ({txt, f}) => {
  if (f < 0) return null;
  const p = sp(f, 14, 170);
  const line = interpolate(f, [4, 18], [0, 1], {...clamp, easing: Easing.out(Easing.cubic)});
  return (
    <div style={{position: 'absolute', top: 300, left: 60, right: 60, opacity: Math.min(1, f / 5), transform: `translateY(${(1 - p) * -30}px)`, zIndex: 5}}>
      <div style={{display: 'inline-block', padding: '14px 26px 16px', background: 'linear-gradient(90deg, rgba(5,10,22,.82), rgba(5,10,22,.45))', borderRadius: 6, boxShadow: '0 18px 40px rgba(0,0,0,.45)'}}>
        <div style={{fontFamily: 'Cinzel', fontWeight: 700, fontSize: 46, color: '#f7f1e3', letterSpacing: 3, lineHeight: 1.05}}>{txt}</div>
        <div style={{height: 5, marginTop: 10, width: `${line * 100}%`, background: 'linear-gradient(90deg, #f6d27a, #c99a2e, rgba(201,154,46,0))', borderRadius: 3}} />
      </div>
    </div>
  );
};

// ---------- Villa con piscina (SVG) ----------
const Villa: React.FC<{size: number; f: number}> = ({size, f}) => (
  <svg width={size} height={size * 0.62} viewBox="0 0 300 186">
    <rect x="20" y="60" width="170" height="80" rx="4" fill="#f4efe4" />
    <rect x="120" y="30" width="110" height="110" rx="4" fill="#fffaf0" />
    <path d="M10 62 L105 22 L200 62 Z" fill="#c9824a" />
    <path d="M112 32 L175 4 L238 32 Z" fill="#b8703a" />
    {[0, 1, 2].map((i) => <rect key={i} x={35 + i * 45} y={80} width={28} height={34} rx="3" fill="#7fc8ff" opacity={0.8 + 0.2 * Math.sin(f / 8 + i)} />)}
    {[0, 1].map((i) => <rect key={'b' + i} x={140 + i * 45} y={50} width={28} height={34} rx="3" fill="#7fc8ff" />)}
    <rect x="150" y="100" width="30" height="40" rx="3" fill="#8a5a33" />
    <path d="M0 148 Q150 136 300 148 L300 186 L0 186 Z" fill="#2fb3e6" />
    {[0, 1, 2, 3].map((i) => <path key={'w' + i} d={`M${20 + i * 70 + ((f * 1.5) % 30)} 162 q10 -6 20 0`} stroke="#bdf0ff" strokeWidth="3" fill="none" />)}
    <path d="M250 60 q-4 -40 4 -56 M254 8 q-20 4 -30 18 M254 8 q20 0 30 16 M254 8 q-6 -14 -22 -14" stroke="#2e8b57" strokeWidth="5" fill="none" />
  </svg>
);

// ---------- 1. HOOK + mistero della villa ----------
export const Hook2: React.FC<SP> = ({dur, t0}) => {
  const {f, at} = useAt(t0);
  const no = sp(f - at(w('assolutamente')), 7, 240);
  const fam = f - at(w('famiglia'));
  const villa = f - at(w('villa'));
  const q = villa >= 0;
  return (
    <SceneWrap dur={dur}>
      <Cine src="tn_rosso_salto" tint="#1d3f7a" pos="55% 40%" />
      {SPC.map((s, i) => {
        const dim = q ? interpolate(villa, [0, 8], [1, 0], clamp) : 1;
        const ph = [['tn_rosso_salto', '55% 40%'], ['tn_gialla', '78% 45%'], ['tn_obeso', '50% 50%']][i];
        return (
          <div key={s} style={{opacity: dim}}>
            <Polaroid lf={f - 6 - i * 6} src={ph[0]} pos={ph[1]} x={[40, 365, 690][i]} y={[730, 690, 750][i]} w={340} rot={[-7, 3, 8][i]} caption={fam >= i * 4 ? TNAME[s] : '?'} />
          </div>
        );
      })}
      {!q && (
        <div style={{position: 'absolute', top: 330, width: '100%', textAlign: 'center', transform: `scale(${0.6 + 0.4 * sp(f - 2, 10, 170)}) rotate(-2deg)`}}>
          <div style={{display: 'inline-block', background: C.cream, color: C.navy, fontFamily: 'Inter', fontWeight: 900, fontSize: 92, lineHeight: 1.04, padding: '18px 36px', borderRadius: 20, boxShadow: '0 24px 70px rgba(0,0,0,.55)', borderBottom: `14px solid ${C.orange}`}}>IL TONNO È<br />TUTTO UGUALE?</div>
          {f >= at(w('assolutamente')) && <div style={{marginTop: 26, transform: `scale(${2 - no}) rotate(-5deg)`, opacity: Math.min(1, no * 2)}}><Pill txt="ASSOLUTAMENTE NO!" bg={C.orange} size={66} /></div>}
        </div>
      )}
      {q && (
        <>
          <div style={{position: 'absolute', left: 140, top: 330, transform: `scale(${sp(villa, 10, 170)})`}}><Villa size={800} f={f} /></div>
          <div style={{position: 'absolute', top: 860, width: '100%', textAlign: 'center', transform: `scale(${sp(villa - 6, 9, 220)}) rotate(-3deg)`}}>
            <Pill txt="UNO DI LORO COSTA PIÙ DI UNA VILLA" bg="#ffd84a" size={46} />
          </div>
          {[0, 1, 2].map((i) => (
            <div key={i} style={{position: 'absolute', left: 150 + i * 290, top: 1010, width: 200, height: 200, borderRadius: 30, background: 'rgba(255,255,255,.1)', border: '4px dashed rgba(255,255,255,.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'Inter', fontWeight: 900, fontSize: 130, color: '#fff', transform: `scale(${sp(villa - 12 - i * 3)}) rotate(${Math.sin(f / 6 + i) * 4}deg)`}}>?</div>
          ))}
          <Chip f={f - at(w('fine'))} txt="RESTA FINO ALLA FINE" y={1240} bg={C.orange} size={44} />
        </>
      )}
    </SceneWrap>
  );
};

// ---------- 2. Il re: 3 metri, 600 kg, 40 anni ----------
export const Re2: React.FC<SP> = ({dur, t0}) => {
  const {f, at} = useAt(t0);
  const L = at(w('lungo')), K = at(w('pesa')), A = at(w('vivere'));
  const ph = f >= A ? 2 : f >= K ? 1 : f >= L ? 0 : -1;
  const len = interpolate(f - L, [4, 24], [0, 3], {...clamp, easing: Easing.out(Easing.cubic)});
  const kg = interpolate(f - K, [2, 22], [0, 600], {...clamp, easing: Easing.out(Easing.cubic)});
  const yrs = interpolate(f - A, [2, 26], [0, 40], {...clamp, easing: Easing.out(Easing.cubic)});
  const panel = (i: number, node: React.ReactNode) => {
    if (ph !== i) return null;
    const p = sp(f - [L, K, A][i], 13, 180);
    return <div style={{position: 'absolute', left: 70, top: 840, width: 940, height: 430, borderRadius: 32, background: 'rgba(8,20,42,.82)', border: '3px solid rgba(255,255,255,.2)', boxShadow: '0 30px 80px rgba(0,0,0,.5)', transform: `translateY(${(1 - p) * 80}px)`, opacity: p, overflow: 'hidden'}}>{node}</div>;
  };
  const head = (t: string, v: string) => (
    <>
      <div style={{position: 'absolute', left: 46, top: 32, fontFamily: 'Inter', fontWeight: 900, fontSize: 38, color: '#dfe6f3'}}>{t}</div>
      <div style={{position: 'absolute', right: 46, top: 18, fontFamily: 'Inter', fontWeight: 900, fontSize: 92, color: C.orange}}>{v}</div>
    </>
  );
  return (
    <SceneWrap dur={dur}>
      <Cine src="tn_tsukiji" tint="#6a1a22" dark={0.45} />
      <div style={{position: 'absolute', top: 300, width: '100%', textAlign: 'center', transform: `scale(${sp(f - 3, 9, 200)})`}}>
        <svg width={120} height={84} viewBox="0 0 120 84" style={{display: 'block', margin: '0 auto'}}><path d="M8 76 L4 18 L34 44 L60 6 L86 44 L116 18 L112 76 Z" fill="#ffcc33" stroke="#fff3c4" strokeWidth="4" /><circle cx="60" cy="52" r="8" fill={TC.rosso} /></svg>
        <div style={{fontFamily: 'Inter', fontWeight: 900, fontSize: 80, color: '#fff', lineHeight: 1, textShadow: `0 0 40px ${TC.rosso}`}}>IL RE DEL MARE</div>
      </div>
      <Polaroid lf={f - 4} src="tn_tsukiji" x={250} y={480} w={560} rot={-3} caption="TONNI ROSSI GIGANTI" />
      <div style={{position: 'absolute', top: 770, width: '100%', textAlign: 'center'}}>
        {[['3 M', K], ['600 KG', A]].map(([t, s]) => (f >= (s as number) ? <span key={t as string} style={{display: 'inline-flex', alignItems: 'center', gap: 10, margin: '0 12px', transform: `scale(${sp(f - (s as number))})`}}><Check lf={f - (s as number)} color={TC.rosso} size={42} /><span style={{fontFamily: 'Inter', fontWeight: 900, fontSize: 40, color: '#fff'}}>{t as string}</span></span> : null))}
      </div>
      {panel(0, (
        <>
          {head('PIÙ LUNGO DI UN UOMO', `${len.toFixed(1).replace('.', ',')} M`)}
          <div style={{position: 'absolute', left: 60, bottom: 70}}><Person h={220} /></div>
          <div style={{position: 'absolute', left: 175, bottom: 90, transform: `scale(${sp(f - L - 2)})`, transformOrigin: '0% 50%'}}><Tuna sp="rosso" w={560} f={f} /></div>
          <div style={{position: 'absolute', left: 175, bottom: 56, width: 690 * (len / 3), height: 12, background: C.orange, borderRadius: 6}} />
        </>
      ))}
      {panel(1, (
        <>
          {head('PESA COME 8 PERSONE', `${fmt(kg)} KG`)}
          <div style={{position: 'absolute', left: 60, bottom: 50, display: 'flex', gap: 18, alignItems: 'flex-end'}}>
            {new Array(8).fill(0).map((_, i) => <div key={i} style={{transform: `scale(${sp(f - K - 6 - i * 2, 9, 230)})`, transformOrigin: '50% 100%'}}><Person h={170} color={i % 2 ? '#dfe6f3' : '#ffd8a0'} /></div>)}
          </div>
        </>
      ))}
      {panel(2, (
        <>
          {head('VIVE FINO A', `${Math.round(yrs)} ANNI`)}
          <svg width={420} height={260} viewBox="0 0 210 130" style={{position: 'absolute', left: 60, bottom: 40}}>
            <rect x="20" y="70" width="170" height="55" rx="10" fill="#f4c3d1" /><rect x="35" y="45" width="140" height="30" rx="8" fill="#fbe3ea" />
            {[0, 1, 2, 3].map((i) => <g key={i}><rect x={58 + i * 30} y={20} width={8} height={26} fill="#fff" /><path d={`M${62 + i * 30} ${8 + Math.sin(f / 3 + i) * 2} q5 7 0 12 q-5 -5 0 -12`} fill="#ffb447" /></g>)}
            <text x="105" y="110" textAnchor="middle" fontFamily="Inter" fontWeight={900} fontSize="30" fill={TC.rosso}>40</text>
          </svg>
          <div style={{position: 'absolute', right: 50, bottom: 60, fontFamily: 'Inter', fontWeight: 900, fontSize: 34, color: '#9fb2cf', textAlign: 'right'}}>PIÙ DI UN<br />CAVALLO O UN CANE</div>
        </>
      ))}
    </SceneWrap>
  );
};

// ---------- 3. Sangue caldo: telecamera termica ----------
export const Termico: React.FC<SP> = ({dur, t0}) => {
  const {f, at} = useAt(t0);
  const heat = interpolate(f - at(w('caldo', 1)), [0, 20], [0, 1], clamp);
  const sweep = (f * 9) % 1300 - 200;
  return (
    <SceneWrap dur={dur}>
      <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 50%, #12306e, #050b2a 75%)'}} />
      <AbsoluteFill style={{background: 'repeating-linear-gradient(0deg, rgba(255,255,255,.035) 0 2px, transparent 2px 6px)'}} />
      <div style={{position: 'absolute', left: 0, top: sweep, width: W, height: 120, background: 'linear-gradient(180deg, rgba(120,200,255,0), rgba(120,200,255,.12), rgba(120,200,255,0))'}} />
      {/* cornice HUD */}
      {[[60, 440], [960, 440], [60, 1260], [960, 1260]].map(([x, y], i) => <div key={i} style={{position: 'absolute', left: x, top: y, width: 60, height: 60, borderLeft: i % 2 ? undefined : '6px solid #7fd0ff', borderRight: i % 2 ? '6px solid #7fd0ff' : undefined, borderTop: i < 2 ? '6px solid #7fd0ff' : undefined, borderBottom: i >= 2 ? '6px solid #7fd0ff' : undefined}} />)}
      <div style={{position: 'absolute', left: 90, top: 470, fontFamily: 'Inter', fontWeight: 900, fontSize: 30, color: '#7fd0ff', letterSpacing: 3}}>● REC · CAMERA TERMICA</div>
      <div style={{position: 'absolute', left: 140, top: 640}}>
        <div style={{filter: `hue-rotate(${-200 * heat}deg) saturate(${1 + 2 * heat}) brightness(${1 + 0.4 * heat})`}}>
          <Tuna sp="rosso" w={800} f={f} glow={heat > 0.2 ? `rgba(255,${120 - 60 * heat},40,${0.7 * heat})` : undefined} />
        </div>
      </div>
      {heat > 0 && (
        <>
          <div style={{position: 'absolute', left: 560, top: 720, transform: `scale(${sp(f - at(w('caldo', 1)) - 6)})`}}><Pill txt="CORPO CALDO" bg="#ff7a3d" fg="#fff" size={40} /></div>
          <div style={{position: 'absolute', left: 110, top: 1060, transform: `scale(${sp(f - at(w("'acqua")))})`}}><Pill txt="ACQUA FREDDA" bg="#5ab4ff" fg="#fff" size={40} /></div>
        </>
      )}
      <div style={{position: 'absolute', right: 80, top: 560, width: 34, height: 380, borderRadius: 17, background: 'linear-gradient(0deg, #2a5bff, #39d3ff, #ffe24a, #ff7a3d, #ff2d2d)', border: '3px solid #fff'}} />
      <TopCard txt="SUPERPOTERE: SANGUE CALDO" f={f - at(w('superpotere')) + 4} />
      <Chip f={f - at(w("'oceano"))} txt="ATTRAVERSA L'OCEANO" y={1180} bg={C.cream} size={46} />
    </SceneWrap>
  );
};

// ---------- 4. Mappa: primavera, uova, Sicilia e Sardegna, tonnare ----------
const bez = (a: P, c: P, b: P, t: number): P => [(1 - t) * (1 - t) * a[0] + 2 * (1 - t) * t * c[0] + t * t * b[0], (1 - t) * (1 - t) * a[1] + 2 * (1 - t) * t * c[1] + t * t * b[1]];
export const Mappa2: React.FC<SP> = ({dur, t0}) => {
  const {f, at} = useAt(t0);
  const z = interpolate(f, [at(w('entra')) - 4, at(w('uova'))], [0, 1], {...clamp, easing: Easing.inOut(Easing.cubic)});
  const z2 = interpolate(f, [at(w('italia')) - 6, at(w('italia')) + 14], [0, 1], {...clamp, easing: Easing.inOut(Easing.cubic)});
  const cam = lerpCam(lerpCam({cx: -2800, cy: -4650, w: 12500}, {cx: 650, cy: -4620, w: 4400}, z), {cx: 900, cy: -4750, w: 2700}, z2);
  const g = WP.gibilterra, m: P = [WP.sicilia[0] - 250, WP.sicilia[1] + 120];
  const t1 = interpolate(f, [4, at(w('entra'))], [0, 1], clamp), t2 = interpolate(f, [at(w('entra')), at(w('uova'))], [0, 1], clamp);
  const trail: P[] = [];
  for (let i = 0; i <= 50 * t1; i++) trail.push(toS(bez(WP.usa, [(WP.usa[0] + g[0]) / 2, WP.usa[1] - 2400], g, i / 50), cam));
  for (let i = 0; i <= 50 * t2; i++) trail.push(toS(bez(g, [(g[0] + m[0]) / 2, g[1] - 200], m, i / 50), cam));
  const cur = trail[trail.length - 1] ?? toS(WP.usa, cam);
  const eggs = f - at(w('uova'));
  const pins: [P, string, number][] = [[WP.sicilia, 'SICILIA', w('sicilia')], [[WP.sardegna[0] + 60, WP.sardegna[1]], 'SARDEGNA', w('sardegna')]];
  const tn = f - at(w('tonnare'));
  return (
    <SceneWrap dur={dur}>
      <WideBase cam={cam} />
      <svg width={W} height={H} style={{position: 'absolute'}}><polyline points={trail.map((p) => p.join(',')).join(' ')} fill="none" stroke={C.orange} strokeWidth={8} strokeDasharray="22 16" strokeLinecap="round" /></svg>
      {z2 < 0.5 && <div style={{position: 'absolute', left: cur[0] - 110, top: cur[1] - 50}}><div style={{transform: 'scaleX(-1)'}}><Tuna sp="rosso" w={220} f={f} glow="rgba(255,120,80,.7)" /></div></div>}
      {eggs >= 0 && z2 < 0.6 && new Array(24).fill(0).map((_, i) => {
        const s = toS([WP.sicilia[0] - 200 + (random('ex' + i) - 0.5) * 700, WP.sicilia[1] + (random('ey' + i) - 0.5) * 320] as P, cam);
        return <div key={i} style={{position: 'absolute', left: s[0] - 9, top: s[1] - 9, width: 18, height: 18, borderRadius: '50%', background: 'radial-gradient(circle at 35% 35%, #fff 0 25%, #ffd27a 45%, #ff9a3a 100%)', transform: `scale(${sp(eggs - i * 0.6, 8, 220)})`}} />;
      })}
      {pins.map(([p, lab, t], i) => {
        const s = toS(p, cam), lf = f - at(t);
        if (lf < 0) return null;
        return (
          <React.Fragment key={lab}>
            {[0, 20, 40].map((d) => { const r = ((lf + d) % 60) / 60; return <div key={d} style={{position: 'absolute', left: s[0] - 90 * r, top: s[1] - 90 * r, width: 180 * r, height: 180 * r, borderRadius: '50%', border: `4px solid ${C.orange}`, opacity: 1 - r}} />; })}
            <div style={{position: 'absolute', left: s[0] - 16, top: s[1] - 16, width: 32, height: 32, borderRadius: '50%', background: C.orange, border: '5px solid #fff', transform: `scale(${sp(lf)})`}} />
            <div style={{position: 'absolute', top: s[1] - 30, ...(i ? {right: W - s[0] + 36} : {left: s[0] + 36}), transform: `scale(${sp(lf)})`}}><Pill txt={lab} bg="rgba(244,241,234,.96)" size={36} /></div>
          </React.Fragment>
        );
      })}
      {tn >= 0 && (
        <div style={{position: 'absolute', left: 560, top: 440, width: 440, transform: `scale(${sp(tn, 11, 180)})`, transformOrigin: '100% 0%'}}>
          <div style={{borderRadius: 22, overflow: 'hidden', border: '6px solid #fff', background: 'linear-gradient(180deg,#1d4f86,#0b2547)'}}>
            <svg width={428} height={260} viewBox="0 0 420 260">
              <rect width="420" height="40" fill="#c9b48a" /><text x="16" y="28" fontFamily="Inter" fontWeight={900} fontSize="20" fill={C.navy}>COSTA</text>
              <path d="M210 40 L210 110" stroke="#e8eef6" strokeWidth="5" strokeDasharray="10 7" />
              {[0, 1, 2, 3].map((i) => <rect key={i} x={60 + i * 80} y={110} width={74} height={100} rx={6} fill={i === 3 ? 'rgba(255,90,70,.25)' : 'rgba(255,255,255,.08)'} stroke="#e8eef6" strokeWidth="4" strokeDasharray="9 6" />)}
              {[0, 1, 2].map((i) => <g key={i} transform={`translate(${40 + ((tn * 2.2 + i * 60) % 300)} ${135 + i * 24}) scale(0.16)`}><foreignObject width="320" height="160"><Tuna sp="rosso" w={300} f={tn + i * 4} /></foreignObject></g>)}
              <text x="210" y="245" fontFamily="Inter" fontWeight={900} fontSize="18" fill="#9fc4ff" textAnchor="middle">RETI FISSE A CAMERE</text>
            </svg>
          </div>
          <div style={{marginTop: -26, textAlign: 'center'}}><Pill txt="ANTICHE TONNARE" bg={C.orange} size={34} /></div>
        </div>
      )}
      <Polaroid lf={f - at(w('peschiamo'))} src="tn_barche" x={70} y={950} w={320} rot={-7} caption="PESCA ITALIANA" />
      <TopCard txt={f >= at(w('peschiamo')) ? 'LO PESCHIAMO ANCHE IN ITALIA' : 'OGNI PRIMAVERA'} f={f - 2} />
    </SceneWrap>
  );
};

// ---------- 5. Storia: crollo, 2006, ritorno ----------
const stock = (y: number) => (y <= 2007 ? 0.78 - ((y - 1990) / 17) * 0.58 : 0.2 + Math.pow((y - 2007) / 18, 1.3) * 0.72);
export const Storia2: React.FC<SP> = ({dur, t0}) => {
  const {f, at} = useAt(t0);
  const x0 = 130, x1 = 960, y0 = 1180, y1 = 660;
  const X = (y: number) => x0 + ((y - 1990) / 35) * (x1 - x0), Y = (v: number) => y0 - v * (y0 - y1);
  const up = f >= at(w('grazie'));
  const to = up ? interpolate(f, [at(w('grazie')), at(w('popolare'))], [2006.5, 2025], clamp) : interpolate(f, [at(w('anni', 2)) - 6, at(w('troppo'))], [1990, 2006.5], clamp);
  const pts: string[] = [];
  for (let y = 1990; y <= to; y += 0.25) pts.push(`${X(y)},${Y(stock(y))}`);
  const alarm = !up && f >= at(w('sparire')) ? 0.5 + 0.5 * Math.sin(f / 2.5) : 0;
  return (
    <SceneWrap dur={dur}>
      <Cine src="tn_portolano" tint={up ? '#0f5a3a' : '#5a1a1a'} dark={0.38} />
      <AbsoluteFill style={{background: `rgba(255,40,40,${alarm * 0.1})`}} />
      <TopCard txt={up ? 'È TORNATO!' : 'UNA VITA DIFFICILE'} f={f - 2} />
      <div style={{position: 'absolute', left: x0, top: 560, fontFamily: 'Inter', fontWeight: 900, fontSize: 32, color: '#9fb2cf'}}>TONNI ROSSI IN MARE (ANDAMENTO)</div>
      <svg width={W} height={H} style={{position: 'absolute'}}>
        <line x1={x0} x2={x1} y1={y0} y2={y0} stroke="rgba(255,255,255,.5)" strokeWidth={3} />
        {[1990, 2000, 2010, 2020].map((y) => <text key={y} x={X(y)} y={y0 + 46} fill="#c9d4e6" fontFamily="Inter" fontWeight={900} fontSize={30} textAnchor="middle">{y}</text>)}
        <polyline points={pts.join(' ')} fill="none" stroke={up ? '#3fd68a' : '#ff5a4a'} strokeWidth={13} strokeLinecap="round" strokeLinejoin="round" />
        {f >= at(w('2006')) && <><line x1={X(2006)} x2={X(2006)} y1={y1} y2={y0} stroke={C.orange} strokeWidth={5} strokeDasharray="14 10" /><circle cx={X(2006)} cy={Y(stock(2006))} r={16} fill={C.orange} stroke="#fff" strokeWidth={5} /></>}
      </svg>
      {!up && <Chip f={f - at(w('anni', 2))} txt="20 ANNI FA" y={640} bg={C.cream} size={42} />}
      {!up && f >= at(w('sparire')) && <div style={{position: 'absolute', left: 120, top: 740, transform: `scale(${sp(f - at(w('sparire')), 9, 220)}) rotate(-4deg)`}}><Pill txt="RISCHIAVA DI SPARIRE" bg="#ff5a4a" fg="#fff" size={48} /></div>}
      {f >= at(w('2006')) && <div style={{position: 'absolute', left: X(2006), top: 1250, transform: `translateX(-50%) scale(${sp(f - at(w('2006')))})`}}><Pill txt="2006 · REGOLE SEVERE" bg={C.orange} size={40} /></div>}
      <Seal lf={f - at(w('severe'))} top="REGOLE UE · ICCAT" mid="2006" x={720} y={420} size={250} />
      {up && f >= at(w('popolare')) && (
        <div style={{position: 'absolute', right: 70, top: 640, transform: `scale(${2.2 - 1.2 * Math.min(1, sp(f - at(w('popolare')), 7, 260))}) rotate(-8deg)`}}>
          <div style={{border: '9px solid #3fd68a', borderRadius: 24, padding: '10px 26px', color: '#1d8f55', fontFamily: 'Inter', fontWeight: 900, fontSize: 60, background: 'rgba(255,255,255,.94)'}}>È TORNATO</div>
        </div>
      )}
    </SceneWrap>
  );
};

// ---------- 6. ICCAT + carta d'identità elettronica eBCD ----------
export const Ebcd: React.FC<SP> = ({dur, t0}) => {
  const {f, at} = useAt(t0);
  const card = f - at(w('documento'));
  const typing = (txt: string, s: number) => txt.slice(0, Math.max(0, Math.floor((f - s) / 1.5)));
  const steps = ['CATTURA', 'NAVE', 'PORTO', 'VENDITA'];
  const pr = interpolate(f, [at(w('cattura')), at(w('vendita')) + 6], [0, 1], clamp);
  return (
    <SceneWrap dur={dur}>
      <Cine src="tn_tsukiji" tint="#16306a" pos="30% 50%" dark={0.4} />
      <div style={{position: 'absolute', top: 420, width: '100%', textAlign: 'center', transform: `scale(${sp(f - 3)})`}}>
        <svg width={110} height={110} viewBox="-50 -50 100 100" style={{display: 'block', margin: '0 auto'}}>
          <circle r="44" fill="#123a8c" stroke="#fff" strokeWidth="4" />
          <path d="M-44 0 H44 M0 -44 V44 M-30 -32 Q0 -14 30 -32 M-30 32 Q0 14 30 32" stroke="#7fd0ff" strokeWidth="3" fill="none" />
          <path d="M-26 6 q12 -14 30 -4 l10 -6 -4 10 4 10 -10 -6 q-18 10 -30 -4" fill="#ffd84a" />
        </svg>
        <div style={{fontFamily: 'Inter', fontWeight: 900, fontSize: 64, color: '#fff', marginTop: 6}}>ICCAT</div>
        <div style={{fontFamily: 'Inter', fontWeight: 800, fontSize: 28, color: '#9fc4ff', letterSpacing: 2}}>ATLANTICO + MEDITERRANEO</div>
      </div>
      {card >= 0 && (
        <div style={{position: 'absolute', left: 90, top: 700, width: 900, padding: 30, borderRadius: 30, background: 'linear-gradient(135deg, #f8fbff, #dfe9f7)', boxShadow: '0 30px 80px rgba(0,0,0,.55)', transform: `perspective(1400px) rotateX(${(1 - sp(card, 12, 160)) * 70}deg)`}}>
          <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
            <div style={{fontFamily: 'Inter', fontWeight: 900, fontSize: 44, color: C.navy}}>eBCD <span style={{fontSize: 26, color: '#4b5d7a'}}>· CARTA D'IDENTITÀ DEL TONNO</span></div>
          </div>
          <div style={{display: 'flex', gap: 26, marginTop: 20, alignItems: 'center'}}>
            <div style={{width: 260, height: 150, borderRadius: 18, background: '#0d1f3d', display: 'flex', alignItems: 'center', justifyContent: 'center'}}><Tuna sp="rosso" w={230} f={f} /></div>
            <div style={{fontFamily: 'Inter', fontWeight: 800, fontSize: 30, color: '#1b2a44', lineHeight: 1.45}}>
              <div>SPECIE: <b>{typing('TONNO ROSSO', at(w('documento')) + 4)}</b></div>
              <div>ZONA: <b>{typing('MEDITERRANEO', at(w('documento')) + 14)}</b></div>
              <div>CODICE: <b>{typing('IT-2026-0451', at(w('documento')) + 24)}</b></div>
            </div>
          </div>
          <svg width={830} height={60} style={{marginTop: 16}}>{new Array(60).fill(0).map((_, i) => <rect key={i} x={i * 14} y={0} width={random('bc' + i) > 0.5 ? 8 : 4} height={60} fill="#1b2a44" />)}</svg>
        </div>
      )}
      {f >= at(w('cattura')) && (
        <div style={{position: 'absolute', left: 90, top: 1190, width: 900}}>
          <div style={{position: 'absolute', left: 40, right: 40, top: 30, height: 8, background: 'rgba(255,255,255,.2)', borderRadius: 4}} />
          <div style={{position: 'absolute', left: 40, top: 30, height: 8, width: `${pr * 820}px`, background: C.orange, borderRadius: 4}} />
          {steps.map((s, i) => (
            <div key={s} style={{position: 'absolute', left: 40 + i * 273 - 60, width: 120, textAlign: 'center'}}>
              <div style={{width: 68, height: 68, margin: '0 auto', borderRadius: '50%', background: pr * 3 >= i - 0.05 ? C.orange : '#1b2a44', border: '5px solid #fff'}} />
              <div style={{fontFamily: 'Inter', fontWeight: 900, fontSize: 24, color: '#fff', marginTop: 6}}>{s}</div>
            </div>
          ))}
        </div>
      )}
      <Seal lf={f - at(w("'identità"))} top="TRACCIABILE" mid="eBCD" color="#4fd1a0" x={760} y={560} size={230} />
      <TopCard txt="CHI CONTROLLA?" f={f - 2} />
    </SceneWrap>
  );
};

// ---------- 7. Pinna gialla: scheda + scatoletta ----------
const Row: React.FC<{lf: number; txt: string; color: string; y: number}> = ({lf, txt, color, y}) => {
  if (lf < 0) return null;
  const p = sp(lf, 13, 200);
  return <div style={{position: 'absolute', left: 80, top: y, display: 'flex', alignItems: 'center', gap: 22, transform: `translateX(${(1 - p) * -700}px)`, opacity: p}}><Check lf={lf} color={color} /><span style={{fontFamily: 'Inter', fontWeight: 900, fontSize: 50, color: '#fff'}}>{txt}</span></div>;
};
export const Card2: React.FC<SP & {s: Species; photo: string; pos: string; rows: [string, number][]; extra?: (f: number, at: (s: number) => number) => React.ReactNode}> = ({dur, t0, s, photo, pos, rows, extra}) => {
  const {f, at} = useAt(t0);
  const flip = interpolate(f, [0, 14], [90, 0], {...clamp, easing: Easing.out(Easing.back(1.2))});
  return (
    <SceneWrap dur={dur}>
      {s === 'gialla' ? <Cine src="tn_gialla_mare" tint="#5a4a10" dark={0.5} /> : <NavyBg tint="#16306a" />}
      <div style={{position: 'absolute', left: 80, top: 285, width: 920, height: 470, borderRadius: 26, overflow: 'hidden', border: `6px solid ${TC[s]}`, boxShadow: `0 0 60px ${TC[s]}55`, transform: `perspective(1400px) rotateY(${flip}deg)`}}>
        <Img src={staticFile(`img/${photo}.jpg`)} style={{width: '100%', height: '100%', objectFit: 'cover', objectPosition: pos, transform: `scale(${1.06 + f * 0.0008})`}} />
      </div>
      <div style={{position: 'absolute', left: 80, top: 772, opacity: sp(f - 8)}}>
        <div style={{fontFamily: 'Inter', fontWeight: 900, fontSize: 86, color: TC[s], lineHeight: 1}}>{TNAME[s]}</div>
        <div style={{fontFamily: 'Cinzel', fontWeight: 600, fontSize: 30, color: 'rgba(230,236,248,.8)', letterSpacing: 4, marginTop: 8}}>{TLATIN[s]}</div>
      </div>
      {rows.map(([t, tt], i) => <Row key={t} lf={f - at(tt)} txt={t} color={TC[s]} y={935 + i * 82} />)}
      {extra?.(f, at)}
    </SceneWrap>
  );
};
export const Can: React.FC<{lf: number}> = ({lf}) => (
  <div style={{position: 'absolute', right: 70, top: 900, transform: `scale(${sp(lf, 8, 220)}) rotate(${-8 + Math.sin(lf / 6) * 3}deg)`}}>
    <svg width={230} height={190} viewBox="0 0 230 190">
      <ellipse cx="115" cy="160" rx="105" ry="26" fill="#9aa5b4" /><rect x="10" y="40" width="210" height="120" fill="#c9d1dc" />
      <rect x="10" y="70" width="210" height="60" fill={TC.gialla} /><text x="115" y="112" textAnchor="middle" fontFamily="Inter" fontWeight={900} fontSize="30" fill={C.navy}>TONNO</text>
      <ellipse cx="115" cy="40" rx="105" ry="26" fill="#e7ecf2" stroke="#9aa5b4" strokeWidth="4" />
    </svg>
  </div>
);

// ---------- 8. Discesa in profondità: dal pinna gialla al tonno obeso ----------
export const Discesa: React.FC<SP> = ({dur, t0}) => {
  const {f, at} = useAt(t0);
  const d = interpolate(f, [at(w('scendiamo')), at(w('luce'))], [0, 1], {...clamp, easing: Easing.inOut(Easing.quad)});
  const rev = f - at(w('obeso', 1));
  const L = 1 - d;
  return (
    <SceneWrap dur={dur}>
      <AbsoluteFill style={{overflow: 'hidden'}}><Img src={staticFile('img/tn_sub.jpg')} style={{width: W, height: H, objectFit: 'cover', transform: `scale(${1.2 + d * 0.5})`, filter: `brightness(${1 - 0.8 * d}) saturate(${1.2 - 0.6 * d})`}} /></AbsoluteFill>
      <AbsoluteFill style={{background: `radial-gradient(ellipse at 50% 0%, rgba(220,245,255,${0.45 * L}), rgba(0,0,0,0) 60%)`}} />
      <div style={{position: 'absolute', left: ((f * 6) % 1400) - 300, top: 470 - d * 300, opacity: L}}><div style={{transform: 'scaleX(-1)'}}><Tuna sp="gialla" w={380} f={f} /></div></div>
      <div style={{position: 'absolute', left: 70, top: 470, width: 16, height: 760, borderRadius: 8, background: 'linear-gradient(180deg, #7fd0ff, #0b1a33)'}} />
      <div style={{position: 'absolute', left: 52, top: 470 + d * 740, width: 52, height: 52, borderRadius: '50%', background: C.orange, border: '6px solid #fff'}} />
      <div style={{position: 'absolute', left: 120, top: 460, fontFamily: 'Inter', fontWeight: 900, fontSize: 30, color: '#fff'}}>SUPERFICIE</div>
      <div style={{position: 'absolute', left: 120, top: 1200, fontFamily: 'Inter', fontWeight: 900, fontSize: 30, color: '#9fb2cf'}}>PROFONDITÀ</div>
      {rev >= 0 && (
        <>
          <AbsoluteFill style={{background: `radial-gradient(circle at 55% 52%, rgba(110,160,255,${0.35 * sp(rev)}), rgba(0,0,0,0) 40%)`}} />
          <div style={{position: 'absolute', left: 230, top: 820, transform: `scale(${sp(rev, 10, 160)})`}}><Tuna sp="obeso" w={700} f={f} glow="rgba(110,160,255,.6)" /></div>
          <div style={{position: 'absolute', top: 700, width: '100%', textAlign: 'center', transform: `scale(${sp(rev - 4, 8, 220)})`}}><Pill txt="IL MISTERIOSO: TONNO OBESO" bg={TC.obeso} fg="#fff" size={48} /></div>
        </>
      )}
      <Chip f={f - at(w('fredda'))} txt="ACQUA FREDDA · POCA LUCE" y={330} bg={C.cream} size={42} />
    </SceneWrap>
  );
};

// ---------- 9. Il tonno da 3 milioni: villa = tonno + asta di Tokyo ----------
export const Payoff: React.FC<SP> = ({dur, t0}) => {
  const {f, at} = useAt(t0);
  const reveal = f - at(w('re', 3));
  const auct = f >= at(w('gennaio'));
  const money = interpolate(f, [at(w('milioni')) - 10, at(w('milioni')) + 6], [0, 3200000], {...clamp, easing: Easing.out(Easing.cubic)});
  const rec = f - at(w('record'));
  return (
    <SceneWrap dur={dur}>
      {!auct ? <Cine src="tn_asta" tint="#5a3a10" dark={0.35} /> : (
        <>
          <AbsoluteFill style={{overflow: 'hidden'}}><Img src={staticFile('img/tn_asta.jpg')} style={{width: W, height: H, objectFit: 'cover', objectPosition: '40% 50%', transform: `scale(${1.15 + f * 0.0008})`, filter: 'brightness(.55) saturate(1.1)'}} /></AbsoluteFill>
          <AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(6,15,32,.85), rgba(6,15,32,.3) 35%, rgba(6,15,32,.5) 70%, rgba(6,15,32,.92))'}} />
        </>
      )}
      {!auct && (
        <>
          <div style={{position: 'absolute', left: 60, top: 470, transform: `scale(${sp(f - 3)})`}}><Villa size={460} f={f} /></div>
          <div style={{position: 'absolute', left: 530, top: 560, fontFamily: 'Inter', fontWeight: 900, fontSize: 120, color: '#fff'}}>=</div>
          <div style={{position: 'absolute', left: 620, top: 470, width: 400, height: 280, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
            {reveal < 0 ? <div style={{fontFamily: 'Inter', fontWeight: 900, fontSize: 200, color: '#fff', transform: `rotate(${Math.sin(f / 5) * 6}deg)`}}>?</div> : <div style={{transform: `scale(${sp(reveal, 8, 200)})`}}><Tuna sp="rosso" w={400} f={f} glow="rgba(255,200,60,.7)" /></div>}
          </div>
          {reveal >= 0 && <Sparkles cx={820} cy={610} r={230} n={10} />}
          {reveal >= 0 && <div style={{position: 'absolute', top: 860, width: '100%', textAlign: 'center', transform: `scale(${sp(reveal - 4, 8, 220)})`}}><Pill txt="È IL TONNO ROSSO!" bg={TC.rosso} fg="#fff" size={64} /></div>}
          <TopCard txt="LA PROMESSA" f={f - 2} />
        </>
      )}
      {auct && (
        <>
          <TopCard txt="TOKYO · GENNAIO 2026" f={f - at(w('gennaio'))} />
          <Chip f={f - at(w('243'))} txt="243 KG" y={470} bg={C.cream} size={56} />
          {f >= at(w('milioni')) - 10 && <div style={{position: 'absolute', top: 640, width: '100%', textAlign: 'center'}}><div style={{display: 'inline-block', background: 'rgba(6,15,32,.85)', border: `4px solid ${C.orange}`, borderRadius: 24, padding: '14px 34px', fontFamily: 'Inter', fontWeight: 900, fontSize: 110, color: '#fff', fontVariantNumeric: 'tabular-nums'}}>$ {fmt(money)}</div></div>}
          {f >= at(w('lusso')) && f < at(w('record')) && <div style={{position: 'absolute', top: 860, width: '100%', textAlign: 'center', transform: `scale(${sp(f - at(w('lusso')), 9, 220)})`}}><Pill txt="= UNA VILLA DI LUSSO" bg="#ffd84a" size={52} /></div>}
          <Polaroid lf={f - at(w('tokyo'))} src="tn_tokyo" x={720} y={430} w={290} rot={7} caption="TOKYO" />
          {rec >= 0 && <Sparkles cx={W / 2} cy={900} r={330} n={12} />}
          {rec >= 0 && (
            <div style={{position: 'absolute', top: 860, width: '100%', textAlign: 'center', transform: `scale(${2.2 - 1.2 * Math.min(1, sp(rec, 7, 260))}) rotate(-6deg)`, opacity: Math.min(1, rec / 4)}}>
              <div style={{display: 'inline-block', border: `10px solid ${C.orange}`, borderRadius: 26, padding: '12px 36px', color: C.orange, fontFamily: 'Inter', fontWeight: 900, fontSize: 76, background: 'rgba(255,255,255,.95)'}}>RECORD STORICO</div>
            </div>
          )}
        </>
      )}
    </SceneWrap>
  );
};

// ---------- 10. Giappone: akami, chutoro, otoro ----------
export const Tagli: React.FC<SP> = ({dur, t0}) => {
  const {f, at} = useAt(t0);
  const map = f < at(w('giapponesi'));
  const parts: [string, string, string, number, string][] = [
    ['AKAMI', 'MAGRO E ROSSO', '#c0262d', w('kami'), 'M70 70 C140 30 260 26 330 60 L330 92 C240 86 150 88 70 96 Z'],
    ['CHUTORO', 'SEMIGRASSO', '#e86a6a', w('shutoro'), 'M70 96 C150 88 240 86 330 92 L330 110 C250 118 150 122 80 116 Z'],
    ['OTORO', 'PANCIA, IL PIÙ PREGIATO', '#f6b3b3', w('toro'), 'M80 116 C150 122 250 118 330 110 C300 138 220 150 160 148 C120 146 92 136 80 116 Z'],
  ];
  return (
    <SceneWrap dur={dur}>
      <Cine src={map ? 'tn_tokyo' : 'tn_zakoba'} tint="#5a1424" dark={map ? 0.45 : 0.35} />
      {map ? (
        <>
          <div style={{position: 'absolute', top: 560, width: '100%', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 60}}>
            <span style={{display: 'inline-flex', width: 180, height: 120, borderRadius: 10, overflow: 'hidden', boxShadow: '0 0 0 4px #fff'}}>{['#009246', '#fff', '#ce2b37'].map((c) => <span key={c} style={{flex: 1, background: c}} />)}</span>
            <svg width={260} height={80} viewBox="0 0 260 80"><path d={`M10 40 H${10 + 220 * interpolate(f, [6, 30], [0, 1], clamp)}`} stroke={C.orange} strokeWidth="10" strokeDasharray="20 12" /><path d="M222 18 L252 40 L222 62 Z" fill={C.orange} /></svg>
            <svg width={180} height={120} viewBox="0 0 180 120" style={{borderRadius: 10, boxShadow: '0 0 0 4px #fff'}}><rect width="180" height="120" fill="#fff" /><circle cx="90" cy="60" r="34" fill="#bc002d" /></svg>
          </div>
          <Chip f={f - at(w('tavole'))} txt="DAI NOSTRI MARI ALLE TAVOLE GIAPPONESI" y={760} bg={C.cream} size={36} />
        </>
      ) : (
        <>
          <TopCard txt="I 3 TAGLI GIAPPONESI" f={f - at(w('giapponesi'))} />
          <svg width={1000} height={420} viewBox="20 10 380 160" style={{position: 'absolute', left: 40, top: 480}}>
            <path d="M330 92 L380 40 C374 70 370 82 368 92 C370 104 374 116 380 146 Z" fill="#1d2c4a" />
            {parts.map(([n, , c, t, d]) => <path key={n} d={d} fill={c} opacity={f >= at(t) ? 1 : 0.15} stroke="#fff" strokeWidth={f >= at(t) && f < at(t) + 40 ? 3 : 1} />)}
            <path d="M70 70 C40 80 30 100 80 116" fill="#9aa5b4" /><circle cx="58" cy="86" r="5" fill="#0a1222" />
          </svg>
          {parts.map(([n, s, c, t], i) => {
            const lf = f - at(t);
            if (lf < 0) return null;
            return (
              <div key={n} style={{position: 'absolute', left: 90, top: 940 + i * 110, display: 'flex', alignItems: 'center', gap: 20, transform: `translateX(${(1 - sp(lf, 12, 200)) * -900}px)`}}>
                <div style={{width: 70, height: 70, borderRadius: 16, background: c, border: '4px solid #fff'}} />
                <div><div style={{fontFamily: 'Inter', fontWeight: 900, fontSize: 52, color: '#fff', lineHeight: 1}}>{n}</div><div style={{fontFamily: 'Inter', fontWeight: 800, fontSize: 28, color: '#f3c7cf'}}>{s}</div></div>
              </div>
            );
          })}
        </>
      )}
    </SceneWrap>
  );
};

// ---------- 11. In cucina ----------
export const Cucina2: React.FC<SP> = ({dur, t0}) => {
  const {f, at} = useAt(t0);
  const rows: [Species, string, string, number, string | null][] = [
    ['rosso', 'CRUDO', 'LA VENTRESCA SI SCIOGLIE IN BOCCA', w('crudo', 1), 'tn_sashimi'],
    ['gialla', 'SCOTTATO', 'IN PADELLA', w('padella'), null],
    ['obeso', 'SUSHI', 'E TARTARE', w('sushi'), 'tn_tartare'],
  ];
  return (
    <SceneWrap dur={dur}>
      <Cine src="tn_sashimi" tint="#3a2140" dark={0.38} />
      <TopCard txt="IN CUCINA" f={f - 2} />
      {rows.map(([s, t, sub, tt, ph], i) => {
        const lf = f - at(tt) + 4;
        if (lf < 0) return null;
        const p = sp(lf, 13, 190);
        return (
          <div key={s} style={{position: 'absolute', left: 60, top: 470 + i * 300, width: 960, height: 270, display: 'flex', alignItems: 'center', gap: 30, borderRadius: 30, background: 'rgba(244,241,234,.97)', boxShadow: '0 20px 60px rgba(0,0,0,.5)', overflow: 'hidden', transform: `translateX(${(1 - p) * (i % 2 ? 1100 : -1100)}px)`, borderLeft: `18px solid ${TC[s]}`}}>
            <div style={{width: 300, height: 270, flex: 'none', overflow: 'hidden', background: '#1b2a44', display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
              {ph ? <Img src={staticFile(`img/${ph}.jpg`)} style={{width: '100%', height: '100%', objectFit: 'cover'}} /> : (
                <svg width={250} height={180} viewBox="0 0 200 144"><path d="M14 30 C40 6 150 2 182 26 C200 48 196 112 170 128 C130 146 50 142 22 122 C2 104 0 48 14 30 Z" fill="#ef9a9a" stroke="#fff" strokeWidth="4" />{[0, 1, 2, 3, 4].map((k) => <rect key={k} x={20 + k * 38} y={-20} width={10} height={200} transform="rotate(28 100 72)" fill="#2a1408" opacity={0.75 * interpolate(lf, [6, 18], [0, 1], clamp)} />)}</svg>
              )}
            </div>
            <div>
              <div style={{fontFamily: 'Inter', fontWeight: 900, fontSize: 30, color: s === 'gialla' ? '#b88700' : TC[s], letterSpacing: 2}}>{TNAME[s]}</div>
              <div style={{fontFamily: 'Inter', fontWeight: 900, fontSize: 76, color: C.navy, lineHeight: 1.05}}>{t}</div>
              <div style={{fontFamily: 'Inter', fontWeight: 800, fontSize: 30, color: '#4b5d7a', marginTop: 6}}>{sub}</div>
            </div>
          </div>
        );
      })}
    </SceneWrap>
  );
};

// ---------- 12. Consiglio: tonno abbattuto ----------
export const Abbattitore: React.FC<SP> = ({dur, t0}) => {
  const {f, at} = useAt(t0);
  const temp = interpolate(f, [at(w('abbattuto')), at(w('freddo')) + 10], [4, -20], {...clamp, easing: Easing.out(Easing.cubic)});
  const items: [string, number][] = [['ABBATTUTO', w('abbattuto')], ['SEMPRE AL FREDDO', w('freddo')], ['REGOLE HACCP', w('hccp')]];
  return (
    <SceneWrap dur={dur}>
      <Cine src="tn_tsukiji" tint="#14406a" pos="60% 50%" dark={0.42} />
      {new Array(26).fill(0).map((_, i) => <div key={i} style={{position: 'absolute', left: random('sx' + i) * W, top: ((random('sy' + i) * H + f * (2 + random('sv' + i) * 3)) % H), fontFamily: 'Inter', fontWeight: 900, fontSize: 30 + random('ss' + i) * 30, color: 'rgba(220,240,255,.55)'}}>*</div>)}
      <TopCard txt="UN PICCOLO CONSIGLIO" f={f - 2} />
      <div style={{position: 'absolute', left: 90, top: 470, width: 420, height: 560, borderRadius: 30, background: 'linear-gradient(180deg, #e9eef5, #b9c4d3)', border: '6px solid #fff', boxShadow: '0 30px 80px rgba(0,0,0,.5)'}}>
        <div style={{margin: 30, height: 120, borderRadius: 16, background: '#0b1a33', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'Inter', fontWeight: 900, fontSize: 86, color: temp < 0 ? '#7fd0ff' : '#fff', fontVariantNumeric: 'tabular-nums'}}>{Math.round(temp)}°C</div>
        <div style={{margin: '0 30px', height: 300, borderRadius: 16, background: 'rgba(11,26,51,.12)', border: '4px solid rgba(11,26,51,.25)', display: 'flex', alignItems: 'center', justifyContent: 'center'}}><Tuna sp="rosso" w={330} f={0} /></div>
        <div style={{textAlign: 'center', fontFamily: 'Inter', fontWeight: 900, fontSize: 30, color: C.navy, marginTop: 14}}>ABBATTITORE</div>
      </div>
      {items.map(([t, tt], i) => {
        const lf = f - at(tt);
        if (lf < 0) return null;
        return <div key={t} style={{position: 'absolute', left: 560, top: 560 + i * 140, display: 'flex', alignItems: 'center', gap: 16, transform: `translateX(${(1 - sp(lf, 12, 200)) * 600}px)`}}><Check lf={lf} color="#3fd68a" size={66} /><span style={{fontFamily: 'Inter', fontWeight: 900, fontSize: 40, color: '#fff', width: 380}}>{t}</span></div>;
      })}
      <Chip f={f - at(w('crudo', 2))} txt="SE LO MANGI CRUDO" y={1100} bg={C.cream} size={44} />
      <Seal lf={f - at(w('hccp'))} top="SICUREZZA ALIMENTARE" mid="HACCP" color="#7fd0ff" x={600} y={980} size={240} />
    </SceneWrap>
  );
};

// ---------- 13. Sondaggio ----------
export const Poll2: React.FC<SP> = ({dur, t0}) => {
  const {f, at} = useAt(t0);
  const bub = sp(f - at(w('scrivilo')), 9, 190);
  return (
    <AbsoluteFill style={{opacity: interpolate(f, [0, 6], [0, 1], clamp)}}>
      <Cine src="tn_rosso_salto" tint="#1d3f7a" dark={0.45} />
      {SPC.map((s, i) => (
        <div key={s} style={{position: 'absolute', left: 60, top: 760 + i * 250, display: 'flex', alignItems: 'center', gap: 20, transform: `translateX(${(1 - sp(f - i * 4, 13, 170)) * (i % 2 ? 1100 : -1100)}px)`}}>
          <div style={{width: 80, height: 80, borderRadius: '50%', background: TC[s], display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'Inter', fontWeight: 900, fontSize: 46, color: fg(s), border: '5px solid #fff'}}>{['A', 'B', 'C'][i]}</div>
          <Tuna sp={s} w={420} f={f + i * 7} glow={TC[s] + '55'} />
          <Pill txt={TNAME[s]} bg={TC[s]} fg={fg(s)} size={36} />
        </div>
      ))}
      <div style={{position: 'absolute', top: 360, width: '100%', textAlign: 'center', transform: `scale(${sp(f - 4, 9, 200)}) rotate(-2deg)`}}>
        <div style={{display: 'inline-block', background: C.cream, color: C.navy, fontFamily: 'Inter', fontWeight: 900, fontSize: 82, lineHeight: 1.05, padding: '16px 34px', borderRadius: 18, borderBottom: `14px solid ${C.orange}`}}>QUALE HAI<br />ASSAGGIATO?</div>
      </div>
      {f >= at(w('scrivilo')) && <div style={{position: 'absolute', top: 1330, width: '100%', textAlign: 'center', transform: `scale(${bub})`}}><Pill txt="SCRIVILO NEI COMMENTI" bg="#fff" size={50} /></div>}
    </AbsoluteFill>
  );
};
export {BlurPhoto, Can as CanIcon};

// ---------- Citazione: anni di oceano, secoli di tradizione ----------
export const Quote: React.FC<SP> = ({dur, t0}) => {
  const {f, at} = useAt(t0);
  const lines: [string, string][] = [['NON SI COMPRA PER GUARDARLO', 'guardarlo'], ['MA PER GUSTARLO', 'gustarlo'], ['ANNI DI OCEANO', 'anni'], ['SECOLI DI TRADIZIONE', 'secoli'], ['UNO DEI PRODOTTI PIÙ PRESTIGIOSI AL MONDO', 'prestigiosi']];
  const occ: Record<string, number> = {anni: 3};
  return (
    <SceneWrap dur={dur}>
      <Cine src="tn_sashimi" tint="#4a1a10" dark={0.5} />
      <Polaroid lf={f - at(w('tavola'))} src="tn_sushibox" x={60} y={1090} w={250} rot={-6} caption="QUALITÀ" />
      {lines.map(([t, k], i) => {
        let st = 0;
        try { st = at(w(k, occ[k] ?? 1)); } catch { st = 9999; }
        const lf = f - st;
        if (lf < 0) return null;
        const p = sp(lf, 14, 160);
        const big = i >= 2;
        return <div key={t} style={{position: 'absolute', left: 0, width: '100%', top: 420 + i * 150, textAlign: 'center', opacity: p, transform: `translateY(${(1 - p) * 40}px)`, fontFamily: i >= 2 ? 'Cinzel' : 'Inter', fontWeight: 900, fontSize: big ? (i === 4 ? 44 : 78) : 52, color: i === 4 ? C.orange : '#fff', letterSpacing: big ? 4 : 1, textShadow: '0 6px 30px rgba(0,0,0,.7)', padding: '0 60px'}}>{t}</div>;
      })}
    </SceneWrap>
  );
};
