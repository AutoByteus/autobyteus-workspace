# API/E2E Test Progress — autobyteus-80

- Execution coverage report: `api-e2e-execution-coverage-report.md`
- Planned cases: the coverage investigation's Planned Cases (same case IDs)

| Time | Case ID | Event (`Started`/`Checkpoint`/`Completed`) | Result (`Pass`/`Fail`/`Blocked`/`Not Tested`) | Note (what is running and where, what to do next) |
| --- | --- | --- | --- | --- |
| 2026-12-09T12:13:20Z | WS-01 | Started | - | whole server E2E (env -i pnpm test:e2e) since 2026-12-09T12:11:26Z; log /root/.autobyteus-e2e/a80/ws/server-e2e-full.log |
| 2026-12-09T12:15:55Z | API-80-01..07 | Started | - | Lead Radar search-deletion.e2e.test.ts first run under setpriv (no dac_override) |
| 2026-12-09T12:17:08Z | API-80-01..07 | Completed | Fail | run 1: test assertion bug ({result:null}); API-80-04 setup did not fail the launch; API-80-06 refusal says history removed before folder cleanup failed; API-80-07 Pass. Rerun after fixes |
| 2026-12-09T12:17:08Z | API-80-01..07 | Started | - | run 2 after test fixes, under setpriv |
