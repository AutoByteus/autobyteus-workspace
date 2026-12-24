# Code Review Revision Record: autobyteus-59

`code-review-report.md` is authoritative for the current result.

## Revision Index

| Revision ID | Canonical Review Report | Entry Point / Trigger | Prior Result | Current Result | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- |
| CRR-001 | `code-review-report.md` | API/E2E failure-origin review; API-REV-001 | N/A | `Design Impact` | CR-001 |

## Revision Entries

### CRR-001 — the height formula fails at fractional sizes

- Review entry point and round: API/E2E failure-origin review, round 1; review scope `N/A`
- Trigger: `/api_e2e_engineer`, `api-e2e-execution-coverage-report.md`, API-04 and DESK-02
- Related revisions: SR-001, IR-001, API-REV-001; architecture review and delivery `N/A`
- Prior authoritative result: `N/A`
- Current authoritative result: failure confirmed; `Design Impact`
- What was established: both cases are ordinary use; the code follows the design; the design's scale evidence used emulated scaling, which does not change layout rounding; the fraction comes from the border and from the text
- Scenario basis changes: none. Zoom and screen scaling are inside REQ-001

#### Prior Finding Resolution

None.

- New finding IDs: CR-001
- Classification changes: none; `Small`, `Low` confirmed
- Recommended recipient: Solution Designer
- Remaining uncertainty: no physical scaled screen, macOS or Windows
