/**
 * Draft previews (docs/shorts.md, "Previews are drafts"): `render.mjs --draft` draws every frame at
 * half resolution (the page keeps its full-size layout and Chromium paints it at device scale 0.5, so
 * a frame costs about a quarter of the pixels) and encodes fast and small. A draft carries no
 * watermark (owner, 2026-12-13): it looks like the video, only smaller; its file name says it is a
 * draft (`-draft`). Pure settings; render.mjs uses them.
 */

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
