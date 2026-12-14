// Story pages (page/story.js, docs/shorts.md "Story pages"): the shorts' story cast drawn with the lesson
// comics' art, the checks render.mjs runs on a script, the sound rules, and a story page in the browser.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, extname, join, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { buildTimeline } from './timeline.mjs';
import { sfxEvents } from './sfx.mjs';
import { themeSpans, THEMES } from './page/themes/index.js';
import { storyPanel, studioLayout } from './page/themes/studio.js';
import { lookOf, personSvg, setComicArt, STORY_CAST, STORY_CAST_NAMES, storyProblems } from './page/story.js';
import { COMIC_ART_PATH, comicArtModule } from './comic-bundle.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, '../..');

/** The comic art, bundled as the page gets it, imported here. */
async function art() {
  const dir = mkdtempSync(join(tmpdir(), 'comic-art-'));
  try {
    const file = join(dir, 'comic-art.mjs');
    writeFileSync(file, await comicArtModule());
    return await import(pathToFileURL(file).href);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

test('the story cast is the channel kit\'s, each with a look of its own, never a lesson character\'s face', async () => {
  const kit = readFileSync(join(ROOT, 'docs/channel-kit.md'), 'utf8').split('## Story cast')[1].split('\n## ')[0];
  const names = [...kit.matchAll(/^\| \*\*(\w+)\*\* \|/gm)].map((m) => m[1].toLowerCase());
  assert.deepEqual(STORY_CAST_NAMES, names, 'the same five names as docs/channel-kit.md');
  const A = await art();
  setComicArt(A);
  const drawn = new Map();
  for (const who of STORY_CAST_NAMES) {
    const c = STORY_CAST[who];
    const base = A.bust({ who: c.base }, 0, 0, 120);
    const mine = personSvg(who);
    assert.ok(base.includes(`data-cast="${c.base}"`), `${who}: its base figure ${c.base} exists in comic-art.js`);
    assert.ok(mine.includes(`data-cast="${who}"`), `${who}: named as itself`);
    for (const [from, to] of Object.entries(c.colors)) {
      assert.ok(base.includes(from), `${who}: ${from} is a colour of ${c.base}`);
      assert.ok(!mine.includes(from) && mine.includes(to), `${who}: ${from} is recoloured to ${to}`);
    }
    assert.ok(Object.keys(c.colors).length >= 3, `${who}: hair, skin and clothes all change`);
    drawn.set(who, mine.replace(`data-cast="${who}"`, ''));
  }
  assert.equal(new Set(drawn.values()).size, STORY_CAST_NAMES.length, 'no two of them look the same');
  // Sam and Ana come from the figures the lesson comics retired, so no active lesson character shares their shape.
  assert.equal(STORY_CAST.sam.base, 'jonas');
  assert.equal(STORY_CAST.ana.base, 'anneke');
  // moods and poses are the comics' own
  assert.match(personSvg('sam', { mood: 'worried', pose: 'typing' }), /cm-mood-worried[^"]*cm-pose-typing/);
  assert.match(personSvg('ana', { mood: 'pleased' }), /cm-mood-pleased/);
  assert.doesNotMatch(personSvg('ana', { mood: 'grumpy' }), /cm-mood-/, 'an unknown mood draws the plain face');
});

test('render.mjs checks a story scene: the cast, moods, poses and look beats', () => {
  const els = {
    a: { type: 'person', who: 'ana', mood: 'worried' },
    s: { type: 'person', who: 'sam', pose: 'typing' },
    w: { type: 'windows', items: [{ title: 'gateway', lines: ['ok'] }] },
    c: { type: 'caption', text: 'Monday, 09:14' },
    chip: { type: 'chip', text: 'x' },
  };
  assert.deepEqual(storyProblems(els, [{ look: { a: 'pleased', s: { mood: 'tired', pose: 'none' } } }]), []);
  assert.match(storyProblems({ x: { type: 'person', who: 'maren' } }).join(), /who must be one of the story cast \(sam, mia, leo, ana, ben\), not maren/);
  assert.match(storyProblems({ x: { type: 'person', who: 'sam', mood: 'grumpy' } }).join(), /mood must be one of/);
  assert.match(storyProblems({ x: { type: 'person', who: 'sam', pose: 'dance' } }).join(), /pose must be one of/);
  assert.match(storyProblems({ x: { type: 'windows', items: [] } }).join(), /needs items/);
  assert.match(storyProblems({ x: { type: 'soundword' } }).join(), /needs text/);
  assert.match(storyProblems(els, [{ at: 'now', look: { chip: 'pleased' } }]).join(), /"chip" is not a person/);
  assert.match(storyProblems(els, [{ at: 'now', look: { a: 'grumpy' } }]).join(), /look: a \(at "now"\): mood must be/);
  assert.deepEqual(lookOf('pleased'), { mood: 'pleased' });
  assert.deepEqual(lookOf({ pose: 'phone' }), { pose: 'phone' });
});

test('the story panel is the whole frame (full bleed), and the theme is a mixable light board in the studio frame', () => {
  for (const f of ['vertical', 'landscape']) {
    const F = studioLayout(f).frame;
    const P = storyPanel(f);
    assert.deepEqual([P.x, P.y, P.w, P.h, P.r], [F.x, F.y, F.w, F.h, 0], `${f}: edge to edge, no margin, no rounded edge`);
  }
  const board = readFileSync(join(HERE, 'page/themes/board.js'), 'utf8');
  const paint = /function story\(c, W, H\) \{[\s\S]*?\n\}/.exec(board)[0];
  assert.doesNotMatch(paint, /strokeRect|stroke\(\)|studio\(c/, 'no navy edge, and no slate showing round it');
  assert.ok(THEMES.story.studio && THEMES.story.story && THEMES.story.mixable && THEMES.story.light);
});

// A studio video whose first and last pages are story pages, and a board page between.
const WORDS = 'one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen'.split(' ');
function storyTimeline() {
  const seg = {
    id: 's1', vo: WORDS.join(' '), duration: WORDS.length, words: WORDS.map((text, i) => ({ text, start: i, end: i + 0.8 })),
    scene: {
      id: 'sc',
      grid: { vertical: [1000, 1160], landscape: [1600, 730] },
      pages: [{ id: 'a', theme: 'story' }, { id: 'b' }, { id: 'c', theme: 'story' }],
      elements: {
        desk: { type: 'desk', page: 'a', width: 900, visible: true, pos: [500, 1000] },
        sam: { type: 'person', page: 'a', who: 'sam', size: 380, visible: true, pos: [260, 860] },
        cap: { type: 'caption', page: 'a', text: 'Monday, 09:14', pos: [300, 200] },
        say: { type: 'bubble', page: 'a', tag: 'Customer', text: 'Why so slow?', pos: [600, 450] },
        win: { type: 'windows', page: 'a', gate: true, visible: true, pos: [600, 650], items: [{ title: 'gateway', lines: [{ text: 'ok', color: 'green' }] }, { title: 'cache', lines: ['ok'] }] },
        bang: { type: 'soundword', page: 'a', text: 'PING!', pos: [700, 250] },
        chalk: { type: 'title', page: 'b', text: 'On the board', pos: [500, 300] },
        ana: { type: 'person', page: 'c', who: 'ana', size: 380, visible: true, pos: [500, 800] },
      },
    },
    beats: [
      { at: 'two', show: ['cap', 'say'], stagger: 0.5 },
      { at: 'four', show: ['win/0', 'bang'], look: { sam: 'worried' } },
      { at: 'six', show: 'win/1', look: { sam: { mood: 'pleased', pose: 'phone' } } },
      { at: 'eight', page: 'b', transition: 'slide' },
      { at: 'ten', show: 'chalk' },
      { at: 'thirteen', page: 'c' },
      { at: 'fifteen', look: { ana: 'pleased' }, sfx: 'success' },
    ],
  };
  const tl = buildTimeline({ id: 'v', colors: {} }, [seg], { tail: 1 });
  return { ...tl, theme: 'studio', brandChrome: true, phoneFit: true };
}

test('a story page is quiet (no chalk); the board between is heard; a beat\'s own sfx plays', () => {
  const tl = storyTimeline();
  const ev = sfxEvents(tl);
  const chalk = ev.filter((e) => e.role.startsWith('chalk.'));
  assert.deepEqual(chalk.map((e) => e.why), ['show chalk (title)'], 'only the board page\'s title is chalk');
  assert.ok(ev.some((e) => e.role === 'erase' && /page "c"/.test(e.why)), 'the board is wiped before the story comes back');
  assert.ok(ev.some((e) => e.role === 'success'), 'the story\'s own sfx: success');
  const { switches } = themeSpans(tl);
  assert.deepEqual(switches.map((s) => `${s.from}→${s.to}`), ['story→studio', 'studio→story']);
});

test('the desk is scenery: it does not count against pageMax', () => {
  const tl = storyTimeline();
  assert.ok(!tl.warnings?.some((w) => /page "a" has/.test(w)), 'page "a" has six elements, the desk not counted');
});

// --- in the browser --------------------------------------------------------------------------

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.woff2': 'font/woff2', '.svg': 'image/svg+xml' };

test('in the page: a story page in the studio frame, its people, looks and windows, and the switch to the board', async (t) => {
  let chromium;
  try { ({ chromium } = await import('playwright')); } catch { t.skip('no playwright'); return; }
  let browser;
  try { browser = await chromium.launch(); } catch { t.skip('no chromium'); return; }
  try {
    const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
    await page.route('http://shorts.local/**', async (route) => {
      const path = decodeURIComponent(new URL(route.request().url()).pathname).replace(/^\/+/, '');
      if (path === COMIC_ART_PATH) return route.fulfill({ status: 200, contentType: 'text/javascript', body: await comicArtModule() });
      const file = resolve(ROOT, path);
      if (!file.startsWith(ROOT + sep) || !existsSync(file)) return route.fulfill({ status: 404, body: '' });
      return route.fulfill({ status: 200, contentType: TYPES[extname(file)] || 'application/octet-stream', body: readFileSync(file) });
    });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto('http://shorts.local/scripts/shorts/page/index.html');
    await page.waitForFunction(() => window.shorts);
    await page.evaluate(([x]) => window.shorts.init(x, {}, 'vertical'), [storyTimeline()]);
    const at = (s, src) => page.evaluate(([x, code]) => { window.shorts.seek(x); return new Function(code)(); }, [s, src]);
    const storyLayer = "document.querySelector('.theme-layer.theme-story')";
    // the story layer: its people drawn as the comics' busts, recoloured and named; a panel clip
    const first = await at(1, `const L = ${storyLayer}; return { cast: [...L.querySelectorAll('[data-cast]')].map((g) => g.dataset.cast), name: L.querySelector('.cv-person-name').textContent, clip: L.querySelector('.cv-root').style.clipPath, studio: document.documentElement.classList.contains('studio') }`);
    assert.ok(first.cast.includes('sam'), 'Sam is drawn');
    assert.equal(first.name, 'Sam');
    assert.equal(first.clip, 'inset(0px)', 'the page\'s things stay inside the comic panel, the whole frame');
    assert.equal(first.studio, true, 'in the studio frame (captions, progress line)');
    // a look beat changes the mood, then the mood and the pose
    assert.match(await at(4.9, `return ${storyLayer}.querySelector('[data-cast="sam"]').closest('g').getAttribute('class')`), /cm-mood-worried/);
    assert.match(await at(6.9, `return ${storyLayer}.querySelector('[data-cast="sam"]').closest('g').getAttribute('class')`), /cm-mood-pleased cm-pose-phone/);
    // gated windows: the first shows on its beat, the second waits for its own
    const wins = await at(4.9, `return [...${storyLayer}.querySelectorAll('.cv-win')].map((w) => Number(w.style.opacity))`);
    assert.ok(wins[0] > 0.9 && wins[1] < 0.05, `windows ${wins}`);
    // the design checks see the story page: the desk is scenery, the rest are things
    const a = await page.evaluate(() => window.shorts.audit(6.6));
    assert.equal(a.page, 'a');
    assert.ok(!a.items.some((x) => x.id === 'desk'), 'the desk is not counted');
    assert.ok(a.items.some((x) => x.id === 'sam') && a.items.some((x) => x.id === 'win'));
    // on the board page: the board layer draws it, the story layer's copy of it stays hidden
    const board = await at(11.5, `return { story: getComputedStyle(${storyLayer}).display, chalk: [...document.querySelectorAll('.theme-layer.theme-studio [data-id="chalk"]')].map((n) => n.style.visibility) }`);
    assert.equal(board.story, 'none', 'the story layer is away while the board shows');
    assert.deepEqual(board.chalk, ['visible']);
    // mid-switch back to the story: both layers drawn, the story wiping in; the board's copy of page c hidden
    const back = storyTimeline().visuals[0].beats.find((b) => b.page === 'c').t;
    const mid = await at(back + 0.6, `const L = ${storyLayer}; return { mask: L.style.maskImage, ana: document.querySelector('.theme-layer.theme-studio [data-id="ana"]').style.visibility }`);
    assert.match(mid.mask, /linear-gradient/);
    assert.equal(mid.ana, 'hidden', 'a story page never shows in the board\'s look');
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
});
