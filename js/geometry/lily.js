/** Lily: recurved tepals, speckles, stamens. `pal` and `shape` default to the Stargazer. */
import { DENSITY, LILY_PAL, LILY_SHAPE, SPACING } from '../config.js';
import { addEllipsoid, addSheet, addTube } from './points.js';
import { TAU, add, cumint, flowerFrame, hash2, linspace, mixc, mul, rand, randn, rrange, scale3, smooth, sub } from '../math.js';

export function buildLily(P, origin, axis, spin, size, pal = LILY_PAL, shape = LILY_SHAPE) {
  const { wOuter, wInner, rise, recurve, spots } = shape;
  const [e1, e2, ax] = flowerFrame(axis, spin);
  for (let k = 0; k < 6; k++) {
    const inner = k % 2, phi = k * TAU / 6 + 0.08 * randn();
    const rh = add(mul(e1, Math.cos(phi)), mul(e2, Math.sin(phi)));      // radial direction
    const wh = add(mul(e1, -Math.sin(phi)), mul(e2, Math.cos(phi)));     // across the tepal
    const wmax = size * (inner ? wInner : wOuter);
    const ns = Math.floor(1.4 * size / SPACING * DENSITY) + 2, nu = Math.floor(2 * wmax / SPACING * DENSITY) + 3;
    const s = linspace(0.02, 1, ns), tilt = rrange(-8, 8);
    const alpha = s.map(v => (rise + tilt + recurve * Math.pow(v, 1.25)) * Math.PI / 180);       // rises, then recurves
    const ca = cumint(alpha.map(Math.cos), s), cr = cumint(alpha.map(Math.sin), s);
    const G = new Float64Array(ns * nu * 3), C = new Float32Array(ns * nu * 3);
    for (let i = 0; i < ns; i++) {
      const centre = add(origin, add(mul(ax, 1.15 * size * ca[i]), mul(rh, 1.15 * size * cr[i])));
      const width = wmax * Math.pow(Math.sin(Math.PI * Math.pow(s[i], 0.8)), 0.7);                  // lance shape
      const face = sub(mul(ax, Math.sin(alpha[i])), mul(rh, Math.cos(alpha[i])));
      for (let j = 0; j < nu; j++) {
        const u = -1 + 2 * j / (nu - 1), au = Math.abs(u), S = s[i];
        const cup = 0.20 * width * u * u + 0.02 * size * Math.sin(16 * S + k) * u * u;
        const p = add(add(centre, mul(wh, width * u)), mul(face, cup));
        let col = mixc(pal.pink, pal.pale, smooth(0.55, 1, au) * 0.85);
        col = mixc(col, pal.pale, smooth(0.88, 1, S) * 0.35);
        const rib = (1 - smooth(0, 0.22, au)) * smooth(0.08, 0.25, S) * (1 - smooth(0.7, 0.95, S));
        col = mixc(col, pal.deep, rib * 0.8);
        if (hash2(Math.floor(S * 28), Math.floor(u * 8 + 8) + k * 11) < spots && S > 0.14 && S < 0.68 && au < 0.78) col = pal.spot;   // speckles
        col = mixc(col, mixc(pal.throat, pal.star, smooth(0, 0.15, S)), 1 - smooth(0.05, 0.30, S));
        col = scale3(col, 0.75 + 0.25 * smooth(0, 0.4, S));
        const o = (i * nu + j) * 3; G.set(p, o); C.set(col, o);
      }
    }
    addSheet(P, G, C, ns, nu, 0.5, 0.07);
  }
  for (let m = 0; m < 6; m++) {                                          // stamens
    const phi = m * TAU / 6 + 0.5, rh = add(mul(e1, Math.cos(phi)), mul(e2, Math.sin(phi))), n = Math.floor(0.9 * size / SPACING) + 3;
    const wob = 0.85 + 0.3 * rand(), path = [];
    for (let i = 0; i < n; i++) {
      const s = i / (n - 1);
      path.push(add(origin, add(mul(ax, 0.08 * size + 0.78 * size * s * (1 - 0.25 * s)), mul(rh, 0.04 * size + 0.36 * size * Math.pow(s, 1.8) * wob))));
    }
    addTube(P, path, 0.012 * size, 4, pal.filament, 0.1);
    addEllipsoid(P, path[n - 1], sub(path[n - 1], path[n - 4]), 0.11 * size, 0.034 * size, 70, () => rand() < 0.25 ? pal.antherDk : pal.anther, 0.2);
  }
  const ph = rrange(0, TAU), rh = add(mul(e1, Math.cos(ph)), mul(e2, Math.sin(ph))), n = Math.floor(size / SPACING) + 3, path = [];
  for (let i = 0; i < n; i++) { const s = i / (n - 1); path.push(add(origin, add(mul(ax, 0.1 * size + 0.95 * size * s), mul(rh, 0.22 * size * s * s)))); }
  addTube(P, path, 0.017 * size, 5, pal.throat, 0.1);
  addEllipsoid(P, path[n - 1], sub(path[n - 1], path[n - 3]), 0.05 * size, 0.045 * size, 50, () => pal.stigma, 0.2);
}
