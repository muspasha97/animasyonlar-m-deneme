// Single source of truth for both sets. Written in brief coordinates through P(x, y, z):
// X = right, Y = into the room, Z = up (metres). See 02_SENARYO_VE_KAMERA.md.
import {P, V3, deg} from '../../engine/space';
export type {V3};

export const FPS = 24;
export const A_SECONDS = 38;
export const BC_SECONDS = 40; // 38–78 s, bedroom and window, one continuous take
export const TOTAL_SECONDS = A_SECONDS + BC_SECONDS;

// ---------------- A: nightmare room ----------------
export const TABLE = {halfWidth: 0.75, halfLength: 1.2, top: 0.76, thickness: 0.06};
export const SEAT_H = 0.46;

export const WOMAN_EYE = P(0, -2, 1.2);

// Final (pulled-out) chair centres. Local +Z of a chair = the way a sitter faces.
// Side chairs face the table, turned 25° toward the woman. TUCK = how far they start pushed in.
export const CHAIRS = {
  wraith: {pos: P(-1.45, 0, 0), yaw: deg(90 - 25)},
  sand: {pos: P(1.45, 0, 0), yaw: deg(-90 + 25)},
  blade: {pos: P(0, 1.85, 0), yaw: 0},
};
export const TUCK = 0.35;
export type ChairKey = keyof typeof CHAIRS;

// chair-local (x right-of-chair = local +X, z forward) -> world, at the FINAL chair position
export const chairToWorld = (k: ChairKey, lx: number, ly: number, lz: number): V3 => {
  const {pos, yaw} = CHAIRS[k];
  const c = Math.cos(yaw);
  const s = Math.sin(yaw);
  return [pos[0] + lx * c + lz * s, pos[1] + ly, pos[2] - lx * s + lz * c];
};

// Long cage section in the back, beside the blade figure's walk.
export const CAGE = {from: P(-2.6, 3.4, 0), to: P(-2.6, 7.6, 0), height: 2.6, barSpacing: 0.16};
export const CAGE_X = CAGE.from[0];

// Blade figure walk (world points on the floor), ending just behind his tucked chair.
export const BLADE_WALK: V3[] = [P(-1.75, 8.8, 0), P(-1.75, 5.6, 0), P(-1.05, 3.1, 0), P(0, 2.2, 0)];

// Overhead key light: hidden source above the table.
export const KEY_LIGHT = {pos: P(0, 0.15, 4.3), target: P(0, 0.15, 0.76)};
export const CORRIDOR_LIGHT = {pos: P(-1.6, 6.2, 3.6), target: P(-1.8, 5.8, 0)};

// Camera: POV (0–15), low angle on the feet (15–21), rise (21–25), wide (25–29), arc (29–35), hold (35–38).
export const LOW_CAM = {pos: P(-0.85, 3.3, 0.22), look: P(-1.9, 7.4, 0.35)};
export const RISE_FROM = P(-0.95, 1.55, 0.28);
export const RISE_TO = P(-1.0, 1.05, 1.18);
export const ARC_POINTS: V3[] = [P(-1.1, 0.8, 1.25), P(-2.2, 0.7, 1.3), P(-2.25, -0.45, 1.25), P(-1.65, -1.9, 1.2), P(0, -2, 1.2)];
export const TRIAD_CENTER = P(0, 0.35, 0.95);

// ---------------- B/C: upstairs bedroom (three.js coords, metres; y = 0 is the upper floor) ----------------
export const ROOM = {
  backZ: -1.6,
  leftX: -2.6,
  rightX: 2.5,
  height: 2.6,
  win: {x0: -1.15, x1: 0.35, y0: 0.85, y1: 2.15},
  groundY: -3.2, // garden level below the upstairs floor
};
export const BED = {x0: -0.1, x1: 2.2, z0: -0.25, z1: 1.2, top: 0.5};
export const NIGHTSTAND = {x0: 1.5, x1: 2.05, z0: 1.3, z1: 1.78, top: 0.6};
export const GLASS_HOME: V3 = [1.66, NIGHTSTAND.top, 1.44];
export const BED_CAM = {pos: [0.9, 0.7, 2.6] as V3, look: [0.4, 1.0, -1.6] as V3, mm: 24};
export const LEAN_SPOT: V3 = [-1.38, 0, -1.42];
export const LEAN_YAW = Math.atan2(0.6, -0.8);
export const WINDOW_CAM = {pos: [-1.36, 1.57, -0.9] as V3, look: [-0.2, -2.2, -9] as V3, mm: 32};
