import React from 'react';
import {AbsoluteFill, Sequence, useCurrentFrame} from 'remotion';
import {FPS} from '../theme';
import {Outro} from '../Scenes';
import {w} from '../tonno2/S2';
import TL from '../tonno2/timeline.json';
import words from '../tonno2/words.json';
import wide from '../tonno/wide.json';
import {BLUE, GOLD, GREEN, Leather, MapSvg3, NAVY, RED, Ribbon, Rock, SeaBand, SubsMarker, loadFonts3} from './Kit3';
import {Abbatti3, Cucina3, Discesa3, Ebcd3, Gialla3, Hook3, Mappa3, Obeso3, Payoff3, Poll3, Quote3, Re3, Storia3, Tagli3, Termico3} from './Scenes3';

loadFonts3();
const fr = (s: number) => Math.round(s * FPS);
export const T3_TOTAL = TL.total;
type K = keyof typeof TL.scenes;
type SC = React.FC<{dur: number; t0: number}>;
const MAP: Record<K, SC> = {hook: Hook3, re: Re3, termico: Termico3, mappa: Mappa3, storia: Storia3, ebcd: Ebcd3, gialla: Gialla3, discesa: Discesa3, obeso: Obeso3, payoff: Payoff3, tagli: Tagli3, quote: Quote3, cucina: Cucina3, abbatti: Abbatti3, poll: Poll3};
const HIDE: [number, number][] = [[0, w('assolutamente') + 0.6], [TL.scenes.abbatti[0], TL.scenes.abbatti[1]], [TL.scenes.poll[0], 999]];
const CH: [string, string, number][] = [
  ['CAPITOLO 1 · TONNO ROSSO', RED, w('partiamo')],
  ['CAPITOLO 2 · PINNA GIALLA', '#b88700', TL.scenes.gialla[0]],
  ['CAPITOLO 3 · TONNO OBESO', BLUE, TL.scenes.discesa[0]],
  ['LA PROMESSA', GOLD, TL.scenes.payoff[0]],
  ['ROTTA PER IL GIAPPONE', '#a3201b', TL.scenes.tagli[0]],
  ['IN TAVOLA', GREEN, TL.scenes.quote[0]],
];
const Chapter: React.FC = () => {
  const f = useCurrentFrame();
  const t = f / FPS;
  if (t < CH[0][2] || t >= TL.scenes.poll[0]) return null;
  let c = CH[0];
  for (const x of CH) if (t >= x[2]) c = x;
  return <Ribbon key={c[0]} label={c[0]} color={c[1]} lf={f - fr(c[2])} />;
};

export const Tonno3: React.FC = () => (
  <AbsoluteFill style={{backgroundColor: NAVY}}>
    <Rock>
    {(Object.keys(TL.scenes) as K[]).map((k) => {
      const [a, b] = TL.scenes[k];
      const from = Math.max(0, fr(a) - 2);
      const dur = fr(b) + 12 - from;
      const C = MAP[k];
      return <Sequence key={k} from={from} durationInFrames={dur}><C dur={dur} t0={from / FPS} /></Sequence>;
    })}
    </Rock>
    <SeaBand logoAt={TL.logo} jumps={[[w('partiamo') + 0.4, 'rosso'], [TL.scenes.gialla[0] + 0.5, 'gialla'], [TL.scenes.obeso[0] + 0.5, 'obeso'], [w('record') + 0.6, 'rosso']]} />
    <Chapter />
    <SubsMarker groups={words as never} hide={HIDE} />
    <Leather logoAt={TL.logo} total={TL.total} />
    <Sequence from={fr(TL.logo) - 4}><Outro /></Sequence>
  </AbsoluteFill>
);

export const Map3World: React.FC = () => <MapSvg3 m="world" d={wide} />;
export const Map3Med: React.FC = () => <MapSvg3 m="med" d={wide} />;

// Copertina TikTok: l'apertura (titolo, timbro, tre oblò) congelata, con marchio e mare
export const Tn3Cover: React.FC = () => (
  <AbsoluteFill style={{backgroundColor: NAVY}}>
    <Sequence from={-215}>
      <Hook3 dur={2000} t0={0} />
      <SeaBand logoAt={TL.logo} />
    </Sequence>
    <Leather logoAt={TL.logo} total={TL.total} />
    <div style={{position: 'absolute', left: 0, right: 0, top: 1250, textAlign: 'center', zIndex: 66}}>
      <span style={{display: 'inline-block', padding: '16px 34px 22px', background: 'linear-gradient(180deg, rgba(10,48,88,.96), rgba(5,27,52,.96))', borderRadius: 18, border: '4px solid #d4b47a', fontFamily: 'Inter', fontWeight: 900, fontSize: 78, color: '#fff', letterSpacing: 1, boxShadow: '0 14px 30px rgba(3,15,30,.45)'}}>3 TONNI, <span style={{color: '#FFB447'}}>3 SEGRETI</span></span>
    </div>
  </AbsoluteFill>
);
