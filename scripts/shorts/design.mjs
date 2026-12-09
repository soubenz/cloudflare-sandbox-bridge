/**
 * Design checks for board scenes (docs/shorts.md, "Design rules"): the measurable half of "one idea per
 * board, big and legible, with room round it". render.mjs samples the frame at moments after each beat
 * (canvas.js `audit`, in the browser) and turns what it saw into warnings here; `--check` prints them,
 * `--strict` fails on them. They run for every video in the studio (`theme: studio`), and for any other
 * video that sets `design: true`.
 *
 *   elements  at most DESIGN.maxElements things on a board at once (a page title, a node, a list of
 *             chips, a stack ... each counts one; arrows, packets, brackets and the terminal don't)
 *   text      every word drawn at DESIGN.minText[format] px or more (the frame's own pixels: 40 on a
 *             1080-wide phone frame, 34 in landscape), terminal text included
 *   margin    nothing closer to the board's edge than DESIGN.margin of its width (left, right) or its
 *             height (top, bottom). In the studio the board is the whole frame (the slate is the one
 *             background), and things also keep DESIGN.clear px off the header and the captions
 *             (the stage's top and bottom edges)
 *   apps      in the studio's vertical frame, nothing on the board and not the terminal's monitor
 *             outside TIKTOK.safe (studio.js): the app's top bar, action rail and caption block lie
 *             over the rest
 *
 * No DOM here: the tests feed it samples directly.
 */

import { FRAME_MARGIN, TIKTOK } from './page/themes/studio.js';

export const DESIGN = { maxElements: 5, minText: { vertical: 40, landscape: 34 }, margin: FRAME_MARGIN, clear: 24, appSafe: TIKTOK.safe };

/** Whether a video gets the design checks: the studio always, any other theme with `design: true`. */
export function designApplies(video) {
  return video.design ?? video.theme === 'studio';
}

/**
 * Moments to look at the board: 1.6 s after each beat (once things have landed) and just before each
 * page break, inside the scene's time and before the end card. Rounded to 0.05 s, sorted, unique.
 */
export function sampleTimes(timeline, { after = 1.6 } = {}) {
  const until = timeline.endCard ? timeline.endCard.at : timeline.duration;
  const out = new Set();
  for (const v of timeline.visuals) {
    if (v.type !== 'canvas') continue;
    const end = Math.min(v.end, until);
    const beats = (v.beats || []).map((b) => b.t).sort((a, b) => a - b);
    const breaks = (v.beats || []).filter((b) => b.page != null).map((b) => b.t);
    for (const t of beats) out.add(t + after);
    for (const t of [...breaks, end]) out.add(t - 0.15);
    for (const t of [...out]) if (t < v.start + 0.3 || t >= end) out.delete(t);
  }
  return [...out].map((t) => Math.round(t * 20) / 20).filter((t, i, a) => a.indexOf(t) === i).sort((a, b) => a - b);
}

const r1 = (x) => Math.round(x);
/** An element's name in a warning: page titles are canvas.js's `__title_<page>`. */
const named = (id) => (/^__title_/.test(id) ? `the title of page "${id.slice(8)}"` : `"${id}"`);

/**
 * Warnings from what the frame showed at each sampled moment ([{ t, docked, dock, page, turning, board, stage,
 * items: [{ id, kind, rect, vis }], texts: [{ id, px, text, term }] }], canvas.js `audit`). One warning
 * per page (too many things) or per element (small text, too near the edge), naming its worst moment.
 */
export function designWarnings(samples, format, rules = DESIGN) {
  const out = [];
  const minText = rules.minText[format] ?? rules.minText.vertical;
  const crowded = new Map(); // page -> { n, t, ids }
  const small = new Map(); // id -> { px, t, text }
  const tight = new Map(); // id -> { gap, need, side, t }
  const chrome = new Map(); // id -> { gap, need, side, t }
  const apps = new Map(); // id -> { over, side, t }
  const appSafe = format === 'vertical' ? rules.appSafe : null;
  for (const s of samples) {
    if (!s || s.turning) continue;
    const settled = s.dock == null ? !s.docked : s.dock < 0.01;
    const away = s.dock == null ? s.docked : s.dock > 0.99;
    if (!settled && !away) continue; // mid-switch between the board and the terminal
    // While the board is docked (or gone), only the terminal's words are the subject.
    for (const x of s.texts || []) {
      if (Boolean(x.term) !== away) continue;
      if (x.px + 0.5 >= minText) continue;
      const key = x.id || '(unnamed)';
      if (!small.has(key) || x.px < small.get(key).px) small.set(key, { px: x.px, t: s.t, text: x.text });
    }
    // The apps' safe area (vertical studio): the board's things while it shows, and the terminal's monitor.
    if (appSafe && s.stage) {
      const things = settled ? (s.items || []).filter((it) => it.vis >= 0.3).map((it) => [it.id, it.rect]) : [];
      if (s.monitor) things.push(['the terminal', s.monitor]);
      for (const [id, R] of things) {
        const A = appSafe;
        for (const [side, over] of [['top', A.y - R.y], ['right', R.x + R.w - (A.x + A.w)], ['bottom', R.y + R.h - (A.y + A.h)], ['left', A.x - R.x]]) {
          if (over <= 1) continue;
          const prev = apps.get(id);
          if (!prev || over > prev.over) apps.set(id, { over, side, t: s.t });
        }
      }
    }
    if (!settled) continue;
    const items = (s.items || []).filter((it) => it.vis >= 0.3);
    const page = s.page ?? '(scene)';
    if (items.length > rules.maxElements && (!crowded.has(page) || items.length > crowded.get(page).n)) crowded.set(page, { n: items.length, t: s.t, ids: items.map((it) => it.id) });
    const B = s.board;
    const mx = rules.margin * B.w;
    const my = rules.margin * B.h;
    for (const it of items) {
      const R = it.rect;
      const gaps = [['left', R.x - B.x, mx], ['right', B.x + B.w - (R.x + R.w), mx], ['top', R.y - B.y, my], ['bottom', B.y + B.h - (R.y + R.h), my]];
      for (const [side, gap, need] of gaps) {
        if (gap + 1 >= need) continue;
        const prev = tight.get(it.id);
        if (!prev || gap - need < prev.gap - prev.need) tight.set(it.id, { gap, need, side, t: s.t });
      }
      // the header and the captions lie on the board in the studio: keep off them too
      if (!s.stage) continue;
      const need = rules.clear ?? 0;
      for (const [side, gap] of [['header', R.y - s.stage.y], ['captions', s.stage.y + s.stage.h - (R.y + R.h)]]) {
        if (gap + 1 >= need) continue;
        const prev = chrome.get(it.id);
        if (!prev || gap - need < prev.gap - prev.need) chrome.set(it.id, { gap, need, side, t: s.t });
      }
    }
  }
  for (const [page, c] of crowded) out.push(`${format}: page "${page}" shows ${c.n} things at once at ${c.t.toFixed(1)} s (${c.ids.map((id) => (/^__title_/.test(id) ? 'its title' : id)).join(', ')}), over ${rules.maxElements}: one idea per board, so split it with another page or drop what isn't the point`);
  for (const [id, x] of small) out.push(`${format}: ${named(id)} draws text at ${r1(x.px)} px ("${x.text}") at ${x.t.toFixed(1)} s, under ${minText} px: make it bigger (size, scale or labelSize)`);
  for (const [id, x] of tight) out.push(`${format}: ${named(id)} comes within ${r1(Math.max(0, x.gap))} px of the board's ${x.side} edge at ${x.t.toFixed(1)} s; keep ${r1(x.need)} px (${Math.round(rules.margin * 100)} %) clear`);
  for (const [id, x] of apps) out.push(`${format}: ${id === 'the terminal' ? 'the terminal' : named(id)} runs ${r1(x.over)} px under ${TIKTOK.zones[x.side]} at ${x.t.toFixed(1)} s; keep everything inside x ${TIKTOK.safe.x}-${TIKTOK.safe.x + TIKTOK.safe.w}, y ${TIKTOK.safe.y}-${TIKTOK.safe.y + TIKTOK.safe.h} in the vertical frame`);
  for (const [id, x] of chrome) out.push(`${format}: ${named(id)} ${x.gap < 0 ? 'runs under' : 'comes within ' + r1(x.gap) + ' px of'} the ${x.side} at ${x.t.toFixed(1)} s; keep ${r1(x.need)} px clear of it`);
  return out;
}
