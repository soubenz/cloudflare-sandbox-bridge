// node --test scripts/shorts/opener.test.mjs
// The opening shot (docs/shorts.md, "Opening shot"): the yaml option, how a clip is fitted to each
// format, its frames, and the page showing it over the board, under the progress line and the captions.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { openerFilter, openerFrames, parseOpener, probeClip } from './opener.mjs';
import { buildTimeline } from './timeline.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, '../..');
const CLIP = 'scripts/shorts/openers/tracing.mp4';

test('opener: a clip, how long it plays (4 s unless said), and how it is fitted', () => {
  assert.equal(parseOpener(undefined, HERE), null);
  assert.equal(parseOpener(false, HERE), null);
  assert.deepEqual(parseOpener({ video: CLIP }, HERE), { file: join(ROOT, CLIP), seconds: 4, fit: 'auto' }, 'a path from the repository root');
  assert.deepEqual(parseOpener({ video: 'openers/tracing.mp4', seconds: 3.5, fit: 'cover' }, HERE), { file: join(ROOT, CLIP), seconds: 3.5, fit: 'cover' }, 'or from the short.yaml');
  assert.throws(() => parseOpener('tracing.mp4', HERE), /\{ video: <path to the clip>, seconds/);
  assert.throws(() => parseOpener({ video: 'openers/none.mp4' }, HERE), /no file openers\/none\.mp4/);
  assert.throws(() => parseOpener({ video: CLIP, seconds: 0 }, HERE), /seconds must be a number above 0/);
  assert.throws(() => parseOpener({ video: CLIP, seconds: '4' }, HERE), /seconds must be a number above 0/);
  assert.throws(() => parseOpener({ video: CLIP, fit: 'stretch' }, HERE), /fit must be auto, cover or contain/);
});

test('a 9:16 clip fills the phone frame and is pillarboxed over a blur of itself in the widescreen one', () => {
  const tall = { width: 720, height: 1280 };
  const v = openerFilter(tall, { width: 1080, height: 1920 });
  assert.equal(v.mode, 'cover');
  assert.equal(v.filter, 'scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,setsar=1');
  const l = openerFilter(tall, { width: 1920, height: 1080 });
  assert.equal(l.mode, 'contain');
  assert.match(l.filter, /^split\[a\]\[b\];\[a\]scale=1920:1080:force_original_aspect_ratio=increase,crop=1920:1080,boxblur=\d+:2,eq=brightness=-[\d.]+[^;]*\[bg\];\[b\]scale=1920:1080:force_original_aspect_ratio=decrease\[fg\];\[bg\]\[fg\]overlay=\(W-w\)\/2:\(H-h\)\/2/);
  assert.equal(openerFilter(tall, { width: 1920, height: 1080 }, 'cover').mode, 'cover', 'fit: cover crops instead');
  assert.equal(openerFilter({ width: 1920, height: 1080 }, { width: 1080, height: 1920 }).mode, 'contain', 'a wide clip in the phone frame is letterboxed');
  assert.equal(openerFilter({ width: 1000, height: 1920 }, { width: 1080, height: 1920 }).mode, 'cover', 'a shape within 15 % is cropped to fill');
});

test('its frames: one JPEG per frame of the render, at the frame size, silent, cached', () => {
  const cache = mkdtempSync(join(tmpdir(), 'opener-'));
  try {
    const clip = probeClip(join(ROOT, CLIP));
    assert.deepEqual([clip.width, clip.height], [720, 1280]);
    assert.ok(clip.duration > 4.9, `the tracing clip runs 5 s (${clip.duration})`);
    const op = { file: join(ROOT, CLIP), seconds: 0.5, fit: 'auto' };
    const a = openerFrames(op, { width: 192, height: 108 }, 10, cache);
    assert.equal(a.count, 5, '0.5 s at 10 fps');
    assert.equal(a.mode, 'contain');
    const jpgs = readdirSync(a.dir).filter((f) => f.endsWith('.jpg')).sort();
    assert.deepEqual(jpgs, ['0001.jpg', '0002.jpg', '0003.jpg', '0004.jpg', '0005.jpg']);
    const buf = readFileSync(join(a.dir, '0001.jpg'));
    const sof = buf.indexOf(Buffer.from([0xff, 0xc0]));
    assert.deepEqual([buf.readUInt16BE(sof + 7), buf.readUInt16BE(sof + 5)], [192, 108], 'the frame size');
    const before = statSync(join(a.dir, '0001.jpg')).mtimeMs;
    const b = openerFrames(op, { width: 192, height: 108 }, 10, cache);
    assert.equal(b.dir, a.dir);
    assert.equal(statSync(join(b.dir, '0001.jpg')).mtimeMs, before, 'the second call reuses the frames');
    assert.notEqual(openerFrames(op, { width: 108, height: 192 }, 10, cache).dir, a.dir, 'each format has its own');
  } finally {
    rmSync(cache, { recursive: true, force: true });
  }
});

test('render.mjs: the opener plays under the hook, its board is not checked, the frames are served to the page', () => {
  const src = readFileSync(join(HERE, 'render.mjs'), 'utf8');
  assert.match(src, /opener: parseOpener\(v\.opener \?\? doc\.opener, base, ROOT\)/, 'file-wide or per video');
  assert.match(src, /t >= timeline\.opener\.seconds/, 'the design checks start at the cut');
  assert.match(src, /path\.startsWith\('opener\/'\)/);
  assert.match(readFileSync(join(HERE, 'opener.mjs'), 'utf8'), /'-an'/, 'the clip is muted: only its picture is used');
});

// --- in the page --------------------------------------------------------------------------------

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg' };

test('in the page: the clip covers the board under the progress line and the captions, then cuts to the board', async (t) => {
  let chromium;
  try { ({ chromium } = await import('playwright')); } catch { t.skip('no playwright'); return; }
  let browser;
  try { browser = await chromium.launch(); } catch { t.skip('no chromium'); return; }
  const cache = mkdtempSync(join(tmpdir(), 'opener-page-'));
  try {
    for (const [format, size] of [['vertical', { width: 1080, height: 1920 }], ['landscape', { width: 1920, height: 1080 }]]) {
      const frames = openerFrames({ file: join(ROOT, CLIP), seconds: 2, fit: 'auto' }, size, 10, cache);
      const words = 'one two three four five six'.split(' ').map((text, i) => ({ text, start: i, end: i + 0.8 }));
      const seg = { id: 's', vo: words.map((w) => w.text).join(' '), duration: 6, words, scene: { id: 'sc', elements: { q: { type: 'title', text: 'A question?', visible: true, pos: [500, 350] } } }, beats: [] };
      const tl = { ...buildTimeline({ id: 'v', colors: {} }, [seg], { tail: 1 }), theme: 'studio', brandChrome: true, phoneFit: true, opener: { seconds: 2, fps: 10, frames: frames.count } };
      const page = await browser.newPage({ viewport: size });
      await page.route('http://shorts.local/**', (route) => {
        const path = decodeURIComponent(new URL(route.request().url()).pathname).replace(/^\/+/, '');
        const file = path.startsWith('opener/') ? join(frames.dir, basename(path)) : resolve(ROOT, path);
        if (!(file.startsWith(ROOT + sep) || file.startsWith(frames.dir)) || !existsSync(file)) return route.fulfill({ status: 404, body: '' });
        return route.fulfill({ status: 200, contentType: TYPES[extname(file)] || 'application/octet-stream', body: readFileSync(file) });
      });
      const errors = [];
      page.on('pageerror', (e) => errors.push(e.message));
      await page.goto('http://shorts.local/scripts/shorts/page/index.html');
      await page.waitForFunction(() => window.shorts);
      await page.evaluate(([x, f]) => window.shorts.init(x, {}, f), [tl, format]);
      const at = (s) => page.evaluate(async (x) => {
        await window.shorts.seek(x);
        const o = document.querySelector('.opener');
        const img = o.querySelector('img');
        const mid = document.elementFromPoint(innerWidth / 2, innerHeight / 2);
        const bar = document.querySelector('.progress').getBoundingClientRect();
        const cap = [...document.querySelectorAll('#captions .cap')].find((c) => c.style.display !== 'none');
        const cr = cap?.getBoundingClientRect();
        return {
          shown: getComputedStyle(o).display !== 'none',
          src: img.getAttribute('src'),
          loaded: img.complete && img.naturalWidth,
          mid: mid?.closest('.opener') ? 'opener' : 'board',
          progress: document.elementFromPoint(bar.x + bar.width / 2, bar.y + bar.height / 2)?.closest('.progress') != null,
          caption: cr ? document.elementFromPoint(cr.x + cr.width / 2, cr.y + cr.height / 2)?.closest('#captions') != null : null,
        };
      }, s);
      const early = await at(1.05);
      assert.equal(early.shown, true, `${format}: the clip shows from the start`);
      assert.equal(early.src, '/opener/0011.jpg', `${format}: the frame for t (k = t * fps)`);
      assert.equal(early.loaded, size.width, `${format}: decoded before the frame is taken`);
      assert.equal(early.mid, 'opener', `${format}: it covers the board`);
      assert.equal(early.progress, true, `${format}: the progress line is drawn over it`);
      assert.equal(early.caption, true, `${format}: so are the captions`);
      assert.equal((await at(1.99)).src, '/opener/0020.jpg', `${format}: its last frame`);
      const after = await at(2.0);
      assert.equal(after.shown, false, `${format}: a clean cut to the board at seconds`);
      assert.equal(after.mid, 'board');
      assert.equal(await page.evaluate(() => document.documentElement.classList.contains('has-opener')), true);
      assert.deepEqual(errors, []);
      await page.close();
    }
  } finally {
    await browser.close();
    rmSync(cache, { recursive: true, force: true });
  }
});
