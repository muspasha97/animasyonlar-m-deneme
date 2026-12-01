import React, {useMemo} from 'react';
import * as THREE from 'three';

// Torn hanging cloth: strips hung around a body, lit by the scene, swaying from wind and motion.
// Sway is computed in the vertex shader from uTime/uWind (driven by useCurrentFrame), so it is deterministic.

const tornAlpha = (seed: number) => {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 256;
  const g = c.getContext('2d')!;
  let s = seed;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  g.fillStyle = '#000';
  g.fillRect(0, 0, 64, 256);
  g.fillStyle = '#fff';
  g.beginPath();
  g.moveTo(0, 0);
  g.lineTo(64, 0);
  // jagged frayed bottom edge and a few holes
  let y = 200 + rnd() * 40;
  for (let x = 64; x >= 0; x -= 4) {
    y = Math.min(255, Math.max(150, y + (rnd() - 0.5) * 40));
    g.lineTo(x, y);
  }
  g.closePath();
  g.fill();
  g.fillStyle = '#000';
  for (let i = 0; i < 4; i++) {
    g.beginPath();
    g.ellipse(8 + rnd() * 48, 60 + rnd() * 120, 2 + rnd() * 5, 4 + rnd() * 10, 0, 0, Math.PI * 2);
    g.fill();
  }
  const t = new THREE.CanvasTexture(c);
  return t;
};

const makeMaterial = (color: string, seed: number) => {
  const m = new THREE.MeshStandardMaterial({
    color,
    roughness: 0.95,
    side: THREE.DoubleSide,
    alphaMap: tornAlpha(seed),
    alphaTest: 0.5,
  });
  const uniforms = {uTime: {value: 0}, uWind: {value: new THREE.Vector3(0, 0, 0)}};
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = uniforms.uTime;
    sh.uniforms.uWind = uniforms.uWind;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uTime;\nuniform vec3 uWind;')
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        float hang = 1.0 - uv.y;               // 0 at the top seam, 1 at the frayed end
        float w = hang * hang;
        float ph = position.x * 7.0 + float(gl_InstanceID) * 1.7;
        transformed.x += w * (0.03 * sin(uTime * 1.6 + ph) + uWind.x);
        transformed.z += w * (0.04 * sin(uTime * 1.1 + ph * 1.3) + uWind.z);
        transformed.y += w * uWind.y;`,
      );
  };
  return {m, uniforms};
};

export type CloakProps = {
  t: number;
  color: string;
  seed: number;
  height: number; // shoulder height of the strips' top seam
  length: number; // strip length
  radius: number; // body radius at the shoulder
  strips?: number;
  wind?: [number, number, number]; // drag from motion (local space, metres at the hem)
};

export const Cloak: React.FC<CloakProps> = ({t, color, seed, height, length, radius, strips = 34, wind = [0, 0, 0]}) => {
  const {mesh, uniforms} = useMemo(() => {
    const {m, uniforms} = makeMaterial(color, seed);
    const g = new THREE.PlaneGeometry(0.14, length, 2, 12);
    g.translate(0, -length / 2, 0);
    const inst = new THREE.InstancedMesh(g, m, strips);
    let s = seed;
    const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    const o = new THREE.Object3D();
    for (let i = 0; i < strips; i++) {
      const a = (i / strips) * Math.PI * 2 + rnd() * 0.2;
      const r = radius * (0.9 + rnd() * 0.25);
      o.position.set(Math.sin(a) * r, height - rnd() * 0.25, Math.cos(a) * r);
      o.rotation.set(-0.08 - rnd() * 0.12, a, 0);
      o.rotateX(0.12); // flare outward toward the hem
      const k = 0.8 + rnd() * 0.45;
      o.scale.set(1 + rnd() * 0.6, k, 1);
      o.updateMatrix();
      inst.setMatrixAt(i, o.matrix);
    }
    inst.castShadow = true;
    inst.receiveShadow = true;
    return {mesh: inst, uniforms};
  }, [color, seed, height, length, radius, strips]);
  uniforms.uTime.value = t;
  uniforms.uWind.value.set(...wind);
  return <primitive object={mesh} />;
};

// Simple hooded robe body that the strips hang over. Hood opening faces local +Z.
export const RobeBody: React.FC<{color: string; height: number; radius: number}> = ({color, height, radius}) => {
  const robe = useMemo(() => {
    const pts = [
      new THREE.Vector2(radius * 1.25, 0),
      new THREE.Vector2(radius * 1.05, height * 0.45),
      new THREE.Vector2(radius * 0.95, height * 0.8),
      new THREE.Vector2(radius * 0.55, height * 0.9),
      new THREE.Vector2(0.001, height * 0.92),
    ];
    return new THREE.LatheGeometry(pts, 24);
  }, [height, radius]);
  return (
    <group>
      <mesh geometry={robe} castShadow receiveShadow>
        <meshStandardMaterial color={color} roughness={0.95} />
      </mesh>
      {/* hood: open sphere shell, dark inside */}
      <mesh position={[0, height * 0.97, 0.02]} rotation={[0.25, 0, 0]} castShadow>
        <sphereGeometry args={[0.17, 24, 16, Math.PI * 0.62, Math.PI * 1.76, 0, Math.PI * 0.78]} />
        <meshStandardMaterial color={color} roughness={0.95} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, height * 0.96, 0.03]}>
        <sphereGeometry args={[0.135, 16, 12]} />
        <meshBasicMaterial color="#050403" />
      </mesh>
    </group>
  );
};
