---
name: opalix-shorts
description: Make an Opalix channel short (TikTok/Shorts/Reels explainer, with a widescreen cut) from an idea to a finished video, following the owner's pipeline and approval gates. Use when the user wants a new video, wants to continue or tune one in progress, asks for video ideas, a script/narrative/transcript, a draft or test clip, or the final build of a short.
---

# Opalix shorts

Every channel video goes through the same pipeline with the same kit. Read these before you start,
they are the source of truth; this skill is the checklist that ties them together:

- `docs/channel-kit.md`: the kit every video shares, the pipeline, previews and quality, which model does which step
- `docs/video-prompt.md`: writing rules (hooks, terms, sentences the owner rejects)
- `docs/shorts.md`: the renderer (yaml format, studio, drawing tricks, design rules, pace, voice, render, finish)
- `docs/ideas.md`: the idea backlog

## Gates (never skip)

1. **Narrative before video.** No stills, clips or renders until the owner has validated the current
   narrative. A changed line goes back to the owner before any picture work.
2. **Drafts first.** Every preview is a draft (`render.mjs --draft`), shown to the owner only as the
   phone cut with the app overlay. No plain or widescreen previews unless asked.
3. **Full quality only on the owner's word.** Build the final (both formats, finish step) only when
   the owner explicitly says so.
4. Commit and push code, yaml and docs to the working branch; never commit rendered media.

## The pipeline

Track where the video is and say it in one line when you report.

1. **Find ideas.** Add candidates to `docs/ideas.md` as plain questions with a source and the lab
   behind them. (Sonnet helper.)
2. **Pick one.** The owner picks. Suggest 2-3 with a lab ready and say which you'd choose.
3. **Research.** Write `docs/research/<topic>-vocabulary.md`: the terms practitioners use and say
   aloud, a gloss for each, terms to avoid, sourced phrasings, facts with URLs, what the lab really
   does and prints (capture real output by running the lab). (Opus helper; running the lab can be Sonnet.)
4. **Narrative.** Write `docs/research/<topic>-scripts.md` (scenes, one narration line per page, a
   visual note per page, real vs illustration), then
   `node scripts/shorts/transcripts.mjs docs/research/<topic>-scripts.md docs/transcripts/<topic>`.
   Give 3 hook options with a recommendation. Show the owner the full text as plain numbered lines
   with the word count and runtime estimate. Iterate until they approve. (Opus.)
5. **Adjust the video.** Write `labs/<lab>/learn/short.yaml` in the channel kit (`theme: studio`),
   using the approved text verbatim. Run `node scripts/shorts/render.mjs <yaml> --check` until clean
   (design, safe-area and pace warnings), look at stills (`--at`) yourself, then make a ~30 s draft
   clip of the most telling passage (`--draft --from <s> --to <s> --formats vertical`) and lay the
   app overlay on it:
   `node scripts/shorts/preview/app-preview.mjs <clip.mp4> <clip-app.mp4> --caption "<hook> #tags"`.
   Send the owner only `<clip-app.mp4>`. The clip carries the channel's sound effects: before each
   draft you send, download the kit fresh for it (`node scripts/shorts/sfx.mjs plan <yaml> --video <id>
   --delivery <name> --from <s> --to <s>`, then `download_sound_effect` and `sfx.mjs save` per sound;
   docs/shorts.md "Sound effects") and render with `--sfx <dir>`. Never reuse another video's or an
   earlier delivery's files. (Design and new features: Opus. Applying an approved script, cues and
   timing: Sonnet.)
6. **Tune.** Each owner note sends you back as far as it needs: research (3), words (4, then
   re-approval), or visuals/pace (5). Re-render the draft clip, send it, repeat. Put every lesson
   into the shared docs above so the next video starts better. (Open-ended notes: Opus; specific
   fixes: Sonnet.)
7. **Build it.** Only when the owner says so: full render at full quality, phone first then
   widescreen, `--workers 3`, then `node scripts/shorts/finish.mjs <yaml> --in <out>`, both with
   `--sfx <dir>` from a fresh download of the kit for the final (a new `--delivery`). Check
   duration (at most 180 s), audio, loudness and a few frames; deliver the phone cut with the app
   overlay plus the clean files and the FilmCraft project. (Sonnet.)

## Writing the narration (the owner's standing rules)

- Hooks name the topic plainly, with real products, numbers, code or interview questions; no riddles.
- Use the real technical terms; gloss each once, on first use, in plain words.
- One word per thing; no synonym swapping.
- No mirrored contrasts ("With X it's this. With Y it's that."), dramatic fragments ("But careful
  how."), punchline or wordplay endings, colon reveals, "That's why" setups.
- Every "so" and "because" is a real cause; explain the why.
- Don't turn the video into a lesson on the context: background gets one short page.
- Calm: about 150-180 words a minute, short breaths, under 3 minutes.

## Delegating

Brief each helper with the step, the files above, the gates, and the exact approved text when there
is one. Set the model per `docs/channel-kit.md` ("Which model does which step"). A helper never
renders full quality, never changes approved narration, and reports paths, runtime, warnings and
rough spots.
