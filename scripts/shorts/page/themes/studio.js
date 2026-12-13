/**
 * The Opalix studio (docs/shorts.md, "Studio"): one fixed frame for every video on the channel.
 *
 *   slate       one background: the brand slate fills the frame edge to edge (board.js `studio`),
 *               the same for the whole video; the board is drawn on it in chalk. No header, no logo,
 *               no frame round it (owner, 2026-12-13: "use full screen when we can")
 *   stage       where a board's grid is fitted: the whole frame above the captions (in vertical, the
 *               apps' safe area above the captions)
 *   progress    a thin line along the very bottom edge of the frame (brand.css)
 *   surfaces    what the stage shows: the chalkboard (`board`, the default) or a terminal window on a
 *               monitor (`terminal`). A switch is an animation, not a cut: the board's chalk steps
 *               back and fades while the monitor pops up over the slate; on the way back the monitor
 *               closes and the board grows back. `browser` and `editor` are reserved for later surfaces.
 *
 * Captions, progress line and slate never change. Geometry only, no DOM: render.mjs and the tests
 * import it; canvas.js places the board and the monitor from it.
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
 * with nothing laid over its top (no header, no logo); the captions lie on it near the foot and a thin
 * progress line runs along the very bottom edge. The stage is where a board's grid is fitted: the
 * frame above the captions; `safe` is where its things may stand (DESIGN.margin of the frame from each
 * edge, inside the stage, and `clear` px off the captions). The vertical frame is laid out for the apps
 * that play it (TikTok, Reels, Shorts): everything the video says stays inside TIKTOK.safe, clear of the
 * app's own top bar, action rail and caption block, so the stage starts at y 150 (under the app's top
 * bar), stops 150 px short of the right edge, and the captions (PHONE_CAPTIONS) sit just under it.
 * The backgrounds (the slate, a story page's panel) still fill the whole frame: only what must be read
 * keeps to the stage.
 */
export const STUDIO = {
  vertical: {
    size: [1080, 1920],
    stage: { x: 54, y: 150, w: 876, h: 1080 }, // x 54-930 (the action rail is right of 930), y 150-1230 (under the app's top bar, y 40-110), above the captions (1250)
    clear: 24, // keep this far off the captions
    // The board steps back where it is (`dockK` is how far it shrinks on its way out) and fades while
    // the monitor pops up over the slate.
    dockK: 0.86,
    monitor: { w: 876, h: 900, at: 0.5 }, // the monitor's size, and where it sits in the safe area's free height (0 top, 1 bottom)
    bezel: { side: 8, top: 10, bottom: 30 }, // the monitor's frame round the screen (a chin at the bottom)
    stand: 0,
  },
  landscape: {
    size: [1920, 1080],
    stage: { x: 0, y: 0, w: 1920, h: 956 }, // the whole frame above the captions (962)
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

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

/**
 * The studio's rectangles for a format: { frame, stage, safe, inner, dock, k, monitor, screen, stand }.
 * `frame` is the slate (the whole frame); `safe` is where its things may stand; `inner` is where the
 * board's grid is fitted: the stage, trimmed so that it is centred on `safe` (with no header, the stage
 * starts at the frame's top, but the frame's top margin still keeps things off it, so a board sits in
 * the middle of where its things may stand); `dock` is the stage scaled by `k` round its centre, where
 * the board steps back to as it fades while the monitor shows; `monitor` sits in `safe` the same way;
 * `screen` is the monitor's glass, where the terminal window sits.
 */
export function studioLayout(format) {
  const G = STUDIO[format] || STUDIO.vertical;
  const S = G.stage;
  const [FW, FH] = G.size;
  const k = G.dockK;
  const frame = { x: 0, y: 0, w: FW, h: FH };
  const left = Math.max(FRAME_MARGIN * FW, S.x);
  const right = Math.min(FW - FRAME_MARGIN * FW, S.x + S.w);
  const top = Math.max(FRAME_MARGIN * FH, S.y);
  const bottom = Math.min(FH - FRAME_MARGIN * FH, S.y + S.h - G.clear);
  const safe = { x: left, y: top, w: right - left, h: bottom - top };
  const cy = safe.y + safe.h / 2;
  const half = Math.min(cy - S.y, S.y + S.h - cy);
  const inner = { x: S.x, y: cy - half, w: S.w, h: 2 * half };
  const dock = { x: S.x + (S.w * (1 - k)) / 2, y: S.y + (S.h * (1 - k)) / 2, w: S.w * k, h: S.h * k };
  const map = (r) => ({ x: dock.x + (r.x - S.x) * k, y: dock.y + (r.y - S.y) * k, w: r.w * k, h: r.h * k });
  const mw = Math.min(G.monitor.w, S.w);
  const mh = Math.min(G.monitor.h, S.h - G.stand);
  const my = clamp(safe.y + (safe.h - G.stand - mh) * G.monitor.at, S.y, S.y + S.h - G.stand - mh);
  const monitor = { x: S.x + (S.w - mw) / 2, y: my, w: mw, h: mh };
  const B = G.bezel;
  const screen = { x: monitor.x + B.side, y: monitor.y + B.top, w: monitor.w - 2 * B.side, h: monitor.h - B.top - B.bottom };
  const stand = G.stand ? { x: monitor.x + monitor.w / 2, y: monitor.y + monitor.h, h: G.stand } : null;
  return { frame, stage: { ...S }, safe, inner, dock, dockInner: map(inner), k, monitor, screen, stand };
}

/**
 * A story page's comic panel (docs/shorts.md, "Story pages"), in frame pixels: the whole frame, edge to
 * edge, with no border, shadow or margin round it (owner, 2026-12-13: "use full screen when we can").
 * board.js paints it and canvas.js keeps the page's things inside it, so whatever slides or pops stays
 * in the panel, as in a comic. What must be read still keeps to the stage (the design checks).
 */
export function storyPanel(format) {
  const [w, h] = (STUDIO[format] || STUDIO.vertical).size;
  return { x: 0, y: 0, w, h, r: 0 };
}
