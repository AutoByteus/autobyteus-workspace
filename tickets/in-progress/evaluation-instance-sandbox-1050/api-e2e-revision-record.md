# API/E2E Revision Record: autobyteus-1050

## Revision Index

| Revision ID | Triggering Role / Report / Round | Related Upstream Revision IDs | Prior Result / Confidence | Current Result / Confidence |
| --- | --- | --- | --- | --- |
| API-REV-001 | `/code_reviewer`, `code-review-report.md`, round 1 | `SR-008`, `IR-004`, `CRR-004` | N/A | Pass / 95% |

## Revision Entries

### API-REV-001 — baseline: executable validation on Mac, Linux, Docker and Windows

- Triggering role, report path, and round: `/code_reviewer`, `code-review-report.md` (`CRR-004` Pass), round 1.
- Triggering finding or case IDs: none.
- Related revision IDs: `SR-008`, `IR-004`, `CRR-004`.
- Why this baseline was recorded: first completed validation.
- Coverage decisions or durable test paths changed: two unit files extended (commit `9ad736e4f9`):
  `autobyteus-server-ts/tests/unit/evaluation-instances/evaluation-instance-sandbox.test.ts` (nothing is written into any
  closed place) and `.../evaluation-instances.test.ts` (a refused start leaves no temporary folder).
- Cases: API-01 to 08, 10 to 16, 18, 20 to 23 run; API-30 to 32 reused.
- Commands, environment, broader-validation delta: see the execution report's environments and cases.

#### Prior Failure Resolution

None.

- Canonical artifacts: `api-e2e-coverage-investigation.md`, `api-e2e-execution-coverage-report.md`,
  `api-e2e-test-progress.md`, `evidence/API-*`, `follow-ups.md` (FU-006; FU-005 and FU-007 withdrawn as repeats of autobyteus-927's FU-009 and FU-004).
- Prior result and confidence: `N/A`.
- Current result and confidence: `Pass`, 95%.
- New or remaining failure IDs: none.
- Recommended owner: `/code_reviewer` for the proportional review of the changed tests.
- Remaining risks or untested scope: a vendor's program in the sandbox inside WSL and macOS 12 to 14 (accepted,
  `DEC-007`); added Claude and Grok accounts not tried; FU-006; seen again, known before: FU-004 and FU-009 of autobyteus-927.
