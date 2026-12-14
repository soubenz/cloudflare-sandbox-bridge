// node --test scripts/shorts/themes.test.mjs
// The selectable looks of the explainer videos (scripts/shorts/page/themes/, docs/shorts.md "Themes").
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { mixWarnings, STUDIO_SLATE, THEMES, THEME_NAMES, themeSpans } from './page/themes/index.js';
import { PALETTE } from './page/canvas.js';
import { BRAND_COLORS, DARK_PALETTE, FONTS, HUE_TOLERANCE, HUES, LOGO, MIN_CHROMA, oklch, PHONE } from './page/themes/brand.js';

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
  assert.deepEqual(THEME_NAMES, ['navy', 'black', 'whiteboard', 'chalkboard', 'mechanism', 'sketchnote', 'crt', 'steps', 'studio', 'story']);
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
  const boards = { whiteboard: '#f2f1ed', chalkboard: '#1f3128', mechanism: '#faf8f3', sketchnote: '#fbfaf6', crt: '#06100b', steps: '#f3e9d4', studio: STUDIO_SLATE, story: '#e6ebff' };
  for (const [name, board] of Object.entries(boards)) {
    for (const [k, c] of Object.entries(THEMES[name].palette)) {
      assert.ok(contrast(c, board) >= 4.5, `${name}.${k} ${c} is ${contrast(c, board).toFixed(2)}:1 on ${board}`);
    }
  }
});

test('hand-drawn themes ship their single-line font, with its licence', () => {
  for (const name of THEME_NAMES) {
    const th = THEMES[name];
    if (!th.font) continue;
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
  for (const f of ['whiteboard.STYLE.md', 'chalkboard.STYLE.md', 'precise-mechanism.STYLE.md', 'sketchnote.STYLE.md', 'ascii-crt.STYLE.md', 'midcentury-toon.STYLE.md']) {
    const copy = readFileSync(join(HERE, 'page/themes/vendor-lemo', f), 'utf8');
    assert.match(copy.slice(0, 400), /CC BY-NC 4\.0/, `${f} carries the licence at the top`);
    assert.match(copy.slice(0, 400), /changed: (yes|no)/, `${f} says whether it was changed`);
    assert.ok(rebuild.includes(f), `${f} is listed in REBUILD-BEFORE-COMMERCIAL-USE.md`);
  }
});

// --- the brand layer (page/themes/brand.js, brand.css) ---------------------------------------

/** OKLCH hue distance in degrees. */
const hueGap = (a, b) => Math.abs(((a - b + 540) % 360) - 180);

test('every theme keeps each meaning colour on its brand hue', () => {
  const palettes = { navy: PALETTE, black: DARK_PALETTE, brand: BRAND_COLORS };
  for (const name of THEME_NAMES) if (THEMES[name].palette) palettes[name] = THEMES[name].palette;
  for (const [name, pal] of Object.entries(palettes)) {
    for (const [colour, hue] of Object.entries(HUES)) {
      const o = oklch(pal[colour]);
      assert.ok(hueGap(o.h, hue) <= HUE_TOLERANCE, `${name}.${colour} ${pal[colour]} has hue ${o.h.toFixed(0)}°, brand ${hue}° (±${HUE_TOLERANCE}°)`);
      assert.ok(o.C >= MIN_CHROMA, `${name}.${colour} ${pal[colour]} is nearly grey (chroma ${o.C.toFixed(3)})`);
    }
  }
});

test('navy and black keep their original colours (navy videos stay pixel for pixel)', () => {
  assert.equal(PALETTE, DARK_PALETTE);
  assert.deepEqual(PALETTE, {
    pink: '#ff7eb6', yellow: '#ffd166', cyan: '#5ad8f5', green: '#6ee7a8', blue: '#8ab4ff',
    violet: '#c4a3ff', orange: '#ffa94d', red: '#ff6b6b', white: '#f2f2f2', grey: '#8a8f98',
  });
});

test('brand.css carries the logo colours, the type roles and the phone caption band of brand.js', () => {
  const css = readFileSync(join(HERE, 'page/themes/brand.css'), 'utf8');
  assert.ok(css.includes(`--brand-navy: ${LOGO.navy}`));
  assert.ok(css.includes(`--brand-blue: ${LOGO.blue}`));
  assert.ok(css.includes(`--brand-blue-light: ${LOGO.blueLight}`));
  assert.ok(css.includes(`--brand-plate: ${LOGO.plate}`));
  assert.ok(css.includes(`--brand-text: ${LOGO.text}`));
  assert.ok(css.includes(`--brand-hand: ${FONTS.hand}`));
  assert.ok(css.includes(`--brand-mono: ${FONTS.mono}`));
  assert.ok(css.includes(`--brand-sans: ${FONTS.sans}`));
  assert.match(css, new RegExp(`\\.brand-chrome\\.cap-small #captions \\{ top: ${PHONE.captions.top}px; height: ${PHONE.captions.height}px`));
  assert.ok(PHONE.area.y + PHONE.area.h <= PHONE.captions.top, 'the board area ends above the captions');
  // The page loads it after the themes, so its chrome wins.
  const html = readFileSync(join(HERE, 'page/index.html'), 'utf8');
  assert.ok(html.indexOf('themes/brand.css') > html.indexOf('themes/themes.css'));
});

test('the mixable themes use the brand fonts and no font of their own', () => {
  const css = readFileSync(join(HERE, 'page/themes/themes.css'), 'utf8');
  for (const name of THEME_NAMES.filter((n) => THEMES[n].mixable)) {
    const rules = css.split('\n').filter((l) => l.includes(`.theme-${name}`) || l.startsWith('  ')).join('\n');
    assert.ok(!/--hand:/.test(rules.split(`.theme-${name} {`)[1]?.split('}')[0] || ''), `${name} redefines the hand font`);
    assert.ok(!THEMES[name].font, `${name} brings its own handwriting font`);
  }
});

// --- per-board themes --------------------------------------------------------------------------

function fakeTimeline(pageThemes, base = 'sketchnote') {
  const pages = pageThemes.map((theme, i) => ({ id: `p${i}`, ...(theme ? { theme } : {}) }));
  const beats = pages.slice(1).map((p, i) => ({ t: (i + 1) * 10, page: p.id }));
  return { theme: base, visuals: [{ type: 'canvas', start: 0, end: pages.length * 10, scene: { pages }, beats }] };
}

test('theme switches happen at page breaks and are counted against the base theme', () => {
  const tl = fakeTimeline([null, 'crt', null, null, null, null, null, null, null, 'steps']);
  const { switches, baseShare } = themeSpans(tl);
  assert.deepEqual(switches.map((x) => [x.t, x.from, x.to]), [[10, 'sketchnote', 'crt'], [20, 'crt', 'sketchnote'], [90, 'sketchnote', 'steps']]);
  assert.equal(baseShare, 0.8);
  assert.deepEqual(mixWarnings(tl), []);
  assert.deepEqual(mixWarnings(fakeTimeline([null, null, null])), []);
});

test('--check warns past 3 switches or under 70 % of the base theme', () => {
  const many = mixWarnings(fakeTimeline([null, 'crt', null, 'crt', null, 'steps', null, null, null, null]));
  assert.equal(many.length, 1);
  assert.match(many[0], /switches theme 6 times/);
  const thin = mixWarnings(fakeTimeline([null, 'crt', 'crt', 'steps']));
  assert.equal(thin.length, 1);
  assert.match(thin[0], /covers 25 %/);
});
