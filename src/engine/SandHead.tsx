import React, {useMemo} from 'react';
import * as THREE from 'three';

// Volumetric sand "face": layered billowing puffs that drift HORIZONTALLY around the head's vertical axis.
// No spiral, no hole, no eyes: puffs pass in front, wrap round the side and vanish behind.
// Driven only by `t` (seconds from useCurrentFrame) so renders are deterministic.

const VERT = /* glsl */ `
uniform float uTime;
uniform float uSpin;      // radians per second around Y
uniform float uPixelScale;
attribute float aSize;
attribute float aPhase;
attribute float aRadius;
attribute float aShade;
varying float vShade;
varying float vAlpha;
void main() {
  vec3 p = position;
  // orbit around vertical axis: each puff layer at its own speed (slower outside), small vertical breathing
  float ang = atan(p.z, p.x) + uTime * uSpin * (1.15 - 0.35 * aRadius);
  float r = length(p.xz) * (1.0 + 0.06 * sin(uTime * 1.3 + aPhase));
  p.x = cos(ang) * r;
  p.z = sin(ang) * r;
  p.y += 0.012 * sin(uTime * 2.1 + aPhase * 3.0);
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = aSize * uPixelScale / -mv.z;
  vShade = aShade;
  // thin out puffs that are behind the head centre so the back reads as falling away into the hood
  vAlpha = smoothstep(-0.16, 0.05, p.z);
}
`;

const FRAG = /* glsl */ `
uniform vec3 uLight;
uniform vec3 uDark;
varying float vShade;
varying float vAlpha;
void main() {
  vec2 c = gl_PointCoord - 0.5;
  float d = dot(c, c);
  if (d > 0.25) discard;
  float soft = smoothstep(0.25, 0.0, d);
  vec3 col = mix(uDark, uLight, vShade);
  gl_FragColor = vec4(col, soft * 0.55 * vAlpha);
}
`;

export const SandHead: React.FC<{t: number; pixelScale: number; count?: number}> = ({t, pixelScale, count = 20000}) => {
  const {geometry, material} = useMemo(() => {
    let s = 12345;
    const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    const pos = new Float32Array(count * 3);
    const size = new Float32Array(count);
    const phase = new Float32Array(count);
    const radius = new Float32Array(count);
    const shade = new Float32Array(count);
    // ~160 puff centres inside an ellipsoid the size of a head (0.13 x 0.17 x 0.14 m), then grains around each
    const puffs = Array.from({length: 160}, () => {
      const u = rnd() * Math.PI * 2;
      const v = Math.acos(2 * rnd() - 1);
      const r = Math.cbrt(rnd());
      return [Math.sin(v) * Math.cos(u) * 0.13 * r, Math.cos(v) * 0.17 * r, Math.sin(v) * Math.sin(u) * 0.14 * r, r];
    });
    for (let i = 0; i < count; i++) {
      const p = puffs[Math.floor(rnd() * puffs.length)];
      const spread = 0.018 + rnd() * 0.025;
      pos[i * 3] = p[0] + (rnd() - 0.5) * spread * 2;
      pos[i * 3 + 1] = p[1] + (rnd() - 0.5) * spread * 1.4;
      pos[i * 3 + 2] = p[2] + (rnd() - 0.5) * spread * 2;
      size[i] = 0.006 + rnd() * 0.012;
      phase[i] = rnd() * 6.283;
      radius[i] = p[3];
      // top of each puff catches the overhead light
      shade[i] = Math.min(1, Math.max(0, 0.35 + (pos[i * 3 + 1] - p[1]) * 18 + (rnd() - 0.5) * 0.3));
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
    g.setAttribute('aPhase', new THREE.BufferAttribute(phase, 1));
    g.setAttribute('aRadius', new THREE.BufferAttribute(radius, 1));
    g.setAttribute('aShade', new THREE.BufferAttribute(shade, 1));
    const m = new THREE.ShaderMaterial({
      vertexShader: VERT,
      fragmentShader: FRAG,
      transparent: true,
      depthWrite: false,
      uniforms: {
        uTime: {value: 0},
        uSpin: {value: 0.55},
        uPixelScale: {value: 1},
        uLight: {value: new THREE.Color('#d9a35f')},
        uDark: {value: new THREE.Color('#5a3a1c')},
      },
    });
    return {geometry: g, material: m};
  }, [count]);

  material.uniforms.uTime.value = t;
  material.uniforms.uPixelScale.value = pixelScale;
  return <points geometry={geometry} material={material} />;
};
