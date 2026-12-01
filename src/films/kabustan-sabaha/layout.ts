// Single source of truth for the nightmare room geometry.
// The brief (02_SENARYO_VE_KAMERA.md) uses X = right, Y = into the room, Z = up, in metres.
// three.js uses X = right, Y = up, Z = toward the viewer. P() converts brief coords to three coords.

import {P, V3} from '../../engine/space';
export type {V3};


export const TABLE = {
  center: P(0, 0, 0),
  halfWidth: 0.75, // brief x = ±0.75
  halfLength: 1.2, // brief y = ±1.2
  top: 0.76,
  thickness: 0.06,
};

// Eye point of the seated woman (POV for part A).
export const WOMAN_EYE = P(0, -2, 1.2);

// Chair centres. Side chairs turn 20-30 degrees toward the woman.
export const CHAIRS = {
  wraith: {pos: P(-1.45, 0, 0), yaw: Math.PI / 2 - (25 * Math.PI) / 180}, // left, faces +x, turned toward woman
  sand: {pos: P(1.45, 0, 0), yaw: -Math.PI / 2 + (25 * Math.PI) / 180}, // right, faces -x
  blade: {pos: P(0, 1.85, 0), yaw: 0}, // far end, faces the woman
  woman: {pos: P(0, -2.05, 0), yaw: Math.PI},
};

// Long cage section in the back, beside the blade figure's walking path (x ≈ -1.6 .. +1.6 at y ≈ 4.2).
export const CAGE = {
  from: P(-2.6, 3.6, 0),
  to: P(-2.6, 7.5, 0),
  height: 2.6,
  barSpacing: 0.16,
};

// Walk path of the blade figure: comes from deep in the room along the cage, to his chair.
export const BLADE_WALK: V3[] = [P(-1.9, 8.5, 0), P(-1.9, 5.5, 0), P(-1.2, 3.2, 0), P(-0.4, 2.3, 0), P(0, 1.85, 0)];

// Continuous camera arc 29–35 s: from the blade figure's left diagonal, around the left outer corridor, to the woman's eye.
export const ARC_POINTS: V3[] = [
  P(-1.1, 0.8, 1.25),
  P(-2.2, 0.7, 1.3),
  P(-2.25, -0.45, 1.25),
  P(-1.65, -1.9, 1.2),
  P(0, -2, 1.2),
];

// Overhead key light: hidden source above the table.
export const KEY_LIGHT = {pos: P(0, 0.2, 4.2), target: P(0, 0.2, 0.76)};
