# Script: rebuilding a search index while people search

Idea 29 in [ideas.md](../ideas.md). Built on the lab `keep-the-index-fresh-without-downtime`
(its brief, the shipped `reindex/reindex.py`, the reference solution and the three checks).
Shape and voice follow [inspiration-kodekloud.md](inspiration-kodekloud.md) and
[../video-prompt.md](../video-prompt.md): one question, "Let's say…", a chain of attempts that
each fail for a reason, one titled board per question, the screen shows and the voice explains.

Status: **video 1 transcript approved by the owner and built (2026-12-09):**
`labs/keep-the-index-fresh-without-downtime/learn/short.yaml`. Its watcher output was captured from
the lab's own scripts against Qdrant 1.12.4. Revised the same day, and approved again by the owner:
a new Scene 1 that frames the question for a RAG assistant (pages 1-3 replace the old hook and index
pages) and the gap's tie-back ("and the assistant answers with nothing to go on"); the video is now
built in the studio theme (docs/shorts.md, "Studio"), one idea per board.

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
| With no index the assistant answers "with nothing to go on" | follows from the gap (the watcher's searches return 404, no hits) | reasoning |
| Qdrant's documentation says alias changes are atomic | not confirmed in a primary source on 2026-12-08 (only third-party guides found) | UNVERIFIED: not spoken |

In the lab the shipped script is worse than the video says: deleting the collection also removes
the alias, so `live` stays broken until the service is restarted. The video keeps the simpler,
general statement (no index between delete and rebuild).

## Video 1. How do you rebuild a search index while people are searching?

- **id** `reindex-without-downtime` · **idea** build beside, switch the name in one move, clean
  up · **running example** a user asking a RAG assistant about a help centre with twelve articles ·
  7 scenes, 14 pages, 15 boards (studio theme: at most five things a board).
- **Hook on screen (0 s):** the title "How do you rebuild a RAG search index while people are using
  it?"; then a stick figure asking "How do I reset my password?" in a chat bubble, the RAG
  assistant, and "your documents".
- Colours: old index (and the vector database) blue, new index violet, the name `live` yellow, a
  working search green, failures red, the assistant cyan, the user and articles white.
- Words in [brackets] are the cue the change lands on. Illustration: the user, the chat bubbles,
  the RAG strip, the book, the search box, ten million, the "?", the leftover collections, the
  recap panels. Real: the ids, the collection names, the alias, the request body (shortened), and
  every terminal.

| # | SCENE / PAGE | ON SCREEN | VOICE | NOTE |
|---|---|---|---|---|
| 1 | **S1 The question** · Hook | the title at 0 s; [people are still searching] a stick figure with a phone and its chat bubble "How do I reset my password?"; [RAG assistant] the assistant (cyan), the question's arrow to it; [your documents change] a "your documents" chip feeding it | How do you rebuild a search index while people are still searching it? If you run a RAG assistant, you face this every time your documents change. | Illustration. The question is the help centre's (the lab's documents are help-centre style: "Reset your password using the settings page."). |
| 2 | S1 · Quick context | [Quick context] erase; [In RAG] "question"; [your documents] "model answers"; [before it answers] the vector database (a cylinder), question → database; [relevant ones] "best matches", database → matches → answers; [vector database] ring. Pause 0.7, erase: [keeps a search index] the database → "search index · built ahead of time"; [built ahead of time] ring; [like the index] "≈" and an open book, "a book's index" | Quick context. In RAG, the AI answers from your documents: before it answers, the app looks up the relevant ones in a vector database. To make that lookup fast, the database keeps a search index, built ahead of time, like the index at the back of a book. | General RAG background (illustration), not a lab run. The book icon is lucide `book-open-text` (ISC). |
| 3 | S1 · Why it goes stale | erase; [the index is a copy] "search index · a copy"; [goes stale] an OUT OF DATE stamp on it; [twelve articles] "help centre · 12 articles"; [tonight] "2 new: 13 14", and the help centre reads 14 articles; [three are rewritten] "3 rewritten: 1 2 3"; [Time to rebuild] ring on the index | But the index is a copy, so it goes stale. Say a help centre has twelve articles; tonight two new ones arrive and three are rewritten. Time to rebuild, while people keep asking. | 12 documents, ids 13 and 14 new, 1-3 changed: lab-real. pause 0.8 at page end. |
| 4 | **S2 Delete and rebuild** · The obvious script | erase; title "Delete and rebuild" and a big docs_seed index drawn with it; [the old index] scribbled out; [builds] gone; [a new one] "docs_seed · 14 articles" in its place; [do get updated] ring | The obvious fix is a script that deletes the old index and builds a new one in its place. Run it, and the articles do get updated. | The shipped script: lab-real. |
| 5 | S2 · The gap | [before the voice, 1.2 s] the monitor pops up: the watcher's real run, `status=200 hits=3` lines, then `status=404 hits=None <-- GAP` in red; [Between the delete] the board behind turns to the gap page; [and the assistant answers] a 1.5 s pause, the monitor closes: the user and the question again; [nothing to go on] the reply "Sorry, I don't know." in red, a "0 results" stamp on it; [With twelve] "12 articles"; [a blink] "the gap", a bar that is a dot at 12; [ten million] count and bar roll to 10,000,000 | But watch the search box while it runs. Between the delete and the rebuild there's no index at all, so every search fails, and the assistant answers with nothing to go on. With twelve articles that's a blink. With ten million, it lasts as long as the rebuild. | Watcher lines: the lab's real output. The reply and ten million are illustrative. pause 0.8 at page end. |
| 6 | **S3 Build a second one** · Beside, not in place | erase; title; "docs_seed · 12 articles"; [Build a second one] "docs_1796… · filling…" under it; [fill it completely] it reads 14 articles; [keeps answering] docs_seed reads "still answering" | So don't touch the index people are using. Build a second one next to it and fill it completely, while the old one keeps answering every search. | Reference solution, step 1: lab-real. |
| 7 | S3 · The app still asks the old one | [Now] erase; [Your app] "your app"; [the old index] its arrow "by name" to docs_seed; [redeploy] a grey "redeploy every night" chip; [better trick] struck out | Now there's a new problem. Your app still asks for the old index by name. You could edit the app and redeploy it every night, but there's a better trick. | `docs_seed` is the lab's seed collection name. Redeploying is our reasoning for why an alias exists. |
| 8 | **S4 A name that can move** · The alias | erase; [Give the app] "your app"; [called live] a yellow "live" label, app → live; [a label that points] both indexes; [is current] live → docs_seed; [always searches live] a "search" packet rides app → live; [never knows] ring on live | Give the app a name that never changes. Here it's called live. That name is an alias: a label that points at whichever index is current. The app always searches live and never knows what's behind it. | Alias `live`: lab-real. |
| 9 | S4 · Two steps leave a gap | [new index is ready] ring on docs_1796…; [move the label] ring on live; [Remove it] live's arrow goes; [for a moment] a dashed red arrow to a red "?"; [failed searches] the app turns red | When the new index is ready, you move the label. But careful how. Remove it, then add it back, as two steps, and for a moment live points at nothing. You're back to failed searches. | General reasoning about two separate requests; the lab's fix exists because of it. |
| 10 | S4 · One request | erase; docs_seed (old), docs_1796… (new), live → old; [one request] a card "Qdrant: one request": `POST /collections/aliases`, `delete_alias live`, `create_alias live → docs_1796…`, the rest dimmed; [applied together] live's arrow moves to the new index in one step; [every search] a packet rides it; [old index], [new one] rings | That's why Qdrant, the vector database in this lab, takes both steps in one request. They're applied together, so every search lands on the old index or the new one. Never on neither. | The request body is the reference solution's (shortened). Zero-gap behaviour is proven by the lab's check, not quoted from Qdrant's docs (unverified). pause 0.8 at page end. |
| 11 | **S5 Clean up** · The old one | erase; title "Clean up"; live → docs_1796…; [still there] docs_seed; [nothing points] dimmed; [every night] three grey "docs_…" chips; [one dead index] ring; [delete it] docs_seed and the chips scribbled out; [only after the switch] ring on live | One step left. The old index is still there, and nothing points at it. If this runs every night and you forget it, you collect one dead index per run. So delete it, but only after the switch. | Lab-real (third check). The leftover chips are an illustration. |
| 12 | **S6 In the lab** · Fix it yourself | erase; title "In the lab"; [broken script] a red `reindex/reindex.py` chip; [a watcher] the monitor: `python3 -B tools/watch_alias.py` against the shipped script, its GAP lines; [ten times a second] a bracket "{n} failed searches" counting the real GAP lines; [Fix the script] pause; [until the watcher] the clean run (reference solution), the chip turns green; [never shows a gap] a bracket "{n} searches, no gap" | In the lab you get the broken script, and a watcher that searches live ten times a second. Fix the script until the watcher never shows a gap. | Real terminal output, captured at build time. "Ten times a second": `time.sleep(0.1)` in the watcher. |
| 13 | **S7 The recipe** · And its price | the monitor closes, erase; title "The recipe"; [build beside], [switch the name], [then clean up] three numbered panels (docs_1796…; live → new; docs_seed scribbled out); [The price is space] erase; [is space] a bar "docs_seed"; [two full copies] a second bar "docs_1796…" and "×2"; [never goes down] the search box "reset password" | So the recipe: build beside, switch the name in one move, then clean up. The price is space. For a while you're holding two full copies. For search that never goes down, that's usually worth it. | Trade-off from reasoning. |
| 14 | S7 · Call to action | erase; "Open the lab"; [Keep the index fresh] the lab's name; [try it] the search box; [real traffic] ring | Open the lab, Keep the index fresh without downtime, and try it against real traffic. | The only on-screen text the voice repeats: the lab's name. |

## Checks before building

- Capture the watcher's real output (a failing run and a clean run) from the lab's own stack.
- Confirm the alias behaviour in Qdrant's own documentation and link it here, or keep the claim
  as "proven by the lab's check".
- Qdrant's logo is not cleared for use; write the name in text.
