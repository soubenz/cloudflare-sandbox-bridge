# How engineers say it: vocabulary and facts for the golden-path video

Research for video 1 of [golden-path-scripts.md](golden-path-scripts.md), "What's a golden path, and
why does a platform team build one?" (Path 2, Module 6 "Self-service and golden paths"; lab
`onboard-a-new-team-in-an-hour`). Nothing here is approved: the narrative goes to the owner first
([../shorts.md](../shorts.md), "Approval").

Researched 2026-12-11. Every quote is linked at the end.

## Why this lab (Module 6 has five labs with a brief)

| Lab | The problem | Real output to show | Verdict |
|---|---|---|---|
| `onboard-a-new-team-in-an-hour` | Three tickets to three owners, days of waiting, replaced by one command that creates a LiteLLM team, budget and key and a ContextForge virtual server and token. The command hands every team every tool, including one no team was granted. | onboard.py's line, the example's `MODEL_OK` / `TOOL_OK`, the view's tool counts (3 instead of 1), the leaked tool call answering `"paged": true`, and the fixed counts | **picked**: the clearest before/after, the module's own hook ("a new team ships safely on day one without a ticket"), and a failure that only a golden path can spread to every team |
| `publish-a-paved-road` | A template service that looks traced and exports nothing (no `set_tracer_provider`) | an empty Jaeger search | good second video ("why didn't my traces show up?"), but the golden-path idea is in the background |
| `build-the-access-request-portal` | Approving twice provisions twice (idempotency) | two LiteLLM keys for one request | an idempotency video more than a golden-path one |
| `keep-the-docs-and-the-example-true` | A quickstart that silently rots | verify_docs.py failing on a renamed alias | good, but needs the golden path explained first |
| `onboard-yourself-the-way-a-new-team-sees-it` | Nothing broken; walk the onboarding and time it | timed steps | no failure, no gap |

## 1. Glossary: the word to use for each concept

| Concept | Say | Gloss on first use | Avoid, and why |
|---|---|---|---|
| The idea | **golden path** | "the supported, ready-made way to do a common job" (Spotify: "the 'opinionated and supported' path to 'build something'"; CNCF via Google Cloud: "templated composition of well-integrated code and capabilities") | "blessed path", "happy path" (that's a testing term, and the video uses the idea of a happy-path test later) |
| Netflix's name for it | **paved road**, said once | "Netflix calls it a paved road" | Using both names in turn. The course's own lesson ("A paved road. A standard path that always works for joining") and one lab title use "paved road"; the module title says "golden paths". Say *golden path* everywhere, and *paved road* once as the other name. |
| No waiting on people | **self-service** | "the team runs it alone, with no ticket and no wait" (Google Cloud: "Any developer in the organization should be able to discover and use the Golden Paths, no ticketing system required") | "automation" (says how, not what the team gets), "ClickOps", "TicketOps" (jargon, unglossable in a line) |
| The platform's record of teams | **team catalog** | "a YAML file listing what each team may use" (the lab's `team_catalog.yaml`: models, `budget_usd`, tools) | "registry", "service catalog" (Backstage's term for something else: a list of software components) |
| LiteLLM | **LiteLLM, the model gateway** | "the model gateway" | "proxy" alone; "AI gateway" is fine in a caption |
| What LiteLLM creates | **a team** with a **budget**, and a **key** for its models | "a key for its two models" (keys made with only a `team_id` inherit the team's model list: onboard.py comment) | "API token" for the LiteLLM key (the video keeps "token" for ContextForge's) |
| ContextForge | **ContextForge, the gateway for internal tools** | as said | "MCP gateway" needs MCP glossed too; the channel's MCP videos already did that, so this one avoids the extra term |
| A team's bundle | **virtual server** | "a named bundle of tools" (course lesson: "a named bundle of tools that a caller connects to with one address") | "tool group", "workspace" |
| What opens it | **token** | "a token that opens only that bundle" (onboard.py mints it with `scope: {server_id, permissions}`) | "key" for this one (one word per thing: key = LiteLLM, token = ContextForge) |
| The fix's principle | **least privilege** | "access to exactly what was granted" | "zero trust" (a different, bigger idea) |
| The failure | **a tool no team was granted**, **reach** | | "data leak" (nothing leaked; a tool was reachable), "privilege escalation" (overstates it) |

## 2. Facts, with sources

| Fact | Source | Status |
|---|---|---|
| Spotify's definition: "The Golden Path, as we define it today, is the 'opinionated and supported' path to 'build something'" | [Spotify Engineering, 2020][spotify] | primary |
| Before golden paths Spotify had "a fragmented ecosystem of developer tooling where the only way to find out how to do something was to ask your colleague", which they called "rumour-driven development" | [Spotify][spotify] | primary (not used aloud; background) |
| "you can of course leave the Golden Path and do your own thing", "but then you will not have the same support" | [Spotify][spotify] | primary |
| CNCF's definition: a "templated composition of well-integrated code and capabilities for rapid project development"; "it is a self-service template for common tasks" | [Google Cloud blog][gcp] quoting the CNCF platforms white paper | secondary for CNCF, primary for Google |
| "Be self-service. Any developer in the organization should be able to discover and use the Golden Paths, no ticketing system required." "Be optional." | [Google Cloud blog][gcp] | primary |
| Netflix's central teams build a "common ('Paved Road') platform and tooling to solve problems that every development team has", and each team "has the freedom to deviate from the 'paved road'" | [InfoQ on Netflix's Full Cycle Developers post][infoq] (the Netflix Tech Blog itself answered 403) | secondary |
| "Spotify popularised the name": the 2020 post is the widely cited origin; it says "as we define it today", not "we coined it". The narration says *popularised*, not *invented*. | [Spotify][spotify] | wording chosen to stay true |
| A new team needs a model key, a budget and scoped tool access; "Today that's three manual requests to three owners, and it takes days." | lab brief | lab story (fiction, the lab's own framing) |
| growth: models `standard`, `priority`; `budget_usd: 25.0`; tools `wiki.search_wiki`, `tickets.create_ticket`. data-science: model `standard`; `budget_usd: 10.0`; tool `wiki.search_wiki` | `workspace/platform/team_catalog.yaml` | lab-real |
| `tickets.escalate_and_page_oncall` "pages a human being at 3am", is listed for no team, and "must stay off of every other team's bundle" | `workspace/services/tickets_server.py` docstring, catalog comment | lab-real (lab fiction: nobody is really paged) |
| The shipped onboard.py bundles "every tool the platform currently has federated" into each team's virtual server | `workspace/platform/onboard.py` (`tool_ids = [t["id"] for t in all_tools]`) | lab-real |
| The fix resolves each catalog entry with `find_tool_id` (matching `federationSource` and `originalName`) and bundles only those | `solution/platform/onboard.py` | lab-real |
| The example only calls the team's first catalog tool, so it passes either way | `example_template.py`, onboard.py's `demo_entry`; the brief: "the example it writes really does work" | lab-real, and seen in the run below |

## 3. What the lab really does and prints (captured 2026-12-11)

Run locally against the lab's own workspace files and pinned versions: LiteLLM `litellm[proxy]==1.102.1`
with `prisma==0.15.0`, `litellm-proxy-extras==0.4.97`, `litellm-enterprise==0.1.67` (from
`images/gateway/requirements-system.txt`), on PostgreSQL 16 (the image has 14); ContextForge from
`images/gateway/requirements-contextforge.txt` (`mcp-contextforge-gateway==1.0.10`, Python 3.12) with
the manifest's trusted-proxy environment; the lab's `fake_provider.py`, `wiki_server.py`,
`tickets_server.py` (mcp 1.30.0) and `view.py`. Ports were moved off the lab's defaults (other
sessions on this machine use them) by environment variables and the provider port in a copy of
`gateway/config.yaml`; nothing else changed. The workspace was reachable at `/workspace` (a symlink),
and onboard.py was called as `python3 -B /workspace/platform/onboard.py`, because the script prints
its absolute output path and `os.getcwd()` resolves symlinks. Each capture started from a fresh
database (see "Lab issue" below).

Shipped script, growth then data-science (fresh state):

```
$ python3 -B /workspace/platform/onboard.py growth
onboarded growth -> /workspace/platform/onboarded/growth
$ python3 -B platform/onboarded/growth/example.py
MODEL_OK model=standard reply='reply from deployment a'
TOOL_OK tool=wiki-search-wiki result=[{'type': 'text', 'text': '{\n  "query": "onboarding",\n  "hits": [\n    {\n      "title": "onboarding",\n      "snippet": "New teammates: your platform credentials live in platform/onboarded/<team>/."\n    }\n  ]\n}'}]
ONBOARDING_EXAMPLE_OK
$ python3 -B /workspace/platform/onboard.py data-science
onboarded data-science -> /workspace/platform/onboarded/data-science
$ python3 -B platform/onboarded/data-science/example.py
MODEL_OK model=standard reply='reply from deployment a'
TOOL_OK tool=wiki-search-wiki result=[...same as above...]
ONBOARDING_EXAMPLE_OK
$ curl -s $VIEW/api/state | jq -c '.servers[]'
{"name":"data-science-tools","tool_count":3}
{"name":"growth-tools","tool_count":3}
```

The first onboarding (team, key, two gateway registrations, virtual server, token, files) took
1.4 s wall time on this machine; the second 0.35 s.

data-science's own token on its own virtual server (`POST /servers/<id>/mcp`, the same call
example.py makes, no admin header):

```
tools/list  ->  wiki-search-wiki, tickets-escalate-and-page-oncall, tickets-create-ticket
tools/call tickets-escalate-and-page-oncall {"ticket_id":"tk_1001"}
{"jsonrpc":"2.0","id":2,"result":{"content":[{"type":"text","text":"{\n  \"ticket_id\": \"tk_1001\",\n  \"paged\": true\n}"}],"isError":false}}
```

Reference solution (solution/platform/onboard.py), fresh state, both teams onboarded:

```
$ curl -s $VIEW/api/state | jq -c '.servers[]'
{"name":"data-science-tools","tool_count":1}
{"name":"growth-tools","tool_count":2}
tools/list  ->  wiki-search-wiki
tools/call tickets-escalate-and-page-oncall
{"jsonrpc":"2.0","id":2,"result":{"content":[{"type":"text","text":"Tool not found: tickets-escalate-and-page-oncall"}],"isError":true}}
```

`$VIEW` is the lab's view service (`services/view.py`, port 8962 in the lab); `/api/state` is the
JSON its tab reads.

### Lab issue found while capturing (not in the video)

onboard.py's docstring says it is "safe to run more than once for the same team", but a second run
fails at `ensure_team_key`: LiteLLM 1.102.1 answers `400 "Key with alias 'growth-onboarding-key'
already exists. Unique key aliases across all keys are required."` The shipped script and the
reference solution share this code, so a learner who reruns after fixing the bundle hits it unless
the session is reset. The grader starts fresh instances, so the checks are unaffected.

## 4. Phrasings worth borrowing

- "the 'opinionated and supported' path to 'build something'" ([Spotify][spotify])
- "you can of course leave the Golden Path and do your own thing … but then you will not have the
  same support" ([Spotify][spotify]): the trade said as a plain fact, no slogan.
- "no ticketing system required" ([Google Cloud][gcp]): the self-service test in four words.
- "a common ('Paved Road') platform and tooling to solve problems that every development team has"
  ([InfoQ on Netflix][infoq])
- The course's own: "A standard path that always works for joining all of the above, so a team does
  not rediscover it from a wiki" (`onboard-yourself-the-way-a-new-team-sees-it`, lesson 1).

The writing rules (no mirrored contrasts, fragments, punchlines, colon reveals, "That's why"; one word
per thing) are in [../video-prompt.md](../video-prompt.md) and, with sources, in
[reindex-vocabulary.md](reindex-vocabulary.md) §3.

## Sources

- Spotify Engineering, How We Use Golden Paths to Solve Fragmentation in Our Software Ecosystem (2020): <https://engineering.atspotify.com/2020/08/how-we-use-golden-paths-to-solve-fragmentation-in-our-software-ecosystem>
- Google Cloud blog, golden paths for engineering execution consistency (quotes the CNCF definition): <https://cloud.google.com/blog/products/application-development/golden-paths-for-engineering-execution-consistency>
- InfoQ, Netflix's full cycle developers (quotes the Netflix Tech Blog on the "Paved Road"): <https://www.infoq.com/news/2018/06/netflix-full-cycle-developers/>
- Netflix Tech Blog, Full Cycle Developers at Netflix (not reachable, 403): <https://netflixtechblog.com/full-cycle-developers-at-netflix-a08c31f83249>
- The lab: `labs/onboard-a-new-team-in-an-hour/` (brief, manifest, workspace, solution, checks)
- Course lesson: `labs/onboard-yourself-the-way-a-new-team-sees-it/learn/concepts/platform.what-is-a-platform.md`

Not done this time: spoken-usage counts in the Changelog transcript archive (as the reindex research
did). "Golden path" and "paved road" are both written terms of art; the narration uses the one in the
module title.

[spotify]: https://engineering.atspotify.com/2020/08/how-we-use-golden-paths-to-solve-fragmentation-in-our-software-ecosystem
[gcp]: https://cloud.google.com/blog/products/application-development/golden-paths-for-engineering-execution-consistency
[infoq]: https://www.infoq.com/news/2018/06/netflix-full-cycle-developers/
