# API/E2E Revision Record

## Revision Index

| Revision ID | Triggering Role / Report / Round | Related Upstream Revision IDs | Prior Result / Confidence | Current Result / Confidence |
| --- | --- | --- | --- | --- |
| API-REV-001 | `code_reviewer`, `code-review-report.md`, round 1 | SR-002, SR-005, SR-006; IR-002; CRR-002 | N/A | Pass / 96% |

## Revision Entries

### API-REV-001 — baseline: released builds write the data, this build reads it

- Triggering role, report path, and round: `code_reviewer`, `code-review-report.md`, round 1
- Triggering finding or case IDs: none (source review passed with no open finding)
- Related architecture-design, architecture-review, implementation, code-review, or delivery revision IDs: SR-002, SR-005, SR-006; IR-002; CRR-002
- Why this baseline or coverage/execution revision was recorded: first completed validation result
- Coverage decisions or durable test paths changed: added `autobyteus-server-ts/tests/e2e/app-data-migrations/oldest-supported-version-upgrade.e2e.test.ts` (gated on a built v1.5.14); no test updated or removed
- Cases added, changed, removed, or rechecked: E2E-01 to E2E-05, INT-01, GATE-01, REV-01, WEB-01 run; REU-01 to REU-06 reused from IMP results
- Commands, environment, fixture, or broader-validation delta: released v1.5.14, v1.5.12 and v1.5.21 built from their tags into temporary folders; see the execution report

#### Prior Failure Resolution

None.

- Canonical artifacts and sections updated: `api-e2e-coverage-investigation.md`, `api-e2e-execution-coverage-report.md`, `api-e2e-test-progress.md`, `evidence/`
- Prior result and confidence (`N/A` for `API-REV-001`): N/A
- Current result and confidence: Pass, 96%
- New or remaining failure IDs: none
- Recommended owner: none; proportional test-code review by the code reviewer
- Remaining risks, blocked evidence, or untested scope: no in-place update of the packaged desktop app; no stored data of long real use; the design-accepted case of a removed migration left `FAILED` on a node at v1.5.14 or later
