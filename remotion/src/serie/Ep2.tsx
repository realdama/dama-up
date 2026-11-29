// EPISODIO 2 — "Il cugino tropicale": pinna gialla (il più comune) e tonno obeso (il più misterioso).
import React from 'react';
import {AbsoluteFill} from 'remotion';
import {W} from '../theme';
import {GlobeMap, Bars3D, C_GIALLA, C_OBESO, C_ROSSO, Card3D, Depth, FullPhoto, GOLD_L, Map3D, NextEp, OceanBack, Small, Big3D, Tag, Tuna, ease, sp} from './Kit5';
import {Episodio, Shot, Wd, parole} from './Episodio';
import {Famiglia, Gancio3, Identikit, Team3, TimbroSolo, Timbri} from './Speciale';

import P from './ep2_parole.json';
import G from './ep2_gruppi.json';

const {w, wa, T} = parole(P as Wd[]);
const MED = {cx: 650, cy: -4650, w: 4200};
const LAST = (P as Wd[])[(P as Wd[]).length - 1].e;
export const E2_NEXT = LAST + 0.35;
export const E2_LOGO = E2_NEXT;
export const E2_TOTAL = E2_LOGO + 2.5;

// tranci a confronto (cubi 3D di carne, colori indicativi)
const Meat: React.FC<{lf: number; items: {label: string; col: string; fat?: boolean}[]; note: string}> = ({lf, items, note}) => (
  <div style={{position: 'absolute', left: 0, top: 560, width: W, zIndex: 25}}>
    <div style={{display: 'flex', justifyContent: 'center', gap: 70}}>
      {items.map((it, i) => {
        const k = sp(lf - 6 * i, 13, 180);
        return (
          <div key={i} style={{textAlign: 'center', transform: `translateY(${(1 - Math.min(1, k)) * 300}px)`, opacity: Math.min(1, (lf - 6 * i) / 5)}}>
            <div style={{position: 'relative', width: 320, height: 260, margin: '0 auto'}}>
              <div style={{position: 'absolute', left: 0, top: 50, width: 260, height: 200, background: it.col, borderRadius: 8, boxShadow: 'inset 0 -16px 0 rgba(0,0,0,.18)',
                backgroundImage: it.fat ? 'repeating-linear-gradient(160deg, rgba(255,235,235,.55) 0 6px, transparent 6px 26px)' : undefined}} />
              <div style={{position: 'absolute', left: 30, top: 20, width: 260, height: 30, background: it.col, filter: 'brightness(1.25)', transform: 'skewX(-45deg)', transformOrigin: 'bottom left'}} />
              <div style={{position: 'absolute', left: 260, top: 20, width: 30, height: 200, background: it.col, filter: 'brightness(.7)', transform: 'skewY(-45deg)', transformOrigin: 'top left'}} />
            </div>
            <div style={{marginTop: 18, fontFamily: 'Inter', fontWeight: 900, fontSize: 40, color: '#fff'}}>{it.label}</div>
          </div>
        );
      })}
    </div>
    <div style={{marginTop: 30, textAlign: 'center', fontFamily: 'Inter', fontWeight: 600, fontSize: 24, color: '#9fb3c9'}}>{note}</div>
  </div>
);

const SHOTS: Shot[] = [
  // GANCIO: foto vera + domanda
  {a: 0, render: (f) => (<>
    <FullPhoto lf={f} src="serie/gialla_superficie.jpg" dim={0.15} z={[1.1, 1.22]} dur={45} />
    <Big3D lf={f} y={620} size={120} gold>IL TONNO</Big3D>
    <Big3D lf={f - 4} y={790} size={104}>CHE MANGI DI PIÙ</Big3D>
  </>)},
  {a: T('andiamo') - 0.3, flash: true, render: (f, at) => (<>
    <Map3D f={f} at={at} camA={MED} camB={{cx: -2000, cy: -2600, w: 15000}} zA={0} zB={at(w('tropicali')) + 8} tropics={ease(f - at(w('tropicali')), 0, 12)} />
    <Tag lf={f}>MARI TROPICALI</Tag>
  </>)},
  {a: T('incontriamo'), render: (f, at) => (<>
    <OceanBack />
    <Tag lf={f}>IL CUGINO DEL TONNO ROSSO</Tag>
    <Card3D lf={f} src="serie/rosso_linguadoca.jpg" y={420} h={360} pos="50% 48%" cap="Tonno rosso" />
    <Card3D lf={f - 6} src="vr2_gialla.jpg" y={870} h={360} pos="50% 50%" cap="Tonno pinna gialla" />
  </>)},
  // IDENTIKIT 02
  {a: T('il', 3), flash: true, render: (f, at) => (
    <Identikit f={f} at={at} s="gialla" num="02" latin="THUNNUS ALBACARES" foto="vr2_gialla.jpg" pos="50% 50%"
      righe={[['IL PIÙ PICCOLO', w('piccolo'), 'peso massimo circa 200 kg (il rosso 684 kg) · FishBase'], ['PINNE GIALLE', w('pinne')]]} />
  )},
  {a: T('ha'), flash: true, render: (f) => (<>
    <OceanBack />
    <Tag lf={f}>CARNE CHIARA E MAGRA</Tag>
    <Meat lf={f + 4} note="colori indicativi" items={[{label: 'TONNO ROSSO', col: '#9e1b2b'}, {label: 'PINNA GIALLA', col: '#d9737a'}]} />
  </>)},
  {a: T('tonno', 3), render: (f, at) => (<>
    <OceanBack />
    <Tag lf={f}>IL PIÙ COMUNE</Tag>
    <Card3D lf={f} src="serie/gialla_padon.jpg" y={440} h={480} pos="50% 45%" cap="Pinna gialla appena pescato (Oceano Pacifico)" />
    {f >= at(wa('dal', 14.5)) && <Small lf={f - at(wa('dal', 14.5))} y={1180} size={50} color={GOLD_L}>DAL PESCIVENDOLO</Small>}
  </>)},
  {a: T('anche'), flash: true, render: (f) => (<>
    <OceanBack />
    <Card3D lf={f} src="vr_scatoletta.jpg" y={420} h={640} cap="Tonno in scatola" />
    <Tag lf={f}>E IN SCATOLETTA</Tag>
  </>)},
  {a: wa('il', 17.5) - 0.08, flash: true, render: (f, at, d) => (<>
    <OceanBack />
    <Card3D lf={f} src="serie/gialla_superficie.jpg" dur={d} y={420} h={660} pos="55% 40%" cap="Pinna gialla in superficie (Galápagos)" />
    <Tag lf={f}>VICINO ALLA SUPERFICIE</Tag>
  </>)},
  {a: T('ma'), flash: true, render: (f) => (<>
    <OceanBack />
    <Tag lf={f}>IN PROFONDITÀ</Tag>
    <Depth lf={f + 2} to={500} marks={[{m: 300, label: 'TONNO OBESO DI GIORNO: 300-500 m', color: C_OBESO}]} />
  </>)},
  {a: T('troviamo'), render: (f) => (<>
    <AbsoluteFill style={{background: 'radial-gradient(circle at 50% 50%, #0b2a4a 0%, #01060d 70%)'}} />
    <Tag lf={f}>IL PIÙ MISTERIOSO</Tag>
    <div style={{filter: 'brightness(.45) saturate(.6)'}}><Card3D lf={f} src="vr2_obeso.jpg" y={520} h={560} pos="62% 50%" badge="" /></div>
    <Big3D lf={f - 10} y={680} size={240} color="#ffd46b">?</Big3D>
  </>)},
  // IDENTIKIT 03
  {a: wa('il', 26.9) - 0.08, flash: true, render: (f, at) => (
    <Identikit f={f} at={at} s="obeso" num="03" latin="THUNNUS OBESUS" pos="62% 50%"
      righe={[['SI CHIAMA DAVVERO COSÌ', w('chiama'), 'in inglese «bigeye»: occhio grande'], ['OCCHI ENORMI', w('occhi')], ['PER VEDERE NEL BUIO', w('buio')]]} />
  )},
  {a: T('siccome'), flash: true, render: (f) => (<>
    <OceanBack dark={0.2} />
    <Tag lf={f}>CARNE PIÙ GRASSA</Tag>
    <Meat lf={f + 4} note="colori indicativi" items={[{label: 'PINNA GIALLA', col: '#d9737a'}, {label: 'TONNO OBESO', col: '#c94a5a', fat: true}]} />
  </>)},
  {a: wa('per', 36) - 0.08, render: (f, at) => (<>
    <GlobeMap f={f} at={at} cam={{lon: 132, lat: 37, span: 46}} pins={[{lon: 139.7, lat: 35.7, label: 'GIAPPONE', t: w('giappone')}]} />
    <Tag lf={f}>AMATO IN GIAPPONE</Tag>
  </>)},
  {a: T('dove', 2), flash: true, render: (f, at, d) => (<>
    <OceanBack />
    <Card3D lf={f} src="sashimi" video={{start: 2}} dur={d} y={420} h={720} badge="VIDEO REALE" cap="Sashimi di tonno" />
    <Tag lf={f}>PER IL SASHIMI</Tag>
  </>)},
];

export const Ep2: React.FC = () => (
  <Episodio shots={SHOTS} credits="Foto: iNaturalist CC BY Z. Peterson, B. McCabe, J. C. Caicedo Hernández · iNaturalist CC0 · Pexels" G={G} logoAt={E2_LOGO} total={E2_TOTAL} n={2} title="IL CUGINO TROPICALE"
    hide={[[E2_NEXT, 999]]} />
);

export {SHOTS as E2_SHOTS, G as E2_G, P as E2_P};
export const E2_MED = MED;
