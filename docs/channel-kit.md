# Channel kit

Every Opalix short uses the same kit, so a viewer recognises the channel in the first second.
A video changes its story, never the kit. Change the kit here, for every video at once, only
with the owner's OK.

| Part | The rule |
|---|---|
| Look | `theme: studio`: full screen (owner, 2026-12-13): the slate and the story panel fill the whole frame edge to edge, with no frame, border, margin or wall round them; the board in chalk, the monitor for terminal output popping up over them. No header and no Opalix logo at the top; a thin blue progress line along the very bottom edge. No other theme for a channel video. |
| Colours | The brand meaning colours in `scripts/shorts/page/themes/brand.js`: blue = the thing in use now (old/live), green = the new or working thing, yellow = a name or pointer (alias, key), red = failure only (404, 0 results, errors). Same colour, same meaning, in every video. The chrome (progress line, caption edge, kicker, the end card's mark) uses the app's palette: navy `#0a0f2c`, blue `#3552f2` (`#9aabff` on dark), never orange. |
| Type | Kalam for board words, JetBrains Mono for code and terminals, Funnel Sans for captions. |
| Captions | The brand plate, karaoke, at most 4 words; inside the TikTok safe area. |
| Frame | Phone first (1080x1920). Backgrounds run full bleed, but text and key drawings stay inside the TikTok safe area (x 54-930, y 150-1400); `--check` warns otherwise. Use the room the full screen frees to draw bigger, not to add things. Widescreen is a second cut of the same script. |
| Voice | One narrator for every video: **Mark**, a Higgsfield text-to-speech preset voice on the ElevenLabs engine (`generate_audio`, model `text2speech_v2`, `variant: elevenlabs`, `voice_type: preset`, `voice_id: 27c04473-84a9-4b60-a41f-c8e8458bd4f1`, default speed, no other settings), picked by the owner on 2026-12-13 over Alistair, Nora and Imogen ("good for now"). One clip per page, made from the approved text verbatim, saved as `labs/<lab>/learn/voice/<video id>/01.mp3 ...` with a `manifest.json`, and used through `voice: dir:voice/<video id>` (docs/shorts.md "Pre-made narration"). About 0.75 credit a page; at most 6 jobs at a time. Run Whisper over every clip before a render to catch a misread word, and retake only that page. When the voice changes, re-voice the whole channel, never mix. |
| Music | None for now. If the owner picks a track, one licensed bed for every video, low under the voice (about -28 LUFS), same intro sting and end. |
| Sound effects | The kit in `scripts/shorts/sfx-kit.json`, the same for every video, placed automatically on the beats (chalk, eraser, monitor, typing, soft fail/success tones, intro and end stings; docs/shorts.md "Sound effects"). Epidemic Sound through MCP: a fresh download per delivery (each draft sent, the final), never committed, never reused across videos or deliveries. |
| Pace | The house defaults in docs/shorts.md "Pace" (no per-video overrides that make it faster). About 150-180 words a minute; short breaths between sentences, never long stops; each new thing on screen holds at least 2 s. |
| Length | At most 3 minutes, one idea per video. |
| Words | docs/video-prompt.md: hooks name the topic plainly; real technical terms, each glossed once; no mirrored contrasts, dramatic fragments, punchline endings, colon reveals or synonym swapping. Every paragraph follows from the one before (owner rule): open with the link (so, but, now, because, a question the last line raised), never with a cold definition. |
| Opening | The hook question as the board title, drawn in the first 2 s, with a person (stick figure) asking it. |
| Ending | The recap board, then "Open the lab, <lab title>, and try it ...", then the end card. |
| Board | Design rules in docs/shorts.md: one idea per board, at most 5 things, big text, 8 % margins. |
| Approval | Transcript validated by the owner, then the owner's green light, then a render. Previews go to the owner as the phone cut with the TikTok overlay only. |

## Two cuts of every narration (owner rule)

- **TikTok cut:** never mentions the lab, Opalix's labs, or "in this lab". The story and the tools stay; the in-the-lab page and the "Open the lab" call to action are cut, and the video ends on the recap.
- **Site cut:** the same narration with the in-the-lab page and the "Open the lab, <title>" ending, for the lab page and the website.

## Story cast (owner rule, 2026-12-13)

Shorts open and close on a short story at Larkfield, in the illustrated style of the course's lesson comics (navy, flat illustration, animated clips), then explain on the chalkboard. The shorts use easy names, one per role, the same in every video:

| Name | Role |
|---|---|
| **Sam** | the engineer on call (platform team) |
| **Mia** | platform lead |
| **Leo** | developer |
| **Ana** | product manager |
| **Ben** | head of engineering |

The course's lesson comics still use their older names (Tomasz, Maren, Ollie, Jess, Graham) until those are re-narrated.

The story pages are drawn by the renderer's `story` look (docs/shorts.md, "Story pages"): each name has its own figure, made from the lesson comics' art recoloured, never a lesson character's face under another name. The story's title page carries the hook question as its heading in the first seconds, so the "Opening" rule below holds with the story's people in place of the stick figure.

## The pipeline

Every video goes through the same steps. The owner approves where marked; nothing moves on without that.

| Step | What happens | Output | Owner |
|---|---|---|---|
| 1. Find ideas | Keep [ideas.md](ideas.md) full: our labs, what changed in the tools, interview questions, viewers' comments. Each idea is a plain question with its source. | candidate ideas | browses |
| 2. Pick one | Choose an idea that has a lab behind it. | the topic | picks |
| 3. Research | How practitioners name things and say them aloud (`docs/research/<topic>-vocabulary.md`), the facts with sources, what the lab really does and prints (real output to show). | research doc | reads |
| 4. Narrative | Write the transcript (`docs/research/<topic>-scripts.md`, generated into `docs/transcripts/<topic>/`) under [video-prompt.md](video-prompt.md): 3 hook options, real terms glossed once, under 3 minutes. | transcript | validates the text |
| 5. Adjust the video | Draw it in the channel kit: boards, tricks, terminal with real lab output, safe area, pace. Stills first, then a ~30 s test clip (phone cut with the TikTok overlay). | test clip | reviews |
| 6. Tune | The loop: the owner's notes send us back as far as needed: more research (step 3), a changed line or terms (step 4), or a visual/pace fix (step 5). Repeat until the clip is right. A changed line always goes back to the owner for validation. | approved clip | green light |
| 7. Build it | Only when the owner says so: render the full video at full quality (phone first, then widescreen), finish (loudness, FilmCraft project), check it, deliver the phone cut with the TikTok overlay plus the clean files. | finished files | publishes |

## Previews and quality (owner rule)

- **Narrative before video.** Follow the pipeline order: the owner reads and validates the
  narrative (step 4) before any picture is drawn or rendered. No stills, clips or renders of a video
  whose current text the owner hasn't approved; a changed line goes back to the owner first.
- **Draft first.** Every preview is low quality: `render.mjs --draft` (half resolution, fast encode,
  no watermark: the owner dropped the DRAFT tag on 2026-12-13), phone cut with the TikTok overlay.
- **Full quality only on request.** Render at full quality (both formats, finish step) only when the
  owner explicitly says to build the final.

## AI opening shots (owner rule)

Optional, 3 to 5 s under the hook, only where the owner approves one (`opener:` in the yaml, docs/shorts.md "Opening shot"). Generate on Higgsfield with **Happy Wan** (10 credits for 5 s, 9:16, 720p; the owner judged it the safer look than Seedance 2.5 at 35). No people, text or logos; navy and cobalt tones; the clip's own audio is never used. Files and status: `scripts/shorts/openers/README.md`.

## Which model does which step (owner rule)

Use the strongest model where judgment and writing quality decide the result, and Sonnet where the
work is mechanical, well specified or repeated.

| Step / task | Model | Why |
|---|---|---|
| 1. Find ideas: weekly scan of news, releases, interview lists into ideas.md | Sonnet | search and summarise; the owner picks |
| 2. Pick one | the owner | |
| 3. Research: vocabulary, sources, what the lab really prints | Opus | judging sources and accuracy |
| 3. Running the lab to capture real output | Sonnet | follow the lab's steps, copy output verbatim |
| 4. Narrative: hooks, transcript, line-by-line rewrites | Opus | voice, accuracy, the writing rules |
| 5. Adjust the video: board layouts, new drawing tricks, renderer features, design critique | Opus | visual judgment and code design |
| 5. Applying an approved script to the yaml, moving cues, re-timing | Sonnet | mechanical, specified |
| 6. Tune: small fixes the owner names (a colour, a hold, a word swap already approved) | Sonnet | well specified |
| 6. Tune: "it doesn't look/sound right" (open-ended) | Opus | needs judgment |
| Voice: TTS takes, Whisper checks, retakes | Sonnet | repeatable checks |
| Draft clips, still sheets, TikTok overlay, contact sheets | Sonnet | run commands, check output |
| 7. Build: full render, finish step, loudness and frame checks | Sonnet | long mechanical runs |
| Business research, strategy, reviews of the whole idea | Opus | judgment |

Lessons from each tune round go into the shared rules (this file, video-prompt.md, docs/shorts.md),
so the next video starts better.
