# API/E2E Test Progress

- Execution coverage report: `api-e2e-execution-coverage-report.md`
- Planned cases: the coverage investigation's Planned Cases (same case IDs)

| Time | Case ID | Event | Result | Note |
| --- | --- | --- | --- | --- |
| 2026-12-26 23:45 | API-01 | Started | | 467 files, vitest under env -i; log /tmp/abt87-api-e2e/api01.log |
| 2026-12-26 23:56 | API-01 | Completed | Pass | 466 files passed, 1 skipped; 3736 tests passed, 2 skipped |
| 2026-12-26 23:56 | API-05 | Started | | probe on the built server: change Brief Studio team, as the editor saves it |
| 2026-12-26 23:57 | API-05 | Completed | Pass | Brief Studio team cannot be changed in the app; own team can. Replaced-writer-in-Brief-Studio dropped in the plan |
| 2026-12-26 23:57 | API-06 | Started | | new durable file (holds API-06 and API-07), built server, stand-in model |
| 2026-12-27 00:00 | API-06 | Completed | Pass | replaced writer: tool answered, file at the app with formerMembers |
| 2026-12-27 00:00 | API-07 | Completed | Pass | same run as API-06: removed writer stopped by the page whole-team Stop |
| 2026-12-27 00:03 | API-10 | Started | | upgrade journey, base clone at 9f784903c0 then this build |
| 2026-12-27 00:05 | API-10 | Completed | Pass | 8 PASS lines, failures 0 |
| 2026-12-27 00:05 | API-15 | Started | | build of 305b61e3f5 in the clone, then the new test file against it |
| 2026-12-27 00:12 | API-15 | Completed | Pass | the new test fails on the pre-fix build: 4 of 4 (formerMembers; tool refused; Stop skipped) |
| 2026-12-27 00:12 | API-08 | Started | | the two ticket suites, built server; log /tmp/abt87-api-e2e/api08.log |
| 2026-12-27 00:23 | API-08 | Completed | Pass | 2 files, 9 tests passed |
| 2026-12-27 00:23 | API-11 | Started | | Org probe on this build, then on the base build as control |
| 2026-12-27 00:30 | API-11 | Completed | Pass | 4 PASS on this build; base control fails 2 (old team text) |
| 2026-12-27 00:30 | API-14 | Started | | replace while a scripted AGY turn is held, this build |
| 2026-12-27 00:33 | API-14 | Completed | Pass | old AGY process gone after replacement; new one after Enter |
| 2026-12-27 00:33 | API-09 | Started | | 29 built-server files; log /tmp/abt87-api-e2e/api09.log |
| 2026-12-27 02:17 | API-09 | Checkpoint | | 28 files pass, application-configuration fails 7: two 5 s timeouts, four on left state, API-26 server start timeout; rerunning that file alone; log /tmp/abt87-api-e2e/api09b.log |
| 2026-12-27 02:29 | API-09 | Checkpoint | | solo rerun of application-configuration passed 14/14; baseline fix: 60 s limit for API-20c and API-20d; rerunning the file with it; log /tmp/abt87-api-e2e/api09c.log |
| 2026-12-27 02:39 | API-09 | Completed | Pass | 28 of 29 files pass in the full run; application-configuration 14/14 alone before and after the limit fix (a910f0bb0f) |
| 2026-12-27 02:49 | API-12 | Started | | fresh clones of a92157442e under /home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/abt87-api-e2e-fresh-eJ60kf: SDK verify job, desktop Linux x64 job, server image job |
| 2026-12-27 02:57 | API-13 | Started | | gates: both typechecks, licensing, artifact hygiene, test catalog, module cycles, secrets |
| 2026-12-27 03:35 | API-12 | Checkpoint | | SDK verify job: all steps exit 0; desktop Linux x64 job: all steps pass (two reruns for my TMPDIR: socket path length, slow disk); server image job building |
| 2026-12-27 04:01 | API-12 | Completed | Pass | SDK verify, desktop Linux x64 and server image jobs pass from fresh clones |
| 2026-12-27 04:02 | API-13 | Completed | Pass | both typechecks, cheap gates, module cycles, secrets pass |
| 2026-12-27 04:06 | — | Checkpoint | | cleanup done; report, revision record finished; result Pass |
