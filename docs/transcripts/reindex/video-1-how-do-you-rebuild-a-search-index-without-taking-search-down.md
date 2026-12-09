# Video 1. How do you rebuild a search index without taking search down?

427 spoken words, about 2:31 at 170 words a minute (page pauses come on top).

## Scene 1: The question

1. **Hook.** How do you rebuild a search index without taking search down? It's called zero-downtime reindexing, and if you run a RAG assistant, you'll need it every time your documents change.
2. **RAG.** In RAG, before the LLM answers, the app runs a retrieval step: it embeds the question and queries a vector database for the closest documents. That query is fast because the database keeps an index over the embeddings, built ahead of time.
3. **Stale.** But the index is a snapshot of your documents, so it goes stale. Say a help centre has twelve articles. Tonight two are added and three are edited, so you need to reindex.

## Scene 2: Drop-and-recreate

4. **The naive script.** The naive script does a drop-and-recreate: it deletes the collection, creates a new one, and re-ingests all fourteen articles. Run it, and the content does get updated.
5. **The gap.** But between the drop and the re-ingest, the collection doesn't exist. Every query returns a 404, and the assistant has no context to answer from. That downtime window lasts as long as the re-ingest takes.

## Scene 3: Blue-green

6. **Build beside.** The standard fix is a blue-green reindex. The live collection is blue. You build green next to it and ingest everything while blue keeps serving queries. When green is ready, you cut over.
7. **Hard-coded name.** But your app is hard-coded to blue's name. You could change the config and redeploy on every reindex, but there's a cleaner way.

## Scene 4: The alias

8. **Alias.** Point the app at an alias instead. An alias is a stable name, here live, that resolves to whichever collection is current. The app always queries live and never needs a redeploy.
9. **Two requests leave a gap.** Cutting over means repointing the alias from blue to green. If you delete it and create it again in two separate requests, there's a moment when live resolves to nothing, and queries fail again.
10. **Atomic alias swap.** Qdrant, the vector database in this lab, accepts both operations in one request and applies them atomically, so every query hits blue or green. That's an atomic alias swap.

## Scene 5: Clean up

11. **Orphaned.** Blue is now orphaned: nothing points at it. If the job runs nightly and never cleans up, you leak one collection per run. So delete blue, but only after the swap.

## Scene 6: In the lab

12. **Fix it yourself.** In the lab you get the broken script and a watcher that queries live ten times a second. Fix the script until the watcher never logs a 404.

## Scene 7: The recipe

13. **Recipe and trade-off.** So the recipe: build green beside blue, swap the alias atomically, then delete blue. The trade-off is storage: during the reindex you hold two full copies, which is usually a fair price for zero downtime.
14. **Call to action.** Open the lab, Keep the index fresh without downtime, and try it against real traffic.
