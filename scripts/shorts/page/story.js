/**
 * Story pages (docs/shorts.md, "Story pages"): the short story at Larkfield that a channel video opens
 * and closes on (docs/channel-kit.md, "Story cast"), drawn in the style of the course's lesson comics
 * inside the studio frame. The look is the `story` theme (themes/index.js, board.js, themes.css); the
 * things on it are these element kinds, which any canvas scene can use:
 *
 *   person     a member of the shorts' story cast (`who`), as a lesson-comic bust (dashboard/src/comic-art.js,
 *              its moods and poses), recoloured into the cast member's own look, with a name pill;
 *              `look:` beats change the mood or pose; the eyes blink and the bust breathes, by the clock
 *   desk       scenery: a desk in front of whoever sits at it, with a monitor (as the comics' desk
 *              scene); not a "thing" for the design checks
 *   windows    small app windows in a grid, each a title bar over a few lines or a row of bars (four
 *              logs; a trace's waterfall); `gate: true` shows each on its own beat (`id/0`, ...)
 *   caption    the comics' yellow caption box; a time ("Monday, 09:14") is set like a clock
 *   soundword  a comic sound word ("PING!"), slammed on in yellow with a navy outline
 *
 * The busts come from comic-art.js through a small bundle (scripts/shorts/comic-bundle.mjs), loaded by
 * the player before anything is built (`loadComicArt`) and only when a video has a person in it. This
 * file has no DOM code at import, so render.mjs imports it to check a script (`storyProblems`).
 */

/** The element kinds of a story page. */
export const STORY_KINDS = new Set(['person', 'desk', 'windows', 'caption', 'soundword']);
/** Scenery: drawn, but not a thing on the board for the design checks, and not moved to centre a page. */
export const SCENERY_KINDS = new Set(['desk']);

/**
 * The shorts' story cast (docs/channel-kit.md): one easy name per role, the same in every video. Each
 * is drawn as a lesson-comic figure (`base`) recoloured (`colors`: the base's own hair, skin and shirt
 * → this person's), so no lesson character's face shows under another name: Sam and Ana are drawn from
 * the two figures the lesson comics retired (Jonas, Anneke), the others from active ones with new hair,
 * skin and clothes.
 */
export const STORY_CAST = {
  sam: {
    name: 'Sam', role: 'engineer on call', base: 'jonas',
    // dark short hair, warm brown skin, a cobalt shirt with a white collar
    colors: { '#9aa3c7': '#2a1d17', '#f3d2b3': '#b9805a', '#f0a04b': '#3552f2' },
  },
  mia: {
    name: 'Mia', role: 'platform lead', base: 'priya',
    // copper hair, fair skin, a violet top (the support headset stays: she is on the platform's pager)
    colors: { '#241611': '#a4532a', '#c98f66': '#f0c7a4', '#d02650': '#6d4ae8' },
  },
  leo: {
    name: 'Leo', role: 'developer', base: 'ollie',
    // black hair, deep brown skin, a green hoodie
    colors: { '#e6bf62': '#1c1815', '#f6d3b5': '#8d5a3b', '#f0a548': '#2f9e6b' },
  },
  ana: {
    name: 'Ana', role: 'product manager', base: 'anneke',
    // a dark brown bob, square glasses, light olive skin, a teal top, an amber lanyard
    colors: { '#e6bf62': '#4a2c1d', '#f6d9c0': '#e2b18c', '#7c3aed': '#0f9a82', '#3552f2': '#f0a548' },
  },
  ben: {
    name: 'Ben', role: 'head of engineering', base: 'graham',
    // dark brown hair and beard going grey, a plum blazer
    colors: { '#b3b9d1': '#5e4b3c', '#e3b593': '#d7a07a', '#3e4462': '#6b3a5c' },
  },
};
export const STORY_CAST_NAMES = Object.keys(STORY_CAST);

/** The comic art module (comic-art.js's bust, MOODS, POSES), once loaded. */
let ART = null;
const MOODS = ['tired', 'worried', 'pleased', 'surprised'];
const POSES = ['phone', 'typing', 'shrug'];

/** Loads the comic art (the player calls it before building a scene with a person in it). */
export async function loadComicArt(url = '/scripts/shorts/page/comic-art.bundle.js') {
  if (!ART) ART = await import(url);
  return ART;
}
/** For the tests (and Node): hand the art module in directly. */
export function setComicArt(mod) { ART = mod; }

/** Whether a timeline draws a person anywhere (so the player loads the art). */
export const usesComicArt = (timeline) => (timeline.visuals || []).some((v) => Object.values(v.scene?.elements || {}).some((e) => e?.type === 'person'));

/** A `look` as { mood, pose }: a string is a mood. */
export function lookOf(x) {
  if (x == null) return {};
  if (typeof x === 'string') return { mood: x };
  return { ...(x.mood != null ? { mood: x.mood } : {}), ...(x.pose != null ? { pose: x.pose } : {}) };
}

/** What is wrong with a scene's story elements and `look` beats ([] when nothing): for render.mjs. */
export function storyProblems(elements = {}, beats = []) {
  const out = [];
  const looks = (where, l) => {
    const { mood, pose } = lookOf(l);
    if (mood != null && mood !== 'none' && !MOODS.includes(mood)) out.push(`${where}: mood must be one of ${MOODS.join(', ')} (or none), not ${mood}`);
    if (pose != null && pose !== 'none' && !POSES.includes(pose)) out.push(`${where}: pose must be one of ${POSES.join(', ')} (or none), not ${pose}`);
  };
  for (const [id, el] of Object.entries(elements)) {
    if (!el || !STORY_KINDS.has(el.type)) continue;
    if (el.type === 'person') {
      if (!Object.hasOwn(STORY_CAST, el.who)) out.push(`person "${id}": who must be one of the story cast (${STORY_CAST_NAMES.join(', ')}), not ${el.who}`);
      looks(`person "${id}"`, el);
    }
    if (el.type === 'windows' && !(Array.isArray(el.items) && el.items.length)) out.push(`windows "${id}" needs items: [{ title, lines } or { title, bars }]`);
    if ((el.type === 'caption' || el.type === 'soundword') && !el.text) out.push(`${el.type} "${id}" needs text`);
  }
  for (const b of beats) {
    for (const [id, l] of Object.entries(b.look || {})) {
      if (elements[id]?.type !== 'person') out.push(`look: "${id}" is not a person of the scene`);
      else looks(`look: ${id} (at "${b.at ?? 'start'}")`, l);
    }
  }
  return out;
}

/** A cast member's bust as SVG markup, `w` wide (board units 120 x 130), in a mood and a pose. */
export function personSvg(who, { mood, pose, w = 120 } = {}) {
  if (!ART) throw new Error('story: the comic art is not loaded (loadComicArt)');
  const c = STORY_CAST[who];
  if (!c) throw new Error(`story: no cast member "${who}"`);
  const look = { ...(MOODS.includes(mood) ? { mood } : {}), ...(POSES.includes(pose) ? { pose } : {}) };
  let svg = ART.bust({ who: c.base, ...look }, 0, 0, w, 'st-bust');
  for (const [from, to] of Object.entries(c.colors)) svg = svg.split(from).join(to);
  return svg.replace(`data-cast="${c.base}"`, `data-cast="${who}"`);
}

// ---------------------------------------------------------------------------------------- the DOM

const INK = '#0a0f2c';
const PROP = '#26305a';
const SCREEN_BG = '#070b22';
const SCREEN_TEXT = '#9aabff';

function el(tag, cls, text) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text != null) n.textContent = text;
  return n;
}

/** A desk, `width` wide, with a monitor on it (`monitor: false` for none; `side: left` puts it on the left). */
function deskSvg(spec) {
  const w = spec.width || 760;
  const left = spec.side === 'left';
  const mw = Math.min(380, w * 0.5);
  const mx = left ? w * 0.06 : w - mw - w * 0.06;
  const line = `stroke="${INK}" stroke-width="5"`;
  const mon = spec.monitor === false ? '' :
    `<path d="M${mx + mw / 2 - 26} 168h52l12 18h-76z" fill="${PROP}" ${line} stroke-linejoin="round"/>` +
    `<rect x="${mx}" y="20" width="${mw}" height="148" rx="12" fill="${PROP}" ${line}/>` +
    `<rect x="${mx + 14}" y="34" width="${mw - 28}" height="120" rx="5" fill="${SCREEN_BG}"/>` +
    `<path d="M${mx + 34} 62h${mw * 0.38}M${mx + 34} 92h${mw * 0.52}M${mx + 34} 122h${mw * 0.28}" stroke="${SCREEN_TEXT}" stroke-width="7" stroke-linecap="round" opacity=".85"/>`;
  const mugX = left ? w * 0.72 : w * 0.3;
  const mug = `<rect x="${mugX}" y="150" width="34" height="34" rx="5" fill="#fff" stroke="${INK}" stroke-width="4"/><path d="M${mugX + 34} 158c13 0 13 18 0 18" fill="none" stroke="${INK}" stroke-width="4"/>`;
  return `<svg viewBox="0 0 ${w} 270" width="${w}" height="270" overflow="visible">${mon}${mug}` +
    `<rect x="0" y="184" width="${w}" height="22" rx="4" fill="${PROP}" ${line}/>` +
    `<rect x="${w * 0.03}" y="206" width="${w * 0.94}" height="64" fill="${INK}"/></svg>`;
}

/**
 * The DOM of a story element: { node, art?, children? }. `screenOf` maps a colour name to its shade on a
 * dark screen (an app window's words and bars). A `windows` element's windows are its children (`id/0`,
 * ...), gated like a list's chips.
 */
export function buildStoryElement(id, spec, screenOf) {
  const type = spec.type;
  if (type === 'person') {
    // The name sits on a pill over the head (`labelAt: bottom`: over the foot of the shirt; `label: false`: none),
    // so a desk in front of the person never hides it.
    const node = el('div', `cv-el cv-person${spec.labelAt === 'bottom' ? ' label-bottom' : ''}`);
    const art = node.appendChild(el('div', 'cv-person-art'));
    const w = spec.size || 300;
    art.style.width = `${w}px`;
    art.style.height = `${((w * 130) / 120).toFixed(1)}px`;
    if (spec.label !== false) node.appendChild(el('div', 'cv-person-name cv-label', spec.label || STORY_CAST[spec.who]?.name || spec.who));
    if (spec.labelSize) node.lastChild.style.fontSize = `${spec.labelSize}px`;
    return { node, art };
  }
  if (type === 'desk') {
    const node = el('div', 'cv-el cv-desk');
    node.innerHTML = deskSvg(spec);
    return { node };
  }
  if (type === 'caption') {
    const clock = /\b\d{1,2}:\d{2}\b/.test(String(spec.text));
    const node = el('div', `cv-el cv-caption${clock ? ' clock' : ''}`, spec.text);
    if (spec.size) node.style.fontSize = `${spec.size}px`;
    return { node };
  }
  if (type === 'soundword') {
    const node = el('div', 'cv-el cv-soundword', spec.text);
    if (spec.size) node.style.fontSize = `${spec.size}px`;
    return { node };
  }
  if (type === 'windows') {
    const node = el('div', 'cv-el cv-windows');
    node.style.gridTemplateColumns = `repeat(${spec.cols || Math.min(2, spec.items.length)}, max-content)`;
    if (spec.gap != null) node.style.gap = `${spec.gap}px`;
    const children = spec.items.map((item) => {
      const win = node.appendChild(el('div', 'cv-win'));
      if (spec.width || item.width) win.style.width = `${item.width || spec.width}px`;
      if (spec.size) win.style.fontSize = `${spec.size}px`;
      const bar = win.appendChild(el('div', 'cv-win-bar'));
      bar.append(el('i'), el('i'), el('i'));
      bar.appendChild(el('span', 'cv-label', item.title ?? ''));
      const body = win.appendChild(el('div', 'cv-win-body'));
      for (const line of item.lines || []) {
        const l = typeof line === 'object' ? line : { text: line };
        const row = body.appendChild(el('div', 'cv-win-line', l.text));
        if (l.color || item.color) row.style.color = screenOf(l.color || item.color);
      }
      if (item.bars) {
        const bars = body.appendChild(el('div', 'cv-win-bars'));
        for (const b of item.bars) {
          const row = bars.appendChild(el('div', 'cv-win-row'));
          const span = row.appendChild(el('i'));
          Object.assign(span.style, { left: `${(b.from ?? 0) * 100}%`, width: `${Math.max(0.012, (b.to ?? 1) - (b.from ?? 0)) * 100}%`, background: screenOf(b.color || 'blue') });
          if (b.label) {
            const lab = row.appendChild(el('span', 'cv-win-bar-label', b.label));
            lab.style.left = `${Math.min(0.7, b.from ?? 0) * 100}%`;
          }
        }
      }
      return win;
    });
    return { node, children };
  }
  throw new Error(`story: unknown kind ${type}`);
}

/**
 * A person at t: its look (the latest `look` beat's, over the element's own mood and pose), a blink
 * now and then and a slow breath, all from t alone. Redraws the bust only when the look changes.
 */
export function updatePerson(it, t, looks) {
  let look = { mood: it.spec.mood, pose: it.spec.pose };
  for (const e of looks) if (e.t <= t) look = { ...look, ...e.v };
  const key = `${look.mood || ''}|${look.pose || ''}`;
  if (it.lookKey !== key) {
    it.art.innerHTML = `<svg viewBox="0 0 120 130" width="100%" height="100%" overflow="visible">${personSvg(it.spec.who, { mood: look.mood, pose: look.pose, w: 120 })}</svg>`;
    it.eyes = [...it.art.querySelectorAll('.cm-eye')];
    it.lookKey = key;
  }
  // The comics' ambient loops (comic.css cm-blink, cm-bob), on the video's clock instead of the page's.
  const phase = (it.id.length * 0.37) % 1;
  const blinkAt = (t + phase * 4.2) % 4.2;
  const shut = blinkAt > 4.06 ? Math.sin(((blinkAt - 4.06) / 0.14) * Math.PI) : 0;
  for (const e of it.eyes) e.style.transform = shut > 0.01 ? `scaleY(${(1 - 0.9 * shut).toFixed(3)})` : '';
  const breath = Math.sin(((t + phase * 3.2) / 3.2) * Math.PI * 2);
  it.art.style.transform = `translateY(${(breath * 3).toFixed(2)}px)${it.spec.flip ? ' scaleX(-1)' : ''}`;
}
