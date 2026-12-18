/** Bouquet 1: purple tulips, cream gerberas, pink spray roses and chrysanthemums in frosted grey wrap. */
import { buildDaisy } from '../geometry/daisy.js';
import { buildPaper } from '../geometry/paper.js';
import { buildPom } from '../geometry/pom.js';
import { buildRose } from '../geometry/rose.js';
import { buildTulip } from '../geometry/tulip.js';
import { TAU, hex, rrange } from '../math.js';
import { addFlower, domeSlots, fillShell, scatterLeaves } from './common.js';

const PAPER = {                                                          // frosted plastic: pale grey, with some points dropped so it looks see-through
  dark: hex('#6c6872'), light: hex('#aca8b2'), ribbon: null, paperGloss: 0.5, corners: 5, turn: 0.1, amp: 0.2, crinkle: 0.03, keep: 0.6,
};
const GERBERA = { rays: 40, rows: 2, length: 0.95, width: 0.075, lift: 0.1, droop: 0.15, base: hex('#a69660'), tip: hex('#cfc296'),
  disc: { r: 0.22, h: 0.09, dark: hex('#4a3a10'), light: hex('#b8962c'), ring: hex('#d6bc48'), ringFrom: 0.5 } };
const MUM_DAISY = { rays: 26, rows: 2, length: 0.8, width: 0.05, lift: 0.12, droop: 0.2, base: hex('#5a1050'), tip: hex('#b0309a'),
  disc: { r: 0.17, h: 0.07, dark: hex('#b08a10'), light: hex('#e8c020') } };
const WHITE_DAISY = { rays: 14, rows: 1, length: 0.85, width: 0.085, lift: 0.1, droop: 0.2, base: hex('#bcbcb0'), tip: hex('#e2e2d6'),
  disc: { r: 0.25, h: 0.1, dark: hex('#c8a010'), light: hex('#f0cc30') } };
const ROSE_PINK = [hex('#8a3a5c'), hex('#e8a0c0')], MUM_BUTTON = { pal: [hex('#7a3a86'), hex('#c890d0')], half: 1 };
const TULIP = { pal: [hex('#501a64'), hex('#9a58ac')], open: 0.14 };

const KINDS = ['rose', 'mum', 'daisyMum', 'rose', 'white', 'tulip', 'mum', 'white', 'rose'];

function build(P, flowers) {
  buildPaper(P, PAPER);
  for (const { i, d, origin } of domeSlots(60, 84)) {
    const spin = rrange(0, TAU), kind = i % 7 === 3 ? 'gerbera' : KINDS[i % KINDS.length];
    if (kind === 'gerbera') {
      const size = rrange(0.72, 0.82); addFlower(flowers, origin, d, size, 1.15, 'Gerbera krem');
      buildDaisy(P, origin, d, spin, size, GERBERA);
    } else if (kind === 'tulip') {
      const size = rrange(0.68, 0.8); addFlower(flowers, origin, d, size, 0.5, 'Tulip ungu', 0.5);
      buildTulip(P, origin, d, spin, size, TULIP);
    } else if (kind === 'rose') {
      const size = rrange(0.30, 0.38); addFlower(flowers, origin, d, size, 0.7, 'Mawar mini pink', 0.2);
      buildRose(P, origin, d, spin, size, ROSE_PINK);
    } else if (kind === 'mum') {
      const size = rrange(0.18, 0.22); addFlower(flowers, origin, d, size, 1.0, 'Krisan ungu', 0);
      buildPom(P, origin, d, size, MUM_BUTTON);
    } else if (kind === 'daisyMum') {
      const size = rrange(0.32, 0.38); addFlower(flowers, origin, d, size, 1.0, 'Krisan magenta');
      buildDaisy(P, origin, d, spin, size, MUM_DAISY);
    } else {
      const size = rrange(0.26, 0.32); addFlower(flowers, origin, d, size, 1.0, 'Krisan putih');
      buildDaisy(P, origin, d, spin, size, WHITE_DAISY);
    }
  }
  scatterLeaves(P, 30);
  fillShell(P, hex('#2a0f2c'), hex('#22382a'));
}

export default {
  id: 'plum-meadow',
  name: 'Plum Meadow',
  about: 'Tulip, gerbera, mawar mini, dan krisan',
  seed: 21,
  frame: { target: [0, 0.3, 0], w: 6.4, h: 10.3 },
  build,
};
