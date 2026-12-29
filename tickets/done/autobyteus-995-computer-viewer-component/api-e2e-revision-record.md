# API/E2E Revision Record: autobyteus-995

## Revision Index

| Revision ID | Triggering Role / Report / Round | Related Upstream Revision IDs | Prior Result / Confidence | Current Result / Confidence |
| --- | --- | --- | --- | --- |
| API-REV-001 | `/code_reviewer`, `code-review-report.md`, round 1 | SR-003, ARCH-REV-002, IR-001, CRR-001 | N/A | `Pass`, 95% |

## Revision Entries

### API-REV-001 — Baseline: the viewer on real computers in Studio, the browser and the Android app

- Triggering role, report path, and round: `/code_reviewer`, `code-review-report.md`, round 1
- Triggering finding or case IDs: source review pass (CR-001 `Low` open, comments only)
- Related revision IDs: SR-003, ARCH-REV-002, IR-001, CRR-001
- Why this baseline was recorded: first API/E2E result
- Coverage decisions or durable test paths changed: viewer probe CV-05 and CV-13 now wait for the picture to fit
  (`autobyteus-web/tests/e2e/app-pages/application-computer-viewer-probe.mjs`, commit `3cefa401fd`)
- Cases added: API-01 to API-16; API-17 added during the run
- Commands, environment, fixture, or broader-validation delta: see the execution report's Environments

#### Prior Failure Resolution

None.

- Canonical artifacts and sections updated: investigation, execution report, progress log, evidence
- Prior result and confidence: `N/A`
- Current result and confidence: `Pass`, 95%
- New or remaining failure IDs: none
- Recommended owner: —
- Remaining risks, blocked evidence, or untested scope: the execution report's residual risks (the phone path where a
  removed computer reads "can't be shown"; control taken inside AutoByteus's viewer not reported to the page; no
  physical phone, iPhone app, Safari or Firefox Studio)
