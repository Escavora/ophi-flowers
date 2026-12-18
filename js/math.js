/** Small vector / colour / random helpers shared by every module. */

export const TAU = Math.PI * 2;
export const GOLDEN = Math.PI * (3 - Math.sqrt(5));
export const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
export const mixc = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
export const scale3 = (c, k) => [c[0] * k, c[1] * k, c[2] * k];

export const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
export const madd = (a, b, k) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const len = a => Math.hypot(a[0], a[1], a[2]);
export const norm = a => { const l = len(a) || 1e-9; return [a[0] / l, a[1] / l, a[2] / l]; };

export function mulberry32(a) {                       // deterministic random numbers
  return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
let stream = mulberry32(7);
export const rand = () => stream();
export const reseed = seed => { stream = mulberry32(seed); };   // every bouquet starts from its own seed
export const rrange = (a, b) => a + (b - a) * rand();
export const randn = () => { let u = 0; while (!u) u = rand(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * rand()); };
export const hash2 = (a, b) => { const x = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return x - Math.floor(x); };
export const interp = (t, xs, ys) => {
  if (t <= xs[0]) return ys[0];
  for (let i = 1; i < xs.length; i++) if (t <= xs[i]) return ys[i - 1] + (ys[i] - ys[i - 1]) * (t - xs[i - 1]) / (xs[i] - xs[i - 1]);
  return ys[ys.length - 1];
};
export const cumint = (y, x) => { const o = [0]; for (let i = 1; i < y.length; i++) o.push(o[i - 1] + 0.5 * (y[i] + y[i - 1]) * (x[i] - x[i - 1])); return o; };
export const linspace = (a, b, n) => Array.from({ length: n }, (_, i) => n === 1 ? a : a + (b - a) * i / (n - 1));

export function fibSphere(n) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const phi = Math.acos(1 - 2 * (i + 0.5) / n), th = GOLDEN * (i + 0.5);
    out.push([Math.sin(phi) * Math.cos(th), Math.cos(phi), Math.sin(phi) * Math.sin(th)]);
  }
  return out;
}
export function flowerFrame(axis, spin) {             // orthonormal frame around a flower axis
  const ax = norm(axis), ref = Math.abs(ax[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0];
  const e1 = norm(cross(ref, ax)), e2 = cross(ax, e1), c = Math.cos(spin), s = Math.sin(spin);
  return [add(mul(e1, c), mul(e2, s)), add(mul(e1, -s), mul(e2, c)), ax];
}

/** Camera rotation R = Rx(pitch) * Ry(yaw), row-major. Its rows are the camera axes in world space. */
export function rotation(yaw, pitch) {
  const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
  return [[cy, 0, sy], [sp * sy, cp, -sp * cy], [-cp * sy, sp, cp * cy]];
}
export const matVec = (R, v) => [dot(R[0], v), dot(R[1], v), dot(R[2], v)];
export const matTVec = (R, v) => [
  R[0][0] * v[0] + R[1][0] * v[1] + R[2][0] * v[2],
  R[0][1] * v[0] + R[1][1] * v[1] + R[2][1] * v[2],
  R[0][2] * v[0] + R[1][2] * v[1] + R[2][2] * v[2],
];
