// Dry-erase marker strokes, single-line handwriting and the floating marker / felt eraser props.
//
// Adapted from Lemo-Opuscar styles/whiteboard/demo/engine/wb.js (MIT).
// Copyright (c) 2026 SecondFirst Pty Ltd, trading as LemoLab. https://github.com/lemomo-ai/lemo-opuscar
// Full MIT notice: LEMO-NOTICE.md in this folder.
// Changes: every stroke takes an explicit seed (frames are drawn out of order by several pages, so
// nothing may depend on construction order); the camera, timeline and board classes are dropped
// (scripts/shorts/page/themes/sketch.js schedules strokes from the video's beats); the props draw
// in board units instead of through a camera; the eraser has no orange band.
import { clamp, lerp, hash, vnoise, mulberry, TAU } from './lib.js';

const RGB = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));

// ───────────────────────── geometry
export function resample(p, step) {                       // flat [x,y,...] → evenly spaced
  const o = [p[0], p[1]]; let carry = 0;
  for (let i = 2; i < p.length; i += 2) {
    const ax = p[i - 2], ay = p[i - 1], bx = p[i], by = p[i + 1], d = Math.hypot(bx - ax, by - ay);
    let s = step - carry;
    while (s <= d) { o.push(ax + (bx - ax) * s / d, ay + (by - ay) * s / d); s += step; }
    carry = d - (s - step);
  }
  const n = p.length; if (Math.hypot(o[o.length - 2] - p[n - 2], o[o.length - 1] - p[n - 1]) > step * .25) o.push(p[n - 2], p[n - 1]);
  return o;
}
export function chaikin(p, it = 1) {
  for (let k = 0; k < it; k++) {
    const o = [p[0], p[1]];
    for (let i = 0; i < p.length - 2; i += 2) {
      const ax = p[i], ay = p[i + 1], bx = p[i + 2], by = p[i + 3];
      o.push(ax * .75 + bx * .25, ay * .75 + by * .25, ax * .25 + bx * .75, ay * .25 + by * .75);
    }
    o.push(p[p.length - 2], p[p.length - 1]); p = o;
  }
  return p;
}

// ───────────────────────── stroke
export class Stroke {
  // pts: flat coords. o: {color, w, jitter, wav, seed, over, alpha, kind, smooth}
  constructor(pts, o = {}) {
    this.color = o.color || null; this.w = o.w ?? 9; this.alpha = o.alpha ?? .94;
    this.kind = o.kind || 'line'; this.seed = o.seed ?? 1;
    const step = Math.max(1.2, this.w * .6);
    let p = resample(o.smooth ? chaikin(pts, o.smooth) : pts, step);
    const J = o.jitter ?? 1, wav = o.wav ?? 220;
    if (J > 0 && p.length > 4) {                   // hand wobble: low-frequency offset along the normal
      const q = p.slice(); let s = 0;
      for (let i = 0; i < p.length; i += 2) {
        const j = Math.min(i, p.length - 4), tx = p[j + 2] - p[j], ty = p[j + 3] - p[j + 1], tl = Math.hypot(tx, ty) || 1;
        if (i) s += Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]);
        const off = J * 2.6 * ((vnoise(s / wav + this.seed * 7.31) - .5) * 2 + .45 * (vnoise(s / (wav * .23) + this.seed * 3.1) - .5));
        q[i] = p[i] - ty / tl * off; q[i + 1] = p[i + 1] + tx / tl * off;
      }
      p = q;
    }
    if (o.over && p.length > 4) {                  // overshoot + tiny hook at the end
      const n = p.length, tx = p[n - 2] - p[n - 4], ty = p[n - 1] - p[n - 3], tl = Math.hypot(tx, ty) || 1;
      const hk = (hash(this.seed) - .5) * .5;
      for (let k = 1; k <= 4; k++) {
        const f = o.over * k / 4, a = hk * k / 4;
        p.push(p[n - 2] + (tx / tl * Math.cos(a) - ty / tl * Math.sin(a)) * f, p[n - 1] + (ty / tl * Math.cos(a) + tx / tl * Math.sin(a)) * f);
      }
    }
    this.pts = Float32Array.from(p);
    const n = p.length / 2; this.cum = new Float32Array(n);
    for (let i = 1; i < n; i++) this.cum[i] = this.cum[i - 1] + Math.hypot(p[2 * i] - p[2 * i - 2], p[2 * i + 1] - p[2 * i - 1]);
    this.len = this.cum[n - 1] || 0.001;
  }
  at(L) {                                          // point at arc length L
    const c = this.cum, p = this.pts; L = clamp(L, 0, this.len);
    let lo = 0, hi = c.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (c[m] < L) lo = m; else hi = m; }
    const u = (L - c[lo]) / ((c[hi] - c[lo]) || 1);
    return [lerp(p[2 * lo], p[2 * hi], u), lerp(p[2 * lo + 1], p[2 * hi + 1], u)];
  }
  get start() { return [this.pts[0], this.pts[1]]; }
  get end() { const n = this.pts.length; return [this.pts[n - 2], this.pts[n - 1]]; }
}
/** Hand speed: slow in, fast middle, slow out (u → fraction of the length). */
export const handEase = (u) => (u <= 0 ? 0 : u >= 1 ? 1 : u - Math.sin(TAU * u) / TAU * .8);

/** Ribbon fill of the first L units of a stroke (variable width = chisel + pressure). */
export function ribbon(ctx, s, L, k = 1) {
  const p = s.pts, c = s.cum, n = c.length; if (L <= 0) return;
  let m = n; for (let i = 1; i < n; i++) if (c[i] > L) { m = i + 1; break; }
  const X = new Float32Array(m), Y = new Float32Array(m), H = new Float32Array(m);
  for (let i = 0; i < m; i++) {
    if (i === m - 1 && c[Math.min(i, n - 1)] > L) { const q = s.at(L); X[i] = q[0]; Y[i] = q[1]; }
    else { X[i] = p[2 * i]; Y[i] = p[2 * i + 1]; }
  }
  const w = s.w * k;
  for (let i = 0; i < m; i++) {
    const a = Math.max(0, i - 1), b = Math.min(m - 1, i + 1);
    const th = Math.atan2(Y[b] - Y[a], X[b] - X[a]);
    const d = c[Math.min(i, n - 1)];
    const pr = Math.min(1, .72 + d / (s.w * 2.2)) * (1 - .12 * clamp((d - (s.len - s.w * 2)) / (s.w * 2)));
    H[i] = w * .5 * (.8 + .2 * Math.abs(Math.sin(th - 2.35))) * pr;
  }
  if (m < 2 || s.len < s.w * 1.2) { const r = s.w * .6 * k; ctx.moveTo(X[0] + r, Y[0]); ctx.arc(X[0], Y[0], r, 0, TAU); return; }   // dots
  const nx = new Float32Array(m), ny = new Float32Array(m);
  for (let i = 0; i < m; i++) {
    const a = Math.max(0, i - 1), b = Math.min(m - 1, i + 1); const tx = X[b] - X[a], ty = Y[b] - Y[a]; const tl = Math.hypot(tx, ty) || 1;
    nx[i] = -ty / tl; ny[i] = tx / tl;
  }
  ctx.moveTo(X[0] + nx[0] * H[0], Y[0] + ny[0] * H[0]);
  for (let i = 1; i < m; i++) ctx.lineTo(X[i] + nx[i] * H[i], Y[i] + ny[i] * H[i]);
  const ae = Math.atan2(ny[m - 1], nx[m - 1]); ctx.arc(X[m - 1], Y[m - 1], H[m - 1], ae, ae - Math.PI, true);
  for (let i = m - 2; i >= 0; i--) ctx.lineTo(X[i] - nx[i] * H[i], Y[i] - ny[i] * H[i]);
  const as = Math.atan2(-ny[0], -nx[0]); ctx.arc(X[0], Y[0], H[0], as, as - Math.PI, true);
  ctx.closePath();
}

// ───────────────────────── shape builders (all return Stroke or Stroke[]); every one needs o.seed
export const line = (x0, y0, x1, y1, o = {}) => {
  const seed = o.seed ?? 1;
  const bow = (o.bow ?? .012) * Math.hypot(x1 - x0, y1 - y0) * (hash(seed * 1.7) - .5) * 2, mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
  const d = Math.hypot(x1 - x0, y1 - y0) || 1, nx = -(y1 - y0) / d, ny = (x1 - x0) / d;
  return new Stroke([x0, y0, mx + nx * bow, my + ny * bow, x1, y1], { smooth: 2, ...o });
};
export const poly = (pts, o = {}) => new Stroke(pts.flat ? pts.flat() : pts, o);
export const curve = (pts, o = {}) => new Stroke(pts.flat ? pts.flat() : pts, { smooth: 3, ...o });
export function arc(cx, cy, r, a0, a1, o = {}) {
  const ry = o.ry ?? r, n = Math.max(8, Math.ceil(Math.abs(a1 - a0) * Math.max(r, ry) / 10)), p = [];
  for (let i = 0; i <= n; i++) { const a = lerp(a0, a1, i / n); p.push(cx + Math.cos(a) * r, cy + Math.sin(a) * ry); }
  return new Stroke(p, { wav: 300, ...o });
}
// a hand circle never closes exactly: it starts at a0 and overlaps by `lap`
export const circle = (cx, cy, r, o = {}) => { const a0 = o.a0 ?? -2.2; return arc(cx, cy, r, a0, a0 + (o.dir ?? 1) * (TAU + (o.lap ?? .22)), o); };
export function rect(x, y, w, h, o = {}) {        // four strokes, slight overshoot at corners
  const e = o.over ?? 6, s = o.seed ?? 1;
  return [line(x - e, y, x + w + e, y, { ...o, seed: s }), line(x + w, y - e, x + w, y + h + e, { ...o, seed: s + 1 }), line(x + w + e, y + h, x - e, y + h, { ...o, seed: s + 2 }), line(x, y + h + e, x, y - e, { ...o, seed: s + 3 })];
}
export function roundRect(x, y, w, h, r, o = {}) {  // one continuous stroke
  r = Math.min(r, w / 2, h / 2);
  const p = [], seg = (cx, cy, a0) => { for (let i = 0; i <= 8; i++) { const a = a0 + i / 8 * Math.PI / 2; p.push(cx + Math.cos(a) * r, cy + Math.sin(a) * r); } };
  seg(x + w - r, y + r, -Math.PI / 2); seg(x + w - r, y + h - r, 0); seg(x + r, y + h - r, Math.PI / 2); seg(x + r, y + r, Math.PI);
  p.push(p[0] + Math.min(14, w * .1), p[1]);
  return new Stroke(p, { wav: 400, ...o });
}
export function arrow(x0, y0, x1, y1, o = {}) {
  const sh = line(x0, y0, x1, y1, o);
  const [ex, ey] = sh.end, [px, py] = sh.at(sh.len - 30), a = Math.atan2(ey - py, ex - px), hl = o.head ?? 34, s = o.seed ?? 1;
  const h1 = line(ex + Math.cos(a + 2.6) * hl, ey + Math.sin(a + 2.6) * hl, ex, ey, { ...o, bow: 0, seed: s + 11 });
  const h2 = line(ex, ey, ex + Math.cos(a - 2.6) * hl, ey + Math.sin(a - 2.6) * hl, { ...o, bow: 0, seed: s + 12 });
  return [sh, h1, h2];
}
export function dashed(pts, o = {}) {              // dashed polyline (one stroke per dash)
  const base = new Stroke(pts.flat ? pts.flat() : pts, { jitter: 0, smooth: o.smooth ?? 0, w: 1 });
  const dash = o.dash ?? 40, gap = o.gap ?? 26, out = [], s0 = o.seed ?? 1;
  let k = 0;
  for (let s = 0; s < base.len - 4; s += dash + gap) {
    const e = Math.min(base.len, s + dash), q = [];
    for (let u = s; u <= e; u += 6) q.push(...base.at(u)); q.push(...base.at(e));
    out.push(new Stroke(q, { jitter: .5, kind: 'dash', ...o, seed: s0 + (k++) * 3 }));
  }
  return out;
}

// ───────────────────────── single-line handwriting (EMS SVG fonts → JSON)
const FONTS = {};
const EXTRA = {                                     // glyphs the fonts lack, drawn in the same hand (font units, y up)
  'μ': { w: 520, s: [[100, -260, 108, 300], [106, 130, 140, 40, 220, 5, 300, 30, 370, 120, 380, 300], [380, 300, 386, 60, 420, 5, 470, 12]] },
  '≈': { w: 500, s: [[60, 310, 120, 350, 200, 330, 280, 290, 360, 310, 430, 350], [60, 170, 120, 210, 200, 190, 280, 150, 360, 170, 430, 210]] },
  '→': { w: 640, s: [[40, 250, 580, 250], [450, 380, 590, 250, 450, 120]] },
  '←': { w: 640, s: [[600, 250, 60, 250], [190, 380, 50, 250, 190, 120]] },
  '×': { w: 470, s: [[90, 100, 380, 420], [380, 100, 90, 420]] },
  '−': { w: 480, s: [[70, 260, 420, 260]] },
  '✓': { w: 520, s: [[40, 270, 170, 90, 470, 560]] },
  '²': { w: 260, s: [[40, 560, 90, 612, 160, 614, 196, 566, 176, 508, 44, 404, 210, 404]] },
  '↓': { w: 420, s: [[210, 640, 210, 40], [90, 170, 210, 30, 330, 170]] },
  '±': { w: 470, s: [[235, 520, 235, 170], [80, 345, 390, 345], [80, 60, 390, 60]] },
  '°': { w: 260, s: [[130, 660, 80, 630, 80, 570, 130, 540, 180, 570, 180, 630, 130, 660]] },
  '·': { w: 220, s: [[106, 300, 114, 304]] },
  '…': { w: 600, s: [[100, 14, 106, 16], [300, 14, 306, 16], [500, 14, 506, 16]] },
};
const ALIAS = { '’': "'", '‘': "'", '“': '"', '”': '"', '–': '-', '—': '-', ' ': ' ' };
export async function loadFont(name, url) {
  if (FONTS[name]) return;
  FONTS[name] = (await (await fetch(url)).json()).glyphs;
}
export const hasFont = (name) => Boolean(FONTS[name]);
/** Whether every character of `str` can be written in this font (else the text stays typeset). */
export function canWrite(str, font = 'tech') {
  const G = FONTS[font];
  if (!G) return false;
  for (const raw of str) { const ch = ALIAS[raw] ?? raw; if (!/\s/.test(ch) && !EXTRA[ch] && !G[ch]) return false; }
  return true;
}
/** Advance width of `str` at cap height h (h / 677 font units). */
export function textWidth(str, o = {}) {
  const G = FONTS[o.font || 'tech'], k = (o.h ?? 60) / 677;
  let adv = 0;
  for (const raw of str) { const ch = ALIAS[raw] ?? raw; const g = EXTRA[ch] || G[ch] || G['?']; adv += g.w * k * (o.spacing ?? 1); }
  return adv;
}
// returns Stroke[] (in writing order) + .width; opts: {h (cap height), font, align, color, w, spacing, slant, seed}
export function text(str, x, y, o = {}) {
  const G = FONTS[o.font || 'tech'], h = o.h ?? 60, k = h / 677, sp = o.spacing ?? 1, sl = o.slant ?? 0;
  const R = mulberry(o.seed ?? 1);
  let adv = 0; const glyphs = [];
  for (const raw of str) {
    const ch = ALIAS[raw] ?? raw;
    const g = EXTRA[ch] || G[ch] || G['?'];
    glyphs.push({ g, x: adv }); adv += g.w * k * sp;
  }
  const x0 = o.align === 'center' ? x - adv / 2 : o.align === 'right' ? x - adv : x;
  const out = [];
  let n = 0;
  for (const { g, x: gx } of glyphs) {
    const rot = (R() - .5) * .07, dy = (R() - .5) * h * .07, sc = 1 + (R() - .5) * .06, cx = x0 + gx + g.w * k / 2;
    for (const s of g.s) {
      const p = [];
      for (let i = 0; i < s.length; i += 2) {
        let px = (s[i] - g.w / 2) * k * sc; const py = -s[i + 1] * k * sc;
        px += -py * sl;
        p.push(cx + px * Math.cos(rot) - py * Math.sin(rot), y + dy + px * Math.sin(rot) + py * Math.cos(rot));
      }
      if (p.length === 2) p.push(p[0] + 1, p[1] + 1);
      out.push(new Stroke(p, { w: o.w ?? Math.max(2.2, h * .13), color: o.color, jitter: o.jitter ?? .35, wav: 90, kind: 'text', smooth: 1, alpha: o.alpha, seed: (o.seed ?? 1) * 13 + (n++) }));
    }
  }
  out.width = adv; out.x0 = x0;
  return out;
}

// ───────────────────────── textures
export function noiseTile(seed) {                   // dry-marker speckle & streaks (used with destination-out)
  const c = new OffscreenCanvas(512, 512), g = c.getContext('2d'), R = mulberry(seed);
  for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(0,0,0,${R() * .35})`; const r = R() * 1.6 + .3; g.beginPath(); g.arc(R() * 512, R() * 512, r, 0, TAU); g.fill(); }
  g.lineCap = 'round';
  for (let i = 0; i < 260; i++) {
    g.strokeStyle = `rgba(0,0,0,${R() * .22})`; g.lineWidth = R() * 1.4 + .4;
    const x = R() * 512, y = R() * 512, a = (R() - .5) * .5, l = 20 + R() * 70;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
  }
  return c;
}
export function boardTile(seed, size = 1024) {     // faint scuffs / micro scratches on the board surface
  const c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d'), R = mulberry(seed);
  for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(90,95,105,${R() * .03})`; g.beginPath(); g.arc(R() * size, R() * size, R() * 2.5 + .5, 0, TAU); g.fill(); }
  g.lineCap = 'round';
  for (let i = 0; i < 70; i++) {                   // wrapped so the tile has no seams
    const al = R() * .028, lw = R() * 12 + 4, x = R() * size, y = R() * size, a = (R() - .5) * .4, l = 40 + R() * 260;
    g.strokeStyle = `rgba(80,86,96,${al})`; g.lineWidth = lw;
    for (const ox of [-size, 0, size]) for (const oy of [-size, 0, size]) { g.beginPath(); g.moveTo(x + ox, y + oy); g.lineTo(x + ox + Math.cos(a) * l, y + oy + Math.sin(a) * l); g.stroke(); }
  }
  return c;
}

// ───────────────────────── props
// Dry-erase marker, drawn at its tip (x, y) in board units. No hand: it floats, lifts, and parks off-frame.
// pose: { x, y, lift (0..1) }; len: barrel length in board units.
export function drawMarker(ctx, color, pose, t, len = 300) {
  if (!pose) return;
  const { x: sx, y: sy } = pose, L = len;
  const lift = pose.lift, wob = Math.sin(t * 5.3 + color.length) * .02;
  const ang = pose.ang ?? (-0.95 + wob - lift * .06);              // body points up-right from the tip
  const ca = Math.cos(ang), sa = Math.sin(ang);
  const z = L / 430, up = lift * 26 * z;
  // shadow: projected body, shifted down-right when lifted
  ctx.save(); ctx.filter = `blur(${(6 + lift * 10) * z}px)`; ctx.fillStyle = `rgba(40,40,50,${.26 - lift * .08})`;
  ctx.translate(sx + up * .9 + 6 * z, sy + up * 1.2 + 8 * z); ctx.transform(ca * 1.06, sa * .85 + .22, -sa, ca, 0, 0);
  ctx.beginPath(); ctx.roundRect(4 * z, -L * .06, L, L * .12, L * .05); ctx.fill(); ctx.restore();
  ctx.save(); ctx.translate(sx - up * .15, sy - up); ctx.rotate(ang); ctx.scale(z, z);
  // nib (felt bullet), collar, barrel, band, end cap
  ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(-2, -5); ctx.quadraticCurveTo(-8, 0, -2, 5); ctx.lineTo(20, 9); ctx.lineTo(20, -9); ctx.closePath(); ctx.fill();
  const col = ctx.createLinearGradient(0, -22, 0, 22); col.addColorStop(0, '#dfe2e6'); col.addColorStop(.35, '#ffffff'); col.addColorStop(1, '#8b9099');
  ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(20, -10); ctx.lineTo(50, -24); ctx.lineTo(50, 24); ctx.lineTo(20, 10); ctx.closePath(); ctx.fill();
  const bar = ctx.createLinearGradient(0, -26, 0, 26); bar.addColorStop(0, '#e6e8eb'); bar.addColorStop(.3, '#ffffff'); bar.addColorStop(.62, '#e9ebee'); bar.addColorStop(1, '#9ea3ab');
  ctx.fillStyle = bar; ctx.beginPath(); ctx.roundRect(48, -26, 300, 52, 6); ctx.fill();
  const [r, g, b] = RGB(color);
  const band = ctx.createLinearGradient(0, -26, 0, 26); band.addColorStop(0, `rgb(${r * .8 | 0},${g * .8 | 0},${b * .8 | 0})`); band.addColorStop(.3, `rgb(${Math.min(255, r * 1.25) | 0},${Math.min(255, g * 1.25) | 0},${Math.min(255, b * 1.25) | 0})`); band.addColorStop(1, `rgb(${r * .55 | 0},${g * .55 | 0},${b * .55 | 0})`);
  ctx.fillStyle = band; ctx.fillRect(150, -26, 110, 52);
  ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.fillRect(166, -6, 78, 5); ctx.fillRect(166, 4, 50, 3);
  ctx.fillStyle = band; ctx.beginPath(); ctx.roundRect(338, -29, 92, 58, 12); ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.fillRect(338, -29, 6, 58);
  ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(350, -22, 70, 6);
  ctx.restore();
}
// felt eraser at (x, y) in board units, `w` wide; lift 0..1
export function drawEraser(ctx, x, y, w, t, lift = 0) {
  const h = w * .52, up = lift * 30;
  ctx.save(); ctx.filter = `blur(${8 + lift * 12}px)`; ctx.fillStyle = `rgba(40,40,50,${.3 - lift * .1})`;
  ctx.beginPath(); ctx.roundRect(x - w / 2 + 10 + up, y - h / 2 + 16 + up, w, h, 14); ctx.fill(); ctx.restore();
  ctx.save(); ctx.translate(x, y - up); ctx.rotate(-.08 + Math.sin(t * 17) * .02);
  const g = ctx.createLinearGradient(0, -h / 2, 0, h / 2); g.addColorStop(0, '#4a4f58'); g.addColorStop(.5, '#2e3239'); g.addColorStop(1, '#1d2025');
  ctx.fillStyle = '#c9c4ba'; ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2 + h * .72, w, h * .3, 8); ctx.fill();   // felt
  ctx.fillStyle = g; ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h * .78, 14); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.18)'; ctx.beginPath(); ctx.roundRect(-w / 2 + 12, -h / 2 + 8, w - 24, h * .16, 8); ctx.fill();
  ctx.restore();
}
