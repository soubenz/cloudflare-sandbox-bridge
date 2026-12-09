/**
 * Hand-drawn themes (whiteboard, chalkboard): every outline, arrow and hand-written word of a
 * `canvas` scene is drawn as marker or chalk strokes, in writing order, on the element's own beat.
 *
 * The scene stays the DOM that canvas.js lays out (so sizes, wrapping, positions and every beat
 * behave exactly as in the navy theme). This module reads that layout once per element (box sizes,
 * where each hand-written word sits, the line icons' SVG geometry), hides the DOM outlines and
 * hand-written text, and redraws them as strokes on two canvases inside the board: `ink` under the
 * DOM layer (so packets, cards' code lines and brand marks stay on top) and `top` above it (the
 * floating marker and the felt eraser). Code (mono) text, terminals, packets, stamps and brand
 * marks stay DOM.
 *
 * Stroke geometry, marker rendering, the single-line handwriting and the props come from
 * Lemo-Opuscar's whiteboard engine (marker.js), chalk rendering from its chalkboard engine
 * (chalk.js); both MIT, see LEMO-NOTICE.md. The scheduling below (a draw window per element part,
 * pen hops fitted inside it) follows the `Timeline.draw(..., { by })` and `penPose` logic of the
 * whiteboard engine, adapted to beats that may be drawn in any frame order.
 *
 * Like the rest of the page, draw(t) depends on t alone.
 */
import * as M from './marker.js';
import * as C from './chalk.js';
import { clamp, lerp, mulberry, seedOf } from './lib.js';
import { fromOklch, oklch } from './brand.js';
import { zigzagPath } from '../tricks.js';

const SVGNS = 'http://www.w3.org/2000/svg';
const IN = 0.42; // seconds: a pen flies in from its park before its first stroke
const OUT = 0.38; // and out after its last
const HAND_RE = /Kalam/i;

/** Loads what a theme's strokes need (its single-line font). */
export async function loadSketchAssets(theme) {
  if (theme?.font) await M.loadFont(theme.font, theme.fontUrl);
}

/** Fits strokes into a window of `dur` seconds: pen-up hops (by distance) take at most 35 %, drawing the rest by length. */
function fit(list, dur) {
  if (!list.length) return 0;
  const gap = list.map((s, i) => (i ? clamp(Math.hypot(s.g.start[0] - list[i - 1].g.end[0], s.g.start[1] - list[i - 1].g.end[1]) / 2600, 0.03, 0.25) : 0));
  const G = gap.reduce((a, b) => a + b, 0);
  const gs = G > dur * 0.35 ? (dur * 0.35) / G : 1;
  const len = list.reduce((a, s) => a + s.g.len * (s.text ? 1.5 : 1), 0) || 1;
  const avail = dur - G * gs;
  let t = 0;
  list.forEach((s, i) => {
    t += gap[i] * gs;
    s.t0 = t;
    s.t1 = t + Math.max(0.012, ((s.g.len * (s.text ? 1.5 : 1)) / len) * avail);
    t = s.t1;
  });
  return t;
}

export function createSketch({ theme, cv, layer, W, H, colorOf }) {
  const chalk = theme.sketch === 'chalk';
  // Both canvases cover the whole frame, in frame pixels, beside the board (`cv`) rather than inside
  // it: a canvas inside the scaled board would make Chrome composite the board and keep text rastered
  // at an earlier frame's scale, so frames would differ with the order they are drawn in.
  // `ink` sits under the board's DOM (all of whose outlines and hand text are hidden), `top` over it.
  const FW = window.innerWidth;
  const FH = window.innerHeight;
  const mk = (cls) => {
    const c = document.createElement('canvas');
    c.className = `sk-layer ${cls}`;
    c.width = FW;
    c.height = FH;
    Object.assign(c.style, { width: `${FW}px`, height: `${FH}px` });
    return c;
  };
  const ink = mk('sk-ink');
  cv.before(ink);
  const top = mk('sk-top');
  cv.after(top);
  const ictx = ink.getContext('2d');
  const tctx = top.getContext('2d');
  const dry = !chalk && !theme.marker ? ictx.createPattern(M.noiseTile(7), 'repeat') : null;
  // Sketchnote (`marker: true`): each shape also gets translucent marker in a light tint of its colour
  // and a grey marker shadow down-right; words stay the DOM's typeset hand (`handText: false`).
  const HAND = theme.handText !== false;
  const PARK = [W + 260, H + 300];
  const LW = theme.lineWidth ?? 5;
  // How the chalk lays down (themes/index.js `chalk`): the studio's is denser and cleaner than the chalkboard's.
  const CH_OPT = { gain: 1.18, skip: 0.25, specks: 0.6, textSpecks: 0.25, dotSpecks: 0.3, ...(theme.chalk || {}) };

  // Where a hand font's baseline sits in its text box (measured once, from the DOM's own font).
  let baseRatio = 0.72;
  function probeBaseline() {
    const box = document.createElement('div');
    box.className = 'cv-el cv-text font-hand';
    box.style.fontSize = '100px';
    box.style.lineHeight = '1';
    const tn = document.createTextNode('Hxg');
    const mark = document.createElement('i');
    Object.assign(mark.style, { display: 'inline-block', width: '0', height: '0', verticalAlign: 'baseline' });
    box.append(tn, mark);
    layer.appendChild(box);
    const r = document.createRange();
    r.selectNodeContents(tn);
    const tr = r.getBoundingClientRect();
    const mr = mark.getBoundingClientRect();
    if (tr.height > 0) baseRatio = (mr.top - tr.top) / tr.height;
    box.remove();
  }

  // --- stroke factories ----------------------------------------------------------------------
  /** A marker stroke in the theme's medium: chalk splits long strokes so each sprite stays small. */
  function medium(g, color, opts = {}) {
    if (!chalk) return [{ g, color, text: opts.text }];
    color = toHex(color);
    const out = [];
    const pts = g.pts;
    const halfW = Math.max(opts.text ? 1.7 : 2.1, (g.w / 2) * (opts.text ? 1.2 : 1.05));
    const CH = 240;
    let start = 0;
    const n = pts.length / 2;
    for (let i = 1; i < n; i++) {
      if (g.cum[i] - g.cum[start] >= CH || i === n - 1) {
        const flat = Array.from(pts.slice(start * 2, i * 2 + 2));
        out.push({ g: new C.ChalkStroke(flat, { w: halfW, color, wob: 0, kind: opts.text ? 'write' : 'line', seed: g.seed + out.length * 1.37, specks: opts.text ? CH_OPT.textSpecks : CH_OPT.specks, gain: CH_OPT.gain, skip: CH_OPT.skip, taper: start === 0 && i === n - 1 ? 0.25 : 0.05 }), color, text: opts.text });
        start = i;
      }
    }
    if (!out.length) out.push({ g: new C.ChalkStroke(Array.from(pts), { w: halfW, color, wob: 0, seed: g.seed, specks: CH_OPT.dotSpecks, ...(theme.chalk ? { gain: CH_OPT.gain, skip: CH_OPT.skip } : {}) }), color, text: opts.text });
    return out;
  }
  const many = (gs, color, opts) => (Array.isArray(gs) ? gs : [gs]).flatMap((g) => medium(g, color, opts));

  /** Hand-written words of a node, in its local frame (origin at its centre, unscaled), and hides their DOM text. */
  function textStrokes(node, seed, k, rectOf) {
    const out = [];
    const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
    let tn;
    let n = 0;
    const lines = [];
    while ((tn = walker.nextNode())) {
      const p = tn.parentElement;
      if (!p || !tn.data.trim()) continue;
      if (p.closest('.emoji, .cv-mark, .cv-sub, .cv-card-line, .cv-bubble-stamp, .cv-packet')) continue;
      const cs = getComputedStyle(p);
      if (!HAND_RE.test(cs.fontFamily)) continue;
      if (!M.canWrite(tn.data, theme.font)) continue; // a character the hand can't write: keep the typeset text
      p.classList.add('sk-hide');
      const fs = parseFloat(cs.fontSize) || 30;
      const upper = cs.textTransform === 'uppercase';
      const color = cs.color;
      const re = /\S+/g;
      let m;
      while ((m = re.exec(tn.data))) {
        const r = document.createRange();
        r.setStart(tn, m.index);
        r.setEnd(tn, m.index + m[0].length);
        const rect = r.getBoundingClientRect();
        if (!rect.width) continue;
        const [x, y, w, hgt] = rectOf(rect);
        const capH = fs * (theme.capRatio ?? 0.56);
        const word = upper ? m[0].toUpperCase() : m[0];
        const nat = M.textWidth(word, { h: capH, font: theme.font }) || 1;
        const sc = Math.min(1.08, (w * 1.02) / nat);
        const h = capH * sc;
        const base = y + baseRatio * hgt;
        const x0 = x + (w - nat * sc) * 0.35;
        const strokes = M.text(word, x0, base, { h, font: theme.font, seed: seed + (n++) * 7, w: Math.max(chalk ? 3.2 : 2.6, h * (theme.inkRatio ?? 0.15)) });
        for (const st of many(strokes, color, { text: true })) { st.src = p; out.push(st); }
        lines.push([x, y + hgt * 0.88, x + w]);
      }
    }
    out.lines = lines;
    return out;
  }

  /** Line icons (built-in or library): their SVG geometry sampled into strokes. */
  function iconStrokes(node, seed, rectOf, color) {
    const out = [];
    let n = 0;
    for (const svg of node.querySelectorAll('.cv-ico svg')) {
      // `.cv-ico.own`: an icon in a colour of its own (a red scribble on a blue chip, a ✓ badge in a cell).
      const col = svg.parentElement.classList.contains('own') ? getComputedStyle(svg.parentElement).color : color;
      const vb = (svg.getAttribute('viewBox') || '0 0 24 24').split(/[\s,]+/).map(Number);
      const [sx, sy, sw0, sh0] = rectOf(svg.getBoundingClientRect());
      const kx = sw0 / (vb[2] || 24);
      const ky = sh0 / (vb[3] || 24);
      const sw = parseFloat(svg.getAttribute('stroke-width') || getComputedStyle(svg).strokeWidth) || 1.8;
      for (const g of svg.querySelectorAll('path, rect, circle, ellipse, line, polyline, polygon')) {
        if (typeof g.getTotalLength !== 'function') continue;
        let len = 0;
        try { len = g.getTotalLength(); } catch { continue; }
        if (!(len > 0)) continue;
        const step = Math.max(0.25, len / 140);
        let cur = [];
        let prev = null;
        const flush = () => { if (cur.length >= 4) out.push(...medium(new M.Stroke(cur, { w: Math.max(3, sw * Math.min(kx, ky) * 1.25), jitter: 0.25, wav: 60, seed: seed + (n++) * 5 }), col)); cur = []; };
        for (let s = 0; s <= len + 1e-6; s += step) {
          const p = g.getPointAtLength(Math.min(s, len));
          const x = sx + (p.x - vb[0]) * kx;
          const y = sy + (p.y - vb[1]) * ky;
          if (prev && Math.hypot(x - prev[0], y - prev[1]) > step * Math.max(kx, ky) * 3) flush();
          cur.push(x, y);
          prev = [x, y];
        }
        flush();
      }
      svg.classList.add('sk-hide-svg');
    }
    return out;
  }

  /** Where each line of an element's text sits (local frame): [[x0, bottom, x1]], read from the DOM. */
  function textLines(node, rectOf) {
    const rows = [];
    const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
    let tn;
    while ((tn = walker.nextNode())) {
      if (!tn.data.trim()) continue;
      const r = document.createRange();
      r.selectNodeContents(tn);
      for (const rect of r.getClientRects()) {
        if (!rect.width) continue;
        const [x, y, w, hh] = rectOf(rect);
        const row = rows.find((q) => Math.abs(q[1] - (y + hh)) < hh * 0.5);
        if (row) { row[0] = Math.min(row[0], x); row[2] = Math.max(row[2], x + w); } else rows.push([x, y + hh * 0.86, x + w]);
      }
    }
    return rows.sort((a, b) => a[1] - b[1]);
  }

  /** A closed rounded rectangle as points (local frame). */
  function roundPts(x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    const p = [];
    const arc = (cx, cy, a0) => { for (let i = 0; i <= 8; i++) { const a = a0 + (Math.PI / 2) * (i / 8); p.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); } };
    arc(x + w - r, y + r, -Math.PI / 2); arc(x + w - r, y + h - r, 0); arc(x + r, y + h - r, Math.PI / 2); arc(x + r, y + r, Math.PI);
    return p;
  }
  const circlePts = (r) => Array.from({ length: 48 }, (_, i) => [r * Math.cos((i / 48) * Math.PI * 2), r * Math.sin((i / 48) * Math.PI * 2)]);

  /** The light marker tint of a line colour: the same hue, light and clear (grey for a neutral). */
  function tint(color) {
    const hex = toHex(color);
    const o = oklch(hex);
    if (o.C < 0.035) return 'rgba(100,100,110,0.22)';
    return fromOklch(0.9, Math.min(Math.max(o.C, 0.1), 0.16), o.h);
  }

  /**
   * Marker on a shape: a row of broad translucent strokes at one angle, clipped to a slightly jittered
   * outline, laid in `multiply`; then a grey marker shadow (the shape shifted down-right, minus itself).
   * Adapted from Lemo-Opuscar's sketchnote demo (`markerDraw`, `dropShadow`; MIT, LEMO-NOTICE.md).
   */
  function markerShape(pts, seed, color, { shadow = 8, alpha = 0.85 } = {}) {
    const out = [];
    const R = mulberry(seed);
    const xs = pts.map((p) => p[0]);
    const ys = pts.map((p) => p[1]);
    const box = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
    const wMark = clamp((box[3] - box[1]) * 0.42, 10, 26);
    const streaks = [];
    const Rr = Math.hypot(box[2] - box[0], box[3] - box[1]) / 2 + wMark;
    for (let o = -Rr; o < Rr; o += wMark * 0.62 * (0.85 + R() * 0.3)) streaks.push([o, wMark * (0.9 + R() * 0.18), (R() - 0.5) * 8, (R() - 0.5) * 12, (R() - 0.5) * 12, (R() - 0.5) * 4]);
    const mk = (clip, minus, col, a, ang) => ({
      g: { len: Math.max(40, (box[2] - box[0]) * 0.8), start: [box[0], box[1]], end: [box[2], box[3]], alpha: 1, w: 1, at: () => [box[0], box[1]], ease: (u) => u },
      fill: { clip, minus, color: col, alpha: a, ang, streaks, cx: (box[0] + box[2]) / 2, cy: (box[1] + box[3]) / 2, R: Rr },
    });
    out.push(mk(pts, null, tint(color), alpha, -0.55));
    if (shadow) out.push(mk(pts.map(([x, y]) => [x + shadow, y + shadow * 1.1]), pts, 'rgba(80,80,92,0.30)', 1, -0.55));
    return out;
  }

  /** The marker of an element of a given kind (sketchnote). */
  function markerFor(kind, ow, oh, seed, c, n, it) {
    if (kind === 'chip') return markerShape(roundPts(-ow / 2, -oh / 2, ow, oh, n.classList.contains('font-mono') ? 12 : oh / 2), seed + 7, c, { shadow: 6 });
    if (kind === 'node') return markerShape(roundPts(-ow / 2, -oh / 2, ow, oh, 22), seed + 7, c, { shadow: 9 });
    if (kind === 'circle') return markerShape(circlePts(ow / 2), seed + 7, c, { shadow: 6 });
    if (kind === 'bubble') return markerShape(roundPts(-ow / 2, -oh / 2, ow, oh, 24), seed + 7, c, { shadow: 7 });
    if (kind === 'box' && it.spec.dashed === false) return markerShape(roundPts(-ow / 2, -oh / 2, ow, oh, 20), seed + 7, c, { shadow: 10, alpha: 0.32 });
    return [];
  }

  // --- per-element jobs ------------------------------------------------------------------------
  /** The drawable parts of an element: [{ key, strokes, dur }] in its local frame. */
  function buildParts(it) {
    const n = it.node;
    const nr = n.getBoundingClientRect();
    const ow = n.offsetWidth;
    const oh = n.offsetHeight;
    const k = nr.width && ow ? nr.width / ow : 1;
    const rectOf = (r) => [(r.left - nr.left) / k - ow / 2, (r.top - nr.top) / k - oh / 2, r.width / k, r.height / k];
    const seed = seedOf(it.id);
    const c = colorOf(it.colorNow);
    const parts = [];
    const kind = it.kind;
    const outline = [];
    const pill = (x, y, w, h, r, s, o = {}) => many(M.roundRect(x, y, w, h, r, { w: LW, seed: s, ...o }), o.color || c);
    const dashedRound = (x, y, w, h, r, s, o = {}) => {
      const base = M.roundRect(x, y, w, h, r, { jitter: 0, seed: s });
      return many(M.dashed(Array.from(base.pts), { w: o.w ?? LW * 0.8, dash: 26, gap: 16, seed: s }), o.color || c);
    };
    /**
     * The drawing tricks mark what is drawn in their DOM: `.sk-box` (a rounded frame), `.sk-ring` (a
     * circle), `.sk-line` (a rule along its middle); `thin`, `thick` and `dashed` change the line. Each
     * is drawn in its own CSS colour.
     */
    const shapes = (root, s0) => {
      const out = [];
      const found = [...(root.matches('.sk-box, .sk-ring, .sk-line') ? [root] : []), ...root.querySelectorAll('.sk-box, .sk-ring, .sk-line')];
      found.forEach((el, j) => {
        const [x, y, w, hh] = rectOf(el.getBoundingClientRect());
        const col = getComputedStyle(el).color;
        const lw = LW * (el.classList.contains('thin') ? 0.55 : el.classList.contains('thick') ? 1.3 : 1);
        const dashed = el.classList.contains('dashed');
        const sd = s0 + j * 11;
        if (el.classList.contains('sk-ring')) out.push(...many(M.circle(x + w / 2, y + hh / 2, w / 2, { w: lw, seed: sd }), col));
        else if (el.classList.contains('sk-line')) {
          const pts = [x, y + hh / 2, x + w, y + hh / 2];
          out.push(...many(dashed ? M.dashed(pts, { w: lw * 0.6, dash: 18, gap: 12, seed: sd }) : M.line(...pts, { w: lw * 0.6, seed: sd }), col));
        } else {
          const r = Math.min(parseFloat(getComputedStyle(el).borderTopLeftRadius) || 16, w / 2, hh / 2);
          out.push(...(dashed ? dashedRound : pill)(x, y, w, hh, r, sd, { color: col, w: lw }));
        }
      });
      return out;
    };
    /** A band that grows from its left end (a bar, a timeline span): one wide stroke, drawn by fraction (see paintGrow). */
    const band = (x, y, w, th, s0, col) => many(M.line(x, y, x + Math.max(w, 1), y, { w: th, seed: s0, jitter: 0.35 }), col);
    if (kind === 'chip') outline.push(...pill(-ow / 2, -oh / 2, ow, oh, n.classList.contains('font-mono') ? 12 : oh / 2, seed));
    else if (kind === 'node') outline.push(...pill(-ow / 2, -oh / 2, ow, oh, 22, seed, { w: LW * 1.1 }));
    else if (kind === 'circle') outline.push(...many(M.circle(0, 0, ow / 2, { w: LW, seed }), c));
    else if (kind === 'bubble') {
      const left = n.classList.contains('side-left');
      outline.push(...pill(-ow / 2, -oh / 2, ow, oh, 24, seed));
      const bx = left ? -ow / 2 + 34 : ow / 2 - 34;
      const dx = left ? -1 : 1;
      outline.push(...many(M.poly([bx, oh / 2 + 1, bx + dx * 30, oh / 2 + 26, bx - dx * 22, oh / 2 + 2], { w: LW, seed: seed + 9, jitter: 0.4 }), c));
    } else if (kind === 'box') {
      if (it.spec.dashed === false) outline.push(...pill(-ow / 2, -oh / 2, ow, oh, 20, seed, { w: LW * 1.1 }));
      else outline.push(...dashedRound(-ow / 2, -oh / 2, ow, oh, 20, seed));
    } else if (kind === 'card') outline.push(...dashedRound(-ow / 2, -oh / 2, ow, oh, 16, seed, { w: LW * 0.7 }));
    else if (kind === 'chat') {
      outline.push(...pill(-ow / 2, -oh / 2, ow, oh, 22, seed, { w: LW * 1.1 }));
      const bar = n.querySelector('.cv-chat-bar');
      if (bar) { const [, by, , bh] = rectOf(bar.getBoundingClientRect()); outline.push(...many(M.line(-ow / 2 + 10, by + bh, ow / 2 - 10, by + bh, { w: LW * 0.6, seed: seed + 3 }), c)); }
      let j = 0;
      for (const msg of n.querySelectorAll('.cv-chat-msg')) {
        const [x, y, w, h] = rectOf(msg.getBoundingClientRect());
        outline.push(...pill(x, y, w, h, 20, seed + 20 + (j++) * 4, { color: getComputedStyle(msg).color, w: LW * 0.9 }));
      }
    } else if (kind === 'dots') {
      let j = 0;
      for (const d of n.children) {
        const [x, y, w] = rectOf(d.getBoundingClientRect());
        outline.push(...many(M.circle(x + w / 2, y + w / 2, w / 2, { w: Math.max(3, LW * 0.7), seed: seed + (j++) * 3, lap: 0.5 }), c));
      }
    }
    if (!it.children) outline.push(...shapes(n, seed + 600));
    if (kind === 'bar') {
      // The track: a faint dashed rule the whole length with end ticks; the bar itself grows on it (draw()).
      const th = parseFloat(getComputedStyle(n).getPropertyValue('--th')) || 24;
      if (n.querySelector('.cv-bar-track')) {
        const g = colorOf('grey');
        outline.push(...many(M.dashed([-ow / 2, 0, ow / 2, 0], { w: LW * 0.45, dash: 16, gap: 12, seed: seed + 3 }), g));
        outline.push(...many(M.line(-ow / 2, -th * 0.9, -ow / 2, th * 0.9, { w: LW * 0.6, seed: seed + 4 }), g));
        outline.push(...many(M.line(ow / 2, -th * 0.9, ow / 2, th * 0.9, { w: LW * 0.6, seed: seed + 5 }), g));
      }
      parts.push({ key: 'grow:bar', strokes: band(-ow / 2, 0, ow, th, seed + 6, c), grow: { bar: true, len: ow } });
    }
    if (theme.marker) outline.push(...markerFor(kind, ow, oh, seed, c, n, it));
    if (outline.length) parts.push({ key: 'show', strokes: outline });
    // List chips: each chip its own part (a gated item draws on its own beat).
    if (kind === 'list') {
      for (const ch of it.children || []) {
        const [x, y, w, h] = rectOf(ch.node.getBoundingClientRect());
        const cc = getComputedStyle(ch.node).color;
        const rr = ch.node.classList.contains('font-mono') ? 12 : h / 2;
        const strokes = pill(x, y, w, h, rr, seedOf(ch.id), { color: cc });
        if (theme.marker) strokes.push(...markerShape(roundPts(x, y, w, h, rr), seedOf(ch.id) + 7, cc, { shadow: 5 }));
        strokes.push(...iconStrokes(ch.node, seedOf(ch.id) + 50, rectOf, cc));
        if (HAND) strokes.push(...textStrokes(ch.node, seedOf(ch.id) + 90, k, rectOf));
        parts.push({ key: ch.gated ? `child:${ch.id}` : 'show', strokes });
      }
      const title = n.querySelector('.cv-list-title');
      if (title && HAND) parts.push({ key: 'show', strokes: textStrokes(title, seed + 300, k, rectOf) });
    } else if (it.children) {
      // Versus cells and timeline lanes: each child its own part (a gated one draws on its own beat).
      for (const ch of it.children) {
        const cs = seedOf(ch.id);
        const cc = getComputedStyle(ch.node).color;
        const strokes = [...shapes(ch.node, cs), ...iconStrokes(ch.node, cs + 50, rectOf, cc)];
        if (HAND) strokes.push(...textStrokes(ch.node, cs + 90, k, rectOf));
        const key = ch.gated ? `child:${ch.id}` : 'show';
        for (const [j, sp] of (ch.spans || []).entries()) {
          // A timeline span: a band that fills in as the lane's time front passes it.
          const [x, y, w, hh] = rectOf(sp.el.getBoundingClientRect());
          const words = strokes.filter((st) => st.text && sp.el.contains(st.src));
          parts.push({ key: `grow:${ch.id}:${j}`, strokes: band(x, y + hh / 2, w, hh * 0.9, cs + 200 + j, getComputedStyle(sp.el).color), grow: { child: ch.id, gated: ch.gated, from: sp.from, to: sp.to }, words });
        }
        parts.push({ key, strokes: strokes.filter((st) => !(st.text && ch.spans?.some((sp) => sp.el.contains(st.src)))) });
      }
      const axis = n.querySelector('.cv-tl-axis');
      if (axis) parts.push({ key: 'show', strokes: [...iconStrokes(axis, seed + 700, rectOf, getComputedStyle(axis).color), ...(HAND ? textStrokes(axis, seed + 750, k, rectOf) : [])] });
    }
    const icons = it.children ? [] : iconStrokes(n, seed + 500, rectOf, c);
    if (icons.length) parts.push({ key: 'show', strokes: icons });
    if (kind !== 'list' && !HAND && kind === 'title') {
      // A highlighter swash under the title's last line, in the brand orange, laid after it is written.
      const lines = textLines(n, rectOf);
      if (lines.length) {
        const [x0, yb, x1] = lines[lines.length - 1];
        const g = M.line(x0 - 8, yb - 6, x1 + 10, yb - 9, { w: 16, seed: seed + 77, bow: 0.004, jitter: 0.4 });
        parts.push({ key: 'swash', strokes: [{ g, color: 'rgba(240,129,47,0.42)', swash: true }] });
      }
    }
    if (!it.children && HAND) {
      const words = textStrokes(n, seed + 900, k, rectOf);
      if (kind === 'title' && it.spec.underline && words.lines.length) {
        const last = words.lines[words.lines.length - 1];
        const x0 = Math.min(...words.lines.map((l) => l[0]));
        const x1 = Math.max(...words.lines.map((l) => l[2]));
        words.push(...many(M.line(x0 - 10, last[1] + 14, x1 + 10, last[1] + 10, { w: LW * 0.8, seed: seed + 77, bow: 0.006 }), colorOf(it.colorNow)));
      }
      if (words.length) parts.push({ key: 'text', strokes: words });
    }
    // Merge parts with the same key, then fit each into its window.
    const merged = [];
    for (const p of parts) {
      const m = merged.find((q) => q.key === p.key);
      if (m) m.strokes.push(...p.strokes); else merged.push({ ...p, strokes: [...p.strokes] });
    }
    for (const p of merged) {
      if (p.words) fit(p.words, 0.5);
      const L = p.strokes.reduce((a, s) => a + s.g.len * (s.text ? 1.5 : 1), 0);
      p.dur = clamp(0.2 + L / (theme.speed ?? 1700), 0.35, p.key === 'text' && kind === 'title' ? 2.4 : 1.8);
      fit(p.strokes, p.dur);
    }
    return merged;
  }

  /** The element's parts for its current text, size and colour (rebuilt when any of them changes). */
  function partsOf(it, colorNow) {
    const n = it.node;
    const sig = `${n.textContent}|${n.offsetWidth}x${n.offsetHeight}|${colorNow || ''}`;
    if (!it.sk || it.sk.sig !== sig) {
      it.colorNow = colorNow;
      it.sk = { sig, parts: canonical(n, () => buildParts(it)) };
    }
    return it.sk.parts;
  }
  /**
   * Reads a node's layout with the board and the node untransformed, so the strokes are the same
   * whichever frame first needs them (frames are drawn out of order, by several pages).
   */
  function canonical(node, read) {
    const ct = cv.style.transform;
    const nt = node.style.transform;
    cv.style.transform = 'none';
    node.style.transform = 'translate(-50%, -50%)';
    try { return read(); } finally { cv.style.transform = ct; node.style.transform = nt; }
  }

  /** Label nodes (arrow and mesh labels) are written like text elements. */
  function labelParts(it) {
    const n = it.label;
    const sig = `${n.textContent}|${n.offsetWidth}x${n.offsetHeight}`;
    if (!it.skl || it.skl.sig !== sig) {
      const strokes = canonical(n, () => {
        const nr = n.getBoundingClientRect();
        const ow = n.offsetWidth;
        const oh = n.offsetHeight;
        const k = nr.width && ow ? nr.width / ow : 1;
        const rectOf = (r) => [(r.left - nr.left) / k - ow / 2, (r.top - nr.top) / k - oh / 2, r.width / k, r.height / k];
        return textStrokes(n, seedOf(`${it.id}#label`), k, rectOf);
      });
      const L = strokes.reduce((a, s) => a + s.g.len, 0);
      const dur = clamp(0.2 + L / (theme.speed ?? 1700), 0.3, 1.4);
      fit(strokes, dur);
      it.skl = { sig, part: { key: 'label', strokes, dur } };
    }
    return it.skl.part;
  }

  // --- painting --------------------------------------------------------------------------------
  function paintFill(ctx, s, f, alpha) {
    const F = s.fill;
    const path = (pts) => { const p = new Path2D(); p.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) p.lineTo(pts[i][0], pts[i][1]); p.closePath(); return p; };
    ctx.save();
    ctx.clip(path(F.clip));
    if (F.minus) { const p = path(F.clip); p.addPath(path(F.minus)); ctx.clip(p, 'evenodd'); }
    ctx.globalCompositeOperation = 'multiply';
    ctx.globalAlpha = alpha * F.alpha;
    ctx.strokeStyle = F.color;
    ctx.lineCap = 'round';
    ctx.translate(F.cx, F.cy);
    ctx.rotate(F.ang);
    const stop = -F.R + 2 * F.R * f;
    for (const [o, lw, bow, a, b, c] of F.streaks) {
      if (o >= stop) break;
      ctx.lineWidth = lw;
      ctx.beginPath();
      ctx.moveTo(-F.R + a, o);
      ctx.quadraticCurveTo(0, o + bow, F.R + b, o + c);
      ctx.stroke();
    }
    ctx.restore();
  }
  function paint(ctx, s, f, alpha) {
    if (f <= 0) return;
    if (s.fill) { paintFill(ctx, s, f, alpha); return; }
    if (s.swash) {
      ctx.save();
      ctx.globalCompositeOperation = 'multiply';
      ctx.globalAlpha = alpha;
      ctx.fillStyle = s.color;
      ctx.beginPath();
      M.ribbon(ctx, s.g, f * s.g.len, 1);
      ctx.fill();
      ctx.restore();
      return;
    }
    if (chalk) {
      ctx.globalAlpha = alpha;
      C.drawChalk(ctx, s.g, f, 2);
      return;
    }
    ctx.globalAlpha = s.g.alpha * alpha;
    ctx.fillStyle = s.color;
    if (f >= 1) {
      // A finished stroke never changes: keep its outline as a Path2D.
      if (!s.path) { s.path = new Path2D(); M.ribbon(s.path, s.g, s.g.len, 1); }
      ctx.fill(s.path);
    } else {
      ctx.beginPath();
      M.ribbon(ctx, s.g, f * s.g.len, 1);
      ctx.fill();
    }
    if (s.g.len > 30 && !s.text) {
      // pooled ink where the nib landed, inside the start of the stroke
      ctx.globalAlpha = 0.3 * alpha;
      ctx.beginPath();
      const [x, y] = s.g.at(s.g.w * 0.5);
      ctx.arc(x, y, s.g.w * 0.33, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  /** Paints the first `f` (0..1) of a band's strokes, by length: a bar or a span as it grows. */
  function paintGrow(ctx, strokes, f, alpha) {
    if (f <= 0) return;
    const total = strokes.reduce((a, st) => a + st.g.len, 0) || 1;
    const L = f * total;
    let acc = 0;
    for (const st of strokes) {
      const u = clamp((L - acc) / st.g.len);
      if (u > 0) paint(ctx, st, u, alpha);
      acc += st.g.len;
    }
  }

  /** Draws a part that started at S; returns its absolute segments for the pen. */
  function drawPart(ctx, part, S, t, alpha, segs, toCv) {
    if (S == null || t < S) {
      if (segs && S != null) for (const s of part.strokes) segs.push({ s, a0: S + s.t0, a1: S + s.t1, toCv });
      return;
    }
    for (const s of part.strokes) {
      const u = (t - S - s.t0) / (s.t1 - s.t0);
      if (u > 0) paint(ctx, s, chalk ? s.g.ease(clamp(u)) : M.handEase(clamp(u)), alpha);
      if (segs) segs.push({ s, a0: S + s.t0, a1: S + s.t1, toCv });
    }
  }

  /** Pen pose at t over a list of absolute segments (cv coordinates): { x, y, lift, color } or null. */
  function penPose(segs, t) {
    if (!segs.length) return null;
    segs.sort((a, b) => a.a0 - b.a0);
    const i = segs.findIndex((x) => x.a1 >= t);
    const P = (x, L) => x.toCv(x.s.g.at(L));
    if (i >= 0 && t >= segs[i].a0) {
      const x = segs[i];
      const u = clamp((t - x.a0) / (x.a1 - x.a0));
      const f = chalk ? x.s.g.ease(u) : M.handEase(u);
      const [px, py] = P(x, f * x.s.g.len);
      return { x: px, y: py, lift: 0, color: x.s.color };
    }
    const a = i < 0 ? segs[segs.length - 1] : i > 0 ? segs[i - 1] : null;
    const b = i < 0 ? null : segs[i];
    const gap = a && b ? b.a0 - a.a1 : 1e9;
    if (a && b && gap < 0.75) {
      const u = clamp((t - a.a1) / gap), e = u * u * (3 - 2 * u);
      const [ax, ay] = P(a, a.s.g.len);
      const [bx, by] = P(b, 0);
      const hop = Math.min(1, Math.hypot(bx - ax, by - ay) / 220 + 0.25);
      return { x: lerp(ax, bx, e), y: lerp(ay, by, e), lift: Math.sin(Math.PI * u) * hop, color: b.s.color };
    }
    if (a && t - a.a1 < OUT) {
      const u = (t - a.a1) / OUT, e = u * u;
      const [ax, ay] = P(a, a.s.g.len);
      return { x: lerp(ax, PARK[0], e), y: lerp(ay, PARK[1], e), lift: Math.min(1, u * 3), color: a.s.color };
    }
    if (b && b.a0 - t < IN) {
      const u = 1 - (b.a0 - t) / IN, e = 1 - (1 - u) ** 3;
      const [bx, by] = P(b, 0);
      return { x: lerp(PARK[0], bx, e), y: lerp(PARK[1], by, e), lift: Math.min(1, (1 - u) * 2.2), color: b.s.color };
    }
    return null;
  }

  /** A stroke list in cv coordinates, cached by a key (arrows, meshes, focus boxes, rings). */
  const geoCache = new Map();
  function cached(key, make) {
    let v = geoCache.get(key);
    if (!v) {
      v = make();
      geoCache.set(key, v);
      if (geoCache.size > 4000) geoCache.delete(geoCache.keys().next().value);
    }
    return v;
  }
  const ident = (p) => p;
  let topDirty = true;

  return {
    ink,
    top,
    measure() {
      probeBaseline();
    },
    /**
     * Draws the frame. `cam`: the board's place in the frame ({ x, y, s }, as canvas.js transforms `cv`). `els`: elements with `view` ({ x, y, s, a, shownAt, textAt, colorNow, ringAt, struckAt, childShown }),
     * `arrows` and `meshes` with their views, `focus` ({ box, at, color } or null), `erase` ({ front, k } or null).
     */
    draw(t, { cam, els, arrows, meshes, focus, erase, eraseAt, pageT, clip }) {
      ictx.setTransform(1, 0, 0, 1, 0, 0);
      ictx.clearRect(0, 0, ink.width, ink.height);
      // The studio: chalk stays on the slate, wherever the slate is (full stage or docked).
      if (clip) { ictx.save(); ictx.beginPath(); ictx.roundRect(clip.x, clip.y, clip.w, clip.h, clip.r); ictx.clip(); }
      if (topDirty) { tctx.setTransform(1, 0, 0, 1, 0, 0); tctx.clearRect(0, 0, top.width, top.height); topDirty = false; }
      ictx.setTransform(cam.s, 0, 0, cam.s, cam.x, cam.y);
      const pens = [];

      // A chalkboard wiped with a damp cloth: the slate darkens behind the wipe and dries.
      if (chalk && eraseAt != null && t >= eraseAt && t < eraseAt + pageT + 1.6) {
        ictx.setTransform(1, 0, 0, 1, 0, 0);
        const g = ictx.createLinearGradient(cam.x, 0, cam.x + W * cam.s, 0);
        for (let q = 0; q <= 10; q++) {
          const x = q / 10;
          const passed = eraseAt + pageT * x; // when the wipe's front passed this x (roughly)
          const wet = t < passed ? 0 : clamp(1 - (t - passed) / 1.4);
          g.addColorStop(x, `rgba(0,0,0,${(0.2 * wet).toFixed(3)})`);
        }
        ictx.globalAlpha = 1;
        ictx.fillStyle = g;
        ictx.fillRect(0, 0, ink.width, ink.height);
        ictx.setTransform(cam.s, 0, 0, cam.s, cam.x, cam.y);
      }

      for (const it of els) {
        const v = it.view;
        if (!v || v.a <= 0.002 || v.shownAt == null) continue;
        const parts = partsOf(it, v.colorNow);
        const toCv = (p) => [v.x + p[0] * v.s, v.y + p[1] * v.s];
        ictx.save();
        ictx.translate(v.x, v.y);
        ictx.scale(v.s, v.s);
        const segs = [];
        let outlineEnd = v.shownAt;
        for (const p of parts) if (p.key === 'show') outlineEnd = Math.max(outlineEnd, v.shownAt + p.dur * 0.85);
        for (const p of parts) {
          let S = v.shownAt;
          let a = v.a;
          if (p.key === 'text') S = v.instant ? -1e9 : v.textAt != null && v.textAt > v.shownAt ? v.textAt : outlineEnd;
          else if (p.key === 'swash') S = v.shownAt + 0.9;
          else if (p.key.startsWith('child:')) { const c = v.childShown?.[p.key.slice(6)]; S = c?.at ?? null; a = v.a * (c?.a ?? 0); }
          if (p.grow) {
            // A bar: as long as canvas.js says it is now. A timeline span: as far as its lane's time front.
            if (p.grow.bar) { paintGrow(ictx, p.strokes, (v.barLen || 0) / p.grow.len, a); continue; }
            const front = v.fronts?.[p.grow.child] ?? 0;
            const f = clamp((front - p.grow.from) / Math.max(1e-6, p.grow.to - p.grow.from));
            const ca = p.grow.gated ? v.a * (v.childShown?.[p.grow.child]?.a ?? 0) : a;
            if (ca <= 0.002 || f <= 0) continue;
            paintGrow(ictx, p.strokes, f, ca);
            for (const w of p.words || []) paint(ictx, w, 1, ca * clamp(f * 6));
            continue;
          }
          if (a <= 0.002) continue;
          drawPart(ictx, p, S, t, a, segs, toCv);
        }
        // A strike: a red marker line through the element, corner to corner.
        if (v.struckAt != null && t >= v.struckAt) {
          const ow = it.node.offsetWidth;
          const oh = it.node.offsetHeight;
          const strike = cached(`${it.id}|strike|${ow}x${oh}`, () => {
            const st = many(M.line(-ow / 2 - 10, oh * 0.4, ow / 2 + 10, -oh * 0.4, { w: LW * 1.3, seed: seedOf(it.id) + 31 }), colorOf('red'));
            fit(st, 0.4);
            return { key: 'strike', strokes: st, dur: 0.4 };
          });
          drawPart(ictx, strike, v.struckAt, t, v.a, segs, toCv);
        }
        // A scribble beat: a red zigzag scratched across the element, left to right.
        if (v.scribbleAt != null && t >= v.scribbleAt) {
          const ow = it.node.offsetWidth;
          const oh = it.node.offsetHeight;
          const zig = cached(`${it.id}|zig|${ow}x${oh}`, () => {
            const pts = zigzagPath(ow + 24, oh * 0.8).slice(1).split('L').flatMap((q) => q.split(' ').map(Number));
            for (let i = 0; i < pts.length; i += 2) { pts[i] -= ow / 2 + 12; pts[i + 1] -= oh * 0.4; }
            const st = many(M.poly(pts, { w: LW * 1.15, seed: seedOf(it.id) + 61, jitter: 0.6 }), colorOf('red'));
            fit(st, 0.7);
            return { key: 'zig', strokes: st, dur: 0.7 };
          });
          drawPart(ictx, zig, v.scribbleAt, t, v.a, segs, toCv);
        }
        // A ring beat: a hand-drawn loop round the element, held, then faded.
        if (v.ringAt != null && t >= v.ringAt - IN && t < v.ringAt + 3) {
          const ow = it.node.offsetWidth;
          const oh = it.node.offsetHeight;
          const ring = cached(`${it.id}|ring|${ow}x${oh}|${v.ringColor}`, () => {
            const st = many(M.circle(0, 0, ow / 2 + 26, { ry: oh / 2 + 22, w: LW * 0.9, seed: seedOf(it.id) + 41, lap: 0.35 }), colorOf(v.ringColor));
            fit(st, 0.5);
            return { key: 'ring', strokes: st, dur: 0.5 };
          });
          const fade = 1 - clamp((t - v.ringAt - 2.4) / 0.6);
          if (fade > 0) drawPart(ictx, ring, v.ringAt, t, Math.min(1, v.a * 1.2) * fade, segs, toCv);
        }
        ictx.restore();
        if (v.a > 0.3) {
          const pose = penPose(segs, t);
          if (pose) pens.push({ ...pose, at: segs.length ? Math.max(...segs.filter((x) => x.a0 <= t + IN).map((x) => x.a0), -1e9) : 0 });
        }
        // Arrow and mesh labels are written once their line is drawn.
      }

      // Call-out leaders: a dashed chalk line from the lens to its subject, and a small ring round the subject.
      for (const it of els) {
        const L = it.view?.leader;
        if (!L || L.a <= 0.002) continue;
        const p0 = L.p0.map((q) => Math.round(q * 2) / 2);
        const p1 = L.p1.map((q) => Math.round(q * 2) / 2);
        const part = cached(`${it.id}|leader|${p0}|${p1}|${it.view.colorNow}`, () => {
          const col = colorOf(it.view.colorNow);
          const len = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) || 1;
          const ux = (p1[0] - p0[0]) / len;
          const uy = (p1[1] - p0[1]) / len;
          const st = many(M.dashed([p0[0], p0[1], p1[0], p1[1]], { w: LW * 0.8, dash: 20, gap: 13, seed: seedOf(it.id) + 5 }), col);
          st.push(...many(M.circle(p1[0] + ux * 18, p1[1] + uy * 18, 16, { w: LW * 0.8, seed: seedOf(it.id) + 9 }), col));
          fit(st, 0.55);
          return { key: 'leader', strokes: st, dur: 0.55 };
        });
        drawPart(ictx, part, L.at, t, L.a, null, null);
      }

      for (const it of arrows) {
        const v = it.view;
        if (!v || v.a <= 0.002) continue;
        // Rounded ends: the cached geometry must not depend on which frame drew it first.
        const p0 = v.ends[0].map((q) => Math.round(q * 2) / 2);
        const p1 = v.ends[1].map((q) => Math.round(q * 2) / 2);
        const key = `${it.id}|${p0}|${p1}|${v.colorNow}`;
        const part = cached(key, () => {
          const o = { w: LW * 0.95, seed: seedOf(it.id), head: 22 };
          const c = colorOf(v.colorNow);
          let g;
          if (v.dashed) {
            g = M.dashed([p0[0], p0[1], p1[0], p1[1]], { ...o, dash: 22, gap: 14 });
            if (v.head !== false) g.push(...M.arrow(p0[0], p0[1], p1[0], p1[1], o).slice(1));
          }
          else if (v.head === false) g = [M.line(p0[0], p0[1], p1[0], p1[1], o)];
          else g = M.arrow(p0[0], p0[1], p1[0], p1[1], o);
          const st = many(g, c);
          const L = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
          const dur = clamp(0.25 + L / 1500, 0.45, 1.2);
          fit(st, dur);
          return { key: 'arrow', strokes: st, dur };
        });
        const segs = [];
        drawPart(ictx, part, v.shownAt ?? -1e9, t, v.a, segs, ident);
        if (it.label && it.labelView && it.labelView.a > 0.002) {
          const lv = it.labelView;
          ictx.save();
          ictx.translate(lv.x, lv.y);
          drawPart(ictx, labelParts(it), (v.shownAt ?? -1e9) + part.dur * 0.8, t, lv.a, segs, (p) => [lv.x + p[0], lv.y + p[1]]);
          ictx.restore();
        }
        if (v.a > 0.3) {
          const pose = penPose(segs, t);
          if (pose) pens.push({ ...pose, at: v.shownAt ?? 0 });
        }
      }

      for (const it of meshes) {
        const v = it.view;
        if (!v || v.a <= 0.002) continue;
        v.lines.forEach(([q0, q1, f], j) => {
          if (f <= 0) return;
          const p0 = q0.map((q) => Math.round(q * 2) / 2);
          const p1 = q1.map((q) => Math.round(q * 2) / 2);
          const st = cached(`${it.id}|${j}|${p0}|${p1}|${v.color}`, () => many(M.line(p0[0], p0[1], p1[0], p1[1], { w: v.width, seed: seedOf(it.id) + j * 3 }), v.color));
          for (const s of st) paint(ictx, s, f, v.a * v.opacity);
        });
        if (it.label && it.labelView && it.labelView.a > 0.002) {
          const lv = it.labelView;
          ictx.save();
          ictx.translate(lv.x, lv.y);
          drawPart(ictx, labelParts(it), lv.at ?? -1e9, t, lv.a, null, null);
          ictx.restore();
        }
      }

      // The focus box: a hand-drawn dashed loop round its targets.
      if (focus) {
        const [x0, y0, x1, y1] = focus.box.map((q) => Math.round(q / 4) * 4);
        const part = cached(`focus|${x0},${y0},${x1},${y1}|${focus.color}`, () => {
          const base = M.roundRect(x0, y0, x1 - x0, y1 - y0, 18, { jitter: 0, seed: 5 });
          const st = many(M.dashed(Array.from(base.pts), { w: LW * 0.75, dash: 24, gap: 16, seed: 77 }), focus.color);
          fit(st, 0.6);
          return { key: 'focus', strokes: st, dur: 0.6 };
        });
        drawPart(ictx, part, focus.at, t, focus.a, null, null);
      }

      if (clip) { ictx.restore(); ictx.setTransform(cam.s, 0, 0, cam.s, cam.x, cam.y); }
      // Dry-marker speckle, locked to the board.
      if (dry) {
        ictx.setTransform(1, 0, 0, 1, 0, 0);
        ictx.globalCompositeOperation = 'destination-out';
        ictx.globalAlpha = 0.55;
        ictx.fillStyle = dry;
        ictx.fillRect(0, 0, ink.width, ink.height);
        ictx.globalCompositeOperation = 'source-over';
      }
      ictx.globalAlpha = 1;

      // Props on top: floating markers (newest three), the felt eraser during a wipe.
      tctx.setTransform(cam.s, 0, 0, cam.s, cam.x, cam.y);
      top.style.visibility = (theme.pen && pens.length) || (erase && theme.eraser === 'felt') ? 'visible' : 'hidden';
      if (top.style.visibility === 'visible') topDirty = true;
      if (theme.pen) {
        pens.sort((a, b) => a.at - b.at);
        for (const p of pens.slice(-3)) M.drawMarker(tctx, toHex(p.color), p, t, theme.penLength ?? 260);
      }
      if (erase && theme.eraser === 'felt') {
        const y = H * (0.5 + 0.36 * Math.sin(erase.k * Math.PI * 5));
        const lift = Math.max(0, 1 - erase.k * 8, (erase.k - 0.88) * 8);
        tctx.globalAlpha = Math.min(1, erase.k * 10, (1 - erase.k) * 10);
        M.drawEraser(tctx, erase.front, y, 210, t, lift);
        tctx.globalAlpha = 1;
      }
    },
  };
}

/** rgb()/rgba()/#hex → #rrggbb (the marker prop shades its band from it). */
function toHex(c) {
  if (/^#[0-9a-f]{6}$/i.test(c)) return c;
  const m = /rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)/i.exec(String(c));
  if (!m) return '#23262c';
  return `#${[m[1], m[2], m[3]].map((x) => Math.round(Number(x)).toString(16).padStart(2, '0')).join('')}`;
}
