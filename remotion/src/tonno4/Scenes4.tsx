import React from 'react';
import {AbsoluteFill, Img, OffthreadVideo, Sequence, interpolate, Easing, staticFile, useCurrentFrame} from 'remotion';
import {FPS, W} from '../theme';
import {lerpCam, P, WP, toS} from '../tonno/Kit';
import {w} from '../tonno2/S2';
import WT from '../tonno2/wt.json';
// prima occorrenza di una parola dopo l'istante t (evita omonimi più indietro nel testo)
export const wa = (word: string, t: number): number => (WT as {w: string; s: number}[]).find((x) => x.w === word && x.s >= t)!.s;
import {Count, FadeIn, Feature, Footage, Frame, PhotoBg, GIALLA, GOLD, GOLD_GRAD, GOLD_L, Glass, Head, Kicker, NAVY, NightMap, OBESO, Pill, ROSSO, Rule, SILVER, Seal, Stat, TUNA_BODY, TUNA_FINLETS, TUNA_FINS, TUNA_PEC, TUNA_TAIL, clamp, ease, fmt, sp} from './Kit4';

type SP = {dur: number; t0: number};
const useAt = (t0: number) => {
  const f = useCurrentFrame();
  return {f, at: (s: number) => Math.round((s - t0) * FPS)};
};
// inquadratura con dissolvenza d'ingresso
const Shot: React.FC<{from: number; dur: number; children: React.ReactNode}> = ({from, dur, children}) => (
  <Sequence from={from} durationInFrames={Math.max(1, dur)}>
    <FadeIn frames={10}>{children}</FadeIn>
  </Sequence>
);
// visibile tra due momenti, con dissolvenza
const Between: React.FC<{f: number; a: number; b?: number; children: React.ReactNode; fade?: number}> = ({f, a, b = 1e9, children, fade = 8}) => {
  if (f < a - 1 || f > b + fade) return null;
  const o = Math.min(interpolate(f, [a, a + fade], [0, 1], clamp), interpolate(f, [b, b + fade], [1, 0], clamp));
  return <AbsoluteFill style={{opacity: o}}>{children}</AbsoluteFill>;
};

// ---------------- Pittogramma di persona (stile segnaletica) ----------------
const Person: React.FC<{x: number; y: number; h: number; color?: string}> = ({x, y, h, color = SILVER}) => {
  const k = h / 192;
  return (
    <g transform={`translate(${x} ${y}) scale(${k})`} fill={color}>
      <circle cx={0} cy={15} r={15} />
      <rect x={-19} y={34} width={38} height={80} rx={12} />
      <rect x={-31} y={38} width={10} height={66} rx={5} />
      <rect x={21} y={38} width={10} height={66} rx={5} />
      <rect x={-17} y={104} width={15} height={88} rx={6} />
      <rect x={2} y={104} width={15} height={88} rx={6} />
    </g>
  );
};
// ---------------- Silhouette del tonno ----------------
const TunaShape: React.FC<{fill: string; stroke?: string; sw?: number; eye?: boolean}> = ({fill, stroke, sw = 3, eye = true}) => (
  <g>
    <path d={TUNA_TAIL} fill={fill} stroke={stroke} strokeWidth={sw} />
    <path d={TUNA_FINS} fill={fill} stroke={stroke} strokeWidth={sw} />
    <path d={TUNA_FINLETS} fill={fill} />
    <path d={TUNA_BODY} fill={fill} stroke={stroke} strokeWidth={sw} />
    <path d={TUNA_PEC} fill="rgba(0,0,0,.18)" />
    <path d="M176 140 C160 180 162 224 180 262" fill="none" stroke="rgba(0,0,0,.25)" strokeWidth={4} />
    {eye && <circle cx={96} cy={186} r={11} fill="rgba(0,0,0,.55)" />}
  </g>
);

// ---------------- La famiglia: trittico con le tre specie ----------------
const FAM = [
  {src: 'tn_rosso_salto', pos: '70% 42%', name: 'TONNO ROSSO', lat: 'Thunnus thynnus', col: ROSSO, z: 1.15},
  {src: 'tn_gialla', pos: '92% 32%', name: 'PINNA GIALLA', lat: 'Thunnus albacares', col: GIALLA, z: 1},
  {src: 'tn_obeso', pos: '24% 50%', name: 'TONNO OBESO', lat: 'Thunnus obesus', col: OBESO, z: 1.05},
];
export const Trip: React.FC<{lf: number; y?: number; h?: number; mystery?: number; focus?: number; fp?: number}> = ({lf, y = 360, h = 700, mystery = 0, focus = -1, fp = 0}) => {
  if (lf < 0) return null;
  return (
    <>
      {FAM.map((m, i) => {
        const p = ease(lf - i * 5, 0, 16);
        const isF = focus === i;
        const dim = focus >= 0 && !isF ? fp : 0;
        const sc = isF ? 1 + 0.07 * fp : 1 - 0.05 * dim;
        return (
          <div key={m.name} style={{position: 'absolute', left: 60 + i * 330, top: y, width: 300, height: h, borderRadius: 24, overflow: 'hidden', border: `${isF ? 3 : 1.5}px solid ${isF && fp > 0.5 ? GOLD_L : 'rgba(212,180,122,.55)'}`, boxShadow: isF && fp > 0 ? `0 0 ${36 * fp}px rgba(243,226,184,${0.55 * fp}), 0 16px 32px rgba(0,0,0,.5)` : '0 16px 32px rgba(0,0,0,.5)', opacity: p, transform: `translateY(${(1 - p) * 80}px) scale(${sc})`, zIndex: isF ? 2 : 1}}>
            <Img src={staticFile(`img/${m.src}.jpg`)} style={{width: '100%', height: '100%', objectFit: 'cover', objectPosition: m.pos, transform: `scale(${m.z})`}} />
            <div style={{position: 'absolute', inset: 0, background: 'linear-gradient(0deg, rgba(3,9,18,.92) 0%, rgba(3,9,18,.1) 45%, rgba(3,9,18,.25) 100%)'}} />
            <div style={{position: 'absolute', left: 22, top: 18, fontFamily: 'Play', fontWeight: 700, fontStyle: 'italic', fontSize: 34, color: GOLD}}>{`0${i + 1}`}</div>
            <div style={{position: 'absolute', left: 0, right: 0, bottom: 26, textAlign: 'center'}}>
              <div style={{width: 40, height: 3, background: m.col, margin: '0 auto 12px'}} />
              <div style={{fontFamily: 'Inter', fontWeight: 800, fontSize: 25, letterSpacing: 2, color: '#fff'}}>{m.name}</div>
              <div style={{fontFamily: 'Play', fontWeight: 500, fontStyle: 'italic', fontSize: 23, color: GOLD_L, marginTop: 4}}>{m.lat}</div>
            </div>
            {mystery > 0 && (
              <AbsoluteFill style={{background: `rgba(4,12,24,${0.78 * mystery})`, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
                <div style={{fontFamily: 'Play', fontWeight: 700, fontSize: 170, color: 'transparent', backgroundImage: GOLD_GRAD, WebkitBackgroundClip: 'text', backgroundClip: 'text', opacity: mystery, transform: `scale(${0.8 + 0.2 * mystery})`}}>?</div>
              </AbsoluteFill>
            )}
            {dim > 0 && <AbsoluteFill style={{background: `rgba(4,12,24,${0.72 * dim})`}} />}
          </div>
        );
      })}
    </>
  );
};

// ================= 1. APERTURA =================
export const Hook4: React.FC<SP> = ({dur, t0}) => {
  const {f, at} = useAt(t0);
  const fam = at(w('famiglia')), uno = at(w('uno')), quindi = at(w('quindi'));
  return (
    <AbsoluteFill>
      <Sequence durationInFrames={fam + 10}><Footage src="cut" start={8} dur={fam + 10} z0={1.02} z1={1.1} dim={0.25} /></Sequence>
      <Shot from={fam} dur={uno - fam + 10}><Footage src="rays" dur={uno - fam + 10} dim={0.45} /></Shot>
      <Shot from={uno} dur={quindi - uno + 10}><Footage src="villa" dur={quindi - uno + 10} z0={1.14} z1={1.02} dim={0.22} /></Shot>
      <Shot from={quindi} dur={dur - quindi}><Footage src="rays" start={6} dur={dur - quindi} dim={0.5} /></Shot>
      <Between f={f} a={0} b={fam - 6} fade={6}>
        <Kicker lf={f - 2} y={290}>LA FAMIGLIA DEL TONNO</Kicker>
        <Head lf={f - 3} y={340} size={116} lines={['Il tonno è', 'tutto uguale?']} />
        <Head lf={f - at(w('assolutamente'))} y={612} size={86} italic weight={600} gold lines={['Assolutamente no.']} />
      </Between>
      <Between f={f} a={fam} b={uno - 6}>
        <Kicker lf={f - fam} y={270} align="center">TRE TONNI · TRE SEGRETI</Kicker>
        <Trip lf={f - fam - 2} y={340} h={760} />
      </Between>
      <Between f={f} a={uno} b={quindi - 6}>
        <Kicker lf={f - uno} y={300}>UNO DI LORO</Kicker>
        <Head lf={f - at(w('costa'))} y={350} size={92} lines={['vale più di una', 'villa con piscina']} />
        <Rule lf={f - at(w('villa')) - 4} y={580} w={300} />
      </Between>
      <Between f={f} a={quindi}>
        <Head lf={f - quindi} y={250} size={84} align="center" lines={['Quale dei tre?']} />
        <Trip lf={f - quindi} y={400} h={700} mystery={1} />
        <Kicker lf={f - at(w('fine'))} y={1140} align="center">LO SCOPRI ALLA FINE</Kicker>
      </Between>
    </AbsoluteFill>
  );
};

// ---------------- Pannelli "esempio" del re ----------------
const ExLength: React.FC<{lf: number}> = ({lf}) => {
  const p = ease(lf, 6, 30);
  const m = 120; // px per metro
  return (
    <Glass lf={lf} x={60} y={880} w={960} h={380} pad={26}>
      <div style={{fontFamily: 'Inter', fontWeight: 700, fontSize: 19, letterSpacing: 5, color: GOLD}}>LUNGHEZZA · IN SCALA</div>
      <svg width={908} height={300} style={{position: 'absolute', left: 26, top: 62}}>
        <line x1={0} x2={908} y1={262} y2={262} stroke="rgba(233,236,241,.35)" strokeWidth={2} />
        <Person x={70} y={262 - 1.75 * m} h={1.75 * m} />
        <text x={70} y={262 - 1.75 * m - 14} textAnchor="middle" fontFamily="Inter" fontWeight={600} fontSize={24} fill={SILVER}>1,75 m</text>
        <g transform={`translate(190 ${262 - 0.8 * m}) scale(${(3 * m) / 1000})`} opacity={p}>
          <TunaShape fill="#7f97b6" />
        </g>
        <g opacity={p}>
          <line x1={190} x2={190 + 3 * m * p} y1={262 - 0.8 * m - 30} y2={262 - 0.8 * m - 30} stroke={GOLD} strokeWidth={3} />
          <line x1={190} x2={190} y1={262 - 0.8 * m - 42} y2={262 - 0.8 * m - 18} stroke={GOLD} strokeWidth={3} />
          <line x1={190 + 3 * m} x2={190 + 3 * m} y1={262 - 0.8 * m - 42} y2={262 - 0.8 * m - 18} stroke={GOLD} strokeWidth={3} opacity={p > 0.95 ? 1 : 0} />
        </g>
        <text x={190 + 1.5 * m} y={262 - 0.8 * m - 46} textAnchor="middle" fontFamily="Play" fontWeight={700} fontSize={52} fill={GOLD_L} opacity={p}>oltre 3 m</text>
      </svg>
    </Glass>
  );
};
const ExWeight: React.FC<{lf: number}> = ({lf}) => (
  <Glass lf={lf} x={60} y={880} w={960} h={380} pad={26}>
    <div style={{fontFamily: 'Inter', fontWeight: 700, fontSize: 19, letterSpacing: 5, color: GOLD}}>PESO</div>
    <div style={{display: 'flex', alignItems: 'baseline', gap: 10, marginTop: 4}}>
      <span style={{fontFamily: 'Play', fontWeight: 700, fontSize: 96, lineHeight: 1, color: 'transparent', backgroundImage: GOLD_GRAD, WebkitBackgroundClip: 'text', backgroundClip: 'text'}}>oltre <Count lf={lf} to={600} /></span>
      <span style={{fontFamily: 'Play', fontWeight: 600, fontSize: 48, color: GOLD_L}}>kg</span>
    </div>
    <svg width={908} height={150} style={{position: 'absolute', left: 26, top: 190}}>
      {new Array(8).fill(0).map((_, i) => <g key={i} opacity={ease(lf - 8 - i * 3, 0, 8)}><Person x={46 + i * 66} y={14} h={118} /></g>)}
      <text x={600} y={70} fontFamily="Play" fontWeight={600} fontSize={44} fill="#fff" opacity={ease(lf - 34, 0, 10)}>≈ 8 persone</text>
      <text x={600} y={112} fontFamily="Inter" fontWeight={400} fontSize={26} fill="rgba(233,236,241,.75)" opacity={ease(lf - 34, 0, 10)}>da 75 kg l'una</text>
    </svg>
  </Glass>
);
const ExAge: React.FC<{lf: number}> = ({lf}) => {
  const p = ease(lf, 4, 34);
  return (
    <Glass lf={lf} x={60} y={880} w={960} h={380} pad={26}>
      <div style={{fontFamily: 'Inter', fontWeight: 700, fontSize: 19, letterSpacing: 5, color: GOLD}}>DURATA DELLA VITA</div>
      <div style={{display: 'flex', alignItems: 'baseline', gap: 10, marginTop: 4}}>
        <span style={{fontFamily: 'Play', fontWeight: 700, fontSize: 96, lineHeight: 1, color: 'transparent', backgroundImage: GOLD_GRAD, WebkitBackgroundClip: 'text', backgroundClip: 'text'}}>fino a <Count lf={lf} to={40} /></span>
        <span style={{fontFamily: 'Play', fontWeight: 600, fontSize: 48, color: GOLD_L}}>anni</span>
      </div>
      <svg width={908} height={120} style={{position: 'absolute', left: 26, top: 210}}>
        <rect x={0} y={40} width={900} height={14} rx={7} fill="rgba(233,236,241,.15)" />
        <rect x={0} y={40} width={900 * p} height={14} rx={7} fill={GOLD} />
        {[0, 10, 20, 30, 40].map((v) => <g key={v}><line x1={v * 22.5} x2={v * 22.5} y1={60} y2={74} stroke="rgba(233,236,241,.5)" strokeWidth={2} /><text x={Math.min(880, v * 22.5)} y={104} textAnchor={v === 0 ? 'start' : v === 40 ? 'end' : 'middle'} fontFamily="Inter" fontWeight={500} fontSize={24} fill={SILVER}>{v}</text></g>)}
      </svg>
    </Glass>
  );
};
// ---------------- Testata della scheda specie ----------------
const Profile: React.FC<{f: number; at: (s: number) => number; kick: string; kickAt: number; src: string; pos: string; zoom?: number; name: string; nameAt: number; lat: string; children?: React.ReactNode}> = ({f, kick, kickAt, src, pos, zoom = 1, name, nameAt, lat, children}) => (
  <>
    <Kicker lf={f - kickAt} y={228}>{kick}</Kicker>
    <Frame lf={f - kickAt - 2} src={src} x={60} y={282} w={960} h={420} pos={pos} zoom={zoom}>{children}</Frame>
    <Head lf={f - nameAt} y={722} size={96} lines={[name]} />
    <Head lf={f - nameAt - 6} y={830} size={40} italic weight={500} gold lines={[lat]} />
  </>
);

// ================= 2. IL RE =================
export const Re4: React.FC<SP> = ({dur, t0}) => {
  const {f, at} = useAt(t0);
  const L = at(w('lungo')), K = at(w('pesa')), A = at(w('vivere'));
  return (
    <AbsoluteFill>
      <Footage src="rays" start={1} rate={0.95} dur={dur} dim={0.38} />
      <Profile f={f} at={at} kick="CAPITOLO I · IL CAPOFAMIGLIA" kickAt={at(w('partiamo'))} src="tn_rosso_salto" pos="57% 42%" zoom={1.2} name="Tonno rosso" nameAt={at(w('tonno', 2))} lat="Thunnus thynnus">
        <div style={{position: 'absolute', right: 22, top: 20, opacity: ease(f - at(w('re')), 0, 10)}}>
          <div style={{background: GOLD, color: '#0b1222', fontFamily: 'Inter', fontWeight: 800, fontSize: 24, letterSpacing: 3, padding: '8px 18px', borderRadius: 999}}>IL RE DEL MARE</div>
        </div>
      </Profile>
      <Between f={f} a={L} b={K - 4}><ExLength lf={f - L} /></Between>
      <Between f={f} a={K} b={A - 4}><ExWeight lf={f - K} /></Between>
      <Between f={f} a={A}><ExAge lf={f - A} /></Between>
    </AbsoluteFill>
  );
};

// ================= 3. SANGUE CALDO (confronto termico) =================
export const Termico4: React.FC<SP> = ({dur, t0}) => {
  const {f, at} = useAt(t0);
  const fr = at(w('freddi')), oc = at(w("'oceano"));
  const heat = ease(f - at(w('corpo')), 0, 30);
  return (
    <AbsoluteFill>
      <Footage src="rays" start={0} dur={fr + 10} dim={0.5} />
      <Shot from={fr} dur={oc - fr + 10}><Footage src="sea" start={20} dur={oc - fr + 10} dim={0.35} /></Shot>
      <Shot from={oc} dur={dur - oc}><Footage src="sea" start={4} dur={dur - oc} dim={0.35} /></Shot>
      <Kicker lf={f - 2} y={232}>IL SUPERPOTERE</Kicker>
      <Between f={f} a={0} b={at(w('sangue')) - 6}><Head lf={f - at(w('anche')) + 2} y={282} size={96} lines={['Ha un superpotere']} /></Between>
      <Between f={f} a={at(w('sangue'))}><Head lf={f - at(w('sangue'))} y={282} size={118} gold lines={['Sangue caldo']} /></Between>
      <Glass lf={f - at(w('pochi'))} x={60} y={470} w={960} h={420} pad={24}>
        <div style={{fontFamily: 'Inter', fontWeight: 700, fontSize: 19, letterSpacing: 5, color: GOLD}}>TERMOCAMERA · ESEMPIO</div>
        <svg width={912} height={330} viewBox="0 0 1000 362" style={{position: 'absolute', left: 24, top: 60}}>
          <defs>
            <radialGradient id="hot" cx="45%" cy="52%" r="55%">
              <stop offset="0%" stopColor="#fff1a8" />
              <stop offset="30%" stopColor="#ffb02e" />
              <stop offset="60%" stopColor="#ff4d2e" />
              <stop offset="100%" stopColor="#7a1fa2" />
            </radialGradient>
            <linearGradient id="cold" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#1b3f8f" /><stop offset="100%" stopColor="#0a1f55" /></linearGradient>
          </defs>
          <rect x={0} y={0} width={1000} height={362} rx={14} fill="url(#cold)" />
          <g transform="translate(10 -18)">
            <TunaShape fill="#2b5bd6" eye={false} />
            <g opacity={heat}><TunaShape fill="url(#hot)" eye={false} /></g>
          </g>
          <g opacity={ease(f - at(w("'acqua")), 0, 10)}>
            <rect x={24} y={300} width={170} height={44} rx={22} fill="rgba(5,14,28,.8)" stroke="#6fa8ff" />
            <text x={109} y={330} textAnchor="middle" fontFamily="Inter" fontWeight={800} fontSize={22} fill="#9cc7ff">ACQUA</text>
            <rect x={560} y={300} width={170} height={44} rx={22} fill="rgba(5,14,28,.8)" stroke="#ffb02e" />
            <text x={645} y={330} textAnchor="middle" fontFamily="Inter" fontWeight={800} fontSize={22} fill="#ffc861">CORPO</text>
          </g>
        </svg>
      </Glass>
      <Stat lf={f - at(w("'acqua"))} x={60} y={916} w={960} h={190} label="IL SUO CORPO PUÒ ESSERE FINO A" value={<>+<Count lf={f - at(w("'acqua"))} to={21} /></>} unit="°C sull'acqua" sub="nei grandi esemplari adulti" />
      <Between f={f} a={fr} b={oc - 4}><Pill lf={f - fr} y={1140} align="center" color="rgba(5,14,28,.85)" fg={GOLD_L}>✓ VIVE ANCHE NEI MARI FREDDI</Pill></Between>
      <Between f={f} a={oc}><Pill lf={f - oc} y={1140} align="center" color="rgba(5,14,28,.85)" fg={GOLD_L}>✓ ATTRAVERSA L'OCEANO</Pill></Between>
    </AbsoluteFill>
  );
};

// ================= 4. LA ROTTA (mappa notturna + chilometri) =================
const bez = (a: P, c: P, b: P, t: number): P => [(1 - t) * (1 - t) * a[0] + 2 * (1 - t) * t * c[0] + t * t * b[0], (1 - t) * (1 - t) * a[1] + 2 * (1 - t) * t * c[1] + t * t * b[1]];
export const Mappa4: React.FC<SP> = ({t0}) => {
  const {f, at} = useAt(t0);
  const z = interpolate(f, [at(w('entra')) - 4, at(w('uova'))], [0, 1], {...clamp, easing: Easing.inOut(Easing.cubic)});
  const z2 = interpolate(f, [at(w('italia')) - 6, at(w('italia')) + 16], [0, 1], {...clamp, easing: Easing.inOut(Easing.cubic)});
  const cam = lerpCam(lerpCam({cx: -2800, cy: -4700, w: 12500}, {cx: 650, cy: -4650, w: 4600}, z), {cx: 1000, cy: -4850, w: 2500}, z2);
  const g = WP.gibilterra, m: P = [WP.sicilia[0] - 250, WP.sicilia[1] + 120];
  const t1 = interpolate(f, [6, at(w('entra'))], [0, 1], clamp), t2 = interpolate(f, [at(w('entra')), at(w('uova'))], [0, 1], clamp);
  const trail: P[] = [];
  for (let i = 0; i <= 60 * t1; i++) trail.push(toS(bez(WP.usa, [(WP.usa[0] + g[0]) / 2, WP.usa[1] - 2400], g, i / 60), cam));
  for (let i = 0; i <= 60 * t2; i++) trail.push(toS(bez(g, [(g[0] + m[0]) / 2, g[1] - 200], m, i / 60), cam));
  const cur = trail[trail.length - 1] ?? toS(WP.usa, cam);
  const km = 6130 * t1 + 1620 * t2;
  const pts = trail.map((p) => p.join(',')).join(' ');
  const lbl = (txt: string, p: P, lf: number, size = 24) => {
    const q = toS(p, cam);
    return lf < 0 ? null : <div key={txt} style={{position: 'absolute', left: q[0], top: q[1], transform: 'translate(-50%,-50%)', fontFamily: 'Inter', fontWeight: 700, fontSize: size, letterSpacing: size * 0.28, color: 'rgba(233,236,241,.78)', whiteSpace: 'nowrap', opacity: ease(lf, 0, 12)}}>{txt}</div>;
  };
  const pin = (txt: string, p: P, lf: number, dx = 0, dy = -70) => {
    if (lf < 0) return null;
    const q = toS(p, cam);
    const k = Math.min(1, sp(lf, 10, 200));
    return (
      <React.Fragment key={txt}>
        <div style={{position: 'absolute', left: q[0] - 13, top: q[1] - 13, width: 26, height: 26, borderRadius: '50%', background: GOLD, boxShadow: `0 0 0 ${8 + ((lf % 30) / 30) * 26}px rgba(212,180,122,${0.35 * (1 - (lf % 30) / 30)})`, transform: `scale(${k})`}} />
        <div style={{position: 'absolute', left: q[0] + dx, top: q[1] + dy, transform: `translate(-50%,0) scale(${k})`, background: 'rgba(5,14,28,.88)', border: `1.5px solid ${GOLD}`, borderRadius: 14, padding: '8px 18px', fontFamily: 'Inter', fontWeight: 800, fontSize: 28, letterSpacing: 3, color: '#fff', whiteSpace: 'nowrap'}}>{txt}</div>
      </React.Fragment>
    );
  };
  const eggs = f - at(w('uova'));
  const tn = f - at(w('tonnare'));
  return (
    <AbsoluteFill>
      <NightMap cam={cam} />
      {lbl('OCEANO ATLANTICO', [WP.atl[0] - 600, WP.atl[1] - 700], 10 - (z > 0.3 ? 999 : 0), 26)}
      {lbl('MAR MEDITERRANEO', [WP.med[0] + 300, WP.med[1] + 260], f - at(w('entra')) - 10 - (z2 > 0.5 ? 999 : 0), 22)}
      <svg width={W} height={1920} style={{position: 'absolute', left: 0, top: 0}}>
        <polyline points={pts} fill="none" stroke="rgba(243,226,184,.25)" strokeWidth={18} strokeLinecap="round" strokeLinejoin="round" />
        <polyline points={pts} fill="none" stroke={GOLD_L} strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" />
        {z2 < 0.5 && trail.length > 2 && (() => {
          // tonno dorato che nuota lungo la rotta (orientato nella direzione del viaggio)
          const a = trail[Math.max(0, trail.length - 3)], b = cur;
          const ang = (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI;
          const wag = Math.sin(f / 3) * 4;
          return (
            <g transform={`translate(${cur[0]} ${cur[1]}) rotate(${ang}) scale(-0.12 0.12) rotate(${wag}) translate(-500 -200)`}>
              <circle cx={500} cy={200} r={330} fill="rgba(243,226,184,.18)" />
              <TunaShape fill={GOLD_L} eye={false} />
            </g>
          );
        })()}
      </svg>
      {eggs >= 0 && z2 < 0.7 && new Array(26).fill(0).map((_, i) => {
        const s = toS([WP.sicilia[0] - 220 + (((i * 37) % 13) / 13 - 0.5) * 760, WP.sicilia[1] + 40 + (((i * 53) % 11) / 11 - 0.5) * 360] as P, cam);
        return <div key={i} style={{position: 'absolute', left: s[0] - 7, top: s[1] - 7, width: 14, height: 14, borderRadius: '50%', background: GOLD_L, boxShadow: '0 0 12px rgba(243,226,184,.9)', transform: `scale(${Math.min(1, sp(eggs - i * 0.6, 8, 220))})`}} />;
      })}
      {pin('SICILIA', WP.sicilia, f - at(w('sicilia')), 40, 40)}
      {pin('SARDEGNA', WP.sardegna, f - at(w('sardegna')), -40, -90)}
      {tn >= 0 && ([['Carloforte', WP.carloforte, -150, -26], ['Favignana', WP.favignana, -150, 30]] as [string, P, number, number][]).map(([n, p, dx, dy], i) => {
        const q = toS(p, cam);
        const k = ease(tn - i * 5, 0, 12);
        return (
          <div key={n} style={{position: 'absolute', left: q[0] + dx, top: q[1] + dy, transform: 'translate(-50%,0)', opacity: k, display: 'flex', alignItems: 'center', gap: 10, fontFamily: 'Inter', fontWeight: 600, fontSize: 24, color: GOLD_L, whiteSpace: 'nowrap'}}>
            <svg width={30} height={30} viewBox="-15 -15 30 30"><path d="M0 -11 L0 10 M-7 -5 L7 -5 M-11 3 Q-9 11 0 11 Q9 11 11 3" stroke={GOLD_L} strokeWidth={2.6} fill="none" strokeLinecap="round" /><circle cx={0} cy={-12} r={3} fill="none" stroke={GOLD_L} strokeWidth={2.4} /></svg>{n}
          </div>
        );
      })}
      <Kicker lf={f - 2} y={228}>OGNI PRIMAVERA</Kicker>
      <Between f={f} a={0} b={at(w('peschiamo')) - 6}><Head lf={f - at(w('entra'))} y={276} size={74} lines={['Rotta verso', 'il Mediterraneo']} /></Between>
      <Between f={f} a={at(w('peschiamo'))}><Head lf={f - at(w('peschiamo'))} y={276} size={74} lines={['Lo peschiamo', 'anche in Italia']} /></Between>
      <Between f={f} a={4} b={at(w('peschiamo')) - 6}>
        <Glass lf={f - 6} x={60} y={1060} w={560} h={200} pad={24}>
          <div style={{fontFamily: 'Inter', fontWeight: 700, fontSize: 19, letterSpacing: 5, color: GOLD}}>IN VIAGGIO PER DEPORRE LE UOVA</div>
          <div style={{display: 'flex', alignItems: 'baseline', gap: 10, marginTop: 8}}>
            <span style={{fontFamily: 'Play', fontWeight: 700, fontSize: 84, lineHeight: 1, color: 'transparent', backgroundImage: GOLD_GRAD, WebkitBackgroundClip: 'text', backgroundClip: 'text'}}>≈ {fmt(Math.round(km / 50) * 50)}</span>
            <span style={{fontFamily: 'Play', fontWeight: 600, fontSize: 42, color: GOLD_L}}>km</span>
          </div>
        </Glass>
      </Between>
      <Between f={f} a={tn}><Pill lf={tn} y={1236} align="center">LE ANTICHE TONNARE</Pill></Between>
    </AbsoluteFill>
  );
};

// ================= 5. STORIA (grafico + quota italiana) =================
const stock = (y: number) => (y <= 2007 ? 0.8 - ((y - 1990) / 17) * 0.6 : 0.2 + Math.pow((y - 2007) / 18, 1.25) * 0.7);
export const Storia4: React.FC<SP> = ({dur, t0}) => {
  const {f, at} = useAt(t0);
  const y06 = at(w('2006'));
  const x0 = 70, x1 = 860, yb = 360, yt = 40;
  const X = (y: number) => x0 + ((y - 1990) / 35) * (x1 - x0), Y = (v: number) => yb - v * (yb - yt);
  const toA = interpolate(f, [at(w('anni', 2)) - 6, at(w('troppo'))], [1990, 2006.5], clamp);
  const toB = interpolate(f, [at(w('grazie')), at(w('popolare'))], [2006.5, 2025], clamp);
  const pa: string[] = [], pb: string[] = [];
  for (let y = 1990; y <= toA; y += 0.25) pa.push(`${X(y).toFixed(1)},${Y(stock(y)).toFixed(1)}`);
  for (let y = 2006.5; y <= toB; y += 0.25) pb.push(`${X(y).toFixed(1)},${Y(stock(y)).toFixed(1)}`);
  return (
    <AbsoluteFill>
      <Footage src="sea" start={0} dur={y06 + 10} dim={0.42} />
      <Shot from={y06} dur={dur - y06}><Footage src="rays" start={3} rate={0.9} dur={dur - y06} dim={0.5} /></Shot>
      <Kicker lf={f - 2} y={228}>UN PO' DI STORIA</Kicker>
      <Between f={f} a={0} b={at(w('rischiava')) - 6}><Head lf={f - at(w('vita')) + 4} y={276} size={92} lines={['Una vita', 'non facile']} /></Between>
      <Between f={f} a={at(w('rischiava'))}><Head lf={f - at(w('rischiava'))} y={276} size={92} lines={['Ha rischiato', 'di sparire']} /></Between>
      <Glass lf={f - 4} x={60} y={520} w={960} h={470} pad={22}>
        <div style={{fontFamily: 'Inter', fontWeight: 700, fontSize: 19, letterSpacing: 5, color: GOLD}}>TONNI ROSSI IN MARE · ANDAMENTO INDICATIVO</div>
        <svg width={916} height={400} style={{position: 'absolute', left: 22, top: 56}}>
          <defs><linearGradient id="ga" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="rgba(76,195,138,.45)" /><stop offset="100%" stopColor="rgba(76,195,138,0)" /></linearGradient></defs>
          {[0.25, 0.5, 0.75].map((v) => <line key={v} x1={x0} x2={x1} y1={Y(v)} y2={Y(v)} stroke="rgba(233,236,241,.1)" strokeWidth={1.5} />)}
          <line x1={x0} x2={x1} y1={yb} y2={yb} stroke="rgba(233,236,241,.45)" strokeWidth={2} />
          {[1990, 2000, 2010, 2020].map((y) => <text key={y} x={X(y)} y={yb + 34} textAnchor="middle" fontFamily="Inter" fontWeight={500} fontSize={24} fill={SILVER}>{y}</text>)}
          {pb.length > 1 && <polygon points={`${X(2006.5)},${yb} ${pb.join(' ')} ${pb[pb.length - 1].split(',')[0]},${yb}`} fill="url(#ga)" />}
          <polyline points={pa.join(' ')} fill="none" stroke={ROSSO} strokeWidth={7} strokeLinecap="round" strokeLinejoin="round" />
          <polyline points={pb.join(' ')} fill="none" stroke="#4cc38a" strokeWidth={7} strokeLinecap="round" strokeLinejoin="round" />
          {f >= y06 && <line x1={X(2006)} x2={X(2006)} y1={yt - 10} y2={yb} stroke={GOLD} strokeWidth={3} strokeDasharray="10 8" opacity={ease(f - y06, 0, 10)} />}
          {f >= y06 && <g opacity={ease(f - y06, 0, 10)}><rect x={X(2006) + 14} y={yt - 8} width={300} height={44} rx={22} fill={GOLD} /><text x={X(2006) + 164} y={yt + 22} textAnchor="middle" fontFamily="Inter" fontWeight={800} fontSize={22} fill="#0b1222">2006 · PIANO ICCAT</text></g>}
        </svg>
      </Glass>
      <Head lf={f - at(w('tornato'))} y={1010} size={68} italic weight={600} gold lines={['È tornato.']} />
      <Stat lf={f - at(w('popolare'))} x={420} y={1010} w={600} h={200} label="QUOTA ITALIANA 2026" value={<Count lf={f - at(w('popolare'))} to={6183} />} unit="t / anno" sub="+17% sul 2025" />
    </AbsoluteFill>
  );
};

// ================= 6. ICCAT + eBCD (documento digitale) =================
const QR: React.FC<{size: number}> = ({size}) => {
  const n = 21, c = size / n;
  const cells: React.ReactNode[] = [];
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    const fin = (i < 7 && j < 7) || (i < 7 && j >= n - 7) || (i >= n - 7 && j < 7);
    const on = fin ? (i % 6 === 0 || j % 6 === 0 || (i % 6 >= 2 && i % 6 <= 4 && j % 6 >= 2 && j % 6 <= 4)) && !((i === 6 || j === 6) && false) : ((i * 7 + j * 13 + i * j) % 5) < 2;
    if (on) cells.push(<rect key={`${i}-${j}`} x={j * c} y={i * c} width={c} height={c} fill="#0b1222" />);
  }
  return <svg width={size} height={size} style={{background: '#fff', borderRadius: 8, padding: 6}}>{cells}</svg>;
};
export const Ebcd4: React.FC<SP> = ({dur, t0}) => {
  const {f, at} = useAt(t0);
  const doc = at(w('documento'));
  const steps = ['CATTURA', 'SBARCO', 'VENDITA'];
  const pr = interpolate(f, [at(w('cattura')), at(w('vendita')) + 10], [0, 1], clamp);
  return (
    <AbsoluteFill>
      <Footage src="sea" start={12} dur={doc + 10} dim={0.45} />
      <Shot from={doc} dur={dur - doc}><PhotoBg src="tn_tsukiji" dur={dur - doc} pos="50% 50%" z0={1.05} z1={1.15} dim={0.6} /></Shot>
      <Kicker lf={f - 2} y={228}>CHI CONTROLLA</Kicker>
      <Between f={f} a={0} b={doc - 6}>
        <Seal lf={f - at(w("'icat"))} x={540} y={540} size={320} top="COMMISSIONE INTERNAZIONALE" main="ICCAT" bottom="TONNI DELL'ATLANTICO" />
        <Head lf={f - at(w('protegge'))} y={740} size={58} align="center" lines={['Protegge i tonni', "dell'Atlantico e del Mediterraneo"]} />
      </Between>
      <Glass lf={f - doc} x={60} y={290} w={960} h={640} pad={34}>
        <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start'}}>
          <div>
            <div style={{fontFamily: 'Play', fontWeight: 700, fontSize: 84, lineHeight: 1, color: 'transparent', backgroundImage: GOLD_GRAD, WebkitBackgroundClip: 'text', backgroundClip: 'text'}}>eBCD</div>
            <div style={{fontFamily: 'Inter', fontWeight: 700, fontSize: 21, letterSpacing: 4, color: SILVER, marginTop: 8}}>DOCUMENTO ELETTRONICO DI CATTURA</div>
          </div>
          <div style={{fontFamily: 'Inter', fontWeight: 700, fontSize: 18, letterSpacing: 4, color: 'rgba(233,236,241,.55)', border: '1.5px solid rgba(233,236,241,.35)', borderRadius: 8, padding: '6px 12px'}}>ESEMPIO</div>
        </div>
        <div style={{height: 1.5, background: 'rgba(212,180,122,.4)', margin: '26px 0'}} />
        {[['SPECIE', 'Thunnus thynnus · tonno rosso'], ['ZONA', 'Mar Mediterraneo'], ['CONTROLLO', 'ICCAT']].map(([k, v], i) => (
          <div key={k} style={{display: 'flex', gap: 20, alignItems: 'baseline', marginBottom: 14, opacity: ease(f - doc - 6 - i * 4, 0, 10)}}>
            <div style={{width: 210, fontFamily: 'Inter', fontWeight: 700, fontSize: 20, letterSpacing: 4, color: GOLD}}>{k}</div>
            <div style={{fontFamily: 'Inter', fontWeight: 500, fontSize: 32, color: '#fff'}}>{v}</div>
          </div>
        ))}
        <div style={{position: 'absolute', right: 34, top: 210, opacity: ease(f - doc - 14, 0, 10)}}><QR size={150} /></div>
        <svg width={892} height={140} style={{position: 'absolute', left: 34, top: 470}}>
          <line x1={110} x2={782} y1={44} y2={44} stroke="rgba(233,236,241,.25)" strokeWidth={4} />
          <line x1={110} x2={110 + 672 * pr} y1={44} y2={44} stroke={GOLD} strokeWidth={4} />
          {steps.map((s, i) => {
            const on = pr >= i / 2 - 0.02;
            return (
              <g key={s}>
                <circle cx={110 + i * 336} cy={44} r={20} fill={on ? GOLD : NAVY} stroke={GOLD} strokeWidth={3} />
                {on && <path d={`M${100 + i * 336} 45 l7 7 l14 -15`} stroke="#0b1222" strokeWidth={4} fill="none" strokeLinecap="round" />}
                <text x={110 + i * 336} y={106} textAnchor="middle" fontFamily="Inter" fontWeight={800} fontSize={24} letterSpacing={3} fill={on ? '#fff' : 'rgba(233,236,241,.5)'}>{s}</text>
              </g>
            );
          })}
        </svg>
      </Glass>
      <Pill lf={f - at(w("'identità"))} y={970} align="center">= LA SUA CARTA D'IDENTITÀ</Pill>
    </AbsoluteFill>
  );
};

// ---------------- Grafico a barre: peso massimo delle tre specie ----------------
const Bars: React.FC<{lf: number; hi: number}> = ({lf, hi}) => {
  const data: [string, number, string][] = [['Tonno rosso', 684, ROSSO], ['Tonno obeso', 210, OBESO], ['Pinna gialla', 200, GIALLA]];
  return (
    <Glass lf={lf} x={60} y={900} w={960} h={360} pad={26}>
      <div style={{fontFamily: 'Inter', fontWeight: 700, fontSize: 19, letterSpacing: 5, color: GOLD}}>PESO MASSIMO REGISTRATO · FISHBASE</div>
      {data.map(([n, v, c], i) => {
        const p = ease(lf - 4 - i * 4, 0, 24);
        const isH = i === hi;
        return (
          <div key={n} style={{position: 'absolute', left: 26, top: 74 + i * 92, width: 908}}>
            <div style={{display: 'flex', justifyContent: 'space-between', fontFamily: 'Inter', fontWeight: isH ? 800 : 600, fontSize: 28, color: isH ? '#fff' : 'rgba(233,236,241,.8)'}}>
              <span>{n}</span><span>{fmt(Math.round(v * p))} kg</span>
            </div>
            <div style={{marginTop: 8, height: 18, borderRadius: 9, background: 'rgba(233,236,241,.12)'}}>
              <div style={{width: `${(v / 684) * 100 * p}%`, height: '100%', borderRadius: 9, background: c, boxShadow: isH ? `0 0 18px ${c}` : undefined}} />
            </div>
          </div>
        );
      })}
    </Glass>
  );
};

// ================= 7. PINNA GIALLA =================
export const Gialla4: React.FC<SP> = ({dur, t0}) => {
  const {f, at} = useAt(t0);
  const inc = at(w('incontriamo'));
  const pk = at(w('piccolo')), pn = at(w('pinne'));
  return (
    <AbsoluteFill>
      <Footage src="sea" start={10} dur={inc + 10} dim={0.25} />
      <Shot from={inc} dur={dur - inc}><Footage src="rays" start={0} rate={0.85} dur={dur - inc} dim={0.55} /></Shot>
      <Between f={f} a={0} b={inc - 6}>
        <Kicker lf={f - 4} y={228}>CAPITOLO II</Kicker>
        <Between f={f} a={0} b={at(w('tropicali')) - 6}><Head lf={f - at(w('lasciamo'))} y={280} size={96} lines={['Lasciamo', 'il nostro mare']} /></Between>
        <Between f={f} a={at(w('tropicali'))}><Head lf={f - at(w('tropicali'))} y={280} size={96} gold lines={['Nei mari', 'tropicali']} /></Between>
      </Between>
      <Between f={f} a={inc}>
        <Profile f={f} at={at} kick="CAPITOLO II · IL CUGINO" kickAt={inc} src="tn_gialla" pos="85% 38%" name="Pinna gialla" nameAt={at(w('pinna'))} lat="Thunnus albacares" />
      </Between>
      <Between f={f} a={pk} b={pn - 4}><Bars lf={f - pk} hi={2} /></Between>
      <Between f={f} a={pn}>
        <Glass lf={f - pn} x={60} y={900} w={960} h={360} pad={0}>
          <Feature lf={f - pn} x={28} y={28} title="Pinne gialle" color={GIALLA} />
          <Feature lf={f - at(w('chiara'))} x={28} y={128} title="Carne chiara e magra" />
          <Feature lf={f - at(w('trovi'))} x={28} y={228} title="Il più diffuso" sub="dal pescivendolo e in scatola" />
        </Glass>
      </Between>
    </AbsoluteFill>
  );
};

// ================= 8. LA DISCESA =================
export const Discesa4: React.FC<SP> = ({dur, t0}) => {
  const {f, at} = useAt(t0);
  const sc = at(w('scendiamo'));
  const d = interpolate(f, [sc, at(w('luce')) + 10], [0, 1], {...clamp, easing: Easing.inOut(Easing.quad)});
  const mis = at(w('misterioso'));
  return (
    <AbsoluteFill>
      <Footage src="rays" start={8} dur={sc + 10} dim={0.35} />
      <Shot from={sc} dur={dur - sc}><Footage src="rays" start={2} rate={0.8} dur={dur - sc} dim={0.35 + 0.45 * d} z0={1.1} z1={1.35} /></Shot>
      <Between f={f} a={0} b={sc - 6}><Kicker lf={f - 2} y={228}>IL PINNA GIALLA NUOTA</Kicker><Head lf={f - at(w('vicino'))} y={276} size={92} lines={['Vicino alla', 'superficie']} /></Between>
      <Between f={f} a={sc}><Head lf={f - sc} y={276} size={92} lines={['Più in profondità']} /></Between>
      <Pill lf={f - at(w('fredda'))} y={420} color="rgba(5,14,28,.85)" fg="#9cc7ff">ACQUA FREDDA</Pill>
      <Pill lf={f - at(w('luce'))} y={500} color="rgba(5,14,28,.85)" fg={GOLD_L}>POCA LUCE</Pill>
      {/* profondimetro */}
      <div style={{position: 'absolute', left: 952, top: 380, width: 4, height: 700, background: 'linear-gradient(180deg, rgba(156,199,255,.8), rgba(156,199,255,.1))', opacity: ease(f - sc, 0, 10)}} />
      {f >= sc && new Array(11).fill(0).map((_, i) => <div key={i} style={{position: 'absolute', left: i % 5 === 0 ? 930 : 940, top: 380 + i * 70, width: i % 5 === 0 ? 48 : 28, height: 2, background: 'rgba(156,199,255,.6)'}} />)}
      {f >= sc && <div style={{position: 'absolute', left: 900, top: 380 + d * 680 - 14, width: 0, height: 0, borderTop: '14px solid transparent', borderBottom: '14px solid transparent', borderLeft: `24px solid ${GOLD}`}} />}
      {f >= mis && (
        <>
          <Head lf={f - mis} y={700} size={82} italic weight={600} gold lines={['Il più misterioso']} />
          <svg width={900} height={360} viewBox="0 0 1000 400" style={{position: 'absolute', left: 90, top: 840, opacity: ease(f - mis, 4, 30) * 0.9}}>
            <defs><radialGradient id="glw" cx="50%" cy="50%" r="50%"><stop offset="0%" stopColor="rgba(91,141,239,.55)" /><stop offset="100%" stopColor="rgba(91,141,239,0)" /></radialGradient></defs>
            <ellipse cx={500} cy={200} rx={520} ry={200} fill="url(#glw)" />
            <TunaShape fill="#0a1a33" stroke="rgba(156,199,255,.8)" sw={3} />
            <circle cx={96} cy={186} r={18} fill="#cfe2ff" opacity={0.85} />
          </svg>
        </>
      )}
    </AbsoluteFill>
  );
};

// ================= 9. TONNO OBESO =================
export const Obeso4: React.FC<SP> = ({dur, t0}) => {
  const {f, at} = useAt(t0);
  const eye = at(w('occhi'));
  return (
    <AbsoluteFill>
      <Footage src="rays" start={5} rate={0.75} dur={dur} dim={0.7} z0={1.25} z1={1.35} />
      <Profile f={f} at={at} kick="CAPITOLO III · IL MISTERIOSO" kickAt={-2} src="tn_obeso" pos="40% 50%" name="Tonno obeso" nameAt={4} lat="Thunnus obesus">
        {f >= eye && <div style={{position: 'absolute', left: 222 - 66, top: 205 - 66, width: 132, height: 132, borderRadius: '50%', border: `7px solid ${GOLD_L}`, boxShadow: `0 0 30px ${GOLD}, inset 0 0 20px ${GOLD}`, transform: `scale(${Math.min(1.1, sp(f - eye, 9, 200))})`}} />}
      </Profile>
      <Glass lf={f - eye} x={60} y={900} w={960} h={360} pad={0}>
        <Feature lf={f - eye} x={28} y={24} title="Occhi enormi" sub="per vedere nel buio" />
        <Feature lf={f - at(w('grassa'))} x={28} y={134} title="Carne più grassa" sub="vive in acque fredde" />
        <Feature lf={f - at(w('sashimi'))} x={28} y={244} title="Amato in Giappone" sub="per il sashimi" color={ROSSO} />
      </Glass>
    </AbsoluteFill>
  );
};

// ================= 10. LA PROMESSA + ASTA DI TOKYO =================
export const Payoff4: React.FC<SP> = ({dur, t0}) => {
  const {f, at} = useAt(t0);
  const gen = at(w('gennaio'));
  const mys = 1 - ease(f - at(w('promessa')), 0, 16);
  const fp = ease(f - at(w('vale')), 0, 30);
  const re = f - at(w('re', 3));
  const mil = at(w('milioni'));
  return (
    <AbsoluteFill>
      <Footage src="rays" start={4} dur={gen + 10} dim={0.55} />
      <Shot from={gen} dur={dur - gen}><Footage src="tokyo2" start={0} rate={0.55} dur={dur - gen} dim={0.5} /></Shot>
      <Between f={f} a={0} b={gen - 6}>
        <Kicker lf={f - 2} y={228} align="center">LA PROMESSA</Kicker>
        <Head lf={f - 4} y={272} size={74} align="center" lines={['Chi vale una villa?']} />
        <Trip lf={f - 4} y={420} h={660} mystery={mys} focus={0} fp={fp} />
        {re >= 0 && <div style={{position: 'absolute', inset: 0, zIndex: 5}}><Pill lf={re} y={336} x={128} size={28}>IL RE</Pill></div>}
        <Head lf={f - at(wa('rosso', 129))} y={1110} size={82} gold align="center" lines={['Il tonno rosso.']} />
      </Between>
      <Between f={f} a={gen}>
        <Kicker lf={f - gen} y={228}>TOKYO · GENNAIO 2026</Kicker>
        <Head lf={f - at(w('tokyo'))} y={276} size={74} lines={["L'asta di inizio anno"]} />
        <Glass lf={f - at(w('243'))} x={60} y={400} w={960} h={210} pad={24}>
          <div style={{fontFamily: 'Inter', fontWeight: 700, fontSize: 19, letterSpacing: 5, color: GOLD}}>UN SOLO TONNO ROSSO</div>
          <div style={{display: 'flex', alignItems: 'baseline', gap: 10, marginTop: 6}}>
            <span style={{fontFamily: 'Play', fontWeight: 700, fontSize: 96, lineHeight: 1, color: 'transparent', backgroundImage: GOLD_GRAD, WebkitBackgroundClip: 'text', backgroundClip: 'text'}}><Count lf={f - at(w('243'))} to={243} /></span>
            <span style={{fontFamily: 'Play', fontWeight: 600, fontSize: 46, color: GOLD_L}}>kg</span>
          </div>
          <svg width={240} height={120} style={{position: 'absolute', right: 30, top: 46}}>
            {[0, 1, 2].map((i) => <g key={i} opacity={ease(f - at(w('243')) - 10 - i * 4, 0, 8)}><Person x={40 + i * 76} y={6} h={108} /></g>)}
          </svg>
          <div style={{position: 'absolute', right: 290, top: 92, fontFamily: 'Play', fontWeight: 600, fontSize: 38, color: '#fff', opacity: ease(f - at(w('243')) - 22, 0, 10)}}>≈ 3 persone</div>
        </Glass>
        <Glass lf={f - mil} x={60} y={636} w={960} h={250} pad={24}>
          <div style={{fontFamily: 'Inter', fontWeight: 700, fontSize: 19, letterSpacing: 5, color: GOLD}}>VENDUTO ALL'ASTA PER</div>
          <div style={{fontFamily: 'Play', fontWeight: 900, fontSize: 112, lineHeight: 1.05, color: 'transparent', backgroundImage: GOLD_GRAD, WebkitBackgroundClip: 'text', backgroundClip: 'text', marginTop: 4}}>$ <Count lf={f - mil} to={3000000} frames={34} />+</div>
          <div style={{fontFamily: 'Inter', fontWeight: 500, fontSize: 26, color: 'rgba(233,236,241,.8)', marginTop: 2}}>≈ 510 milioni di yen</div>
        </Glass>
        <Pill lf={f - at(w('lusso'))} y={916} align="center">= UNA VILLA DI LUSSO</Pill>
        <Pill lf={f - at(w('pesce'))} y={990} align="center" color="rgba(5,14,28,.9)" fg={GOLD_L}>≈ 13.000 $ AL CHILO</Pill>
        <Seal lf={f - at(w('record'))} x={540} y={1170} size={210} top="IL PIÙ ALTO" main="RECORD" bottom="DELLA STORIA" />
      </Between>
    </AbsoluteFill>
  );
};

// ================= 11. GIAPPONE: rotta + i tre tagli =================
export const Tagli4: React.FC<SP> = ({dur, t0}) => {
  const {f, at} = useAt(t0);
  const gp = at(w('giapponesi'));
  const mo = at(wa('molto', 143));
  const route = f - at(w('pescato', 2));
  const rp = ease(route, 0, 40);
  const cuts: [string, string, string, string, number, string][] = [
    ['赤身', 'AKAMI', 'magro e rosso', '#b3122e', w('kami'), 'M140 150 C300 112 560 106 770 142 L770 196 C560 190 300 194 140 206 Z'],
    ['中トロ', 'CHUTORO', 'semigrasso', '#e0566a', w('shutoro'), 'M140 206 C300 194 560 190 770 196 L770 236 C560 252 300 258 150 248 Z'],
    ['大トロ', 'OTORO', 'la pancia: il più pregiato', '#f4a3a8', w('toro'), 'M150 248 C300 258 560 252 770 236 C700 274 560 298 420 300 C300 300 200 284 150 248 Z'],
  ];
  return (
    <AbsoluteFill>
      <Footage src="tokyo2" start={0} rate={0.7} dur={mo + 10} dim={0.45} />
      <Shot from={mo} dur={gp - mo + 10}><Footage src="sea" start={16} dur={gp - mo + 10} dim={0.45} /></Shot>
      <Shot from={gp} dur={dur - gp}><Footage src="cut" start={4} rate={0.9} dur={dur - gp} dim={0.62} /></Shot>
      <Between f={f} a={0} b={gp - 6}>
        <Kicker lf={f - 2} y={228}>GIAPPONE</Kicker>
        <Between f={f} a={0} b={at(w('paese')) - 6}><Head lf={f - at(wa('giappone', 145))} y={276} size={88} lines={['Proprio', 'in Giappone']} /></Between>
        <Between f={f} a={at(w('paese'))}><Head lf={f - at(w('paese'))} y={276} size={80} lines={['Il Paese che ama', 'di più il tonno rosso']} /></Between>
        {route >= 0 && (
          <Glass lf={route} x={60} y={740} w={960} h={330} pad={26}>
            <div style={{fontFamily: 'Inter', fontWeight: 700, fontSize: 19, letterSpacing: 5, color: GOLD}}>DAI NOSTRI MARI ALLE TAVOLE GIAPPONESI</div>
            <svg width={908} height={170} style={{position: 'absolute', left: 26, top: 66}}>
              <path d="M70 130 Q454 -40 838 130" fill="none" stroke="rgba(233,236,241,.25)" strokeWidth={4} strokeDasharray="10 10" />
              <path d="M70 130 Q454 -40 838 130" fill="none" stroke={GOLD_L} strokeWidth={4} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - rp} />
              {(() => {
                const u = rp, x = (1 - u) * (1 - u) * 70 + 2 * (1 - u) * u * 454 + u * u * 838, y = (1 - u) * (1 - u) * 130 + 2 * (1 - u) * u * -40 + u * u * 130;
                const dx = 2 * (1 - u) * (454 - 70) + 2 * u * (838 - 454), dy = 2 * (1 - u) * (-40 - 130) + 2 * u * (130 + 40);
                return <g transform={`translate(${x} ${y}) rotate(${(Math.atan2(dy, dx) * 180) / Math.PI})`}><path d="M18 0 L-10 -11 L-5 0 L-10 11 Z M-2 -3 L-14 -20 L-8 -20 L4 -3 Z M-2 3 L-14 20 L-8 20 L4 3 Z" fill="#fff" /></g>;
              })()}
              <circle cx={70} cy={130} r={12} fill={GOLD} /><circle cx={838} cy={130} r={12} fill={GOLD} />
            </svg>
            <div style={{position: 'absolute', left: 26, bottom: 22, fontFamily: 'Inter', fontWeight: 800, fontSize: 30, letterSpacing: 3, color: '#fff'}}>ITALIA</div>
            <div style={{position: 'absolute', right: 26, bottom: 22, fontFamily: 'Inter', fontWeight: 800, fontSize: 30, letterSpacing: 3, color: '#fff'}}>GIAPPONE</div>
            <div style={{position: 'absolute', left: 0, right: 0, bottom: 16, textAlign: 'center', fontFamily: 'Play', fontWeight: 700, fontSize: 50, color: GOLD_L}}>≈ {fmt(Math.round((9850 * rp) / 50) * 50)} km</div>
          </Glass>
        )}
      </Between>
      <Between f={f} a={gp}>
        <Kicker lf={f - gp} y={228}>I TRE TAGLI GIAPPONESI</Kicker>
        <Glass lf={f - gp - 2} x={40} y={290} w={1000} h={470} pad={0}>
          <svg width={1000} height={470} viewBox="0 0 1000 470">
            <defs><clipPath id="tb"><path d={TUNA_BODY} /></clipPath></defs>
            <g transform="translate(0 40)">
              <TunaShape fill="#9aa9bd" stroke="rgba(255,255,255,.6)" sw={2} />
              <g clipPath="url(#tb)">
                {cuts.map(([, , , c, t, d]) => <path key={d} d={d} fill={c} opacity={0.92 * ease(f - at(t), 0, 12)} />)}
              </g>
              <path d={TUNA_BODY} fill="none" stroke="rgba(255,255,255,.7)" strokeWidth={2.5} />
            </g>
          </svg>
        </Glass>
        {cuts.map(([jp, rom, sub, c, t], i) => {
          const lf = f - at(t);
          if (lf < 0) return null;
          const p = ease(lf, 0, 14);
          return (
            <div key={rom} style={{position: 'absolute', left: 60, top: 800 + i * 128, width: 960, display: 'flex', alignItems: 'center', gap: 22, opacity: p, transform: `translateX(${(1 - p) * -40}px)`}}>
              <div style={{width: 18, height: 84, borderRadius: 9, background: c}} />
              <div style={{fontFamily: 'JP', fontWeight: 700, fontSize: 46, color: GOLD_L, width: 190, whiteSpace: 'nowrap'}}>{jp}</div>
              <div>
                <div style={{fontFamily: 'Inter', fontWeight: 800, fontSize: 44, color: '#fff', letterSpacing: 2}}>{rom}</div>
                <div style={{fontFamily: 'Inter', fontWeight: 400, fontSize: 28, color: 'rgba(233,236,241,.82)'}}>{sub}</div>
              </div>
            </div>
          );
        })}
      </Between>
    </AbsoluteFill>
  );
};

// ================= 12. IL PENSIERO =================
export const Quote4: React.FC<SP> = ({dur, t0}) => {
  const {f, at} = useAt(t0);
  const an = at(w('anni', 3));
  return (
    <AbsoluteFill>
      <Footage src="sashimi" start={0} dur={an + 10} dim={0.5} />
      <Shot from={an} dur={dur - an}><Footage src="sea" start={6} dur={dur - an} dim={0.35} /></Shot>
      <Between f={f} a={0} b={an - 6}>
        <Head lf={f - at(w('compra'))} y={300} size={82} italic weight={600} lines={['Non si compra', 'per guardarlo,']} />
        <Head lf={f - at(w('gustarlo'))} y={500} size={96} italic weight={600} gold lines={['ma per gustarlo.']} />
      </Between>
      <Between f={f} a={an}>
        <Head lf={f - an} y={300} size={92} lines={['Anni di oceano.']} />
        <Head lf={f - at(w('secoli'))} y={410} size={84} gold lines={['Secoli di tradizione.']} />
        <Rule lf={f - at(w('prestigiosi')) + 6} y={560} w={300} />
        <Head lf={f - at(w('prestigiosi'))} y={590} size={44} weight={500} italic lines={['Uno dei prodotti più', 'prestigiosi al mondo']} />
      </Between>
    </AbsoluteFill>
  );
};

// ================= 13. IN CUCINA =================
const Recipe: React.FC<{lf: number; y: number; who: string; how: string; sub: string; media: React.ReactNode}> = ({lf, y, who, how, sub, media}) => (
  <Glass lf={lf} x={60} y={y} w={960} h={290} pad={20}>
    <div style={{display: 'flex', gap: 28, alignItems: 'center', height: '100%'}}>
      <div style={{position: 'relative', width: 250, height: 250, borderRadius: 18, overflow: 'hidden', flex: 'none', border: '1.5px solid rgba(212,180,122,.5)'}}>{media}</div>
      <div>
        <div style={{fontFamily: 'Inter', fontWeight: 700, fontSize: 21, letterSpacing: 5, color: GOLD}}>{who}</div>
        <div style={{fontFamily: 'Play', fontWeight: 700, fontSize: 70, lineHeight: 1.05, color: '#fff'}}>{how}</div>
        {sub && <div style={{fontFamily: 'Inter', fontWeight: 400, fontSize: 28, color: 'rgba(233,236,241,.82)', marginTop: 6}}>{sub}</div>}
      </div>
    </div>
  </Glass>
);
export const Cucina4: React.FC<SP> = ({dur, t0}) => {
  const {f, at} = useAt(t0);
  const vid = (src: string, start = 0) => <OffthreadVideo src={staticFile(`vid/${src}.mp4`)} startFrom={Math.round(start * FPS)} muted style={{width: '100%', height: '100%', objectFit: 'cover'}} />;
  return (
    <AbsoluteFill>
      <Footage src="sashimi" start={2} rate={0.9} dur={dur} dim={0.7} />
      <Kicker lf={f - 2} y={228}>IN CUCINA</Kicker>
      <Recipe lf={f - at(w('crudo')) + 4} y={290} who="TONNO ROSSO" how="Crudo" sub="la ventresca si scioglie in bocca" media={<Sequence from={at(w('crudo')) - 4}>{vid('sashimi', 2)}</Sequence>} />
      <Recipe lf={f - at(w('scottato')) + 4} y={610} who="PINNA GIALLA" how="Scottato" sub="in padella" media={<Sequence from={at(w('scottato')) - 4}>{vid('sear', 1)}</Sequence>} />
      <Recipe lf={f - at(w('sushi')) + 4} y={930} who="TONNO OBESO" how="Sushi e tartare" sub="" media={<Img src={staticFile('img/tn_tartare.jpg')} style={{width: '100%', height: '100%', objectFit: 'cover'}} />} />
    </AbsoluteFill>
  );
};

// ================= 14. IL CONSIGLIO (abbattimento) =================
export const Abbatti4: React.FC<SP> = ({dur, t0}) => {
  const {f, at} = useAt(t0);
  const ab = at(w('abbattuto'));
  return (
    <AbsoluteFill>
      <Footage src="sashimi" start={7} rate={0.7} dur={dur} dim={0.6} />
      <Kicker lf={f - 2} y={228}>UN PICCOLO CONSIGLIO</Kicker>
      <Head lf={f - at(wa('se', w('consiglio')))} y={276} size={88} lines={['Se lo mangi crudo']} />
      <Glass lf={f - ab + 2} x={60} y={420} w={960} h={370} pad={0}>
        <Feature lf={f - ab} x={28} y={26} title="Abbattuto" sub="elimina i parassiti (anisakis)" />
        <Feature lf={f - at(w('freddo'))} x={28} y={140} title="Conservato al freddo" />
        <Feature lf={f - at(w('hccp'))} x={28} y={254} title="Regole HACCP" sub="sicurezza alimentare" />
      </Glass>
      <Stat lf={f - ab} x={60} y={820} w={960} h={230} label="ABBATTIMENTO PER IL CRUDO" value={<Count lf={f - ab} from={4} to={-20} />} unit="°C" sub="per almeno 24 ore · Reg. CE 853/2004" />
    </AbsoluteFill>
  );
};

// ================= 15. SONDAGGIO =================
export const Poll4: React.FC<SP> = ({dur, t0}) => {
  const {f, at} = useAt(t0);
  return (
    <AbsoluteFill>
      <Footage src="rays" start={2} dur={dur + 30} dim={0.6} />
      <Head lf={f - 2} y={240} size={80} align="center" lines={['E tu, quale', 'hai assaggiato?']} />
      <Trip lf={f - 4} y={480} h={640} />
      <Pill lf={f - at(w('scrivilo'))} y={1180} align="center" size={34}>SCRIVILO NEI COMMENTI</Pill>
    </AbsoluteFill>
  );
};
