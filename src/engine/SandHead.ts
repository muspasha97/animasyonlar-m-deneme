import * as THREE from 'three';

// Volumetric sand "face": layered billowing puffs drifting HORIZONTALLY around the head's vertical axis.
// No spiral, no hole, no eyes: puffs pass in front, wrap round the side and fall away behind.
// update(t) must be called with time from useCurrentFrame.

const VERT = /* glsl */ `
uniform float uTime;
uniform float uSpin;
uniform float uPixelScale;
uniform float uAmount;
attribute float aSize;
attribute float aPhase;
attribute float aRadius;
attribute float aShade;
varying float vShade;
varying float vAlpha;
void main() {
  vec3 p = position;
  float ang = atan(p.z, p.x) + uTime * uSpin * (1.15 - 0.35 * aRadius);
  float r = length(p.xz) * (1.0 + 0.07 * sin(uTime * 1.3 + aPhase)) * mix(0.6, 1.0, uAmount);
  p.x = cos(ang) * r;
  p.z = sin(ang) * r;
  p.y += 0.014 * sin(uTime * 2.1 + aPhase * 3.0);
  // loose grains stream sideways out of the hood
  float stray = step(0.93, fract(aPhase * 7.31));
  p.x += stray * mod(uTime * 0.25 + aPhase, 0.5) * sign(sin(aPhase));
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = aSize * uPixelScale / -mv.z;
  vShade = aShade;
  vAlpha = smoothstep(-0.17, 0.04, p.z) * uAmount;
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
  float soft = smoothstep(0.25, 0.02, d);
  gl_FragColor = vec4(mix(uDark, uLight, vShade), soft * 0.6 * vAlpha);
}
`;

export function makeSandHead(count = 20000) {
  let s = 12345;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const pos = new Float32Array(count * 3);
  const size = new Float32Array(count);
  const phase = new Float32Array(count);
  const radius = new Float32Array(count);
  const shade = new Float32Array(count);
  const puffs = Array.from({length: 170}, () => {
    const u = rnd() * Math.PI * 2;
    const v = Math.acos(2 * rnd() - 1);
    const r = Math.cbrt(rnd());
    return [Math.sin(v) * Math.cos(u) * 0.13 * r, Math.cos(v) * 0.16 * r, Math.sin(v) * Math.sin(u) * 0.14 * r, r];
  });
  for (let i = 0; i < count; i++) {
    const p = puffs[Math.floor(rnd() * puffs.length)];
    const spread = 0.018 + rnd() * 0.026;
    pos[i * 3] = p[0] + (rnd() - 0.5) * spread * 2;
    pos[i * 3 + 1] = p[1] + (rnd() - 0.5) * spread * 1.3;
    pos[i * 3 + 2] = p[2] + (rnd() - 0.5) * spread * 2;
    size[i] = 0.007 + rnd() * 0.013;
    phase[i] = rnd() * 6.283;
    radius[i] = p[3];
    shade[i] = Math.min(1, Math.max(0, 0.4 + (pos[i * 3 + 1] - p[1]) * 18 + (rnd() - 0.5) * 0.3));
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
      uPixelScale: {value: 1080},
      uAmount: {value: 1},
      uLight: {value: new THREE.Color('#e0a862')},
      uDark: {value: new THREE.Color('#5c3b1d')},
    },
  });
  const points = new THREE.Points(g, m);
  points.frustumCulled = false;
  return {
    object: points,
    update(t: number, pixelScale: number, amount = 1) {
      m.uniforms.uTime.value = t;
      m.uniforms.uPixelScale.value = pixelScale;
      m.uniforms.uAmount.value = amount;
    },
  };
}
