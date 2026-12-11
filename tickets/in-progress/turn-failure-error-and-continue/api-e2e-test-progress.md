# API/E2E Test Progress

Your own progress log while tests run. The conversation can be compacted in the middle of a run, and afterwards you may not remember which cases already ran, which one was running, or how they ended. This file tells you. Read it first whenever you pick the run back up, or are unsure what has already run.

- Execution coverage report: `tickets/in-progress/turn-failure-error-and-continue/api-e2e-execution-coverage-report.md`
- Planned cases: the coverage investigation's Planned Cases (same case IDs)

| Time | Case ID | Event (`Started`/`Checkpoint`/`Completed`) | Result (`Pass`/`Fail`/`Blocked`/`Not Tested`) | Note (what is running and where, what to do next) |
| --- | --- | --- | --- | --- |
| 2026-12-11T10:00Z | API-01 | Completed | Pass | `env -u NODE_ENV pnpm -C autobyteus-server-ts build` on HEAD b370c5009d: 0 TS errors, bootstrap smoke passed (`/tmp/api83/build.log`); tools: pnpm shim `/tmp/api83-bin/pnpm` |
2026-12-11T10:06Z | API-10 (TFC-01) | Started | — | first run of the new durable E2E (turn-failure-continue-built-server.e2e.test.ts), Team member live
2026-12-11T10:07Z | API-10 (TFC-01) | Completed | Pass | first run on HEAD b370c5009d: 1 passed in 4.2 s (/tmp/api83/tfc-run1.log); Team member live failure, Continue accepted once, second already_continued
2026-12-11T10:07Z | API-11/API-12 (TFC-02, TFC-03) | Started | — | Team stopped + server restarted, Continue and Switch and continue
2026-12-11T10:08Z | API-11/API-12 (TFC-02, TFC-03) | Checkpoint | — | run 1: my test's list query shape was wrong (listWorkspaceRunHistory returns workspace groups; test authoring error, not a product failure); fixed, rerunning
2026-12-11T10:11Z | API-11 (TFC-02) | Completed | Pass | run 4 (/tmp/api83/tfc-run4.log): Team stopped, server restarted, Continue on the lead accepted once; never-failed member not_continuable; lists keep Error
2026-12-11T10:11Z | API-12 (TFC-03) | Checkpoint | — | run 4: switch_refused 'its runtime does not offer it' because after a restart the model catalog was not read yet; a real client reads availableAgentRuntimes + fallbackLaunchSuggestion in the picker first: test now does the same (test authoring), rerunning with TFC-04..08 added
2026-12-11T10:24Z | API-13 (TFC-04/04b) | Checkpoint | — | TFC-04b diagnostic: a stopped Org's run-status answer is not_found with agents [] (rows all hold the Org's own run) -> Org member rows cannot read Error after Stop; candidate Fail vs REQ-004. TFC-05..08 pass (run 6/5); TFC-09..12 added
2026-12-11T10:24Z | API-10..API-20 (TFC-01..12) | Started | — | whole new file run 11, /tmp/api83/tfc-run11.log
2026-12-11T10:35Z | API-13 (TFC-04, 04d, 04e, 04f) | Checkpoint | Fail (candidate) | Org stopped (with or without restart): Continue on a direct unit returns not_accepted twice; running Org (TFC-04c) accepted; Team stopped (TFC-02/03) accepted -> Org-restore path does not activate the unit (hypothesis). TFC-04b: stopped Org run-status answers not_found, agents [] -> Org rows cannot read Error. TFC-10 agree 6/6 (named residual not reached), TFC-11 native card text == wire ERROR text
2026-12-11T10:47Z | API-10..API-20 (TFC-01..12) | Started | — | final whole-file run 20 (CMD-TFC) on HEAD b370c5009d, /tmp/api83/tfc-run20.log
2026-12-11T10:51Z | API-10..API-20 (TFC-01..12) | Completed | Pass except Org | run 20: Tests 5 failed | 13 passed (18); failed = TFC-04, 04b, 04d, 04e, 04f (stopped Org); same five as run 18
2026-12-11T10:54Z | API-13 / API-13b (TFC-04*) | Completed | Fail | run 21 (-t TFC-04) with the node's log in the failure message: not_accepted / switch_refused 'no live run on this node holds the agent'; the node logged no thrown error; controls TFC-04c, TFC-04g pass
2026-12-11T10:48Z | API-21 (agy-failure-transport) | Completed | Fail (out of scope) | 10 passed | 14 failed | 1 skipped; Team/Org scope cases wait for ERROR on the root stream (autobyteus-688 C-6 removed it); FU-007 added (urgent), Solution Designer told
2026-12-11T10:49Z | API-47 | Completed | Pass | stale-assertion search: no hit (evidence/API-47-stale-assertion-search.txt)
2026-12-11T10:57Z | API-46 (UL-16) | Completed | Pass | live Model Router (test vault, Anthropic key only): 1 passed | 15 skipped, 13 s
2026-12-11T11:00Z | API-30..33, 40, 41, 42, 44, 48 | Completed | Next Round | not run against code that must change (API-13 / API-13b); see the report
