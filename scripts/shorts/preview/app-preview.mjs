#!/usr/bin/env node
// Lay a mock of a phone video app (top tabs, action rail, caption, nav bar) over a vertical
// clip or still, to judge the safe area the way a viewer will see it. Internal preview only:
// generic icons, made-up counts, no real app branding.
//
//   node scripts/shorts/preview/app-preview.mjs <in.mp4|png> <out.mp4|png> [--caption "text"]
//
// Works at any vertical size (the overlay is drawn at 1080x1920 and scaled to the input).
import { chromium } from 'playwright';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const ci = args.indexOf('--caption');
const caption = ci >= 0 ? args.splice(ci, 2)[1] : null;
const [input, output] = args;
if (!input || !output) {
  console.error('usage: app-preview.mjs <in.mp4|png> <out.mp4|png> [--caption "text"]');
  process.exit(2);
}

const work = mkdtempSync(join(tmpdir(), 'app-preview-'));
let html = readFileSync(join(HERE, 'app-overlay.html'), 'utf8');
if (caption) html = html.replace(/(<div class="cap"><b>@opalix<\/b><p>)[^<]*/, `$1${caption.replace(/[<&]/g, '')}`);
const page = join(work, 'overlay.html');
writeFileSync(page, html);
const png = join(work, 'overlay.png');
const browser = await chromium.launch();
const tab = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
await tab.goto('file://' + page);
await tab.screenshot({ path: png, omitBackground: true });
await browser.close();

const isVideo = /\.(mp4|mov|webm|mkv)$/i.test(input);
const filter = '[1][0]scale2ref=iw:ih[ov][base];[base][ov]overlay=0:0';
const common = ['-v', 'error', '-y', '-i', input, '-i', png, '-filter_complex', filter];
execFileSync('ffmpeg', isVideo
  ? [...common, '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '26', '-c:a', 'copy', output]
  : [...common, '-frames:v', '1', output], { stdio: 'inherit' });
console.log(output);
