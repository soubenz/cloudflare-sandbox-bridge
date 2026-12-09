# Script: why RAG runs keyword search and vector search together

Idea 14 in [ideas.md](../ideas.md) ("Keyword search found it, vector search missed it. Why use
both?"). Built on the lab `add-hybrid-search-and-reranking` (its brief, the shipped
`workspace/search/fusion.py`, `db.py`, `embedding.py`, `corpus.py`, the reference solution and the
three checks). Vocabulary, sources and the real output used on the monitor are in
[hybrid-search-vocabulary.md](hybrid-search-vocabulary.md). Writing rules:
[../video-prompt.md](../video-prompt.md) and [../channel-kit.md](../channel-kit.md); board rules
and tricks: [../shorts.md](../shorts.md) ("Studio", "Design rules", "Drawing tricks").

Status: **draft, not approved** (pipeline step 3 in [../channel-kit.md](../channel-kit.md)). Nothing
is built; `learn/short.yaml` doesn't exist yet for this lab.

## What the lab does and doesn't do (read before changing a line)

- Keyword search is **Postgres full-text search** (`ts_rank` over a `tsvector` column), not BM25.
  Vector search is **pgvector** cosine search in the same Postgres. Both run on every `/search`
  call, one after the other (`app.py`).
- The embeddings are a **deterministic stand-in** (`embedding.py`): a fixed table of topic phrases,
  no real model. It is built to fail the way real models do on exact codes (E-47 and E-52 embed
  identically), and the video only claims what both the stand-in and the sources agree on.
- The learner writes **one function**, `fusion.fuse(...)`. The reference solution is **Reciprocal
  Rank Fusion with k = 60**; the hints also allow a min-max weighted blend. The video teaches RRF
  as "a common way", which is true whichever one the learner picks.
- **The lab has no reranker**, despite its title: no cross-encoder, no second model, nothing in
  the brief, checks or solution. So the narration never explains reranking or says the lab does
  it. The call to action still has to say the title ("Add hybrid search and reranking"); see
  "Open questions for the owner" at the end.
- The shipped merge is worse than the brief says. The brief warns that an article can show up
  twice; on this corpus that never happens in the top five or ten, because every keyword score
  (under 0.06) is smaller than every vector score in the list, so the keyword list never reaches
  the output at all. The video shows the real behaviour (the keyword list "never counts").

## Facts and where they come from

| Fact | Source | Status |
|---|---|---|
| 28 support articles for a fictional smart thermostat (the Aurora T3 Pro) | `corpus.py` | lab-real |
| For "I'm seeing error E-47 on the ambient sensor, how do I recalibrate it?" vector search scores `e52-1` and `e47-1` both 1.0 | captured run, see vocabulary doc §5 | lab-real |
| The same question: keyword search ranks `e47-1` first (0.0521), `e52-1` second (0.035) | captured run | lab-real |
| Only `e47-1` contains the token E-47 (Postgres parses it as `e` + `-47`); only `api-1` contains 429 | `psql` against the seeded table | lab-real |
| An embedding captures the topic far more than an exact identifier | Qdrant ("Dense retrieval can return a document on the right topic but miss an exact identifier copied into the query"), Anthropic Contextual Retrieval (TS-999), `embedding.py` docstring | sourced |
| For "my living room goes warm, then cold, then warm again every few minutes" the answer `sc-1` shares no word with the question and is not in the keyword list; vector search ranks it first (1.0) | captured run; `psql`: `sc-1`'s tsvector matches none of the query's lexemes | lab-real |
| Running both and merging the lists is called hybrid search | Qdrant, Weaviate, Elastic, Azure AI Search, Pinecone | sourced |
| The shipped merge sorts both lists together by raw score | shipped `fusion.py` | lab-real |
| For the HTTP 429 question keyword search returns only `api-1` (0.0323); vector search puts `sched-1` first (1.0); the shipped merge puts `sched-1` first and returns only vector entries | captured run | lab-real |
| Keyword scores here stay under about 0.05; cosine similarity runs up to 1.0 | manifest comment, captured runs | lab-real |
| RRF scores each document 1/(k + rank) per list and sums; k = 60 | Cormack, Clarke and Büttcher 2009; Elastic RRF docs (`rank_constant` default 60); reference solution | sourced + lab-real |
| With RRF, `api-1` gets 1/61 + 1/62 = 0.0325 and `sched-1` gets 1/61 = 0.0164 and `api-1` is first | captured run of the reference solution | lab-real |
| The checks start a fresh copy of the service on a throwaway database and send it five real questions | `checks/_harness.py`, brief | lab-real |
| Hybrid search costs a second search per question; the merge can only reorder what the two searches returned | `app.py` (two queries, k candidates each); follows from `fuse`'s inputs | lab-real / reasoning |

## Hook options

All three keep the same spoken second sentence and the same worked example (error E-47).
On screen at 0 s: the kicker, the question as the board title, a stick figure with a phone
asking "error E-47?", and two short lists under it that fill in on the first second (keyword:
`e47-1` on top; vector: `e52-1 1.0` and `e47-1 1.0`, tied).

- **A. The idea's own wording.** Kicker RAG SEARCH. Title: "Keyword search found it, vector search
  missed it. Why use both?" Voice: "Keyword search found the right article, and vector search
  missed it, so why not use keyword search alone? Say a thermostat's support bot gets a question
  about error E-47." Risk: on the real E-47 output vector search doesn't miss the article, it ties
  it with E-52 at 1.0, so the picture and the title disagree a little; and the hook question
  then has to come back reversed on page 5.
- **B. The searchable question (recommended).** Kicker RAG SEARCH. Title: "Why does RAG need
  keyword search if it has vector search?" Voice (page 1 below): "Why does a RAG system run keyword
  search and vector search together? Say a thermostat's support bot gets a question about error
  E-47, and vector search can't tell the right article from the one about E-52." It names the
  topic in the words people type, and the tie on screen is exactly what the voice says.
- **C. Interview question.** Kicker INTERVIEW QUESTION. Title: "What is hybrid search, and why
  does RAG use it?" (DataCamp's RAG interview list asks "Describe what a hybrid search is.")
  Voice: "What is hybrid search, and why do RAG systems use it? Say a thermostat's support bot
  gets a question about error E-47, and vector search can't tell the right article from the one
  about E-52." Page 7 then names hybrid search as the payoff of the hook.

## Video 1. Why does RAG need keyword search if it has vector search?

- **id** `hybrid-search` · **idea** run keyword search and vector search, merge the two lists
  by rank · **running example** a thermostat's support articles (the lab's corpus), three of
  the lab's own grading questions: error E-47, the warm-then-cold room, HTTP 429 ·
  7 scenes, 13 pages.
- **Colours** (channel kit): the code E-47 and the number 429 yellow (a name); the right article
  green when it lands on top; a wrong article on top red; the shipped sort-by-score merge blue
  (the thing in use now); RRF's list green (the new thing that works); everything else white
  chalk. Keyword search and vector search are told apart by their labels and position (keyword
  left, vector right, on every board), not by colour.
- Words in [brackets] are the cue the change lands on. **Real**: every terminal (captured from
  the lab's own services, see the vocabulary doc §5), article ids, scores and the question
  texts. **Illustration**: the stick figures and bubbles, the number strips for embeddings, the
  bars, the formula card, the recap panels.

| # | SCENE / PAGE | ON SCREEN | VOICE | NOTE |
|---|---|---|---|---|
| 1 | **S1 The question** · Hook | at 0 s kicker RAG SEARCH and the title (hook B) writing on; a stick figure with a phone (`figure`, pose search), bubble "error E-47?"; [keyword search] a left list header "keyword" with `e47-1` popping in on top; [vector search] a right header "vector" with `e52-1 1.0` and `e47-1 1.0`; [can't tell] a ring round the two 1.0s | Why does a RAG system run keyword search and vector search together? Say a thermostat's support bot gets a question about error E-47, and vector search can't tell the right article from the one about E-52. | Lists use the real ids and scores (vocabulary doc §5, shot 1-2). The figure and bubble are illustration. |
| 2 | **S2 Vector search** · Embeddings | erase; the question chip "error E-47 … recalibrate?" (yellow on E-47) at top; [before the bot answers] the bot node under it, arrow to a `stack` "support articles · 28"; [embedding] the question chip gets a strip of numbers under it ("0.12 −0.40 0.33 …", illustration); [every article] the stack gets the same kind of strip; [closest articles] an arrow back with two article chips `e47-1`, `e52-1` | Before the bot answers, it searches its articles. Vector search turns the question and every article into an embedding, a list of numbers that captures what the text is about, and returns the closest articles. | 28 articles: lab-real. The number strips are illustration (the lab's vectors have 24 dimensions; the real numbers aren't readable on a phone). Glosses RAG in one clause and embedding once. |
| 3 | S2 · Same topic, same score | [Both articles] the two chips grow into cards: `e47-1` "Error E-47 … ambient sensor … recalibrate", `e52-1` "Error E-52 … return-air sensor … recalibrate" (shortened real text); [a code like E-47] `magnifier` on "E-47" in the card, small next to the shared words; [In the lab's vector search] surface → terminal: shot 2 (vector list, E-47 question), highlight the two `1.0` lines; [What does keyword search] pause 0.6 | Both articles describe a sensor that needs recalibrating, and an embedding captures that topic far more than a code like E-47. In the lab's vector search, both score exactly 1.0. What does keyword search do with the code? | Terminal: real. The claim about real embedding models is Qdrant's and Anthropic's (vocabulary doc §2). In the lab the tie is exact because the stand-in embedding ignores codes. Don't say which of the two is listed first: tie order isn't guaranteed by Postgres. One trick (magnifier). |
| 4 | S2 · Keyword search | terminal: shot 1 (keyword list, same question) replaces it, `e47-1 keyword 0.0521` highlighted green, `e52-1 keyword 0.035` under it; [only one article contains E-47] `bracket` on the first line, label "has E-47" | Keyword search scores articles by the words they share with the question, and only one article contains E-47, so it comes first. | Terminal: real. Glosses keyword search once. `ts_rank` "ranks vectors based on the frequency of their matching lexemes" (Postgres docs). pause 0.8 at page end. |
| 5 | **S3 Keyword search alone** · A question in other words | surface → board, erase; a stick figure with a phone; [Say someone types] its bubble writes on: "my living room goes warm, then cold, then warm again every few minutes" | Then why not use keyword search alone? Say someone types, my living room goes warm, then cold, then warm again every few minutes. | The question is the lab's `vector_only` grading query, verbatim. |
| 6 | S3 · No shared words | [The article that answers it] a card `sc-1` "short-cycle … temperature differential … on, off, on, off" beside the bubble; [shares none of those words] no line between bubble and card, a small "0 words in common" chip; [keyword search never returns it] surface → terminal: shot 3 (keyword list: `filt-1`, `hum-1`, `voice-2`, `fw-1`, `api-1`), then shot 4 (vector list) with `sc-1 vector 1.0` highlighted green | The article that answers it is about short-cycling and shares none of those words, so keyword search never returns it, while vector search ranks it first because the meaning matches. | Terminals: real. "None of those words": checked with `psql`, `sc-1`'s tsvector matches none of the question's lexemes. pause 0.8 at page end. |
| 7 | **S4 Hybrid search** · Run both | surface → board, erase; the question chip at top; [Running both searches] two nodes side by side, "keyword · Postgres full-text" (left) and "vector · pgvector" (right), arrows from the question; [merging their two lists] both arrows join a node "merge" (blue); [hybrid search] a dashed `box` round all of it, labelled "hybrid search"; [sorting them together on score] the merge node's sub-line "sort by score" | Running both searches and merging their two lists is called hybrid search. The lab's search service already runs both, then merges the lists the simplest way, by sorting them together on score. | Lab-real (`app.py`, shipped `fusion.py`). The board names the engines so the voice doesn't have to. |
| 8 | S4 · Scores that don't compare | the question chip's text changes to "… HTTP 429 responses … throttled?" (429 yellow); [scores the one article with 429] two `bar`s on one scale: keyword `api-1` 0.0323 (a short bar), [vector scores reach 1.0] vector `sched-1` 1.0 (full length); [a schedule-sync article comes first] surface → terminal: shot 6 (shipped merge, 429 question), `sched-1 vector 1.0` highlighted red, every line tagged `vector`; [How do you merge] pause 0.6 | Now ask about HTTP 429 errors. Keyword search scores the one article with 429 at 0.03, but vector scores reach 1.0, so a schedule-sync article comes first. How do you merge two lists whose scores don't compare? | Bars use the real scores. Terminal: real (the shipped `fuse`). The question is the lab's `dominance` grading query, shortened on the board only. One trick (bar). |
| 9 | **S5 Reciprocal Rank Fusion** · Use the rank | surface → board, erase; two short lists side by side with rank numbers: keyword "1 api-1", vector "1 sched-1 · 2 api-1"; [ignores the scores] the scores fade off the lists; [its place in each list] rings on the rank numbers; [one over sixty plus its rank] a `card` "Reciprocal Rank Fusion" with one line `1 / (60 + rank)` | Reciprocal Rank Fusion ignores the scores and uses each article's rank, its place in each list. Each list gives an article one over sixty plus its rank there, and the shares add up. | Ranks: real (shots 5 and the vector list). The card is an illustration of the formula (Cormack et al. 2009; the reference solution's `RRF_K = 60`). |
| 10 | S5 · The 429 article wins | [first in one list and second in the other] `api-1`'s two rank chips slide together: "1/61 + 1/62"; [the schedule-sync article's single share] `sched-1`: "1/61"; [moves to the top] surface → terminal: shot 7 (reference solution, 429 question): `api-1 … 0.0325` highlighted green on top, `sched-1 … 0.0164` under it | The 429 article is first in one list and second in the other, so it collects one over sixty-one plus one over sixty-two, about twice the schedule-sync article's single share, and moves to the top. | Terminal: real (reference solution). 0.0325 / 0.0164 = 1.98. The `source` column there says `keyword` for `api-1` because the solution keeps the first copy it saw; clip it if it distracts. pause 0.8 at page end. |
| 11 | **S6 In the lab** · Fix it yourself | terminal: shot 8, the checks against the shipped `fusion.py` (two `"pass": false` lines, the dominance message clipped to "ranked 'sched-1' first"); [rewrite one function, fuse] a chip `search/fusion.py` (red); [ask a fresh copy real questions] `bracket` over the messages "5 real questions"; [where the right article lands] shot 9, the same checks against RRF, three `"pass": true` lines, the chip turns green | In the lab you get the service with the simple merge and rewrite one function, fuse. The checks ask a fresh copy real questions, like the 429 one, and look at where the right article lands. | Terminals: real harness output (vocabulary doc §5, shots 8-9). |
| 12 | **S7 Recap** · The picture, numbered | surface → board, erase; the S4 picture redrawn with numbered `panel`s: 1 "keyword" (`e47-1` on top), 2 "vector" (`sc-1` on top), 3 "merge by rank" (`api-1` on top, green); [a second search] a small clock icon on panel 2; [can only reorder] a dashed outline round the two input lists; [an exact code and a reworded question] rings on `e47-1` and `sc-1` | Hybrid search runs both searches on every question and merges the lists by rank. It costs a second search, and the merge can only reorder what the two searches returned, but an exact code and a reworded question both find their article. | Trade-off from `app.py` (two queries per call) and from `fuse`'s inputs. "Both find their article": `e47-1` and `sc-1` are in the RRF top five (shot 7 file); `sc-1` is third, not first, so the line says "find", not "rank first". |
| 13 | S7 · Call to action | erase; "Open the lab"; [Add hybrid search and reranking] the lab's name; [the 429 question] the question chip "HTTP 429 … throttled?" | Open the lab, Add hybrid search and reranking, and try it with the 429 question. | The only on-screen words the voice repeats: the lab's name. |

## Read-aloud check

- 414 spoken words, 13 pages. At the narrator's measured ~170 wpm that is about 2:26 of voice;
  at 150 wpm, 2:45. Page breaks and the five pauses above add about 10 s, so it stays under 3:00
  at either pace.
- Longest page: 12, 236 characters. No page over the 240-character limit.
- Terms, each glossed once on first use: RAG (page 2, "before the bot answers, it searches its
  articles"), vector search and embedding (2), keyword search (4), hybrid search (7), Reciprocal
  Rank Fusion and rank (9). Named once without a gloss because the board shows them: Postgres
  full-text, pgvector (page 7 board only), `fuse` (11, a function name).
- One word per thing: *article* (never document, chunk, result), *question* (never query, except
  inside real JSON on the monitor), *list* for each search's output, *merge* for combining
  (the name Reciprocal Rank Fusion and the function `fuse` are names, not synonyms), *score*,
  *rank*.
- Hand-off questions: page 3 ("What does keyword search do with the code?"), page 5 ("Then why
  not use keyword search alone?"), page 8 ("How do you merge two lists whose scores don't
  compare?"). Each is answered by the next page's picture.

## Self-review, line by line

Changes made while reading each line aloud against [../video-prompt.md](../video-prompt.md):

| Page | Before | After | Why |
|---|---|---|---|
| 2 | "…a list of numbers for what the text is about, and returns the articles closest to the question." | "…a list of numbers that captures what the text is about, and returns the closest articles." | "for what the text is about" stumbles aloud; "closest to the question" repeats "the question" twice in one sentence. |
| 3 | "In the lab they both score exactly 1.0." | "In the lab's vector search, both score exactly 1.0." | Says which search, so the line matches the monitor. |
| 3 | (no hand-off) | "What does keyword search do with the code?" | Scene 2 had no hand-off question; "with it" was ambiguous (the code or the article). |
| 4 | "…so it comes first, with the E-52 article behind it." | "…so it comes first." | The monitor shows the second line; saying it reads the screen aloud. |
| 5 | "So why not use keyword search on its own?" | "Then why not use keyword search alone?" | "So" wasn't a cause (owner rule: every "so" is a real cause). |
| 6 | "…is about short-cycling, the system switching on and off too fast, and it shares none of those words. Keyword search never returns it, while vector search ranks it first…" | "…is about short-cycling and shares none of those words, so keyword search never returns it, while vector search ranks it first because the meaning matches." | The gloss of short-cycling isn't the video's idea (the bubble already describes it); one causal sentence instead of two; "because the meaning matches" gives the why. |
| 7 | "…by sorting every result on its score." | "…by sorting them together on score." | "Result" would be a third word for article. |
| 8 | "…so after the sort no keyword result makes the top five, and a schedule-sync article comes first." | "…so a schedule-sync article comes first." + the hand-off question | Shorter, keeps one word per thing, and the monitor shows that every line is a vector entry. |
| 10 | "The 429 article is first … so it gets one over sixty-one plus one over sixty-two. The schedule-sync article is only in the vector list, so it gets one over sixty-one, about half as much." | One sentence: "…so it collects one over sixty-one plus one over sixty-two, about twice the schedule-sync article's single share, and moves to the top." | The two sentences were a mirrored contrast (same shape around "first in both" / "only in one"). |
| (cut) | "The sixty comes from the 2009 paper that introduced the method. It keeps first place from counting much more than second, so an article that both searches rank well beats one that a single search puts first." | (cut) | Over the word budget; page 10 already shows the effect with real numbers. The source stays in the vocabulary doc for the description. |
| 12 | "So hybrid search runs keyword search and vector search…" / "fuses the two lists" / "fusion can only reorder" / "a code like E-47 and a question in different words" | "Hybrid search runs both searches … merges the lists by rank … the merge can only reorder … an exact code and a reworded question" | "So" wasn't a cause; "fuse"/"fusion" was a second word for merge; the page was over 240 characters. |

Checked and kept: no "not X, but Y", no colon reveals, no "That's why", no fragments, no counted
lists, no signposts ("Quick context", "One step left"), no punchline endings (pages end on a fact:
"comes first", "moves to the top", "both find their article").

## Open questions for the owner

1. **Reranking.** The lab's title promises reranking, and the call to action has to say it, but
   the lab has no reranker. Options: (a) keep the draft as it is (reranking never explained);
   (b) add one sentence on page 12, about 30 words, e.g. "Many teams then add a reranker, a
   second model that reads the question and each article together to sort the top few; this lab
   stops at the merge." (Daniel Whitenack on Practical AI 275 and Anthropic's Contextual Retrieval
   describe it this way); (c) rename the lab to match what it teaches. (b) pushes the script to
   about 440 words, still under 3:00 at 170 wpm.
2. **Hook.** B recommended; A is the idea's own wording but its title disagrees a little with the
   real tie on screen.
