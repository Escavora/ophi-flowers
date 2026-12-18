/** Bouquet slider: the name follows the thumb, the bouquet is built when it is released, then re-assembles. */
import { state } from './state.js';
import { pickEl, pickText, pickName, pickAbout, pickInput } from './dom.js';
import { BOUQUETS } from './bouquets/index.js';
import { buildScene } from './geometry/scene.js';
import { snapHome } from './camera.js';
import { resize } from './view.js';

const scenes = new Map();                       // built bouquets, kept so going back is instant
const hashIndex = () => Math.max(0, BOUQUETS.findIndex(b => '#' + b.id === location.hash));

function label(i) {
  const b = BOUQUETS[i];
  pickName.textContent = b.name;
  pickAbout.textContent = `${b.about} \u00b7 ${i + 1}/${BOUQUETS.length}`;
  pickInput.setAttribute('aria-valuetext', b.name);
  pickText.classList.remove('swap'); void pickText.offsetWidth; pickText.classList.add('swap');     // replay the fade-in
}

/** Put bouquet i on screen: build it (once), upload it, reset the camera and play the assembly again. */
function show(renderer, i) {
  const b = BOUQUETS[i];
  if (!scenes.has(b.id)) scenes.set(b.id, buildScene(b));
  state.bouquet = b; state.scene = scenes.get(b.id);
  renderer.setScene(state.scene);
  snapHome(); resize();
  state.asmStart = performance.now() / 1000 + 0.3;
  document.title = `Buket Bunga \u00b7 ${b.name}`;
  history.replaceState(null, '', '#' + b.id);
  pickEl.classList.remove('busy');
}

export function initGallery(renderer) {
  let current = hashIndex();
  pickInput.max = String(BOUQUETS.length - 1);
  pickInput.value = String(current);              // browsers may restore a stale slider value on reload
  pickEl.hidden = BOUQUETS.length < 2;
  label(current);
  show(renderer, current);

  pickInput.addEventListener('input', () => label(+pickInput.value));
  pickInput.addEventListener('change', () => {
    const i = +pickInput.value;
    if (i === current) return;
    current = i;
    pickEl.classList.add('busy');                  // building blocks the page for a moment, so let the label paint first
    setTimeout(() => show(renderer, i), 40);
  });
}
