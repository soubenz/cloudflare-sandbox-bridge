# How engineers say it: vocabulary and voice for the reindex video

Research for video 1 of [reindex-scripts.md](reindex-scripts.md), "How do you rebuild a search
index while people are searching?" (lab `keep-the-index-fresh-without-downtime`). The owner found
the first approved narration sounds AI-written (it has since been replaced by a technical rewrite,
approved 2026-12-09:
[transcript](../transcripts/reindex/video-1-how-do-you-rebuild-a-search-index-without-taking-search-down.md)). This file collects the words practitioners and good explainers actually use,
the patterns that make narration sound generated, and a line-by-line rewrite proposal.

Nothing here is approved. Per the owner rule in [../shorts.md](../shorts.md) ("Approval"), the
rewrite goes to the owner as a transcript first; `short.yaml` changes only after a clear yes.

Researched 2026-12-09. Sources are listed at the end; every quote below is linked.

## What changed in the facts

- **Qdrant's docs do say alias changes are atomic.** [reindex-scripts.md](reindex-scripts.md)
  marks this UNVERIFIED. Qdrant's collections page says: "Since all changes of aliases happen
  atomically, no concurrent requests will be affected during the switch" and "Multiple alias
  actions are performed atomically" ([Qdrant: collection aliases][q-alias]). Qdrant's own
  migration tutorial says: "Deleting and recreating the alias in a single request makes the switch
  atomic" ([Qdrant: embedding model migration][q-mig]). The narration can now say "atomically"
  with a primary source, on top of the lab's `zero-downtime-is-real` check.
- **Qdrant's docs describe this exact recipe.** "It is possible to build a second collection in
  the background and then switch alias from the old to the new collection" ([Qdrant][q-alias]).
- **OpenSearch says the same, in plain words:** "Alias changes are atomic. An alias never points
  to an unintended set of indexes, even for a moment" ([OpenSearch: index aliases][os-alias]).

## How we measured "what people say"

Written docs show the official term; they don't show what people say out loud. For spoken usage
we searched the full Changelog transcript archive (Changelog, Ship It, Practical AI, Go Time,
Changelog & Friends; 158 MB of Markdown, [thechangelog/transcripts][cl-repo]) for competing terms.
Counts are whole-word, case-insensitive, across the archive (Practical AI, the AI show, in
brackets where it matters):

| Competing terms | Spoken count |
|---|---|
| "vector database" vs "vector store" vs "vector DB" | 109 vs 15 vs 2 (Practical AI: 91 vs 12 vs 2) |
| "switch (it / the X / traffic) over" vs "flip … over" vs "swap … over" | 171 vs 24 vs 10 |
| "cutover / cut over" | 31 |
| "zero downtime" vs "no downtime" vs "without downtime" | 10 vs 9 vs 5 |
| "reindex / re-index" vs "re-embed" | 4 vs 2 |
| "in parallel" vs "side by side" | 276 vs 103 |

So the spoken default is *vector database*, *switch over*, and plain *downtime*. *Re-embed* and
*reindex* are rare in speech and, when they come up, the host hedges: "Which is when you would do
a re-index or a re-embed, right? … I'm not sure what the terminology is for these"
([Changelog & Friends 123][cl-f123]).

## 1. Glossary: the word to use for each concept

| Concept | Say | Gloss on first use (plain English) | Avoid, and why |
|---|---|---|---|
| The whole problem | **rebuild the index** (verb), **reindex**; in titles and descriptions, **zero-downtime reindex** | "rebuild a search index while people are still searching it" | "hot swap", "live migration" (other meanings). Keep "zero-downtime reindexing" for the title, caption and description: it's the phrase in Elastic's own post ([Elastic blog][es-blog]), codecentric's guide ([codecentric][codecentric]), GitLab's epic ([GitLab][gitlab]) and Netflix's write-up ([Netflix via awesome-search][netflix]). Spoken, "without downtime" reads more naturally. |
| The thing searched | **search index**, then **index** | "built ahead of time, like a book's index" | "vector index" (in Qdrant's docs that's the HNSW structure inside a collection: "a vector index speeds up vector search" ([Qdrant: indexing][q-index])), "embeddings store". |
| Qdrant's unit | **collection**, said once | "Qdrant calls each index a collection" | Using "collection" as the general word. Qdrant, Weaviate and Milvus say *collection*; Elasticsearch, OpenSearch and Pinecone say *index* ("In Pinecone, you store data in an index" ([Pinecone][pinecone])). Qdrant: "A collection is a named set of points (vectors with a payload) among which you can search" ([Qdrant][q-alias]). The board shows collection names (`docs_seed`), so name the mapping once, then keep saying *index*. |
| The database | **vector database** | "the app looks up relevant documents in a vector database" | "vector store" (a LangChain/LlamaIndex abstraction word; 12 vs 91 on Practical AI), "vector DB" (fine in text, clumsy aloud), "knowledge base" (a product name at some vendors and vague). |
| RAG | **RAG** | "the app looks up relevant documents … before the model answers" | Spelling out "retrieval-augmented generation" (costs 5 words, adds nothing aloud), "grounding", "retrieval pipeline". Practitioners describe it as two stages: "an indexing stage and a retrieval or a serving stage" ([Practical AI 288][pai-288]). |
| Turning text into vectors | (not said) **rebuild** covers it | | "re-embedding" as the name of this job. In the docs it's the term for changing the *embedding model* ([Qdrant: Migrate to a New Embedding Model with Zero Downtime][q-mig]); our lab changes the *content*. Saying "re-embed" would point RAG engineers at the wrong problem. |
| Out of date | **goes stale** | "that index is a copy, so it goes stale" | "drift", "desync". |
| The stable name | **alias** (the name itself is `live`) | "a name that never changes … an alias, which is like a shortcut to whichever index is current" | Switching between "name", "label" and "alias" for the same thing (the current script does all three). The shortcut comparison is Elastic's own: "An index alias is like a shortcut or symbolic link" ([Elastic guide][es-guide]). Weaviate: "a pointer to an underlying collection" ([Weaviate][wv-tut]); Qdrant: "additional names for existing collections" ([Qdrant][q-alias]). "Pointer" and "symlink" are fine for engineers but are jargon for the general viewer. |
| Moving the alias | **move the alias**, **switch over** | | "cutover" (release-ops jargon, Fowler's "cut-over" ([Fowler][fowler])); "flip" (less common aloud). "Alias swap" is the written/searchable term (Netflix, OneUptime) and fits a caption or description. |
| One-request switch | **in one request** … **atomically** | "applies them atomically, so every search lands on the old index or the new one" | Unglossed "atomic". Every vendor uses the word (Qdrant, Elasticsearch "a single atomic operation" ([Elastic reference][es-ref]), OpenSearch, Milvus "atomically reassign" ([Milvus][milvus])), so say it once, with its meaning in the same breath. |
| The failure window | **gap** (the watcher prints `<-- GAP`), **downtime** | "between the delete and the rebuild there's no index at all" | "outage" (bigger event), "race condition" (a different bug), "the blink" as a noun. |
| Build beside | **build a second index next to it** | "while the old one keeps answering" | "shadow index" (some write-ups use it ([Medium: reindexing pipeline][medium-pipe]), but "shadow" usually means mirrored test traffic). "Blue-green" is the name engineers recognise (Qdrant's tutorial: "A blue-green migration uses two collections" ([Qdrant][q-mig])); it's optional, fits the description better than the voice, and costs a gloss. |
| Clean up | **delete the old index** **after the switch** | | "garbage collect", "decommission". |
| Rollback | (not said) | | Don't claim it. Practitioners love it ("Rollback is simple - just point the alias back to the previous collection" ([Weaviate][wv-tut])), but the lab deletes the old collection right after the switch, so in this lab there is nothing to roll back to. |
| The cost | **two full copies** | "you hold two full copies for a while" | "The price is space" (a punchline). Qdrant says it plainly: "It duplicates payloads across both collections" ([Qdrant][q-mig]); a host on Ship It: "The downside to that is you're running twice your infrastructure" ([Ship It 98][si-98]). |

## 2. Phrasings worth borrowing

Real lines from practitioners and explainers, a line or two each.

**Setting up the problem**

1. "If your application is in production, this must be done with zero downtime to avoid
   disrupting users." ([Qdrant: embedding model migration][q-mig])
2. "There is no way to stop the service and rebuild the collection with new vectors in these
   situations." ([Qdrant: collection aliases][q-alias])
3. "You can only find that which is stored in your index." (Clinton Gormley,
   [Elastic blog][es-blog]): the plainest way to say why a stale index gives stale answers.
4. "I'm searching some of my own data … that I've stored in a vector database … to retrieve text
   that's semantically similar to my query, and just pushing that into the prompt." (Daniel
   Whitenack, [Practical AI 254][pai-254]): how a RAG engineer says RAG out loud.
5. "It's an index … you do all the work at the time you generate the embeddings … But reading it
   is very quick." (Mat Ryer, [Changelog & Friends 123][cl-f123]): the "built ahead of time" idea.

**Building beside it**

6. "So I just have to set up another one in parallel." (Gerhard Lazu, [Ship It 18][si-18])
7. "The new one gets brought up, and then when it's healthy, it gets promoted to live." (Gerhard
   Lazu, [Ship It 58][si-58])
8. "Build a second collection in the background and then switch alias from the old to the new
   collection." ([Qdrant: collection aliases][q-alias])

**Introducing the alias**

9. "An index alias is like a shortcut or symbolic link." ([Elastic: Definitive Guide][es-guide])
10. "Be prepared: use aliases instead of indices in your application." ([Elastic guide][es-guide])
11. "The primary benefit of using an alias is to decouple your client application from a specific,
    physical collection name." ([Milvus docs][milvus])
12. "Your application is blissfully unaware that the index has changed." ([Elastic blog][es-blog])

**The switch**

13. "You deploy a new version, you test it, and then you switch the alias over once you're certain
    that it's gonna work." (Simon Willison, [The Changelog 296][cl-296])
14. "Don't point to that old one anymore. That's the blue version. Point to the new version,
    that's green." (Justin Garrison, [Ship It 98][si-98])
15. "It uses a symlink to switch between the previous and the current version, which is an atomic
    operation on Linux." (Domen Kožar on Nix, [The Changelog 437][cl-437])
16. "While things are invalid, the old behavior remains, so that you get an atomic switch from the
    old behavior to the new behavior." (Paul Biggar, [The Changelog 430][cl-430])
17. "Alias changes are atomic. An alias never points to an unintended set of indexes, even for a
    moment." ([OpenSearch][os-alias])

**Trade-offs and aftermath**

18. "The downside to that is you're running twice your infrastructure." (Justin Garrison,
    [Ship It 98][si-98])
19. "Rollback is the same operation in reverse." ([Tian Pan][tianpan])
20. "Reindexing with zeroish downtime." (GitLab engineers, [GitLab epic 2752][gitlab]): engineers
    in their own issue tracker hedge instead of promising perfection.

What these have in common: the speaker says *what they do* with plain verbs (set up, bring up,
switch over, point to, promote), they use "you", and the trade-off arrives as an ordinary clause
("The downside to that is …"), not a slogan. KodeKloud's shorts, analysed in
[inspiration-kodekloud.md](inspiration-kodekloud.md), work the same way: "Let's say…", "But we
have one major problem", "Now you might ask…", each step motivated by the last one failing.

## 3. Spoken narration: do and don't

Sources for the patterns: Wikipedia's "Signs of AI writing" guide ([WikiProject AI Cleanup][wp-ai]),
which lists "negative parallelisms" ("It's not …, it's …"), "LLMs overuse the rule of three", and
elegant variation; Search Engine Journal on the clipped style: "Sentence fragments pretending to be
profound", "The sentences are clipped. Overly dramatic", "Long runs of one-sentence paragraphs"
([SEJ][sej]); a style guide on reframes: "When you find a reframe, delete the rejected half"
([Ruben's Substack][ruben]); and NPR's scripting tips: "One idea per sentence", "Say your ideas out
loud – once before you write them, and again after", "Use more contractions" ([NPR via WAMC][npr]).
Our own rules in [../video-prompt.md](../video-prompt.md) already ban several of these ("no 'X.
Zero Y.' punchlines, no 'not X, but Y', no lists of three for rhythm's sake").

| # | Rule | Before (current script) | After (proposal) |
|---|---|---|---|
| 1 | **Don't mirror two sentences around a contrast.** Two same-shaped sentences in a row ("With X it's this. With Y it's that.") is the clearest tell. Put the contrast in one sentence with an ordinary clause. | "With twelve articles that's a blink. With ten million, it lasts as long as the rebuild." | "That gap lasts as long as the rebuild, which is a blink for twelve articles and much longer for ten million." |
| 2 | **Don't use fragments for drama.** A two- or three-word sentence that only builds suspense reads as generated ([SEJ][sej]). | "When the new index is ready, you move the label. But careful how." | "When the new index is ready, you move the alias. If you remove it and add it back in two requests, live points at nothing in between…" |
| 3 | **Don't end on a punchline or wordplay.** End on the fact. | "…every search lands on the old index or the new one. Never on neither." / "The price is space." | "…so every search lands on the old index or the new one." / "You hold two full copies for a while, which is usually worth it to keep search up." |
| 4 | **Don't reveal with a colon or a "That's why".** Say the thing in the sentence's normal order. | "That name is an alias: a label that points at whichever index is current." / "That's why Qdrant … takes both steps in one request." | "…make it an alias, which is like a shortcut to whichever index is current." / "Qdrant … takes both alias changes in one request." |
| 5 | **Don't reject one framing to set up another** ("not X, Y"; "Don't do A. Do B."). Delete the rejected half ([Ruben's Substack][ruben]). | Page title "Beside, not in place"; "So don't touch the index people are using. Build a second one next to it…" | "Instead, build a second index next to the one people are using, and fill it completely while the old one keeps answering." |
| 6 | **Pick one word per thing and keep it.** Rotating synonyms is "elegant variation", a listed AI tell ([Wikipedia][wp-ai]), and on a whiteboard it makes viewers think there are three things. | "Give the app a name … That name is an alias: a label … you move the label." | "alias" after the gloss, every time. |
| 7 | **No list of three for rhythm.** A real three-step sequence is fine, as a normal sentence with verbs and objects. | "So the recipe: build beside, switch the name in one move, then clean up." | "So you build the new index next to the old one, move the alias in one request, then delete the old one." |
| 8 | **Don't signpost.** Cut announcements; let the board change carry the transition. | "Quick context." / "Now there's a new problem." / "One step left." | (cut) / "Your app still asks for the old index by name, though." / (cut) |
| 9 | **One idea per sentence, subject and verb early** ([NPR][npr]). Colons that splice two ideas are hard to follow aloud. | "In RAG, the AI answers from your documents: before it answers, the app looks up the relevant ones in a vector database." | "In RAG, the app looks up relevant documents in a vector database before the model answers." |
| 10 | **Talk like a colleague:** "you", contractions, "Say…", "If you…, …". | "Remove it, then add it back, as two steps, and for a moment live points at nothing." | "If you remove it and add it back in two requests, live points at nothing in between, and searches fail again." |
| 11 | **Use the practitioner's word and gloss it once with something familiar**, ideally the comparison the vendor itself uses. | "a label that points at whichever index is current" | "an alias, which is like a shortcut to whichever index is current" (Elastic: "like a shortcut or symbolic link") |
| 12 | **Say the cost as a plain fact.** Practitioners state trade-offs with "the downside is…", "which costs…", "usually worth it". | "The price is space. For a while you're holding two full copies." | "You hold two full copies for a while, which is usually worth it to keep search up." |

Also keep, because they are what people really do: "Let's say / Say…" to start the example, a
concrete number (twelve, fourteen, ten million, ten times a second), and reading each line aloud
once before it's approved.

## 4. Line-by-line rewrite proposal

Same 7 scenes, same 14 pages, same running example; RAG context stays on pages 1-2 (61 words,
about 15 s after the hook). **420 words** (current: 462). At 150 words a minute that's 2:48 of
voice before page pauses; at the narrator's measured ~170 wpm it's about 2:28, so it stays under
the 180 s limit with pauses.

"Cues lost" lists the `at:` phrases in `short.yaml` that no longer appear in the new line (checked
with a script against the file on 2026-12-09) and would fail the render, so those board beats need
re-anchoring when (if) this is approved.

| # | Current | Proposed | Changed | Why (one note) |
|---|---|---|---|---|
| 1 | How do you rebuild a search index while people are still searching it? If you run a RAG assistant, you face this every time your documents change. | How do you rebuild a search index while people are still searching it? If you run a RAG assistant, you do this whenever your documents change. | small | "Face this" is a stock phrase; "you do this" is what an engineer says. Hook question untouched. Cues: none lost. |
| 2 | Quick context. In RAG, the AI answers from your documents: before it answers, the app looks up the relevant ones in a vector database. To make that lookup fast, the database keeps a search index, built ahead of time, like the index at the back of a book. | In RAG, the app looks up relevant documents in a vector database before the model answers. That lookup is fast because the database keeps a search index, built ahead of time, like a book's index. | yes | Cut the "Quick context." fragment and the colon splice; one idea per sentence; "because" instead of "To make that…". Cues lost: "Quick context", "your documents", "before it answers", "relevant ones", "To make that lookup fast", "like the index". |
| 3 | But the index is a copy, so it goes stale. Say a help centre has twelve articles; tonight two new ones arrive and three are rewritten. Time to rebuild, while people keep asking. | But that index is a copy, so it goes stale. Say a help centre has twelve articles. Tonight two new ones arrive and three are rewritten, so you need to rebuild. | yes | Drop the fragment "Time to rebuild, while people keep asking" (the hook already says it); the semicolon becomes a full stop. Cues lost: "the index is a copy", "Time to rebuild". |
| 4 | The obvious fix is a script that deletes the old index and builds a new one in its place. Run it, and the articles do get updated. | The obvious script deletes the old index and builds a fresh one from all fourteen articles. Run it, and the articles do get updated. | yes | Shorter subject; a real number from the lab (`documents_v2.json` has 14 documents). Cues lost: "a new one". |
| 5 | But watch the search box while it runs. Between the delete and the rebuild there's no index at all, so every search fails, and the assistant answers with nothing to go on. With twelve articles that's a blink. With ten million, it lasts as long as the rebuild. | But between the delete and the rebuild there's no index at all, so every search fails and the assistant has nothing to answer from. That gap lasts as long as the rebuild, which is a blink for twelve articles and much longer for ten million. | yes | Removes the mirrored pair (rule 1). The monitor still pops up before the voice. Cues lost: "and the assistant answers", "nothing to go on", "With twelve". |
| 6 | So don't touch the index people are using. Build a second one next to it and fill it completely, while the old one keeps answering every search. | Instead, build a second index next to the one people are using, and fill it completely while the old one keeps answering. | yes | Removes the "Don't A. Do B." reframe (rule 5); one sentence. Cues lost: "Build a second one" (now "build a second index"). |
| 7 | Now there's a new problem. Your app still asks for the old index by name. You could edit the app and redeploy it every night, but there's a better trick. | Your app still asks for the old index by name, though. You could change the name and redeploy every night, but there's a simpler way. | yes | Cut the signpost; the problem is stated directly; "trick" is clickbait-ish. Cues lost: "Now", "better trick". |
| 8 | Give the app a name that never changes. Here it's called live. That name is an alias: a label that points at whichever index is current. The app always searches live and never knows what's behind it. | Give the app a name that never changes, here it's called live, and make it an alias, which is like a shortcut to whichever index is current. The app always searches live. | yes | Colon reveal gone (rule 4); "label" dropped so only "alias" names the thing (rule 6); Elastic's own "shortcut" gloss (rule 11). Cues lost: "a label that points", "never knows". |
| 9 | When the new index is ready, you move the label. But careful how. Remove it, then add it back, as two steps, and for a moment live points at nothing. You're back to failed searches. | When the new index is ready, you move the alias. If you remove it and add it back in two requests, live points at nothing in between, and searches fail again. | yes | Cuts the "But careful how." fragment (rule 2); "two requests" is the accurate word for what goes wrong. Cues lost: "move the label", "for a moment", "failed searches". |
| 10 | That's why Qdrant, the vector database in this lab, takes both steps in one request. They're applied together, so every search lands on the old index or the new one. Never on neither. | Qdrant, the database in this lab, calls each index a collection and takes both alias changes in one request. It applies them atomically, so every search lands on the old index or the new one. | yes | Cuts "That's why" and the "Never on neither." punchline (rule 3); names Qdrant's word "collection" once so the board's collection names make sense; "atomically" is now backed by Qdrant's docs and glossed in the same sentence. Cues lost: "applied together". |
| 11 | One step left. The old index is still there, and nothing points at it. If this runs every night and you forget it, you collect one dead index per run. So delete it, but only after the switch. | The old index is still there with nothing pointing at it. Run this every night without cleaning up and you collect one dead index per run, so delete it after the switch. | yes | Cut the signpost; one causal sentence instead of a fragment-ish "So delete it, but only…". Cues lost: "nothing points", "only after the switch". |
| 12 | In the lab you get the broken script, and a watcher that searches live ten times a second. Fix the script until the watcher never shows a gap. | (unchanged) | no | Already plain and concrete. |
| 13 | So the recipe: build beside, switch the name in one move, then clean up. The price is space. For a while you're holding two full copies. For search that never goes down, that's usually worth it. | So you build the new index next to the old one, move the alias in one request, then delete the old one. You hold two full copies for a while, which is usually worth it to keep search up. | yes | Colon list and "The price is space." punchline gone (rules 3, 7, 12); the three steps are real, so they stay, as verbs with objects. Cues lost: "build beside", "switch the name", "then clean up", "The price is space", "is space", "never goes down". |
| 14 | Open the lab, Keep the index fresh without downtime, and try it against real traffic. | (unchanged) | no | The call to action carries the searchable "without downtime". |

### The proposal as plain text

1. How do you rebuild a search index while people are still searching it? If you run a RAG
   assistant, you do this whenever your documents change.
2. In RAG, the app looks up relevant documents in a vector database before the model answers.
   That lookup is fast because the database keeps a search index, built ahead of time, like a
   book's index.
3. But that index is a copy, so it goes stale. Say a help centre has twelve articles. Tonight two
   new ones arrive and three are rewritten, so you need to rebuild.
4. The obvious script deletes the old index and builds a fresh one from all fourteen articles. Run
   it, and the articles do get updated.
5. But between the delete and the rebuild there's no index at all, so every search fails and the
   assistant has nothing to answer from. That gap lasts as long as the rebuild, which is a blink
   for twelve articles and much longer for ten million.
6. Instead, build a second index next to the one people are using, and fill it completely while
   the old one keeps answering.
7. Your app still asks for the old index by name, though. You could change the name and redeploy
   every night, but there's a simpler way.
8. Give the app a name that never changes, here it's called live, and make it an alias, which is
   like a shortcut to whichever index is current. The app always searches live.
9. When the new index is ready, you move the alias. If you remove it and add it back in two
   requests, live points at nothing in between, and searches fail again.
10. Qdrant, the database in this lab, calls each index a collection and takes both alias changes
    in one request. It applies them atomically, so every search lands on the old index or the new
    one.
11. The old index is still there with nothing pointing at it. Run this every night without
    cleaning up and you collect one dead index per run, so delete it after the switch.
12. In the lab you get the broken script, and a watcher that searches live ten times a second. Fix
    the script until the watcher never shows a gap.
13. So you build the new index next to the old one, move the alias in one request, then delete the
    old one. You hold two full copies for a while, which is usually worth it to keep search up.
14. Open the lab, Keep the index fresh without downtime, and try it against real traffic.

Words per page: 26, 35, 31, 24, 45, 22, 25, 32, 31, 35, 32, 28, 39, 15 (total 420). Longest
page: 240 characters (page 5), at the 240-character limit of [../video-prompt.md](../video-prompt.md).

### Accuracy against the lab

- Page 4: the shipped `reindex/reindex.py` deletes the collection and reloads it from
  `documents_v2.json` (14 documents: ids 13 and 14 new, 1-3 rewritten).
- Page 9: two separate alias requests leave `live` resolving to nothing in between; that's why the
  reference solution sends `delete_alias` and `create_alias` in one `POST /collections/aliases`.
- Page 10: atomicity is now sourced from Qdrant's docs ([collections][q-alias],
  [migration tutorial][q-mig]) as well as proven by the `zero-downtime-is-real` check.
  "Calls each index a collection" is a simplification: a collection is "a named set of points …
  among which you can search", and Qdrant builds its vector index inside it.
- Page 11: the `old-collection-is-cleaned-up` check; the reference solution deletes the old
  collection only after the alias request returns 200.
- Page 13: "two full copies" matches Qdrant's own caveat, "It duplicates payloads across both
  collections" ([Qdrant][q-mig]). No rollback is claimed, because the lab deletes the old
  collection.

## Sources

Primary documentation

- Qdrant docs: Collections, collection aliases: <https://qdrant.tech/documentation/concepts/collections/#collection-aliases>
- Qdrant: Migrate to a New Embedding Model with Zero Downtime: <https://qdrant.tech/documentation/tutorials-operations/embedding-model-migration/>
- Qdrant docs: Indexing: <https://qdrant.tech/documentation/concepts/indexing/>
- Elasticsearch reference: Aliases: <https://www.elastic.co/guide/en/elasticsearch/reference/current/aliases.html>
- Elasticsearch: The Definitive Guide, Index Aliases and Zero Downtime: <https://www.elastic.co/guide/en/elasticsearch/guide/current/index-aliases.html>
- Elastic blog: Changing Mapping with Zero Downtime (Clinton Gormley): <https://www.elastic.co/blog/changing-mapping-with-zero-downtime>
- OpenSearch docs: Index aliases: <https://docs.opensearch.org/latest/im-plugin/index-alias/>
- Weaviate tutorial: Collection aliases: <https://docs.weaviate.io/weaviate/tutorials/collection-aliases>
- Milvus docs: Manage Aliases: <https://milvus.io/docs/manage-aliases.md>
- Pinecone docs: Indexing overview: <https://docs.pinecone.io/guides/index-data/indexing-overview>
- Martin Fowler: BlueGreenDeployment: <https://martinfowler.com/bliki/BlueGreenDeployment.html>

Engineering write-ups

- GitLab epic 2752: Zero Downtime Re-indexing: <https://gitlab.com/groups/gitlab-org/-/epics/2752>
- codecentric: Elasticsearch Zero Downtime Reindexing – Problems and Solutions: <https://blog.codecentric.de/en/2014/09/elasticsearch-zero-downtime-reindexing-problems-solutions/>
- Netflix: Elasticsearch Indexing Strategy in AMP (summary on awesome-search): <https://frutik.github.io/awesome-search/Articles/Netflix-Elasticsearch-Indexing-Strategy-in-AMP>
- Tian Pan: Retiring an embedding model, reindex without downtime: <https://tianpan.co/blog/2026-07-05-retiring-an-embedding-model-reindex-without-downtime>
- Vector database reindexing pipeline (Medium): <https://medium.com/@kandaanusha/vector-database-reindexing-pipeline-87efa1d1cd19>

Spoken sources (episode page; transcript in [thechangelog/transcripts][cl-repo])

- Ship It 98, Justin Garrison on blue/green (transcript: shipit/ship-it-98.md): <https://changelog.com/shipit/98>
- Ship It 58, Gerhard Lazu (transcript: shipit/ship-it-58.md): <https://changelog.com/shipit/58>
- Ship It 18, Gerhard Lazu (transcript: shipit/ship-it-18.md): <https://changelog.com/shipit/18>
- The Changelog 296, Simon Willison (transcript: podcast/the-changelog-296.md): <https://changelog.com/podcast/296>
- The Changelog 437, Domen Kožar on Nix (transcript: podcast/the-changelog-437.md): <https://changelog.com/podcast/437>
- The Changelog 430, Paul Biggar on Dark (transcript: podcast/the-changelog-430.md): <https://changelog.com/podcast/430>
- Changelog & Friends 123, Mat Ryer and Adam Stacoviak (transcript: friends/changelog--friends-123.md): <https://changelog.com/friends/123>
- Practical AI 254, Daniel Whitenack (transcript: practicalai/practical-ai-254.md): <https://changelog.com/practicalai/254>
- Practical AI 288, Prashanth Rao on Graph RAG (transcript: practicalai/practical-ai-288.md): <https://changelog.com/practicalai/288>
- Changelog transcripts repository (Markdown): <https://github.com/thechangelog/transcripts>
- KodeKloud shorts: our own analysis, [inspiration-kodekloud.md](inspiration-kodekloud.md).

Writing for the ear, and AI tells

- Wikipedia: Signs of AI writing (WikiProject AI Cleanup): <https://en.wikipedia.org/wiki/Wikipedia:Signs_of_AI_writing>
- Search Engine Journal: 'And the truth?' This writing style screams AI: <https://www.searchenginejournal.com/and-the-truth-this-writing-style-screams-ai/555854/>
- Ruben's Substack: It's not X, it's Y: <https://ruben.substack.com/p/its-not-x-its-y>
- NPR (via WAMC): 7 tips to let your voice shine through in a script: <https://www.wamc.org/2023-02-17/need-to-write-a-toast-or-a-script-here-are-7-tips-to-let-your-voice-shine-through>

Not reachable on 2026-12-09 (so not quoted): ByteByteGo and Hussein Nasser transcripts (no public
text found), Fast Company's "structure sentence" piece (403), NPR Training's own pages (503).

<!-- link definitions -->
[q-alias]: https://qdrant.tech/documentation/concepts/collections/#collection-aliases
[q-mig]: https://qdrant.tech/documentation/tutorials-operations/embedding-model-migration/
[q-index]: https://qdrant.tech/documentation/concepts/indexing/
[es-ref]: https://www.elastic.co/guide/en/elasticsearch/reference/current/aliases.html
[es-guide]: https://www.elastic.co/guide/en/elasticsearch/guide/current/index-aliases.html
[es-blog]: https://www.elastic.co/blog/changing-mapping-with-zero-downtime
[os-alias]: https://docs.opensearch.org/latest/im-plugin/index-alias/
[wv-tut]: https://docs.weaviate.io/weaviate/tutorials/collection-aliases
[milvus]: https://milvus.io/docs/manage-aliases.md
[pinecone]: https://docs.pinecone.io/guides/index-data/indexing-overview
[fowler]: https://martinfowler.com/bliki/BlueGreenDeployment.html
[gitlab]: https://gitlab.com/groups/gitlab-org/-/epics/2752
[codecentric]: https://blog.codecentric.de/en/2014/09/elasticsearch-zero-downtime-reindexing-problems-solutions/
[netflix]: https://frutik.github.io/awesome-search/Articles/Netflix-Elasticsearch-Indexing-Strategy-in-AMP
[tianpan]: https://tianpan.co/blog/2026-07-05-retiring-an-embedding-model-reindex-without-downtime
[medium-pipe]: https://medium.com/@kandaanusha/vector-database-reindexing-pipeline-87efa1d1cd19
[si-98]: https://changelog.com/shipit/98
[si-58]: https://changelog.com/shipit/58
[si-18]: https://changelog.com/shipit/18
[cl-296]: https://changelog.com/podcast/296
[cl-437]: https://changelog.com/podcast/437
[cl-430]: https://changelog.com/podcast/430
[cl-f123]: https://changelog.com/friends/123
[pai-254]: https://changelog.com/practicalai/254
[pai-288]: https://changelog.com/practicalai/288
[cl-repo]: https://github.com/thechangelog/transcripts
[wp-ai]: https://en.wikipedia.org/wiki/Wikipedia:Signs_of_AI_writing
[sej]: https://www.searchenginejournal.com/and-the-truth-this-writing-style-screams-ai/555854/
[ruben]: https://ruben.substack.com/p/its-not-x-its-y
[npr]: https://www.wamc.org/2023-02-17/need-to-write-a-toast-or-a-script-here-are-7-tips-to-let-your-voice-shine-through
