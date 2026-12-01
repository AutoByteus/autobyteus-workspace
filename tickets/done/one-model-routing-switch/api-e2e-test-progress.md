# API/E2E Test Progress — autobyteus-675

- Execution coverage report: `api-e2e-execution-coverage-report.md`
- Planned cases: `api-e2e-coverage-investigation.md`

| Time (2026-12-01, CET) | Case ID | Event | Result | Note |
| --- | --- | --- | --- | --- |
| 00:57 | API-02 | Started | — | UL file with the stored old key (UL-01…UL-15) |
| 00:58 | API-06 | Started | — | demo operation coverage spec |
| 00:58 | API-06 | Checkpoint | — | spec 8/8 pass; demo build pending |
| 00:58 | API-02 | Completed | Pass | 15 passed, UL-16 skipped (gated) |
| 00:58 | API-03 | Started | — | UL-16 live Claude router |
| 00:59 | API-03 | Completed | Pass | haiku router answered in 10.6 s, chose claude_agent_sdk/sonnet |
| 00:59 | API-04 | Started | — | isolated v1.5.15-beta.4 on an owned data root |
| 01:01 | API-04 | Checkpoint | — | first upgrade start inherited the shell's DATABASE_URL; refused by the lock; script fixed to an allowlist |
| 01:01 | API-04 | Completed | Pass | listed custom+deletable, old mutation gone, delete removes the line, routing stays on |
| 01:01 | API-05 | Started | — | decisions probe |
| 01:03 | API-05 | Completed | Pass | 8/8 |
| 01:03 | API-08 | Started | — | model-routing-delegation e2e |
| 01:10 | API-08 | Completed | Pass | see log |
| 01:10 | API-01 | Started | — | whole server unit suite |
| 01:23 | API-01 | Checkpoint | — | unit: 1126 files passed, 9380 tests; integration next |
| 01:28 | API-01 | Completed | Pass | unit 1126 files / 9380 tests; integration 95 files / 546 tests |
| 01:28 | API-02 | Checkpoint | — | server typecheck for the test change |
| 01:30 | API-07 | Started | — | fresh clone of b95d82451a, frozen install, desktop build arm64, verify steps |
| 01:38 | API-07 | Completed | Pass | build + both verify steps; no tracked change |
| 01:38 | API-06 | Checkpoint | — | demo build in the fresh clone |
| 01:40 | API-06 | Completed | Pass | spec 8/8; demo answers all 266 operations |
| 01:41 | — | Round complete | Pass | 96% |
