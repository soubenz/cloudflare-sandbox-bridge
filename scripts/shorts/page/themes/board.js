// The board surface behind a hand-drawn theme, baked once into the frame's backdrop (.bg).
//
// The whiteboard tile (boardTile, in marker.js) and the slate mottling and wood grain below are
// adapted from Lemo-Opuscar styles/whiteboard/demo/engine/wb.js and styles/chalkboard/demo/js/stage.js
// (MIT). Copyright (c) 2026 SecondFirst Pty Ltd, trading as LemoLab. Full MIT notice: LEMO-NOTICE.md.
// Changes: one flat frame-sized canvas instead of a world-sized board and classroom wall; no
// tray, clock or chalk sticks; the whiteboard's ghost marks are our own few shapes.
//
// The sketchnote paper (grain specks, 26 px dot grid) is adapted from Lemo-Opuscar
// styles/sketchnote/demo/index.html (`makeGrain`, `paper`); the steps paper (mottling, fibres,
// warm multiply vignette) from styles/midcentury-toon/demo/engine/toon.js (`textures`,
// `paperFinish`); the CRT glass (vignette, scanline period, unlit-glass colour, faint reflection,
// rounded screen in a dark bezel) from the shader in styles/ascii-crt/demo/crt.js, redone in
// Canvas 2D. All MIT, same notice. Changes: frame-sized and drawn once, no camera, no flicker,
// no barrel distortion (the DOM above it is not warped).
import { boardTile, circle, line, ribbon } from './marker.js';
import { rng, n1 } from './chalk.js';
import { clamp, mulberry } from './lib.js';
import { STUDIO_SLATE } from './index.js';
import { storyPanel } from './studio.js';

// a smooth noise image whose alpha is the noise (fixed colour); scaled up it stays smooth
function noiseLayer(w, h, seed, rgb, aMax, pow = 1) {
  const o = document.createElement('canvas'); o.width = w; o.height = h;
  const x = o.getContext('2d'), img = x.createImageData(w, h), R = rng(seed);
  const g = Array.from({ length: (w + 2) * (h + 2) }, R);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const v = (g[j * (w + 2) + i] + g[(j + 1) * (w + 2) + i + 1] + g[(j + 2) * (w + 2) + i + 2] + g[j * (w + 2) + i + 2]) / 4, q = 4 * (j * w + i);
    img.data[q] = rgb[0]; img.data[q + 1] = rgb[1]; img.data[q + 2] = rgb[2]; img.data[q + 3] = Math.round(Math.pow(clamp((v - .2) / .6), pow) * aMax * 255);
  }
  x.putImageData(img, 0, 0); return o;
}

function wood(c, x, y, w, h, horiz, seed, base = '#6a4a2e') {
  const R = rng(seed); c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip();
  c.fillStyle = base; c.fillRect(x, y, w, h);
  for (let i = 0; i < 60; i++) {
    const t = R(), a = .04 + R() * .1, lw = .6 + R() * 2.2; c.strokeStyle = R() < .5 ? `rgba(40,22,10,${a})` : `rgba(160,118,74,${a})`; c.lineWidth = lw; c.beginPath();
    if (horiz) { const yy = y + t * h; c.moveTo(x, yy); for (let k = 1; k <= 24; k++) c.lineTo(x + w * k / 24, yy + (n1(k * .7 + i, seed) - .5) * 4); }
    else { const xx = x + t * w; c.moveTo(xx, y); for (let k = 1; k <= 24; k++) c.lineTo(xx + (n1(k * .7 + i, seed) - .5) * 4, y + h * k / 24); }
    c.stroke();
  }
  const g = horiz ? c.createLinearGradient(0, y, 0, y + h) : c.createLinearGradient(x, 0, x + w, 0);
  g.addColorStop(0, 'rgba(255,225,180,.16)'); g.addColorStop(.45, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.28)');
  c.fillStyle = g; c.fillRect(x, y, w, h); c.restore();
}

function whiteboard(c, W, H) {
  const g = c.createLinearGradient(0, 0, W * .3, H);
  g.addColorStop(0, '#fbfbf9'); g.addColorStop(1, '#eeede9');
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  const pat = c.createPattern(boardTile(11), 'repeat');
  pat.setTransform(new DOMMatrix().scale(1.6));
  c.fillStyle = pat; c.fillRect(0, 0, W, H);
  // ghosts of old lessons, 5-8 %: a few loops, lines and a word, wiped but not quite gone
  const R = mulberry(23);
  const ghosts = [];
  for (let i = 0; i < 5; i++) ghosts.push(circle(R() * W, R() * H, 50 + R() * 80, { w: 10, seed: 100 + i }));
  for (let i = 0; i < 7; i++) { const x = R() * W, y = R() * H, a = (R() - .5) * .5, l = 200 + R() * 420; ghosts.push(line(x, y, x + Math.cos(a) * l, y + Math.sin(a) * l, { w: 12, seed: 200 + i })); }
  for (const s of ghosts) { c.globalAlpha = .018 + R() * .016; c.fillStyle = R() < .3 ? '#7f9bc8' : '#9aa0a8'; c.beginPath(); ribbon(c, s, s.len, 1.5); c.fill(); }
  c.globalAlpha = 1;
  // a soft diagonal window sheen sells the gloss
  const sh = c.createLinearGradient(W * .1, 0, W * .9, H);
  sh.addColorStop(0, 'rgba(255,255,255,0)'); sh.addColorStop(.45, 'rgba(255,255,255,.10)'); sh.addColorStop(.5, 'rgba(255,255,255,.16)');
  sh.addColorStop(.55, 'rgba(255,255,255,.10)'); sh.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = sh; c.fillRect(0, 0, W, H);
}

function chalkboard(c, W, H) {
  // a freshly wiped slate: one even deep green, a fine grain and very slow mottling
  c.fillStyle = '#16261e'; c.fillRect(0, 0, W, H);
  c.drawImage(noiseLayer(Math.ceil(W / 260) + 2, Math.ceil(H / 260) + 2, 4, [30, 48, 39], .55), 0, 0, W, H);
  c.drawImage(noiseLayer(Math.ceil(W / 60), Math.ceil(H / 60), 5, [12, 22, 17], .3), 0, 0, W, H);
  const R = mulberry(9);
  for (let i = 0; i < W * H / 260; i++) { c.fillStyle = `rgba(${R() < .5 ? '210,225,215' : '0,0,0'},${(R() * .05).toFixed(3)})`; c.fillRect(R() * W, R() * H, 1 + R() * 1.5, 1 + R() * 1.5); }
  // a faint haze of old wipes, low and wide
  c.save(); c.filter = 'blur(30px)';
  for (let i = 0; i < 6; i++) { c.fillStyle = `rgba(200,215,205,${(.02 + R() * .025).toFixed(3)})`; c.beginPath(); c.ellipse(R() * W, R() * H, 300 + R() * 400, 60 + R() * 90, (R() - .5) * .3, 0, Math.PI * 2); c.fill(); }
  c.restore();
  // light falls off away from the window side
  const lg = c.createRadialGradient(W * .3, H * .25, 50, W * .5, H * .5, Math.max(W, H) * .8);
  lg.addColorStop(0, 'rgba(255,250,230,.04)'); lg.addColorStop(1, 'rgba(0,0,0,.32)');
  c.fillStyle = lg; c.fillRect(0, 0, W, H);
  // the wooden frame round the slate
  const F = 22;
  wood(c, 0, 0, W, F, true, 1); wood(c, 0, H - F, W, F, true, 2); wood(c, 0, 0, F, H, false, 3); wood(c, W - F, 0, F, H, false, 4);
  c.strokeStyle = 'rgba(0,0,0,.5)'; c.lineWidth = 3; c.strokeRect(F - 1.5, F - 1.5, W - 2 * F + 3, H - 2 * F + 3);
}

function sketchnote(c, W, H) {
  // warm white paper, a faint grain anchored to the page, a light warm dot grid (26 px, 1.3 px dots)
  c.fillStyle = '#fbfaf6'; c.fillRect(0, 0, W, H);
  const R = mulberry(9);
  for (let i = 0; i < (W * H) / 70; i++) { c.fillStyle = `rgba(90,80,60,${(0.015 + R() * 0.035).toFixed(3)})`; c.fillRect(R() * W, R() * H, 0.8 + R() * 1.8, 0.8 + R() * 1.8); }
  c.fillStyle = 'rgba(150,144,132,0.5)';
  const st = 26;
  for (let y = 13; y < H; y += st) for (let x = 13; x < W; x += st) { c.beginPath(); c.arc(x, y, 1.3, 0, Math.PI * 2); c.fill(); }
}

function steps(c, W, H) {
  // cream printing paper: soft mottling and fibres, a warm vignette in multiply
  c.fillStyle = '#f3e9d4'; c.fillRect(0, 0, W, H);
  c.globalCompositeOperation = 'multiply';
  c.drawImage(noiseLayer(Math.ceil(W / 40) + 2, Math.ceil(H / 40) + 2, 31, [214, 194, 159], 0.14), 0, 0, W, H);
  c.globalCompositeOperation = 'source-over';
  const R = mulberry(48);
  for (let i = 0; i < (W * H) / 2600; i++) {
    const x = R() * W, y = R() * H, a = R() * Math.PI * 2, l = 6 + R() * 16;
    c.strokeStyle = R() < 0.5 ? 'rgba(90,80,60,0.14)' : 'rgba(255,255,245,0.35)'; c.lineWidth = 0.7;
    c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + Math.cos(a + 0.4) * l * 0.5, y + Math.sin(a + 0.4) * l * 0.5, x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke();
  }
  c.globalCompositeOperation = 'multiply'; c.globalAlpha = 0.14;
  const g = c.createRadialGradient(W / 2, H * 0.48, H * 0.45, W / 2, H * 0.5, Math.max(W, H) * 1.05);
  g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(110,80,50,1)');
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
}

function crt(c, W, H) {
  // unlit glass (never pure black), darker towards the corners, a faint reflection top left,
  // fine scanlines (period 4 px, so they survive a phone's downscale), a rounded screen in a bezel
  c.fillStyle = '#030504'; c.fillRect(0, 0, W, H);
  const img = c.createImageData(W, H);
  for (let y = 0; y < H; y++) {
    const dy = (y / H - 0.5) * 2;
    const scan = 1 - 0.32 * (0.5 - 0.5 * Math.cos((2 * Math.PI * y) / 4));
    for (let x = 0; x < W; x++) {
      const dx = (x / W - 0.5) * 2;
      const vig = 1 - 0.55 * (0.35 * (dx * dx + dy * dy) + 0.9 * dx * dx * dy * dy);
      const i = (y * W + x) * 4;
      img.data[i] = 10 * vig * scan; img.data[i + 1] = 22 * vig * scan; img.data[i + 2] = 15 * vig * scan; img.data[i + 3] = 255;
    }
  }
  c.putImageData(img, 0, 0);
  const r = c.createRadialGradient(W * 0.22, H * 0.2, 10, W * 0.22, H * 0.2, Math.max(W, H) * 0.5);
  r.addColorStop(0, 'rgba(210,255,225,0.05)'); r.addColorStop(1, 'rgba(210,255,225,0)');
  c.fillStyle = r; c.fillRect(0, 0, W, H);
  const B = 14, rad = 46;
  c.save(); c.beginPath(); c.rect(0, 0, W, H); c.roundRect(B, B, W - 2 * B, H - 2 * B, rad); c.fillStyle = '#0b0b0a'; c.fill('evenodd'); c.restore();
  c.strokeStyle = 'rgba(117,230,164,0.10)'; c.lineWidth = 3; c.beginPath(); c.roundRect(B + 1.5, B + 1.5, W - 2 * B - 3, H - 2 * B - 3, rad); c.stroke();
}

// --- the studio (themes/studio.js) -------------------------------------------------------------
// Our own: the studio's one background, the slate the chalkboard surface is drawn on.

/**
 * The studio's slate, the whole frame: the brand slate (STUDIO_SLATE), calm. A very slow, faint
 * mottling and a fine grain so it reads as slate, not flat paint; no smudges or haze of old wipes
 * (they read as dirt on a phone); a soft light from above and a gentle vignette towards the edges.
 * No frame and no wall round it: it is the background, edge to edge. The header's faint fade at the
 * very top is the brand chrome's (brand.css).
 */
function studio(c, W, H) {
  c.fillStyle = STUDIO_SLATE; c.fillRect(0, 0, W, H);
  c.drawImage(noiseLayer(Math.ceil(W / 320) + 2, Math.ceil(H / 320) + 2, 4, [44, 58, 70], 0.18), 0, 0, W, H);
  const R = mulberry(9);
  for (let i = 0; i < (W * H) / 420; i++) { c.fillStyle = `rgba(${R() < 0.5 ? '215,225,235' : '0,0,0'},${(R() * 0.03).toFixed(3)})`; c.fillRect(R() * W, R() * H, 1 + R(), 1 + R()); }
  const top = c.createRadialGradient(W * 0.5, H * 0.18, 40, W * 0.5, H * 0.32, Math.max(W, H) * 0.7);
  top.addColorStop(0, 'rgba(255,250,240,0.035)'); top.addColorStop(1, 'rgba(255,250,240,0)');
  c.fillStyle = top; c.fillRect(0, 0, W, H);
  const vig = c.createRadialGradient(W / 2, H * 0.45, Math.min(W, H) * 0.42, W / 2, H * 0.45, Math.hypot(W, H) * 0.62);
  vig.addColorStop(0, 'rgba(0,0,0,0)'); vig.addColorStop(1, 'rgba(0,0,0,0.24)');
  c.fillStyle = vig; c.fillRect(0, 0, W, H);
}

// --- a story page (themes/index.js `story`, page/story.js) ---------------------------------------
// Our own, after the lesson comics (dashboard/public/comic.css): a panel with a thick navy edge and a
// hard shadow, an ice-blue ground with the comics' navy halftone, on the studio's slate.

/** The studio's slate, and on its stage a comic panel (ice blue, a halftone, a navy edge). */
function story(c, W, H) {
  studio(c, W, H);
  const { x, y, w, h, r } = storyPanel(W > H ? 'landscape' : 'vertical');
  c.save();
  c.fillStyle = '#050819'; c.beginPath(); c.roundRect(x + 9, y + 9, w, h, r); c.fill();
  c.beginPath(); c.roundRect(x, y, w, h, r); c.fillStyle = '#e6ebff'; c.fill();
  c.clip();
  const g = c.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, 'rgba(255,255,255,0.35)'); g.addColorStop(0.6, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(53,82,242,0.08)');
  c.fillStyle = g; c.fillRect(x, y, w, h);
  c.fillStyle = 'rgba(10,15,44,0.11)';
  for (let yy = y + 8; yy < y + h; yy += 18) for (let xx = x + 8 + ((yy - y) / 18 % 2) * 9; xx < x + w; xx += 18) { c.beginPath(); c.arc(xx, yy, 2.1, 0, Math.PI * 2); c.fill(); }
  c.restore();
  c.lineWidth = 7; c.strokeStyle = '#0a0f2c'; c.beginPath(); c.roundRect(x, y, w, h, r); c.stroke();
}

/** Paints the board of a theme that draws its own (whiteboard, chalkboard, sketchnote, crt, steps, studio, story) into a backdrop; other themes keep their CSS backdrop. */
export function decorateBoard(theme, bg) {
  const paint = { whiteboard, chalkboard, sketchnote, crt, steps, studio, story }[theme];
  if (!paint || !bg) return;
  const W = window.innerWidth, H = window.innerHeight;
  const c = document.createElement('canvas');
  c.width = W; c.height = H; c.className = 'board';
  paint(c.getContext('2d'), W, H);
  bg.appendChild(c);
}
