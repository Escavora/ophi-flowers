/** Bouquet 5: blush peonies and sunflowers with craspedia, baby's breath and eucalyptus in soft linen paper.
 *  There is no reference photo for this one; the composition is our own. */
import { DOME_C, DOME_R } from '../config.js';
import { buildDaisy } from '../geometry/daisy.js';
import { buildEucalyptus } from '../geometry/eucalyptus.js';
import { buildGypsophila } from '../geometry/gypsophila.js';
import { buildBow, buildPaper } from '../geometry/paper.js';
import { buildPom } from '../geometry/pom.js';
import { buildRuffled } from '../geometry/ruffled.js';
import { addTube } from '../geometry/points.js';
import { TAU, add, fibSphere, hex, madd, mul, norm, randn, rrange, scale3 } from '../math.js';
import { addFlower, domeSlots, fillShell, scatterLeaves } from './common.js';

const PAPER = {                                                          // soft linen with a sage ribbon
  dark: hex('#b4a48c'), light: hex('#ece2d0'), ribbon: scale3(hex('#7a9a70'), 1.2), ribbonGloss: 0.5, paperGloss: 0.12,
  corners: 6, turn: 0.1, amp: 0.12, crinkle: 0.03,
};
const PEONY = { petals: 34, span: [1.7, 0.95], lean: [4, 66], ruffle: 6, amp: 0.12, flat: 0.55 };
const PEONY_PAL = [[hex('#a8506e'), hex('#e8a8c0')], [hex('#c08498'), hex('#e8c0cc')], [hex('#b0486c'), hex('#e290b2')]];
const SUNFLOWER = { rays: 21, rows: 2, length: 0.95, width: 0.13, lift: 0.08, droop: 0.25, base: hex('#b87a0c'), tip: hex('#e0a818'),
  disc: { r: 0.4, h: 0.2, dark: hex('#3c2610'), light: hex('#7a5624'), ring: hex('#d09a30'), ringFrom: 0.75 } };
const CRASPEDIA = { pal: [hex('#c89a0c'), hex('#f2cc2c')], spike: 0.05, gloss: 0.1 };
const STEM = hex('#5c7a48');

function build(P, flowers) {
  buildPaper(P, PAPER); buildBow(P, PAPER);
  for (const { i, d, origin } of domeSlots(12, 80)) {
    const spin = rrange(0, TAU);
    if (i % 4 === 1) {
      const size = rrange(0.84, 0.94); addFlower(flowers, origin, d, size, 1.2, 'Bunga matahari'); buildDaisy(P, origin, d, spin, size, SUNFLOWER);
    } else {
      const size = rrange(0.62, 0.7); addFlower(flowers, origin, d, size, 0.95, 'Peony');
      buildRuffled(P, origin, d, spin, size, { ...PEONY, pal: PEONY_PAL[i % 3] });
    }
  }
  fibSphere(80).forEach((d, k) => {                                                      // craspedia, baby's breath, eucalyptus in the gaps
    if (d[1] < Math.cos(84 * Math.PI / 180)) return;
    const base = add(DOME_C, mul(d, DOME_R * 0.78)), dir = norm(add(d, [0.25 * randn(), 0.3, 0.25 * randn()]));
    if (k % 4 === 0) {
      const o = madd(add(DOME_C, mul(d, DOME_R)), d, rrange(0.15, 0.4)), path = [];
      addFlower(flowers, o, d, 0.12, 1.1, 'Craspedia', 0); buildPom(P, o, d, 0.12, CRASPEDIA);
      for (let s = 0; s < 14; s++) path.push(madd(o, d, -0.5 * s / 13));
      addTube(P, path, 0.01, 3, STEM, 0.1);
    } else if (k % 4 === 1) buildGypsophila(P, base, dir, rrange(0.5, 0.9));
    else if (k % 4 === 2) buildEucalyptus(P, base, dir, rrange(0.9, 1.3));
  });
  scatterLeaves(P, 20);
  fillShell(P, hex('#4a3a34'), hex('#3a4c2c'));
}

export default {
  id: 'peony-sun',
  name: 'Peony Sun',
  about: 'Peony, bunga matahari, craspedia, dan baby\'s breath',
  seed: 51,
  frame: { target: [0, 0.3, 0], w: 6.4, h: 10.3 },
  build,
};
