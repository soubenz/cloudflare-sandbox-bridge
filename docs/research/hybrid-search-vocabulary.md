# How engineers say it: vocabulary for the hybrid search video

Research for [hybrid-search-scripts.md](hybrid-search-scripts.md), idea 14 in
[ideas.md](../ideas.md) ("Keyword search found it, vector search missed it. Why use both?"), lab
`add-hybrid-search-and-reranking`. Same method as
[reindex-vocabulary.md](reindex-vocabulary.md): primary docs for the official terms, the
Changelog transcript archive for what people say aloud, and the lab itself (run locally) for what
the video may show and claim.

Nothing here is approved. Researched 2026-12-09; every quote below is linked in "Sources".

## What the lab really does

Read from `labs/add-hybrid-search-and-reranking/` (manifest, brief, `workspace/search/*.py`, the
reference solution, the three checks) and confirmed by running it (§5).

| Part | What it is in the lab | Consequence for the video |
|---|---|---|
| Store | One Postgres with the pgvector extension; one `documents` table holds the text, a generated `tsvector` and a 24-dimension `vector` | "Both searches in one database" is true. |
| Keyword search | Postgres full-text search: the question's lexemes OR-ed into a `tsquery`, ranked by `ts_rank` | Say *keyword search*; the board can name "Postgres full-text". **Not BM25**: `ts_rank` "ranks vectors based on the frequency of their matching lexemes", and Postgres's "ranking functions do not use any global information" ([Postgres docs][pg-rank]), so there is no inverse document frequency. Don't say BM25 about the lab. |
| Vector search | pgvector cosine search (`1 - (embedding <=> q)`), real vector math | Say *vector search*. |
| Embeddings | A deterministic stand-in (`embedding.py`): a fixed table of topic phrases, each topic a fixed random unit vector; a text's embedding is the normalised sum of the topics it mentions. E-47 and E-52 embed identically because no code is a topic phrase | Claim only what real models also do (they capture the topic more than an exact identifier, [Qdrant][q-hybrid], [Anthropic][anthropic]). Scope the exact tie as "in the lab". |
| Corpus | 28 support articles for a fictional smart thermostat, the Aurora T3 Pro | The running example: "a thermostat's support bot". |
| The learner's job | Rewrite `fusion.fuse(keyword_results, vector_results, k)` | "You rewrite one function, fuse." |
| Shipped merge | Concatenate both lists, sort by raw `score`, take k | Every vector score here is bigger than every keyword score, so the keyword list never reaches the output (§5, shot 6). |
| Reference fix | Reciprocal Rank Fusion, `RRF_K = 60`, keyed by id (so an article in both lists appears once) | Teach RRF as "a common way". Hint 3 also allows a min-max weighted blend, so don't say "the only way". |
| Checks | Start a fresh copy of the service on a throwaway database and send five real questions; never read the code | "The checks ask a fresh copy real questions." |
| Reranking | **None.** No cross-encoder, no second model, no mention outside the title | Don't explain reranking as part of the lab. See the open question in the scripts file. |

Found while reading (lab issues, not for the video):

- `fusion.py`'s docstring says the vector score is "1 - distance/2, … mapped onto 0..1"; `db.py`
  computes `1 - distance`, the raw cosine similarity (-1 to 1). `db.py` is what runs.
- `db.py`'s docstring says keyword search ranks "by how well and how rarely each matched";
  `ts_rank` uses no corpus-wide statistics, so "how rarely" isn't true ([Postgres docs][pg-rank]).
- The brief's first bug ("An article that's a great match on both signals can appear twice") does
  not happen on this corpus with the shipped merge at k = 5 or 10: the keyword entries all sort
  below the vector entries and are cut. The dedup part of the third check passes on the shipped code.
- The dominance check's failure message calls `sched-1`'s vector score "slightly higher" than
  `api-1`'s; the real numbers are 1.0 and 0.5603.
- With RRF, several lab questions end in exact ties broken only by insertion order (keyword list
  first): E-47 gives `e47-1` and `e52-1` 0.0325 each; E-52 gives `e52-1` and `hum-2` 0.0164 each.
  The checks still pass (`e52-1` beats `e47-1` strictly), but the video avoids those questions for
  the RRF page and uses the 429 one, where the win is strict (0.0325 against 0.0164).
- For the warm-then-cold question RRF puts the right article `sc-1` third, behind `hum-1` and
  `filt-1`; the check only asks for the top five. The video says hybrid search *finds* it, not that
  it ranks it first.

## How we measured "what people say"

Written docs give the official term; spoken use comes from the Changelog transcript archive
(Changelog, Practical AI, Ship It, Go Time, …; [thechangelog/transcripts][cl-repo], cloned
2026-12-09). Whole-word, case-insensitive counts, whole archive (Practical AI, the AI show, in
brackets):

| Competing terms | Spoken count |
|---|---|
| "vector search" vs "semantic search" vs "similarity search" | 48 vs 33 vs 10 (PAI 35 vs 23 vs 8) |
| "full-text search" vs "keyword search" vs "lexical search" | 76 vs 5 vs 0 (PAI 15 vs 3 vs 0) |
| "keyword-based search", "keyword pattern-matching" | a handful, all in Practical AI and The Changelog |
| "BM25" | 7 (PAI 3) |
| "hybrid search" | 15 (PAI 11) |
| "re-rank / reranker / re-ranking" | 16 (PAI 15) |
| "embeddings" | 210 (PAI 140) |
| "reciprocal rank fusion", "rank fusion" | 0 |
| "sparse vector" / "dense vector" | 2 / 2 |
| "cross-encoder" | 0 (it appears once as "models … known as cross-encoders", PAI 275) |

So engineers say *vector search*, *embeddings* and *hybrid search* aloud; *full-text search* is the
common spoken name for keyword search overall (much of it from pre-AI search episodes), while in
RAG talk the speakers switch to *keyword search* / *keyword-based search* exactly when they contrast
it with vector search ("a traditional full-text search or keyword search, and then a vector
comparison", [Practical AI 275][pai-275]). *Lexical* is a docs word (Elastic, Pinecone, Anthropic);
nobody in the archive says it. *Reciprocal Rank Fusion* is never said aloud in the archive: it's a
written term, so the video names it once and glosses it.

## 1. Glossary: the word to use for each concept

| Concept | Say | Gloss on first use | Avoid, and why |
|---|---|---|---|
| The whole idea | **hybrid search** | "Running both searches and merging their two lists is called hybrid search." | "hybrid retrieval", "ensemble retrieval" (written variants). Every vendor uses *hybrid search*: "Hybrid search runs dense and sparse retrieval over the same query, then merges their result lists" ([Qdrant][q-hybrid]); "combines the results of a vector search and a keyword (BM25F) search by fusing the two result sets" ([Weaviate][weaviate]); "a single query request configured for both full-text and vector queries" ([Azure AI Search][azure]). DataCamp's RAG interview list asks "Describe what a hybrid search is." ([DataCamp][datacamp]). |
| Matching words | **keyword search** | "scores articles by the words they share with the question" | "lexical search" (docs-only, 0 spoken), "sparse retrieval / sparse vectors" (true of BM25-as-sparse-vectors, but a second idea to explain), "BM25" (the industry default, "the most commonly used one for full text search", [Practical AI 234][pai-234], but **not what the lab runs**), "full-text search" (fine, and the board can say "Postgres full-text", but one spoken word per thing). |
| Matching meaning | **vector search** | "turns the question and every article into an embedding … and returns the closest articles" | "semantic search" as a second name for the same thing (one word per thing), "dense retrieval" (paper word), "similarity search". |
| The numbers | **embedding** | "a list of numbers that captures what the text is about" | "vector" for the same thing in the voice (keep "vector" only inside "vector search"), "dense vector". |
| The documents | **article** | (none needed) | "document", "chunk", "result", "hit": the lab's corpus is support articles; using one word keeps the board unambiguous. |
| The user's text | **question** | (none needed) | "query" in the voice (fine on the monitor, where the JSON says `"query"`). |
| What a search returns | **list** | (none needed) | "results", "result set", "candidates". |
| The number a search gives | **score** | (none needed) | "relevance", "similarity score", "distance" (pgvector's operator returns distance; the lab turns it into a similarity). |
| Position in a list | **rank** | "its place in each list" | "position" (fine in text, a second word aloud). |
| Combining lists | **merge** | (none needed) | "fuse", "blend", "combine" as alternates. *Fusion* appears only inside the name Reciprocal Rank Fusion, and `fuse` only as the function's name. |
| The fix | **Reciprocal Rank Fusion** | "ignores the scores and uses each article's rank … Each list gives an article one over sixty plus its rank there, and the shares add up" | "RRF" alone (fine on the board, an unexplained acronym aloud). Elastic: "RRF requires no tuning, and the different relevance indicators do not have to be related to each other" ([Elastic][es-rrf]); Elastic's explainer: it "ignores raw scores entirely and focuses on how high a document appears in each list" ([Elastic][es-what]); Qdrant: "reads only where each document landed in each list" ([Qdrant][q-hybrid]). |
| k = 60 | "sixty" inside the formula | (the source, if needed: "from the 2009 paper that introduced it") | Explaining tuning. The paper: "k = 60 was fixed during a pilot investigation and not altered during subsequent validation", and its table shows k = 60 "was near-optimal, but that the choice was not critical" ([Cormack et al. 2009][rrf]). Elastic's `rank_constant` "Defaults to `60`" ([Elastic][es-rrf]). |
| Scores that don't compare | "scores that don't compare", "different scales" | shown with the real numbers (0.03 against 1.0) | "normalisation" (a second method; the lab's hint 3 mentions min-max). OpenSearch says it plainly: "BM25 and vector search use different scales to calculate relevance scores" ([OpenSearch][os-norm]); Qdrant: "A fixed weight on the raw scores may balance one query but let BM25 dominate another" ([Qdrant][q-hybrid]). |
| Where vector search fails | "an exact code", "a code like E-47" | "an embedding captures that topic far more than a code like E-47" | "out-of-vocabulary", "rare tokens". Anthropic's example is the same shape as the lab's: "Suppose a user queries "Error code TS-999" … An embedding model might find content about error codes in general, but could miss the exact "TS-999" match" ([Anthropic][anthropic]). Azure: "product codes, highly specialized jargon, dates, and people's names, perform better with keyword search because it can identify exact matches" ([Azure][azure]); Pinecone: "match specific terms like product codes, error strings, and names" ([Pinecone][pinecone]). |
| Where keyword search fails | "a question that uses different words", "a reworded question" | shown with the warm-then-cold question | "vocabulary mismatch" (the IR term; accurate, but a term to gloss for one use). Qdrant: "Sparse retrieval can miss a relevant document when the query describes it with terms the corpus doesn't use" ([Qdrant][q-hybrid]); Elastic: a lexical query for "athletic footwear" might miss documents that only say "shoes" ([Elastic][es-what]). |
| Reranking | (not said in the main draft) | if the owner wants it: "a reranker, a second model that reads the question and each article together to sort the top few" | Claiming the lab does it. How practitioners describe it: "models out there known as cross-encoders … a first-level vector search to get a smaller number of candidate documents, and then … rescore the candidates … hence the name re-ranking" ([Practical AI 275][pai-275]); "Cross-encoder reranking puts the query and chunk into a model together" ([Qdrant][q-hybrid]); "for a Cross-Encoder, we pass both sentences simultaneously to the Transformer network" and they "do not scale well for large datasets", hence retrieve, then re-rank the top 100 ([SBERT][sbert]). |
| Recall / precision / top-k | (not said) | | Not needed for one idea; "top five" says it in plain words. Azure frames keyword search's advantage as "precision" ([Azure][azure]); keep it for the description. |

## 2. Phrasings worth borrowing

**The failure of each search**

1. "Dense retrieval can return a document on the right topic but miss an exact identifier copied
   into the query." ([Qdrant][q-hybrid])
2. "An embedding model might find content about error codes in general, but could miss the exact
   "TS-999" match." ([Anthropic][anthropic])
3. "Sparse retrieval can miss a relevant document when the query describes it with terms the
   corpus doesn't use." ([Qdrant][q-hybrid])
4. "Many user queries use keywords. And keyword-based search methods like BM25 can do a fair job at
   this and they've been around for a long time." (Prashanth Rao, [Practical AI 288][pai-288])
5. "Right now it's just … keyword pattern-matching, where you look for the exact pattern of
   characters that you've typed in." (Sherol Chen, [Practical AI 55][pai-55])

**Hybrid search, said aloud**

6. "You perform both keyword-based search, which is a form of sparse vector search, with dense
   vector search, which is a search via dense embeddings." (Prashanth Rao, [Practical AI 288][pai-288])
7. "You could fuse both of these scores from embedding search and from full-text search to have
   like a hybrid search." (Adithya Krishnan, [Practical AI 292][pai-292])
8. "So I would first of all add like a hybrid search. What happens if I make sure that there's an
   exact match in that document for the word in my query? Does that improve my results?" (Ben
   Burtenshaw, [Practical AI 290][pai-290])
9. "Each method misses what the others catch, and hybrid search closes that gap." ([Pinecone][pinecone])
10. "We have really powerful keyword search, but people are wanting to do this natural language
    thing." (Don MacKinnon, [The Changelog 649][cl-649])

**Merging**

11. "Reciprocal Rank Fusion, or RRF, reads only where each document landed in each list." ([Qdrant][q-hybrid])
12. "RRF simply sorts the documents according to a naive scoring formula." ([Cormack et al. 2009][rrf])
13. "It combines ranks without regard to the arbitrary scores returned by particular ranking
    methods." ([Cormack et al. 2009][rrf])
14. "BM25 and vector search use different scales to calculate relevance scores." ([OpenSearch][os-norm])

**Why it's worth it** (for the description, not the voice: the numbers are Anthropic's, on their
own data)

15. "Combining Contextual Embeddings and Contextual BM25 reduced the top-20-chunk retrieval failure
    rate by 49%"; with reranking, 67% ([Anthropic][anthropic]). Both numbers include Anthropic's
    contextual chunking, so they can't be quoted as "what adding keyword search buys you".

## 3. Topic-specific do and don't

The general rules (no mirrored contrasts, fragments, punchlines, colon reveals, synonym swapping)
are in [../video-prompt.md](../video-prompt.md) and [reindex-vocabulary.md §3](reindex-vocabulary.md#3-spoken-narration-do-and-dont).
For this video:

- **Don't call the lab's keyword search BM25.** It's Postgres `ts_rank`. Say *keyword search*; the
  board names Postgres.
- **Don't say vector search "can't find" exact codes in general.** Real models "might … miss" them
  (Anthropic) or let "exact strings … lose influence among documents with similar meanings"
  (Qdrant). The lab's exact 1.0 tie comes from the stand-in; say "in the lab".
- **Don't say which tied article is listed first.** Postgres doesn't guarantee an order for equal
  distances.
- **Don't say RRF always puts the right article first.** It does for the 429 and power-loss
  questions; for the warm-then-cold one the right article is third. "Find" is safe; "rank first"
  only for the 429 question.
- **Don't show "the same article twice"** as the shipped bug: the real output doesn't show it.
- **Don't mirror the two failures.** "Vector search misses codes. Keyword search misses
  paraphrases." is the obvious line and the banned shape. The draft gives each failure its own
  scene, its own question and its own picture.
- **Read the formula so it can't be misheard.** "one over sixty plus its rank" is ambiguous
  aloud; the board shows `1 / (60 + rank)` and the next page says "one over sixty-one" for rank 1,
  which settles it.

## 4. Concrete examples from the lab

Every example is one of the lab's own grading questions (`checks/_harness.py`), so the learner
meets them again in the checks.

| Question (verbatim) | Shows | Real numbers |
|---|---|---|
| "I'm seeing error E-47 on the ambient sensor, how do I recalibrate it?" | vector search can't tell two codes apart; keyword search can | vector: `e52-1` 1.0, `e47-1` 1.0; keyword: `e47-1` 0.0521, `e52-1` 0.035 |
| "my living room goes warm, then cold, then warm again every few minutes" | keyword search misses an answer in other words | keyword top five has no `sc-1`; vector: `sc-1` 1.0 first |
| "our integration is polling too often and getting HTTP 429 responses -- are we being throttled?" | scores on different scales; RRF fixes it | keyword: only `api-1` 0.0323; vector: `sched-1` 1.0, `api-1` 0.5603; shipped merge: `sched-1` first; RRF: `api-1` 0.0325, `sched-1` 0.0164 |
| "My old one forgets the time after power loss. Does this one keep the clock running?" | keyword search's false positive (spare example) | keyword: `clock-1` 0.0475 first (about clock display), `batt-1` second; vector: `batt-1` 0.7249 first; RRF: `batt-1` 0.0325 first |
| "how do I fix error E-52 on my thermostat" | literally "keyword search found it, vector search missed it" | keyword: `e52-1` first; vector top five: `hum-2`, `hum-1`, `zone-1`, `zone-2`, `filt-3` (no sensor article). **Not used**: the miss comes from the stand-in embedding recognising no topic in the question at all, which isn't how a real model fails. |
| The brief's own curl, "my screen went black and nothing turns it back on" | vector search misses the C-wire article (`wire-1`), keyword finds it | **Not used**: same cause, the stand-in knows "screen stays black" but not "screen went black". |

## 5. Real output (captured 2026-12-09)

**How it was run.** The lab's own `workspace/search` code and its reference
`solution/search/fusion.py`, started as the manifest does (`python3 -B -m uvicorn app:app --port
8970`) against a local Postgres 16.15 with pgvector 0.6.0 (Ubuntu packages) and Python 3.11,
fastapi 0.166, uvicorn 0.56, psycopg 3.3.10. The lab image pins Postgres 14 with pgvector 0.8.6;
cosine distance and `ts_rank` don't depend on those versions, but re-capture inside the lab at
build time and diff. The checks were run with the lab's `checks/_harness.py` (env overrides
`WORKSPACE_DIR`, `GRADER_PG_PORT`, `GRADER_DB_NAME`, `GRADER_SEARCH_PORT` that the harness
provides for this), output verbatim.

Each search shot uses this command; only `QUESTION`, `K` and `FIELD` change (`FIELD` is one of the
response's three lists, `keyword_results`, `vector_results` or `results`, the merged list). In the
E-47 question the apostrophe is sent as `'` so the shell quoting works; JSON decodes it to
the same text.

```
curl -s localhost:8970/search -H 'content-type: application/json' \
  -d '{"query": "QUESTION", "k": K}' \
  | python3 -c 'import json,sys; [print(r["id"], r["source"], round(r.get("fused_score", r["score"]), 4)) for r in json.load(sys.stdin)["FIELD"]]'
```

Shot 1. E-47 question, `keyword_results` (same with either `fusion.py`):

```
e47-1 keyword 0.0521
e52-1 keyword 0.035
fw-2 keyword 0.0076
api-2 keyword 0.0076
sched-1 keyword 0.0076
```

Shot 2. E-47 question, `vector_results`:

```
e52-1 vector 1.0
e47-1 vector 1.0
clock-1 vector 0.2986
voice-1 vector 0.2236
voice-2 vector 0.2236
```

Shot 3. Warm-then-cold question, `keyword_results`:

```
filt-1 keyword 0.0217
hum-1 keyword 0.0174
voice-2 keyword 0.0109
fw-1 keyword 0.0087
api-1 keyword 0.0087
```

Shot 4. Warm-then-cold question, `vector_results`:

```
sc-1 vector 1.0
hum-1 vector 0.2392
wire-2 vector 0.1986
wire-1 vector 0.1986
hum-2 vector 0.1543
```

Shot 5. 429 question, `keyword_results` (one article):

```
api-1 keyword 0.0323
```

Shot 6. 429 question, `results` with the **shipped** `fusion.py` (equal to the vector list: every
line is a vector entry):

```
sched-1 vector 1.0
api-1 vector 0.5603
clock-1 vector 0.537
wifi-3 vector 0.4199
batt-1 vector 0.4058
```

The shipped merge returns only vector entries for every one of the five grading questions and
the brief's curl.

Shot 7. `results` with the **reference** `fusion.py` (RRF). `source` is the copy RRF kept first
(the keyword list's, when an article is in both); `fused_score` is the RRF score.

```
# E-47 question
e47-1 keyword 0.0325
e52-1 keyword 0.0325
fw-2 keyword 0.0159
clock-1 vector 0.0159
api-2 keyword 0.0156

# warm-then-cold question
hum-1 keyword 0.0323
filt-1 keyword 0.0164
sc-1 vector 0.0164
voice-2 keyword 0.0159
wire-2 vector 0.0159

# 429 question
api-1 keyword 0.0325
sched-1 vector 0.0164
clock-1 vector 0.0159
wifi-3 vector 0.0156
batt-1 vector 0.0154

# power-loss question
batt-1 keyword 0.0325
fw-2 keyword 0.031
clock-1 keyword 0.0164
energy-1 vector 0.0161
zone-1 keyword 0.0159
```

Shot 8. The checks against the **shipped** `fusion.py` (one JSON line per check, in manifest
order):

```
{"pass": true, "message": "the vector-only query correctly surfaces 'sc-1' even though it shares no vocabulary with the query text"}
{"pass": false, "message": "the keyword-only query ('how do I fix error E-52 on my thermostat') never returned 'e52-1' in its top 5 fused results (got ['hum-2', 'hum-1', 'zone-1', 'zone-2', 'filt-3']) -- this document is only distinguished from 'e47-1' by an exact error code the pseudo-embedding never learned to key on, so only keyword search can find and rank it correctly"}
{"pass": false, "message": "the dominance query ranked 'sched-1' first (got ['sched-1', 'api-1', 'clock-1', 'wifi-3', 'batt-1']), not 'api-1' -- 'sched-1' only mentions the topic in passing and has no real keyword match, but its raw vector-similarity NUMBER is slightly higher than 'api-1''s; 'api-1' has by far the strongest keyword match (the exact term the caller used) and should win once the two signals are combined on a comparable scale, not by adding their raw, differently-scaled numbers together"}
```

Shot 9. The checks against the **reference** `fusion.py`:

```
{"pass": true, "message": "the vector-only query correctly surfaces 'sc-1' even though it shares no vocabulary with the query text"}
{"pass": true, "message": "the keyword-only query correctly finds and ranks 'e52-1' above its vector-indistinguishable sibling 'e47-1'"}
{"pass": true, "message": "the dedup query returns 'e47-1' exactly once, the dominance query ranks 'api-1' above the raw-vector-score decoy 'sched-1', and the false-positive query ranks the semantic match 'batt-1' above the keyword false positive 'clock-1'"}
```

Also checked with `psql` on the seeded table: only `e47-1` contains the lexeme `-47` (Postgres
parses "E-47" as `e` + `-47`), only `api-1` contains `429`, and `sc-1`'s `tsvector` matches none of
the warm-then-cold question's lexemes (`live room goe warm cold everi minut`).

In the learner's console the checks appear through the Run checks button, not as raw JSON; the
monitor shows the harness's own output, which is what the console reads.

## 6. Claims not verified

- How the lab console displays check results (raw JSON lines or a formatted panel): not seen; the
  shots are the harness's stdout.
- Whether the lab image (Postgres 14, pgvector 0.8.6) prints exactly the same numbers: expected,
  not run. Re-capture at build time.
- "Engineers say *keyword search* in RAG talk": based on a small count (5 uses of "keyword search"
  and a handful of "keyword-based search" in the whole archive) plus the vendor docs; *full-text
  search* is more common overall.
- Podcast quotes are from the community transcripts, not checked against the audio.

## Sources

Primary documentation and papers

- Qdrant, Hybrid search article: <https://qdrant.tech/articles/hybrid-search/>
- Weaviate docs, Hybrid search: <https://docs.weaviate.io/weaviate/search/hybrid>
- Elastic docs, Reciprocal rank fusion: <https://www.elastic.co/docs/reference/elasticsearch/rest-apis/reciprocal-rank-fusion>
- Elastic, What is hybrid search?: <https://www.elastic.co/what-is/hybrid-search>
- OpenSearch docs, Normalization processor: <https://docs.opensearch.org/latest/search-plugins/search-pipelines/normalization-processor/>
- Microsoft Learn, Hybrid search overview (Azure AI Search): <https://learn.microsoft.com/en-us/azure/search/hybrid-search-overview>
- Pinecone docs, Hybrid search: <https://docs.pinecone.io/guides/search/hybrid-search>
- Anthropic, Introducing Contextual Retrieval: <https://www.anthropic.com/news/contextual-retrieval>
- Cormack, Clarke, Büttcher, "Reciprocal Rank Fusion outperforms Condorcet and individual Rank Learning Methods", SIGIR 2009: <https://plg.uwaterloo.ca/~gvcormac/cormacksigir09-rrf.pdf>
- PostgreSQL docs, Controlling text search (ranking): <https://www.postgresql.org/docs/current/textsearch-controls.html>
- Sentence-Transformers docs, Cross-encoders: <https://sbert.net/examples/cross_encoder/applications/README.html>
- DataCamp, RAG interview questions: <https://www.datacamp.com/blog/rag-interview-questions>

Spoken sources (episode page; transcript in [thechangelog/transcripts][cl-repo])

- Practical AI 275, Daniel Whitenack (practicalai/practical-ai-275.md): <https://changelog.com/practicalai/275>
- Practical AI 288, Prashanth Rao (practicalai/practical-ai-288.md): <https://changelog.com/practicalai/288>
- Practical AI 290, Ben Burtenshaw (practicalai/practical-ai-290.md): <https://changelog.com/practicalai/290>
- Practical AI 292, Adithya Krishnan (practicalai/practical-ai-292.md): <https://changelog.com/practicalai/292>
- Practical AI 234 (practicalai/practical-ai-234.md): <https://changelog.com/practicalai/234>
- Practical AI 55, Sherol Chen (practicalai/practical-ai-55.md): <https://changelog.com/practicalai/55>
- The Changelog 649, Don MacKinnon (podcast/the-changelog-649.md): <https://changelog.com/podcast/649>
- Changelog transcripts repository: <https://github.com/thechangelog/transcripts>

<!-- link definitions -->
[q-hybrid]: https://qdrant.tech/articles/hybrid-search/
[weaviate]: https://docs.weaviate.io/weaviate/search/hybrid
[es-rrf]: https://www.elastic.co/docs/reference/elasticsearch/rest-apis/reciprocal-rank-fusion
[es-what]: https://www.elastic.co/what-is/hybrid-search
[os-norm]: https://docs.opensearch.org/latest/search-plugins/search-pipelines/normalization-processor/
[azure]: https://learn.microsoft.com/en-us/azure/search/hybrid-search-overview
[pinecone]: https://docs.pinecone.io/guides/search/hybrid-search
[anthropic]: https://www.anthropic.com/news/contextual-retrieval
[rrf]: https://plg.uwaterloo.ca/~gvcormac/cormacksigir09-rrf.pdf
[pg-rank]: https://www.postgresql.org/docs/current/textsearch-controls.html
[sbert]: https://sbert.net/examples/cross_encoder/applications/README.html
[datacamp]: https://www.datacamp.com/blog/rag-interview-questions
[pai-275]: https://changelog.com/practicalai/275
[pai-288]: https://changelog.com/practicalai/288
[pai-290]: https://changelog.com/practicalai/290
[pai-292]: https://changelog.com/practicalai/292
[pai-234]: https://changelog.com/practicalai/234
[pai-55]: https://changelog.com/practicalai/55
[cl-649]: https://changelog.com/podcast/649
[cl-repo]: https://github.com/thechangelog/transcripts
