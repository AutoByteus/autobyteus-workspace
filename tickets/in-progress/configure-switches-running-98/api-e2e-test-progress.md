# API/E2E Test Progress: configure-switches-running-98

- Execution coverage report: `api-e2e-execution-coverage-report.md`
- Planned cases: the coverage investigation's Planned Cases (same case IDs)

| Time | Case ID | Event | Result | Note |
| --- | --- | --- | --- | --- |
| 2026-12-27 00:04 | plan | Completed | | Investigation written and committed next; no case has run yet. Next: reused results, then the server build and API-09. |
| 2026-12-27 00:05 | API-14 | Started | | SV-07 alone first (-t), then the whole switch file; build 30f745dc2f |
| 2026-12-27 00:09 | API-14 | Checkpoint | | SV-07 alone passed; now the whole switch file in batch A |
| 2026-12-27 00:09 | API-09 | Started | | batch A: one vitest run, 2 file workers, log ~/hdd_drive/t98-api/logs/batch-a.log |
| 2026-12-27 00:09 | API-09b | Started | | batch A: one vitest run, 2 file workers, log ~/hdd_drive/t98-api/logs/batch-a.log |
| 2026-12-27 00:09 | API-10 | Started | | batch A: one vitest run, 2 file workers, log ~/hdd_drive/t98-api/logs/batch-a.log |
| 2026-12-27 00:33 | API-09 | Completed | Pass | batch A: the five Configure-saving files and the conversation file passed (CONV-03 passed) |
| 2026-12-27 00:33 | API-09b | Completed | Pass | batch A: CONV-C01 passed on the real Codex program |
| 2026-12-27 00:33 | API-10 | Checkpoint | | batch A: EIS 2 passed; 4 start-up timeouts with two files at a time; rerunning alone in batch B |
| 2026-12-27 00:33 | API-14 | Checkpoint | | batch A: SV-07 passed in the whole file; SV-06 failed on my fixture change (leaves[0]); corrected, rerunning in batch B |
| 2026-12-27 00:33 | API-10 | Started | | batch B: the three start-up and shutdown files alone, one at a time |
| 2026-12-27 00:33 | API-14 | Started | | batch B: the whole switch file with the corrected SV-06 |
| 2026-12-27 00:47 | API-14 | Completed | Pass | batch B: the whole switch file 19 of 19, SV-07 and the corrected SV-06 included |
| 2026-12-27 00:47 | API-10 | Checkpoint | | batch B (alone): the busy-run server case passed; three start-up limits still exceeded; timing start-up on this and base builds |
| 2026-12-27 01:11 | API-10 | Completed | Pass | start-up limits exceeded on this host also on base (first start 85-120 s; FU-004); with lengthened limits 4 of 4 pass |
| 2026-12-27 01:21 | API-26 | Started | | MSP-98-1 through test:e2e:mobile-shell (started 01:12) |
| 2026-12-27 01:21 | API-26 | Checkpoint | | that run failed: no mobile-application-menu-button within 30 s after opening the application; cause not yet known, reproducing the case alone with a screenshot |
| 2026-12-27 01:32 | API-26 | Completed | Pass | MSP-98-1 through test:e2e:mobile-shell; the first attempt failed on my case's static page |
| 2026-12-27 01:33 | API-20 | Started | | browser journey, API-20 alone first to prove the harness |
| 2026-12-27 01:36 | API-20 | Checkpoint | | alone: 7 of 7 passed; the journey now closes Configure by its button. Running all browser cases (API-20 to 25, 27 to 29) |
| 2026-12-27 01:59 | API-20..29 | Checkpoint | | full journey: 9 checks passed, 8 cases did not run to their end. Causes found so far: API-25 my test id for Reset to defaults was the Cancel button's; API-24 waited for a runtime-A echo left on B by API-25; API-23 onward the open chat no longer updated after its own model pick (to be reproduced with a control, API-23b/23c planned). Node also logged an incomplete shutdown (inner errors not printed) |
| 2026-12-27 02:00 | API-20..29 | Started | | second full journey: each case from a freshly loaded chat, with API-23b and API-23c |
| 2026-12-27 02:26 | API-23 | Completed | Fail | the open chat keeps the picked model after Save B (header, no notice) although node and Configure are on B; second journey |
| 2026-12-27 02:26 | API-23b | Completed | Fail | after a pick, application work does not show in the open chat until reload; its socket closed at the pick |
| 2026-12-27 02:26 | API-23c, 24, 25, 27, 22, 20-zh | Completed | Pass | second journey |
| 2026-12-27 02:26 | API-20, 21, 29, 28 | Checkpoint | | second journey: failed on my harness (30 s wait reading an absent message delayed the Save past the held turn; API-20 counted before the question was shown). Fixed; rerunning with API-23 |
| 2026-12-27 02:34 | API-20, 21, 28, 29 | Completed | Pass | third journey run; API-23's open-chat check failed again, its other 4 passed |
| 2026-12-27 02:34 | API-22, 24, 25, 27, 23c, 20-zh | Checkpoint | | report rows written from the second run |
| 2026-12-27 02:34 | API-33, API-34 | Started | | live host, real Claude program with the local stand-in model; run alone |
| 2026-12-27 02:39 | API-33, API-34 | Completed | Pass | 6 of 6 checks, real Claude program with the stand-in model |
| 2026-12-27 02:39 | API-30, API-31, API-32 | Started | | live host, real Codex 0.180.0 and provider, gpt-6.1-terra; run alone |
| 2026-12-27 02:43 | API-30 | Completed | Pass | real Codex: unspoken conversation answered on the new model, no lost session |
| 2026-12-27 02:43 | API-31, API-32 | Checkpoint | | first run: API-31's one failure was my demand for a runtime-changed row on a same-runtime model change; API-32: the background command was gone after the Save, which answered 'switched' (to be told apart by the control API-32b) |
| 2026-12-27 02:43 | API-31, API-32b, API-32 | Started | | live Codex again, alone |
| 2026-12-27 02:51 | API-31 | Completed | Pass | real Codex: a setting and a model switch at Save, same session |
| 2026-12-27 02:51 | API-32b | Completed | Pass | control: with no Save the background command runs its 90 s after its turn |
| 2026-12-27 02:51 | API-32 | Completed | Fail | a Save 10 s after the turn answered 'switched' and the command was dead 3 s later (19 s of 90) |
| 2026-12-27 02:51 | API-35, API-36 | Started | | live Codex and Claude (stand-in model) on one node, alone |
| 2026-12-27 03:02 | API-35 | Completed | Pass | there and back with agent and two members, restart before the return's messages; turn records read from the run's Codex sessions (the script's matcher was wrong) |
| 2026-12-27 03:02 | API-36 | Completed | Pass | signed-out Codex: the chat says why; answered after sign-in |
| 2026-12-27 03:02 | API-35b | Started | | the lost-session line seen in API-35: with and without a restart |
| 2026-12-27 03:06 | API-35b | Completed | Pass | answered in all three; a lost-session line appears only for Codex after switch plus restart (observation O-1) |
| 2026-12-27 03:06 | API-37 | Started | | real Antigravity CLI with the host sign-in, alone |
| 2026-12-27 03:11 | API-37 | Completed | Not Tested | the CLI refused both turns: individual quota reached, resets in about 4 h; switch, launch on the new model and no lost-session line were seen |
| 2026-12-27 03:11 | API-39 | Started | | conversations made on the base build, switched by this one; alone (changes dist) |
| 2026-12-27 03:16 | API-39 | Checkpoint | | run 1: 5 PASS, 2 FAIL of my assertions; rerun captures the hand-over text and restarts the base build as control |
| 2026-12-27 03:28 | API-08 | Started | | rerun on the code head: the reuse of IMP-01 did not hold for AutoByteus |
| 2026-12-27 03:35 | API-39 | Completed | Pass | runs 1 to 4; base data is read and switched by this build; my hand-over assertion was wrong for spoken conversations and right for the unspoken one (see API-08) |
| 2026-12-27 03:35 | API-08 | Completed | Fail | S3: the unspoken AutoByteus conversation gets a hand-over after a model-only Save (AC-016 b); 16 of 17 pass |
| 2026-12-27 03:35 | API-42 | Started | | team member's chat in the web app; first drive of the new case |
| 2026-12-27 03:39 | API-42 | Completed | Pass | 4 of 4; the member's chat keeps its connection through a pick, so F-1 is a single agent's chat only |
| 2026-12-27 03:39 | API-11 | Started | | unmodified web configuration probe |
| 2026-12-27 03:46 | API-11 | Checkpoint | | run 1 timed out waiting for Enter; rerun of a copy that records the entry reason |
| 2026-12-27 03:51 | API-11 | Checkpoint | | cause: signed-out agy offers no model for the fixture's Team; rerun unmodified with the scripted Antigravity CLI |
| 2026-12-27 03:53 | API-11 | Completed | Pass | 7 of 7, unmodified, with the scripted agy; run 1 failed for a signed-out real agy (FU-006) |
| 2026-12-27 03:55 | API-40 | Completed | Pass | catalog, contract-dist, licensing, hygiene, secret gate on 6dc5088766; server typecheck at baseline |
| 2026-12-27 03:55 | round | Completed | Fail | F-1, F-2, F-3; 73%; API-37 and API-12 next round; scratch removed |
| 2026-12-27 07:08 | plan (round 2) | Completed | | Round 2 plan written for 166b619beb; next: server build, then the three rechecks. |
| 2026-12-27 07:09 | API-08 | Started | | unspoken-conversation.mjs on the rebuilt server. |
| 2026-12-27 07:09 | API-50 | Started | | unspoken-conversation.mjs on the rebuilt server. |
| 2026-12-27 07:17 | API-08, API-50 | Completed | Pass | 28 checks of unspoken-conversation.mjs, none failed; S9 added and to be run. |
| 2026-12-27 07:17 | API-23, API-23b (with API-20 to 29, 42) | Started | | full browser-journey.mjs on the rebuilt server. |
| 2026-12-27 07:24 | API-08, API-50 (S9) | Completed | Pass | unspoken-conversation.mjs again with S9a/S9b: 34 checks, 34 Pass, error null. Application-ended conversations switch at the Save and answer on the saved model with no hand-over or line. |
| 2026-12-27 07:33 | API-51 | Started | | application-agent-conversation-switch.e2e.test.ts, whole file, with the new SV-09. |
| 2026-12-27 07:41 | API-51 | Completed | Pass | whole switch file: 21 tests passed, SV-09 among them (417 s). |
