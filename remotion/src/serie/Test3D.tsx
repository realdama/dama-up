import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {OceanBg, Stage} from './Ocean';
import {Tuna3D} from './Tuna3D';

export const Test3D: React.FC = () => {
  const f = useCurrentFrame();
  const ph = f * 0.35;
  return (
    <AbsoluteFill>
      <OceanBg />
      <Stage cam={[0, 0, 3.2]}>
        <group position={[0.05, 0.62, 0]} rotation={[0.15, 0.35 + Math.sin(f / 40) * 0.15, 0]} scale={0.95}><Tuna3D species="rosso" phase={ph} /></group>
        <group position={[0.05, 0, 0]} rotation={[0.15, 0.35, 0]} scale={0.95}><Tuna3D species="gialla" phase={ph + 1} /></group>
        <group position={[0.05, -0.62, 0]} rotation={[0.15, 0.35, 0]} scale={0.95}><Tuna3D species="obeso" phase={ph + 2} /></group>
      </Stage>
    </AbsoluteFill>
  );
};
