# API/E2E Test Progress — autobyteus-18 (`peer-runtime-switch`)

- Execution coverage report: `tickets/in-progress/peer-runtime-switch/api-e2e-execution-coverage-report.md`
- Planned cases: the coverage investigation's Planned Cases (same case IDs)

| Time | Case ID | Event (`Started`/`Checkpoint`/`Completed`) | Result (`Pass`/`Fail`/`Blocked`/`Not Tested`) | Note (what is running and where, what to do next) |
| --- | --- | --- | --- | --- |
| 2026-11-30 22:15 | API-00 | Completed | Pass | Server build (`dist`) on Node 22.23.2, `evidence/API-00-server-build.log` |
| 2026-11-30 22:16 | API-01, API-02 | Completed | Pass | Reused IMP-01, IMP-02 (commit `1b82e85896`; only ticket files changed since) |
| 2026-11-30 22:19 | API-03, API-04 | Started | | First run of new file peer-runtime-switch-two-server.e2e.test.ts (PRS-01, PRS-02), evidence dir evidence/API-03-04-run1 |
| 2026-11-30 22:21 | API-03, API-04 | Completed | Fail | Run 1: test defects: restart overwrote beta's .env (Remote Collaboration setting lost); AGY stored user record does not carry the notice (scripted CLI input not recorded). Fixed in test; added 4th hop. Rerun next (run2) |
| 2026-11-30 22:21 | API-03, API-04 | Started | | Run 2, evidence/API-03-04-run2 |
| 2026-11-30 22:22 | API-03, API-04 | Completed | Pass | Run 2: PRS-01, PRS-02 pass (54.7 s), evidence/API-03-04-run2 |
| 2026-11-30 22:25 | API-05 | Completed | Pass | Negative control: base rule rebuilt, PRS-01 fails at AC-002 options (expected); source restored (git checkout), dist rebuilt |
| 2026-11-30 22:28 | API-06 | Completed | Pass | Server typecheck PASS (972 baseline) |
| 2026-11-30 22:31 | API-07 | Completed | Pass | Web typecheck PASS (85 baseline) |
| 2026-11-30 22:38 | API-08 | Completed | Pass | Unit folders agent-execution, agent-team-execution, run-history, llm-management: 2660 passed, 0 failed. Next: report, revision record, commit, handoff |
| 2026-11-30 22:35 | — | Checkpoint | | Evidence folder API-03-04-run2 renamed to API-03-04-two-node-e2e; headers added. Writing report |
| 2026-11-30 22:36 | — | Checkpoint | | Report and revision record written; committing test, docs and evidence |
