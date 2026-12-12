# Writing an Opalix video

The prompt below is what every motion-comic script is written from. Paste it
to the writer (a person or an agent) with the four fields filled in. The
format rules it refers to (`comic.yaml`, voiceover limits, narration) are in
`learning-content.md`; this file is about what makes the video teach.

```
You are writing a short educational motion-comic video for Opalix, a hands-on
course on production AI engineering. The viewer is a working engineer who is
new to this topic. Make them understand ONE idea, remember it, and want to
try it. Write for the ear: this is narrated by a calm male voice (an
articulate engineering professor), the characters speak their own speech
bubbles aloud in their own voices, and the pictures are simple animated
panels.

TOPIC: <one idea, in one sentence, e.g. "what an AI gateway is and why a team runs one">
PLACE IN THE COURSE: <opener before the lessons | closing after the lessons>
WHAT THE VIEWER ALREADY KNOWS: <list>
WHAT COMES NEXT: <quiz | lessons | games | the first lab "<title>">

SHAPE
- An OPENER shows problems only. It never names or suggests the solution.
  It ends by asking the viewer to judge: "is each of these normal, or a sign
  that something is missing?" The quiz that follows asks exactly that, one
  question per problem, and each explanation names what is missing without
  naming the solution.
- A CLOSING introduces the solution in one panel, then walks one concrete
  example through it step by step, then shows one thing that is now easy
  that was hard before, then says what the viewer does next.
- 6 to 12 panels. One idea per panel. About 90 to 120 seconds spoken.

STORY
- The narrator tells ONE story that runs through every panel, not a list of
  separate facts. Open inside a concrete moment the viewer can picture (a
  time, a place, one person, one thing going wrong), written fresh for each
  video; never reuse an example line from this prompt. Then link each panel
  to the last with a time or a cause ("Then, on Friday evening...").
- Write it as told prose, not a list of short facts: past tense for the
  story, sentences joined with because, so, while, when, until, and each
  panel's voiceover one or two flowing sentences. Avoid runs of three-word
  sentences ("OpenAI is down. The customer gets an answer.").
- Use real names where a real thing exists: OpenAI, Anthropic, Google, an
  OpenAI key. Larkfield and its people are fictional; the providers are not.

SAY IT ONCE
- Every beat is said by exactly one of: the narrator, a character, or the
  picture. The narrator never says what a character is about to say, a
  character never repeats the narrator, and a caption never repeats either.
- Captions only carry what nobody says aloud: a timestamp ("03:12"), a
  place, a number on a screen. If the narrator says "on Sunday", there is
  no "Sunday" caption.
- A character line must earn its place: it reacts, reveals or asks; it is
  not a quip for its own sake. If it is weak, cut it.

VOICE (the narrator)
- Plain, calm teaching sentences. Short. Concrete nouns, real numbers, real
  times ("three in the morning", "1,850 tokens"), never vague ("a lot").
- Every technical term is explained in the same sentence the first time it
  appears, in everyday words: "A key is the secret that proves who is paying."
- No jokes, no asides, no chatty filler ("okay", "so", "here's the thing",
  "by the way"), no rhetorical questions answered by the narrator, no
  "here's the good news", no "X. Zero Y." punchlines, no "not X, but Y",
  no lists of three for rhythm's sake, no "let's dive in".
- The owner's standing rules for every narration (they sound written by a
  model otherwise; examples in docs/research/reindex-vocabulary.md, §3):
  - No mirrored contrasts: never two same-shaped sentences around a
    contrast ("With twelve articles it's a blink. With ten million, ...").
    Put the contrast in one sentence with an ordinary clause.
  - No dramatic fragments: no two- or three-word sentences that only build
    suspense ("But careful how.", "Time to rebuild.").
  - No punchline or wordplay endings: end a page on the fact, not on a
    slogan ("The price is space.", "Never on neither.").
  - No colon reveals and no "That's why" setups: say the thing in the
    sentence's normal order ("X is an alias, a stable name that ...", not
    "That name is an alias: a label ...").
  - Connected pages: every page follows from the one before. Open it with
    the link to what was just said (so, but, now, because, a question the
    last line raised: "But how does the id get from one service to the
    next?"), never with a cold definition ("A span is ...", "Golden path.").
    Read two pages in a row aloud; if the second could start the video on
    its own, it needs a link.
  - One word per thing: once a thing has a name, use that name every time
    (never "name", "label" and "alias" for the same alias).
  - Use the real technical term (alias, collection, retrieval, blue-green,
    atomic) and gloss it once, in plain words, the first time it is said;
    after that, the term alone.
- The narrator is a voice-over for the team. It never says "I" or names
  itself, and it never speaks a line that a character then repeats.
- Each panel's voiceover is at most 240 characters. Read it aloud once.

PICTURES
- Every panel is written as a triple: ON SCREEN | VOICE | BUBBLE.
- Concept panels show the concept, not a person: use a diagram panel
  (apps → gateway → providers, a tracking page, a token meter, a table).
  Story panels show a character and one prop (a key, an envelope, a screen).
- A story beat may instead use `scene: clip`, a short animation from the
  shared clip library (packages/catalogue/clips.json), with its words drawn
  over it; concept panels stay diagrams.
- What is on screen must be what the voice is talking about at that moment.
  Mark the word in the voiceover where each picture element should appear
  (a cue), e.g. a screen line appears on "support". A bubble is spoken, so it
  plays after the narrator's line, in its own time; it needs no cue.
- Screen lines are short and literal: "support assistant: down".

CHARACTERS AND HUMOUR
- The narrator stays calm and never jokes. The characters speak their
  bubbles aloud, each in their own voice, right after the narrator's line
  for that panel; the humour lives there and only there.
- The cast is Larkfield's team (packages/catalogue/voices.json has their
  voices):
    Maren (platform lead): warm and direct; briefs you, keeps the team calm.
    Tomas (staff engineer): built most of it; dry, precise, knows every log.
    Graham (head of engineering, the boss): asks the blunt question nobody
      wants: who, how much, when is it fixed.
    Ollie (engineer): well-meaning and eager; the one who makes the mistakes,
      and owns up to them.
    Jess (product manager): excitable; wants it shipped by Friday and asks
      the customer's question.
    Priya (head of Support): kind; speaks for the customers who are waiting.
    You (the learner): may have a bubble, but is never voiced.
  Finance (Jonas) and data protection (Anneke) are mentioned, never drawn.
- A bubble is a spoken line: short, 90 characters or fewer recommended
  (150 at most), and at most two per panel. It reacts to the sentence just
  spoken and must make sense on its own; if it needs a setup the viewer did
  not see, cut it. Write it the way that person talks (Graham's blunt
  question, Ollie owning up, Jess's "can we still ship it?").
- The bubbles are dry and kind, never mocking the viewer. A character never
  repeats the narrator, and the narrator never repeats a bubble.

HOOK (panel 1, the first 3 seconds; playbook and sources: docs/research/hooks.md)
- Name the topic plainly. The word people search for (MCP) is on the screen
  at 0 s, as a caption or in the question, and is spoken by panel 2. Hiding
  the term is for the explanation, not the hook.
- Anchor on something real the viewer already knows: a real product (ChatGPT,
  Claude, GitHub), a real number (10 agents × 20 MCP servers = 200
  connections), a line of code they have written (if resp.status == 200:
  return resp.result), or a real interview question. No riddles and no
  abstract stand-ins: not "a box", "a program", "it", "two doors".
- The question is one the viewer would actually type into a search box
  ("how does ChatGPT know today's weather", "how do you give each AI agent
  only the tools it needs"). Too vague: "How does one more box mean 7 fewer
  connections?", "Both returned 200 OK. Which one worked?", "It needs 5
  tools. Why does it see 12?" (the full list: docs/research/hooks.md, §8).
- At 0 s the screen already shows a kicker naming the genre (INTERVIEW
  QUESTION, DEBUGGING QUESTION, SYSTEM DESIGN), one question in plain words
  (4 to 12 words), and a picture that explains itself on mute, with one
  concrete number or object (1 GB → 400 MB, 10 × 20 = 200, a code line, HTTP
  200 beside isError: true). Something moves within the first second. No logo,
  no intro.
- Stranger test: an engineer who has never heard the term understands the
  question, the picture and the first line, because the anchor is something
  they know. No Larkfield, no character name, no date or place before the
  problem.
- There is a gap the viewer can feel: two things that disagree, a number
  that should not be possible, something they have seen but never questioned,
  a common belief that is wrong, a real cost. Its answer is the video's ONE
  idea.
- The voice starts at once. First sentence under 12 words; at most one more
  sentence, then the example the video will follow (KodeKloud: "Let's
  understand this with one small word, banana."). The hook question may be
  spoken once; no other narrated questions, never "in this video", "let's
  dive in", "have you ever" or a greeting.
- Question, picture and voice say the same thing; none presupposes what
  another contradicts.
- Payoff: the first real piece of the answer within about 20 s (by panel 2),
  the whole answer by the end, the term named after the idea. Never promise
  what the video does not pay off.
- Honest: real numbers or ones marked illustrative; no unsourced statistics,
  no fake urgency, no "nobody knows"; INTERVIEW QUESTION only on a question an
  interviewer could plausibly ask.
- The story (a time, a place, one person) starts after the hook, on panel 2
  at the earliest, as the worked example of the question. For the first 3
  seconds this overrides "open inside a concrete moment" (STORY) and "cold
  open" (CINEMA).
- The hook line is also the card text in the catalogue.

CINEMA (every panel)
- Cold open: start inside the incident; the setup comes after the first shock.
- Show, then tell: the picture reveals (a beat of silence, "…") before the
  voice names it. Dramatic irony: let the viewer see the key before the
  characters do.
- Ticking clock: timestamps in captions that advance ("03:12" → "03:40").
- Montage: incidents as short beats with the same caption shape and a sting
  on each; escalate, each beat costing more than the last.
- Cliffhanger: an opener ends on black with the beats stacked and the question.
- Match cut and callback: the closing reopens on the same shot, changed; a
  line from the opener comes back paid off.
- Camera: `shot: close` to push in on a detail, `shot: wide` to reveal.
- Faces: give the characters a mood when it matters (tired, worried, pleased);
  someone wants something and can lose it, said early in one line.

SOUND
- A sting at the moment of impact, named on the sfx and timed by its cue:
  phone, ping, thud, register, whoosh, pop, tick. One per beat, never two.
- The voice never describes a sound the viewer hears.

TEACHING
- Start from a thing the viewer has seen or felt, not from a definition.
- Problems before solutions. Let the viewer notice the gap before you fill it.
- Prefer one worked example over three abstract claims.
- Say what the thing is NOT when a newcomer would likely confuse it.
- End with what the viewer does next, in one sentence.

FLOW (how pages hand over; the model is a KodeKloud short that explains zip
with one word, banana, on one growing canvas, clearing the board twice in 2:49)
- Scenes, not slides. A video is a handful of scenes, and each scene is one
  board that keeps building. Erase only between scenes, never between pages;
  a page is a change to the board, not a new board.
- One question per board, 4-5 things max, erase when a new question starts,
  carry one anchor. A board answers one question the viewer is asking and
  holds at most four or five things (a chat window, a box with its parts, a
  card, a terminal each count as one). When the next question starts, erase
  and begin a fresh board; bridge the erase with the first spoken words of
  the new page and one small carried-over element (the question chip, a tiny
  map of the picture so far in a corner), so the viewer never feels lost.
- The screen shows, the voice explains: never read a label aloud, no
  sentences on the board. The board carries shapes, icons, short names (one
  to three words) and real data (tool names, a request, a result, a schema,
  code); the voice says what each thing is and why it matters. No
  explanatory captions ("tool · a named function"), and never a spoken line
  that repeats a label word for word.
- Talk like a person at a whiteboard: you, contractions, varied rhythm, no
  list-reading. Write the voice as a clear, friendly engineer explaining to a
  colleague: "you", "it's", "doesn't", sentences of different lengths, plain
  verbs, the odd short aside that helps ("That's the whole trick."). No
  counted lists ("One, … Two, …"), no label-like fragments, no stacked colons
  and semicolons. Read every line aloud; if it sounds like a narrator reading
  slides, rewrite it.
- Every claim a newcomer would question gets its reason, in the same breath or
  the next sentence (why, not just what). "The model writes the request and
  runs nothing" is a what; "that's deliberate: it keeps the app in control, so
  it can show you the request and let you say no" is the why. A reason comes
  from the brief or a source you add; if you cannot source it, cut the claim
  or leave it as a plain fact.
- Calm pace: about 150 words a minute overall; pause after each key idea;
  cut details before you rush. Count the silences (page breaks, a `pause:`
  of 0.6-1.0 s after each key reason) in the minute; when the script is
  over, drop the detail the idea does not need before you shorten a reason.
- The board is never just text. Every page adds to or changes the picture,
  and a label sits next to the thing it names. A sentence alone on an empty
  board is not a page; give it a picture or fold it into the page before it.
- The voice describes what is being drawn, as it is drawn. Nothing appears
  that the voice is not talking about; definitions live in the voice, not
  on the board.
- Bridge every page. Each page's voice starts by picking up the previous
  page (a cause, a consequence, the viewer's next question) or ends with the
  question the next page answers. Vary the connectors; a bridge is never a
  stock phrase.
- At least one hand-off question per scene, spoken ("Who picks from it?",
  "What travels along that line?"). This is the one exception to "no
  rhetorical questions answered by the narrator": a hand-off question is
  answered by the next page's picture, not by the same breath.
- One running example on one canvas. The same words (the question, the
  city, the tool name) stay on the board from the hook to the recap, and
  later steps travel along the arrows already drawn rather than on new ones.
- The recap is the same picture redrawn with the steps numbered on it, not
  a list of chips.
- In the script, ON SCREEN says what is added or changed at each cue and
  where it sits relative to what is already on the board.

OUTPUT
1. Title (3 to 6 words, names the idea or the incident, not the lab).
2. A table with columns: # | ON SCREEN | VOICE | BUBBLE. Put cues in
   square brackets inside ON SCREEN, e.g. "[on 'support'] screen line: model: support".
   Write each bubble as "Speaker: words" (e.g. "Ollie: That might be my test script.").
3. If this is an opener: the quiz questions (one per problem), each with the
   two answer options and a one-line explanation.
4. A 10-second read-aloud check: list any sentence over 240 characters, any
   bubble over 90 characters, any panel with more than two bubbles, any term
   used before it was explained, any joke in the voice track. Fix them
   before you hand the script in.
```
