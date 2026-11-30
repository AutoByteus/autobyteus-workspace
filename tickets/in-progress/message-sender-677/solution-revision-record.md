# Solution Revision Record

## SR-001 (2026-11-30)

- Trigger: autobyteus-677, from the PM (674 FU-001 and FU-002).
- Findings:
  - the delegation mark is read only by the live member adapter;
  - stored and standalone paths record and show the packet as a user message;
  - 646's generic present-as-notice fits;
  - a peer owner's message has no structured sender;
  - old stored runs need a read-time rule.
- Decisions:
  - DEC-001: the packet is presented as a notice, using 646's present-as-notice;
  - DEC-002: read-time rules beside the texts' owners, with no migration;
  - DEC-003: a structured `peerOwner` sender.
- Status: requirements Approved within the direction (user informed); design Ready.
- Classification: `Large` / `High`. Routing: architecture review.
- Design case to add in this ticket: "a delegated run's first message" (674's premise).

## SR-002 (2026-11-30)

- Trigger: ARCH-REV-001 failed (AR-001 Requirement Gap; AR-002 and AR-003 Design Impacts; N-1, N-2).
- AR-002: the observer is routed through a post function that carries post options to Team and Org members (the command path).
- AR-003: the pending input-state entry carries `sender_peer_node`.
- N-1 and N-2 adopted. Walks for standalone, Team and Org, live and read back.
- AR-001: DEC-002 (runs stored before) moves to **Needs user**. Recommendation: (a) a registered migration with a per-file backup. The requirements hold at `Ready for Approval` until the founder answers; routing waits.
