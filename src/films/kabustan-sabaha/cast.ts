import * as THREE from 'three';
import {Rig} from '../../engine/Rig';
import {makeCloak, makeHood} from '../../engine/Cloak';
import {makeSandHead} from '../../engine/SandHead';
import {makeChain, makeCurvedBlade, makeSparks} from '../../engine/Props';
import {V3} from '../../engine/space';

const mat = (color: string, roughness = 0.9, extra: Partial<THREE.MeshStandardMaterialParameters> = {}) =>
  new THREE.MeshStandardMaterial({color, roughness, ...extra});

// ---------- hooded wraith (left): hidden face, bony hands, long torn robe, floats ----------
export function makeWraith() {
  const cloth = mat('#1a1e25', 0.97);
  const bone = mat('#b9b4a6', 0.55);
  const rig = new Rig({scale: 1.06, build: 0.9, skin: cloth, top: cloth, bottom: cloth, shoes: cloth, hands: 'bony', handMat: bone, head: false});
  rig.j.head.add(makeHood('#1d222a', rig.d.headR, true));
  const cloak = makeCloak({color: '#20262e', seed: 5, length: 1.35, radius: 0.2, strips: 38, width: 0.16});
  rig.j.chest.add(cloak.mesh);
  const skirt = makeCloak({color: '#181c22', seed: 6, length: 0.95, radius: 0.17, strips: 26, width: 0.15, top: 0.0});
  rig.j.pelvis.add(skirt.mesh);
  const group = new THREE.Group();
  group.add(rig.root);
  return {rig, group, cloak, skirt};
}

// ---------- sand-faced (right): volumetric sand inside the hood, wrapped hands ----------
export function makeSandFigure() {
  const cloth = mat('#2e2118', 0.97);
  const wrap = mat('#6e4d30', 0.85);
  const rig = new Rig({scale: 1.04, build: 1.0, skin: wrap, top: cloth, bottom: cloth, shoes: mat('#231811'), hands: 'mitt', handMat: wrap, head: false});
  rig.j.head.add(makeHood('#35261b', rig.d.headR, false));
  const sand = makeSandHead(20000);
  sand.object.position.set(0, rig.d.headR * 1.0, 0.02);
  rig.j.head.add(sand.object);
  const cloak = makeCloak({color: '#3a2a1e', seed: 9, length: 1.2, radius: 0.21, strips: 36, width: 0.16});
  rig.j.chest.add(cloak.mesh);
  const skirt = makeCloak({color: '#2c1f16', seed: 10, length: 0.85, radius: 0.18, strips: 24, width: 0.15, top: 0.0});
  rig.j.pelvis.add(skirt.mesh);
  const group = new THREE.Group();
  group.add(rig.root);
  return {rig, group, cloak, skirt, sand};
}

// ---------- blade bearer (far end): human, visible eyes and smile, two chained crescent blades ----------
export function makeBladeFigure() {
  const cloth = mat('#221b15', 0.97);
  const skin = mat('#8a6a55', 0.7);
  const boots = mat('#2a2018', 0.75);
  const rig = new Rig({scale: 1.07, build: 1.1, skin, top: cloth, bottom: mat('#1c1611', 0.95), shoes: boots, hands: 'mitt', handMat: skin});
  const R = rig.d.headR;
  rig.j.head.add(makeHood('#261e17', R, false));

  // face: eyes, angry brows, a thin controlled smile that widens over time
  const face = new THREE.Group();
  face.position.set(0, R * 0.95, 0);
  rig.j.head.add(face);
  const eyeWhite = mat('#d8d2c4', 0.4);
  const iris = new THREE.MeshStandardMaterial({color: '#2a1a0e', roughness: 0.2, emissive: new THREE.Color('#3a2a10'), emissiveIntensity: 0.4});
  for (const sx of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(R * 0.13, 12, 10), eyeWhite);
    eye.position.set(sx * R * 0.34, R * 0.12, R * 0.86);
    eye.scale.set(1.25, 0.7, 0.6);
    face.add(eye);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(R * 0.07, 10, 8), iris);
    pupil.position.set(sx * R * 0.33, R * 0.11, R * 0.93);
    face.add(pupil);
    const brow = new THREE.Mesh(new THREE.BoxGeometry(R * 0.38, R * 0.06, R * 0.06), mat('#24170f', 0.9));
    brow.position.set(sx * R * 0.33, R * 0.3, R * 0.88);
    brow.rotation.z = sx * 0.35; // inner ends down: anger
    face.add(brow);
  }
  const nose = new THREE.Mesh(new THREE.ConeGeometry(R * 0.11, R * 0.3, 8), skin);
  nose.position.set(0, -R * 0.08, R * 1.0);
  nose.rotation.x = Math.PI / 2.4;
  face.add(nose);
  const smileCurve = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(-R * 0.36, 0, 0),
    new THREE.Vector3(0, -R * 0.12, R * 0.04),
    new THREE.Vector3(R * 0.36, 0, 0),
  );
  const smile = new THREE.Mesh(new THREE.TubeGeometry(smileCurve, 16, R * 0.025, 6), mat('#2a0f0c', 0.6));
  smile.position.set(0, -R * 0.4, R * 0.86);
  face.add(smile);
  const teeth = new THREE.Mesh(new THREE.BoxGeometry(R * 0.4, R * 0.05, R * 0.02), mat('#cfc6b0', 0.4));
  teeth.position.set(0, -R * 0.44, R * 0.87);
  face.add(teeth);

  const cloak = makeCloak({color: '#2a2119', seed: 13, length: 1.15, radius: 0.24, strips: 40, width: 0.17});
  rig.j.chest.add(cloak.mesh);
  const skirt = makeCloak({color: '#211a13', seed: 14, length: 0.7, radius: 0.2, strips: 28, width: 0.16, top: 0.0});
  rig.j.pelvis.add(skirt.mesh);

  const handBlade = makeCurvedBlade(0.74);
  const floorBlade = makeCurvedBlade(0.7);
  const chain = makeChain(30, 0.05);
  const wristChain = makeChain(10, 0.045);
  const sparks = makeSparks(140);
  const faceLight = new THREE.PointLight('#ffcf9a', 0, 1.2, 2);
  faceLight.position.set(0, R * 0.6, R * 4.5);
  rig.j.head.add(faceLight);

  const group = new THREE.Group();
  group.add(rig.root, handBlade.object, floorBlade.object, chain.mesh, wristChain.mesh, sparks.object);
  return {
    rig, group, cloak, skirt, handBlade, floorBlade, chain, wristChain, sparks, faceLight,
    setSmile(k: number) {
      smile.scale.set(1 + 0.25 * k, 1 + 2.2 * k, 1);
      smile.position.y = -R * (0.4 - 0.05 * k);
      teeth.scale.set(0.6 + 0.6 * k, 1, 1);
      teeth.visible = k > 0.35;
    },
  };
}

// ---------- the woman: young adult, chestnut hair ending just above the waist, plain pyjamas ----------
export function makeWoman() {
  const skin = mat('#e0b49a', 0.62);
  const pj = mat('#b8aa9b', 0.93);
  const pjB = mat('#a99b8c', 0.93);
  const rig = new Rig({scale: 0.95, build: 0.86, skin, top: pj, bottom: pjB, shoes: skin, hands: 'mitt'});
  const R = rig.d.headR;
  const face = new THREE.Group();
  face.position.set(0, R * 0.95, 0);
  rig.j.head.add(face);

  const white = mat('#efe9e2', 0.35);
  const irisM = mat('#4a3424', 0.25);
  const lids: THREE.Mesh[] = [];
  for (const sx of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(R * 0.12, 14, 12), white);
    eye.position.set(sx * R * 0.33, R * 0.08, R * 0.8);
    face.add(eye);
    const ir = new THREE.Mesh(new THREE.SphereGeometry(R * 0.065, 12, 10), irisM);
    ir.position.set(sx * R * 0.33, R * 0.08, R * 0.9);
    face.add(ir);
    const lid = new THREE.Mesh(new THREE.SphereGeometry(R * 0.135, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), skin);
    lid.position.copy(eye.position);
    face.add(lid);
    lids.push(lid);
    const brow = new THREE.Mesh(new THREE.CapsuleGeometry(R * 0.025, R * 0.25, 3, 6), mat('#5a3d28', 0.9));
    brow.position.set(sx * R * 0.33, R * 0.3, R * 0.85);
    brow.rotation.z = Math.PI / 2 - sx * 0.12;
    face.add(brow);
  }
  const nose = new THREE.Mesh(new THREE.ConeGeometry(R * 0.09, R * 0.26, 10), skin);
  nose.position.set(0, -R * 0.1, R * 0.98);
  nose.rotation.x = Math.PI / 2.3;
  face.add(nose);
  const lips = new THREE.Mesh(new THREE.CapsuleGeometry(R * 0.045, R * 0.22, 3, 8), mat('#b9766a', 0.55));
  lips.position.set(0, -R * 0.42, R * 0.86);
  lips.rotation.z = Math.PI / 2;
  face.add(lips);

  // hair: cap on the skull + strands that hang in world space (the hair group is re-oriented every frame)
  const hairMat = new THREE.MeshStandardMaterial({color: '#6a4830', roughness: 0.7, side: THREE.DoubleSide});
  const cap = new THREE.Mesh(new THREE.SphereGeometry(R * 1.08, 24, 16, Math.PI * 0.62, Math.PI * 1.76, 0, Math.PI * 0.62), hairMat);
  cap.position.set(0, R * 1.0, -R * 0.04);
  cap.rotation.x = -0.15;
  cap.castShadow = true;
  rig.j.head.add(cap);
  const hair = new THREE.Group();
  rig.j.head.add(hair);
  const strandsN = 70;
  const len = 0.6;
  const sg = new THREE.PlaneGeometry(0.05, len, 1, 8);
  sg.translate(0, -len / 2, 0);
  const strands = new THREE.InstancedMesh(sg, hairMat, strandsN);
  strands.castShadow = true;
  strands.frustumCulled = false;
  const ob = new THREE.Object3D();
  let s = 77;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const strandBase: {a: number; r: number; y: number; k: number}[] = [];
  for (let i = 0; i < strandsN; i++) strandBase.push({a: -2.0 + (4.0 * i) / strandsN + (rnd() - 0.5) * 0.1, r: R * (0.95 + rnd() * 0.15), y: R * (0.2 + rnd() * 0.5), k: 0.8 + rnd() * 0.25});
  hair.add(strands);

  // props
  const glass = new THREE.Group();
  const glassMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.034, 0.03, 0.11, 18, 1, true),
    new THREE.MeshStandardMaterial({color: '#dfe8ea', roughness: 0.08, metalness: 0, transparent: true, opacity: 0.28, side: THREE.DoubleSide}),
  );
  glassMesh.position.y = 0.055;
  const water = new THREE.Mesh(new THREE.CylinderGeometry(0.031, 0.028, 0.075, 18), new THREE.MeshStandardMaterial({color: '#b9d0d4', roughness: 0.05, transparent: true, opacity: 0.35}));
  water.position.y = 0.04;
  glass.add(glassMesh, water);

  const mug = new THREE.Group();
  const mugMat = mat('#e9e1d2', 0.45);
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.038, 0.095, 20), mugMat);
  body.position.y = 0.0475;
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.025, 0.007, 6, 12, Math.PI * 1.2), mugMat);
  handle.position.set(0.045, 0.05, 0);
  handle.rotation.z = -Math.PI * 0.6;
  const coffee = new THREE.Mesh(new THREE.CircleGeometry(0.038, 20), mat('#3b2416', 0.2));
  coffee.rotation.x = -Math.PI / 2;
  coffee.position.y = 0.088;
  mug.add(body, handle, coffee);

  const group = new THREE.Group();
  group.add(rig.root, glass, mug);

  const qInv = new THREE.Quaternion();
  const qYaw = new THREE.Quaternion();
  const fwd = new THREE.Vector3();
  const up = new THREE.Vector3();
  return {
    rig, group, glass, mug, water,
    // eyeOpen 0..1; hair hangs with gravity, follows head heading; sway from time
    update(t: number, eyeOpen: number, hairSway = 0) {
      for (const lid of lids) lid.rotation.x = 1.57 - 1.3 * eyeOpen;
      const qh = rig.worldQuat('head');
      fwd.set(0, 0, 1).applyQuaternion(qh);
      up.set(0, 1, 0).applyQuaternion(qh);
      const useUp = Math.hypot(fwd.x, fwd.z) < 0.4;
      const yawW = useUp ? Math.atan2(up.x, up.z) : Math.atan2(fwd.x, fwd.z);
      qYaw.setFromAxisAngle(new THREE.Vector3(0, 1, 0), yawW);
      qInv.copy(qh).invert().multiply(qYaw);
      hair.quaternion.copy(qInv);
      hair.position.set(0, R * 1.0, 0);
      for (let i = 0; i < strandsN; i++) {
        const b = strandBase[i];
        ob.position.set(Math.sin(b.a) * b.r, b.y, -Math.cos(b.a) * b.r * 0.9);
        ob.rotation.set(-0.08 + 0.04 * Math.sin(t * 1.3 + i) * (1 + hairSway), b.a, 0.06 * Math.sin(b.a) + 0.03 * Math.sin(t * 0.9 + i * 0.7) * hairSway);
        ob.scale.set(1, b.k, 1);
        ob.updateMatrix();
        strands.setMatrixAt(i, ob.matrix);
      }
      strands.instanceMatrix.needsUpdate = true;
    },
  };
}

export type Wraith = ReturnType<typeof makeWraith>;
export type SandFigure = ReturnType<typeof makeSandFigure>;
export type BladeFigure = ReturnType<typeof makeBladeFigure>;
export type Woman = ReturnType<typeof makeWoman>;
export type {V3};
