/** Silver-dollar eucalyptus: a curving stem with round, waxy blue-green leaves in opposite pairs. */
import { SPACING } from '../config.js';
import { addSheet, addTube } from './points.js';
import { TAU, add, cross, hex, madd, mixc, mul, norm, randn, rrange, scale3, smooth } from '../math.js';

const STEM = hex('#74604d'), LEAF_C = hex('#58826f'), LEAF_E = hex('#b0cdbb');

function leaf(P, centre, T, side, rad) {              // a shallow cupped disc lying in the plane of the stem and `side`
  const nrm = cross(T, side), nr = Math.max(3, Math.floor(rad / SPACING * 1.1)), nu = Math.max(12, Math.floor(TAU * rad / SPACING));
  const G = new Float64Array(nr * nu * 3), C = new Float32Array(nr * nu * 3);
  for (let i = 0; i < nr; i++) {
    const u = (i + 0.4) / (nr - 0.6);
    for (let j = 0; j < nu; j++) {
      const a = TAU * j / (nu - 1), ca = Math.cos(a), sa = Math.sin(a);
      const p = madd(madd(madd(centre, T, ca * rad * u), side, sa * rad * u * 0.95), nrm, 0.22 * rad * u * u);
      let c = mixc(LEAF_C, LEAF_E, smooth(0.25, 1, u));
      c = scale3(c, 1 - 0.28 * (1 - smooth(0, 0.12, Math.abs(sa))) * smooth(0.05, 0.3, u));       // midrib
      const o = (i * nu + j) * 3; G.set(p, o); C.set(c, o);
    }
  }
  addSheet(P, G, C, nr, nu, 0.35, 0.04);
}

export function buildEucalyptus(P, base, dir, length) {
  const n = Math.floor(length / SPACING) + 3, step = length / (n - 1), path = [base], tans = [];
  let d = norm(dir);
  for (let i = 1; i < n; i++) {
    tans.push(d);
    path.push(madd(path[i - 1], d, step));
    d = norm(add(d, [0.05 * randn(), 0.05 * randn() - 0.02, 0.05 * randn()]));
  }
  tans.push(d);
  addTube(P, path, 0.012, 4, STEM, 0.1);
  const roll = rrange(0, TAU);
  for (let k = 0, at = Math.floor(n * 0.18); at < n - 2; k++, at += Math.max(3, Math.floor(n * 0.17))) {
    const T = tans[at], seed = Math.abs(T[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
    const s1 = norm(cross(T, seed)), s2 = cross(T, s1), a = roll + k * 1.1;
    const side = add(mul(s1, Math.cos(a)), mul(s2, Math.sin(a))), rad = rrange(0.12, 0.18) * (1 - 0.25 * at / n);
    for (const sg of [-1, 1]) leaf(P, madd(path[at], side, sg * rad * 1.1), T, mul(side, sg), rad);
  }
}
