/** Assembles the whole bouquet and the per-point animation data. */
import { bfPath } from '../butterfly.js';
import { DOME_C, DOME_R, ROSES } from '../config.js';
import { buildLeaf } from './leaf.js';
import { buildLily } from './lily.js';
import { buildBow, buildPaper } from './paper.js';
import { Points } from './points.js';
import { buildRose } from './rose.js';
import { GOLDEN, TAU, add, cross, fibSphere, hex, madd, mul, norm, rand, randn, rrange } from '../math.js';

export function buildScene() {
  const P = new Points(), flowers = [];
  buildPaper(P); buildBow(P);

  const nFl = 48, thetaMax = 86 * Math.PI / 180;
  for (let i = 0; i < nFl; i++) {
    const cth = 1 - (i + 0.5) / nFl * (1 - Math.cos(thetaMax)), sth = Math.sqrt(1 - cth * cth), ph = i * GOLDEN;
    const d = norm(add([sth * Math.cos(ph), cth, sth * Math.sin(ph)], [0.10 * randn(), 0.10 * randn(), 0.10 * randn()]));
    const origin = add(DOME_C, mul(d, DOME_R)), spin = rrange(0, TAU);
    if (i % 4 === 1) {
      const size = rrange(0.95, 1.08);
      flowers.push({ c: madd(origin, d, 0.25 * size), d, size, r: 1.0, name: "Lily 'Stargazer'", lily: true });
      buildLily(P, origin, d, spin, size);
    } else {
      const r = rand(), idx = r < 0.5 ? 0 : r < 0.78 ? 1 : 2, size = rrange(0.50, 0.58);
      flowers.push({ c: madd(origin, d, 0.2 * size), d, size, r: 0.62, name: ROSES[idx].name, lily: false });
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

  // per-point animation data: birth time (bottom first), flight time, start position near the butterfly
  const N = P.n; let y0 = 1e9, y1 = -1e9;
  for (let i = 0; i < N; i++) { const y = P.pos[i * 3 + 1]; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  const STRIDE = 19, buf = new Float32Array(N * STRIDE);
  for (let i = 0; i < N; i++) {
    const o = i * STRIDE, j = i * 3, rank = (P.pos[j + 1] - y0) / (y1 - y0);
    const birth = 0.30 + 3.5 * Math.pow(rank, 0.95) + rand() * 0.4, dur = rrange(0.7, 1.4), b = bfPath(birth);
    buf.set([P.pos[j], P.pos[j + 1], P.pos[j + 2], P.nrm[j], P.nrm[j + 1], P.nrm[j + 2], P.col[j], P.col[j + 1], P.col[j + 2],
      P.gloss[i], P.spark[i],
      b[0] + 0.35 * randn(), b[1] + 0.35 * randn(), b[2] + 0.25 * randn(),         // start: near the butterfly
      0.5 * randn(), 0.5 * randn(), 0.5 * randn(),                                 // bulge: sideways scatter in flight
      birth, dur], o);
  }
  return { buf, N, STRIDE, flowers };
}
