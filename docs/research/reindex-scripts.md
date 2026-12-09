# Script: rebuilding a search index while people search

Idea 29 in [ideas.md](../ideas.md). Built on the lab `keep-the-index-fresh-without-downtime`
(its brief, the shipped `reindex/reindex.py`, the reference solution and the three checks).
Shape and voice follow [inspiration-kodekloud.md](inspiration-kodekloud.md) and
[../video-prompt.md](../video-prompt.md): one question, "Let's say…", a chain of attempts that
each fail for a reason, one titled board per question, the screen shows and the voice explains.

Status: **video 1 transcript approved by the owner and built (2026-12-09):**
`labs/keep-the-index-fresh-without-downtime/learn/short.yaml`, whiteboard theme. Its watcher output
was captured from the lab's own scripts against Qdrant 1.12.4.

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
| Qdrant's documentation says alias changes are atomic | not confirmed in a primary source on 2026-12-08 (only third-party guides found) | UNVERIFIED: not spoken |

In the lab the shipped script is worse than the video says: deleting the collection also removes
the alias, so `live` stays broken until the service is restarted. The video keeps the simpler,
general statement (no index between delete and rebuild).

## Video 1. How do you rebuild a search index while people are searching?

- **id** `reindex-without-downtime` · **idea** build beside, switch the name in one move, clean
  up · **running example** a help centre with twelve articles · 7 boards, 13 pages.
- **Hook on screen (0 s):** kicker "SYSTEM DESIGN", title "How do you rebuild a search index
  while people are searching?", and a search box with three results under it.
- Colours: old index cyan, new index green, the name `live` yellow, failures red.

| # | SCENE / PAGE | ON SCREEN | VOICE | NOTE |
|---|---|---|---|---|
| 1 | **S1 The question** · Hook | kicker, title and a search box "reset password" with three results, all at 0 s; [twelve] a stack of twelve article cards beside it | How do you rebuild a search index while people are still searching it? Let's say you run a help centre: twelve articles, and a search box that finds them. | Twelve documents: lab-real. The help centre framing is ours; the documents are help-centre style ("Reset your password using the settings page."). |
| 2 | S1 · The index | [index] a cyan box "index" between the search box and the articles, arrow search box → index; [new] two green cards join the stack (13, 14); [rewritten] three cards flash, card 1's text changes to "…account recovery portal" | The search box doesn't read the articles. It reads an index: a copy of them, prepared so search is fast. Tonight two articles are new and three were rewritten, so that copy is out of date. | 2 new, 3 changed: lab-real. pause: 0.8 at page end. |
| 3 | **S2 Delete and rebuild** · The obvious script | erase; title "Delete and rebuild"; the cyan index; [deletes] it vanishes; [builds] a new box draws in its place and fills with 14 cards | The obvious fix is a script that deletes the old index and builds a new one in its place. Run it, and the articles do get updated. | The shipped script: lab-real. |
| 4 | S2 · The gap | [watch] a watcher window on the right scrolling `status=200 hits=3` lines; [no index] the box is gone and the lines turn red: `status=404 hits=None <-- GAP`; [ten million] counter beside the box "12 → 10,000,000" | But watch the search box while it runs. Between the delete and the rebuild there's no index at all, so every search fails. With twelve articles that's a blink. With ten million, it lasts as long as the rebuild. | Watcher lines must be the lab's real output. Ten million is illustrative. pause: 0.8 at page end. |
| 5 | **S3 Build a second one** · Beside, not in place | erase; title "Build a second one"; the cyan index answering the watcher (green lines keep scrolling); [second] a green box draws beside it; [fill] it fills with 14 cards while the watcher stays green | So don't touch the index people are using. Build a second one next to it and fill it completely, while the old one keeps answering every search. | Reference solution, step 1: lab-real. |
| 6 | S3 · The app still asks the old one | [by name] the app's arrow still points at the cyan box, labelled with its name `docs_seed`; [redeploy] a faded "edit config · redeploy" chip beside the app, crossed out on [better] | Now there's a new problem. Your app still asks for the old index by name. You could edit the app and redeploy it every night, but there's a better trick. | `docs_seed` is the lab's seed collection name. Redeploying is our reasoning for why an alias exists. |
| 7 | **S4 A name that can move** · The alias | erase; title "A name that can move"; app, both indexes; [live] a yellow label "live" appears between app and indexes, app → live → cyan index; [never knows] the app's arrow stops at the label | Give the app a name that never changes. Here it's called live. That name is an alias: a label that points at whichever index is current. The app always searches live and never knows what's behind it. | Alias `live`: lab-real. |
| 8 | S4 · Two steps leave a gap | [Remove] the label's arrow to the cyan index disappears; [nothing] the label points at nothing and one red watcher line appears; [add] the arrow reappears on the green index | When the new index is ready, you move the label. But careful how. Remove it, then add it back, as two steps, and for a moment live points at nothing. You're back to failed searches. | General reasoning about two separate requests; the lab's fix exists because of it. |
| 9 | S4 · One request | [one request] a request card `POST /collections/aliases` with two lines: `delete_alias: live` and `create_alias: live → docs_new`; [together] the label's arrow swings from cyan to green in one move; watcher stays green; [neither] no red line | That's why Qdrant, the vector database in this lab, takes both steps in one request. They're applied together, so every search lands on the old index or the new one. Never on neither. | The request body is the reference solution's. Zero-gap behaviour is proven by the lab's check, not quoted from Qdrant's docs (unverified). pause: 0.8 at page end. |
| 10 | **S5 Clean up** · The old one | erase; title "Clean up"; label → green index; the cyan index greyed, nothing pointing at it; [every night] three more grey boxes stack up behind it; [after] the grey boxes are deleted | One step left. The old index is still there, and nothing points at it. If this runs every night and you forget it, you collect one dead index per run. So delete it, but only after the switch. | Lab-real (third check). |
| 11 | **S6 In the lab** · Fix it yourself | erase; split: left a tiny map app → live → index; right the real terminal running `python3 -B tools/watch_alias.py` with a `<-- GAP` line, then a clean run; [watcher] ring on the watcher; [gap] ring on `<-- GAP` | In the lab you get the broken script, and a watcher that searches live ten times a second. Fix the script until the watcher never shows a gap. | Real terminal output, captured at build time. "Ten times a second": `time.sleep(0.1)` in the watcher. |
| 12 | **S7 The recipe** · And its price | erase; the final picture redrawn small: app → live → new index, old index fading; three small numbers 1-3 on it; [two full copies] both boxes shown side by side with a "×2 space" tag | So the recipe: build beside, switch the name in one move, then clean up. The price is space. For a while you're holding two full copies. For search that never goes down, that's usually worth it. | Trade-off from reasoning. |
| 13 | S7 · Call to action | chip "Open the lab · Keep the index fresh without downtime" | Open the lab, Keep the index fresh without downtime, and try it against real traffic. | The only on-screen text the voice repeats: the lab's name. |

## Checks before building

- Capture the watcher's real output (a failing run and a clean run) from the lab's own stack.
- Confirm the alias behaviour in Qdrant's own documentation and link it here, or keep the claim
  as "proven by the lab's check".
- Qdrant's logo is not cleared for use; write the name in text.
