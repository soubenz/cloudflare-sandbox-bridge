// node --test scripts/shorts/sfx.test.mjs
// The channel's sound effects (docs/shorts.md, "Sound effects"): the kit, beats -> sounds, the bed and
// its span, the delivery folder, and that without --sfx nothing changes.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { buildTimeline } from './timeline.mjs';
import {
  checkDelivery, checkExtras, duckGain, entranceRole, eventsInSpan, extraProblems, kitProblems, limit, loadKit, loudness, mixUnder, placeEvents,
  RATE, renderBed, roleGains, ROLES, sfxEvents, soundsNeeded, withExtras,
} from './sfx.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const kit = loadKit();

// A small studio video: twelve words, one a second, and a board with a page, a terminal and red/green moments.
const WORDS = 'one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen'.split(' ');
const seg = (beats, extra = {}) => ({
  id: 's1',
  vo: WORDS.join(' '),
  duration: WORDS.length,
  words: WORDS.map((text, i) => ({ text, start: i, end: i + 0.8 })),
  scene: {
    pages: [{ id: 'p1' }, { id: 'p2' }],
    elements: {
      hook: { type: 'title', page: 'p1', text: 'A question?', visible: true },
      t1: { type: 'title', page: 'p1', text: 'zero-downtime' },
      b1: { type: 'stack', page: 'p1', label: 'index' },
      st: { type: 'stamp', page: 'p1', text: 'stale' },
      a1: { type: 'arrow', from: 't1', to: 'b1' },
      q: { type: 'text', page: 'p1', text: '?', color: 'bad' },
      v2: { type: 'box', page: 'p2', label: 'drawn as the page opens', visible: true },
      bub: { type: 'bubble', page: 'p2', text: "Sorry, I don't know.", color: 'bad' },
      term: { type: 'terminal', command: 'python3 watch.py', output: 'ok\nok\n404 GAP\nok', highlight: [{ id: 'gap', match: '404', color: 'bad' }, { id: 'clean', match: 'ok', color: 'new' }] },
    },
  },
  beats,
  ...extra,
});
const timelineOf = (beats) => buildTimeline({ id: 'v', title: 'V', endCard: {} }, [seg(beats)], {}, {});
const roles = (evs) => evs.map((e) => e.role);

test('the kit is valid, ids only, every role has a sound', () => {
  assert.deepEqual(kitProblems(kit), []);
  for (const r of ROLES) assert.ok(kit.roles[r], r);
  const raw = readFileSync(join(HERE, 'sfx-kit.json'), 'utf8');
  assert.doesNotMatch(raw, /https?:\/\//, 'no links in the kit');
  assert.doesNotMatch(raw, /\.mp3|\.wav/, 'no audio files in the kit');
  for (const [r, R] of Object.entries(kit.roles)) {
    const lim = ['intro', 'outro'].includes(r) ? -22 : -26;
    assert.ok((R.peak ?? kit.peak) <= -9, `${r}: its clicks stay well under the voice's peaks`);
    assert.ok(R.lufs <= lim && R.lufs >= -32, `${r} sits well under the voice (${R.lufs} LUFS)`);
  }
  const gi = readFileSync(join(HERE, '../../.gitignore'), 'utf8');
  assert.match(gi, /^scripts\/shorts\/\.cache\/$/m, 'the downloaded sounds (under .cache/sfx) are never committed');
});

test('kitProblems names what is wrong', () => {
  const bad = JSON.parse(JSON.stringify(kit));
  bad.sounds.eraser.url = 'https://example.invalid/x.mp3';
  bad.sounds.fail.id = 'not-an-id';
  bad.roles['chalk.tap'].lufs = -10;
  bad.roles.whoosh = { sound: 'eraser', lufs: -30, offsets: [0], length: 1 };
  delete bad.roles.typing;
  const p = kitProblems(bad).join('\n');
  assert.match(p, /eraser.*never a URL/);
  assert.match(p, /fail.*epidemic_sound/);
  assert.match(p, /chalk\.tap.*well under the voice/);
  assert.match(p, /role "whoosh" is not one of/);
  assert.match(p, /role "typing" has no sound/);
});

test('beats map to roles: words written, shapes drawn, marks tapped, scribbles, pages wiped', () => {
  const tl = timelineOf([
    { at: 'two', show: 't1' },
    { at: 'four', show: ['b1', 'a1'], stagger: 0.3 },
    { at: 'six', show: 'st' },
    { at: 'seven', scribble: 'b1' },
    { at: 'nine', page: 'p2' },
  ]);
  const ev = sfxEvents(tl);
  const at = (role) => ev.filter((e) => e.role === role).map((e) => e.t);
  assert.equal(entranceRole({ type: 'chip', text: 'live' }), 'chalk.write');
  assert.equal(entranceRole({ type: 'node', label: 'LLM' }), 'chalk.draw');
  assert.equal(entranceRole({ type: 'text', text: '×2' }), 'chalk.tap');
  assert.deepEqual(at('intro'), [0], 'the hook title on the first page gets the intro sting');
  assert.ok(!ev.some((e) => e.role === 'chalk.write' && e.why.includes('hook')), 'and no chalk of its own');
  const t1 = ev.find((e) => e.why === 'show t1 (title)');
  assert.equal(t1.role, 'chalk.write');
  assert.ok(Math.abs(t1.t - tl.visuals[0].beats[0].t) < 1e-3, 'on the beat');
  assert.ok(Math.abs(t1.dur - 0.7) < 1e-3, 'for the write-on time (canvas.js: at least `enter`)');
  const draws = ev.filter((e) => e.role === 'chalk.draw' && e.segment === 's1' && /b1|a1/.test(e.why));
  assert.equal(draws.length, 2, 'a stack and an arrow are drawn');
  assert.ok(Math.abs(draws[1].t - draws[0].t - 0.3) < 1e-3, 'staggered like the picture');
  assert.equal(at('chalk.tap').length, 1, 'the stamp is a tap');
  assert.equal(at('chalk.scribble').length, 1);
  const page = tl.visuals[0].beats.find((b) => b.page === 'p2').t;
  assert.deepEqual(at('erase').map((t) => Number((t - page).toFixed(3))), [0], 'the page is wiped on its beat');
  assert.ok(ev.some((e) => e.role === 'chalk.draw' && e.why === 'page "p2" drawn' && Math.abs(e.t - (page + 0.33)) < 1e-3), 'its visible box is drawn as it opens');
  assert.deepEqual(at('outro').map((t) => Number(t.toFixed(3))), [Number(tl.endCard.at.toFixed(3))], 'the end card gets the outro');
});

test('the terminal: monitor on, typing for the typing span, red and green lines, monitor off', () => {
  const tl = timelineOf([
    { at: 'two', surface: 'terminal', run: 'term', mark: 'gap' },
    { at: 'eight', surface: 'board', page: 'p2', transition: 'fade', show: 'bub' },
    { at: 'eleven', surface: 'terminal', run: 'term', mark: 'clean' },
    { at: 'fourteen', surface: 'board' },
  ]);
  const ev = sfxEvents(tl);
  const b = tl.visuals[0].beats;
  const on = ev.filter((e) => e.role === 'monitor.on');
  assert.equal(on.length, 2);
  assert.ok(Math.abs(on[0].t - (b[0].t + 0.25)) < 1e-3, 'as the monitor pops up');
  const typing = ev.filter((e) => e.role === 'typing');
  assert.ok(Math.abs(typing[0].t - b[0].times.typeStart) < 1e-3 && Math.abs(typing[0].dur - (b[0].times.typeEnd - b[0].times.typeStart)) < 1e-3, 'typing lasts as long as the command types');
  const fail = ev.filter((e) => e.role === 'fail');
  assert.ok(Math.abs(fail[0].t - (b[0].times.outputStart + 2 * b[0].times.lineGap)) < 1e-3, 'fail when the first red line prints');
  const ok = ev.find((e) => e.role === 'success');
  assert.ok(Math.abs(ok.t - (b[2].times.outputStart + 3 * b[2].times.lineGap)) < 1e-3, 'success when the last green line prints');
  assert.equal(ev.filter((e) => e.role === 'monitor.off').length, 2);
  assert.ok(!ev.some((e) => e.role === 'erase'), 'a fade is not wiped');
  const bub = ev.find((e) => e.why === 'show bub (bubble)');
  assert.ok(Math.abs(bub.t - (b[1].t + 0.35)) < 1e-3, 'back on the board: heard after the monitor closes');
  assert.ok(ev.some((e) => e.role === 'fail' && e.why === 'bub shown in red'), 'red is failure');
  assert.ok(!ev.some((e) => e.role === 'chalk.draw' && e.why === 'page "p2" drawn' && e.t < b[1].t), 'nothing drawn while the terminal covers the board');
});

test('a beat\'s sfx: false silences it, sfx: <role> replaces it, an unknown role fails', () => {
  const base = [{ at: 'two', show: 't1' }, { at: 'four', color: { q: 'bad' } }, { at: 'six', drop: [] }];
  const plain = sfxEvents(timelineOf(base));
  assert.ok(roles(plain).includes('fail'), 'turning red is a failure');
  const quiet = sfxEvents(timelineOf([{ ...base[0], sfx: false }, { ...base[1], sfx: false }]));
  assert.ok(!quiet.some((e) => e.segment === 's1' && e.role !== 'intro'), 'nothing from a silenced beat');
  const swapped = sfxEvents(timelineOf([{ ...base[0], sfx: 'chalk.tap' }]));
  assert.deepEqual(swapped.filter((e) => e.segment === 's1' && e.role !== 'intro').map((e) => e.role), ['chalk.tap']);
  const two = sfxEvents(timelineOf([{ ...base[0], sfx: ['erase', 'success'] }]));
  assert.deepEqual(two.filter((e) => e.segment === 's1' && e.role !== 'intro').map((e) => e.role).sort(), ['erase', 'success']);
  assert.throws(() => sfxEvents(timelineOf([{ ...base[0], sfx: 'boing' }])), /sfx: "boing" is not a sound role/);
});

test('placing: one role\'s close events merge, fail and success keep their spacing, offsets take turns', () => {
  const ev = [
    { t: 1, role: 'chalk.draw', dur: 0.7, why: 'a' },
    { t: 1.3, role: 'chalk.draw', dur: 0.7, why: 'b' },
    { t: 5, role: 'chalk.draw', dur: 0.7, why: 'c' },
    { t: 9, role: 'chalk.draw', dur: 0.7, why: 'd' },
    { t: 10, role: 'fail', why: 'x' },
    { t: 11.5, role: 'fail', why: 'y' },
    { t: 20, role: 'fail', why: 'z' },
    { t: 30, role: 'chalk.write', dur: 5, why: 'long' },
  ];
  const p = placeEvents(ev, kit);
  const draws = p.filter((e) => e.role === 'chalk.draw');
  assert.equal(draws.length, 3, 'a stagger is one stroke');
  assert.ok(Math.abs(draws[0].length - 1.0) < 1e-9, 'that lasts to the end of the last');
  assert.deepEqual(draws.map((d) => d.offset), kit.roles['chalk.draw'].offsets.slice(0, 3), 'each repeat starts somewhere else in the sound');
  assert.deepEqual(p.filter((e) => e.role === 'fail').map((e) => e.t), [10, 20], 'a second fail within the spacing is dropped');
  assert.deepEqual(p.filter((e) => e.role === 'fail').map((e) => e.offset), kit.roles.fail.offsets, 'the two fail takes alternate');
  assert.equal(p.find((e) => e.role === 'chalk.write').length, kit.roles['chalk.write'].max, 'a long write is capped');
  assert.deepEqual(soundsNeeded(p), ['chalk-draw', 'chalk-write', 'fail']);
});

// Synthetic sounds: a noise burst per kit sound, long enough for every offset.
function fakeSounds() {
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;
  return Object.fromEntries(Object.keys(kit.sounds).map((s) => [s, Float32Array.from({ length: 14 * RATE }, () => 0.2 * rnd())]));
}

test('the bed: each role at its kit level against the voice; an excerpt is the same span of the whole', () => {
  const decoded = fakeSounds();
  const gains = roleGains(kit, decoded);
  const one = [{ t: 1, role: 'erase', sound: 'eraser', offset: kit.roles.erase.offsets[0], length: 0.75 }];
  const bed = renderBed(one, decoded, gains, { length: 3, voiceLufs: -14, kit });
  const L = loudness(bed.subarray(1 * RATE, 1.75 * RATE));
  assert.ok(Math.abs(L - kit.roles.erase.lufs) < 1.0, `the erase plays at about ${kit.roles.erase.lufs} LUFS (${L.toFixed(1)})`);
  let peak = 0;
  for (const x of bed) peak = Math.max(peak, Math.abs(x));
  assert.ok(20 * Math.log10(peak) <= (kit.roles.erase.peak ?? kit.peak) + 1e-3, 'its clicks stay under the role\'s peak ceiling');
  const clicks = Float32Array.from({ length: RATE }, (_, i) => (i % 4800 === 0 ? 1 : 0.001));
  const lim = limit(clicks, 0.1);
  assert.ok(lim.every((x) => Math.abs(x) <= 0.1 + 1e-7), 'the limiter lets nothing past its ceiling');
  const quieter = renderBed(one, decoded, gains, { length: 3, voiceLufs: -27, kit });
  assert.ok(Math.abs(loudness(quieter.subarray(RATE, 1.75 * RATE)) - (L - 13)) < 0.2, 'and follows the voice: 13 dB quieter voice, 13 dB quieter bed');

  const placed = placeEvents(sfxEvents(timelineOf([{ at: 'two', show: 't1' }, { at: 'four', show: 'b1' }, { at: 'six', scribble: 'b1' }, { at: 'nine', page: 'p2' }])), kit);
  const total = 18;
  const full = renderBed(placed, decoded, gains, { length: total, voiceLufs: -14, kit });
  const from = placed.find((p) => p.role === 'chalk.write' && p.t > 1).t + 0.2; // starts inside an effect
  const len = 6;
  const span = renderBed(placed, decoded, gains, { from, length: len, voiceLufs: -14, kit });
  const a = Math.round(from * RATE);
  let diff = 0;
  for (let i = 0; i < span.length; i++) diff = Math.max(diff, Math.abs(span[i] - full[a + i]));
  assert.ok(diff < 1e-6, `an excerpt's bed is the whole bed cut to the span (max diff ${diff})`);
  assert.ok(span.subarray(0, RATE / 10).some((x) => x !== 0), 'an effect already playing at --from plays on');
  const live = eventsInSpan(placed, from, from + len);
  assert.ok(live.some((p) => p.t < from), 'and counts as part of the span');
  assert.ok(!live.some((p) => p.t >= from + len || p.t + p.length <= from), 'nothing outside it');

  const render = readFileSync(join(HERE, 'render.mjs'), 'utf8');
  assert.match(render, /renderBed\(sfx\.placed, sfx\.decoded, sfx\.gains, \{ from: R\.start, length: R\.length,/, 'render.mjs builds the bed for the frames\' span');
});

test('ducking: the effects drop under the voice and come back in the gaps; the voice is never touched', () => {
  const voice = new Float32Array(3 * RATE);
  for (let i = RATE; i < 2 * RATE; i++) voice[i] = 0.3 * Math.sin((2 * Math.PI * 200 * i) / RATE);
  const g = duckGain(voice, kit.duck);
  assert.ok(Math.abs(g[Math.round(0.5 * RATE)] - 1) < 1e-6, 'silence: full level');
  assert.ok(Math.abs(20 * Math.log10(g[Math.round(1.6 * RATE)]) + kit.duck.db) < 0.05, `speech: -${kit.duck.db} dB`);
  assert.ok(g[Math.round(2.9 * RATE)] > 0.97, 'and back after the release');
  const bed = Float32Array.from({ length: voice.length }, () => 0.9);
  const mix = mixUnder(voice, bed);
  assert.ok(mix.every((x) => Math.abs(x) <= 0.98 + 1e-6), 'the sum never clips');
  for (let i = RATE; i < 2 * RATE; i += 997) assert.ok(Math.abs(mix[i]) >= Math.abs(voice[i]) - 1e-6 || Math.sign(mix[i]) === Math.sign(voice[i]), 'only the bed gives way');
  assert.equal(mixUnder(voice, null), voice, 'no bed: the very same narration');
});

test('loudness is BS.1770: a 1 kHz sine at -20 dBFS reads -23 LUFS', () => {
  const x = Float32Array.from({ length: 3 * RATE }, (_, i) => 0.1 * Math.sin((2 * Math.PI * 997 * i) / RATE));
  assert.ok(Math.abs(loudness(x) + 23.01) < 0.1, String(loudness(x)));
});

test('the delivery folder: refuses another video\'s files, a missing sound, or a file not downloaded for it', () => {
  const dir = mkdtempSync(join(tmpdir(), 'sfx-'));
  try {
    assert.throws(() => checkDelivery(dir, kit, 'v', ['eraser']), /no delivery\.json/);
    const buf = Buffer.from('fake mp3');
    const rec = { id: kit.sounds.eraser.id, downloadedAt: '2026-12-10T00:00:00Z', sha256: createHash('sha256').update(buf).digest('hex') };
    writeFileSync(join(dir, 'delivery.json'), JSON.stringify({ video: 'other', delivery: 'd1', sounds: { eraser: rec } }));
    writeFileSync(join(dir, 'eraser.mp3'), buf);
    assert.throws(() => checkDelivery(dir, kit, 'v', ['eraser']), /downloaded for video "other", not "v"/);
    writeFileSync(join(dir, 'delivery.json'), JSON.stringify({ video: 'v', delivery: 'd1', sounds: { eraser: rec } }));
    assert.deepEqual(checkDelivery(dir, kit, 'v', ['eraser']).files, { eraser: join(dir, 'eraser.mp3') });
    assert.throws(() => checkDelivery(dir, kit, 'v', ['eraser', 'typing']), /no fresh download for typing \(epidemic_sound:[0-9a-f-]+, .*Typing.*\).*refusing to mix/);
    writeFileSync(join(dir, 'delivery.json'), JSON.stringify({ video: 'v', delivery: 'd1', sounds: { eraser: { ...rec, downloadedAt: null } } }));
    assert.throws(() => checkDelivery(dir, kit, 'v', ['eraser']), /no fresh download for eraser/, 'a planned but not downloaded sound');
    writeFileSync(join(dir, 'delivery.json'), JSON.stringify({ video: 'v', delivery: 'd1', sounds: { eraser: { ...rec, id: 'epidemic_sound:00000000-0000-0000-0000-000000000000' } } }));
    assert.throws(() => checkDelivery(dir, kit, 'v', ['eraser']), /download it again/, 'the kit changed the sound');
    writeFileSync(join(dir, 'delivery.json'), JSON.stringify({ video: 'v', delivery: 'd1', sounds: { eraser: rec } }));
    writeFileSync(join(dir, 'eraser.mp3'), 'another file');
    assert.throws(() => checkDelivery(dir, kit, 'v', ['eraser']), /not the file that was downloaded/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('without --sfx, render and finish make what they made before (navy and every other video unchanged)', () => {
  const render = readFileSync(join(HERE, 'render.mjs'), 'utf8');
  assert.match(render, /const o = \{ sfx: null,/, 'no effects unless asked');
  assert.match(render, /if \(o\.sfx && !o\.at\)/, 'the kit is only read with --sfx');
  assert.match(render, /let audioIn = audio;\n  let cutAudio = excerpt;\n  if \(sfx\) \{/, 'the narration WAV and the excerpt cut are the old ones unless --sfx');
  assert.match(render, /\.\.\.\(cutAudio \? \['-ss', R\.start\.toFixed\(6\), '-t', R\.length\.toFixed\(6\)\] : \[\]\),\n    '-i', audioIn,/);
  const finish = readFileSync(join(HERE, 'finish.mjs'), 'utf8');
  assert.match(finish, /const sfx = o\.sfx \? sfxPass\(/);
  assert.match(finish, /const finalWav = sfx \? sfx\.out : p\.out;/, 'finish muxes the polished narration alone without --sfx');
  assert.match(finish, /mixed \? `\$\{id\}-mix\.wav` : `\$\{id\}-narration\.wav`/);
  // The timeline the page draws is the same whatever the kit says: effects are audio only.
  const tl = timelineOf([{ at: 'two', show: 't1' }]);
  const before = JSON.stringify(tl);
  sfxEvents(tl);
  assert.equal(JSON.stringify(tl), before, 'mapping reads the timeline, never changes it');
});

// --- a video's own extra sounds (yaml `sounds:`, a beat's `sound:`) and the opening shot ----------------

const CLOCK = { id: 'epidemic_sound:cf0604cf-549f-4ebf-a01a-67954ce0e467', title: 'Clocks, Tick, Plastic Clock, Ticking', lufs: -33, length: 3 };

test('an extra sound: declared once, placed by a beat on top of what the beat gets, levelled like a kit role', () => {
  const tl = { ...timelineOf([{ at: 'four', show: 't1', sound: 'clock' }, { at: 'six', sfx: false, sound: 'clock' }]), sounds: { clock: CLOCK } };
  checkExtras(tl, kit);
  const ev = sfxEvents(tl);
  const clocks = ev.filter((e) => e.role === 'sound.clock');
  assert.equal(clocks.length, 2, 'one per beat, even on a beat whose own sound is off');
  assert.ok(ev.some((e) => e.why === 'show t1 (title)'), 'the beat still gets its chalk');
  const vkit = withExtras(kit, tl.sounds);
  assert.deepEqual(vkit.sounds.clock, { id: CLOCK.id, title: CLOCK.title });
  assert.deepEqual(vkit.roles['sound.clock'], { sound: 'clock', lufs: -33, offsets: [0], length: 3, fadeIn: 0.3, fadeOut: 0.8 });
  assert.equal(kit.sounds.clock, undefined, 'the shared kit is not changed');
  const placed = placeEvents(ev, vkit).filter((p) => p.role === 'sound.clock');
  assert.deepEqual(placed.map((p) => [p.sound, p.length]), [['clock', 3]], 'two clocks 2 s apart are one 3 s sound');
  assert.ok(soundsNeeded(placeEvents(ev, vkit)).includes('clock'), 'so the delivery downloads it too');
  // the bed: the clock at its level, like any role
  const sine = new Float32Array(RATE * 4).map((_, i) => 0.3 * Math.sin((2 * Math.PI * 1000 * i) / RATE));
  const decoded = { clock: sine, 'chalk-write': sine };
  const gains = roleGains({ ...vkit, roles: { 'sound.clock': vkit.roles['sound.clock'] } }, decoded);
  const one = [{ t: 1, role: 'sound.clock', sound: 'clock', offset: 0, length: 3, why: [] }];
  const bed = renderBed(one, decoded, gains, { length: 5, voiceLufs: kit.voiceLufs, kit: vkit });
  const L = loudness(bed.subarray(Math.round(1.3 * RATE), Math.round(3.2 * RATE)));
  assert.ok(Math.abs(L - -33) < 1.5, `the clock plays at about its level (${L.toFixed(1)} LUFS)`);
});

test('extra sounds: what is wrong is named, and a beat may only use a declared one', () => {
  assert.deepEqual(extraProblems(null, kit), []);
  const p = extraProblems({ eraser: { ...CLOCK }, Bad: { id: 'x', lufs: -5, length: 0, url: 'https://example.invalid/a.mp3' } }, kit).join('\n');
  assert.match(p, /"eraser" is a kit sound/);
  assert.match(p, /sounds\.Bad: name it in lower case/);
  assert.match(p, /epidemic_sound:<uuid>/);
  assert.match(p, /no title/);
  assert.match(p, /never a URL/);
  assert.match(p, /lufs must be a level well under the voice/);
  assert.match(p, /length must be seconds/);
  assert.throws(() => withExtras(kit, { clock: { ...CLOCK, lufs: -3 } }), /well under the voice/);
  const tl = timelineOf([{ at: 'four', sound: 'gong' }]);
  assert.throws(() => checkExtras(tl, kit), /sound: gong is not in the video's `sounds` \(none\)/);
  assert.throws(() => checkExtras({ ...tl, sounds: { clock: CLOCK } }, kit), /\(clock\)/);
  assert.doesNotThrow(() => checkExtras(timelineOf([{ at: 'four', show: 't1' }]), kit), 'no extras, nothing to check');
});

test('under an opening shot the board is not heard; the intro and extra sounds still play', () => {
  const beats = [{ at: 'two', show: 't1', sound: 'clock' }, { at: 'four', show: 'b1' }, { at: 'nine', page: 'p2' }];
  const plain = sfxEvents({ ...timelineOf(beats), sounds: { clock: CLOCK } });
  const tl = { ...timelineOf(beats), sounds: { clock: CLOCK }, opener: { seconds: 5, fps: 30 } };
  const ev = sfxEvents(tl);
  assert.ok(plain.some((e) => e.t < 5 && e.role.startsWith('chalk')), 'without the opener the board is heard from the start');
  assert.deepEqual(ev.filter((e) => e.t < 5).map((e) => e.role), ['intro', 'sound.clock'], 'before the cut: the sting and the extra sound only');
  assert.deepEqual(ev.filter((e) => e.t >= 5), plain.filter((e) => e.t >= 5), 'after the cut: as without it');
});
