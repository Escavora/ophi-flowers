/** Canvas sizing: one canvas pixel = one mosaic cell, scaled up with CSS. */
import { state } from './state.js';
import { canvas, gridEl } from './dom.js';

export function resize() {
  const { cell } = state;
  state.W = Math.max(40, Math.ceil(innerWidth / cell));
  state.H = Math.max(40, Math.ceil(innerHeight / cell));
  canvas.width = state.W;
  canvas.height = state.H;
  const w = state.W * cell + 'px', h = state.H * cell + 'px';
  canvas.style.width = w; canvas.style.height = h;
  gridEl.style.width = w; gridEl.style.height = h;
  document.documentElement.style.setProperty('--cell', cell + 'px');
  const { w: fw, h: fh } = state.bouquet.frame;
  state.S0 = Math.min(state.W / fw, state.H / fh);           // fit the bouquet in width and height
}
