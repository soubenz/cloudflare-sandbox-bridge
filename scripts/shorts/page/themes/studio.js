/**
 * The Opalix studio (docs/shorts.md, "Studio"): one fixed frame for every video on the channel.
 *
 *   top bar     a slim dark header across the frame: the Opalix logo on the left, an optional show
 *               label on the right, the orange progress bar as its bottom edge (brand.css)
 *   backdrop    one studio wall behind everything (board.js `studio`), the same for the whole video
 *   stage       the area between the top bar and the captions, where a surface sits
 *   surfaces    what the stage shows: the chalkboard (`board`, the default) or a terminal window on a
 *               monitor (`terminal`). A switch is an animation, not a cut: the board shrinks and
 *               docks to a corner as a small live thumbnail (dimmed a little) while the monitor pops
 *               up; on the way back the monitor closes and the board grows back. `browser` and
 *               `editor` are reserved for later surfaces.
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

/** Frame geometry per format (frame pixels). */
export const STUDIO = {
  vertical: {
    bar: 128, // top bar height; the progress bar is its last 6 px
    stage: { x: 24, y: 146, w: 1032, h: 1218 }, // ends at 1364, above the caption band (1380)
    pad: 22, // the board's margin inside the slate
    dockK: 0.3, // the docked board: the stage at this scale, in the stage's top-left corner
    gap: 22,
    bezel: { side: 14, top: 14, bottom: 34 }, // the monitor's frame round the screen (a chin at the bottom)
    stand: 0,
  },
  landscape: {
    bar: 74,
    stage: { x: 32, y: 90, w: 1856, h: 860 }, // ends at 950, above the captions (962)
    pad: 22,
    dockK: 0.3,
    gap: 30,
    bezel: { side: 14, top: 14, bottom: 30 },
    stand: 62, // neck and foot under the monitor
  },
};

/**
 * The studio's rectangles for a format: { bar, stage, inner, dock, dockInner, k, monitor, screen, stand, label }.
 * `inner` is where the board's grid is fitted; `dockInner` is the same box once docked (the stage scaled
 * by `k` into `dock`); `screen` is the monitor's glass, where the terminal window sits.
 */
export function studioLayout(format) {
  const G = STUDIO[format] || STUDIO.vertical;
  const S = G.stage;
  const k = G.dockK;
  const inner = { x: S.x + G.pad, y: S.y + G.pad, w: S.w - 2 * G.pad, h: S.h - 2 * G.pad };
  const dock = { x: S.x, y: S.y, w: S.w * k, h: S.h * k };
  const map = (r) => ({ x: dock.x + (r.x - S.x) * k, y: dock.y + (r.y - S.y) * k, w: r.w * k, h: r.h * k });
  let monitor;
  let label;
  if (format === 'landscape') {
    const x = dock.x + dock.w + G.gap;
    monitor = { x, y: S.y, w: S.x + S.w - x, h: S.h - G.stand };
    label = { x: dock.x, y: dock.y + dock.h + G.gap, w: dock.w, h: S.y + S.h - (dock.y + dock.h + G.gap) };
  } else {
    const y = dock.y + dock.h + G.gap;
    monitor = { x: S.x, y, w: S.w, h: S.y + S.h - y - G.stand };
    label = { x: dock.x + dock.w + G.gap, y: dock.y, w: S.x + S.w - (dock.x + dock.w + G.gap), h: dock.h };
  }
  const B = G.bezel;
  const screen = { x: monitor.x + B.side, y: monitor.y + B.top, w: monitor.w - 2 * B.side, h: monitor.h - B.top - B.bottom };
  const stand = G.stand ? { x: monitor.x + monitor.w / 2, y: monitor.y + monitor.h, h: G.stand } : null;
  return { bar: G.bar, stage: { ...S }, inner, dock, dockInner: map(inner), k, monitor, screen, stand, label };
}
