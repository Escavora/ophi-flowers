/** Rose: 17 petals laid at the golden angle. */
import { DENSITY, SPACING } from '../config.js';
import { addSheet } from './points.js';
import { GOLDEN, add, clamp, flowerFrame, mixc, mul, scale3, smooth } from '../math.js';

export function buildRose(P, origin, axis, spin, size, pal) {                    // 17 petals at the golden angle
  const [dark, light] = pal, [e1, e2, ax] = flowerFrame(axis, spin), petals = 17, ks = size / 0.5;
  for (let k = 0; k < petals; k++) {
    const q = k / (petals - 1), reach = size * (0.95 + 0.22 * q), span = 1.35 - 0.50 * q;
    const lean = (3 + 62 * Math.pow(q, 1.15)) * Math.PI / 180;           // outer petals open up
    const rmax = ks * (0.035 + 0.11 * q) + reach * Math.sin(lean) * 1.08;
    const ns = Math.max(6, Math.floor(0.85 * reach / SPACING * DENSITY)), nu = Math.max(6, Math.floor(rmax * span / SPACING * DENSITY) + 1);
    const G = new Float64Array(ns * nu * 3), C = new Float32Array(ns * nu * 3);
    for (let i = 0; i < ns; i++) {
      const s = 0.22 + 0.78 * i / (ns - 1), curl = 0.55 * q * smooth(0.62, 1, s);       // lip rolls outwards
      for (let j = 0; j < nu; j++) {
        const u = -1 + 2 * j / (nu - 1), edge = 1 - 0.20 * Math.pow(Math.abs(u), 2.6);
        const radius = ks * (0.035 + 0.11 * q) + reach * s * edge * Math.sin(lean) + 0.10 * reach * curl;
        const height = 0.62 * reach * s * edge * Math.cos(lean) * (1 - 0.12 * q) - 0.12 * reach * curl + 0.03 * ks;
        const ang = GOLDEN * k + u * span;
        const p = add(origin, add(add(mul(e1, radius * Math.cos(ang)), mul(e2, radius * Math.sin(ang))), mul(ax, height)));
        const tone = clamp(smooth(0.55, 1, s) * 0.9 + 0.1 * q, 0, 1);
        const ao = (0.55 + 0.45 * smooth(0, 0.8, (s - 0.22) / 0.78 * (0.4 + 0.6 * q))) * (1 - 0.12 * Math.pow(Math.abs(u), 3));
        const o = (i * nu + j) * 3; G.set(p, o); C.set(scale3(mixc(dark, light, tone), ao), o);
      }
    }
    addSheet(P, G, C, ns, nu, 0.3, 0.03);
  }
}
