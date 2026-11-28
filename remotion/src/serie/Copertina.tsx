// Copertine dei 3 video (Still 1080x1920): foto reale + titolo grande + tonno 3D, marchio in alto.
import React from 'react';
import {AbsoluteFill, Img, staticFile} from 'remotion';
import {Brand} from '../tonno4/Kit4';
import {GOLD_L} from './Kit5';

const extrude = (c: string, n = 9) => Array.from({length: n}).map((_, i) => `0px ${i + 1}px 0 ${c}`).join(', ') + ', 0 22px 30px rgba(0,0,0,.55)';
const DATI: Record<number, {foto: string; a: string; b: string; sp: 'rosso' | 'gialla' | 'obeso'; pos?: string}> = {
  1: {foto: 'vr2_rosso.jpg', a: 'IL TONNO', b: 'È TUTTO UGUALE?', sp: 'rosso', pos: '60% 50%'},
  2: {foto: 'tn_gialla_mare.jpg', a: 'IL TONNO', b: 'CHE MANGI DI PIÙ', sp: 'gialla'},
  3: {foto: 'serie/toyosu.jpg', a: '3 MILIONI DI $', b: 'PER UN SOLO TONNO', sp: 'rosso'},
};

export const Copertina: React.FC<{n: number}> = ({n}) => {
  const d = DATI[n];
  return (
    <AbsoluteFill style={{background: '#020a16'}}>
      <Img src={staticFile(`img/${d.foto}`)} style={{width: 1080, height: 1920, objectFit: 'cover', objectPosition: d.pos ?? '50% 50%', transform: 'scale(1.12)'}} />
      <AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(2,10,22,.55) 0%, rgba(2,10,22,.15) 35%, rgba(2,10,22,.75) 100%)'}} />
      <div style={{position: 'absolute', left: 0, right: 0, top: 560, textAlign: 'center', fontFamily: 'Inter', fontWeight: 900, fontSize: 150, color: '#fff', textShadow: extrude('#3a5f86'), lineHeight: 1}}>{d.a}</div>
      <div style={{position: 'absolute', left: 0, right: 0, top: 740, textAlign: 'center', fontFamily: 'Inter', fontWeight: 900, fontSize: Math.min(112, 960 / (d.b.length * 0.62)), color: GOLD_L, textShadow: extrude('#8a5d1c'), lineHeight: 1}}>{d.b}</div>
      <Img src={staticFile(`s3d/${d.sp}_side.png`)} style={{position: 'absolute', left: 0, top: 1060, width: 1080, height: 640}} />
      <Brand logoAt={999} total={1} />
    </AbsoluteFill>
  );
};
