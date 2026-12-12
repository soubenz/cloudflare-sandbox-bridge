# How engineers say it: vocabulary for the tracing video

Research for video 1 of [tracing-scripts.md](tracing-scripts.md), idea 15 in
[../ideas.md](../ideas.md): "Four services, three seconds. Which one took it? (What a trace is)".
Lab: `follow-one-request-through-the-stack` (Module 4, Observability and cost); the propagation
page draws on `see-one-request-across-every-service`.

Nothing here is approved. Researched 2026-12-11; every quote is linked under Sources.

## What the lab really does

- **One service runs, Jaeger v2.21.0** (`/opt/opalix/bin/jaeger --config jaeger/config.yaml`,
  in-memory storage, OTLP receiver on 4317/4318, UI and query API on 16686). The lab is
  `type: explore`: nothing is broken, nothing to send.
- **A root seed service, `pressure/seed_trace.py`**, sends one trace at boot over OTLP/HTTP with
  the real OpenTelemetry SDK. Four `TracerProvider`s play four services, `opalix-gateway`,
  `opalix-llm-worker`, `opalix-vector-store` and `opalix-cache`, and hand each span its parent's
  context in one process (the same API a `traceparent` header feeds across a real hop). The
  durations are real `time.sleep`s, so every seed has slightly different numbers.
- **The trace, six spans:** `handle_support_request` (gateway, root, `POST /v1/support/respond`)
  with four children: `auth.verify_session` (gateway, ~12 ms), `litellm.completion` (llm-worker,
  ~1.1 s, carries `gen_ai.request.model gpt-4o-mini` and `gen_ai.usage.*` token counts),
  `vector_db.query` (vector-store, ~100 ms) and `cache.set` (cache, ~6 ms); and one grandchild,
  `cache.get` (cache, ~20 ms), a child of `vector_db.query` (the embedding-cache check).
- **Order in time:** auth, then the model call, then the vector store query, then the cache
  write. The seed's comment: the gateway "asks the LLM for an answer, pulls supporting KB
  citations from the vector store". So in this trace retrieval runs *after* the model call (it
  fetches citations), not before it as in a classic RAG path. The video never says which runs
  first; it shows the real waterfall.
- **The three questions** (`learn/questions.yaml`, graded by `answers-match-the-trace`): the
  longest span below the root (`litellm.completion`), the total tokens over every model-call span
  (755), and the direct parent of `cache.get` (`vector_db.query`). The video shows the first and
  the nesting of the third (they are the idea of a trace), and leaves the token count to the lab.
- **Lab 2 (`see-one-request-across-every-service`)** runs three Flask services
  (gateway → worker → storage) with `opentelemetry-instrumentation-flask`/`-requests`; the
  gateway's outbound call carries a real W3C `traceparent` header injected by the
  instrumentation (nothing writes it by hand).

## How we ran it (2026-12-11)

- Jaeger v2.21.0, the official linux-amd64 tarball from the GitHub release
  (`jaeger-2.21.0-linux-amd64.tar.gz`, SHA-256 `f5741318…bfc7a5a`; the release's checksum file
  name could not be found, so it was not cross-checked), started with the lab's own
  `workspace/jaeger/config.yaml` (`JAEGER_BASE_PATH` empty).
- Python 3.11 venv with the versions lab 2's manifest pins: opentelemetry-api/sdk 1.45.0,
  opentelemetry-exporter-otlp-proto-http 1.45.0, opentelemetry-instrumentation-flask/-requests
  0.66b0, Flask 3.1.3, requests 2.34.2.
- `python3 -B pressure/seed_trace.py` (the lab's file, unchanged) with
  `OTLP_HTTP_ENDPOINT=http://127.0.0.1:4318/v1/traces`.
- The trace fetched from Jaeger's own v3 query API:
  `curl -s http://127.0.0.1:16686/api/v3/traces/9a03b44dbfb0d646dfba997e7947d948 > trace.json`.
- Lab 2's gateway (`services/gateway.py`, unchanged) started with `WORKER_URL` pointed at a
  `nc -l -p 5002` listener, so the raw HTTP request it sends to the next service is printed.

## Real output (verbatim)

Seed script:

```
seeded 1 trace, 6 spans across 4 services, trace_id=9a03b44dbfb0d646dfba997e7947d948
```

Every span carries the same trace id (monitor 1):

```
$ jq -r '..|.spans?[]?|"\(.traceId[:8]) \(.name)"' trace.json
9a03b44d auth.verify_session
9a03b44d litellm.completion
9a03b44d cache.get
9a03b44d vector_db.query
9a03b44d cache.set
9a03b44d handle_support_request
```

The header the gateway sends to the next service (monitor 2, lab 2's gateway, a different
request from the trace above):

```
$ nc -l -p 5002
POST /process HTTP/1.1
Host: 127.0.0.1:5002
User-Agent: python-requests/2.34.2
Accept-Encoding: gzip, deflate
Accept: */*
Connection: keep-alive
Content-Length: 20
Content-Type: application/json
traceparent: 00-8b0475d60fdc7a3097991618b0f6f242-a4ea8ad8c46569b9-03

{"job_id": "test-1"}
```

`03` is two flags: sampled (0x01) and random trace id (0x02, Trace Context Level 2). The video
does not explain the flags.

Span id, parent span id, name (monitor 3):

```
$ jq -r '[..|.spans?[]?]|sort_by(.startTimeUnixNano)[]|"\(.spanId[:4]) \(.parentSpanId[:4]//"----") \(.name)"' trace.json
a6e4 ---- handle_support_request
ac19 a6e4 auth.verify_session
24b3 a6e4 litellm.completion
5c7f a6e4 vector_db.query
6092 5c7f cache.get
def0 a6e4 cache.set
```

Durations, longest first (monitor 4):

```
$ jq -r '..|.spans?[]?|"\((.endTimeUnixNano|tonumber)-(.startTimeUnixNano|tonumber)|./1e6|floor) ms \(.name)"' trace.json | sort -rn
1234 ms handle_support_request
1102 ms litellm.completion
101 ms vector_db.query
20 ms cache.get
14 ms auth.verify_session
6 ms cache.set
```

Offsets for the drawn waterfall (fraction of the root's 1,234.6 ms, from the same file):
auth 0-0.012, model call 0.013-0.906, vector store query 0.907-0.990, cache lookup
0.934-0.952, cache write 0.990-0.996. The model call is 89 % of the request; the vector store
query, cache lookup included, 8 %.

## How we measured "what people say"

Whole-word, case-insensitive counts over the Changelog transcript archive
([thechangelog/transcripts][cl-repo], 158 MB of Markdown, same method as
[reindex-vocabulary.md](reindex-vocabulary.md)):

| Term | Spoken count |
|---|---|
| "OpenTelemetry" vs "OTel" | 177 vs 72 |
| "distributed tracing" | 74 |
| "trace ID" vs "span ID" | 19 vs 4 |
| "context propagation" vs "propagate the context" | 12 vs 2 |
| "critical path" | 36 (mostly outside tracing) |
| "traceparent", "parent span", "root span" | 0, 0, 0 (written words; nobody says them on air) |
| "OTLP" | 3 |

So aloud: *OpenTelemetry* (in full on first use), *trace*, *span*, *trace ID*, *context
propagation*. *Parent span* and *root span* are the docs' words (OpenTelemetry, Jaeger, the
lab), so they are said once with a gloss. *Traceparent* is the header's name; it is on screen in
the real capture, and said once.

## 1. Glossary: the word to use for each concept

| Concept | Say | Gloss on first use | Avoid, and why |
|---|---|---|---|
| The whole practice | **distributed trace** (hook), then **trace** | "the record of one request across every service it touched" (lab concept `otel.what-is-tracing`); OpenTelemetry: "Traces give us the big picture of what happens when a request is made to an application" [otel-traces] | "request log", "call graph", "APM" (vendor word) |
| One timed step | **span** | "one timed piece of work, like a model call or a cache lookup, with a name, a start, a duration and attributes" (Jaeger: "a logical unit of work that has an operation name, the start time of the operation, and the duration" [jaeger-terms]) | "step", "hop", "segment" (X-Ray's word) as synonyms |
| The shared id | **trace id** | "the first service to see the request creates it, and every span carries it" | "request id", "correlation id" (different things in logs) |
| Labels on a span | **attributes** | "labels such as the model's name" | "tags" (Jaeger's UI word; the lab mentions it, the video doesn't) |
| Who started a span | **parent** / **parent span** | "the span that was running when it started" (lab concept; OpenTelemetry: "Parent span ID (empty for root spans)" [otel-traces]) | "caller" for the span (the caller is a service) |
| The first span | **root** | "the first span, which has no parent" | "top span", "main span" |
| Passing the id on | **context propagation** | "passing the trace id and the calling span's id to the next service"; OpenTelemetry: "Propagation is the mechanism that moves context between services and processes" [otel-prop] | "forwarding", "threading" |
| The HTTP header | **traceparent** | "a header with the trace id and the id of the calling span" (W3C: "identifies the incoming request in a tracing system"; parent-id is "the ID of this request as known by the caller" [w3c]) | spelling the four fields aloud |
| The library | **OpenTelemetry** | "the open-source tracing toolkit in each service" | "OTel" aloud before the full name |
| The viewer | **Jaeger** | "the tracing backend in this lab" | "dashboard" |
| The picture | **waterfall** | "each row a span under its parent, each bar starting when its span started and as wide as it ran" (lab concept `otel.traces-and-spans`) | "Gantt chart", "flame graph" (a profiler's picture, aggregated) |
| The four parts | **gateway**, **LLM worker**, **vector store**, **cache** (the lab's service names), and the spans **model call**, **vector store query**, **cache lookup**, **cache write** | | "vector database" here: the lab's service is `opalix-vector-store`, and the board shows that name; one word per thing |

## 2. Phrasings worth borrowing

- "you'll watch in these chunks that we call spans, you'll watch it move through each server
  that it's going to interact with, and you can get an idea of how long does each span take"
  (Maggie Johnson-Pint, JS Party 250 [jsp-250]). The plain picture of a trace.
- "A trace consists of many small spans … And then you get this nice tree diagram" (JS Party 297
  [jsp-297]). Tree, said plainly.
- "you need to correctly propagate the context, the trace ID" (Ship It 12 [shipit-12]). Context
  propagation glossed by the trace id, as the video does.
- "a single trace ID that is piped through all of our services" (Ship It 57 [shipit-57]).
- "you get to a span in your distributed trace where there's a slow request … it's the last leaf
  span" (Go Time 310 [gotime-310]). Reading a trace means finding the slow span below the root.
- Lab concept: "A span's duration includes everything nested inside it. The span for the whole
  request is always the widest, because it contains all the others. To find where time went,
  look below it." The video's page 9 says this.

## 3. Topic-specific do and don't

- **Don't say the logs are wrong.** Each log is right about its own service; what's missing is
  something that ties the lines to one request (lab concept, quiz `q-tracing-why`).
- **Don't call the root the slow span.** It is the widest because it contains the others.
- **Don't promise a cause for the slow model call.** The trace shows *where* the time went; why
  the model took 1.1 s isn't in the lab (the seed sleeps). The video stops at "where" and the
  arithmetic (retrieval can save at most a tenth of a second).
- **Don't say retrieval runs before the model** in this trace; it runs after (citations).
- **Don't read hex aloud.** The monitor shows the ids; the voice says "the same trace id".
- **Show the token counts' names, not the answer.** The lab asks for the total (755).

## 4. Claims not verified

- That OpenTelemetry instrumentation adds `traceparent` by default: OpenTelemetry's docs say "The
  default propagator uses the headers specified by the W3C TraceContext specification" [otel-prop],
  and the lab-2 capture shows it. Verified.
- Jaeger's release checksum file: not found under the names tried; the tarball's SHA-256 is
  recorded above.
- Nothing in the video depends on an unsourced number; all durations are the capture above.

## Sources

- [otel-traces]: https://opentelemetry.io/docs/concepts/signals/traces/ ("A span represents a unit
  of work or operation."; "Parent span ID (empty for root spans)"; "Context Propagation is the
  core concept that enables Distributed Tracing.")
- [otel-prop]: https://opentelemetry.io/docs/concepts/context-propagation/
- [w3c]: https://www.w3.org/TR/trace-context/ (traceparent: version, trace-id, parent-id,
  trace-flags; example `00-0af7651916cd43dd8448eb211c80319c-b7ad6b7169203331-01`)
- [w3c-2]: https://www.w3.org/TR/trace-context-2/ (the random-trace-id flag, 0x02)
- [jaeger-terms]: https://www.jaegertracing.io/docs/2.21/terminology/ ("A trace represents the
  data or execution path through the system.")
- [cl-repo]: https://github.com/thechangelog/transcripts
- [jsp-250]: https://github.com/thechangelog/transcripts/blob/master/jsparty/js-party-250.md
- [jsp-297]: https://github.com/thechangelog/transcripts/blob/master/jsparty/js-party-297.md
- [shipit-12]: https://github.com/thechangelog/transcripts/blob/master/shipit/ship-it-12.md
- [shipit-57]: https://github.com/thechangelog/transcripts/blob/master/shipit/ship-it-57.md
- [gotime-310]: https://github.com/thechangelog/transcripts/blob/master/gotime/go-time-310.md
- Lab files: `labs/follow-one-request-through-the-stack/{brief.md,manifest.yaml,pressure/seed_trace.py,learn/}`,
  `labs/see-one-request-across-every-service/{brief.md,workspace/services/gateway.py}`.
