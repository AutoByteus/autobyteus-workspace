# API/E2E Revision Record — autobyteus-7

## Revision Index

| Revision ID | Triggering Role / Report / Round | Related Upstream Revision IDs | Prior Result / Confidence | Current Result / Confidence |
| --- | --- | --- | --- | --- |
| API-REV-001 | Code Reviewer, `code-review-report.md`, round 1 | CRR-001 | N/A | `Pass` / 96% |
| API-REV-002 | Code Reviewer, `api-e2e-test-review-report.md`, round 1 | CRR-002 | `Pass` / 96% | `Pass` / 96% |

## Revision Entries

### API-REV-001 — First validation of the moved-package skill links

- Triggering role, report path, and round: Code Reviewer, `code-review-report.md`, round 1.
- Triggering finding or case IDs: CR-001 (missing shared-folder case), CR-003 (stale header quote).
- Related revision IDs: CRR-001; code `2a91edf235`.
- Why recorded: baseline.
- Coverage decisions or durable test paths changed: two server E2E files and one phone case added; one unit case added; one header comment fixed (report, Durable Coverage).
- Cases: API-01 to API-11, API-14, API-21 to API-26.
- Commands, environment, broader validation: repository runs, real Claude/Codex/Grok suites, desktop journeys from released beta.7 to this branch's AppImage.

#### Prior Failure Resolution

None.

- Canonical artifacts: coverage investigation, execution coverage report, progress log, `evidence/api-e2e/`, `follow-ups.md` (evidence added to FU-002 and FU-004).
- Prior result and confidence: N/A.
- Current result and confidence: `Pass`, 96%.
- New or remaining failure IDs: none.
- Recommended owner: Code Reviewer (proportional test-code review).
- Remaining risks or untested scope: macOS and Windows builds; DeepSeek harness start; the observations in the report.

### API-REV-002 — Test-only Local Fix after the test-code review

- Triggering role, report path, and round: Code Reviewer, `api-e2e-test-review-report.md`, round 1 (`Fail`).
- Triggering finding or case IDs: CR-004 (`API-03`: the result depended on how long a killed run had been open), CR-005 (`API-05`: "one card" counted only a card with the button).
- Related revision IDs: CRR-002; code `2a91edf235`; fix `1fc1c9e6ce`.
- Why recorded: two durable tests changed. Round 1's score for durable coverage did not see either fault.
- Coverage decisions or durable test paths changed: `old-skill-links-after-package-move.e2e.test.ts` (`killNode` removes the running-runs record, through the product's `runningRunRecordPath`); `mobile-old-skill-links-cases.mjs` (counts `.error-segment`).
- Cases: `API-03` and `API-05` rerun; `API-27` (pauses, with a control) and `API-28` (second-card control) added.
- Commands, environment, broader validation: server and phone bundle rebuilt; no other suite or journey rerun (no product file changed, and the review asked for none).

#### Prior Failure Resolution

| Finding | Resolution | Evidence |
| --- | --- | --- |
| CR-004 | Resolved: 5/5 as is and 5/5 with 6 s pauses before each kill and after each start; the old file fails 2 under the same pauses | `API-03-round2-old-skill-links-e2e.log`, `API-27-paused-fixed.log`, `API-27-paused-before.log` |
| CR-005 | Resolved: `MSP-7-1` passes; with a second button-less card the new count fails | `API-05-round2-phone-probe.log`, `API-28-control-second-card.log` |

- Canonical artifacts: coverage investigation, execution coverage report, progress log, `evidence/api-e2e/`.
- Prior result and confidence: `Pass`, 96%.
- Current result and confidence: `Pass`, 96%.
- New or remaining failure IDs: none.
- Recommended owner: Code Reviewer (check CR-004 and CR-005).
- Remaining risks or untested scope: as in `API-REV-001`.
