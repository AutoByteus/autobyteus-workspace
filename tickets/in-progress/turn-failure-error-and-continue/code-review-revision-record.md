# Code Review Revision Record — autobyteus-83 `turn-failure-error-and-continue`

## Revision Index

| Revision ID | Canonical Review Report | Entry Point / Trigger | Prior Result | Current Result | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- |
| CRR-001 | `code-review-report.md` | Implementation Review, round 1 (Full Review); implementation handoff `IR-002` | N/A | `Fail` (Design Impact CR-002; implementation Local Fixes CR-001, CR-003, CR-004, CR-005) | CR-001, CR-002, CR-003, CR-004, CR-005 |
| CRR-002 | `code-review-report.md` | Implementation Review, round 2 (Targeted Delta Review); implementation handoff `IR-003` (with `SR-012` / `ARCH-REV-009`) | `Fail` (CRR-001) | `Pass`, 10/10 | CR-001..CR-005 resolved |

## Revision Entries

### CRR-001 — Round 1: the stored failure is sound; Team/Org Continue, a refused switch, a new cycle, size and dead code fail

- Canonical review report updated: `tickets/in-progress/turn-failure-error-and-continue/code-review-report.md`
- Review entry point and round: Implementation Review, round 1. The handoff message mentions earlier reviewed rounds, but no code-review result existed, and `IR-002` records the first handoff to review.
- Review scope: `Full Review`
- Triggering role, report path, and finding or case IDs: Implementation Engineer (`/implementation_engineer`), `implementation-handoff.md` and `implementation-revision-record.md` (`IR-002`), HEAD `4b86a3293a`, base `origin/personal` `5fb7eccc55`
- Relevant solution revision IDs: `SR-009`, `SR-010`, `SR-011` (over `SR-001`..`SR-008`)
- Relevant architecture-review revision IDs: `ARCH-REV-001`..`ARCH-REV-008`
- Relevant implementation revision IDs: `IR-001`, `IR-002`
- Relevant API/E2E revision IDs: N/A
- Relevant delivery revision IDs: N/A
- Prior authoritative result: N/A
- Current authoritative result: `Fail`. Score 9.2/10 overall; category 1 = 7, 5 = 8, 7 = 8, 10 = 8.
- What changed in the review result and why: baseline.
  - Sound:
    - the `turn_failure` writer and reader, the SR-010 walk rows (all traced), the native order and the replay fold
    - claims for live runs and the Model Routing claim
    - the web fold, the status display and the preface
  - Failing:
    - CR-001: a not-live Team member's or Org unit's Continue is refused, because the claim reads the memory dir from the recorder, which has not attached a lazily started member.
    - CR-005: a refused switch closes the form, against UI spec TR-008.
    - CR-002: two new depth-2 module pairs around `agent-execution/turn-failures`. The design's own rule makes this a Design Impact.
    - CR-003: `root-team-run.ts` goes from 500 to 503 lines.
    - CR-004: four dead items.
  - Named residuals judged:
    - R-18 text, `seq`, the journal line, Team tail reads: accepted or rejected candidates.
    - IMP-21: pre-existing, FU-006 (urgent).
    - The compositions cycle: FU-005.
- Supported product scenario / material-premise basis changes: none. SC-01 (stopped Team member Continue) and SC-02 (refused switch) come from REQ-005/REQ-009 and the UI spec's TR-008.

#### Prior Finding Resolution

None.

- New or remaining finding IDs: CR-001 (High, 1), CR-002 (Medium, 5), CR-003 (Medium, 7), CR-004 (Medium, 10), CR-005 (High, 1)
- Material score or classification changes: baseline
- Recommended recipient: `/solution_designer` (Design Impact CR-002, plus urgent follow-up FU-006). It returns the package to implementation with the Local Fixes.
- Remaining risks or uncertainty: real-stack Team-member Continue (PRB-002, AC-012 b, AC-013) is unexercised until API/E2E. Team snapshot tail reads are not measured on a large Team.
- Evidence: `evidence/code-review/CRR-001-module-graph-result.txt`, `CRR-001-module-graph.cjs`, `CRR-001-module-graph-compare.cjs`, `CRR-001-claim-not-attached.json`

### CRR-002 — Round 2: all five findings resolved; Pass

- Canonical review report updated: `tickets/in-progress/turn-failure-error-and-continue/code-review-report.md`
- Review entry point and round: Implementation Review, round 2
- Review scope: `Targeted Delta Review`. The delta `929e92fa8c..2ce75157db` stays within CR-001..CR-005's files and SR-012's move. The module graph was rerun at depth 1 and 2.
- Triggering role, report path, and finding or case IDs: Implementation Engineer (`/implementation_engineer`), `implementation-handoff.md` / `implementation-revision-record.md` (`IR-003`), answering CR-001..CR-005. Product source at `e95b0a074d` (server) and `ab42c4f080` (web).
- Relevant solution revision IDs: `SR-012`
- Relevant architecture-review revision IDs: `ARCH-REV-009`
- Relevant implementation revision IDs: `IR-003`
- Relevant API/E2E revision IDs: N/A
- Relevant delivery revision IDs: N/A
- Prior authoritative result: `Fail` (CRR-001), 9.2/10
- Current authoritative result: `Pass`, 10/10, no `Low` findings
- What changed in the review result and why: every CRR-001 finding is verified resolved in the current code (table below). New candidates C-13..C-15 were rejected with reasons: the kept cycle is recorded in SR-012, ARCH-REV-009 and FU-005; the frame difference is ARCH-REV-009's named residual; `openTurnFailureId` now has a production reader.
- Supported product scenario / material-premise basis changes: none. SC-03 now refers to SR-012's leaf rule.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-001 | Open (High, cat 1) | Resolved | `IR-003`, `e95b0a074d` | `claim(runId, turnId, memoryDir)` (`turn-failure-claims.ts`); `continueTurn` passes `input.memoryDir`, the one source; Team `agent-team-stream-handler.ts:265-273` and Org `agent-org-stream-handler.ts:250-256` resolve it, null → `NOT_CONTINUABLE`; handler tests for Team and Org through the real claim over an unattached recorder (`continuationOverUnattachedRecorder`) |
| CR-002 | Open (Medium, cat 5, Design Impact) | Resolved | `SR-012`, `ARCH-REV-009`, `IR-003` | The continuation moved to `agent-collaboration/execution/services/`; `AgentRun` no longer imports the reader (`agent-run.ts:213`). Depth 1: 82 → 82 pairs; depth 2: 114 → 114 pairs; `turn-failures` imports only `domain` and `input` (`evidence/code-review/CRR-002-module-graph-result.txt`) |
| CR-003 | Open (Medium, cat 7) | Resolved | `e95b0a074d` | `root-team-run.ts` is 500 non-empty lines (duplicate import lines merged) |
| CR-004 | Open (Medium, cat 10) | Resolved | `e95b0a074d` | `failureOf?`, `AgentMemoryService.getRunDir` and the `TaskRootStatus` import were removed (grep); `openTurnFailureId` now has a production reader at `agent-run.ts:213` |
| CR-005 | Open (High, cat 1) | Resolved | `ab42c4f080` | The `pending` watcher was removed from `TurnFailureSegment.vue`; the form closes only through `watch(open)` (accept) or Cancel. `TurnFailureSegment.spec.ts` now asserts TR-008 (form open, buttons enabled, resubmit possible) and adds an accept/Cancel case |

- New or remaining finding IDs: None
- Material score or classification changes: categories 1, 5, 7 and 10 back to 10; overall 9.2 → 10
- Recommended recipient: `/api_e2e_engineer`, then an informational notice to `/implementation_engineer`
- Remaining risks or uncertainty: Team-member and Org-unit Continue after a stop or restart, on a real stack (PRB-002, AC-012 b, AC-016 b); ARCH-REV-009's named frame difference; the CRR-001 residuals carry.
- Evidence: `evidence/code-review/CRR-002-module-graph-result.txt`, `CRR-002-module-pairs-and-cycles.cjs`
