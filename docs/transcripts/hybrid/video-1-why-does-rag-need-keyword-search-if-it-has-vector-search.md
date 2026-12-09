# Video 1. Why does RAG need keyword search if it has vector search?

414 spoken words, about 2:26 at 170 words a minute (page pauses come on top).

## Scene 1: The question

1. **Hook.** Why does a RAG system run keyword search and vector search together? Say a thermostat's support bot gets a question about error E-47, and vector search can't tell the right article from the one about E-52.

## Scene 2: Vector search

2. **Embeddings.** Before the bot answers, it searches its articles. Vector search turns the question and every article into an embedding, a list of numbers that captures what the text is about, and returns the closest articles.
3. **Same topic, same score.** Both articles describe a sensor that needs recalibrating, and an embedding captures that topic far more than a code like E-47. In the lab's vector search, both score exactly 1.0. What does keyword search do with the code?
4. **Keyword search.** Keyword search scores articles by the words they share with the question, and only one article contains E-47, so it comes first.

## Scene 3: Keyword search alone

5. **A question in other words.** Then why not use keyword search alone? Say someone types, my living room goes warm, then cold, then warm again every few minutes.
6. **No shared words.** The article that answers it is about short-cycling and shares none of those words, so keyword search never returns it, while vector search ranks it first because the meaning matches.

## Scene 4: Hybrid search

7. **Run both.** Running both searches and merging their two lists is called hybrid search. The lab's search service already runs both, then merges the lists the simplest way, by sorting them together on score.
8. **Scores that don't compare.** Now ask about HTTP 429 errors. Keyword search scores the one article with 429 at 0.03, but vector scores reach 1.0, so a schedule-sync article comes first. How do you merge two lists whose scores don't compare?

## Scene 5: Reciprocal Rank Fusion

9. **Use the rank.** Reciprocal Rank Fusion ignores the scores and uses each article's rank, its place in each list. Each list gives an article one over sixty plus its rank there, and the shares add up.
10. **The 429 article wins.** The 429 article is first in one list and second in the other, so it collects one over sixty-one plus one over sixty-two, about twice the schedule-sync article's single share, and moves to the top.

## Scene 6: In the lab

11. **Fix it yourself.** In the lab you get the service with the simple merge and rewrite one function, fuse. The checks ask a fresh copy real questions, like the 429 one, and look at where the right article lands.

## Scene 7: Recap

12. **The picture, numbered.** Hybrid search runs both searches on every question and merges the lists by rank. It costs a second search, and the merge can only reorder what the two searches returned, but an exact code and a reworded question both find their article.
13. **Call to action.** Open the lab, Add hybrid search and reranking, and try it with the 429 question.
