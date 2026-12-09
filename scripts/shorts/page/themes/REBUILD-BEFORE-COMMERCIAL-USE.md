# Rebuild before commercial use

Lemo-Opuscar's docs (every STYLE.md, DEMO.md, guide and image prompt) are licensed CC BY-NC 4.0
(non-commercial). The owner allowed copying them "for now" while the themes are being built
(2026-12-09). Before anything made with these themes ships commercially, rewrite every item below in
our own words (or get a commercial licence: lemomo.studio@gmail.com), then delete the copies in
`vendor-lemo/` and this file's entries.

Credit while they stay: "Lemo-Opuscar by Lemomo (LemoLab), CC BY-NC 4.0,
https://creativecommons.org/licenses/by-nc/4.0/, https://github.com/lemomo-ai/lemo-opuscar".

The MIT code we adapted is not affected (see [LEMO-NOTICE.md](LEMO-NOTICE.md)); fonts are OFL
([fonts/OFL.txt](fonts/OFL.txt)).

## Files copied whole

| File | Source | Changed | Used by |
|---|---|---|---|
| `vendor-lemo/whiteboard.STYLE.md` | `styles/whiteboard/STYLE.md` | no (licence header added) | reference for the whiteboard theme; not loaded by any code |
| `vendor-lemo/chalkboard.STYLE.md` | `styles/chalkboard/STYLE.md` | no (licence header added) | reference for the chalkboard theme; not loaded by any code |
| `vendor-lemo/precise-mechanism.STYLE.md` | `styles/precise-mechanism/STYLE.md` | no (licence header added) | reference for the mechanism theme; not loaded by any code |
| `vendor-lemo/sketchnote.STYLE.md` | `styles/sketchnote/STYLE.md` | no (licence header added) | reference for the sketchnote theme; not loaded by any code |
| `vendor-lemo/ascii-crt.STYLE.md` | `styles/ascii-crt/STYLE.md` | no (licence header added) | reference for the crt theme; not loaded by any code |
| `vendor-lemo/midcentury-toon.STYLE.md` | `styles/midcentury-toon/STYLE.md` | no (licence header added) | reference for the steps theme (technique only); not loaded by any code |

## Passages and design rules adapted from those docs

| Where | What | From |
|---|---|---|
| `index.js`, header comment (whiteboard, chalkboard, mechanism lines) | the one-line descriptions of each look ("glossy dry-erase board", "matte green slate", "wiped with a damp cloth that dries", "one flat tint per actor ringed in a darker shade of its own colour", "a grotesk for labels and mono for figures", "colour floods into each part") | whiteboard STYLE §1-2, chalkboard STYLE §1-2, precise-mechanism STYLE §1-4 |
| `themes.css`, mechanism header comment and the "Colour floods in ... thin pale wet front" comment and rule | own-colour outlines, flat tints, dye front with a pale wet edge, grotesk/mono roles | precise-mechanism STYLE §1, §2 ("Dye"), §4 |
| `themes.css`, whiteboard captions | "an off-white label with a short marker dash" (the caption design itself) | whiteboard STYLE §4 ("Burned subtitles") |
| `themes.css`, chalkboard eraser band | "the wipe leaves a faint chalk haze" | chalkboard STYLE §2 ("a very thin, even haze") |
| `board.js`, comments and choices | ghost marks at a few per cent, a soft diagonal window sheen, a slate with a fine grain and very slow mottling, light falling off away from the window | whiteboard STYLE §2, chalkboard STYLE §1-2 (the same ideas are also in the MIT code comments of wb.js and stage.js) |
| `sketch.js`, chalk theme without a visible chalk stick | "no hand, no chalk stick" | chalkboard STYLE §1 |
| `index.js` / `themes.css`, mechanism palette roles | paper `#F3F0EA`, neutral `#DDD8CF`, ink `#25282D`, one darker shade per system hue, a single red-orange accent | precise-mechanism STYLE §3 (the same values are in the MIT `demo/main.js` `PAL`) |
| `index.js`, header comment (sketchnote, crt, steps lines) | "visual notes on warm dot-grid paper", "fineliner", "translucent marker ... grey shadow", "highlighter swash"; "phosphor", "scanlines", "curved glass"; "flat colour printed a few pixels off its ink line", "paper drop shadow", "numbered medallions" | sketchnote STYLE §1-3, ascii-crt STYLE §1-2, midcentury-toon STYLE §1-2, §4 |
| `themes.css`, sketchnote / crt / steps comments and rules | marker under fineliner with a down-right grey shadow; glow and scanlines, a page break as a clear-screen; off-register fills, paper drop shadows, an ink disc with a paper numeral, a colour-block wipe | sketchnote STYLE §2-3, ascii-crt STYLE §2, §6, midcentury-toon STYLE §2, §4, §6 |
| `sketch.js`, sketchnote marker comment; `board.js` sketchnote, steps and crt comments | "paper fill, marker, shadow" order, one shadow direction; dot grid 26 px / 1.3 px; warm vignette; unlit glass, faint reflection | sketchnote STYLE §2, §5, midcentury-toon STYLE §2, ascii-crt STYLE §2 (the same values are in the MIT demo code) |
| `docs/shorts.md`, "Themes" | the short description of each theme | the STYLE.md files above |
