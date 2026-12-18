/** DOM references (this module runs after the page has been parsed). */
export const $ = id => document.getElementById(id);

export const stage = $('stage');
export const canvas = $('gl');
export const gridEl = $('grid');
export const captionEl = $('caption');
export const hintEl = $('hint');
export const loadingEl = $('loading');
export const noglEl = $('nogl');
