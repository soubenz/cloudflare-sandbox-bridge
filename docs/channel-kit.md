# Channel kit

Every Opalix short uses the same kit, so a viewer recognises the channel in the first second.
A video changes its story, never the kit. Change the kit here, for every video at once, only
with the owner's OK.

| Part | The rule |
|---|---|
| Look | `theme: studio`: one full-frame slate, the slim Opalix header (logo + orange progress line), the board in chalk, the monitor for terminal output. No other theme for a channel video. |
| Colours | The brand meaning colours in `scripts/shorts/page/themes/brand.js`: blue = the thing in use now (old/live), green = the new or working thing, yellow = a name or pointer (alias, key), red = failure only (404, 0 results, errors). Same colour, same meaning, in every video. |
| Type | Kalam for board words, JetBrains Mono for code and terminals, Funnel Sans for captions. |
| Captions | The brand plate, karaoke, at most 4 words; inside the TikTok safe area. |
| Frame | Phone first (1080x1920). Everything inside the TikTok safe area (x 54-930, y 150-1400); `--check` warns otherwise. Widescreen is a second cut of the same script. |
| Voice | One narrator for every video: `voice: workers-ai:arcas` until the owner picks a better one (an ElevenLabs voice needs the connector signed in). When the voice changes, re-voice the whole channel, never mix. |
| Music | None for now. If the owner picks a track, one licensed bed for every video, low under the voice (about -28 LUFS), same intro sting and end. |
| Pace | The house defaults in docs/shorts.md "Pace" (no per-video overrides that make it faster). About 150-180 words a minute; short breaths between sentences, never long stops; each new thing on screen holds at least 2 s. |
| Length | At most 3 minutes, one idea per video. |
| Words | docs/video-prompt.md: hooks name the topic plainly; real technical terms, each glossed once; no mirrored contrasts, dramatic fragments, punchline endings, colon reveals or synonym swapping. |
| Opening | The hook question as the board title, drawn in the first 2 s, with a person (stick figure) asking it. |
| Ending | The recap board, then "Open the lab, <lab title>, and try it ...", then the end card. |
| Board | Design rules in docs/shorts.md: one idea per board, at most 5 things, big text, 8 % margins. |
| Approval | Transcript validated by the owner, then the owner's green light, then a render. Previews go to the owner as the phone cut with the TikTok overlay only. |
