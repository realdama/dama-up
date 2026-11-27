import React from 'react';
import {AbsoluteFill, Sequence} from 'remotion';
import {FPS} from '../theme';
import {Outro} from '../Scenes';
import {w} from '../tonno2/S2';
import TL from '../tonno2/timeline.json';
import words from '../tonno2/words.json';
import wide from '../tonno/wide.json';
import {Brand, FadeIn, Footage, Head, LightSweep, MapSvg4, NAVY, Pill, Shade, ShadeLive, Subs4, loadFonts4} from './Kit4';
import {Abbatti4, Cucina4, Discesa4, Ebcd4, Gialla4, Hook4, Mappa4, Obeso4, Payoff4, Poll4, Quote4, Re4, Storia4, Tagli4, Termico4, Trip, wa} from './Scenes4';

// "La famiglia del tonno" — versione DOCUMENTARIO PREMIUM (video reali, tipografia editoriale, esempi e grafici)
loadFonts4();
const fr = (s: number) => Math.round(s * FPS);
export const T4_TOTAL = TL.total;
type K = keyof typeof TL.scenes;
type SC = React.FC<{dur: number; t0: number}>;
const MAP: Record<K, SC> = {hook: Hook4, re: Re4, termico: Termico4, mappa: Mappa4, storia: Storia4, ebcd: Ebcd4, gialla: Gialla4, discesa: Discesa4, obeso: Obeso4, payoff: Payoff4, tagli: Tagli4, quote: Quote4, cucina: Cucina4, abbatti: Abbatti4, poll: Poll4};
const HIDE: [number, number][] = [[0, w('assolutamente') + 0.6], [wa('se', w('consiglio')) - 0.02, TL.scenes.abbatti[1]], [TL.scenes.poll[0], 999]];

export const Tonno4: React.FC = () => (
  <AbsoluteFill style={{backgroundColor: NAVY}}>
    {(Object.keys(TL.scenes) as K[]).map((k, i) => {
      const [a, b] = TL.scenes[k];
      const from = i === 0 ? 0 : fr(a) - 6;
      const dur = (k === 'poll' ? fr(TL.logo) + 14 : fr(b) + 6) - from;
      const C = MAP[k];
      return (
        <Sequence key={k} from={from} durationInFrames={dur}>
          {i === 0 ? <C dur={dur} t0={from / FPS} /> : <FadeIn frames={10} zoom={false}><C dur={dur} t0={from / FPS} /></FadeIn>}
        </Sequence>
      );
    })}
    <Shade />
    <LightSweep times={[w('partiamo'), w('incontriamo'), w('obeso'), w('gennaio')]} />
    <Subs4 groups={words as never} hide={HIDE} />
    <Brand logoAt={TL.logo} total={TL.total} />
    <Sequence from={fr(TL.logo) - 4}><FadeIn frames={8} zoom={false}><AbsoluteFill style={{backgroundColor: NAVY}} /><Outro /></FadeIn></Sequence>
  </AbsoluteFill>
);
export const Map4World: React.FC = () => <MapSvg4 m="world" d={wide} />;
export const Map4Med: React.FC = () => <MapSvg4 m="med" d={wide} />;
export const Shade4Still: React.FC = () => <ShadeLive />;
// Copertina TikTok della versione premium
export const Tn4Cover: React.FC = () => (
  <AbsoluteFill style={{backgroundColor: NAVY}}>
    <Sequence from={-150}><Footage src="rays" dur={400} dim={0.45} /></Sequence>
    <Shade />
    <Head lf={100} y={236} size={104} align="center" lines={['Il tonno è', 'tutto uguale?']} />
    <Trip lf={100} y={530} h={720} />
    <Pill lf={100} y={1300} align="center" size={38}>3 TONNI · 3 SEGRETI</Pill>
    <Brand logoAt={999} total={999} />
  </AbsoluteFill>
);
