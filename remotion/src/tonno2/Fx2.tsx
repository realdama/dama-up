import React from 'react';
import {AbsoluteFill, interpolate, Easing, spring, useCurrentFrame} from 'remotion';
import {FPS, H, W} from '../theme';
import {TC} from '../tonno/Tuna';

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

// ---------- Sottotitoli "evidenziatore": parola attiva su striscia colorata (colore del capitolo) ----------
type Wd = {t: string; s: number; e: number};
export const SubsHL: React.FC<{groups: Wd[][]; hide: [number, number][]; color: (t: number) => string}> = ({groups, hide, color}) => {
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
  const fs = Math.min(86, 640 / (len * 0.68 + g.length * 0.9));
  const f = frame - Math.round((g[0].s - 0.03) * FPS);
  const pop = spring({frame: f, fps: FPS, config: {damping: 12, stiffness: 240, mass: 0.6}});
  const c = color(t);
  return (
    <div style={{position: 'absolute', top: 1400 - fs / 2, width: '100%', textAlign: 'center', transform: `translateY(${(1 - pop) * 24}px)`, opacity: Math.min(1, pop * 1.4)}}>
      {g.map((w, i) => {
        const active = t >= w.s - 0.03 && (t < w.e + 0.08 || i === g.length - 1);
        const k = spring({frame: frame - Math.round((w.s - 0.03) * FPS), fps: FPS, config: {damping: 14, stiffness: 260}});
        return (
          <span key={i} style={{position: 'relative', display: 'inline-block', margin: '0 0.12em', padding: '0.06em 0.18em 0.1em', fontFamily: 'Inter', fontWeight: 900, fontSize: fs, lineHeight: 1, color: active ? '#0b1222' : '#ffffff', textShadow: active ? 'none' : '0 4px 0 rgba(0,0,0,.55), 0 10px 28px rgba(0,0,0,.6)'}}>
            {active && <span style={{position: 'absolute', inset: 0, background: c, borderRadius: fs * 0.16, transform: `scale(${0.9 + 0.1 * Math.min(1, k)}) rotate(-2deg)`, boxShadow: `0 8px 26px ${c}88`, zIndex: -1}} />}
            {w.t}
          </span>
        );
      })}
    </div>
  );
};

// ---------- Transizione "onda": il mare sale e scopre la scena successiva ----------
export const WaveWipes: React.FC<{times: number[]}> = ({times}) => {
  const frame = useCurrentFrame();
  return (
    <>
      {times.map((tm, i) => {
        const lf = frame - (Math.round(tm * FPS) - 9);
        if (lf < 0 || lf > 18) return null;
        const p = interpolate(lf, [0, 18], [0, 1], {easing: Easing.inOut(Easing.cubic)});
        const top = interpolate(p, [0, 0.5, 1], [H + 200, -100, -H - 300]);
        const wave = (y0: number, amp: number, ph: number) => {
          let d = `M0 ${y0}`;
          for (let x = 0; x <= W; x += 30) d += ` L${x} ${y0 + Math.sin(x / 90 + ph + lf / 2) * amp}`;
          return d + ` L${W} ${y0 + H + 400} L0 ${y0 + H + 400} Z`;
        };
        return (
          <AbsoluteFill key={i} style={{pointerEvents: 'none'}}>
            <svg width={W} height={H} style={{position: 'absolute'}}>
              <path d={wave(top + 60, 26, 1.3)} fill="#7fd6ff" opacity={0.55} />
              <path d={wave(top, 34, 0)} fill="#0e3d6e" />
              <path d={wave(top, 34, 0)} fill="none" stroke="#e8f8ff" strokeWidth={6} opacity={0.8} transform="translate(0 4)" />
            </svg>
            {new Array(14).fill(0).map((_, k) => (
              <div key={k} style={{position: 'absolute', left: (k * 83) % W, top: top + 80 + ((k * 137) % 400) - lf * 6, width: 14 + (k % 4) * 8, height: 14 + (k % 4) * 8, borderRadius: '50%', border: '2px solid rgba(230,248,255,.8)'}} />
            ))}
          </AbsoluteFill>
        );
      })}
    </>
  );
};

// ---------- Barra capitoli: rosso → pinna gialla → obeso → il re ----------
export const Chapters: React.FC<{marks: [string, string, number][]; from: number; to: number}> = ({marks, from, to}) => {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  if (t < from || t > to) return null;
  const o = interpolate(t, [from, from + 0.5, to - 0.5, to], [0, 1, 1, 0], clamp);
  let cur = 0;
  marks.forEach((m, i) => { if (t >= m[2]) cur = i; });
  return (
    <div style={{position: 'absolute', top: 214, width: '100%', display: 'flex', justifyContent: 'center', gap: 10, opacity: o}}>
      {marks.map(([lab, col], i) => (
        <div key={lab} style={{display: 'flex', alignItems: 'center', gap: 8, padding: '6px 14px', borderRadius: 30, background: i === cur ? col : 'rgba(5,10,22,.55)', border: `2px solid ${i === cur ? '#fff' : 'rgba(255,255,255,.25)'}`, transform: `scale(${i === cur ? 1.08 : 0.92})`, fontFamily: 'Inter', fontWeight: 900, fontSize: 22, letterSpacing: 1, color: i === cur ? (col === TC.gialla ? '#0b1222' : '#fff') : 'rgba(255,255,255,.6)'}}>
          {lab}
        </div>
      ))}
    </div>
  );
};

// ---------- Luce subacquea (caustiche) ----------
export const Caustics: React.FC<{opacity?: number}> = ({opacity = 0.18}) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{pointerEvents: 'none', mixBlendMode: 'screen', opacity}}>
      {new Array(7).fill(0).map((_, i) => (
        <div key={i} style={{position: 'absolute', left: ((i * 191 + f * (1.2 + i * 0.3)) % (W + 400)) - 200, top: ((i * 313 + f * 0.8) % (H + 400)) - 200, width: 380 + i * 40, height: 120 + i * 20, borderRadius: '50%', transform: `rotate(${20 + i * 25 + Math.sin(f / 40 + i) * 15}deg)`, background: 'radial-gradient(ellipse, rgba(200,240,255,.9), rgba(200,240,255,0) 70%)'}} />
      ))}
    </AbsoluteFill>
  );
};

// ---------- Colpo di camera (zoom breve) sui momenti chiave ----------
export const usePunch = (times: number[]) => {
  const frame = useCurrentFrame();
  let s = 1;
  for (const tm of times) {
    const lf = frame - Math.round(tm * FPS);
    if (lf >= 0 && lf < 14) s = Math.max(s, 1 + 0.045 * Math.sin((lf / 14) * Math.PI));
  }
  return s;
};
