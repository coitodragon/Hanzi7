/* Helpers for scene pictures of the sets (data/more.js), on top of data.js: PS, F, C, E, R, EYE, colours SK GR GR2 BR BL BL2 YE OR GY RD INK PK.
   U(key, x, y, s): reuse a week-1 picture PICS[key], moved to x,y and scaled by s (the picture is 100×100).
   G(x, y, s, svg, rot): any svg moved / scaled / rotated (degrees) around its own 0,0. */
const U = (key, x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})">${PICS[key] || ''}</g>`;
const G = (x, y, s, svg, rot) => `<g transform="translate(${x} ${y}) scale(${s})${rot ? ` rotate(${rot})` : ''}">${svg}</g>`;
const SCENES = {};
