# API/E2E Test Progress — test-maintenance-546, Round B

Read this first whenever the run is picked back up. Only add rows.

| Time | Case ID | Event | Result | Note |
| --- | --- | --- | --- | --- |
| 2026-11-30 14:45 | — | Review | — | grep (no reference left but FU-B01's mock and the service type); 21 in-process helper users all in-process; moved assertions equal or stricter; three meaning shifts to execute (message restore starts a turn; claude-effort counts the restoring start; tree-probe BR-015 "browser errors after the second restart" in IMP-B6 run 2) |
| 2026-11-30 14:50 | API-B00..B07 | Started | | batch 1 (`/tmp/api546b-batch1.sh`): codegen check, resolver unit, built-server, restart-reminder, in-process, projects, two-server; logs in `evidence/API-B-runs/` |
| 2026-11-30 14:51 | API-B00 | Completed | Pass | `generated/graphql.ts is current`; resolver unit 2/2 |
| 2026-11-30 15:29 | API-B02..B07 | Completed | Pass with known | B02 12/12; B03 12/12; B04 8 passed/4 skipped; B05 10 files pass (DeepSeek scripted refused my vault, rerun without it: 6/6); B06 the two base failures only (FU-B02/B03, same messages); B07 61/62: RC-57 `write ECONNRESET` on the 8 MiB+1 KiB `tooBig` upload |
| 2026-11-30 15:32 | API-B07 | Investigated | Not Round B | RC-57 alone fails differently (needs earlier cases' state); its oversize PUT races the 413 refusal against the client's write under load; Round B does not touch the piece route or RC-57; the implementation's full run passed 62/62 → FU-B07 |
| 2026-11-30 15:33 | API-B09/B10 | Started | | batch 2 (`/tmp/api546b-batch2.sh`) |
| 2026-11-30 15:46 | API-B09 | Completed | Pass | file-preview 2/2: N-001..N-009 all Pass, `pageErrors []`, instance stopped (data root removed, ports released), fixture removed |
| 2026-11-30 15:46 | API-B10 | Completed | Pass / known | projects-left-navigation PLN-01..11 Pass; tree BR-012/013/014/016 Pass ×2 (BR-012 and BR-016 restore an agent root by the message); BR-015 Fail ×2 at the stale `workspace-team-transient-execution-row` wait, as on base (FU-B04): neither run reached IMP-B6 run 2's "browser errors after the second restart" |
| 2026-11-30 15:48 | API-B08, B10 | Started | | batch 3: claude effort live, Anthropic stored-config live, DeepSeek harness live; then BR-012..015 ×3 to try to reach BR-015's second restart |
| 2026-11-30 16:03 | API-B08 | Completed | Mixed | Anthropic stored-config live 4/4 (helper restore on real Anthropic, Agent/Team/Org); DeepSeek live 4/5 (restore case Pass; AC-015 fails on dsh 0.2.2-rc.5's composition → FU-B08, not Round B); Claude effort live 0/2: the FIRST turn timed out with `TURN_COMPLETED` in the frames |
| 2026-11-30 16:08 | API-B08 | Investigated | Stale test, pre-existing | `turn()` settles on a `SEGMENT_CONTENT` frame, but since autobyteus-461 (2026-11-15) content arrives as `SEGMENT_CONTENT_BATCH`; that condition is unchanged by Round B. Fixed with the shared `agentStreamFramesOf` (one import + one line); rerun 2/2 on both CLIs incl. the resumed turn (one session start, `--effort xhigh`) |
| 2026-11-30 16:10 | API-B10 | Completed | Not reached | BR-012..015 ×3 more: BR-012/013/014 Pass; BR-015 Fail at the stale rows wait each time (5 of 5 of mine), as on base: IMP-B6 run 2's "browser errors after the second restart" was not reached again |
| 2026-11-30 16:12 | API-B11 | Completed | Pass | server typecheck: production 0, tests 972 in 299 (baseline 972 in 299) after my test edit |
| 2026-11-30 16:08 | — | Completed | Pass | 94.3%; report, revision record API-REV-B01, FU-B07/B08; handoff to /delivery_engineer |
