import React from 'react';
import {AbsoluteFill, Sequence} from 'remotion';
import {C, FPS, loadFonts} from '../theme';
import {Header, Progress, Subs} from '../Overlay';
import {Outro} from '../Scenes';
import {Swooshes} from '../tonno/ScenesB';
import {LightLeak, Abbattitore, Can, Card2, Cucina2, Discesa, Ebcd, Hook2, Mappa2, Payoff, Poll2, Quote, Re2, Storia2, Tagli, Termico, w} from './S2';
import TL from './timeline.json';
import words from './words.json';

loadFonts();
const fr = (s: number) => Math.round(s * FPS);
export const T2_TOTAL = TL.total;
type K = keyof typeof TL.scenes;
const S: React.FC<{k: K; render: (dur: number, t0: number) => React.ReactNode}> = ({k, render}) => {
  const [a, b] = TL.scenes[k];
  const from = Math.max(0, fr(a) - 5);
  const dur = fr(b) + 6 - from;
  return <Sequence from={from} durationInFrames={dur}>{render(dur, from / FPS)}</Sequence>;
};
const cuts = Object.values(TL.scenes).map((x) => x[0]).slice(1);
const HIDE: [number, number][] = [[0, w('assolutamente') + 0.6], [TL.scenes.abbatti[0], TL.scenes.abbatti[1]], [TL.scenes.poll[0], 999]];

export const Tonno2: React.FC = () => (
  <AbsoluteFill style={{backgroundColor: C.navyDeep}}>
    <S k="hook" render={(d, t) => <Hook2 dur={d} t0={t} />} />
    <S k="re" render={(d, t) => <Re2 dur={d} t0={t} />} />
    <S k="termico" render={(d, t) => <Termico dur={d} t0={t} />} />
    <S k="mappa" render={(d, t) => <Mappa2 dur={d} t0={t} />} />
    <S k="storia" render={(d, t) => <Storia2 dur={d} t0={t} />} />
    <S k="ebcd" render={(d, t) => <Ebcd dur={d} t0={t} />} />
    <S k="gialla" render={(d, t) => <Card2 dur={d} t0={t} s="gialla" photo="tn_gialla" pos="78% 45%" rows={[['IL PIÙ PICCOLO', w('piccolo')], ['PINNE GIALLE', w('pinne')], ['CARNE CHIARA E MAGRA', w('magra')]]} extra={(f, at) => <Can lf={f - at(w('scatole'))} />} />} />
    <S k="discesa" render={(d, t) => <Discesa dur={d} t0={t} />} />
    <S k="obeso" render={(d, t) => <Card2 dur={d} t0={t} s="obeso" photo="tn_obeso" pos="50% 50%" rows={[['OCCHI ENORMI', w('occhi')], ['CARNE PIÙ GRASSA', w('grassa')], ['IN GIAPPONE: SASHIMI', w('giappone')]]} />} />
    <S k="payoff" render={(d, t) => <Payoff dur={d} t0={t} />} />
    <S k="tagli" render={(d, t) => <Tagli dur={d} t0={t} />} />
    <S k="quote" render={(d, t) => <Quote dur={d} t0={t} />} />
    <S k="cucina" render={(d, t) => <Cucina2 dur={d} t0={t} />} />
    <S k="abbatti" render={(d, t) => <Abbattitore dur={d} t0={t} />} />
    <LightLeak />
    <Swooshes times={cuts} />
    <Subs groups={words as never} hide={HIDE} />
    <S k="poll" render={(d, t) => <Poll2 dur={d + 10} t0={t} />} />
    <Header logoAt={TL.logo} />
    <Progress total={TL.total} />
    <Sequence from={fr(TL.logo) - 4}><Outro /></Sequence>
  </AbsoluteFill>
);
