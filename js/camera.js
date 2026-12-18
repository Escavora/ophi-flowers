/** Orbit camera: state, easing, flower picking and focus. */
import { state } from './state.js';
import { captionEl } from './dom.js';
import { noteFor } from './personal.js';
import { PERSP } from './config.js';
import { TAU, clamp, madd, matVec, rotation, sub } from './math.js';

const HOME_PITCH = 0.24;

export const cam = {
  yaw: 0, pitch: HOME_PITCH,
  zoom: 1, zoomT: 1,                       // current / wanted zoom
  target: [0, 0, 0], targetT: [0, 0, 0],      // set from the bouquet's frame by snapHome()
  vYaw: 0,                                 // spin left over after a drag
  focus: null,                             // flower the camera is flying to
  easeUntil: 0,                            // seconds; until then the camera swings round to face `focus`
};

/** The flower under screen position (cx, cy) in CSS px, nearest to the camera first. */
export function pickFlower(cx, cy, R, S, tgt) {
  const { cell, W, H, scene } = state;
  const px = cx / cell, py = cy / cell;
  let best = null, bz = -1e9;
  for (const f of scene.flowers) {
    const pc = matVec(R, sub(f.c, tgt)), k = PERSP / (PERSP - pc[2]);
    const sx = W / 2 + S * pc[0] * k, sy = H / 2 - S * pc[1] * k, rad = S * k * f.size * f.r * 1.05;
    if (Math.hypot(px - sx, py - sy) < rad && pc[2] > bz) { bz = pc[2]; best = f; }
  }
  return best;
}

export function focusFlower(f) {
  cam.focus = f;
  cam.targetT = madd(f.c, f.d, 0.1 * f.size);
  cam.zoomT = clamp(0.62 * Math.min(state.W, state.H) / (2.2 * f.size) / state.S0, 1.6, 3.6);
  cam.easeUntil = performance.now() / 1000 + 1.6;
  const note = noteFor(f.name);
  captionEl.replaceChildren(Object.assign(document.createElement('b'), { textContent: f.name }),
    ...(note ? [Object.assign(document.createElement('span'), { textContent: note })] : []));
  captionEl.classList.add('on');
}

const home = () => state.bouquet.frame.target.slice();

export function resetCamera() {
  cam.focus = null; cam.zoomT = 1; cam.targetT = home(); cam.easeUntil = 0;
  captionEl.classList.remove('on');
}

/** Jump straight to the home view of the bouquet on screen (no easing), e.g. after switching bouquets.
 *  The spin (yaw) carries over; the tilt does not, so a bouquet never appears from straight above after a flower focus. */
export function snapHome() {
  resetCamera();
  cam.zoom = 1; cam.target = home(); cam.pitch = HOME_PITCH;
}

/** Advance the camera by dt seconds. Returns the rotation matrix R and the scale S (cells per world unit). */
export function updateCamera(dt, now) {
  if (!state.dragging) {
    if (Math.abs(cam.vYaw) > 0.01) { cam.yaw += cam.vYaw * dt; cam.vYaw *= Math.exp(-dt * 3.5); }     // drag momentum
    else if (state.autoRotate && !cam.focus && now - state.lastInteract > 2.5) cam.yaw += 0.22 * dt;     // idle spin
  }
  if (cam.focus && now < cam.easeUntil) {                          // swing round to face the chosen flower
    const f = cam.focus, yawF = Math.atan2(-f.d[0], f.d[2]), pitchF = clamp(Math.asin(f.d[1]) * 0.85, -0.2, 1.1);
    let dy = yawF - cam.yaw; dy -= TAU * Math.round(dy / TAU);
    cam.yaw += dy * (1 - Math.exp(-dt * 3.2));
    cam.pitch += (pitchF - cam.pitch) * (1 - Math.exp(-dt * 3.2));
  }
  const k = 1 - Math.exp(-dt * 5);
  cam.zoom += (cam.zoomT - cam.zoom) * k;
  for (let i = 0; i < 3; i++) cam.target[i] += (cam.targetT[i] - cam.target[i]) * k;
  return { R: rotation(cam.yaw, cam.pitch), S: state.S0 * cam.zoom };
}
