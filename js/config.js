/** Scene constants and colour palettes. */
import { hex, norm, scale3 } from './math.js';

export const SPACING = 0.032;        // distance between surface samples (world units)
export const DENSITY = 1.15;         // extra sampling on flower petals
export const Y_BOT = -3.5, Y_RIM = 0.35;
export const DOME_C = [0, 0.2, 0], DOME_R = 2.25;

export const PAPER_DARK = hex('#d4527a'), PAPER_LIGHT = hex('#ffb6cc'), RIBBON = scale3(hex('#ffffff'), 1.6);
export const LILY_PINK = hex('#e2418c'), LILY_DEEP = hex('#b8156a'), LILY_PALE = hex('#fbd3e3'), LILY_SPOT = hex('#7d0f4a');
export const LILY_STAR = hex('#f7f3d0'), LILY_THROAT = hex('#cfe39a'), FILAMENT = hex('#ecf0c8');
export const ANTHER = hex('#e8651a'), ANTHER_DK = hex('#8a3510'), STIGMA = hex('#e9a9c2');
export const ROSES = [
  { name: 'Mawar pink debu', pal: [hex('#7d2c47'), hex('#d98a9a')] },
  { name: 'Mawar krem',      pal: [hex('#8a7a52'), hex('#dfcda4')] },
  { name: 'Mawar mauve',     pal: [hex('#6b2038'), hex('#c26a78')] },
];
/** Palette + shape knobs the lily builder reads. Other bouquets pass their own. */
export const LILY_PAL = {
  pink: LILY_PINK, deep: LILY_DEEP, pale: LILY_PALE, spot: LILY_SPOT, star: LILY_STAR, throat: LILY_THROAT,
  filament: FILAMENT, anther: ANTHER, antherDk: ANTHER_DK, stigma: STIGMA,
};
export const LILY_SHAPE = { wOuter: 0.24, wInner: 0.30, rise: 26, recurve: 94, spots: 0.20 };
/** Wrapping paper: colours and fold geometry. */
export const PAPER_STYLE = {
  dark: PAPER_DARK, light: PAPER_LIGHT, ribbon: RIBBON, ribbonGloss: 0.35, paperGloss: 0.25,
  corners: 6, turn: 0.15, amp: 0.11,
};
export const LEAF_DK = hex('#234d2c'), LEAF_LT = hex('#5a9448');

// camera / lighting
export const PERSP = 16;                      // perspective distance
export const HOME_TARGET = [0, -0.8, 0];      // where the camera looks by default
export const LIGHT = norm([-0.35, 0.55, 0.76]);   // light direction in camera space
