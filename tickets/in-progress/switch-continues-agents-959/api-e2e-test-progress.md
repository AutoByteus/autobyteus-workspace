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
