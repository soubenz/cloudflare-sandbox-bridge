# Video ideas

The backlog for the TikTok page (engineering and AI explainers, one idea per video, under
3 minutes). One line per idea. Nothing here is approved: an idea becomes a video only through
the steps in [shorts.md](shorts.md#approval-owner-rule-2026-10-31) (research, transcript, the
owner validates it, green light, build).

## Where ideas come from

1. **Comments and feedback.** Questions under our own videos, and the text box on a lab's
   "Lab complete" pop-up. Once videos are posted this is the best source.
2. **What engineers are asking.** Interview questions, Reddit and Hacker News threads, and the
   issue trackers of the tools we teach.
3. **What just changed.** New releases, spec changes, well-known outages.
4. **Our own labs.** Each lab is built around one failure, so each is a ready story with real
   output to show.

Add an idea as one row: the question a viewer would type into a search box, where it came
from, and why people care. A claim taken from a blog or a search summary is marked *unverified*
until the research step confirms it in a primary source.

## How an idea is shaped

Every video follows the same skeleton (see [research/inspiration-kodekloud.md](research/inspiration-kodekloud.md)
and [research/hooks.md](research/hooks.md)):

- a plain question on screen from the first second, with a real product, number or line of code;
- "Let's say…" and one concrete example that runs to the end;
- a chain of reasons: the simple way, why it breaks, the next way, why it breaks, then the answer;
- a practical caveat, a one-line summary, the call to action.

## Backlog

Status: **script** (a transcript exists), **idea** (not researched yet).

### AI and agents

| # | Question on screen | Source | Why people care | Status |
|---|---|---|---|---|
| 1 | ChatGPT was trained months ago. How does it know today's weather? (What is MCP?) | lab: See how tools reach an agent | MCP is the most-searched agent topic | script (video 1) |
| 2 | 10 agents, 20 MCP servers. How do you manage access? | same lab; interview question | system-design interview staple | script (video 2) |
| 3 | How do you give each AI agent only the tools it needs? | same lab | security of agents | script (video 3) |
| 4 | `if resp.status == 200: return resp.result`. Why does this make your agent invent things? | same lab, real output | a bug most people have written | script (video 4) |
| 5 | MCP dropped its handshake. What does "stateless" change for you? | MCP spec 2026-07-28 (verified in [research/mcp-gateway.md](research/mcp-gateway.md)) | everyone running MCP servers has to migrate | idea |
| 6 | Skills, long-running tasks and file uploads over MCP: what are they? | MCP second-anniversary coverage, Nov 2026 (*unverified*, [The New Stack](https://thenewstack.io/tns-daily/november-24-2026/)) | fresh news | idea |
| 7 | Six apps, six copies of one OpenAI key. Who holds it? (What is an AI gateway?) | lab: gateway warm-up | the first thing a platform team fixes | idea (lab story written) |
| 8 | Nobody worked this weekend. Why is the AI bill $4,000? | lab: The $4,000 weekend; runaway-loop write-ups (*unverified* figures, e.g. [dev.to](https://dev.to/gabrielanhaia/an-ai-agent-burned-4200-in-63-hours-three-guardrails-that-catch-it-1jpk)) | the most-shared kind of agent incident | idea |
| 9 | Budget $100, bill $140. Why didn't the limit stop it? | lab: Put a hard budget on every team | cost control | idea |
| 10 | Your provider is down at 3 a.m. How do the apps keep answering? | lab: Keep answering when a provider fails | failover is a classic interview answer | idea |
| 11 | How do you evaluate an agent, beyond its final answer? | candidate-reported interview lists (*unverified*, [Exponent](https://www.tryexponent.com/blog/ai-engineer-interview-questions)) | asked in AI-engineer interviews | idea |
| 12 | "Design a customer-support AI": what does the interviewer want to hear? | interview guides (*unverified*, [KDnuggets](https://www.kdnuggets.com/?p=206628)) | interview prep drives search | idea |
| 13 | The search returned the wrong document. Closer to what? (How vector search ranks) | lab: See why a document matched | RAG basics | idea |
| 14 | Keyword search found it, vector search missed it. Why use both? | lab: Add hybrid search and reranking | RAG quality | idea |
| 15 | Four services, three seconds. Which one took it? (What a trace is) | lab: Follow one request through the stack | observability basics | idea |
| 16 | You keep 1 trace in 10. Why did you lose every error? | lab: Collect telemetry without losing the errors | a real sampling trap | idea |
| 17 | The EU model went down. Where did the EU data go? | lab: Keep EU data on EU routes | compliance surprise | idea |
| 18 | The redaction worked. Only in English. | lab: Strip personal data before it leaves | privacy surprise | idea |
| 19 | The agent forgot its rules at message 40. Why? (Context windows) | lab: forgotten-rules | everyone has seen it happen | idea |
| 20 | The customer got the same email twice. Why do retries duplicate work? (Idempotency) | lab: duplicate-emails | a general engineering classic | idea |
| 21 | Three tenants were under budget and still got refused. Why? (Noisy neighbours) | lab: A tenant got locked out while still in credit | one shared limit punishes everyone | idea |
| 22 | Finance asks which feature spent the money. The dashboard only says "team". | lab: Tell finance who spent the money | every AI team gets this question | idea |
| 23 | Two replicas, one customer, two refunds. Where does a conversation live? | lab: Two replicas, two different conversations | state kept in memory is a classic bug | idea |
| 24 | The shop says "sold out". The shelf is full. The API said 200 both times. | lab: We are telling customers we are sold out when we are not | quiet failures cost sales | idea |
| 25 | It answers confidently, and it's wrong. No error, no alert. How do you find out why? | lab: It answers, but it is wrong | the hardest AI bug to see | idea |
| 26 | A shorter prompt shipped and replies got worse. What should have caught it? (Evals as a gate) | lab: A worse prompt shipped and nothing caught it | evals are asked about in interviews | idea |
| 27 | The AI's code tool read the secrets file. How do you sandbox it? | lab: The code tool read the secrets file | agent security | idea |
| 28 | You changed a tool's inputs. Which agents just broke? (Versioning tools) | lab: Version tool definitions and roll changes out safely | anyone running MCP servers hits this | idea |
| 29 | How do you rebuild a search index without taking search down? | lab: Keep the index fresh without downtime | zero-downtime is an interview staple | script ([transcript](transcripts/reindex/video-1-how-do-you-rebuild-a-search-index-without-taking-search-down.md)), transcript approved, built in the studio |
| 30 | "Delete my data." It lives in three places. How do you prove it's gone? | lab: Set retention and deletion that actually run | privacy law makes this everyone's job | idea |

### General engineering and basics (the KodeKloud lane)

Wider audience, no lab needed. Each needs research before a script.

| # | Question on screen | Why people care | Status |
|---|---|---|---|
| 31 | How does a rate limiter decide who waits? (Token bucket) | interview staple; ties to AI gateways | idea |
| 32 | What actually happens when you retry a request? (Backoff and jitter) | ties to #8 and #20 | idea |
| 33 | Why do API keys leak, and what replaces them? (Short-lived tokens) | ties to #7 | idea |
| 34 | What is a reverse proxy, and why is every gateway one? | foundation for #2 and #7 | idea |
| 35 | How does a cache know its answer is stale? | interview staple; ties to AI response caching | idea |
| 36 | How does HTTPS keep your password secret on public Wi-Fi? | everyone uses it, few can explain it | idea |
| 37 | What is a webhook, and why do they sometimes arrive twice? | ties to #20 | idea |
| 38 | How does a load balancer pick a server? | interview staple; ties to #23 | idea |
| 39 | What is a token, and why does your AI bill count them? | the first question about AI cost; ties to #8 and #9 | idea |
| 40 | How does an AI reply reach your screen word by word? (Streaming) | everyone has watched it happen | idea |

## Sources used for this first list (2026-12-06)

Search summaries only; nothing below has been checked against a primary source yet.

- [The New Stack, 24 Nov 2026](https://thenewstack.io/tns-daily/november-24-2026/) (MCP anniversary update)
- [MCP blog](https://blog.modelcontextprotocol.io/posts/)
- [Exponent: AI engineer interview questions](https://www.tryexponent.com/blog/ai-engineer-interview-questions)
- [KDnuggets: AI system design interviews](https://www.kdnuggets.com/?p=206628)
- [DataCamp: AI engineer interview questions](https://www.datacamp.com/blog/ai-engineer-interview-questions)
- [dev.to: an agent that burned $4,200 in 63 hours](https://dev.to/gabrielanhaia/an-ai-agent-burned-4200-in-63-hours-three-guardrails-that-catch-it-1jpk)
