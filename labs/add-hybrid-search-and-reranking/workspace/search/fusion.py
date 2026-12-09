"""Fuse a keyword-search result list and a vector-search result list into
ONE ranked list. THIS is the file you build.

Both `keyword_results` and `vector_results` are lists of
{"id", "text", "score", "source"}, already sorted best-first by their own
`score` -- ts_rank for keyword_results (Postgres full-text search, real
english-language ranking, typically small numbers), and the raw cosine
similarity for vector_results (1 - distance, real pgvector `<=>` math, on a
-1..1 scale -- typically much bigger numbers than ts_rank, because there are
only ever a handful of vector directions in play here, not because vector
search is "more confident").

Shipped as the simplest thing that could possibly work: keep every result
exactly as it came back, from both lists, and sort the lot by that raw
`score` field. It runs, and it's often even right -- which is exactly why
this bug survives code review. Two things are wrong with it:

  1. ts_rank and the cosine-similarity score are not the same scale. Sorting
     the concatenated list by raw `score` lets whichever signal produces
     bigger numbers win -- not whichever signal is actually more relevant
     for a given query. On this corpus that is nearly always the vector
     signal: ts_rank stays under about 0.1 while most vector scores are
     far larger, so for most queries the top k is just the vector list and
     the keyword search never counts at all.
  2. Nothing is deduplicated. A document that shows up in BOTH lists is
     kept twice in the combined list. As shipped that rarely reaches the
     output, because the keyword copy usually sorts below the cut -- but
     once both signals compete on a comparable scale, the same article
     can fill two of the k slots.
"""


def fuse(keyword_results, vector_results, k):
    combined = list(keyword_results) + list(vector_results)
    combined.sort(key=lambda r: r["score"], reverse=True)
    return combined[:k]
