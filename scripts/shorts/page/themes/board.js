// The board surface behind a hand-drawn theme, baked once into the frame's backdrop (.bg).
//
// The whiteboard tile (boardTile, in marker.js) and the slate mottling and wood grain below are
// adapted from Lemo-Opuscar styles/whiteboard/demo/engine/wb.js and styles/chalkboard/demo/js/stage.js
// (MIT). Copyright (c) 2026 SecondFirst Pty Ltd, trading as LemoLab. Full MIT notice: LEMO-NOTICE.md.
// Changes: one flat frame-sized canvas instead of a world-sized board and classroom wall; no
// tray, clock or chalk sticks; the whiteboard's ghost marks are our own few shapes.
import { boardTile, circle, line, ribbon } from './marker.js';
import { rng, n1 } from './chalk.js';
import { clamp, mulberry } from './lib.js';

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

/** Paints the board of a hand-drawn theme into the frame's backdrop; other themes keep their CSS backdrop. */
export function decorateBoard(theme, bg) {
  const paint = { whiteboard, chalkboard }[theme];
  if (!paint || !bg) return;
  const W = window.innerWidth, H = window.innerHeight;
  const c = document.createElement('canvas');
  c.width = W; c.height = H; c.className = 'board';
  paint(c.getContext('2d'), W, H);
  bg.appendChild(c);
}
