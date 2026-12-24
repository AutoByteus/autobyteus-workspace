# API/E2E Revision Record: token-area-per-provider (autobyteus-687)

## Revision Index

| Revision ID | Triggering Role / Report / Round | Related Upstream Revision IDs | Prior Result / Confidence | Current Result / Confidence |
| --- | --- | --- | --- | --- |
| API-REV-001 | Code reviewer, `code-review-report.md`, round 2 | SR-022, ARCH-REV-003, IR-002, CRR-002 | N/A | Fail, 84% |

## Revision Entries

### API-REV-001 — Baseline: all planned cases run, two findings on usage without a price

- Triggering role, report path, and round: code reviewer, `code-review-report.md`, round 2 (pass)
- Triggering finding or case IDs: the review's open points 1 (sort by Est. cost in a running app) and 2 (server start and stop files); both pass
- Related revision IDs: SR-022, ARCH-REV-003, IR-002, CRR-002
- Why this baseline was recorded: first completed validation round
- Coverage decisions or durable test paths changed: added `run-usage-notice-and-keys.e2e.test.ts`; updated `collaboration-root-harness.ts`, `token-statistics-seed.mjs`, `token-statistics-ui-probe.mjs`
- Cases: API-01 to 03 reused; API-10 to 14, 20 to 23, 40 run; API-15 and 16 planned for the next round
- Commands, environment, fixture, or broader-validation delta: N/A, baseline

#### Prior Failure Resolution

None

- Canonical artifacts and sections updated: coverage investigation, execution coverage report, progress log (all new)
- Prior result and confidence: `N/A`
- Current result and confidence: Fail, 84%
- New or remaining failure IDs: API-F-001 (`Local Fix`), API-F-002 (`Design Impact`)
- Recommended owner: implementation engineer for API-F-001, Solution Designer for API-F-002, after failure-origin review
- Remaining risks, blocked evidence, or untested scope: live suites with paid models and real programs need the founder's approval; AC-013 is his own check; signing and other platforms are the release pipeline's
