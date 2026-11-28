import React from 'react';
import {AbsoluteFill, Easing, Img, interpolate, Sequence, staticFile, useCurrentFrame} from 'remotion';
import {FPS, W} from '../theme';
import {Outro} from '../Scenes';
import {Brand, Count, GOLD_L, NAVY, ORANGE, Shade, clamp, ease, loadFonts4, sp} from '../tonno4/Kit4';
import {Person} from '../tonno/Kit';
import {Tuna} from '../tonno/Tuna';
import {Big, CREAM, Clip, Crown, Local, Navy, People, Photo, PhotoCard, Punch, Shot, Small, SpCard, Stamp, Tag} from '../viral/Viral';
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

const SHOTS: Shot[] = [
  // 0 · gancio
  {a: 0, flash: true, render: (f, at, d) => (<>
    <Clip src="cut" start={7.5} dur={d} z0={1.05} z1={1.18} dim={0.15} />
    <Shade />
    <Big lf={f} y={560} size={150}>IL TONNO</Big>
    <Big lf={f - at(w('tutto'))} y={760} size={118} color={ORANGE}>È TUTTO UGUALE?</Big>
  </>)},
  // 1 · tre tonni: "=" che diventa "≠", timbro NO!
  {a: w('uguale') + 0.6, render: (f, at) => (<>
    <Navy />
    <SpCard lf={f} sp="rosso" x={70} y={300} wd={940} h={300} />
    <SpCard lf={f - 3} sp="gialla" x={70} y={660} wd={940} h={300} />
    <SpCard lf={f - 6} sp="obeso" x={70} y={1020} wd={940} h={300} />
    {[630, 990].map((y, i) => <div key={i} style={{position: 'absolute', left: 0, right: 0, top: y - 40, textAlign: 'center', fontFamily: 'Inter', fontWeight: 900, fontSize: 90, color: '#fff', zIndex: 30, opacity: ease(f - 6, 0, 5)}}>{f >= at(w('assolutamente')) ? '≠' : '='}</div>)}
    <Stamp lf={f - at(w('no'))} txt="NO!" x={W / 2} y={810} size={190} />
  </>)},
  // 2 · la famiglia: 3 specie, una per parola
  {a: T('oggi'), flash: true, render: (f, at) => (<>
    <Navy tint="#1b4a86" />
    <Tag lf={f} y={250} size={50}>LA FAMIGLIA DEL TONNO</Tag>
    <SpCard lf={f} sp="rosso" n={1} x={70} y={390} wd={940} h={290} pulse={f - at(w('tre'))} />
    <SpCard lf={f - 4} sp="gialla" n={2} x={70} y={705} wd={940} h={290} pulse={f - at(w('tonni'))} />
    <SpCard lf={f - 8} sp="obeso" n={3} x={70} y={1020} wd={940} h={290} pulse={f - at(w('diversi'))} />
  </>)},
  // 3 · ognuno con i suoi segreti
  {a: T('ognuno'), render: (f) => (<>
    <Navy tint="#2a1f5a" />
    <Tag lf={f} y={250} size={54}>OGNUNO HA I SUOI SEGRETI</Tag>
    <SpCard lf={f} sp="rosso" x={60} y={520} wd={300} h={460} />
    <SpCard lf={f - 3} sp="gialla" x={390} y={520} wd={300} h={460} />
    <SpCard lf={f - 6} sp="obeso" x={720} y={520} wd={300} h={460} />
  </>)},
  // 4 · uno di loro costa...
  {a: T('uno'), render: (f) => (<>
    <Navy tint="#3a2a10" />
    <Tag lf={f} y={250} size={56}>UNO COSTA PIÙ DI...</Tag>
    <SpCard lf={99} sp="rosso" x={70} y={390} wd={940} h={290} q dimmed />
    <SpCard lf={99} sp="gialla" x={70} y={705} wd={940} h={290} q dimmed />
    <SpCard lf={99} sp="obeso" x={70} y={1020} wd={940} h={290} q dimmed />
  </>)},
  // 5 · ...una villa con la piscina
  {a: T('villa'), flash: true, render: (f) => (<>
    <Clip src="villa" start={4} dur={60} z0={1.05} z1={1.15} dim={0.12} />
    <Shade />
    <Tag lf={f} y={250} size={56}>UNA VILLA CON PISCINA</Tag>
  </>)},
  // 6 · resta fino alla fine per scoprire quale
  {a: T('quindi'), flash: true, render: (f, at) => (<>
    <Navy tint="#3a2a10" />
    <Tag lf={f - at(w('fino')) + 4} y={250} size={56}>RESTA FINO ALLA FINE</Tag>
    <SpCard lf={f} sp="rosso" x={60} y={460} wd={300} h={430} q dimmed />
    <SpCard lf={f - 3} sp="gialla" x={390} y={460} wd={300} h={430} q dimmed />
    <SpCard lf={f - 6} sp="obeso" x={720} y={460} wd={300} h={430} q dimmed />
    <Progress lf={f - at(w('fine')) + 2} y={960} />
    <Small lf={f - at(w('scoprire')) + 2} y={1040} size={46} color={GOLD_L}>PER SCOPRIRE QUALE</Small>
  </>)},
  // 7 · il capofamiglia: tonno rosso vero
  {a: T('partiamo'), flash: true, render: (f, at, d) => (<>
    <PhotoCard src="vr2_rosso.jpg" bg="vr2_rosso_bg.jpg" dur={d} y={540} ratio={1772 / 1014} pos="52% 50%" />
    <Tag lf={f} y={250} size={54} sub="Thunnus thynnus">1 · TONNO ROSSO</Tag>
  </>)},
  // 8 · il re del mare
  {a: T('considerato'), render: (f, at, d) => (<>
    <PhotoCard src="vr2_rosso3.jpg" bg="vr2_rosso3_bg.jpg" dur={d} y={430} wd={900} ratio={2048 / 1365} z0={1.3} z1={1.45} pos="74% 52%" />
    <Crown lf={f - at(w('re')) + 2} x={W / 2} y={400} size={240} />
    <Big lf={f - at(w('re'))} y={1150} size={116} gold>IL RE DEL MARE</Big>
  </>)},
  // 9 · più di 3 metri (persona 1,75 m)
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
  // 10 · più di 600 kg = 8 persone
  {a: T('pesa'), flash: true, render: (f, at) => (<>
    <Navy tint="#4a2a12" />
    <Big lf={f} y={560} size={200} gold><Count lf={f - 2} to={600} frames={18} /> KG</Big>
    <Small lf={f - at(w('600')) + 4} y={720} size={44}>COME 8 PERSONE</Small>
    <People lf={f - at(w('600')) + 6} n={8} y={850} h={190} />
  </>)},
  // 11 · fino a 40 anni
  {a: T('vivere'), render: (f, at, d) => (<>
    <Clip src="rays" start={2} dur={d} dim={0.35} />
    <Shade />
    <Big lf={f + 2} y={560} size={90}>FINO A</Big>
    <Big lf={f - at(w('40')) + 6} y={760} size={240} gold><Count lf={f - at(w('40')) + 6} to={40} frames={14} /></Big>
    <Big lf={f - at(w('40')) + 8} y={950} size={90}>ANNI DI VITA</Big>
  </>)},
  // 12 · il superpotere: tonno rosso vero sott'acqua (Mediterraneo)
  {a: T('superpotere') - 0.6, flash: true, render: (f, at, d) => (<>
    <Photo src="vr2_rosso_sub.jpg" dur={d} z0={1.0} z1={1.12} dim={0.05} pos="58% 45%" />
    <Shade />
    <Tag lf={f - at(w('superpotere')) + 4} y={250} size={64}>SUPERPOTERE</Tag>
  </>)},
  // 13 · sangue caldo: termocamera (esempio)
  {a: T('pochi') - 0.3, render: (f, at) => {
    const heat = ease(f - at(w('sangue')), 0, 16);
    return (<>
      <AbsoluteFill style={{background: 'linear-gradient(180deg,#0a1f55,#06123a)'}} />
      <Tag lf={f} y={250} size={50}>TERMOCAMERA · ESEMPIO</Tag>
      <div style={{position: 'absolute', left: 90, top: 620}}><Tuna sp="rosso" w={900} f={f} /></div>
      <div style={{position: 'absolute', left: 90, top: 620, opacity: heat, filter: 'hue-rotate(-200deg) saturate(2.5) brightness(1.25)'}}><Tuna sp="rosso" w={900} f={f} glow="rgba(255,120,40,.7)" /></div>
      <Big lf={f - at(w('sangue'))} y={1130} size={130} color="#ff8a3d">SANGUE CALDO</Big>
      <Small lf={f - at(w('dell\'acqua')) - 2} y={1215} size={40} color={GOLD_L}>FINO A +21 °C RISPETTO ALL'ACQUA</Small>
    </>);
  }},
];

export const ANTEPRIMA_FINE = wa('il', w('caldo')) - 0.05; // fine anteprima: subito dopo "sangue caldo"
const HIDE: [number, number][] = [[0, w('assolutamente') - 0.05]];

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
    <Sequence from={fr(TC_LOGO)}><Outro /></Sequence>
  </AbsoluteFill>
);
export const TC_CUTS = SHOTS.map((s) => Math.max(0, s.a));
