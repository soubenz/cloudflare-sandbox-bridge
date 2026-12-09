# Script: rebuilding a search index while people search

Idea 29 in [ideas.md](../ideas.md). Built on the lab `keep-the-index-fresh-without-downtime`
(its brief, the shipped `reindex/reindex.py`, the reference solution and the three checks).
Shape and voice follow [inspiration-kodekloud.md](inspiration-kodekloud.md) and
[../video-prompt.md](../video-prompt.md): one question, "Let's say…", a chain of attempts that
each fail for a reason, one titled board per question, the screen shows and the voice explains.

Status: **video 1 transcript approved by the owner and built (2026-12-09):**
`labs/keep-the-index-fresh-without-downtime/learn/short.yaml`. Its watcher output was captured from
the lab's own scripts against Qdrant 1.12.4. The same day the owner approved a technical rewrite
of the whole narration (below), which names the real terms and glosses each once (zero-downtime
reindexing, retrieval, drop-and-recreate, blue-green, alias, atomic alias swap, orphaned; research
in [reindex-vocabulary.md](reindex-vocabulary.md)); the video is built in the studio theme
(docs/shorts.md, "Studio"), one idea per board, at the house pace.

## Facts and where they come from

| Fact | Source | Status |
|---|---|---|
| Search goes through a stable name, `live`, an alias that points at a collection | lab brief, `reindex.py` | lab-real |
| The first version has 12 documents; the next has 14: ids 13 and 14 are new, ids 1, 2 and 3 have new text | `data/documents_v1.json`, `documents_v2.json` | lab-real |
| The shipped script deletes the collection, recreates it and reloads it; searches fail meanwhile | shipped `reindex.py`; brief ("real 404s") | lab-real |
| The watcher searches `live` about ten times a second and prints `status=… hits=…`, with `<-- GAP` on a failure or an empty result | `tools/watch_alias.py` | lab-real (capture the real output at build time) |
| The fix: a new collection under a new name, filled completely; then one request that removes the alias and creates it on the new collection; then delete the old collection | reference solution | lab-real |
| Both alias actions in one request leave no instant where `live` resolves to nothing | reference solution ("proven live"), check `zero-downtime-is-real` | lab-real |
| A reindex that never deletes the old collection leaves one behind per run | brief, check `old-collection-is-cleaned-up` | lab-real |
| Two full copies exist during the rebuild | follows from the fix | reasoning |
| In RAG the app looks up relevant documents in a vector database before the model answers; the database keeps a search index built ahead of time | general background on RAG (the lab's own stack: Qdrant as the vector database) | general, not a lab run |
| With no collection the assistant "has no context to answer from" | follows from the gap (the watcher's queries return 404, no hits) | reasoning |
| The shipped script re-ingests all fourteen articles | shipped `reindex.py` reloads `documents_v2.json` (14 documents) | lab-real |
| Qdrant applies several alias actions in one request atomically ("Multiple alias actions are performed atomically") | Qdrant docs, collection aliases (see reindex-vocabulary.md); the lab's `zero-downtime-is-real` check | primary source + lab-real |

In the lab the shipped script is worse than the video says: deleting the collection also removes
the alias, so `live` stays broken until the service is restarted. The video keeps the simpler,
general statement (no index between delete and rebuild).

## Video 1. How do you rebuild a search index without taking search down?

- **id** `reindex-without-downtime` · **idea** blue-green reindex with an atomic alias swap, then
  delete the orphaned collection · **running example** a user asking a RAG assistant about a help
  centre with twelve articles · 7 scenes, 14 pages, 13 boards (studio theme: at most five things a
  board, one key term written per page).
- **Hook on screen (0 s):** the title "How do you rebuild a search index without taking search
  down?" and a stick figure with a phone; then its chat bubble "How do I reset my password?", the
  term "zero-downtime reindexing", and the RAG assistant.
- Colours: the old collection (docs_seed) blue chalk with a small "blue" under its name, the new
  collection (docs_1796…) green chalk with a small "green"; the alias `live` yellow; red only for
  failures (the 404 lines, the reply with nothing behind it, live pointing at nothing); the
  assistant and the LLM cyan; the user, the articles, the app and the terms white.
- Pace: the house defaults (beatHold 2.5 s, minBeatGap 2 s, minOutputHold 4 s, pageMax 6). The
  voice is slowed to tempo 0.89 (pitch kept), about 178 words a minute while speaking; at most
  0.35 s of silence between sentences, about 0.56 s between pages and 0.76 s at a scene change.
- Words in [brackets] are the cue the change lands on (a phrase of the page's VOICE). Illustration:
  the user, the chat bubbles, the retrieval strip, the "stale" stamp, the downtime bar, the "?",
  the leftover collections, the recap panels, "×2". Real: the article ids, the collection names,
  the alias, the request body (shortened), and both terminals.

| # | SCENE / PAGE | ON SCREEN | VOICE | NOTE |
|---|---|---|---|---|
| 1 | **S1 The question** · Hook | the title and a stick figure at 0 s; [without taking search down] its chat bubble "How do I reset my password?"; [zero-downtime reindexing] the term, written under the title; [RAG assistant] the assistant (cyan), the bubble's arrow to it | How do you rebuild a search index without taking search down? It's called zero-downtime reindexing, and if you run a RAG assistant, you'll need it every time your documents change. | Illustration. The question is the help centre's (the lab's documents are help-centre style). |
| 2 | S1 · RAG | erase; [before the LLM] "LLM" (cyan); [a retrieval step] a dashed box labelled "retrieval" with "question" in it; [a vector database] the database icon "vector database", question → database (arrow "embed"), database → LLM (arrow "closest documents"); [keeps an index] ring on the database | In RAG, before the LLM answers, the app runs a retrieval step: it embeds the question and queries a vector database for the closest documents. That query is fast because the database keeps an index over the embeddings, built ahead of time. | General RAG background (illustration), not a lab run. Four things: the box, the question, the database, the LLM. |
| 3 | S1 · Stale | erase, "index · snapshot" (blue); [so it goes stale] a "stale" stamp on it; [twelve articles] "help centre · 12 articles"; [added] "added: 13 14", then "edited: 1 2 3" | But the index is a snapshot of your documents, so it goes stale. Say a help centre has twelve articles. Tonight two are added and three are edited, so you need to reindex. | 12 documents, ids 13 and 14 new, 1-3 changed: lab-real. |
| 4 | **S2 Drop-and-recreate** · The naive script | erase, a big "docs_seed · 12 articles" (blue); [drop-and-recreate] the term; [deletes the collection] scribbled out; [creates a new one] gone, a green "docs_seed · 14 articles" in its place; [Run it] the monitor pops up and the watcher starts: `status=200 hits=3` lines | The naive script does a drop-and-recreate: it deletes the collection, creates a new one, and re-ingests all fourteen articles. Run it, and the content does get updated. | The shipped script: lab-real. Terminal: the lab's real watcher run (lines 1-43, real pace 0.1 s a line). |
| 5 | S2 · The gap | the board behind turns to the gap page; on the monitor, from about [between the drop] the real `status=404 hits=None <-- GAP` lines print in red, 404 written fourteen times; [no context] the monitor closes: the user, the question, and the reply "Sorry, I don't know." in red with a "404" stamp; [lasts as long] a red "downtime" bar draws and grows | But between the drop and the re-ingest, the collection doesn't exist. Every query returns a 404, and the assistant has no context to answer from. That downtime window lasts as long as the re-ingest takes. | Watcher lines: the lab's real output. The reply and the bar are illustrative. |
| 6 | **S3 Blue-green** · Build beside | erase, "docs_seed · blue"; [blue-green] the term; [build green] "docs_1796… · green" under it; [blue keeps serving] ring on blue | The standard fix is a blue-green reindex. The live collection is blue. You build green next to it and ingest everything while blue keeps serving queries. When green is ready, you cut over. | Reference solution, step 1: lab-real. |
| 7 | S3 · Hard-coded name | erase, "your app" and "docs_seed · blue"; [name] the arrow app → blue with the name written on it, `"docs_seed"`; [redeploy] a grey "redeploy" chip | But your app is hard-coded to blue's name. You could change the config and redeploy on every reindex, but there's a cleaner way. | `docs_seed` is the lab's seed collection name. Redeploying is our reasoning for why an alias exists. |
| 8 | **S4 The alias** · Alias | erase, your app → blue; [an alias instead] the term "alias → live"; [here live] a yellow "live" between them, app → live; [is current] live → blue, and "docs_1796… · green" beside blue; [always queries live] a "query" packet rides app → live | Point the app at an alias instead. An alias is a stable name, here live, that resolves to whichever collection is current. The app always queries live and never needs a redeploy. | Alias `live`: lab-real. |
| 9 | S4 · Two requests leave a gap | the same board; [Cutting over] the term goes; [delete it] live's arrow to blue goes; [resolves to nothing] a dashed red arrow to a red "?"; [queries fail again] the app and its arrow turn red | Cutting over means repointing the alias from blue to green. If you delete it and create it again in two separate requests, there's a moment when live resolves to nothing, and queries fail again. | General reasoning about two separate requests; the lab's fix exists because of it. |
| 10 | S4 · Atomic alias swap | erase, live → blue, green beside it; [accepts both operations] a card "Qdrant: one request": `POST /collections/aliases`, `delete_alias live`, `create_alias live → docs_1796…`; [atomically] live's arrow moves to green in one step and the term "atomic alias swap" is written; [every query hits] a "query" packet rides live → green | Qdrant, the vector database in this lab, accepts both operations in one request and applies them atomically, so every query hits blue or green. That's an atomic alias swap. | The request body is the reference solution's (shortened). Atomicity: Qdrant's docs and the lab's check. The term lands on "atomically" (the last sentence names it; a beat that late would hold the next page). |
| 11 | **S5 Clean up** · Orphaned | erase, live → green, blue beside it; [nothing points] "orphaned" written under blue, blue dimmed; [leak one collection] three grey "docs_…" chips; [So delete blue] blue and the chips scribbled out | Blue is now orphaned: nothing points at it. If the job runs nightly and never cleans up, you leak one collection per run. So delete blue, but only after the swap. | Lab-real (third check). The leftover chips are an illustration. |
| 12 | **S6 In the lab** · Fix it yourself | erase, title "In the lab" and a red `reindex/reindex.py` chip; [a watcher] the monitor: `python3 -B tools/watch_alias.py` against the fixed script, its clean `status=200 hits=3` lines, a bracket "{n} queries, no 404" counting them | In the lab you get the broken script and a watcher that queries live ten times a second. Fix the script until the watcher never logs a 404. | Real terminal output (the reference solution's run). "Ten times a second": `time.sleep(0.1)` in the watcher. |
| 13 | **S7 The recipe** · Recipe and trade-off | [recipe] the monitor closes, erase: title "The recipe" and panel 1 "build green" (blue and green chips); [swap the alias] panel 2 (live → green); [then delete blue] panel 3 (blue struck out); [two full copies] "×2" by panel 1, ring on it | So the recipe: build green beside blue, swap the alias atomically, then delete blue. The trade-off is storage: during the reindex you hold two full copies, which is usually a fair price for zero downtime. | Trade-off from reasoning; Qdrant's own caveat: "It duplicates payloads across both collections". |
| 14 | S7 · Call to action | erase: "Open the lab" and the lab's name | Open the lab, Keep the index fresh without downtime, and try it against real traffic. | The only on-screen text the voice repeats: the lab's name. |

## Checks before building

- Capture the watcher's real output (a failing run and a clean run) from the lab's own stack.
- Confirm the alias behaviour in Qdrant's own documentation: done (reindex-vocabulary.md, "What
  changed in the facts").
- Qdrant's logo is not cleared for use; write the name in text.
