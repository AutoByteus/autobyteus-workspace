# API/E2E Test Progress — autobyteus-732

- Execution coverage report: `api-e2e-execution-coverage-report.md`
- Planned cases: `api-e2e-coverage-investigation.md` → Planned Cases (same case IDs)
- Own clone: `/private/tmp/api732/wt` at `df2572c0b9`, branch `codex/autobyteus-732-api-e2e`

| Time | Case ID | Event | Result | Note |
| --- | --- | --- | --- | --- |
| 2026-12-06 01:16 | setup | Completed | Pass | own clone + frozen install (shared pnpm store) |
| 2026-12-06 01:22 | API-10/11/13 | Started | | first run of new application-run-control.e2e.test.ts on own clone build |
| 2026-12-06 01:26 | API-10/11/13 | Checkpoint | | run 2: ARC-03 request "" for app team runs; ARC-02/05/06 test errors (gate closes 4401 after open; setting not deletable) |
| 2026-12-06 01:28 | AF-001 probe | Completed | Fail (product) | team-summary-probe: summary "" on this build and on base b441ecbb5c, also after restart |
| 2026-12-06 01:31 | API-10/11/13 | Completed | Fail | run 3 after test fixes: 5 passed, ARC-03 fails only on `request` (AF-001); round ends here |
