/** Butterfly: intro flight path, wing sprite and flight physics. */
import { PERSP, SPACING } from './config.js';
import { TAU, add, clamp, dot, fibSphere, hash2, hex, len, madd, matTVec, mixc, mul, scale3, smooth, sub } from './math.js';
import { state } from './state.js';

const BF_KEYS = [
  [0.0, [-3.9, -0.6, 1.0]], [1.5, [-2.6, -1.0, 1.2]], [3.0, [1.2, 0.0, 1.5]],
  [4.5, [0.5, 2.8, 1.5]], [6.0, [0.2, 2.6, 1.4]], [7.5, [1.8, 3.9, 1.2]],
];
export const INTRO_END = 6.0;
export function bfPath(t) {                                                  // Catmull-Rom through the keys
  const K = BF_KEYS, n = K.length;
  let i = 0; while (i < n - 2 && t >= K[i + 1][0]) i++;
  const u = clamp((t - K[i][0]) / (K[i + 1][0] - K[i][0]), 0, 1);
  const p0 = K[Math.max(i - 1, 0)][1], p1 = K[i][1], p2 = K[i + 1][1], p3 = K[Math.min(i + 2, n - 1)][1];
  return [0, 1, 2].map(c => 0.5 * (2 * p1[c] + (-p0[c] + p2[c]) * u + (2 * p0[c] - 5 * p1[c] + 4 * p2[c] - p3[c]) * u * u
    + (-p0[c] + 3 * p1[c] - 3 * p2[c] + p3[c]) * u * u * u));
}

export class Butterfly {
  constructor() {
    this.WS = 0.9;
    const d = SPACING / this.WS * 0.9, pts = [], cols = [];
    const lobe = (x, y, cx, cy, rx, ry, deg) => {
      const c = Math.cos(deg * Math.PI / 180), s = Math.sin(deg * Math.PI / 180), dx = x - cx, dy = y - cy;
      return ((dx * c + dy * s) / rx) ** 2 + ((-dx * s + dy * c) / ry) ** 2;
    };
    const b0 = hex('#1b3fc9'), b1 = hex('#37a3ff'), edge = hex('#10131c'), dotc = hex('#e8f0ff');
    for (let x = 0; x < 0.76; x += d) for (let y = -0.56; y < 0.66; y += d) {
      const f = Math.min(lobe(x, y, 0.32, 0.24, 0.34, 0.27, 28), lobe(x, y, 0.20, -0.20, 0.20, 0.17, -15));
      if (f > 1) continue;
      let c = mixc(b0, b1, clamp(0.25 + 0.9 * f + 0.4 * x, 0, 1));
      if (Math.abs(Math.sin(11 * Math.atan2(y, x + 0.1))) < 0.09) c = scale3(c, 0.6);          // wing veins
      c = mixc(c, edge, smooth(0.70, 0.80, f));
      if (f > 0.83 && f < 0.93 && hash2(Math.floor(x * 30), Math.floor(y * 30)) < 0.30) c = dotc;
      pts.push([x, y]); cols.push(c);
    }
    this.wing = pts; this.wcol = cols;
    this.body = []; const dk = hex('#14161c');
    for (let y = -0.28; y < 0.20; y += d * 0.8) for (const [rx, rz] of [[.025, 0], [-.025, 0], [0, .025], [0, -.025]]) this.body.push([rx, y, rz]);
    for (const sd of [-1, 1]) for (let i = 0; i < 14; i++) { const k = i / 13; this.body.push([sd * 0.13 * Math.pow(k, 1.3), 0.22 + 0.22 * k, 0]); }
    for (const h of fibSphere(30)) this.body.push([h[0] * 0.045, 0.24 + h[1] * 0.045, h[2] * 0.045]);
    this.count = this.wing.length * 2 + this.body.length;
    this.data = new Float32Array(this.count * 6);
    this.dk = dk;
    // flight state
    this.pos = bfPath(0); this.vel = [0, 0, 0]; this.phase = 0;
  }
  // Scripted flight while the bouquet assembles; afterwards it chases the pointer, or loops over the dome.
  update({ dt, now, tAsm, R, S, target }) {
    if (tAsm < INTRO_END) {
      const t = Math.max(tAsm, 0); this.pos = bfPath(t);
      const a = bfPath(t + 0.03), b = bfPath(Math.max(t - 0.03, 0)); this.vel = mul(sub(a, b), 1 / 0.06);
    } else {
      const { ptr, cell, W, H } = state;
      let tgt;
      if (ptr.inside && now - ptr.moved < 2.5) {                    // pointer -> a point in front of the bouquet
        const zc = 1.6, k2 = PERSP / (PERSP - zc);
        const pc = [((ptr.x / cell) - W / 2) / (S * k2), -((ptr.y / cell) - H / 2) / (S * k2), zc];
        tgt = add(matTVec(R, pc), target);
      } else {
        tgt = [1.9 * Math.sin(0.7 * now), 3.0 + 0.45 * Math.sin(1.3 * now), 1.0 + 1.3 * Math.cos(0.7 * now)];
      }
      const acc = sub(mul(sub(tgt, this.pos), 10), mul(this.vel, 5.2));       // damped spring towards the target
      this.vel = madd(this.vel, acc, dt);
      const sp = len(this.vel); if (sp > 7) this.vel = mul(this.vel, 7 / sp);
      this.pos = madd(this.pos, this.vel, dt);
    }
    this.phase += (2.5 + 8 * smooth(0.2, 1.4, len(this.vel))) * TAU * dt;      // wings beat faster when moving
  }
  // R: 3x3 row-major camera rotation. Rows are the camera axes in world space.
  fill(R) {
    const speed = len(this.vel), vc = [dot(R[0], this.vel), dot(R[1], this.vel)];
    const mv = smooth(0.25, 0.9, speed), vl = Math.hypot(vc[0], vc[1]) || 1;
    let h = [vc[0] / vl * mv + 0.12 * (1 - mv), vc[1] / vl * mv + 1.0 * (1 - mv)];
    const hl = Math.hypot(h[0], h[1]) || 1; h = [h[0] / hl, h[1] / hl];
    const b = add(mul(R[0], h[0]), mul(R[1], h[1])), s = sub(mul(R[0], h[1]), mul(R[1], h[0])), n = R[2];
    const amp = 0.45 + 0.55 * smooth(0.2, 1.0, speed), psi = 0.15 + 0.55 * amp * (1 + Math.sin(this.phase));
    const wing = add(mul(s, Math.cos(psi)), mul(n, Math.sin(psi))), W = this.WS, D = this.data;
    let o = 0;
    const put = (p, c) => { D[o++] = p[0]; D[o++] = p[1]; D[o++] = p[2]; D[o++] = c[0]; D[o++] = c[1]; D[o++] = c[2]; };
    for (const side of [-1, 1]) for (let i = 0; i < this.wing.length; i++) {
      const [x, y] = this.wing[i];
      put(add(this.pos, add(mul(b, W * y), mul(wing, W * x * side))), this.wcol[i]);
    }
    for (const q of this.body) put(add(this.pos, add(mul(b, W * q[1]), add(mul(s, W * q[0]), mul(n, W * q[2])))), this.dk);
    return D;
  }
}
