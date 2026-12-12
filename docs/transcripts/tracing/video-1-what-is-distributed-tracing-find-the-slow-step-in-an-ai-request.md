# Video 1. What is distributed tracing? Find the slow step in an AI request

422 spoken words, about 2:29 at 170 words a minute (page pauses come on top).

## Scene 1: The question

1. **Hook.** What is distributed tracing? It's how you find the slow step in a request that crosses several services. Here a question to a support assistant took 1.2 seconds across four of them.
2. **Four logs.** It passed a gateway, an LLM worker, a vector store and a cache. Each keeps its own log, and every line says ok. Nothing in those lines ties them to one request, so you can't line them up.

## Scene 2: Spans and the trace id

3. **Span.** A trace is built from spans. A span is one step of the request, like a model call or a cache lookup, with a name, a start, a duration and attributes, which are labels such as the model's name.
4. **Trace id.** The first service to see the request creates a trace id, and every span the request causes carries it. All the spans with one trace id make up a trace, and this request has six.
5. **Context propagation.** To reach the next service, the id rides on the call. Over HTTP, OpenTelemetry, the tracing toolkit in each service, adds a traceparent header with the trace id and the calling span's id. Passing them on is called context propagation.

## Scene 3: The tree

6. **Parent span.** The span that made the call becomes the parent. Every span records its parent, the span running when it started, and the root, the first span, has none. The cache lookup's parent is the vector store query, whose parent is the gateway's request span.
7. **One tree.** Follow the parent ids and the six spans form one tree, even though four different services sent them.

## Scene 4: Where the time went

8. **Waterfall.** Jaeger, the tracing backend in this lab, draws that tree as a waterfall. Each row is a span under its parent, and its bar starts when the span started and is as wide as it ran.
9. **Below the root.** The root's bar is always the widest, because a span's duration includes everything nested inside it, so you compare the rows below it. Sorted by duration, the model call took 1,102 of the 1,234 milliseconds.
10. **Nine tenths.** The model call is where the time went, about nine tenths of the request. The vector store query, cache lookup included, took 101 milliseconds, so speeding it up would save a tenth of a second at most.

## Scene 5: In the lab

11. **Read it yourself.** In the lab, this trace is waiting in Jaeger. Open it, expand each row, and read the attributes, including the token counts on the model call.

## Scene 6: Recap

12. **The picture, numbered.** The trace id ties one request's spans together, the parent ids build them into a tree, and the widest bar under the root shows where the time went.
13. **Call to action.** Open the lab, Follow one request through the stack, and read the trace yourself.
