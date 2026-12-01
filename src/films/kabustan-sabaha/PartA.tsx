import React, {useMemo} from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import * as THREE from 'three';
import {CameraRig, makePath} from '../../engine/CameraRig';
import {Pose, blendPose, sitPose, walkPose, withPose} from '../../engine/Rig';
import {pointAlong} from '../../engine/Props';
import {V3} from '../../engine/space';
import {clamp, easeInOut, lerp, lerp3, lerpAngle, noise1, rand, seg, smooth, track, yawTo} from '../../engine/anim';
import {Cage, Chair, StoneFloor, Table} from './Room';
import {
  ARC_POINTS, BLADE_WALK, CAGE_X, CHAIRS, CORRIDOR_LIGHT, KEY_LIGHT, LOW_CAM, RISE_FROM, RISE_TO, SEAT_H, TRIAD_CENTER, TUCK,
  WOMAN_EYE, chairToWorld, ChairKey,
} from './layout';
import {BladeFigure, SandFigure, Wraith, makeBladeFigure, makeSandFigure, makeWraith} from './cast';

type XZ = [number, number];
type Key = [number, XZ];

// position on the floor plane from timed keys (eased per segment)
const pathXZ = (t: number, keys: Key[]): XZ => {
  const x = track(t, keys.map(([k, p]) => [k, p[0]] as [number, number]));
  const z = track(t, keys.map(([k, p]) => [k, p[1]] as [number, number]));
  return [x, z];
};
// distance walked along timed keys up to t (for foot-locked walk cycles)
const walked = (t: number, keys: Key[]) => {
  let d = 0;
  let prev = pathXZ(keys[0][0], keys);
  for (let s = keys[0][0] + 1 / 48; s <= t; s += 1 / 48) {
    const p = pathXZ(s, keys);
    d += Math.hypot(p[0] - prev[0], p[1] - prev[1]);
    prev = p;
  }
  return d;
};
const cw = (k: ChairKey, lx: number, lz: number): XZ => {
  const w = chairToWorld(k, lx, 0, lz);
  return [w[0], w[2]];
};
const speedAt = (t: number, keys: Key[]) => {
  const a = pathXZ(t - 1 / 24, keys);
  const b = pathXZ(t, keys);
  return Math.hypot(b[0] - a[0], b[1] - a[1]) * 24;
};

// ---------------- wraith (left) 3–9 s ----------------
const W_KEYS: Key[] = [
  [3.0, [-5.4, -0.7]],
  [5.6, cw('wraith', 0, TUCK - 0.72)],
  [6.0, cw('wraith', 0, TUCK - 0.72)],
  [6.8, cw('wraith', 0, -0.72)],
  [7.3, cw('wraith', 0.55, -0.25)],
  [7.75, cw('wraith', 0.04, 0.36)],
];
function wraithPose(t: number, w: Wraith): {pose: Pose; slide: number; speed: number} {
  const Y0 = CHAIRS.wraith.yaw;
  const [x, z] = pathXZ(t, W_KEYS);
  const yawApproach = yawTo([-5.4, 0, -0.7], [W_KEYS[1][1][0], 0, W_KEYS[1][1][1]]);
  let yaw = Y0;
  if (t < 5.3) yaw = yawApproach;
  else if (t < 5.6) yaw = lerpAngle(yawApproach, Y0, smooth(seg(t, 5.3, 5.6)));
  else if (t > 6.8 && t < 7.75) yaw = Y0 + Math.sin(Math.PI * seg(t, 6.8, 7.75)) * 0.9 * (t < 7.3 ? 1 : 1);
  const hover = w.rig.d.standHip + 0.13 + 0.03 * Math.sin(t * 1.4);
  const glide: Pose = {
    pos: [x, hover, z], yaw, spine: 0.1, head: 0.12,
    hipL: [0.12, 0.04], hipR: [0.04, 0.04], knL: 0.35, knR: 0.45, anL: -0.5, anR: -0.5,
    shL: [0.25, 0.25], shR: [0.3, 0.22], elL: 0.55, elR: 0.45,
  };
  const reach = seg(t, 5.55, 5.95) * (1 - seg(t, 6.8, 7.1));
  let pose = blendPose(glide, withPose(glide, {shL: [1.2, 0.1], shR: [1.2, 0.1], elL: 0.25, elR: 0.25, spine: 0.22, head: 0.3}), smooth(reach));
  const sitW = easeInOut(seg(t, 7.75, 8.9));
  if (sitW > 0) {
    const seat = chairToWorld('wraith', 0, 0, 0.02);
    const sitP = withPose(sitPose(seat, Y0, SEAT_H, w.rig), {headYaw: -0.5, head: 0.08, shL: [0.6, 0.12], shR: [0.6, 0.12], elL: 1.0, elR: 1.0});
    pose = blendPose(pose, sitP, sitW);
    pose.spine = (pose.spine ?? 0) + 0.35 * Math.sin(Math.PI * sitW);
  }
  if (t > 8.9) {
    pose.breath = 0.5 + 0.5 * Math.sin(t * 1.1);
    pose.headYaw = -0.5 + 0.05 * noise1(t * 0.4, 3);
  }
  const slide = TUCK * (1 - easeInOut(seg(t, 6.0, 6.8)));
  return {pose, slide, speed: t > 3 && t < 7.8 ? speedAt(t, W_KEYS) : 0};
}

// ---------------- sand-faced (right) 9–15 s ----------------
const S_KEYS: Key[] = [
  [9.0, [5.4, -0.9]],
  [11.6, cw('sand', 0, TUCK - 0.72)],
  [12.0, cw('sand', 0, TUCK - 0.72)],
  [12.8, cw('sand', 0, -0.72)],
  [13.3, cw('sand', -0.55, -0.25)],
  [13.75, cw('sand', -0.04, 0.36)],
];
function sandPose(t: number, s: SandFigure): {pose: Pose; slide: number; speed: number} {
  const Y1 = CHAIRS.sand.yaw;
  const [x, z] = pathXZ(t, S_KEYS);
  const yawApproach = yawTo([5.4, 0, -0.9], [S_KEYS[1][1][0], 0, S_KEYS[1][1][1]]);
  let yaw = Y1;
  if (t < 11.3) yaw = yawApproach;
  else if (t < 11.6) yaw = lerpAngle(yawApproach, Y1, smooth(seg(t, 11.3, 11.6)));
  else if (t > 12.8 && t < 13.75) yaw = Y1 - Math.sin(Math.PI * seg(t, 12.8, 13.75)) * 0.9;
  const d = walked(Math.max(9, t), S_KEYS);
  const moving = speedAt(t, S_KEYS) > 0.05 ? 1 : 0;
  let pose = walkPose([x, 0, z], yaw, d, s.rig, 0.34 * (0.4 + 0.6 * moving));
  pose.head = 0.1;
  const reach = seg(t, 11.55, 11.95) * (1 - seg(t, 12.8, 13.1));
  pose = blendPose(pose, withPose(pose, {shL: [1.15, 0.1], shR: [1.15, 0.1], elL: 0.3, elR: 0.3, spine: 0.25, head: 0.3}), smooth(reach));
  const sitW = easeInOut(seg(t, 13.75, 14.9));
  if (sitW > 0) {
    const seat = chairToWorld('sand', 0, 0, 0.02);
    const sitP = withPose(sitPose(seat, Y1, SEAT_H, s.rig), {headYaw: 0.5, head: 0.05});
    pose = blendPose(pose, sitP, sitW);
    pose.spine = (pose.spine ?? 0) + 0.35 * Math.sin(Math.PI * sitW);
  }
  if (t > 14.9) pose.breath = 0.5 + 0.5 * Math.sin(t * 1.0 + 1);
  const slide = TUCK * (1 - easeInOut(seg(t, 12.0, 12.8)));
  return {pose, slide, speed: t > 9 && t < 13.8 ? speedAt(t, S_KEYS) : 0};
}

// ---------------- blade bearer 15–29 s ----------------
const bladeCurve = new THREE.CatmullRomCurve3(BLADE_WALK.map((p) => new THREE.Vector3(...p)), false, 'centripetal');
const BLADE_LEN = bladeCurve.getLength();
// distance along the walk: slow and heavy 15–21, faster 21–25
const bladeDist = (t: number) =>
  t < 21 ? lerp(0, 3.2, seg(t, 15, 21)) : lerp(3.2, BLADE_LEN, Math.pow(seg(t, 21, 25), 0.85));
const BEHIND = cw('blade', 0, TUCK - 0.7); // = end of the walk, just behind the tucked chair
const B_AFTER: Key[] = [
  [25.0, BEHIND],
  [25.5, BEHIND],
  [26.3, cw('blade', 0, -0.7)],
  [26.85, cw('blade', -0.6, -0.2)],
  [27.35, cw('blade', -0.03, 0.37)],
];
const bladeXZ = (t: number): XZ => {
  if (t < 25) {
    const p = bladeCurve.getPointAt(clamp(bladeDist(t) / BLADE_LEN));
    return [p.x, p.z];
  }
  return pathXZ(t, B_AFTER);
};
const bladeYaw = (t: number) => {
  if (t < 24.6) {
    const u = clamp(bladeDist(t) / BLADE_LEN, 0, 0.999);
    const tan = bladeCurve.getTangentAt(u);
    return Math.atan2(tan.x, tan.z);
  }
  if (t < 25.0) {
    const tan = bladeCurve.getTangentAt(0.999);
    return lerpAngle(Math.atan2(tan.x, tan.z), 0, smooth(seg(t, 24.6, 25.0)));
  }
  if (t > 26.3 && t < 27.35) return -Math.sin(Math.PI * seg(t, 26.3, 27.35)) * 1.0;
  return 0;
};
const bladeWalked = (t: number) => {
  if (t < 25) return bladeDist(t);
  let d = BLADE_LEN;
  let prev = bladeXZ(25);
  for (let s = 25 + 1 / 48; s <= t; s += 1 / 48) {
    const p = bladeXZ(s);
    d += Math.hypot(p[0] - prev[0], p[1] - prev[1]);
    prev = p;
  }
  return d;
};
const REST_BLADE: V3 = [0.55, 0.012, -1.62];

function bladeState(t: number, b: BladeFigure, px: number) {
  const [x, z] = bladeXZ(Math.max(15, t));
  const yaw = bladeYaw(Math.max(15, t));
  const sp = Math.hypot(bladeXZ(t)[0] - bladeXZ(t - 1 / 24)[0], bladeXZ(t)[1] - bladeXZ(t - 1 / 24)[1]) * 24;
  const moving = t > 15 && t < 27.4 && !(t > 25 && t < 25.5) ? 1 : 0;
  let pose = walkPose([x, 0, z], yaw, bladeWalked(Math.max(15, t)), b.rig, 0.36 * (0.35 + 0.65 * moving), b.rig.d.standHip);
  pose.spine = 0.08;
  pose.head = -0.05;
  // right arm out toward the cage while it is beside him, otherwise hanging with the blade
  const nearCage = smooth(seg(t, 15, 15.3)) * (1 - smooth(seg(t, 21.0, 21.8)));
  pose = blendPose(pose, withPose(pose, {shR: [0.2, 0.95], elR: 0.35}), nearCage);
  // left hand holds the chain low and back
  pose.shL = [(pose.shL?.[0] ?? 0) * 0.4 - 0.05, 0.28];
  pose.elL = 0.35;
  const reach = seg(t, 25.0, 25.4) * (1 - seg(t, 26.3, 26.6));
  pose = blendPose(pose, withPose(pose, {shL: [1.1, 0.12], elL: 0.3, spine: 0.25, head: 0.25}), smooth(reach));
  const sitW = easeInOut(seg(t, 27.35, 28.7));
  if (sitW > 0) {
    const seat = chairToWorld('blade', 0, 0, 0.02);
    const sitP = withPose(sitPose(seat, 0, SEAT_H, b.rig), {shR: [0.45, 0.3], elR: 0.6, shL: [0.5, 0.25], elL: 0.7, head: -0.04, spine: 0.06});
    pose = blendPose(pose, sitP, sitW);
    pose.spine = (pose.spine ?? 0) + 0.3 * Math.sin(Math.PI * sitW);
  }
  if (t > 28.7) pose.breath = 0.5 + 0.5 * Math.sin(t * 0.9);
  b.rig.apply(pose);

  // hand blade: scraping the bars, then hanging, then resting tip-down by the chair
  const gR = b.rig.grip('R');
  const tipCage: V3 = [CAGE_X + 0.03, gR[1] - 0.25, gR[2] + 0.18];
  const tipHang: V3 = [gR[0] - 0.12, Math.max(0.02, gR[1] - 0.72), gR[2] + 0.1];
  const tip = lerp3(tipHang, tipCage, nearCage);
  pointAlong(b.handBlade.object, gR, tip, Math.PI / 2);

  // floor blade dragged on the chain behind the left hand, then laid down beside the chair
  const lag = 0.5;
  const [lx, lz] = bladeXZ(Math.max(15, t - lag));
  const ly = bladeYaw(Math.max(15, t - lag));
  const trail: V3 = [lx + Math.cos(ly) * 0.48, 0.012, lz - Math.sin(ly) * 0.48];
  const rest = smooth(seg(t, 26.6, 28.4));
  const E = lerp3(trail, REST_BLADE, rest);
  const gL = b.rig.grip('L');
  const dragDir = new THREE.Vector3(gL[0] - E[0], 0, gL[2] - E[2]).normalize();
  const tail: V3 = [E[0] - dragDir.x * 0.68, 0.012, E[2] - dragDir.z * 0.68];
  const m = new THREE.Matrix4().makeBasis(
    new THREE.Vector3().crossVectors(new THREE.Vector3(-dragDir.x, 0, -dragDir.z), new THREE.Vector3(0, 1, 0)).normalize(),
    new THREE.Vector3(-dragDir.x, 0, -dragDir.z),
    new THREE.Vector3(0, 1, 0),
  );
  b.floorBlade.object.position.set(E[0], 0.012, E[2]);
  b.floorBlade.object.quaternion.setFromRotationMatrix(m);
  b.chain.update(gL, E, 0, Math.sin(t * 2.3) * moving);
  b.wristChain.update(gR, [gR[0] + 0.03, gR[1] - 0.22, gR[2] + 0.02], 0);

  // sparks: floor contact while dragging, cage contact while scraping
  const sparks: {p: V3; heat: number}[] = [];
  const dragging = moving * (1 - rest);
  for (let i = 0; i < 70; i++) {
    const born = t - (i / 70) * 0.35;
    const age = t - born;
    const seed = Math.floor(born * 96);
    if (dragging > 0 && rand(seed, 1) < 0.55) {
      const v: V3 = [(rand(seed, 2) - 0.5) * 1.4, 0.6 + rand(seed, 3) * 1.4, (rand(seed, 4) - 0.5) * 1.4];
      sparks.push({p: [tail[0] + v[0] * age, Math.max(0.005, 0.01 + v[1] * age - 4.9 * age * age), tail[2] + v[2] * age], heat: (1 - age / 0.35) * dragging});
    }
    if (nearCage > 0.5 && rand(seed, 5) < 0.45) {
      const v: V3 = [0.4 + rand(seed, 6) * 0.9, 0.3 + rand(seed, 7), (rand(seed, 8) - 0.5) * 1.2];
      sparks.push({p: [tipCage[0] + v[0] * age, tipCage[1] + v[1] * age - 4.9 * age * age, tipCage[2] + v[2] * age], heat: (1 - age / 0.35) * nearCage});
    }
  }
  b.sparks.update(sparks, px);

  // the face: light opens it as he nears the table; the smile grows, controlled
  const near = smooth(seg(t, 21.2, 26.5));
  b.faceLight.intensity = 0.75 * near;
  b.setSmile(smooth(seg(t, 22.5, 28.5)));
  const slide = TUCK * (1 - easeInOut(seg(t, 25.5, 26.3)));
  return {slide, sp};
}

// ---------------- camera ----------------
const arc = makePath(ARC_POINTS);
function cameraA(t: number, heads: {w: V3; s: V3; b: V3}, bladeFeet: V3) {
  const breathe = 0.004 * Math.sin((t * Math.PI * 2) / 3.8);
  if (t < 15) {
    const far: V3 = [0, 1.0, -1.85];
    const wW = smooth(seg(t, 3.2, 4.4)) * (1 - smooth(seg(t, 8.8, 9.8)));
    const sW = smooth(seg(t, 8.8, 9.8)) * (1 - smooth(seg(t, 14.5, 15)));
    let look = lerp3(far, heads.w, wW);
    look = lerp3(look, heads.s, sW);
    look = [look[0] + 0.02 * noise1(t * 0.7, 1), look[1] + 0.015 * noise1(t * 0.6, 2), look[2]];
    return {pos: [WOMAN_EYE[0], WOMAN_EYE[1] + breathe, WOMAN_EYE[2]] as V3, look, mm: 28};
  }
  if (t < 21) {
    const drift = (t - 15) * 0.01;
    const look = lerp3(LOW_CAM.look, [bladeFeet[0], 0.32, bladeFeet[2]], 0.55);
    return {pos: [LOW_CAM.pos[0] - drift, LOW_CAM.pos[1], LOW_CAM.pos[2]] as V3, look, mm: 32};
  }
  if (t < 25) {
    const u = easeInOut(seg(t, 21, 25));
    const look = lerp3([bladeFeet[0], 0.15, bladeFeet[2]], heads.b, easeInOut(seg(t, 21.3, 24.6)));
    return {pos: lerp3(RISE_FROM, RISE_TO, u), look, mm: 35};
  }
  if (t < 29) {
    const u = easeInOut(seg(t, 25, 28.9));
    return {pos: lerp3(RISE_TO, ARC_POINTS[0], u), look: heads.b, mm: 35};
  }
  if (t < 35) {
    const u = easeInOut(seg(t, 29, 35));
    const look = lerp3(heads.b, TRIAD_CENTER, smooth(seg(t, 29.5, 34.6)));
    return {pos: arc(u), look, mm: lerp(35, 28, smooth(seg(t, 31, 35)))};
  }
  const catchUp = 0.006 * Math.sin(Math.PI * seg(t, 36.9, 37.5));
  return {pos: [WOMAN_EYE[0], WOMAN_EYE[1] + breathe + catchUp, WOMAN_EYE[2]] as V3, look: TRIAD_CENTER, mm: 28};
}

export const PartA: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps, width, height} = useVideoConfig();
  const t = frame / fps;
  const cast = useMemo(() => ({w: makeWraith(), s: makeSandFigure(), b: makeBladeFigure()}), []);
  const targets = useMemo(() => {
    const key = new THREE.Object3D();
    key.position.set(...KEY_LIGHT.target);
    const cor = new THREE.Object3D();
    cor.position.set(...CORRIDOR_LIGHT.target);
    return {key, cor};
  }, []);

  const W = wraithPose(t, cast.w);
  cast.w.rig.apply(W.pose);
  cast.w.cloak.update(t, [0, W.speed * 0.04, -W.speed * 0.32]);
  cast.w.skirt.update(t + 1, [0, W.speed * 0.05, -W.speed * 0.4]);

  const S = sandPose(t, cast.s);
  cast.s.rig.apply(S.pose);
  cast.s.cloak.update(t, [0, 0, -S.speed * 0.25]);
  cast.s.skirt.update(t + 2, [0, 0, -S.speed * 0.3]);
  // sand stirs while walking; goes very quiet in the final silence (35–36 s), then a faint drift returns
  const sandAmt = 1 - 0.35 * smooth(seg(t, 35, 35.4)) * (1 - smooth(seg(t, 36.2, 37.5)));
  cast.s.sand.update(t * sandAmt, height, 1);

  const B = bladeState(t, cast.b, height);
  cast.b.cloak.update(t, [0, 0, -B.sp * 0.25]);
  cast.b.skirt.update(t + 3, [0, 0, -B.sp * 0.3]);
  const visibleBlade = t >= 15;
  cast.b.group.visible = visibleBlade;
  cast.w.group.visible = t >= 3;
  cast.s.group.visible = t >= 9;

  const heads = {w: cast.w.rig.world('head', [0, 0.1, 0]), s: cast.s.rig.world('head', [0, 0.1, 0]), b: cast.b.rig.world('head', [0, 0.1, 0])};
  const feet = cast.b.rig.world('pelvis');
  const cam = cameraA(t, heads, feet);

  return (
    <AbsoluteFill style={{backgroundColor: '#040303'}}>
      <ThreeCanvas width={width} height={height} shadows gl={{antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.25}}>
        <color attach="background" args={['#050404']} />
        <fogExp2 attach="fog" args={['#080706', 0.085]} />
        <CameraRig pos={cam.pos} look={cam.look} mm={cam.mm} />
        <hemisphereLight args={['#2a2e38', '#0a0806', 0.18]} />
        <primitive object={targets.key} />
        <primitive object={targets.cor} />
        <spotLight
          position={KEY_LIGHT.pos}
          target={targets.key}
          angle={0.62}
          penumbra={0.9}
          intensity={150}
          decay={2}
          color="#ffdcb4"
          castShadow
          shadow-mapSize-width={1024}
          shadow-mapSize-height={1024}
          shadow-bias={-0.0004}
        />
        <spotLight
          position={CORRIDOR_LIGHT.pos}
          target={targets.cor}
          angle={0.75}
          penumbra={1}
          intensity={visibleBlade ? 55 : 20}
          decay={2}
          color="#c8d2e4"
          castShadow
          shadow-mapSize-width={1024}
          shadow-mapSize-height={1024}
          shadow-bias={-0.0004}
        />
        <directionalLight position={[0, 3, -10]} intensity={0.22} color="#6d7d99" />
        <StoneFloor />
        <Table />
        <Cage />
        <Chair pos={CHAIRS.wraith.pos} yaw={CHAIRS.wraith.yaw} slide={W.slide} />
        <Chair pos={CHAIRS.sand.pos} yaw={CHAIRS.sand.yaw} slide={S.slide} />
        <Chair pos={CHAIRS.blade.pos} yaw={CHAIRS.blade.yaw} slide={B.slide} />
        <primitive object={cast.w.group} />
        <primitive object={cast.s.group} />
        <primitive object={cast.b.group} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
