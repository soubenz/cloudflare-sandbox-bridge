# Opening shots

AI-generated openers (Higgsfield, 9:16, 720x1280, 5 s; Happy Wan is the default model for new openers: 10 credits a shot against Seedance 2.5's 35, and the owner judged it the safer look), stored without their generated audio. They play for 3 to 5 seconds under a video's hook line, then cut to the chalkboard. Real terminal output always stays our own footage. A video uses one with `opener: { video: scripts/shorts/openers/<file>.mp4, seconds: <3-5> }` (docs/shorts.md, "Opening shot").

| File | Video | Status | Higgsfield node (canvas db60dd1d-fc53-45e7-a484-538021f4d054) |
|---|---|---|---|
| `tracing.mp4` | What is distributed tracing? | **In use** (Happy Wan, owner chose it 2026-12-13) | `a2d9e94f-0adb-4b3d-8ad5-444594693a17` |
| `tracing-seedance.mp4` | What is distributed tracing? | Replaced by the Happy Wan take; kept | `825ed95f-c49b-4ff8-85ef-67e5a33ddca0` |
| `state.mp4` | Where does a chat agent's conversation live? | Saved, not used for now (Seedance) | `ddfc0f45-5ec6-4d5f-953a-2592d83776d2` |
| `golden-path.mp4` | What is a golden path? | Saved, not used for now (Seedance) | `36425da6-5ac6-49df-b858-ae865fc93989` |

Prompts are in `docs/research/<topic>-scripts.md`, under "Production extras".
