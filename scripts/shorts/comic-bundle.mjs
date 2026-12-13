/**
 * The lesson comics' character art (dashboard/src/comic-art.js) for the shorts' story pages
 * (docs/shorts.md, "Story pages"). comic-art.js imports TypeScript and JSON, which a browser cannot
 * load as they are, so render.mjs (and the tests) serve one small ES module built from it with
 * esbuild at COMIC_ART_PATH: only what the story pages draw with (the busts with their moods and
 * poses), so nothing else of the console comes along. Built once per process, in memory.
 */
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');

/** Where the page asks for it (page/story.js `loadComicArt`); no file is written there. */
export const COMIC_ART_PATH = 'scripts/shorts/page/comic-art.bundle.js';

let built = null;

/** The module's source: `bust`, `castEntry`, `MOODS`, `POSES` of comic-art.js, bundled. */
export function comicArtModule() {
  if (!built) {
    built = import('esbuild').then(({ build }) =>
      build({
        stdin: { contents: "export { bust, castEntry, MOODS, POSES } from './dashboard/src/comic-art.js';", resolveDir: ROOT, loader: 'js', sourcefile: 'comic-art-entry.js' },
        bundle: true,
        format: 'esm',
        platform: 'browser',
        write: false,
        logLevel: 'silent',
        legalComments: 'none',
      }).then((r) => r.outputFiles[0].text),
    );
    built.catch(() => { built = null; });
  }
  return built;
}
