// Tonni 3D procedurali (three.js) per la serie "La famiglia del tonno".
// Anatomia per specie (FishBase / FAO): tonno rosso = pettorale CORTA, corpo profondo, pinnule gialle bordate di nero;
// pinna gialla = seconda dorsale e anale lunghe e GIALLE, banda dorata sul fianco, pettorale media;
// tonno obeso = occhio GRANDE, corpo alto, pettorale LUNGA, pinnule gialle bordate di nero.
import React, {useMemo} from 'react';
import * as THREE from 'three';

export type Species = 'rosso' | 'gialla' | 'obeso';

type Spec = {
  D: number; tm: number; pect: number; dors2: number; anal: number; eye: number;
  back: string; mid: string; belly: string; band?: string; d1: string; d2: string; fin: string; finlet: string;
};

export const SPECS: Record<Species, Spec> = {
  rosso: {D: 0.27, tm: 0.38, pect: 0.15, dors2: 0.085, anal: 0.08, eye: 0.022,
    back: '#0a1633', mid: '#3d5f86', belly: '#e9eef3', d1: '#2a3550', d2: '#6b4a3a', fin: '#1d2a44', finlet: '#e8c547'},
  gialla: {D: 0.245, tm: 0.40, pect: 0.23, dors2: 0.2, anal: 0.2, eye: 0.022,
    back: '#0b1d3f', mid: '#4f6f92', belly: '#eef1f4', band: '#f0c43a', d1: '#2b3650', d2: '#f2c230', fin: '#2a3a55', finlet: '#f6cf3c'},
  obeso: {D: 0.29, tm: 0.37, pect: 0.3, dors2: 0.1, anal: 0.095, eye: 0.036,
    back: '#0a1a3c', mid: '#46679a', belly: '#e6ebf2', d1: '#27324d', d2: '#c9a640', fin: '#1f2c47', finlet: '#e9c845'},
};

const PED = 0.86; // fine del peduncolo (frazione della lunghezza)

const depth = (s: Spec, t: number) => {
  const Dp = 0.035;
  if (t <= s.tm) return s.D * Math.pow(Math.sin((Math.PI / 2) * (t / s.tm)), 0.72);
  const u = Math.min(1, (t - s.tm) / (PED - s.tm));
  return Dp + (s.D - Dp) * Math.pow(Math.cos((Math.PI / 2) * u), 1.35);
};
const centre = (s: Spec, t: number) => 0.012 * Math.sin(Math.PI * Math.min(1, t / PED)) - 0.004;
// spostamento laterale del nuoto tunniforme: si muovono quasi solo peduncolo e coda
export const sway = (t: number, ph: number, amp = 1) =>
  amp * 0.05 * Math.pow(Math.max(0, t - 0.25) / 0.75, 2.2) * Math.sin(ph - 5.2 * t);

const col = (h: string) => new THREE.Color(h);

// palette da termocamera: freddo (blu) -> viola -> rosso -> arancio -> giallo (caldo)
const THERM = ['#0b1a5c', '#4b1a8a', '#b0177a', '#e8352a', '#f7861c', '#ffd23a', '#fff6c4'].map((c) => new THREE.Color(c));
const thermCol = (v: number) => {
  const x = Math.max(0, Math.min(0.999, v)) * (THERM.length - 1); const i = Math.floor(x);
  return THERM[i].clone().lerp(THERM[i + 1], x - i);
};

function bodyGeometry(s: Spec, ph: number, amp: number, thermal = false) {
  const N = 72, M = 36;
  const pos: number[] = [], colr: number[] = [], idx: number[] = [];
  const cb = col(s.back), cm = col(s.mid), cw = col(s.belly), cy = s.band ? col(s.band) : null;
  for (let i = 0; i <= N; i++) {
    const t = (i / N) * PED;
    const d = Math.max(0.0015, depth(s, t)), c = centre(s, t);
    const w = d * (t > 0.75 ? 0.9 : 0.7);
    const z0 = sway(t, ph, amp);
    for (let j = 0; j <= M; j++) {
      const a = (j / M) * Math.PI * 2;
      const y = c + (Math.cos(a) * d) / 2 * (Math.cos(a) > 0 ? 1.04 : 0.96);
      const z = z0 + (Math.sin(a) * w) / 2;
      pos.push(t - 0.5, y, z);
      // colore: dorso scuro -> fianco -> ventre argento (+ banda gialla per il pinna gialla)
      const v = (Math.cos(a) + 1) / 2; // 1 = dorso, 0 = ventre
      const k = new THREE.Color();
      if (v > 0.62) k.copy(cm).lerp(cb, Math.min(1, (v - 0.62) / 0.25));
      else if (v > 0.42) k.copy(cw).lerp(cm, (v - 0.42) / 0.2);
      else k.copy(cw);
      if (cy && v > 0.5 && v < 0.66 && t > 0.12 && t < 0.78) {
        const f = 1 - Math.abs(v - 0.58) / 0.08;
        k.lerp(cy, Math.max(0, f) * 0.85 * Math.min(1, (t - 0.12) / 0.1, (0.78 - t) / 0.1));
      }
      // opercolo: linea scura sottile
      if (Math.abs(t - 0.2) < 0.004 && v < 0.85 && v > 0.15) k.multiplyScalar(0.55);
      if (thermal) {
        // muscoli rossi caldi al centro del corpo (scambiatore di calore), più freddo verso testa, coda e bordi
        const along = Math.exp(-Math.pow((t - 0.42) / 0.2, 2));
        const side = 0.75 + 0.25 * Math.abs(Math.sin(a));
        k.copy(thermCol(0.12 + 0.85 * along * side));
      }
      colr.push(k.r, k.g, k.b);
    }
  }
  for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) {
    const a = i * (M + 1) + j, b = a + M + 1;
    idx.push(a, b, a + 1, b, b + 1, a + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(colr, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// pinna piatta da un contorno 2D (x lungo il corpo, y in altezza), piegata col nuoto
function finGeometry(pts: [number, number][], ph: number, amp: number, zOff = 0, zf?: (t: number) => number) {
  const shape = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
  const g = new THREE.ShapeGeometry(shape, 12);
  const p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) p.setZ(i, (zf ? zf(p.getX(i) + 0.5) : zOff) + sway(p.getX(i) + 0.5, ph, amp));
  g.computeVertexNormals();
  return g;
}

const Fin: React.FC<{g: THREE.BufferGeometry; color: string; opacity?: number}> = ({g, color, opacity = 1}) => (
  <mesh geometry={g}>
    <meshPhysicalMaterial color={color} side={THREE.DoubleSide} metalness={0.2} roughness={0.45} transparent={opacity < 1} opacity={opacity} />
  </mesh>
);

export const Tuna3D: React.FC<{species: Species; phase: number; amp?: number; thermal?: number; highlight?: 'pect' | 'fins' | 'eye' | null}> = ({species, phase, amp = 1, thermal = 0, highlight = null}) => {
  const s = SPECS[species];
  const body = useMemo(() => bodyGeometry(s, phase, amp, thermal > 0), [s, phase, amp, thermal]);
  const T = (t: number, y: number): [number, number] => [t - 0.5, y];
  const top = (t: number) => centre(s, t) + (depth(s, t) / 2) * 1.04;
  const bot = (t: number) => centre(s, t) - (depth(s, t) / 2) * 0.96;
  const fins = useMemo(() => {
    const d1 = finGeometry([T(0.3, top(0.3) - 0.01), T(0.33, top(0.33) + 0.065), T(0.37, top(0.37) + 0.05), T(0.48, top(0.48) - 0.005)], phase, amp);
    const d2 = finGeometry([T(0.52, top(0.52) - 0.01), T(0.56 + s.dors2 * 0.35, top(0.55) + s.dors2), T(0.6, top(0.6) + 0.01), T(0.62, top(0.62) - 0.01)], phase, amp);
    const an = finGeometry([T(0.55, bot(0.55) + 0.01), T(0.59 + s.anal * 0.35, bot(0.58) - s.anal), T(0.63, bot(0.63) - 0.01), T(0.65, bot(0.65) + 0.01)], phase, amp);
    const pel = finGeometry([T(0.27, bot(0.27) + 0.01), T(0.33, bot(0.3) - 0.04), T(0.31, bot(0.29) + 0.005)], phase, amp);
    const tail = finGeometry([T(0.85, centre(s, 0.85) + 0.018), T(0.9, 0.07), T(0.97, 0.165), T(1.0, 0.18), T(0.96, 0.1), T(0.925, 0.025), T(0.915, 0), T(0.925, -0.025), T(0.96, -0.1), T(1.0, -0.18), T(0.97, -0.165), T(0.9, -0.07), T(0.85, centre(s, 0.85) - 0.018)], phase, amp);
    const finlets: THREE.BufferGeometry[] = [];
    for (let k = 0; k < 8; k++) {
      const t = 0.64 + k * 0.026;
      finlets.push(finGeometry([T(t, top(t) - 0.004), T(t + 0.018, top(t) + 0.02), T(t + 0.022, top(t + 0.02) - 0.004)], phase, amp));
      if (k < 7) finlets.push(finGeometry([T(t + 0.01, bot(t + 0.01) + 0.004), T(t + 0.028, bot(t) - 0.02), T(t + 0.032, bot(t + 0.03) + 0.004)], phase, amp));
    }
    // pettorale: dal fianco verso dietro e in basso, lunghezza diversa per specie (carattere distintivo)
    const L = s.pect;
    const yc = centre(s, 0.24) - depth(s, 0.24) * 0.06;
    const pectPts: [number, number][] = [T(0.235, yc + 0.014), T(0.235 + L * 0.98, yc - 0.01 - L * 0.1), T(0.235 + L * 0.9, yc - 0.022 - L * 0.1), T(0.25, yc - 0.012)];
    const hw = (t: number) => (Math.max(depth(s, Math.min(t, 0.6)), depth(s, 0.235)) * 0.7) / 2 + 0.006 + (t - 0.235) * 0.22;
    const pectR = finGeometry(pectPts, phase, amp, 0, (t) => hw(t));
    const pectL = finGeometry(pectPts, phase, amp, 0, (t) => -hw(t));
    return {d1, d2, an, pel, tail, finlets, pectR, pectL};
  }, [s, phase, amp]);
  const eyeT = 0.09, eyeY = centre(s, eyeT) + depth(s, eyeT) * 0.1, eyeZ = (depth(s, eyeT) * 0.7) / 2 * 0.93;
  const hl = (k: string) => (thermal > 0 ? '#2a1d7a' : highlight === k ? '#ffb447' : undefined);
  return (
    <group>
      <mesh geometry={body}>
        {thermal > 0 ? <meshBasicMaterial vertexColors /> :
          <meshPhysicalMaterial vertexColors metalness={0.55} roughness={0.3} clearcoat={0.9} clearcoatRoughness={0.2} />}
      </mesh>
      <Fin g={fins.d1} color={thermal > 0 ? '#2a1d7a' : s.d1} />
      <Fin g={fins.d2} color={hl('fins') ?? s.d2} />
      <Fin g={fins.an} color={hl('fins') ?? (species === 'gialla' ? s.d2 : '#c9cfd8')} />
      <Fin g={fins.pel} color={hl('x') ?? s.fin} />
      <Fin g={fins.tail} color={hl('x') ?? s.fin} />
      {fins.finlets.map((g, i) => <Fin key={i} g={g} color={hl('x') ?? s.finlet} />)}
      <Fin g={fins.pectR} color={hl('pect') ?? s.fin} />
      <Fin g={fins.pectL} color={hl('pect') ?? s.fin} />
      {[1].map((side) => (
        <group key={side} position={[eyeT - 0.5, eyeY, side * eyeZ * 0.98]}>
          <mesh scale={[1, 1, 0.22]}>
            <sphereGeometry args={[s.eye, 24, 16]} />
            <meshPhysicalMaterial color={hl('eye') ?? '#b9a46a'} metalness={0.7} roughness={0.25} clearcoat={1} />
          </mesh>
          <mesh position={[0, 0, side * s.eye * 0.12]} scale={[1, 1, 0.22]}>
            <sphereGeometry args={[s.eye * 0.66, 24, 16]} />
            <meshPhysicalMaterial color="#04060a" roughness={0.05} clearcoat={1} />
          </mesh>
        </group>
      ))}
    </group>
  );
};
