// EPISODIO 3 — "Il tonno da 3 milioni": la promessa, l'asta record di Toyosu, il Giappone, akami/chutoro/otoro,
// come gustarli, il consiglio sulla sicurezza (abbattimento), sondaggio e logo.
import React from 'react';
import {W} from '../theme';
import {Person, WP} from '../tonno/Kit';
import {GlobeMap, Big3D, Card3D, Count, Credits, Cutaway, FullClip, FullPhoto, GOLD_L, Lineup, Map3D, OceanBack, ORANGE, P2, SealFlip, Small, Tag, Tuna, ease, fmt, sp} from './Kit5';
import {Episodio, Shot, Wd, parole} from './Episodio';
import {Famiglia, Gancio3, Identikit, Team3, TimbroSolo, Timbri} from './Speciale';

import P from './ep3_parole.json';
import G from './ep3_gruppi.json';

const {w, wa, T} = parole(P as Wd[]);
export const E3_LOGO = w('Dama Reservèe') - 0.12;
export const E3_TOTAL = E3_LOGO + 2.6;

const People: React.FC<{lf: number; n: number; y: number}> = ({lf, n, y}) => (
  <div style={{position: 'absolute', left: 0, right: 0, top: y, display: 'flex', justifyContent: 'center', gap: 40, zIndex: 25}}>
    {Array.from({length: n}).map((_, i) => (
      <div key={i} style={{transform: `scale(${Math.min(1, sp(lf - 4 * i, 12, 220))})`, transformOrigin: 'bottom'}}><Person h={300} /></div>
    ))}
  </div>
);

const SHOTS: Shot[] = [
  // GANCIO: foto vera del mercato di Toyosu + cifra
  {a: 0, render: (f) => (<>
    <FullPhoto lf={f} src="serie/toyosu.jpg" dim={0.2} z={[1.1, 1.2]} dur={40} />
    <Big3D lf={f} y={600} size={120} gold>3 MILIONI DI $</Big3D>
    <Big3D lf={f - 4} y={760} size={92}>PER UN SOLO TONNO</Big3D>
  </>)},
  {a: T('tutta') - 0.2, flash: true, render: (f) => (<>
    <OceanBack />
    <Tag lf={f}>ORA CONOSCI LA FAMIGLIA</Tag>
    <Famiglia lf={f + 6} />
  </>)},
  {a: T('mantenere') - 0.1, render: (f) => (<>
    <OceanBack />
    <Big3D lf={f} y={760} size={150} gold>LA PROMESSA</Big3D>
    <div style={{position: 'absolute', left: 240, top: 860, width: 600 * ease(f - 4, 0, 14), height: 8, background: ORANGE}} />
  </>)},
  {a: T('tonno') - 0.05, flash: true, render: (f, at, d) => (<>
    <FullClip lf={f} src="villa" start={9} dim={0.2} dur={d} />
    <Tag lf={f} sub="video reale">IL TONNO CHE VALE UNA VILLA</Tag>
  </>)},
  {a: T('proprio') - 0.05, flash: true, render: (f) => (<>
    <OceanBack />
    <Tag lf={f}>È PROPRIO IL RE</Tag>
    <Famiglia lf={f + 6} dim={['gialla', 'obeso']} corona />
  </>)},
  {a: T('a'), flash: true, render: (f, at) => (<>
    <FullPhoto lf={f} src="serie/toyosu.jpg" dim={0.15} dur={80} />
    <Tag lf={f} sub="foto reale · mercato del pesce di Toyosu">GENNAIO 2026</Tag>
    {f >= at(w('tokyo')) && <Big3D lf={f - at(w('tokyo'))} y={1150} size={130} gold>TOKYO</Big3D>}
  </>)},
  {a: T('un'), flash: true, render: (f, at) => (<>
    <OceanBack />
    <Tuna lf={f + 8} sp3="rosso" x={W / 2} y={560} w={900} />
    <Big3D lf={f - at(w('243')) + 4} y={850} size={160} gold><Count lf={f - at(w('243')) + 4} to={243} frames={20} /> KG</Big3D>
    {f >= at(w('kg')) && <><People lf={f - at(w('kg'))} n={3} y={930} /><Small lf={f - at(w('kg')) - 8} y={1250} size={44} color={GOLD_L}>≈ QUANTO 3 PERSONE ADULTE</Small></>}
  </>)},
  {a: T('venduto') - 0.1, flash: true, render: (f) => (<>
    <OceanBack />
    <Card3D lf={f} src="serie/asta_tokyo.jpg" y={420} h={640} cap="Asta del tonno al mercato di Toyosu (Tokyo)" />
    <Tag lf={f}>ALL'ASTA</Tag>
  </>)},
  {a: T('più') - 0.05, flash: true, render: (f) => (<>
    <OceanBack />
    <Big3D lf={f} y={720} size={126} gold>$ <Count lf={f} to={3000000} frames={26} />+</Big3D>
    <Small lf={f - 14} y={850} size={44} color="#fff">510 MILIONI DI YEN</Small>
  </>)},
  {a: wa('è', 16.4) - 0.13, flash: true, render: (f, at, d) => (<>
    <FullClip lf={f} src="villa" start={14} dim={0.25} dur={d} />
    <Big3D lf={f} y={700} size={120} gold>1 VILLA DI LUSSO</Big3D>
    {f >= at(w('solo')) && <Big3D lf={f - at(w('solo'))} y={880} size={110}>= 1 PESCE</Big3D>}
  </>)},
  {a: T('ed'), flash: true, render: (f) => (<>
    <OceanBack />
    <SealFlip lf={f} x={540} y={800} size={440} top="TOYOSU · TOKYO" main="RECORD" bottom="GENNAIO 2026" />
    <Small lf={f - 16} y={1100} size={36} color={GOLD_L}>record precedente: 2019, 334 milioni di yen</Small>
  </>)},
  {a: T('non') - 0.05, flash: true, render: (f, at, d) => (<>
    <FullClip lf={f} src="tokyo2" start={2} rate={0.8} dim={0.2} dur={d} />
    <Tag lf={f} sub="video reale · Tokyo">PROPRIO IN GIAPPONE</Tag>
  </>)},
  {a: T('perché'), flash: true, render: (f, at) => (<>
    <GlobeMap f={f} at={at} cam={{lon: 132, lat: 37, span: 46}} pins={[{lon: 139.7, lat: 35.7, label: 'GIAPPONE'}]} />
    <Tag lf={f}>IL PAESE CHE AMA DI PIÙ</Tag>
    <Small lf={f - 10} y={1180} size={50} color={GOLD_L}>IL TONNO ROSSO</Small>
  </>)},
  {a: T('molto') - 0.15, flash: true, render: (f, at) => (<>
    <GlobeMap f={f} at={at} tilt={16} cam={{lon: 78, lat: 38, span: 185}} pins={[{lon: 12.5, lat: 41.9, label: 'ITALIA'}, {lon: 139.7, lat: 35.7, label: 'GIAPPONE', t: w('tavole')}]} route={{from: {lon: 12.5, lat: 41.9, label: ''}, to: {lon: 139.7, lat: 35.7, label: ''}, t: w('finisce'), bend: 260, km: '≈ 9.850 KM'}} />
    <Tag lf={f}>DAI NOSTRI MARI ALLE LORO TAVOLE</Tag>
  </>)},
  {a: T('i'), flash: true, render: (f, at) => (<>
    <OceanBack />
    <Tag lf={f}>TRE PARTI</Tag>
    <Cutaway lf={f + 4} on={f >= at(w("l'akami")) ? 1 : 0} />
  </>)},
  {a: wa('il', 36.8) - 0.08, render: (f, at) => (<>
    <OceanBack />
    <Tag lf={f}>CHUTORO</Tag>
    <Cutaway lf={f + 40} on={2} />
  </>)},
  {a: wa('e', 39.0) - 0.08, render: (f, at) => (<>
    <OceanBack />
    <Tag lf={f}>OTORO</Tag>
    <Cutaway lf={f + 40} on={3} />
  </>)},
  {a: T('pancia') - 0.1, flash: true, render: (f) => (<>
    <OceanBack />
    <Card3D lf={f} src="serie/ventresca.jpg" y={420} h={640} cap="Ventresca di tonno: la pancia" />
    <Tag lf={f}>LA PIÙ PREGIATA</Tag>
  </>)},
  {a: wa('un', 43.5) - 0.08, flash: true, render: (f) => (<>
    <OceanBack />
    <Card3D lf={f} src="serie/rosso_appeso.jpg" y={405} h={720} pos="50% 40%" cap="Tonno rosso gigante vero (Nuova Scozia, Canada)" />
    <Tag lf={f}>NON SI COMPRA PER GUARDARLO</Tag>
  </>)},
  {a: T('ma') - 0.05, flash: true, render: (f, at, d) => (<>
    <FullClip lf={f} src="sashimi" start={1} dim={0.15} dur={d} />
    <Tag lf={f} sub="video reale">MA PER GUSTARLO</Tag>
  </>)},
  {a: T('quando'), render: (f, at, d) => (<>
    <FullClip lf={f} src="sashimi" start={4} dim={0.25} dur={d} />
    <Tag lf={f}>IN TAVOLA</Tag>
    {f >= at(w('qualità')) && <SealFlip lf={f - at(w('qualità'))} x={540} y={880} size={380} top="TONNO ROSSO" main="QUALITÀ" bottom="DAMA RESERVÈE" />}
  </>)},
  {a: wa('ma', 52.5) - 0.08, flash: true, render: (f, at, d) => (<>
    <FullClip lf={f} src="rays" start={3} dim={0.1} dur={d} />
    <Tag lf={f}>ANNI DI OCEANO</Tag>
    <Card3D lf={f} src="serie/rosso_provenza.jpg" y={420} h={620} pos="56% 42%" origin="56% 42%" zoom={[1.45, 1.6]} cap="Tonno rosso nel Mediterraneo (Provenza, Francia)" />
  </>)},
  {a: T('secoli'), flash: true, render: (f) => (<>
    <OceanBack />
    <Card3D lf={f} src="serie/tonnara_portoscuso.jpg" y={420} h={640} cap="Tonnara di Portoscuso (Sardegna)" />
    <Tag lf={f}>SECOLI DI TRADIZIONE</Tag>
  </>)},
  {a: wa('e', 56.5) - 0.08, flash: true, render: (f, at) => (
    <Timbri f={f} at={at} foto="serie/toyosu.jpg" titolo="PRESTIGIO MONDIALE"
      items={[['PREGIATO', w('uno'), 540, 640, '#c9962f'], ['TRACCIATO', w('prodotti'), 540, 880, '#e0453a'], ['CONTROLLATO', w('prestigiosi'), 540, 1120, '#2f9e6b']]} />
  )},
  {a: wa('il', 59.2) - 0.08, flash: true, render: (f, at, d) => (<>
    <OceanBack />
    <Card3D lf={f} src="sashimi" video={{start: 6}} dur={d} y={420} h={700} badge="VIDEO REALE" cap="Tonno crudo" />
    <Tag lf={f}>TONNO ROSSO: CRUDO</Tag>
  </>)},
  {a: wa('la', 61.8) - 0.08, flash: true, render: (f) => (<>
    <OceanBack />
    <Card3D lf={f} src="serie/ventresca.jpg" y={420} h={640} cap="La ventresca" />
    <Tag lf={f}>SI SCIOGLIE IN BOCCA</Tag>
  </>)},
  {a: wa('il', 63.9) - 0.08, flash: true, render: (f, at, d) => (<>
    <OceanBack />
    <Card3D lf={f} src="sear" video={{start: 1}} dur={d} y={420} h={700} badge="VIDEO REALE" cap="Tonno scottato in padella" />
    <Tag lf={f}>PINNA GIALLA: SCOTTATO</Tag>
  </>)},
  {a: T('mentre'), flash: true, render: (f, at) => (<>
    <OceanBack />
    <Tag lf={f}>TONNO OBESO</Tag>
    <Card3D lf={f} src="vr2_obeso.jpg" y={420} h={540} pos="60% 50%" cap="Tonno obeso, foto reale" />
    {f >= at(w('sushi')) && <Big3D lf={f - at(w('sushi'))} y={1080} size={96} gold>SUSHI E TARTARE</Big3D>}
  </>)},
  {a: wa('un', 70.8) - 0.08, flash: true, render: (f) => (<>
    <OceanBack />
    <Big3D lf={f} y={700} size={130} gold>💡</Big3D>
    <Big3D lf={f - 4} y={880} size={104}>UN PICCOLO CONSIGLIO</Big3D>
  </>)},
  {a: wa('se', 72.2) - 0.08, flash: true, render: (f, at) => (<>
    <OceanBack />
    <Tag lf={f}>SE LO MANGI CRUDO</Tag>
    <Big3D lf={f - at(w('abbattuto')) + 4} y={700} size={170} color="#bfe8ff">-20 °C</Big3D>
    <Small lf={f - at(w('abbattuto')) - 6} y={820} size={46}>PER ALMENO 24 ORE (ABBATTUTO)</Small>
    {f >= at(w('conservato')) && <Small lf={f - at(w('conservato'))} y={920} size={46} color={GOLD_L}>POI CONSERVATO AL FREDDO</Small>}
  </>)},
  {a: T('come'), flash: true, render: (f) => (<>
    <OceanBack />
    <SealFlip lf={f} x={540} y={800} size={440} top="SICUREZZA" main="HACCP" bottom="ALIMENTARE" />
  </>)},
  // FINALE (formula del video di successo): TEAM ROSSO / TEAM PINNA GIALLA / TEAM OBESO + "scrivilo nei commenti"
  {a: T('tu') - 0.15, flash: true, render: (f, at) => <Team3 f={f} at={at} tb={[w('quali'), w('questi'), w('tonni')]} scrivi={w('scrivilo')} />},
];

const CREDITI = "Foto: iNaturalist CC BY scaup · Wikimedia Commons: 江戸村のとくぞう e 武藏 (Toyosu) CC BY-SA 4.0, Marco C. (tonnara) CC BY-SA 4.0, gerard cohen (ventresca) CC BY-SA 3.0 · video Pexels";

export const Ep3: React.FC = () => (
  <Episodio shots={SHOTS} G={G} logoAt={E3_LOGO} total={E3_TOTAL} n={3} title="IL TONNO DA 3 MILIONI"
    hide={[[T('tu') - 0.15, 999]]} credits={CREDITI} />
);

export {SHOTS as E3_SHOTS, G as E3_G, P as E3_P};
