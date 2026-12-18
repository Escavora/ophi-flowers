/** Tulip: six tepals folded into an egg-shaped cup, with a stem. */
import { DENSITY, SPACING } from '../config.js';
import { addSheet, addTube } from './points.js';
import { TAU, add, clamp, flowerFrame, hex, mixc, mul, scale3, smooth } from '../math.js';

const GREEN = hex('#4c7a3a'), STEM = hex('#3d6a30');

/** size = cup height. o.pal [dark, light]; o.open how far the tips flare (0 closed .. 0.4 open). */
export function buildTulip(P, origin, axis, spin, size, o) {
  const [dark, light] = o.pal, [e1, e2, ax] = flowerFrame(axis, spin), open = o.open ?? 0.12, R = size * 0.42;
  for (let k = 0; k < 6; k++) {
    const inner = k % 2, th0 = k * TAU / 6 + spin;
    const ns = Math.max(6, Math.floor(size * 1.15 / SPACING * DENSITY)), nu = Math.max(6, Math.floor(R * TAU / 6 / SPACING * DENSITY) + 3);
    const G = new Float64Array(ns * nu * 3), C = new Float32Array(ns * nu * 3);
    for (let i = 0; i < ns; i++) {
      const s = i / (ns - 1), body = Math.pow(Math.sin(Math.PI * (0.18 + 0.72 * s)), 0.8);
      const shut = clamp(1 - open * 2.5, 0, 1) * smooth(0.7, 1, s) * 0.9;                                   // tips lean in and close the cup
      const rho = R * (0.3 + 0.7 * body) * (inner ? 0.9 : 1) * (1 - shut) + size * open * smooth(0.65, 1, s) * (inner ? 0.7 : 1);
      const half = (TAU / 12) * (1.12 - 0.95 * smooth(0.72, 1, s) * (inner ? 0.9 : 1));                       // pointed tip
      for (let j = 0; j < nu; j++) {
        const u = -1 + 2 * j / (nu - 1), th = th0 + u * half;
        const p = add(add(origin, mul(ax, size * s)), add(mul(e1, rho * Math.cos(th)), mul(e2, rho * Math.sin(th))));
        let c = mixc(dark, light, smooth(0.15, 0.9, s) * (0.35 + 0.65 * (1 - Math.abs(u) ** 2)));
        c = mixc(GREEN, c, smooth(0.02, 0.2, s));
        c = scale3(c, 0.75 + 0.25 * smooth(0, 0.5, s));
        const q = (i * nu + j) * 3; G.set(p, q); C.set(c, q);
      }
    }
    addSheet(P, G, C, ns, nu, 0.4, 0.04);
  }
  const n = Math.floor(0.9 / SPACING), path = [];
  for (let i = 0; i < n; i++) path.push(add(origin, mul(ax, -0.9 * i / (n - 1))));
  addTube(P, path, 0.03, 4, STEM, 0.1);
}
