# Code adapted from Lemo-Opuscar (MIT)

Some of the explainer themes (whiteboard, chalkboard, mechanism, sketchnote, crt, steps) adapt code from
[Lemo-Opuscar](https://github.com/lemomo-ai/lemo-opuscar) by Lemomo (LemoLab), version 2.0.0. Its
code (`core/`, `tools/` and each demo's code, data and configuration) is under the MIT licence
below. Each adapted file also says in its header where it came from and what changed.

| Our file | Adapted from (Lemo-Opuscar v2.0.0) | What we took |
|---|---|---|
| `lib.js` | `core/lib.js` | `clamp`, `lerp`, `mulberry`, `hash`, `vnoise`, `TAU` (copied) |
| `marker.js` | `styles/whiteboard/demo/engine/wb.js` | marker `Stroke` (resampling, hand wobble, overshoot), `ribbon` fill, shape builders (`line`, `arc`, `circle`, `rect`, `roundRect`, `arrow`, `dashed`), single-line `text()` with its extra glyphs, `noiseTile`, `boardTile`, `drawMarker`, `drawEraser`; seeds made explicit, camera/timeline/board classes dropped |
| `chalk.js` | `styles/chalkboard/demo/js/chalk.js` | noise helpers, chalk `Stroke` (width and pressure profiles), `bake`, `partial`, the draw call; the Chinese-glyph outline baking dropped |
| `board.js` | `styles/whiteboard/demo/engine/wb.js` (`Board.render`: gradient, tile, sheen), `styles/chalkboard/demo/js/stage.js` (`noiseLayer`, `wood`, slate colours) | the board and slate backdrops |
| `sketch.js` | `styles/whiteboard/demo/engine/wb.js` (`Timeline.draw` with `by`, `penPose`) | fitting strokes and pen hops into a draw window, the floating pen's pose; the rest (reading our DOM layout, parts per element, beats) is ours |
| `sketch.js` (sketchnote marker) | `styles/sketchnote/demo/index.html` (`markerDraw`, `dropShadow`, `rrect`) | translucent marker laid as bowed broad strokes at one angle in `multiply`, clipped to the shape; the grey shadow as the shape shifted down-right minus itself; seeds and progress made per element |
| `board.js` (sketchnote, steps, crt) | `styles/sketchnote/demo/index.html` (`makeGrain`, `paper`), `styles/midcentury-toon/demo/engine/toon.js` (`textures`, `paperFinish`), `styles/ascii-crt/demo/crt.js` (the `COMP` shader) | the paper grain and 26 px dot grid; the cream paper's mottling, fibres and warm multiply vignette; the CRT glass colour, vignette formula, scanline period and faint reflection, redone in Canvas 2D without curvature or flicker |
| `index.js` (sketchnote) | `styles/sketchnote/demo/index.html` (`PL`) | the paper `#fbfaf6`, ink `#1e1e22`-like and grey marker values |
| `fonts/ems-delight.json` | `styles/whiteboard/demo/tools/svgfont2json.py` | the SVG-font-to-JSON conversion, run once to make the file (the font itself is OFL, see `fonts/OFL.txt`) |
| `index.js`, `themes.css` (mechanism) | `styles/precise-mechanism/demo/main.js` (`PAL`) | the paper, neutral and ink colours (`#F3F0EA`, `#DDD8CF`, `#25282D`) and the system hues our darker line shades were derived from |

`fonts/ems-tech.json` is the JSON file of Lemo-Opuscar's whiteboard demo, unchanged; it is font data under
the SIL Open Font License 1.1, not MIT (see `fonts/OFL.txt`).

Lemo-Opuscar's Markdown (STYLE.md, DEMO.md, guides) is CC BY-NC 4.0, not MIT. The copies we keep, and
every passage we adapted from them, are listed in
[REBUILD-BEFORE-COMMERCIAL-USE.md](REBUILD-BEFORE-COMMERCIAL-USE.md).

Nothing here uses Clawd, third-party logos or third-party interfaces from Lemo-Opuscar, nor the midcentury-toon characters (`chars.js`) or icons: the steps theme takes only the printed-card technique.

## MIT License

```text
MIT License

Copyright (c) 2026 SecondFirst Pty Ltd, trading as LemoLab

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and
associated documentation files (the "Software"), to deal in the Software without restriction, including
without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the
following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial
portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT
LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO
EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER
IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE
USE OR OTHER DEALINGS IN THE SOFTWARE.
```
