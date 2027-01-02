# API/E2E Test Progress

- Execution coverage report: `api-e2e-execution-coverage-report.md`
- Planned cases: `api-e2e-coverage-investigation.md`, Planned Cases

| Time | Case ID | Event | Result | Note |
| --- | --- | --- | --- | --- |
| 2027-01-02T07:51:59Z | REPO-01 | Started | - | runtime-availability, agent-runtimes-page, runtime-accounts suites |
| 2027-01-02T08:06:06Z | REPO-01 | Completed | Pass | 28 files passed, 1 skipped (gated live suite); 249 tests passed, 15 skipped; exit 0 |
| 2027-01-02T08:07:22Z | REPO-02 | Started | - | pnpm test:conversation-order --maxWorkers=2, env -i |
| 2027-01-02T08:08:35Z | REPO-02 | Completed | Pass | 85/85 in 3 files; web boundary guard passed |
| 2027-01-02T08:08:53Z | REPO-03 | Started | - | IMP-13's three real-CLI suites and the two no-credential cases, on head, loopback only |
| 2027-01-02T08:11:16Z | REPO-03 | Completed | Pass | three real-CLI suites 12/12; two no-credential cases 2/2 (2 signed-in cases skipped); loopback only |
| 2027-01-02T08:11:16Z | API-01 | Started | - | comparison probe: head run A |
| 2027-01-02T08:34:04Z | API-01 | Completed | Pass | 12 journeys: head run B equals base in all 12; head A/B equal except one snapshot-timing case (J10); all checks held |
| 2027-01-02T08:34:04Z | API-02 | Started | - | changed SDK-client suite, body unchanged, throwaway home and scripted model, loopback only |
| 2027-01-02T08:34:56Z | API-03 | Started | - | claude-api-key scenario body, unchanged, scripted model, loopback only |
| 2027-01-02T08:36:08Z | API-02 | Completed | Pass | 5/5; every case's CLI process seen and gone after close |
| 2027-01-02T08:36:08Z | API-03 | Completed | Pass | close step proven with account added (1 process seen, 0 left); scenario as written fails on head and base alike (pre-existing, FU-009) |
