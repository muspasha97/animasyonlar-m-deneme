import * as THREE from 'three';
import {V3} from './space';
import {lerp} from './anim';

// Articulated humanoid built from three.js objects so joint world positions can be read every frame
// (to attach props, chains, hair). The figure faces local +Z; its LEFT is +X.
//
// Angle conventions (radians, all default 0 = standing straight, arms hanging):
//   spine  > 0 leans forward          neck/head > 0 looks down       headYaw > 0 looks to its left
//   sh[0]  > 0 swings arm forward     sh[1] > 0 lifts arm out sideways
//   el     > 0 bends elbow            wr > 0 bends wrist forward
//   hip[0] > 0 swings thigh forward   hip[1] > 0 spreads leg out      kn > 0 bends knee   an > 0 toes up
//   yaw: heading around world Y; tilt: extra rotation around world Z (used for lying down).

export type Pose = {
  pos: V3;
  yaw: number;
  tilt?: number;
  spine?: number;
  spineSide?: number;
  spineTwist?: number;
  neck?: number;
  head?: number;
  headYaw?: number;
  headRoll?: number;
  shL?: [number, number];
  shR?: [number, number];
  elL?: number;
  elR?: number;
  wrL?: number;
  wrR?: number;
  hipL?: [number, number];
  hipR?: [number, number];
  knL?: number;
  knR?: number;
  anL?: number;
  anR?: number;
  breath?: number;
};

export type JointName =
  | 'pelvis' | 'spine' | 'chest' | 'neck' | 'head'
  | 'shL' | 'elL' | 'handL' | 'shR' | 'elR' | 'handR'
  | 'hipL' | 'knL' | 'anL' | 'hipR' | 'knR' | 'anR';

export type RigSpec = {
  scale?: number; // 1 = 1.76 m tall
  build?: number; // girth multiplier
  skin: THREE.Material;
  top: THREE.Material;
  bottom: THREE.Material;
  shoes: THREE.Material;
  hands?: 'mitt' | 'bony' | 'none';
  handMat?: THREE.Material;
  head?: boolean; // default true
};

export class Rig {
  root = new THREE.Group();
  j = {} as Record<JointName, THREE.Group>;
  d: {
    hipW: number; thigh: number; shin: number; foot: number; spine: number; shW: number;
    neck: number; headR: number; upper: number; fore: number; hand: number; standHip: number;
  };
  private torsoMesh: THREE.Mesh;
  private qYaw = new THREE.Quaternion();
  private qTilt = new THREE.Quaternion();
  private static Y = new THREE.Vector3(0, 1, 0);
  private static Z = new THREE.Vector3(0, 0, 1);

  constructor(spec: RigSpec) {
    const s = spec.scale ?? 1;
    const b = spec.build ?? 1;
    this.d = {
      hipW: 0.09 * s, thigh: 0.44 * s, shin: 0.43 * s, foot: 0.07 * s, spine: 0.5 * s, shW: 0.18 * s * b,
      neck: 0.09 * s, headR: 0.105 * s, upper: 0.29 * s, fore: 0.25 * s, hand: 0.085 * s, standHip: 0.94 * s,
    };
    const d = this.d;
    const g = (name: JointName, parent: THREE.Object3D, pos: V3 = [0, 0, 0]) => {
      const o = new THREE.Group();
      o.position.set(...pos);
      o.name = name;
      parent.add(o);
      this.j[name] = o;
      return o;
    };
    const capsule = (r: number, len: number, mat: THREE.Material, parent: THREE.Object3D, y: number) => {
      const m = new THREE.Mesh(new THREE.CapsuleGeometry(r, Math.max(0.001, len - 2 * r), 4, 10), mat);
      m.position.y = y;
      m.castShadow = true;
      m.receiveShadow = true;
      parent.add(m);
      return m;
    };

    this.j.pelvis = this.root;
    this.root.name = 'pelvis';
    const pelvisMesh = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), spec.bottom);
    pelvisMesh.scale.set(0.17 * s * b, 0.11 * s, 0.12 * s * b);
    pelvisMesh.castShadow = true;
    this.root.add(pelvisMesh);

    // legs
    for (const side of ['L', 'R'] as const) {
      const sx = side === 'L' ? 1 : -1;
      const hip = g(`hip${side}` as JointName, this.root, [sx * d.hipW, -0.02 * s, 0]);
      capsule(0.075 * s * b, d.thigh, spec.bottom, hip, -d.thigh / 2);
      const kn = g(`kn${side}` as JointName, hip, [0, -d.thigh, 0]);
      capsule(0.056 * s * b, d.shin, spec.bottom, kn, -d.shin / 2);
      const an = g(`an${side}` as JointName, kn, [0, -d.shin, 0]);
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.095 * s, d.foot, 0.25 * s), spec.shoes);
      foot.position.set(0, -d.foot / 2, 0.06 * s);
      foot.castShadow = true;
      an.add(foot);
    }

    // torso
    const spine = g('spine', this.root, [0, 0.03 * s, 0]);
    this.torsoMesh = capsule(0.125 * s * b, d.spine * 0.92, spec.top, spine, d.spine * 0.5);
    this.torsoMesh.scale.set(1.3, 1, 0.78);
    const chest = g('chest', spine, [0, d.spine, 0]);
    const neck = g('neck', chest, [0, 0, 0]);
    capsule(0.045 * s, d.neck + 0.04 * s, spec.skin, neck, d.neck / 2);
    const head = g('head', neck, [0, d.neck, 0]);
    head.rotation.order = 'YXZ';
    if (spec.head !== false) {
      const skull = new THREE.Mesh(new THREE.SphereGeometry(d.headR, 24, 18), spec.skin);
      skull.scale.set(0.88, 1.08, 1.0);
      skull.position.y = d.headR * 0.95;
      skull.castShadow = true;
      head.add(skull);
    }

    // arms
    for (const side of ['L', 'R'] as const) {
      const sx = side === 'L' ? 1 : -1;
      const sh = g(`sh${side}` as JointName, chest, [sx * d.shW, -0.035 * s, 0]);
      capsule(0.05 * s * b, d.upper, spec.top, sh, -d.upper / 2);
      const el = g(`el${side}` as JointName, sh, [0, -d.upper, 0]);
      capsule(0.042 * s * b, d.fore, spec.top, el, -d.fore / 2);
      const hand = g(`hand${side}` as JointName, el, [0, -d.fore, 0]);
      const hm = spec.handMat ?? spec.skin;
      if (spec.hands === 'bony') {
        const palm = new THREE.Mesh(new THREE.BoxGeometry(0.05 * s, 0.06 * s, 0.018 * s), hm);
        palm.position.y = -0.03 * s;
        hand.add(palm);
        for (let f = 0; f < 4; f++) {
          const fx = (f - 1.5) * 0.013 * s;
          const finger = new THREE.Group();
          finger.position.set(fx, -0.06 * s, 0);
          finger.rotation.x = -0.35 - f * 0.05;
          const seg1 = new THREE.Mesh(new THREE.CapsuleGeometry(0.0042 * s, 0.045 * s, 3, 6), hm);
          seg1.position.y = -0.03 * s;
          finger.add(seg1);
          const tip = new THREE.Group();
          tip.position.y = -0.055 * s;
          tip.rotation.x = -0.6;
          const seg2 = new THREE.Mesh(new THREE.CapsuleGeometry(0.0036 * s, 0.035 * s, 3, 6), hm);
          seg2.position.y = -0.022 * s;
          tip.add(seg2);
          finger.add(tip);
          hand.add(finger);
        }
      } else if (spec.hands !== 'none') {
        const mitt = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 10), hm);
        mitt.scale.set(0.035 * s, d.hand / 2, 0.022 * s);
        mitt.position.y = -d.hand / 2;
        mitt.castShadow = true;
        hand.add(mitt);
      }
    }
  }

  apply(p: Pose) {
    const j = this.j;
    this.root.position.set(...p.pos);
    this.qYaw.setFromAxisAngle(Rig.Y, p.yaw);
    this.qTilt.setFromAxisAngle(Rig.Z, p.tilt ?? 0);
    this.root.quaternion.copy(this.qTilt).multiply(this.qYaw);

    j.spine.rotation.set(p.spine ?? 0, p.spineTwist ?? 0, -(p.spineSide ?? 0));
    const br = p.breath ?? 0;
    this.torsoMesh.scale.set(1.3 + 0.03 * br, 1, 0.78 + 0.06 * br);
    j.neck.rotation.set(p.neck ?? 0, 0, 0);
    j.head.rotation.set(p.head ?? 0, p.headYaw ?? 0, p.headRoll ?? 0);

    const shL = p.shL ?? [0, 0.08];
    const shR = p.shR ?? [0, 0.08];
    j.shL.rotation.set(-shL[0], 0, shL[1]);
    j.shR.rotation.set(-shR[0], 0, -shR[1]);
    j.elL.rotation.set(-(p.elL ?? 0.12), 0, 0);
    j.elR.rotation.set(-(p.elR ?? 0.12), 0, 0);
    j.handL.rotation.set(-(p.wrL ?? 0), 0, 0);
    j.handR.rotation.set(-(p.wrR ?? 0), 0, 0);

    const hipL = p.hipL ?? [0, 0];
    const hipR = p.hipR ?? [0, 0];
    j.hipL.rotation.set(-hipL[0], 0, hipL[1]);
    j.hipR.rotation.set(-hipR[0], 0, -hipR[1]);
    j.knL.rotation.set(p.knL ?? 0, 0, 0);
    j.knR.rotation.set(p.knR ?? 0, 0, 0);
    j.anL.rotation.set(-(p.anL ?? 0), 0, 0);
    j.anR.rotation.set(-(p.anR ?? 0), 0, 0);

    this.root.updateMatrixWorld(true);
  }

  world(name: JointName, local: V3 = [0, 0, 0]): V3 {
    const v = new THREE.Vector3(...local).applyMatrix4(this.j[name].matrixWorld);
    return [v.x, v.y, v.z];
  }

  worldQuat(name: JointName) {
    return new THREE.Quaternion().setFromRotationMatrix(this.j[name].matrixWorld);
  }

  // Point at the end of the hand (where a held prop's grip sits).
  grip(side: 'L' | 'R'): V3 {
    return this.world(side === 'L' ? 'handL' : 'handR', [0, -this.d.hand * 0.55, 0]);
  }
}

// ---- reusable poses ----

export const standPose = (pos: V3, yaw: number): Pose => ({pos, yaw});

// Walk cycle driven by distance walked (no foot sliding). stride ≈ 4·L·sin(amp) per cycle.
export function walkPose(pos: V3, yaw: number, dist: number, rig: Rig, amp = 0.36, standHip?: number): Pose {
  const L = rig.d.thigh + rig.d.shin;
  const cycle = 4 * L * Math.sin(amp);
  const ph = (dist / cycle) * Math.PI * 2;
  const s = Math.sin(ph);
  const c = Math.cos(ph);
  const hip = amp * s;
  const bob = (1 - Math.cos(amp * Math.abs(s))) * L;
  const h = (standHip ?? rig.d.standHip) - bob + 0.01;
  return {
    pos: [pos[0], h, pos[2]],
    yaw,
    spine: 0.05,
    hipL: [hip, 0],
    hipR: [-hip, 0],
    knL: 0.12 + 0.75 * Math.max(0, c) * Math.max(0, -s + 0.4),
    knR: 0.12 + 0.75 * Math.max(0, -c) * Math.max(0, s + 0.4),
    anL: 0.1 * c,
    anR: -0.1 * c,
    shL: [-hip * 0.65, 0.1],
    shR: [hip * 0.65, 0.1],
    elL: 0.2 + 0.15 * Math.max(0, -s),
    elR: 0.2 + 0.15 * Math.max(0, s),
    spineTwist: 0.05 * s,
  };
}

// Seated on a chair whose seat top is at seatH.
export const sitPose = (pos: V3, yaw: number, seatH: number, rig: Rig): Pose => ({
  pos: [pos[0], seatH + 0.075 * (rig.d.thigh / 0.44), pos[2]],
  yaw,
  spine: -0.05,
  hipL: [Math.PI / 2, 0.06],
  hipR: [Math.PI / 2, 0.06],
  knL: Math.PI / 2,
  knR: Math.PI / 2,
  shL: [0.55, 0.1],
  shR: [0.55, 0.1],
  elL: 0.9,
  elR: 0.9,
});

// Blend two poses (angles linearly, position linearly, yaw by shortest angle).
export function blendPose(a: Pose, b: Pose, t: number): Pose {
  const n = (x?: number) => x ?? 0;
  const pair = (x: [number, number] | undefined, y: [number, number] | undefined, dx: [number, number]): [number, number] => {
    const xa = x ?? dx;
    const ya = y ?? dx;
    return [lerp(xa[0], ya[0], t), lerp(xa[1], ya[1], t)];
  };
  const dy = Math.atan2(Math.sin(b.yaw - a.yaw), Math.cos(b.yaw - a.yaw));
  return {
    pos: [lerp(a.pos[0], b.pos[0], t), lerp(a.pos[1], b.pos[1], t), lerp(a.pos[2], b.pos[2], t)],
    yaw: a.yaw + dy * t,
    tilt: lerp(n(a.tilt), n(b.tilt), t),
    spine: lerp(n(a.spine), n(b.spine), t),
    spineSide: lerp(n(a.spineSide), n(b.spineSide), t),
    spineTwist: lerp(n(a.spineTwist), n(b.spineTwist), t),
    neck: lerp(n(a.neck), n(b.neck), t),
    head: lerp(n(a.head), n(b.head), t),
    headYaw: lerp(n(a.headYaw), n(b.headYaw), t),
    headRoll: lerp(n(a.headRoll), n(b.headRoll), t),
    shL: pair(a.shL, b.shL, [0, 0.08]),
    shR: pair(a.shR, b.shR, [0, 0.08]),
    elL: lerp(a.elL ?? 0.12, b.elL ?? 0.12, t),
    elR: lerp(a.elR ?? 0.12, b.elR ?? 0.12, t),
    wrL: lerp(n(a.wrL), n(b.wrL), t),
    wrR: lerp(n(a.wrR), n(b.wrR), t),
    hipL: pair(a.hipL, b.hipL, [0, 0]),
    hipR: pair(a.hipR, b.hipR, [0, 0]),
    knL: lerp(n(a.knL), n(b.knL), t),
    knR: lerp(n(a.knR), n(b.knR), t),
    anL: lerp(n(a.anL), n(b.anL), t),
    anR: lerp(n(a.anR), n(b.anR), t),
    breath: lerp(n(a.breath), n(b.breath), t),
  };
}

// Override some fields of a pose.
export const withPose = (p: Pose, o: Partial<Pose>): Pose => ({...p, ...o});
