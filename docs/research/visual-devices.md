# Visual devices: what to borrow from the Lemo-Opuscar demo films

Research note, 2026-12-09. No renderer changes yet.

## The brief

The look stays the same for the whole video and the whole channel: one board, one palette, one
type system, one chrome ([shorts.md](../shorts.md), "Brand layer"). What may change from scene to
scene is the **visual device**: the small picture idea that carries one point. Boxes, chips and
arrows stay the base vocabulary; a device is brought in only where it explains something better
than a box would.

This note catalogues 24 devices seen in the demo films of the
[Lemo-Opuscar](https://github.com/lemomo-ai/lemo-opuscar) style library (by Lemomo / LemoLab),
says what each one is good for in an engineering explainer, rates how hard it would be to build
in `scripts/shorts/page/`, and maps a few of them onto the reindex video.

**Sources and credit.** Each device names the style slug and the moment in that style's demo film
(minutes:seconds of film time). The films were watched from the library's release downloads
(`https://github.com/lemomo-ai/lemo-opuscar/releases/download/films/<slug>.mp4`) and their shot
lists in `styles/<slug>/DEMO.md`. The descriptions here are our own words. The library's `.md`
docs are CC BY-NC 4.0 and its film pictures CC BY 4.0 (some styles add third-party material, e.g.
the bridge photos in `briefing-board`), so the reference stills are **not** committed: they live
in the session scratchpad (see "Reference stills" below) and can be rebuilt from the films. Any
device we build is drawn from scratch in our own look; no Lemo artwork, characters, sign-offs or
third-party logos are copied.

## Reference stills

One labelled contact sheet of all 24 devices (2 columns, tile number + name + `slug m:ss`), made
for reading on a phone, plus one 1280×720 still per device:

- `/tmp/claude-0/s/659267618041/scratchpad/devices/sheet.jpg`
- `/tmp/claude-0/s/659267618041/scratchpad/devices/NN-<device>.jpg`

To rebuild: download the film, then `ffmpeg -ss <time> -i <slug>.mp4 -frames:v 1 still.jpg` at the
times in the table. ffmpeg 6.1 is enough for this; no need to render the demos (the library wants
ffmpeg 7+ for that).

## How hard is each one here

What our renderer already has, which the ratings lean on:

- **Elements** laid out as DOM on a fixed grid: `node`, `chip`, `circle`, `box`, `list`, `dots`,
  `icon`, `bubble`, `stamp`, `card`, `arrow`, `mesh`, `packet`, `terminal` (canvas.js).
- **Beats**: `show/hide`, `ring`, `focus`, `travel`, `dim`, `move`, `text`, `strike`, `color`,
  `mark`, `run`, `page` (with the eraser transition).
- **Hand-drawn engine** (themes/sketch.js): redraws every outline, arrow and line icon as marker or
  chalk strokes in writing order. It strokes any SVG icon geometry (`path`, `rect`, `circle`,
  `line`, ...), so a **new drawing is mostly a new SVG**. It already has a hatched marker fill.
- **Camera**: only the layout glide (canvas ↔ split) and a slow drift. There is no beat that
  zooms or pans the board, so anything that needs a push-in or pull-back is at least M.

S = an afternoon: a new SVG, a new small element or a beat option. M = a new element type with its
own layout and timing, or a new camera beat. L = new engine work (many moving parts, real zoom
across scales).

## The catalogue

| # | Device | Seen in (slug, moment) | What it does | Best for, in an engineering explainer | Build |
|---|---|---|---|---|---|
| 1 | **Hand-in-hand chain** | stick-explainer 0:00–0:10 | A row of stick figures joins hands from "you" to "a stranger"; a colour runs along the hands and the hops are numbered. | Any chain of hops: request → proxy → gateway → service; a replication chain; "how many hops". | M: figure SVGs (stroked like icons) plus a row element that joins the hands; the colour run is a `ring`/`travel` along it. |
| 2 | **Chains that let go** | stick-explainer 0:12–0:23 | Four chains pass a letter hand to hand; three let go mid-way, the letter drops and turns grey; one arrives. | Retries, partial failure, which path a request survives; a user who gets nothing. | M: on top of 1, a packet that falls and greys (`move` + `color` exist; the drop is new). |
| 3 | **Fan-out rings and a running count** | stick-explainer 0:24–0:37 | Rings of people form round "you", each ring wider; a count column runs 100 → 10,000,000,000 and passes Earth's population. | Fan-out and amplification: one request becomes N calls; retry storms; exponential growth. | L as filmed (radial crowds + pull-back). M with `dots` rings and a count column. |
| 4 | **Sketch, then colour in** | ipad-sketch 0:00–0:05 (cup), 0:08–0:12 (fruit re-coloured in a wave) | A thing is drawn as a line first, then a flat block of colour lands on it; later the colour changes item by item to show a new state. | Showing a real object once (a server, a phone, a database) and its state changing (stale → fresh, green → red). | S for the colour wave (`color` beat + the marker fill). M for a small set of sketched object SVGs. |
| 5 | **Magnifier with a state strip** | ipad-sketch 0:25–0:34 | One item sits in a magnifier circle while a strip of swatches above it fills in as its state moves on (green, yellow, cinnamon, brown). | The lifecycle of one thing: a document's versions, a deploy going canary → 50 % → 100 %, a cert ageing. | M: the circle is new; the strip is a `list` row whose chips fill on beats (S). |
| 6 | **Numbered panels, then the whole page** | sketchnote 0:10–0:40, pull-back 0:44–0:51 | Each step is a framed panel with a numbered ribbon label, joined by arrows; at the end the camera pulls back and all panels form one page. | Pipelines and recipes; the recap of a multi-step fix. | S for the panels (box + ribbon label + circle). The final pull-back needs a camera beat (M). |
| 7 | **Blue is known, red is unknown** | marker-paper 0:07–0:10 | A colour rule said once out loud: what we know is blue, what we want is red, and it holds for every later term. | Any "solve for" board: the unknown latency, the missing capacity, the value the system must find. | S: a `colors` convention plus one line of narration. |
| 8 | **Scribble it out** | marker-paper 0:19–0:25 | A term is scribbled over with a zigzag and a small note ("tiny") explains why it is dropped. | Dropping an option or a negligible cost; ruling out a design. | S: a zigzag variant of the existing `strike` stroke. |
| 9 | **Bars drawn to scale** | marker-paper 0:31–0:44; also isometric-picture-book 0:41–0:46 | Values become bars at true scale: the first is a dot, the next a short bar, the last a red line across the whole sheet. | Making size honest: 12 items vs 10 million, p50 vs p99, one copy vs two copies of storage. | S: a `bar` element whose length comes from a value and a scale, drawn as one marker stroke. |
| 10 | **Count-up slam and an icon wall** | pictogram-motion 0:21–0:25 | A big number rolls up to 313 and lands with a hit while a wall of identical icons fills the frame. | Accumulation: one leftover per night, requests per second, how many copies exist. | S for the rolling number (a `text` tween). M for the wall (a `dots` grid that fills with icons). |
| 11 | **Split screen on a line** | pictogram-motion 0:31–0:34 | The frame splits down a grid line: people waiting in the rain on the left, the dry shelf of umbrellas on the right, held together. | Before/after, two strategies at the same moment, user's view vs system's view. | S to fake with two boxes and a divider; M for a proper split-page layout. |
| 12 | **Ghost of the first run** | bauhaus-shapes 0:32–0:40 | The earlier result drains to an outline and stays put; the new run grows inside it, so the shortfall is visible. | Comparing against the run you would have had: before the fix, the old index, last week's latency. | S: `dim` exists; a "ghost" look (outline only, dashed) is a small style. |
| 13 | **Scale ribbon across powers of ten** | flat-space-explainer 0:02–0:12 and 0:45–0:52 | A ribbon of stops from galaxy to virus; a marker runs along it as the film dives from one scale to the next, and at the end the ribbon fills. | Orders of magnitude: ns → ms → s → hours; one row → a table → a cluster. | M for the ribbon (a log axis with stops). L for the real powers-of-ten zoom (no camera zoom yet). |
| 14 | **Parts fly out to a counted list** | instruction-manual 0:00–0:06 | A flat box opens and its parts fly out along dotted lines into a counted list (2×, 8×, 1×). | What is inside a thing: a container image's layers, a request's parts, a deploy bundle. | M: `move` exists; dotted flight paths and ×N tags are new. We'd draw flat icons, not isometric parts. |
| 15 | **Do / don't box** | instruction-manual 0:10–0:14 | Two cells side by side, a red ✗ over the wrong way and a blue ✓ over the right way, held still. | The wrong and right way to do one step: two requests vs one, delete-then-create vs swap. | S: two boxes, the `cross` and `check` icons and a stamp already exist. |
| 16 | **Magnifier call-out** | midcentury-toon 0:08–0:12; instruction-manual 0:19–0:23 | A circle opens next to the wide view with a dashed leader to its subject; inside it the detail is big and the key number lands on it. | Zoom on a detail without losing context: one config line, the field that matters, the clearance needed. | M: a circle element with its own small content and a leader line; strokes exist in sketch.js. |
| 17 | **Presenter who points** | midcentury-toon 0:02–0:07; instruction-manual 0:06–0:10 | One recurring person points at the thing being explained (or two: one reads, one points). | Personifying the user, the on-call engineer or "you"; directing the eye in a busy board. | M: a few figure poses as SVGs (stand, point, hold a phone) plus the existing `bubble`. |
| 18 | **One-colour path through the layers** | hardcore-info 0:14–0:19 | An object comes apart into layers and a single accent colour travels from the chip through the cable into the frame. | Following a request down the stack: load balancer → app → cache → database; where a signal really goes. | M: stacked offset boxes for the layers, and a packet that rides a multi-segment path (today packets ride one arrow). |
| 19 | **Plotted line with pinned notes** | dataviz 0:00–0:36 | A pencil plots a series point by point; a few points get hand-written notes on leaders, and the camera keeps the newest point ahead. | A metric over time: errors during a deploy, the gap in a watcher's output, latency creeping up. | M: a `chart` element (marker polyline with dots) and note leaders. |
| 20 | **Ruler against a fixed span** | briefing-board 0:15–0:33 | Each candidate gets a dimension line measured against the same two bank lines; short ones are struck in red, the one that clears is circled. | Does it meet the bar: SLO budget, memory limit, max payload, deadline. | S–M: a dimension line with end ticks and a target line; the verdict uses `stamp`/`strike`. |
| 21 | **Queue that stalls** | isometric-picture-book 0:12–0:22 | One passenger stops to stow a bag and everyone behind waits; the jammed stretch is lit. | Head-of-line blocking, a lock, a single-threaded consumer, a slow migration step. | M: a row of figures or dots that move stop-and-go; a `queue` element instead of one `move` per person. |
| 22 | **Route with stops and an odometer** | transit-map 0:01–0:06; pictogram-motion 0:40–0:44 | The pen draws a line through stops that light in turn while a rolling counter in the corner adds up the distance. | Progress through a pipeline; a request's route; cumulative counts (bytes copied, rows indexed). | M for the route (polyline through stop circles). S for the odometer (a rolling `text`). |
| 23 | **Freeze and measure** | oscilloscope-math 0:30–0:43 | The picture stops, the camera dives into one corner, and two cursors measure the overshoot with a Δ readout. | Measuring the gap exactly: a bracket over the failed lines of a terminal, a latency spike. | S–M on our terminal: a bracket over a range of lines with a label (highlights exist). The dive is M. |
| 24 | **Two clocks, two rulers** | whiteboard 0:46–0:58; transit-map 0:22–0:30 (two time lines) | Two quantities are drawn side by side at the same time, each with its own tick ruler, so the difference shows as they run. | Things that happen at once: old index serving while the new one builds; two replicas; a timeline with a gap. | M: a `timeline` element (lanes, ticks drawn by the marker, a coloured gap span, a moving "now"). |

Seen but left out of the sheet (variants of the above): the numbered medallion that becomes the
door to the next step and the three-medallion recap (midcentury-toon 0:06, 0:32), the dive into an
icon (sketchnote 0:14–0:24, the camera-zoom part of 13), "true size beside a familiar thing"
(flat-space-explainer 0:28–0:33, a cousin of 9 and 13), "you are here" (transit-map 0:37–0:44),
people laid out as the sample (isometric-picture-book 0:46–0:51), the lid lifted off to see inside
(isometric-picture-book 0:08–0:12) and the telestrator freeze with rings and a frame-counting
stopwatch (telestrator 0:23–0:32, a cousin of 23).

## What to build first

Ranked by how often an engineering explainer needs it and how little it costs here:

1. **Stick figures as icons** (base for 1, 2, 17, 21). A handful of SVG poses (stand, point, hold
   a phone, slump) that sketch.js strokes like any icon, plus a row option on `list` that joins
   the hands. People are what our boards lack today: every "while people are searching" is
   currently a box.
2. **Bars drawn to scale** (9). One small element, honest about size, and it turns "12 vs ten
   million" or "two copies" into a picture the narration doesn't have to explain.
3. **Rolling count** (10, 22's odometer). A tween on `text` for numbers. Cheap, and every video
   has a number that should land.
4. **Do / don't box** (15). Buildable now from boxes and icons; worth a one-line `versus` element
   so the two cells are always laid out and held the same way.
5. **Two clocks, two rulers** (24). A `timeline` element with lanes and a coloured gap. Most of
   our lab topics are about things happening at the same time (downtime, races, rollouts).
6. **Magnifier call-out** (16). A circle with a leader and a few elements inside it; lets a board
   show one line of config or one field without a page break.

Next tier: the colour wave on sketched objects (4), the ghost look (12) and a camera beat
(`zoom: <id>`), which unlocks 6's pull-back, 13 and 23's dive.

## Mapping onto the reindex video

`labs/keep-the-index-fresh-without-downtime/learn/short.yaml`, narration from
`docs/transcripts/reindex/video-1-...md`, unchanged. The search box stays the carry-over and the
boxes, id lists and arrows stay; each board gets at most two devices, cued on words that are
already in the transcript.

| Board | Device(s) | How it would play |
|---|---|---|
| 1. The question ("How do you rebuild a search index while people are searching?") | 17 people; 4 colour wave | Two or three small stick-figure users stand by the search box, each with a tiny "reset password" bubble, on "people are still searching". On "three were rewritten", articles 1–3 re-colour from blue to violet one by one while the index copy stays blue, so "out of date" is visible before the card says it. |
| 2. Delete and rebuild | 2 chains that let go; 9 bars to scale (with 10 rolling count) | The users' searches travel to the index as packets; on "every search fails" the packets drop and grey and the users' bubbles turn red "0 results". On "With twelve articles that's a blink" a red gap bar appears as a dot; on "With ten million" the `cnt` number rolls 12 → 10,000,000 and the bar stretches across the board, so the length of the outage is shown at scale (illustrative, as the script already marks ten million). |
| 3. Build a second one | 24 two rulers; 16 call-out | Two lanes under the boxes: "docs_seed: answering" ticks green all the way, "docs_1796…: building" fills in violet beside it; no red span anywhere. On "asks for the old index by name", a magnifier circle on the search box shows the hard-coded name `docs_seed`, with the redeploy chip beside it. |
| 4. A name that can move | 15 do / don't box; (optional) 1 hand-in-hand chain | The `live` label as a hand holding one index. ✗ cell: "remove, then add", the hand lets go, holds nothing ("?"), a user gets "0 results". ✓ cell: the one request, the hand moves straight from old to new. Cued on "as two steps" and "in one request"; the existing request card stays. |
| 5. Clean up | 10 count-up and icon wall; 8 scribble it out | On "one dead index per run" a night counter rolls and grey index icons stack into a small wall (replacing the three-item "docs_…" list). On "delete it, but only after the switch" the old box is scribbled out after the `live` arrow has moved. |
| 6. The lab | 23 freeze and measure | Keep the real watcher output. When the GAP lines stop scrolling, a red bracket spans them with a label counting the failed searches (read off the output itself, nothing invented). No second device: the terminal is the picture here. |
| 7. The recipe | 6 numbered panels; 9 bars to scale | The three numbered circles become three small framed panels (build beside → switch in one move → clean up) using the board-4 picture as thumbnails. On "The price is space", two equal storage bars replace the "×2" text: one copy, then two full copies side by side. |

What this would take: stick-figure SVGs, `bar`, a rolling `text`, a `timeline`, a call-out circle,
a drop on `packet`, a zigzag strike and a terminal bracket. The do/don't box and the panels can be
built from today's boxes and icons.
