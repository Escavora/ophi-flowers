/** Pom: a ball of tiny petals or bracts. Button chrysanthemum (half ball), gomphrena (spiky ball), craspedia (smooth ball). */
import { SPACING } from '../config.js';
import { GOLDEN, add, dot, fibSphere, hash2, madd, mixc, norm, scale3 } from '../math.js';

/** o.pal [dark, light]  o.half 1 keeps only the side facing `axis`  o.spike how ragged the surface is  o.gloss */
export function buildPom(P, origin, axis, size, o) {
  const [dark, light] = o.pal, ax = norm(axis), half = o.half ?? 0, spike = o.spike ?? 0.1;
  const n = Math.max(40, Math.floor(2 * Math.PI * size * size / (SPACING * SPACING) * 0.9));
  fibSphere(n).forEach((d, i) => {
    if (half && dot(d, ax) < -0.1) return;
    const bump = 1 + spike * (hash2(i, 9) - 0.5) + 0.05 * Math.sin(i * GOLDEN * 3);
    const t = (i * GOLDEN * 5) % 1, c = scale3(mixc(dark, light, 0.25 + 0.75 * t), 0.8 + 0.3 * hash2(i, 4));
    P.add(madd(origin, d, size * bump), d, c, o.gloss ?? 0.15, 0.03);
  });
}
