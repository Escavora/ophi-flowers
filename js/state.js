/** Shared mutable app state. Modules read and write these fields directly. */
export const state = {
  cell: 4,            // px per mosaic cell (the "Piksel" slider)
  W: 1, H: 1,         // canvas size in cells
  S0: 30,             // cells per world unit at zoom 1
  autoRotate: !matchMedia('(prefers-reduced-motion: reduce)').matches,
  dragging: false,
  lastInteract: -10,  // seconds, last pointer/keyboard interaction
  asmStart: 0,        // seconds, when the assembly animation (re)started
  bouquet: null,      // the preset on screen (name, frame, ...)
  scene: null,        // result of buildScene() for that preset
  butterfly: null,    // Butterfly instance
  ptr: { x: 0, y: 0, inside: false, moved: -10 },   // pointer position, the butterfly chases it
};
