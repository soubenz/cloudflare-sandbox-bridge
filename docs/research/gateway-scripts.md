# Script: what an AI gateway is, and why platform teams run one

Idea 7 in [ideas.md](../ideas.md) ("Six apps, six copies of one OpenAI key. Who holds it? (What is
an AI gateway?)"), AI platform course, Module 1 "Gateway and access". Built on the lab
`see-what-a-gateway-does` (LiteLLM in front of two pretend deployments, `support` → a, `fast` → b),
with real output from its siblings `one-endpoint-one-key` (team keys scoped to models) and
`hard-budget-per-team` (a team budget LiteLLM enforces). Vocabulary, sources and every captured
output: [gateway-vocabulary.md](gateway-vocabulary.md). Writing rules:
[../video-prompt.md](../video-prompt.md), [../channel-kit.md](../channel-kit.md); board rules:
[../shorts.md](../shorts.md) ("Studio", "Design rules").

Status: **draft, not approved** (pipeline step 4, then a draft made at the owner's request so the
owner reviews the narrative and the draft together). `learn/short.yaml` uses this text verbatim.

## What the labs do and don't do (read before changing a line)

- `see-what-a-gateway-does` has one master key, two aliases and a fake provider with two
  deployments. It has **no per-team keys, no budget and no fallback** (its own lesson says so).
  The video says "in this lab" only for LiteLLM itself and for the alias call on the last page.
- The per-team key and the 403 come from `one-endpoint-one-key` (reference `setup.py`); the 429
  from `hard-budget-per-team` (shipped, no-op guard, so LiteLLM's own `max_budget` check refuses,
  after the spend has passed the budget: $0.506 of $0.50). The narration says "spends past".
- Fallback is not in any of the three labs. It is LiteLLM's documented feature, and we ran it once
  with a two-line config (vocabulary doc §4); the board shows it as an illustration.

## Facts and where they come from

| Fact | Source | Status |
|---|---|---|
| OpenAI says keys must not be shared and a leaked key is rotated | OpenAI Help Center (vocabulary doc) | primary |
| Rotating a shared key breaks every app holding a copy until it gets the new one | follows from one key in six places | reasoning |
| With one shared key nobody can split spend by team or cap one team | usage and limits are per key/project at the provider | reasoning |
| A gateway sits between apps and providers and speaks the OpenAI API | LiteLLM docs ("one OpenAI-compatible endpoint"); labs call `/v1/chat/completions` | primary + lab-real |
| Virtual keys are issued and checked by the gateway, never the provider key | LiteLLM docs; captured `/key/generate` | primary + real |
| Deleting one virtual key fails only that key (401 on its next call) | captured run | real LiteLLM 1.102.1 |
| `search`'s key asking for `fast` gets 403 before the provider is called | `one-endpoint-one-key`, captured run, provider log unchanged | lab-real |
| An alias maps to a real model in `gateway/config.yaml` | `see-what-a-gateway-does` config | lab-real |
| Fallback sends a failed call on to the next alias in the list | LiteLLM reliability docs; our captured run | primary + real |
| Every call is a row in the spend log with key alias, alias and tokens | captured `/spend/logs` | real LiteLLM |
| Over budget, LiteLLM answers 429 `budget_exceeded` | `hard-budget-per-team`, captured run | lab-real |
| The gateway is on every call's path, so it runs with more than one instance | reasoning | reasoning |

## Hook options

All three keep the same example (six teams' apps sharing one OpenAI key) and page 2 onward.

- **A. The idea's own wording (recommended).** Board title "Six apps, six copies of one OpenAI
  key. Who holds it?", a stick figure shrugging, six app chips each with a key. Voice: "Six apps,
  six copies of one OpenAI key. Who holds it? It's often the first thing a platform team fixes,
  and the fix is an AI gateway." Names the real product and a real number, the question is the one
  a platform engineer asks, and the term is said in the first 8 seconds.
- **B. Interview question.** Title "Why put a proxy in front of the OpenAI API?" Voice: "Why do
  platform teams put a proxy in front of the OpenAI API? Start with six apps sharing one key. That
  proxy is called an AI gateway." Searchable, but "proxy" becomes a second word for the gateway.
- **C. Debugging question.** Title "One OpenAI key leaked. Why did six apps go down?" Voice: "One
  OpenAI key leaked, and six apps went down. They all shared it, which is the problem an AI gateway
  exists to fix." A sharper gap, but it spends page 2's leak in the hook.

Pick A: it is the idea as written, it carries the term early, and page 2 still has the leak to show.

## Video 1. Six apps, six copies of one OpenAI key. Who holds it?

- **id** `gateway-who-holds-the-key` · **idea** one AI gateway holds the provider key; each team
  gets its own virtual key, and because every call passes through it, the gateway scopes models,
  routes by alias, falls back, logs and enforces budgets · **running example** six teams' apps
  (search, billing, helpdesk, docs, sales, ops) sharing one OpenAI key · 6 scenes, 14 pages.
- Colours: the provider (OpenAI, the models behind aliases) blue, the thing in use; the gateway
  green, the new thing that works; keys and aliases yellow; red only for failures (the leaked key,
  the apps that fail, the 403, the model that fails, the 429, the gateway that goes down); apps and
  terms white; grey for what is not the point.
- Real: the team names in the labs (search, billing, research), the aliases (support, fast), the
  config lines, the spend log rows, and all three terminals. Illustration: the six apps' names
  beyond search and billing, the figure, the leak stamp, the bill, the fallback picture (LiteLLM's
  documented behaviour, our own run), the outage, the recap panels.

| # | SCENE / PAGE | ON SCREEN | VOICE | NOTE |
|---|---|---|---|---|
| 1 | **S1 Six copies** · Hook | the title and a shrugging stick figure at 0 s; [six copies] six app chips, each with a yellow key; [AI gateway] the term written under them | Six apps, six copies of one OpenAI key. Who holds it? It's often the first thing a platform team fixes, and the fix is an AI gateway. | Illustration. Hook option A. |
| 2 | S1 · The leak | erase; "OpenAI" (blue) at the top, the six chips under it; [leaks from a laptop] a red "leaked" stamp on one; [rotate] the term "rotate"; [all six apps fail] all six chips turn red | Say one copy leaks from a laptop. You rotate the key at OpenAI, which means revoking it and making a new one, and all six apps fail until every team pastes the new key in. | Rotation advice: OpenAI Help Center. Breakage: reasoning. |
| 3 | S1 · One bill | erase; a stack "OpenAI usage · 1 key" (blue); [all six apps share one] six dots under it; [which team spent what] a big "?" | Spend has the same problem. OpenAI counts usage per key, and all six apps share one, so nobody can say which team spent what, or cap just one of them. | Reasoning. |
| 4 | **S2 The gateway** · Between | erase; six app chips (white); [AI gateway] the gateway (green) under them, apps → gateway; [model providers] "OpenAI", "Anthropic" (blue) under it; [base URL] a yellow `base_url` chip on the arrow | An AI gateway is a service that sits between your apps and the model providers. It speaks OpenAI's API, so an app changes only its base URL and its key. | LiteLLM: "one OpenAI-compatible endpoint". |
| 5 | S2 · Virtual keys | erase; the gateway; [lives only in its config] a yellow `OPENAI_API_KEY` chip beside it; [virtual key] the term, and six team keys (yellow) → gateway | Once the gateway is in, the OpenAI key lives only in its config. Each team gets a virtual key instead, which the gateway issues and checks itself and never passes on to OpenAI. | LiteLLM virtual keys. `OPENAI_API_KEY` is OpenAI's recommended variable name. |
| 6 | S2 · Delete one key | the same board; [LiteLLM] the gateway's label becomes "LiteLLM"; [delete that one key] search's key scribbled out; [keep working] the other five keys ringed | In this lab the gateway is LiteLLM, which is open source. If the search team's key leaks, you delete that one key in LiteLLM, and the other five teams keep working. | Captured: the deleted key's next call gets 401, others 200. |
| 7 | S2 · Scoped to models | [carries the models] "search" key → "support" (yellow, ✓) and "fast" (grey); [asks for fast] the monitor: search's key calls `fast`, the real 403 `team not allowed to access model` in red | A virtual key also carries the models its team may call. Search may only call support, so when it asks for fast, LiteLLM answers 403 before any provider sees the call. | Real: `one-endpoint-one-key`. |
| 8 | **S3 Every call passes through** · Alias | the monitor closes, erase; [alias] the term and "support" (yellow); [real model] the lab's config card (`model_name: support`, `api_base: …/a/v1`) and support → "model a" (blue); [one line] ring on the card's api_base line | Support is an alias, a model name the gateway owns. Its config points support at a real model, so moving every team to a new model is one line in that file. | Config: `see-what-a-gateway-does/workspace/gateway/config.yaml` (shortened). |
| 9 | S3 · Fallback | erase; "support" → "model a"; [fallbacks] the term; [fails] model a turns red; [on to fast] "fast" (yellow) and "model b" (blue → green), a packet rides support → fast → model b | The same file can list fallbacks. If the model behind support fails, LiteLLM sends the call on to fast, the next alias in the list, and the app still gets an answer. | Illustration of LiteLLM's documented fallback; our own run confirmed it. |
| 10 | S3 · Spend log | erase; [spend log] a card "spend log" with four real rows (key alias, alias, tokens); [which team spent what] the search rows lit yellow | Every call also lands in the spend log, one row per call with the key, the alias and the tokens, so which team spent what becomes a query. | Real rows from `/spend/logs` (keys lab), shortened to three columns. |
| 11 | **S4 Budgets** · Budget | erase; "research" key (yellow) and a budget bar "$0.50"; [spends past] the monitor: research's key calls, the real 429 `Budget has been exceeded!` in red | Since each team has its own key, it can have its own budget. Once the research team spends past its fifty-cent budget, LiteLLM answers 429 and stops forwarding its calls. | Real: `hard-budget-per-team`. |
| 12 | **S5 The cost** · One more hop | the monitor closes, erase; apps → gateway → OpenAI; [goes down] the gateway turns red and the apps with it; [two instances] a second gateway (green) beside the first | The cost is one more hop on every call. If the gateway goes down, every app goes down with it, so platform teams run at least two instances of it. | Reasoning. |
| 13 | **S6 Recap** · Recap | erase; title "One gateway"; panel 1 "one OpenAI key"; [virtual key] panel 2 "a key per team"; [routed, logged and budgeted] panel 3 "every call" (route, log, budget) | The OpenAI key now sits in one place, each team holds a virtual key it can lose without hurting the others, and every call is routed, logged and budgeted at the gateway. | Recap panels: illustration. |
| 14 | S6 · Call to action | erase: "Open the lab" and the lab's name; [send a call to support] the monitor: the lab's real `send_calls.py support "hello gateway"` output, "Served by deployment: a" lit | Open the lab, See what a gateway actually does, send a call to support, and see which model answered it and how many tokens it used. | Real: `see-what-a-gateway-does`. |

## Self-review (line by line, against the owner's rules)

- Hook names the topic plainly with a real product (OpenAI) and a number (six); the term "AI
  gateway" is spoken on page 1. One question to the viewer (the hook's own); none after it.
- Terms glossed once: rotate (2), AI gateway (4), virtual key (5), LiteLLM (6), alias (8), fallback
  (9, by the sentence after it), spend log (10). After the gloss, the term alone. "Proxy",
  "router", "failover", "quota" never appear.
- No mirrored contrasts, no dramatic fragments, no colon reveals, no "That's why", no punchline
  endings (each page ends on a fact). The recap's three verbs are the three things the gateway
  does on every call, not a rhythm list.
- Every "so": 3 (one shared key, so nobody can split spend), 4 (same API, so only URL and key
  change), 7 (search may only call support, so fast is refused), 8 (the alias lives in the config,
  so a move is one line), 10 (each row carries the key, so spend per team is a query), 12 (one hop
  on every call, so it runs twice). "Since" on 11 is a real cause (own key, own budget).
- Background: none beyond the hook.

## Checks before building

- Real terminal output captured 2026-12-11 from LiteLLM 1.102.1 (vocabulary doc §4).
- No brand marks: OpenAI, Anthropic and LiteLLM are written in text (the asset manifest allows only
  GitHub, Kong and Python).
