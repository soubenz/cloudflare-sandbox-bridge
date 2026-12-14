#!/usr/bin/env node
/**
 * The channel's sound effects (docs/shorts.md, "Sound effects"): one small kit of sounds, the same for
 * every video (sfx-kit.json), placed automatically on the timeline's beats and mixed under the voice.
 *
 * The sounds are Epidemic Sound tracks, fetched through the Higgsfield MCP tool
 * `download_sound_effect`. Its licence: one download covers one track in one video, and every new
 * video and every new version delivered to the owner (a draft or the final) needs a fresh download;
 * never reuse a previous video's link or file. So the repository holds only the kit (sound ids and
 * how each is trimmed and levelled), never audio or signed URLs, and a render takes a folder of
 * files downloaded for this one delivery (`--sfx <dir>`), with a delivery.json saying what for.
 *
 *   node scripts/shorts/sfx.mjs plan <short.yaml> [--video <id>] [--delivery <name>] [--from s --to s]
 *        which sounds this video (or excerpt) uses, the folder to save them in, and the commands
 *   node scripts/shorts/sfx.mjs save <dir> <sound> '<signed url>'
 *        fetch one freshly downloaded sound into the delivery folder and record it (not the URL)
 *   node scripts/shorts/sfx.mjs events <short.yaml> [--video <id>]
 *        print the sound effects the beats call for, with times and reasons (no audio)
 *   node scripts/shorts/sfx.mjs plan --audition [--delivery <name>]
 *        a delivery folder for the sound sheet (every sound; the sheet is a delivery of its own)
 *   node scripts/shorts/sfx.mjs audition <dir> <out.mp3|wav>
 *        a sound sheet: every role once, at its kit level, with a silent gap between them
 *
 * render.mjs and finish.mjs take `--sfx <dir>`; without it nothing here runs and their output is
 * what it was before the kit existed.
 */
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse as parseYaml } from 'yaml';
import { pageThemes, THEMES } from './page/themes/index.js';

const HERE = dirname(fileURLToPath(import.meta.url));
export const KIT_FILE = join(HERE, 'sfx-kit.json');
export const SFX_CACHE = join(HERE, '.cache', 'sfx');
export const RATE = 48000;

/** Every role the beats can call for, in the order the sound sheet plays them. */
export const ROLES = ['intro', 'chalk.write', 'chalk.draw', 'chalk.tap', 'chalk.scribble', 'erase', 'monitor.on', 'typing', 'fail', 'success', 'monitor.off', 'outro'];

/** Element types by the sound their entrance makes. Anything else is drawn. */
const WRITTEN = new Set(['title', 'kicker', 'text', 'count', 'chip', 'bubble', 'list', 'card', 'chat', 'panel']);
const TAPPED = new Set(['stamp', 'dot', 'dots', 'packet']);
/** Element types the canvas writes on letter by letter (canvas.js WRITE_KINDS): their write-on time grows with the text. */
const WRITE_ON = new Set(['title', 'kicker', 'text', 'count']);
/** Meaning colours (brand.js): red is failure only, green the new or working thing. */
const FAIL_COLORS = new Set(['bad', 'red', 'fail', 'error']);
const PASS_COLORS = new Set(['good', 'ok', 'pass', 'success']);
/** Terminal and card highlights in green mark a run or check that passed. */
const PASS_MARKS = new Set([...PASS_COLORS, 'new', 'green']);

const asList = (x) => (x == null ? [] : Array.isArray(x) ? x : [x]);
const dbToGain = (db) => 10 ** (db / 20);

// ---------------------------------------------------------------- the kit

/** What is wrong with a kit manifest (an empty list when nothing is). */
export function kitProblems(kit) {
  const out = [];
  if (!kit || typeof kit !== 'object') return ['the kit is not an object'];
  const sounds = kit.sounds || {};
  const roles = kit.roles || {};
  for (const [name, s] of Object.entries(sounds)) {
    if (!/^[a-z][a-z0-9-]*$/.test(name)) out.push(`sound "${name}": name it in lower case with dashes (it is the file name)`);
    if (!/^epidemic_sound:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(s?.id || '')) out.push(`sound "${name}": id must be an epidemic_sound:<uuid> from search_sound_effects`);
    if (!s?.title) out.push(`sound "${name}": no title`);
    if (s?.url || s?.file) out.push(`sound "${name}": the kit holds ids only, never a URL or a file`);
  }
  for (const r of ROLES) if (!roles[r]) out.push(`role "${r}" has no sound`);
  for (const [r, v] of Object.entries(roles)) {
    if (!ROLES.includes(r)) out.push(`role "${r}" is not one of ${ROLES.join(', ')}`);
    if (!sounds[v?.sound]) out.push(`role "${r}": sound "${v?.sound}" is not in \`sounds\``);
    if (typeof v?.lufs !== 'number' || v.lufs > -18 || v.lufs < -45) out.push(`role "${r}": lufs must be a level well under the voice (-45 to -18), not ${v?.lufs}`);
    if (!Array.isArray(v?.offsets) || !v.offsets.length || v.offsets.some((o) => typeof o !== 'number' || o < 0)) out.push(`role "${r}": offsets must be a list of start times in the sound (seconds)`);
    if (!(v?.length > 0)) out.push(`role "${r}": length must be seconds`);
  }
  if (!(kit.duck?.db >= 0)) out.push('duck.db must be the extra dB the effects drop while the voice speaks');
  return out;
}

export function loadKit(file = KIT_FILE) {
  const kit = JSON.parse(readFileSync(file, 'utf8'));
  const bad = kitProblems(kit);
  if (bad.length) throw new Error(`${file}: ${bad.join('; ')}`);
  return kit;
}

// ---------------------------------------------------------------- a video's own extra sounds

/** The role name of a video's own sound `name` (yaml `sounds:`), placed by a beat's `sound: name`. */
export const extraRole = (name) => `sound.${name}`;

/**
 * What is wrong with a video's own extra sounds (yaml `sounds: { name: { id, title, lufs, length,
 * offset, fadeIn, fadeOut, filter } }`), placed on top of the kit by a beat's `sound: name`. Each is
 * an Epidemic Sound id downloaded fresh per delivery like the kit's sounds.
 */
export function extraProblems(sounds, kit) {
  if (sounds == null) return [];
  if (typeof sounds !== 'object' || Array.isArray(sounds)) return ['sounds: a map of { name: { id, title, lufs, length } }'];
  const out = [];
  for (const [name, x] of Object.entries(sounds)) {
    const where = `sounds.${name}`;
    if (!/^[a-z][a-z0-9-]*$/.test(name)) out.push(`${where}: name it in lower case with dashes (it is the file name)`);
    if (kit?.sounds?.[name]) out.push(`${where}: "${name}" is a kit sound; give the extra sound another name`);
    if (!/^epidemic_sound:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(x?.id || '')) out.push(`${where}: id must be an epidemic_sound:<uuid> from search_sound_effects`);
    if (!x?.title) out.push(`${where}: no title`);
    if (x?.url || x?.file) out.push(`${where}: ids only, never a URL or a file`);
    if (typeof x?.lufs !== 'number' || x.lufs > -18 || x.lufs < -45) out.push(`${where}: lufs must be a level well under the voice (-45 to -18), not ${x?.lufs}`);
    if (!(x?.length > 0)) out.push(`${where}: length must be seconds`);
    if (x?.offset != null && !(x.offset >= 0)) out.push(`${where}: offset must be seconds into the sound`);
  }
  return out;
}

/** The kit with a video's extra sounds added as sounds and roles (`sound.<name>`). */
export function withExtras(kit, sounds) {
  if (!sounds || !Object.keys(sounds).length) return kit;
  const bad = extraProblems(sounds, kit);
  if (bad.length) throw new Error(bad.join('; '));
  const out = { ...kit, sounds: { ...kit.sounds }, roles: { ...kit.roles } };
  for (const [name, x] of Object.entries(sounds)) {
    out.sounds[name] = { id: x.id, title: x.title, ...(x.filter ? { filter: x.filter } : {}) };
    out.roles[extraRole(name)] = { sound: name, lufs: x.lufs, offsets: [x.offset ?? 0], length: x.length, fadeIn: x.fadeIn ?? 0.3, fadeOut: x.fadeOut ?? 0.8, ...(x.peak != null ? { peak: x.peak } : {}) };
  }
  return out;
}

/** Throws when a timeline's extra sounds are malformed or a beat's `sound:` names one it does not declare. */
export function checkExtras(timeline, kit = loadKit()) {
  const sounds = timeline.sounds || {};
  const bad = extraProblems(timeline.sounds, kit);
  for (const v of timeline.visuals || []) {
    for (const b of v.beats || []) {
      for (const n of asList(b.sound)) if (!Object.hasOwn(sounds, n)) bad.push(`segment "${b.segment}": sound: ${n} is not in the video's \`sounds\` (${Object.keys(sounds).join(', ') || 'none'})`);
    }
  }
  if (bad.length) throw new Error(bad.join('; '));
}

// ---------------------------------------------------------------- beats -> sound effects

/** The role an element's entrance calls for. */
export function entranceRole(el) {
  if (!el) return null;
  if (el.type === 'text' && String(el.text || '').trim().length <= 2) return 'chalk.tap'; // a "?" or "×2": a mark, not words
  if (TAPPED.has(el.type)) return 'chalk.tap';
  if (WRITTEN.has(el.type)) return 'chalk.write';
  return 'chalk.draw';
}

/** How long an element takes to appear (canvas.js: write-on grows with the text; everything else `enter`). */
function entranceSeconds(el, enter) {
  if (WRITE_ON.has(el?.type)) return Math.min(1.6, Math.max(enter, String(el.text || '').length * 0.03));
  return enter;
}

/** When a terminal prints the first (or last) line its highlight matches: outputStart + line * lineGap. */
function highlightLineTime(term, hl, times, which) {
  const lines = String(term.output || '').replace(/\n$/, '').split('\n');
  const hits = lines.map((l, i) => (hl.match && l.includes(hl.match) ? i : -1)).filter((i) => i >= 0);
  if (!hits.length) return which === 'first' ? times.outputStart : times.outputEnd;
  const i = which === 'first' ? hits[0] : hits[hits.length - 1];
  return times.outputStart + i * times.lineGap;
}

/**
 * The sound effects a timeline's beats call for: [{ t, role, dur, why }], sorted by time. Pure.
 *
 * - a word written on (title, text, chip, bubble, list, card): chalk.write, for its write-on time
 * - a shape drawn (box, stack, node, icon, arrow, bar, figure): chalk.draw; a stamp, dot or "?": chalk.tap
 * - scribble and strike: chalk.scribble; a page turned with `erase` (the default): erase, then the
 *   new page's own `visible` things are drawn on
 * - the board giving way to the terminal: monitor.on (as the monitor pops up); and back: monitor.off
 * - `run`: typing for the typing span
 * - red (failure only): a red highlight's first line printing, something shown or turned red, a
 *   packet dropped: fail; green: a green highlight's last line (the run that passed): success
 * - the hook title (the first page's title): intro, in place of its chalk; the end card: outro
 *
 * A beat's `sfx: false` silences it; `sfx: <role>` (or a list) replaces what it would get. A beat's
 * `sound: <name>` adds the video's own extra sound `name` (yaml `sounds:`) on top, whatever the surface.
 * Under an opening shot (`timeline.opener`) the board is not seen, so it is not heard: only the intro
 * and extra sounds play before the cut.
 */
export function sfxEvents(timeline) {
  const pace = timeline.pace || {};
  const enter = pace.enter ?? 0.7;
  const pageT = pace.pageTransition ?? 0.6;
  const out = [];
  const add = (t, role, dur, why, segment) => out.push({ t: Number(t.toFixed(3)), role, dur: dur == null ? null : Number(dur.toFixed(3)), why, segment });
  let introDone = false;
  timeline.visuals.forEach((v, vi) => {
    if (v.type !== 'canvas') return;
    const els = v.scene?.elements || {};
    const pages = v.scene?.pages || [];
    const firstPage = pages[0]?.id ?? null;
    // The hook title: a title on the first page that is there from the start gets the intro sting.
    if (vi === 0 && !introDone) {
      const hook = Object.entries(els).find(([, el]) => el.type === 'title' && el.visible && (el.page ?? null) === firstPage);
      if (hook) { add(v.start, 'intro', null, `hook title "${hook[1].text}"`, v.segment); introDone = true; }
    }
    // Where the surface is (board or terminal) at each moment, to sound its switches and to keep the
    // board quiet while the terminal covers it.
    const pageSurfaces = pages.some((pg) => pg.surface);
    const layoutOf = (pg) => ((pages.find((p) => p.id === pg)?.surface || 'board') === 'terminal' ? 'split' : 'canvas');
    // A story page (themes/index.js `story`) is a comic, not chalk: its things come in without the kit's
    // chalk; a beat's own `sfx:` (or `sound:`) still plays there.
    const { map: themeMap, fallback } = pageThemes(v, timeline.theme || 'navy');
    const quiet = (pg) => Boolean(THEMES[pg == null ? fallback : themeMap[pg] || fallback]?.story);
    let layout = pageSurfaces ? layoutOf(firstPage) : v.scene?.layout || 'canvas';
    const beats = [...(v.beats || [])].sort((a, b) => a.t - b.t);
    let curPage = firstPage;
    for (const b of beats) {
      const t = b.t;
      const seg = b.segment;
      if (b.page != null) curPage = b.page;
      let next = layout;
      if (b.page != null && pageSurfaces) next = layoutOf(b.page);
      if (b.layout) next = b.layout;
      const switched = next !== layout ? next : null;
      layout = next;
      for (const n of asList(b.sound)) add(t, extraRole(n), null, `sound: ${n} on the beat at "${b.at ?? 'start'}"`, seg);
      if (b.sfx === false) continue;
      if (b.sfx != null) {
        for (const r of asList(b.sfx)) {
          if (!ROLES.includes(r)) throw new Error(`segment "${seg}": sfx: ${JSON.stringify(r)} is not a sound role (${ROLES.join(', ')}, or false)`);
          add(t, r, null, `sfx: ${r} on the beat at "${b.at ?? 'start'}"`, seg);
        }
        continue;
      }
      if (switched === 'split') add(t + 0.25, 'monitor.on', null, 'the terminal comes up', seg);
      if (switched === 'canvas') add(t, 'monitor.off', null, 'back to the board', seg);
      const onBoard = layout === 'canvas';
      if (b.page != null && (b.transition || 'erase') === 'erase') add(t, 'erase', pageT + 0.15, `page "${b.page}" wiped`, seg);
      if (b.page != null && onBoard && !quiet(b.page)) {
        // Things on the new page marked `visible` are drawn as it opens (canvas.js pageOpens).
        const pg = pages.find((p) => p.id === b.page);
        const shown = Object.values(els).filter((el) => el.visible && el.page === b.page && el.type !== 'terminal');
        const role = pg?.title || shown.some((el) => entranceRole(el) === 'chalk.write') ? 'chalk.write' : shown.length ? 'chalk.draw' : null;
        if (role) add(t + pageT * 0.55, role, enter, `page "${b.page}" drawn`, seg);
      }
      // Back from the terminal: the monitor closes first (0.35 s), then the board's things are heard.
      const after = switched === 'canvas' ? 0.35 : 0;
      asList(b.show).forEach((id, k) => {
        const el = els[id];
        if (!el || el.type === 'terminal' || !onBoard || quiet(curPage)) return;
        const at = t + after + k * (b.stagger || 0);
        add(at, entranceRole(el), entranceSeconds(el, enter), `show ${id} (${el.type})`, seg);
        if (FAIL_COLORS.has(el.color)) add(at, 'fail', null, `${id} shown in red`, seg);
      });
      if (onBoard && (asList(b.scribble).length || asList(b.strike).length)) add(t, 'chalk.scribble', 0.7, `scribble ${[...asList(b.scribble), ...asList(b.strike)].join(', ')}`, seg);
      if (b.run && b.times) add(b.times.typeStart, 'typing', b.times.typeEnd - b.times.typeStart, `${b.run} typed`, seg);
      for (const m of asList(b.mark)) {
        for (const [id, el] of Object.entries(els)) {
          const hl = (el.highlight || []).find((h) => h.id === m);
          if (!hl) continue;
          const isTerm = el.type === 'terminal';
          const times = isTerm ? beats.filter((x) => x.run === id && x.times && x.t <= t + 1e-6).pop()?.times : null;
          if (FAIL_COLORS.has(hl.color)) add(times ? Math.max(t, highlightLineTime(el, hl, times, 'first')) : t, 'fail', null, `${m} highlighted red`, seg);
          else if (PASS_MARKS.has(hl.color)) add(times ? Math.max(t, highlightLineTime(el, hl, times, 'last')) : t, 'success', null, `${m} highlighted green`, seg);
        }
      }
      for (const [id, c] of Object.entries(b.color || {})) {
        if (FAIL_COLORS.has(c)) add(t, 'fail', null, `${id} turns red`, seg);
        else if (PASS_COLORS.has(c)) add(t, 'success', null, `${id} turns green`, seg);
      }
      if (asList(b.drop).length) add(t, 'fail', null, `${asList(b.drop).join(', ')} dropped (nothing found)`, seg);
    }
  });
  if (timeline.endCard) add(timeline.endCard.at, 'outro', null, 'end card', null);
  const cut = timeline.opener?.seconds ?? 0;
  return out.filter((e) => e.t >= cut || e.role === 'intro' || e.role.startsWith('sound.')).sort((a, b) => a.t - b.t || ROLES.indexOf(a.role) - ROLES.indexOf(b.role));
}

/**
 * The events as they will sound: one role's events that overlap or nearly touch become one; a role
 * with `spacing` drops a repeat that comes too soon; each event gets its sound, a start offset in it
 * (cycled through the role's `offsets`, so repeats don't sound the same) and a length.
 */
export function placeEvents(events, kit) {
  const byRole = new Map();
  for (const e of events) byRole.set(e.role, [...(byRole.get(e.role) || []), e]);
  const out = [];
  for (const [role, list] of byRole) {
    const R = kit.roles[role];
    const merged = [];
    for (const e of list) {
      const len = Math.min(R.max ?? R.length, Math.max(R.min ?? 0, e.dur ?? R.length));
      const last = merged[merged.length - 1];
      if (last && e.t <= last.t + last.length + (R.join ?? 0.15)) {
        last.length = Math.min(R.max ?? R.length, Math.max(last.length, e.t + len - last.t));
        last.why.push(e.why);
        continue;
      }
      if (last && R.spacing && e.t - last.t < R.spacing) continue;
      merged.push({ t: e.t, role, length: len, why: [e.why], segment: e.segment });
    }
    merged.forEach((m, k) => out.push({ ...m, sound: R.sound, offset: R.offsets[k % R.offsets.length], lufs: R.lufs }));
  }
  return out.sort((a, b) => a.t - b.t);
}

/** The sounds (kit names) a list of placed events needs. */
export const soundsNeeded = (placed) => [...new Set(placed.map((p) => p.sound))].sort();

/** The events that sound within [from, to) seconds: the ones that start before `to` and end after `from`. */
export const eventsInSpan = (placed, from, to) => placed.filter((p) => p.t < to && p.t + p.length > from);

// ---------------------------------------------------------------- loudness (ITU-R BS.1770, mono, 48 kHz)

/** K-weighting: the BS.1770 shelf and high-pass at 48 kHz. */
export function kWeight(x) {
  const stages = [
    [[1.53512485958697, -2.69169618940638, 1.19839281085285], [-1.69065929318241, 0.73248077421585]],
    [[1, -2, 1], [-1.99004745483398, 0.99007225036621]],
  ];
  let y = x;
  for (const [[b0, b1, b2], [a1, a2]] of stages) {
    const o = new Float32Array(y.length);
    let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
    for (let i = 0; i < y.length; i++) {
      const v = b0 * y[i] + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
      x2 = x1; x1 = y[i]; y2 = y1; y1 = v;
      o[i] = v;
    }
    y = o;
  }
  return y;
}

/** Loudness (LUFS) of a mono signal: 400 ms blocks (100 ms hop), absolute gate -70, relative gate -10. */
export function loudness(x, rate = RATE) {
  const k = kWeight(x);
  const n = Math.round(0.4 * rate);
  const hop = Math.round(0.1 * rate);
  const blocks = [];
  if (k.length < n) {
    let e = 0;
    for (const v of k) e += v * v;
    blocks.push(e / Math.max(1, k.length));
  } else {
    for (let s = 0; s + n <= k.length; s += hop) {
      let e = 0;
      for (let i = s; i < s + n; i++) e += k[i] * k[i];
      blocks.push(e / n);
    }
  }
  const L = (ms) => -0.691 + 10 * Math.log10(ms + 1e-20);
  const abs = blocks.filter((b) => L(b) > -70);
  if (!abs.length) return -Infinity;
  const rel = L(abs.reduce((a, b) => a + b, 0) / abs.length) - 10;
  const gated = abs.filter((b) => L(b) > rel);
  return L(gated.reduce((a, b) => a + b, 0) / gated.length);
}

/** The loudest 400 ms (momentary loudness) of a mono signal, LUFS. */
export function maxMomentary(x, rate = RATE) {
  const k = kWeight(x);
  const n = Math.round(0.4 * rate);
  const hop = Math.round(0.1 * rate);
  let best = 0;
  for (let s = 0; s + n <= k.length; s += hop) {
    let e = 0;
    for (let i = s; i < s + n; i++) e += k[i] * k[i];
    best = Math.max(best, e / n);
  }
  return -0.691 + 10 * Math.log10(best + 1e-20);
}

// ---------------------------------------------------------------- audio

/** A sound file decoded to mono float samples at 48 kHz, through the kit's `filter` (ffmpeg -af) if it has one. */
export function decode(file, filter) {
  const af = ['aresample=48000', filter].filter(Boolean).join(',');
  const r = spawnSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-i', file, '-ac', '1', '-af', af, '-f', 'f32le', '-'], { maxBuffer: 1 << 30 });
  if (r.status !== 0) throw new Error(`ffmpeg could not decode ${file}: ${String(r.stderr).slice(-300)}`);
  return new Float32Array(r.stdout.buffer.slice(r.stdout.byteOffset, r.stdout.byteOffset + r.stdout.length));
}

/** One event's samples: the sound from `offset` for `length` s, with the role's fades. */
function cut(src, R, offset, length, rate = RATE) {
  const a = Math.round(offset * rate);
  const n = Math.max(0, Math.min(Math.round(length * rate), src.length - a));
  const out = new Float32Array(n);
  out.set(src.subarray(a, a + n));
  const fi = Math.min(n, Math.round((R.fadeIn ?? 0.01) * rate));
  const fo = Math.min(n, Math.round((R.fadeOut ?? 0.08) * rate));
  for (let i = 0; i < fi; i++) out[i] *= i / fi;
  for (let i = 0; i < fo; i++) out[n - 1 - i] *= i / fo;
  return out;
}

/**
 * Each role's gain (dB) to bring it to its kit level: its sound is measured over the stretches the
 * role plays (each offset, for the role's length), and set to `lufs` against a voice at `kit.voiceLufs`.
 */
export function roleGains(kit, decoded, rate = RATE) {
  const gains = {};
  for (const [role, R] of Object.entries(kit.roles)) {
    const src = decoded[R.sound];
    if (!src) continue;
    const parts = R.offsets.map((o) => cut(src, R, o, R.length, rate));
    const joined = new Float32Array(parts.reduce((n, p) => n + p.length, 0));
    let at = 0;
    for (const p of parts) { joined.set(p, at); at += p.length; }
    const L = loudness(joined, rate);
    if (!Number.isFinite(L)) throw new Error(`role "${role}": sound "${R.sound}" is silent at its offsets`);
    gains[role] = R.lufs - L;
  }
  return gains;
}

/**
 * How far the effects are turned down at each sample while the voice speaks: 1 in silence, down to
 * -duck.db dB under speech, with a quick attack and a slow release (a 10 ms envelope of the narration).
 */
export function duckGain(voice, duck, rate = RATE) {
  const out = new Float32Array(voice.length).fill(1);
  if (!duck?.db) return out;
  const win = Math.round(0.01 * rate);
  const blocks = Math.ceil(voice.length / win);
  const env = new Float32Array(blocks);
  let peak = 0;
  for (let b = 0; b < blocks; b++) {
    let e = 0;
    const a = b * win;
    const z = Math.min(voice.length, a + win);
    for (let i = a; i < z; i++) e += voice[i] * voice[i];
    env[b] = Math.sqrt(e / Math.max(1, z - a));
    peak = Math.max(peak, env[b]);
  }
  const thr = peak * dbToGain(duck.threshold ?? -30);
  const floor = dbToGain(-duck.db);
  const up = 1 - Math.exp(-0.01 / (duck.attack ?? 0.05));
  const down = 1 - Math.exp(-0.01 / (duck.release ?? 0.35));
  let g = 1;
  for (let b = 0; b < blocks; b++) {
    const want = env[b] > thr ? floor : 1;
    g += (want - g) * (want < g ? up : down);
    out.fill(g, b * win, Math.min(voice.length, (b + 1) * win));
  }
  return out;
}

/**
 * The effects bed for [from, from + length) seconds of the video, mono at 48 kHz, levelled so that
 * against the voice at `voiceLufs` (the narration's loudness in the same signal) each event plays at
 * its role's kit level (measured over the event itself), and ducked under the voice (`voice`: the narration for the same span). An event that starts
 * before `from` plays from the right point inside it.
 */
export function renderBed(placed, decoded, gains, { from = 0, length, voiceLufs, kit, voice = null, rate = RATE }) {
  const n = Math.round(length * rate);
  const bed = new Float32Array(n);
  const shift = voiceLufs - kit.voiceLufs;
  for (const p of eventsInSpan(placed, from, from + length)) {
    const src = decoded[p.sound];
    if (!src) throw new Error(`no audio for sound "${p.sound}" (role ${p.role})`);
    const R = kit.roles[p.role];
    const piece = levelled(cut(src, R, p.offset, p.length, rate), R, gains[p.role], kit, rate);
    const g = dbToGain(shift);
    const at = Math.round((p.t - from) * rate);
    for (let i = Math.max(0, -at); i < piece.length && at + i < n; i++) bed[at + i] += piece[i] * g;
  }
  if (voice) {
    const d = duckGain(voice, kit.duck, rate);
    for (let i = 0; i < n; i++) bed[i] *= d[i] ?? 1;
  }
  // Overlapping events can add up: the whole bed keeps under its own ceiling too.
  return limit(bed, dbToGain((kit.bedPeak ?? -9) + shift), rate);
}

/**
 * One event at its role's level (against the voice at kit.voiceLufs): set to `lufs` over the event
 * itself (a stretch of a take can be quieter than another), within `spread` dB of the role's usual
 * gain so a near-silent stretch is not pumped up; and its clicks (a chalk tap, a key, the duster
 * landing) held under the role's (or the kit's) `peak`, so nothing pokes out of the voice; what the
 * limiter takes off the level is given back, up to 10 dB, limiting again.
 */
function levelled(piece, R, roleGain, kit, rate = RATE) {
  const spread = R.spread ?? 6;
  const ceiling = dbToGain(R.peak ?? kit.peak ?? -12);
  const own = loudness(piece, rate);
  const first = Number.isFinite(own) ? Math.min(roleGain + spread, Math.max(roleGain - spread, R.lufs - own)) : roleGain;
  let x = limit(piece.map((v) => v * dbToGain(first)), ceiling, rate);
  // The limiter takes some level off a clicky sound: give it back (at most 10 dB), limiting again.
  let back = 0;
  for (let round = 0; round < 4; round++) {
    const step = Math.min(10 - back, R.lufs - loudness(x, rate));
    if (!(step > 0.2)) break;
    back += step;
    x = limit(x.map((v) => v * dbToGain(step)), ceiling, rate);
  }
  return x;
}

/** A peak limiter with instant attack and a short release: no sample of the result passes `ceiling`. */
export function limit(x, ceiling, rate = RATE, release = 0.06) {
  const r = Math.exp(-1 / (release * rate));
  const out = new Float32Array(x.length);
  let e = 0;
  for (let i = 0; i < x.length; i++) {
    const a = Math.abs(x[i]);
    e = a > e ? a : e * r;
    out[i] = e > ceiling ? (x[i] * ceiling) / e : x[i];
  }
  return out;
}

/** The narration with the bed under it; where the sum would pass `ceiling`, only the bed gives way. */
export function mixUnder(voice, bed, ceiling = 0.98) {
  if (!bed) return voice;
  const out = new Float32Array(voice.length);
  for (let i = 0; i < voice.length; i++) {
    const v = voice[i];
    let s = v + (bed[i] || 0);
    if (s > ceiling) s = Math.max(v, ceiling);
    else if (s < -ceiling) s = Math.min(v, -ceiling);
    out[i] = s;
  }
  return out;
}

// ---------------------------------------------------------------- a delivery's files

/**
 * The delivery folder (`--sfx <dir>`): delivery.json says which video and which delivery the files
 * were downloaded for, and `<sound>.mp3` per sound. Refuses a folder for another video, a sound
 * missing, or a file that is not the one recorded (an id the kit no longer uses). Returns
 * { delivery, files: { sound: path } }.
 */
export function checkDelivery(dir, kit, videoId, needed) {
  const mf = join(dir, 'delivery.json');
  if (!existsSync(mf)) throw new Error(`--sfx ${dir}: no delivery.json. Make the folder with \`node scripts/shorts/sfx.mjs plan <short.yaml> --video ${videoId}\` and download each sound into it (docs/shorts.md, "Sound effects")`);
  const d = JSON.parse(readFileSync(mf, 'utf8'));
  if (d.video !== videoId) throw new Error(`--sfx ${dir} was downloaded for video "${d.video}", not "${videoId}": every video needs its own download`);
  const files = {};
  const missing = [];
  for (const s of needed) {
    const f = join(dir, `${s}.mp3`);
    const rec = d.sounds?.[s];
    if (!existsSync(f) || !rec?.downloadedAt) { missing.push(`${s} (${kit.sounds[s].id}, ${kit.sounds[s].title})`); continue; }
    if (rec.id !== kit.sounds[s].id) throw new Error(`--sfx ${dir}: ${s}.mp3 is ${rec.id}, but the kit's ${s} is now ${kit.sounds[s].id}: download it again`);
    if (rec.sha256 && rec.sha256 !== sha256(readFileSync(f))) throw new Error(`--sfx ${dir}: ${s}.mp3 is not the file that was downloaded`);
    files[s] = f;
  }
  if (missing.length) throw new Error(`--sfx ${dir}: no fresh download for ${missing.join('; ')}. Call download_sound_effect for each and save it with \`node scripts/shorts/sfx.mjs save ${dir} <sound> '<url>'\`; refusing to mix without them`);
  return { delivery: d, files };
}

/** Notes in delivery.json that a render used these files (what, when), for the record. */
export function noteUse(dir, what) {
  const mf = join(dir, 'delivery.json');
  const d = JSON.parse(readFileSync(mf, 'utf8'));
  d.used = [...(d.used || []), { at: new Date().toISOString(), what }];
  writeFileSync(mf, JSON.stringify(d, null, 1) + '\n');
}

const sha256 = (buf) => createHash('sha256').update(buf).digest('hex');

/**
 * Everything render.mjs and finish.mjs need for one video: the placed events, the decoded sounds and
 * each role's gain. `from`/`length` limit which sounds must be present to an excerpt's.
 */
export function prepareSfx(dir, timeline, videoId, { from = 0, length = Infinity, kit: base = loadKit() } = {}) {
  const kit = withExtras(base, timeline.sounds);
  const placed = placeEvents(sfxEvents(timeline), kit);
  const live = eventsInSpan(placed, from, from + length);
  const needed = soundsNeeded(live);
  const { delivery, files } = checkDelivery(dir, kit, videoId, needed);
  const decoded = Object.fromEntries(needed.map((s) => [s, decode(files[s], kit.sounds[s].filter)]));
  const gains = roleGains({ ...kit, roles: Object.fromEntries(Object.entries(kit.roles).filter(([, R]) => needed.includes(R.sound))) }, decoded);
  return { kit, placed: live, decoded, gains, delivery };
}

/** Per-role summary of the placed events: how many, and why (for logs and reports). */
export function summarize(placed) {
  const by = {};
  for (const p of placed) (by[p.role] ||= []).push(p);
  return Object.fromEntries(Object.entries(by).map(([r, l]) => [r, l.length]));
}

// ---------------------------------------------------------------- CLI

function args(argv) {
  const o = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--video') o.video = argv[++i];
    else if (a === '--delivery') o.delivery = argv[++i];
    else if (a === '--from') o.from = Number(argv[++i]);
    else if (a === '--to') o.to = Number(argv[++i]);
    else if (a === '--cache') o.cache = resolve(argv[++i]);
    else if (a === '--audition') o.audition = true;
    else if (a.startsWith('--')) throw new Error(`unknown option ${a}`);
    else o._.push(a);
  }
  return o;
}

/** The video's timeline from `render.mjs --check` (cached narration: no API call once it has been voiced). */
function timelineOf(yaml, video, cache) {
  const out = join(SFX_CACHE, '.timelines');
  mkdirSync(out, { recursive: true });
  const r = spawnSync(process.execPath, [join(HERE, 'render.mjs'), yaml, '--check', '--formats', 'vertical', '--out', out, ...(video ? ['--video', video] : []), ...(cache ? ['--cache', cache] : [])], { encoding: 'utf8', maxBuffer: 1 << 26 });
  if (r.status !== 0) throw new Error(`render.mjs --check failed:\n${r.stderr.slice(-1200)}`);
  const id = video || /^(\S+): narration/m.exec(r.stderr)?.[1];
  return JSON.parse(readFileSync(join(out, `${id}.timeline.json`), 'utf8'));
}

function videoIds(yaml) {
  const doc = parseYaml(readFileSync(yaml, 'utf8'));
  return (doc.videos || [doc]).map((v) => v.id);
}

async function main() {
  const [cmd, ...rest] = process.argv.slice(2);
  const o = args(rest);
  const kit = loadKit();
  if (cmd === 'plan' && o.audition) {
    // The sound sheet for the owner is a delivery of its own: every sound, downloaded fresh for it.
    const delivery = o.delivery || `audition-${new Date().toISOString().replace(/[-:]/g, '').replace(/\..*/, '')}`;
    const dir = join(SFX_CACHE, 'kit-audition', delivery);
    mkdirSync(dir, { recursive: true });
    const mf = join(dir, 'delivery.json');
    const record = existsSync(mf) ? JSON.parse(readFileSync(mf, 'utf8')) : { video: 'kit-audition', delivery, created: new Date().toISOString(), kit: kit.version, span: null, sounds: {} };
    for (const [s, k] of Object.entries(kit.sounds)) record.sounds[s] ||= { id: k.id, title: k.title, roles: Object.entries(kit.roles).filter(([, R]) => R.sound === s).map(([r]) => r), downloadedAt: null };
    writeFileSync(mf, JSON.stringify(record, null, 1) + '\n');
    console.log(`kit audition: delivery "${delivery}" needs all ${Object.keys(kit.sounds).length} sounds.\nFolder: ${dir}`);
    for (const [s, k] of Object.entries(kit.sounds)) console.log(`  ${s.padEnd(15)} ${k.id}  (${k.title})${record.sounds[s].downloadedAt ? '  already saved' : ''}\n      node scripts/shorts/sfx.mjs save ${dir} ${s} '<url>'`);
    console.log(`Then: node scripts/shorts/sfx.mjs audition ${dir} <out.mp3>`);
    return;
  }
  if (cmd === 'plan' || cmd === 'events') {
    const yaml = resolve(o._[0] || '');
    if (!existsSync(yaml)) throw new Error(`usage: sfx.mjs ${cmd} <short.yaml> [--video id] [--delivery name] [--from s --to s]`);
    const ids = o.video ? [o.video] : videoIds(yaml);
    for (const id of ids) {
      const tl = timelineOf(yaml, id, o.cache);
      const events = sfxEvents(tl);
      const vkit = withExtras(kit, tl.sounds);
      const from = o.from ?? 0;
      const to = o.to ?? tl.duration;
      const placed = eventsInSpan(placeEvents(events, vkit), from, to);
      if (cmd === 'events') {
        console.log(`${id}: ${placed.length} sound effects${o.from != null || o.to != null ? ` in ${from}-${to} s` : ''}`);
        for (const p of placed) console.log(`  ${p.t.toFixed(2).padStart(7)}  ${p.role.padEnd(15)} ${p.length.toFixed(2)} s  @${p.offset}  ${p.why.join('; ')}`);
        continue;
      }
      const delivery = o.delivery || `${o.from != null || o.to != null ? 'draft' : 'delivery'}-${new Date().toISOString().replace(/[-:]/g, '').replace(/\..*/, '')}`;
      const dir = join(SFX_CACHE, id, delivery);
      mkdirSync(dir, { recursive: true });
      const needed = soundsNeeded(placed);
      const mf = join(dir, 'delivery.json');
      const prev = existsSync(mf) ? JSON.parse(readFileSync(mf, 'utf8')) : null;
      if (prev && prev.video !== id) throw new Error(`${dir} belongs to video "${prev.video}"`);
      const record = prev || { video: id, delivery, created: new Date().toISOString(), kit: kit.version, span: o.from != null || o.to != null ? [from, to] : null, sounds: {} };
      for (const s of needed) record.sounds[s] ||= { id: vkit.sounds[s].id, title: vkit.sounds[s].title, roles: Object.entries(vkit.roles).filter(([, R]) => R.sound === s).map(([r]) => r), downloadedAt: null };
      writeFileSync(mf, JSON.stringify(record, null, 1) + '\n');
      console.log(`${id}: delivery "${delivery}" needs ${needed.length} sound${needed.length === 1 ? '' : 's'} (${placed.length} effects${record.span ? ` in ${from}-${to} s` : ''}).`);
      console.log(`Folder: ${dir}`);
      console.log('For each: call mcp__Higgsfield__download_sound_effect with the id, then save the URL it returns:');
      for (const s of needed) {
        const k = vkit.sounds[s];
        console.log(`  ${s.padEnd(15)} ${k.id}  (${k.title}; roles ${record.sounds[s].roles.join(', ')})${record.sounds[s].downloadedAt ? '  already saved' : ''}`);
        console.log(`      node scripts/shorts/sfx.mjs save ${dir} ${s} '<url>'`);
      }
      console.log(`Then render with --sfx ${dir}`);
    }
    return;
  }
  if (cmd === 'save') {
    const [dirArg, sound, url] = o._;
    if (!dirArg || !sound || !url) throw new Error("usage: sfx.mjs save <dir> <sound> '<signed url from download_sound_effect>'");
    const dir = resolve(dirArg);
    const mf = join(dir, 'delivery.json');
    if (!existsSync(mf)) throw new Error(`${dir}: no delivery.json; run \`sfx.mjs plan\` first`);
    const d = JSON.parse(readFileSync(mf, 'utf8'));
    // A kit sound, or a video's own extra sound that `plan` recorded in this delivery.
    const spec = kit.sounds[sound] || (d.sounds?.[sound]?.id ? d.sounds[sound] : null);
    if (!spec) throw new Error(`no sound "${sound}" in the kit (${Object.keys(kit.sounds).join(', ')}) or in this delivery`);
    if (!/^https:\/\//.test(url)) throw new Error('the URL must be the https link download_sound_effect returned');
    const file = join(dir, `${sound}.mp3`);
    const tmp = `${file}.part`;
    const r = spawnSync('curl', ['-fsSL', '-o', tmp, url], { encoding: 'utf8' });
    if (r.status !== 0) { rmSync(tmp, { force: true }); throw new Error(`download failed (no retry: ask for a new link): ${r.stderr.trim()}`); }
    const buf = readFileSync(tmp);
    writeFileSync(file, buf);
    rmSync(tmp, { force: true });
    d.sounds[sound] = { ...(d.sounds[sound] || {}), id: spec.id, title: spec.title, downloadedAt: new Date().toISOString(), bytes: buf.length, sha256: sha256(buf) };
    writeFileSync(mf, JSON.stringify(d, null, 1) + '\n');
    console.log(`${sound}: ${file} (${buf.length} bytes) for ${d.video} / ${d.delivery}`);
    return;
  }
  if (cmd === 'audition') {
    const [dirArg, outArg] = o._;
    if (!dirArg || !outArg) throw new Error('usage: sfx.mjs audition <dir> <out.mp3|wav>');
    const dir = resolve(dirArg);
    const out = resolve(outArg);
    const d = JSON.parse(readFileSync(join(dir, 'delivery.json'), 'utf8'));
    const needed = [...new Set(ROLES.map((r) => kit.roles[r].sound))];
    const { files } = checkDelivery(dir, kit, d.video, needed);
    const decoded = Object.fromEntries(needed.map((s) => [s, decode(files[s], kit.sounds[s].filter)]));
    const gains = roleGains(kit, decoded);
    const gap = 0.9;
    let t = 0.5;
    const placed = ROLES.map((role) => {
      const R = kit.roles[role];
      const length = role === 'chalk.write' ? 1.2 : role === 'typing' ? 1.5 : R.length;
      const p = { t, role, sound: R.sound, offset: R.offsets[0], length, why: ['audition'] };
      t += length + gap;
      return p;
    });
    // At the kit's levels against a voice at -14 LUFS, then lifted together so the sheet is easy to hear.
    const bed = renderBed(placed, decoded, gains, { length: t, voiceLufs: kit.voiceLufs, kit });
    let peak = 0;
    for (const x of bed) peak = Math.max(peak, Math.abs(x));
    const lift = Math.min((kit.auditionLufs ?? -20) - loudness(bed), -1.5 - 20 * Math.log10(peak));
    const g = dbToGain(lift);
    for (let i = 0; i < bed.length; i++) bed[i] *= g;
    const wav = out.replace(/\.(mp3|wav)$/i, '') + '.wav';
    const { wavFile } = await import('./narration.mjs');
    writeFileSync(wav, wavFile(bed));
    if (/\.mp3$/i.test(out)) {
      const r = spawnSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-i', wav, '-ac', '2', '-c:a', 'libmp3lame', '-b:a', '192k', out]);
      if (r.status !== 0) throw new Error(`ffmpeg: ${r.stderr}`);
      rmSync(wav);
    }
    noteUse(dir, `audition sheet ${basename(out)}`);
    console.log(`${out}: ${t.toFixed(1)} s, roles in order:`);
    for (const p of placed) console.log(`  ${p.t.toFixed(1).padStart(5)} s  ${p.role.padEnd(15)} ${kit.sounds[p.sound].title} (kit level ${kit.roles[p.role].lufs} LUFS)`);
    console.log(`  the sheet is lifted ${lift.toFixed(1)} dB above the kit levels so it is easy to hear; relative levels are the kit's`);
    return;
  }
  throw new Error('usage: sfx.mjs plan|save|events|audition ... (see the header of scripts/shorts/sfx.mjs)');
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((e) => {
    console.error(`sfx: ${e.message}`);
    process.exit(1);
  });
}
