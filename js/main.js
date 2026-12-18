/** Entry point: build the scene, then run the frame loop. */
import { state } from './state.js';
import { $, canvas, loadingEl, noglEl } from './dom.js';
import { clamp } from './math.js';
import { BOUQUETS } from './bouquets/index.js';
import { buildScene } from './geometry/scene.js';
import { Butterfly } from './butterfly.js';
import { createRenderer } from './renderer.js';
import { cam, updateCamera } from './camera.js';
import { resize } from './view.js';
import { initControls } from './controls.js';

let renderer = null;
let last = performance.now() / 1000;

function frame(nowMs) {
  const now = nowMs / 1000, dt = clamp(now - last, 0.001, 0.05);
  last = now;
  const tAsm = now - state.asmStart;                           // time since the assembly started
  const { R, S } = updateCamera(dt, now);
  state.butterfly.update({ dt, now, tAsm, R, S, target: cam.target });
  renderer.draw({ R, S, target: cam.target, tAsm, now });
  requestAnimationFrame(frame);
}

function start() {
  try {
    renderer = createRenderer(canvas);
    if (!renderer) {
      loadingEl.style.display = 'none';
      noglEl.style.display = 'flex';
      return;
    }
    $('cell').value = state.cell;                  // browsers may restore a stale slider value on reload
    resize();
    state.scene = buildScene(BOUQUETS[0]);
    state.butterfly = new Butterfly();
    renderer.upload(state.scene, state.butterfly);
    initControls();
  } catch (err) {
    console.error(err);
    loadingEl.textContent = 'Gagal memulai: ' + err.message;
    return;
  }
  state.asmStart = performance.now() / 1000 + 0.4;
  loadingEl.classList.add('done');
  requestAnimationFrame(frame);
}

requestAnimationFrame(() => setTimeout(start, 30));      // let the "loading" text paint first
