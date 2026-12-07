# Architecture Review Revision Record — compaction-card-placement-60 (autobyteus-60)

The latest `design-review-report.md` is authoritative.

## Revision Index

| Revision ID | Review Round / Trigger | Related Solution Revision IDs | Prior Decision | Current Decision | Score (overall; lowest category) | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- | --- |
| ARCH-REV-001 | Round 1 / initial review (Solution Designer handoff, 2026-12-06) | SR-001 | N/A | Fail (Design Impact) | 9.7; category 1 = 7 | AR-001 |
| ARCH-REV-002 | Round 2 / SR-002 re-review (commit `2c2663cd11`) | SR-002 | Fail | Pass | 10; lowest 10 | AR-001 (resolved) |

## Revision Entries

### ARCH-REV-001 — the reconnect snapshot path is missing from the fix

- Canonical design review report: `/home/autobyteus/workspace/autobyteus-60/tickets/in-progress/compaction-card-placement-60/design-review-report.md`
- Review round and trigger: round 1, the Solution Designer's handoff `handoff-architecture-review.md` (commit `a9fead068b`).
- Triggering role, report path and finding IDs: Solution Designer; N/A.
- Relevant solution revision IDs: SR-001.
- Prior authoritative decision: N/A.
- Current authoritative decision: `Fail`, Design Impact.
- What was established:
  - The behavior basis holds, apart from BEH-002's path.
  - D-1..D-3 are sound for a fresh fold and for live use.
  - AR-001: a reconnect snapshot folds into the existing context, whose `compactionStatus` holds the same compaction activity id, so the stored compaction does not close the block and the card falls to the end (premise AP-001, confirmed by a probe on base).

#### Prior Finding Resolution

None.

- New or remaining finding IDs: AR-001 (High, category 1).
- Material classification changes: None (`Small` / `High` confirmed).
- Score change: baseline 9.7; category 1 = 7 (AR-001).
- Recommended recipient: Solution Designer.
- Remaining risks or uncertainty: ASM-001 (equal times), left to the rendered check.

### ARCH-REV-002 — SR-002 resolves AR-001: the reconnect fold starts like a first open

- Canonical design review report: `/home/autobyteus/workspace/autobyteus-60/tickets/in-progress/compaction-card-placement-60/design-review-report.md`
- Review round and trigger: round 2. The Solution Designer's SR-002 re-review request (`handoff-architecture-review.md`, SR-002 section, commit `2c2663cd11`).
- Triggering role, report path and finding IDs: Solution Designer; this report; AR-001.
- Relevant solution revision IDs: SR-001, SR-002.
- Prior authoritative decision: Fail (ARCH-REV-001).
- Current authoritative decision: Pass.
- What changed:
  - D-4: `applyAgentStreamSnapshot` resets `context.state.compactionStatus` to `null` before the fold.
  - DS-004 is added to the spine inventory.
  - Census §E and E-11..E-14 are added to the investigation.
  - SCN-007 and AC-009 are added under REQ-002, with no change to intended behavior.
  - The new S1 probe runs the real snapshot application.
  - The R-probes now use frames in the server's real shape.
  - Design cases: Case 34 gets the 681 → 60 addition; Case 41 is new.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-001 | Open (High, category 1) | Resolved | SR-002, D-4, DS-004, census §E, E-11..E-14, S1, AC-009 | My round-1 probe showed that a fresh fold closes the block at a stored compaction and a fold that inherits the stale status does not; D-4 makes the snapshot fold start from `null`, the same as a fresh fold. Census §E matches the grep: the only writers are the handler and the three stores' native termination, and no `.vue` file reads the status. Native termination with `null` returns `null`, and the snapshot already clears the activities it would match (`agentActivityStore.ts:329-349`). The E-14 meter reasoning holds: the stored `started` frame replaces the stale `completed` status, so today's Claude reconnect already re-marks. `agentRunStreamReconnection.ts` is untouched. The designer reports the prototype green on 179 files and 1727 tests. |

- New or remaining finding IDs: None.
- Material classification changes: None (`Small` / `High`).
- Score change: 9.7 → 10. Category 1 goes from 7 to 10 (AR-001 resolved).
- Recommended recipient: Implementation Engineer; Solution Designer informed.
- Remaining risks or uncertainty: ASM-001 (equal times), left to the rendered check (AC-007, AC-009).
