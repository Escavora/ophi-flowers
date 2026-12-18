/** Turns a bouquet preset into one GPU-ready buffer: positions, normals, colours and the per-point assembly animation. */
import { bfPath } from '../butterfly.js';
import { Points } from './points.js';
import { randn, reseed, rand, rrange } from '../math.js';

export function buildScene(preset) {
  reseed(preset.seed);                                   // same bouquet every time, whatever was built before
  const P = new Points(), flowers = [];
  preset.build(P, flowers);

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
