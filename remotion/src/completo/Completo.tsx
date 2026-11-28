import React from 'react';
import {AbsoluteFill, Easing, Img, interpolate, Sequence, staticFile, useCurrentFrame} from 'remotion';
import {FPS, W} from '../theme';
import {Outro} from '../Scenes';
import {Brand, Count, GOLD_L, NAVY, ORANGE, Seal, Shade, clamp, ease, loadFonts4, sp} from '../tonno4/Kit4';
import {Cam, Person, WP, WideBase, lerpCam, toS} from '../tonno/Kit';
import {Tuna} from '../tonno/Tuna';
import {Big, CREAM, Clip, Crown, Local, Navy, People, Photo, PhotoCard, Punch, Shot, ShotFn, Small, SpCard, Stamp, Tag} from '../viral/Viral';
import PAROLE from './parole.json';
import GRUPPI from './gruppi.json';

// "La famiglia del tonno" — versione COMPLETA veloce: TUTTE le frasi (voce +5%), tagli netti, foto vere verificate.
loadFonts4();
type Wd = {w: string; t: string; s: number; e: number};
const WD = PAROLE as Wd[];
const fr = (s: number) => Math.round(s * FPS);
export const w = (word: string, n = 1): number => {
  const m = WD.filter((x) => x.w === word);
  if (!m[n - 1]) throw new Error(`parola mancante: ${word} #${n}`);
  return m[n - 1].s;
};
// prima occorrenza di una parola dopo il tempo t (ancore senza contare le occorrenze)
export const wa = (word: string, t: number): number => {
  const x = WD.find((y) => y.w === word && y.s >= t);
  if (!x) throw new Error(`parola mancante dopo ${t}: ${word}`);
  return x.s;
};
const T = (word: string, n = 1) => w(word, n) - 0.08;
export const TC_LOGO = w('Dama Reservèe') - 0.12;
export const TC_TOTAL = TC_LOGO + 2.5;

// sottotitoli del marchio (gruppi già calcolati sulla voce completa)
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
  // larghezza reale di Inter Black maiuscolo ≈ 0,74 em per lettera: mai a capo, mai oltre i bordi
  const em = g.reduce((a, x) => a + x.t.length * 0.74 + 2 * mg(x.t), 0);
  const fs = Math.min(106, 990 / em);
  const pop = sp(frame - Math.round((g[0].s - 0.03) * FPS), 13, 300);
  return (
    <div style={{position: 'absolute', top: 1400 - fs / 2, left: 30, right: 30, textAlign: 'center', whiteSpace: 'nowrap', zIndex: 65, transform: `scale(${0.86 + 0.14 * Math.min(1, pop)})`, opacity: Math.min(1, pop * 2)}}>
      {g.map((x, i) => {
        const active = t >= x.s - 0.03 && (t < x.e + 0.08 || i === g.length - 1);
        const k = interpolate(frame - Math.round((x.s - 0.03) * FPS), [0, 4], [0, 1], clamp);
        return <span key={i} style={{display: 'inline-block', margin: `0 ${mg(x.t)}em`, fontFamily: 'Inter', fontWeight: 900, fontSize: fs, lineHeight: 1.08, color: active ? ORANGE : '#fff', transform: active ? `scale(${1 + 0.15 * k})` : undefined, textShadow: '0 5px 0 rgba(0,0,0,.5), 0 8px 18px rgba(0,0,0,.65)', WebkitTextStroke: '2px rgba(0,0,0,.35)'}}>{x.t}</span>;
      })}
    </div>
  );
};

// barra "fino alla fine del video"
const Progress: React.FC<{lf: number; y: number}> = ({lf, y}) => {
  if (lf < 0) return null;
  const p = ease(lf, 0, 40);
  return (
    <div style={{position: 'absolute', left: 90, right: 90, top: y, height: 26, borderRadius: 13, background: 'rgba(255,255,255,.18)', overflow: 'hidden', zIndex: 30}}>
      <div style={{width: `${p * 100}%`, height: '100%', background: `linear-gradient(90deg, ${ORANGE}, #ffd27a)`, borderRadius: 13}} />
    </div>
  );
};


// ---------- modelli di inquadratura (tutti con lo stesso ritmo e lo stesso stile) ----------
type O = {sub?: string; y?: number; size?: number; pos?: string; z0?: number; z1?: number; wd?: number; dim?: number; tagT?: number; small?: string; smallT?: number; smallColor?: string};
const tagLf = (f: number, at: (t: number) => number, t?: number) => (t === undefined ? f : f - at(t) + 3);
// foto orizzontale nitida al centro su sfondo sfocato
const PC = (src: string, bg: string, ratio: number, tag: string, o: O = {}): ShotFn => (f, at, d) => (<>
  <PhotoCard src={src} bg={bg} dur={d} y={o.y ?? 560} wd={o.wd} ratio={ratio} pos={o.pos} z0={o.z0} z1={o.z1} />
  <Tag lf={tagLf(f, at, o.tagT)} y={250} size={o.size ?? 54} sub={o.sub}>{tag}</Tag>
  {o.small && <Small lf={tagLf(f, at, o.smallT) - 4} y={1235} size={42} color={o.smallColor ?? GOLD_L}>{o.small}</Small>}
</>);
// foto a tutto schermo
const FP = (src: string, tag: string, o: O = {}): ShotFn => (f, at, d) => (<>
  <Photo src={src} dur={d} z0={o.z0 ?? 1.02} z1={o.z1 ?? 1.14} dim={o.dim ?? 0.1} pos={o.pos} />
  <Shade />
  <Tag lf={tagLf(f, at, o.tagT)} y={250} size={o.size ?? 56} sub={o.sub}>{tag}</Tag>
  {o.small && <Small lf={tagLf(f, at, o.smallT) - 4} y={1235} size={42} color={o.smallColor ?? GOLD_L}>{o.small}</Small>}
</>);
// video reale a tutto schermo
const CL = (src: string, start: number, tag: string, o: O & {rate?: number} = {}): ShotFn => (f, at, d) => (<>
  <Clip src={src} start={start} rate={o.rate} dur={d} z0={o.z0 ?? 1.0} z1={o.z1 ?? 1.1} dim={o.dim ?? 0.15} />
  <Shade />
  <Tag lf={tagLf(f, at, o.tagT)} y={250} size={o.size ?? 56} sub={o.sub}>{tag}</Tag>
  {o.small && <Small lf={tagLf(f, at, o.smallT) - 4} y={1235} size={42} color={o.smallColor ?? GOLD_L}>{o.small}</Small>}
</>);

// ---------- grafiche ----------
// mappa con camera, segnaposti e rotta disegnata
type Pin = {k: keyof typeof WP | 'x'; p?: P2; label: string; t?: number; color?: string};
type P2 = [number, number];
const MapView: React.FC<{f: number; at: (t: number) => number; camA: Cam; camB?: Cam; zA?: number; zB?: number; tropics?: number; pins?: Pin[]; route?: {from: P2; to: P2; t: number; bend?: number}; label?: string}> = ({f, at, camA, camB, zA = 0, zB = 0, tropics = 0, pins = [], route}) => {
  const z = camB ? interpolate(f, [zA, Math.max(zA + 1, zB)], [0, 1], {...clamp, easing: Easing.inOut(Easing.cubic)}) : 0;
  const cam = camB ? lerpCam(camA, camB, z) : camA;
  let path = null;
  if (route) {
    const a = toS(route.from, cam), b = toS(route.to, cam);
    const c: P2 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - (route.bend ?? 160)];
    const p = ease(f - at(route.t), 0, 26);
    path = (
      <svg width={W} height={1920} style={{position: 'absolute', left: 0, top: 0, zIndex: 12}}>
        <path d={`M${a[0]} ${a[1]} Q${c[0]} ${c[1]} ${b[0]} ${b[1]}`} fill="none" stroke={ORANGE} strokeWidth={8} strokeLinecap="round" strokeDasharray="2000" strokeDashoffset={2000 * (1 - p)} />
      </svg>
    );
  }
  return (
    <>
      <WideBase cam={cam} tropics={tropics} />
      {path}
      {pins.map((pn, i) => {
        const pt = pn.p ?? (WP[pn.k as keyof typeof WP] as P2);
        const s = toS(pt, cam);
        const lf = pn.t === undefined ? f - 4 * i : f - at(pn.t) + 3;
        if (lf < 0) return null;
        const k = sp(lf, 12, 220);
        return (
          <div key={i} style={{position: 'absolute', left: s[0], top: s[1], zIndex: 14}}>
            <div style={{position: 'absolute', left: -14, top: -14, width: 28, height: 28, borderRadius: 14, background: pn.color ?? ORANGE, border: '4px solid #fff', transform: `scale(${Math.min(1.1, k)})`, boxShadow: '0 0 18px rgba(255,180,71,.8)'}} />
            <div style={{position: 'absolute', left: 24, top: -26, whiteSpace: 'nowrap', background: CREAM, color: '#0b1a33', border: `3px solid ${ORANGE}`, borderRadius: 10, padding: '4px 12px', fontFamily: 'Inter', fontWeight: 900, fontSize: 30, opacity: Math.min(1, lf / 4)}}>{pn.label}</div>
          </div>
        );
      })}
    </>
  );
};
// grafico andamento (scende o risale)
const Trend: React.FC<{lf: number; up?: boolean; label: string}> = ({lf, up, label}) => {
  const p = ease(lf, 0, 30);
  const pts = up ? [[0, 300], [180, 330], [360, 250], [540, 170], [720, 110], [900, 60]] : [[0, 60], [180, 90], [360, 150], [540, 230], [720, 290], [900, 330]];
  const d = pts.map((q, i) => `${i ? 'L' : 'M'}${q[0]} ${q[1]}`).join(' ');
  return (
    <div style={{position: 'absolute', left: 90, top: 560, width: 900, height: 420, zIndex: 20}}>
      <svg width={900} height={400}>
        <line x1={0} y1={390} x2={900} y2={390} stroke="rgba(255,255,255,.5)" strokeWidth={3} />
        <path d={d} fill="none" stroke={up ? '#5fd38d' : '#ff6b57'} strokeWidth={12} strokeLinecap="round" strokeLinejoin="round" strokeDasharray="1400" strokeDashoffset={1400 * (1 - p)} />
      </svg>
      <div style={{position: 'absolute', left: 0, right: 0, top: 410, textAlign: 'center', fontFamily: 'Inter', fontWeight: 900, fontSize: 40, color: up ? '#7fe3a8' : '#ff8b7a', opacity: p}}>{label}</div>
    </div>
  );
};
// barre di confronto (peso massimo, FishBase)
const Bars: React.FC<{f: number; items: {label: string; v: number; color: string}[]; unit: string}> = ({f, items, unit}) => {
  const mx = Math.max(...items.map((i) => i.v));
  return (
    <div style={{position: 'absolute', left: 70, right: 70, top: 470, zIndex: 20}}>
      {items.map((it, i) => {
        const p = ease(f - 4 * i, 0, 18);
        return (
          <div key={i} style={{marginBottom: 46}}>
            <div style={{fontFamily: 'Inter', fontWeight: 900, fontSize: 40, color: '#fff', marginBottom: 10}}>{it.label}</div>
            <div style={{display: 'flex', alignItems: 'center', gap: 18}}>
              <div style={{height: 64, width: (840 - 230) * (it.v / mx) * p + 20, background: it.color, borderRadius: 12}} />
              <div style={{fontFamily: 'Inter', fontWeight: 900, fontSize: 52, color: it.color, opacity: p}}>{Math.round(it.v * p)} {unit}</div>
            </div>
          </div>
        );
      })}
    </div>
  );
};
// documento (eBCD / carta d'identità)
const Doc: React.FC<{lf: number; title: string; rows: string[]; photo?: string; y?: number}> = ({lf, title, rows, photo, y = 470}) => {
  if (lf < 0) return null;
  const p = sp(lf, 13, 200);
  return (
    <div style={{position: 'absolute', left: 80, right: 80, top: y, background: CREAM, borderRadius: 26, padding: 34, border: `6px solid ${ORANGE}`, transform: `scale(${0.7 + 0.3 * Math.min(1.03, p)}) rotate(${(1 - Math.min(1, p)) * -6}deg)`, opacity: Math.min(1, lf / 3), boxShadow: '0 30px 60px rgba(0,0,0,.5)', zIndex: 20}}>
      <div style={{fontFamily: 'Inter', fontWeight: 900, fontSize: 56, color: '#0b1a33', marginBottom: 16}}>{title}</div>
      <div style={{display: 'flex', gap: 26}}>
        {photo && <Img src={staticFile(`img/${photo}`)} style={{width: 300, height: 220, objectFit: 'cover', borderRadius: 14}} />}
        <div style={{flex: 1}}>
          {rows.map((r, i) => (
            <div key={i} style={{fontFamily: 'Inter', fontWeight: 800, fontSize: 32, color: '#0b1a33', padding: '8px 0', borderBottom: '2px solid rgba(11,26,51,.15)', opacity: ease(lf - 6 - 4 * i, 0, 6)}}>✓ {r}</div>
          ))}
        </div>
      </div>
    </div>
  );
};
// catena di passaggi
const Chain: React.FC<{f: number; steps: string[]}> = ({f, steps}) => (
  <div style={{position: 'absolute', left: 60, right: 60, top: 520, zIndex: 20}}>
    {steps.map((s, i) => {
      const lf = f - 7 * i;
      if (lf < 0) return null;
      return (
        <div key={i}>
          <div style={{background: i === steps.length - 1 ? ORANGE : CREAM, color: '#0b1a33', borderRadius: 18, padding: '22px 30px', fontFamily: 'Inter', fontWeight: 900, fontSize: 52, textAlign: 'center', opacity: Math.min(1, lf / 4), transform: `translateY(${(1 - ease(lf, 0, 6)) * 30}px)`}}>{s}</div>
          {i < steps.length - 1 && <div style={{textAlign: 'center', fontFamily: 'Inter', fontWeight: 900, fontSize: 56, color: ORANGE, lineHeight: '74px', opacity: ease(lf - 4, 0, 4)}}>↓</div>}
        </div>
      );
    })}
  </div>
);
// distanza Italia → Giappone
const Distance: React.FC<{lf: number}> = ({lf}) => {
  const p = ease(lf, 0, 34);
  return (
    <div style={{position: 'absolute', left: 60, right: 60, top: 560, height: 520, zIndex: 20}}>
      <svg width={960} height={360} style={{position: 'absolute', left: 0, top: 40}}>
        <path d="M80 300 Q480 -40 880 300" fill="none" stroke="rgba(255,255,255,.25)" strokeWidth={6} strokeDasharray="14 14" />
        <path d="M80 300 Q480 -40 880 300" fill="none" stroke={ORANGE} strokeWidth={10} strokeLinecap="round" strokeDasharray="1200" strokeDashoffset={1200 * (1 - p)} />
        <circle cx={80} cy={300} r={18} fill={ORANGE} stroke="#fff" strokeWidth={5} />
        <circle cx={880} cy={300} r={18} fill={ORANGE} stroke="#fff" strokeWidth={5} opacity={p > 0.95 ? 1 : 0} />
      </svg>
      <div style={{position: 'absolute', left: 0, top: 360, fontFamily: 'Inter', fontWeight: 900, fontSize: 44, color: '#fff'}}>ITALIA</div>
      <div style={{position: 'absolute', right: 0, top: 360, fontFamily: 'Inter', fontWeight: 900, fontSize: 44, color: '#fff'}}>GIAPPONE</div>
      <div style={{position: 'absolute', left: 0, right: 0, top: 120, textAlign: 'center', fontFamily: 'Inter', fontWeight: 900, fontSize: 92, color: ORANGE}}>≈ <Count lf={lf} to={9850} frames={30} /> KM</div>
    </div>
  );
};
// schema dei tagli giapponesi (zone indicative sulla sagoma del tonno)
const Cuts: React.FC<{f: number; on: number}> = ({f, on}) => {
  const zones = [
    {n: 'AKAMI', d: 'magra e rossa', c: '#c8333a', path: 'M120 120 C300 70 560 64 800 110 L800 150 C560 120 300 124 120 168 Z'},
    {n: 'CHUTORO', d: 'semigrassa', c: '#e9798a', path: 'M120 168 C300 124 560 120 800 150 L800 190 C560 176 300 196 120 220 Z'},
    {n: 'OTORO', d: 'la pancia, la più pregiata', c: '#f6b9c3', path: 'M140 220 C300 196 520 178 700 186 C560 236 330 270 170 262 Z'},
  ];
  return (
    <div style={{position: 'absolute', left: 60, right: 60, top: 520, zIndex: 20}}>
      <svg width={960} height={330} viewBox="0 0 960 330">
        <path d="M60 170 C140 60 520 20 820 120 L900 60 C880 130 880 210 900 280 L820 220 C520 320 140 290 60 170 Z" fill="#2b4f82" stroke="#cfe0ff" strokeWidth={4} />
        {zones.map((z, i) => <path key={i} d={z.path} fill={z.c} opacity={i < on ? (i === on - 1 ? 0.6 + 0.4 * ease(f, 0, 8) : 0.95) : 0.12} stroke="#fff" strokeWidth={i === on - 1 ? 4 : 1} />)}
        <circle cx={120} cy={150} r={10} fill="#0b1a33" />
      </svg>
      <div style={{marginTop: 24}}>
        {zones.map((z, i) => i < on && (
          <div key={i} style={{display: 'flex', alignItems: 'center', gap: 18, marginBottom: 14, opacity: i === on - 1 ? ease(f, 0, 8) : 1}}>
            <div style={{width: 46, height: 46, borderRadius: 10, background: z.c}} />
            <div style={{fontFamily: 'Inter', fontWeight: 900, fontSize: 48, color: '#fff'}}>{z.n}</div>
            <div style={{fontFamily: 'Inter', fontWeight: 700, fontSize: 32, color: GOLD_L}}>{z.d}</div>
          </div>
        ))}
      </div>
    </div>
  );
};
// lista di controllo
const Checks: React.FC<{f: number; items: {t: string; at: number}[]}> = ({f, items}) => (
  <div style={{position: 'absolute', left: 80, right: 80, top: 500, zIndex: 20}}>
    {items.map((it, i) => {
      const lf = f - it.at;
      if (lf < 0) return null;
      return (
        <div key={i} style={{display: 'flex', alignItems: 'center', gap: 24, background: 'rgba(5,14,28,.82)', border: '3px solid #5fd38d', borderRadius: 20, padding: '22px 28px', marginBottom: 26, opacity: Math.min(1, lf / 4), transform: `translateX(${(1 - ease(lf, 0, 8)) * -80}px)`}}>
          <div style={{width: 64, height: 64, borderRadius: 32, background: '#2fbf71', color: '#fff', fontFamily: 'Inter', fontWeight: 900, fontSize: 44, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>✓</div>
          <div style={{fontFamily: 'Inter', fontWeight: 900, fontSize: 48, color: '#fff'}}>{it.t}</div>
        </div>
      );
    })}
  </div>
);

const ROSSO_R = 1772 / 1014;
const ROSSO3_R = 2048 / 1365;
const GIALLA_R = 2048 / 1152;
const MED: Cam = {cx: 650, cy: -4650, w: 4200};
const ITA: Cam = {cx: 1250, cy: -4750, w: 2000};

const SHOTS: Shot[] = [
  // ===== GANCIO =====
  {a: 0, flash: true, render: (f, at, d) => (<>
    <Clip src="cut" start={7.5} dur={d} z0={1.05} z1={1.18} dim={0.15} />
    <Shade />
    <Big lf={f} y={560} size={150}>IL TONNO</Big>
    <Big lf={f - at(w('tutto'))} y={760} size={118} color={ORANGE}>È TUTTO UGUALE?</Big>
  </>)},
  {a: w('uguale') + 0.6, render: (f, at) => (<>
    <Navy />
    <SpCard lf={f} sp="rosso" x={70} y={300} wd={940} h={300} />
    <SpCard lf={f - 3} sp="gialla" x={70} y={660} wd={940} h={300} />
    <SpCard lf={f - 6} sp="obeso" x={70} y={1020} wd={940} h={300} />
    {[630, 990].map((y, i) => <div key={i} style={{position: 'absolute', left: 0, right: 0, top: y - 40, textAlign: 'center', fontFamily: 'Inter', fontWeight: 900, fontSize: 90, color: '#fff', zIndex: 30, opacity: ease(f - 6, 0, 5)}}>{f >= at(w('assolutamente')) ? '≠' : '='}</div>)}
    <Stamp lf={f - at(w('no'))} txt="NO!" x={W / 2} y={810} size={190} />
  </>)},
  {a: T('oggi'), flash: true, render: (f) => (<>
    <Navy tint="#1b4a86" />
    <Tag lf={f} y={250} size={50}>LA FAMIGLIA DEL TONNO</Tag>
    <SpCard lf={f} sp="rosso" x={70} y={390} wd={940} h={290} />
    <SpCard lf={f - 4} sp="gialla" x={70} y={705} wd={940} h={290} />
    <SpCard lf={f - 8} sp="obeso" x={70} y={1020} wd={940} h={290} />
  </>)},
  {a: T('composta'), render: (f, at) => (<>
    <Navy tint="#16406f" />
    <Tag lf={f} y={250} size={56}>TRE TONNI DIVERSI</Tag>
    <SpCard lf={f} sp="rosso" n={1} x={60} y={470} wd={300} h={460} pulse={f - at(w('tre'))} />
    <SpCard lf={f - 3} sp="gialla" n={2} x={390} y={470} wd={300} h={460} pulse={f - at(w('tonni'))} />
    <SpCard lf={f - 6} sp="obeso" n={3} x={720} y={470} wd={300} h={460} pulse={f - at(w('diversi'))} />
  </>)},
  {a: T('ognuno'), flash: true, render: (f) => (<>
    <Navy tint="#2a1f5a" />
    <Tag lf={f} y={250} size={54}>OGNUNO HA I SUOI SEGRETI</Tag>
    <SpCard lf={f} sp="rosso" x={70} y={390} wd={940} h={290} q />
    <SpCard lf={f - 3} sp="gialla" x={70} y={705} wd={940} h={290} q />
    <SpCard lf={f - 6} sp="obeso" x={70} y={1020} wd={940} h={290} q />
  </>)},
  {a: T('uno'), render: (f) => (<>
    <Navy tint="#3a2a10" />
    <Tag lf={f} y={250} size={56}>UNO COSTA PIÙ DI...</Tag>
    <SpCard lf={99} sp="rosso" x={60} y={470} wd={300} h={460} q dimmed />
    <SpCard lf={99} sp="gialla" x={390} y={470} wd={300} h={460} q dimmed />
    <SpCard lf={99} sp="obeso" x={720} y={470} wd={300} h={460} q dimmed />
  </>)},
  {a: T('villa'), flash: true, render: CL('villa', 4, 'UNA VILLA CON PISCINA', {z0: 1.05, z1: 1.15, dim: 0.12})},
  {a: T('quindi'), render: (f, at, d) => (<>
    <Clip src="villa" start={8} dur={d} z0={1.15} z1={1.25} dim={0.35} />
    <Shade />
    <Tag lf={f - at(w('fino')) + 3} y={250} size={56}>RESTA FINO ALLA FINE</Tag>
    <Progress lf={f - at(w('fine')) + 2} y={900} />
  </>)},
  {a: T('per') , flash: true, render: (f, at) => (<>
    <Navy tint="#3a2a10" />
    <Tag lf={f} y={250} size={56}>PER SCOPRIRE QUALE</Tag>
    <SpCard lf={f} sp="rosso" x={70} y={390} wd={940} h={290} q dimmed />
    <SpCard lf={f - 3} sp="gialla" x={70} y={705} wd={940} h={290} q dimmed />
    <SpCard lf={f - 6} sp="obeso" x={70} y={1020} wd={940} h={290} q dimmed />
  </>)},
  // ===== TONNO ROSSO =====
  {a: T('partiamo'), flash: true, render: PC('vr2_rosso.jpg', 'vr2_rosso_bg.jpg', ROSSO_R, '1 · TONNO ROSSO', {sub: 'Thunnus thynnus', y: 540, pos: '52% 50%'})},
  {a: T('considerato'), render: (f, at, d) => (<>
    <PhotoCard src="vr2_rosso3.jpg" bg="vr2_rosso3_bg.jpg" dur={d} y={430} wd={900} ratio={ROSSO3_R} z0={1.3} z1={1.45} pos="74% 52%" />
    <Crown lf={f - at(w('re')) + 2} x={W / 2} y={400} size={240} />
    <Big lf={f - at(w('re'))} y={1150} size={116} gold>IL RE DEL MARE</Big>
  </>)},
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
  {a: T('pesa'), flash: true, render: (f, at) => (<>
    <Navy tint="#4a2a12" />
    <Big lf={f} y={560} size={200} gold><Count lf={f - 2} to={600} frames={18} /> KG</Big>
    <Small lf={f - at(w('600')) + 4} y={720} size={44}>COME 8 PERSONE</Small>
    <People lf={f - at(w('600')) + 6} n={8} y={850} h={190} />
  </>)},
  {a: T('può'), flash: true, render: (f, at, d) => (<>
    <Clip src="rays" start={2} dur={d} dim={0.35} />
    <Shade />
    <Big lf={f + 2} y={540} size={90}>PUÒ VIVERE FINO A</Big>
    <Big lf={f - at(w('40')) + 6} y={760} size={260} gold><Count lf={f - at(w('40')) + 6} to={40} frames={12} /></Big>
    <Big lf={f - at(w('40')) + 8} y={960} size={100}>ANNI</Big>
  </>)},
  {a: wa('il', w('anni')) - 0.08, render: FP('vr2_rosso_sub.jpg', 'SUPERPOTERE', {z0: 1.0, z1: 1.12, dim: 0.05, pos: '58% 45%', size: 64, tagT: w('superpotere')})},
  {a: T('pochi') - 0.3, flash: true, render: (f, at) => {
    const heat = ease(f - at(w('sangue')), 0, 16);
    return (<>
      <AbsoluteFill style={{background: 'linear-gradient(180deg,#0a1f55,#06123a)'}} />
      <Tag lf={f} y={250} size={50}>TERMOCAMERA · ESEMPIO</Tag>
      <div style={{position: 'absolute', left: 90, top: 620}}><Tuna sp="rosso" w={900} f={f} /></div>
      <div style={{position: 'absolute', left: 90, top: 620, opacity: heat, filter: 'hue-rotate(-200deg) saturate(2.5) brightness(1.25)'}}><Tuna sp="rosso" w={900} f={f} glow="rgba(255,120,40,.7)" /></div>
      <Big lf={f - at(w('sangue'))} y={1130} size={130} color="#ff8a3d">SANGUE CALDO</Big>
    </>);
  }},
  {a: T('corpo') - 0.2, render: (f, at) => (<>
    <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 40%, #6a2b12 0%, #1a0a05 70%)'}} />
    <Tag lf={f} y={250} size={50}>IL SUO CORPO È PIÙ CALDO</Tag>
    <Big lf={f - 2} y={700} size={220} color="#ffb36b">+21 °C</Big>
    <Small lf={f - at(w("dell'acqua")) + 3} y={850} size={46}>RISPETTO ALL'ACQUA</Small>
    <Small lf={f - at(w("dell'acqua")) + 8} y={920} size={30} color="#d9c2a8">nei grandi esemplari adulti</Small>
  </>)},
  {a: wa('e', w('nuota')) - 0.08, flash: true, render: (f, at) => (<>
    <MapView f={f} at={at} camA={{cx: -2600, cy: -5600, w: 9000}} pins={[{k: 'x', p: [-3500, -6900], label: 'MARI FREDDI', t: w('freddi'), color: '#7fc8ff'}]} />
    <Tag lf={f} y={250} size={50}>VIVE ANCHE NEI MARI FREDDI</Tag>
  </>)},
  {a: wa('e', w('freddi')) - 0.08, render: (f, at) => (<>
    <MapView f={f} at={at} camA={{cx: -3000, cy: -4700, w: 12500}} pins={[{k: 'usa', label: 'AMERICA'}, {k: 'gibilterra', label: 'GIBILTERRA'}]} route={{from: WP.usa as P2, to: WP.gibilterra as P2, t: w('attraversare') - 0.1, bend: 260}} />
    <Tag lf={f - at(w('attraversare')) + 3} y={250} size={50}>ATTRAVERSA L'OCEANO</Tag>
    <Small lf={f - at(w("l'oceano")) + 4} y={1180} size={48} color={ORANGE}>≈ 7.750 KM</Small>
  </>)},
  // ===== MEDITERRANEO E ITALIA =====
  {a: T('primavera') - 0.3, flash: true, render: (f, at) => (<>
    <MapView f={f} at={at} camA={{cx: -1500, cy: -4600, w: 7000}} camB={MED} zA={at(w('entra'))} zB={at(w('mari')) + 10} pins={[{k: 'gibilterra', label: 'GIBILTERRA', t: w('entra')}]} route={{from: WP.atl as P2, to: WP.med as P2, t: w('entra'), bend: 90}} />
    <Tag lf={f} y={250} size={50}>OGNI PRIMAVERA</Tag>
    <Tag lf={f - at(w('nostri')) + 3} y={370} size={50}>NEI NOSTRI MARI</Tag>
  </>)},
  {a: T('deporre') - 0.3, render: FP('vr2_rosso_sub.jpg', 'PER DEPORRE LE UOVA', {z0: 1.15, z1: 1.3, dim: 0.05, pos: '58% 45%', small: 'NEL MEDITERRANEO', smallT: w('uova')})},
  {a: wa('per', w('uova')) - 0.08, flash: true, render: (f, at) => (<>
    <MapView f={f} at={at} camA={MED} camB={ITA} zA={0} zB={at(w('italia')) + 6} pins={[{k: 'roma', label: 'ITALIA', t: w('italia')}]} />
    <Tag lf={f - at(w('peschiamo')) + 3} y={250} size={56}>LO PESCHIAMO ANCHE IN ITALIA</Tag>
  </>)},
  {a: T('soprattutto') - 0.1, render: (f, at) => (<>
    <MapView f={f} at={at} camA={ITA} pins={[{k: 'sicilia', label: 'SICILIA', t: w('sicilia')}, {k: 'sardegna', label: 'SARDEGNA', t: w('sardegna')}]} />
    <Tag lf={f} y={250} size={56}>SOPRATTUTTO</Tag>
  </>)},
  {a: T('dove') - 0.1, render: (f, at) => (<>
    <MapView f={f} at={at} camA={ITA} pins={[{k: 'carloforte', label: 'CARLOFORTE', t: w('antiche') - 0.2}, {k: 'favignana', label: 'FAVIGNANA', t: w('tonnare') - 0.1}]} />
    <Tag lf={f - at(w('antiche')) + 3} y={250} size={56}>LE ANTICHE TONNARE</Tag>
  </>)},
  // ===== UNA VITA NON FACILE =====
  {a: wa('il', w('tonnare')) - 0.08, flash: true, render: (f, at, d) => (<>
    <PhotoCard src="vr2_rosso3.jpg" bg="vr2_rosso3_bg.jpg" dur={d} y={480} wd={900} ratio={ROSSO3_R} z0={1.2} z1={1.32} pos="74% 52%" />
    <Crown lf={f + 2} x={W / 2} y={450} size={200} />
    <Tag lf={f} y={250} size={56}>IL RE DEL MARE</Tag>
  </>)},
  {a: T('sempre') - 0.6, render: (f, at, d) => (<>
    <Clip src="cut" start={3} dur={d} z0={1.05} z1={1.12} dim={0.35} />
    <Shade />
    <Tag lf={f - at(w('facile')) + 4} y={250} size={56}>UNA VITA NON FACILE</Tag>
  </>)},
  {a: T('20') - 0.3, render: (f, at) => (<>
    <Navy tint="#3a1010" />
    <Tag lf={f} y={250} size={56}>20 ANNI FA</Tag>
    <Trend lf={f - 2} label="RISCHIAVA DI SPARIRE" />
  </>)},
  {a: wa('se', w('sparire')) - 0.08, flash: true, render: PC('tn_tsukiji.jpg', 'vr2_tsukiji_bg.jpg', 1024 / 768, 'SE NE PESCAVA TROPPO', {y: 520})},
  {a: T('2006') - 0.2, render: (f, at) => (<>
    <Navy tint="#123a2a" />
    <Seal lf={f} x={W / 2} y={720} size={440} top="PIANO DI RECUPERO" main="2006" bottom="REGOLE SEVERE" />
    <Small lf={f - at(w('severe')) + 3} y={1010} size={48} color={GOLD_L}>REGOLE MOLTO SEVERE</Small>
  </>)},
  {a: T('grazie') - 0.1, flash: true, render: (f, at) => (<>
    <Navy tint="#0f3a2a" />
    <Tag lf={f} y={250} size={56}>È TORNATO</Tag>
    <Trend lf={f - 2} up label="IL TONNO ROSSO RITORNA" />
  </>)},
  {a: T('popolare') - 0.3, render: FP('vr2_rosso_sub.jpg', 'A POPOLARE I NOSTRI MARI', {z0: 1.0, z1: 1.1, dim: 0.0, pos: '58% 45%', small: 'TONNO ROSSO IN PROVENZA (MEDITERRANEO)'})},
  // ===== ICCAT ed eBCD =====
  {a: T('controllare') - 0.2, flash: true, render: (f, at) => (<>
    <Navy tint="#16406f" />
    <Seal lf={f + 3} x={W / 2} y={760} size={480} top="COMMISSIONE INTERNAZIONALE" main="ICCAT" bottom="TONNI DELL'ATLANTICO" />
    <Tag lf={f} y={250} size={50}>A CONTROLLARE TUTTO</Tag>
  </>)},
  {a: T('commissione') - 0.2, flash: true, render: (f) => (<>
    <Navy tint="#1b4a86" />
    <Tag lf={f} y={250} size={50}>COMMISSIONE INTERNAZIONALE</Tag>
    <Tag lf={f + 2 - 30} y={370} size={50}>CHE PROTEGGE I TONNI</Tag>
    <SpCard lf={f} sp="rosso" x={60} y={520} wd={300} h={440} />
    <SpCard lf={f - 3} sp="gialla" x={390} y={520} wd={300} h={440} />
    <SpCard lf={f - 6} sp="obeso" x={720} y={520} wd={300} h={440} />
  </>)},
  {a: T("dell'atlantico") - 0.4, render: (f, at) => (<>
    <MapView f={f} at={at} camA={{cx: -2400, cy: -4300, w: 13000}} pins={[{k: 'atl', label: 'ATLANTICO', t: w("dell'atlantico")}, {k: 'med', label: 'MEDITERRANEO', t: w('mediterraneo')}]} />
    <Tag lf={f} y={250} size={50}>PROTEGGE I TONNI</Tag>
  </>)},
  {a: wa('ogni', w('mediterraneo')) - 0.08, flash: true, render: PC('vr2_rosso.jpg', 'vr2_rosso_bg.jpg', ROSSO_R, 'OGNI TONNO ROSSO PESCATO', {y: 560, pos: '52% 50%', size: 50})},
  {a: T('documento') - 0.3, render: (f, at) => (<>
    <Navy tint="#16406f" />
    <Tag lf={f} y={250} size={50}>DOCUMENTO ELETTRONICO</Tag>
    <Doc lf={f - at(w('ebcd')) + 6} title="eBCD" rows={['Specie: tonno rosso', 'Cattura: zona e data', 'Peso', 'Vendita']} />
  </>)},
  {a: wa('segue', w('ebcd')) - 0.2, flash: true, render: (f) => (<>
    <Navy tint="#1b4a86" />
    <Tag lf={f} y={250} size={50}>DALLA CATTURA ALLA VENDITA</Tag>
    <Chain f={f} steps={['CATTURA', 'SBARCO', 'VENDITA']} />
  </>)},
  {a: T('pratica') - 0.2, render: (f, at) => (<>
    <Navy tint="#16406f" />
    <Tag lf={f} y={250} size={50}>CARTA D'IDENTITÀ</Tag>
    <Doc lf={f - at(w("d'identità")) + 6} title="CARTA D'IDENTITÀ" photo="vr2_rosso.jpg" rows={['Tonno rosso', 'Pescato in mare', 'Tracciato']} y={520} />
  </>)},
  {a: wa('così', w("d'identità")) - 0.1, flash: true, render: (f, at) => (<>
    <MapView f={f} at={at} camA={ITA} pins={[{k: 'sicilia', label: 'ZONA DI PESCA ✓', t: w('arriva') - 0.4}]} />
    <Tag lf={f} y={250} size={50}>SI SA DA DOVE ARRIVA</Tag>
  </>)},
  // ===== PINNA GIALLA =====
  {a: T('lasciamo'), render: (f, at) => (<>
    <MapView f={f} at={at} camA={MED} camB={{cx: -2000, cy: -2600, w: 15000}} zA={at(w('andiamo')) - 6} zB={at(w('tropicali')) + 6} tropics={ease(f - at(w('tropicali')), 0, 12)} />
    <Tag lf={f} y={250} size={50}>IL NOSTRO MARE</Tag>
    <Tag lf={f - at(w('tropicali')) + 3} y={370} size={56}>MARI TROPICALI</Tag>
  </>)},
  {a: T('incontriamo') - 0.1, flash: true, render: (f, at) => (<>
    <Navy tint="#3d3a0e" />
    <Tag lf={f} y={250} size={56}>IL CUGINO</Tag>
    <SpCard lf={f} sp="rosso" x={70} y={470} wd={940} h={330} />
    <div style={{position: 'absolute', left: 0, right: 0, top: 815, textAlign: 'center', fontFamily: 'Inter', fontWeight: 900, fontSize: 80, color: ORANGE, zIndex: 30, opacity: ease(f - 4, 0, 5)}}>+</div>
    {f < at(w('pinna')) - 1 ? <SpCard lf={f - 3} sp="gialla" x={70} y={920} wd={940} h={330} q dimmed noName /> : <SpCard lf={99} sp="gialla" x={70} y={920} wd={940} h={330} n={2} pulse={f - at(w('pinna')) + 1} />}
  </>)},
  {a: wa('è', w('pinna')) - 0.08, render: (f, at) => (<>
    <Navy tint="#3d3a0e" />
    <Tag lf={f} y={250} size={54}>IL PIÙ PICCOLO</Tag>
    <Bars f={f} unit="KG" items={[{label: 'TONNO ROSSO', v: 684, color: '#e0453a'}, {label: 'TONNO OBESO', v: 210, color: '#5b8def'}, {label: 'PINNA GIALLA', v: 200, color: '#f2c230'}]} />
    <Small lf={f + 10} y={1160} size={28} color="#c9d6ea">peso massimo registrato (FishBase)</Small>
  </>)},
  {a: T('riconosce') - 0.1, flash: true, render: PC('vr2_gialla.jpg', 'vr2_gialla_bg.jpg', GIALLA_R, '2 · PINNA GIALLA', {sub: 'Thunnus albacares', y: 600, z0: 1.0, z1: 1.06, small: '↑ PINNE GIALLE', smallT: w('pinne'), smallColor: '#ffd84a'})},
  {a: wa('ha', w('gialle')) - 0.08, render: CL('sear', 1, 'CARNE CHIARA E MAGRA', {z0: 1.0, z1: 1.08, dim: 0.1})},
  {a: T('trovi') - 0.3, flash: true, render: PC('vr2_gialla_porto.jpg', 'vr2_gialla_porto_bg.jpg', 2048 / 1365, 'IL PIÙ COMUNE', {y: 540, pos: '60% 60%', small: 'DAL PESCIVENDOLO', smallT: w('pescivendolo')})},
  {a: wa('e', w('pescivendolo')) - 0.08, render: PC('vr_scatoletta.jpg', 'vr_scatoletta_bg.jpg', 1920 / 1281, 'E IN SCATOLETTA', {y: 560, z0: 1.05, z1: 1.18, tagT: w('scatolette')})},
  // ===== TONNO OBESO =====
  {a: T('pinna', 2), flash: true, render: FP('tn_gialla_mare.jpg', 'VICINO ALLA SUPERFICIE', {z0: 1.0, z1: 1.12, dim: 0.08, pos: '45% 50%', tagT: w('nuota', 2), small: 'PINNA GIALLA A CACCIA IN SUPERFICIE'})},
  {a: T('scendiamo') - 0.3, render: (f, at, d) => {
    const dk = interpolate(f, [0, d], [0.15, 0.82], clamp);
    return (<>
      <Clip src="rays" start={6} dur={d} z0={1.0} z1={1.3} dim={dk} />
      <div style={{position: 'absolute', right: 70, top: 420, width: 16, height: 820, borderRadius: 8, background: 'rgba(255,255,255,.18)'}}>
        <div style={{position: 'absolute', left: -14, top: interpolate(f, [0, d], [0, 800], clamp), width: 44, height: 44, borderRadius: 22, background: ORANGE, boxShadow: '0 0 20px rgba(255,180,71,.8)'}} />
      </div>
      <Tag lf={f + 2} y={250} size={56}>↓ IN PROFONDITÀ</Tag>
      <Small lf={f - at(w('profondità')) + 10} y={880} size={36} color="#c9d6ea">CENTINAIA DI METRI</Small>
    </>);
  }},
  {a: T('fredda') - 0.25, flash: true, render: (f, at, d) => (<>
    <Clip src="rays" start={10} dur={d} z0={1.2} z1={1.35} dim={0.85} />
    <Tag lf={f} y={250} size={56}>ACQUA PIÙ FREDDA</Tag>
    <Tag lf={f - at(w('luce')) + 3} y={370} size={56}>POCA LUCE</Tag>
  </>)},
  {a: T('troviamo') - 0.1, render: (f, at) => {
    const rev = ease(f - at(w('obeso')) + 4, 0, 10);
    return (<>
      <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 50%, #0e2b5a 0%, #020814 75%)'}} />
      <Tag lf={f - at(w('misterioso')) + 3} y={250} size={56}>IL PIÙ MISTERIOSO</Tag>
      <div style={{position: 'absolute', left: 40, top: 640, width: 1000, height: 375, borderRadius: 22, overflow: 'hidden', filter: `brightness(${0.06 + 0.94 * rev})`, boxShadow: '0 30px 70px rgba(0,0,0,.6), 0 0 0 4px rgba(244,241,234,.85)'}}><Img src={staticFile('img/vr2_obeso.jpg')} style={{width: '100%', height: '100%', objectFit: 'cover'}} /></div>
      {rev < 0.95 && <div style={{position: 'absolute', left: 0, right: 0, top: 640, textAlign: 'center', fontFamily: 'Inter', fontWeight: 900, fontSize: 300, lineHeight: '375px', color: ORANGE, opacity: 1 - rev}}>?</div>}
    </>);
  }},
  {a: T('obeso', 1) - 0.25, render: (f, at, d) => (<>
    <PhotoCard src="vr2_obeso.jpg" bg="vr2_obeso_bg.jpg" dur={d} y={620} ratio={2048 / 768} z0={1.0} z1={1.06} />
    <Tag lf={f} y={250} size={58} sub="Thunnus obesus">3 · TONNO OBESO</Tag>
    <Stamp lf={f - at(w('chiama')) + 2} txt="SI CHIAMA DAVVERO COSÌ" x={W / 2} y={1150} color={ORANGE} size={58} rot={-6} />
  </>)},
  {a: T('occhi') - 0.35, flash: true, render: (f, at) => {
    const zz = interpolate(f, [at(w('occhi')) - 4, at(w('occhi')) + 12], [0, 1], {...clamp, easing: Easing.inOut(Easing.cubic)});
    const sc = 1 + 2.4 * zz;
    const wd = 1000, hh = 375, x0 = 40, y0 = 640, ex = x0 + 0.862 * wd, ey = y0 + 0.341 * hh;
    return (<>
      <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 50%, #12306a 0%, #020814 80%)'}} />
      <div style={{position: 'absolute', left: 0, top: 0, width: W, height: 1920, transformOrigin: `${ex}px ${ey}px`, transform: `translate(${(W / 2 - ex) * zz}px, ${(860 - ey) * zz}px) scale(${sc})`}}>
        <div style={{position: 'absolute', left: x0, top: y0, width: wd, height: hh, borderRadius: 22, overflow: 'hidden'}}><Img src={staticFile('img/vr2_obeso.jpg')} style={{width: '100%', height: '100%', objectFit: 'cover'}} /></div>
      </div>
      <Tag lf={f} y={250} size={50}>TONNO OBESO</Tag>
      {zz > 0.6 && <div style={{position: 'absolute', left: W / 2 - 110, top: 860 - 110, width: 220, height: 220, borderRadius: 110, border: `8px solid ${ORANGE}`, boxShadow: '0 0 30px rgba(255,180,71,.6)', opacity: ease(f - at(w('enormi')), 0, 6), zIndex: 30}} />}
      <Big lf={f - at(w('enormi')) + 2} y={1140} size={110} color={ORANGE}>OCCHI ENORMI</Big>
      <Small lf={f - at(w('buio')) + 4} y={1230} size={44}>PER VEDERE NEL BUIO</Small>
    </>);
  }},
  {a: T('siccome') - 0.1, render: FP('tn_sub.jpg', "VIVE NELL'ACQUA FREDDA", {z0: 1.0, z1: 1.12, dim: 0.15, small: 'IN PROFONDITÀ'})},
  {a: T('carne', 2) - 0.3, flash: true, render: PC('tn_sashimi.jpg', 'vr2_sashimi_bg.jpg', 1024 / 683, 'CARNE PIÙ GRASSA', {y: 560})},
  {a: T('apprezzato') - 0.5, render: CL('tokyo2', 2, 'AMATO IN GIAPPONE', {rate: 0.8, dim: 0.2})},
  {a: T('sashimi') - 0.9, flash: true, render: CL('sashimi', 2, 'PER IL SASHIMI', {rate: 0.9, dim: 0.1})},
  // ===== LA PROMESSA =====
  {a: T('conosci') - 0.3, render: (f) => (<>
    <Navy tint="#1b4a86" />
    <Tag lf={f} y={250} size={50}>ORA CONOSCI LA FAMIGLIA</Tag>
    <SpCard lf={f} sp="rosso" n={1} x={60} y={470} wd={300} h={460} />
    <SpCard lf={f - 3} sp="gialla" n={2} x={390} y={470} wd={300} h={460} />
    <SpCard lf={f - 6} sp="obeso" n={3} x={720} y={470} wd={300} h={460} />
  </>)},
  {a: T('momento') - 0.3, flash: true, render: (f) => (<>
    <Navy tint="#3a2a10" />
    <Big lf={f} y={700} size={110} gold>LA PROMESSA</Big>
    <Progress lf={40} y={900} />
  </>)},
  {a: wa('il', w('promessa')) - 0.08, render: (f, at, d) => (<>
    <Clip src="villa" start={9} dur={d} z0={1.1} z1={1.2} dim={0.25} />
    <Shade />
    <Big lf={f + 2} y={620} size={92} gold>IL TONNO</Big>
    <Big lf={f + 2} y={740} size={92} gold>CHE VALE UNA VILLA</Big>
  </>)},
  {a: T('proprio', 2) - 0.1, flash: true, render: (f, at, d) => (<>
    <PhotoCard src="vr2_rosso.jpg" bg="vr2_rosso_bg.jpg" dur={d} y={620} ratio={ROSSO_R} z0={1.1} z1={1.22} pos="52% 50%" />
    <Crown lf={f - at(w('re', 2)) + 3} x={W / 2} y={520} size={240} />
    <Tag lf={f + 2} y={250} size={60}>È IL TONNO ROSSO</Tag>
  </>)},
  {a: T('gennaio') - 0.2, render: CL('tokyo2', 2, 'GENNAIO 2026', {rate: 0.8, dim: 0.2, small: 'TOKYO', smallT: w('tokyo'), smallColor: '#ffffff'})},
  {a: T('243') - 0.15, flash: true, render: (f) => (<>
    <AbsoluteFill><Img src={staticFile('img/vr_asta_bg.jpg')} style={{width: W, height: 1920}} /></AbsoluteFill>
    <Big lf={f + 2} y={600} size={210} gold><Count lf={f} to={243} frames={16} /> KG</Big>
    <Small lf={f + 8} y={770} size={44}>QUANTO 3 PERSONE</Small>
    <People lf={f + 10} n={3} y={880} h={260} />
  </>)},
  {a: T('venduto') - 0.2, render: PC('tn_asta.jpg', 'vr_asta_bg.jpg', 1024 / 576, "ALL'ASTA", {y: 560, size: 64, tagT: w("all'asta")})},
  {a: T('3') - 0.3, flash: true, render: (f, at) => (<>
    <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 42%, #5a4210 0%, #1a1204 60%, #050301 100%)'}} />
    <Big lf={f} y={700} size={138} gold>$ <Count lf={f} to={3000000} frames={22} />+</Big>
    <Small lf={f - at(w('dollari')) + 2} y={820} size={46} color={GOLD_L}>PIÙ DI 3 MILIONI DI DOLLARI</Small>
    <Small lf={f - at(w('dollari')) + 8} y={890} size={34} color="#cdbb92">510 MILIONI DI YEN</Small>
  </>)},
  {a: T('prezzo') - 0.25, render: (f, at, d) => (<>
    <Clip src="villa" start={14} dur={d} z0={1.05} z1={1.12} dim={0.3} />
    <Shade />
    <Big lf={f + 2} y={640} size={100} gold>1 VILLA DI LUSSO</Big>
  </>)},
  {a: T('pagato') - 0.1, flash: true, render: PC('vr2_rosso.jpg', 'vr2_rosso_bg.jpg', ROSSO_R, '= 1 SOLO PESCE', {y: 560, pos: '52% 50%', size: 60})},
  {a: T('record') - 0.35, flash: true, render: (f, at) => (<>
    <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 42%, #4a3a12 0%, #120c03 70%)'}} />
    <Seal lf={f + 3} x={W / 2} y={760} size={520} top="TOYOSU · TOKYO" main="RECORD" bottom="GENNAIO 2026" />
    <Big lf={f - at(w('storia')) + 2} y={1150} size={84} gold>IL PIÙ ALTO DELLA STORIA</Big>
  </>)},
  // ===== GIAPPONE =====
  {a: T('caso') - 0.6, render: PC('tn_tokyo.jpg', 'vr2_tokyo_bg.jpg', 768 / 1024, 'NON È UN CASO', {y: 430, wd: 640})},
  {a: T('giappone', 2) - 0.2, flash: true, render: PC('tn_zakoba.jpg', 'vr2_zakoba_bg.jpg', 1024 / 666, 'IL GIAPPONE', {y: 560, small: 'IL PAESE CHE AMA DI PIÙ IL TONNO ROSSO', smallT: w('paese')})},
  {a: wa('di', w('paese')) - 0.08, render: PC('tn_tsukiji.jpg', 'vr2_tsukiji_bg.jpg', 1024 / 768, 'TONNO ROSSO IN GIAPPONE', {y: 520, size: 50})},
  {a: T('pescato', 2) - 0.6, flash: true, render: (f, at) => (<>
    <Navy tint="#16406f" />
    <Tag lf={f} y={250} size={50}>DAI NOSTRI MARI</Tag>
    <Distance lf={f - 4} />
  </>)},
  {a: T('finisce') - 0.1, flash: true, render: PC('tn_sashimi.jpg', 'vr2_sashimi_bg.jpg', 1024 / 683, 'SULLE LORO TAVOLE', {y: 560, z0: 1.0, z1: 1.1, tagT: w('tavole')})},
  // ===== I TAGLI GIAPPONESI =====
  {a: T('giapponesi') - 0.1, render: (f) => (<>
    <Navy tint="#3a1418" />
    <Tag lf={f} y={250} size={56}>TRE PARTI</Tag>
    <Cuts f={f} on={0} />
  </>)},
  {a: T("l'akami") - 0.2, flash: true, render: (f) => (<>
    <Navy tint="#3a1418" />
    <Tag lf={f} y={250} size={56}>AKAMI</Tag>
    <Cuts f={f} on={1} />
  </>)},
  {a: T('chutoro') - 0.2, render: (f) => (<>
    <Navy tint="#3a1418" />
    <Tag lf={f} y={250} size={56}>CHUTORO</Tag>
    <Cuts f={f} on={2} />
  </>)},
  {a: T("l'otoro") - 0.2, flash: true, render: (f) => (<>
    <Navy tint="#3a1418" />
    <Tag lf={f} y={250} size={56}>OTORO</Tag>
    <Cuts f={f} on={3} />
  </>)},
  {a: T('pregiata') - 0.6, render: PC('tn_sashimi.jpg', 'vr2_sashimi_bg.jpg', 1024 / 683, 'LA PIÙ PREGIATA', {y: 560, z0: 1.1, z1: 1.25})},
  // ===== NON SI COMPRA PER GUARDARLO =====
  {a: wa('un', w('pregiata')) - 0.08, flash: true, render: CL('cut', 2, 'NON SI COMPRA PER GUARDARLO', {size: 46, dim: 0.2})},
  {a: T('gustarlo') - 0.5, render: CL('sashimi', 4, 'MA PER GUSTARLO', {rate: 0.9, dim: 0.1})},
  {a: T('quando') - 0.1, flash: true, render: PC('tn_sashimi.jpg', 'vr2_sashimi_bg.jpg', 1024 / 683, 'IN TAVOLA', {y: 560, z0: 1.0, z1: 1.1})},
  {a: T('qualità') - 0.3, render: (f) => (<>
    <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 42%, #4a3a12 0%, #120c03 70%)'}} />
    <Seal lf={f + 2} x={W / 2} y={760} size={460} top="TONNO ROSSO" main="QUALITÀ" bottom="DAMA RESERVÈE" />
    <Small lf={f + 10} y={1040} size={44} color={GOLD_L}>NON SOLO UN PESCE</Small>
  </>)},
  {a: T('assaporando') - 0.3, flash: true, render: CL('rays', 4, 'ANNI DI OCEANO', {dim: 0.2, tagT: w('oceano')})},
  {a: T('secoli') - 0.1, render: PC('tn_zakoba.jpg', 'vr2_zakoba_bg.jpg', 1024 / 666, 'SECOLI DI TRADIZIONE', {y: 560, small: 'MERCATO DEL PESCE, GIAPPONE (STAMPA ANTICA)', smallColor: '#d9c2a8'})},
  {a: wa('e', w('tradizione')) - 0.08, flash: true, render: (f) => (<>
    <PhotoCard src="vr2_rosso.jpg" bg="vr2_rosso_bg.jpg" dur={60} y={560} ratio={ROSSO_R} z0={1.0} z1={1.08} pos="52% 50%" />
    <Tag lf={f} y={250} size={50}>UNO DEI PRODOTTI</Tag>
  </>)},
  {a: T('prestigiosi') + 0.3, render: (f) => (<>
    <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 42%, #4a3a12 0%, #120c03 70%)'}} />
    <Seal lf={f + 2} x={W / 2} y={760} size={460} top="ECCELLENZA" main="PRESTIGIO" bottom="AL MONDO" />
    <Small lf={f + 6} y={1040} size={46} color={GOLD_L}>TRA I PIÙ PRESTIGIOSI AL MONDO</Small>
  </>)},
  // ===== IN CUCINA =====
  {a: wa('il', w('mondo')) - 0.08, flash: true, render: PC('vr2_rosso3.jpg', 'vr2_rosso3_bg.jpg', ROSSO3_R, 'TONNO ROSSO', {y: 520, pos: '74% 52%', z0: 1.25, z1: 1.35, small: 'DÀ IL MEGLIO DI SÉ', smallT: w('meglio')})},
  {a: T('crudo') - 0.2, render: CL('sashimi', 6, 'CRUDO', {rate: 0.9, dim: 0.1, small: 'LA VENTRESCA SI SCIOGLIE IN BOCCA', smallT: w('ventresca')})},
  {a: wa('il', w('bocca')) - 0.08, render: CL('sear', 2, 'PINNA GIALLA: SCOTTATO', {dim: 0.1, size: 50, small: 'IN PADELLA', smallT: w('padella')})},
  {a: T('mentre') - 0.1, flash: true, render: PC('vr2_obeso.jpg', 'vr2_obeso_bg.jpg', 2048 / 768, 'TONNO OBESO', {y: 640})},
  {a: T('sushi') - 0.4, render: (f, at, d) => (<>
    <PhotoCard src="tn_tartare.jpg" bg="vr2_tartare_bg.jpg" dur={d} y={430} wd={640} ratio={768 / 1024} />
    <Tag lf={f} y={250} size={56}>SUSHI E TARTARE</Tag>
  </>)},
  // ===== IL CONSIGLIO =====
  {a: T('consiglio') - 0.5, flash: true, render: CL('sashimi', 8, 'UN PICCOLO CONSIGLIO', {rate: 0.7, dim: 0.35, small: 'SE LO MANGI CRUDO', smallT: w('crudo', 2)})},
  {a: T('abbattuto') - 0.6, render: (f, at) => (<>
    <Navy tint="#0f3a4a" />
    <Tag lf={f} y={250} size={50}>SCEGLI SEMPRE</Tag>
    <Checks f={f} items={[{t: 'TONNO ABBATTUTO', at: at(w('abbattuto')) - 3}, {t: 'CONSERVATO AL FREDDO', at: at(w('freddo')) - 3}]} />
    <Small lf={f - at(w('abbattuto')) + 8} y={880} size={44} color="#9fd2ff">−20 °C PER ALMENO 24 ORE</Small>
  </>)},
  {a: T('prevedono') - 0.2, flash: true, render: (f) => (<>
    <Navy tint="#0f3a4a" />
    <Tag lf={f} y={250} size={56}>COME PREVEDONO LE REGOLE</Tag>
    <Doc lf={f + 2} title="REG. CE 853/2004" rows={['Pesce da mangiare crudo', 'Abbattuto a −20 °C', 'Per almeno 24 ore']} />
  </>)},
  {a: T('sicurezza') - 0.2, render: (f) => (<>
    <Navy tint="#0f3a4a" />
    <Seal lf={f + 2} x={W / 2} y={720} size={440} top="SICUREZZA ALIMENTARE" main="HACCP" bottom="REG. CE 853/2004" />
  </>)},
  // ===== SONDAGGIO =====
  {a: T('tu') - 0.12, render: (f, at) => (<>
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
export const TC_CUTS = SHOTS.map((s) => Math.max(0, s.a));

export const TonnoCompleto: React.FC = () => (
  <AbsoluteFill style={{backgroundColor: NAVY}}>
    {SHOTS.map((s, i) => {
      const a = Math.max(0, s.a);
      const b = i + 1 < SHOTS.length ? SHOTS[i + 1].a : TC_LOGO;
      const dur = fr(b) - fr(a);
      return (
        <Sequence key={i} from={fr(a)} durationInFrames={dur}>
          <Punch flash={s.flash}><Local a={a} dur={dur} render={s.render} /></Punch>
        </Sequence>
      );
    })}
    <Subs hide={HIDE} />
    <Brand logoAt={TC_LOGO} total={TC_TOTAL} />
    <Sequence from={fr(TC_LOGO)}>
      <Outro />
      <div style={{position: 'absolute', left: 60, right: 60, top: 1470, textAlign: 'center', fontFamily: 'Inter', fontWeight: 600, fontSize: 19, lineHeight: 1.4, color: 'rgba(233,236,241,.5)'}}>Foto iNaturalist CC BY: T. S. Jeppesen, S. Austin, D. Davesne, Z. Peterson, luluchouette, B. McCabe · Pexels</div>
    </Sequence>
  </AbsoluteFill>
);
