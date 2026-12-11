# API/E2E Test Progress — autobyteus-90

- Execution coverage report: `api-e2e-execution-coverage-report.md`
- Planned cases: `api-e2e-coverage-investigation.md` Planned Cases (same case IDs)
- Rows are appended by `/root/.autobyteus-e2e/a90/log.sh` with the clock from `date -u`.

| Time | Case ID | Event (`Started`/`Checkpoint`/`Completed`) | Result (`Pass`/`Fail`/`Blocked`/`Not Tested`) | Note (what is running and where, what to do next) |
| --- | --- | --- | --- | --- |
| 2026-12-10T23:56:32Z | API-01 | Completed | Pass | reuse decided: diff 5a76876c70..c13e437d99 touches memory-manager.ts and agent-worker.ts imports only (IMP-33/34) |
| 2026-12-10T23:58:50Z | API-02 | Started |  | exploration run 1 of LT90-E2E-001 (built server, Haiku) to read real frames before final assertions |
| 2026-12-11T00:01:20Z | API-02 | Checkpoint |  | explore run 1 ok (mid-turn compaction seen; no thinking on crossing step); explore run 2 of LT90-E2E-001 and -002 starting |
| 2026-12-11T00:11:19Z | API-02 | Started | - | final suite LT90-E2E-001/002/003 on built server c13e437d99 + new test file (live Haiku 5.5) |
| 2026-12-11T00:14:21Z | API-02 | Checkpoint | Fail | run1: LT90-E2E-002 Pass, LT90-E2E-003 Pass; LT90-E2E-001 mid-turn compaction OK but 2nd (after-final) compaction failed post_compaction_target_exceeded: fixture window too small (target 0.9*trigger=10.1k vs 5.3k system+tools). Resized fixture (4x4k files, trigger warm+11k); rerun 001 |
| 2026-12-11T00:14:21Z | API-02 | Started | - | rerun LT90-E2E-001 only after fixture resize |
| 2026-12-11T00:15:13Z | API-02 | Checkpoint | Pass | run2 LT90-E2E-001 alone Pass (one mid-turn compaction, crossing had thinking) |
| 2026-12-11T00:15:13Z | API-02 | Started | - | final clean run of whole file (001/002/003) |
| 2026-12-11T00:16:51Z | API-02 | Completed | Pass | final run 3/3 pass (68.6 s); LT90-E2E-001 AC-002 |
| 2026-12-11T00:16:51Z | API-03 | Completed | Pass | LT90-E2E-002 AC-009 (same final run) |
| 2026-12-11T00:16:51Z | API-06 | Completed | Pass | LT90-E2E-003 CR-004 (same final run) |
| 2026-12-11T00:19:09Z | API-04 | Started | - | CCR-E2E-001/002/004 updated cache-reuse suite, Haiku 5.5, strict thinking |
| 2026-12-11T00:28:30Z | API-04 | Checkpoint | Pass | Haiku 5.5: CCR-001/002/004 3/3 pass (521 s); site inside T3; strict check n/a on Haiku (no thinking param) |
| 2026-12-11T00:28:30Z | API-04 | Started | - | CCR-E2E-002 on default Opus 5.5 (strict thinking check active) |
| 2026-12-11T00:30:57Z | API-04 | Completed | Pass | Opus 5.5 CCR-002 strict Pass (summary thinking 20 kept, all agent calls 200 strict) |
| 2026-12-11T00:30:57Z | API-05 | Started | - | OLR-E2E-007 rewritten (context-window stop near window -> hard-cap compaction + one resend), Haiku 5.5 |
| 2026-12-11T00:31:33Z | API-05 | Checkpoint | Fail | run1: LLM_COMPACTION_CANNOT_FIT (single 21k-token message fills window; correct product outcome, fixture not real-use). Split history into 4 turns; rerun |
| 2026-12-11T00:31:33Z | API-05 | Started | - | rerun OLR-E2E-007 with 4-turn history |
| 2026-12-11T00:32:15Z | API-05 | Completed | Pass | OLR-E2E-007 Pass (stop 22,526 -> hard-cap transcript summary -> one resend 10,523 accepted, write_file ran, hello) |
| 2026-12-11T00:32:21Z | API-07 | Started | - | whole server E2E suite: env -i pnpm test:e2e from repo root at c13e437d99 + test changes |
| 2026-12-11T01:11:55Z | API-07 | Checkpoint | Fail | suite done 2349 s: 3 files failed (node-access-model NAS-07/11 NAS-29; remove-built-in-project-task-manager E-002/E-004; node-vocabulary-stored-names-startup suite error) | 147 passed | 195 skipped; finding causes |
| 2026-12-11T01:12:49Z | API-07 | Completed | Pass | 147 files passed; 4 tests in 3 files failed for machine causes outside the ticket (/.dockerenv container mode, root vs chmod, no sqlite3 CLI) -> FU-006; LT90-E2E-003 passed inside the suite |
| 2026-12-11T01:14:04Z | API-08 | Started | - | fresh clone a923442636: frozen install, check:contract-dist, docker-job build order (contracts, prisma, server build), both typechecks |
| 2026-12-11T01:21:28Z | API-08 | Completed | Pass | fresh clone a923442636: all 15 steps exit 0; contract dist unchanged after rebuild; server typecheck 869/869 baseline, web 85/85 baseline; mobile web built |
| 2026-12-11T01:21:36Z | API-08 | Note | - | correction: 13 steps (no submodules), all exit 0 |
| 2026-12-11T01:22:54Z | ROUND | Completed | Pass | reports written; committing docs and evidence; handoff to /code_reviewer |
| 2026-12-11T01:27:03Z | TR-001 | Completed | Pass | CRR-004 Local Fix: cache-reuse header and settings comment reworded (no target_unattainable); LT90-E2E-001 turn-completed check simplified; comments/assertion message only, no rerun |
| 2026-12-11T02:08:59Z | ROUND3 | Started | - | CRR-006 Pass at 17ae9a5cfc (fix a3afdbeb06 unique raw-trace ids, merge 479c19d9c0 covered by delivery DR-001 plan); plan: build, LT90 (+2 inputs at one boundary, trace-id check), OLR-007, whole server E2E |
| 2026-12-11T02:08:59Z | API-09 | Started | - | server build at 17ae9a5cfc |
| 2026-12-11T02:13:19Z | API-09 | Checkpoint | Fail | exploration: user msg + NOTE-1 during one tool call -> R2 has only the user msg; NOTE-1 at R3; NOTE-2 starts a new turn. Cause: backend append awaits 'taken' + admission single activeClaim. Strict AC-008 assertions added |
| 2026-12-11T02:13:19Z | API-09 | Started | - | LT90 file at 17ae9a5cfc (built), strict 002 |
| 2026-12-11T02:18:15Z | API-09 | Checkpoint | - | strict AC-008-in-one-request assertion was wrong: QR-001 approves one-at-a-time offers (later message in the request after the one that took the earlier); run kept as exploration evidence. 002 restored to AC-009 shape + trace-id check; new LT90-E2E-004 per QR-001 |
| 2026-12-11T02:18:15Z | API-09 | Started | - | LT90 file 001-004 at 17ae9a5cfc |
| 2026-12-11T02:20:23Z | API-09 | Completed | Pass | LT90 001-004 4/4 at 17ae9a5cfc (103.6 s); 004 counts [0,0],[1,0],[1,1] one turn; trace ids unique |
| 2026-12-11T02:20:23Z | API-10 | Started | - | OLR-E2E-007 rerun at 17ae9a5cfc (fix reaches size-refusal resend path) |
| 2026-12-11T02:21:07Z | API-10 | Completed | Pass | OLR-E2E-007 at 17ae9a5cfc: stop 22,526 -> transcript summary -> resend 10,431 accepted, hello |
| 2026-12-11T02:21:08Z | API-11 | Started | - | whole server E2E suite at 7fd36e1016: env -i pnpm test:e2e |
| 2026-12-11T03:01:37Z | API-11 | Completed | Pass | 149 passed | 195 skipped | 3 failed files = the same 4 FU-006 machine failures; 2388 s |
