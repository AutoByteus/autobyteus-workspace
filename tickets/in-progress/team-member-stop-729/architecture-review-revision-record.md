# Architecture Review Revision Record — autobyteus-729

The latest `design-review-report.md` is authoritative.

## Revision Index

| Revision ID | Review Round / Trigger | Related Solution Revision IDs | Prior Decision | Current Decision | Score (overall; lowest category) | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- | --- |
| ARCH-REV-001 | Round 1 / SR-004 design complete (Large / High) | SR-003, SR-004 | N/A | Fail (Design Impact) | 9.3; Design Walk 7 | AR-001…AR-007 |

## Revision Entries

### ARCH-REV-001 — The live Save needs one serialization point per member; three rules undecided

- Canonical design review report: `/Users/normy/autobyteus_org/autobyteus-worktrees/team-member-stop-729/tickets/in-progress/team-member-stop-729/design-review-report.md`
- Review round and trigger: round 1; the Solution Designer's handoff `handoff-architecture-review-sr004.md` (commit 73b11a53c5).
- Triggering role, report path, and finding IDs: Solution Designer; N/A; N/A.
- Relevant solution revision IDs: SR-003, SR-004.
- Prior authoritative decision: N/A.
- Current authoritative decision: Fail (Design Impact).
- What changed or what baseline was established:
  - Baseline review.
  - Module graphs were built for server and web at 73b11a53c5 (TypeScript parser, type-only imports included). Every planned edge is one-way or inside an existing reciprocal folder pair; no new pair is added.
  - The base has not drifted in the area (`origin/personal` 31e4170768).

#### Prior Finding Resolution

None.

- New or remaining finding IDs:
  - AR-001 (High): the gate does not serialize; a delivery can restore a changed member on its old spec between the stop check and `replaceSelection`.
  - AR-002 (Medium): `TeamMemberSwitchControl` cannot user-stop or fence.
  - AR-003 (Medium): `scopeDirty` versus the Team preview.
  - AR-004 (Medium): one delegator Save over several Team copies.
  - AR-005 (Medium): dead `checkStoppedSelections`.
  - AR-006 (Low): paths and docs.
  - AR-007 (Low): the application-owned editability input.
- Material classification changes: None (`Large` / `High` confirmed).
- Score change: baseline: 9.3 overall. Category 2 is 9.5, 7 is 8, 9 is 9.5, 10 is 8, 11 is 7.
- Recommended recipient: Solution Designer.
- Remaining risks or uncertainty:
  - The same window exists in the member runtime switch (follow-up recommended).
  - V-1 stays open.
  - The node's "not quiet" is wider than the web's "working".
