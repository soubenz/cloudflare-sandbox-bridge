/**
 * Drawing tricks of `canvas` scenes (docs/shorts.md, "Drawing tricks"; docs/research/visual-devices.md):
 * the stick-figure poses, number formatting for a rolling count, the zigzag of a scribble-out, and the
 * small maths that canvas.js and the tests share. Our own drawings, no DOM: everything here returns
 * strings or numbers, so render.mjs and the tests can import it.
 *
 * The figures are line drawings on a 60 x 100 grid (head at the top, feet at the bottom). canvas.js
 * puts them in a `.cv-ico` SVG, so every theme draws them like any line icon: in the element's colour,
 * and in the hand-drawn themes stroke by stroke (themes/sketch.js).
 */

/** Body parts shared by every pose: head, spine, legs. */
const BODY = '<circle cx="30" cy="13" r="9"/><path d="M30 22V58"/><path d="M30 58L19 96M30 58L41 96"/>';

/** The arms (and props) of each pose, on top of BODY. */
export const POSES = {
  stand: '<path d="M30 32L18 53M30 32L42 53"/>',
  // holding a phone up in front, looking for something
  search: '<path d="M30 32L18 53"/><path d="M30 32L39 46L43 36"/><rect x="40" y="22" width="9" height="15" rx="2"/>',
  // one arm straight out, pointing at whatever is beside the figure
  point: '<path d="M30 32L18 53"/><path d="M30 32L57 27"/><path d="M52 23L57 27L52 31"/>',
  // both forearms up, palms out: "no idea"
  shrug: '<path d="M30 32L17 40L12 28M30 32L43 40L48 28"/><path d="M24 4.5L36 4.5"/>',
};
export const POSE_NAMES = Object.keys(POSES);
export const FIGURE_VIEW = { w: 60, h: 100 };

/** One figure: { inner, w, h } for an SVG with viewBox `0 0 w h`; `flip` faces it the other way. */
export function figureSvg(pose = 'stand', flip = false) {
  const arms = POSES[pose];
  if (arms == null) throw new Error(`figure pose must be one of ${POSE_NAMES.join(', ')}, not ${pose}`);
  const inner = BODY + arms;
  return { inner: flip ? `<g transform="translate(60 0) scale(-1 1)">${inner}</g>` : inner, w: 60, h: 100 };
}

/**
 * A row of figures `gap` units apart (centre to centre). With `hands`, each pair of neighbours holds
 * hands: their inner arms meet halfway between them; the arms at the two ends hang down.
 */
export function figuresRowSvg(n = 3, { hands = true, gap = 58 } = {}) {
  const parts = [];
  for (let i = 0; i < n; i++) {
    const x = 30 + i * gap;
    parts.push(`<g transform="translate(${i * gap} 0)">${BODY}</g>`);
    const left = hands && i > 0 ? `M${x} 32L${x - gap / 2} 50` : `M${x} 32L${x - 12} 53`;
    const right = hands && i < n - 1 ? `M${x} 32L${x + gap / 2} 50` : `M${x} 32L${x + 12} 53`;
    parts.push(`<path d="${left}"/><path d="${right}"/>`);
  }
  return { inner: parts.join(''), w: 60 + (n - 1) * gap, h: 100 };
}

/** A count's text: thousands separated by commas (or `format: plain`), with `prefix` and `suffix`. */
export function formatCount(value, spec = {}) {
  const d = spec.decimals ?? 0;
  const v = Number(value) || 0;
  const body = spec.format === 'plain' ? v.toFixed(d) : v.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
  return `${spec.prefix ?? ''}${body}${spec.suffix ?? ''}`;
}

const ease = (x) => { x = Math.min(1, Math.max(0, x)); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };

/**
 * The value of a bar or count at t, from its starting `value` and its `value:` beats ([{ t, v }], sorted):
 * each beat rolls from where the last one left off to its value over `roll` seconds.
 */
export function valueAt(start, events, t, roll = 1.6) {
  let v = Number(start) || 0;
  for (const e of events) {
    if (e.t > t) break;
    const k = ease((t - e.t) / roll);
    v = v + (Number(e.v) - v) * k;
  }
  return v;
}

/** How long a bar is for a value: to scale (`value / max` of `length`), never shorter than a dot (`min`) once it has a value. */
export function barLength(value, { max = 1, length = 800, min = 14 } = {}) {
  if (!(value > 0)) return 0;
  return Math.min(length, Math.max(min, (value / max) * length));
}

/** A zigzag scribble across a w x h box, as an SVG path (the strokes of a "scribble it out"). */
export function zigzagPath(w, h, { teeth } = {}) {
  const n = teeth ?? Math.max(3, Math.round(w / Math.max(18, h * 0.55)));
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const x = (i / n) * w;
    const y = i % 2 === 0 ? h * 0.82 : h * 0.18;
    pts.push(`${x.toFixed(1)} ${y.toFixed(1)}`);
  }
  return `M${pts.join('L')}`;
}

/** Expands a bracket's `label` ("{n} failed searches") with the number of lines it spans so far. */
export const bracketLabel = (label, n) => String(label ?? '').replace(/\{n\}/g, String(n));

/**
 * A terminal's output lines without the blank left margin they all share (spaces or tabs; blank lines
 * don't count): `dedent: true` on a terminal, so a right-aligned counter's padding doesn't push the
 * line past a narrow window. Only that shared margin goes; every other character stays.
 */
export function dedentLines(lines) {
  const pads = lines.filter((l) => l.trim()).map((l) => /^[ \t]*/.exec(l)[0].length);
  const n = pads.length ? Math.min(...pads) : 0;
  return n ? lines.map((l) => (l.trim() ? l.slice(n) : l)) : lines;
}
