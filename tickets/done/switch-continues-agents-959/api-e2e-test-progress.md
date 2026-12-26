# API/E2E Test Progress

Your own progress log while tests run. The conversation can be compacted in the middle of a run, and afterwards you may not remember which cases already ran, which one was running, or how they ended. This file tells you. Read it first whenever you pick the run back up, or are unsure what has already run.

- Write a `Started` row right before a case begins and a `Completed` row with its result right after it ends, before the next case starts. During a long case, add `Checkpoint` rows.
- Only add rows; never change earlier ones.
- Keep it to progress. What a case ran, its evidence and what it proves go into the execution report's Cases table when the case completes.

- Execution coverage report: `api-e2e-execution-coverage-report.md` (this folder)
- Planned cases: the coverage investigation's Planned Cases (same case IDs)
- Helpers (outside the repository): `/tmp/959-api/{ev.sh,progress-row.sh}`

| Time | Case ID | Event (`Started`/`Checkpoint`/`Completed`) | Result (`Pass`/`Fail`/`Blocked`/`Not Tested`) | Note (what is running and where, what to do next) |
| --- | --- | --- | --- | --- |
| 2026-12-26 10:45:26 | BUILD | Started |  | server build for built-server cases |
| 2026-12-26 10:46:03 | BUILD | Completed | Pass | evidence/API-00-server-build.log |
| 2026-12-26 10:46:21 | E2E-02 | Started |  | restart built-server, -t usage limit |
| 2026-12-26 10:46:48 | E2E-02 | Completed | Fail | evidence/API-E2E-02-*.log, first run |
| 2026-12-26 10:47:00 | E2E-02 | Started |  | rerun after fixing my test's Team tree read |
| 2026-12-26 10:47:48 | E2E-02 | Completed | Fail | evidence/API-E2E-02-*.log |
| 2026-12-26 10:48:08 | E2E-02 | Started |  | rerun after fixing my test's Team send format |
| 2026-12-26 10:48:58 | E2E-02 | Completed | Fail | evidence/API-E2E-02-*.log |
| 2026-12-26 10:49:05 | E2E-02 | Started |  | rerun after adding command_id to my Org send |
| 2026-12-26 10:50:08 | E2E-02 | Completed | Fail | evidence/API-E2E-02-*.log |
| 2026-12-26 10:50:41 | E2E-01 | Started |  | org-units, -t usage limit; with E2E-02 in one vitest run, 2 workers |
| 2026-12-26 10:50:41 | E2E-02 | Started |  | with windows reopened after the restart |
| 2026-12-26 10:51:45 | E2E-01+02 | Checkpoint | exit 1 | evidence/API-E2E-01-02-*.log |
| 2026-12-26 10:52:44 | E2E-02 | Started |  | final version with a delegated run |
| 2026-12-26 10:53:50 | E2E-02 | Completed | Fail | evidence/API-E2E-02-*.log |
| 2026-12-26 10:56:03 | E2E-02 | Started |  | delegator fixed |
| 2026-12-26 10:57:03 | E2E-02 | Completed | Fail | evidence/API-E2E-02-*.log |
| 2026-12-26 10:57:03 | J-AGY | Started |  | real agy probe; temp file tests/e2e/runtime/zz959/ (remove after) |
| 2026-12-26 10:57:04 | J-AGY | Completed | Fail | evidence/API-J-AGY-*.log |
| 2026-12-26 10:57:19 | J-AGY | Started |  | real agy probe, fixed file name; with agents suite in one vitest run |
| 2026-12-26 10:57:19 | E2E-03 04 05 | Started |  | agents suite, whole file |
| 2026-12-26 11:01:02 | J-AGY+E2E-03-05 | Checkpoint | exit 1 | evidence/API-J-AGY-and-E2E-03-05.log |
| 2026-12-26 11:02:07 | J-AGY | Completed | Pass | real agy 1.6.4 behind the fence: both continued once, idle not woken |
| 2026-12-26 11:02:07 | E2E-03, E2E-04 | Completed | Pass | in the same run |
| 2026-12-26 11:02:07 | E2E-05 | Completed | Fail (test mistake) | my test made a second 'Delegated worker' definition, so the address was ambiguous; fixed, rerun |
| 2026-12-26 11:02:47 | J-01, J-02, J-03 | Started |  | real Codex, Claude, Grok behind the fence; with agents suite (E2E-05 rerun) |
| 2026-12-26 11:09:10 | J-01-03+agents | Checkpoint | exit 1 | evidence/API-J-01-03-and-agents-suite.log |
| 2026-12-26 11:09:44 | E2E-05 | Completed | Pass | agents suite whole file passed after the test fix; evidence/API-J-01-03-and-agents-suite.log |
| 2026-12-26 11:09:44 | J-01, J-02, J-03 | Completed | Fail (probe mistakes) | Claude: model answered a trailing system item; Grok: wrong read-tool argument; Codex: no request counted. Rerun |
| 2026-12-26 11:09:44 | J-01, J-02, J-03 | Started |  | second run, three probe files only |
| 2026-12-26 11:17:32 | J-01 | Completed | Pass | real codex 0.180.0; evidence/API-J-01-03-real-programs.log |
| 2026-12-26 11:17:32 | J-02 | Completed | Pass | real Claude Code 2.1.358; same log |
| 2026-12-26 11:17:32 | J-03 | Completed | Pass | real grok 2.0.25 (working agent only); same log |
| 2026-12-26 11:18:18 | REP-02, REP-03 | Started |  | 202 server files: llm-providers unit/integration, remaining e2e of the picked groups with scripted gates, org-units and restart suites again |
| 2026-12-26 13:01:35 | REP-02, REP-03 | Checkpoint | exit 1 | evidence/API-REP-02-03-server-suites.log |
| 2026-12-26 13:02:27 | REP-02, REP-03 | Completed | 7 files failed | 166 passed, 29 skipped of 202; rerunning the failed files alone after test:integration:prepare |
| 2026-12-26 13:24:55 | REP-05 | Completed | Pass | background-task-status-count: 4 passed, 2 skipped (live); evidence/API-REP-03-rerun-failed-files.log |
| 2026-12-26 13:24:55 | E2E-01 | Completed | Pass | org-units file 5 of 5 in the same log |
| 2026-12-26 13:24:55 | E2E-02 | Started |  | whole restart file and every user of the test node helper after its numbering fix |
| 2026-12-26 13:33:15 | E2E-02 | Completed | Fail (product) | restart file: first case passes, second: Org agent 0 and Org Team member 0; evidence/API-E2E-02-restart-file-and-guard.log |
| 2026-12-26 13:33:15 | E2E-03, E2E-04, E2E-05 | Completed | Pass | agents suite 21 of 21 again with the other helper users; evidence/API-E2E-account-suites-final.log |
| 2026-12-26 13:33:16 | REP-04 | Started |  | fresh clone: gates, frozen install, macOS desktop build |
| 2026-12-26 13:38:24 | UI-01 | Started |  | temporary zh-CN case in the phone probe (MSP-959-1), then the desktop probe |
| 2026-12-26 13:48:24 | UI-01 | Completed | Pass | phone and desktop probes with temporary zh-CN steps (reverted); screenshots evidence/UI-01-* |
| 2026-12-26 13:48:24 | REP-04 | Completed | Pass (signing Not Tested) | evidence/API-REP-04-fresh-start-build.log |
| 2026-12-26 13:48:24 | REP-06, REP-07, REP-08 | Completed | Pass | typechecks and source-reading checks |
| 2026-12-26 13:51:51 | REP-03 (BSV on base) | Completed | Fail on base too | evidence/API-REP-03-bsv-on-base.log; FU-007 |
| 2026-12-26 13:55:06 | REP-09 | Completed | Pass | module cycle check: no new reciprocal pair; 3 findings, same as IMP-19 |

## Round 2 (from 15:35, HEAD 7ffed03cd9)

| Time | Case | Event | Result | Note |
| --- | --- | --- | --- | --- |
| 2026-12-26 15:34:17 | E2E-02, E2E-06, E2E-01, E2E-03 to 05 | Started |  | server build at HEAD, then the three account suites |
| 2026-12-26 15:39:54 | E2E-02, E2E-06, E2E-01, E2E-03 to 05 | Completed | Pass | 3 files passed; evidence/API-R2-account-suites.log |
| 2026-12-26 15:39:54 | E2E-07, E2E-08 | Started |  | two new cases in the agents suite |
| 2026-12-26 15:41:27 | E2E-07, E2E-08 | Completed | Pass | evidence/API-R2-E2E-07-08.log |
| 2026-12-26 15:42:41 | REP-11 | Started |  | test:integration:prepare, then 40 e2e files that stop, restart or shut down runs, scripted gates on |
| 2026-12-26 17:02:20 | REP-11 | Completed | Pass | 33 files passed, 7 skipped (live), 279 tests passed; evidence/API-R2-REP-11-e2e.log |
| 2026-12-26 17:02:39 | UI-02 | Started |  | temporary case UI959 in the desktop probe, built server at HEAD |
| 2026-12-26 17:04:09 | UI-02 | Checkpoint |  | first run: my setup left Codex signed out; fixed, rerunning |
| 2026-12-26 17:05:58 | UI-02 | Checkpoint |  | second run: the journey typed before the run had loaded; fixed, rerunning |
| 2026-12-26 17:08:25 | UI-02 | Completed | Pass | third run, after two faults of my own setup; evidence/API-R2-UI-02-desktop-journey.log and UI-02-*.png |
| 2026-12-26 17:11:36 | REP-05 | Started |  | background task count suite again (it stops a run) |
| 2026-12-26 17:13:11 | REP-05 | Completed | Pass | 4 passed, 2 live skipped; evidence/API-R2-REP-05-background-task-count.log |
| 2026-12-26 17:13:17 | E2E-07 | Started |  | again, with the member he already continued |
| 2026-12-26 17:17:10 | E2E-03 to 08 (agents suite whole) | Started |  | 24 cases together at 423eda03e4 |
| 2026-12-26 17:21:54 | E2E-03 to 08 (agents suite whole) | Completed | Pass | 24 passed; evidence/API-R2-agents-suite-final.log |
| 2026-12-26 17:22:17 | REP-15, REP-16 | Started |  | desktop account probe whole, then phone account cases |
| 2026-12-26 17:31:31 | REP-16 | Checkpoint |  | 15 of 15 cases Pass; probe Fail on 5 refused connections of the lossy phone under case 10; running again |
| 2026-12-26 17:36:13 | REP-16 | Checkpoint |  | second run failed the same way; third run with the probe's teardown order swapped (temporary), to show the cause |
| 2026-12-26 17:40:42 | REP-16 (base) | Started |  | temporary worktree of e1f0d68ee4: install, server build, the 15 phone cases |
| 2026-12-26 17:56:38 | REP-16 (base) | Completed | Fail, the same way | base e1f0d68ee4: 15 of 15 cases Pass, probe Fail on 11 refused connections of the lossy phone under case 10 |
| 2026-12-26 17:57:34 | REP-15 | Completed | Pass | desktop account probe whole; evidence/API-R2-REP-15-desktop-probe.log |
| 2026-12-26 17:57:34 | REP-16 | Completed | Pass (15 of 15 cases) | probe verdict Fail through its own teardown, same on base; FU-008 |
