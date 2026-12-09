// node --test scripts/shorts/studio.test.mjs
// The studio frame, its surfaces and the drawing tricks (docs/shorts.md, "Studio" and "Drawing tricks").
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { FRAME_MARGIN, PHONE_CAPTIONS, STUDIO, SURFACES, studioLayout, surfaceLayout, TIKTOK } from './page/themes/studio.js';
import { DESIGN, designApplies, designWarnings, sampleTimes } from './design.mjs';
import { THEMES } from './page/themes/index.js';
import { barLength, bracketLabel, dedentLines, figureSvg, figuresRowSvg, formatCount, POSE_NAMES, valueAt, zigzagPath } from './page/tricks.js';
import { buildTimeline, clipRange } from './timeline.mjs';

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

test('one background: the slate is the frame, the stage sits between the header and the captions', () => {
  const captions = { vertical: PHONE_CAPTIONS.top, landscape: 962 };
  for (const [format, size] of [['vertical', [1080, 1920]], ['landscape', [1920, 1080]]]) {
    const L = studioLayout(format);
    const head = L.barTop + L.bar;
    assert.deepEqual(L.frame, { x: 0, y: 0, w: size[0], h: size[1] }, `${format}: the slate is the whole frame`);
    assert.ok(L.stage.y >= head, `${format}: the stage starts under the header`);
    assert.ok(L.stage.y + L.stage.h <= captions[format], `${format}: the stage ends above the captions`);
    assert.ok(L.stage.h / (captions[format] - head) > 0.97, `${format}: the stage uses the height`);
    // where things may stand: 8 % of the frame from each edge, inside the stage, and clear of the header and the captions
    assert.ok(Math.abs(L.safe.x - Math.max(FRAME_MARGIN * size[0], L.stage.x)) < 1e-9, `${format}: the side margin is the frame's`);
    assert.ok(L.safe.y >= FRAME_MARGIN * size[1] - 1e-9 && L.safe.y >= head + STUDIO[format].clear, `${format}: the top margin`);
    assert.ok(L.safe.y + L.safe.h <= captions[format] - STUDIO[format].clear + 1e-9, `${format}: clear of the captions`);
    assert.ok(inside(L.safe, L.stage), format);
  }
  const land = studioLayout('landscape');
  assert.equal(land.stage.x, 0, 'landscape: edge to edge, no inset panel');
  assert.equal(land.stage.w, 1920, 'landscape: edge to edge, no inset panel');
  assert.equal(land.barTop, 0, 'landscape: the header is at the top');
  assert.equal(FRAME_MARGIN, DESIGN.margin, 'the design checks measure the same margin');
});

test('the vertical frame keeps to the apps\' safe area: header, stage, monitor and captions inside TIKTOK.safe', () => {
  const A = TIKTOK.safe;
  assert.deepEqual(A, { x: 54, y: 150, w: 876, h: 1250 }, 'x 54-930, y 150-1400');
  const V = studioLayout('vertical');
  assert.ok(V.barTop >= A.y, 'the logo and the progress line sit under the app\'s top bar');
  assert.ok(inside(V.stage, A), 'the stage');
  assert.ok(inside(V.monitor, A) && inside(V.dock, A), 'the terminal\'s monitor, and the board as it steps back');
  assert.ok(inside({ x: A.x, y: PHONE_CAPTIONS.top, w: A.w, h: PHONE_CAPTIONS.height }, A), 'our captions, above the app\'s caption block');
  assert.equal(DESIGN.appSafe, A, 'the design checks look for the same area');
  const brand = readFileSync(join(HERE, 'page/themes/brand.css'), 'utf8');
  assert.match(brand, /\.studio \.progress \{ top: 208px; left: 54px; right: 150px;/, 'the progress line, under the top bar and left of the rail');
  assert.match(brand, /\.brand-chrome\.studio \.brand \{ left: 54px; top: 154px;/, 'the logo, under the top bar');
  assert.match(brand, /#captions \{ top: 1250px; height: 130px; left: 54px; right: 150px; \}/, 'the captions, left of the rail');
});

test('design: anything under the app\'s top bar, action rail or caption block is named in the vertical frame', () => {
  const stage = STUDIO.vertical.stage;
  const board = { x: 0, y: 0, w: 1080, h: 1920 };
  const ok = { id: 'ok', kind: 'node', rect: { x: 200, y: 400, w: 600, h: 200 }, vis: 1 };
  const rail = { id: 'gapbar', kind: 'bar', rect: { x: 120, y: 900, w: 860, h: 60 }, vis: 1 };
  const samples = [{ t: 4, dock: 0, board, stage, items: [ok, rail], texts: [] }, { t: 9, dock: 1, board, stage, monitor: { x: 30, y: 300, w: 1020, h: 900 }, items: [], texts: [] }];
  const w = designWarnings(samples, 'vertical').filter((x) => /under the app/.test(x));
  assert.equal(w.length, 2, w.join('\n'));
  assert.match(w[0], /"gapbar" runs 50 px under the app's action rail/);
  assert.match(w[1], /the terminal runs 120 px under the app's action rail/);
  assert.equal(designWarnings(samples, 'landscape').filter((x) => /under the app/.test(x)).length, 0, 'landscape has no app overlay');
  assert.equal(designWarnings([{ ...samples[0], stage: null }], 'vertical').filter((x) => /under the app/.test(x)).length, 0, 'only the studio');
});

test('a terminal surface: the board steps back and fades while the monitor pops up over the slate', () => {
  for (const format of ['vertical', 'landscape']) {
    const L = studioLayout(format);
    assert.ok(inside(L.dock, L.stage) && inside(L.monitor, L.stage), format);
    assert.ok(inside(L.screen, L.monitor), format);
    assert.ok(Math.abs(L.dock.w / L.stage.w - STUDIO[format].dockK) < 1e-9, `${format}: the board steps back by dockK`);
    assert.ok(Math.abs(L.dock.x + L.dock.w / 2 - (L.stage.x + L.stage.w / 2)) < 1e-6, `${format}: round its centre`);
    assert.equal(L.docked, undefined, `${format}: no docked card`);
    assert.ok(Math.abs(L.monitor.x + L.monitor.w / 2 - (L.stage.x + L.stage.w / 2)) < 1e-6, `${format}: the monitor is centred`);
    if (L.stand) assert.ok(L.stand.y + L.stand.h <= L.stage.y + L.stage.h + 1e-6, `${format}: the monitor's stand stays on the stage`);
  }
  const land = studioLayout('landscape');
  assert.ok(land.monitor.w * land.monitor.h > 0.6 * land.stage.w * land.stage.h, 'landscape: the terminal gets most of the stage');
  const phone = studioLayout('vertical');
  assert.ok(phone.monitor.w / phone.stage.w > 0.9, 'vertical: the monitor takes nearly the stage\'s width');
  assert.ok(phone.monitor.h < phone.stage.h, 'vertical: and fewer lines than the whole stage would hold');
});

test('the vertical frame is phone first: a slim bar, a tall stage, captions above the app\'s caption block', () => {
  const V = STUDIO.vertical;
  assert.ok(V.bar <= 110, 'a slim header');
  assert.ok(V.stage.h / 1920 > 0.5, 'the stage takes most of what the app leaves');
  assert.ok(V.stage.y + V.stage.h < PHONE_CAPTIONS.top, 'the captions sit under the stage');
  assert.ok(PHONE_CAPTIONS.top + PHONE_CAPTIONS.height <= TIKTOK.safe.y + TIKTOK.safe.h, 'and above the app\'s caption block');
  const brand = readFileSync(join(HERE, 'page/themes/brand.css'), 'utf8');
  assert.match(brand, new RegExp(`\\.studio\\.cap-small:not\\(\\.fmt-landscape\\) #captions \\{ top: ${PHONE_CAPTIONS.top}px; height: ${PHONE_CAPTIONS.height}px`));
});

test('surfaces: board and terminal are built, browser and editor are reserved names', () => {
  assert.equal(surfaceLayout('board'), 'canvas');
  assert.equal(surfaceLayout('terminal'), 'split');
  assert.deepEqual(Object.keys(SURFACES), ['board', 'terminal', 'browser', 'editor']);
  assert.throws(() => surfaceLayout('browser'), /reserved/);
  assert.throws(() => surfaceLayout('tv'), /must be one of board, terminal/);
});

test('the header and the studio CSS are in place', () => {
  const brand = readFileSync(join(HERE, 'page/themes/brand.css'), 'utf8');
  // a light overlay on the slate: a fade, not a band of its own colour
  assert.match(brand, /\.studio \.st-bar \{[^}]*background: linear-gradient\(180deg, rgb\([^)]*\/ 0\.[0-9]+\) 0%/);
  assert.doesNotMatch(/\.studio \.st-bar \{[^}]*\}/.exec(brand)[0], /brand-plate|box-shadow/);
  const themes = readFileSync(join(HERE, 'page/themes/themes.css'), 'utf8');
  assert.doesNotMatch(themes, /\.st-slate|\.st-dim/, 'no inset slate panel and no veil');
  assert.match(brand, new RegExp(`\\.studio \\.st-bar \\{[^}]*height: ${STUDIO.vertical.barTop + STUDIO.vertical.bar}px`));
  assert.match(brand, new RegExp(`\\.studio\\.fmt-landscape \\.st-bar \\{ height: ${STUDIO.landscape.bar}px`));
  assert.match(brand, new RegExp(`\\.studio \\.progress \\{ top: ${STUDIO.vertical.barTop + STUDIO.vertical.bar - 6}px`), 'the progress bar is the bar\'s bottom edge');
  assert.match(brand, new RegExp(`\\.studio\\.fmt-landscape \\.progress \\{ top: ${STUDIO.landscape.bar - 6}px`));
});

// --- the tricks' maths ----------------------------------------------------------------------

test('a terminal can drop the left margin all its lines share, and nothing else', () => {
  const out = ['    1  status=200  hits=3', '    9  status=200  hits=3', '   10  status=404  hits=None  <-- GAP', '', '  100  done'];
  assert.deepEqual(dedentLines(out), ['  1  status=200  hits=3', '  9  status=200  hits=3', ' 10  status=404  hits=None  <-- GAP', '', '100  done']);
  assert.deepEqual(dedentLines(['a', '  b']), ['a', '  b'], 'no shared margin: unchanged');
  for (const [a, b] of dedentLines(out).map((l, i) => [l, out[i]])) assert.ok(b.endsWith(a), 'only leading blanks go');
});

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

// --- the design checks (design.mjs) ---------------------------------------------------------

const BOARD = { x: 0, y: 0, w: 1000, h: 1000 };
const item = (id, x, y, w = 100, h = 100) => ({ id, kind: 'chip', rect: { x, y, w, h }, vis: 1 });

test('design checks: one idea per board', () => {
  const five = [1, 2, 3, 4, 5].map((k) => item(`e${k}`, 100 + k * 100, 400));
  assert.deepEqual(designWarnings([{ t: 3, dock: 0, page: 'p1', board: BOARD, items: five, texts: [] }], 'vertical'), []);
  const six = [...five, item('__title_p1', 300, 150)];
  const w = designWarnings([{ t: 4, dock: 0, page: 'p1', board: BOARD, items: six, texts: [] }, { t: 5, dock: 0, page: 'p1', board: BOARD, items: six.slice(1), texts: [] }], 'vertical');
  assert.equal(w.length, 1, 'one warning per page, at its busiest moment');
  assert.match(w[0], /page "p1" shows 6 things at once at 4\.0 s \(e1, e2, e3, e4, e5, its title\), over 5/);
  // a page break in progress, or the board docked beside the terminal, is not a page on show
  assert.deepEqual(designWarnings([{ t: 4, dock: 0, turning: true, page: 'p1', board: BOARD, items: six, texts: [] }], 'vertical'), []);
  assert.deepEqual(designWarnings([{ t: 4, dock: 1, page: 'p1', board: BOARD, items: six, texts: [] }], 'vertical'), []);
  // faded-out things don't count
  assert.deepEqual(designWarnings([{ t: 4, dock: 0, page: 'p1', board: BOARD, items: six.map((x, k) => (k ? x : { ...x, vis: 0.1 })), texts: [] }], 'vertical'), []);
});

test('design checks: big text, in each format, the terminal\'s while it shows', () => {
  const texts = [{ id: 'a', px: 39, text: 'small' }, { id: 'a', px: 30, text: 'smaller' }, { id: 'b', px: 40, text: 'ok' }, { id: 'tB', px: 25, text: 'status', term: true }];
  const v = designWarnings([{ t: 2, dock: 0, page: 'p', board: BOARD, items: [], texts }], 'vertical');
  assert.equal(v.length, 1, 'the terminal is not on show, so its text is not checked');
  assert.match(v[0], /"a" draws text at 30 px \("smaller"\) at 2\.0 s, under 40 px/);
  assert.deepEqual(designWarnings([{ t: 2, dock: 0, page: 'p', board: BOARD, items: [], texts: [{ id: 'a', px: 35, text: 'x' }] }], 'landscape'), [], `landscape's minimum is ${DESIGN.minText.landscape} px`);
  const docked = designWarnings([{ t: 2, dock: 1, page: 'p', board: BOARD, items: [], texts }], 'vertical');
  assert.equal(docked.length, 1, 'docked: only the terminal\'s words are the subject');
  assert.match(docked[0], /"tB" draws text at 25 px/);
  assert.match(designWarnings([{ t: 2, dock: 0, page: 'p', board: BOARD, items: [], texts: [{ id: '__title_s2', px: 20, text: 'x' }] }], 'vertical')[0], /the title of page "s2"/);
  assert.deepEqual(designWarnings([{ t: 2, dock: 0.5, page: 'p', board: BOARD, items: [], texts }], 'vertical'), [], 'nothing is checked mid-switch');
});

test('design checks: room round everything', () => {
  const s = (items) => designWarnings([{ t: 7, dock: 0, page: 'p', board: { x: 20, y: 100, w: 1000, h: 1200 }, items, texts: [] }], 'vertical');
  assert.deepEqual(s([item('mid', 400, 600)]), []);
  assert.deepEqual(s([item('edge', 20 + 80, 100 + 96)]), [], 'exactly 8 % is enough');
  const w = s([item('l', 50, 600), item('b', 400, 1300 - 120)]);
  assert.equal(w.length, 2);
  assert.match(w[0], /"l" comes within 30 px of the board's left edge at 7\.0 s; keep 80 px \(8 %\) clear/);
  assert.match(w[1], /"b" comes within 20 px of the board's bottom edge .* keep 96 px/);
  // in the studio the board is the whole frame, and the header and the captions lie on it
  const frame = { x: 0, y: 0, w: 1080, h: 1920 };
  const stage = { x: 0, y: 104, w: 1080, h: 1390 };
  // (the apps' safe area is tested on its own below)
  const c = (items) => designWarnings([{ t: 3, dock: 0, page: 'p', board: frame, stage, items, texts: [] }], 'vertical', { ...DESIGN, appSafe: null });
  assert.deepEqual(c([item('ok', 200, 160, 100, 1300)]), [], 'between the header and the captions, 8 % in');
  const cw = c([item('low', 300, 1400, 100, 90)]);
  assert.equal(cw.length, 1);
  assert.match(cw[0], /"low" comes within 4 px of the captions at 3\.0 s; keep 24 px clear of it/);
  assert.match(c([item('under', 300, 1450, 100, 200)]).join('\n'), /"under" runs under the captions/);
});

test('design checks: when they run, and when the board is looked at', () => {
  assert.equal(designApplies({ theme: 'studio' }), true);
  assert.equal(designApplies({ theme: 'navy' }), false);
  assert.equal(designApplies({ theme: 'navy', design: true }), true);
  assert.equal(designApplies({ theme: 'studio', design: false }), false);
  const tl = { duration: 30, endCard: { at: 25 }, visuals: [{ type: 'canvas', start: 0, end: 30, beats: [{ t: 1 }, { t: 10, page: 'b' }, { t: 24.5 }] }] };
  assert.deepEqual(sampleTimes(tl), [2.6, 9.85, 11.6, 24.85]);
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
    st: { type: 'stack', label: 'docs_seed', sub: '12 articles', size: [300, 160], pos: [800, 450] },
    term: { type: 'terminal', command: 'python3 watch.py', output: TERM_OUT, typingSeconds: 0.2, lineGap: 0.1 },
    br: { type: 'bracket', on: 'term', lines: '1-3', label: '{n} failed searches' },
  };
  const beats = [
    { at: 0, show: ['f', 'row', 'bar', 'cnt', 'vs', 'vs/0', 'tl', 'tl/0', 'mag', 'pn', 'st'] },
    { at: 7, text: { st: { sub: '14 articles' } } },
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
      // before the switch: no monitor, the board's chalk at full strength; no inset panel
      assert.equal(await at(1.9, "return getComputedStyle(document.querySelector('.st-monitor')).visibility"), 'hidden');
      assert.equal(await at(1.9, "return document.querySelector('.cv').style.opacity"), '1');
      assert.equal(await at(1.9, "return document.querySelectorAll('.st-slate, .st-dim').length"), 0);
      // the slate is the backdrop, the whole frame
      assert.deepEqual(await at(1.9, "const r = document.querySelector('.bg canvas.board').getBoundingClientRect(); return [r.width, r.height]"), format === 'landscape' ? [1920, 1080] : [1080, 1920]);
      // mid-switch: the board is stepping back and fading, the monitor is coming up
      const mid = await at(2.45, "const c = document.querySelector('.cv'); return { o: Number(c.style.opacity), k: Number(/scale\\(([\\d.]+)\\)/.exec(c.style.transform)[1]) }");
      assert.ok(mid.o < 1 && mid.o > 0, `mid-switch opacity ${mid.o}`);
      // up: the board gone, the monitor up, the terminal printing, the bracket over the GAP lines
      const up = await at(4.5, "return { o: document.querySelector('.cv').style.opacity, mon: document.querySelector('.st-monitor').style.opacity, label: document.querySelector('.cv-bracket-label').textContent, vis: document.querySelector('.cv-bracket').style.visibility }");
      assert.equal(up.o, '0', 'the board has stepped back and faded');
      assert.equal(up.mon, '1');
      assert.equal(up.vis, 'visible');
      assert.equal(up.label, '3 failed searches');
      // back on the board: the monitor is gone, the chalk back
      assert.equal(await at(8, "return getComputedStyle(document.querySelector('.st-monitor')).visibility"), 'hidden');
      assert.equal(await at(8, "return document.querySelector('.cv').style.opacity"), '1');
      // the hand-drawn engine hid the DOM outlines it redraws; versus cells, lanes and figures exist
      const dom = await at(8, "return { cells: document.querySelectorAll('.cv-vs-cell').length, lanes: document.querySelectorAll('.cv-tl-lane').length, figs: document.querySelectorAll('.cv-figure svg').length, zig: document.querySelectorAll('.cv-zig').length, ink: document.querySelector('.sk-ink') != null }");
      assert.deepEqual(dom, { cells: 2, lanes: 2, figs: 2, zig: 1, ink: true });
      // a stack: one element, its words hand-drawn, its sub line changed by a text beat
      assert.equal(await at(8, "return document.querySelector('.cv-stack-sub').textContent"), '14 articles');
      // the design checks' view: every board element with its box, every word with its drawn size
      const a = await page.evaluate(() => window.shorts.audit(8));
      assert.equal(a.docked, false);
      assert.deepEqual(a.board, { x: 0, y: 0, w: format === 'landscape' ? 1920 : 1080, h: format === 'landscape' ? 1080 : 1920 }, 'margins are measured against the whole frame');
      assert.deepEqual(a.stage, studioLayout(format).stage);
      const st = a.items.find((x) => x.id === 'st');
      assert.ok(st && st.rect.w > 100 && st.kind === 'stack', 'the stack is one element on the board');
      const sub = a.texts.find((x) => x.id === 'st' && x.text === '14 articles');
      assert.ok(sub && sub.px > 20, `its words carry the size they are drawn at (${sub?.px})`);
      assert.ok(!a.texts.some((x) => x.term), 'the terminal is away, so its words are not on show');
      const d = await page.evaluate(() => window.shorts.audit(4.5));
      assert.ok(d.docked && d.texts.some((x) => x.term && x.id === 'term'), 'docked: the terminal\'s words are');
    });
    if (skipped) { t.skip(skipped); return; }
  }
});

// --- an excerpt (render.mjs --from/--to) ---------------------------------------------------------

test('an excerpt renders whole frames of the span and cuts the audio to the same span', () => {
  assert.deepEqual(clipRange(164.71, 30, 36.5, 66.1), { first: 1095, last: 1983, start: 36.5, length: 29.6 });
  const r = clipRange(10, 30, 1.01, 2.02);
  assert.equal(r.first, 30, 'starts on the frame at or before --from');
  assert.equal(r.last, 61, 'and ends on the frame at or after --to');
  assert.ok(Math.abs(r.start - 1) < 1e-9 && Math.abs(r.length - 31 / 30) < 1e-9, 'the audio starts and lasts with the frames');
  assert.deepEqual(clipRange(10, 30, 8), { first: 240, last: 300, start: 8, length: 2 }, 'no --to: to the end');
  assert.equal(clipRange(10, 30, 8, 99).last, 300, '--to past the end is the end');
  assert.throws(() => clipRange(10, 30, 5, 5), /must come before --to/);
  assert.throws(() => clipRange(10, 30, 12, 20), /must come before --to/);
  assert.throws(() => clipRange(10, 30, -1, 2), /seconds of the video/);
  const src = readFileSync(join(HERE, 'render.mjs'), 'utf8');
  assert.match(src, /'-ss', R\.start\.toFixed\(6\), '-t', R\.length\.toFixed\(6\)/, 'the audio input is cut to the excerpt');
  assert.match(src, /from: R\.first \+ k \* per/, 'the frames are the excerpt\'s');
});

// --- drafts (render.mjs --draft) -----------------------------------------------------------------

test('a draft is half resolution, quick to encode, small, and tagged inside the apps\' safe area', async (t) => {
  const { DRAFT, draftSize, draftTagBox, addDraftTag } = await import('./draft.mjs');
  assert.deepEqual(draftSize({ width: 1080, height: 1920 }), { width: 540, height: 960 });
  assert.deepEqual(draftSize({ width: 1920, height: 1080 }), { width: 960, height: 540 });
  assert.equal(DRAFT.fps, 30);
  assert.deepEqual(DRAFT.x264.slice(DRAFT.x264.indexOf('-preset'), DRAFT.x264.indexOf('-preset') + 4), ['-preset', 'veryfast', '-crf', '30']);
  assert.deepEqual(DRAFT.audio, ['-c:a', 'aac', '-b:a', '96k']);
  const v = draftTagBox('vertical');
  assert.ok(inside(v, TIKTOK.safe), 'the vertical tag is inside the app\'s safe area');
  assert.ok(inside(draftTagBox('landscape'), { x: 0, y: 0, w: 1920, h: 1080 }));
  const src = readFileSync(join(HERE, 'render.mjs'), 'utf8');
  assert.match(src, /deviceScaleFactor: draft \? DRAFT\.scale : 1/, 'the page is painted at half scale, not a full render scaled down');
  assert.match(src, /draft \? DRAFT\.x264 : X264/, 'and encoded with the draft settings');
  // In the browser: a frame of the page is 540x960, with the tag drawn where draftTagBox says.
  let chromium;
  try { ({ chromium } = await import('playwright')); } catch { t.skip('no playwright'); return; }
  let browser;
  try { browser = await chromium.launch(); } catch { t.skip('no chromium'); return; }
  try {
    const page = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: DRAFT.scale });
    await page.setContent('<body style="margin:0;background:#000"></body>');
    await page.evaluate(addDraftTag, v);
    const png = await page.screenshot();
    assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [540, 960], 'the frame is half size');
    const r = await page.evaluate(() => document.getElementById('draft-tag').getBoundingClientRect().toJSON());
    assert.deepEqual([r.x, r.y, r.width, r.height], [v.x, v.y, v.w, v.h]);
    assert.equal(await page.evaluate(() => document.getElementById('draft-tag').textContent), 'DRAFT');
  } finally {
    await browser.close();
  }
});
