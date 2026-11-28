// Animazioni 3D dei tonni pre-renderizzate UNA volta (sfondo trasparente, WebM VP9 con alfa) e riusate negli episodi.
// Rendere tutto il video in WebGL software costava ~1,6 s per fotogramma: così il 3D si paga una volta sola.
import React from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import * as THREE from 'three';
import {useThree} from '@react-three/fiber';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import {Species, Tuna3D} from './Tuna3D';

export type AssetMode = 'swim' | 'turn' | 'thermal' | 'eye' | 'side';
export type AssetProps = {sp: Species; mode: AssetMode};

const Env: React.FC = () => {
  const {gl, scene} = useThree();
  React.useMemo(() => {
    const pm = new THREE.PMREMGenerator(gl);
    scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  }, [gl, scene]);
  return null;
};

const Cam: React.FC<{pos: [number, number, number]; look: [number, number, number]}> = ({pos, look}) => {
  const {camera} = useThree();
  camera.position.set(...pos);
  camera.lookAt(...look);
  camera.updateProjectionMatrix();
  return null;
};

export const Asset3D: React.FC<AssetProps> = ({sp, mode}) => {
  const f = useCurrentFrame();
  const {width, height, durationInFrames} = useVideoConfig();
  const ph = (2 * Math.PI * f) / 24; // un colpo di coda ogni 0,8 s; 48 fotogrammi = ciclo chiuso
  let yaw = 0.3, pitch = 0.12, cam: [number, number, number] = [0, 0, 1.2], look: [number, number, number] = [0.02, 0, 0];
  if (mode === 'turn') yaw = -1.0 + (2.0 * f) / Math.max(1, durationInFrames - 1);
  if (mode === 'side') { yaw = 0; pitch = 0; }
  if (mode === 'eye') { yaw = 0.55; cam = [-0.32, 0.03, 0.62]; look = [-0.42, 0.01, 0]; }
  return (
    <AbsoluteFill>
      <ThreeCanvas width={width} height={height} gl={{antialias: true, alpha: true, preserveDrawingBuffer: true}} camera={{fov: 30, near: 0.05, far: 20, position: cam}}>
        <Cam pos={cam} look={look} />
        <Env />
        <hemisphereLight args={['#bfe8ff', '#06152a', 1.15]} />
        <directionalLight position={[0.4, 3, 2]} intensity={2.3} color="#f2fbff" />
        <directionalLight position={[-2.5, -0.5, -1.5]} intensity={0.9} color="#3aa0ff" />
        <group rotation={[pitch, yaw, 0]}>
          <Tuna3D species={sp} phase={ph} amp={mode === 'side' ? 0.25 : 1} thermal={mode === 'thermal' ? 1 : 0} />
        </group>
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
