# Script: what a golden path is, shown on one onboarding command

Path 2, Module 6 "Self-service and golden paths". Built on the lab `onboard-a-new-team-in-an-hour`
(its brief, the shipped `platform/onboard.py`, `team_catalog.yaml`, the reference solution and the
three checks). Research, sources and the real output: [golden-path-vocabulary.md](golden-path-vocabulary.md).
Shape and voice follow [../video-prompt.md](../video-prompt.md) and the reindex video
([reindex-scripts.md](reindex-scripts.md)).

Status: **draft for the owner (2026-12-11).** The on-screen title is the owner's pick, "What is a
golden path in platform engineering?". Not yet approved: the draft render goes to the owner together
with this text, as the coordinator asked; any line the owner changes goes back for approval.

Idea line for [../ideas.md](../ideas.md) (proposed, not added):

| 41 | What is a golden path in platform engineering? (A new team waits days for a model key, a budget and tools) | lab: Onboard a new team in under an hour; Spotify's and Google Cloud's golden-path posts | every platform team builds one; the module's own hook | script |

## Hook options

| | On screen (0 s) | First line | Note |
|---|---|---|---|
| **A (recommended, the owner's title)** | "What is a golden path in platform engineering?" + a stick figure + "growth" | What is a golden path in platform engineering? Say a new team called growth wants to build its first AI feature, and it has spent days waiting for access. | Names the searched term at 0 s; the gap (days of waiting) comes in the second sentence. |
| B | "A new team waits days for a model key. What does a golden path change?" | A new team waits days for a model key, a budget and two tools. What does a golden path change? | Concrete first, but the term arrives second and the title is long for a phone. |
| C | INTERVIEW QUESTION · "What is a golden path, and what can go wrong with one?" | What is a golden path, and what can go wrong with one? It's a common platform-engineering interview question, so let's answer it with a real onboarding script. | Promises the second half (the leak), but "interview question" is unsourced for this exact wording. |

## Facts and where they come from

| Fact | Source | Status |
|---|---|---|
| A new team needs a model key, a budget and tool access; three requests to three owners take days | lab brief | lab story |
| "Golden path": the "opinionated and supported" path; Spotify's 2020 post popularised it | Spotify Engineering | primary |
| Netflix's "Paved Road" | InfoQ quoting the Netflix Tech Blog | secondary |
| Self-service: "no ticketing system required" | Google Cloud blog | primary |
| `python3 -B platform/onboard.py <team>`; growth: 2 models, $25, search_wiki + create_ticket; data-science: 1 model, $10, search_wiki | brief, team_catalog.yaml | lab-real |
| onboard.py creates a LiteLLM team with `max_budget`, a key that inherits the team's models, a ContextForge virtual server and a token scoped to it, then writes credentials.json and example.py | onboard.py | lab-real |
| About a second for the first onboarding | measured: 1.4 s (first team), 0.35 s (second) | lab-real |
| The example makes one model call and one tool call; it passes for both teams | captured run (`MODEL_OK`, `TOOL_OK`, `ONBOARDING_EXAMPLE_OK`) | lab-real |
| data-science's virtual server bundles 3 tools; its token can call `tickets-escalate-and-page-oncall` and gets `"paged": true` | captured run | lab-real |
| That tool "pages a human being at 3am" and is granted to no team | tickets_server.py, team_catalog.yaml | lab fiction, lab-real files |
| The fix bundles only the catalog's tools; data-science then has 1 tool, growth 2, and the page call answers "Tool not found" | solution/platform/onboard.py, captured run | lab-real |
| Least privilege as the principle behind the fix | general security term; the lab's check `onboarding-does-not-leak-across-teams` | general |

## Video 1. What is a golden path in platform engineering?

- **id** `golden-path-onboarding` · **idea** a golden path is the supported, self-service way to do a
  common job; every team inherits what it grants, so a mistake in it reaches every team ·
  **running example** two new teams, growth and data-science, onboarded by one command · 6 scenes,
  14 pages (studio theme: at most five things a board, one key term written per page).
- Colours: blue = the way it works today (the tickets, the days); green = the golden path and what
  works (onboard.py, the example's OK lines, the fixed bundle); yellow = names (growth, data-science,
  key, token); red = failures only (the tool no team was granted, `tool_count 3`, "paged: true").
  LiteLLM and ContextForge are cyan nodes; terms and the user are white.
- Pace: the house defaults; tempo 0.89 as in the reindex video.
- Real: the catalog excerpt (shortened), both commands and their output, the view's tool counts
  (buggy and fixed), the three tool names. Illustration: the stick figure, the ticket chips and
  "days", the two-gateway diagram, the "paged: true" stamp (the real result of the call, drawn), the
  recap panels.

| # | SCENE / PAGE | ON SCREEN | VOICE | NOTE |
|---|---|---|---|---|
| 1 | **S1 The question** · Hook | the title and a stick figure at 0 s; [growth] a yellow "growth" chip by the figure; [spent days waiting] a blue clock "days" | What is a golden path in platform engineering? Say a new team called growth wants to build its first AI feature, and it has spent days waiting for access. | The owner's title. "Days": the brief. |
| 2 | S1 · Three tickets | erase; [a model key] a blue list, one item per word: "model key", "$25 budget", "2 tools"; [a ticket] the term "3 tickets" | It needs a model key, a twenty-five dollar budget and two internal tools, and each is a ticket to a different owner. | $25: growth's `budget_usd`. |
| 3 | **S2 The golden path** · Golden path | erase; [A golden path] the term "golden path"; [Spotify] "Spotify" under it; [paved road] "Netflix · paved road" | A golden path is the supported, ready-made way to do a common job, like onboarding a team. Spotify popularised the name, and Netflix calls it a paved road. | Background, one page. |
| 4 | S2 · Self-service | erase; [self-service] the term; [no ticket] a blue "ticket" chip, scribbled out; [one command] a green mono chip `onboard.py growth` | It's self-service, meaning the team runs it alone, with no ticket. In this lab that's one command, onboard dot py, with the team's name. | The lab's command. |
| 5 | **S3 One command** · Team catalog | erase; [team catalog] the term and a card `team_catalog.yaml` with growth's entry | The script reads the team catalog, a YAML file listing what each team may use. Growth gets two models, twenty-five dollars, and two tools, search wiki and create ticket. | Card: the real entry, shortened (illustration of the file). |
| 6 | S3 · Two gateways | erase; green `onboard.py` at the top; [LiteLLM] a cyan node "LiteLLM" with "team · $25 · key", arrow from onboard.py; [ContextForge] a cyan node "ContextForge" with "virtual server · token", arrow; [a virtual server] the term | Then it calls two gateways. LiteLLM, the model gateway, gets a team with that budget and a key for its two models. ContextForge, the gateway for internal tools, gets a virtual server, a named bundle of tools, and a token that opens only that bundle. | The admin calls onboard.py makes. |
| 7 | S3 · It works | [Run it] the monitor: `python3 -B /workspace/platform/onboard.py growth` and its line; [an example script] the example's run: `MODEL_OK`, `TOOL_OK`, `ONBOARDING_EXAMPLE_OK` in green | Run it, and a second later growth has its credentials and an example script. The example makes one real model call and one real tool call, so a new teammate sees both work on day one. | Real output, captured 2026-12-11. |
| 8 | **S4 What every team inherits** · Second team | the monitor closes, erase; yellow chips "growth" and "data-science"; [one tool] a card "data-science: search_wiki" | Every new team gets whatever this script does, mistakes included. Onboard a second team, data-science, which the catalog gives one tool, search wiki. What can its token reach? | The hand-off question (the one question after the hook). |
| 9 | S4 · Three tools | [Its virtual server] the monitor: the view's state (`curl -s $VIEW/api/state` piped to `jq -c '.servers[]'`), `tool_count 3` lines in red; [escalate and page on-call] the board: three tool chips, the third red; [can call it] a red stamp "paged: true" | Its virtual server bundles three tools. One is escalate and page on-call, which wakes the support engineer at three in the morning and was granted to no team, and data-science's token can call it. | Counts and the call's result: real. |
| 10 | S4 · Why the example passes | erase; "ContextForge · 3 tools" (stack) → arrow "all of them" → "data-science-tools"; [still passes] a green chip "example.py ✓" | The script bundles every tool ContextForge has registered, instead of only the ones the catalog lists for that team. Its example still passes, because the example only calls a tool the team was meant to have. | onboard.py line `tool_ids = [t["id"] for t in all_tools]`. |
| 11 | **S5 The fix** · Least privilege | erase; [least privilege] the term; [Now] the monitor: the same curl on the fixed script, `tool_count 1` and `2` in green | The fix bundles only the tools in the team's own catalog entry, which is least privilege, access to exactly what was granted. Now data-science's bundle holds one tool, and the page call comes back tool not found. | Real output of the reference solution. |
| 12 | S5 · In the lab | the monitor closes, erase; title "In the lab"; a red `platform/onboard.py` chip; yellow "growth" and "data-science" | In the lab you run the script for both teams, compare what each token reaches with the catalog, and fix the bundle until neither token reaches a tool it wasn't given. | The lab's task and its leak check. |
| 13 | **S6 Recap** · Recap | erase; title "Golden path"; panel 1 "3 tickets → 1 command"; [every team inherits] panel 2 "every team"; [never given] panel 3 "try a tool it wasn't given" | A golden path turns days of tickets into one command a team runs itself. Because every team inherits what it grants, its checks should also try a tool the team was never given. | |
| 14 | S6 · Call to action | erase: "Open the lab" and the lab's name | Open the lab, Onboard a new team in under an hour, and try it with both teams. | |

## Self-review against the owner's rules (2026-12-11)

- Hook names the topic plainly (the owner's title) and a concrete gap (days of waiting) in sentence two.
- Terms, each glossed once: golden path, paved road (once, as Netflix's name), self-service, team
  catalog, LiteLLM (model gateway), ContextForge (gateway for internal tools), virtual server, token,
  least privilege. One word per thing: *key* is LiteLLM's, *token* is ContextForge's; *bundle* is what
  a virtual server holds.
- No mirrored contrasts, fragments, colon reveals, "That's why" or punchline endings; page 13 ends on
  an instruction, not a slogan. One question to the viewer (page 8), answered by page 9's picture.
- Every "so"/"because" is a cause: page 7 (the example's calls are why a teammate sees it work), page
  10 (the example only calls an allowed tool, which is why it passes), page 13 (inheritance is why the
  checks must probe a tool never given).
- Background (Spotify, Netflix) is one page.
- Word count 430; at the narrator's ~178 words a minute after tempo 0.89, about 2:25 of voice, about
  2:40 with page gaps.


## Production extras (owner approved 2026-12-12)

- **Narration:** `docs/transcripts/golden-path/site-cut.txt` (site) and `tiktok-cut.txt` (TikTok, no lab mentions); connected-pages rewrite, awaiting final approval.
- **Extra sound:** "Alarms, Clock, Digital, Beeping 03" (`epidemic_sound:772e048f-c987-4d15-be8f-db866e33601d`), when the token reaches "escalate and page on-call", low. Download fresh per delivered video (licence rule).
- **Opening shot (saved, not used for now; scripts/shorts/openers/golden-path.mp4):** a golden road paves itself through stacks of tickets. Higgsfield canvas db60dd1d-fc53-45e7-a484-538021f4d054, node `36425da6-5ac6-49df-b858-ae865fc93989`, Seedance 2.5, 9:16, 5 s, 35 credits.
