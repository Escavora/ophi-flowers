/** Pleated wrapping paper, ribbon band and bow. */
import { PAPER_STYLE, SPACING, Y_BOT, Y_RIM } from '../config.js';
import { addEllipsoid, addSheet } from './points.js';
import { TAU, add, clamp, cross, hash2, interp, linspace, madd, mixc, mul, norm, scale3, smooth, sub } from '../math.js';

const CONE_T = [0, 0.03, 0.08, 0.14, 0.35, 0.65, 1.0];
const CONE_R = [0.55, 0.40, 0.33, 0.37, 0.78, 1.50, 2.28];

function coneRadius(a, t, corners, turn, amp, crin = 0) {          // pleated cone: triangular fold wave, optionally crinkled
  const x = a / TAU * corners + turn, wave = Math.abs(2 * (x - Math.floor(x)) - 1);
  const crinkle = crin * smooth(0.1, 0.8, t) * (0.6 * Math.sin(9 * a + 11 * t) + 0.4 * Math.sin(23 * a - 7 * t + 1));
  return [interp(t, CONE_T, CONE_R) * (1 + amp * smooth(0.08, 0.8, t) * (wave - 0.5) + crinkle), wave];
}
function conePoint(a, t, corners, turn, amp, off, crin = 0) {
  const r = coneRadius(a, t, corners, turn, amp, crin)[0] + off;
  return [r * Math.cos(a), Y_BOT + (Y_RIM - Y_BOT) * t, r * Math.sin(a)];
}
function coneRows(P, ts, sp, corners, turn, amp, off, paint, gloss, jagged, crin = 0, tear = 0, keep = 1) {
  const e = 1e-3;
  ts.forEach((t, j) => {
    const r0 = interp(t, CONE_T, CONE_R) + off, n = Math.max(16, Math.floor(TAU * r0 / sp));
    for (let i = 0; i < n; i++) {
      const a = (i + 0.5 * (j % 2)) * TAU / n, wave = coneRadius(a, t, corners, turn, amp, crin)[1];
      if (jagged && t > 1 - 0.10 * jagged * Math.pow(1 - wave, 1.5) - tear * 0.05 * hash2(i, j)) continue;       // ragged paper edge
      if (keep < 1 && hash2(i * 3 + 1, j) > keep) continue;                                                  // see-through paper: drop some points
      const nr = norm(cross(
        sub(conePoint(a, t + e, corners, turn, amp, off, crin), conePoint(a, t - e, corners, turn, amp, off, crin)),
        sub(conePoint(a + e, t, corners, turn, amp, off, crin), conePoint(a - e, t, corners, turn, amp, off, crin))));
      P.add(conePoint(a, t, corners, turn, amp, off, crin), nr, paint(t, wave), gloss, 0.04);
    }
  });
}
export function buildPaper(P, st = PAPER_STYLE) {
  const { dark, light, ribbon, corners, turn, amp, crinkle = 0, tear = 0, keep = 1, edge = null } = st;
  const ts = linspace(0, 1, Math.floor(4.4 / SPACING));
  coneRows(P, ts, SPACING, corners, turn, amp, 0, (t, w) => {
    const tone = clamp(0.55 + 0.32 * (w - 0.5) + 0.30 * smooth(0.25, 1, t), 0, 1);
    const c = scale3(mixc(dark, light, tone), 0.72 + 0.28 * smooth(0, 0.30, t));
    return edge ? mixc(c, edge.color, smooth(edge.from, edge.from + 0.05, t)) : c;                      // e.g. the pale torn rim of kraft paper
  }, st.paperGloss, st.jagged ?? 1, crinkle, tear, keep);
  coneRows(P, ts.filter((_, i) => i % 2 === 0), SPACING * 1.4, corners, turn, amp, -0.05, () => scale3(dark, 0.55), 0, st.jagged ?? 1, crinkle, tear);
  if (ribbon) coneRows(P, linspace(0.096, 0.138, Math.max(4, Math.floor(0.042 * 4.4 / SPACING))), SPACING, 1, 0, 0, 0.035, () => ribbon, st.ribbonGloss, 0);
}
export function buildBow(P, st = PAPER_STYLE) {
  const { ribbon, ribbonGloss } = st;
  const t = 0.117, a = Math.PI / 2 - 0.35, r = interp(t, CONE_T, CONE_R) + 0.06;
  const B = [r * Math.cos(a), Y_BOT + (Y_RIM - Y_BOT) * t, r * Math.sin(a)];
  const ex = [-Math.sin(a), 0, Math.cos(a)], ey = [0, 1, 0], ez = [Math.cos(a), 0, Math.sin(a)], tilt = 0.45;
  for (const side of [-1, 1]) {
    const out = add(mul(ex, side * Math.cos(tilt)), mul(ey, Math.sin(tilt)));
    const perp = add(mul(ex, -side * Math.sin(tilt)), mul(ey, Math.cos(tilt)));
    const rx = 0.27, ry = 0.15, centre = madd(B, out, rx);
    let ns = Math.floor(TAU * 0.2 / SPACING) + 6, nu = 5, G = new Float64Array(ns * nu * 3), C = new Float32Array(ns * nu * 3);
    for (let i = 0; i < ns; i++) for (let j = 0; j < nu; j++) {
      const th = TAU * i / (ns - 1), k = 1 - 0.38 * j / (nu - 1);
      const p = add(add(madd(centre, out, rx * k * Math.cos(th)), mul(perp, ry * k * Math.sin(th))), mul(ez, 0.06 * (1 + Math.cos(th)) * 0.5));
      const o = (i * nu + j) * 3; G.set(p, o); C.set(scale3(ribbon, 0.85 + 0.15 * k), o);
    }
    addSheet(P, G, C, ns, nu, ribbonGloss, 0.04);
    ns = Math.floor(0.7 / SPACING); nu = 4; G = new Float64Array(ns * nu * 3); C = new Float32Array(ns * nu * 3);
    for (let i = 0; i < ns; i++) for (let j = 0; j < nu; j++) {
      const s = i / (ns - 1), w = -1 + 2 * j / (nu - 1);
      let p = add(B, add(mul(ey, -0.72 * s), add(mul(ex, side * 0.30 * Math.pow(s, 1.6)), mul(ez, 0.10 * s))));
      p = madd(p, ex, 0.05 * w);
      const o = (i * nu + j) * 3; G.set(p, o); C.set(ribbon, o);
    }
    addSheet(P, G, C, ns, nu, ribbonGloss, 0.04);
  }
  addEllipsoid(P, B, ex, 0.07, 0.07, 80, () => ribbon, ribbonGloss);
}
