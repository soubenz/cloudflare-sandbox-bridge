# Video 1. Six apps, six copies of one OpenAI key. Who holds it?

427 spoken words, about 2:31 at 170 words a minute (page pauses come on top).

## Scene 1: Six copies

1. **Hook.** Six apps, six copies of one OpenAI key. Who holds it? It's often the first thing a platform team fixes, and the fix is an AI gateway.
2. **The leak.** Say one copy leaks from a laptop. You rotate the key at OpenAI, which means revoking it and making a new one, and all six apps fail until every team pastes the new key in.
3. **One bill.** Spend has the same problem. OpenAI counts usage per key, and all six apps share one, so nobody can say which team spent what, or cap just one of them.

## Scene 2: The gateway

4. **Between.** An AI gateway is a service that sits between your apps and the model providers. It speaks OpenAI's API, so an app changes only its base URL and its key.
5. **Virtual keys.** Once the gateway is in, the OpenAI key lives only in its config. Each team gets a virtual key instead, which the gateway issues and checks itself and never passes on to OpenAI.
6. **Delete one key.** In this lab the gateway is LiteLLM, which is open source. If the search team's key leaks, you delete that one key in LiteLLM, and the other five teams keep working.
7. **Scoped to models.** A virtual key also carries the models its team may call. Search may only call support, so when it asks for fast, LiteLLM answers 403 before any provider sees the call.

## Scene 3: Every call passes through

8. **Alias.** Support is an alias, a model name the gateway owns. Its config points support at a real model, so moving every team to a new model is one line in that file.
9. **Fallback.** The same file can list fallbacks. If the model behind support fails, LiteLLM sends the call on to fast, the next alias in the list, and the app still gets an answer.
10. **Spend log.** Every call also lands in the spend log, one row per call with the key, the alias and the tokens, so which team spent what becomes a query.

## Scene 4: Budgets

11. **Budget.** Since each team has its own key, it can have its own budget. Once the research team spends past its fifty-cent budget, LiteLLM answers 429 and stops forwarding its calls.

## Scene 5: The cost

12. **One more hop.** The cost is one more hop on every call. If the gateway goes down, every app goes down with it, so platform teams run at least two instances of it.

## Scene 6: Recap

13. **Recap.** The OpenAI key now sits in one place, each team holds a virtual key it can lose without hurting the others, and every call is routed, logged and budgeted at the gateway.
14. **Call to action.** Open the lab, See what a gateway actually does, send a call to support, and see which model answered it and how many tokens it used.
