/** Point storage plus the surface helpers (sheet, tube, ellipsoid) the builders use. */
import { TAU, add, cross, fibSphere, len, madd, mul, norm, rand, sub } from '../math.js';

export class Points {
  constructor() {
    this.n = 0; this.cap = 1 << 18;
    this.pos = new Float32Array(this.cap * 3); this.nrm = new Float32Array(this.cap * 3);
    this.col = new Float32Array(this.cap * 3); this.gloss = new Float32Array(this.cap); this.spark = new Float32Array(this.cap);
  }
  grow() {
    for (const k of ['pos', 'nrm', 'col', 'gloss', 'spark']) { const o = this[k], a = new Float32Array(o.length * 2); a.set(o); this[k] = a; }
    this.cap *= 2;
  }
  add(p, n, c, gloss, glitter) {
    if (this.n >= this.cap) this.grow();
    const i = this.n++, j = i * 3;
    this.pos[j] = p[0]; this.pos[j + 1] = p[1]; this.pos[j + 2] = p[2];
    this.nrm[j] = n[0]; this.nrm[j + 1] = n[1]; this.nrm[j + 2] = n[2];
    this.col[j] = c[0]; this.col[j + 1] = c[1]; this.col[j + 2] = c[2];
    this.gloss[i] = gloss;
    this.spark[i] = rand() < glitter ? rand() : -1;     // glitter phase, -1 = never sparkles
  }
}

// A parametric sheet: G holds ns*nu positions, C the colours. Normals come from the grid.
export function addSheet(P, G, C, ns, nu, gloss, glitter) {
  const at = (i, j) => { const k = (i * nu + j) * 3; return [G[k], G[k + 1], G[k + 2]]; };
  for (let i = 0; i < ns; i++) for (let j = 0; j < nu; j++) {
    const ds = sub(at(Math.min(i + 1, ns - 1), j), at(Math.max(i - 1, 0), j));
    const du = sub(at(i, Math.min(j + 1, nu - 1)), at(i, Math.max(j - 1, 0)));
    let n = cross(ds, du);
    n = len(n) < 1e-9 ? [0, 1, 0] : norm(n);
    const k = (i * nu + j) * 3;
    P.add(at(i, j), n, [C[k], C[k + 1], C[k + 2]], gloss, glitter);
  }
}
export function addTube(P, path, radius, ring, color, gloss) {
  for (let i = 0; i < path.length; i++) {
    const T = norm(sub(path[Math.min(i + 1, path.length - 1)], path[Math.max(i - 1, 0)]));
    const ref = Math.abs(T[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
    const p1 = norm(cross(T, ref)), p2 = cross(T, p1);
    for (let r = 0; r < ring; r++) {
      const a = r * TAU / ring, d = add(mul(p1, Math.cos(a)), mul(p2, Math.sin(a)));
      P.add(madd(path[i], d, radius), d, color, gloss, 0);
    }
  }
}
export function addEllipsoid(P, c, T, a, b, n, colorFn, gloss) {
  T = norm(T);
  const ref = Math.abs(T[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
  const p1 = norm(cross(T, ref)), p2 = cross(T, p1);
  fibSphere(n).forEach((d, i) => {
    const pos = add(c, add(mul(T, a * d[0]), add(mul(p1, b * d[1]), mul(p2, b * d[2]))));
    const nr = norm(add(mul(T, d[0] / a), add(mul(p1, d[1] / b), mul(p2, d[2] / b))));
    P.add(pos, nr, colorFn(i), gloss, 0);
  });
}
