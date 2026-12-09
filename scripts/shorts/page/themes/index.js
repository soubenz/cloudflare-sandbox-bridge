/**
 * The looks a video can pick with `theme:` in its short.yaml (docs/shorts.md, "Themes").
 *
 *   navy        the site's navy board (default)
 *   black       the near-black of the KodeKloud reference
 *   whiteboard  a glossy dry-erase board: every outline, arrow and hand-written word is drawn in
 *               marker, stroke by stroke, by a floating marker; a felt eraser wipes between pages
 *   chalkboard  a matte green slate: the same drawing in chalk (grainy strokes, no hand); pages are
 *               wiped with a damp cloth that dries
 *   mechanism   a colour-coded technical plate: warm paper, one flat tint per actor ringed in a
 *               darker shade of its own colour, a grotesk for labels and mono for figures; colour
 *               floods into each part as it appears
 *
 * Each entry says how the canvas behaves; the look itself is in themes.css (`.theme-<name>`).
 * This file has no DOM code, so render.mjs can import it to check a script's `theme:`.
 */

/** Marker colours on a white board: each keeps at least 4.5:1 on the board (#f2f1ed). */
const WHITEBOARD = {
  white: '#23262c', grey: '#5f646d', blue: '#2a5cb3', cyan: '#127478', green: '#2e7a4d', yellow: '#8a5d08',
  orange: '#a84f25', red: '#c0392f', violet: '#6a46a8', pink: '#b3366f',
};
/** Chalk on a green slate (#22332b): pale, slightly warm, never saturated. */
const CHALKBOARD = {
  white: '#f2f0e6', grey: '#b9c2b8', blue: '#8fc1f5', cyan: '#8fdbe0', green: '#a3dc98', yellow: '#fbe08a',
  orange: '#ffb071', red: '#ff9a8c', violet: '#cdb8f7', pink: '#f7b2cf',
};
/** Each system hue as its own darker line shade (outlines and text; 4.5:1 or more on the paper #f3f0ea); themes.css tints fills from it. */
const MECHANISM = {
  white: '#25282d', grey: '#6f6a62', blue: '#4a64b8', cyan: '#2f7385', green: '#3f7a66', yellow: '#8a6814',
  orange: '#a8541f', red: '#c4361c', violet: '#6a5bb5', pink: '#a8456f',
};

export const THEMES = {
  navy: {},
  black: {},
  whiteboard: {
    sketch: 'marker', palette: WHITEBOARD, pop: false, pulse: false, pen: true, eraser: 'felt',
    font: 'ems-tech', fontUrl: '/scripts/shorts/page/themes/fonts/ems-tech.json', capRatio: 0.56, inkRatio: 0.15, lineWidth: 5, speed: 1700,
  },
  chalkboard: {
    sketch: 'chalk', palette: CHALKBOARD, pop: false, pulse: false, pen: false, eraser: 'wet',
    font: 'ems-delight', fontUrl: '/scripts/shorts/page/themes/fonts/ems-delight.json', capRatio: 0.58, inkRatio: 0.15, lineWidth: 5.5, speed: 1500,
  },
  mechanism: { palette: MECHANISM, pop: false, pulse: false, dye: true },
};
export const THEME_NAMES = Object.keys(THEMES);
