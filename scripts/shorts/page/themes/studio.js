/**
 * The Opalix studio (docs/shorts.md, "Studio"): one fixed frame for every video on the channel.
 *
 *   top bar     a slim dark header across the frame: the Opalix logo on the left, an optional show
 *               label on the right, the orange progress bar as its bottom edge (brand.css)
 *   backdrop    one studio wall behind everything (board.js `studio`), the same for the whole video
 *   stage       the area between the top bar and the captions, where a surface sits
 *   surfaces    what the stage shows: the chalkboard (`board`, the default) or a terminal window on a
 *               monitor (`terminal`). A switch is an animation, not a cut: in landscape the board
 *               shrinks and docks down the left edge as a small clean card (no title beside it) while
 *               the monitor pops up; on a phone, where such a card can't be read, the board steps
 *               back and fades and the monitor takes the stage. On the way back the monitor closes and
 *               the board grows back. `browser` and `editor` are reserved for later surfaces.
 *
 * Captions, logo, top bar, progress bar and backdrop never change. Geometry only, no DOM: render.mjs
 * and the tests import it; canvas.js places the board, the dock and the monitor from it.
 */

/** The surfaces a board can show. `built: false` ones are reserved names: the render refuses them for now. */
export const SURFACES = {
  board: { built: true, layout: 'canvas' },
  terminal: { built: true, layout: 'split' },
  browser: { built: false, layout: 'split' },
  editor: { built: false, layout: 'split' },
};
export const SURFACE_NAMES = Object.keys(SURFACES);

/** The canvas layout a surface stands for: the board fills the stage (`canvas`) or docks beside a window (`split`). */
export function surfaceLayout(name) {
  const s = SURFACES[name];
  if (!s) throw new Error(`surface must be one of ${SURFACE_NAMES.join(', ')}, not ${name}`);
  if (!s.built) throw new Error(`surface "${name}" is reserved for a later version of the studio; use board or terminal`);
  return s.layout;
}

/**
 * Frame geometry per format (frame pixels). The vertical frame is laid out phone first: a slim bar,
 * a tall stage, and the captions low (PHONE_CAPTIONS) but above the app's own buttons (the lowest
 * ~15 % of the frame).
 */
export const STUDIO = {
  vertical: {
    bar: 104, // top bar height; the progress bar is its last 6 px
    stage: { x: 24, y: 118, w: 1032, h: 1366 }, // ends at 1484, above the caption band
    pad: 22, // the board's margin inside the slate
    // No dock on a phone: a board at a third of its size can't be read, so it steps back and fades
    // while the monitor takes the stage (`dockK` is how far it shrinks on its way out).
    dock: false,
    dockK: 0.86,
    monitor: { h: 1010, at: 0.3 }, // the monitor's height, and where it sits in the stage's free height (0 top, 1 bottom)
    gap: 22,
    bezel: { side: 14, top: 14, bottom: 34 }, // the monitor's frame round the screen (a chin at the bottom)
    stand: 0,
  },
  landscape: {
    bar: 66,
    stage: { x: 32, y: 82, w: 1856, h: 866 }, // ends at 948, above the captions (962)
    pad: 22,
    dock: true, // the board docks as a small clean card, centred down the stage's left edge
    dockK: 0.28,
    gap: 34,
    bezel: { side: 14, top: 14, bottom: 30 },
    stand: 56, // neck and foot under the monitor
  },
};

/** The studio's caption band in the vertical frame (brand.css `.studio.cap-small #captions`): its bottom, 1630, stays above the app's buttons. */
export const PHONE_CAPTIONS = { top: 1500, height: 130 };

/**
 * The studio's rectangles for a format: { bar, stage, inner, dock, dockInner, k, docked, monitor, screen, stand }.
 * `inner` is where the board's grid is fitted; `dockInner` is the same box once docked (the stage scaled
 * by `k` into `dock`); `docked` says whether the board stays on show beside the monitor (landscape) or
 * steps back and fades (vertical); `screen` is the monitor's glass, where the terminal window sits.
 */
export function studioLayout(format) {
  const G = STUDIO[format] || STUDIO.vertical;
  const S = G.stage;
  const k = G.dockK;
  const inner = { x: S.x + G.pad, y: S.y + G.pad, w: S.w - 2 * G.pad, h: S.h - 2 * G.pad };
  let dock;
  let monitor;
  if (G.dock) {
    // the board: a small card down the left edge, centred; the monitor: the rest of the stage
    dock = { x: S.x, y: S.y + (S.h - G.stand - S.h * k) / 2, w: S.w * k, h: S.h * k };
    const x = dock.x + dock.w + G.gap;
    monitor = { x, y: S.y, w: S.x + S.w - x, h: S.h - G.stand };
  } else {
    // the board steps back where it is (shrinks round its centre) and fades out
    dock = { x: S.x + (S.w * (1 - k)) / 2, y: S.y + (S.h * (1 - k)) / 2, w: S.w * k, h: S.h * k };
    const mh = Math.min(G.monitor?.h ?? S.h, S.h - G.stand);
    monitor = { x: S.x, y: S.y + (S.h - G.stand - mh) * (G.monitor?.at ?? 0.5), w: S.w, h: mh };
  }
  const map = (r) => ({ x: dock.x + (r.x - S.x) * k, y: dock.y + (r.y - S.y) * k, w: r.w * k, h: r.h * k });
  const B = G.bezel;
  const screen = { x: monitor.x + B.side, y: monitor.y + B.top, w: monitor.w - 2 * B.side, h: monitor.h - B.top - B.bottom };
  const stand = G.stand ? { x: monitor.x + monitor.w / 2, y: monitor.y + monitor.h, h: G.stand } : null;
  return { bar: G.bar, stage: { ...S }, inner, dock, dockInner: map(inner), k, docked: Boolean(G.dock), monitor, screen, stand };
}
