/** DOM references (this module runs after the page has been parsed). */
export const $ = id => document.getElementById(id);

export const stage = $('stage');
export const canvas = $('gl');
export const gridEl = $('grid');
export const captionEl = $('caption');
export const hintEl = $('hint');
export const loadingEl = $('loading');
export const pickEl = $('pick');
export const pickText = $('pickText');
export const pickName = $('pickName');
export const pickAbout = $('pickAbout');
export const pickInput = $('bouquet');
export const noglEl = $('nogl');
