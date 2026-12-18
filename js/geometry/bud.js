/** Closed lily bud: six tepals folded into a tapered spindle, olive at the base and darker at the tip. */
import { SPACING } from '../config.js';
import { addSheet, addTube } from './points.js';
import { TAU, add, flowerFrame, hex, linspace, mixc, mul, smooth, scale3 } from '../math.js';

const BASE = hex('#a3a14a'), MID = hex('#b9833d'), TIP = hex('#7a2a3c'), STEM = hex('#35502e');

export function buildBud(P, origin, axis, spin, length, radius) {
  const [e1, e2, ax] = flowerFrame(axis, spin);
  const ns = Math.floor(length / SPACING) + 3, nu = Math.max(10, Math.floor(TAU * radius / SPACING)) + 1;   // last column repeats the first
  const s = linspace(0, 1, ns), G = new Float64Array(ns * nu * 3), C = new Float32Array(ns * nu * 3);
  for (let i = 0; i < ns; i++) {
    const body = Math.pow(Math.sin(Math.PI * Math.pow(s[i], 0.8)), 0.65);              // spindle: pointed at both ends
    for (let j = 0; j < nu; j++) {
      const th = TAU * j / (nu - 1), ridge = Math.abs(Math.cos(3 * th));               // six tepals -> six seams
      const r = radius * body * (1 + 0.08 * Math.cos(6 * th)), c = mixc(mixc(BASE, MID, smooth(0.1, 0.5, s[i])), TIP, smooth(0.55, 1, s[i]));
      const p = add(add(origin, mul(ax, length * s[i])), add(mul(e1, r * Math.cos(th)), mul(e2, r * Math.sin(th))));
      const o = (i * nu + j) * 3; G.set(p, o); C.set(scale3(c, 0.78 + 0.22 * ridge), o);
    }
  }
  addSheet(P, G, C, ns, nu, 0.45, 0.03);
  const n = Math.floor(0.6 / SPACING), path = [];                                       // short stem back into the bouquet
  for (let i = 0; i < n; i++) path.push(add(origin, mul(ax, -0.6 * i / (n - 1))));
  addTube(P, path, 0.03, 4, STEM, 0.1);
}
