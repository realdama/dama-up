import React from 'react';
import {Composition, Still} from 'remotion';
import {RvCover} from './rv/Cover';
import {RvWarp, WARP_TOTAL} from './rv/Warp';
import {Main} from './Main';
import {FPS, H, W} from './theme';
import {TOTAL} from './timeline';
import {RvMain} from './rv/RvMain';
import {RV_TOTAL} from './rv/timeline';
import {ObesoIll, TnMain} from './tonno/TnMain';
import {TN_TOTAL} from './tonno/timeline';
import {TnCover} from './tonno/Cover';
import {Tonno2, T2_TOTAL} from './tonno2/Main2';
import {Map3Med, Map3World, Tn3Cover, Tonno3, T3_TOTAL} from './tonno3/Main3';
import {ChartPaper} from './tonno3/Kit3';
import {Map4Med, Map4World, Shade4Still, Tn4Cover, Tonno4, T4_TOTAL} from './tonno4/Main4';
import {TnFinal, TN5_TOTAL} from './tonno/TnFinal';
import {TonnoViral, VR_TOTAL} from './viral/Viral';
import {TonnoCompleto, TC_TOTAL} from './completo/Completo';
import {MapStill, MAPS} from './tonno/Kit';
import {Test3D} from './serie/Test3D';
import {Asset3D} from './serie/Asset3D';
import {E1_TOTAL, Ep1} from './serie/Ep1';
import {E2_TOTAL, Ep2} from './serie/Ep2';
import {E3_TOTAL, Ep3} from './serie/Ep3';
import {Copertina} from './serie/Copertina';
import {INT_TOTAL, TonnoIntero} from './serie/Intero';

export const Root: React.FC = () => (
  <>
    <Composition id="Main" component={Main} durationInFrames={Math.round(TOTAL * FPS)} fps={FPS} width={W} height={H} />
    <Composition id="RossoViola" component={RvMain} durationInFrames={Math.round(RV_TOTAL * FPS)} fps={FPS} width={W} height={H} />
    <Composition id="RossoViolaFinal" component={RvWarp} durationInFrames={Math.round(WARP_TOTAL * FPS)} fps={FPS} width={W} height={H} />
    <Composition id="Tonno" component={TnMain} durationInFrames={Math.round(TN_TOTAL * FPS)} fps={FPS} width={W} height={H} />
    <Still id="TnMapWorld" component={() => <MapStill m="world" />} width={Math.round(MAPS.world.w * MAPS.world.k)} height={Math.round(MAPS.world.h * MAPS.world.k)} />
    <Still id="TnMapMed" component={() => <MapStill m="med" />} width={Math.round(MAPS.med.w * MAPS.med.k)} height={Math.round(MAPS.med.h * MAPS.med.k)} />
    <Composition id="TonnoFinale" component={TnFinal} durationInFrames={Math.round(TN5_TOTAL * FPS)} fps={FPS} width={W} height={H} />
    <Composition id="Tonno2" component={Tonno2} durationInFrames={Math.round(T2_TOTAL * FPS)} fps={FPS} width={W} height={H} />
    <Composition id="Tonno3" component={Tonno3} durationInFrames={Math.round(T3_TOTAL * FPS)} fps={FPS} width={W} height={H} />
    <Composition id="Tonno4" component={Tonno4} durationInFrames={Math.round(T4_TOTAL * FPS)} fps={FPS} width={W} height={H} />
    <Composition id="TonnoViral" component={TonnoViral} durationInFrames={Math.round(VR_TOTAL * FPS)} fps={FPS} width={W} height={H} />
    <Composition id="SerieEp1" component={Ep1} durationInFrames={Math.round(E1_TOTAL * FPS)} fps={FPS} width={W} height={H} />
    <Composition id="SerieEp2" component={Ep2} durationInFrames={Math.round(E2_TOTAL * FPS)} fps={FPS} width={W} height={H} />
    <Composition id="SerieEp3" component={Ep3} durationInFrames={Math.round(E3_TOTAL * FPS)} fps={FPS} width={W} height={H} />
    <Composition id="TonnoIntero" component={TonnoIntero} durationInFrames={Math.round(INT_TOTAL * FPS)} fps={FPS} width={W} height={H} />
    <Still id="SerieCover" component={Copertina} width={W} height={H} defaultProps={{n: 1}} />
    <Composition id="Asset3D" component={Asset3D} durationInFrames={48} fps={FPS} width={1080} height={640} defaultProps={{sp: 'rosso' as const, mode: 'swim' as const}} />
    <Composition id="Test3D" component={Test3D} durationInFrames={90} fps={FPS} width={W} height={H} />
    <Composition id="TonnoCompleto" component={TonnoCompleto} durationInFrames={Math.round(TC_TOTAL * FPS)} fps={FPS} width={W} height={H} />
    <Still id="Tn4Cover" component={Tn4Cover} width={W} height={H} />
    <Still id="Tn4Shade" component={Shade4Still} width={W} height={H} />
    <Still id="Tn4MapWorld" component={Map4World} width={Math.round(MAPS.world.w * MAPS.world.k)} height={Math.round(MAPS.world.h * MAPS.world.k)} />
    <Still id="Tn4MapMed" component={Map4Med} width={Math.round(MAPS.med.w * MAPS.med.k)} height={Math.round(MAPS.med.h * MAPS.med.k)} />
    <Still id="Tn3Cover" component={Tn3Cover} width={W} height={H} />
    <Still id="Tn3ChartA" component={() => <ChartPaper />} width={W} height={H} />
    <Still id="Tn3ChartB" component={() => <ChartPaper rose={[180, 1520, 420]} />} width={W} height={H} />
    <Still id="Tn3MapWorld" component={Map3World} width={Math.round(MAPS.world.w * MAPS.world.k)} height={Math.round(MAPS.world.h * MAPS.world.k)} />
    <Still id="Tn3MapMed" component={Map3Med} width={Math.round(MAPS.med.w * MAPS.med.k)} height={Math.round(MAPS.med.h * MAPS.med.k)} />
    <Still id="TnCover" component={TnCover} width={W} height={H} />
    <Still id="TnObesoIll" component={ObesoIll} width={W} height={H} />
    <Still id="RvCover" component={RvCover} width={W} height={H} />
  </>
);
