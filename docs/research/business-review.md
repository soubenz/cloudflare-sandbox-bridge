# Business review: is Opalix a sound business?

Written 2026-12-08 from one round of web searches plus the repo's own numbers. Figures from
search summaries and third-party listings are marked *unverified*; none was checked on the
vendor's own page. Treat this as a first pass to argue with, not a market study.

## Verdict

The product idea is sound and differentiated. The business is unproven on the two things that
decide it: **who pays** and **how they find it**. At today's price for individuals, Opalix sits
at the top of a market full of free and cheap alternatives, with no audience yet. The more
plausible buyer is a team, and the cheapest next step is a test of demand, not more product.

## What Opalix is, in numbers (from the repo)

- 40 labs: 3 free, 37 paid. 32 of them are on the AI-platform path (gateways, tools and MCP,
  retrieval, observability and cost, governance).
- Public prices: Free €0; Pro €39 a month or €299 a year; Team €349 per seat per year, two seats
  minimum.
- Cost: about $0.05 to $0.11 of compute per lab session; the whole platform about $85 to $330 a
  month for 300 to 3,000 sessions (the September cost study in `docs/history/`). Running cost is
  small; the real cost is the founder's time, including keeping 40 labs current.

## Competitors and prices

| Who | What they sell | Price | Note |
|---|---|---|---|
| KodeKloud | Hands-on labs and courses, DevOps first, now AI (an "AI Agents Fundamentals" course with labs: LangChain, RAG, LangGraph, MCP) | AI plan about $46 a month list ($547 a year), seen at $29 a month on sale; Business about $330 per user per year | *unverified*, sources disagree. Claims 1 million lab learners; 51-200 staff. Closest competitor in format. |
| iximiuz Labs | Hands-on container and Kubernetes labs by a solo founder | $96 a year; lifetime $250+ | Storefront counts show about 200 subscribers and 571 lifetime sales (*unverified*, counts not revenue). The nearest solo comparable. |
| DeepLearning.AI | Short courses, some labs | Team $25 per user per month, billed yearly | *unverified*. Strong brand. |
| DataCamp, Scrimba, Udemy, Coursera, Maven, O'Reilly live | Courses on agents, RAG, MCP; some interactive | Subscriptions, one-off courses, paid live cohorts | Mostly teach building an app, not running a platform. |
| Anthropic (MCP courses), Hugging Face (MCP and Agents courses), Microsoft Learn labs | Free courses and labs | Free | Sets the price anchor for "learn MCP" at zero. |

What I did not find: anyone specialising in the **platform side** of AI (gateways, budgets per
team, failover, tool governance, data residency) with real services to break and fix. That gap
is Opalix's position. It is an absence in one round of searching, not proof that nobody does it.

## Audience

- Demand for the skill is real and growing: LinkedIn calls AI engineer its fastest-growing title
  and counted 75,000 US AI-engineer postings in 2023-2025; DataCamp reports AI-engineer postings
  up 255% year over year in early 2026; Dice reports AI-titled postings up 173% (*unverified*,
  and they measure different things).
- Agents are mainstream among developers: in Stack Overflow's 2026 survey, daily agent use at
  work rose from 14% to 37% (*unverified*).
- The part that matters is unknown: how many engineers are responsible for **running** AI for
  other teams (platform, SRE, staff engineers). I found no number. It is a fraction of the
  figures above, and it is the fraction with a training budget.

## What the numbers imply

- To reach €10,000 a month from individuals at €39, Opalix needs about 256 paying subscribers at
  once. iximiuz, a well-known author with years of audience, shows about 200 subscribers at $96
  a year. Reaching that at five times the price with no audience is a hard road.
- The same €10,000 a month from teams at €349 per seat per year is about 344 seats: for example
  35 teams of ten. Fewer sales, bigger ones, and the pitch ("your platform team practises the
  3 a.m. failure before it happens") matches what the labs actually are.
- Unit economics are not the risk. A session costs cents. The risks are demand, distribution,
  and upkeep (MCP's specification changed in July 2026; the tools are young).

## Risks, in order

1. **No demand evidence.** No outside learner has taken a lab; nobody has been asked to pay.
2. **No distribution.** No audience, list or channel yet. The TikTok page is a start; TikTok
   reaches learners and job seekers more than the people who hold team budgets (my reasoning,
   not a measured fact). LinkedIn and engineering communities are where platform leads are.
3. **Price against free.** "Learn MCP" is free from Anthropic, Hugging Face and Microsoft. The
   paid offer must be something they don't give: realistic incidents on real stacks.
4. **Upkeep for one person.** 40 labs across fast-moving tools.
5. **Reliability.** A lab that drops its connection for minutes loses a trial user for good.

## Cheapest tests of demand

Each is days, not weeks, and none needs new product.

1. **Watch five engineers.** Sit five target engineers (platform, SRE, backend) in front of the
   free warm-up and one lab, and watch without helping. Free. Answers: do they finish, where do
   they get stuck, what would they pay, would they ask their manager.
2. **A paid door.** Put a real "Start Pro" button on the pricing page (a payment link is
   enough) and send traffic from three videos and a few LinkedIn posts. Answers: of people who
   reach the page, how many try a free lab, and how many pay.
3. **Three team pilots.** Offer three companies in your network two free weeks for their
   platform team, with the Team price stated up front. Answers: is the buyer a team.
4. **One paid workshop.** A two-hour live session, "Run an AI gateway in production", built on
   two labs, at about €99 a seat. Answers willingness to pay fastest, and gives testimonials.

Suggested reading of results (my thresholds): if fewer than three of five finish a lab unaided,
fix the product first; if nobody pays through the door after a few hundred visits, the
individual plan is priced or positioned wrong; if none of three pilots asks for a quote, rethink
the team thesis before building more labs.

## Ways to offer something different (2026-12-09)

The asset is not "courses". It is **realistic, broken AI-platform systems with grading that
tests behaviour, not code**. "Learn X" competes with free; "practise and prove it on a real
system" has no free equivalent. Four ways to sell that same asset, none researched for
competitors yet:

| Offer | Buyer | What changes in the app | Main risk | Cheapest test |
|---|---|---|---|---|
| **Bring your own agent**: connect Claude Code or Cursor to a lab over MCP | individual engineers | an MCP endpoint over the existing file and check routes, plus a run-a-command route | agents may solve labs in one go, so nothing is learned | run an agent against three labs as they are |
| **Team game days**: a platform team works a timed incident together | engineering managers | little: timed failures exist in some labs; needs a shared scoreboard | selling to teams takes conversations | offer one free game day to a team you know |
| **Hiring assessments**: a lab as a work sample, with a score, time and hints used | hiring managers | a candidate link and a report page; the numbers already exist per session | established assessment vendors; candidates using agents (allow it, and assess that) | ask three hiring managers if they would pay per candidate |
| **Agent evaluations**: the labs as a test suite for ops and coding agents | teams building or buying agents | a way to run labs headless and return a score | credibility; a crowded benchmark field | the same three-lab agent run shows whether the labs discriminate |

Not recommended: renting the sandboxes as playgrounds (a commodity others sell cheaply), and a
certification (needs a brand first).

The three-lab agent run is the one experiment that informs three of the four offers.

## The same product as a different business, by trend (2026-12-09)

What the product is underneath: it starts a realistic multi-service system for one user in
seconds, breaks it in a known way, and scores the fix by testing behaviour. Four current trends
it could serve, from one round of searching (figures *unverified*, mostly from trackers and
vendor pages):

| Trend | Evidence found | Our fit | Why it is hard |
|---|---|---|---|
| **Environments for training and testing AI agents** ("RL environments") | A tracker counts at least $2.1B across 39 companies; Snorkel raised $350M, Halluminate $30M, HUD $16M+, Idler and Andon Labs about $9M seeds; labs "that once bought labelled data now buy environments"; Scale, Surge and Mercor are entering | High. A lab is an environment plus a verifier, with traps that punish shortcuts. Human results from learners are a baseline buyers want | Buyers want hundreds of tasks at a quality bar we don't know; few, large buyers; funded competitors. A niche (AI-platform and ops incidents) is the only way in |
| **AI SRE agents need an independent test** | Resolve.ai reportedly valued above $1B; NeuBird, Traversal funded; PagerDuty's benchmark is its own (17 scenarios), Ocular's has 10 tasks; one review says no independent benchmark exists | High. Our scenarios are fault-injected systems with objective pass or fail | A benchmark earns attention more than money; credibility takes time |
| **Simulation: test an agent before production** | Raindrop launched Simulations (Nov 2026); Decagon runs simulations in CI; a Gartner note advises building simulated test environments | Medium. We have synthetic services and scoring, but customers want *their own* environment rebuilt | Much more product; funded specialists |
| **Sandboxes for agents** | E2B, Daytona, Modal ($355M round), Vercel, and Cloudflare itself; the OpenAI Agents SDK supports seven providers natively | Low. We are built on one of those providers | A commodity race against our own supplier |

Reading: the first two are one idea seen from two sides. **Opalix as realistic incident
environments for AI agents, in the AI-platform and operations niche**, with the human labs kept
as the place human baselines and content come from.

Cheapest test: run two or three current agents across the 40 labs as they are and publish the
table (which incidents they fix, which traps they fall for, against a human baseline). That one
artefact shows whether the tasks discriminate, is marketing in itself, and is what to show an
environment buyer or an AI SRE vendor in a first conversation.

Sources: [RL environments funding tracker](https://newmarketpitch.com/blogs/news/rl-environments-list-deals), [TechCrunch on environments](https://techcrunch.com/2025/09/16/silicon-valley-bets-big-on-environments-to-train-ai-agents/?rand=324), [Idler seed](https://dealroom.co/news/146192-idler-raises-9m-seed-from-paradigm-to-build-rl-environments/), [Synaptic note](https://synaptic.com/resources/tip-offs/rl-evironments-startups-and-founders), [E2B Series A](https://e2b.dev/blog/series-a), [sandbox comparison](https://tech-insider.org/e2b-vs-modal-vs-daytona-2026/), [Raindrop Simulations](https://thenewstack.io/raindrop-simulations-ai-agents/), [Decagon simulations](https://decagon.ai/blog/the-next-generation-of-simulations), [Gartner note](https://www.gartner.com/en/documents/7727557), [PagerDuty SRE agent benchmark](https://pagerduty.com/resources/ai/learn/sre-agent-benchmark-report), [Horizon-SRE](https://letsdatascience.com/news/ocular-ai-releases-horizon-sre-benchmark-for-on-call-agents-21b7dd92), [Datadog ARFBench](https://datadoghq.com/blog/building-bits-ai-sre/), [AI SRE tools roundup](https://dev.to/siddharth_singh_409bd5267/top-15-ai-sre-tools-in-2026-open-source-and-commercial-1bl7)

## One vertical (2026-12-09)

A different question from "what can the product do": **who is obliged to train people on this,
has a budget for it, and gets nothing useful from a free course?** Scored on four things: is
there a mandate, is failure expensive, do our scenarios already fit, can one founder reach the
buyer. Figures are from one round of searching and are *unverified*; nothing here is legal advice.

| Vertical | Evidence | Fit with what exists | Reachable by one founder |
|---|---|---|---|
| **Financial services in Europe** (banks, fintechs, payments, insurers) | UK regulators' Oct 2026 survey: 80% have AI agents deployed. BCG: 73% of banks allow agents in production, 8% have a control framework that covers them. DORA Art. 13(6) makes resilience training compulsory and role-based; Art. 5(2)(g) makes the board budget for it; supervisors' 2026 focus is third-party risk | High: ten existing labs are about provider failure, data location, personal data, retention, spend and proving where data went | Hard but possible: start with fintechs and payment firms, or partner with firms already selling DORA training |
| **Customer-support agents** | Sierra reportedly valued at $15.8B-$30B, Decagon $4.5B, Parloa $3B | Stories fit (refunds, duplicate emails, stock), but vendors build their own simulations and their customers are not engineers | Low |
| **Training providers** (bootcamps, universities, company academies) | not researched | High: they need hands-on labs and bring the learners | Medium: small budgets, but solves distribution |
| **Healthcare** | not researched | Medium: privacy labs fit; needs domain knowledge we lack | Low |

**Pick: financial services in Europe.** The offer becomes *AI incident drills for engineering
teams in regulated finance, with a training record*: what happens to your assistant when the
model provider goes down, when failover sends EU data abroad, when a retry loop spends the
budget. Required training that must fit the person's role is exactly where hands-on beats a
slide deck, and free MCP courses do not cover it.

What would change: finance stories on eight to ten existing labs (same mechanics); a team drill
with a report (who took part, time to detect, time to fix, which controls held), from numbers
already recorded; a mapping of each drill to resilience themes, reviewed by a compliance
professional; and our own basics for this buyer (where our platform runs, a security summary).

Weak points: long sales and vendor checks; credibility; I found no AI-specific DORA guidance;
whether hands-on drills count toward Article 13(6) training needs a compliance expert; the EU AI
Act's literacy duty was softened in July 2026, so DORA is the stronger hook.

Cheapest test, no code: a one-page offer and ten conversations (five engineering leads at
fintechs, five risk or compliance people), ending with "would you book a paid pilot?".

Sources: [Bank of England and FCA, AI in UK financial services 2026](https://www.bankofengland.co.uk/report/2026/artificial-intelligence-in-uk-financial-services-2026), [BCG, Nov 2026](https://www.bcg.com/press/13november2026-operationalizing-ai-governance-advantage-scaling-ai), [EIOPA Q&A on DORA Art. 13(6)](https://www.eiopa.europa.eu/qa-regulation/questions-and-answers-database/dora-250-3380_de), [IBM, one year into DORA](https://www.ibm.com/think/perspectives/dora-application-one-year-in), [EBA follow-up via XBRL](https://www.xbrl.org/news/eba-finds-progress-in-ict-risk-supervision-as-dora-reshapes-the-landscape/), [AI Omnibus timeline (FPF)](https://fpf.org/blog/the-ai-act-implementation-timeline-what-changes-under-the-ai-omnibus), [IAPP on AI literacy changes](https://iapp.org/news/a/eu-ai-act-literacy-changes-may-complicate-more-than-simplify-compliance), [Lewis Silkin on the Omnibus](https://www.lewissilkin.com/insights/2026/07/27/the-digital-omnibus-on-ai-enters-into-force-today-102nedo), [Sacra on Sierra](https://sacra.com/c/sierra/), [Sacra on Decagon](https://sacra.com/c/decagon/)

## Beyond training: private AI and other directions (2026-12-09)

Question: the reviews above all sell *training*. Could the same product serve a different
business, such as "private AI" (companies running AI on their own servers)? Figures are from one
round of searching, mostly vendor blogs and secondary write-ups, and are *unverified*.

**What we own that transfers.** A wired control layer (LiteLLM gateway, ContextForge MCP gateway,
Postgres, Jaeger, Phoenix, Qdrant, Presidio), 40 failure scenarios with automatic checks, and an
engine that starts that stack per session for $0.05-0.11. **What we do not own:** model hosting
(the labs use pretend providers), GPUs, an end-user chat app, single sign-on, upgrades, a support
team. Private AI buyers mostly pay for exactly that second list.

**The trend is real.** ISG 2026 (400 respondents, via a secondary summary): 34% evaluating local
models, 31% piloting, 17% in production for selected workloads, 3% broadly. Broadcom Private Cloud
Outlook 2026 (1,800 IT decision-makers, secondary): public cloud as the main place for production
inference fell from 56% to 41% in a year. EU Commission survey 2026: 42% of SMEs and mid-caps use
AI; 48% name lack of expertise as an obstacle. No figure found for private deployment among SMEs.

| Direction | Who pays | Evidence | Fit with what exists | Verdict |
|---|---|---|---|---|
| **A. Private AI platform as a product** (our stack, packaged for a company's own servers) | IT lead at a mid-size company | Crowded: Red Hat OpenShift AI, NVIDIA AI Enterprise ($4,500 per GPU per year), Mistral, Xinity (from EUR 999 a month), LiteLLM Enterprise, Kong; Portkey was bought by Palo Alto Networks in May 2026 | Low. Lab stacks are teaching setups, not production installs; the missing list above is most of the product | No. A different product, against funded companies, with production support on one person |
| **B. Private AI setup service** for small regulated firms (law, accounting, clinics) | The firm's owner | Vendor claims only; one sales template quotes $2,500-5,000 a month for law firms of 15-80 lawyers; LAW.co launched such a service in Nov 2025 | Uses the founder's skill, barely the product. The labs become a credential | Income, not this product. Consultancy that does not scale and puts you on call for someone's server |
| **C. Readiness checks on a company's own AI platform** (run our failure scenarios against *their* gateway: kill a provider, pass a budget, send personal data; report what held) | Platform team lead; same buyer as the finance vertical | Practitioner posts about fallbacks that never fired and config drift; provider outages in March and April 2026; no audit standard or established product found | Medium. Scenarios and checks are the asset; the engine would have to target outside systems, which is new work of unknown size | Promising. Test by hand first: run the checklist manually for one company |
| **D. Hands-on labs for AI infrastructure vendors** (the Instruqt model: vendors pay for branded labs of their own product for onboarding, sales demos and workshops) | Developer relations or marketing at LiteLLM, Qdrant, Arize, Kong, IBM (ContextForge) and similar | Instruqt: median contract $28,410 a year (Vendr), one package 1,000 lab hours for $15,000; our compute is cents per session | High. The labs already run these vendors' real tools; changes are branding, embedding and usage numbers for the vendor | Worth testing now. The demo already exists |

**Ranking across everything reviewed so far**

1. **D, vendor labs:** closest to the product as built, buyer has a budget line for it, small companies decide quickly, and the pitch is a link to a working lab of their own product.
2. **Finance drills:** biggest budgets and a legal hook, but slow sales.
3. **C, readiness checks:** natural second product for the finance buyer (drills train the people, checks test the system). Not before a customer asks.
4. **B, setup service:** only if income is needed soon.
5. **A, private AI product:** no.

**Where private AI does fit:** as a topic and an audience. Teams moving to their own servers need
the gateway, budgets, routing and audit layer more, not less. Labs and videos on "running AI on
your own servers" serve them without changing the business.

**Risks for D:** Instruqt and Skillable are established; Killercoda is free; the pool is a few
dozen vendors; each wants custom content; a vendor's product change breaks its lab.

**Cheapest test for D, no code:** five emails to developer-relations people at vendors whose tools
our labs already run, each with a link to the live lab of their product and one question: "would
you pay for a branded version for your onboarding or workshops?" Needs the key rotation and the
connection drops fixed first, so the link works when they click it.

Sources: [ISG and Broadcom figures via datavlab](https://datavlab.ai/post/sovereign-ai-european-enterprises-practical-2026-guide), [EU Commission, Oct 2026](https://employment-social-affairs.ec.europa.eu/news/growing-use-ai-european-companies-2026-10-14_en), [EU SME survey write-up](https://dev.to/alifar/eu-survey-finds-42-of-smes-use-ai-but-trust-and-cost-still-shape-adoption-5efa), [self-hosted platform prices](https://blog.laratranslate.com/best-self-hosted-llm-platforms/), [LiteLLM pricing](https://www.litellm.ai/pricing), [Portkey acquisition, gateway comparison](https://tetrate.io/learn/ai/best-enterprise-ai-gateway), [private LLM use in legal and finance, press release](https://www.manilatimes.net/2026/02/11/tmt-newswire/plentisoft/private-llm-usage-surges-among-legal-and-financial-firms-as-security-concerns-drive-enterprise-ai-strategy-new-industry-data-shows/2275520), [LAW.co launch](https://markets.financialcontent.com/postgazette/article/marketersmedia-2025-11-21-lawco-offers-custom-private-llm-deployments-for-lawyers-and-law-firms-enhancing-client-privacy-and-security), [managed retainer template](https://programmingvideotutorials.com/ai-business/private-on-premise-ai/), [Instruqt pricing (Vendr)](https://www.vendr.com/buyer-guides/instruqt), [Forrester on Instruqt](https://tei.forrester.com/go/instruqt/virtualITlab/), [fallback that was not a fallback](https://dev.to/gad_ofir_076c468dd15d483b/your-llm-fallback-probably-isnt-a-fallback-34fk), [GitLab failover runbook](https://runbooks.gitlab.com/ai-gateway/llm-provider-failover/)

## Sources

- KodeKloud pricing: [Capterra](https://www.capterra.com/p/239528/Kodekloud/pricing/), [PricingSaaS](https://pricingsaas.com/companies/kodekloud), [kodekloud.com/pricing](https://kodekloud.com/pricing/); learners: [KodeKloud blog](https://kodekloud.com/blog/1-million-hands-on-lab-learners/); AI course: [AI Agents Fundamentals](https://kodekloud.com/courses/ai-agents-fundamentals)
- iximiuz Labs: [subscription](https://products.iximiuz.com/l/iximiuz-labs-premium-subscription), [lifetime](https://products.iximiuz.com/l/iximiuz-labs-premium-lifetime)
- DeepLearning.AI team plan: [plans and pricing](https://www.deeplearning.ai/business/plans-pricing)
- Course landscape: [DataCamp](https://www.datacamp.com/blog/best-platforms-to-learn-ai-engineering), [Scrimba on AI engineering courses](https://scrimba.com/articles/best-ai-engineering-courses-and-certifications-in-2026), [Scrimba on MCP courses](https://scrimba.com/articles/best-mcp-tutorials-and-courses), [Microsoft Learn labs](https://learn.microsoft.com/labs)
- Jobs: [LinkedIn via Yahoo Finance](https://finance.yahoo.com/news/ai-engineering-tops-list-demand-160600138.html), [DataCamp State of AI Careers 2026](https://www.datacamp.com/resources/whitepapers/state-of-ai-careers-2026), [Dice via CIO Dive](https://www.ciodive.com/news/dice-report-tech-hiring-AI/824893/)
- Developers and agents: [Stack Overflow 2026 survey results](https://stackoverflow.blog/2026/10/06/the-results-of-the-2026-developer-survey-are-here/), [The New Stack](https://thenewstack.io/23-of-devs-regularly-use-ai-agents-per-stack-overflow-survey/?p=22796339)
