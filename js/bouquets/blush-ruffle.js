/** Bouquet 2: blush and cream gerberas, ruffled carnations, garden roses and lisianthus with eucalyptus, in pleated white wrap. */
import { DOME_C, DOME_R } from '../config.js';
import { buildDaisy } from '../geometry/daisy.js';
import { buildEucalyptus } from '../geometry/eucalyptus.js';
import { buildGypsophila } from '../geometry/gypsophila.js';
import { buildPaper } from '../geometry/paper.js';
import { buildRose } from '../geometry/rose.js';
import { buildRuffled } from '../geometry/ruffled.js';
import { TAU, add, fibSphere, hex, mul, norm, randn, rrange } from '../math.js';
import { addFlower, domeSlots, fillShell, scatterLeaves } from './common.js';

const PAPER = {                                                          // pleated, slightly see-through white with a scalloped rim
  dark: hex('#96909a'), light: hex('#d2ccd0'), ribbon: null, paperGloss: 0.2, corners: 16, turn: 0, amp: 0.1, crinkle: 0.02, jagged: 1.6, keep: 0.8,
};
const gerbera = (base, tip, d) => ({ rays: 40, rows: 2, length: 0.95, width: 0.078, lift: 0.1, droop: 0.15, base: hex(base), tip: hex(tip), disc: d });
const GERBERA_CREAM = gerbera('#b6a76e', '#d8cc9e', { r: 0.2, h: 0.08, dark: hex('#2e2212'), light: hex('#7a5a20'), ring: hex('#a08a38'), ringFrom: 0.5 });
const GERBERA_PINK = gerbera('#c26886', '#e8a2ba', { r: 0.2, h: 0.08, dark: hex('#5a1a38'), light: hex('#a04864'), ring: hex('#c07088'), ringFrom: 0.5 });
const GERBERA_SPIDER = { rays: 20, rows: 1, length: 1.35, width: 0.036, lift: 0.18, droop: 0.4, base: hex('#cf7a8a'), tip: hex('#eaa8b4'),
  disc: { r: 0.16, h: 0.07, dark: hex('#6a2a38'), light: hex('#a04a58') } };
const CARNATION = { petals: 40, span: [1.2, 0.7], lean: [6, 62], ruffle: 16, amp: 0.09, flat: 0.6 };
const CARNATION_PAL = [[hex('#d49a82'), hex('#f2cdb8')], [hex('#d0c4a8'), hex('#eee4d0')], [hex('#cc6c90'), hex('#f4a4c2')]];
const ROSE_GARDEN = [[hex('#c0ae82'), hex('#e6d8b2')], [hex('#d09878'), hex('#eec0a0')]];
const LISIANTHUS = [hex('#8aa470'), hex('#dce8c8')];
const WAX = { stem: hex('#5d6e48'), white: hex('#e8a0b0'), cream: hex('#c06c88'), radius: 0.028 };

function build(P, flowers) {
  buildPaper(P, PAPER);
  for (const { i, d, origin } of domeSlots(38, 84)) {
    const spin = rrange(0, TAU), slot = i % 9, k = Math.floor(i / 9);
    if (slot === 2) {
      const size = rrange(0.62, 0.7); addFlower(flowers, origin, d, size, 1.15, 'Gerbera krem'); buildDaisy(P, origin, d, spin, size, GERBERA_CREAM);
    } else if (slot === 5) {
      const size = rrange(0.7, 0.8); addFlower(flowers, origin, d, size, 1.15, 'Gerbera pink'); buildDaisy(P, origin, d, spin, size, GERBERA_PINK);
    } else if (slot === 8) {
      const size = rrange(0.5, 0.58); addFlower(flowers, origin, d, size, 1.5, 'Gerbera kelopak ramping'); buildDaisy(P, origin, d, spin, size, GERBERA_SPIDER);
    } else if (slot % 3 === 0) {
      const size = rrange(0.48, 0.56); addFlower(flowers, origin, d, size, 0.85, 'Anyelir');
      buildRuffled(P, origin, d, spin, size, { ...CARNATION, pal: CARNATION_PAL[(slot + k) % 3] });
    } else if (slot === 1 || slot === 4) {
      const size = rrange(0.42, 0.5); addFlower(flowers, origin, d, size, 0.7, 'Mawar');
      buildRose(P, origin, d, spin, size, ROSE_GARDEN[(i + k) % 2]);
    } else if (slot === 7) {
      const size = rrange(0.36, 0.42); addFlower(flowers, origin, d, size, 0.75, 'Lisianthus'); buildRose(P, origin, d, spin, size, LISIANTHUS);
    }
  }
  scatterLeaves(P, 24);
  for (const d of fibSphere(44)) {                                                       // eucalyptus and wax flower between the blooms
    if (d[1] < Math.cos(80 * Math.PI / 180)) continue;
    const dir = norm(add(d, [0.3 * randn(), 0.25, 0.3 * randn()])), base = add(DOME_C, mul(d, DOME_R * 0.78));
    if (Math.abs(d[0] * 7 + d[2] * 3) % 2 < 1) buildEucalyptus(P, base, dir, rrange(0.9, 1.3)); else buildGypsophila(P, base, dir, rrange(0.4, 0.7), WAX);
  }
  fillShell(P, hex('#3a2630'), hex('#26382a'));
}

export default {
  id: 'blush-ruffle',
  name: 'Blush Ruffle',
  about: 'Gerbera, anyelir, mawar, dan eukaliptus',
  seed: 31,
  frame: { target: [0, 0.3, 0], w: 6.4, h: 10.3 },
  build,
};
