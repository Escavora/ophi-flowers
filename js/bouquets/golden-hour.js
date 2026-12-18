/** Bouquet 4: cream and orange garden roses, helenium, heliopsis, gomphrena and daisies in crinkled kraft paper. */
import { DOME_C, DOME_R } from '../config.js';
import { buildDaisy } from '../geometry/daisy.js';
import { buildGypsophila } from '../geometry/gypsophila.js';
import { buildPaper } from '../geometry/paper.js';
import { buildPom } from '../geometry/pom.js';
import { buildRose } from '../geometry/rose.js';
import { TAU, add, fibSphere, hex, madd, mul, norm, randn, rrange } from '../math.js';
import { addFlower, domeSlots, fillShell } from './common.js';

const PAPER = {                                                          // crinkled kraft with a pale, torn rim and a raffia band
  dark: hex('#7a5436'), light: hex('#c4966a'), ribbon: hex('#cdb286'), ribbonGloss: 0.05, paperGloss: 0.06,
  corners: 7, turn: 0.2, amp: 0.22, crinkle: 0.07, tear: 1, jagged: 1.8, edge: { color: hex('#d6cdb8'), from: 0.9 },
};
const ROSE_CREAM = [hex('#a88a62'), hex('#d8c49e')], ROSE_ORANGE = [hex('#c0540e'), hex('#f2a040')];
const GOMPHRENA = { pal: [hex('#c4380a'), hex('#f07820')], spike: 0.35 };
const daisy = (o) => ({ rows: 1, lift: 0.08, droop: 0.25, ...o });
const HELENIUM = daisy({ rays: 14, length: 0.85, width: 0.085, droop: 0.4, base: hex('#a02010'), tip: hex('#e89818'),
  disc: { r: 0.3, h: 0.28, dark: hex('#5a3010'), light: hex('#a85a18') } });
const HELIOPSIS = daisy({ rays: 16, length: 0.85, width: 0.075, base: hex('#d89010'), tip: hex('#f4c828'),
  disc: { r: 0.22, h: 0.1, dark: hex('#44541a'), light: hex('#7a8a2a') } });
const WHITE_DAISY = daisy({ rays: 13, length: 0.85, width: 0.085, base: hex('#bcbcb0'), tip: hex('#e2e2d6'),
  disc: { r: 0.25, h: 0.1, dark: hex('#c8a010'), light: hex('#f0cc30') } });
const FIVE_PETAL = daisy({ rays: 5, length: 0.55, width: 0.2, lift: 0.05, droop: 0.1, base: hex('#d4d0c0'), tip: hex('#eeece0'),
  disc: { r: 0.12, h: 0.06, dark: hex('#d8a810'), light: hex('#f0cc30') } });
const WAX = { stem: hex('#5d6a30'), white: hex('#e87a18'), cream: hex('#c85410'), radius: 0.03 };
const THLASPI = { stem: hex('#6a8a45'), white: hex('#a8c870'), cream: hex('#7aa050'), radius: 0.02 };

const KINDS = ['roseO', 'gomphrena', 'helenium', 'heliopsis', 'white', 'gomphrena', 'five', 'heliopsis', 'white', 'helenium'];

function build(P, flowers) {
  buildPaper(P, PAPER);
  for (const { i, d, origin } of domeSlots(76, 86)) {
    const spin = rrange(0, TAU), kind = i % 9 === 1 ? 'roseC' : KINDS[i % KINDS.length];
    if (kind === 'roseC') {
      const size = rrange(0.55, 0.65); addFlower(flowers, origin, d, size, 0.75, 'Mawar taman krem'); buildRose(P, origin, d, spin, size, ROSE_CREAM);
    } else if (kind === 'roseO') {
      const size = rrange(0.4, 0.46); addFlower(flowers, origin, d, size, 0.75, 'Mawar oranye'); buildRose(P, origin, d, spin, size, ROSE_ORANGE);
    } else if (kind === 'gomphrena') {
      const size = rrange(0.17, 0.2), o = madd(origin, d, 0.1); addFlower(flowers, o, d, size, 1.1, 'Gomphrena', 0); buildPom(P, o, d, size, GOMPHRENA);
    } else if (kind === 'helenium') {
      const size = rrange(0.46, 0.54); addFlower(flowers, origin, d, size, 1.0, 'Helenium'); buildDaisy(P, origin, d, spin, size, HELENIUM);
    } else if (kind === 'heliopsis') {
      const size = rrange(0.42, 0.5); addFlower(flowers, origin, d, size, 1.0, 'Heliopsis'); buildDaisy(P, origin, d, spin, size, HELIOPSIS);
    } else if (kind === 'five') {
      const size = rrange(0.38, 0.44); addFlower(flowers, origin, d, size, 0.75, 'Bunga putih'); buildDaisy(P, origin, d, spin, size, FIVE_PETAL);
    } else {
      const size = rrange(0.3, 0.36); addFlower(flowers, origin, d, size, 1.0, 'Daisy putih'); buildDaisy(P, origin, d, spin, size, WHITE_DAISY);
    }
  }
  fibSphere(64).forEach((d, k) => {                                                      // airy green sprigs and orange wax flower
    if (d[1] < Math.cos(82 * Math.PI / 180) || k % 2) return;
    const dir = norm(add(d, [0.25 * randn(), 0.35, 0.25 * randn()])), base = add(DOME_C, mul(d, DOME_R * 0.8));
    if (k % 6 === 0) buildGypsophila(P, base, dir, rrange(0.4, 0.65), WAX); else buildGypsophila(P, base, dir, rrange(0.7, 1.1), THLASPI);
  });
  fillShell(P, hex('#5a4220'), hex('#4a5a24'));
}

export default {
  id: 'golden-hour',
  name: 'Golden Hour',
  about: 'Mawar taman, helenium, gomphrena, dan daisy',
  seed: 41,
  frame: { target: [0, 0.3, 0], w: 6.4, h: 10.3 },
  build,
};
