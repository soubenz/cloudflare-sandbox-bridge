# Video 1. How do you rebuild a search index while people are searching?

462 spoken words, about 2:43 at 170 words a minute (page pauses come on top).

## Scene 1: The question

1. **Hook.** How do you rebuild a search index while people are still searching it? If you run a RAG assistant, you face this every time your documents change.
2. **Quick context.** Quick context. In RAG, the AI answers from your documents: before it answers, the app looks up the relevant ones in a vector database. To make that lookup fast, the database keeps a search index, built ahead of time, like the index at the back of a book.
3. **Why it goes stale.** But the index is a copy, so it goes stale. Say a help centre has twelve articles; tonight two new ones arrive and three are rewritten. Time to rebuild, while people keep asking.

## Scene 2: Delete and rebuild

4. **The obvious script.** The obvious fix is a script that deletes the old index and builds a new one in its place. Run it, and the articles do get updated.
5. **The gap.** But watch the search box while it runs. Between the delete and the rebuild there's no index at all, so every search fails, and the assistant answers with nothing to go on. With twelve articles that's a blink. With ten million, it lasts as long as the rebuild.

## Scene 3: Build a second one

6. **Beside, not in place.** So don't touch the index people are using. Build a second one next to it and fill it completely, while the old one keeps answering every search.
7. **The app still asks the old one.** Now there's a new problem. Your app still asks for the old index by name. You could edit the app and redeploy it every night, but there's a better trick.

## Scene 4: A name that can move

8. **The alias.** Give the app a name that never changes. Here it's called live. That name is an alias: a label that points at whichever index is current. The app always searches live and never knows what's behind it.
9. **Two steps leave a gap.** When the new index is ready, you move the label. But careful how. Remove it, then add it back, as two steps, and for a moment live points at nothing. You're back to failed searches.
10. **One request.** That's why Qdrant, the vector database in this lab, takes both steps in one request. They're applied together, so every search lands on the old index or the new one. Never on neither.

## Scene 5: Clean up

11. **The old one.** One step left. The old index is still there, and nothing points at it. If this runs every night and you forget it, you collect one dead index per run. So delete it, but only after the switch.

## Scene 6: In the lab

12. **Fix it yourself.** In the lab you get the broken script, and a watcher that searches live ten times a second. Fix the script until the watcher never shows a gap.

## Scene 7: The recipe

13. **And its price.** So the recipe: build beside, switch the name in one move, then clean up. The price is space. For a while you're holding two full copies. For search that never goes down, that's usually worth it.
14. **Call to action.** Open the lab, Keep the index fresh without downtime, and try it against real traffic.
