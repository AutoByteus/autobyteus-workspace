# API/E2E Revision Record: autobyteus-910

## Revision Index

| Revision ID | Triggering Role / Report / Round | Related Upstream Revision IDs | Prior Result / Confidence | Current Result / Confidence |
| --- | --- | --- | --- | --- |
| API-REV-001 | `code_reviewer`, `code-review-report.md`, round 1 | SR-011 (SR-012 during the round), ARCH-REV-003, IR-001, CRR-001 | N/A | Fail / 86% |

## Revision Entries

### API-REV-001: first API/E2E round; a fresh sign-in does not survive a stop

- Triggering role, report path, and round: `code_reviewer`, `code-review-report.md` (source review passed), round 1
- Triggering finding or case IDs: none; baseline
- Related revision IDs: SR-011, SR-012, ARCH-REV-003, IR-001, CRR-001
- Why this revision was recorded: baseline
- Coverage decisions or durable test paths changed:
  - Added MKC-01 to MKC-04 (second suite) to `autobyteus-server-ts/tests/e2e/computers/computer-engine-shared-kept-live.e2e.test.ts`
  - `helpers/engine-test-node.ts`: `newRun()`
  - `plain-computer-live.e2e.test.ts`: PLC-01 expects `name: null`
- Cases added, changed, removed, or rechecked: API-01 to API-13 and the reused R-01 (API-13 added during execution)
- Commands, environment, fixture, or broader-validation delta: baseline

#### Prior Failure Resolution

None.

- Canonical artifacts and sections updated: `api-e2e-coverage-investigation.md`, `api-e2e-execution-coverage-report.md`, `api-e2e-test-progress.md`, `follow-ups.md` (FU-910-09, FU-910-10), `evidence/API-*`
- Prior result and confidence: `N/A`
- Current result and confidence: `Fail`; 86% (requirement proof 50%: AC-001 fails)
- New or remaining failure IDs: API-02, API-04 (AC-001: signed in after a stop); API-13 reproduces it. API-08 is red without this ticket's changes (FU-910-10).
- Recommended owner: `solution_designer` (`Design Impact`), after the failure-origin review
- Remaining risks, blocked evidence, or untested scope: no real-model run; macOS arm64 only; SKL-01 to SKL-12 and the node-image suites not rerun
