/**
 * The brand layer: one palette and one type system that every theme of the explainer videos reads
 * (docs/shorts.md, "Brand layer"). A theme chooses its board (background, surface) and its drawing
 * technique (marker, chalk, phosphor, printed cards); it may make a colour lighter or darker so it
 * reads on that board, but never changes what the colour is. So when a video switches theme between
 * boards, an actor keeps its colour, titles keep their font, and the captions and progress line
 * stay exactly where and how they were. No video shows a logo or header at the top (owner, 2026-12-13).
 *
 *   meaning colours   one hue per colour name (OKLCH degrees). A script maps its actors onto these
 *                     names (`colors: { old: blue, new: violet, live: yellow, bad: red, ok: green }`);
 *                     every theme's shade of a name stays within HUE_TOLERANCE of its hue
 *                     (themes.test.mjs checks it)
 *   neutrals          ink and grey: their lightness follows the board, they carry no hue
 *   logo              the Opalix mark's colours as in the app (a navy rounded square with a blue dot), used by
 *                     the end card (brand.css); the frame itself carries no logo
 *   type roles        hand (titles, labels, hand-written words), mono (code, terminals), sans
 *                     (captions, small UI): FONTS below, as CSS custom properties in brand.css
 *
 * No DOM code: render.mjs and the tests import it.
 */

/** The hue of each colour name, in OKLCH degrees (the hue a viewer sees, whatever the lightness). */
export const HUES = {
  blue: 262, // the index people search today (reindex: `old`)
  violet: 298, // the new version (`new`)
  yellow: 86, // the alias `live`
  red: 26, // a failure, a gap (`bad`)
  green: 156, // a search that works (`ok`)
  cyan: 214,
  pink: 356,
  orange: 58,
};
/** How far (OKLCH degrees) a theme's shade of a colour may drift from its brand hue. */
export const HUE_TOLERANCE = 12;
/** A meaning colour must stay a colour: at least this much OKLCH chroma in every theme. */
export const MIN_CHROMA = 0.06;

/** The fixed parts of the identity, identical in every theme (brand.css holds the same values). */
export const LOGO = {
  navy: '#0a0f2c', // the mark's square (the app's navy)
  blue: '#3552f2', // the app's accent: progress bar, caption edge
  blueLight: '#9aabff', // the accent on dark: the mark's dot, the studio progress line
  plate: '#151826', // the dark ink plate under the captions
  text: '#f4f5fa', // the wordmark and caption text on that plate
};
/** Type roles. `hand` is the one display face for titles and labels in every typeset theme. */
export const FONTS = {
  hand: "'Kalam', 'Funnel Display', cursive",
  mono: "'JetBrains Mono', ui-monospace, monospace",
  sans: "'Funnel Sans', ui-sans-serif, system-ui, sans-serif",
};

// --- OKLCH <-> sRGB (Björn Ottosson's matrices) -------------------------------------------------
const toLin = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const toGam = (c) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);

/** #rrggbb → { L, C, h } (h in degrees). */
export function oklch(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => toLin(parseInt(hex.slice(i, i + 2), 16) / 255));
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return { L, C: Math.hypot(A, B), h: ((Math.atan2(B, A) * 180) / Math.PI + 360) % 360 };
}

function rgbOf(L, C, h) {
  const a = C * Math.cos((h * Math.PI) / 180);
  const b = C * Math.sin((h * Math.PI) / 180);
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s];
}

/** OKLCH → #rrggbb; chroma is reduced until the colour fits sRGB, so the hue never moves. */
export function fromOklch(L, C, h) {
  let c = C;
  let rgb = rgbOf(L, c, h);
  while (c > 0 && rgb.some((v) => v < -1e-4 || v > 1 + 1e-4)) {
    c -= 0.002;
    rgb = rgbOf(L, c, h);
  }
  return `#${rgb.map((v) => Math.round(Math.min(1, Math.max(0, toGam(Math.min(1, Math.max(0, v))))) * 255).toString(16).padStart(2, '0')).join('')}`;
}

/** A theme's shade of a brand colour: its own lightness and chroma, the brand's hue. */
export const shade = (name, L, C) => fromOklch(L, C, HUES[name]);

/**
 * A full theme palette at one lightness and chroma (optionally per colour), plus its neutrals:
 * `themePalette({ L: 0.5, C: 0.15, white: '#1e1e22', grey: '#5b5852', per: { yellow: { L: 0.55 } } })`.
 */
export function themePalette({ L, C, white, grey, per = {} }) {
  const out = { white, grey };
  for (const name of Object.keys(HUES)) out[name] = shade(name, per[name]?.L ?? L, per[name]?.C ?? C);
  return out;
}

/** The reference shade of each brand colour (mid lightness), for docs and the contact sheet. */
export const BRAND_COLORS = themePalette({ L: 0.68, C: 0.15, white: '#f2f2f2', grey: '#8a8f98' });

/**
 * The colours of the dark boards (navy, black). They predate the brand layer and stay as they were
 * (navy videos render pixel for pixel as before); themes.test.mjs checks they sit on the brand hues.
 */
export const DARK_PALETTE = {
  pink: '#ff7eb6', yellow: '#ffd166', cyan: '#5ad8f5', green: '#6ee7a8', blue: '#8ab4ff',
  violet: '#c4a3ff', orange: '#ffa94d', red: '#ff6b6b', white: '#f2f2f2', grey: '#8a8f98',
};

/**
 * The vertical (phone) frame, 1080 x 1920, with the brand chrome: captions low in the frame but above
 * the ~20 % the apps cover with their own buttons and text, and the board filling the area above them,
 * under the apps' top bar (canvas.js `phoneFit`). brand.css places the captions here.
 */
export const PHONE = {
  area: { x: 24, y: 140, w: 1032, h: 1220 }, // where a scene may sit
  captions: { top: 1380, height: 140 }, // the caption band (its bottom, 1520, leaves 400 px clear)
  maxScale: 1.3,
};
