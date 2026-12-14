# Architecture Review Revision Record — autobyteus-840

## Revision Index

| Revision ID | Review Round / Trigger | Related Solution Revision IDs | Prior Decision | Current Decision | Score (overall; lowest category) | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- | --- |
| ARCH-REV-001 | Round 1: part 3, Architecture Design Complete (Medium / High) | SR-003 | N/A | Fail (Design Impact) | 9.7; category 2 = 7 | AR-001, AR-002 |
| ARCH-REV-002 | Round 2: SR-004 re-review | SR-004 | Fail | Pass | 9.95; category 1 = 9.5 | AR-001, AR-002 (resolved), AR-003 |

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

### ARCH-REV-002 — SR-004: the layer's bytes and its contract with the image

- Canonical design review report: `tickets/in-progress/autobyteus-840-windows-follow-ups/design-review-report.md` (section "Round 2")
- Review round and trigger: round 2. SR-004 @ `0b32cacd13` answering ARCH-REV-001; DEC-8 recorded at `76e337d861`.
- Triggering role, report path, and finding IDs: `/solution_designer`; AR-001, AR-002.
- Relevant solution revision IDs: SR-004
- Prior authoritative decision: Fail (ARCH-REV-001, 9.7)
- Current authoritative decision: Pass
- What changed: `.gitattributes` `text eol=lf` for the layer; a build check (no `\r`, equal to `HEAD` under CI); AC-10 compares the released app's bundle with the released archive; the layer↔image invariant is written down; the four implementation notes are in the design.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-001 | Open (High) | Resolved | SR-004 | root `.gitattributes`; design-spec "The layer's bytes", App 1, Tests; REQ-10/AC-10 |
| AR-002 | Open (Low) | Resolved | SR-004 | design-spec "The layer's contract with the image"; `git ls-tree v1.5.17-beta.1` has no WSL files |

- New or remaining finding IDs: AR-003 (Low: two lines still say the base swap comes before stable, against DEC-8).
- Material classification changes: none (Medium / High).
- Score change: 9.7 → 9.95. Category 2: 7 → 10; category 7: 9.5 → 10; category 1: 10 → 9.5 (AR-003).
- Recommended recipient: `/implementation_engineer`; then the informational notice to the Solution Designer.
- Remaining risks or uncertainty:
  - a mixed layer for one start after a mid-rename failure (healed at the next start);
  - layer files may use only what beta.2's archive has, now that DEC-8 puts the base swap after stable;
  - FU-840-02, FU-840-03.
