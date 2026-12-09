// Chalk strokes: hand-drawn polylines baked into coverage sprites, revealed along their length.
// A sprite stores, per pixel, chalk coverage (0..1), the arc length where the stroke passes it (for
// progressive reveal in stroke order) and the lateral position across the chalk tip (for a round leading edge).
//
// Adapted from Lemo-Opuscar styles/chalkboard/demo/js/chalk.js (MIT).
// Copyright (c) 2026 SecondFirst Pty Ltd, trading as LemoLab. https://github.com/lemomo-ai/lemo-opuscar
// Full MIT notice: LEMO-NOTICE.md in this folder.
// Changes: the Chinese-character outline baking, glyph() and the board-grain deposit hook are dropped;
// a colour may be a hex string; points come in as flat [x, y, ...] arrays; every stroke takes an
// explicit seed; sprites use plain <canvas> elements.
import { clamp, lerp, TAU } from './lib.js';

// ───────── deterministic noise
export const h1 = (i, s = 0) => { const n = Math.sin(i * 127.1 + s * 311.7 + 74.7) * 43758.5453; return n - Math.floor(n); };
export const n1 = (x, s = 0) => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return lerp(h1(i, s), h1(i + 1, s), u); };
const h2 = (x, y, s) => { const n = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return n - Math.floor(n); };
export const n2 = (x, y, s = 0) => {
  const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy, ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
  return lerp(lerp(h2(ix, iy, s), h2(ix + 1, iy, s), ux), lerp(h2(ix, iy + 1, s), h2(ix + 1, iy + 1, s), ux), uy);
};
export function rng(seed) { let a = (seed * 2654435761) >>> 0 || 1; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const sst = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

function resample(p, step) {                      // [[x,y],...] → evenly spaced
  const o = [p[0].slice()]; let carry = 0;
  for (let i = 1; i < p.length; i++) {
    const [ax, ay] = p[i - 1], [bx, by] = p[i], d = Math.hypot(bx - ax, by - ay);
    let s = step - carry;
    while (s <= d) { o.push([ax + (bx - ax) * s / d, ay + (by - ay) * s / d]); s += step; }
    carry = d - (s - step);
  }
  const L = p[p.length - 1], E = o[o.length - 1];
  if (Math.hypot(L[0] - E[0], L[1] - E[1]) > step * .2) o.push(L.slice());
  return o;
}
const pairs = (flat) => { const o = []; for (let i = 0; i + 1 < flat.length; i += 2) o.push([flat[i], flat[i + 1]]); return o; };
const hexRgb = (c) => (Array.isArray(c) ? c : [1, 3, 5].map((i) => parseInt(String(c).slice(i, i + 2), 16) / 255));

// ───────── stroke
export class ChalkStroke {
  // pts: flat [x,y,...] board units. o: { w (half width), color (hex), kind 'line'|'write', press, wob, taper, land, seed, specks }
  constructor(flat, o = {}) {
    this.o = o; this.kind = o.kind || 'line'; this.w = o.w ?? 7; this.color = o.color || '#f2f0e6';
    this.seed = o.seed ?? 11; this.press = o.press ?? 1;
    const step = Math.max(.5, this.w * .12);
    let p = resample(pairs(flat), step);
    const wob = o.wob ?? 1.6, wav = o.wav ?? 160;
    if (wob > 0 && p.length > 3) {                 // hand wobble along the normal: slow drift + a finer tremor
      let s = 0; const q = [];
      for (let i = 0; i < p.length; i++) {
        const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)];
        const tx = b[0] - a[0], ty = b[1] - a[1], tl = Math.hypot(tx, ty) || 1;
        if (i) s += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]);
        const ramp = Math.min(1, s / 12);
        const off = wob * ramp * ((n1(s / wav, this.seed) - .5) * 2 + .35 * (n1(s / (wav * .18), this.seed + 3) - .5) * 2);
        q.push([p[i][0] - ty / tl * off, p[i][1] + tx / tl * off]);
      }
      p = q;
    }
    this.pts = p; const n = p.length; this.cum = new Float32Array(n);
    for (let i = 1; i < n; i++) this.cum[i] = this.cum[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]);
    this.len = Math.max(.01, this.cum[n - 1]);
    this.sprite = null;
  }
  at(L) {
    const c = this.cum, p = this.pts; L = clamp(L, 0, this.len);
    let lo = 0, hi = c.length - 1; if (hi === 0) return p[0].slice();
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (c[m] < L) lo = m; else hi = m; }
    const u = (L - c[lo]) / ((c[hi] - c[lo]) || 1);
    return [lerp(p[lo][0], p[hi][0], u), lerp(p[lo][1], p[hi][1], u)];
  }
  dir(L) { const a = this.at(L - 2), b = this.at(L + 2); const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / d, (b[1] - a[1]) / d]; }
  get start() { return this.pts[0]; }
  get end() { return this.pts[this.pts.length - 1]; }
  ease(u) { const k = this.o.ease ?? .8; return u - Math.sin(TAU * u) / TAU * k; }
  speedAt(f) {
    let lo = 0, hi = 1; for (let k = 0; k < 18; k++) { const m = (lo + hi) / 2; if (this.ease(m) < f) lo = m; else hi = m; }
    const u = (lo + hi) / 2, k = this.o.ease ?? .8; return 1 - k * Math.cos(TAU * u);
  }
  // half width at arc length s
  width(s) {
    const o = this.o, w = this.w, L = this.len, f = s / L;
    let m = 1;
    const land = o.land ?? 1;
    m *= 1 + .06 * land * (1 - sst(0, Math.min(L * .35, w * 2.4), s));           // chalk bites on landing
    const tp = o.taper ?? .25, tl = Math.min(L * (o.taperLen ?? .3), Math.max(w * 3, L * (o.taperLen ?? .3)));
    m *= 1 - tp * sst(L - tl, L, s);                                                  // lifting off
    m *= .93 + .14 * n1(s / (w * 3.2), this.seed + 9);
    if (this.kind === 'write') m *= 1 + .06 * Math.sin(f * 3.1);
    return w * m;
  }
  pressure(s) {
    const o = this.o, L = this.len, w = this.w;
    let p = this.press;
    const v = this.speedAt(s / L);
    p *= lerp(1.12, .78, clamp((v - .2) / 1.6));                                       // fast = lighter
    p *= 1 + .14 * (o.land ?? 1) * (1 - sst(0, Math.min(L * .3, w * 2), s));
    const tp = o.taper ?? .25; p *= 1 - tp * .9 * sst(L - Math.max(w * 3, L * (o.taperLen ?? .3)), L, s);
    const skip = n1(s / (o.skipWav ?? 55), this.seed + 21);                          // chalk skipping over bumps
    p *= 1 - (o.skip ?? .35) * sst(.62, .95, skip);
    p *= .84 + .26 * n1(s / 13, this.seed + 33) + .08 * (n1(s / 3.5, this.seed + 34) - .5);
    return clamp(p, 0, 1.3);
  }
}

// ───────── baking (R: sprite pixels per board unit)
export function bake(st, R = 2) {
  if (st.sprite && st.sprite.R === R) return st;
  const o = st.o, pts = st.pts;
  const wmax = st.w * 1.4 + 1, spr = o.specks ?? 1, mar = wmax + (spr ? Math.min(st.w * 3.2, 34) + 4 : 2);
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (const [x, y] of pts) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  x0 -= mar; y0 -= mar; x1 += mar; y1 += mar + (spr ? Math.min(st.w * 2, 20) : 0);
  const W = Math.max(2, Math.ceil((x1 - x0) * R)), H = Math.max(2, Math.ceil((y1 - y0) * R)), N = W * H;
  const D = new Float32Array(N).fill(1e9), S = new Float32Array(N).fill(-1), Lat = new Float32Array(N);
  const n = pts.length;
  // closest-point parametrisation, segment by segment
  for (let i = 0; i < Math.max(1, n - 1); i++) {
    const a = pts[i], b = pts[Math.min(n - 1, i + 1)];
    const ax = (a[0] - x0) * R, ay = (a[1] - y0) * R, bx = (b[0] - x0) * R, by = (b[1] - y0) * R;
    const dx = bx - ax, dy = by - ay, sl = Math.hypot(dx, dy) || 1e-6, tx = dx / sl, ty = dy / sl;
    const r = wmax * R;
    const px0 = Math.max(0, Math.floor(Math.min(ax, bx) - r)), px1 = Math.min(W - 1, Math.ceil(Math.max(ax, bx) + r));
    const py0 = Math.max(0, Math.floor(Math.min(ay, by) - r)), py1 = Math.min(H - 1, Math.ceil(Math.max(ay, by) + r));
    const cum = st.cum[i];
    for (let py = py0; py <= py1; py++) {
      const qy = py + .5 - ay;
      for (let px = px0; px <= px1; px++) {
        const qx = px + .5 - ax;
        let u = (qx * tx + qy * ty) / sl; u = u < 0 ? 0 : u > 1 ? 1 : u;
        const cx = qx - tx * u * sl, cy = qy - ty * u * sl, d = Math.hypot(cx, cy);
        const k = py * W + px;
        if (d < r && d < D[k]) { D[k] = d; S[k] = cum + u * sl / R; Lat[k] = (tx * cy - ty * cx) >= 0 ? d / R : -d / R; }
      }
    }
  }
  const cov = new Float32Array(N), sd = st.seed;
  const K = Math.max(2.2, st.w * .5);              // streaks across the tip
  for (let k = 0; k < N; k++) {
    if (S[k] < 0) continue;
    const s = S[k], lat = Lat[k], w = st.width(s), nn = Math.abs(lat) / w;
    if (nn > 1.45) continue;
    // ends: no perfect round caps; tip strokes end blunt and ragged
    const cap = s <= 1e-3 ? -1 : s >= st.len - 1e-3 ? 1 : 0;
    let capK = 1;
    if (cap) {
      const dd = D[k] / R, ang = Math.atan2(lat, dd);
      const lim = w * ((cap < 0 ? .72 : .55) + .3 * n1(ang * 2.2 + 3, sd + (cap > 0 ? 17 : 29)));
      if (dd > lim) continue;
      capK = .78 * (1 - dd / lim * .5);
    }
    const sgn = lat >= 0 ? 1 : 0;
    const rg = o.clean ?? 1, e = 1 + .13 * rg * (n1(s / (st.w * .55 + 1), sd + 50 + sgn * 13) - .5) * 2 + .07 * rg * (n1(s / 1.3, sd + 70 + sgn) - .5) * 2;
    const fp = sst(e, e - .14, nn);
    if (fp <= 0) continue;
    const l = lat / w;                                                // -1..1 across the tip
    // the tip is rounded: it presses hardest in the middle and only grazes the board at its edges
    const prof = Math.pow(Math.max(0, 1 - Math.min(1, nn) * Math.min(1, nn)), .3);
    const drift = n1(s / 120, sd + 5) * 3;
    let str = n1((l + 1) * K + drift, sd + 101);
    str = .8 + .3 * str;
    str *= .9 + .16 * n2((l + 1) * K * 2.5, s / 3, sd + 7);
    const p = st.pressure(s);
    cov[k] = clamp(fp * (.25 + .75 * prof) * str * p * capK * .8 * (o.gain ?? 1));
  }
  // loose powder: specks that fall off the chalk, a few more below the line and near the end
  if (spr) {
    const rr = rng(Math.floor(sd * 1000) + 3), cnt = Math.floor(st.len * .13 * spr + 3);
    for (let j = 0; j < cnt; j++) {
      const endBias = rr() < .25, s = endBias ? st.len * (1 - Math.pow(rr(), 2) * .25) : rr() * st.len;
      const c = st.at(s), d = st.dir(s), w = st.width(s);
      const sideSign = rr() < .5 ? -1 : 1, off = Math.min(w * (1.0 + Math.pow(rr(), 2.2) * 1.6), w + 14) * sideSign;
      const x = c[0] - d[1] * off, y = c[1] + d[0] * off + Math.pow(rr(), 2.5) * Math.min(w * 1.6, 14);
      const rad = .28 + rr() * .45, a = .5 + rr() * .4;
      const cx = (x - x0) * R, cy = (y - y0) * R, rp = rad * R + .7;
      for (let py = Math.max(0, Math.floor(cy - rp)); py <= Math.min(H - 1, Math.ceil(cy + rp)); py++)
        for (let px = Math.max(0, Math.floor(cx - rp)); px <= Math.min(W - 1, Math.ceil(cx + rp)); px++) {
          const dd = Math.hypot(px + .5 - cx, py + .5 - cy), v = a * clamp((rp - dd) / .9);
          if (v <= 0) continue;
          const k = py * W + px;
          if (v > cov[k]) { cov[k] = v; if (S[k] < 0 || S[k] > s) S[k] = s; }
        }
    }
  }
  return pack(st, cov, S, Lat, W, H, x0, y0, R);
}
function pack(st, cov, S, Lat, W, H, x0, y0, R) {
  const N = W * H, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const cx = cv.getContext('2d'), img = cx.createImageData(W, H), dd = img.data;
  const col = hexRgb(st.color), cr = Math.round(col[0] * 255), cg = Math.round(col[1] * 255), cb = Math.round(col[2] * 255);
  const A8 = new Uint8ClampedArray(N), LN = new Float32Array(N);
  for (let k = 0; k < N; k++) {
    const a = Math.round(cov[k] * 255); A8[k] = a;
    dd[4 * k] = cr; dd[4 * k + 1] = cg; dd[4 * k + 2] = cb; dd[4 * k + 3] = a;
    if (S[k] >= 0) LN[k] = clamp(Math.abs(Lat[k]) / st.width(S[k]), 0, 1.5);
  }
  cx.putImageData(img, 0, 0);
  st.sprite = { cv, W, H, x0, y0, R, A8, S, LN, rgb: [cr, cg, cb], img: null, part: null, lastCut: -1 };
  return st;
}

// partial sprite for a stroke in progress: everything up to arc length sNow, with a round leading edge
export function partial(st, sNow) {
  const sp = st.sprite;
  if (!sp.part) { sp.part = document.createElement('canvas'); sp.part.width = sp.W; sp.part.height = sp.H; sp.pctx = sp.part.getContext('2d'); sp.img = sp.pctx.createImageData(sp.W, sp.H); }
  if (Math.abs(sp.lastCut - sNow) < 1e-4) return sp.part;
  const d = sp.img.data, A = sp.A8, S = sp.S, LN = sp.LN, [r, g, b] = sp.rgb, w = st.width(sNow);
  const soft = Math.max(.6, w * .18);
  for (let k = 0, N = sp.W * sp.H; k < N; k++) {
    const s = S[k]; let a = 0;
    if (s >= 0 && A[k]) {
      const l = Math.min(1, LN[k]), cut = sNow - w * (1 - Math.sqrt(1 - l * l));
      if (s <= cut) a = A[k]; else if (s < cut + soft) a = A[k] * (1 - (s - cut) / soft);
      if (s > sNow - w * 1.6 && s <= cut + soft) a = Math.min(255, a * 1.12);      // fresh chalk right at the tip
    }
    const q = 4 * k; d[q] = r; d[q + 1] = g; d[q + 2] = b; d[q + 3] = a;
  }
  sp.pctx.putImageData(sp.img, 0, 0); sp.lastCut = sNow;
  return sp.part;
}

/** Draws a stroke up to fraction f (0..1, already eased) into a context in board units. */
export function drawChalk(ctx, st, f, R = 2) {
  if (f <= 0) return;
  bake(st, R);
  const sp = st.sprite, img = f >= 1 ? sp.cv : partial(st, f * st.len);
  ctx.drawImage(img, sp.x0, sp.y0, sp.W / sp.R, sp.H / sp.R);
}
