/** Bouquet 3: deep burgundy lilies and buds, baby's breath and eucalyptus, in charcoal paper with a plum satin bow. */
import { DOME_C, DOME_R } from '../config.js';
import { buildBud } from '../geometry/bud.js';
import { buildEucalyptus } from '../geometry/eucalyptus.js';
import { buildGypsophila } from '../geometry/gypsophila.js';
import { buildLily } from '../geometry/lily.js';
import { buildBow, buildPaper } from '../geometry/paper.js';
import { GOLDEN, TAU, add, dot, fibSphere, hex, madd, mul, norm, rand, randn, rrange, scale3 } from '../math.js';

const LILY = {
  pink: hex('#5e112a'), pale: hex('#8e2644'), deep: hex('#3a0a1a'), spot: hex('#1a0409'), star: hex('#4a1a20'), throat: hex('#2a0b11'),
  filament: hex('#8a3a3c'), anther: hex('#5c1c1a'), antherDk: hex('#2e0a0c'), stigma: hex('#a04c5c'),
};
const SHAPE = { wOuter: 0.22, wInner: 0.27, rise: 30, recurve: 48, spots: 0.14 };       // narrower tepals, opened flatter than a Stargazer
const PAPER = {                                                                       // charcoal, not black: black would vanish on the black page
  dark: hex('#26242a'), light: hex('#4b4852'), ribbon: scale3(hex('#7a2c55'), 1.25), ribbonGloss: 0.7, paperGloss: 0.45,
  corners: 5, turn: 0.3, amp: 0.16,
};
const dirAt = (theta, phi) => [Math.sin(theta) * Math.cos(phi), Math.cos(theta), Math.sin(theta) * Math.sin(phi)];

function build(P, flowers) {
  buildPaper(P, PAPER); buildBow(P, PAPER);

  const nLily = 8, thetaMax = 66 * Math.PI / 180, lilyDirs = [];
  for (let i = 0; i < nLily; i++) {                                                  // open lilies, spread over the dome
    const cth = 1 - (i + 0.5) / nLily * (1 - Math.cos(thetaMax)), sth = Math.sqrt(1 - cth * cth), ph = i * GOLDEN + 0.9;
    const d = norm(add([sth * Math.cos(ph), cth, sth * Math.sin(ph)], [0.08 * randn(), 0.08 * randn(), 0.08 * randn()]));
    const origin = add(DOME_C, mul(d, DOME_R)), size = rrange(1.3, 1.55);
    lilyDirs.push(d);
    flowers.push({ c: madd(origin, d, 0.25 * size), d, size, r: 1.0, name: 'Lily burgundy' });
    buildLily(P, origin, d, rrange(0, TAU), size, LILY, SHAPE);
  }
  for (let k = 0; k < 4; k++) {                                                      // buds standing up between them
    const d = dirAt((46 + 22 * rand()) * Math.PI / 180, k * TAU / 4 + 0.6 + 0.3 * randn());
    const origin = add(DOME_C, mul(d, DOME_R * 0.95)), axis = norm(add(d, [0, 0.55, 0])), length = rrange(0.95, 1.25);
    flowers.push({ c: madd(origin, axis, 0.5 * length), d: axis, size: 0.6, r: 0.45, name: 'Kuncup lily' });
    buildBud(P, origin, axis, rrange(0, TAU), length, rrange(0.16, 0.2));
  }
  const inGap = (d, gap) => lilyDirs.every(l => dot(l, d) < Math.cos(gap));              // greenery peeks out between the lilies, not over their faces
  for (const d of fibSphere(130)) {                                                  // baby's breath
    if (d[1] < Math.cos(82 * Math.PI / 180) || !inGap(d, 0.40)) continue;
    const dir = norm(add(d, [0.25 * randn(), 0.35, 0.25 * randn()]));
    buildGypsophila(P, add(DOME_C, mul(d, DOME_R * 0.75)), dir, rrange(0.5, 0.95));
  }
  for (const d of fibSphere(44)) {                                                   // eucalyptus
    if (d[1] < Math.cos(82 * Math.PI / 180) || !inGap(d, 0.30)) continue;
    const dir = norm(add(d, [0.3 * randn(), 0.25, 0.3 * randn()]));
    buildEucalyptus(P, add(DOME_C, mul(d, DOME_R * 0.75)), dir, rrange(0.9, 1.4));
  }
  const dark = hex('#0f1a14'), green = hex('#1d3324');                              // filler so no gaps show black
  for (const d of fibSphere(Math.floor(2 * Math.PI * DOME_R * DOME_R / 0.0025 * 0.5))) {
    if (d[1] > Math.cos(92 * Math.PI / 180)) P.add(add(DOME_C, mul(d, DOME_R * 0.93)), d, rand() < 0.35 ? green : dark, 0, 0);
  }
}

export default {
  id: 'midnight-lily',
  name: 'Midnight Lily',
  about: "Lily burgundy, baby's breath, eukaliptus",
  seed: 11,
  frame: { target: [0, 0.3, 0], w: 7.4, h: 10.3 },
  build,
};
