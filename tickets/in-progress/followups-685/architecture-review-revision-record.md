# Architecture Review Revision Record

## Revision Index

| Revision ID | Review Round / Trigger | Related Solution Revision IDs | Prior Decision | Current Decision | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- |
| ARCH-REV-001 | Round 1 (Round D2) / Architecture Design Complete (2026-12-01) | SR-009 | N/A | Fail (Requirement Gap; Design Impact) | AR-001, AR-002, AR-003 |

## Revision Entries

### ARCH-REV-001 — Round D2 baseline: the viewer's own owner's message on a peer run

- Canonical design review report: `/Users/normy/autobyteus_org/autobyteus-worktrees/followups-685/tickets/in-progress/followups-685/design-review-report.md`
- Review round and trigger: round 1; design-spec.md "Round D2" at `95fa3c5a49`, with the D2 prototype evidence.
- Triggering role, report path, and finding IDs: Solution Designer; `design-spec.md` (SR-009); N/A.
- Relevant solution revision IDs: SR-009.
- Prior authoritative decision: N/A.
- Current authoritative decision: `Fail`.
- What changed in the review result or what baseline was established: baseline.
  - These pass:
    - recognizing the requester by its pinned `from.nodeId`;
    - no ID between nodes;
    - the stored-read marking (`forViewer`, prototype 62/62);
    - the web labels;
    - no peer trace-page read exists.
  - AR-001 (Requirement Gap + Design Impact): MP-001 is unreachable. Only the back-link's node can post into or read a peer-started run (`remote-run-links.ts:153`). The per-message stored ID therefore duplicates the back-link for a third-node case that cannot occur.
  - AR-002: A's peer run view is fed by the per-agent stream (`agentStreamSnapshot` `turn_frames` + `observeAgentStream`), whose `AGENT_INPUT_STATE` entries carry `sender_peer_node`. The design marks only the run-level `observe`.
  - AR-003: `posted_by_viewer` is not in the strict contracts, so A's strict parse drops the frame.

#### Prior Finding Resolution

None.

- New or remaining finding IDs: AR-001, AR-002, AR-003.
- Material classification changes: None (Large / High; the size may fall under AR-001 (a)).
- Recommended recipient: Solution Designer.
- Remaining risks or uncertainty:
  - N-1, only if the ID stays: one owner for the internal field; don't strip it at every local outlet.
  - N-2: the confirmed points.
