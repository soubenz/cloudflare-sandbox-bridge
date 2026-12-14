/**
 * The opening shot (docs/shorts.md, "Opening shot"): a short silent clip that plays full-frame at the
 * start of a video, under the progress line and the captions, before the board. render.mjs reads `opener:` with
 * parseOpener, cuts the clip's frames for each format with openerFrames, and the page (player.js) shows
 * frame k at t = k / fps until `seconds`, then cuts to the board.
 */
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');

/**
 * `opener: { video, seconds, fit }`: the clip plays for the first `seconds` of the video (default 4). `fit`: auto (default: cover when the clip's shape is close to the frame's, else
 * contain over a blurred, darkened copy of itself), cover (crop to fill) or contain. The path is relative
 * to the short.yaml, else to the repository root. Returns { file, seconds, fit } or null.
 */
export function parseOpener(spec, base, root = ROOT) {
  if (spec == null || spec === false) return null;
  if (typeof spec !== 'object' || !spec.video) throw new Error('opener: write it as { video: <path to the clip>, seconds: <how long it plays> }');
  const file = [resolve(base, String(spec.video)), resolve(root, String(spec.video))].find((p) => existsSync(p));
  if (!file) throw new Error(`opener: no file ${spec.video} (relative to the short.yaml or the repository root)`);
  const seconds = spec.seconds ?? 4;
  if (typeof seconds !== 'number' || !(seconds > 0)) throw new Error(`opener: seconds must be a number above 0, not ${JSON.stringify(seconds)}`);
  const fit = spec.fit ?? 'auto';
  if (!['auto', 'cover', 'contain'].includes(fit)) throw new Error(`opener: fit must be auto, cover or contain, not ${fit}`);
  return { file, seconds, fit };
}

/**
 * The ffmpeg filter that puts a clip of size `src` into a frame of size `dst`: `cover` scales it to fill
 * and crops the overflow; `contain` fits it whole, centred, over a blurred, darkened copy that fills the
 * frame (a 9:16 clip in a 16:9 frame); `auto` covers when the two shapes differ by less than 15 %.
 */
export function openerFilter(src, dst, fit = 'auto') {
  const ratio = src.width / src.height / (dst.width / dst.height);
  const mode = fit === 'auto' ? (Math.abs(Math.log(ratio)) < Math.log(1.15) ? 'cover' : 'contain') : fit;
  const { width: W, height: H } = dst;
  const cover = `scale=${W}:${H}:force_original_aspect_ratio=increase,crop=${W}:${H}`;
  if (mode === 'cover') return { mode, filter: `${cover},setsar=1` };
  const blur = Math.round(Math.min(W, H) / 30);
  return { mode, filter: `split[a][b];[a]${cover},boxblur=${blur}:2,eq=brightness=-0.22:saturation=0.8[bg];[b]scale=${W}:${H}:force_original_aspect_ratio=decrease[fg];[bg][fg]overlay=(W-w)/2:(H-h)/2,setsar=1` };
}

/** A clip's picture size and length (ffprobe). */
export function probeClip(file) {
  const out = execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height:format=duration', '-of', 'json', file]).toString();
  const j = JSON.parse(out);
  return { width: j.streams[0].width, height: j.streams[0].height, duration: Number(j.format.duration) };
}

/**
 * The opener's frames for one frame size ({ width, height }), as JPEGs at the render's fps (no sound), cached by the clip's bytes
 * and how they were cut: { dir, count, mode }. The page shows frame k at t = k / fps.
 */
export function openerFrames(opener, size, fps, cache) {
  const clip = probeClip(opener.file);
  const { mode, filter } = openerFilter(clip, size, opener.fit);
  const key = createHash('sha256').update(readFileSync(opener.file)).update(JSON.stringify([size, fps, opener.seconds, filter])).digest('hex').slice(0, 16);
  const dir = join(cache, 'opener', key);
  if (!existsSync(join(dir, 'done'))) {
    rmSync(dir, { recursive: true, force: true });
    mkdirSync(dir, { recursive: true });
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', opener.file, '-an', '-t', String(opener.seconds), '-vf', `fps=${fps},${filter}`, '-q:v', '2', join(dir, '%04d.jpg')]);
    writeFileSync(join(dir, 'done'), '');
  }
  const count = readdirSync(dir).filter((f) => f.endsWith('.jpg')).length;
  return { dir, count, mode };
}
