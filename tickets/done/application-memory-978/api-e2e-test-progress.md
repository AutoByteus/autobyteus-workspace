# API/E2E Test Progress: autobyteus-978

- Execution coverage report: api-e2e-execution-coverage-report.md
- Planned cases: api-e2e-coverage-investigation.md, Planned Cases. Times are UTC.

| Time | Case ID | Event | Result | Note |
| --- | --- | --- | --- | --- |
| 2026-12-27 13:40:22 | API-01 | Completed | Pass | HEAD server build, catalog, licensing, hygiene (evidence/API-01-*); module cycles still to run |
| 2026-12-27 13:41:49 | API-14 | Started |  | fresh clone in /private/var/folders/7w/9r4_s1_s42z3f7c136bpjf0r0000gn/T/am978-release.Udkcu1/fresh/repo; desktop mac build in background; log /private/var/folders/7w/9r4_s1_s42z3f7c136bpjf0r0000gn/T/am978-release.Udkcu1/fresh-build.log |
| 2026-12-27 13:49:40 | API-14 | Checkpoint |  | desktop build passed; Docker builder stage still to run; app at /private/var/folders/7w/9r4_s1_s42z3f7c136bpjf0r0000gn/T/am978-release.Udkcu1/fresh/repo/autobyteus-web/electron-dist/mac-arm64 |
| 2026-12-27 13:49:54 | API-03 | Started |  | vitest run of the two upgrade suites and the standalone test; log /private/var/folders/7w/9r4_s1_s42z3f7c136bpjf0r0000gn/T/am978-release.Udkcu1/upgrade-run-1.log |
| 2026-12-27 13:49:54 | API-04 | Started |  | vitest run of the two upgrade suites and the standalone test; log /private/var/folders/7w/9r4_s1_s42z3f7c136bpjf0r0000gn/T/am978-release.Udkcu1/upgrade-run-1.log |
| 2026-12-27 13:49:54 | API-05 | Started |  | vitest run of the two upgrade suites and the standalone test; log /private/var/folders/7w/9r4_s1_s42z3f7c136bpjf0r0000gn/T/am978-release.Udkcu1/upgrade-run-1.log |
| 2026-12-27 13:49:54 | API-06 | Started |  | vitest run of the two upgrade suites and the standalone test; log /private/var/folders/7w/9r4_s1_s42z3f7c136bpjf0r0000gn/T/am978-release.Udkcu1/upgrade-run-1.log |
| 2026-12-27 13:49:54 | API-10 | Started |  | vitest run of the two upgrade suites and the standalone test; log /private/var/folders/7w/9r4_s1_s42z3f7c136bpjf0r0000gn/T/am978-release.Udkcu1/upgrade-run-1.log |
| 2026-12-27 14:21:25 | API-03 | Completed | Pass | files upgrade suite 7/7 (run 9); earlier failures were my test's folder pattern and three wrong assertions, corrected |
| 2026-12-27 14:21:25 | API-04 | Completed | Pass | two-node suite, received file opens after update and new one lands in app folder |
| 2026-12-27 14:21:25 | API-05 | Completed | Pass | Memory Sync after update: same hub paths, 3 files of the run again (1 corrected, 2 rewritten by the restored run), 0 failed |
| 2026-12-27 14:21:25 | API-06 | Completed | Pass | paired phone reads moved files; db, logs, runtime and global db refused 403 |
| 2026-12-27 14:21:25 | API-10 | Completed | Pass | standalone host test 1/1 |
| 2026-12-27 14:21:25 | API-07 | Completed | Fail | Codex, native, Grok, Antigravity as designed; resumed Claude conversation is still told the platform folders (evidence API-07-*) |
| 2026-12-27 14:21:25 | API-08 | Completed | Pass | new dsh run told app folders; resumed gets current instructions, plus the creation-time copy with old folders (as v1.5.21 does): noted with API-07 |
| 2026-12-27 14:21:25 | API-09 | Completed | Pass | 18 of 18 searches stay in the asker's home, real embedding model |
| 2026-12-27 14:24:21 | API-02 | Completed | Pass | reused IMP-06,07,11,15,18 to 22; only ticket documents changed since the reviewed source |
| 2026-12-27 14:24:21 | API-13 | Completed | Fail | one module doc sentence is stale: agent_tools.md says search_memory searches every agent's memory and every run; other texts are true |
| 2026-12-27 14:28:16 | API-14 | Completed | Pass | fresh clone: frozen install and desktop build; Linux arm64 builder stage from a second clean clone |
| 2026-12-27 14:36:34 | API-12 | Completed | Pass | Linux arm64: 52 of 53; the one failure is the container root user, passes with that override dropped |
| 2026-12-27 14:47:45 | API-11 | Completed | Pass | isolated desktop on released data: Memory page, history, resume, agent and team run delete, new user team run; no Started row was written (data written about 14:36 UTC) |
| 2026-12-27 15:21:39 | API-16 | Started |  | round 2: the new integration test |
| 2026-12-27 15:21:45 | API-15 | Started |  | round 2: compaction probe, real claude, released v1.5.21 data |
| 2026-12-27 15:23:21 | API-15 | Started |  | round 2: compaction probe, real claude, released v1.5.21 data |
| 2026-12-27 15:23:52 | API-15 | Started |  | round 2: compaction probe, real claude, released v1.5.21 data |
| 2026-12-27 15:24:34 | API-16 | Completed | Pass | 1/1; evidence/API-16-moved-claude-run-resume.txt |
| 2026-12-27 15:24:34 | API-15 | Completed | Pass | 3rd run: application folders from the first request after Claude Code's own compaction; runs 1-2 reported 185000 tokens, too few for claude-haiku-5-5 (1M window), so no compaction (probe setup) |
| 2026-12-27 15:27:48 | API-17 | Started |  | round 2: kill the first start mid-move, start again |
| 2026-12-27 15:29:35 | API-17 | Started |  | round 2: quit the first start mid-move, reopen, start again after 15 min (runs 1: probe waited on the restore reply) |
| 2026-12-27 15:30:33 | API-17 | Started |  | round 2: force-kill the first start mid-move, reopen, start again after 15 min (SIGTERM tries: the move always finished first) |
| 2026-12-27 15:47:16 | API-17 | Completed | Pass | force-kill at 1/40: immediate reopen usable, move deferred (RUNNING record younger than 15 min); start 927 s later: SUCCEEDED, 41/41; SIGTERM always finished the move first. Follow-up FU-009 |
