# API/E2E Test Progress · autobyteus-151 `e2e-test-setup-hygiene`

- Execution coverage report: [api-e2e-execution-coverage-report.md](api-e2e-execution-coverage-report.md)
- Planned cases: [api-e2e-coverage-investigation.md](api-e2e-coverage-investigation.md), "Planned Cases"

| Time | Case ID | Event | Result | Note |
| --- | --- | --- | --- | --- |
| 2026-12-23T02:42:59Z | API-01 | Started |  | whole e2e under the observer; background; log /tmp/api151/API-01.log, observed /tmp/api151/API-01-observed.jsonl, results /tmp/api151/API-01.json |
| 2026-12-23T03:33:51Z | API-01 | Completed | Pass | 167 files passed, 2 failed (both unchanged files; sqlite3 missing, tests run as root), 212 skipped; no refused request; base comparison of the 2 is API-03 |
| 2026-12-23T03:37:19Z | API-02 | Started |  | API-02a no gate |
| 2026-12-23T03:37:22Z | API-02 | Started |  | API-02b RUN_API151_PROBE_E2E=1 |
| 2026-12-23T03:37:37Z | API-02 | Completed | Pass | fetch refused and file fails without gate; undici, node:http, child process get out (seen by observer); guard off with a gate |
| 2026-12-23T03:37:37Z | API-03 | Started |  | two failed files with base vitest.config.ts |
| 2026-12-23T03:38:50Z | API-03 | Completed | Pass | same 2 failures and counts with base setup: sqlite3 ENOENT; E-002, E-004 |
| 2026-12-23T03:38:50Z | API-05 | Started |  | github-credential-proxy-runtime-shells with scripted gates and no test vault: does the changed setup run |
| 2026-12-23T03:40:06Z | API-05 | Completed | Pass | setup and teardown run; 7 enabled cases skip at the token read, 6 gated off; live behaviour not tested |
| 2026-12-23T03:41:18Z | API-04 | Completed | Pass | four gates exit 0 on 4603658704 |
