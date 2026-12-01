// Shared coordinate helpers. Scripts are written in "brief" coordinates: X = right, Y = into the scene, Z = up (metres).
// three.js is X = right, Y = up, Z = toward the viewer. Always place things with P(), never by hand.
export type V3 = [number, number, number];
export const P = (x: number, y: number, z: number): V3 => [x, z, -y];
export const deg = (d: number) => (d * Math.PI) / 180;
