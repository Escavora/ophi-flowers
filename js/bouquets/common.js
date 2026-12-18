/** Small helpers the dome-shaped bouquets share. */
import { DOME_C, DOME_R } from '../config.js';
import { buildLeaf } from '../geometry/leaf.js';
import { GOLDEN, add, cross, fibSphere, madd, mul, norm, rand, randn, rrange } from '../math.js';

/** n Fibonacci slots on the dome cap (up to thetaMax degrees from the top), nudged a little so rows are not too neat. */
export function domeSlots(n, thetaMax, jitter = 0.1) {
  const cmax = Math.cos(thetaMax * Math.PI / 180), out = [];
  for (let i = 0; i < n; i++) {
    const cth = 1 - (i + 0.5) / n * (1 - cmax), sth = Math.sqrt(1 - cth * cth), ph = i * GOLDEN;
    const d = norm(add([sth * Math.cos(ph), cth, sth * Math.sin(ph)], [jitter * randn(), jitter * randn(), jitter * randn()]));
    out.push({ i, d, origin: add(DOME_C, mul(d, DOME_R)) });
  }
  return out;
}

/** Register a flower for tap-to-focus. `reach` is how far its visible size extends, relative to `size`. */
export function addFlower(flowers, origin, d, size, reach, name, lift = 0.2) {
  flowers.push({ c: madd(origin, d, lift * size), d, size, r: reach, name });
}

/** Dark shell under the flowers so gaps show colour instead of the black page. */
export function fillShell(P, dark, green, greenShare = 0.35) {
  for (const d of fibSphere(Math.floor(2 * Math.PI * DOME_R * DOME_R / 0.0025 * 0.5))) {
    if (d[1] > Math.cos(92 * Math.PI / 180)) P.add(add(DOME_C, mul(d, DOME_R * 0.93)), d, rand() < greenShare ? green : dark, 0, 0);
  }
}

/** n green leaves poking out between the flowers. */
export function scatterLeaves(P, n, lo = 0.55, hi = 0.8) {
  for (let i = 0; i < n; i++) {
    const cth = 1 - (i + 0.5) / n * (1 - Math.cos(88 * Math.PI / 180)), sth = Math.sqrt(1 - cth * cth), ph = i * GOLDEN * 1.7 + 0.4;
    const d = [sth * Math.cos(ph), cth, sth * Math.sin(ph)], tang = norm(cross(d, [0, 1, 0]).map(v => v + 1e-4));
    buildLeaf(P, add(DOME_C, mul(d, DOME_R * 0.97)), norm(add(d, mul(tang, 0.7))), rrange(lo, hi));
  }
}
