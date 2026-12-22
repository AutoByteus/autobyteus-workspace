# Architecture Review Revision Record

## Revision Index

| Revision ID | Review Round / Trigger | Related Solution Revision IDs | Prior Decision | Current Decision | Score (overall; lowest category) | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- | --- |
| ARCH-REV-001 | Round 1, first handoff | SR-004 | N/A | Fail | 9.6; 8 (Dependency Graph, Design Walk) | AR-001 to AR-006 |

## Revision Entries

### ARCH-REV-001 — First review of https between nodes

- Canonical design review report: `design-review-report.md`
- Review round and trigger: round 1, handoff of SR-004 at `ef7b11d6a5`
- Triggering role, report path, and finding IDs: Solution Designer, `solution-handoff.md`, none
- Relevant solution revision IDs: SR-004
- Prior authoritative decision: N/A
- Current authoritative decision: Fail, `Design Impact`
- Baseline established: the pinned connection, the address form, the route, the moved list and the vault's refusal with sharing off are accepted. Four bounded corrections are open

#### Prior Finding Resolution

None.

- New or remaining finding IDs: AR-001 to AR-004 (Medium), AR-005 and AR-006 (Low)
- Material classification changes: none (Medium, High)
- Score change: first score
- Recommended recipient: `/solution_designer`
- Remaining risks or uncertainty: AC-002 unproven; the Docker row on the Windows app unproven
