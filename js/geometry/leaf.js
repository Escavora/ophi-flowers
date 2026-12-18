/** Leaf blade. */
import { LEAF_DK, LEAF_LT, SPACING } from '../config.js';
import { addSheet } from './points.js';
import { add, clamp, cross, madd, mixc, mul, norm } from '../math.js';

export function buildLeaf(P, o, d, length) {
  const ns = Math.floor(length / SPACING) + 2, nu = Math.max(4, Math.floor(0.4 * length / SPACING));
  const wd = norm(cross(d, [0, 1, 0]).map(v => v + 1e-4));
  const G = new Float64Array(ns * nu * 3), C = new Float32Array(ns * nu * 3);
  for (let i = 0; i < ns; i++) {
    const s = i / (ns - 1), cen = add(o, add(mul(d, length * s), [0, -0.25 * length * s * s, 0]));
    const width = 0.20 * length * Math.sin(Math.PI * Math.pow(s, 0.9)) + 0.004;
    for (let j = 0; j < nu; j++) {
      const u = -1 + 2 * j / (nu - 1), k = (i * nu + j) * 3;
      G.set(madd(cen, wd, width * u), k);
      C.set(mixc(LEAF_DK, LEAF_LT, clamp(0.3 + 0.5 * s, 0, 1) * (1 - 0.5 * Math.abs(u))), k);
    }
  }
  addSheet(P, G, C, ns, nu, 0.2, 0);
}
