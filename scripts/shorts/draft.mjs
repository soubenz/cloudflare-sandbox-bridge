/**
 * Draft previews (docs/shorts.md, "Previews are drafts"): `render.mjs --draft` draws every frame at
 * half resolution (the page keeps its full-size layout and Chromium paints it at device scale 0.5, so
 * a frame costs about a quarter of the pixels), encodes fast and small, and burns a "DRAFT" tag into a
 * corner of the picture that every app leaves visible. Pure settings; render.mjs uses them.
 */
import { TIKTOK } from './page/themes/studio.js';

export const DRAFT = {
  scale: 0.5, // device scale factor: 1080x1920 -> 540x960, 1920x1080 -> 960x540
  fps: 30,
  x264: ['-c:v', 'libx264', '-preset', 'veryfast', '-crf', '30', '-pix_fmt', 'yuv420p', '-g', '60'],
  audio: ['-c:a', 'aac', '-b:a', '96k'],
};

/** The draft frame's size in pixels for a full-size format { width, height }. */
export function draftSize(size) {
  return { width: Math.round(size.width * DRAFT.scale), height: Math.round(size.height * DRAFT.scale) };
}

/**
 * Where the tag sits, in the full-size frame's CSS pixels: vertical, at the right end of the studio's
 * header strip (y 150-214, under the app's top bar and left of its action rail, so inside TIKTOK.safe,
 * where the optional show label would go); landscape, at the header's right end.
 */
export function draftTagBox(format) {
  if (format === 'vertical') {
    const w = 150;
    const h = 44;
    const right = TIKTOK.safe.x + TIKTOK.safe.w - 16;
    return { x: right - w, y: TIKTOK.safe.y + 10, w, h };
  }
  return { x: 1920 - 40 - 170, y: 10, w: 170, h: 46 };
}

/** Browser code (page.evaluate) that lays the tag over everything; `box` from draftTagBox. */
export function addDraftTag(box) {
  const el = document.createElement('div');
  el.id = 'draft-tag';
  el.textContent = 'DRAFT';
  Object.assign(el.style, {
    position: 'fixed', left: `${box.x}px`, top: `${box.y}px`, width: `${box.w}px`, height: `${box.h}px`, zIndex: '2147483647',
    display: 'flex', alignItems: 'center', justifyContent: 'center', boxSizing: 'border-box',
    font: `800 ${Math.round(box.h * 0.6)}px system-ui, sans-serif`, letterSpacing: '0.12em', color: '#fff',
    background: 'rgba(214, 48, 49, 0.85)', borderRadius: '8px', pointerEvents: 'none',
  });
  document.body.appendChild(el);
}
