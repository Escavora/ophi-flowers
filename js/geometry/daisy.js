/** Daisy family: rings of flat rays around a centre disc. One builder covers gerbera, daisies, daisy-type
 *  chrysanthemums, helenium, heliopsis and sunflower; only the numbers differ. */
import { DENSITY, SPACING } from '../config.js';
import { addSheet } from './points.js';
import { GOLDEN, add, flowerFrame, hash2, mixc, mul, norm, randn, rrange, scale3, smooth } from '../math.js';

/**
 * o.rays   rays per ring           o.rows  rings (inner rings are shorter and stand more upright)
 * o.length ray length / size       o.width ray half-width / size at its widest
 * o.lift   how far rays rise       o.droop how far their tips fall
 * o.base, o.tip      ray colour at the root and the tip
 * o.disc   { r, h, dark, light, ring, ringFrom }  centre disc, radius and height / size, colours,
 *          and an optional ring of florets (colour, start radius as a fraction of the disc)
 */
export function buildDaisy(P, origin, axis, spin, size, o) {
  const [e1, e2, ax] = flowerFrame(axis, spin), { rays, rows = 1, length = 1, width = 0.1, lift = 0.15, droop = 0.2, disc } = o;
  const R = disc.r * size;
  for (let row = 0; row < rows; row++) {
    const L = length * size * (1 - 0.2 * row), wmax = width * size * (1 - 0.08 * row), off = row * Math.PI / rays;
    const ns = Math.max(4, Math.floor(L / SPACING * DENSITY) + 2), nu = Math.max(4, Math.floor(2 * wmax / SPACING * DENSITY) + 3);
    for (let k = 0; k < rays; k++) {
      const phi = k * 2 * Math.PI / rays + off + 0.05 * randn(), tilt = rrange(-0.04, 0.04);
      const rh = add(mul(e1, Math.cos(phi)), mul(e2, Math.sin(phi))), wh = add(mul(e1, -Math.sin(phi)), mul(e2, Math.cos(phi)));
      const G = new Float64Array(ns * nu * 3), C = new Float32Array(ns * nu * 3), tone = rrange(0.92, 1.05);
      for (let i = 0; i < ns; i++) {
        const s = i / (ns - 1), rho = R * 0.8 + L * s;
        const z = L * ((lift + 0.18 * row + tilt) * s - droop * s * s), w = wmax * (0.35 + 0.65 * smooth(0, 0.35, s)) * (1 - 0.85 * smooth(0.72, 1, s));
        for (let j = 0; j < nu; j++) {
          const u = -1 + 2 * j / (nu - 1), p = add(add(origin, mul(rh, rho)), add(mul(wh, w * u), mul(ax, z + 0.12 * w * u * u)));
          let c = mixc(o.base, o.tip, smooth(0.05, 0.9, s));
          c = scale3(c, tone * (0.72 + 0.28 * smooth(0, 0.4, s)) * (1 - 0.08 * (1 - smooth(0, 0.25, Math.abs(u)))));     // roots sit in shade, faint midrib
          const q = (i * nu + j) * 3; G.set(p, q); C.set(c, q);
        }
      }
      addSheet(P, G, C, ns, nu, 0.3, 0.02);
    }
  }
  const n = Math.floor(Math.PI * R * R / (SPACING * SPACING) * 1.3 * DENSITY) + 8, H = (disc.h ?? 0.4 * disc.r) * size;
  for (let i = 0; i < n; i++) {                                         // centre disc: seeds along a Fibonacci spiral
    const f = Math.sqrt((i + 0.5) / n), th = i * GOLDEN, rho = f * R, hgt = H * (1 - f * f);
    const p = add(add(origin, mul(add(mul(e1, Math.cos(th)), mul(e2, Math.sin(th))), rho)), mul(ax, hgt));
    const nrm = norm(add(ax, mul(add(mul(e1, Math.cos(th)), mul(e2, Math.sin(th))), 0.9 * f)));
    let c = mixc(disc.dark, disc.light, smooth(0.15, 1, f) * (0.7 + 0.3 * hash2(i % 13, i % 8)));
    if (disc.ring && f > (disc.ringFrom ?? 0.6) && hash2(i, 3) < 0.7) c = scale3(disc.ring, 0.8 + 0.3 * hash2(i, 5));
    P.add(p, nrm, c, 0.12, 0.04);
  }
}
