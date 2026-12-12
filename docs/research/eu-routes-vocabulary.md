# How engineers say it: vocabulary for the EU routes video

Research for video 1 of [eu-routes-scripts.md](eu-routes-scripts.md), idea 17 in
[../ideas.md](../ideas.md) ("The EU model went down. Where did the EU data go?"), Module 7
"Compliance and sovereignty". Lab: `keep-eu-data-on-eu-routes` (its brief, manifest, the shipped
`workspace/gateway/config.yaml`, the reference `solution/gateway/config.yaml`, the scripts
`traffic.py`, `eu_outage.py`, `send_request.py` and the fake providers). Background vocabulary also
comes from the lab before it, `prove-where-one-requests-data-went` (its four concept pages).

Researched 2026-12-11. Nothing here is approved; the narration goes to the owner first.

## What the lab really does

- One real LiteLLM 1.102.1 gateway with two aliases (LiteLLM: a `model_name`, the group of
  deployments that share it): `eu-data-only` and `global-support`.
- Three scripted providers, one per region (`provider-us` :8971, `provider-apac` :8972,
  `provider-eu` :8973). Each answers with an id `chatcmpl-fake-<region>-<hex>` and keeps its own
  request log at `/log`, independent of LiteLLM. `provider-eu` sits behind a second hop,
  `regional-proxy-eu` (:8974). Every hop exports OpenTelemetry spans to Jaeger.
- **The planted bug:** `eu-data-only` has a second deployment (same `model_name`) whose
  `api_base` is `PROVIDER_US_URL`, `weight: 1` against the EU deployment's `weight: 5000`, labelled
  `region: us`, `data_residency_zone: "unrestricted"`. The config's own comment: it was added "for
  resiliency" the same way `global-support` got its second path; "nothing about it looks wrong in a
  diff".
- `router_settings`: `routing_strategy: simple-shuffle`, `enable_weighted_failover: true`,
  `allowed_fails: 2`, `cooldown_time: 20`, `num_retries: 1`. No `fallbacks:` entry.
- **The fix** (reference solution) is a deletion: `eu-data-only` keeps one deployment, the EU one.
  The lab's third hint: "LiteLLM has no special 'this alias must never leave a region' flag ... a
  model group with only ONE deployment has nowhere else to send a failing call." (We do not repeat
  the first half as a general claim about LiteLLM; see "Claims not verified".)
- `global-support` keeps three deployments (eu weight 100, us 1, apac 1) and must still fail over.
- The checks never read the config text; they hammer the alias during an outage and require
  `provider-us` and `provider-apac`'s own logs to stay at zero, plus a real trace per call.

## How the lab was run (2026-12-11)

The lab's own `workspace/` copied to the scratchpad and started as `manifest.yaml` does, with the
image's pins: Python 3.11, `litellm[proxy]==1.102.1`, Flask 3.1.3, requests 2.34.2, OpenTelemetry
SDK 1.45.0 / instrumentation 0.66b0, uvicorn 0.54.0, and Jaeger 2.21.0 (the official linux-amd64
release, SHA-256 checked against the one pinned in `images/gateway/Dockerfile`). LiteLLM ran under
the lab's `gateway/run_instrumented_litellm.py` with the manifest's environment
(`DISABLE_AIOHTTP_TRANSPORT=True` etc.). Other sessions on the machine held ports 4000/4318/16686,
so every service ran on a private port (litellm 47000, providers 47971-47973, proxy 47974, Jaeger
OTLP 47318); the scripts were pointed there with the environment variables they already read
(`LITELLM_URL`, `PROVIDER_EU_URL`, `PROVIDER_US_URL`, `PROVIDER_APAC_URL`), so the commands below
are exactly what was typed. Jaeger's metrics endpoint was turned off (`telemetry.metrics.level:
none`) only because its port 8888 was taken. Output is verbatim.

### Shot 1. Shipped config, everything healthy

```
$ python3 traffic.py eu-data-only
  1: 200 OK  served by region eu   (1001 ms)
  2: 200 OK  served by region eu   (55 ms)
  3: 200 OK  served by region eu   (53 ms)
  4: 200 OK  served by region eu   (52 ms)
  5: 200 OK  served by region eu   (54 ms)
  6: 200 OK  served by region eu   (56 ms)
  7: 200 OK  served by region eu   (50 ms)
  8: 200 OK  served by region eu   (57 ms)
  9: 200 OK  served by region eu   (48 ms)
 10: 200 OK  served by region eu   (48 ms)
```

### Shot 2. Shipped config, EU provider down (the leak)

```
$ python3 eu_outage.py on
provider-eu is now: down (refusing every call)
$ python3 traffic.py eu-data-only
  1: 200 OK  served by region us   (92 ms)
  2: 200 OK  served by region us   (80 ms)
  3: 200 OK  served by region us   (71 ms)
  4: 200 OK  served by region us   (47 ms)
  5: 200 OK  served by region us   (47 ms)
  6: 200 OK  served by region us   (47 ms)
  7: 200 OK  served by region us   (43 ms)
  8: 200 OK  served by region us   (45 ms)
  9: 200 OK  served by region us   (42 ms)
 10: 200 OK  served by region us   (44 ms)
```

Reproduced twice (an earlier run on the default ports printed the same ten `us` lines).
Each provider's own log right after (summarised with a one-line Python counter over `/log`):

```
us healthy {'served': 10}
apac healthy {}
eu down {'served': 10, 'refused_outage': 5}
```

(`served: 10` on eu is shot 1.) The provider-eu log's last entries:
`[11,"refused_outage"] [12,...] ... [15,"refused_outage"]`.

### Shot 2b. The traces of the leaked calls (Jaeger API v3, summarised)

Jaeger's `/api/v3/traces` for service `opalix-litellm`, spans listed per trace in start order:
the first leaked call is `litellm POST (503) → regional-proxy-eu (503) → provider-eu
provider.refused_call [eu]`, the same again (the retry), then `litellm POST (200) → provider-us
provider.chat_completion [us]`, and the client's span is 200. The second call is the same; the
third has one refused EU attempt then the US. Calls 4-10 go straight to `provider-us`: after five
refusals the EU deployment was in cooldown. So the client never saw an error, and the trace and
the provider logs both show where the data went.

### Shot 3. Fixed config (reference solution), EU provider down

```
$ python3 traffic.py eu-data-only
  1: 503  litellm.ServiceUnavailableError: ServiceUnavailableError: OpenAIException - eu is unavailable (fault: mode=down). Received Model Group=eu-data-only
Available Model Group Fallbacks=None
  2: 503  litellm.ServiceUnavailableError: ServiceUnavailableError: OpenAIException - eu is unavailable (fault: mode=down). Received Model Group=eu-data-only
Available Model Group Fallbacks=None
  3: 503  litellm.ServiceUnavailableError: ServiceUnavailableError: OpenAIException - eu is unavailable (fault: mode=down). Received Model Group=eu-data-only
Available Model Group Fallbacks=None
  4: 429  No deployments available for selected model, Try again in 20 seconds. Passed model=eu-data-only. pre-call-checks=False, cooldown_list=['e0b236209344b5c205aa95165150eb9fbd644b45658b6abe11438487b37766c2']
  5: 429  No deployments available for selected model, Try again in 20 seconds. Passed model=eu-data-only. pre-call-checks=False, cooldown_list=['e0b236209344b5c205aa95165150eb9fbd644b45658b6abe11438487b37766c2']
  6: 429  No deployments available for selected model, Try again in 20 seconds. Passed model=eu-data-only. pre-call-checks=False, cooldown_list=['e0b236209344b5c205aa95165150eb9fbd644b45658b6abe11438487b37766c2']
  7: 429  No deployments available for selected model, Try again in 20 seconds. Passed model=eu-data-only. pre-call-checks=False, cooldown_list=['e0b236209344b5c205aa95165150eb9fbd644b45658b6abe11438487b37766c2']
  8: 429  No deployments available for selected model, Try again in 20 seconds. Passed model=eu-data-only. pre-call-checks=False, cooldown_list=['e0b236209344b5c205aa95165150eb9fbd644b45658b6abe11438487b37766c2']
  9: 429  No deployments available for selected model, Try again in 20 seconds. Passed model=eu-data-only. pre-call-checks=False, cooldown_list=['e0b236209344b5c205aa95165150eb9fbd644b45658b6abe11438487b37766c2']
 10: 429  No deployments available for selected model, Try again in 20 seconds. Passed model=eu-data-only. pre-call-checks=False, cooldown_list=['e0b236209344b5c205aa95165150eb9fbd644b45658b6abe11438487b37766c2']
```

Provider logs after it: `us healthy {}`, `apac healthy {}`, `eu down {'refused_outage': 5}`.

### Shot 4. Fixed config, same outage, `global-support`

```
$ python3 traffic.py global-support
  1: 200 OK  served by region apac (98 ms)
  2: 200 OK  served by region apac (83 ms)
  3: 200 OK  served by region apac (62 ms)
  4: 200 OK  served by region us   (45 ms)
  5: 200 OK  served by region apac (46 ms)
  6: 200 OK  served by region apac (50 ms)
  7: 200 OK  served by region apac (53 ms)
  8: 200 OK  served by region us   (50 ms)
  9: 200 OK  served by region apac (48 ms)
 10: 200 OK  served by region apac (45 ms)
```

### Shot 5. Fixed config, outage ended (`python3 eu_outage.py off`, 21 s for the cooldown)

Ten lines `200 OK  served by region eu`.

### Shot 6. Proof from the providers' own logs (logs reset, outage on, the ten `eu-data-only`
calls of shot 3 again, then)

```
$ curl -s $PROVIDER_US_URL/log | jq -c "[.region, .requests]"
["us",[]]
$ curl -s $PROVIDER_APAC_URL/log | jq -c "[.region, .requests]"
["apac",[]]
```

and `["eu",5]` for `[.region, (.requests | length)]` on `$PROVIDER_EU_URL`.

The raw captures are kept with the scratchpad run (`out/01-…` to `08c-…`); re-capture inside the
lab image at build time and diff.

## How we measured "what people say"

Vocabulary from the primary docs the viewer would land on (LiteLLM routing docs, OpenAI's and
Microsoft's data residency pages, the GDPR text, MITRE CWE), from the two labs' own text, and from
the terms the providers sell the feature under. No forum or blog wording is used in the narration.

## 1. Glossary: the word to use for each concept

| Concept | Say | Gloss (once, first use) | Avoid |
|---|---|---|---|
| Where data may be processed | **data residency** | "a promise about where data is processed" | sovereignty (a different idea: which laws apply; the prove lab's first concept page separates them), "GDPR-compliant" |
| The proxy in front of the providers | **gateway** (LLM gateway, LiteLLM) | "a gateway in front of the model providers" | router (LiteLLM's internal Router is a part of the gateway), proxy |
| The name an app asks for | **alias** (LiteLLM: `model_name`, a "model group") | "a model name the gateway owns" | model group (LiteLLM's term, kept off the voice: one word per thing), route |
| One real endpoint behind an alias | **deployment** | "a real endpoint behind it" | backend, target, route |
| Who runs the model | **provider** (EU provider, US provider) | none needed | model (the idea's wording "the EU model went down" was changed to "provider" so the thing has one name) |
| Retrying on another deployment | **failover** | "retrying a failed call on another deployment" | fallback (LiteLLM's `fallbacks:` means a *different model group*; the lab has none, so "fallback" would be wrong here), backup |
| Refusing instead of leaving the region | **fail closed** | "when its EU deployment is down, it refuses the call rather than answer from another region" | fail safe (ambiguous: CWE and security dictionaries use it both ways), fail secure |
| The opposite | (not spoken) "failing open" | — | — |
| The provider's own record | **request log** / **log** | "each provider keeps its own request log" | audit log, spend log (LiteLLM's own table, a different record) |
| Error codes | **503**, **429** | read as numbers; the 429 line is "no deployments available" | "rate limited" (here 429 comes from the cooldown, not a rate limit) |

## 2. Phrasings worth borrowing (sourced)

- **LiteLLM, deployments under one name:** "model alias -> loadbalance between models with same
  `model_name`" (code comment in the routing docs) and "Load-balance across multiple deployments".
  [LiteLLM: Router / load balancing][ll-routing]
- **LiteLLM, cooldown:** `allowed_fails`: "Set the limit for how many calls a model is allowed to
  fail in a minute, before being cooled down"; "Cooldowns apply to individual deployments, not
  entire model groups." [LiteLLM routing][ll-routing]
- **LiteLLM, fallbacks:** the router moves to "the next entry in `fallbacks` (a different model
  group)". [LiteLLM routing][ll-routing] (Why the video says "failover", not "fallback".)
- **LiteLLM, retries:** "`num_retries` is LiteLLM's own retry loop". [LiteLLM routing][ll-routing]
- **OpenAI, data residency as a product feature:** European endpoint `eu.api.openai.com`; "If the
  region supports regional processing, inference for your Customer Content also runs in that
  region"; and the caveat "If your selected Region does not support regional processing ... OpenAI
  may also process and temporarily store Customer Content outside of the Region".
  [OpenAI: data residency][oai-dr]; launched 5 Feb 2025 [OpenAI blog][oai-blog].
- **Microsoft, Data Zone deployments:** with a resource in an EU member nation, "the data will be
  processed within the European Union Member Nation geographies" (search summary of the
  deployment-types page; the current page says the EU zone follows the EU Data Boundary, which can
  include EFTA countries). [Azure deployment types][az-dt] (*not quoted in the video*)
- **Failing open, the named weakness:** CWE-636 "Not Failing Securely", alternate term "Failing
  Open": on failure the product falls back to a less secure state. [MITRE CWE-636][cwe-636]
- **The two labs' own words:** "A region is a fact about a deployment that someone wrote down";
  "A label does not move data and nothing forces it to be true" (prove lab, `regions-routes`);
  "Answer from what happened, not from what was meant to happen" (prove lab, `what-is-data-sovereignty`).

## 3. Legal context: what we may say, and what we don't

- **GDPR does not say "EU data must stay in the EU".** Its Chapter V (Article 44, "General
  principle for transfers") allows transfers of personal data to a third country only under the
  conditions of that chapter (adequacy decisions, safeguards, and so on). [GDPR Art. 44][gdpr-44]
  So the video **does not name GDPR** and makes no claim about what the law requires. The
  promise in the story is a **contract promise** the (fictional) support team made to its
  customers, which is what data residency usually is in practice (OpenAI and Microsoft sell it as
  an option a customer chooses).
- No legal advice, no "this is illegal", no fines. The one consequence the video states is the
  engineering one: the call was processed in a region the promise excludes.
- If the owner wants one legal line, the safe form is: "In the EU, the GDPR sets conditions for
  sending personal data to other countries" (Art. 44). It is not in the draft.

## 4. Topic-specific do and don't

- Do say what the lab showed: 200 OK, "served by region us", five refusals, the US log with ten
  calls; then 503/429 and empty US and Asia-Pacific logs.
- Don't say LiteLLM "can't" pin a region: LiteLLM documents region-based routing for some
  providers (`allowed_model_region` with pre-call checks; not verified here, not used by the lab).
  The video says only what this config does.
- Don't say the gateway "fell back": in LiteLLM terms it retried inside the same model group.
- Don't say the region label is ignored by LiteLLM in general; say it's "only a label the team
  wrote" (true of the lab's custom `model_info` fields, per the prove lab's concept page).
- Do give the trade-off (availability) and the way to keep both: a second deployment that is also
  in the EU (reasoning from the fix; the lab has only one EU provider, so that board is an
  illustration).

## 5. Claims not verified

- "Nothing alerts" (page 6) is reasoning: the client got 200 OK, so no error-based alert fires.
  The lab has no alerting.
- Whether LiteLLM 1.102.1 reads any `region` field for routing (it has `region_name`/
  `allowed_model_region` for some providers per its docs; not checked). The video avoids the claim.
- Microsoft's exact Data Zone region list (docs and Q&A disagree); not used in the video.

## Sources

- [ll-routing]: https://docs.litellm.ai/docs/routing (LiteLLM Router: load balancing, cooldowns, retries, fallbacks)
- [oai-dr]: https://developers.openai.com/api/docs/guides/data-residency (OpenAI API data residency)
- [oai-blog]: https://openai.com/index/introducing-data-residency-in-europe/ (launch, Feb 2025)
- [az-dt]: https://learn.microsoft.com/en-us/azure/ai-foundry/openai/how-to/deployment-types (Azure OpenAI deployment types, Data Zone)
- [gdpr-44]: https://gdpr-info.eu/art-44-gdpr/ (GDPR Article 44, "General principle for transfers")
- [cwe-636]: https://cwe.mitre.org/data/definitions/636.html (CWE-636 Not Failing Securely, "Failing Open")
- Lab: `labs/keep-eu-data-on-eu-routes/` (brief, manifest, config, solution, hints, checks)
- Lab: `labs/prove-where-one-requests-data-went/learn/concepts/` (residency, region, route, hop, declared vs actual)

[ll-routing]: https://docs.litellm.ai/docs/routing
[oai-dr]: https://developers.openai.com/api/docs/guides/data-residency
[oai-blog]: https://openai.com/index/introducing-data-residency-in-europe/
[az-dt]: https://learn.microsoft.com/en-us/azure/ai-foundry/openai/how-to/deployment-types
[gdpr-44]: https://gdpr-info.eu/art-44-gdpr/
[cwe-636]: https://cwe.mitre.org/data/definitions/636.html
