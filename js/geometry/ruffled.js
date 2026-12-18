/** Ruffled bloom: many frilled petals in shells, from a tight heart to an open rim. Carnation and peony. */
import { DENSITY, SPACING } from '../config.js';
import { addSheet } from './points.js';
import { GOLDEN, add, clamp, flowerFrame, mixc, mul, scale3, smooth } from '../math.js';

/**
 * o.petals    number of petals           o.pal      [dark, light] colour of the heart and of the rim
 * o.span      [inner, outer] angular width of a petal, radians
 * o.lean      [inner, outer] how far a petal leans out of the axis, degrees
 * o.ruffle    frills along the petal edge o.amp      frill depth / size
 * o.flat      height of the bowl (1 = as tall as it is wide)
 */
export function buildRuffled(P, origin, axis, spin, size, o) {
  const [dark, light] = o.pal, [e1, e2, ax] = flowerFrame(axis, spin), { petals, span: [sp0, sp1], lean: [ln0, ln1], ruffle, amp, flat } = o;
  for (let k = 0; k < petals; k++) {
    const q = k / (petals - 1), reach = size * (0.72 + 0.5 * q), span = sp0 + (sp1 - sp0) * q;
    const lean = (ln0 + (ln1 - ln0) * Math.pow(q, 1.1)) * Math.PI / 180, r0 = size * (0.04 + 0.14 * q);
    const rmax = r0 + reach * Math.sin(lean) * 1.08;
    const ns = Math.max(5, Math.floor(0.85 * reach / SPACING * DENSITY)), nu = Math.max(6, Math.floor(rmax * span / SPACING * DENSITY) + 1);
    const G = new Float64Array(ns * nu * 3), C = new Float32Array(ns * nu * 3);
    for (let i = 0; i < ns; i++) {
      const s = 0.22 + 0.78 * i / (ns - 1), rim = smooth(0.55, 1, s);
      for (let j = 0; j < nu; j++) {
        const u = -1 + 2 * j / (nu - 1), edge = 1 - 0.2 * Math.pow(Math.abs(u), 2.6);
        const frill = amp * size * rim * Math.sin(ruffle * u * Math.PI * 0.5 + k * 1.7);                   // wavy edge
        const radius = r0 + reach * s * edge * Math.sin(lean) + 0.8 * frill;
        const height = flat * reach * s * edge * Math.cos(lean) * (1 - 0.12 * q) + frill - 0.1 * reach * rim * q;
        const ang = GOLDEN * k + u * span;
        const p = add(origin, add(add(mul(e1, radius * Math.cos(ang)), mul(e2, radius * Math.sin(ang))), mul(ax, height)));
        const tone = clamp(smooth(0.45, 1, s) * 0.85 + 0.15 * q, 0, 1);
        const ao = (0.5 + 0.5 * smooth(0, 0.8, (s - 0.22) / 0.78 * (0.4 + 0.6 * q))) * (1 - 0.1 * Math.pow(Math.abs(u), 3));
        const q3 = (i * nu + j) * 3; G.set(p, q3); C.set(scale3(mixc(dark, light, tone), ao), q3);
      }
    }
    addSheet(P, G, C, ns, nu, 0.25, 0.03);
  }
}
