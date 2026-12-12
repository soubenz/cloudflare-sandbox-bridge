# Script: the EU provider went down, where did the EU data go?

Idea 17 in [ideas.md](../ideas.md), Module 7 "Compliance and sovereignty". Built on the lab
`keep-eu-data-on-eu-routes` (brief, shipped `workspace/gateway/config.yaml`, reference
`solution/gateway/config.yaml`, `traffic.py`, `eu_outage.py`, the providers' `/log`). Vocabulary,
sources, the legal limits and the real output used on the monitor:
[eu-routes-vocabulary.md](eu-routes-vocabulary.md). Writing rules:
[../video-prompt.md](../video-prompt.md), [../channel-kit.md](../channel-kit.md); board rules:
[../shorts.md](../shorts.md) ("Studio", "Design rules").

Status: **draft, not approved.** The owner asked for research → narrative → draft in one run and
reviews the narrative and the draft together; nothing here is final until they validate the text.

## Facts and where they come from

| Fact | Source | Status |
|---|---|---|
| Data residency is a promise about where data is processed; a prompt carries the customer's text | prove lab, `sovereignty.what-is-data-sovereignty` | lab text |
| The promise in the story is the support team's own promise to EU customers | illustration (fictional team) | no legal claim (vocabulary doc §3) |
| LiteLLM sits in front of the providers; apps name an alias (`model_name`); the gateway picks a deployment | lab brief; LiteLLM routing docs | lab-real + sourced |
| `global-support` has deployments in eu, us, apac and fails over | shipped config; shot 4 | lab-real |
| `eu-data-only` got a second deployment on the US provider, weight 1 vs 5000, "for resiliency" | shipped config and its comment | lab-real |
| Healthy: 10 of 10 calls served by region eu | shot 1 | lab-real |
| EU down: 10 of 10 calls 200 OK, served by region us | shot 2 | lab-real |
| provider-eu refused 5 attempts (503); provider-us served 10 | provider `/log`s after shot 2 | lab-real |
| The gateway retried the refused calls on the US deployment, then (cooldown) sent the rest straight there | Jaeger traces, shot 2b; LiteLLM `num_retries`, `allowed_fails` | lab-real + sourced |
| The region field is a label the team wrote (custom `model_info`) | shipped config; prove lab `regions-routes` | lab text |
| Fix: delete the US deployment; one deployment leaves nowhere else to send a failed call | reference solution; lab hint 3 | lab-real |
| Fixed, EU down: 503 ×3 then 429 "No deployments available" ×7 | shot 3 | lab-real |
| "Fail closed" = refuse on failure; its opposite is the named weakness "failing open" | MITRE CWE-636 | sourced |
| Fixed, EU down: global-support still answers from apac and us | shot 4 | lab-real |
| Fixed, EU down: provider-us and provider-apac logs empty | shot 6 | lab-real |
| Cost: EU calls get an error during an outage; a second EU deployment keeps failover | reasoning from the fix | reasoning (board is an illustration) |

## Hook options

All three keep the same picture at 0 s: the question as the board title, a stick figure pointing at
a chip "eu-data-only" and a "200 OK" chip that turns into "200 OK · region us" on the first line.

- **A. The incident, plainly (recommended).** Title: "The EU provider went down. Where did the EU
  data go?" (the idea's own wording, with "provider" for "model" so the thing has one name). Voice:
  page 1 below. Names the topic (EU data, a provider outage) in words an engineer recognises, and
  the lab's real output answers it by page 6.
- **B. Searchable system-design question.** Kicker SYSTEM DESIGN. Title: "How do you keep EU data
  in the EU when an LLM fails over?" Voice: "How do you keep EU data in the EU when your LLM
  gateway fails over? It's a data residency question, and the easy answer leaks." (the last
  clause is close to a punchline; would need rewording).
- **C. Interview question.** Kicker INTERVIEW QUESTION. Title: "Your EU provider is down. Should
  the gateway fail over to the US?" Voice: "Your EU provider is down. Should the gateway fail over
  to the US? For EU-only data, no, and here's how a config quietly does it anyway." Plausible in
  platform interviews but not sourced to a real interview list, so the kicker would be a stretch.

## Video 1. The EU provider went down. Where did the EU data go?

- **id** `eu-routes` · **idea** a regional alias must not fail over out of its region: give it
  only in-region deployments so it fails closed, and prove it from the providers' own logs ·
  **running example** a support team's EU tickets through LiteLLM, the lab's two aliases and three
  providers · 6 scenes, 13 pages.
- **Colours** (channel kit): the alias names yellow; the EU deployment/provider blue (the one in use
  now); the fixed single-deployment route and the working refusals green; red only for failures
  (the provider that is down, the calls served by region us, the US log that served them, the
  error the app gets); everything else white chalk.
- Words in [brackets] are cues. **Real:** every terminal (vocabulary doc, shots 2, 3, 4, 6), the
  config lines on the card (shortened: `os.environ/` dropped), the numbers 5000:1, 5 refused, 10
  served. **Illustration:** the stick figure, the EU box and ticket, the gateway diagram, the log
  stacks (their numbers are real), the second EU deployment, the recap panels.

| # | SCENE / PAGE | ON SCREEN | VOICE | NOTE |
|---|---|---|---|---|
| 1 | **S1 The question** · Hook | at 0 s the title writing on and a stick figure pointing; [kept answering] a chip "200 OK"; [Where did the EU data go] the chip text becomes "200 OK · region us" and turns red; [data residency] the term written under the title | The EU provider went down and the gateway kept answering. Where did the EU data go? It's a data residency question, and any team with failover on an LLM gateway can hit it. | The chip is the lab's real result (shot 2), shown before it is explained. |
| 2 | S1 · Data residency | erase; [is a promise] a dashed box labelled "EU"; [EU customers] a "ticket" chip inside it; [Each prompt] an "LLM" node inside the box, arrow ticket → LLM labelled "prompt" and a packet riding it | Data residency is a promise about where data is processed. Say a support team promised EU customers their tickets are processed only in the EU. Each prompt carries a ticket, so the promise covers every LLM call. | Illustration. No legal claim: the promise is the team's (vocabulary doc §3). |
| 3 | **S2 Failover** · Gateway, alias, deployment | erase; "your app" at top; [LiteLLM] a gateway node "LiteLLM", app → LiteLLM; [an alias] a yellow chip "eu-data-only"; [a deployment] a blue node "provider-eu" with arrow from the alias | The calls go through LiteLLM, a gateway in front of the model providers. Apps ask for an alias, a model name the gateway owns, here EU-data-only, and the gateway picks a deployment, a real endpoint behind it. | Lab-real names. |
| 4 | S2 · Failover | erase; [global-support] a yellow chip; [the EU, the US and Asia-Pacific] three nodes eu, us, apac with arrows; [Retrying a failed call] eu turns red, a "call" packet rides to us; [failover] the term written | The other alias, global-support, carries general traffic and has deployments in the EU, the US and Asia-Pacific. Retrying a failed call on another deployment is called failover, and for that traffic it's what you want. | Shipped config (global-support's three deployments). |
| 5 | S2 · The copied deployment | erase; a card "config.yaml (excerpt)": the two `eu-data-only` entries, `api_base: REGIONAL_PROXY_EU_URL` / `weight: 5000` and `api_base: PROVIDER_US_URL` / `weight: 1`; [on the US provider] the US lines light yellow; [five thousand to one] the weight lines light | Then someone gave EU-data-only failover too, a second deployment on the US provider. It's weighted five thousand to one toward the EU, so the EU deployment still took every call, and the change looked harmless. | Real config, shortened. "Took every call": shot 1 (10 of 10). |
| 6 | **S3 The outage** · The leak | [goes down] the monitor: `python3 eu_outage.py on`; [ten calls] `python3 traffic.py eu-data-only`, ten lines; [served by region us] "region us" lit red on every line | In the lab, the EU provider goes down and ten calls go through EU-data-only. All ten return 200 OK, served by region us. The app sees no error, so nothing alerts. | Real output, shot 2. "Nothing alerts" is reasoning (no error reached the client). |
| 7 | S3 · The providers' logs | monitor closes, erase; "LiteLLM" at top; [The EU provider refused] a stack "provider-eu log · 5 refused" (red), dashed arrow; [moved the calls] arrow to a stack "provider-us log · 10 served" (red), a "call" packet rides it | Each provider keeps its own request log. The EU provider refused five attempts with a 503, so the gateway moved the calls to the US deployment, and the US provider served all ten. | Numbers real (provider `/log`s); traces agree (shot 2b). |
| 8 | **S4 The fix** · Delete the deployment | erase; the card again with the US entry and its `region: us` label; [only a label] the label line lit; [delete the US deployment] the US entry scribbled out; [one deployment, in the EU] a yellow "eu-data-only" chip → a green "provider-eu" node | The region field on each deployment is only a label the team wrote. The fix is to delete the US deployment, so EU-data-only has one deployment, in the EU, and nowhere else to send a failed call. | Reference solution; hint 3. |
| 9 | S4 · Fail closed | [Run the outage again] the monitor: `python3 traffic.py eu-data-only` against the fixed config, ten lines; [a 503] the 503 lines lit green; [a 429] the 429 lines lit green; [fails closed] the monitor closes: the term "fail closed", the alias chip, provider-eu red, and a struck-out arrow to a grey "provider-us" | Run the outage again and every call is refused, first with a 503, then a 429, no deployments available. The alias now fails closed, meaning that when its EU deployment is down, it refuses the call rather than answer from another region. | Real output, shot 3 (lines clipped on the phone). Green because refusing is the fixed behaviour. |
| 10 | S4 · The trade-off | erase; the alias chip and provider-eu (red); [get an error] a red "503" chip by "your app"; [a retry queue] a chip "retry queue"; [also in the EU] a second green node "provider-eu-2" with an arrow from the alias | That costs availability, because EU tickets get an error during the outage, so the app needs a plan for it, like a retry queue. To keep failover, add a second deployment that's also in the EU. | Reasoning; the second EU deployment is an illustration (the lab has one EU provider). |
| 11 | **S5 The proof** · Logs, not config | [global-support's failover] the monitor: `python3 traffic.py global-support`, served by apac and us (green); [read each provider's own log] `curl -s $PROVIDER_US_URL/log …` → `["us",[]]`; [zero eu-data-only calls] `… $PROVIDER_APAC_URL …` → `["apac",[]]`, lit green | The fix leaves global-support's failover alone. To prove where each call went, read each provider's own log rather than the config. During the outage, the US and Asia-Pacific logs recorded zero EU-data-only calls. | Real output, shots 4 and 6. |
| 12 | **S6 The recipe** · Recap | monitor closes, erase; three panels: 1 "EU deployments only" (eu-data-only → provider-eu); [fail closed] 2 "fail closed" (503); [read the provider logs] 3 "read the logs" (us: 0) | Keep a regional alias's deployments inside its region, let it fail closed when they're down, and read the provider logs to see where each call went. | Illustration of the recipe. |
| 13 | S6 · Call to action | erase; "Open the lab" and the lab's name | Open the lab, Keep EU data on EU routes, and try it against a real outage. | The only on-screen words the voice repeats: the lab's name. |

## Read-aloud check

- 431 spoken words, 13 pages. The stock voice at tempo 0.89 reads about 178 words a minute, so
  about 2:25 of voice; page breaks and scene pauses add about 15 s: about 2:40-2:50.
- Longest page: 9, 236 characters; none over 240.
- Terms, each glossed once on first use: data residency (2), LiteLLM / gateway, alias, deployment
  (3), failover (4), fail closed (9). Named without a gloss because they are numbers or names:
  503, 429, global-support, eu-data-only. "LLM gateway" and "failover" are named in the hook
  before their gloss, as the reindex hook named its term.
- One word per thing: *provider* (never "model" for the service; the idea's "EU model" became "EU
  provider"), *deployment*, *alias*, *failover* (never fallback or backup), *call* (never request
  or query), *log*, *ticket*.
- One question to the viewer, in the hook only.

## Self-review, line by line

| Page | Before | After | Why |
|---|---|---|---|
| 1 | "The EU model went down…" | "The EU provider went down…" | "model", "provider" and "deployment" for the same thing; provider is the service that went down. |
| 1 | "…any team that adds failover to an LLM gateway can run into it." | "…any team with failover on an LLM gateway can hit it." | Shorter; under the word budget. |
| 3 | "Apps ask for an alias, a model name the gateway owns…" | "…a model name the gateway owns, here eu-data-only…" | Page 5 used EU-data-only before it was introduced. |
| 4 | "The general alias, global-support, … for general traffic it's what you want." | "The other alias, global-support, carries general traffic … for that traffic…" | "general" twice. |
| 4 | "That's called failover." | "Retrying a failed call on another deployment is called failover…" | Owner rule: no "That's…" setups; the gloss sits in the normal sentence order. |
| 5 | "…so the EU still served every call" | "…so the EU deployment still took every call" | "the EU" alone was a fourth name for the deployment. |
| 7 | "…the gateway fell back to the US" | "…the gateway moved the calls to the US deployment" | In LiteLLM "fallback" means another model group; this was a retry in the same group. |
| 8 | "LiteLLM has no setting that pins an alias to a region." | "The region field on each deployment is only a label the team wrote." | The first is not true in general (LiteLLM documents region-based routing for some providers); the second is what the lab shows. |
| 8 | "…and the router never reads it." | (cut) | Not verified. |
| 9 | "…instead of answering from somewhere else" | "…rather than answer from another region" | Says what "else" is. |
| 10 | "The price is availability: …" | "That costs availability, because…" | Colon reveal. |
| 11 | (global-support on its own page) | folded into the proof page | Kept the video at 13 pages; the monitor shows it while the voice says it. |
| 12 | "So the recipe: …" | "Keep a regional alias's deployments inside its region, …" | "So" wasn't a cause, and a colon reveal. |

Checked and kept: no GDPR or other legal claim in the voice (vocabulary doc §3), no mirrored
contrasts, no fragments, no punchline endings (pages end on facts: "hit it", "every LLM call",
"nothing alerts", "served all ten", "another region", "also in the EU", "zero eu-data-only calls").

## Open questions for the owner

1. Hook: A recommended. It changes the idea's "EU model" to "EU provider" (one word per thing).
2. Should the video name a real provider's EU option (OpenAI's `eu.api.openai.com`, Azure Data
   Zones)? It would ground "data residency" in a product, at the cost of one more background page.
   Not in the draft.
3. A legal line ("In the EU, the GDPR sets conditions for sending personal data to other
   countries", Art. 44) is available and sourced; the draft leaves law out on purpose.
