# Shorts: explainer videos from a lesson

`scripts/shorts/render.mjs` turns a lesson concept into a short explainer video in two
formats from one script and one narration:

- **vertical**: 1080×1920, for TikTok, Reels and Shorts. The board fills the area above the
  captions, under the apps' top bar (see [Brand layer](#brand-layer)); the lowest ~20% stays clear
  for the app's own buttons. No video carries a logo or header at the top (owner, 2026-12-13).
- **landscape**: 1920×1080, for websites. The picture is centred and large, and the
  terminal sits beside it when one is shown.

Each format is an H.264 + AAC MP4 at 30 fps. Every render also writes a poster frame
(`<id>-landscape.jpg`) and a WebVTT caption sidecar (`<id>.vtt`) for embedding.

The style follows KodeKloud's whiteboard explainers. There is **one idea per video and
one running example**, drawn on a board that **builds up slowly**. Every narrated
phrase adds or animates one small thing on the word that names it: a chip pops in, an
arrow draws itself, a title writes itself on, a packet travels, a dashed box circles
what is being discussed, a ring pulses. When a board is full, a **page break** erases
it and a new page starts. Each actor has one colour everywhere, on chips, nodes,
packets and terminal highlights. Terminal output in a video is real.

The default look is the site's navy: `#0a0f2c` with a soft top light, a gentle navy
gradient and the site's faint dot grid. Outlines and text are a slightly bluish white.
`theme: black` gives the near-black of the KodeKloud reference, and six more looks
(`whiteboard`, `chalkboard`, `mechanism`, `sketchnote`, `crt`, `steps`) are described under
[Themes](#themes). `theme: studio` is the channel's own frame: a fixed Opalix studio whose stage
shows a chalkboard or a terminal on a monitor ([Studio](#studio)); its boards can use the
[Drawing tricks](#drawing-tricks), and its story pages the lesson comics' look ([Story pages](#story-pages)). All of them share one palette, one type system and one chrome (the
[Brand layer](#brand-layer)), and a video may switch look between boards
([Per-board theme](#per-board-theme)).

The sample is `labs/see-how-tools-reach-an-agent/learn/short.yaml`: the four MCP explainers
of `docs/research/mcp-gateway-scripts.md` (what is MCP, why an MCP gateway, virtual servers,
when a tool fails) plus an A/B cut of the second one's hook. Each script row is one segment
and one board page, and the segment's `vo` is the row's VOICE word for word.

## Approval (owner rule, 2026-10-31)

Nothing is rendered or narrated until the owner has approved that video's transcript.

1. Write or change one video's script (docs/research/<topic>-scripts.md, or the lab's short.yaml).
2. Post the full spoken text of that video in chat, page by page, grouped by scene.
3. Revise it with the owner until they validate the transcript.
4. Ask the owner for the green light to build that video, and render only after a clear yes.

One video at a time: approval of one video's transcript or build never covers another video,
and any change to an approved transcript needs approval again.

## Render

```bash
npm ci                     # once: yaml + playwright (Chromium comes from PLAYWRIGHT_BROWSERS_PATH)
export CLOUDFLARE_API_TOKEN=...      # Workers AI; CLOUDFLARE_ACCOUNT_ID optional (else the token's first account)
node scripts/shorts/render.mjs labs/see-how-tools-reach-an-agent/learn/short.yaml --stills 6
```

| Option | What it does |
|---|---|
| `--formats vertical,landscape` | which formats to draw (default: both) |
| `--video <id>[,<id>]` | render only these entries of `videos` (default: all) |
| `--out <dir>` | where files go (default `scripts/shorts/.out/`, gitignored) |
| `--stills <n>` | also save n representative frames per format as PNG |
| `--at <t>[,<t>]` | save frames at these times only, no MP4 (fast way to check a layout) |
| `--from <s> --to <s>` | render only this excerpt of the video (seconds), with its audio cut to the same span: `<id>-<format>-<from>-<to>s.mp4`, no poster (a test clip of one passage; the whole video's narration and checks still run) |
| `--draft` | a quick low-quality preview (see [Previews are drafts](#previews-are-drafts)): half resolution, fast encode, no watermark; files end in `-draft` |
| `--check` | make the narration, check the length and holds (and, in the studio, the [Design rules](#design-rules)), write `<id>.timeline.json` and `<id>.vtt`; no frames |
| `--strict` | fail on hold warnings instead of printing them |
| `--workers <n>` | browser pages drawing frames in parallel (default 3) |
| `--theme <name>` | draw everything in this theme instead of the script's `theme:`, boards' own `theme:` included (to compare looks with `--at`, or a mixed video with its base look only) |
| `--sfx <dir>` | mix the channel's [sound effects](#sound-effects) under the narration, from the sounds downloaded for this delivery into `<dir>`; without it, no effects and the same files as before |

Output per video: `<id>-vertical.mp4`, `<id>-landscape.mp4`, `<id>-landscape.jpg`,
`<id>.vtt`. A 2-minute video takes several minutes per format on 4 cores. Never commit a
rendered video.

### Previews are drafts

Owner rule: every preview (a test clip, a cut to look at) is rendered **low quality first**, with
`--draft`; full quality only when the owner asks for it.

```bash
node scripts/shorts/render.mjs <short.yaml> --formats vertical --draft --from 29.3 --to 59.4
```

A draft draws every frame at **half resolution**, 540×960 (vertical) or 960×540 (landscape): the page
keeps its full-size layout and Chromium paints it at device scale 0.5, so it is a real half-size
render, not a full one scaled down, and each frame costs about a quarter of the pixels. It is 30 fps,
x264 `-preset veryfast -crf 30` and AAC 96k (`draft.mjs`). Nothing is burnt into the picture (owner,
2026-12-13: no "DRAFT" tag); only the file name says it is a draft: files end in `-draft`
(`<id>-vertical-draft-29.3-59.4s.mp4`), and a draft writes no poster. To see a draft as the app shows it,
scale the app's UI overlay to the draft's size (`[1:v]scale=540:960[ui];[0:v][ui]overlay`).

## The 3-minute rule

Write one video per lesson concept. A `short.yaml` holds a list of `videos`, and no
video may run longer than **180 s**. If one would, the render fails before drawing a
single frame, and the message names the segment to trim:

```
render: video "gateways" would run 184.3 s (narration 182.0 s), over the 180 s limit by 4.3 s.
Trim segment "deep-dive" (150.0 s of narration) by at least 4.3 s, or split this video in two.
```

Aim for 1.5-3 minutes and one concrete example. The narrator can speak at a normal
pace (150-200 words a minute) when the picture builds in small steps. Never slow the
voice down to fill time: add a step to the example instead. The one exception is a stock voice that
reads too fast to follow (Workers AI's arcas reads about 197 words a minute): `pace.tempo` slows every
clip, pitch kept, to a natural 170-180 words a minute (the reindex video uses 0.89); check the takes
with Whisper after the stretch.

## Writing a video

```yaml
voice: workers-ai:arcas         # or dir:<folder>, see "Pre-made narration"
theme: navy                     # navy (default) | black | whiteboard | chalkboard | mechanism | sketchnote | crt | steps | studio (story: a page's own, see "Story pages")
captions: small                 # off | small | karaoke
pace: { gap: 0.7, tail: 2.0 }   # see "Pace"
colors:                         # one colour per actor, used everywhere
  agent: blue
  weather: cyan
  gateway: violet
videos:
  - id: mcp-what-a-tool-is      # file names
    title: What a tool is, and what MCP adds
    segments:
      - id: hook
        vo: >-                  # spoken and captioned word for word; one audio clip
          Ask an AI agent: is it snowing in Leeds right now? ...
        scene:                  # opens a canvas; it stays until a later segment opens another
          id: hook
          elements:
            q: { type: title, text: "How does an agent know today's weather?", pos: [500, 140], underline: true }
            agent: { type: node, icon: agent, label: Agent, color: agent, pos: [180, 450] }
        beats:                  # changes to the canvas, each on a word of this segment's vo
          - { show: q }                          # no `at`: as the segment starts
          - { at: "It answers", show: agent }
      - id: tool
        vo: The fix is to give the agent a tool. ...
        beats:                  # no `scene`: keeps building the canvas above
          - { at: "give the agent a tool", ring: agent }
```

A video may also set `endCard: { title, sub, trademarks }` (default: the video's title and
"Hands-on lab · opalix") or `endCard: false`. The end card eases in over a dimmed board after the
last word. `trademarks` adds a small line under it: it is on automatically when the video shows a
brand mark, naming those brands ("Trademarks (GitHub and Python) belong to their owners …"); `true`
forces the generic line, a string replaces it, `false` leaves it off. The render prints the line so
it can go in the video description too (see [assets.md](assets.md)).

### Opening shot

A video may open on a short silent clip (an approved AI opening shot, `scripts/shorts/openers/`) that
plays full frame for its first seconds while the narration starts over it, then cuts cleanly to the board:

```yaml
videos:
  - id: distributed-tracing
    opener: { video: scripts/shorts/openers/tracing.mp4, seconds: 5 }   # file-wide works too
```

| key | what it does |
|---|---|
| `video` | the clip, relative to the short.yaml or the repository root; its sound is never used |
| `seconds` | how long it plays from 0 s (default 4); at most the clip's length and less than the video's |
| `fit` | `auto` (default): fill the frame (scale and crop) when the clip's shape is within 15 % of the frame's, else fit it whole, centred, over a blurred, darkened copy of itself. So a 9:16 clip fills the phone cut and is pillarboxed in the widescreen one. `cover` always crops to fill, `contain` always fits whole |

The clip sits over the board and under the chrome: the progress line and the captions stay drawn on it,
as on any hook. Nothing on the board shows through it, and at `seconds` it
is gone in one frame. The board plays on underneath, so whatever the hook page shows from the start
(the `visible` kicker and title) is already written at the cut; cue the hook's other things after it.
While it plays, the board's sound effects are silent (the intro sting and a video's own extra sounds
still play), and the design checks start at the cut. The renderer cuts the clip's frames per format at the
render's fps with ffmpeg (`opener.mjs`, cached in `scripts/shorts/.cache/opener/`) and the page shows
frame k at t = k / fps (`player.js`); `opener.test.mjs` tests it. Pick `seconds` on a word boundary from
the `--check` timings, and look at the cut with `--at` either side of it.

Start each video with a question hook: a `kicker` (small blue capitals) and a
hand-written `title`, plus a picture that reads at a glance. Then set up the running
example. End with a recap ("Focus on what just happened.") and a one-line call to
action that opens the lab.

**Cues.** An `at:` is a phrase from the segment's `vo` (the beat lands just before its
first word is spoken; `phrase #2` picks its second occurrence) or a number of seconds
from the start of the segment's voice. Punctuation and case don't matter. A phrase
that is not in the `vo` fails the render, naming the segment.

### Pages

One board shouldn't carry everything. A scene can list `pages`, and each element says
which page it is on. Aim for 3-6 elements per page; more than `pace.pageMax` prints a
warning. An element with no `page` is a carry-over: it stays on the board across page
breaks, which suits a small running-example chip or tag.

```yaml
scene:
  pages:
    - { id: mesh }                                   # the first page is on show from the start
    - { id: bundle, title: "Support's bundle" }      # a title writes itself on as the page opens
    - { id: lab, title: "In the lab", titlePos: { landscape: [450, 62], vertical: [500, 50] } }   # or one place per format
  elements:
    a1: { type: node, page: mesh, label: Support, pos: [150, 300] }
    aB: { type: node, page: bundle, label: Support, pos: [190, 250] }
    tag: { type: chip, text: "toy-tools", pos: [880, 40], visible: true }   # carry-over
```

A beat turns the page:

```yaml
- { at: "But should every agent", page: bundle, transition: erase, pause: 0.8 }
```

| transition | what happens (in `pace.pageTransition`, 0.6 s by default) |
|---|---|
| `erase` (default) | a soft chalky band sweeps the board left to right; what it passes fades and drifts up |
| `slide` | the old page slides away to the left and fades |
| `zoom` | the old page shrinks a little and fades |
| `fade` | the old page fades |

The new page's elements then enter on their own beats (or with `visible: true`, as
the page opens). Arrows and packets go with the page of the element they start from.
The dashed focus box is cleared at each page break.

**Pauses.** `pause: <seconds>` on any beat opens that much silence in the narration
just before its cue word, and everything after it moves later. The beat itself fires as
the silence starts. Keep silence short (the owner's rule, 2026-12-09: pauses after every line sound
stop-start): at most 0.35 s between sentences of a page (`maxPause`), 0.6 s between pages (`gap`
plus each clip's own edges) and about 0.8 s at a scene change (a `pause: 0.2` on its first beat).
Never open a silence to wait for the drawing; the wipe and the drawing happen while the voice
talks, and a board that needs longer gets fewer things, not a pause. A beat
with no `at` pauses before the segment's first word (use that, not the first word as
`at`, to pause at the very start).

When two cue words are closer than `minBeatGap`, put the pause on its own beat at the
second cue (`{ at: "and five servers", pause: 1.1 }`, then `{ at: "and five servers",
show: sl }`): the quiet opens at the phrase break and the element lands on its word.

**Title cards.** `card: { kicker, title, hold }` shows a brief title card over the
dimmed board between topics. The narration pauses for it: 0.5 s in, `hold` (default
`pace.cardHold`), and 0.5 s out. It can share a beat with a page break.

### Elements

Elements sit on a 1000 × 700 grid; `pos: [x, y]` is the element's centre. The grid is
scaled to the frame, so one scene serves both formats. A dense scene can instead be laid out
twice: `grid: { landscape: [1600, 800], vertical: [1000, 1040] }` on the scene, and on any
element `vertical: { pos, size, scale, width, ... }` / `landscape: { ... }` overrides (a `move`
target may be `{ landscape: [x, y], vertical: [x, y] }` too). `regions: { <format>: { canvas,
split } }` on the scene moves the canvas or the split terminal for one format (see
`REGIONS` in `page/canvas.js`); video 1 uses it to fill the top ~60% of the vertical frame and
give the landscape terminal 45% of the width. Every element starts hidden
unless it has `visible: true`. Any element takes `color` (an actor from `colors`, or a
palette name: pink, yellow, cyan, green, blue, violet, orange, red, white, grey), `scale`
and `page`. On the navy theme, every palette colour keeps at least 5:1 contrast,
including on the lightest part of the gradient.

Entrances take `pace.enter` (0.7 s). Boxes and chips pop with a little overshoot,
text and titles write themselves on, and arrows draw from tail to head. A soft ring
then pulses on the element as it lands (`pace.pulse`; set `pulse: false` on one
element to skip it).

| type | fields |
|---|---|
| `kicker` | `text`: the small blue capitals above a hook (studio) |
| `title` | `text`, `size`, `width` (a number, or `auto` to fit the words), `underline`: a hand-written heading that writes itself on |
| `text` | `text`, `size`, `width`, `font` (hand, mono or sans) |
| `chip` | `text`, `sub`, `icon`, `font`: a rounded pill (a letter, a tool name, a status) |
| `node` | `label`, `sub`, `icon`, `width`: a box for an actor (agent, server, gateway) |
| `circle` | `text`: a small round node |
| `bubble` | `text`, `side` (left or right), `width`, `stamp`, `stampAt`, `tag`, `thought`: a chat bubble (`stamp: "Guess"` lands a small stamp on its corner; in the hand-drawn themes it slams on `stampAt` seconds after the bubble starts drawing, default 1.6, once its words are written). `tag: "Customer"` names who speaks on a pill at its top edge; `thought: true` is a thought (on a story page: a round bubble trailing two circles) |
| `chat` | `title`, `logo`, `messages: [{ text, side, color, logo }]`, `width`, `highlight`: a chat window; `mark` lights words in it; `logo` puts an allowed brand mark in the title bar or a message |
| `box` | `label` (`\n` breaks it), `labelSize`, `size: [w, h]`, `dashed` (default true), `labelAt: bottom`: a box drawn round other elements (declare it before them) |
| `dots` | `n`, `size`, `gap`, `row`: a crowd of small dots (ten agents, twenty servers) |
| `stamp` | `text`, `rotate`, `size`: a rubber stamp ("GUESS", "LEFT OUT") |
| `icon` | `icon` (a built-in) or `id` (a library icon), `size`, `label`, `labelSize`: an icon, recoloured to the element's colour |
| `logo` | `id` (a brand of the asset library), `size`, `label` (default: the product's name; always shown), `labelAt: below`, `labelSize`: a brand mark in its permitted colours with its name beside it |
| `list` | `items: [text or { text, color, icon }]`, `title`, `titleSize`, `row`, `cols`, `gate`, `font`: a stack, row or grid of chips. With `gate: true` each item appears on its own beat (`show: list/0`); `ring`, `color` and `text` also take `list/0` |
| `card` | `title`, `lines`, `highlight: [{ id, match, lines, color }]`: a dashed box of code-like lines. A line may be `{ text, reveal: <highlight id>, size }`: its room is kept and it shows when that highlight is marked; `size` sets its font (a prose line under a code one) |
| `arrow` | `from`, `to`, `head: false` (a plain line), `label`, `labelSide` (below), `labelSize`, `labelWidth` (wraps the label), `dashed`, `offset`: drawn from box edge to box edge, following moves |
| `mesh` | `from`, `to`, `via`, `stagger`, `dashed`, `width`, `opacity`, `label`, `labelPos`, `labelColor`: many lines at once, from every dot or list chip of `from` to every one of `to` (or each to and from a hub `via`), drawn `stagger` seconds apart; its `label` is a count that `text:` can change. Like arrows, meshes don't count towards `pageMax` |
| `packet` | `on` (an arrow), `label` (`\n` stacks it in rows), `reverse`, `dur`, `stay`, `lift`, `scale`: a pill that rides an arrow when it gets `travel` |
| `stack` | `label`, `sub`, `size: [w, h]` (the front card), `n` (cards, 3), `offset`, `labelSize`, `subSize`, `font`: a labelled stack of cards, a whole collection as one thing (an index of twelve articles); `text: { id: { sub: "..." } }` changes its second line |
| `figure`, `figures`, `bar`, `count`, `versus`, `timeline`, `magnifier`, `panel`, `bracket` | the drawing tricks: see [Drawing tricks](#drawing-tricks) |
| `person`, `desk`, `windows`, `caption`, `soundword` | a story page's things: see [Story pages](#story-pages) |
| `terminal` | `command`, `output` (verbatim), `show: "0-2,5-10"` (which output lines; gaps show as "…"), `clip`, `dedent: true` (drop the blank left margin every output line shares, such as a right-aligned counter's padding, so a line fits a narrow window), `highlight: [{ id, match, lines, color, command }]` (`command: true` also lights it in the typed command), `size` (font px), `title`, `prompt`, `mask`, `typingSeconds`, `lineGap` (seconds per printed line, default 0.07; a watcher that prints every 0.1 s uses 0.1, so its lines arrive at their real pace), `follow: true` (scroll to the newest printed line, like `tail -f`) |

Built-in icons: agent, server, gateway, key, clock, cloud, warn, check, cross, user, log, model,
shield, sun, calendar, mail, search.

**Brand marks and library icons** ([assets.md](assets.md)). `scripts/shorts/page/assets/` holds
brand marks we may show and a set of generic icons, each listed in `manifest.json` with its source,
licence, owner and the owner's rules. `logo: <brand>` puts a mark on a chip, node, list item, chat
(its title bar) or chat message, and `type: logo` shows one on its own. Library icons (database,
lock, terminal, document, warning, money, weather, chat, ...) work anywhere an `icon:` does; a
built-in name wins, and `icon: "lib:server"` picks the library one. Marks keep the colours their
owners permit and are never recoloured, struck through or dimmed; icons take the element's colour.
A brand the manifest does not allow (ChatGPT, Claude, MCP, Docker, ...) fails the render with the
reason: write its name in text instead. Today GitHub, Kong and Python are usable.

### Beats

A beat is `{ at, ... }` with one or more of:

| key | effect |
|---|---|
| `show: [ids]` / `hide: [ids]` | pop in / fade out (`stagger: 0.2` spaces several out) |
| `ring: [ids]` | a ring pulses round each, "look here" |
| `focus: [ids]` | a dashed box round all of them, until the next `focus` (`focus: []` clears it) |
| `travel: [packets]` | send packets along their arrows |
| `dim: [ids]` / `undim: [ids] or all` | fade to the background, and back |
| `move: { id: [x, y] }` | glide to a new place (arrows follow) |
| `text: { id: "new text" }` | change what an element says (`{ id: { sub: "..." } }` changes a node's or chip's small second line) |
| `strike: [ids]` | a red line draws through each, corner to corner |
| `color: { id: actor }` | recolour (a server that failed turns red) |
| `layout: split` / `layout: canvas` | bring the terminal in (landscape: right; vertical: under the canvas) or send it away; the canvas glides to make room |
| `surface: terminal` / `surface: board` | the same, said as a studio surface ([Studio](#studio)); any theme reads it as `split` / `canvas` |
| `value: { id: n }` | a `bar` or `count` rolls to `n` (over its `roll` seconds) |
| `scribble: [ids]` | a red zigzag scratches each out, left to right |
| `drop: [packets]` | a packet stops where it is, falls, tips over and turns grey (a search that got nothing) |
| `page: id`, `transition` | turn to another page (see "Pages") |
| `pause: <seconds>` | open a silence in the narration before this beat's word |
| `card: { kicker, title, hold }` | a brief title card between topics |
| `run: terminalId` | the terminal types its command and prints its output |
| `mark: [highlightIds]` | light highlights in a terminal or card |
| `sfx: false` / `sfx: <role>` | no [sound effect](#sound-effects) for this beat / this role instead of the automatic one (a list for several) |
| `look: { id: mood }` / `look: { id: { mood, pose } }` | a story page's person changes mood (tired, worried, pleased, surprised, none) or pose (phone, typing, shrug, none) ([Story pages](#story-pages)) |

Only one terminal shows at a time: the one run last. Its command line stays pinned at
the top, and the output scrolls only to keep the latest highlight in view.

### Real output only

Paste terminal output exactly as the command printed it in the lab: run it in a
session, or against the lab's own services started from its `manifest.yaml`. Don't
edit it. Use `show` to pick lines and `clip` to shorten long ones on screen (`dedent` only drops the
blank left margin all the lines share). Anything
token-shaped (`Bearer …`, `sk-…`, `api_key=…`) is masked to `••••••••` in commands,
output and cards before it reaches a frame. Add `mask:` regexes for anything else that
must not show. A `card` is an illustration (say so in its title); a `terminal` is a
real run.

### Captions

`captions: small` (the default) shows one plain subtitle line: in the safe lower area
of the vertical frame, and at the bottom of the landscape frame. `karaoke` shows big
2-4 word blocks with the spoken word highlighted. `off` shows none. Either way,
`<id>.vtt` holds the subtitles for a web player.

## Pace

Slow is the default. Everything is in `pace:` (seconds unless noted), file-wide or per
video:

| key | default | what it is |
|---|---|---|
| `enter` | 0.7 | an element's entrance: pop with overshoot, write-on, draw-on |
| `pulse` | 1 | 1: a soft ring pulses on each element as it lands; 0: none |
| `packet` | 1.2 | seconds per hop for a travelling packet (or `dur` on the packet) |
| `beatHold` | 2.5 | a segment's last beat holds at least this long before the next voice starts |
| `minBeatGap` | 2.0 | warn when an element appears sooner than this after the one before |
| `pageTransition` | 0.6 | a page break |
| `themeTransition` | 0.8 | the wipe from one board's theme to the next (see "Per-board theme") |
| `pageMax` | 6 | warn when a page (or a scene without pages) has more elements than this, not counting arrows, packets and the terminal |
| `cardHold` | 1.4 | a title card's hold |
| `drift` | 4 | a very small, slow camera drift on the board, in grid units (0: still) |
| `gap` | 0.7 | quiet between two segments |
| `maxPause` | 0.6 | longest pause kept inside one clip (between two sentences of a page) |
| `tempo` | 1 | narration speed: 0.89 plays each clip 11 % slower, pitch and formants kept (Rubber Band where ffmpeg has it, else `atempo`); pauses are capped after the stretch |
| `lead` / `tail` | 0.3 / 2.5 | quiet before the first word / hold after the last (the end card shows here) |
| `transition` | 0.7 | a soft cross-fade between scenes |
| `typing` | 16 | characters per second when a command is typed |
| `minOutputHold` | 4.0 | terminal output stays at least this long after its last highlight |
| `minStep` | 3.5 | a step of a legacy `diagram` visual stays at least this long |
| `captionWords` | 4 | most words in one karaoke caption |

When a scene would close (or the terminal leave) too soon after its last highlight,
or a segment's last beat wouldn't get its `beatHold`, the next segment waits. A hold
that can't be fixed that way, a crowded page, or elements that arrive too close
together are printed as warnings naming the segment and the cue. `--strict` makes
warnings fail the render.

## Themes

`theme:` sets the look, file-wide or on one video. The same script renders in every theme: layouts,
cues, pages and beats don't change, only how things look and how they draw on. Compare them on stills
before choosing: `node scripts/shorts/render.mjs <short.yaml> --video <id> --theme whiteboard --at 40,75`.

| theme | look | how things enter | page break (`erase`) |
|---|---|---|---|
| `navy` (default), `black` | outlines in pastel neon on a dark board | pop with overshoot, a soft pulse as they land | a chalky band sweeps the board |
| `whiteboard` | dry-erase marker on a glossy white board (faint ghost marks, a window sheen) | every outline, arrow, icon and hand-written word is **drawn stroke by stroke** by a floating marker in the element's colour, which flies in, writes and parks off the board | a felt eraser sweeps the board |
| `chalkboard` | chalk on a matte green slate in a wooden frame | the same drawing in grainy chalk, with no visible hand or stick | the wipe leaves a damp streak that dries |
| `mechanism` | a colour-coded technical plate: warm paper, each actor a flat tint ringed in a darker shade of its own colour, a grotesk for labels and mono caps for figure lines | colour floods in from the left of each part | a paper band with an ink rule |
| `sketchnote` | visual notes on warm dot-grid paper: wobbly fineliner outlines in each actor's colour, translucent marker of the same hue under them with a grey shadow down-right, an orange highlighter swash under titles; words stay typeset in Kalam | outlines and arrows are drawn stroke by stroke (no visible pen), then the marker is laid; words write on left to right | a clean paper band slides across |
| `crt` | a black phosphor screen: everything glows in its own colour, fine scanlines, a vignetted glass in a dark bezel; the terminal is set 12% larger and brighter so its output reads on a phone | as navy, without the pop | a bright scan front (a clear-screen) |
| `steps` | printed step cards on cream paper: each part a flat tint printed a few pixels off its line, a paper drop shadow, circles as numbered medallions (a disc in the actor's colour, an ink numeral); the technique of Lemo-Opuscar's mid-century style, no characters | pop with a back-ease | a colour block wipes across |
| `studio` | the Opalix studio ([Studio](#studio)): one background, the brand slate edge to edge, full screen with no header or logo, and a stage that shows the board in chalk or a terminal on a monitor | drawn in chalk, as `chalkboard` | a damp cloth, as `chalkboard` |
| `story` | a story page in the studio ([Story pages](#story-pages)): the captions and stage of the studio, and a comic panel in the lesson comics' look filling the whole frame; for a page of a studio video, not a video's base | pop with overshoot; a sound word slams on | a chalky band in the panel's colour (use `slide` between story pages) |

`sketchnote` is meant as a base look; `crt` suits terminal and log boards, `steps` recipe and summary
boards. All three are `mixable`: they use the brand's three fonts exactly, so they can share a video
(see [Per-board theme](#per-board-theme)). The older themes can be mixed too, but whiteboard and
chalkboard write words with their own single-line hands and mechanism sets labels in a grotesk, so a
switch to or from them changes the look of the words; the render prints a note when a video does it.

**Using the hand-drawn themes (`whiteboard`, `chalkboard`).** Nothing new is needed in the script.
What to know when writing one:

- **What is drawn and what stays typeset.** Outlines (chips, nodes, boxes, circles, bubbles, cards,
  chats, list chips, dots), arrows and meshes, built-in and library line icons, and all text in the
  hand font (titles, kickers, `text`, chip and node labels, box, icon and list titles, bubble and chat
  text, arrow and mesh labels, card titles) are drawn as strokes. Code stays typeset in mono and
  readable: `font: mono` chips, `sub:` lines, card lines, packets, the terminal. Stamps and brand marks
  stay as they are (a brand mark is never redrawn).
- **The handwriting** is a single-line font (EMS Tech on the whiteboard, EMS Delight in chalk) that
  covers Latin letters, digits, ASCII punctuation and `· → ← × − ✓ ° ² ± … ≈ μ`. A text with any other
  character (accents beyond Latin-1, CJK) stays in the typeset hand font, so nothing is lost. Emoji stay
  emoji. Small-caps titles are written in normal case.
- **Timing.** An element draws over 0.35-1.8 s, longer for more ink (a long title up to 2.4 s), starting
  on its cue: its outline first, then its words. `pace.enter` still times fades and arrows' labels, but
  the stroke speed comes from the amount of ink. Leave about 1.5 s between two big elements, or the
  pens overlap (up to three markers show at once). Pulses are off: the drawing is the landing. A `ring`
  beat draws a loop round the element, holds it about 2.4 s and fades it. `focus` draws a dashed loop,
  `strike` a red line.
- **Text changes** (`text: { id: ... }`) rewrite the words on their beat; a `color:` beat recolours
  the ink at once.
- **Layout.** Keep the same sizes as for navy (hand text at 24 px or more). The handwriting is fitted
  into the space the typeset words take, so nothing reflows between themes.
- **Rendering cost.** A hand-drawn frame takes about twice as long as a navy one (about 0.45 s per
  frame in landscape on this machine, mostly encoding the textured board), so budget roughly 15 minutes
  per format for a 3-minute video with 3 workers. Chalk is about half as slow again.

The engines live in `scripts/shorts/page/themes/` (`sketch.js` reads each element's layout and
schedules its strokes, and lays sketchnote's marker; `marker.js`, `chalk.js` and `board.js` draw them;
`board.js` also paints the sketchnote, steps and crt boards).

### Brand layer

One palette and one type system that every theme reads, in `scripts/shorts/page/themes/brand.js`
(values) and `brand.css` (the chrome):

- **Meaning colours.** Each colour name has one hue (OKLCH degrees in `HUES`): blue 262 (reindex:
  the old index), violet 298 (the new index), yellow 86 (the `live` alias), red 26 (a failure, a
  gap), green 156 (a search that works), plus cyan, pink and orange. A theme picks the lightness
  that reads on its board (dark ink shades on paper, bright phosphors on black) but never the hue:
  `themes.test.mjs` checks that every theme's shade of every colour is within 12° of the brand hue
  and keeps some chroma. New themes build their palette with `themePalette({ L, C, white, grey })`;
  fills (marker, printed tints, medallions) are the same hue made light. Ink and grey are neutrals.
- **Type roles.** Kalam for titles, labels and hand-written words; JetBrains Mono for code,
  terminals and packets; Funnel Sans for captions and small UI (`FONTS`, `--brand-hand`,
  `--brand-mono`, `--brand-sans`).
- **Chrome.** Only two things: small captions (one line of Funnel Sans on a dark plate with a blue
  edge) and a thin progress line (6 px, the brand blue on a faint dark track) along the very bottom
  edge of the frame. They look the same on every board and stay put when the theme changes. There
  is no logo and no header at the top of any video (owner, 2026-12-13: "remove Opalix from the
  top"); the progress line, which lived in the studio's header, moved to the bottom edge, where it
  never meets the captions (they sit well above it). In vertical the caption band is at 1380-1520
  px (1250-1380 in the studio). On TikTok the app's own bar covers the bottom edge, so there the
  line is mostly hidden; it shows on Shorts, Reels, the site and in widescreen.
- **Phone layout.** In vertical, the scene (its board, and the terminal when it has one) is scaled
  and centred into the area above the captions (`PHONE.area`, 1032 × 1220 px), and a
  page whose things sit high on the board is moved down so they are centred, during its page break
  (a page that brings the terminal in keeps its place). A scene's own `regions` still apply; they go
  through the same fit. Landscape is unchanged.

The brand captions and the phone layout are on for every video except one drawn only in navy or
black, which keeps its original look (its progress line moved to the bottom edge and its logo is
gone too). `brand: true` (file-wide or per video) turns the brand
chrome on for navy too, `brand: false` off elsewhere, and `phoneFit: true|false` sets the phone
layout on its own.

### Per-board theme

A page (a board) can carry its own look; the scene can too. Anything without one uses the video's
`theme:`, the base.

```yaml
theme: sketchnote
...
scene:
  pages:
    - { id: s1 }
    - { id: s2, theme: crt, title: "Delete and rebuild" }   # a terminal board
    - { id: s7, theme: steps, title: "The recipe" }         # a summary board
```

The look changes only at a page break. The scene is drawn once per theme it uses, each in its own
layer with its own board; when a page break changes theme, the old theme's page break runs, and just
behind it the new layer (board and all) is wiped in from the left with a soft edge, in
`pace.themeTransition` (0.8 s). The captions and the progress line are outside the layers and never move.
Carry-over elements are redrawn in the new look as the wipe passes them. The end card wears the theme
of the last board.

Guardrails, printed as warnings by every run (`--check` included; `--strict` fails on them):

- more than **3** switches in one video;
- the base theme covering less than **70 %** of the runtime.

Keep mixing for boards that do something different (a terminal, a recap). To compare, render the same
moments with `--theme <base>`, which drops the boards' own themes.

Some themes (whiteboard, chalkboard, mechanism, sketchnote, crt, steps) adapt code from Lemo-Opuscar by Lemomo (LemoLab), MIT, https://github.com/lemomo-ai/lemo-opuscar

The adapted files are listed in `scripts/shorts/page/themes/LEMO-NOTICE.md`. Lemo-Opuscar's style docs are CC BY-NC 4.0: the copies kept in
`themes/vendor-lemo/` and the passages adapted from them are listed in
`themes/REBUILD-BEFORE-COMMERCIAL-USE.md` and must be rewritten before commercial use. The
single-line fonts are SIL OFL 1.1 (`themes/fonts/OFL.txt`).

## Studio

`theme: studio` is the channel's fixed frame (`scripts/shorts/page/themes/studio.js`), the same for
every video:

- **Full screen** (owner, 2026-12-13: "use full screen when we can"). The brand slate fills the frame
  edge to edge, in both formats: no wall round it, no inset panel, no border, no frame, and only a
  faint fall-off at the corners. It never changes during a video, and the board is drawn on it. A
  story page's panel fills the whole frame the same way ([Story pages](#story-pages)); the terminal's
  monitor still pops up over either.
- **No header and no logo.** Nothing is laid over the top of the slate (owner, 2026-12-13: "remove
  Opalix from the top"; the slim header with the logo, the show label and the progress line is gone).
  The progress line is a thin line along the very bottom edge of the frame, and the captions are the
  brand chrome's plates ([Brand layer](#brand-layer)), on the slate.
- **A stage** from the top to the captions (vertical 876 × 1080 px at x 54, y 150, under the apps' top
  bar; landscape the full width, 1920 × 956 px from the top), where a **surface** sits: a board's grid
  is fitted to it, centred on where its things may stand (the stage within the
  [Design rules](#design-rules)' margin from the frame's edges, clear of the captions); in vertical,
  a page is centred in that room. The backgrounds are full bleed, but text and key drawings keep to
  this room; use it to draw a sparse board bigger, not to add things. A scene's own `regions` don't
  apply in the studio.
- **The apps' safe area.** TikTok (and, less, Reels and Shorts) lays its own UI over a vertical video:
  the "Following | For You" bar at the top (y 40-110), the action rail on the right (avatar, like,
  comment, save, share: x 940-1080, from about y 640 to 1180) and the caption block and buttons at the
  bottom (from about y 1140 on the left). Everything the vertical video says stays inside
  `TIKTOK.safe` in `studio.js`, **x 54-930, y 150-1400**: the stage at x 54-930, y 150-1230 (150 px
  clear on the right, so a board is centred a little left of the frame's middle), the monitor, the end
  card, and the captions at 1250-1380 px (`PHONE_CAPTIONS`). Only backgrounds and scenery (a story
  page's desk) run past it to the frame's edges. A vertical grid that fits the stage is 1000 × 1160
  (up to 1000 × 1210 uses its full height at the same scale: the width sets the scale). The design checks warn when anything on the board
  or the monitor enters the app's zones; to see a cut as it would look in the app, lay a transparent
  1080 × 1920 PNG of the app's UI over it (`ffmpeg -i clip.mp4 -i ui.png -filter_complex overlay`).
  Landscape has no app overlay.

**Surfaces.** What the stage shows, switched per board, never a theme switch:

| surface | what it is |
|---|---|
| `board` (default) | the slate itself is the chalkboard; everything is drawn on it in chalk (the chalkboard theme's technique and shades, all on the brand hues, laid thicker and cleaner: `chalk` in `themes/index.js`), and pages are wiped with a damp cloth. The slate is calm: a faint grain, a soft light from above and a gentle vignette, no smudges |
| `terminal` | a terminal window (title bar with three dots, real output in mono, a cursor) on a monitor that pops up over the slate: a dark bezel with a chin and the app mark, and a stand in landscape |
| `browser`, `editor` | reserved names for later surfaces; a script that uses them fails for now |

A switch is an animation, not a cut. Board → terminal: the board's chalk steps back and fades out over
0.75 s, and the monitor pops up a beat later with a little overshoot, centred on the stage (vertical:
the stage's width, 876 px, about 12 lines of 40 px output, 34 characters a line, so set `dedent` on a
log whose lines are padded; landscape: 1400 × 790 px on a stand).
Terminal → board: the monitor closes (0.35 s) and the board grows back. Both formats do the same: with
one background a board shrunk to a docked card has no edge of its own (giving it one brings back the
inset panel), and at a quarter of its size its words are ~20 px, too small to read, so it is clearer
to let the board go while the terminal is the subject. Set terminal text large (`size: 38`, `vertical: { size: 40 }`) and let `follow: true`
keep the newest lines in view: the window shows the interesting part, not the whole log. A `bracket`
whose label has no room beside the lines sets it over their right ends on a solid plate. Keep the
terminal up for as long as the narration is about it.

Switch with a beat (`surface: terminal`, `surface: board`), usually on the same beat as `run:`, or
give a page its own (`pages: [{ id: s6, surface: terminal }]`): once any page names a surface, every
page opens on its own (default `board`), and beats may still switch within it. Timing rules are the
terminal's: `minOutputHold` warns when the board comes back too soon after the last highlight.

Compare a script in the studio with `--theme studio --at ...`. The reindex video
(`labs/keep-the-index-fresh-without-downtime/learn/short.yaml`) is the studio's reference: one idea per
board, the tricks below, the [Design rules](#design-rules) and the apps' safe area.

## Story pages

Owner rule (2026-12-13, [channel-kit.md](channel-kit.md) "Story cast"): a channel video opens and closes on a
short story at Larkfield, drawn like the course's lesson comics, and explains on the chalkboard in between,
so it moves story → chalkboard → story. A story page is a page of a studio video with `theme: story`:

```yaml
pages:
  - { id: ana, theme: story }      # the story opens
  - { id: span }                   # the chalkboard
  - { id: done, theme: story }     # and closes
```

**The look.** The studio's progress line and captions stay; the comic panel (studio.js `storyPanel`, painted by
board.js) is the whole frame, full bleed (owner, 2026-12-13: "use full screen when we can"): ice blue with the
comics' navy halftone, with no edge, shadow or margin round it and no slate showing. Everything on the page
stays inside the panel (the page is clipped to the frame). The people, bubbles, captions and windows keep to
the studio's stage and the apps' safe area like any board; use the room to draw them bigger, not to add
things. Scenery may run to the frame's edges: a `desk` wider than the stage (the tracing video's is 1240 grid
units wide, centred a little right of the stage's middle) runs off both sides of the phone frame. Words are the comics'
(Funnel Sans and Funnel Display, code in mono), at the studio's sizes: the [Design rules](#design-rules) run on
story pages too. Things pop in; there is no chalk.

**The switch** to and from the chalkboard is the per-board theme wipe ([Per-board theme](#per-board-theme)):
the new look sweeps in from the left over `pace.themeTransition` (0.8 s) behind the old page's own page break.
Leave a story page with `transition: slide` (its things slide away inside the panel) and come back to one with
`erase` (the board is wiped first). Between two story pages use `slide`: the next panel. Each look draws only
its own pages (player.js), so a page never shows in the other look while the wipe passes. Two switches (in and
out) keep inside the mix guardrails; keep the story pages under 30 % of the runtime.

**The things** (`scripts/shorts/page/story.js`; any scene can use them, they are built for the story look):

| element | fields | what it draws |
|---|---|---|
| `person` | `who` (sam, mia, leo, ana, ben), `mood` (tired, worried, pleased, surprised), `pose` (phone, typing, shrug), `size` (px wide, 300), `flip`, `label` (default the name; `false` for none), `labelAt: bottom` | a member of the shorts' story cast as a lesson-comic bust, with a name pill over the head (so a desk in front never hides it). The eyes blink and the bust breathes, on the video's clock. A `look:` beat changes the mood or the pose |
| `desk` | `width` (760), `monitor: false`, `side: left` | a desk with a monitor and a mug, as in the comics' desk scene. Declare it after the person who sits at it, so it stands in front. Scenery: it does not count for `pageMax` or the design checks' five things |
| `windows` | `items: [{ title, lines: [text or { text, color }] } or { title, bars: [{ from, to, color, label }] }]`, `cols` (2), `width`, `size` (50), `gate`, `gap` | small dark app windows in a grid: four logs that each say ok, or a trace's waterfall to scale (`bars` from/to 0-1, a `label` inside one). With `gate: true` each window shows on its own beat (`show: win/0`). Their words and bars take the dark boards' shades |
| `caption` | `text`, `size` | the comics' yellow caption box; a time ("Monday, 09:14") is set like a clock |
| `soundword` | `text`, `size` (120), `rotate` (-8) | a comic sound word ("PING!") slammed on in yellow with a navy outline; hide it a beat later |

Plus `title` (Funnel Display, navy) and `bubble` (white, navy edge, a tail; `tag:` names who speaks,
`thought: true` for a thought).

**The cast** (`STORY_CAST` in story.js): the five easy names of the channel kit, each drawn with the lesson
comics' art (`dashboard/src/comic-art.js`: its busts, moods and poses) recoloured into a look of its own (hair,
skin, clothes), so no lesson character's face appears under another name. Sam (engineer on call) and Ana
(product manager) are the figures the lesson comics retired (Jonas, Anneke) with new colours; Mia, Leo and Ben
are recolours of active ones. The page gets the art through a small bundle that render.mjs builds with esbuild
and serves (`scripts/shorts/comic-bundle.mjs`), only when a video has a person in it. render.mjs fails on an
unknown name, mood or pose, or a `look` on something that is not a person.

**Sound.** A story page is not chalk, so its things make no kit sound; the hook title still gets the intro
sting, a board page's wipe its duster, and a beat's own `sfx:` plays (`sfx: success` when the story resolves).

**Words on a story page** (bubbles, captions, windows) are illustration, not narration; keep them few, short,
and saying what the narration says.

`scripts/shorts/story.test.mjs` tests the cast against the channel kit and the comic art, the script checks,
the sounds, and a story page in the browser (looks, gated windows, the panel clip, the switch both ways).

## Design rules

The owner's verdict on the first studio cut was "a lot crowded". A board is read on a phone, in a few
seconds, while the narrator talks: it has to say one thing, large, with room round it. For every studio
video (and any other that sets `design: true`), each run (`--check` included) looks at the board just
after every beat and before every page break, in each format, and prints a warning when a rule below
breaks (`scripts/shorts/design.mjs`, `--strict` fails on them):

1. **One idea per board, one focal point.** At most **5** things on a board at once besides the chrome:
   a page title, a node, a stack, a list of chips, a card each count one; arrows, packets, brackets and
   the terminal don't. When a board would carry more, split it: another page, with an erase between.
   Use at most one drawing trick per page.
2. **Big and legible.** Every word drawn at **40 px** or more in the vertical frame (1080 wide) and
   **34 px** in landscape, terminal text included (the window's title bar is chrome). Prefer fewer,
   larger things. Draw a whole collection as one `stack` ("docs_seed · 12 articles") where the items
   don't matter, and show ids only where they do (the 2 new articles, the 3 rewritten).
3. **Space.** Nothing within **8 %** of the board's edge (of its width at the sides, its height at top
   and bottom). In the studio the board is the whole frame (the slate is the one background, with no
   header on it): 86 px at the sides and 154 px top and bottom in vertical, 154 px and 86 px in
   landscape; and nothing within 24 px of the captions (`DESIGN.clear`). In vertical, nothing outside the apps'
   safe area, x 54-930 and y 150-1400 (`DESIGN.appSafe`, see [Studio](#studio)): the right-hand 150 px
   are under TikTok's action rail. Centre things round one axis and keep
   to a few rows or columns. With the room that frees, draw a sparse board bigger, not fuller.
4. **A clean surface, a restrained palette.** White chalk plus at most two meaning colours in focus;
   `dim` what is not the point.
5. **The running example only where it is the point.** In the reindex video the people (a user asking
   a RAG assistant) show on the hook and the gap, not on every board.
6. **The terminal** gets large type, a few lines at a time, and as long as the narration allows
   (see [Studio](#studio)).
7. **Chrome stays out of the way**: no header or logo at the top, a thin progress line on the bottom edge,
   captions low.

The checks measure the drawn frame (`canvas.js` `audit`, sampled by `render.mjs`), so sizes include the
element's `scale` and the board's fit to the format. The warnings name the element and the moment:

```
warning: vertical: page "s2" shows 7 things at once at 37.5 s (sb, sbr, gb2, u1, ub1, cnt, gapbar), over 5: one idea per board, so split it with another page or drop what isn't the point
warning: vertical: "ub1" draws text at 25 px ("0 results") at 36.9 s, under 40 px: make it bigger (size, scale or labelSize)
warning: landscape: "rq" comes within 57 px of the board's top edge at 92.3 s; keep 86 px (8 %) clear
warning: vertical: "dead" comes within 9 px of the captions at 109.2 s; keep 24 px clear of it
warning: vertical: "rwL" runs 89 px under the app's action rail (like, comment, share) at 36.6 s; keep everything inside x 54-930, y 150-1400 in the vertical frame
```

## Drawing tricks

Picture devices for one point each, picked from `docs/research/visual-devices.md` (which names where
each was seen). They work in every theme; in the hand-drawn themes (studio, chalkboard, whiteboard)
they are drawn stroke by stroke like any outline, in the element's colour.

| element | fields | what it draws |
|---|---|---|
| `figure` | `pose` (stand, search, point, shrug), `flip`, `size` (px tall, 150), `label`, `weight` | a stick figure; `search` holds a phone up. Put a `bubble` beside it for what it says (`color:` and `text:` beats turn it red "0 results") |
| `figures` | `n`, `gap` (in figure units, 58), `hands` (default true), `size`, `label` | a row of figures holding hands: each pair's inner arms meet halfway |
| `bar` | `value`, `max`, `length` (px at `max`), `thickness`, `min` (the dot a tiny value gets), `label`, `labelAt: below`, `track` (false: no dashed track), `roll` | a bar drawn to scale from its left end: 12 of 10,000,000 is a dot; a `value:` beat grows it |
| `count` | `value`, `prefix`, `suffix`, `decimals`, `format: plain` (no commas), `size`, `roll` (1.6 s) | a number in the hand that rolls to the value of each `value:` beat; give a bar and a count the same beat and they move together |
| `versus` | `bad`, `good` (the cells' labels), `size: [w, h]` (each cell), `gap`, `stack` (one above the other), `labelSize`, `badge`, `badColor`, `goodColor`, `gate` | a do / don't box: a ✗ cell and a ✓ cell of the same size. `id/0` is the ✗ cell, `id/1` the ✓ one; each shows on its own beat (`show: [vs, vs/0]`), and other elements placed inside them are the pictures |
| `timeline` | `lanes: [{ label, color, spans: [{ from, to, color, label }] }]` (from/to 0-1), `length`, `labelWidth`, `ticks`, `axis` (its label, `false` for none), `grow` (s) | two clocks, two rulers: lanes over one ticked axis; each lane (`id/0`, `id/1`, ...) shows on its beat and its spans fill in left to right over `grow` seconds, so a gap shows as a missing stretch |
| `magnifier` | `target` + `offset: [dx, dy]` (or `point: [x, y]`), `r`, `text`, `font` (mono), `size`, `sub` | a call-out lens: the detail big inside it, a dashed leader to a small ring on its subject, drawn after the lens |
| `panel` | `n`, `title`, `size`, `items: [text or { text, color, font, strike }]` ("→" stays plain), `itemSize`, `titleSize` | a numbered step panel: frame, number medallion, a small picture of chips (`strike: true` scribbles one out), a title |
| `bracket` | `on` (a terminal), `match` (a highlight id) or `lines: "8-33"`, `label` (`{n}` = the lines it spans so far), `color` | a bracket in the terminal window over the printed lines it names, with a label; it grows as matching lines print, so `{n} failed searches` counts the real output |

Helpers: `scribble:` (a zigzag strike, for "we drop this one"), `drop:` on a packet (it falls and greys
out), and `strike:` as before. The figures, zigzag and number formatting are in
`scripts/shorts/page/tricks.js`; `scripts/shorts/studio.test.mjs` tests them, the studio frame and the
design checks, including a headless render of every element.

## Narration

**Workers AI** (`voice: workers-ai:<speaker>`, default `workers-ai:arcas`): each
segment's `vo` is one `@cf/deepgram/aura-2-en` clip at natural speed, slowed by `pace.tempo` when
it is set (a pitch-preserving time-stretch, `narration.mjs` `stretchFilter`). Pauses inside a
clip are capped at `pace.maxPause`, and the clip is trimmed to the speech. Whisper
(`@cf/openai/whisper-large-v3-turbo`) then gives word timings, which are aligned to the
script's own words. Everything is cached in `scripts/shorts/.cache/` (gitignored), keyed
by voice and text: TTS clips by model, speaker and words; timings by the clip's bytes
and how it was processed. Rendering a second format, or re-rendering after a visual
change, makes no API call.

### Pre-made narration (`voice: dir:<folder>`)

To use clips made elsewhere (for example the ElevenLabs "Mark" narrator the lesson
videos use), set `voice: dir:<folder>`, either file-wide or on one video. The folder is
relative to the `short.yaml`, else to the repository root. The renderer then makes no
speech: it only runs Whisper on each clip for word timings.

The folder must hold:

- **One audio file per segment**, numbered from 01 in segment order: `01.mp3`, `02.mp3`,
  `03.mp3`, ... (`.wav`, `.m4a`, `.ogg` and `.flac` also work). Each clip is one
  segment's `vo`, spoken as written.
- Channel videos use this slot for the channel narrator (Mark, made with Higgsfield
  text-to-speech; [channel-kit.md](channel-kit.md) "Voice" has the exact call). Keep the
  folder next to the yaml as `voice/<video id>/` and point at it with
  `voice: dir:voice/<video id>`.
- **`manifest.json`** with the text each clip was made from:

  ```json
  { "segments": [
      { "index": 1, "text": "Ask an AI agent: is it snowing in Leeds right now? ..." },
      { "index": 2, "text": "The fix is to give the agent a tool. ..." }
  ] }
  ```

The render fails, saying what to do, if the manifest lists a different number of clips
than the video has segments, if a clip file is missing, or if an entry's `text` differs
from the segment's `vo` (case, punctuation and spacing are ignored). That way a script
edit can't silently go out with stale audio. Use one folder per video. Leading and
trailing silence is trimmed, and pauses inside a clip are capped at `pace.maxPause`.

## Sound effects

Every channel video gets the same small set of sounds on the same kinds of beats: chalk as words and
shapes appear, a duster wiping the board, the monitor coming up and going down, keys while a command
types, a soft tone on red and green moments, a short sting on the hook title and the end card. The
kit is `scripts/shorts/sfx-kit.json` (the same for every video; changed only with the owner's OK, see
[channel-kit.md](channel-kit.md)), the code `scripts/shorts/sfx.mjs`. No music.

**Where the sounds come from, and the licence.** The sounds are Epidemic Sound tracks, reached through
the Higgsfield MCP tools: `search_sound_effects` (free), `preview_sound_effect` (to listen; uses up a
preview allowance) and `download_sound_effect` (a signed MP3 link). One download covers **one track in
one video**. Every new video, and every new version delivered to the owner (each draft sent, the
final), needs a **fresh download**; never reuse another video's or an earlier delivery's link or
file. Mixing corrections before a version is delivered may reuse its files. So the repository holds
only the kit (each sound's Epidemic Sound id and how it is trimmed and levelled), never audio or
links: the downloads live under `scripts/shorts/.cache/sfx/<video>/<delivery>/` (gitignored), with a
`delivery.json` saying which video and which delivery they were downloaded for, when, and a SHA-256 of
each file (never the link). It also records every render and finish that used them.

**Per delivery (an agent step: downloads go through MCP).**

1. `node scripts/shorts/sfx.mjs plan <short.yaml> --video <id> --delivery <name> [--from s --to s]`
   makes the folder and prints the sounds this video (or this excerpt) uses, with their ids and the
   command to save each. Name the delivery after what goes to the owner (`draft-20261210-gap`,
   `final-20261212`).
2. For each sound: call `mcp__Higgsfield__download_sound_effect` with its id (once; never retry an
   uncertain failure automatically), then
   `node scripts/shorts/sfx.mjs save <dir> <sound> '<url>'` with the link it returned. The link expires
   (24 h for normal quality); use it at once.
3. Render with `--sfx <dir>` (draft or final), and finish with the same `--sfx <dir>`. A render
   refuses a folder made for another video, a sound that is missing or was not downloaded, a file that
   is not the one recorded, or a sound the kit has since changed.

The next delivery (a new draft, the final) starts again at step 1 with a new `--delivery` name.
`node scripts/shorts/sfx.mjs events <short.yaml>` prints every effect the beats call for, with its
time and why (no audio, no download). For the owner to audition the kit,
`node scripts/shorts/sfx.mjs plan --audition --delivery <name>`, the downloads, then
`node scripts/shorts/sfx.mjs audition <dir> <out.mp3>` writes a sound sheet: every role once in a
row, a silent gap between, at the kit's relative levels lifted together to about -20 LUFS.

**Which beat gets which sound** (`sfxEvents` in sfx.mjs, from the timeline `--check` writes):

| role | when |
|---|---|
| `intro` | the hook title (a `visible` title on the first page), from the first frame; it has no chalk of its own |
| `chalk.write` | a word written on: a `show` of a title, text, chip, bubble, list, card or panel, for its write-on time; a page whose `visible` things include words, as it opens |
| `chalk.draw` | a shape drawn: box, stack, node, icon, arrow, bar, figure, bracket; staggered shapes are one longer stroke |
| `chalk.tap` | a stamp, a dot, or a one- or two-letter text (`?`, `×2`) |
| `chalk.scribble` | `scribble` and `strike` |
| `erase` | a page break with `transition: erase` (the default); fades, slides and zooms are silent |
| `monitor.on` / `monitor.off` | the board gives way to the terminal (`surface: terminal`, as the monitor pops up) / comes back |
| `typing` | `run`: from the first typed character to the last |
| `fail` | red is failure: a red terminal highlight as its first line prints, a red element shown, something turned red, a packet dropped. At most one every 3 s |
| `success` | a green highlight as its last line prints (the run that passed), something turned green. At most one every 3 s |
| `outro` | the end card |

While the terminal covers the board, board things are silent; back on the board, they are heard once
the monitor has closed. A beat's `sfx: false` silences it and `sfx: <role>` (or a list) replaces
what it would get, for the rare beat the rules get wrong; no per-video hand placement is needed.

**A video's own extra sound.** A sound the kit lacks (a clock under a duration, approved per video in
its research doc's "Production extras") is declared on the video (or file-wide) and placed by a beat,
on top of whatever that beat already gets:

```yaml
    sounds:
      clock: { id: "epidemic_sound:cf0604cf-…", title: "Clocks, Tick, Plastic Clock, Ticking", lufs: -33, length: 3, fadeIn: 0.01, fadeOut: 0.8 }
    ...
          - { at: "1,102 of the 1,234", sound: clock }
```

`lufs` is its level against the voice (like a kit role's, -45 to -18; "low" is about -33), `length` how
long it plays, `offset` where in the sound to start (default 0), `fadeIn`/`fadeOut` (0.3/0.8 s),
`filter` an ffmpeg `-af` (the sound is decoded at 48 kHz before it, so a pitch shift is `asetrate=48000*0.944,aresample=48000` for one semitone down). It plays on the board and on the terminal alike, and a beat's `sfx: false`
does not silence it. `sfx.mjs plan` lists it with the kit's sounds, so it is downloaded fresh for
every delivery like them, and `save` takes its name. A name the kit already uses, a bad id or level,
or a beat naming a sound the video does not declare fails the render (`checkExtras`).

**Levels.** Each role has a level in the kit (`lufs`): the loudness of one event, measured over the
event itself, against the voice at -14 LUFS. Chalk sits at -30 to -29, the transitions (erase,
monitor) at -27 to -28, fail and success at -29, the intro and outro stings at -24. Every event is set
to its level on its own (a quiet stretch of a take is lifted, at most 6-8 dB), its clicks (a chalk
tap, a key, the duster landing) are held under a peak ceiling (-12 to -10 dBFS against a -14 LUFS
voice, the bed as a whole under -9), and the bed drops a further 4 dB while the voice speaks (a 10 ms
envelope of the narration, 50 ms attack, 350 ms release). Each role takes its start points in the
sound from `offsets` in turn, so the same sound repeated a few seconds apart does not sound the same;
`length` (or the event's own time, between `min` and `max`), `fadeIn`/`fadeOut` and an ffmpeg
`filter` per sound (a high- and low-pass) finish it. The narration is never changed: where the sum would
pass -0.2 dBFS only the bed gives way. Then the existing loudness pass runs on the mix: the render's
`loudnorm` (drafts and excerpts measure the same with and without effects: the reindex excerpt
29.3-59.4 s reads -16.2 LUFS either way), and in the finish step the polished narration and the bed
go through one more SoundCraft master stage (gain to the target, maximizer at -1.5 dBFS), so the MP4s
end at -14 LUFS and -1 dBTP or lower. The finish step writes `<id>-sfx.wav` (the bed as mixed) and
`<id>-mix.wav` (what is in the MP4s, on the FilmCraft A1 track) next to `<id>-narration.wav`.

**Without `--sfx`** render and finish do exactly what they did before: no kit is read and the files
are byte for byte the same (a navy draft excerpt was compared, MD5 equal).

**The kit (2026-12-10).** Chosen for one room: real chalk on a slate board from two Epidemic Sound
chalk sessions, a felt duster, a quiet laptop keyboard, and three soft synth tones in the same warm
colour; nothing cartoonish. Each sound's reason is in `sfx-kit.json` (`why`).

## Checking the result

- Run `--at` at a few beat times and look at the PNGs in both formats: nothing clipped
  or overlapping, the highlighted thing matches the word being spoken, and the terminal
  is readable.
- `ffprobe` each MP4 for its duration and an AAC stream.
- Read the warnings: a crowded page or elements arriving close together means the
  script is rushing. Add a page, a pause or a sentence; don't speed the animation up. In the
  studio, the [Design rules](#design-rules) warnings (too many things, small text, too near the
  edge) come from the drawn frame; fix them before rendering an MP4.
- Sizes: the hand-written title is 58 px, chips about 34 px, node labels 42 px, and
  terminal text 26 px (25 px in landscape), on a 1000-wide grid that is scaled about 1×
  (vertical) or 1.2× (landscape).

The older one-screen-per-segment visuals (`visuals:` with `card`, `chat`, `agent`,
`diagram`, `terminal`, `code`) still render. A legacy `diagram` uses the lessons'
`dashboard/src/diagram.js`.

## Finish: loudness pass and FilmCraft hand-off

`scripts/shorts/finish.mjs` runs after a render. It polishes the narration with
[SoundCraft](https://github.com/storytold/soundcraft), puts it back into both MP4s, and builds a
[FilmCraft](https://github.com/storytold/filmcraft) project per video for the owner. See
[`docs/research/effectcraft.md`](research/effectcraft.md) for what these tools are.

```bash
node scripts/shorts/finish.mjs labs/see-how-tools-reach-an-agent/learn/short.yaml \
     --in scripts/shorts/.out                  # where render.mjs wrote the MP4s and VTTs
```

| Option | What it does |
|---|---|
| `--out <dir>` | where finished files go, one folder per video (default `<in>/finished`) |
| `--video <id>[,<id>]` | only these videos (default: every rendered video of the file) |
| `--lufs <n>` / `--true-peak <n>` | loudness target (default -14 LUFS) and true-peak limit of the final MP4 (default -1 dBTP) |
| `--fc-export <id>\|none` | export this video's vertical sequence from FilmCraft too, and compare it with the ffmpeg-muxed MP4 (default: the first video; about 5 minutes) |
| `--no-filmcraft` | audio pass only |
| `--fetch-tools` | ignore installed CLIs and use the pinned download under `scripts/shorts/.tools/` |
| `--sfx <dir>` | mix the [sound effects](#sound-effects) of this delivery under the polished narration, then one master pass to the target (see below) |

**Tools.** It needs `soundcraft-cli` and `filmcraft-cli` **0.15.0**. It looks on `PATH`, then in
`/opt/craft/<app>/bin` (where `scripts/setup-cloud-env.sh` installs them). If neither has the
pinned version, it downloads the official linux tarball from the GitHub release, checks it against
the SHA-256 pinned in the script *and* the release's `SHA256SUMS.txt`, and unpacks it under
`scripts/shorts/.tools/` (gitignored). It never uses a mirror. ffmpeg is still needed for muxing
and for the cross-checks.

**What it does, per video:**

1. Rebuilds the timeline with `render.mjs --check` (cached narration, no API call). It stops if
   the VTT next to the MP4 differs from the script's captions now, or if the narration WAV in
   `scripts/shorts/.cache/build/` has a different length: re-render first.
2. **SoundCraft pass** on that narration WAV (the raw mix, before the render's own `loudnorm`):
   a trim to about -20 LUFS, a gentle de-esser (6.5 kHz, at most 6 dB, about 1.5 dB less energy
   above 5 kHz), a gentle compressor (2.5:1, soft knee), then on a master track a gain to the target
   and the maximizer as a -1.5 dBFS ceiling. The master gain is found in 2-3 bounces, each read from
   SoundCraft's own bounce report (LUFS, peak, true peak). The output is a 48 kHz 24-bit stereo
   WAV with exactly as many samples as the input, and the script checks that no sample has moved.
3. **Mux**: the WAV goes into both MP4s as AAC 192k, with `-c:v copy`. The script checks that the
   video stream is byte-identical, the durations are unchanged, the audio lines up with the raw
   narration to the sample, nothing clips, and the first and last words are present.
4. **FilmCraft project** (`<id>.fcproj`) with two sequences, vertical and landscape, each with:
   - V1 "Picture": the finished MP4 (picture only)
   - A1 "Narration (SoundCraft)": the polished WAV on its own track
   - A2 "Music (empty)": a spare track for a bed
   - C1: the VTT as an English caption track
   - a marker at every page break (rose) and every cue word (green), named after the cue phrase,
     from the timeline
   Then it exports OTIO and FCP7 XML per sequence, the markers as CSV, and the captions as SRT.

Loudness is measured twice, by SoundCraft and by ffmpeg's `ebur128`, before and after; everything
goes into `report.json` (per video and for the whole run).

**Target.** -14 LUFS integrated with a true peak of at most -1 dBTP is the usual target for
short-form social video. It is a **convention, not a platform rule**: the platforms do not
publish a binding loudness spec for uploads, and those that normalise playback mostly turn loud
uploads down rather than quiet ones up. The render's built-in one-pass `loudnorm` left our videos
at about -16.7 LUFS, so the finish step is what actually reaches the target.

**Output** in `<out>/<id>/` (never commit it):

| File | What |
|---|---|
| `<id>-vertical.mp4`, `<id>-landscape.mp4` | the finished videos |
| `<id>-narration.wav` | the polished narration |
| `<id>.vtt`, `<id>.srt` | captions (SRT exported by FilmCraft) |
| `<id>-markers.csv` | page breaks and cue words (FilmCraft's marker CSV) |
| `<id>.fcproj` | the FilmCraft project; it points at the files in this folder, so keep them together |
| `<id>-vertical.otio`, `<id>-landscape.otio`, `<id>-*.xml` | the same timelines for other editors (OTIO carries markers, not captions) |
| `soundcraft/<id>.scraft` | the SoundCraft session with the chain, to adjust it by ear |
| `<id>-vertical-filmcraft.mp4` | only for `--fc-export`: the same sequence exported by FilmCraft |
| `<id>-landscape.jpg`, `report.json` | the poster frame, and every number the checks used |

**Results on the five MCP videos (2026-10-31).** The raw narration was at -27.0 to -27.7 LUFS, and
the rendered MP4s at -16.5 to -16.9 LUFS with a true peak of about -4 dBTP. After the finish step
every MP4 reads -14.1 LUFS and -1.2 to -1.3 dBTP, in both SoundCraft and ffmpeg. There are no
clipped samples, durations and video streams are unchanged, and the audio has no sample offset. A
whole run takes about 25 minutes on 4 cores, of which about 5 minutes are the FilmCraft export. The
FilmCraft export of `mcp-what-is-mcp` (vertical, H.264 CRF 18) matched the ffmpeg-muxed file:

- the same 5,086 frames
- audio sample-aligned
- SSIM 0.996 (0.995 when shifted by one frame)
- PSNR 50.5 dB
- the same loudness

**Quirks found in SoundCraft 0.15 and FilmCraft 0.15:**

- `mix.insert` ignores its `params`, so the script sets them with `mix.insert_params`.
- A mono track is panned into the stereo mix at -3 dB per side. Loudness is unchanged, but
  SoundCraft's peak reading for a mono file is 3 dB lower than ffmpeg's.
- SoundCraft decodes AAC about 60 ms short, so to meter an MP4 the script decodes it with
  ffmpeg first.
- A dynamic de-esser moves the phase of the sibilants. A full-band correlation can read that as a
  1-sample shift, so the sync checks use the band below 3 kHz.
- FilmCraft snaps clips to whole frames, so the WAV on A1 ends up to one frame (33 ms) early, in
  the silent tail. Its own export pads the audio to the video's length.
- FilmCraft takes marker colours from its own label set (Rose, Green, …), not "Red".
