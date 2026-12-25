# API/E2E Revision Record — autobyteus-950

## Revision Index

| Revision ID | Triggering Role / Report / Round | Related Upstream Revision IDs | Prior Result / Confidence | Current Result / Confidence |
| --- | --- | --- | --- | --- |
| API-REV-001 | Code Reviewer, `code-review-report.md`, round 1 of API/E2E | SR-001 to SR-004, ARCH-REV-002, IR-003, CRR-002 | N/A | `Pass`, 94.7% |

## Revision Entries

### API-REV-001 — Baseline: the Nodes page goes by control, proven in packaged apps

- Triggering role, report path, and round: `/code_reviewer`, `code-review-report.md` (source review round 2, Pass); API/E2E round 1.
- Triggering finding or case IDs: none open (CR-001 to CR-003 fixed before this round).
- Related architecture-design, architecture-review, implementation, code-review, or delivery revision IDs: SR-001 to SR-004, ARCH-REV-002, IR-003, CRR-002.
- Why this baseline or coverage/execution revision was recorded: first completed validation result.
- Coverage decisions or durable test paths changed: added one case to
  `autobyteus-web/composables/__tests__/computers/useControlledComputerNodes.spec.ts` (AC-011: a computer the app adds by
  itself announces no move). Nothing removed.
- Cases added, changed, removed, or rechecked: R-01 to R-06 reused from the implementation; E-01 to E-04, J-01 to J-09,
  C-01 executed; P-01, P-02 added during the run to place two faults (both older than this ticket).
- Commands, environment, fixture, or broader-validation delta: packaged app copies on macOS Apple silicon (isolated
  instances, loopback), data from the installed release `1.5.21-beta.9`, a real computer made With AutoByteus, a Docker
  node in the isolated instance's own engine.

#### Prior Failure Resolution

None.

- Canonical artifacts and sections updated: `api-e2e-coverage-investigation.md`, `api-e2e-execution-coverage-report.md`,
  `api-e2e-test-progress.md`, `follow-ups.md` (FU-005 to FU-009), `evidence/api-e2e/`.
- Prior result and confidence (`N/A` for `API-REV-001`): N/A
- Current result and confidence: `Pass`, 94.7% (every category at least 93%).
- New or remaining failure IDs: none in this ticket. Older, recorded: FU-005 to FU-009 (FU-009 urgent, sent).
- Recommended owner: `/code_reviewer`, proportional test-code review.
- Remaining risks, blocked evidence, or untested scope: a switched-off node keeps its own pairing record after Unpair
  (AC-005's wording differs from UC-005 and the screen text); one physical computer; Windows and Linux packaged apps not
  run; private-network account names and pre-node-key pairs proven by tests only; no real screen reader.
