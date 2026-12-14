# Script: what a trace is, and where one request's time went

Idea 15 in [ideas.md](../ideas.md): "Four services, three seconds. Which one took it? (What a trace
is)". Built on the lab `follow-one-request-through-the-stack` (Module 4, Observability and cost):
its brief, the shipped `pressure/seed_trace.py`, its Jaeger config and its learn content. The
propagation page uses a real capture from `see-one-request-across-every-service`. Research and
every real output: [tracing-vocabulary.md](tracing-vocabulary.md).

Status: **draft, not yet approved by the owner** (the owner asked for narrative and draft
together). Short: `labs/follow-one-request-through-the-stack/learn/short.yaml`.

## What the lab does and doesn't do (read before changing a line)

- The lab's trace is real OpenTelemetry output in a real Jaeger v2.21.0, but the four services
  are played by one seed script and the durations are `time.sleep`s. The video calls them four
  services, as the lab does, and never claims they ran on separate machines.
- The idea's title says three seconds; the lab's real trace takes **1.2 s** (1,234 ms in our
  capture). The video uses the real number.
- In this trace the vector store query runs **after** the model call (it fetches citations).
  The video never says retrieval comes first.
- The lab asks three questions: the longest span (the video answers it, it is the idea), the
  total tokens (the video leaves it to the lab and shows only the attribute names), and the
  parent of `cache.get` (the video shows it as its example of nesting, the lab still has the
  reader find it in Jaeger's UI).
- Lab 1 hands the trace context from span to span inside one process; it has no HTTP hop. The
  `traceparent` capture on page 5 is lab 2's gateway calling its next service, a different
  request (the monitor's title says so).

## Facts and where they come from

| Fact | Source | Status |
|---|---|---|
| Four services: `opalix-gateway`, `opalix-llm-worker`, `opalix-vector-store`, `opalix-cache`; six spans | brief, seed script, Jaeger `/api/v3/services` | lab-real |
| The request took 1,234 ms; the model call (`litellm.completion`) 1,102 ms; the vector store query 101 ms with the cache lookup (20 ms) inside it; auth 14 ms; cache write 6 ms | Jaeger v3 API, run 2026-12-11 | lab-real (each seed differs by a few ms) |
| Every span carries the same trace id | the jq listing (monitor 1); OpenTelemetry "The Trace ID representing the trace that the span is a part of" | lab-real + docs |
| Each log line says ok and nothing ties them to one request | lab concept `otel.what-is-tracing`, story ("Every line said the request went fine") | lab's own framing (the logs are an illustration) |
| A span: a name, a start, a duration, attributes | OpenTelemetry and Jaeger docs; lab concept `otel.traces-and-spans` | docs |
| Over HTTP, OpenTelemetry's instrumentation adds a `traceparent` header with the trace id and the calling span's id | W3C Trace Context; OpenTelemetry "The default propagator uses the headers specified by the W3C TraceContext specification"; lab 2 capture | docs + lab-real |
| Every span records its parent; the root has none | OpenTelemetry "Parent span ID (empty for root spans)"; the jq listing (monitor 3) | docs + lab-real |
| `cache.get`'s parent is `vector_db.query`, whose parent is `handle_support_request` | monitor 3 | lab-real |
| Jaeger draws the tree as a waterfall; a parent's duration includes its children | lab concept `otel.traces-and-spans` | lab |
| The model call carries `gen_ai.usage.*` token counts | seed script, Jaeger tags | lab-real |

## Hook options

The owner picked the title on 2026-12-11: **"What is distributed tracing? Find the slow step in an
AI request"**. It is the board title at 0 s, and the hook narration is built on it. Pages 2-13 are
the same for every option. On screen at 0 s: the kicker, the title, a stick figure, and the four
services as a list that fills in within the first second, then "1.2 s".

- **A. The owner's title, named plainly (recommended, used below).** Kicker OBSERVABILITY. Title:
  the owner's. Voice: "What is distributed tracing? It's how you find the slow step in a request
  that crosses several services. Here a question to a support assistant took 1.2 seconds across
  four of them." The topic is the first sentence, the lab's real number and services come in the
  next breath, and "step" is tied to "span" on page 3 ("one step of the request").
- **B. The title, then the gap.** Same title. Voice: "What is distributed tracing? Say a question
  to a support assistant goes through four services and takes 1.2 seconds. Which one took the
  time?" A sharper gap, but it is a second question to the viewer right after the hook question.
- **C. The title as an interview question.** Kicker INTERVIEW QUESTION. Same title. Voice: "What
  is distributed tracing, and how does it find the slow step? Here a question to a support
  assistant took 1.2 seconds across four services." "INTERVIEW QUESTION" fits (the trace/span
  question is a common one), but the first sentence runs long.

(Before the owner's title the working hook was the idea's own wording, "Four services, 1.2
seconds. Which one took it?"; it is kept here only as history.)

## Video 1. What is distributed tracing? Find the slow step in an AI request

- **id** `distributed-tracing` · **idea** a trace is every span that shares one trace id; parent
  ids build the spans into a tree; the widest bar below the root shows where the time went ·
  **running example** the lab's one support request through a gateway, an LLM worker, a vector
  store and a cache · 6 scenes, 13 pages.
- **Colours** (channel kit): the trace id and span ids yellow (names and pointers), in chalk and
  in the monitor highlights; the model call, once it is found, yellow too (a pointer: "here");
  green only for the seed's "6 spans across 4 services" (it works); no red (nothing fails in this video); everything else
  white chalk, what is not the point grey.
- Words in [brackets] are the cue. **Real**: all five monitors (vocabulary doc, "Real output"),
  the span names, ids and durations on the boards, the waterfall's proportions, the attribute
  names. **Illustration**: the stick figure, the four log lines, the arrows of the parent chain,
  the bars on page 10 (drawn to scale from the real durations), the recap panels.

| # | SCENE / PAGE | ON SCREEN | VOICE | NOTE |
|---|---|---|---|---|
| 1 | **S1 The question** · Hook | at 0 s kicker OBSERVABILITY, the owner's title, a stick figure; [the slow step] a list of four chips: gateway, LLM worker, vector store, cache; [1.2 seconds] "1.2 s" written by the figure | What is distributed tracing? It's how you find the slow step in a request that crosses several services. Here a question to a support assistant took 1.2 seconds across four of them. | 1.2 s and the four services: lab-real. |
| 2 | S1 · Four logs | erase; [It passed] a card "four logs" with one ok line per service; [Nothing in those lines] a stamp "which request?" | It passed a gateway, an LLM worker, a vector store and a cache. Each keeps its own log, and every line says ok. Nothing in those lines ties them to one request, so you can't line them up. | The log lines are an illustration of the lab's story ("Every line said the request went fine"). |
| 3 | **S2 Spans and the trace id** · Span | erase; the term "span"; [one step of the request] a bar draws left to right, "model call"; [a name, a start] a card "one span": `litellm.completion`, `start +16 ms`, `1102 ms`, `model gpt-4o-mini` | A trace is built from spans. A span is one step of the request, like a model call or a cache lookup, with a name, a start, a duration and attributes, which are labels such as the model's name. | Card values: the real span (start offset, duration, `gen_ai.request.model`). |
| 4 | S2 · Trace id | erase; the term "trace id" and a "gateway" node; [creates a trace id] a yellow chip `9a03b44d…` under it; [All the spans] monitor 1: the jq listing, the id column yellow | The first service to see the request creates a trace id, and every span the request causes carries it. All the spans with one trace id make up a trace, and this request has six. | Monitor: real. |
| 5 | S2 · Context propagation | [Over HTTP] monitor 2 (title "lab 2: gateway → next service"): the raw request, `POST /process HTTP/1.1`, …, the `traceparent` line, trace id yellow, span id blue; [Passing them on] the board back: the term "context propagation", "gateway" → "next service", a "traceparent" packet rides the arrow | To reach the next service, the id rides on the call. Over HTTP, OpenTelemetry, the tracing toolkit in each service, adds a traceparent header with the trace id and the calling span's id. Passing them on is called context propagation. | Monitor: real (lab 2's gateway, nc as its next service). The arrow and packet: illustration. |
| 6 | **S3 The tree** · Parent span | erase; [records its parent] the term "parent span"; [the root] chip `handle_support_request`, ringed; [The cache lookup's parent] chips `cache.get` → `vector_db.query`, arrow "parent"; [the gateway's request span] arrow `vector_db.query` → root | The span that made the call becomes the parent. Every span records its parent, the span running when it started, and the root, the first span, has none. The cache lookup's parent is the vector store query, whose parent is the gateway's request span. | Real names and parentage (monitor 3). |
| 7 | S3 · One tree | [Follow the parent ids] monitor 3: span id, parent id, name; `5c7f` yellow (the query's span id and cache.get's parent id) | Follow the parent ids and the six spans form one tree, even though four different services sent them. | Monitor: real. |
| 8 | **S4 Where the time went** · Waterfall | erase; the term "waterfall"; [Each row is a span] a timeline of six rows drawn to scale (request, auth, model call, vector store, cache lookup, cache write), each bar filling in | Jaeger, the tracing backend in this lab, draws that tree as a waterfall. Each row is a span under its parent, and its bar starts when the span started and is as wide as it ran. | Proportions: real (fractions of 1,234 ms). Jaeger's UI itself can't be shown (no image element); the row order follows Jaeger's. |
| 9 | S4 · Below the root | [always the widest] ring the request row; [compare the rows below it] dim the request row; [Sorted by duration] monitor 4: durations, longest first, `1102 ms litellm.completion` yellow | The root's bar is always the widest, because a span's duration includes everything nested inside it, so you compare the rows below it. Sorted by duration, the model call took 1,102 of the 1,234 milliseconds. | Monitor: real. |
| 10 | S4 · Nine tenths | erase; two bars to scale: "model call · 1102 ms" (yellow), "vector store · 101 ms"; [nine tenths] "89 %" by the model bar; [a tenth of a second at most] "≤ 0.1 s" by the vector bar | The model call is where the time went, about nine tenths of the request. The vector store query, cache lookup included, took 101 milliseconds, so speeding it up would save a tenth of a second at most. | 1102 / 1234 = 89 %. Bars: illustration drawn to scale. |
| 11 | **S5 In the lab** · Read it yourself | erase, title "In the lab"; [waiting in Jaeger] monitor 5: the lab's seed script, "seeded 1 trace, 6 spans across 4 services, trace_id=…"; [read the attributes] the board: a card `litellm.completion` with `gen_ai.usage.input_tokens ?` and `gen_ai.usage.output_tokens ?` | In the lab, this trace is waiting in Jaeger. Open it, expand each row, and read the attributes, including the token counts on the model call. | Monitor: real. The "?" leaves the lab's token question to the lab. |
| 12 | **S6 Recap** · The picture, numbered | erase; title "The trace"; panel 1 "one trace id" (`9a03b44d`), [the parent ids] panel 2 "parent ids" (child → parent), [the widest bar] panel 3 "widest bar below the root" (model call) | The trace id ties one request's spans together, the parent ids build them into a tree, and the widest bar under the root shows where the time went. | Illustration. |
| 13 | S6 · Call to action | erase; "Open the lab"; the lab's name | Open the lab, Follow one request through the stack, and read the trace yourself. | The only on-screen words the voice repeats: the lab's name. |

## Read-aloud check

- 416 spoken words, 13 pages. At the house pace (about 178 words a minute while speaking, tempo
  0.89) that is about 2:22 of voice; page breaks and scene pauses add about 12 s, so about 2:35.
- Longest pages: 6 (239 characters) and 5 (233). None over 240.
- Terms, each glossed once on first use: distributed tracing (1, glossed in the same breath as "how you find the
  slow step in a request that crosses several services"; a trace on 4), span and attributes (3), trace id (4), OpenTelemetry and traceparent (5),
  context propagation (5), parent and root (6), Jaeger and waterfall (8).
- One word per thing: *request* (never call, job), *model call* for `litellm.completion`,
  *vector store query*, *cache lookup* (`cache.get`), *cache write* (`cache.set`), *the
  gateway's request span* = *the root*. *LLM worker* is the service, *model call* its span.
- Hand-off questions: only the hook's (the title, spoken once). The bridges are causal ("The span that made the call becomes the
  parent", "draws that tree", "The root's bar").

## Self-review, line by line

| Page | Before | After | Why |
|---|---|---|---|
| 1 | "A request went through four services and took 1.2 seconds. Which one took the time? …" | "What is distributed tracing? It's how you find the slow step in a request that crosses several services. …" | The owner's title: the topic is named in the first sentence; the four names move to page 2, where the board lists them. |
| 3 | "A span is one timed piece of work" | "A span is one step of the request" | Ties the title's word "step" to the term, so it isn't a second word for span. ("One timed step" was tried first; the voice and Whisper heard "one time step".) |
| 2 | "Every log is right about its own service, but none of them says …" | "Each keeps its own log, and every line says ok. Nothing in those lines ties them to one request, so you can't line them up." | The first version was a "not X but Y" turn; the "so" is now a real cause. |
| 4 | "Here are this request's six spans." | "…and this request has six." | "Here are" reads the screen aloud. |
| 5 | "The id travels with the request. When a service calls the next one over HTTP, OpenTelemetry, the open-source tracing toolkit in each service, adds a header called traceparent…" | "To reach the next service, the id rides on the call. Over HTTP, OpenTelemetry, the tracing toolkit in each service, adds a traceparent header…" | 266 characters; over the 240 limit. |
| 4 | "A trace is all the spans with one trace id…" | "All the spans with one trace id make up a trace…" | The stock voice read "A trace is all" as "It traces all" in five takes out of five. |
| 6 | "That calling span becomes the parent." | "The span that made the call becomes the parent." | The voice read "calling" as "colon" in most takes. |
| 6 | "…and the first span, the root, has none. … and the query's parent is the gateway's request span." | "…and the root, the first span, has none. … whose parent is the gateway's request span." | 258 characters; and "the query" was a second name for the vector store query. |
| 10 | "…so making retrieval faster would save…" | "…so speeding it up would save…" | "Retrieval" would be a second word for the vector store query. |
| 10 | "So the model call is where the time went" | "The model call is where the time went" | "So" wasn't a cause (the numbers are on the previous page). |
| 12 | "So a trace id ties…" | "The trace id ties…" | Same. |

Checked and kept: no mirrored contrasts, no colon reveals, no "That's why", no fragments, no
punchline endings (pages end on a fact), no hex read aloud, no claim about why the model was slow.

## Open questions for the owner

1. **Spoiling the lab.** The video names the slowest span and shows `cache.get`'s parent, two of
   the lab's three answers. They are the idea of a trace, so the script keeps them; the token
   total stays in the lab. Alternative: show a different trace (lab 2's) for the parent page.
2. **1.2 s, not three seconds.** The idea's title said three seconds; the real trace takes 1.2 s.
3. **Retrieval after the model.** The lab's trace fetches citations after the model call; a
   classic RAG trace would show retrieval first. The video stays with the lab's real trace.


## Production extras (owner approved 2026-12-12)

- **Narration:** `docs/transcripts/tracing/site-cut.txt` (site) and `tiktok-cut.txt` (TikTok, no lab mentions); connected-pages rewrite, awaiting final approval.
- **Extra sound:** "Clocks, Tick, Plastic Clock, Ticking" (`epidemic_sound:cf0604cf-549f-4ebf-a01a-67954ce0e467`), under "1,102 of the 1,234 milliseconds", low, about 3 s. Download fresh per delivered video (licence rule).
- **Opening shot: dropped from the TikTok cut in draft 2 (owner, 2026-12-13); the Larkfield story opening replaces it.** History: scripts/shorts/openers/tracing.mp4, 3-5 s under the hook, a glowing request races through four server racks and slows to a crawl in the third. Now the Happy Wan take (node `a2d9e94f-0adb-4b3d-8ad5-444594693a17`, 10 credits, owner chose it 2026-12-13); the first Seedance 2.5 take (node `825ed95f-c49b-4ff8-85ef-67e5a33ddca0`, 35 credits) is kept as `tracing-seedance.mp4`. Canvas db60dd1d-fc53-45e7-a484-538021f4d054.
