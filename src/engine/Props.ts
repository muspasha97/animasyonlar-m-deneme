import * as THREE from 'three';
import {V3} from './space';

// Hanging chain between two world points. Links alternate 90° so they read as interlocked.
export function makeChain(links = 26, linkLen = 0.05, color = '#4a3a2e') {
  const geo = new THREE.TorusGeometry(linkLen * 0.42, linkLen * 0.11, 6, 12);
  geo.scale(1.35, 1, 1);
  const mat = new THREE.MeshStandardMaterial({color, roughness: 0.45, metalness: 0.85});
  const mesh = new THREE.InstancedMesh(geo, mat, links);
  mesh.castShadow = true;
  mesh.frustumCulled = false;
  const o = new THREE.Object3D();
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const tan = new THREE.Vector3();
  const xAxis = new THREE.Vector3(1, 0, 0);
  const length = links * linkLen * 0.78;
  return {
    mesh,
    length,
    // from: hand, to: far end. Sag follows the slack (catenary-like parabola), clamped above the floor.
    update(from: V3, to: V3, floorY = 0, sway = 0) {
      a.set(...from);
      b.set(...to);
      const dist = a.distanceTo(b);
      const slack = Math.max(0, length - dist);
      const sag = Math.sqrt(slack * length) * 0.55;
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i <= links; i++) {
        const u = i / links;
        const p = a.clone().lerp(b, u);
        p.y -= sag * 4 * u * (1 - u);
        p.x += sway * Math.sin(u * Math.PI) * 0.05;
        p.y = Math.max(floorY + linkLen * 0.12, p.y);
        pts.push(p);
      }
      for (let i = 0; i < links; i++) {
        const p0 = pts[i];
        const p1 = pts[i + 1];
        tan.subVectors(p1, p0).normalize();
        o.position.copy(p0).lerp(p1, 0.5);
        o.quaternion.setFromUnitVectors(xAxis, tan);
        if (i % 2) o.rotateX(Math.PI / 2);
        o.updateMatrix();
        mesh.setMatrixAt(i, o.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
    },
  };
}

// Curved crescent blade with a short grip. Built along +Y from the grip (origin) to the tip.
export function makeCurvedBlade(length = 0.72) {
  const grp = new THREE.Group();
  const shape = new THREE.Shape();
  const N = 24;
  const outer: [number, number][] = [];
  const inner: [number, number][] = [];
  for (let i = 0; i <= N; i++) {
    const u = i / N;
    const y = 0.12 + u * (length - 0.12);
    const bend = Math.sin(u * Math.PI * 0.85) * 0.16 * u;
    const w = 0.045 * (1 - u) + 0.004;
    outer.push([bend + w, y]);
    inner.push([bend - w * 0.35, y]);
  }
  shape.moveTo(inner[0][0], inner[0][1]);
  outer.forEach(([x, y]) => shape.lineTo(x, y));
  for (let i = inner.length - 1; i >= 0; i--) shape.lineTo(inner[i][0], inner[i][1]);
  const bladeGeo = new THREE.ExtrudeGeometry(shape, {depth: 0.005, bevelEnabled: true, bevelThickness: 0.002, bevelSize: 0.002, bevelSegments: 1});
  bladeGeo.translate(0, 0, -0.0025);
  const steel = new THREE.MeshStandardMaterial({color: '#a39d93', roughness: 0.32, metalness: 0.9});
  const blade = new THREE.Mesh(bladeGeo, steel);
  blade.castShadow = true;
  grp.add(blade);
  const wood = new THREE.MeshStandardMaterial({color: '#3a2618', roughness: 0.8});
  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.018, 0.13, 10), wood);
  grip.position.y = 0.04;
  grp.add(grip);
  const guard = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.012, 0.022), new THREE.MeshStandardMaterial({color: '#5a4a3a', roughness: 0.4, metalness: 0.8}));
  guard.position.y = 0.11;
  grp.add(guard);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.02, 0.005, 6, 12), guard.material);
  ring.position.y = -0.03;
  grp.add(ring);
  return {object: grp, tipLocal: [0.16 * 0.85, length, 0] as V3};
}

// Orient an object whose long axis is +Y so that it points from `from` toward `to`.
export function pointAlong(obj: THREE.Object3D, from: V3, to: V3, roll = 0) {
  const dir = new THREE.Vector3(to[0] - from[0], to[1] - from[1], to[2] - from[2]).normalize();
  obj.position.set(...from);
  obj.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
  if (roll) obj.rotateY(roll);
}

// Spark burst cloud (emissive points). update() gets the live spark positions each frame.
export function makeSparks(max = 120) {
  const pos = new Float32Array(max * 3);
  const heat = new Float32Array(max);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('aHeat', new THREE.BufferAttribute(heat, 1));
  const m = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {uPx: {value: 1080}},
    vertexShader: `uniform float uPx; attribute float aHeat; varying float vH;
      void main(){ vec4 mv = modelViewMatrix*vec4(position,1.0); gl_Position = projectionMatrix*mv;
      gl_PointSize = (0.006 + 0.01*aHeat) * uPx / -mv.z; vH = aHeat; }`,
    fragmentShader: `varying float vH; void main(){ vec2 c = gl_PointCoord-0.5; float d = dot(c,c); if(d>0.25) discard;
      gl_FragColor = vec4(mix(vec3(1.0,0.35,0.05), vec3(1.0,0.85,0.5), vH), smoothstep(0.25,0.0,d)*vH); }`,
  });
  const points = new THREE.Points(g, m);
  points.frustumCulled = false;
  return {
    object: points,
    update(list: {p: V3; heat: number}[], px: number) {
      m.uniforms.uPx.value = px;
      for (let i = 0; i < max; i++) {
        const s = list[i];
        pos[i * 3] = s ? s.p[0] : 0;
        pos[i * 3 + 1] = s ? s.p[1] : -100;
        pos[i * 3 + 2] = s ? s.p[2] : 0;
        heat[i] = s ? s.heat : 0;
      }
      g.attributes.position.needsUpdate = true;
      g.attributes.aHeat.needsUpdate = true;
    },
  };
}
