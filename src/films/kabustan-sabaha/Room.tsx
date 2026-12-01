import React, {useMemo} from 'react';
import * as THREE from 'three';
import {CAGE, SEAT_H, TABLE, V3} from './layout';

// Procedural wood: dark planks with grain, painted once into a canvas texture.
export const useWoodTexture = (planks: number, seed: number, tone = 1) =>
  useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 1024;
    const g = c.getContext('2d')!;
    let s = seed;
    const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    const w = c.width / planks;
    for (let i = 0; i < planks; i++) {
      const base = (40 + rnd() * 16) * tone;
      g.fillStyle = `rgb(${base + 14},${base * 0.74},${base * 0.52})`;
      g.fillRect(i * w, 0, w, c.height);
      for (let k = 0; k < 90; k++) {
        const x = i * w + rnd() * w;
        g.strokeStyle = `rgba(20,12,6,${0.08 + rnd() * 0.18})`;
        g.lineWidth = 0.6 + rnd() * 1.6;
        g.beginPath();
        g.moveTo(x, 0);
        for (let y = 0; y <= c.height; y += 64) g.lineTo(x + Math.sin(y * 0.01 + k) * 3 * rnd(), y);
        g.stroke();
      }
      g.fillStyle = 'rgba(8,5,3,0.9)';
      g.fillRect(i * w, 0, 2, c.height);
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  }, [planks, seed, tone]);

export const Table: React.FC = () => {
  const wood = useWoodTexture(7, 7);
  const {halfWidth: hw, halfLength: hl, top, thickness} = TABLE;
  const legs: V3[] = [
    [-hw + 0.08, (top - thickness) / 2, -hl + 0.08],
    [hw - 0.08, (top - thickness) / 2, -hl + 0.08],
    [-hw + 0.08, (top - thickness) / 2, hl - 0.08],
    [hw - 0.08, (top - thickness) / 2, hl - 0.08],
  ];
  return (
    <group>
      <mesh position={[0, top - thickness / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[hw * 2, thickness, hl * 2]} />
        <meshStandardMaterial map={wood} roughness={0.78} />
      </mesh>
      {legs.map((p, i) => (
        <mesh key={i} position={p} castShadow>
          <boxGeometry args={[0.09, top - thickness, 0.09]} />
          <meshStandardMaterial color="#2a1a10" roughness={0.85} />
        </mesh>
      ))}
    </group>
  );
};

// High-backed wooden chair. Local front = +Z. `slide` moves it along its own +Z (toward the table).
export const Chair: React.FC<{pos: V3; yaw: number; slide?: number; turn?: number}> = ({pos, yaw, slide = 0, turn = 0}) => {
  const wood = useWoodTexture(3, 11);
  return (
    <group position={pos} rotation={[0, yaw, 0]}>
      <group position={[0, 0, slide]} rotation={[0, turn, 0]}>
        <mesh position={[0, SEAT_H, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.52, 0.05, 0.5]} />
          <meshStandardMaterial map={wood} roughness={0.8} />
        </mesh>
        {[-0.23, 0.23].map((x) => (
          <React.Fragment key={x}>
            <mesh position={[x, SEAT_H / 2, 0.21]} castShadow>
              <boxGeometry args={[0.05, SEAT_H, 0.05]} />
              <meshStandardMaterial color="#24160d" roughness={0.85} />
            </mesh>
            <mesh position={[x, 0.65, -0.23]} castShadow>
              <boxGeometry args={[0.06, 1.3, 0.06]} />
              <meshStandardMaterial color="#24160d" roughness={0.85} />
            </mesh>
            <mesh position={[x, 1.33, -0.23]} castShadow>
              <sphereGeometry args={[0.04, 12, 8]} />
              <meshStandardMaterial color="#2c1b10" roughness={0.6} />
            </mesh>
          </React.Fragment>
        ))}
        <mesh position={[0, 0.98, -0.23]} castShadow>
          <boxGeometry args={[0.44, 0.62, 0.035]} />
          <meshStandardMaterial map={wood} roughness={0.8} />
        </mesh>
      </group>
    </group>
  );
};

export const Cage: React.FC = () => {
  const {from, to, height, barSpacing} = CAGE;
  const len = Math.hypot(to[0] - from[0], to[2] - from[2]);
  const count = Math.floor(len / barSpacing);
  const bars = useMemo(() => {
    const m = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.014, 0.014, height, 8),
      new THREE.MeshStandardMaterial({color: '#3b2a20', roughness: 0.55, metalness: 0.7}),
      count,
    );
    const o = new THREE.Object3D();
    for (let i = 0; i < count; i++) {
      const t = i / (count - 1);
      o.position.set(from[0] + (to[0] - from[0]) * t, height / 2, from[2] + (to[2] - from[2]) * t);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    }
    m.castShadow = true;
    return m;
  }, [count, from, to, height]);
  return (
    <group>
      <primitive object={bars} />
      {[0.05, 1.3, height - 0.05].map((y) => (
        <mesh key={y} position={[(from[0] + to[0]) / 2, y, (from[2] + to[2]) / 2]}>
          <boxGeometry args={[0.04, 0.04, len]} />
          <meshStandardMaterial color="#3b2a20" roughness={0.5} metalness={0.7} />
        </mesh>
      ))}
    </group>
  );
};

export const StoneFloor: React.FC = () => {
  const tex = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = c.height = 1024;
    const g = c.getContext('2d')!;
    g.fillStyle = '#100d0a';
    g.fillRect(0, 0, 1024, 1024);
    let s = 3;
    const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    for (let y = 0; y < 8; y++)
      for (let x = 0; x < 8; x++) {
        const v = 30 + rnd() * 14;
        g.fillStyle = `rgb(${v},${v * 0.92},${v * 0.82})`;
        g.fillRect(x * 128 + 3, y * 128 + 3, 122, 122);
        for (let k = 0; k < 40; k++) {
          g.fillStyle = `rgba(0,0,0,${rnd() * 0.25})`;
          g.fillRect(x * 128 + rnd() * 128, y * 128 + rnd() * 128, 2 + rnd() * 6, 2 + rnd() * 6);
        }
      }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(10, 10);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, []);
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <planeGeometry args={[40, 40]} />
      <meshStandardMaterial map={tex} roughness={0.9} />
    </mesh>
  );
};
