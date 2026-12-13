/**
 * The Opalix studio (docs/shorts.md, "Studio"): one fixed frame for every video on the channel.
 *
 *   slate       one background: the brand slate fills the frame edge to edge (board.js `studio`),
 *               the same for the whole video; the board is drawn on it in chalk
 *   header      a slim overlay on the slate: the Opalix logo on the left, an optional show label on
 *               the right, the blue progress line at its foot, over a faint dark fade (brand.css)
 *   stage       the band between the header and the captions, where a board's grid is fitted
 *   surfaces    what the stage shows: the chalkboard (`board`, the default) or a terminal window on a
 *               monitor (`terminal`). A switch is an animation, not a cut: the board's chalk steps
 *               back and fades while the monitor pops up over the slate; on the way back the monitor
 *               closes and the board grows back. `browser` and `editor` are reserved for later surfaces.
 *
 * Captions, logo, header, progress line and slate never change. Geometry only, no DOM: render.mjs
 * and the tests import it; canvas.js places the board and the monitor from it.
 */

/** The surfaces a board can show. `built: false` ones are reserved names: the render refuses them for now. */
export const SURFACES = {
  board: { built: true, layout: 'canvas' },
  terminal: { built: true, layout: 'split' },
  browser: { built: false, layout: 'split' },
  editor: { built: false, layout: 'split' },
};
export const SURFACE_NAMES = Object.keys(SURFACES);

/** The canvas layout a surface stands for: the board fills the stage (`canvas`) or steps back behind a window (`split`). */
export function surfaceLayout(name) {
  const s = SURFACES[name];
  if (!s) throw new Error(`surface must be one of ${SURFACE_NAMES.join(', ')}, not ${name}`);
  if (!s.built) throw new Error(`surface "${name}" is reserved for a later version of the studio; use board or terminal`);
  return s.layout;
}

/**
 * Frame geometry per format (frame pixels). One background: the slate fills the frame edge to edge,
 * and the header (logo, progress line) and the captions lie on it. The stage is the band between
 * them where a board's grid is fitted; `safe` is where its things may stand (DESIGN.margin of the
 * frame from each edge, inside the stage, and `clear` px off the header and the captions). The
 * vertical frame is laid out for the apps that play it (TikTok, Reels, Shorts): everything the video
 * says stays inside TIKTOK.safe, clear of the app's own top bar, action rail and caption block, so the
 * header starts at y 150 (`barTop`), the stage stops 150 px short of the right edge and the captions
 * (PHONE_CAPTIONS) sit just under the stage.
 */
export const STUDIO = {
  vertical: {
    size: [1080, 1920],
    barTop: 150, // the header sits under the app's top bar ("Following | For You", y 40-110)
    bar: 64, // the header's height; the progress line is its last 6 px (y 208-214)
    stage: { x: 54, y: 214, w: 876, h: 1016 }, // x 54-930 (the action rail is right of 930), y 214-1230, above the captions (1250)
    clear: 24, // keep this far off the header and the captions
    // The board steps back where it is (`dockK` is how far it shrinks on its way out) and fades while
    // the monitor pops up over the slate.
    dockK: 0.86,
    monitor: { w: 876, h: 900, at: 0.5 }, // the monitor's size, and where it sits in the stage's free height (0 top, 1 bottom)
    bezel: { side: 8, top: 10, bottom: 30 }, // the monitor's frame round the screen (a chin at the bottom)
    stand: 0,
  },
  landscape: {
    size: [1920, 1080],
    barTop: 0,
    bar: 66,
    stage: { x: 0, y: 66, w: 1920, h: 890 }, // ends at 956, just above the captions (962)
    clear: 24,
    dockK: 0.86,
    monitor: { w: 1400, h: 790, at: 0.5 },
    bezel: { side: 14, top: 14, bottom: 30 },
    stand: 56, // neck and foot under the monitor
  },
};

/** The studio's caption band in the vertical frame (brand.css `.studio.cap-small #captions`): y 1250-1380, inside TIKTOK.safe. */
export const PHONE_CAPTIONS = { top: 1250, height: 130 };

/**
 * Where the short-video apps leave a vertical frame alone (frame pixels, measured on a mock of TikTok's
 * UI over our stills; Reels and Shorts cover less). `safe` is everything we draw that must be read:
 * the logo, the board, the terminal and our captions. The zones are what the app lays over the video,
 * named in the design warnings (design.mjs `tiktokWarnings`).
 */
export const TIKTOK = {
  safe: { x: 54, y: 150, w: 876, h: 1250 }, // x 54-930, y 150-1400
  zones: {
    top: 'the app\'s top bar ("Following | For You")',
    right: 'the app\'s action rail (like, comment, share)',
    bottom: 'the app\'s caption block and buttons',
    left: 'the edge of the phone',
  },
};

/** The share of the frame kept clear at each edge (design.mjs DESIGN.margin, the same number). */
export const FRAME_MARGIN = 0.08;

/**
 * The studio's rectangles for a format: { frame, bar, stage, safe, inner, dock, k, monitor, screen, stand }.
 * `frame` is the slate (the whole frame); `inner` is where the board's grid is fitted (the stage);
 * `safe` is where its things may stand; `dock` is the stage scaled by `k` round its centre, where the
 * board steps back to as it fades while the monitor shows; `screen` is the monitor's glass, where the
 * terminal window sits.
 */
export function studioLayout(format) {
  const G = STUDIO[format] || STUDIO.vertical;
  const S = G.stage;
  const [FW, FH] = G.size;
  const k = G.dockK;
  const frame = { x: 0, y: 0, w: FW, h: FH };
  const inner = { ...S };
  const left = Math.max(FRAME_MARGIN * FW, S.x);
  const right = Math.min(FW - FRAME_MARGIN * FW, S.x + S.w);
  const top = Math.max(FRAME_MARGIN * FH, S.y + G.clear);
  const bottom = Math.min(FH - FRAME_MARGIN * FH, S.y + S.h - G.clear);
  const safe = { x: left, y: top, w: right - left, h: bottom - top };
  const dock = { x: S.x + (S.w * (1 - k)) / 2, y: S.y + (S.h * (1 - k)) / 2, w: S.w * k, h: S.h * k };
  const map = (r) => ({ x: dock.x + (r.x - S.x) * k, y: dock.y + (r.y - S.y) * k, w: r.w * k, h: r.h * k });
  const mw = Math.min(G.monitor.w, S.w);
  const mh = Math.min(G.monitor.h, S.h - G.stand);
  const monitor = { x: S.x + (S.w - mw) / 2, y: S.y + (S.h - G.stand - mh) * G.monitor.at, w: mw, h: mh };
  const B = G.bezel;
  const screen = { x: monitor.x + B.side, y: monitor.y + B.top, w: monitor.w - 2 * B.side, h: monitor.h - B.top - B.bottom };
  const stand = G.stand ? { x: monitor.x + monitor.w / 2, y: monitor.y + monitor.h, h: G.stand } : null;
  return { frame, bar: G.bar, barTop: G.barTop || 0, stage: { ...S }, safe, inner, dock, dockInner: map(inner), k, monitor, screen, stand };
}

/**
 * A story page's comic panel (docs/shorts.md, "Story pages"), in frame pixels: the stage, a little inset.
 * board.js paints it on the slate and canvas.js keeps the page's things inside it, so whatever slides
 * or pops stays in the panel, as in a comic.
 */
export function storyPanel(format) {
  const S = (STUDIO[format] || STUDIO.vertical).stage;
  const wide = format === 'landscape';
  const [ix, top, bottom] = wide ? [22, 12, 12] : [8, 14, 8];
  return { x: S.x + ix, y: S.y + top, w: S.w - 2 * ix, h: S.h - top - bottom, r: 22 };
}

