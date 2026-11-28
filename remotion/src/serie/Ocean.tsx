// Ambiente subacqueo 3D condiviso: sfondo a gradiente, nebbia, luce dalla superficie, raggi, particelle.
import React, {useMemo} from 'react';
import {ThreeCanvas} from '@remotion/three';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import * as THREE from 'three';
import {useThree} from '@react-three/fiber';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';

// numeri pseudo-casuali deterministici (stessi a ogni fotogramma)
export const rnd = (i: number) => {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

const Env: React.FC = () => {
  const {gl, scene} = useThree();
  useMemo(() => {
    const pm = new THREE.PMREMGenerator(gl);
    scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  }, [gl, scene]);
  return null;
};

const rayTexture = (() => {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 64; c.height = 256;
  const g = c.getContext('2d')!;
  const grd = g.createLinearGradient(0, 0, 0, 256);
  grd.addColorStop(0, 'rgba(190,235,255,0.55)');
  grd.addColorStop(1, 'rgba(190,235,255,0)');
  g.fillStyle = grd; g.fillRect(0, 0, 64, 256);
  const h = g.createLinearGradient(0, 0, 64, 0);
  h.addColorStop(0, 'rgba(0,0,0,1)'); h.addColorStop(0.5, 'rgba(0,0,0,0)'); h.addColorStop(1, 'rgba(0,0,0,1)');
  g.globalCompositeOperation = 'destination-out'; g.fillStyle = h; g.fillRect(0, 0, 64, 256);
  return new THREE.CanvasTexture(c);
})();

export const Particles: React.FC<{n?: number; spread?: number; color?: string; size?: number}> = ({n = 260, spread = 6, color = '#bfe6ff', size = 0.018}) => {
  const f = useCurrentFrame();
  const geo = useMemo(() => {
    const p = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      p[i * 3] = (rnd(i) - 0.5) * spread;
      p[i * 3 + 1] = ((rnd(i + 999) - 0.5) * spread * 1.6 + f * 0.0025 * (0.5 + rnd(i + 7))) % (spread * 0.8) - spread * 0.1;
      p[i * 3 + 2] = (rnd(i + 555) - 0.5) * spread - 1;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    return g;
  }, [n, spread, f]);
  return (
    <points geometry={geo}>
      <pointsMaterial color={color} size={size} transparent opacity={0.55} depthWrite={false} sizeAttenuation />
    </points>
  );
};

export const Rays: React.FC<{n?: number}> = ({n = 6}) => {
  const f = useCurrentFrame();
  if (!rayTexture) return null;
  return (
    <group position={[0, 1.6, -2.5]}>
      {Array.from({length: n}).map((_, i) => (
        <mesh key={i} position={[(i - n / 2) * 0.55 + Math.sin(f / 70 + i) * 0.15, -0.8, 0]} rotation={[0, 0, 0.25 + Math.sin(f / 90 + i * 2) * 0.05]}>
          <planeGeometry args={[0.35 + rnd(i) * 0.3, 4.5]} />
          <meshBasicMaterial map={rayTexture} transparent opacity={0.22 + 0.12 * Math.sin(f / 40 + i)} blending={THREE.AdditiveBlending} depthWrite={false} />
        </mesh>
      ))}
    </group>
  );
};

export const OceanBg: React.FC<{top?: string; bottom?: string}> = ({top = '#0d4f7a', bottom = '#020b1c'}) => (
  <AbsoluteFill style={{background: `linear-gradient(180deg, ${top} 0%, #06294a 38%, ${bottom} 100%)`}} />
);

// Tela 3D a tutto schermo con luci e nebbia marine; la camera guarda l'origine.
export const Stage: React.FC<{children: React.ReactNode; cam?: [number, number, number]; fov?: number; fog?: [number, number]; rays?: boolean; particles?: boolean; look?: [number, number, number]}> = ({children, cam = [0, 0, 3], fov = 35, fog = [3, 9], rays = true, particles = true, look = [0, 0, 0]}) => {
  const {width, height} = useVideoConfig();
  return (
    <ThreeCanvas width={width} height={height} linear={false} gl={{antialias: true, alpha: true, preserveDrawingBuffer: true}}
      camera={{position: cam, fov, near: 0.05, far: 50}} onCreated={({camera}) => camera.lookAt(...look)}>
      <Env />
      <fog attach="fog" args={['#06294a', fog[0], fog[1]]} />
      <hemisphereLight args={['#9fdcff', '#03101f', 1.1]} />
      <directionalLight position={[0.5, 4, 2]} intensity={2.2} color="#e6f6ff" />
      <directionalLight position={[-3, -1, -2]} intensity={0.8} color="#3aa0ff" />
      {rays && <Rays />}
      {particles && <Particles />}
      {children}
    </ThreeCanvas>
  );
};
