/** Switching bouquets: the name label, page dots, and building and showing the chosen scene. */
import { state } from './state.js';
import { navEl, navText, navName, navAbout, dotsEl } from './dom.js';
import { BOUQUETS } from './bouquets/index.js';
import { buildScene } from './geometry/scene.js';
import { snapHome } from './camera.js';
import { resize } from './view.js';
import { pageTitle } from './personal.js';

const MAX_CACHED = 2;                           // a built bouquet is ~15-25 MB, so keep only the latest two
const scenes = new Map();                       // id -> scene, oldest first
const n = BOUQUETS.length;
const hashIndex = () => Math.max(0, BOUQUETS.findIndex(b => '#' + b.id === location.hash));

let renderer = null, shown = 0, wanted = 0, timer = 0;

function sceneOf(b) {
  let sc = scenes.get(b.id);
  if (sc) scenes.delete(b.id);                  // re-insert so the map stays ordered by last use
  else sc = buildScene(b);
  scenes.set(b.id, sc);
  while (scenes.size > MAX_CACHED) scenes.delete(scenes.keys().next().value);
  return sc;
}

function label(i, dir) {
  const b = BOUQUETS[i];
  navName.textContent = b.name;
  navAbout.textContent = b.about;
  for (const [k, dot] of [...dotsEl.children].entries()) dot.setAttribute('aria-current', String(k === i));
  navText.style.setProperty('--dx', `${14 * dir}px`);
  navText.classList.remove('swap'); void navText.offsetWidth; navText.classList.add('swap');      // replay the slide-in
}

/** Put bouquet i on screen: build it if needed, upload it, reset the camera and play the assembly again. */
function show(i) {
  const b = BOUQUETS[i];
  state.bouquet = b; state.scene = sceneOf(b);
  renderer.setScene(state.scene);
  snapHome(); resize();
  state.asmStart = performance.now() / 1000 + 0.3;
  document.title = pageTitle(b);
  history.replaceState(null, '', '#' + b.id);
  shown = i;
}

/** Go to bouquet i (wraps around). Quick successive requests collapse into one build of the latest. */
export function go(i, dir = 1) {
  i = (i % n + n) % n;
  if (i === wanted) return;
  wanted = i;
  label(i, dir);
  clearTimeout(timer);
  timer = setTimeout(() => { if (wanted !== shown) show(wanted); }, 40);     // building blocks the page, so let the label paint first
}
export const step = dir => go(wanted + dir, dir);

export function initGallery(r) {
  renderer = r;
  shown = wanted = hashIndex();
  dotsEl.replaceChildren(...BOUQUETS.map((b, i) => {
    const dot = document.createElement('button');
    dot.type = 'button'; dot.setAttribute('aria-label', `Buket ${i + 1}: ${b.name}`);
    dot.addEventListener('click', () => go(i, Math.sign(i - wanted) || 1));
    return dot;
  }));
  navEl.hidden = n < 2;
  label(shown, 0);
  show(shown);
}
