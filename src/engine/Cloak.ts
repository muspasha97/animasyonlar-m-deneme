import * as THREE from 'three';

// Torn hanging cloth strips + hood. Imperative factories so they can be parented to rig joints.
// Sway is computed in the vertex shader from uTime / uWind, set from useCurrentFrame (deterministic).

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
  let y = 200 + rnd() * 40;
  for (let x = 64; x >= 0; x -= 4) {
    y = Math.min(255, Math.max(140, y + (rnd() - 0.5) * 46));
    g.lineTo(x, y);
  }
  g.closePath();
  g.fill();
  g.fillStyle = '#000';
  for (let i = 0; i < 5; i++) {
    g.beginPath();
    g.ellipse(8 + rnd() * 48, 50 + rnd() * 130, 2 + rnd() * 5, 4 + rnd() * 11, 0, 0, Math.PI * 2);
    g.fill();
  }
  return new THREE.CanvasTexture(c);
};

export type CloakOpts = {
  color: string;
  seed: number;
  length: number; // strip length (m)
  radius: number; // ring radius around the chest joint
  strips?: number;
  width?: number;
  top?: number; // y of the seam relative to the parent joint
};

export function makeCloak(o: CloakOpts) {
  const uniforms = {uTime: {value: 0}, uWind: {value: new THREE.Vector3()}};
  const m = new THREE.MeshStandardMaterial({
    color: o.color,
    roughness: 0.96,
    side: THREE.DoubleSide,
    alphaMap: tornAlpha(o.seed),
    alphaTest: 0.5,
  });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = uniforms.uTime;
    sh.uniforms.uWind = uniforms.uWind;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uTime;\nuniform vec3 uWind;')
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        float hang = 1.0 - uv.y;
        float w = hang * hang;
        float ph = float(gl_InstanceID) * 1.7;
        transformed.x += w * (0.025 * sin(uTime * 1.6 + ph) + uWind.x * 0.4);
        transformed.z += w * (0.035 * sin(uTime * 1.1 + ph * 1.3) + uWind.z);
        transformed.y += w * uWind.y;`,
      );
  };
  // custom depth material keeps the torn alpha in shadows
  const strips = o.strips ?? 30;
  const g = new THREE.PlaneGeometry(o.width ?? 0.15, o.length, 2, 12);
  g.translate(0, -o.length / 2, 0);
  const mesh = new THREE.InstancedMesh(g, m, strips);
  let s = o.seed * 7 + 1;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const ob = new THREE.Object3D();
  for (let i = 0; i < strips; i++) {
    const a = (i / strips) * Math.PI * 2 + rnd() * 0.25;
    const r = o.radius * (0.9 + rnd() * 0.25);
    ob.position.set(Math.sin(a) * r, (o.top ?? 0.02) - rnd() * 0.18, Math.cos(a) * r * 0.85);
    ob.rotation.set(0, a, 0);
    ob.rotateX(0.1 + rnd() * 0.08);
    ob.scale.set(1 + rnd() * 0.6, 0.75 + rnd() * 0.45, 1);
    ob.updateMatrix();
    mesh.setMatrixAt(i, ob.matrix);
  }
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  return {
    mesh,
    update(t: number, wind: [number, number, number] = [0, 0, 0]) {
      uniforms.uTime.value = t;
      uniforms.uWind.value.set(...wind);
    },
  };
}

// Hood shell open toward +Z, parented to the head joint. `inner` darkens the inside (hidden face).
export function makeHood(color: string, headR: number, inner: boolean) {
  const grp = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({color, roughness: 0.95, side: THREE.DoubleSide});
  const shell = new THREE.Mesh(
    new THREE.SphereGeometry(headR * 1.55, 28, 18, Math.PI * 0.64, Math.PI * 1.72, 0, Math.PI * 0.8),
    mat,
  );
  shell.position.set(0, headR * 1.05, -headR * 0.18);
  shell.rotation.x = 0.18;
  shell.scale.set(1, 1.12, 1.05);
  shell.castShadow = true;
  grp.add(shell);
  // peak of the hood
  const peak = new THREE.Mesh(new THREE.ConeGeometry(headR * 0.5, headR * 0.9, 12), mat);
  peak.position.set(0, headR * 2.55, -headR * 0.45);
  peak.rotation.x = -0.5;
  grp.add(peak);
  if (inner) {
    const dark = new THREE.Mesh(new THREE.SphereGeometry(headR * 1.12, 16, 12), new THREE.MeshBasicMaterial({color: '#030303'}));
    dark.position.set(0, headR * 1.0, 0.0);
    grp.add(dark);
  }
  return grp;
}
