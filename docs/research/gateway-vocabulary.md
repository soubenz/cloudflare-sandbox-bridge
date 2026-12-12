# How engineers say it: vocabulary and real output for the AI gateway video

Research for the AI platform course, Module 1 "Gateway and access", idea 7 in
[../ideas.md](../ideas.md): "Six apps, six copies of one OpenAI key. Who holds it? (What is an AI
gateway?)". Main lab `see-what-a-gateway-does` (LiteLLM); the video also shows real output from
`one-endpoint-one-key` and `hard-budget-per-team`. Script: [gateway-scripts.md](gateway-scripts.md).

Researched 2026-12-11. Nothing here is approved; the narration goes to the owner first.

## What people call it (spoken and written)

Spoken usage, counted whole-word and case-insensitive over the Changelog transcript archive
(Changelog, Ship It, Practical AI, Go Time, Changelog & Friends; [thechangelog/transcripts][cl-repo]):

| Competing terms | Spoken count |
|---|---|
| "AI gateway" vs "LLM gateway" vs "LLM proxy" vs "model gateway" | 3 vs 0 vs 1 vs 0 (all on Practical AI) |
| "API gateway" (the general web term) | 26 |
| "API key" / "API keys" vs "master key" | 80 / 35 vs 17 |
| "fall back" vs "fallback" vs "failover" | 117 vs 80 vs 63 |
| "rotate" vs "key rotation" | 126 vs 5 |

The term is young in speech. The one long passage that names it is Demetrios Brinkmann on
Practical AI 279 ([episode][pai-279]): "I would have advised AI Gateway. That is very popular.
That's climbing the hype cycle right now, because people really like to have the option to hit an
AI gateway." and "So I've been hearing people call it an AI Gateway. Others I think have called it
like an LLM proxy maybe --" (Daniel Whitenack: "Router?").

In writing the vendors have settled on **AI gateway**: LiteLLM calls its server "the LiteLLM AI
Gateway" ([LiteLLM docs][ll-proxy]), Kong sells "AI Gateway" ([Kong][kong]), Cloudflare "AI Gateway"
([Cloudflare][cf]). So the video says **AI gateway** once in full, then **the gateway**, and never
"LLM proxy" or "router" (one word per thing).

## 1. Glossary: the word to use for each concept

| Concept | Say | Gloss on first use | Avoid, and why |
|---|---|---|---|
| The whole thing | **AI gateway**, then **gateway** | "a service that sits between your apps and the model providers" | "LLM proxy", "router", "middleware" (synonyms; "router" also names model-picking routers). "API gateway" means the general web product (Kong, Apigee) and would confuse. |
| The provider credential | **the OpenAI key** (the hook's real product) | none needed: every engineer has one in an env var (`OPENAI_API_KEY`, OpenAI's own recommended name ([OpenAI][oai-keys])) | "secret", "token", "credential" for the same thing. |
| Replacing a leaked key | **rotate** | "revoking it and making a new one" | "regenerate", "cycle". OpenAI's own wording: "rotate your key immediately" ([OpenAI][oai-keys]). |
| The gateway's per-team key | **virtual key** | "a key the gateway issues and checks itself and never passes on to OpenAI" | "API key" for it (that's the provider's), "token". LiteLLM's term ([LiteLLM: virtual keys][ll-vk]); the response returns an `sk-…` string the proxy stores hashed (`token` in `/key/info`). |
| The model name a caller sends | **alias** | "a model name the gateway owns" | "model group" (LiteLLM's internal word, in its logs), "deployment name". The lab's lessons say alias (`gateway.routing-aliases.md`). |
| Where the alias points | **a real model** | | "deployment" (the lab's own word for its two pretend models `a` and `b`; shown on the monitor, not spoken, to save a gloss). |
| Moving to another model when one fails | **fallback** | "If the model behind support fails, LiteLLM sends the call on to fast" | "failover" (said too, 63 vs 117 for "fall back"; LiteLLM: "Fallbacks are how LiteLLM does automatic failover" ([LiteLLM: reliability][ll-rel])). One word: fallback. |
| The per-call record | **spend log** | "one row per call with the key, the alias and the tokens" | "audit log", "usage table". LiteLLM serves it at `/spend/logs`; the lab's lesson calls it the spend log. |
| The spending cap | **budget** | (plain word) | "quota", "limit" for the same thing. LiteLLM: `max_budget` on a team ([LiteLLM: team budgets][ll-tb]). |
| The refusal codes | **403**, **429** said as numbers | the board shows what was refused | Reading the JSON aloud. |

## 2. Phrasings worth borrowing

1. "The LiteLLM AI Gateway is a self-hosted server. It gives your applications one
   OpenAI-compatible endpoint for 100+ LLM providers, MCP tools, and A2A agents." ([LiteLLM][ll-proxy])
2. "Give each user, team, and project a virtual key." / "Each key has its models, budgets, and rate
   limits." ([LiteLLM][ll-proxy])
3. "Track Spend, and control model access via virtual keys for the proxy" ([LiteLLM: virtual keys][ll-vk])
4. "Load balancing, fallbacks, and retries move traffic between deployments when a provider has a
   problem." ([LiteLLM][ll-proxy]) and "Fallbacks are typically done from one `model_name` to
   another `model_name`." ([LiteLLM: reliability][ll-rel])
5. "every request scoped to the team fails until the budget resets or someone raises it."
   ([LiteLLM: team budgets][ll-tb])
6. "OpenAI does not support the sharing of API keys." / "Always use a unique API key for each team
   member on your account." / "If you believe your key has been leaked, rotate your key immediately
   from the API Keys page." ([OpenAI: best practices for API key safety][oai-keys])
7. Kong lists as a use case: centralize "LLM provider credentials in one place and rotate them
   without touching every team's configuration", and "Connect to any major LLM provider through one
   consistent API." ([Kong AI Gateway][kong])
8. "Cloudflare's AI Gateway allows you to gain visibility and control over your AI apps." It lists
   "caching, rate limiting, as well as request retries, model fallback, and more." ([Cloudflare][cf])
9. "people really like to have the option to hit an AI gateway. And if it is not that complex of a
   query, you don't need to hit GPT 4." (Demetrios Brinkmann, [Practical AI 279][pai-279])

What they share: plain verbs (holds, issues, routes, falls back, records), the key as the concrete
thing, and the gateway described by where it sits ("between", "in front of"), not by a metaphor.

## 3. Facts and where they come from

| Fact | Source | Status |
|---|---|---|
| LiteLLM exposes one OpenAI-compatible endpoint, so a client changes its base URL and key | [LiteLLM docs][ll-proxy]; the labs call `/v1/chat/completions` with a Bearer key | primary + lab-real |
| OpenAI does not support sharing a key; rotate a leaked one | [OpenAI help][oai-keys] | primary |
| Rotating a shared key breaks every app that holds a copy until it gets the new one | follows from one key in six places | reasoning |
| With one shared key the provider can't split spend by app or cap one app | follows from usage being counted per key/project at the provider ([OpenAI][oai-keys]: "Set monthly spend limits for your organization or projects") | reasoning |
| A virtual key is issued by the gateway (`POST /key/generate`, returns `sk-…`), checked by it, and is not the provider key | [LiteLLM: virtual keys][ll-vk]; captured below | primary + lab-real |
| Deleting one virtual key makes its next call fail with 401 while other keys still work | captured run (below) | real LiteLLM 1.102.1 |
| A team key reaches only the team's models; `search` calling `fast` gets 403 `team_model_access_denied` | `one-endpoint-one-key` (teams.yaml, reference setup.py), captured run | lab-real |
| The 403 happens before the provider is called (no new row in the provider's `/log`) | captured run: the provider log only grew on the 200 calls | lab-real |
| An alias maps to a real model in `gateway/config.yaml`; `support` → deployment `a` | `see-what-a-gateway-does` config and `send_calls.py`, captured run | lab-real |
| Fallbacks move a failed call to the next alias in the list | [LiteLLM: reliability][ll-rel]; captured run with `fallbacks: [{"support": ["fast"]}]` and `support` pointed at a dead port: HTTP 200, `x-litellm-attempted-fallbacks: 1`, "reply from deployment b" | primary + real LiteLLM run (our config, not a lab's) |
| Every call is a row in `/spend/logs` with the key alias, alias (`model_group`) and tokens | captured run on the keys lab | real LiteLLM |
| A team over `max_budget` gets 429 `budget_exceeded`; research ($0.50) was refused at $0.506 | `hard-budget-per-team` (seed_teams.py, send_calls.py), captured run | lab-real |
| LiteLLM refuses only after spend passes the budget (11 calls went through, spend $0.506 > $0.50) | captured run; it is the point of the hard-budget lab | lab-real (the video says "spends past", not "stops at") |
| The gateway is on every call's path, so its outage is every app's outage | reasoning | reasoning |
| Leaked OpenAI keys are common: GitGuardian counted an average of 46,441 per month on public GitHub in 2023 | GitGuardian 2024 report via [BleepingComputer][bc] (secondary; the PDF not read) | **not used** in the narration |

The `see-what-a-gateway-does` lab itself has one master key, no per-team keys, no budget and no
fallback (its own lesson says so: "It has no fallback and no per-team keys or limits"). The video
takes the per-team key and the budget from the two sibling labs and says "in this lab" only for the
alias and LiteLLM.

## 4. Real output (captured 2026-12-11)

LiteLLM 1.102.1 (`litellm[proxy]==1.102.1`, `litellm-proxy-extras==0.4.97`, `prisma==0.15.0`, the
image's pins in `images/gateway/requirements-system.txt`) from PyPI, `prisma generate` against the
bundled schema, Postgres 16 (Ubuntu package), each lab's own `workspace/` (config, fake provider,
scripts) copied unmodified except the localhost ports (other agents on this machine held 4000/8961,
so 14000-14003 and 18961/18971). Each lab ran on its own database.

**`see-what-a-gateway-does`** (`python3 -B send_calls.py ...`, env from the manifest):

```
$ python3 -B send_calls.py support "hello gateway"
HTTP status: 200
Served by deployment: a
Provider-recorded usage: {"prompt_tokens": 2, "completion_tokens": 12}
LiteLLM-reported usage: {"completion_tokens": 12, "prompt_tokens": 2, "total_tokens": 14}
$ python3 -B send_calls.py fast "hello gateway"
HTTP status: 200
Served by deployment: b
Provider-recorded usage: {"prompt_tokens": 2, "completion_tokens": 20}
LiteLLM-reported usage: {"completion_tokens": 20, "prompt_tokens": 2, "total_tokens": 22}
$ python3 -B send_calls.py nope "hello gateway"
HTTP status: 400
LiteLLM error: /chat/completions: Invalid model name passed in model=nope. Call `/v1/models` to view available models for your key.
```

**`one-endpoint-one-key`**, after the reference `solution/platform/setup.py` (team `search` allowed
`support`; `billing` allowed `support` and `fast`), with search's team key:

```
$ curl -s $LITELLM_URL/v1/chat/completions -H "Authorization: Bearer $SEARCH_KEY" --json '{"model": "fast", "messages": [{"role": "user", "content": "hi"}]}'
{"error":{"message":"team not allowed to access model. This team can only access models=['support']. Tried to access fast","type":"team_model_access_denied","param":"model","code":"403"}}
```

The same command with `"model": "support"` returned 200 and `"content":"reply from deployment a"`.

A virtual key made for the search team (`POST /key/generate` with `team_id`, `key_alias:
"search-app"`; response fields include `key` (sk-…), `key_alias`, `team_id`, `models: []`,
`max_budget: null`, `spend: 0.0`), used once (200), deleted with `POST /key/delete`
(`{"deleted_keys":["sk-…"]}`), then used again:

```
{"error":{"message":"Authentication Error, Invalid proxy server token passed. Received API Key = sk-...kgbw, Key Hash (Token) =67b4…, Unable to find token in cache or `LiteLLM_VerificationTokenTable`","type":"token_not_found_in_db","param":"key","code":"401"}}  HTTP 401
```

The spend log, one row per call (`/spend/logs` projected with jq to key alias, alias, tokens, status):

```
search-team-key   support  16  success
billing-team-key  support  14  success
billing-team-key  fast     24  success
                           0   failure
search-app        support  14  success
search-team-key            0   failure
search-team-key            0   failure
search-team-key   support  14  success
```

**`hard-budget-per-team`** (shipped, no-op `budget_guard.py`; research `max_budget` 0.50, price
0.001 per token): `python3 -B send_calls.py research 14` got HTTP 200 for calls 1-11 and 429 from
call 12. Then:

```
$ curl -s $LITELLM_URL/v1/chat/completions -H "Authorization: Bearer $RESEARCH_KEY" --json '{"model": "assistant", "messages": [{"role": "user", "content": "hi"}]}'
{"error":{"message":"Budget has been exceeded! Team=team-research Current cost: 0.5059999999999999, Max budget: 0.5","type":"budget_exceeded","param":null,"code":"429"}}
```

`GET /team/info?team_id=team-research`: `{"team_alias":"research","spend":0.5059999999999999,"max_budget":0.5}`.

**Fallback** (our own two-line config, not a lab's: `support` pointed at a closed port,
`router_settings: fallbacks: [{"support": ["fast"]}]`): `HTTP/1.1 200 OK`,
`x-litellm-model-group: fast`, `x-litellm-attempted-fallbacks: 1`, content "reply from deployment b".

## Sources

- LiteLLM docs, AI Gateway (proxy) overview: <https://docs.litellm.ai/docs/simple_proxy>
- LiteLLM docs, Virtual keys: <https://docs.litellm.ai/docs/proxy/virtual_keys>
- LiteLLM docs, Fallbacks, retries, cooldowns: <https://docs.litellm.ai/docs/proxy/reliability>
- LiteLLM docs, Team budgets: <https://docs.litellm.ai/docs/proxy/team_budgets>
- OpenAI Help Center, Best practices for API key safety: <https://help.openai.com/en/articles/5112595-best-practices-for-api-key-safety>
- Kong, AI Gateway: <https://developer.konghq.com/ai-gateway/>
- Cloudflare, AI Gateway: <https://developers.cloudflare.com/ai-gateway/>
- Practical AI 279, Demetrios Brinkmann (transcript: practicalai/practical-ai-279.md): <https://changelog.com/practicalai/279>
- Changelog transcripts repository: <https://github.com/thechangelog/transcripts>
- BleepingComputer on GitGuardian's 2024 report: <https://www.bleepingcomputer.com/news/security/over-12-million-auth-secrets-and-keys-leaked-on-github-in-2023/>

[ll-proxy]: https://docs.litellm.ai/docs/simple_proxy
[ll-vk]: https://docs.litellm.ai/docs/proxy/virtual_keys
[ll-rel]: https://docs.litellm.ai/docs/proxy/reliability
[ll-tb]: https://docs.litellm.ai/docs/proxy/team_budgets
[oai-keys]: https://help.openai.com/en/articles/5112595-best-practices-for-api-key-safety
[kong]: https://developer.konghq.com/ai-gateway/
[cf]: https://developers.cloudflare.com/ai-gateway/
[pai-279]: https://changelog.com/practicalai/279
[cl-repo]: https://github.com/thechangelog/transcripts
[bc]: https://www.bleepingcomputer.com/news/security/over-12-million-auth-secrets-and-keys-leaked-on-github-in-2023/
