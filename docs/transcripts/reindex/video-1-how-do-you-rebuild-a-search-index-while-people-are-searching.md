# Video 1. How do you rebuild a search index while people are searching?

410 spoken words, about 2:25 at 170 words a minute (page pauses come on top).

## Scene 1: The question

1. **Hook.** How do you rebuild a search index while people are still searching it? Let's say you run a help centre: twelve articles, and a search box that finds them.
2. **The index.** The search box doesn't read the articles. It reads an index: a copy of them, prepared so search is fast. Tonight two articles are new and three were rewritten, so that copy is out of date.

## Scene 2: Delete and rebuild

3. **The obvious script.** The obvious fix is a script that deletes the old index and builds a new one in its place. Run it, and the articles do get updated.
4. **The gap.** But watch the search box while it runs. Between the delete and the rebuild there's no index at all, so every search fails. With twelve articles that's a blink. With ten million, it lasts as long as the rebuild.

## Scene 3: Build a second one

5. **Beside, not in place.** So don't touch the index people are using. Build a second one next to it and fill it completely, while the old one keeps answering every search.
6. **The app still asks the old one.** Now there's a new problem. Your app still asks for the old index by name. You could edit the app and redeploy it every night, but there's a better trick.

## Scene 4: A name that can move

7. **The alias.** Give the app a name that never changes. Here it's called live. That name is an alias: a label that points at whichever index is current. The app always searches live and never knows what's behind it.
8. **Two steps leave a gap.** When the new index is ready, you move the label. But careful how. Remove it, then add it back, as two steps, and for a moment live points at nothing. You're back to failed searches.
9. **One request.** That's why Qdrant, the vector database in this lab, takes both steps in one request. They're applied together, so every search lands on the old index or the new one. Never on neither.

## Scene 5: Clean up

10. **The old one.** One step left. The old index is still there, and nothing points at it. If this runs every night and you forget it, you collect one dead index per run. So delete it, but only after the switch.

## Scene 6: In the lab

11. **Fix it yourself.** In the lab you get the broken script, and a watcher that searches live ten times a second. Fix the script until the watcher never shows a gap.

## Scene 7: The recipe

12. **And its price.** So the recipe: build beside, switch the name in one move, then clean up. The price is space. For a while you're holding two full copies. For search that never goes down, that's usually worth it.
13. **Call to action.** Open the lab, Keep the index fresh without downtime, and try it against real traffic.
