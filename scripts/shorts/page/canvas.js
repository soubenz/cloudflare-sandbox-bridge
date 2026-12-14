/**
 * The `canvas` visual: one persistent scene that builds up while the narration
 * runs, in the manner of a whiteboard explainer. A scene declares its elements
 * once (chips, nodes, arrows, packets, lists, cards, a terminal...), all hidden
 * unless `visible: true`. Each segment's `beats` then change it on a word:
 * show / hide an element, draw an arrow, send a packet along it, put a dashed
 * focus box round something, pulse a ring, dim, move, recolour or retext,
 * switch the layout to `split` (the terminal beside or under the canvas), start
 * the terminal typing (`run`) and light a highlight (`mark`).
 *
 * Elements sit on a 1000 x 700 grid (`pos: [x, y]` is the element's centre),
 * scaled to the frame, so one scene serves both formats. Like everything on
 * the page, update(t) depends on t alone.
 */

import { THEMES } from './themes/index.js';
import { createSketch } from './themes/sketch.js';
import { DARK_PALETTE, PHONE } from './themes/brand.js';
import { STUDIO, storyPanel, studioLayout, surfaceLayout } from './themes/studio.js';
import { barLength, bracketLabel, dedentLines, figureSvg, figuresRowSvg, formatCount, valueAt, zigzagPath } from './tricks.js';
import { buildStoryElement, lookOf, SCENERY_KINDS, STORY_KINDS, updatePerson } from './story.js';

/** The colour names a script can use, in the dark boards' shades (themes/brand.js holds every theme's). */
export const PALETTE = DARK_PALETTE;
/**
 * On the navy board (the site's #0a0f2c family) white and grey lean blue. Every
 * colour keeps at least 5:1 contrast on the lightest part of the navy gradient
 * (#141c4a); the actor colours are 5.8:1 (red) to 11:1 (yellow).
 */
const PALETTES = { black: PALETTE, navy: { ...PALETTE, white: '#e8ebf7', grey: '#9aa2c4' } };

/** How an element enters: `pop` (scale with overshoot) or `write` (revealed left to right, like handwriting). */
const WRITE_KINDS = new Set(['title', 'kicker', 'text', 'count']);
const PULSE_KINDS = new Set(['node', 'chip', 'circle', 'list', 'card', 'bubble', 'icon', 'logo', 'chat', 'dots']);
/** Elements whose lines can carry highlights that a `mark` beat lights. */
const MARKED_KINDS = new Set(['card', 'chat']);
/** The default grid; a scene may set its own per format (`grid: { vertical: [w, h], landscape: [w, h] }`). */
const GRID = [1000, 700];

/** Where the canvas (and, in `split`, the terminal) sits in each format, in frame pixels. */
export const REGIONS = {
  vertical: {
    canvas: { canvas: { x: 40, y: 150, w: 1000, h: 700 } },
    split: { canvas: { x: 140, y: 118, w: 800, h: 560 }, term: { x: 40, y: 690, w: 1000, h: 470 } },
  },
  landscape: {
    canvas: { canvas: { x: 330, y: 100, w: 1260, h: 860 } },
    split: { canvas: { x: 30, y: 170, w: 1020, h: 714 }, term: { x: 1080, y: 130, w: 810, h: 820 } },
  },
};

/**
 * The phone layout (themes/brand.js PHONE): in the vertical format the scene (its board, and the
 * terminal beside it when it has one) is scaled and centred to fill the area above the captions
 * (under the apps' top bar), instead of sitting at the top with the lower half empty. `regions` in frame pixels
 * are mapped through the same fit, so a scene's own `regions` keep their meaning.
 */
function phoneFit(regions, W, H, hasTerm) {
  const fitted = (r) => { const s = Math.min(r.w / W, r.h / H); return { x: r.x + (r.w - W * s) / 2, y: r.y + (r.h - H * s) / 2, w: W * s, h: H * s }; };
  const boxes = [fitted(regions.canvas.canvas)];
  if (hasTerm) boxes.push(fitted(regions.split.canvas), regions.split.term);
  const x0 = Math.min(...boxes.map((b) => b.x));
  const y0 = Math.min(...boxes.map((b) => b.y));
  const x1 = Math.max(...boxes.map((b) => b.x + b.w));
  const y1 = Math.max(...boxes.map((b) => b.y + b.h));
  const A = PHONE.area;
  const s = Math.min(A.w / (x1 - x0), A.h / (y1 - y0), PHONE.maxScale);
  const ox = A.x + (A.w - (x1 - x0) * s) / 2;
  const oy = A.y + (A.h - (y1 - y0) * s) / 2;
  const map = (r) => r && { x: ox + (r.x - x0) * s, y: oy + (r.y - y0) * s, w: r.w * s, h: r.h * s };
  return { canvas: { canvas: map(regions.canvas.canvas) }, split: { ...regions.split, canvas: map(regions.split.canvas), term: map(regions.split.term) } };
}

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, k) => a + (b - a) * k;
const easeOut = (x) => 1 - Math.pow(1 - clamp(x, 0, 1), 3);
const easeInOut = (x) => { x = clamp(x, 0, 1); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const backOut = (x) => { x = clamp(x, 0, 1); const c = 1.7; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
const asList = (x) => (x == null ? [] : Array.isArray(x) ? x : [x]);
const SVG = 'http://www.w3.org/2000/svg';

function h(tag, cls, text) {
  const el = document.createElement(tag);
  if (cls) el.className = cls;
  if (text != null) el.textContent = text;
  return el;
}
function s(tag, attrs = {}) {
  const el = document.createElementNS(SVG, tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  return el;
}
/** Text with emoji in the colour emoji font. */
function rich(el, text) {
  for (const p of String(text ?? '').split(/(\p{Extended_Pictographic}️?)/u)) {
    if (!p) continue;
    if (/\p{Extended_Pictographic}/u.test(p)) el.appendChild(h('span', 'emoji', p));
    else el.appendChild(document.createTextNode(p));
  }
  return el;
}

/** Line icons, 24-unit grid, drawn in the element's colour. */
const ICONS = {
  agent: '<rect x="4" y="7" width="16" height="12" rx="3"/><circle cx="9" cy="13" r="1.4"/><circle cx="15" cy="13" r="1.4"/><path d="M12 7V4M10 4h4"/>',
  server: '<rect x="4" y="4" width="16" height="7" rx="2"/><rect x="4" y="13" width="16" height="7" rx="2"/><path d="M8 7.5h.01M8 16.5h.01"/>',
  gateway: '<path d="M5 21V9a7 7 0 0 1 14 0v12"/><path d="M3 21h18M12 13v4"/>',
  key: '<circle cx="8" cy="12" r="4"/><path d="M12 12h9M18 12v3M21 12v2"/>',
  clock: '<circle cx="12" cy="12" r="8"/><path d="M12 7v5l3 2"/>',
  cloud: '<path d="M7 18h10a4 4 0 0 0 .5-8A6 6 0 0 0 6 11a3.5 3.5 0 0 0 1 7z"/>',
  warn: '<path d="M12 4l9 16H3z"/><path d="M12 10v4M12 17h.01"/>',
  check: '<path d="M5 12l4 4 10-10"/>',
  cross: '<path d="M6 6l12 12M18 6L6 18"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  log: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/>',
  model: '<path d="M9 4a3 3 0 0 0-3 3 3 3 0 0 0-2 5 3 3 0 0 0 2 5 3 3 0 0 0 6 1V5a3 3 0 0 0-3-1zM15 4a3 3 0 0 1 3 3 3 3 0 0 1 2 5 3 3 0 0 1-2 5 3 3 0 0 1-6 1"/>',
  shield: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/>',
  calendar: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M8 3v4M16 3v4M14 20l2-3 2 2 2-3"/>',
  mail: '<rect x="3" y="6" width="18" height="13" rx="2"/><path d="M3 8l9 6 9-6"/>',
  search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L21 21"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M5 19l1.5-1.5M17.5 6.5L19 5"/>',
  // the badges of a do / don't box (`versus`)
  no: '<circle cx="12" cy="12" r="10"/><path d="M8 8l8 8M16 8l-8 8"/>',
  yes: '<circle cx="12" cy="12" r="10"/><path d="M7 12.5l3.5 3.5L17 8.5"/>',
};
/** The built-in icon names; any other `icon:` name comes from the asset library (render.mjs checks). */
export const ICON_NAMES = Object.keys(ICONS);
function icon(name, size, lib = null) {
  if (lib) return asset(lib, size);
  const span = h('span', 'cv-ico');
  span.innerHTML = `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${ICONS[name] || ICONS.server}</svg>`;
  return span;
}
/**
 * An asset of scripts/shorts/page/assets, inlined by render.mjs ({ kind, svg, aspect }), `size` px tall.
 * An icon draws in currentColor, so it takes the element's colour. A brand mark keeps the colours
 * of its file (the ones its owner permits) and gets clear space round it; nothing here recolours it.
 */
function asset(a, size) {
  const span = h('span', a.kind === 'brand' ? 'cv-mark' : 'cv-ico');
  span.innerHTML = a.svg;
  const svg = span.firstElementChild;
  if (svg) {
    svg.setAttribute('height', String(size));
    svg.setAttribute('width', String(Math.round(size * (a.aspect || 1))));
    if (a.kind === 'icon') svg.setAttribute('stroke-width', '1.8');
  }
  if (a.kind === 'brand') span.style.padding = `${Math.round(size * 0.18)}px`;
  return span;
}

// --- syntax colours for terminal and card lines ------------------------------------------

const JSONISH = /(https?:\/\/[^\s"']+)|("(?:[^"\\]|\\.)*")(\s*:)?|\b(true|false|null)\b|(-->|<--)|(-?\b\d+(?:\.\d+)?\b)/g;
function lineSpans(line, highlights, colorOf, syntax = true) {
  const cls = new Array(line.length).fill('');
  const mark = (a, b, c) => { for (let i = a; i < b; i++) cls[i] = c; };
  let m;
  JSONISH.lastIndex = 0;
  while (syntax && (m = JSONISH.exec(line))) {
    if (m[1]) mark(m.index, m.index + m[0].length, 'tk-url');
    else if (m[2]) mark(m.index, m.index + m[2].length, m[3] ? 'tk-key' : 'tk-str');
    else if (m[4]) mark(m.index, m.index + m[0].length, 'tk-lit');
    else if (m[5]) mark(m.index, m.index + m[0].length, 'tk-arrow');
    else if (m[6]) mark(m.index, m.index + m[0].length, 'tk-num');
  }
  const hl = new Array(line.length).fill(-1);
  highlights.forEach((spec, i) => {
    if (spec.lines && !new RegExp(spec.lines).test(line)) return;
    const re = new RegExp(spec.match, 'g');
    let x;
    while ((x = re.exec(line))) {
      if (!x[0].length) { re.lastIndex++; continue; }
      for (let k = x.index; k < x.index + x[0].length; k++) hl[k] = i;
    }
  });
  const frag = document.createDocumentFragment();
  const marks = [];
  let i = 0;
  while (i < line.length) {
    const hi = hl[i];
    let j = i;
    while (j < line.length && hl[j] === hi) j++;
    let host = frag;
    if (hi >= 0) {
      host = h('span', 'cv-hl');
      host.style.setProperty('--c', colorOf(highlights[hi].color || 'green'));
      marks.push({ node: host, id: highlights[hi].id });
      frag.appendChild(host);
    }
    let a = i;
    while (a < j) {
      let b = a;
      while (b < j && cls[b] === cls[a]) b++;
      const text = line.slice(a, b);
      host.appendChild(cls[a] ? h('span', cls[a], text) : document.createTextNode(text));
      a = b;
    }
    i = j;
  }
  return { frag, marks };
}

/** "0,2,5-10" -> [0, 2, 5, 6, ..., 10] */
function lineSet(spec, n) {
  if (spec == null) return [...Array(n).keys()];
  const out = [];
  for (const part of String(spec).split(',')) {
    const [a, b] = part.split('-').map((x) => Number(x.trim()));
    for (let k = a; k <= (Number.isFinite(b) ? b : a); k++) if (k >= 0 && k < n) out.push(k);
  }
  return out;
}

// --- the scene ------------------------------------------------------------------------------

/**
 * A value for this format: `{ vertical: x, landscape: y }` picks one, anything else is shared.
 * Elements may carry `vertical: { ... }` / `landscape: { ... }` overrides (pos, size, scale, width, ...)
 * so one scene can be laid out tall for the vertical frame and wide for the landscape one.
 */
function forFormat(x, format) {
  if (x && typeof x === 'object' && !Array.isArray(x) && ('vertical' in x || 'landscape' in x) && Object.keys(x).every((k) => k === 'vertical' || k === 'landscape')) return x[format];
  return x;
}
function specFor(spec, format) {
  if (!spec || typeof spec !== 'object' || !(spec.vertical || spec.landscape)) return spec;
  const { vertical, landscape, ...rest } = spec;
  return { ...rest, ...((format === 'landscape' ? landscape : vertical) || {}) };
}

export function buildCanvas(v, { format = 'vertical', theme = 'navy', pace = {}, fit = false, pages: ownPages = null } = {}) {
  const scene = v.scene || {};
  const [W, H] = forFormat(scene.grid, format) || GRID;
  const colorMap = v.colors || {};
  // A theme (themes/index.js) may bring its own palette, a hand-drawn renderer, and turn off the pop and pulse.
  const TH = THEMES[theme] || {};
  const pal = TH.palette ? { ...PALETTE, ...TH.palette } : PALETTES[theme] || PALETTE;
  const POP = TH.pop !== false;
  const colorOf = (name) => {
    if (!name) return pal.white;
    const mapped = colorMap[name] ?? name;
    return pal[mapped] || (/^#/.test(mapped) ? mapped : pal.white);
  };
  const ENTER = pace.enter ?? 0.7;
  const PAGE_T = pace.pageTransition ?? 0.6;
  const PACKET = pace.packet ?? 1.2;
  const DRIFT = pace.drift ?? 0;
  const PULSE = Boolean(pace.pulse ?? 1) && TH.pulse !== false;
  const CARD_HOLD = pace.cardHold ?? 1.4;
  // A scene may move the canvas and the split terminal for one format (`regions: { landscape: { split: { term: {...} } } }`).
  const own = (scene.regions || {})[format] || {};
  const base = REGIONS[format] || REGIONS.vertical;
  let regions = { canvas: { ...base.canvas, ...(own.canvas || {}) }, split: { ...base.split, ...(own.split || {}) } };
  if (fit && format === 'vertical') {
    const hasTerm = Object.values(scene.elements || {}).some((e) => e && e.type === 'terminal');
    regions = phoneFit(regions, W, H, hasTerm);
  }
  // The studio (themes/studio.js): one slate, the whole frame (the backdrop), and a fixed stage on it.
  // The board's grid fills the stage (surface `board`), or steps back and fades while a terminal
  // window shows on a monitor (surface `terminal`). A scene's own `regions` don't apply: the frame is
  // the same for every video.
  const STU = TH.studio ? studioLayout(format) : null;
  if (STU) regions = { canvas: { canvas: STU.inner }, split: { canvas: STU.dockInner, term: { x: 0, y: 0, w: STU.screen.w, h: STU.screen.h } } };

  const root = h('div', `cv-root${TH.sketch ? ' sk' : ''}${STU ? ' st' : ''}`);
  if (STU && TH.story) {
    // A story page: its things stay inside the comic panel (studio.js storyPanel: the whole frame, full
    // bleed), whatever slides or pops.
    const P = storyPanel(format);
    const [FW, FH] = (STUDIO[format] || STUDIO.vertical).size;
    root.style.clipPath = `inset(${P.y}px ${FW - P.x - P.w}px ${FH - P.y - P.h}px ${P.x}px round ${P.r}px)`;
  }
  const cv = h('div', 'cv');
  cv.style.width = `${W}px`;
  cv.style.height = `${H}px`;
  const studio = {};
  root.appendChild(cv);
  const under = s('svg', { class: 'cv-svg', viewBox: `0 0 ${W} ${H}`, width: W, height: H });
  const over = s('svg', { class: 'cv-svg cv-over', viewBox: `0 0 ${W} ${H}`, width: W, height: H });
  cv.appendChild(under);
  const layer = h('div', 'cv-layer');
  cv.appendChild(layer);
  cv.appendChild(over);
  // Whiteboard and chalkboard: outlines, arrows and hand-written words are redrawn as strokes (themes/sketch.js).
  const sk = TH.sketch ? createSketch({ theme: TH, cv, layer, W, H, colorOf }) : null;
  if (STU) {
    // The monitor, over the slate.
    studio.monitor = root.appendChild(h('div', 'st-monitor'));
    Object.assign(studio.monitor.style, { left: `${STU.monitor.x}px`, top: `${STU.monitor.y}px`, width: `${STU.monitor.w}px`, height: `${STU.monitor.h}px` });
    studio.monitor.appendChild(h('i', 'st-cam'));
    studio.monitor.appendChild(h('i', 'st-chin'));
    studio.screen = studio.monitor.appendChild(h('div', 'st-screen'));
    Object.assign(studio.screen.style, { left: `${STU.screen.x - STU.monitor.x}px`, top: `${STU.screen.y - STU.monitor.y}px`, width: `${STU.screen.w}px`, height: `${STU.screen.h}px` });
    if (STU.stand) { const st = studio.monitor.appendChild(h('div', 'st-stand')); st.style.height = `${STU.stand.h}px`; }
  }
  const brackets = [];

  // Element state is folded from events (t-sorted) every frame.
  const items = new Map(); // id -> { spec, node, kind, ev: [] , hw, hh }
  const sceneEv = [];
  const terminals = [];

  let lastDock = 0;
  let lastPop = 0; // the studio monitor's pop (1: fully up); its words are measured only then, not while it opens or closes
  function addItem(id, spec, node, kind) {
    const it = { id, spec, node, kind, ev: [], hw: 0, hh: 0, pos: spec.pos ? [...spec.pos] : [W / 2, H / 2] };
    if (node?.dataset) node.dataset.id = id;
    items.set(id, it);
    return it;
  }

  // Each page with a `title` gets a hand-written heading that writes on as the page opens.
  const pageList = scene.pages || [];
  const allElements = {};
  for (const [id, spec] of Object.entries(scene.elements || {})) allElements[id] = specFor(spec, format);
  for (const pg of pageList) {
    if (pg.title) allElements[`__title_${pg.id}`] = { type: 'title', text: pg.title, size: pg.titleSize || 48, width: 'auto', underline: true, pos: forFormat(pg.titlePos, format) || [W / 2, 62], page: pg.id, visible: true, color: pg.color };
  }

  for (const [id, spec] of Object.entries(allElements)) {
    const type = spec.type;
    const c = colorOf(spec.color);
    if (type === 'arrow') {
      const g = s('g', { class: 'cv-arrow' });
      const path = s('path', { class: 'cv-arrow-line', stroke: c, 'stroke-dasharray': spec.dashed ? '10 9' : 'none' });
      const head = s('path', { class: 'cv-arrow-head', fill: c, visibility: spec.head === false ? 'hidden' : 'visible' });
      g.append(path, head);
      let label = null;
      if (spec.label) {
        label = h('div', 'cv-el cv-arrow-label', spec.label);
        label.dataset.id = id;
        label.style.setProperty('--c', c);
        if (spec.labelSize) label.style.fontSize = `${spec.labelSize}px`;
        if (spec.labelWidth) Object.assign(label.style, { width: `${spec.labelWidth}px`, whiteSpace: 'normal', textAlign: 'center', lineHeight: '1.1' });
        layer.appendChild(label);
      }
      under.appendChild(g);
      const it = addItem(id, spec, g, 'arrow');
      Object.assign(it, { path, head, label });
      continue;
    }
    if (type === 'mesh') {
      // Many lines at once: every point of `from` to every point of `to`, or each one to and from a hub (`via`).
      const g = s('g', { class: 'cv-mesh' });
      under.appendChild(g);
      const it = addItem(id, spec, g, 'mesh');
      it.lines = [];
      if (spec.label) {
        // A count or caption for the whole mesh, at `labelPos` (default: under it).
        it.label = h('div', 'cv-el cv-mesh-label', spec.label);
        it.label.style.setProperty('--c', colorOf(spec.labelColor || 'user'));
        layer.appendChild(it.label);
      }
      continue;
    }
    if (type === 'packet') {
      // A label with line breaks rides as a small rounded block, one line per row.
      const node = h('div', `cv-el cv-packet${String(spec.label || '').includes('\n') ? ' multi' : ''}`, spec.label || '');
      node.style.setProperty('--c', c);
      layer.appendChild(node);
      addItem(id, spec, node, 'packet');
      continue;
    }
    if (type === 'terminal') {
      const term = buildTerminal(id, spec, colorOf, { studio: Boolean(STU) });
      if (spec.size) term.el.style.setProperty('--term-size', `${spec.size}px`);
      (STU ? studio.screen : root).appendChild(term.el);
      const it = addItem(id, spec, term.el, 'terminal');
      it.term = term;
      terminals.push(it);
      continue;
    }
    let node;
    if (type === 'kicker') node = h('div', 'cv-el cv-kicker', spec.text);
    else if (type === 'title') {
      node = rich(h('div', `cv-el cv-title${spec.underline ? ' underline' : ''}`), spec.text);
      if (spec.size) node.style.fontSize = `${spec.size}px`;
      // `width: auto` sizes the title to its words, so writing it on reveals text, not an empty line.
      if (spec.width) node.style.width = spec.width === 'auto' ? 'max-content' : `${spec.width}px`;
      if (spec.width === 'auto') node.style.maxWidth = '920px';
    } else if (type === 'text') {
      node = rich(h('div', `cv-el cv-text font-${spec.font || 'hand'}`), spec.text);
      if (spec.size) node.style.fontSize = `${spec.size}px`;
      if (spec.width) node.style.width = `${spec.width}px`;
    } else if (type === 'chip') {
      node = h('div', `cv-el cv-chip font-${spec.font || 'hand'}`);
      if (spec._mark) node.appendChild(asset(spec._mark, 34));
      else if (spec.icon) node.appendChild(icon(spec.icon, 32, spec._icon));
      rich(node.appendChild(h('span', 'cv-label')), spec.text);
      if (spec.sub) node.appendChild(h('span', 'cv-sub', spec.sub));
    } else if (type === 'node') {
      node = h('div', 'cv-el cv-node');
      if (spec._mark) node.appendChild(asset(spec._mark, 52));
      else if (spec.icon) node.appendChild(icon(spec.icon, 50, spec._icon));
      const txt = h('div', 'cv-node-text');
      rich(txt.appendChild(h('div', 'cv-label')), spec.label);
      if (spec.sub) txt.appendChild(h('div', 'cv-sub', spec.sub));
      node.appendChild(txt);
      if (spec.width) node.style.width = `${spec.width}px`;
    } else if (type === 'chat') {
      // A chat window: a title bar, then bubbles; `highlight` marks words in them.
      node = h('div', 'cv-el cv-chat');
      if (spec.width) node.style.width = `${spec.width}px`;
      if (spec.title || spec._mark) {
        const bar = node.appendChild(h('div', 'cv-chat-bar'));
        if (spec._mark) bar.appendChild(asset(spec._mark, 30));
        rich(bar.appendChild(h('span')), spec.title ?? spec._mark.name);
      }
      const marks = [];
      for (const m of spec.messages || []) {
        const b = h('div', `cv-chat-msg side-${m.side || 'left'}`);
        b.style.setProperty('--c', colorOf(m.color || spec.color));
        if (m._mark) b.appendChild(asset(m._mark, 26));
        const sp = lineSpans(String(m.text), spec.highlight || [], colorOf, false);
        b.appendChild(sp.frag);
        marks.push(...sp.marks);
        node.appendChild(b);
      }
      node.style.setProperty('--c', c);
      layer.appendChild(node);
      const it = addItem(id, spec, node, 'chat');
      it.marks = marks;
      continue;
    } else if (type === 'box') {
      // A box drawn round other elements (declare it before them): dashed unless `dashed: false`, a label at its top.
      node = h('div', `cv-el cv-box${spec.dashed === false ? ' solid' : ''}${spec.labelAt === 'bottom' ? ' label-bottom' : ''}`);
      const [bw, bh] = spec.size || [300, 200];
      node.style.width = `${bw}px`;
      node.style.height = `${bh}px`;
      if (spec.label != null) rich(node.appendChild(h('div', 'cv-label')), spec.label);
      if (spec.label != null && spec.labelSize) node.lastChild.style.fontSize = `${spec.labelSize}px`;
    } else if (type === 'dots') {
      // A column (or `row: true`) of `n` small dots: a crowd of agents or servers.
      node = h('div', `cv-el cv-dots${spec.row ? ' row' : ''}`);
      if (spec.gap != null) node.style.gap = `${spec.gap}px`;
      for (let k = 0; k < (spec.n || 3); k++) {
        const d = h('i');
        if (spec.size) { d.style.width = `${spec.size}px`; d.style.height = `${spec.size}px`; }
        node.appendChild(d);
      }
    } else if (type === 'circle') {
      node = h('div', 'cv-el cv-circle', spec.text ?? '');
    } else if (type === 'bubble') {
      node = rich(h('div', `cv-el cv-bubble side-${spec.side || 'left'}${spec.thought ? ' thought' : ''}`), spec.text);
      if (spec.width) node.style.maxWidth = `${spec.width}px`;
      // `tag: "Customer"` names who speaks, on a small pill at the bubble's top edge (the comics' speaker tag).
      if (spec.tag) node.prepend(h('div', 'cv-bubble-tag', spec.tag));
      // `stamp: "Guess"` slams a small stamp onto the bubble's corner, as part of the bubble.
      if (spec.stamp) node.appendChild(h('div', 'cv-bubble-stamp', spec.stamp));
    } else if (type === 'stamp') {
      node = h('div', 'cv-el cv-stamp', spec.text);
      if (spec.size) node.style.fontSize = `${spec.size}px`;
    } else if (type === 'icon') {
      // A built-in icon (`icon: name`) or a library one (`id`), with an optional label under it.
      node = h('div', 'cv-el cv-icon');
      node.appendChild(icon(spec.icon, spec.size || 64, spec._icon));
      if (spec.label) rich(node.appendChild(h('div', 'cv-label')), spec.label);
      if (spec.label && spec.labelSize) node.lastChild.style.fontSize = `${spec.labelSize}px`;
    } else if (type === 'logo') {
      // A brand mark (`id`), always with the product's name beside it (or under it: `labelAt: below`).
      if (!spec._mark) throw new Error(`scene "${scene.id || v.segment}": logo "${id}" was not resolved against the asset manifest (render it with render.mjs)`);
      node = h('div', `cv-el cv-logo${spec.labelAt === 'below' ? ' below' : ''}`);
      node.appendChild(asset(spec._mark, spec.size || 64));
      rich(node.appendChild(h('div', 'cv-label')), spec.label || spec._mark.name);
      if (spec.labelSize) node.lastChild.style.fontSize = `${spec.labelSize}px`;
    } else if (type === 'list') {
      node = h('div', `cv-el cv-list${spec.row ? ' row' : ''}${spec.cols ? ' cols' : ''}`);
      if (spec.cols) node.style.gridTemplateColumns = `repeat(${spec.cols}, max-content)`;
      if (spec.title) node.appendChild(h('div', 'cv-list-title', spec.title));
      if (spec.title && spec.titleSize) node.lastChild.style.fontSize = `${spec.titleSize}px`;
      const it = addItem(id, spec, node, 'list');
      it.children = (spec.items || []).map((x, k) => {
        const item = typeof x === 'string' ? { text: x } : x;
        const chip = h('div', `cv-chip font-${item.font || spec.font || 'mono'}`);
        if (item._mark) chip.appendChild(asset(item._mark, 30));
        else if (item.icon) chip.appendChild(icon(item.icon, 28, item._icon));
        rich(chip.appendChild(h('span', 'cv-label')), item.text);
        chip.style.setProperty('--c', colorOf(item.color || spec.color));
        node.appendChild(chip);
        const child = { id: `${id}/${k}`, node: chip, ev: [], gated: Boolean(spec.gate) };
        items.set(child.id, { ...child, kind: 'item', spec: item, parent: it });
        return items.get(child.id);
      });
      node.style.setProperty('--c', c);
      layer.appendChild(node);
      continue;
    } else if (type === 'card') {
      node = h('div', 'cv-el cv-card');
      if (spec.title) node.appendChild(h('div', 'cv-card-title', spec.title));
      const marks = [];
      const reveals = [];
      for (const line of spec.lines || []) {
        // A line may be { text, reveal: <highlight id> }: its room is kept, and it shows once that highlight is marked.
        const row = h('div', 'cv-card-line');
        if (typeof line === 'object' && line.size) row.style.fontSize = `${line.size}px`;
        if (typeof line === 'object' && line.color) row.style.color = colorOf(line.color);
        const sp = lineSpans(typeof line === 'object' ? line.text : line, spec.highlight || [], colorOf, !(typeof line === 'object' && line.plain));
        row.appendChild(sp.frag);
        marks.push(...sp.marks);
        node.appendChild(row);
        if (typeof line === 'object' && line.reveal) reveals.push({ row, id: line.reveal });
      }
      const it = addItem(id, spec, node, 'card');
      it.marks = marks;
      it.reveals = reveals;
      node.style.setProperty('--c', c);
      layer.appendChild(node);
      continue;
    } else if (type === 'figure' || type === 'figures') {
      // A stick figure in a `pose`, or a row of `n` of them holding hands (`figures`; tricks.js).
      const f = type === 'figure' ? figureSvg(spec.pose || 'stand', spec.flip) : figuresRowSvg(spec.n || 3, { hands: spec.hands !== false, gap: spec.gap });
      const size = spec.size || 150;
      node = h('div', 'cv-el cv-figure');
      const ico = node.appendChild(h('span', 'cv-ico'));
      ico.innerHTML = `<svg viewBox="0 0 ${f.w} ${f.h}" width="${((size * f.w) / f.h).toFixed(1)}" height="${size}" fill="none" stroke="currentColor" stroke-width="${spec.weight || 3.4}" stroke-linecap="round" stroke-linejoin="round">${f.inner}</svg>`;
      if (spec.label) rich(node.appendChild(h('div', 'cv-label')), spec.label);
      if (spec.label && spec.labelSize) node.lastChild.style.fontSize = `${spec.labelSize}px`;
    } else if (type === 'bar') {
      // A bar drawn to scale: `value` of `max` is that share of `length`; a `value:` beat grows it.
      node = h('div', 'cv-el cv-bar');
      node.style.width = `${spec.length || 800}px`;
      node.style.setProperty('--th', `${spec.thickness || 24}px`);
      if (spec.track !== false) node.appendChild(h('div', 'cv-bar-track'));
      node.appendChild(h('div', 'cv-bar-fill'));
      if (spec.label != null) {
        const lab = rich(node.appendChild(h('div', `cv-bar-label cv-label${spec.labelAt === 'below' ? ' below' : ''}`)), spec.label);
        if (spec.labelSize) lab.style.fontSize = `${spec.labelSize}px`;
      }
    } else if (type === 'count') {
      // A number that rolls to a new value on a `value:` beat.
      node = h('div', 'cv-el cv-text font-hand cv-count', formatCount(spec.value ?? 0, spec));
      if (spec.size) node.style.fontSize = `${spec.size}px`;
    } else if (type === 'versus') {
      // A do / don't box: a ✗ cell and a ✓ cell of the same size, side by side (or `stack`ed). Each
      // cell is a child (`id/0` the ✗, `id/1` the ✓) that shows on its own beat unless `gate: false`.
      node = h('div', `cv-el cv-versus${spec.stack ? ' stack' : ''}`);
      if (spec.gap != null) node.style.gap = `${spec.gap}px`;
      const [cw, ch] = spec.size || [420, 300];
      const it = addItem(id, spec, node, 'versus');
      const cells = [{ mark: 'no', text: spec.bad ?? "don't", color: spec.badColor || 'red' }, { mark: 'yes', text: spec.good ?? 'do', color: spec.goodColor || 'green' }];
      it.children = cells.map((cell, k) => {
        const el = h('div', 'cv-vs-cell sk-box');
        Object.assign(el.style, { width: `${cw}px`, height: `${ch}px` });
        el.style.setProperty('--c', colorOf(cell.color));
        const head = el.appendChild(h('div', 'cv-vs-head'));
        head.appendChild(icon(cell.mark, spec.badge || 52));
        rich(head.appendChild(h('span', 'cv-label')), cell.text);
        if (spec.labelSize) head.lastChild.style.fontSize = `${spec.labelSize}px`;
        node.appendChild(el);
        const child = { id: `${id}/${k}`, node: el, ev: [], gated: spec.gate !== false, kind: 'item', spec: cell, parent: it };
        items.set(child.id, child);
        return child;
      });
      node.style.setProperty('--c', c);
      layer.appendChild(node);
      continue;
    } else if (type === 'timeline') {
      // Two clocks, two rulers: lanes of time over one ticked axis. Each lane is a child (`id/0`, ...)
      // whose coloured spans fill in left to right over `grow` seconds once it is shown.
      node = h('div', 'cv-el cv-timeline');
      const len = spec.length || 900;
      node.style.setProperty('--len', `${len}px`);
      if (spec.labelWidth) node.style.setProperty('--lw', `${spec.labelWidth}px`);
      const it = addItem(id, spec, node, 'timeline');
      it.children = (spec.lanes || []).map((lane, k) => {
        const row = h('div', 'cv-tl-lane');
        row.style.setProperty('--c', colorOf(lane.color || spec.color));
        rich(row.appendChild(h('div', 'cv-tl-label cv-label')), lane.label ?? '');
        const track = row.appendChild(h('div', 'cv-tl-track'));
        track.appendChild(h('i', 'cv-tl-line sk-line'));
        const spans = (lane.spans || []).map((sp) => {
          const el = h('div', 'cv-tl-span');
          const a = sp.from ?? 0;
          const b = sp.to ?? 1;
          Object.assign(el.style, { left: `${a * 100}%`, width: `${(b - a) * 100}%` });
          el.style.setProperty('--c', colorOf(sp.color || lane.color || spec.color));
          if (sp.label) rich(el.appendChild(h('span', 'cv-tl-span-label')), sp.label);
          track.appendChild(el);
          return { el, from: a, to: b };
        });
        node.appendChild(row);
        const child = { id: `${id}/${k}`, node: row, ev: [], gated: spec.gate !== false, kind: 'item', spec: lane, parent: it, spans, grow: lane.grow ?? spec.grow ?? 2.4 };
        items.set(child.id, child);
        return child;
      });
      const axis = node.appendChild(h('div', 'cv-tl-axis'));
      const n = spec.ticks ?? 10;
      let ticks = '';
      for (let k = 0; k <= n; k++) ticks += `M${((k * (len - 16)) / n).toFixed(1)} 4V${k % 5 === 0 ? 18 : 12}`;
      const ax = axis.appendChild(h('span', 'cv-ico'));
      ax.innerHTML = `<svg viewBox="0 0 ${len} 22" width="${len}" height="22" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M0 4H${len - 2}"/><path d="${ticks}"/><path d="M${len - 14} -3L${len - 2} 4L${len - 14} 11"/></svg>`;
      if (spec.axis !== false) rich(axis.appendChild(h('span', 'cv-tl-axis-label')), spec.axis ?? 'time');
      node.style.setProperty('--c', colorOf(spec.color || 'grey'));
      layer.appendChild(node);
      continue;
    } else if (type === 'magnifier') {
      // A call-out: a lens of radius `r` beside the wide view, a dashed leader to its subject (`target`,
      // plus `offset`, or a `point`), and the detail big inside it (`text`, a small `sub` line above).
      const r = spec.r || 110;
      node = h('div', 'cv-el cv-mag');
      Object.assign(node.style, { width: `${2 * r}px`, height: `${2 * r}px` });
      node.appendChild(h('div', 'cv-mag-lens sk-ring'));
      node.appendChild(h('div', 'cv-mag-rim sk-ring thin'));
      const body = node.appendChild(h('div', 'cv-mag-body'));
      if (spec.sub) rich(body.appendChild(h('div', 'cv-mag-sub')), spec.sub);
      const txt = rich(body.appendChild(h('div', `cv-mag-text cv-label font-${spec.font || 'mono'}`)), spec.text ?? '');
      if (spec.size) txt.style.fontSize = `${spec.size}px`;
      node.style.setProperty('--c', c);
      layer.appendChild(node);
      const it = addItem(id, spec, node, 'magnifier');
      it.leader = s('path', { class: 'cv-mag-leader', stroke: c, 'stroke-dasharray': '10 9' });
      it.dot = s('circle', { class: 'cv-mag-leader', stroke: c, r: 16 });
      under.append(it.leader, it.dot);
      continue;
    } else if (type === 'panel') {
      // A numbered step panel: a frame, a medallion with its number on the corner, a small picture
      // made of chips (`items`; `strike: true` scribbles one out, "→" stays plain), a title under it.
      node = h('div', 'cv-el cv-panel sk-box');
      const [pw, ph] = spec.size || [360, 240];
      Object.assign(node.style, { width: `${pw}px`, height: `${ph}px` });
      const badge = node.appendChild(h('div', 'cv-panel-badge sk-ring'));
      badge.appendChild(h('span', 'cv-panel-n', String(spec.n ?? '')));
      const row = node.appendChild(h('div', 'cv-panel-items'));
      for (const x of spec.items || []) {
        const item = typeof x === 'string' ? { text: x } : x;
        const plain = item.plain ?? /^[→←↓↑+=×]$/.test(item.text);
        const chip = row.appendChild(h('div', plain ? 'cv-panel-plain font-hand' : `cv-chip sk-box font-${item.font || 'mono'}`));
        rich(chip.appendChild(h('span')), item.text);
        chip.style.setProperty('--c', colorOf(item.color || spec.color));
        if (spec.itemSize) chip.style.fontSize = `${spec.itemSize}px`;
        if (item.strike) {
          const z = chip.appendChild(h('span', 'cv-ico own cv-zig'));
          z.style.setProperty('--c', colorOf('red'));
          z.innerHTML = `<svg viewBox="0 0 100 40" preserveAspectRatio="none" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path vector-effect="non-scaling-stroke" d="${zigzagPath(100, 40, { teeth: 6 })}"/></svg>`;
        }
      }
      if (spec.title) rich(node.appendChild(h('div', 'cv-panel-title cv-label')), spec.title);
      if (spec.title && spec.titleSize) node.lastChild.style.fontSize = `${spec.titleSize}px`;
    } else if (type === 'stack') {
      // A labelled stack of cards: a whole collection as one thing (an index of twelve articles) when
      // the individual items don't matter. The face holds the `label` and a `sub` line; `n` cards peek
      // out behind it, up and to the right.
      const [sw, sh] = spec.size || [300, 190];
      const n = Math.max(1, spec.n ?? 3);
      const off = spec.offset ?? 16;
      node = h('div', 'cv-el cv-stack');
      Object.assign(node.style, { width: `${sw + (n - 1) * off}px`, height: `${sh + (n - 1) * off}px` });
      if (n > 1) {
        // the cards behind: only the edges that show above and right of the face
        let d = '';
        for (let k = 1; k < n; k++) {
          const x = k * off;
          const y = (n - 1 - k) * off;
          d += `M${x} ${y + off}V${y + 9}Q${x} ${y} ${x + 9} ${y}H${x + sw - 9}Q${x + sw} ${y} ${x + sw} ${y + 9}V${y + sh - 9}Q${x + sw} ${y + sh} ${x + sw - 9} ${y + sh}H${x + sw - off}`;
        }
        const back = node.appendChild(h('span', 'cv-ico cv-stack-back'));
        back.innerHTML = `<svg viewBox="0 0 ${sw + (n - 1) * off} ${sh + (n - 1) * off}" width="${sw + (n - 1) * off}" height="${sh + (n - 1) * off}" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`;
      }
      const face = node.appendChild(h('div', 'cv-stack-face sk-box'));
      Object.assign(face.style, { width: `${sw}px`, height: `${sh}px`, top: `${(n - 1) * off}px` });
      const lab = rich(face.appendChild(h('div', `cv-label font-${spec.font || 'hand'}`)), spec.label ?? '');
      if (spec.labelSize) lab.style.fontSize = `${spec.labelSize}px`;
      if (spec.sub != null) {
        const sub = rich(face.appendChild(h('div', 'cv-stack-sub')), spec.sub);
        if (spec.subSize) sub.style.fontSize = `${spec.subSize}px`;
      }
    } else if (type === 'bracket') {
      // A bracket over lines of a terminal (built once every element exists, below).
      brackets.push([id, spec]);
      continue;
    } else if (STORY_KINDS.has(type)) {
      // A story page's things (story.js): a person of the story cast, a desk, app windows, a caption, a sound word.
      // (App windows are dark screens in every theme, so their words and bars take the dark boards' shades.)
      const screenOf = (name) => { const m = colorMap[name] ?? name; return DARK_PALETTE[m] || (/^#/.test(m) ? m : DARK_PALETTE.white); };
      const b = buildStoryElement(id, spec, screenOf);
      b.node.style.setProperty('--c', c);
      layer.appendChild(b.node);
      const it = addItem(id, spec, b.node, type);
      if (b.art) Object.assign(it, { art: b.art, looks: [] });
      if (b.children) {
        it.children = b.children.map((cn, k) => {
          const child = { id: `${id}/${k}`, node: cn, ev: [], gated: Boolean(spec.gate), kind: 'item', spec: spec.items[k], parent: it };
          items.set(child.id, child);
          return child;
        });
      }
      continue;
    } else {
      throw new Error(`scene "${scene.id || v.segment}": element "${id}" has unknown type "${type}"`);
    }
    node.style.setProperty('--c', c);
    layer.appendChild(node);
    addItem(id, spec, node, type);
  }

  // Brackets sit in their terminal's window, over the lines they span.
  for (const [id, spec] of brackets) {
    const T = items.get(spec.on);
    if (!T || T.kind !== 'terminal') throw new Error(`scene "${scene.id || v.segment}": bracket "${id}" needs on: <a terminal element>, not ${spec.on}`);
    const bk = T.term.addBracket(spec, colorOf);
    const it = addItem(id, spec, bk.el, 'bracket');
    it.bk = bk;
  }

  // Which page each element is on: its own `page`, else its arrow's, else its source's. None: it stays across pages.
  for (const it of items.values()) {
    if (it.kind === 'item') continue;
    it.page = it.spec.page ?? null;
  }
  for (const it of items.values()) {
    if ((it.kind === 'arrow' || it.kind === 'mesh') && it.page == null) it.page = items.get(it.spec.from)?.page ?? null;
  }
  for (const it of items.values()) {
    if (it.kind === 'packet' && it.page == null) it.page = items.get(it.spec.on)?.page ?? null;
  }
  const pageEv = [];
  const cardEv = [];
  const eraser = h('div', 'cv-eraser');
  const cardOver = h('div', 'cv-cardover');
  const cardKicker = h('div', 'cv-cardover-kicker');
  const cardTitle = h('div', 'cv-cardover-title');
  cardOver.append(cardKicker, cardTitle);

  // Events from the beats.
  const ev = (id, e) => {
    const it = items.get(id);
    if (it) it.ev.push(e);
  };
  for (const b of v.beats || []) {
    const t = b.t;
    asList(b.show).forEach((id, k) => ev(id, { t: t + k * (b.stagger || 0), k: 'show' }));
    asList(b.hide).forEach((id) => ev(id, { t, k: 'hide' }));
    asList(b.dim).forEach((id) => ev(id, { t, k: 'dim' }));
    if (b.undim === 'all') for (const id of items.keys()) ev(id, { t, k: 'undim' });
    else asList(b.undim).forEach((id) => ev(id, { t, k: 'undim' }));
    asList(b.ring).forEach((id) => ev(id, { t, k: 'ring' }));
    asList(b.travel).forEach((id, k) => ev(id, { t: t + k * (b.stagger || 0), k: 'travel' }));
    for (const [id, p] of Object.entries(b.move || {})) ev(id, { t, k: 'move', v: forFormat(p, format) });
    for (const [id, txt] of Object.entries(b.text || {})) ev(id, { t, k: 'text', v: txt });
    for (const [id, col] of Object.entries(b.color || {})) ev(id, { t, k: 'color', v: col });
    asList(b.strike).forEach((id) => ev(id, { t, k: 'strike' }));
    asList(b.scribble).forEach((id) => ev(id, { t, k: 'scribble' }));
    asList(b.drop).forEach((id, k) => ev(id, { t: t + k * (b.stagger || 0), k: 'drop' }));
    for (const [id, val] of Object.entries(b.value || {})) ev(id, { t, k: 'value', v: val });
    for (const [id, l] of Object.entries(b.look || {})) items.get(id)?.looks?.push({ t, v: lookOf(l) });
    if ('focus' in b) sceneEv.push({ t, k: 'focus', v: asList(b.focus) });
    if (b.page != null) pageEv.push({ t, id: b.page, trans: b.transition || 'erase' });
    if (b.card) cardEv.push({ t, kicker: b.card.kicker || '', title: b.card.title || '', hold: b.card.hold ?? CARD_HOLD });
    if (b.layout) sceneEv.push({ t, k: 'layout', v: b.layout });
    if (b.run) ev(b.run, { t, k: 'run', v: b.times });
    for (const m of asList(b.mark)) {
      for (const it of items.values()) if ((it.kind === 'terminal' || MARKED_KINDS.has(it.kind)) && (it.spec.highlight || []).some((x) => x.id === m)) it.ev.push({ t, k: 'mark', v: m });
    }
  }
  for (const it of items.values()) { it.ev.sort((a, b) => a.t - b.t); it.looks?.sort((a, b) => a.t - b.t); }
  for (const it of items.values()) it.valueEv = it.ev.filter((e) => e.k === 'value');
  pageEv.sort((a, b) => a.t - b.t);
  // A page's own `surface` (board, terminal): the scene shows it as the page opens; beats may switch within the page.
  let firstLayout = scene.layout || 'canvas';
  if (pageList.some((pg) => pg.surface)) {
    firstLayout = surfaceLayout(pageList[0].surface || 'board');
    for (const e of pageEv) sceneEv.push({ t: e.t - 1e-4, k: 'layout', v: surfaceLayout(pageList.find((pg) => pg.id === e.id)?.surface || 'board') });
  }
  sceneEv.sort((a, b) => a.t - b.t);
  eraser.style.height = `${H + 180}px`;
  cardOver.style.left = `${W / 2}px`;
  cardOver.style.top = `${Math.round(H * 0.47)}px`;
  cv.appendChild(eraser);
  cv.appendChild(cardOver);
  const firstPage = pageList[0]?.id ?? null;

  /** The page on show at t: { cur, prev, at, trans, k } (k: 0..1 through the page transition). */
  function pageAt(t) {
    let cur = firstPage;
    let prev = null;
    let at = -1e9;
    let trans = 'erase';
    for (const e of pageEv) if (e.t <= t) { prev = cur; cur = e.id; at = e.t; trans = e.trans; }
    return { cur, prev, at, trans, k: clamp((t - at) / PAGE_T, 0, 1) };
  }

  /** How a page break treats an element: { a (opacity factor), dx, dy, s }. */
  function pageFx(it, pg, cx) {
    if (it.page == null) return { a: 1, dx: 0, dy: 0, s: 1 };
    // A video whose boards change theme builds the scene once per theme (player.js): each copy draws only
    // its own theme's pages, so a page never shows in another look while the wipe passes.
    if (ownPages && !ownPages.has(it.page)) return { a: 0, dx: 0, dy: 0, s: 1 };
    if (it.page === pg.cur) return { a: 1, dx: 0, dy: 0, s: 1 };
    if (it.page !== pg.prev || pg.k >= 1) return { a: 0, dx: 0, dy: 0, s: 1 };
    const e = easeInOut(pg.k);
    if (pg.trans === 'slide') return { a: 1 - e, dx: -280 * e, dy: 0, s: 1 };
    if (pg.trans === 'zoom') return { a: 1 - e, dx: 0, dy: 0, s: 1 - 0.14 * e };
    if (pg.trans === 'fade') return { a: 1 - e, dx: 0, dy: 0, s: 1 };
    // erase: the eraser's front sweeps left to right; what it has passed fades and drifts up.
    const front = lerp(-160, W + 160, e);
    const gone = clamp((front - (cx - 60)) / 140, 0, 1);
    return { a: 1 - gone, dx: 0, dy: -14 * gone, s: 1 };
  }

  /** When an element on a page counts as shown by `visible: true`: as its page opens. */
  function pageOpens(it) {
    if (it.page == null || it.page === firstPage) return -1e9;
    const e = pageEv.find((x) => x.id === it.page);
    return e ? e.t + PAGE_T * 0.55 : 1e9;
  }

  const focusRect = s('rect', { class: 'cv-focus', rx: 18 });
  over.appendChild(focusRect);
  const ringLayer = s('g');
  over.appendChild(ringLayer);
  const rings = [];

  /** The element's state at t: { shown, alpha, scale, pos, ... } folded from its events. */
  function state(it, t) {
    let shownAt = it.spec.visible ? pageOpens(it) : null;
    if (shownAt != null && shownAt > t) shownAt = null;
    let hiddenAt = null;
    let dimAt = null;
    let undimAt = null;
    let pos = it.pos || [0, 0];
    let from = pos;
    let movedAt = null;
    let text = null;
    let textAt = null;
    let color = null;
    let ringAt = null;
    let travelAt = null;
    let run = null;
    let struckAt = null;
    let scribbleAt = null;
    let dropAt = null;
    const marks = new Set();
    for (const e of it.ev) {
      if (e.t > t) break;
      if (e.k === 'show') { shownAt = e.t; hiddenAt = null; }
      else if (e.k === 'hide') hiddenAt = e.t;
      else if (e.k === 'dim') { dimAt = e.t; undimAt = null; }
      else if (e.k === 'undim' && dimAt != null) undimAt = e.t;
      else if (e.k === 'move') { from = pos; pos = e.v; movedAt = e.t; }
      else if (e.k === 'text') { text = { ...(text || {}), ...(typeof e.v === 'object' ? e.v : { text: e.v }) }; textAt = e.t; }
      else if (e.k === 'color') color = e.v;
      else if (e.k === 'ring') ringAt = e.t;
      else if (e.k === 'travel') travelAt = e.t;
      else if (e.k === 'run') run = e.v;
      else if (e.k === 'mark') marks.add(e.v);
      else if (e.k === 'strike') struckAt = e.t;
      else if (e.k === 'scribble') scribbleAt = e.t;
      else if (e.k === 'drop') dropAt = e.t;
    }
    let alpha = 0;
    let scale = 1;
    let reveal = 1;
    let sink = 0;
    if (shownAt != null) {
      const k = (t - shownAt) / ENTER;
      if (WRITE_KINDS.has(it.kind)) {
        // Written on: revealed left to right over a time that grows a little with the text.
        const len = String(it.spec.text || '').length;
        const dur = Math.min(1.6, Math.max(ENTER, len * 0.03));
        reveal = easeInOut((t - shownAt) / dur);
        alpha = clamp(((t - shownAt) / dur) * 4, 0, 1);
      } else {
        alpha = clamp(k * (TH.dye ? 6 : 2), 0, 1);
        scale = POP ? lerp(0.6, 1, backOut(k)) : 1;
      }
      if (hiddenAt != null) {
        const hk = clamp((t - hiddenAt) / 0.45, 0, 1);
        alpha *= 1 - easeInOut(hk);
        sink = 10 * hk;
      }
      // A soft pulse as the element lands, unless a ring was asked for later.
      if (PULSE && PULSE_KINDS.has(it.kind) && it.spec.pulse !== false) {
        const auto = shownAt + ENTER * 0.7;
        if (auto <= t && (ringAt == null || ringAt < auto)) ringAt = auto;
      }
    }
    let dim = 0;
    if (dimAt != null) dim = clamp((t - dimAt) / 0.35, 0, 1) * (undimAt != null ? 1 - clamp((t - undimAt) / 0.35, 0, 1) : 1);
    const mk = movedAt == null ? 1 : easeInOut((t - movedAt) / 0.6);
    const p = [lerp(from[0], pos[0], mk), lerp(from[1], pos[1], mk)];
    return { shownAt, hiddenAt, alpha, scale, reveal, sink, dim, pos: p, text, textAt, color, ringAt, travelAt, run, marks, struckAt, scribbleAt, dropAt };
  }

  function edgePoint(it, toward, st) {
    const [cx, cy] = st.pos;
    const dx = toward[0] - cx;
    const dy = toward[1] - cy;
    const len = Math.hypot(dx, dy) || 1;
    const ux = dx / len;
    const uy = dy / len;
    const tt = Math.min(it.hw / Math.max(1e-6, Math.abs(ux)), it.hh / Math.max(1e-6, Math.abs(uy)));
    return [cx + ux * (tt + 10), cy + uy * (tt + 10)];
  }

  function arrowEnds(it, t) {
    const a = items.get(it.spec.from);
    const b = items.get(it.spec.to);
    if (!a || !b) return null;
    const sa = state(a, t);
    const sb = state(b, t);
    let p0 = edgePoint(a, sb.pos, sa);
    let p1 = edgePoint(b, sa.pos, sb);
    const off = it.spec.offset || 0; // parallel lanes for two arrows between the same pair
    if (off) {
      const len = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) || 1;
      const nx = -(p1[1] - p0[1]) / len;
      const ny = (p1[0] - p0[0]) / len;
      p0 = [p0[0] + nx * off, p0[1] + ny * off];
      p1 = [p1[0] + nx * off, p1[1] + ny * off];
    }
    return [p0, p1];
  }

  function regionRect(name) {
    const r = (regions[name] || regions.canvas).canvas;
    const sc = Math.min(r.w / W, r.h / H);
    return { x: r.x + (r.w - W * sc) / 2, y: r.y + (r.h - H * sc) / 2, s: sc };
  }

  let measured = false;
  function measure() {
    for (const it of items.values()) {
      if (it.kind === 'arrow' || it.kind === 'mesh' || it.kind === 'item' || it.kind === 'terminal' || it.kind === 'bracket') continue;
      it.hw = (it.node.offsetWidth / 2) * (it.spec.scale || 1);
      it.hh = (it.node.offsetHeight / 2) * (it.spec.scale || 1);
    }
    for (const it of terminals) it.term.measure(regions.split.term);
    if (sk) sk.measure();
    // (A story page is laid out to its comic panel, desk at the foot: it is never moved to centre it.)
    if (fit && format === 'vertical' && !TH.story) measurePageShift();
    measured = true;
  }

  /**
   * The phone layout, per page: a page whose things sit high on the board (a short board, or one laid
   * out for a terminal that this page does not use) is moved down so its content is centred in the
   * area above the captions. A page that brings the terminal in keeps its place (the terminal's
   * region is fixed). The move happens during the page break.
   */
  const pageShift = new Map();
  function measurePageShift() {
    const ids = pageList.length ? pageList.map((p) => p.id) : [null];
    const opens = ids.map((id, i) => (i === 0 ? -1e9 : pageEv.find((e) => e.id === id)?.t ?? 1e9));
    const rc = regionRect('canvas');
    const A = STU ? STU.safe : PHONE.area;
    ids.forEach((id, i) => {
      const from = opens[i];
      const to = Math.min(...opens.filter((o) => o > from), 1e9);
      let layout = firstLayout;
      let split = false;
      for (const e of sceneEv) {
        if (e.k !== 'layout') continue;
        if (e.t <= from) layout = e.v;
        else if (e.t < to && e.v === 'split') split = true;
      }
      // (In the studio the terminal has its own place, so a page that brings it in is centred too.)
      if (!STU && (split || layout === 'split')) { pageShift.set(id, 0); return; }
      let y0 = Infinity;
      let y1 = -Infinity;
      for (const it of items.values()) {
        if (['arrow', 'mesh', 'packet', 'terminal', 'item', 'bracket'].includes(it.kind)) continue;
        if (it.page != null && it.page !== id) continue;
        y0 = Math.min(y0, it.pos[1] - it.hh);
        y1 = Math.max(y1, it.pos[1] + it.hh);
      }
      if (!Number.isFinite(y0)) { pageShift.set(id, 0); return; }
      const top = rc.y + y0 * rc.s;
      const bottom = rc.y + y1 * rc.s;
      const want = A.y + A.h / 2 - (top + bottom) / 2;
      pageShift.set(id, clamp(want, A.y - top, A.y + A.h - bottom));
    });
  }
  function shiftAt(t) {
    if (!pageShift.size) return 0;
    const pg = pageAt(t);
    const cur = pageShift.get(pg.cur) ?? 0;
    if (pg.prev == null) return cur;
    const k = easeInOut(clamp((t - pg.at) / (PAGE_T + 0.4), 0, 1));
    return lerp(pageShift.get(pg.prev) ?? 0, cur, k);
  }

  function update(t) {
    if (!measured) measure();
    // Layout: canvas alone, or split with the terminal.
    let layout = firstLayout;
    let prevLayout = layout;
    let layoutAt = -1e9;
    for (const e of sceneEv) if (e.k === 'layout' && e.t <= t) { prevLayout = layout; layout = e.v; layoutAt = e.t; }
    let lk = easeInOut((t - layoutAt) / 0.6);
    let ra = regionRect(prevLayout);
    let rb = regionRect(layout);
    let splitness = layout === 'split' ? lk : prevLayout === 'split' ? 1 - lk : 0;
    // The studio's surface switch: the board's chalk steps back and fades while the monitor pops up
    // a beat later; on the way back the monitor closes first and the board grows back.
    let dockK = 0;
    let pop = 0;
    if (STU) {
      const age = t - layoutAt;
      const to = layout === 'split';
      const from = prevLayout === 'split';
      dockK = to ? (from ? 1 : easeInOut(age / 0.75)) : from ? 1 - easeInOut((age - 0.15) / 0.7) : 0;
      pop = to ? (from ? 1 : clamp((age - 0.3) / 0.5, 0, 1)) : from ? 1 - clamp(age / 0.35, 0, 1) : 0;
      ra = regionRect('canvas');
      rb = regionRect('split');
      lk = dockK;
      splitness = pop > 0 ? 1 : 0;
    }
    lastDock = STU ? dockK : splitness;
    lastPop = STU ? pop : 1;
    const sc = lerp(ra.s, rb.s, lk);
    // A very small, slow drift keeps the board alive.
    const dx = DRIFT * Math.sin(t * 0.21) * sc;
    const dy = DRIFT * 0.7 * Math.cos(t * 0.17) * sc;
    const ds = 1 + (DRIFT ? 0.003 * Math.sin(t * 0.13) : 0);
    const cam = { x: lerp(ra.x, rb.x, lk) + dx, y: lerp(ra.y, rb.y, lk) + dy + shiftAt(t) * (STU ? lerp(1, STU.k, dockK) : 1), s: sc * ds };
    cv.style.transform = `translate(${cam.x}px, ${cam.y}px) scale(${cam.s})`;
    if (STU) {
      // The slate stays (it is the frame); the board's chalk steps back and fades while the monitor pops up.
      const gone = 1 - clamp(dockK * 1.25, 0, 1);
      if (!studio.fade) studio.fade = [cv, ...root.querySelectorAll('.sk-layer')];
      for (const el of studio.fade) el.style.opacity = String(gone);
      const opening = layout === 'split';
      const ps = opening ? lerp(0.82, 1, backOut(pop)) : lerp(0.92, 1, pop);
      studio.monitor.style.opacity = String(clamp(pop * (opening ? 2.2 : 1), 0, 1));
      studio.monitor.style.transform = `scale(${ps.toFixed(4)})`;
      studio.monitor.style.visibility = pop > 0.001 ? 'visible' : 'hidden';
    }

    // Page breaks and title cards.
    const pg = pageAt(t);
    let cardK = 0;
    for (const e of cardEv) {
      const end = e.t + 0.5 + e.hold;
      if (t < e.t || t > end + 0.5) continue;
      cardK = easeInOut((t - e.t) / 0.5) * (1 - easeInOut((t - end) / 0.5));
      cardKicker.textContent = e.kicker;
      cardTitle.textContent = e.title;
    }
    cardOver.style.opacity = String(cardK);
    cardOver.style.transform = `translate(-50%, -50%) scale(${lerp(0.96, 1, cardK)})`;
    cardOver.style.visibility = cardK > 0.001 ? 'visible' : 'hidden';
    const board = 1 - 0.88 * cardK;
    if (pg.prev != null && pg.trans === 'erase' && pg.k < 1) {
      eraser.style.left = `${lerp(-160, W + 160, easeInOut(pg.k))}px`;
      eraser.style.opacity = String(Math.sin(Math.PI * pg.k));
      eraser.style.visibility = 'visible';
    } else eraser.style.visibility = 'hidden';

    // Only the terminal run last is on show (crossfading from the one before).
    let active = terminals[0];
    let activeAt = -Infinity;
    for (const it of terminals) for (const e of it.ev) if (e.k === 'run' && e.t <= t && e.t > activeAt) { active = it; activeAt = e.t; }
    const states = new Map();
    for (const it of items.values()) {
      if (it.kind === 'item') continue;
      const st = state(it, t);
      states.set(it.id, st);
      if (it.kind === 'arrow' || it.kind === 'mesh') continue;
      if (it.kind === 'terminal') {
        const on = it !== active ? 0 : activeAt === -Infinity ? 1 : clamp((t - activeAt) / 0.3, 0, 1);
        it.term.update(t, st, STU ? on : splitness * on);
        continue;
      }
      if (it.kind === 'packet') continue;
      if (it.kind === 'bracket') { it.bk.update(t, st); continue; }
      const n = it.node;
      const fx = pageFx(it, pg, st.pos[0]);
      st.vis = st.alpha * fx.a * board;
      n.style.opacity = String(st.vis * (1 - 0.75 * st.dim));
      n.style.left = `${st.pos[0] + fx.dx}px`;
      n.style.top = `${st.pos[1] + fx.dy + st.sink}px`;
      // A stamp slams on; a comic sound word slams on bigger, with a little overshoot.
      const slams = it.kind === 'stamp' || it.kind === 'soundword';
      const rot = slams ? ` rotate(${it.spec.rotate ?? -8}deg)` : '';
      const slam = !slams || st.shownAt == null ? st.scale : it.kind === 'stamp' ? lerp(1.8, 1, easeOut((t - st.shownAt) / 0.25)) : lerp(2.4, 1, backOut((t - st.shownAt) / 0.45));
      n.style.transform = `translate(-50%, -50%) scale(${slam * fx.s * (it.spec.scale || 1)})${rot}`;
      n.style.visibility = st.vis > 0.001 ? 'visible' : 'hidden';
      // How far the entrance is (0..1): the mechanism theme floods colour in by it.
      if (TH.dye) n.style.setProperty('--enter', st.shownAt == null ? '0' : easeOut((t - st.shownAt) / ENTER).toFixed(3));
      if (sk) {
        it.view = {
          x: st.pos[0] + fx.dx, y: st.pos[1] + fx.dy + st.sink, s: slam * fx.s * (it.spec.scale || 1), a: st.vis * (1 - 0.75 * st.dim),
          shownAt: st.shownAt, textAt: st.textAt, colorNow: st.color || it.spec.color, ringAt: st.ringAt, ringColor: st.color || it.spec.color,
          struckAt: st.struckAt, scribbleAt: st.scribbleAt, childShown: null,
        };
      }
      // In the hand-drawn themes a bubble's stamp slams on once the bubble has been written (its outline
      // and words take ~1.5 s of ink), not while it is still an empty outline. Other themes show it with the bubble.
      if (sk && it.kind === 'bubble' && it.spec.stamp) {
        const stampEl = it.stampEl || (it.stampEl = n.querySelector('.cv-bubble-stamp'));
        const k = st.shownAt == null ? 0 : clamp((t - st.shownAt - (it.spec.stampAt ?? 1.6)) / 0.25, 0, 1);
        stampEl.style.opacity = k > 0 ? '1' : '0';
        stampEl.style.transform = `rotate(-9deg) scale(${lerp(1.8, 1, easeOut(k)).toFixed(4)})`;
      }
      if (WRITE_KINDS.has(it.kind)) n.style.clipPath = st.reveal >= 1 ? 'none' : `inset(-30% ${((1 - st.reveal) * 100).toFixed(1)}% -30% -4%)`;
      if (st.color) n.style.setProperty('--c', colorOf(st.color));
      if (st.text != null && it.lastText !== JSON.stringify(st.text)) {
        // `text: { id: "..." }` changes what it says; `{ id: { sub: "..." } }` its small second line.
        if (st.text.text != null) {
          const target = n.querySelector('.cv-label') || n;
          target.textContent = '';
          rich(target, st.text.text);
        }
        if (st.text.sub != null) {
          let sub = n.querySelector('.cv-stack-sub, .cv-sub');
          if (!sub) sub = (n.querySelector('.cv-node-text') || n).appendChild(h(it.kind === 'node' ? 'div' : 'span', 'cv-sub'));
          sub.textContent = st.text.sub;
        }
        it.lastText = JSON.stringify(st.text);
        it.hw = (n.offsetWidth / 2) * (it.spec.scale || 1);
        it.hh = (n.offsetHeight / 2) * (it.spec.scale || 1);
      }
      if (MARKED_KINDS.has(it.kind)) for (const m of it.marks) m.node.classList.toggle('on', st.marks.has(m.id));
      for (const r of it.reveals || []) r.row.style.visibility = st.marks.has(r.id) ? 'visible' : 'hidden';
      // A red line strikes the element through, drawn left to right.
      n.classList.toggle('cv-struck', st.struckAt != null);
      if (st.struckAt != null) {
        // Corner to corner, so a tall box is crossed out as clearly as a chip.
        const w = n.offsetWidth + 16;
        const hh = n.offsetHeight;
        n.style.setProperty('--strike-len', `${Math.hypot(w, hh * 0.8).toFixed(1)}px`);
        n.style.setProperty('--strike-angle', `${(-Math.atan2(hh * 0.8, w) * 180 / Math.PI).toFixed(2)}deg`);
        n.style.setProperty('--strike', easeInOut((t - st.struckAt) / 0.45).toFixed(3));
      }
      if (it.kind === 'bar' || it.kind === 'count') {
        // A bar or a count rolls to the value of its latest `value:` beat (tricks.js valueAt).
        const val = valueAt(it.spec.value ?? 0, it.valueEv, t, it.spec.roll ?? 1.6);
        if (it.kind === 'count') {
          const d = it.spec.decimals ?? 0;
          const txt = formatCount(Math.round(val * 10 ** d) / 10 ** d, it.spec);
          if (n.textContent !== txt) n.textContent = txt;
          if (sk) it.view.instant = it.valueEv.length > 0 && t >= it.valueEv[0].t;
        } else {
          const max = it.spec.max ?? Math.max(Number(it.spec.value) || 0, ...it.valueEv.map((e) => Number(e.v) || 0), 1e-9);
          const th = it.spec.thickness || 24;
          const grow = st.shownAt == null ? 0 : easeOut((t - st.shownAt) / 0.6);
          const len = barLength(val, { max, length: it.spec.length || 800, min: it.spec.min ?? th * 0.8 }) * grow;
          n.querySelector('.cv-bar-fill').style.width = `${len.toFixed(1)}px`;
          if (sk) it.view.barLen = len;
        }
      }
      if (it.kind === 'magnifier') magnifier(it, st, t, board, pg);
      if (it.kind === 'person' && st.vis > 0.001) updatePerson(it, t, it.looks);
      if (st.scribbleAt != null && !sk) scribbleDom(it, t - st.scribbleAt);
      if (it.children) {
        for (const ch of it.children) {
          let a = 1;
          let scl = 1;
          const cs = state(ch, t);
          if (cs.text?.text != null && ch.lastText !== cs.text.text) {
            const lab = ch.node.querySelector('.cv-label');
            lab.textContent = '';
            rich(lab, cs.text.text);
            ch.lastText = cs.text.text;
          }
          if (cs.color && !ch.gated) ch.node.style.setProperty('--c', colorOf(cs.color));
          if (ch.gated) {
            a = cs.alpha * (1 - 0.75 * cs.dim);
            cs.vis = cs.alpha * st.vis;
            scl = cs.scale;
            if (cs.color) ch.node.style.setProperty('--c', colorOf(cs.color));
          } else cs.vis = st.vis;
          if (cs.ringAt != null && cs.vis > 0.05 && !sk) ringFor(ch, cs, t, n);
          if (sk && ch.gated) (it.view.childShown ||= {})[ch.id] = { at: cs.shownAt, a: cs.alpha * (1 - 0.75 * cs.dim) };
          ch.node.style.opacity = String(a);
          ch.node.style.transform = `scale(${scl})`;
          if (ch.spans) {
            // A timeline lane: its spans fill in left to right, `grow` seconds from when the lane shows.
            const shownAt = ch.gated ? cs.shownAt : st.shownAt;
            const front = shownAt == null ? 0 : easeInOut((t - shownAt - 0.35) / ch.grow);
            for (const sp of ch.spans) {
              const f = clamp((front - sp.from) / Math.max(1e-6, sp.to - sp.from), 0, 1);
              sp.el.style.clipPath = `inset(-60px ${((1 - f) * 100).toFixed(2)}% -10px -4px)`;
            }
            if (sk) (it.view.fronts ||= {})[ch.id] = front;
          }
        }
      }
    }

    // Arrows draw themselves from source to target.
    for (const it of items.values()) {
      if (it.kind !== 'arrow') continue;
      const st = states.get(it.id);
      const ends = st.alpha > 0 ? arrowEnds(it, t) : null;
      if (!ends) { it.node.style.opacity = '0'; if (it.label) it.label.style.opacity = '0'; it.view = null; continue; }
      const draw = st.shownAt == null ? 1 : easeInOut((t - st.shownAt) / ENTER);
      const [p0, p1] = ends;
      const afx = pageFx(it, pg, (ends[0][0] + ends[1][0]) / 2).a * board;
      const tip = [lerp(p0[0], p1[0], draw), lerp(p0[1], p1[1], draw)];
      const len = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) || 1;
      const ux = (p1[0] - p0[0]) / len;
      const uy = (p1[1] - p0[1]) / len;
      const base = it.spec.head === false ? tip : [tip[0] - ux * 16, tip[1] - uy * 16];
      it.path.setAttribute('d', `M${p0[0].toFixed(1)} ${p0[1].toFixed(1)} L${base[0].toFixed(1)} ${base[1].toFixed(1)}`);
      it.head.setAttribute('d', `M${tip[0].toFixed(1)} ${tip[1].toFixed(1)} L${(base[0] - uy * 8).toFixed(1)} ${(base[1] + ux * 8).toFixed(1)} L${(base[0] + uy * 8).toFixed(1)} ${(base[1] - ux * 8).toFixed(1)} Z`);
      const a = String(clamp(draw * 3, 0, 1) * st.alpha * afx * (1 - 0.75 * st.dim));
      it.node.style.opacity = a;
      if (st.color) { it.path.setAttribute('stroke', colorOf(st.color)); it.head.setAttribute('fill', colorOf(st.color)); }
      if (it.label) {
        const mid = [(p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2];
        // The normal that points up (or left, on a vertical arrow); `labelSide: below` takes the other one.
        let nx = -uy;
        let ny = ux;
        if (ny > 0 || (Math.abs(ny) < 1e-6 && nx > 0)) { nx = -nx; ny = -ny; }
        // In the studio the label clears the line by its own size, so a vertical arrow's label never sits on it.
        const off = STU ? 16 + Math.abs(nx) * (it.label.offsetWidth / 2) + Math.abs(ny) * (it.label.offsetHeight / 2) : 30;
        const d = it.spec.labelSide === 'below' ? -off : off;
        it.label.style.left = `${mid[0] + nx * d}px`;
        it.label.style.top = `${mid[1] + ny * d}px`;
        it.label.style.opacity = String(clamp((draw - 0.6) * 3, 0, 1) * st.alpha * afx * (1 - 0.75 * st.dim));
        it.label.style.transform = 'translate(-50%, -50%)';
        if (sk) it.labelView = { x: mid[0] + nx * d, y: mid[1] + ny * d, a: st.alpha * afx * (1 - 0.75 * st.dim) };
      }
      if (sk) it.view = { ends, shownAt: st.shownAt, a: Number(a) > 0 ? st.alpha * afx * (1 - 0.75 * st.dim) : 0, colorNow: st.color || it.spec.color, dashed: it.spec.dashed, head: it.spec.head };
    }

    // Meshes: many lines, each drawn from its source, `stagger` seconds after the one before.
    for (const it of items.values()) {
      if (it.kind !== 'mesh') continue;
      const st = states.get(it.id);
      const segs = st.alpha > 0 ? meshLines(it, states, t) : [];
      if (sk) it.view = null;
      while (it.lines.length < segs.length) {
        const p = s('path', { class: 'cv-arrow-line', 'stroke-dasharray': it.spec.dashed ? '10 9' : 'none' });
        it.node.appendChild(p);
        it.lines.push(p);
      }
      const col = colorOf(st.color || it.spec.color || 'quiet');
      const mid = segs.length ? (segs[0][0][0] + segs[segs.length - 1][1][0]) / 2 : 0;
      const afx = pageFx(it, pg, mid).a * board;
      it.node.style.opacity = String(st.alpha * afx * (1 - 0.75 * st.dim));
      if (it.label) {
        const at = it.spec.labelPos || [mid, Math.max(...segs.flat().map((q) => q[1]), 0) + 40];
        const lastDraw = st.shownAt == null ? 1 : clamp((t - st.shownAt - (segs.length - 1) * (it.spec.stagger || 0) * 0.5) / ENTER, 0, 1);
        it.label.style.left = `${at[0]}px`;
        it.label.style.top = `${at[1]}px`;
        it.label.style.transform = 'translate(-50%, -50%)';
        it.label.style.opacity = String(st.alpha * afx * lastDraw);
        it.label.style.visibility = st.alpha * afx > 0.001 ? 'visible' : 'hidden';
        if (sk) it.labelView = { x: at[0], y: at[1], a: st.alpha * afx * lastDraw, at: st.shownAt };
        if (st.text?.text != null && it.label.textContent !== st.text.text) it.label.textContent = st.text.text;
      }
      it.lines.forEach((p, k) => {
        const sg = segs[k];
        if (!sg) { p.setAttribute('d', ''); return; }
        const draw = st.shownAt == null ? 1 : easeInOut((t - st.shownAt - k * (it.spec.stagger || 0)) / ENTER);
        const [p0, p1] = sg;
        const tip = [lerp(p0[0], p1[0], draw), lerp(p0[1], p1[1], draw)];
        p.setAttribute('d', draw <= 0 ? '' : `M${p0[0].toFixed(1)} ${p0[1].toFixed(1)} L${tip[0].toFixed(1)} ${tip[1].toFixed(1)}`);
        p.setAttribute('stroke', col);
        p.style.strokeWidth = String(it.spec.width || 2.5);
        p.style.opacity = String(it.spec.opacity ?? 0.8);
      });
      if (sk && segs.length) {
        it.view = {
          a: st.alpha * afx * (1 - 0.75 * st.dim), color: col, width: (it.spec.width || 2.5) * 1.5, opacity: it.spec.opacity ?? 0.8,
          lines: segs.map((sg, k) => [sg[0], sg[1], st.shownAt == null ? 1 : easeInOut((t - st.shownAt - k * (it.spec.stagger || 0)) / ENTER)]),
        };
      }
    }

    // Packets ride an arrow.
    for (const it of items.values()) {
      if (it.kind !== 'packet') continue;
      const st = states.get(it.id);
      const n = it.node;
      const arrow = items.get(it.spec.on);
      if (st.travelAt == null || !arrow) { n.style.opacity = '0'; n.style.visibility = 'hidden'; continue; }
      const ends = arrowEnds(arrow, t);
      if (!ends) { n.style.opacity = '0'; continue; }
      const dur = it.spec.dur || PACKET;
      const dropK = st.dropAt != null && t >= st.dropAt ? t - st.dropAt : null;
      // A dropped packet stops where it was, then falls, tips over and greys out (a search that got nothing).
      const k = dropK != null ? Math.min((st.dropAt - st.travelAt) / dur, 1) : (t - st.travelAt) / dur;
      const [a0, b0] = it.spec.reverse ? [ends[1], ends[0]] : ends;
      // The pill rides between the arrow's ends, its edge (not its middle) reaching the tip,
      // so one that stays never covers the box it arrived at.
      const len = Math.hypot(b0[0] - a0[0], b0[1] - a0[1]) || 1;
      const ux = (b0[0] - a0[0]) / len;
      const uy = (b0[1] - a0[1]) / len;
      const half = Math.min(len / 2, (Math.abs(ux) * (n.offsetWidth / 2) + Math.abs(uy) * (n.offsetHeight / 2)) * (it.spec.scale || 1) + 6);
      const a = [a0[0] + ux * half, a0[1] + uy * half];
      const b = [b0[0] - ux * half, b0[1] - uy * half];
      const e = easeInOut(k);
      const fall = dropK == null ? 0 : Math.min(it.spec.fall ?? 110, 0.5 * 1600 * dropK * dropK);
      n.style.left = `${lerp(a[0], b[0], e)}px`;
      n.style.top = `${lerp(a[1], b[1], e) - (it.spec.lift ?? 0) + fall}px`;
      const fadeOut = it.spec.stay || dropK != null ? (dropK != null ? 1 - 0.35 * clamp(dropK / 0.5, 0, 1) : 1) : 1 - clamp((k - 1) / 0.3, 0, 1);
      const hidden = st.hiddenAt != null && st.hiddenAt >= st.travelAt ? 1 - clamp((t - st.hiddenAt) / 0.28, 0, 1) : 1;
      const pfx = pageFx(it, pg, parseFloat(n.style.left) || 0).a * board;
      n.style.opacity = String(clamp(k * 8, 0, 1) * fadeOut * hidden * pfx * (1 - 0.75 * st.dim));
      n.style.visibility = 'visible';
      n.style.transform = `translate(-50%, -50%) scale(${it.spec.scale || 1})${dropK == null ? '' : ` rotate(${(16 * clamp(dropK / 0.45, 0, 1)).toFixed(2)}deg)`}`;
      if (dropK != null) n.style.setProperty('--c', colorOf(dropK > 0.12 ? 'grey' : st.color || it.spec.color));
      if (st.text?.text != null && it.lastText !== st.text.text) { n.textContent = st.text.text; it.lastText = st.text.text; }
    }

    // The dashed focus box, round the union of its targets.
    let focus = null;
    let focusAt = 0;
    let sketchFocus = null;
    for (const e of sceneEv) if (e.k === 'focus' && e.t <= t && e.t >= pg.at) { focus = e.v; focusAt = e.t; }
    const targets = (focus || []).map((id) => items.get(id)).filter(Boolean);
    if (targets.length) {
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      for (const it of targets) {
        const box = boxOf(it, states, t);
        x0 = Math.min(x0, box[0]); y0 = Math.min(y0, box[1]); x1 = Math.max(x1, box[2]); y1 = Math.max(y1, box[3]);
      }
      const k = easeOut((t - focusAt) / 0.3);
      const pad = lerp(30, 14, k);
      focusRect.setAttribute('x', (x0 - pad).toFixed(1));
      focusRect.setAttribute('y', (y0 - pad).toFixed(1));
      focusRect.setAttribute('width', (x1 - x0 + 2 * pad).toFixed(1));
      focusRect.setAttribute('height', (y1 - y0 + 2 * pad).toFixed(1));
      focusRect.setAttribute('stroke-dashoffset', String((-t * 28).toFixed(1)));
      focusRect.style.opacity = String(clamp(k * 1.5, 0, 1) * board);
      focusRect.setAttribute('stroke', colorOf(targets[0].spec.color));
      if (sk) sketchFocus = { box: [x0 - 16, y0 - 16, x1 + 16, y1 + 16], at: focusAt, a: board, color: colorOf(targets[0].spec.color) };
    } else focusRect.style.opacity = '0';

    // Ring pulses.
    rings.forEach((r) => r.remove());
    rings.length = 0;
    for (const it of items.values()) {
      if (it.kind === 'item' || it.kind === 'arrow' || it.kind === 'mesh' || it.kind === 'terminal' || it.kind === 'bracket') continue;
      const st = states.get(it.id);
      if (st.ringAt != null && (st.vis ?? st.alpha) > 0.05 && !sk) ringFor(it, st, t);
    }

    if (sk) {
      const els = [];
      const arrows = [];
      const meshes = [];
      for (const it of items.values()) {
        if (it.kind === 'arrow') arrows.push(it);
        else if (it.kind === 'mesh') meshes.push(it);
        else if (it.kind !== 'item' && it.kind !== 'terminal' && it.kind !== 'packet' && it.kind !== 'stamp' && it.kind !== 'bracket' && !STORY_KINDS.has(it.kind)) els.push(it);
      }
      const erasing = pg.prev != null && pg.trans === 'erase' && pg.k < 1;
      sk.draw(t, {
        cam, els, arrows, meshes, focus: sketchFocus,
        erase: erasing ? { front: lerp(-160, W + 160, easeInOut(pg.k)), k: pg.k } : null,
        eraseAt: pg.prev != null && pg.trans === 'erase' ? pg.at : null, pageT: PAGE_T,
      });
    }
  }

  /** The anchor points of a mesh end, in grid units: a dot or list chip each, or the element itself. */
  function anchors(it, states, t, side) {
    const st = states.get(it.id) || state(it, t);
    const sc = it.spec.scale || 1;
    const kids = it.kind === 'list' ? it.children.map((c) => c.node) : it.kind === 'dots' ? [...it.node.children] : null;
    if (!kids) return [[st.pos[0] + side * (it.hw + 8), st.pos[1]]];
    // The list's own size now (a `text:` beat may have widened its chips since it was measured).
    const ox = st.pos[0] - (it.node.offsetWidth / 2) * sc;
    const oy = st.pos[1] - (it.node.offsetHeight / 2) * sc;
    return kids.map((k) => [
      ox + (k.offsetLeft + k.offsetWidth / 2 + side * (k.offsetWidth / 2 + 6)) * sc,
      oy + (k.offsetTop + k.offsetHeight / 2) * sc,
    ]);
  }

  /** A mesh's lines: [[p0, p1], ...], all pairs, or each source to the hub then the hub to each target. */
  function meshLines(it, states, t) {
    const a = items.get(it.spec.from);
    const b = items.get(it.spec.to);
    if (!a || !b) return [];
    const ax = (states.get(a.id) || state(a, t)).pos[0];
    const bx = (states.get(b.id) || state(b, t)).pos[0];
    const dir = bx >= ax ? 1 : -1;
    const A = anchors(a, states, t, dir);
    const B = anchors(b, states, t, -dir);
    const hub = it.spec.via ? items.get(it.spec.via) : null;
    if (hub) {
      const hs = states.get(hub.id) || state(hub, t);
      const hin = [hs.pos[0] - dir * (hub.hw + 8), hs.pos[1]];
      const hout = [hs.pos[0] + dir * (hub.hw + 8), hs.pos[1]];
      return [...A.map((p) => [p, hin]), ...B.map((p) => [hout, p])];
    }
    const out = [];
    for (const p of A) for (const q of B) out.push([p, q]);
    return out;
  }

  /** A call-out's leader, from the lens's rim to its subject (`target` + `offset`, or a `point`); drawn after the lens. */
  function magnifier(it, st, t, board, pg) {
    const tgt = it.spec.target ? items.get(it.spec.target) : null;
    const off = forFormat(it.spec.offset, format) || [0, 0];
    let P = forFormat(it.spec.point, format) || null;
    if (tgt) { const ts = state(tgt, t); P = [ts.pos[0] + off[0], ts.pos[1] + off[1]]; }
    const draw = st.shownAt == null ? 0 : easeInOut((t - st.shownAt - 0.45) / 0.5);
    if (!P || draw <= 0) { it.leader.setAttribute('d', ''); it.dot.style.opacity = '0'; if (sk) it.view.leader = null; return; }
    const C = st.pos;
    const r = (it.node.offsetWidth / 2) * (it.spec.scale || 1);
    const len = Math.hypot(P[0] - C[0], P[1] - C[1]) || 1;
    const u = [(P[0] - C[0]) / len, (P[1] - C[1]) / len];
    const p0 = [C[0] + u[0] * (r + 4), C[1] + u[1] * (r + 4)];
    const p1 = [P[0] - u[0] * 18, P[1] - u[1] * 18];
    const tip = [lerp(p0[0], p1[0], draw), lerp(p0[1], p1[1], draw)];
    const a = st.alpha * pageFx(it, pg, C[0]).a * board * (1 - 0.75 * st.dim);
    it.leader.setAttribute('d', `M${p0[0].toFixed(1)} ${p0[1].toFixed(1)} L${tip[0].toFixed(1)} ${tip[1].toFixed(1)}`);
    it.leader.style.opacity = String(a);
    it.dot.setAttribute('cx', P[0].toFixed(1));
    it.dot.setAttribute('cy', P[1].toFixed(1));
    it.dot.style.opacity = String(a * clamp((draw - 0.8) * 5, 0, 1));
    if (sk) it.view.leader = { p0, p1, at: st.shownAt + 0.45, a };
  }

  /** A `scribble` beat outside the hand-drawn themes: a red zigzag drawn across the element. */
  function scribbleDom(it, age) {
    if (!it.zig) {
      const w = it.node.offsetWidth;
      const hh = it.node.offsetHeight;
      it.zig = s('svg', { class: 'cv-scribble', viewBox: `0 0 ${w} ${hh}`, width: w, height: hh });
      it.zigPath = s('path', { d: zigzagPath(w, hh), pathLength: 1, stroke: PALETTE.red });
      it.zig.appendChild(it.zigPath);
      it.node.appendChild(it.zig);
    }
    it.zigPath.style.strokeDasharray = '1';
    it.zigPath.style.strokeDashoffset = String(1 - easeInOut(age / 0.7));
  }

  function boxOf(it, states, t) {
    if (it.kind === 'item') {
      const pr = it.parent;
      const ps = states.get(pr.id) || state(pr, t);
      const ox = ps.pos[0] - pr.hw;
      const oy = ps.pos[1] - pr.hh;
      return [ox + it.node.offsetLeft, oy + it.node.offsetTop, ox + it.node.offsetLeft + it.node.offsetWidth, oy + it.node.offsetTop + it.node.offsetHeight];
    }
    const st = states.get(it.id) || state(it, t);
    return [st.pos[0] - it.hw, st.pos[1] - it.hh, st.pos[0] + it.hw, st.pos[1] + it.hh];
  }

  function ringFor(it, st, t) {
    const age = t - st.ringAt;
    if (age < 0 || age > 1.3) return;
    // The ring follows the element's own shape: a rounded box that grows and fades.
    const b = boxOf(it, new Map(), t);
    const w = b[2] - b[0];
    const hh = b[3] - b[1];
    const r = Math.min(hh / 2, 26);
    for (const lag of [0, 0.28]) {
      const k = clamp((age - lag) / 1.0, 0, 1);
      if (k <= 0) continue;
      const g = 8 + 26 * easeOut(k);
      const c = s('rect', { x: (b[0] - g).toFixed(1), y: (b[1] - g).toFixed(1), width: (w + 2 * g).toFixed(1), height: (hh + 2 * g).toFixed(1), rx: (r + g).toFixed(1), class: 'cv-ring', stroke: colorOf(st.color || it.spec.color) });
      c.style.opacity = String((1 - k) * 0.85);
      ringLayer.appendChild(c);
      rings.push(c);
    }
  }

  /**
   * What is on the board now, for the design checks (scripts/shorts/design.mjs): call after update(t).
   * { docked, page, turning, board: {x,y,w,h}, stage, monitor?, items: [{ id, kind, page, rect, vis }], texts: [{ id, px, text }] },
   * all in frame pixels. `items` are the board's own elements (not arrows, packets, the terminal or
   * brackets); `texts` every visible word on the board, in arrows' labels and packets, and in the terminal
   * while it shows, with the size it is drawn at.
   */
  function audit(t) {
    const pg = pageAt(t);
    const frame = (el) => { const r = el.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; };
    const board = STU ? { ...STU.frame } : (() => { const r = regionRect('canvas'); return { x: r.x, y: r.y, w: W * r.s, h: H * r.s }; })();
    const shown = (el) => { for (let e = el; e && e !== root.parentElement; e = e.parentElement) { const cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden' || Number(cs.opacity) < 0.3) return false; } return true; };
    const out = { docked: lastDock > 0.01, dock: lastDock, page: pg.cur, turning: pg.prev != null && pg.k < 1, board, stage: STU ? { ...STU.stage } : null, items: [], texts: [] };
    // The studio's monitor, while it shows (the design checks keep it inside the apps' safe area).
    if (STU && studio.monitor.style.visibility === 'visible' && Number(studio.monitor.style.opacity || 0) >= 0.3) out.monitor = frame(studio.monitor);
    for (const it of items.values()) {
      if (['arrow', 'mesh', 'packet', 'terminal', 'item', 'bracket'].includes(it.kind) || SCENERY_KINDS.has(it.kind)) continue;
      const vis = Number(it.node.style.opacity || 0);
      if (vis < 0.3 || it.node.style.visibility === 'hidden') continue;
      out.items.push({ id: it.id, kind: it.kind, page: it.page, rect: frame(it.node), vis });
    }
    const roots = [layer];
    if ((lastDock > 0.99 && lastPop > 0.999) || !STU) roots.push(...terminals.map((x) => x.term.el));
    for (const r of roots) {
      const walker = document.createTreeWalker(r, NodeFilter.SHOW_TEXT);
      let tn;
      while ((tn = walker.nextNode())) {
        const el = tn.parentElement;
        if (!el || !tn.data.trim() || el.closest('.emoji, .cv-term-bar')) continue;
        if (!shown(el)) continue;
        const k = el.offsetWidth ? el.getBoundingClientRect().width / el.offsetWidth : 1;
        const owner = el.closest('[data-id]')?.dataset.id ?? (el.closest('.cv-term') ? 'terminal' : '');
        out.texts.push({ id: owner, px: parseFloat(getComputedStyle(el).fontSize) * k, text: tn.data.trim().slice(0, 40), term: Boolean(el.closest('.cv-term')) });
      }
    }
    return out;
  }

  return { el: root, measure, update, audit, full: true, pageAt };
}

// --- the terminal of a split scene -----------------------------------------------------------

function buildTerminal(id, spec, colorOf, { studio = false } = {}) {
  const el = h('div', `cv-term${studio ? ' st-term' : ''}`);
  const bar = h('div', 'cv-term-bar');
  bar.append(h('i'), h('i'), h('i'), h('span', null, spec.title || 'learner@opalix: /workspace'));
  el.appendChild(bar);
  const body = h('div', 'cv-term-body');
  const cmdLine = h('div', 'cv-term-line cv-term-cmd');
  cmdLine.append(h('span', 'ps1', `${spec.prompt || '$'} `));
  const cmd = h('span', 'cmd');
  // Once typed, the command shows with the highlights that ask for it (`command: true`), so a mark can light it.
  const cmdFull = h('span', 'cmd');
  const cmdSp = lineSpans(String(spec.command || ''), (spec.highlight || []).filter((x) => x.command), colorOf, false);
  cmdFull.appendChild(cmdSp.frag);
  cmdFull.style.display = 'none';
  const cursor = h('span', 'cursor');
  cmdLine.append(cmd, cmdFull, cursor);
  const view = h('div', 'cv-term-view');
  const scroll = h('div', 'cv-term-scroll');
  view.appendChild(scroll);
  body.append(cmdLine, view);
  el.appendChild(body);

  const clip = spec.clip || 400;
  // `dedent: true` drops the blank left margin every output line shares (a right-aligned counter's
  // padding), so a narrow window shows the whole line; no other character changes.
  const raw = String(spec.output || '').replace(/\n$/, '').split('\n');
  const all = spec.dedent ? dedentLines(raw) : raw;
  const keep = lineSet(spec.show, all.length);
  const rows = [];
  const marks = [];
  keep.forEach((li, k) => {
    if (k > 0 && li !== keep[k - 1] + 1) {
      const gap = h('div', 'cv-term-line cv-term-gap', '…');
      scroll.appendChild(gap);
      rows.push({ node: gap, at: li });
    }
    const line = all[li].length > clip ? `${all[li].slice(0, clip - 2)} …` : all[li];
    const row = h('div', 'cv-term-line');
    const sp = lineSpans(line, spec.highlight || [], colorOf);
    row.appendChild(sp.frag);
    marks.push(...sp.marks.map((m) => ({ ...m, row })));
    scroll.appendChild(row);
    rows.push({ node: row, at: li });
  });
  const endLine = h('div', 'cv-term-line');
  endLine.append(h('span', 'ps1', `${spec.prompt || '$'} `));
  const cursor2 = h('span', 'cursor');
  endLine.appendChild(cursor2);
  scroll.appendChild(endLine);
  let LINE = 36;
  let region = null;
  let shiftPx = 0;
  const textRight = new Map(); // row node -> where its text ends (px from the view's left)

  return {
    el,
    measure(r) {
      region = r;
      el.style.left = `${r.x}px`;
      el.style.top = `${r.y}px`;
      el.style.width = `${r.w}px`;
      LINE = parseFloat(getComputedStyle(scroll).lineHeight) || LINE;
      const pad = parseFloat(getComputedStyle(body).paddingTop) + parseFloat(getComputedStyle(body).paddingBottom);
      const room = r.h - bar.offsetHeight - pad - cmdLine.offsetHeight - 16;
      const need = Math.ceil(scroll.scrollHeight / LINE - 0.02) * LINE;
      view.style.height = `${Math.min(Math.floor(room / LINE) * LINE, need)}px`;
      if (studio) {
        // In the studio the window fills the monitor's screen, and its output view the rest of it.
        el.style.height = `${r.h}px`;
        view.style.height = `${Math.floor(room / LINE) * LINE}px`;
      }
      for (const r of rows) {
        const rg = document.createRange();
        rg.selectNodeContents(r.node);
        textRight.set(r.node, r.node.offsetLeft + rg.getBoundingClientRect().width);
      }
    },
    /** A bracket over some of the output lines (`match`: a highlight id, or `lines: "8-33"`), with a label ("{n} failed searches"). */
    addBracket(bs, colorOfB) {
      const box = h('div', 'cv-bracket');
      box.style.setProperty('--c', colorOfB(bs.color || 'red'));
      const svg = s('svg', { class: 'cv-bracket-svg' });
      const path = s('path', { pathLength: 1 });
      svg.appendChild(path);
      const label = h('div', 'cv-bracket-label');
      box.append(svg, label);
      el.appendChild(box);
      const wanted = bs.lines != null ? new Set(lineSet(bs.lines, all.length)) : null;
      const hits = rows.filter((r) => (wanted ? wanted.has(r.at) : marks.some((m) => m.row === r.node && m.id === bs.match)));
      return {
        el: box,
        update(t, st) {
          const printed = hits.filter((r) => r.node.style.display !== 'none');
          const a = st.alpha * (st.hiddenAt != null ? 1 : 1);
          if (!printed.length || a <= 0.001 || st.shownAt == null) { box.style.visibility = 'hidden'; return; }
          const vt = view.offsetTop;
          const vb = vt + view.clientHeight;
          const first = printed[0].node;
          const last = printed[printed.length - 1].node;
          const top = clamp(vt + first.offsetTop - shiftPx, vt, vb);
          const bot = clamp(vt + last.offsetTop + last.offsetHeight - shiftPx, vt, vb);
          if (bot - top < 8) { box.style.visibility = 'hidden'; return; }
          const x = view.offsetLeft + Math.max(...hits.map((r) => textRight.get(r.node) || 0)) + 26;
          const mid = (top + bot) / 2;
          path.setAttribute('d', `M${x - 16} ${top + 3} Q${x} ${top + 3} ${x} ${top + 18} L${x} ${mid - 10} L${x + 12} ${mid} L${x} ${mid + 10} L${x} ${bot - 18} Q${x} ${bot - 3} ${x - 16} ${bot - 3}`);
          const k = easeInOut((t - st.shownAt) / 0.5);
          path.style.strokeDasharray = '1';
          path.style.strokeDashoffset = String(1 - k);
          label.textContent = bracketLabel(bs.label ?? '{n} lines', printed.length);
          // Beside the bracket when the window has room; else over the lines' right ends, on a solid plate.
          const room = el.clientWidth - x - 40;
          const over = room < 260;
          label.classList.toggle('over', over);
          Object.assign(label.style, over
            ? { left: 'auto', right: '28px', top: `${mid}px`, maxWidth: `${Math.round(el.clientWidth * 0.5)}px`, opacity: String(clamp((t - st.shownAt - 0.3) / 0.3, 0, 1)) }
            : { left: `${x + 24}px`, right: 'auto', top: `${mid}px`, maxWidth: `${Math.max(120, room)}px`, opacity: String(clamp((t - st.shownAt - 0.3) / 0.3, 0, 1)) });
          box.style.visibility = 'visible';
          box.style.opacity = String(a);
        },
      };
    },
    update(t, st, splitness) {
      el.style.opacity = String(splitness);
      el.style.visibility = splitness > 0.001 ? 'visible' : 'hidden';
      el.style.transform = studio ? 'none' : `translateY(${(1 - easeOut(splitness)) * 40}px)`;
      const times = st.run;
      if (!times) {
        cmd.textContent = '';
        cmdFull.style.display = 'none';
        rows.forEach((r) => { r.node.style.display = 'none'; });
        endLine.style.display = 'none';
        cursor.style.visibility = Math.floor(t * 2) % 2 === 0 ? 'visible' : 'hidden';
        return;
      }
      const n = Math.round(clamp((t - times.typeStart) / (times.typeEnd - times.typeStart), 0, 1) * spec.command.length);
      const typed = n >= spec.command.length;
      cmd.textContent = typed ? '' : spec.command.slice(0, n);
      cmd.style.display = typed ? 'none' : '';
      cmdFull.style.display = typed ? '' : 'none';
      for (const m of cmdSp.marks) m.node.classList.toggle('on', st.marks.has(m.id));
      const blink = Math.floor(t * 2) % 2 === 0;
      cursor.style.visibility = t < times.outputStart && (t < times.typeStart || n >= spec.command.length ? blink : true) ? 'visible' : 'hidden';
      rows.forEach((r) => { r.node.style.display = t >= times.outputStart + r.at * times.lineGap ? '' : 'none'; });
      endLine.style.display = t >= times.outputEnd ? '' : 'none';
      cursor2.style.visibility = blink ? 'visible' : 'hidden';
      let lastMarked = null;
      for (const m of marks) {
        const on = st.marks.has(m.id);
        m.node.classList.toggle('on', on);
        if (on) lastMarked = m.row;
      }
      // Output reads from the top; it scrolls only to keep the newest highlight in view, or with
      // `follow: true` (a log or a watcher) the newest printed line, like `tail -f`.
      let target = lastMarked ? lastMarked.offsetTop + lastMarked.offsetHeight : 0;
      if (spec.follow) {
        const shown = [...rows, { node: endLine }].filter((r) => r.node.style.display !== 'none');
        const newest = shown[shown.length - 1];
        if (newest) target = newest.node.offsetTop + newest.node.offsetHeight;
      }
      const over = Math.max(0, target - view.clientHeight);
      shiftPx = Math.ceil(over / LINE - 0.02) * LINE;
      scroll.style.transform = `translateY(${-shiftPx}px)`;
      void region;
    },
  };
}
