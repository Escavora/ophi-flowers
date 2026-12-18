/** DOM references (this module runs after the page has been parsed). */
export const $ = id => document.getElementById(id);

export const stage = $('stage');
export const canvas = $('gl');
export const gridEl = $('grid');
export const captionEl = $('caption');
export const hintEl = $('hint');
export const loadingEl = $('loading');
export const navEl = $('nav');
export const navText = $('navText');
export const navName = $('navName');
export const navAbout = $('navAbout');
export const dotsEl = $('dots');
export const noglEl = $('nogl');
