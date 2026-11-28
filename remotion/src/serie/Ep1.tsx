// EPISODIO 1 — "Il re del mare": gancio, tonno rosso, sangue caldo, migrazione, tonnare, 2006, ICCAT, eBCD.
import React from 'react';
import {AbsoluteFill, interpolate} from 'remotion';
import {W} from '../theme';
import {WP} from '../tonno/Kit';
import {Big3D, Bars3D, C_ROSSO, Card3D, Count, CREAM, Doc3D, Flow3D, FullClip, FullPhoto, GOLD_L, INK, Lineup, Map3D, NextEp, OceanBack, ORANGE, P2, Scale3D, SealFlip, Small, Tag, Thermo, Tuna, clamp, ease, sp} from './Kit5';
import {Episodio, Shot, Wd, parole} from './Episodio';
import P from './ep1_parole.json';
import G from './ep1_gruppi.json';

const {w, wa, T} = parole(P as Wd[]);
const MED = {cx: 650, cy: -4650, w: 4200};
const ITA = {cx: 1250, cy: -4750, w: 2000};
export const E1_LOGO = (P as Wd[])[(P as Wd[]).length - 1].e + 0.35; // logo subito dopo l'ultima parola
export const E1_NEXT = (P as Wd[])[(P as Wd[]).length - 1].e + 0.35;
export const E1_TOTAL = E1_LOGO + 2.5;

// andamento (schema): scende o risale, con barre 3D
const Trend: React.FC<{lf: number; up?: boolean; label: string}> = ({lf, up, label}) => {
  if (lf < 0) return null;
  const vals = up ? [0.25, 0.3, 0.42, 0.58, 0.75, 0.9] : [0.95, 0.85, 0.7, 0.52, 0.36, 0.22];
  return (
    <div style={{position: 'absolute', left: 90, top: 560, width: 900, height: 620, zIndex: 25}}>
      {vals.map((v, i) => {
        const p = ease(lf - 4 * i, 0, 18), h = 520 * v * p, x = i * 150;
        const col = up ? '#2fbf71' : C_ROSSO;
        return (
          <div key={i}>
            <div style={{position: 'absolute', left: x, bottom: 60, width: 100, height: h, background: col, boxShadow: 'inset -14px 0 0 rgba(0,0,0,.25)'}} />
            <div style={{position: 'absolute', left: x + 8, bottom: 60 + h, width: 100, height: 16, background: col, filter: 'brightness(1.35)', transform: 'skewX(-50deg)', transformOrigin: 'bottom left'}} />
          </div>
        );
      })}
      <div style={{position: 'absolute', left: 0, bottom: 56, width: 900, height: 4, background: 'rgba(255,255,255,.6)'}} />
      <div style={{position: 'absolute', left: 0, bottom: 0, width: 900, textAlign: 'center', fontFamily: 'Inter', fontWeight: 900, fontSize: 40, color: up ? '#7dffb0' : '#ff8a80'}}>{label}</div>
      <div style={{position: 'absolute', right: 0, top: -40, fontFamily: 'Inter', fontWeight: 600, fontSize: 22, color: '#9fb3c9'}}>schema indicativo</div>
    </div>
  );
};

const Stamp: React.FC<{lf: number; text: string; y: number; color?: string}> = ({lf, text, y, color = '#e0453a'}) => {
  if (lf < 0) return null;
  const k = sp(lf, 9, 260);
  return <div style={{position: 'absolute', left: 0, right: 0, top: y, textAlign: 'center', zIndex: 45}}><span style={{display: 'inline-block', transform: `rotate(-10deg) scale(${2.2 - 1.2 * Math.min(1, k)})`, fontFamily: 'Inter', fontWeight: 900, fontSize: 150, color, border: `12px solid ${color}`, borderRadius: 24, padding: '0 40px', background: 'rgba(5,10,20,.55)', opacity: Math.min(1, lf / 3)}}>{text}</span></div>;
};

const SHOTS: Shot[] = [
  // GANCIO: foto vera spettacolare + domanda grande
  {a: 0, render: (f) => (<>
    <FullPhoto lf={f} src="serie/gancio_rosso_mediterraneo.jpg" dim={0.12} z={[1.03, 1.12]} dur={40} />
    <Big3D lf={f} y={640} size={150}>IL TONNO</Big3D>
    <Big3D lf={f - 4} y={820} size={112} gold>È TUTTO UGUALE?</Big3D>
  </>)},
  {a: T('assolutamente'), flash: true, render: (f) => (<>
    <OceanBack />
    <Lineup lf={f + 12} y={820} />
    <Stamp lf={f - 8} text="NO!" y={330} />
  </>)},
  {a: T('oggi'), render: (f) => (<>
    <OceanBack />
    <Tag lf={f}>LA FAMIGLIA DEL TONNO</Tag>
    <Lineup lf={f + 14} y={820} />
  </>)},
  {a: T('tre'), render: (f, at) => (<>
    <OceanBack />
    <Big3D lf={f} y={430} size={170} gold>3 TONNI</Big3D>
    <Lineup lf={f + 14} y={890} labels={false} gap={250} w={640} />
    <Small lf={f - at(w('ognuno'))} y={540} size={44}>OGNUNO CON I SUOI SEGRETI</Small>
  </>)},
  {a: T('uno'), render: (f) => (<>
    <OceanBack dark={0.35} />
    <Tag lf={f}>UNO COSTA PIÙ DI…</Tag>
    <Lineup lf={f + 14} y={820} labels={false} />
    <Big3D lf={f - 6} y={860} size={260} color="#ffd46b">?</Big3D>
  </>)},
  {a: T('villa') - 0.2, flash: true, render: (f, at, d) => (<>
    <FullClip lf={f} src="villa" start={8} dim={0.2} dur={d} />
    <Tag lf={f} sub="video reale">UNA VILLA CON PISCINA</Tag>
  </>)},
  {a: T('quindi'), render: (f) => (<>
    <OceanBack />
    <Tag lf={f}>QUALE DEI TRE?</Tag>
    <Lineup lf={f + 14} y={820} />
  </>)},
  {a: T('partiamo'), flash: true, render: (f, at) => (<>
    <OceanBack />
    <Tag lf={f} sub="Thunnus thynnus">1 · IL TONNO ROSSO</Tag>
    <Tuna lf={f + 10} sp3="rosso" x={W / 2} y={880} w={1060} />
    <Small lf={f - at(w('capofamiglia'))} y={1150} size={48} color={GOLD_L}>IL CAPOFAMIGLIA</Small>
  </>)},
  {a: T('che', 2), render: (f, at) => (<>
    <OceanBack />
    <Card3D lf={f} src="serie/rosso_adulto.jpg" y={380} h={720} pos="50% 42%" cap="Un tonno rosso adulto, foto reale" />
    {f >= at(w('re')) && <Big3D lf={f - at(w('re'))} y={1190} size={96} gold>👑 IL RE DEL MARE</Big3D>}
  </>)},
  {a: T('lungo') - 0.05, flash: true, render: (f) => (<>
    <OceanBack />
    <Tag lf={f}>PIÙ DI 3 METRI</Tag>
    <Scale3D lf={f + 6} meters={3} y={1060} />
  </>)},
  {a: T('pesa'), flash: true, render: (f, at) => (<>
    <OceanBack />
    <Card3D lf={f} src="serie/mucca.jpg" y={360} h={560} pos="50% 55%" cap="Una mucca adulta pesa circa 600-700 kg" />
    <Big3D lf={f - 4} y={1150} size={150} gold>{f < 0 ? '' : <Count lf={f - 4} to={600} frames={22} />} KG</Big3D>
  </>)},
  {a: T('può'), render: (f, at) => (<>
    <OceanBack />
    <Card3D lf={f} src="serie/rosso_appeso.jpg" y={330} h={720} pos="50% 40%" cap="Un tonno rosso gigante vero (Nuova Scozia, Canada)" />
    {f >= at(w('40')) - 4 && <Big3D lf={f - at(w('40')) + 4} y={1200} size={130} gold>FINO A 40 ANNI</Big3D>}
  </>)},
  // SUPERPOTERE
  {a: T('il', 4), flash: true, render: (f, at) => (<>
    <OceanBack />
    <Tag lf={f}>IL SUPERPOTERE</Tag>
    <Tuna lf={f + 10} sp3="rosso" x={W / 2} y={860} w={1060} glow={f > at(w('superpotere')) ? 'rgba(255,180,71,.55)' : undefined} />
  </>)},
  {a: T('pochi'), flash: true, render: (f) => (<>
    <AbsoluteFill style={{background: 'radial-gradient(circle at 50% 45%, #1a1660 0%, #070726 70%)'}} />
    <Tag lf={f} sub="termocamera · esempio">SANGUE CALDO</Tag>
    <Tuna lf={f + 10} sp3="rosso" mode="thermal" x={W / 2} y={860} w={1060} />
  </>)},
  {a: T('il', 5), render: (f) => (<>
    <OceanBack />
    <Tag lf={f}>PIÙ CALDO DELL'ACQUA</Tag>
    <Thermo lf={f + 4} y={470} />
    <Small lf={f - 24} y={1080} size={36} color={GOLD_L}>muscoli fino a +21 °C rispetto all'acqua (tonni grandi)</Small>
  </>)},
  {a: T('questo'), flash: true, render: (f, at) => (<>
    <Map3D f={f} at={at} camA={{cx: -2600, cy: -5600, w: 9000}} pins={[{p: [-3500, -6900], label: 'MARI FREDDI', t: w('freddi'), color: '#7fc8ff'}]} />
    <Tag lf={f}>VIVE ANCHE NEI MARI FREDDI</Tag>
  </>)},
  {a: wa('di', 35.5) - 0.08, render: (f, at) => (<>
    <Map3D f={f} at={at} camA={{cx: -3000, cy: -4700, w: 12500}} pins={[{k: 'usa', label: 'AMERICA'}, {k: 'gibilterra', label: 'GIBILTERRA'}]} route={{from: WP.usa as P2, to: WP.gibilterra as P2, t: w('attraversare') - 0.1, bend: 260, km: 'OLTRE 6.000 KM'}} />
    <Tag lf={f}>ATTRAVERSA L'OCEANO</Tag>
  </>)},
  {a: T('ogni'), flash: true, render: (f, at) => (<>
    <Map3D f={f} at={at} camA={{cx: -1500, cy: -4600, w: 7000}} camB={MED} zA={at(w('entra'))} zB={at(w('mari', 2)) + 10} pins={[{k: 'gibilterra', label: 'GIBILTERRA', t: w('entra')}]} route={{from: WP.atl as P2, to: WP.med as P2, t: w('entra'), bend: 90}} />
    <Tag lf={f}>OGNI PRIMAVERA</Tag>
    {f >= at(w('deporre')) && <Small lf={f - at(w('deporre'))} y={1180} size={46} color={GOLD_L}>NEL MEDITERRANEO PER DEPORRE LE UOVA</Small>}
  </>)},
  {a: T('per', 3), flash: true, render: (f, at) => (<>
    <Map3D f={f} at={at} camA={MED} camB={ITA} zA={0} zB={at(w('italia')) + 6} pins={[{k: 'sicilia', label: 'SICILIA', t: w('sicilia')}, {k: 'sardegna', label: 'SARDEGNA', t: w('sardegna')}]} />
    <Tag lf={f}>LO PESCHIAMO ANCHE IN ITALIA</Tag>
  </>)},
  {a: T('dove'), flash: true, render: (f) => (<>
    <OceanBack />
    <Card3D lf={f} src="serie/tonnara_portoscuso.jpg" y={420} h={700} cap="La tonnara di Portoscuso (Sardegna)" />
    <Tag lf={f}>LE ANTICHE TONNARE</Tag>
  </>)},
  // UNA VITA DIFFICILE
  {a: T('il', 7), render: (f) => (<>
    <OceanBack dark={0.45} />
    <Tag lf={f}>UNA VITA NON FACILE</Tag>
    <Tuna lf={f + 10} sp3="rosso" x={W / 2} y={880} w={980} />
  </>)},
  {a: T('circa'), flash: true, render: (f) => (<>
    <OceanBack dark={0.3} />
    <Tag lf={f}>20 ANNI FA</Tag>
    <Trend lf={f + 4} label="RISCHIAVA DI SPARIRE" />
  </>)},
  {a: T('nel'), flash: true, render: (f) => (<>
    <OceanBack />
    <Tag lf={f}>REGOLE MOLTO SEVERE</Tag>
    <SealFlip lf={f + 2} x={540} y={850} size={420} top="PIANO DI RECUPERO" main="2006" bottom="ICCAT" />
  </>)},
  {a: T('grazie'), render: (f) => (<>
    <OceanBack />
    <Tag lf={f}>È TORNATO</Tag>
    <Trend lf={f + 4} up label="IL TONNO ROSSO RITORNA" />
  </>)},
  {a: T('tornato'), flash: true, render: (f) => (<>
    <OceanBack />
    <Card3D lf={f} src="serie/rosso_provenza.jpg" y={420} h={640} pos="56% 42%" origin="56% 42%" zoom={[1.55, 1.75]} cap="Tonno rosso nel Mediterraneo (Provenza, Francia)" />
    <Tag lf={f}>A POPOLARE I NOSTRI MARI</Tag>
  </>)},
  {a: wa('a', 62.0) - 0.13, flash: true, render: (f, at) => (<>
    <OceanBack />
    <Tag lf={f}>A CONTROLLARE TUTTO</Tag>
    <SealFlip lf={f + 2} x={540} y={850} size={420} top="COMMISSIONE" main="ICCAT" bottom="ATLANTICO · MEDITERRANEO" />
  </>)},
  {a: T('protegge') - 0.4, render: (f, at) => (<>
    <Map3D f={f} at={at} camA={{cx: -2400, cy: -4300, w: 13000}} pins={[{k: 'atl', label: 'ATLANTICO', t: w("dell'atlantico"), side: 'l'}, {k: 'med', label: 'MEDITERRANEO', t: w('mediterraneo'), side: 'l'}]} />
    <Tag lf={f}>PROTEGGE I TONNI</Tag>
  </>)},
  {a: T('ogni', 2), flash: true, render: (f) => (<>
    <OceanBack />
    <Card3D lf={f} src="serie/rosso_pescato.jpg" y={380} h={780} pos="50% 40%" cap="Tonno rosso appena pescato" />
    <Tag lf={f}>OGNI TONNO ROSSO PESCATO</Tag>
  </>)},
  {a: T('chiamato'), flash: true, render: (f) => (<>
    <OceanBack />
    <Tag lf={f}>DOCUMENTO ELETTRONICO</Tag>
    <Doc3D lf={f + 4} title="eBCD" rows={['Specie: tonno rosso', 'Cattura: zona e data', 'Peso', 'Vendita']} y={500} />
  </>)},
  {a: wa('che', 74.5) - 0.18, render: (f) => (<>
    <OceanBack />
    <Tag lf={f}>DALLA CATTURA ALLA VENDITA</Tag>
    <Flow3D lf={f + 4} steps={[{t: 'CATTURA', icon: '🎣'}, {t: 'SBARCO', icon: '⚓'}, {t: 'VENDITA', icon: '🏷️'}]} y={520} />
  </>)},
  {a: wa('in', 76.5) - 0.08, flash: true, render: (f, at) => (<>
    <OceanBack />
    <Tag lf={f}>LA SUA CARTA D'IDENTITÀ</Tag>
    <Doc3D lf={f + 4} title="CARTA D'IDENTITÀ" side3="rosso" rows={['Tonno rosso', 'Pescato in mare', 'Tracciato']} y={520} />
  </>)},
  {a: T('così'), flash: true, render: (f, at) => (<>
    <Map3D f={f} at={at} camA={ITA} pins={[{k: 'sicilia', label: 'ZONA DI PESCA ✓', t: w('sempre', 2)}]} />
    <Tag lf={f} sub="esempio">SAI SEMPRE DA DOVE ARRIVA</Tag>
  </>)},
];

export const Ep1: React.FC = () => (
  <Episodio shots={SHOTS} credits="Foto: iNaturalist CC BY J. Renoult, D. Davesne, scaup, K. Haddad · Tonnara di Portoscuso: Marco C., Wikimedia Commons CC BY-SA 4.0 · Pexels" G={G} logoAt={E1_LOGO} total={E1_TOTAL} n={1} title="IL RE DEL MARE"
    hide={[[0, w('assolutamente') - 0.05], [E1_LOGO, 999]]} />
);

export {SHOTS as E1_SHOTS, G as E1_G, P as E1_P};
