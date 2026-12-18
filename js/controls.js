/** Pointer / wheel / touch input and the buttons. */
import { state } from './state.js';
import { $, stage, hintEl } from './dom.js';
import { clamp, rotation } from './math.js';
import { cam, focusFlower, pickFlower, resetCamera } from './camera.js';
import { resize } from './view.js';
import { step } from './gallery.js';

const touched = () => { state.lastInteract = performance.now() / 1000; hintEl.classList.add('off'); };

export function initControls() {
  const pointers = new Map();            // active pointers, for one-finger orbit and two-finger pinch
  let tap = null, pinch0 = 0, zoom0 = 1;

  const flowerAt = (x, y) => pickFlower(x, y, rotation(cam.yaw, cam.pitch), state.S0 * cam.zoom, cam.target);

  stage.addEventListener('pointerdown', e => {
    try { stage.setPointerCapture(e.pointerId); } catch (_) { /* synthetic pointers can't be captured */ }
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size === 1) {
      tap = { x: e.clientX, y: e.clientY, t: performance.now(), moved: false, yaw: cam.yaw, pitch: cam.pitch };
      state.dragging = true; stage.classList.add('drag');
    }
    if (pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      pinch0 = Math.hypot(a.x - b.x, a.y - b.y); zoom0 = cam.zoomT; tap = null;
    }
    cam.vYaw = 0; touched();
  });

  stage.addEventListener('pointermove', e => {
    const { ptr } = state;
    ptr.x = e.clientX; ptr.y = e.clientY; ptr.inside = true; ptr.moved = performance.now() / 1000;
    const p = pointers.get(e.pointerId);
    if (!p) {                                                     // hovering: pointer cursor over flowers
      if (state.scene) stage.classList.toggle('hot', !!flowerAt(e.clientX, e.clientY));
      return;
    }
    const dx = e.clientX - p.x, dy = e.clientY - p.y;
    p.x = e.clientX; p.y = e.clientY;
    if (pointers.size === 1) {
      if (tap && Math.hypot(e.clientX - tap.x, e.clientY - tap.y) > 6) tap.moved = true;
      cam.yaw += dx * 0.008; cam.vYaw = dx * 0.008 * 60;
      cam.pitch = clamp(cam.pitch + dy * 0.006, -0.35, 1.25);
      cam.easeUntil = 0;
    } else if (pointers.size === 2) {
      const [a, b] = [...pointers.values()], d = Math.hypot(a.x - b.x, a.y - b.y) || 1;
      cam.zoomT = clamp(zoom0 * d / (pinch0 || 1), 0.7, 4.5);
    }
    touched();
  });

  const release = e => {
    pointers.delete(e.pointerId);
    if (pointers.size === 0) { state.dragging = false; stage.classList.remove('drag'); }
  };
  stage.addEventListener('pointerup', e => {
    if (tap && !tap.moved && performance.now() - tap.t < 450 && pointers.size === 1) {      // a tap, not a drag
      const f = flowerAt(e.clientX, e.clientY);
      if (f) focusFlower(f); else if (cam.focus) resetCamera();
    } else if (tap && pointers.size === 1) {                                              // a quick horizontal flick switches bouquet
      const dx = e.clientX - tap.x, dy = e.clientY - tap.y;
      if (performance.now() - tap.t < 300 && Math.abs(dx) > Math.max(60, Math.min(0.12 * innerWidth, 120)) && Math.abs(dx) > 1.8 * Math.abs(dy)) {
        cam.yaw = tap.yaw; cam.pitch = tap.pitch; cam.vYaw = 0;                           // undo the orbit the flick started
        step(dx < 0 ? 1 : -1);
      }
    }
    tap = null; release(e);
  });
  stage.addEventListener('pointercancel', release);
  stage.addEventListener('pointerleave', () => { state.ptr.inside = false; });
  stage.addEventListener('dblclick', () => resetCamera());
  let swipeX = 0, swipeAt = 0;
  stage.addEventListener('wheel', e => {
    e.preventDefault();
    if (Math.abs(e.deltaX) > 1.5 * Math.abs(e.deltaY)) {                        // two-finger sideways swipe on a trackpad
      swipeX += e.deltaX;
      const now = performance.now();
      if (Math.abs(swipeX) > 120 && now - swipeAt > 700) { step(swipeX > 0 ? 1 : -1); swipeAt = now; swipeX = 0; }
      return;
    }
    cam.zoomT = clamp(cam.zoomT * Math.exp(-e.deltaY * 0.0012), 0.7, 4.5);
    cam.easeUntil = 0; touched();
  }, { passive: false });

  addEventListener('keydown', e => {                                            // arrow keys, unless a control has the focus
    if (e.target.closest?.('input, button') || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === 'ArrowRight') step(1); else if (e.key === 'ArrowLeft') step(-1);
  });

  $('replay').addEventListener('click', () => { state.asmStart = performance.now() / 1000 + 0.2; touched(); });
  $('reset').addEventListener('click', () => { resetCamera(); touched(); });
  $('auto').addEventListener('click', e => {
    state.autoRotate = !state.autoRotate;
    e.currentTarget.setAttribute('aria-pressed', String(state.autoRotate));
  });
  $('auto').setAttribute('aria-pressed', String(state.autoRotate));
  $('cell').addEventListener('input', e => { state.cell = +e.target.value; resize(); });
  addEventListener('resize', resize);
}
