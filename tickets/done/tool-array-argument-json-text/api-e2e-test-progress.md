# API/E2E Test Progress

Your own progress log while tests run. Read it first whenever you pick the run back up.

- Execution coverage report: `/home/autobyteus/workspace/.codex/worktrees/tool-array-argument-json-text/tickets/in-progress/tool-array-argument-json-text/api-e2e-execution-coverage-report.md`
- Planned cases: the coverage investigation's Planned Cases (same case IDs)

| Time | Case ID | Event (`Started`/`Checkpoint`/`Completed`) | Result (`Pass`/`Fail`/`Blocked`/`Not Tested`) | Note (what is running and where, what to do next) |
| --- | --- | --- | --- | --- |
| 2026-12-10T09:02Z | BUILD | Completed | Pass | `pnpm -C autobyteus-server-ts build` on HEAD 2c0bf5b821: 0 TS errors, bootstrap smoke passed (`/tmp/api88/build.log`); dist current for API-08/API-09 |
| 2026-12-10T09:10Z | API-01..API-05 | Completed | Pass | Reused IMP-01, IMP-02, IMP-05/06, IMP-03/07/08, IMP-10 (commit 99b5d5457e; only tickets/ changed since) |
| 2026-12-10T09:10:55Z | API-06 | Completed | Pass | real tool sweep: 30 of 33 tools swept, 0 problems; 12 tools own pre-check refuses JSON text first (see FU-007) |
| 2026-12-10T09:10:55Z | API-07 | Completed | Pass | real MCP server: text list/objects/object accepted; red on base for (a),(b); control crash pre-existing (FU-008) |
| 2026-12-10T09:10:55Z | API-10 | Completed | Pass | no stale assertion remains |
| 2026-12-10T09:10:55Z | API-08 | Started | | updated AJT e2e file alone, built server, env -i; log /tmp/api88/ajt.log |
| 2026-12-10T09:11:29Z | API-08 | Completed | Pass | 4 tests passed (AJT-E2E-001..004); stream TOOL_EXECUTION_FAILED + trace hold the plain message |
| 2026-12-10T09:11:29Z | API-09 | Started | | whole server E2E: env -i PATH=/tmp/api88-bin:$PATH HOME=/tmp/tmp.CiHA2c4CEl TMPDIR=/tmp pnpm test:e2e ; log /tmp/api88/e2e.log ; started in background |
| 2026-12-10T10:00:02Z | API-09 | Completed | Fail(env) | whole E2E: 3 files failed, 4 tests + 1 suite, all with machine causes (FU-009..FU-011); 147 files passed incl. AJT 4/4; urgent rows sent to the Solution Designer |
| 2026-12-10T10:00:02Z | API-11 | Completed | Pass | dist description shows the JSON list example |
| 2026-12-10T10:00:02Z | API-12 | Started | | server typecheck after my e2e-file change: pnpm -C autobyteus-server-ts typecheck |
| 2026-12-10T10:01:32Z | API-12 | Completed | Pass | production errors 0; test-file errors 871 = baseline |
| 2026-12-10T10:04:48Z | ALL | Completed | Pass | round 1 done on IR-001; SR-003 committed upstream mid-round, IR-002 edits observed uncommitted (not mine); temp resources cleaned; documents committed next |
| 2026-12-10T10:44:26Z | ROUND2 | Started | | IR-003 handoff received; investigation updated (Round 2 plan); build of HEAD 120e583136 running (/tmp/api88b/build.log) |
| 2026-12-10T10:47:54Z | BUILD | Completed | Pass | pnpm -C autobyteus-server-ts build of HEAD 120e583136: BUILD_EXIT=0, smoke passed (an earlier build attempt of mine raced a second one and left dist incomplete; the third, single build is the one tested; /tmp/api88b/build2.log) |
| 2026-12-10T10:47:54Z | API-06 | Started | | rerun of the sweep probe on the rebuilt dist |
| 2026-12-10T10:48:48Z | API-06 | Completed | Pass | round 2: accepted=10->16, plainRefusals 305, problems 0; update_project/update_task appendix accepted text; "" and non-JSON still refused |
| 2026-12-10T10:48:48Z | API-13 | Started | | project-task-boundaries e2e file with the new JTX-E2E-001 case |
| 2026-12-10T10:54:41Z | API-13 | Checkpoint | Fail->fix | first run 18 passed, JTX-E2E-001 failed: my expectation lacked the Task's existing dependsOn in the files-only patch ack (manifest.ts:47 reports relations; copied from CTX-E2E-001 whose Task had none). Test error, product correct; expectation fixed, rerunning the file |
| 2026-12-10T10:56:36Z | API-13 | Completed | Pass | 19/19; JTX-E2E-001 green by name, red with the parsers at 99b5d5457e (FU-007's own error text); first-run failure was my test's expectation |
| 2026-12-10T10:56:36Z | API-14 | Started | | MCP-surface probe (send_message_to, run_in_computer, create_computer) |
| 2026-12-10T10:58:14Z | API-14 | Completed | Pass | MCP surface: text = real list at the domain stage for send_message_to, run_in_computer, create_computer (past argument stage; COMPUTER_PLATFORM_NOT_SUPPORTED, nothing started); non-JSON refused; red 3/4 with round-1 parsers |
| 2026-12-10T10:58:14Z | API-10 | Started | | rerun of the stale-assertion search (round 2) |
| 2026-12-10T10:59:10Z | API-10 | Completed | Pass | round 2: no stale assertion (every hit read) |
| 2026-12-10T10:59:10Z | API-16 | Started | | server typecheck after the JTX-E2E-001 test edit |
| 2026-12-10T11:00:57Z | API-16 | Completed | Pass | production 0, tests 871 = baseline |
| 2026-12-10T11:00:57Z | API-15 | Started | | by-impact E2E: 92 files (project-task, computer, send_message_to, MCP surface); one vitest run, log /tmp/api88b/e2e-impact.log; env -i, no gate vars |
| 2026-12-10T11:15:47Z | API-04b | Started | | whole autobyteus-ts suite myself (IMP-12 does not name its 3 failures): env -i … vitest run; log /tmp/api88b/ts-whole.log |
| 2026-12-10T11:17:00Z | API-04b | Completed | Pass | 3 failed = FU-002/FU-003 only; 2599 passed |
| 2026-12-10T11:17:00Z | API-15 | Completed | Pass | 92 files: 19 passed, 73 skipped (gated), 0 failed; 103 tests passed |
| 2026-12-10T11:17:52Z | API-14d | Started | | durable MCP-surface file for send_message_to + run_in_computer (create_computer left out: a passing call would start a container on Docker Desktop hosts) |
| 2026-12-10T11:20:49Z | API-14 | Completed | Pass | durable AMJ-E2E-001/002 green; red 2/2 with round-1 parsers; architecture guards 6/6 |
| 2026-12-10T11:20:49Z | API-07 | Completed | Pass | rerun (BaseTool changed): 5/5 |
| 2026-12-10T11:20:49Z | API-16 | Completed | Pass | after the new test file: production 0, tests 871 = baseline |
| 2026-12-10T11:23:06Z | ROUND2 | Completed | Pass | 94.9%; FU-007 covered by SR-004; documents written; commit next |
