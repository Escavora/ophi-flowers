/** Bouquet 0: pink Stargazer lilies and roses in pink wrapping paper. */
import { DOME_C, DOME_R, ROSES } from '../config.js';
import { buildLeaf } from '../geometry/leaf.js';
import { buildLily } from '../geometry/lily.js';
import { buildBow, buildPaper } from '../geometry/paper.js';
import { buildRose } from '../geometry/rose.js';
import { GOLDEN, TAU, add, cross, fibSphere, hex, madd, mul, norm, rand, randn, rrange } from '../math.js';

function build(P, flowers) {
  buildPaper(P); buildBow(P);

  const nFl = 48, thetaMax = 86 * Math.PI / 180;
  for (let i = 0; i < nFl; i++) {
    const cth = 1 - (i + 0.5) / nFl * (1 - Math.cos(thetaMax)), sth = Math.sqrt(1 - cth * cth), ph = i * GOLDEN;
    const d = norm(add([sth * Math.cos(ph), cth, sth * Math.sin(ph)], [0.10 * randn(), 0.10 * randn(), 0.10 * randn()]));
    const origin = add(DOME_C, mul(d, DOME_R)), spin = rrange(0, TAU);
    if (i % 4 === 1) {
      const size = rrange(0.95, 1.08);
      flowers.push({ c: madd(origin, d, 0.25 * size), d, size, r: 1.0, name: "Lily 'Stargazer'" });
      buildLily(P, origin, d, spin, size);
    } else {
      const r = rand(), idx = r < 0.5 ? 0 : r < 0.78 ? 1 : 2, size = rrange(0.50, 0.58);
      flowers.push({ c: madd(origin, d, 0.2 * size), d, size, r: 0.62, name: ROSES[idx].name });
      buildRose(P, origin, d, spin, size, ROSES[idx].pal);
    }
  }
  for (let i = 0; i < 34; i++) {                                         // leaves between the flowers
    const cth = 1 - (i + 0.5) / 34 * (1 - Math.cos(88 * Math.PI / 180)), sth = Math.sqrt(1 - cth * cth), ph = i * GOLDEN * 1.7 + 0.4;
    const d = [sth * Math.cos(ph), cth, sth * Math.sin(ph)], tang = norm(cross(d, [0, 1, 0]).map(v => v + 1e-4));
    buildLeaf(P, add(DOME_C, mul(d, DOME_R * 0.97)), norm(add(d, mul(tang, 0.7))), rrange(0.55, 0.8));
  }
  const dark = hex('#4a1c2c'), green = hex('#1f3d26');                   // filler so no gaps show black
  for (const d of fibSphere(Math.floor(2 * Math.PI * DOME_R * DOME_R / 0.0025 * 0.5))) {
    if (d[1] > Math.cos(92 * Math.PI / 180)) P.add(add(DOME_C, mul(d, DOME_R * 0.93)), d, rand() < 0.35 ? green : dark, 0, 0);
  }
}

export default {
  id: 'stargazer',
  name: 'Stargazer',
  about: "Lily 'Stargazer' dan mawar",
  seed: 7,
  frame: { target: [0, 0.3, 0], w: 6.4, h: 10.3 },   // where the camera looks, and the world size that must fit the screen
  build,
};
