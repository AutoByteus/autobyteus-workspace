# Architecture Review Revision Record — autobyteus-840

## Revision Index

| Revision ID | Review Round / Trigger | Related Solution Revision IDs | Prior Decision | Current Decision | Score (overall; lowest category) | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- | --- |
| ARCH-REV-001 | Round 1: part 3, Architecture Design Complete (Medium / High) | SR-003 | N/A | Fail (Design Impact) | 9.7; category 2 = 7 | AR-001, AR-002 |

## Revision Entries

### ARCH-REV-001 — Part 3: the Linux layer follows the app

- Canonical design review report: `tickets/in-progress/autobyteus-840-windows-follow-ups/design-review-report.md`
- Review round and trigger: round 1. SR-003 @ `438785a84f`, `handoff-design-part3.md`.
- Triggering role, report path, and finding IDs: `/solution_designer`; N/A.
- Relevant solution revision IDs: SR-003
- Prior authoritative decision: N/A
- Current authoritative decision: Fail (Design Impact)
- Baseline established: the owners, spines, dependencies and the installer's stage-check-rename-mark order pass. The app's bundle is packed on the Windows release runner, whose checkout converts line endings. So the bundle's id differs from the archive's, and its scripts do not run under `bash` (AR-001, High). The layer's contract with the archive's system level is unwritten (AR-002, Low).

#### Prior Finding Resolution

None.

- New or remaining finding IDs: AR-001 (High), AR-002 (Low).
- Material classification changes: none (Medium / High confirmed).
- Score change: baseline 9.7. Category 2 = 7 (AR-001); category 7 = 9.5 (AR-002).
- Recommended recipient: `/solution_designer`.
- Remaining risks or uncertainty: a mixed layer for one start after a mid-rename failure (healed at the next start); a timed-out sync still running in the Linux while the hold starts.
