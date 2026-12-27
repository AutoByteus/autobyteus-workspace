# API/E2E Test Progress

- Execution coverage report: `api-e2e-execution-coverage-report.md`
- Planned cases: `api-e2e-coverage-investigation.md`, Planned Cases
- Times are UTC.

| Time | Case ID | Event | Result | Note |
| --- | --- | --- | --- | --- |
| 2026-12-27 09:02:21 | REP-01 | Completed | Pass | web typecheck, background; E/API-REP-01-web-typecheck.log |
| 2026-12-27 09:03:42 | REP-05 | Started |  |  |
| 2026-12-27 09:19:33 | J-06 | Started |  |  |
| 2026-12-27 09:19:58 | J-06 | Completed | Pass | both real accounts named with own limits, 1.9 s; account list unchanged |
| 2026-12-27 09:34:49 | REP-05 | Completed | Pass | 176 passed, 25 skipped (live or separately gated), 24 files |
| 2026-12-27 09:34:49 | E2E-01..07 | Started |  |  |
| 2026-12-27 09:37:57 | E2E-06 | Completed | Fail | first run: the waiting message never reached the program; diagnosing with a control |
| 2026-12-27 09:48:01 | E2E-01..07 | Completed | Pass | 10/10 on final test code; E2E-06 expectation corrected after the first run (diagnosis log) |
| 2026-12-27 09:48:01 | J-01..04 | Started |  |  |
| 2026-12-27 09:54:08 | J-01..04 | Completed | Pass | real codex 0.180.0, claude 2.1.358, grok 2.0.25, agy 1.6.4: list, switch, answer, next message on new account |
| 2026-12-27 09:54:08 | J-05 | Started |  |  |
| 2026-12-27 09:58:37 | J-05 | Completed | Pass | gpt-5.5: named 4 accounts with limits, changed nothing; switched Codex when asked |
| 2026-12-27 09:59:01 | REP-06 | Started |  |  |
| 2026-12-27 10:01:13 | J-06 | Completed | Pass | extended to all four vendors: claude 2, codex/grok/agy 1 each; account list unchanged |
| 2026-12-27 10:15:59 | REP-06 | Completed | Pass | runtime-management folder + update notifications: 17 files passed, 2 skipped (live/Docker) |
| 2026-12-27 10:21:13 | REP-02 | Completed | Pass | catalog, hygiene, licensing, module cycles, diff check, secret scan of 22 commits all exit 0 on 1bdf2edc11; own dist folders removed |
