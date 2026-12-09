// node --test scripts/shorts/themes.test.mjs
// The selectable looks of the explainer videos (scripts/shorts/page/themes/, docs/shorts.md "Themes").
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { THEMES, THEME_NAMES } from './page/themes/index.js';
import { PALETTE } from './page/canvas.js';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, '../..');

/** WCAG relative luminance contrast of two #rrggbb colours. */
function contrast(a, b) {
  const lum = (hex) => {
    const [r, g, bl] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}

test('navy stays the default and every documented theme exists', () => {
  assert.deepEqual(THEME_NAMES, ['navy', 'black', 'whiteboard', 'chalkboard', 'mechanism']);
  assert.deepEqual(THEMES.navy, {});
  assert.deepEqual(THEMES.black, {});
});

test('a theme palette names every palette colour', () => {
  for (const name of THEME_NAMES) {
    const pal = THEMES[name].palette;
    if (!pal) continue;
    assert.deepEqual(Object.keys(pal).sort(), Object.keys(PALETTE).sort(), name);
    for (const c of Object.values(pal)) assert.match(c, /^#[0-9a-f]{6}$/i, name);
  }
});

test('every actor colour stays legible on its board (4.5:1 or more)', () => {
  const boards = { whiteboard: '#f2f1ed', chalkboard: '#1f3128', mechanism: '#faf8f3' };
  for (const [name, board] of Object.entries(boards)) {
    for (const [k, c] of Object.entries(THEMES[name].palette)) {
      assert.ok(contrast(c, board) >= 4.5, `${name}.${k} ${c} is ${contrast(c, board).toFixed(2)}:1 on ${board}`);
    }
  }
});

test('hand-drawn themes ship their single-line font, with its licence', () => {
  for (const name of THEME_NAMES) {
    const th = THEMES[name];
    if (!th.sketch) continue;
    const file = join(ROOT, th.fontUrl);
    assert.ok(existsSync(file), `${name}: ${th.fontUrl}`);
    const font = JSON.parse(readFileSync(file, 'utf8'));
    assert.match(font.meta, /Open Font License/, `${name}: the font's own metadata names its licence`);
    for (let c = 33; c < 127; c++) assert.ok(font.glyphs[String.fromCharCode(c)], `${name}: no glyph for ${String.fromCharCode(c)}`);
  }
  const ofl = readFileSync(join(HERE, 'page/themes/fonts/OFL.txt'), 'utf8');
  assert.match(ofl, /SIL OPEN FONT LICENSE Version 1\.1/);
  assert.match(ofl, /Kimberly Geswein/);
  assert.match(ofl, /Natalia Raices/);
});

test('adapted Lemo-Opuscar code keeps its MIT notice; copied docs are listed for a rewrite', () => {
  const notice = readFileSync(join(HERE, 'page/themes/LEMO-NOTICE.md'), 'utf8');
  assert.match(notice, /Copyright \(c\) 2026 SecondFirst Pty Ltd, trading as LemoLab/);
  assert.match(notice, /Permission is hereby granted, free of charge/);
  for (const f of ['lib.js', 'marker.js', 'chalk.js', 'board.js', 'sketch.js']) {
    assert.match(readFileSync(join(HERE, 'page/themes', f), 'utf8'), /Lemo-Opuscar/, `${f} names where it came from`);
    assert.match(notice, new RegExp(`\`${f.replace('.', '\\.')}\``), `${f} is listed in LEMO-NOTICE.md`);
  }
  const rebuild = readFileSync(join(HERE, 'page/themes/REBUILD-BEFORE-COMMERCIAL-USE.md'), 'utf8');
  for (const f of ['whiteboard.STYLE.md', 'chalkboard.STYLE.md', 'precise-mechanism.STYLE.md']) {
    const copy = readFileSync(join(HERE, 'page/themes/vendor-lemo', f), 'utf8');
    assert.match(copy.slice(0, 400), /CC BY-NC 4\.0/, `${f} carries the licence at the top`);
    assert.match(copy.slice(0, 400), /changed: (yes|no)/, `${f} says whether it was changed`);
    assert.ok(rebuild.includes(f), `${f} is listed in REBUILD-BEFORE-COMMERCIAL-USE.md`);
  }
});
