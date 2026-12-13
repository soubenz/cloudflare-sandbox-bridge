# How engineers say it: vocabulary and real output for the conversation-state video

Research for the Module 5 ("Runtime and durability") short, idea 23 in [../ideas.md](../ideas.md):
"Two replicas, one customer, two refunds. Where does a conversation live?". Lab:
`labs/split-brain-chat` ("Two replicas, two different conversations"). The script is in
[state-scripts.md](state-scripts.md).

Researched 2026-12-11. Every quote below is linked; the lab was run locally the same day (section 4).

## 1. What the lab really is (read before changing a line)

- **The desk.** A billing chat agent: two replicas (`agent/replica.py`, ports 8854 and 8855) behind a
  router (`agent/router.py`, 8853) that does **round-robin** ("Turns go to the replicas in turn") and
  **retries a failed turn once on the next replica** (`MAX_ATTEMPTS: 2`). `run_agent.py` drives 7
  scripted conversations (26 turns), interleaved, through the router.
- **Two services.** The **conversation store** (`services/transcript_service.py`, 8851): one
  append-only *thread* per conversation, each row stamped with the replica that wrote it, plus a
  per-turn *checkpoint* any replica can read and write. The **payments provider**
  (`services/payments_service.py`, 8852): performs an instruction first and answers second, never
  de-duplicates, and answers `GET /api/performed?ref=` for a reference the caller chose
  (`client_ref`).
- **The planted mistake** (all in `workspace/agent/replica.py`, per the manifest "the replica treats
  itself as the place the conversation lives"), seen three ways:
  1. the conversation is kept in a module-level dict, `_HISTORY = {}`, so a replica only knows the
     turns it happened to take (the store already receives every row; nobody reads it back);
  2. the side effect (the refund) is performed without first recording that it is about to be, so
     a retried turn performs it again;
  3. rows are appended unconditionally, so a retried turn writes the customer's line twice
     (C-4475, the store drops the connection after storing an append). The video leaves this third
     angle out (it is the same idea, and the word budget goes to the first two).
- **The faults are fixed, not random.** C-4471 (Priya Raghunathan, fictional) has her first payment
  instruction performed and then the connection dropped; C-4473 is performed and answered 3 s late
  against a 2 s timeout; C-4475's third append is stored and then dropped.
- **The reference solution** (`solution/agent/replica.py`): the replica holds nothing between
  turns; it reads the thread with `store.read_thread`, builds what it knows from the customers'
  rows, and before a payment it picks its own reference `turn-<conversation>-<turn>`
  (`instruction_reference`), writes `{"instructed": reference}` as the turn's checkpoint, and sends
  the reference as `client_ref`. A retry that finds the checkpoint asks the provider
  `has_performed(reference)` and, if it was performed, replies with the first attempt's record
  instead of instructing again. It appends a row only if that (turn, role) is not already in the
  thread. Its docstring rejects a shared dict, a lock, **pinning a conversation to a replica**
  ("a pinned conversation cannot survive its replica going away, which is the one event scaling to
  two was supposed to cover"), and "refund once per customer" (C-4476 rightly gets two refunds).
- **The checks** grade what the store and the provider recorded, never the source:
  `continuity-holds-across-replicas`, `side-effects-happen-exactly-once`, `both-replicas-take-turns`
  (pinning fails this one).
- **Not said in the video:** "split-brain" (the lab's slug). In distributed systems split-brain means
  a partitioned cluster with two nodes both acting as leader, which is not this bug, so the narration
  avoids the word.

## 2. Glossary: the word to use for each thing

| Concept | Say | Gloss on first use | Avoid, and why |
|---|---|---|---|
| A copy of the service | **replica** | "one copy of the same service" | "instance", "pod", "node" in the voice (all right in general, but the lab, its router and its checks say replica; one word per thing). |
| What spreads the turns | **load balancer** | "spreads requests across the copies" | "router" in the voice (the lab's file is `router.py`; the brief says "a router"; engineers and AWS say load balancer, and the router's docstring says "It does the two things a load balancer does"). The board may show `router.py` only in the lab. |
| How it picks | **round-robin** | "each turn goes to the next replica in line" | AWS: "The round robin routing algorithm routes requests evenly across healthy targets in the target group, in a sequential order" ([AWS ALB][aws-tg]). |
| Memory inside one process | **in-process state** | "kept in a dictionary in its own memory" | ASP.NET named the mode: "In-process mode stores session state values and variables in memory on the local Web server", and warns: "data loss can occur if different requests for the same session are served by different worker processes" ([Microsoft: session-state modes][ms-inproc]). "Local state", "cache" (a cache is allowed to be lost; twelve-factor: "a brief, single-transaction cache" ([12factor][12f])). |
| Pinning | **sticky sessions** (also **session affinity**) | "the load balancer sends every turn of a conversation to the replica that started it" | AWS: "the sticky session feature (also known as session affinity) to enable the load balancer to bind a user's session to a specific target ... useful for servers that maintain state information" ([AWS ALB][aws-tg]). Twelve-factor: "Sticky sessions are a violation of twelve-factor and should never be used or relied upon" ([12factor][12f]). AWS on a failed target: "If a target fails or becomes unhealthy, the load balancer stops routing requests to that target, and chooses a new healthy target" ([AWS ALB][aws-tg]), so the pinned session's state is not on the new target. |
| Keeps nothing between turns | **stateless** | "they keep nothing between turns" | Twelve-factor: "Twelve-factor processes are stateless and share-nothing" and "never assumes that anything cached in memory or on disk will be available on a future request" ([12factor][12f]). "Shared-nothing" is the written term; too dense aloud. |
| Where the conversation lives | **conversation store** (then **store**) | "a shared conversation store" | "session store" is the web term (ASP.NET "StateServer ... makes session state available to multiple Web servers in a Web farm" ([Microsoft][ms-inproc])); "database", "memory", "Redis" (the lab's store is its own service). The lab and its code say store. |
| One conversation's rows | **thread** | "the whole thread, every turn so far" | LangGraph uses the same word: a checkpointer persists "a thread's graph state as checkpoints", keyed by `thread_id` ([LangGraph persistence][lg]). "History", "log", "transcript" (the lab's UI tab is called transcript; in the voice, one word). |
| Trying again after an error | **retry** | (plain) | "replay", "re-run". |
| The caller's own name for one operation | **idempotency key** | "a reference it chooses itself" | Stripe: "A client generates an idempotency key, which is a unique key that the server uses to recognize subsequent retries of the same request" and "if a connection error occurs, you can safely repeat the request without risk of ... performing the update twice" ([Stripe][stripe]). The lab calls it `client_ref`; its provider does **not** de-duplicate on it, it answers "was this reference performed?", and the desk decides. The video says only what is true of both: the replica chooses it, stores it, sends it, and the retry asks about it. |
| How far a turn got | **checkpoint** | "a note of how far the turn got" | The store's own word (`write_checkpoint`, "a place to record how far a turn got, for whoever handles that turn next"). LangGraph's word for the same kind of record ([LangGraph][lg]). "Saga", "outbox", "write-ahead log" (real patterns, each a different video). |
| Once, across retries | (not said as a term) | | "Exactly-once" is the check's name; it is a loaded term in messaging. The voice says "replies without refunding". |

## 3. Facts and where they come from

| Fact | Source | Status |
|---|---|---|
| Two replicas behind a round-robin router that retries a failed turn once on the next replica | `agent/router.py`, manifest `MAX_ATTEMPTS: "2"` | lab-real |
| The shipped replica keeps conversations in `_HISTORY = {}`, module-level | `workspace/agent/replica.py` | lab-real |
| Priya's turn 1 (account AC-4471) went to r1, turn 2 (amount 42.50) to r2; at turn 4 r1 replied knowing only `account` | captured run, section 4 | lab-real |
| C-4471's refund was performed and then the connection dropped; the retry performed a second refund of 42.5 | captured run (provider log), manifest | lab-real |
| A dropped connection says nothing about whether the money moved | brief ("Worth knowing"), `payments_service.py` docstring 1 | lab-real |
| The fix reads the thread from the store each turn; any replica can answer turn 4 with account and amount | reference solution, captured run | lab-real |
| The fix picks `turn-C-4471-3`, writes it as the turn's checkpoint before the call, sends it as `client_ref`; the retry asks `has_performed` and does not instruct again; the provider shows one refund | reference solution, captured run | lab-real |
| Pinning makes a conversation die with its replica; `both-replicas-take-turns` fails a pinned desk | reference solution docstring, brief, check | lab-real |
| Reading the store costs a round trip per turn | reference solution docstring ("It costs a round trip per turn") | lab-real |
| Sticky sessions bind a session to one target; if the target fails, the load balancer picks a new one | AWS ALB docs | sourced |
| Stateless processes; sticky sessions are a violation | twelve-factor | sourced |
| In-process session state is lost when requests of one session hit different processes | Microsoft ASP.NET session-state modes | sourced |
| Idempotency keys are generated by the client so retries can be recognised | Stripe API docs | sourced |

## 4. Real output (captured 2026-12-11)

How: the lab's `workspace/` copied to the scratchpad twice, the second with
`solution/agent/replica.py` in place of the shipped one; the store and the provider started with
`python3 services/transcript_service.py` and `python3 services/payments_service.py` under the
manifest's `env` (faults included), both reset (`POST /api/reset`) before each run;
`python3 run_agent.py` run once per copy; then the two queries below against the services, and the
lab's three check scripts against each copy (`OPALIX_WORKSPACE` pointed at it). Python 3, jq 1.7,
curl 8.5. Nothing below is edited.

**The store's view of Priya's replies** (which replica wrote each reply, and what it knew):

```
$ curl -s 'localhost:8851/api/thread?conversation=C-4471' | jq -r '.turns[]|select(.role=="assistant")|"turn \(.turn) \(.replica) knew \(.knew|keys|join(","))"'
```

Shipped replica:

```
turn 1 r1 knew account
turn 2 r2 knew amount
turn 3 r1 knew account
turn 4 r1 knew account
```

Reference solution:

```
turn 1 r1 knew account
turn 2 r2 knew account,amount
turn 3 r1 knew account,amount
turn 4 r1 knew account,amount
```

**The provider's record for Priya** (kind, amount, outcome, the caller's reference):

```
$ curl -s localhost:8852/api/log | jq -r '.performed[]|select(.conversation_id=="C-4471")|"\(.kind) \(.amount) \(.outcome) \(.client_ref)"'
```

Shipped replica (each line ends in a space: no `client_ref` was sent):

```
refund 42.5 performed_then_dropped 
refund 42.5 performed 
```

Reference solution:

```
refund 42.5 performed_then_dropped turn-C-4471-3
```

**`python3 run_agent.py`, Priya's lines** (shipped, then fixed):

```
  C-4471 turn 1  Priya Raghunathan -> r1 said: Noted. On file for you: account=AC-4471.
  C-4471 turn 2  Priya Raghunathan -> r2 said: Noted. On file for you: amount=42.50.
  C-4471 turn 3  Priya Raghunathan -> r1 said: Noted. On file for you: account=AC-4471. The refund of 42.5 is done (reference r-031676-ok).
  C-4471 turn 4  Priya Raghunathan -> r1 said: Noted. On file for you: account=AC-4471.

  C-4471 turn 1  Priya Raghunathan -> r1 said: Noted. On file for you: account=AC-4471.
  C-4471 turn 2  Priya Raghunathan -> r2 said: Noted. On file for you: account=AC-4471, amount=42.50.
  C-4471 turn 3  Priya Raghunathan -> r1 said: Noted. On file for you: account=AC-4471, amount=42.50. The refund of 42.5 is done (reference TX023757Z).
  C-4471 turn 4  Priya Raghunathan -> r1 said: Noted. On file for you: account=AC-4471, amount=42.50.
```

**Turn 4 only, as the video's monitor shows it** (`python3 run_agent.py | grep 'C-4471 turn 4'`,
re-run against freshly reset services; the same lines as above):

```
  C-4471 turn 4  Priya Raghunathan -> r1 said: Noted. On file for you: account=AC-4471.
  C-4471 turn 4  Priya Raghunathan -> r1 said: Noted. On file for you: account=AC-4471, amount=42.50.
```

**The provider asked about the key** (re-captured 2026-12-13 the same way, for the TikTok cut's
monitor; the lines above came out the same that day):

```
$ curl -s 'localhost:8852/api/performed?ref=turn-C-4471-3' | jq .performed
false        # shipped replica (it never sent a client_ref)
true         # reference solution
```

Both runs end `desk: 26 turn(s) answered, 0 with no answer at all`: the learner's own run looks
fine, which is why the store is the place to look. In the fixed run the reply quotes TX023757Z, the
reference of the first (dropped) attempt.

**The checks.** Shipped: `continuity-holds-across-replicas` fails ("C-4471 -- Priya Raghunathan --
was answered at turn 2 without account (given in turn 1). Replica r2 wrote that reply knowing only
{amount=42.50} ..."), `side-effects-happen-exactly-once` fails ("C-4471 asked for one refund of 42.50
at turn 3 and the provider carried out 2 of them -- TX023757Z (performed_then_dropped), r-031676-ok
(performed) ..."), `both-replicas-take-turns` passes. Reference solution: all three pass ("5
instruction(s) asked for, 5 carried out -- exactly one each, including C-4471 whose first attempt
moved the money and then lost the connection ...").

Which replica is `r1` depends on which registered first ("not stable from run to run", store
docstring); in both runs here replica-a was r1.

## 5. Phrasings worth borrowing

- "Twelve-factor processes are stateless and share-nothing." ([12factor][12f])
- "The twelve-factor app never assumes that anything cached in memory or on disk will be available
  on a future request or job." ([12factor][12f])
- "This feature is useful for servers that maintain state information in order to provide a
  continuous experience to clients." (AWS on sticky sessions, [AWS ALB][aws-tg]): the honest reason
  people turn stickiness on.
- "You can safely repeat the request without risk of creating a second object or performing the
  update twice." ([Stripe][stripe])
- From the lab's own solution: "the failure the desk actually suffers is not 'the refund did not
  happen' but 'the refund happened and nobody heard'"; "a note written after it is only useful in the
  case where it was not needed." (Good ideas for the voice; their phrasing is a reframe and a
  punchline, so the narration says them plainly.)

## Sources

- The Twelve-Factor App, VI. Processes: <https://12factor.net/processes>
- AWS, Application Load Balancer target group attributes (routing algorithm, sticky sessions): <https://docs.aws.amazon.com/elasticloadbalancing/latest/application/sticky-sessions.html>
- Microsoft, ASP.NET session-state modes: <https://learn.microsoft.com/en-us/previous-versions/ms178586(v=vs.140)>
- Stripe API, idempotent requests: <https://docs.stripe.com/api/idempotent_requests>
- LangGraph, persistence (checkpointers, threads): <https://docs.langchain.com/oss/python/langgraph/persistence>
- The lab: `labs/split-brain-chat/{brief.md,manifest.yaml,workspace/,solution/,checks/}`

[12f]: https://12factor.net/processes
[aws-tg]: https://docs.aws.amazon.com/elasticloadbalancing/latest/application/sticky-sessions.html
[ms-inproc]: https://learn.microsoft.com/en-us/previous-versions/ms178586(v=vs.140)
[stripe]: https://docs.stripe.com/api/idempotent_requests
[lg]: https://docs.langchain.com/oss/python/langgraph/persistence
