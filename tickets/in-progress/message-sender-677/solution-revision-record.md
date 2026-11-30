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
