// "La famiglia del tonno" — VIDEO INTERO (28/11/2026, richiesta dell'utente: un solo video con tutte le frasi).
// Riusa le inquadrature delle tre parti (già controllate a 1 fotogramma/s) spostandole nel tempo: la voce intera è
// ep1 + 0,28 s + ep2 + 0,28 s + ep3 (stessi tempi interni), gli scostamenti sono in intero.json (pipeline/voce_serie.py).
import React from 'react';
import {Episodio, Shot, Wd, parole} from './Episodio';
import {C_GIALLA, C_OBESO, C_ROSSO, Map3D, ORANGE, Sez, Tag} from './Kit5';
import {E1_G, E1_P, E1_SHOTS} from './Ep1';
import {E2_G, E2_MED, E2_P, E2_SHOTS} from './Ep2';
import {E3_G, E3_P, E3_SHOTS} from './Ep3';
import OFF from './intero.json';

const O2 = OFF.O2, O3 = OFF.O3;
const sposta = (shots: Shot[], O: number): Shot[] => shots.map((s) => ({...s, a: s.a + O, render: (f, at, d) => s.render(f, (t) => at(t + O), d)}));
// nel video intero i "ganci" iniziali delle parti 2 e 3 non servono (mostravano altro rispetto alla voce):
// parte 2 apre sul NOSTRO mare (la voce dice "se lasciamo il nostro mare"), parte 3 apre sulla famiglia.
const P2_APERTURA: Shot = {a: 0, render: (f, at) => (<>
  <Map3D f={f} at={at} camA={E2_MED} />
  <Tag lf={f}>IL NOSTRO MARE</Tag>
</>)};
const P3 = [{...E3_SHOTS[1], a: 0}, ...E3_SHOTS.slice(2)];
const SHOTS: Shot[] = [...E1_SHOTS, ...sposta([P2_APERTURA, ...E2_SHOTS.slice(1)], O2), ...sposta(P3, O3)];
const G = [...E1_G, ...E2_G.map((g) => g.map((x) => ({...x, s: x.s + O2, e: x.e + O2}))), ...E3_G.map((g) => g.map((x) => ({...x, s: x.s + O3, e: x.e + O3})))];
const p1 = parole(E1_P as Wd[]), p2 = parole(E2_P as Wd[]), p3 = parole(E3_P as Wd[]);
// sezioni (formula del video di successo): colore della specie di cui si parla + sua foto vera sfocata come sfondo.
// I cambi coincidono con l'inizio di un'inquadratura (stesse ancore di Ep1/Ep2/Ep3).
const SEZ: Sez[] = [
  {t: 0, col: ORANGE, bg: 'bg_neutro'},
  {t: p1.T('partiamo'), col: C_ROSSO, bg: 'bg_rosso'},
  {t: O2, col: C_GIALLA, bg: 'bg_gialla'},
  {t: O2 + p2.T('ma'), col: C_OBESO, bg: 'bg_obeso'},
  {t: O3, col: ORANGE, bg: 'bg_neutro'},
  {t: O3 + p3.T('a'), col: C_ROSSO, bg: 'bg_tokyo'},
  {t: O3 + p3.T('i'), col: C_ROSSO, bg: 'bg_cibo'},
  {t: O3 + p3.wa('il', 63.9) - 0.08, col: C_GIALLA, bg: 'bg_cibo'},
  {t: O3 + p3.T('mentre'), col: C_OBESO, bg: 'bg_cibo'},
  {t: O3 + p3.wa('un', 70.8) - 0.08, col: ORANGE, bg: 'bg_neutro'},
];
export const INT_LOGO = O3 + p3.w('Dama Reservèe') - 0.12;
export const INT_TOTAL = INT_LOGO + 2.6;
const CREDITI = 'Foto: iNaturalist CC BY J. Renoult, D. Davesne, scaup, K. Haddad, Z. Peterson, B. McCabe, J. C. Caicedo Hernández, C. Wolf · Wikimedia Commons: '
  + '江戸村のとくぞう e 武藏 (Toyosu) CC BY-SA 4.0, Marco C. (tonnara) CC BY-SA 4.0, gerard cohen (ventresca) CC BY-SA 3.0 · Pexels';

export const TonnoIntero: React.FC = () => (
  <Episodio shots={SHOTS} G={G} logoAt={INT_LOGO} total={INT_TOTAL} n={0} title="" credits={CREDITI} sez={SEZ}
    hide={[[0, p1.T('oggi') - 0.03], [O3 + p3.T('tu') - 0.15, 9999]]} />
);
export const INT_TAGLI = SHOTS.map((s) => ({a: s.a, flash: !!s.flash}));
