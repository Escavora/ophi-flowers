/** Baby's breath: a branching twig carrying tiny white blossoms. */
import { SPACING } from '../config.js';
import { addTube } from './points.js';
import { add, fibSphere, hex, madd, mul, norm, rand, randn, rrange, sub } from '../math.js';

export const BABYS_BREATH = { stem: hex('#47604a'), white: hex('#f6f2e8'), cream: hex('#d8d0b8'), radius: 0.03 };
const BLOSSOM = fibSphere(7);

function blossom(P, c, look) {
  for (const h of BLOSSOM) P.add(madd(c, h, look.radius), h, rand() < 0.2 ? look.cream : look.white, 0.1, 0.3);
}

/** `depth` 0 is the main twig; it forks into thinner twigs twice, and every twig ends in blossoms. */
export function buildGypsophila(P, base, dir, length, look = BABYS_BREATH, depth = 0) {
  const n = Math.max(4, Math.floor(length / (SPACING * 1.2))), step = length / (n - 1), path = [base];
  let d = norm(dir);
  for (let i = 1; i < n; i++) {
    d = norm(add(d, [0.10 * randn(), 0.06 * randn(), 0.10 * randn()]));
    path.push(madd(path[i - 1], d, step));
  }
  addTube(P, path, 0.006, 3, look.stem, 0.05);
  for (let i = 3; i < n; i += 3) blossom(P, add(path[i], [0.02 * randn(), 0.02 * randn(), 0.02 * randn()]), look);
  blossom(P, path[n - 1], look);
  if (depth < 2) {
    const kids = depth === 0 ? 4 : 3;
    for (let k = 0; k < kids; k++) {
      const at = Math.min(n - 2, Math.floor((0.3 + 0.65 * (k + rand() * 0.7) / kids) * (n - 1)));
      const along = norm(sub(path[at + 1], path[at])), side = norm([randn(), randn(), randn()]);
      buildGypsophila(P, path[at], add(along, mul(side, 0.9)), length * rrange(0.45, 0.65), look, depth + 1);
    }
  }
}
