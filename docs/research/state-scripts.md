# Script: where a chat agent's conversation lives when it runs on two replicas

Idea 23 in [ideas.md](../ideas.md) ("Two replicas, one customer, two refunds. Where does a
conversation live?"), Module 5 "Runtime and durability". Built on the lab `split-brain-chat`
("Two replicas, two different conversations": its brief, manifest, the shipped
`workspace/agent/replica.py`, the reference solution and the three checks). Vocabulary, sources and
the real output used on the monitor are in [state-vocabulary.md](state-vocabulary.md). Writing
rules: [../video-prompt.md](../video-prompt.md) and [../channel-kit.md](../channel-kit.md); board
rules and tricks: [../shorts.md](../shorts.md) ("Studio", "Design rules", "Drawing tricks").

Status: **draft, not approved**. The owner asked for this one to run straight through to a draft
(pipeline steps 3-5), and reviews the narrative and the draft together; any line the owner changes
goes back through step 4.

## What the lab does and doesn't do (read before changing a line)

- The desk is two replicas behind a router that round-robins turns and retries a failed turn once,
  on the next replica. The video calls the router a **load balancer** (its docstring: "It does the
  two things a load balancer does").
- The shipped replica keeps conversations in a module-level dict (`_HISTORY`); it still writes every
  row to the store, it just never reads it back.
- The double refund is **not** caused by the dict. The provider performs Priya's refund, the
  connection drops, the router retries on the other replica, and that replica has no record of the
  first attempt. Moving the conversation to the store alone leaves it (the manifest: "it survives
  the forgetting being fixed"). The video says so ("a different cause").
- The fix has three parts in the solution; the video teaches two (read the thread from the store;
  write a checkpoint with the replica's own reference before the call and ask the provider about it
  on a retry). The third (don't append a row twice on a retried turn, C-4475) is left to the lab.
- The lab's word is `client_ref`; the video says **idempotency key** (Stripe's term for a
  client-chosen key used to recognise retries). The lab's provider doesn't de-duplicate on it; the
  replica asks "was this reference performed?". The narration only claims what both share.
- Pinning (sticky sessions) is graded as wrong by `both-replicas-take-turns`.

## Facts and where they come from

| Fact | Source | Status |
|---|---|---|
| Two replicas behind a round-robin router that retries a failed turn once on the next replica | `agent/router.py`, manifest | lab-real |
| The shipped replica keeps the conversation in a dict in its own memory | `workspace/agent/replica.py` (`_HISTORY = {}`) | lab-real |
| Priya's account went to replica one (r1), her amount (42.50) to replica two (r2); at turn 4, r1 replied knowing only `account` | captured run (vocabulary §4) | lab-real |
| Sticky sessions (session affinity) bind a session to one target | AWS ALB docs | sourced |
| A pinned conversation can't survive its replica going away | reference solution docstring; twelve-factor ("Sticky sessions are a violation ...") | lab-real + sourced |
| Stateless: the replica holds nothing between turns and reads the thread from the store | reference solution; twelve-factor | lab-real + sourced |
| Reading the store costs a round trip per turn | reference solution docstring | lab-real |
| After the fix r1 answers turn 4 knowing `account,amount` | captured run | lab-real |
| Priya's refund was performed, then the connection dropped; the retry refunded 42.5 again | captured run (provider log), manifest | lab-real |
| A dropped connection says nothing about whether the money moved | brief, provider docstring | lab-real |
| The fix picks `turn-C-4471-3`, writes it as the turn's checkpoint, sends it as `client_ref`; the retry asks the provider and doesn't refund again; one refund in the provider's log | reference solution, captured run | lab-real |
| A client-chosen idempotency key lets a retry be recognised | Stripe API docs | sourced |
| The lab has three checks | manifest | lab-real |

## Hook options

All three share the picture at 0 s: the question as the board title, a stick figure with a phone,
then two replica boxes and a red "refund 42.50 ×2" chip (the lab's real amount and outcome).

- **A. The idea's own question, plainly (recommended).** Title: "Where does the conversation live
  when you run two replicas?" Voice: "Where does a chat agent's conversation live when you run two
  replicas? If it lives in the process's memory, customers end up repeating themselves, and one of
  them gets refunded twice." It names the topic (conversation state, replicas) in the words people
  search with, and the second sentence gives both symptoms the video pays off.
- **B. Interview question.** Title: "Your chat agent runs on two replicas. Where's the
  conversation?" Voice: "Your chat agent runs on two replicas behind a load balancer. Where do you
  keep the conversation? Keep it in process memory, and one customer gets refunded twice." A real
  system-design question; costs one more sentence before the example.
- **C. Debugging question.** Title: "Why did two replicas refund one customer twice?" Voice: "Why
  would scaling a chat agent to two replicas refund one customer twice? Because the conversation
  lives in the process's memory, and that breaks in two ways." The strongest gap, but it promises the
  refund is caused by the memory alone, which the lab says is only half true.

## Video 1. Where does a chat agent's conversation live when you run two replicas?

- **id** `conversation-state-two-replicas` · **idea** keep the conversation and each turn's
  progress in a shared store, so replicas are stateless and a retry finishes a turn instead of
  repeating it · **running example** Priya (C-4471) and the lab's billing desk · 7 scenes, 14 pages
  (studio theme: at most five things a board, one key term written per page).
- Colours: the replicas blue (the thing in use), the conversation store and anything fixed green,
  the idempotency key and the checkpoint's reference yellow, red only for failures (the reply that
  forgot, the lost connection, the second refund, the crashed replica); Priya, the load balancer,
  the provider and the terms white.
- Pace: the house defaults; tempo 0.89 for the stock voice, as the reindex video.
- Real on the monitor: the store's thread for C-4471 (shipped and fixed) and the provider's log for
  C-4471 (shipped and fixed), all captured 2026-12-11 (vocabulary §4). Real on the board: `_HISTORY
  = {}`, `turn-C-4471-3`, the checkpoint value `instructed: turn-C-4471-3`, 42.50, AC-4471.
  Illustration: the stick figure, the packets, the "×" on the lost connection, the "lost" stamp, the
  recap panels.

| # | SCENE / PAGE | ON SCREEN | VOICE | NOTE |
|---|---|---|---|---|
| 1 | **S1 The question** · Hook | the title and a stick figure with a phone at 0 s; [two replicas] "replica 1" and "replica 2" (blue); [refunded twice] a red chip "refund 42.50 ×2" | Where does a chat agent's conversation live when you run two replicas? If it lives in the process's memory, customers end up repeating themselves, and one of them gets refunded twice. | Hook A. The amount and the double refund are the lab's. |
| 2 | S1 · Load balancer | erase; [A replica] the two replicas; [A load balancer] "load balancer" above them, arrows down; [round-robin] the term; [each turn goes] packets "turn 1" to replica 1, "turn 2" to replica 2 | A replica is one copy of the same service. A load balancer in front spreads requests across the copies, here with round-robin, so each turn goes to the next replica in line. | Background, one page. The lab's router.py round-robins. |
| 3 | **S2 Forgetting** · Two halves | erase; Priya at the top; [Replica one takes] replica 1 with `_HISTORY = {}`; [account number] "account AC-4471" under it; [lands on replica two] replica 2 and "amount 42.50" under it | Say Priya is chatting with a billing agent. Replica one takes her first turn and keeps her account number in a dictionary in its own memory. Her second turn, the amount of 42.50, lands on replica two. | Real: the dict, the facts, which replica took which turn (captured run). |
| 4 | S2 · In-process state | erase; [in-process state] the term; the two replicas as memory boxes holding "account" and "amount"; [On turn four] the monitor: the store's thread for C-4471, "turn 4 r1 knew account" in red | Keeping it there is called in-process state, and it splits her conversation in two. On turn four, replica one replies knowing only her account, as if she never gave the amount. | Real terminal (shipped run). |
| 5 | **S3 Sticky sessions** · Pin it | monitor closes, erase; [sticky sessions] the term; load balancer, replica 1, replica 2; [every turn] a packet "every turn" to replica 1; replica 2 dimmed | A common fix is sticky sessions, also called session affinity, where the load balancer sends every turn of a conversation to the replica that started it. | AWS ALB docs. |
| 6 | S3 · The pinned replica goes | same board; [crashes] replica 1 struck out in red, a "lost" stamp; [a second replica] ring on replica 2 | That stops the forgetting, but each conversation still lives in one process. If that replica crashes or is redeployed, its conversations are lost, and surviving that is the point of a second replica. | Solution docstring; graded by both-replicas-take-turns. |
| 7 | **S4 Stateless** · The store | erase; [stateless] the term; the two replicas; [conversation store] the store (green) under them, an arrow from it to each replica; [reads the whole thread] a packet "thread" rides to replica 1 | The fix is to make the replicas stateless, meaning they keep nothing between turns. Before it answers, a replica reads the whole thread, every turn so far, from a shared conversation store. | Reference solution (read_thread). |
| 8 | S4 · Any replica, any turn | same board; [a round trip] a packet rides to replica 2; [any replica] ring on both; [turn four] the monitor: the fixed thread, "account,amount" in green | That costs a round trip to the store per turn, and in return any replica can take any turn. Replica one now answers turn four knowing the account and the amount. | Real terminal (fixed run). |
| 9 | **S5 The second refund** · Lost connection | monitor closes, erase; replica 2 and "payments provider"; [moves the money] a packet "refund 42.50" rides to the provider; [connection drops] the reply arrow back, dashed red, with a red "×" | The double refund has a different cause. On turn three the payments provider moves the money, and then the connection drops before its reply gets back. | Real: C-4471's first instruction is performed_then_dropped (captured log). Which replica took the first attempt is inferred from the round-robin. |
| 10 | S5 · Retry | same board; [retries the turn] the term "retry", replica 1 appears; [refunds 42.50 again] the monitor: the provider's log, both refund lines in red | That error doesn't tell you whether the money moved. The load balancer retries the turn on the other replica, which has no record of the first attempt, so it refunds 42.50 again. | Real terminal (shipped run). |
| 11 | **S6 Checkpoint** · Idempotency key | monitor closes, erase; [idempotency key] the term and a yellow `turn-C-4471-3` chip by replica 2; [as a checkpoint] a green card "checkpoint · in the store": `instructed: turn-C-4471-3`; [sends the key] the provider, a packet "refund + key" | So before calling the provider, the replica picks an idempotency key, a reference it chooses itself, and saves it in the store as a checkpoint, a note of how far the turn got. Then it sends the key with the refund. | Reference solution (instruction_reference, write_checkpoint, client_ref). |
| 12 | S6 · The retry asks | erase; replica 1, the checkpoint card, the provider; [finds that checkpoint] arrow card → replica 1; [asks the provider] a packet "performed?"; [gets a yes] a green packet "yes" back; [one refund] the monitor: the fixed provider log, one line, green | The retry finds that checkpoint, asks the provider whether the key was carried out, gets a yes, and replies without refunding. The provider's log shows one refund. | Real terminal (fixed run). |
| 13 | **S7 The recipe** · Recap | monitor closes, erase; title "The recipe"; [the conversation] panel 1 "thread in the store"; [checkpoint] panel 2 "checkpoint first"; [stateless] panel 3 "stateless replicas"; [any replica] ring on panel 3 | Keep the conversation and each turn's checkpoint in the store, and keep the replicas stateless. Then any replica can take any turn, and a retry finishes a turn instead of repeating it. | |
| 14 | S7 · Call to action | erase: "Open the lab" and the lab's name | Open the lab, Two replicas, two different conversations, and fix the billing desk until all three checks pass. | The lab has three checks. |

429 spoken words; at the tempo-0.89 voice (about 178 words a minute while speaking) about 2:25 of
voice, about 2:45 with the page gaps.

## Self-review (2026-12-11)

- Mirrored contrasts, dramatic fragments, colon reveals, "That's why": none. "That's called
  in-process state" was rewritten to "Keeping it there is called in-process state".
- Every "so": p2 (round-robin is why each turn goes to the next replica), p10 (no record is why it
  refunds again), p11 (the missing record is why the key is saved first). "So the recipe" was cut.
- Questions to the viewer: only the hook.
- One word per thing: replica (never instance/pod), load balancer (never router in the voice), store,
  thread, checkpoint, idempotency key, provider.
- Terms glossed once: replica, load balancer, round-robin (p2), in-process state (p3-4),
  sticky sessions (p5), stateless (p7), thread (p7), idempotency key and checkpoint (p11).
- Longest page: p11, 214 characters (limit 240).


## Production extras (owner approved 2026-12-12)

- **Narration:** `docs/transcripts/state/site-cut.txt` (site) and `tiktok-cut.txt` (TikTok, no lab mentions); connected-pages rewrite, awaiting final approval.
- **Extra sound:** "Cash Register, Kaching, Money" (`epidemic_sound:6caad476-d3e4-44ad-afa1-1e9187c46bd0`), on each refund; the second one pitched down a semitone. Download fresh per delivered video (licence rule).
- **Opening shot (saved, not used for now; scripts/shorts/openers/state.mp4):** a chat bubble splits in two between two identical servers. Higgsfield canvas db60dd1d-fc53-45e7-a484-538021f4d054, node `ddfc0f45-5ec6-4d5f-953a-2592d83776d2`, Seedance 2.5, 9:16, 5 s, 35 credits.
