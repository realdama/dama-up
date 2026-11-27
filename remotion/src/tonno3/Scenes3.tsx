import React from 'react';
import {AbsoluteFill, Img, interpolate, Easing, staticFile, useCurrentFrame} from 'remotion';
import {FPS, W} from '../theme';
import {Tuna} from '../tonno/Tuna';
import {lerpCam, P, WP, toS} from '../tonno/Kit';
import {w} from '../tonno2/S2';
import {BLUE, Bottle, Compass, GOLD, GREEN, Hand, Hanko, INK, Ink, OldMap, Page, PostIt, Porthole, RED, SLATE, Ship, Stamp, Taped, Typed, clamp, sp} from './Kit3';

type SP = {dur: number; t0: number};
const useAt = (t0: number) => {
  const f = useCurrentFrame();
  return {f, at: (s: number) => Math.round((s - t0) * FPS)};
};
// omino stilizzato a inchiostro
const Stick: React.FC<{x: number; y: number; h: number; lf: number; color?: string}> = ({x, y, h, lf, color = INK}) => (
  <g transform={`translate(${x} ${y}) scale(${h / 100})`}>
    <Ink lf={lf} d="M0 18 a9 9 0 1 0 0.1 0 M0 27 L0 62 M-16 40 L16 40 M0 62 L-12 96 M0 62 L12 96" color={color} width={6} dur={12} />
  </g>
);
// busta sigillata con ceralacca
const Envelope: React.FC<{x: number; y: number; w: number; open: number; f: number}> = ({x, y, w: ww, open, f}) => (
  <svg width={ww} height={ww * 0.66} viewBox="0 0 300 198" style={{position: 'absolute', left: x, top: y, overflow: 'visible'}}>
    <rect x="4" y="30" width="292" height="164" rx="6" fill="#efe2c4" stroke="#9a7432" strokeWidth="3" />
    <path d="M4 194 L150 110 L296 194" fill="none" stroke="#9a7432" strokeWidth="2" />
    <g style={{transformOrigin: '150px 30px', transform: `scaleY(${1 - 2 * open})`}}>
      <path d="M4 30 L150 120 L296 30 Z" fill="#e6d5b0" stroke="#9a7432" strokeWidth="3" />
    </g>
    {open < 0.3 && (
      <g transform={`translate(150 112) rotate(${Math.sin(f / 9) * 4}) scale(${1 - open * 3})`}>
        <circle r="30" fill="#a3201b" />
        <circle r="22" fill="none" stroke="#7a1612" strokeWidth="3" />
        <text y="13" textAnchor="middle" fontFamily="Serif" fontSize="38" fill="#f3d6c8">?</text>
      </g>
    )}
  </svg>
);

// ================= 1. APERTURA: la domanda, la famiglia, il segreto della villa =================
export const Hook3: React.FC<SP> = ({dur, t0}) => {
  const {f, at} = useAt(t0);
  const fam = f - at(w('famiglia'));
  const villa = f - at(w('villa'));
  const fade = villa >= 0 ? interpolate(villa, [0, 8], [1, 0], clamp) : 1;
  const ph: [string, string, string, number][] = [['tn_rosso_salto', '57% 42%', 'il re', 1.25], ['tn_gialla', '95% 30%', 'il cugino', 1], ['tn_obeso', '42% 50%', 'il misterioso', 1.1]];
  return (
    <Page dur={dur} stain={[760, 1560, 300]}>
      <div style={{opacity: fade}}>
        <Hand lf={f - 2} x={80} y={290} size={118} rot={-3} speed={22}>Il tonno è<br />tutto uguale?</Hand>
        <Stamp lf={f - at(w('assolutamente'))} x={640} y={600} txt="ASSOLUTAMENTE NO!" size={48} rot={-9} />
        {ph.map(([src, pos, cap, z], i) => {
          // il primo oblò nasce GRANDE (gancio dei primi 2 s) e poi si mette in fila con gli altri due
          const g = i === 0 ? interpolate(fam, [0, 14], [0, 1], {...clamp, easing: Easing.inOut(Easing.cubic)}) : 1;
          const size = 296 + (600 - 296) * (1 - g);
          return <Porthole key={src} lf={i === 0 ? f - 3 : fam - (i - 1) * 5} src={src} pos={pos} zoom={z} x={[50, 392, 734][i] + (240 - 50) * (1 - g)} y={[735, 790, 735][i] + (680 - 735) * (1 - g)} size={size} caption={g > 0.95 ? cap : undefined} />;
        })}
      </div>
      {villa >= 0 && (
        <>
          <svg width={W} height={1300} style={{position: 'absolute', left: 0, top: 0}}>
            <g transform="translate(250 330) scale(1.9)">
              <Ink lf={villa} d="M10 150 L10 70 L150 70 L150 150 Z M0 72 L80 24 L160 72" dur={16} />
              <Ink lf={villa - 6} d="M110 70 L110 20 L215 20 L215 150 L150 150 M100 22 L162 -6 L225 22" dur={16} />
              <Ink lf={villa - 10} d="M28 90 h28 v24 h-28 Z M70 90 h28 v24 h-28 Z M128 40 h22 v22 h-22 Z M180 40 h22 v22 h-22 Z M168 108 h24 v42" dur={14} width={4} />
              <Ink lf={villa - 14} d="M-20 168 Q50 160 120 168 T260 168 M-10 182 q15 -8 30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0" color={BLUE} dur={16} width={5} />
              <Ink lf={villa - 18} d="M240 150 q-6 -50 4 -80 M244 70 q-24 2 -36 18 M244 70 q20 -4 34 14 M244 70 q-4 -18 -24 -22 M244 70 q14 -16 32 -12" color={GREEN} dur={14} width={5} />
            </g>
          </svg>
          <Hand lf={villa - 10} x={80} y={710} size={74} rot={-2} color={RED} w={920}>uno di loro costa più di una villa con piscina!</Hand>
          {f >= at(w('fine')) - 6 && (
            <>
              <div style={{transform: `scale(${sp(f - at(w('fine')) + 6)})`, transformOrigin: '540px 1020px', position: 'absolute', inset: 0}}>
                <Bottle x={300} y={880} w={480} f={f} />
              </div>
              <Hand lf={f - at(w('fine'))} x={300} y={1200} size={52} rot={-3} w={520} align="center">si apre alla fine del video…</Hand>
            </>
          )}
        </>
      )}
    </Page>
  );
};

// ================= 2. SCHEDA 1: il re (3 m, 600 kg, 40 anni) =================
const Title: React.FC<{lf: number; it: string; lat: string; y?: number}> = ({lf, it, lat, y = 790}) => (
  <>
    <div style={{position: 'absolute', left: 80, top: y, fontFamily: 'Serif', fontWeight: 900, fontSize: 96, color: INK, opacity: Math.min(1, lf / 6), transform: `translateY(${(1 - Math.min(1, sp(lf))) * 20}px)`}}>{it}</div>
    <div style={{position: 'absolute', left: 84, top: y + 112, fontFamily: 'SerifI', fontWeight: 900, fontSize: 40, color: SLATE, opacity: Math.min(1, (lf - 6) / 6)}}>{lat}</div>
    <svg width={W} height={y + 200} style={{position: 'absolute', left: 0, top: 0}}><Ink lf={lf - 4} d={`M80 ${y + 104} Q300 ${y + 96} 620 ${y + 106}`} color={RED} width={6} dur={14} /></svg>
  </>
);
export const Re3: React.FC<SP> = ({dur, t0}) => {
  const {f, at} = useAt(t0);
  const L = f - at(w('lungo')), K = f - at(w('pesa')), A = f - at(w('vivere'));
  return (
    <Page dur={dur}>
      <Typed lf={f - 2} txt="SCHEDA N° 1 — IL CAPOFAMIGLIA" x={80} y={290} />
      <Taped lf={f - 4} src="tn_tsukiji" x={70} y={360} w={580} h={360} rot={-2} />
      <Hanko lf={f - 14} x={760} y={380} jp="本マグロ" read="hon-maguro" size={70} />
      <Title lf={f - 8} it="Tonno rosso" lat="Thunnus thynnus" />
      <svg width={W} height={1320} style={{position: 'absolute', left: 0, top: 0}}>
        <Ink lf={L - 4} d="M90 1062 L600 1062 M90 1048 L90 1076 M600 1048 L600 1076 M260 1054 L260 1070 M430 1054 L430 1070" width={5} dur={16} />
        <Stick x={660} y={968} h={100} lf={L - 10} color={RED} />
        {new Array(8).fill(0).map((_, i) => <Stick key={i} x={560 + i * 52} y={1100} h={80} lf={K - 6 - i * 2} />)}
        <Ink lf={A - 8} d="M150 1206 C 110 1190 130 1270 250 1276 C 370 1282 400 1206 270 1196 C 200 1190 150 1200 160 1224" color={RED} width={5} dur={14} />
      </svg>
      <Hand lf={L} x={90} y={975} size={70}>più di 3 metri</Hand>
      <Hand lf={K} x={90} y={1080} size={70} w={470}>più di 600 kg</Hand>
      <Hand lf={K - 10} x={640} y={1190} size={52} color={SLATE}>= 8 persone!</Hand>
      <Hand lf={A} x={90} y={1190} size={70} w={540}>fino a 40 anni</Hand>
    </Page>
  );
};

// ================= 3. OSSERVAZIONE: termocamera (sangue caldo) =================
export const Termico3: React.FC<SP> = ({dur, t0}) => {
  const {f, at} = useAt(t0);
  const heat = interpolate(f - at(w('caldo')), [0, 20], [0, 1], clamp);
  const p = sp(f - 3, 13, 160);
  return (
    <Page dur={dur}>
      <Typed lf={f - 2} txt="OSSERVAZIONE: TERMOCAMERA" x={80} y={290} />
      <div style={{position: 'absolute', left: 70, top: 360, width: 940, padding: 16, background: '#ffffff', boxShadow: '0 14px 30px rgba(6,33,61,.34)', transform: `rotate(${-1.5 + (1 - p) * 6}deg) scale(${0.9 + 0.1 * p})`}}>
        <div style={{position: 'relative', height: 520, overflow: 'hidden', background: 'radial-gradient(ellipse at 50% 50%, #12306e, #050b2a 75%)'}}>
          <AbsoluteFill style={{background: 'repeating-linear-gradient(0deg, rgba(255,255,255,.04) 0 2px, transparent 2px 6px)'}} />
          <div style={{position: 'absolute', left: 90, top: 120, filter: `hue-rotate(${-200 * heat}deg) saturate(${1 + 2 * heat}) brightness(${1 + 0.4 * heat})`}}><Tuna sp="rosso" w={720} f={f} /></div>
          <div style={{position: 'absolute', right: 30, top: 40, width: 26, height: 300, borderRadius: 13, background: 'linear-gradient(0deg, #2a5bff, #39d3ff, #ffe24a, #ff7a3d, #ff2d2d)', border: '3px solid #fff'}} />
          <div style={{position: 'absolute', left: 24, top: 18, fontFamily: 'Type', fontSize: 26, color: '#7fd0ff'}}>● REC</div>
        </div>
      </div>
      <svg width={W} height={1320} style={{position: 'absolute', left: 0, top: 0}}>
        <Ink lf={f - at(w('caldo')) - 6} d="M760 970 C 700 900 640 860 560 780" color={RED} width={6} dur={12} />
        <Ink lf={f - at(w('caldo')) - 14} d="M560 780 l30 4 M560 780 l8 28" color={RED} width={6} dur={6} />
      </svg>
      <Hand lf={f - at(w('caldo'))} x={620} y={960} size={70} color={RED} rot={-4}>sangue caldo!</Hand>
      <Hand lf={f - at(w("'acqua"))} x={80} y={985} size={60} w={540}>più caldo dell'acqua in cui nuota</Hand>
      <Hand lf={f - at(w('freddi'))} x={80} y={1125} size={60}>→ vive anche nei mari freddi</Hand>
      <Hand lf={f - at(w("'oceano"))} x={80} y={1200} size={60} color={BLUE}>→ e attraversa l'oceano</Hand>
    </Page>
  );
};

// ================= 4. MAPPA ANTICA: primavera, uova, Sicilia, Sardegna, tonnare =================
const bez = (a: P, c: P, b: P, t: number): P => [(1 - t) * (1 - t) * a[0] + 2 * (1 - t) * t * c[0] + t * t * b[0], (1 - t) * (1 - t) * a[1] + 2 * (1 - t) * t * c[1] + t * t * b[1]];
export const Mappa3: React.FC<SP> = ({dur, t0}) => {
  const {f, at} = useAt(t0);
  const z = interpolate(f, [at(w('entra')) - 4, at(w('uova'))], [0, 1], {...clamp, easing: Easing.inOut(Easing.cubic)});
  const z2 = interpolate(f, [at(w('italia')) - 6, at(w('italia')) + 14], [0, 1], {...clamp, easing: Easing.inOut(Easing.cubic)});
  const cam = lerpCam(lerpCam({cx: -2800, cy: -4650, w: 12500}, {cx: 650, cy: -4620, w: 4400}, z), {cx: 900, cy: -4750, w: 2700}, z2);
  const g = WP.gibilterra, m: P = [WP.sicilia[0] - 250, WP.sicilia[1] + 120];
  const t1 = interpolate(f, [4, at(w('entra'))], [0, 1], clamp), t2 = interpolate(f, [at(w('entra')), at(w('uova'))], [0, 1], clamp);
  const trail: P[] = [];
  for (let i = 0; i <= 50 * t1; i++) trail.push(toS(bez(WP.usa, [(WP.usa[0] + g[0]) / 2, WP.usa[1] - 2400], g, i / 50), cam));
  for (let i = 0; i <= 50 * t2; i++) trail.push(toS(bez(g, [(g[0] + m[0]) / 2, g[1] - 200], m, i / 50), cam));
  const cur = trail[trail.length - 1] ?? toS(WP.usa, cam);
  const eggs = f - at(w('uova'));
  const si = toS(WP.sicilia, cam), sa = toS([WP.sardegna[0] + 60, WP.sardegna[1]] as P, cam);
  const tn = f - at(w('tonnare'));
  return (
    <Page dur={dur}>
      <div style={{position: 'absolute', left: 50, top: 260, width: 980, height: 1060, overflow: 'hidden', border: `3px solid ${INK}`, outline: `1px solid ${SLATE}`, outlineOffset: 6}}>
        <div style={{position: 'absolute', left: -50, top: -260, width: W, height: 1920}}>
          <OldMap cam={cam} />
          <svg width={W} height={1920} style={{position: 'absolute'}}><polyline points={trail.map((p) => p.join(',')).join(' ')} fill="none" stroke={RED} strokeWidth={7} strokeDasharray="18 14" strokeLinecap="round" /></svg>
          {z2 < 0.5 && <div style={{position: 'absolute', left: cur[0] - 90, top: cur[1] - 40, filter: 'saturate(1.1)'}}><div style={{transform: 'scaleX(-1)'}}><Tuna sp="rosso" w={180} f={f} /></div></div>}
          {eggs >= 0 && z2 < 0.6 && new Array(22).fill(0).map((_, i) => {
            const s = toS([WP.sicilia[0] - 200 + (((i * 37) % 13) / 13 - 0.5) * 700, WP.sicilia[1] + (((i * 53) % 11) / 11 - 0.5) * 320] as P, cam);
            return <div key={i} style={{position: 'absolute', left: s[0] - 8, top: s[1] - 8, width: 16, height: 16, borderRadius: '50%', border: `3px solid ${RED}`, transform: `scale(${sp(eggs - i * 0.6, 8, 220)})`}} />;
          })}
          {f >= at(w('sicilia')) && <Stamp lf={f - at(w('sicilia'))} x={si[0] + 40} y={si[1] + 150} txt="SICILIA" sub="ITALIA" color={BLUE} size={34} round rot={-10} />}
          {f >= at(w('sardegna')) && <Stamp lf={f - at(w('sardegna'))} x={sa[0] - 150} y={sa[1] + 40} txt="SARDEGNA" sub="ITALIA" color={RED} size={30} round rot={8} />}
        </div>
        <Compass x={30} y={820} size={200} f={f} />
      </div>
      <Hand lf={f - 2} x={80} y={275} size={68} rot={-2}>{f >= at(w('peschiamo')) ? 'lo peschiamo anche in Italia' : 'ogni primavera, nel nostro mare'}</Hand>
      {tn >= 0 && (
        <div style={{position: 'absolute', left: 600, top: 370, width: 400, padding: 12, background: '#ffffff', boxShadow: '0 14px 30px rgba(6,33,61,.34)', transform: `rotate(4deg) scale(${sp(tn, 11, 170)})`, transformOrigin: '100% 0%'}}>
          <svg width={376} height={240} viewBox="0 0 376 240">
            <path d="M0 30 Q100 20 376 32" stroke={INK} strokeWidth="3" fill="none" />
            <text x="10" y="22" fontFamily="Hand" fontSize="26" fill={INK}>costa</text>
            <Ink lf={tn} d="M188 34 L188 100" dash="8 8" width={4} />
            {[0, 1, 2, 3].map((i) => <Ink key={i} lf={tn - 4 - i * 3} d={`M${40 + i * 78} 100 h70 v90 h-70 Z`} color={i === 3 ? RED : INK} width={4} dur={10} />)}
            <text x="188" y="228" textAnchor="middle" fontFamily="Hand" fontSize="30" fill={RED}>antiche tonnare: reti a camere</text>
          </svg>
        </div>
      )}
    </Page>
  );
};

// ================= 5. STORIA: grafico su carta millimetrata =================
const stock = (y: number) => (y <= 2007 ? 0.78 - ((y - 1990) / 17) * 0.58 : 0.2 + Math.pow((y - 2007) / 18, 1.3) * 0.72);
export const Storia3: React.FC<SP> = ({dur, t0}) => {
  const {f, at} = useAt(t0);
  const x0 = 90, x1 = 860, y0 = 600, y1 = 110;
  const X = (y: number) => x0 + ((y - 1990) / 35) * (x1 - x0), Y = (v: number) => y0 - v * (y0 - y1);
  const toA = interpolate(f, [at(w('anni', 2)) - 6, at(w('troppo'))], [1990, 2006.5], clamp);
  const toB = interpolate(f, [at(w('grazie')), at(w('popolare'))], [2006.5, 2025], clamp);
  const pa: string[] = [], pb: string[] = [];
  for (let y = 1990; y <= toA; y += 0.25) pa.push(`${X(y)},${Y(stock(y))}`);
  for (let y = 2006.5; y <= toB; y += 0.25) pb.push(`${X(y)},${Y(stock(y))}`);
  const p = sp(f - 3, 13, 160);
  return (
    <Page dur={dur}>
      <Hand lf={f - 2} x={80} y={280} size={70}>un po' di storia…</Hand>
      <div style={{position: 'absolute', left: 60, top: 380, width: 960, height: 700, background: '#f4fafc', backgroundImage: 'linear-gradient(rgba(31,78,140,.18) 1px, transparent 1px), linear-gradient(90deg, rgba(31,78,140,.18) 1px, transparent 1px), linear-gradient(rgba(31,78,140,.08) 1px, transparent 1px), linear-gradient(90deg, rgba(31,78,140,.08) 1px, transparent 1px)', backgroundSize: '100px 100px, 100px 100px, 20px 20px, 20px 20px', boxShadow: '0 14px 30px rgba(6,33,61,.3)', transform: `rotate(-1deg) scale(${0.92 + 0.08 * p})`, opacity: Math.min(1, (f - 3) / 5)}}>
        <svg width={960} height={700} style={{position: 'absolute'}}>
          <path d={`M${x0} ${y1 - 20} L${x0} ${y0} L${x1 + 20} ${y0}`} stroke={INK} strokeWidth={4} fill="none" />
          {[1990, 2000, 2010, 2020].map((y) => <text key={y} x={X(y)} y={y0 + 44} fontFamily="Hand" fontSize={36} textAnchor="middle" fill={INK}>{y}</text>)}
          <text x={x0 + 10} y={y1 - 30} fontFamily="Hand" fontSize={32} fill={SLATE}>tonni rossi in mare</text>
          <polyline points={pa.join(' ')} fill="none" stroke={RED} strokeWidth={9} strokeLinecap="round" strokeLinejoin="round" />
          <polyline points={pb.join(' ')} fill="none" stroke={GREEN} strokeWidth={9} strokeLinecap="round" strokeLinejoin="round" />
          {f >= at(w('2006')) && <Ink lf={f - at(w('2006'))} d={`M${X(2006)} ${y1} L${X(2006)} ${y0}`} dash="12 10" width={4} color={BLUE} />}
        </svg>
      </div>
      <PostIt lf={f - at(w('sparire'))} x={640} y={330} rot={6} w={340} txt="rischiava di sparire!" />
      <Stamp lf={f - at(w('2006'))} x={250} y={1190} txt="2006" sub="REGOLE UE · ICCAT" color={BLUE} size={44} round rot={-10} />
      <Hand lf={f - at(w('popolare'))} x={600} y={1110} size={68} color={GREEN} rot={-4}>è tornato! ✓</Hand>
    </Page>
  );
};

// ================= 6. DOCUMENTO: ICCAT + eBCD (carta d'identità del tonno) =================
export const Ebcd3: React.FC<SP> = ({dur, t0}) => {
  const {f, at} = useAt(t0);
  const card = f - at(w('documento'));
  const steps = ['cattura', 'nave', 'porto', 'vendita'];
  const pr = interpolate(f, [at(w('cattura')), at(w('vendita')) + 6], [0, 1], clamp);
  return (
    <Page dur={dur}>
      <Hand lf={f - 2} x={80} y={280} size={64}>chi controlla tutto?</Hand>
      <Stamp lf={f - at(w('commissione'))} x={790} y={420} txt="ICCAT" sub="ATLANTICO · MEDITERRANEO" color={BLUE} size={40} round rot={10} />
      {(() => {
        // carta nautica dell'area ICCAT: Atlantico + Mediterraneo (poi lascia il posto al documento)
        const camI = {cx: -2400, cy: -4700, w: 12400};
        const mo = Math.min(interpolate(f, [at(w('commissione')) - 4, at(w('commissione')) + 8], [0, 1], clamp), interpolate(f, [at(w('documento')) - 6, at(w('documento')) + 4], [1, 0], clamp));
        if (mo <= 0) return null;
        const lab: [string, P, number][] = [['OCEANO ATLANTICO', [WP.atl[0] - 200, WP.atl[1] + 250], w("'atlantico")], ['MEDITERRANEO', [WP.med[0] - 500, WP.med[1] - 420], w('mediterraneo')]];
        return (
          <div style={{position: 'absolute', left: 70, top: 520, width: 940, height: 520, overflow: 'hidden', border: `3px solid ${INK}`, outline: `1px solid ${SLATE}`, outlineOffset: 6, opacity: mo, transform: `scale(${0.94 + 0.06 * mo}) rotate(-0.8deg)`, boxShadow: '0 14px 30px rgba(6,33,61,.3)'}}>
            <div style={{position: 'absolute', left: -70, top: -700, width: W, height: 1920}}>
              <OldMap cam={camI} />
              {lab.map(([t, p, tt]) => {
                const q = toS(p, camI);
                const lf = f - at(tt);
                if (lf < 0) return null;
                return <div key={t} style={{position: 'absolute', left: q[0], top: q[1], transform: `translate(-50%,-50%) scale(${sp(lf, 10, 200)})`, fontFamily: 'Inter', fontWeight: 900, fontSize: 30, letterSpacing: 3, color: '#ffffff', background: BLUE, padding: '6px 14px', borderRadius: 8, boxShadow: '0 6px 12px rgba(6,33,61,.35)', whiteSpace: 'nowrap'}}>{t}</div>;
              })}
              {[[WP.atl, 0]].map(([p, i]) => {
                const q = toS(p as P, camI);
                return <div key={i as number} style={{position: 'absolute', left: q[0] - 70 + ((f * 0.8 + (i as number) * 40) % 140) - 70, top: q[1] - 60, opacity: Math.min(1, (f - at(w('protegge'))) / 6)}}><div style={{transform: 'scaleX(-1)'}}><Tuna sp="rosso" w={140} f={f + (i as number) * 9} /></div></div>;
              })}
            </div>
          </div>
        );
      })()}
      {card >= 0 && (
        <div style={{position: 'absolute', left: 70, top: 560, width: 940, height: 420, borderRadius: 18, background: 'repeating-radial-gradient(circle at 80% 30%, #f3f9fc 0 6px, #e1eef5 6px 7px), #f3f9fc', border: '3px solid #9a7432', boxShadow: '0 16px 34px rgba(6,33,61,.34)', transform: `perspective(1400px) rotateX(${(1 - sp(card, 12, 160)) * 60}deg) rotate(-1deg)`}}>
          <div style={{position: 'absolute', left: 30, top: 20, fontFamily: 'Serif', fontWeight: 900, fontSize: 40, color: INK}}>CARTA D'IDENTITÀ DEL TONNO</div>
          <div style={{position: 'absolute', right: 26, top: 30, fontFamily: 'Hand', fontSize: 30, color: '#9a7432'}}>(esempio)</div>
          <div style={{position: 'absolute', left: 30, top: 96, width: 250, height: 250, overflow: 'hidden', border: `3px solid ${INK}`}}><Img src={staticFile('img/tn_rosso_salto.jpg')} style={{width: '100%', height: '100%', objectFit: 'cover', objectPosition: '57% 42%', transform: 'scale(1.3)', filter: 'saturate(1.1)'}} /></div>
          <Typed lf={card - 2} txt={'SPECIE: TONNO ROSSO\nZONA: MEDITERRANEO\nDOCUMENTO: eBCD\nDALLA CATTURA\nALLA VENDITA'} x={310} y={100} size={34} />
          <svg width={600} height={50} style={{position: 'absolute', left: 310, top: 340}}>{new Array(50).fill(0).map((_, i) => <rect key={i} x={i * 12} y={0} width={(i * 7) % 3 === 0 ? 7 : 3} height={50} fill={INK} />)}</svg>
        </div>
      )}
      <Stamp lf={f - at(w('documento')) - 10} x={820} y={930} txt="eBCD ✓" color={RED} size={46} rot={-12} />
      {f >= at(w('cattura')) && (
        <svg width={W} height={1320} style={{position: 'absolute', left: 0, top: 0}}>
          <path d="M120 1080 L960 1080" stroke="rgba(13,43,76,.25)" strokeWidth={6} strokeDasharray="4 14" strokeLinecap="round" />
          <path d={`M120 1080 L${120 + 840 * pr} 1080`} stroke={RED} strokeWidth={6} strokeDasharray="4 14" strokeLinecap="round" />
          {steps.map((s, i) => (
            <g key={s}>
              <circle cx={120 + i * 280} cy={1080} r={18} fill={pr * 3 >= i - 0.05 ? RED : '#f4fafc'} stroke={INK} strokeWidth={4} />
              <text x={120 + i * 280} y={1140} textAnchor="middle" fontFamily="Hand" fontSize={40} fill={INK}>{s}</text>
            </g>
          ))}
        </svg>
      )}
      <PostIt lf={f - at(w("'identità"))} x={560} y={1170} rot={-4} w={440} size={42} txt="= la sua carta d'identità!" />
    </Page>
  );
};

// ================= 7/9. SCHEDE NATURALISTICHE: pinna gialla e tonno obeso =================
type Note = {lf: number; txt: string; color?: string};
const Notes: React.FC<{items: Note[]; y?: number}> = ({items, y = 975}) => (
  <>
    {items.map((n, i) => (
      <React.Fragment key={i}>
        <svg width={W} height={1320} style={{position: 'absolute', left: 0, top: 0}}><Ink lf={n.lf} d={`M90 ${y + 38 + i * 88} l14 14 l26 -30`} color={GREEN} width={7} dur={8} /></svg>
        <Hand lf={n.lf - 3} x={140} y={y + i * 88} size={64} color={n.color ?? INK}>{n.txt}</Hand>
      </React.Fragment>
    ))}
  </>
);
export const Gialla3: React.FC<SP> = ({dur, t0}) => {
  const {f, at} = useAt(t0);
  const fins = f - at(w('pinne'));
  return (
    <Page dur={dur} stain={[820, 1580, 280]}>
      <Typed lf={f - 2} txt="SCHEDA N° 2 — IL CUGINO TROPICALE" x={80} y={290} />
      <Taped lf={f - 4} src="tn_gialla" pos="78% 45%" x={70} y={360} w={620} h={380} rot={-2}>
        <svg width={620} height={380} style={{position: 'absolute', left: 0, top: 0}}><Ink lf={fins} d="M70 90 C 60 20 260 10 280 70 C 300 130 90 150 70 90" color={RED} width={6} dur={12} /></svg>
      </Taped>
      <Hanko lf={f - 14} x={780} y={380} jp="キハダ" read="kihada" size={70} />
      <Title lf={f - 8} it="Pinna gialla" lat="Thunnus albacares" />
      <Notes items={[{lf: f - at(w('tropicali')), txt: 'vive nei mari tropicali'}, {lf: f - at(w('piccolo')), txt: 'il più piccolo dei tre'}, {lf: fins, txt: 'pinne gialle', color: '#b88700'}, {lf: f - at(w('magra')), txt: 'carne chiara e magra'}]} />
      {f >= at(w('scatolette')) && (
        <svg width={260} height={220} viewBox="0 0 230 190" style={{position: 'absolute', left: 780, top: 990, transform: `rotate(-8deg) scale(${sp(f - at(w('scatolette')), 9, 200)})`}}>
          <ellipse cx="115" cy="160" rx="100" ry="24" fill="#d8dde4" stroke={INK} strokeWidth="4" />
          <rect x="15" y="40" width="200" height="120" fill="#e3e7ec" stroke={INK} strokeWidth="4" />
          <rect x="15" y="70" width="200" height="56" fill="#f2c230" stroke={INK} strokeWidth="3" />
          <text x="115" y="108" textAnchor="middle" fontFamily="Hand" fontSize="36" fill={INK}>TONNO</text>
          <ellipse cx="115" cy="40" rx="100" ry="24" fill="#f4f6f8" stroke={INK} strokeWidth="4" />
        </svg>
      )}
    </Page>
  );
};
export const Obeso3: React.FC<SP> = ({dur, t0}) => {
  const {f, at} = useAt(t0);
  const eye = f - at(w('occhi'));
  return (
    <Page dur={dur}>
      <Typed lf={f - 2} txt="SCHEDA N° 3 — IL MISTERIOSO" x={80} y={290} />
      <Taped lf={f - 4} src="tn_obeso" x={70} y={360} w={620} h={380} rot={2}>
        <svg width={620} height={380} style={{position: 'absolute', left: 0, top: 0}}><Ink lf={eye} d="M110 190 a38 38 0 1 0 0.1 0" color={RED} width={6} dur={10} /></svg>
      </Taped>
      {eye >= 0 && (
        <div style={{position: 'absolute', left: 700, top: 650, width: 260, height: 260, borderRadius: '50%', border: `10px solid ${INK}`, overflow: 'hidden', background: '#0b1a33', transform: `scale(${sp(eye - 6, 10, 180)})`, boxShadow: '0 16px 30px rgba(0,0,0,.35)'}}>
          <Img src={staticFile('img/tn_obeso.jpg')} style={{position: 'absolute', width: 1080 * 1.9, height: 640 * 1.9, left: -250 * 1.9 + 130, top: -320 * 1.9 + 130, maxWidth: 'none'}} />
        </div>
      )}
      {eye >= 6 && <svg width={W} height={1100} style={{position: 'absolute', left: 0, top: 0}}><path d="M955 880 l60 70" stroke={INK} strokeWidth={22} strokeLinecap="round" /></svg>}
      <Hanko lf={f - 14} x={790} y={330} jp="メバチ" read="mebachi" size={62} />
      <Title lf={f - 8} it="Tonno obeso" lat="Thunnus obesus" />
      <Notes items={[{lf: eye, txt: 'occhi enormi per vedere al buio'}, {lf: f - at(w('grassa')), txt: 'acqua fredda = carne più grassa'}, {lf: f - at(w('sashimi')), txt: 'in Giappone: sashimi', color: RED}]} />
    </Page>
  );
};

// ================= 8. DISCESA: finestra strappata sul fondale =================
export const Discesa3: React.FC<SP> = ({dur, t0}) => {
  const {f, at} = useAt(t0);
  const d = interpolate(f, [at(w('scendiamo')), at(w('luce'))], [0, 1], {...clamp, easing: Easing.inOut(Easing.quad)});
  const rev = f - at(w('misterioso'));
  const S = 800, IN = S * 0.81;
  return (
    <Page dur={dur} rose={[180, 1520, 420]}>
      <Hand lf={f - 2} x={80} y={276} size={64}>più giù, nel buio…</Hand>
      <Porthole lf={f - 3} src="tn_sub" x={60} y={360} size={S} zoom={1.15 + d * 0.5} filter={`brightness(${1 - 0.55 * d}) saturate(${1.25 - 0.5 * d})`}>
        {new Array(36).fill(0).map((_, i) => <div key={i} style={{position: 'absolute', left: (i * 97) % IN, top: (i * 173 + f * (1 + (i % 3))) % IN, width: 4 + (i % 3) * 2, height: 4 + (i % 3) * 2, borderRadius: '50%', background: 'rgba(220,240,255,.6)'}} />)}
        <div style={{position: 'absolute', left: ((f * 6) % 1100) - 300, top: 110 - d * 240, opacity: 1 - d}}><div style={{transform: 'scaleX(-1)'}}><Tuna sp="gialla" w={300} f={f} /></div></div>
        {rev >= 0 && <div style={{position: 'absolute', left: 20, top: 190, transform: `scale(${sp(rev, 10, 160)})`}}><Tuna sp="obeso" w={610} f={f} glow="rgba(110,160,255,.6)" /></div>}
      </Porthole>
      {/* profondimetro d'ottone */}
      <div style={{position: 'absolute', left: 900, top: 380, width: 84, height: 720, borderRadius: 42, background: 'linear-gradient(90deg, #7a5516, #f5d985 40%, #b8862b)', boxShadow: '0 12px 24px rgba(6,33,61,.4)'}}>
        <div style={{position: 'absolute', left: 14, right: 14, top: 18, bottom: 18, borderRadius: 30, background: 'linear-gradient(180deg, #7fd0ef, #1565a8 45%, #04172e)'}} />
        <div style={{position: 'absolute', left: 6, top: 18 + d * 640, width: 72, height: 40, marginTop: -20, borderRadius: 20, background: '#ffd84a', border: '4px solid #fff', boxShadow: '0 4px 10px rgba(0,0,0,.4)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'Inter', fontWeight: 900, fontSize: 16, color: INK}}>▼</div>
      </div>
      <Hand lf={f - at(w('fredda'))} x={90} y={1180} size={68} color={BLUE}>acqua fredda</Hand>
      <Hand lf={f - at(w('luce'))} x={560} y={1180} size={68} color={BLUE}>poca luce</Hand>
      <Stamp lf={f - at(w('obeso'))} x={720} y={420} txt="TONNO OBESO" color={BLUE} size={40} rot={8} />
    </Page>
  );
};

// ================= 10. LA PROMESSA: si apre la busta + ritaglio di giornale da Tokyo =================
export const Payoff3: React.FC<SP> = ({dur, t0}) => {
  const {f, at} = useAt(t0);
  const auct = f >= at(w('gennaio'));
  const op = interpolate(f, [at(w('promessa')), at(w('promessa')) + 12], [0, 1], clamp);
  const card = f - at(w('vale'));
  const king = f - at(w('re', 3));
  const np = f - at(w('gennaio'));
  return (
    <Page dur={dur} stain={[40, 1570, 260]}>
      {!auct && (
        <>
          <Hand lf={f - 2} x={80} y={280} size={70}>apriamo la bottiglia…</Hand>
          {card >= 0 && (
            <div style={{position: 'absolute', left: 240, top: 640 - 300 * Math.min(1, sp(card, 12, 150)), width: 600, padding: 22, background: '#ffffff', boxShadow: '0 20px 40px rgba(6,33,61,.34)', transform: `rotate(${-3 + 3 * Math.min(1, sp(card))}deg)`, textAlign: 'center'}}>
              <div style={{height: 280, overflow: 'hidden'}}><Img src={staticFile('img/tn_rosso_salto.jpg')} style={{width: '100%', height: '100%', objectFit: 'cover', objectPosition: '55% 40%'}} /></div>
              <div style={{height: 84, marginTop: 10, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
                {king >= 0 ? <div style={{fontFamily: 'Serif', fontWeight: 900, fontSize: 64, color: RED, transform: `scale(${sp(king, 8, 200)})`}}>il tonno rosso!</div> : <div style={{fontFamily: 'Serif', fontWeight: 900, fontSize: 64, color: SLATE}}>?</div>}
              </div>
            </div>
          )}
          <Bottle x={240} y={790} w={600} f={f} open={op} />
          <Hand lf={f - at(w('villa', 2))} x={120} y={1180} size={56} w={840} align="center">vale più di una villa</Hand>
        </>
      )}
      {auct && (
        <div style={{position: 'absolute', left: 55, top: 290, width: 970, height: 980, background: '#f1ece0', boxShadow: '0 16px 34px rgba(6,33,61,.34)', transform: `rotate(-1.2deg) scale(${0.92 + 0.08 * Math.min(1, sp(np, 13, 160))})`, padding: '26px 34px', clipPath: 'polygon(0 1%, 4% 0, 12% 1%, 25% 0, 40% 1%, 55% 0, 70% 1%, 85% 0, 100% 1%, 99% 30%, 100% 60%, 99% 100%, 80% 99%, 60% 100%, 40% 99%, 20% 100%, 0 99%, 1% 60%, 0 30%)'}}>
          <div style={{fontFamily: 'Serif', fontWeight: 900, fontSize: 64, color: INK, textAlign: 'center', borderBottom: `4px double ${INK}`, paddingBottom: 6}}>CRONACHE DEL MARE</div>
          <div style={{fontFamily: 'Type', fontSize: 26, color: INK, display: 'flex', justifyContent: 'space-between', margin: '8px 0 14px'}}><span>TOKYO · GENNAIO 2026</span><span>ASTA DI INIZIO ANNO</span></div>
          <div style={{fontFamily: 'Serif', fontWeight: 900, fontSize: 52, lineHeight: 1.08, color: INK}}>Tonno rosso da 243 kg venduto per oltre 3 milioni di dollari</div>
          <div style={{height: 380, marginTop: 18, overflow: 'hidden'}}><Img src={staticFile('img/tn_asta.jpg')} style={{width: '100%', height: '100%', objectFit: 'cover', filter: 'grayscale(1) contrast(1.25) brightness(1.05)'}} /></div>
          <div style={{display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 18, marginTop: 18}}>
            {[0, 1, 2].map((c) => <div key={c}>{new Array(5).fill(0).map((_, i) => <div key={i} style={{height: 10, margin: '8px 0', background: 'rgba(13,43,76,.22)', width: `${70 + ((c * 13 + i * 17) % 30)}%`}} />)}</div>)}
          </div>
        </div>
      )}
      {auct && <Hand lf={f - at(w('milioni'))} x={520} y={1140} size={76} color={RED} rot={-5}>$ 3.000.000+</Hand>}
      {auct && <PostIt lf={f - at(w('lusso'))} x={70} y={1120} rot={-6} w={420} size={44} txt="= una villa di lusso!" />}
      {auct && <Stamp lf={f - at(w('record'))} x={760} y={760} txt="RECORD STORICO" color={RED} size={50} rot={-14} />}
    </Page>
  );
};

// ================= 11. GIAPPONE: rotta + i tre tagli (赤身 中トロ 大トロ) =================
export const Tagli3: React.FC<SP> = ({dur, t0}) => {
  const {f, at} = useAt(t0);
  const route = f < at(w('giapponesi'));
  const cuts: [string, string, string, string, number, string][] = [
    ['赤身', 'AKAMI', 'magro e rosso', '#c0262d', w('kami'), 'M150 300 C 280 210 560 200 760 260 L760 330 C 560 320 330 322 150 340 Z'],
    ['中トロ', 'CHUTORO', 'semigrasso', '#e8706f', w('shutoro'), 'M150 340 C 330 322 560 320 760 330 L760 372 C 560 384 330 392 170 384 Z'],
    ['大トロ', 'OTORO', 'la pancia, il più pregiato', '#f3b0aa', w('toro'), 'M170 384 C 330 392 560 384 760 372 C 700 430 520 456 390 452 C 280 448 200 428 170 384 Z'],
  ];
  return (
    <Page dur={dur}>
      {route ? (
        <>
          <Hand lf={f - 2} x={80} y={280} size={62} w={920}>dai nostri mari… alle tavole giapponesi</Hand>
          <Stamp lf={f - 6} x={250} y={560} txt="ITALIA" sub="PARTENZA" color={GREEN} size={46} round rot={-8} />
          <Stamp lf={f - 14} x={790} y={560} txt="GIAPPONE" sub="ARRIVO" color={RED} size={48} rot={9} />
          <svg width={W} height={1320} style={{position: 'absolute', left: 0, top: 0}}>
            <Ink lf={f - 10} d="M330 560 C 450 420 650 420 720 540" dash="16 12" color={INK} width={6} />
            {(() => {
              const u = interpolate(f, [10, 10 + Math.max(24, at(w('tavole')) - 12)], [0, 1], {...clamp, easing: Easing.inOut(Easing.quad)});
              const B = (a: number, b: number, c: number, d: number) => (1 - u) ** 3 * a + 3 * (1 - u) ** 2 * u * b + 3 * (1 - u) * u * u * c + u ** 3 * d;
              const D = (a: number, b: number, c: number, d: number) => 3 * (1 - u) ** 2 * (b - a) + 6 * (1 - u) * u * (c - b) + 3 * u * u * (d - c);
              const ang = Math.atan2(D(560, 420, 420, 540), D(330, 450, 650, 720)) * 57.3;
              return f >= 10 ? <Ship x={B(330, 450, 650, 720)} y={B(560, 420, 420, 540) - 8} s={0.55} rot={ang * 0.5 + Math.sin(f / 6) * 4} /> : null;
            })()}
          </svg>
          <Taped lf={f - at(w('tavole'))} src="tn_tokyo" x={300} y={760} w={480} h={380} rot={-3} caption="Tokyo" />
        </>
      ) : (
        <>
          <Taped lf={f - at(w('giapponesi'))} src="tn_zakoba" x={80} y={290} w={920} h={300} rot={-1} caption="mercato del pesce, stampa giapponese" />
          <svg width={W} height={1320} viewBox={`0 -480 ${W} 1320`} style={{position: 'absolute', left: 0, top: 0}}>
            {cuts.map(([, , , c, t, d]) => <path key={d} d={d} fill={c} opacity={f >= at(t) ? 0.85 : 0} />)}
            <Ink lf={f - at(w('giapponesi')) - 6} d="M150 300 C 280 210 560 200 760 260 L840 200 C 830 260 830 300 840 320 C 830 340 830 380 840 440 L760 372 C 700 430 520 456 390 452 C 280 448 200 428 150 300 M180 300 a8 8 0 1 0 0.1 0" width={6} dur={20} />
          </svg>
          {cuts.map(([jp, rom, sub, c, t], i) => {
            const lf = f - at(t);
            if (lf < 0) return null;
            return (
              <div key={rom} style={{position: 'absolute', left: 80, top: 1000 + i * 100, display: 'flex', alignItems: 'center', gap: 18, transform: `translateX(${(1 - Math.min(1, sp(lf))) * -300}px)`, opacity: Math.min(1, lf / 4)}}>
                <span style={{fontFamily: 'JP', fontWeight: 700, fontSize: 46, color: '#fff7ea', background: c, padding: '4px 12px', borderRadius: 8}}>{jp}</span>
                <span style={{fontFamily: 'Inter', fontWeight: 900, fontSize: 46, color: INK}}>{rom}</span>
                <span style={{fontFamily: 'Hand', fontWeight: 700, fontSize: 42, color: SLATE}}>{sub}</span>
              </div>
            );
          })}
        </>
      )}
    </Page>
  );
};

// ================= 12. PENSIERO: anni di oceano, secoli di tradizione =================
export const Quote3: React.FC<SP> = ({dur, t0}) => {
  const {f, at} = useAt(t0);
  return (
    <Page dur={dur} stain={[640, 300, 300]}>
      <Hand lf={f - at(w('guardarlo')) + 2} x={80} y={300} size={68} w={920}>non si compra per guardarlo,</Hand>
      <Hand lf={f - at(w('gustarlo'))} x={80} y={390} size={90} color={RED}>ma per gustarlo.</Hand>
      <Hand lf={f - at(w('anni', 3))} x={80} y={560} size={74} color={BLUE}>anni di oceano,</Hand>
      <Hand lf={f - at(w('secoli'))} x={80} y={650} size={74} color={BLUE}>secoli di tradizione</Hand>
      <svg width={W} height={900} style={{position: 'absolute', left: 0, top: 0}}><Ink lf={f - at(w('secoli')) - 6} d="M86 760 q22 -16 44 0 t44 0 t44 0 t44 0 t44 0 t44 0 t44 0 t44 0 t44 0 t44 0" color={BLUE} width={5} dur={18} /></svg>
      <Taped lf={f - at(w('tavola'))} src="tn_sashimi" x={520} y={800} w={460} h={330} rot={5} />
      <Stamp lf={f - at(w('prestigiosi'))} x={280} y={1000} txt="ECCELLENZA" sub="DAMA RESERVÈE" color={RED} size={40} round rot={-10} />
    </Page>
  );
};

// ================= 13. IN CUCINA: schede ricetta =================
export const Cucina3: React.FC<SP> = ({dur, t0}) => {
  const {f, at} = useAt(t0);
  const cards: [string, string, string, number, string | null][] = [
    ['Tonno rosso', 'crudo', 'la ventresca si scioglie in bocca', w('crudo', 1), 'tn_sashimi'],
    ['Pinna gialla', 'scottato', 'in padella', w('padella'), null],
    ['Tonno obeso', 'sushi e tartare', 'crudo, ma abbattuto', w('sushi'), 'tn_tartare'],
  ];
  return (
    <Page dur={dur}>
      <Hand lf={f - 2} x={80} y={280} size={70}>in cucina</Hand>
      {cards.map(([n, t, sub, tt, ph], i) => {
        const lf = f - at(tt) + 4;
        if (lf < 0) return null;
        const p = sp(lf, 12, 170);
        return (
          <div key={n} style={{position: 'absolute', left: 60, top: 380 + i * 300, width: 960, height: 270, background: '#ffffff', backgroundImage: 'linear-gradient(rgba(31,78,140,.18) 1px, transparent 1px)', backgroundSize: '100% 44px', borderTop: `8px solid ${RED}`, boxShadow: '0 14px 26px rgba(6,33,61,.28)', transform: `rotate(${[-1.5, 1.2, -1][i]}deg) translateY(${(1 - Math.min(1, p)) * 80}px)`, opacity: Math.min(1, lf / 4), display: 'flex', gap: 26, alignItems: 'center', padding: '0 26px'}}>
            <div style={{position: 'absolute', left: 470, top: -18, width: 26, height: 26, borderRadius: '50%', background: RED, boxShadow: '0 4px 6px rgba(0,0,0,.4)'}} />
            <div style={{width: 230, height: 210, flex: 'none', overflow: 'hidden', border: `3px solid ${INK}`, background: '#f3e6d6', display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
              {ph ? <Img src={staticFile(`img/${ph}.jpg`)} style={{width: '100%', height: '100%', objectFit: 'cover'}} /> : (
                <svg width={200} height={150} viewBox="0 0 200 144"><path d="M14 30 C40 6 150 2 182 26 C200 48 196 112 170 128 C130 146 50 142 22 122 C2 104 0 48 14 30 Z" fill="#ef9a9a" stroke={INK} strokeWidth="5" />{[0, 1, 2, 3, 4].map((k) => <path key={k} d={`M${30 + k * 34} 20 L${10 + k * 34} 124`} stroke="#4a2410" strokeWidth="9" opacity={interpolate(lf, [6, 18], [0, 0.85], clamp)} />)}</svg>
              )}
            </div>
            <div>
              <div style={{fontFamily: 'Type', fontSize: 30, color: SLATE}}>{n.toUpperCase()}</div>
              <div style={{fontFamily: 'Hand', fontWeight: 700, fontSize: 84, color: INK, lineHeight: 1}}>{t}</div>
              <div style={{fontFamily: 'Hand', fontWeight: 700, fontSize: 40, color: SLATE}}>{sub}</div>
            </div>
          </div>
        );
      })}
    </Page>
  );
};

// ================= 14. CONSIGLIO: cartellino del tonno abbattuto =================
export const Abbatti3: React.FC<SP> = ({dur, t0}) => {
  const {f, at} = useAt(t0);
  const temp = interpolate(f, [at(w('abbattuto')), at(w('freddo')) + 10], [4, -20], {...clamp, easing: Easing.out(Easing.cubic)});
  const rows: [string, number][] = [['abbattuto a -20 °C', w('abbattuto')], ['conservato al freddo', w('freddo')], ['regole HACCP', w('hccp')]];
  const p = sp(f - 3, 12, 150);
  const lvl = interpolate(temp, [-20, 4], [0.1, 0.62]);
  return (
    <Page dur={dur}>
      <Hand lf={f - 2} x={80} y={280} size={70}>un piccolo consiglio</Hand>
      <div style={{position: 'absolute', left: 90, top: 400, width: 640, height: 720, background: '#fffaf0', border: `4px solid #9a7432`, borderRadius: '30px 30px 16px 16px', boxShadow: '0 18px 34px rgba(6,33,61,.32)', transform: `rotate(${-2 + Math.sin(f / 18) * 1.2}deg) translateY(${(1 - Math.min(1, p)) * -200}px)`, transformOrigin: '50% -60px'}}>
        <div style={{position: 'absolute', left: 290, top: 26, width: 44, height: 44, borderRadius: '50%', border: '6px solid #9a7432', background: '#fdf6e6'}} />
        <div style={{position: 'absolute', left: 30, top: 100, fontFamily: 'Type', fontSize: 38, color: INK, width: 580}}>TONNO DA MANGIARE CRUDO</div>
        {rows.map(([t, tt], i) => {
          const lf = f - at(tt);
          return (
            <div key={t} style={{position: 'absolute', left: 30, top: 250 + i * 120, display: 'flex', alignItems: 'center', gap: 18}}>
              <svg width={60} height={60}><rect x="4" y="4" width="52" height="52" fill="none" stroke={INK} strokeWidth="4" /><Ink lf={lf} d="M12 30 L26 46 L52 10" color={GREEN} width={7} dur={8} /></svg>
              <span style={{fontFamily: 'Hand', fontWeight: 700, fontSize: 54, color: lf >= 0 ? INK : 'rgba(13,43,76,.35)'}}>{t}</span>
            </div>
          );
        })}
      </div>
      <svg width={240} height={760} viewBox="0 0 120 380" style={{position: 'absolute', left: 790, top: 400}}>
        <rect x="35" y="10" width="30" height="300" rx="15" fill="#ffffff" stroke={INK} strokeWidth="4" />
        <circle cx="50" cy="330" r="34" fill={temp < 0 ? '#3a7bd5' : RED} stroke={INK} strokeWidth="4" />
        <rect x="43" y={310 - 300 * lvl} width="14" height={300 * lvl + 4} fill={temp < 0 ? '#3a7bd5' : RED} />
        {[-20, -10, 0, 10].map((v) => { const yy = 310 - 300 * interpolate(v, [-20, 4], [0.1, 0.62]); return <g key={v}><line x1="65" x2="78" y1={yy} y2={yy} stroke={INK} strokeWidth="3" /><text x="80" y={yy + 6} fontFamily="Hand" fontSize="18" fill={INK}>{v}°</text></g>; })}
      </svg>
      <Hand lf={f - at(w('abbattuto'))} x={790} y={1180} size={60} color={BLUE}>{Math.round(temp)} °C</Hand>
      <Stamp lf={f - at(w('hccp'))} x={560} y={1060} txt="HACCP" sub="SICUREZZA ALIMENTARE" color={BLUE} size={40} round rot={-8} />
    </Page>
  );
};

// ================= 15. ULTIMA PAGINA: sondaggio a crocette =================
export const Poll3: React.FC<SP> = ({dur, t0}) => {
  const {f, at} = useAt(t0);
  const opts: [string, 'rosso' | 'gialla' | 'obeso'][] = [['Tonno rosso', 'rosso'], ['Pinna gialla', 'gialla'], ['Tonno obeso', 'obeso']];
  return (
    <Page dur={dur + 30}>
      <Hand lf={f - 2} x={80} y={300} size={100} w={920} rot={-3}>e tu, quale hai assaggiato?</Hand>
      {opts.map(([t, s], i) => (
        <div key={t} style={{position: 'absolute', left: 90, top: 640 + i * 190, display: 'flex', alignItems: 'center', gap: 24, opacity: Math.min(1, (f - 6 - i * 4) / 5)}}>
          <svg width={86} height={86}><rect x="6" y="6" width="74" height="74" fill="none" stroke={INK} strokeWidth="6" /></svg>
          <span style={{fontFamily: 'Hand', fontWeight: 700, fontSize: 76, color: INK, width: 420}}>{t}</span>
          <div style={{transform: 'scale(.9)'}}><Tuna sp={s} w={300} f={f + i * 7} /></div>
        </div>
      ))}
      <Hand lf={f - at(w('scrivilo'))} x={80} y={1240} size={78} color={RED} w={920} align="center">scrivilo nei commenti!</Hand>
    </Page>
  );
};
