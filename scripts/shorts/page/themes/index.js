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
 *   sketchnote  visual notes on warm dot-grid paper: wobbly fineliner outlines and arrows drawn
 *               stroke by stroke, each actor's colour laid as translucent marker with a grey shadow,
 *               a highlighter swash under titles; words stay typeset in the brand hand
 *   crt         a black phosphor screen: glowing outlines and text, fine scanlines, a curved
 *               glass vignette; for terminal and log boards (the terminal text is set larger)
 *   steps       printed step cards on cream paper: flat colour printed a few pixels off its ink
 *               line, a paper drop shadow, numbered medallions; for recipe and summary boards
 *   studio      the Opalix studio (themes/studio.js): one background, the brand slate edge to edge,
 *               with no header or logo on it (a thin progress line at the foot); its stage shows a surface:
 *               the board drawn in chalk on the slate, or a terminal window on a monitor that pops
 *               up while the board steps back and fades (`surface:` on a beat or a page)
 *   story       a story page in the studio (page/story.js): the lesson comics' look on the stage (a comic
 *               panel, people with moods and poses, bubbles, a caption, sound words), for the short story a
 *               channel video opens and closes on; set on a page (`theme: story`) of a studio video
 *
 * Every palette is built on themes/brand.js: a theme picks the lightness that reads on its board,
 * never the hue (themes.test.mjs checks each colour against the brand hue). `mixable` themes share
 * the brand's type roles exactly (Kalam, JetBrains Mono, Funnel Sans) and may be switched between
 * boards of one video (`theme:` on a page, docs/shorts.md "Per-board theme").
 *
 * Each entry says how the canvas behaves; the look itself is in themes.css (`.theme-<name>`).
 * This file has no DOM code, so render.mjs can import it to check a script's `theme:`.
 */

import { shade, themePalette } from './brand.js';

/** Marker colours on a white board: each keeps at least 4.5:1 on the board (#f2f1ed). Orange and cyan sit on the brand hues. */
const WHITEBOARD = {
  white: '#23262c', grey: '#5f646d', blue: '#2a5cb3', cyan: shade('cyan', 0.51, 0.08), green: '#2e7a4d', yellow: '#8a5d08',
  orange: shade('orange', 0.53, 0.13), red: '#c0392f', violet: '#6a46a8', pink: '#b3366f',
};
/** Chalk on a green slate (#22332b): pale, slightly warm, never saturated. Blue, cyan and green sit on the brand hues. */
const CHALKBOARD = {
  white: '#f2f0e6', grey: '#b9c2b8', blue: shade('blue', 0.8, 0.09), cyan: shade('cyan', 0.84, 0.08), green: shade('green', 0.84, 0.11), yellow: '#fbe08a',
  orange: '#ffb071', red: '#ff9a8c', violet: '#cdb8f7', pink: '#f7b2cf',
};
/** Each system hue as its own darker line shade (outlines and text; 4.5:1 or more on the paper #f3f0ea); themes.css tints fills from it. */
const MECHANISM = {
  white: '#25282d', grey: '#6f6a62', blue: '#4a64b8', cyan: '#2f7385', green: shade('green', 0.53, 0.07), yellow: '#8a6814',
  orange: '#a8541f', red: '#c4361c', violet: '#6a5bb5', pink: '#a8456f',
};
/** Sketchnote: fineliner shades on warm paper (#fbfaf6), 4.5:1 or more; the marker under them is the same hue, light (sketch.js `tint`). */
const SKETCHNOTE = themePalette({ L: 0.5, C: 0.16, white: '#1f2026', grey: '#5b5852', per: { yellow: { L: 0.56 }, green: { L: 0.52 } } });
/** CRT: the brand colours as bright phosphors on black glass; ink is a faintly green phosphor white. */
const CRT = themePalette({ L: 0.84, C: 0.14, white: '#e4f3e8', grey: '#9fb3a6', per: { red: { L: 0.76 }, blue: { L: 0.8 }, violet: { L: 0.8 } } });
/** Steps: printing-ink shades for lines and words on cream (#f3e9d4); the flat fills are light tints of the same hue (themes.css). */
const STEPS = themePalette({ L: 0.47, C: 0.14, white: '#2a2521', grey: '#6b6256', per: { yellow: { L: 0.52 } } });

/** Story pages: ink shades on the comic panel's ice blue (#e6ebff), 4.5:1 or more; the ink is the comics' navy. */
const STORY = themePalette({ L: 0.47, C: 0.15, white: '#0a0f2c', grey: '#4a5170', per: { yellow: { L: 0.5 }, green: { L: 0.48 } } });

/** The studio's slate: a dark blue-grey, the studio's one background (the whole frame). */
export const STUDIO_SLATE = '#1c2731';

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
  sketchnote: {
    sketch: 'marker', palette: SKETCHNOTE, pop: false, pulse: false, pen: false, eraser: 'none', handText: false, marker: true,
    lineWidth: 3.4, speed: 2200, board: 'sketchnote', mixable: true, light: true,
  },
  crt: { palette: CRT, pop: false, pulse: false, board: 'crt', mixable: true, light: false },
  steps: { palette: STEPS, pulse: false, board: 'steps', mixable: true, light: true },
  // Chalk on the brand slate, in the studio frame. The chalk shades are the chalkboard's (they sit on the
  // brand hues), laid thicker, denser and cleaner (`chalk`): fewer skips and specks, so lines read bright.
  studio: {
    sketch: 'chalk', palette: CHALKBOARD, pop: false, pulse: false, pen: false, eraser: 'wet',
    font: 'ems-delight', fontUrl: '/scripts/shorts/page/themes/fonts/ems-delight.json', capRatio: 0.58, inkRatio: 0.17, lineWidth: 7, speed: 1500,
    chalk: { gain: 1.5, skip: 0.08, specks: 0.22, textSpecks: 0.06, dotSpecks: 0.12 },
    board: 'studio', studio: true, light: false,
  },
  // A story page in the studio (story.js; docs/shorts.md "Story pages"): the course's lesson comics in the
  // studio frame. The captions, progress line and stage are the studio's; the comic panel (ice blue, a
  // halftone) is the whole frame, full bleed; people as the comics' flat busts, bubbles, captions, sound words.
  // Things pop in (no chalk); the switch to and from the chalkboard is the per-board theme wipe.
  story: { palette: STORY, pulse: false, board: 'story', studio: true, story: true, mixable: true, light: true },
};
export const THEME_NAMES = Object.keys(THEMES);

/** The theme of each page of a canvas scene: the page's own `theme`, else the scene's, else the video's. */
export function pageThemes(v, base) {
  const scene = v.scene || {};
  const fallback = scene.theme || base;
  const map = {};
  for (const pg of scene.pages || []) map[pg.id] = pg.theme || fallback;
  return { map, fallback, first: (scene.pages || [])[0]?.id ?? null };
}

/**
 * Where a video's theme changes and how much of it the base theme covers: { switches: [{ t, from, to }],
 * share: { <theme>: seconds }, baseShare: 0..1 }. A switch happens only at a page break.
 */
export function themeSpans(timeline) {
  const base = timeline.theme || 'navy';
  const spans = [];
  for (const v of timeline.visuals) {
    if (v.type !== 'canvas') { spans.push({ start: v.start, end: v.end, theme: base }); continue; }
    const { map, fallback, first } = pageThemes(v, base);
    const breaks = (v.beats || []).filter((b) => b.page != null).sort((a, b) => a.t - b.t);
    let at = v.start;
    let cur = first;
    for (const b of breaks) {
      spans.push({ start: at, end: Math.min(b.t, v.end), theme: cur == null ? fallback : map[cur] || fallback });
      at = b.t;
      cur = b.page;
    }
    spans.push({ start: at, end: v.end, theme: cur == null ? fallback : map[cur] || fallback });
  }
  spans.sort((a, b) => a.start - b.start);
  const share = {};
  const switches = [];
  let total = 0;
  let prev = null;
  for (const s of spans) {
    const d = Math.max(0, s.end - s.start);
    share[s.theme] = (share[s.theme] || 0) + d;
    total += d;
    if (prev && prev.theme !== s.theme && d > 0) switches.push({ t: s.start, from: prev.theme, to: s.theme });
    if (d > 0) prev = s;
  }
  return { switches, share, baseShare: total ? (share[base] || 0) / total : 1 };
}

/** Guardrails for a video that switches theme between boards (docs/shorts.md, "Per-board theme"). */
export const MIX_LIMITS = { switches: 3, baseShare: 0.7 };

/** Warnings for a timeline's theme switches: too many, or too little of the base theme. */
export function mixWarnings(timeline) {
  const { switches, baseShare } = themeSpans(timeline);
  const out = [];
  if (!switches.length) return out;
  const list = switches.map((x) => `${x.from}→${x.to} at ${x.t.toFixed(1)} s`).join(', ');
  if (switches.length > MIX_LIMITS.switches) out.push(`the video switches theme ${switches.length} times (${list}); keep it to ${MIX_LIMITS.switches} or fewer, so the look stays one look`);
  if (baseShare < MIX_LIMITS.baseShare) out.push(`the base theme "${timeline.theme}" covers ${(baseShare * 100).toFixed(0)} % of the runtime; keep it at ${MIX_LIMITS.baseShare * 100} % or more (switches: ${list})`);
  return out;
}
