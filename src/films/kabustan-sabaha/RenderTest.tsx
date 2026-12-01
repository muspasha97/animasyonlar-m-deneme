import React from 'react';
import {AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig, Easing} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import * as THREE from 'three';
import {NightmareRoom} from './Room';
import {CameraRig} from '../../engine/CameraRig';
import {CHAIRS, KEY_LIGHT, WOMAN_EYE} from './layout';
import {SandHead} from '../../engine/SandHead';
import {Cloak, RobeBody} from '../../engine/Cloak';

// 3-second load test: the real cost drivers of part A (shadowed key light, fog, cage, 20k sand grains,
// cloth strips) from the woman's eye, with a slow natural head turn to the right.
export const RenderTest: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps, width, height} = useVideoConfig();
  const t = frame / fps;
  const turn = interpolate(t, [0.4, 2.4], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.bezier(0.45, 0, 0.25, 1),
  });
  const look: [number, number, number] = [
    interpolate(turn, [0, 1], [0, 1.3]),
    interpolate(turn, [0, 1], [0.95, 1.05]),
    interpolate(turn, [0, 1], [-1.5, -0.1]),
  ];
  const seat = (k: keyof typeof CHAIRS) => CHAIRS[k];
  return (
    <AbsoluteFill style={{backgroundColor: '#050403'}}>
      <ThreeCanvas
        width={width}
        height={height}
        shadows
        gl={{antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.05}}
      >
        <color attach="background" args={['#050403']} />
        <fogExp2 attach="fog" args={['#070605', 0.16]} />
        <CameraRig pos={WOMAN_EYE} look={look} mm={35} />
        <ambientLight intensity={0.05} />
        <spotLight
          position={KEY_LIGHT.pos}
          angle={0.42}
          penumbra={0.85}
          intensity={38}
          decay={2}
          color="#ffd9b0"
          castShadow
          shadow-mapSize-width={1024}
          shadow-mapSize-height={1024}
          shadow-bias={-0.0004}
        />
        <NightmareRoom />
        {/* wraith (left) */}
        <group position={seat('wraith').pos} rotation={[0, seat('wraith').yaw, 0]}>
          <RobeBody color="#1b1f26" height={1.35} radius={0.24} />
          <Cloak t={t} color="#20252d" seed={5} height={1.25} length={1.15} radius={0.26} />
        </group>
        {/* sand-faced (right) */}
        <group position={seat('sand').pos} rotation={[0, seat('sand').yaw, 0]}>
          <RobeBody color="#2a1d14" height={1.3} radius={0.25} />
          <Cloak t={t} color="#33241a" seed={9} height={1.2} length={1.1} radius={0.27} />
          <group position={[0, 1.27, 0.06]}>
            <SandHead t={t} pixelScale={height} />
          </group>
        </group>
        {/* blade figure (far end) */}
        <group position={seat('blade').pos} rotation={[0, seat('blade').yaw, 0]}>
          <RobeBody color="#1d1813" height={1.38} radius={0.27} />
          <Cloak t={t} color="#241d17" seed={13} height={1.3} length={1.2} radius={0.29} />
        </group>
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
