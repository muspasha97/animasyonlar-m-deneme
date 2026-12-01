import React, {useMemo} from 'react';
import * as THREE from 'three';
import {CAGE, CHAIRS, TABLE, V3} from './layout';

// Procedural wood: dark planks with grain, painted once into a canvas texture.
const useWoodTexture = (planks: number, seed: number) =>
  useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 1024;
    const g = c.getContext('2d')!;
    let s = seed;
    const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    const w = c.width / planks;
    for (let i = 0; i < planks; i++) {
      const base = 38 + rnd() * 14;
      g.fillStyle = `rgb(${base + 12},${base * 0.72},${base * 0.5})`;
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
  }, [planks, seed]);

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
        <meshStandardMaterial map={wood} roughness={0.78} metalness={0} />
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

// High-backed wooden chair. Local front = +Z. `pull` slides it back along its own -Z (metres).
export const Chair: React.FC<{pos: V3; yaw: number; pull?: number; tilt?: number}> = ({pos, yaw, pull = 0, tilt = 0}) => {
  const wood = useWoodTexture(3, 11);
  const seatH = 0.46;
  return (
    <group position={pos} rotation={[0, yaw, 0]}>
      <group position={[0, 0, -pull]} rotation={[0, tilt, 0]}>
        <mesh position={[0, seatH, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.52, 0.05, 0.5]} />
          <meshStandardMaterial map={wood} roughness={0.8} />
        </mesh>
        {[-0.23, 0.23].map((x) => (
          <React.Fragment key={x}>
            <mesh position={[x, seatH / 2, 0.21]} castShadow>
              <boxGeometry args={[0.05, seatH, 0.05]} />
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

export const Floor: React.FC = () => {
  const tex = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = c.height = 1024;
    const g = c.getContext('2d')!;
    g.fillStyle = '#17130f';
    g.fillRect(0, 0, 1024, 1024);
    let s = 3;
    const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    for (let y = 0; y < 8; y++)
      for (let x = 0; x < 8; x++) {
        const v = 20 + rnd() * 10;
        g.fillStyle = `rgb(${v},${v * 0.9},${v * 0.8})`;
        g.fillRect(x * 128 + 3, y * 128 + 3, 122, 122);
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
      <meshStandardMaterial map={tex} roughness={0.92} />
    </mesh>
  );
};

export const NightmareRoom: React.FC<{pulls?: Partial<Record<keyof typeof CHAIRS, number>>}> = ({pulls = {}}) => (
  <group>
    <Floor />
    <Table />
    <Cage />
    {(Object.keys(CHAIRS) as (keyof typeof CHAIRS)[])
      .filter((k) => k !== 'woman')
      .map((k) => (
        <Chair key={k} pos={CHAIRS[k].pos} yaw={CHAIRS[k].yaw} pull={pulls[k] ?? 0} />
      ))}
  </group>
);
