// node --test scripts/shorts/studio.test.mjs
// The studio frame, its surfaces and the drawing tricks (docs/shorts.md, "Studio" and "Drawing tricks").
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { STUDIO, SURFACES, studioLayout, surfaceLayout } from './page/themes/studio.js';
import { THEMES } from './page/themes/index.js';
import { PHONE } from './page/themes/brand.js';
import { barLength, bracketLabel, figureSvg, figuresRowSvg, formatCount, POSE_NAMES, valueAt, zigzagPath } from './page/tricks.js';
import { buildTimeline } from './timeline.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, '../..');
const inside = (a, b) => a.x >= b.x - 1e-6 && a.y >= b.y - 1e-6 && a.x + a.w <= b.x + b.w + 1e-6 && a.y + a.h <= b.y + b.h + 1e-6;
const overlap = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

// --- the frame --------------------------------------------------------------------------------

test('the studio is a chalk theme with a frame of its own', () => {
  const th = THEMES.studio;
  assert.equal(th.studio, true);
  assert.equal(th.sketch, 'chalk');
  assert.equal(th.palette, THEMES.chalkboard.palette, 'the chalk shades are the chalkboard ones (on the brand hues)');
});

test('the stage sits between the top bar and the captions, in both formats', () => {
  const captions = { vertical: PHONE.captions.top, landscape: 962 };
  for (const [format, size] of [['vertical', [1080, 1920]], ['landscape', [1920, 1080]]]) {
    const L = studioLayout(format);
    assert.ok(L.stage.y > L.bar, `${format}: the stage starts under the bar`);
    assert.ok(L.stage.y + L.stage.h < captions[format], `${format}: the stage ends above the captions`);
    assert.ok(L.stage.x >= 0 && L.stage.x + L.stage.w <= size[0], `${format}: the stage is inside the frame`);
    // the board fills the stage: no big empty half on a phone
    assert.ok(L.stage.h / (captions[format] - L.bar) > 0.9, `${format}: the stage uses the height`);
  }
});

test('a terminal surface: the board docks in a corner and the monitor takes the rest', () => {
  for (const format of ['vertical', 'landscape']) {
    const L = studioLayout(format);
    assert.ok(inside(L.dock, L.stage) && inside(L.monitor, L.stage), format);
    assert.ok(!overlap(L.dock, L.monitor), `${format}: the dock and the monitor do not overlap`);
    assert.ok(!overlap(L.label, L.monitor), `${format}: the board's title beside the dock stays off the monitor`);
    assert.ok(inside(L.screen, L.monitor), format);
    assert.equal(L.dock.x, L.stage.x);
    assert.equal(L.dock.y, L.stage.y);
    assert.ok(Math.abs(L.dock.w / L.stage.w - STUDIO[format].dockK) < 1e-9, `${format}: the dock is the stage scaled`);
    assert.ok(L.monitor.w * L.monitor.h > 0.6 * L.stage.w * L.stage.h, `${format}: the terminal gets most of the stage`);
    if (L.stand) assert.ok(L.stand.y + L.stand.h <= L.stage.y + L.stage.h + 1e-6, `${format}: the monitor's stand stays on the stage`);
  }
});

test('surfaces: board and terminal are built, browser and editor are reserved names', () => {
  assert.equal(surfaceLayout('board'), 'canvas');
  assert.equal(surfaceLayout('terminal'), 'split');
  assert.deepEqual(Object.keys(SURFACES), ['board', 'terminal', 'browser', 'editor']);
  assert.throws(() => surfaceLayout('browser'), /reserved/);
  assert.throws(() => surfaceLayout('tv'), /must be one of board, terminal/);
});

test('the top bar and the studio CSS are in place', () => {
  const brand = readFileSync(join(HERE, 'page/themes/brand.css'), 'utf8');
  assert.match(brand, new RegExp(`\\.studio \\.st-bar \\{[^}]*height: ${STUDIO.vertical.bar}px`));
  assert.match(brand, new RegExp(`\\.studio\\.fmt-landscape \\.st-bar \\{ height: ${STUDIO.landscape.bar}px`));
  assert.match(brand, new RegExp(`\\.studio \\.progress \\{ top: ${STUDIO.vertical.bar - 6}px`), 'the progress bar is the bar\'s bottom edge');
  assert.match(brand, new RegExp(`\\.studio\\.fmt-landscape \\.progress \\{ top: ${STUDIO.landscape.bar - 6}px`));
});

// --- the tricks' maths ----------------------------------------------------------------------

test('stick figures: every pose draws, an unknown one fails, a row holds hands', () => {
  assert.deepEqual(POSE_NAMES, ['stand', 'search', 'point', 'shrug']);
  for (const p of POSE_NAMES) assert.match(figureSvg(p).inner, /<circle cx="30" cy="13" r="9"\/>/);
  assert.match(figureSvg('point', true).inner, /scale\(-1 1\)/);
  assert.throws(() => figureSvg('dance'), /pose must be one of/);
  const row = figuresRowSvg(3, { gap: 60 });
  assert.equal(row.w, 180);
  // neighbours' inner arms meet halfway between them
  assert.match(row.inner, /M30 32L60 50/);
  assert.match(row.inner, /M90 32L60 50/);
  assert.doesNotMatch(figuresRowSvg(3, { hands: false, gap: 60 }).inner, /L60 50/);
});

test('a rolling count and a bar: to scale, rolling from where the last beat left off', () => {
  assert.equal(formatCount(10000000), '10,000,000');
  assert.equal(formatCount(12, { suffix: ' articles' }), '12 articles');
  assert.equal(formatCount(1234.5, { format: 'plain', decimals: 1, prefix: '~' }), '~1234.5');
  const ev = [{ t: 10, v: 100 }, { t: 20, v: 0 }];
  assert.equal(valueAt(12, ev, 5), 12);
  assert.equal(valueAt(12, ev, 10), 12);
  assert.ok(Math.abs(valueAt(12, ev, 10.8, 1.6) - 56) < 1e-9, 'halfway through the roll');
  assert.equal(valueAt(12, ev, 12), 100);
  assert.equal(valueAt(12, ev, 30), 0);
  assert.equal(barLength(0), 0);
  assert.equal(barLength(12, { max: 1e7, length: 1300, min: 20 }), 20, 'a tiny value is a dot, not nothing');
  assert.equal(barLength(5e6, { max: 1e7, length: 1300 }), 650);
  assert.equal(barLength(2e7, { max: 1e7, length: 1300 }), 1300);
});

test('a scribble zigzags across its box; a bracket label counts its lines', () => {
  const pts = zigzagPath(100, 40, { teeth: 4 }).slice(1).split('L').map((p) => p.split(' ').map(Number));
  assert.equal(pts.length, 5);
  assert.deepEqual(pts.map((p) => p[0]), [0, 25, 50, 75, 100]);
  assert.ok(pts.every((p, i) => (i % 2 ? p[1] < 20 : p[1] > 20)));
  assert.equal(bracketLabel('{n} failed searches', 26), '26 failed searches');
});

// --- beats --------------------------------------------------------------------------------------

function timeline(elements, beats, pages = null) {
  const words = 'one two three four five six seven eight nine ten'.split(' ').map((text, i) => ({ text, start: i, end: i + 0.8 }));
  const seg = { id: 's', vo: words.map((w) => w.text).join(' '), duration: 10, words, scene: { id: 'sc', elements, ...(pages ? { pages } : {}) }, beats };
  return buildTimeline({ id: 'v', colors: {} }, [seg], { tail: 1 });
}

test('a surface beat is the layout it stands for; tricks beats name real elements', () => {
  const els = { a: { type: 'chip', text: 'a' }, b: { type: 'bar', value: 1, max: 10 }, p: { type: 'packet', on: 'x' }, x: { type: 'arrow', from: 'a', to: 'a' } };
  const tl = timeline(els, [{ at: 1, surface: 'terminal' }, { at: 3, surface: 'board', value: { b: 5 }, scribble: 'a', drop: 'p' }]);
  assert.deepEqual(tl.visuals[0].beats.map((b) => b.layout), ['split', 'canvas']);
  assert.throws(() => timeline(els, [{ at: 1, surface: 'browser' }]), /reserved/);
  assert.throws(() => timeline(els, [{ at: 1, value: { b: 'lots' } }]), /must be a number/);
  for (const k of ['scribble', 'drop']) assert.throws(() => timeline(els, [{ at: 1, [k]: 'nope' }]), /names "nope"/);
  assert.throws(() => timeline(els, [{ at: 1, value: { nope: 1 } }]), /names "nope"/);
  assert.throws(() => timeline(els, [], [{ id: 'p1', surface: 'tv' }]), /surface must be one of/);
});

// --- in the browser ---------------------------------------------------------------------------

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.woff2': 'font/woff2', '.svg': 'image/svg+xml' };

async function withPage(format, tl, fn) {
  let chromium;
  try { ({ chromium } = await import('playwright')); } catch { return 'no playwright'; }
  let browser;
  try { browser = await chromium.launch(); } catch { return 'no chromium'; }
  try {
    const size = format === 'vertical' ? { width: 1080, height: 1920 } : { width: 1920, height: 1080 };
    const page = await browser.newPage({ viewport: size });
    await page.route('http://shorts.local/**', (route) => {
      const path = decodeURIComponent(new URL(route.request().url()).pathname).replace(/^\/+/, '');
      const file = resolve(ROOT, path);
      if (!file.startsWith(ROOT + sep) || !existsSync(file)) return route.fulfill({ status: 404, body: '' });
      return route.fulfill({ status: 200, contentType: TYPES[extname(file)] || 'application/octet-stream', body: readFileSync(file) });
    });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto('http://shorts.local/scripts/shorts/page/index.html');
    await page.waitForFunction(() => window.shorts);
    await page.evaluate(([t, f]) => window.shorts.init(t, {}, f), [tl, format]);
    await fn(page);
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
  return null;
}

const TERM_OUT = '    1  status=200  hits=3\n    2  status=404  hits=None  <-- GAP\n    3  status=404  hits=None  <-- GAP\n    4  status=404  hits=None  <-- GAP\n';

function studioTimeline() {
  const elements = {
    f: { type: 'figure', pose: 'search', pos: [150, 300] },
    row: { type: 'figures', n: 3, pos: [400, 300] },
    bar: { type: 'bar', value: 12, max: 1000, length: 500, pos: [500, 500] },
    cnt: { type: 'count', value: 12, suffix: ' articles', pos: [500, 420] },
    vs: { type: 'versus', bad: 'two steps', good: 'one step', size: [200, 150], pos: [500, 150] },
    tl: { type: 'timeline', length: 300, lanes: [{ label: 'old', spans: [{ from: 0, to: 1 }] }, { label: 'new', spans: [{ from: 0.5, to: 1 }] }], pos: [700, 600] },
    mag: { type: 'magnifier', text: 'docs_seed', target: 'f', pos: [800, 200] },
    pn: { type: 'panel', n: 1, title: 'build beside', items: [{ text: 'old', strike: true }, '→', 'new'], pos: [200, 600] },
    term: { type: 'terminal', command: 'python3 watch.py', output: TERM_OUT, typingSeconds: 0.2, lineGap: 0.1 },
    br: { type: 'bracket', on: 'term', lines: '1-3', label: '{n} failed searches' },
  };
  const beats = [
    { at: 0, show: ['f', 'row', 'bar', 'cnt', 'vs', 'vs/0', 'tl', 'tl/0', 'mag', 'pn'] },
    { at: 1, value: { cnt: 1000, bar: 1000 } },
    { at: 2, surface: 'terminal', run: 'term' },
    { at: 3.5, show: 'br' },
    { at: 6, surface: 'board', scribble: 'pn' },
  ];
  const tl = timeline(elements, beats);
  return { ...tl, theme: 'studio', brandChrome: true, phoneFit: true, studio: { label: 'System design' } };
}

test('in the page: the studio frame, a surface switch and every new element', async (t) => {
  for (const format of ['vertical', 'landscape']) {
    const skipped = await withPage(format, studioTimeline(), async (page) => {
      const at = (s, fn, arg) => page.evaluate(([x, src, a]) => { window.shorts.seek(x); return new Function('a', src)(a); }, [s, fn, arg]);
      // the bar and its label are there from the start
      assert.equal(await at(0.5, "return document.querySelector('.st-bar-label').textContent"), 'System design');
      // the count rolls to its value; the bar grows to scale
      assert.equal(await at(4, "return document.querySelector('.cv-count').textContent"), '1,000 articles');
      const w = await at(4, "return parseFloat(document.querySelector('.cv-bar-fill').style.width)");
      assert.ok(Math.abs(w - 500) < 1, `bar ${w}`);
      // before the switch: no monitor, the slate at full size
      assert.equal(await at(1.9, "return getComputedStyle(document.querySelector('.st-monitor')).visibility"), 'hidden');
      assert.match(await at(1.9, "return document.querySelector('.st-slate').style.transform"), /scale\(1\)/);
      // mid-switch: the board is on its way to the dock, the monitor is coming up
      const k = await at(2.45, "return Number(/scale\\(([\\d.]+)\\)/.exec(document.querySelector('.st-slate').style.transform)[1])");
      assert.ok(k < 1 && k > STUDIO[format].dockK, `mid-switch scale ${k}`);
      // docked: the slate at the dock's scale, the monitor up, the terminal printing, the bracket over the GAP lines
      const docked = await at(4.5, "const s = document.querySelector('.st-slate').style.transform; return { k: Number(/scale\\(([\\d.]+)\\)/.exec(s)[1]), mon: document.querySelector('.st-monitor').style.opacity, label: document.querySelector('.cv-bracket-label').textContent, vis: document.querySelector('.cv-bracket').style.visibility }");
      assert.ok(Math.abs(docked.k - STUDIO[format].dockK) < 1e-3, `docked scale ${docked.k}`);
      assert.equal(docked.mon, '1');
      assert.equal(docked.vis, 'visible');
      assert.equal(docked.label, '3 failed searches');
      // back on the board: the monitor is gone, the slate full size again
      assert.equal(await at(8, "return getComputedStyle(document.querySelector('.st-monitor')).visibility"), 'hidden');
      assert.match(await at(8, "return document.querySelector('.st-slate').style.transform"), /scale\(1\)/);
      // the hand-drawn engine hid the DOM outlines it redraws; versus cells, lanes and figures exist
      const dom = await at(8, "return { cells: document.querySelectorAll('.cv-vs-cell').length, lanes: document.querySelectorAll('.cv-tl-lane').length, figs: document.querySelectorAll('.cv-figure svg').length, zig: document.querySelectorAll('.cv-zig').length, ink: document.querySelector('.sk-ink') != null }");
      assert.deepEqual(dom, { cells: 2, lanes: 2, figs: 2, zig: 1, ink: true });
    });
    if (skipped) { t.skip(skipped); return; }
  }
});
