// Struttura comune degli episodi: inquadrature agganciate alle PAROLE, marchio, sottotitoli, distintivo, logo finale.
import React from 'react';
import {AbsoluteFill, interpolate, Sequence, useCurrentFrame} from 'remotion';
import {FPS, W} from '../theme';
import {Brand} from '../tonno4/Kit4';
import {Outro} from '../Scenes';
import {Credits, EpBadge, ORANGE, Sez, SezCtx, clamp, sp} from './Kit5';

export type Wd = {w: string; t: string; s: number; e: number};
export type ShotFn = (f: number, at: (t: number) => number, d: number) => React.ReactNode;
export type Shot = {a: number; render: ShotFn; flash?: boolean};
export const fr = (s: number) => Math.round(s * FPS);

export const parole = (P: Wd[]) => {
  const w = (word: string, n = 1): number => {
    const m = P.filter((x) => x.w === word);
    if (!m[n - 1]) throw new Error(`parola mancante: ${word} #${n}`);
    return m[n - 1].s;
  };
  const wa = (word: string, t: number): number => {
    const x = P.find((y) => y.w === word && y.s >= t);
    if (!x) throw new Error(`parola mancante dopo ${t}: ${word}`);
    return x.s;
  };
  return {w, wa, T: (word: string, n = 1) => w(word, n) - 0.08};
};

const Subs: React.FC<{G: {t: string; s: number; e: number}[][]; hide: [number, number][]}> = ({G, hide}) => {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  if (hide.some(([a, b]) => t >= a && t < b)) return null;
  let gi = -1;
  for (let i = 0; i < G.length; i++) {
    const next = G[i + 1];
    const endT = next ? Math.min(next[0].s, G[i][G[i].length - 1].e + 0.4) : G[i][G[i].length - 1].e + 0.4;
    if (t >= G[i][0].s - 0.03 && t < endT) gi = i;
  }
  if (gi < 0) return null;
  const g = G[gi];
  const mg = (s: string) => 0.3 + 0.05 * s.length;
  const em = g.reduce((a, x) => a + x.t.length * 0.74 + 2 * mg(x.t), 0);
  const fs = Math.min(106, 990 / em);
  const pop = sp(frame - Math.round((g[0].s - 0.03) * FPS), 13, 300);
  return (
    <div style={{position: 'absolute', top: 1400 - fs / 2, left: 30, right: 30, textAlign: 'center', whiteSpace: 'nowrap', zIndex: 65, transform: `scale(${0.86 + 0.14 * Math.min(1, pop)})`, opacity: Math.min(1, pop * 2)}}>
      {g.map((x, i) => {
        const active = t >= x.s - 0.03 && (t < x.e + 0.08 || i === g.length - 1);
        const k = interpolate(frame - Math.round((x.s - 0.03) * FPS), [0, 4], [0, 1], clamp);
        return <span key={i} style={{display: 'inline-block', margin: `0 ${mg(x.t)}em`, fontFamily: 'Inter', fontWeight: 900, fontSize: fs, lineHeight: 1.08, color: active ? ORANGE : '#fff', transform: active ? `scale(${1 + 0.15 * k})` : undefined, textShadow: '0 0 3px rgba(0,0,0,.55), 0 5px 0 rgba(0,0,0,.5), 0 8px 18px rgba(0,0,0,.65)'}}>{x.t}</span>;
      })}
    </div>
  );
};

// transizione a scia diagonale nel colore della specie (come in "Rosso o viola?")
const Scia: React.FC = () => {
  const f = useCurrentFrame();
  const sez = React.useContext(SezCtx);
  if (!sez || f > 10) return null;
  const x = interpolate(f, [0, 10], [-1500, 1700], clamp);
  const o = interpolate(f, [0, 2, 8, 10], [0, 1, 1, 0], clamp);
  return (
    <AbsoluteFill style={{zIndex: 60, pointerEvents: 'none', opacity: o}}>
      <div style={{position: 'absolute', top: -400, left: x, width: 260, height: 2800, background: sez.col, transform: 'rotate(18deg)', boxShadow: `0 0 80px ${sez.col}`}} />
      <div style={{position: 'absolute', top: -400, left: x - 170, width: 90, height: 2800, background: 'rgba(255,255,255,.85)', transform: 'rotate(18deg)'}} />
      <div style={{position: 'absolute', top: -400, left: x + 300, width: 50, height: 2800, background: ORANGE, transform: 'rotate(18deg)', opacity: 0.85}} />
    </AbsoluteFill>
  );
};

const SezRoot: React.FC<{sez?: Sez[]; children: React.ReactNode}> = ({sez, children}) => {
  const t = useCurrentFrame() / FPS;
  const cur = sez ? [...sez].reverse().find((s) => t >= s.t - 1e-3) ?? null : null;
  return <SezCtx.Provider value={cur}>{children}</SezCtx.Provider>;
};

const Flash: React.FC = () => {
  const f = useCurrentFrame();
  const o = interpolate(f, [0, 1, 5], [0.55, 0.35, 0], clamp);
  return o > 0 ? <AbsoluteFill style={{background: '#e9f6ff', opacity: o, zIndex: 60}} /> : null;
};

// ingresso di ogni inquadratura: piccolo "punch" di zoom (taglio netto, ritmo da TikTok)
const Punch: React.FC<{children: React.ReactNode}> = ({children}) => {
  const f = useCurrentFrame();
  const s = interpolate(f, [0, 6], [1.06, 1], clamp);
  return <AbsoluteFill style={{transform: `scale(${s})`}}>{children}</AbsoluteFill>;
};

export const Episodio: React.FC<{shots: Shot[]; G: {t: string; s: number; e: number}[][]; hide: [number, number][]; logoAt: number; total: number; n: number; title: string; extra?: React.ReactNode; credits?: string; sez?: Sez[]}> = ({shots, G, hide, logoAt, total, n, title, extra, credits, sez}) => (
  <SezRoot sez={sez}>
  <AbsoluteFill style={{background: '#020a16', overflow: 'hidden', width: W}}>
    {shots.map((s, i) => {
      const from = fr(s.a);
      const to = i + 1 < shots.length ? fr(shots[i + 1].a) : fr(logoAt);
      if (to <= from) return null;
      const at = (t: number) => fr(t) - from;
      return (
        <Sequence key={i} from={from} durationInFrames={to - from} layout="none">
          <Punch><ShotView fn={s.render} at={at} d={to - from} /></Punch>
          {s.flash && (sez ? <Scia /> : <Flash />)}
        </Sequence>
      );
    })}
    {extra}
    <Brand logoAt={logoAt} total={total} />
    <Subs G={G} hide={hide} />
    <Sequence from={fr(logoAt)} layout="none"><Outro /></Sequence>
    {credits && <Sequence from={fr(logoAt) + 10} layout="none"><Credits lf={20} text={credits} /></Sequence>}
  </AbsoluteFill>
  </SezRoot>
);

const ShotView: React.FC<{fn: ShotFn; at: (t: number) => number; d: number}> = ({fn, at, d}) => {
  const f = useCurrentFrame();
  return <>{fn(f, at, d)}</>;
};
