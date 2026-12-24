# Solution Revision Record

## Revision Index

| Revision ID | Phase | Trigger | Finding IDs | Prior Status | Current Status | Affected IDs | Result |
| --- | --- | --- | --- | --- | --- | --- | --- |
| SR-001 | Requirements | Initial baseline, Task autobyteus-944 | N/A | N/A | Approved | REQ-001 to REQ-010 | Requirements basis for design |
| SR-002 | Design | Design on SR-001 | N/A | N/A | Ready | All | Design complete, sent on |
| SR-003 | Mixed | ARCH-REV-001, round 1, Fail | AR-001 to AR-006 | Needs Revision | Approved, Ready | REQ-006, 007, 008, 011; AC-009, 010, 011, 014; QR-002; DEC-003, DEC-007 | All six accepted and resolved |

## Revision Entries

### SR-001: A node in both lists, and the click decides the network

- Phase and classification: Requirements, Initial Baseline.
- Trigger: the user's decision of 2026-12-24 (Task comment) and the investigation (F-1 to F-10).
- Why more than the list: Control, one-click Pair, the way back and the first look would each defeat the choice.
- Changes an earlier rule: autobyteus-661 "a node found on both networks appears once, under the private network" (contract §4b), and narrows its PC-F2 route to nodes not controlled at a local address.
- Approval: Solution Designer, within the direction; the user is informed in the Solution Designer's conversation. No decision needs the user.
- Remaining gaps: none.

### SR-002: Design

- Phase and classification: Design, first design on the approved SR-001.
- Sections: all of `design-spec.md`.
- Intended behavior changed: No.
- Task size and risk: Medium, High (access-code contract, pairing route, who receives a setup code).
- Handoff: see `solution-handoff.md`.
- Remaining gaps: none.

### SR-003: This node says whether an address is on its network

- Phase and classification: Mixed, `Design Impact`.
- Trigger: ARCH-REV-001 on SR-001/SR-002. Reality check: each finding has a normal use behind it; all six accepted.
- AR-001, AR-003, AR-004: admission answers `none`, `accepted` or `notAccepted` for an address. The connector chooses the route by it, the plan carries the need to ask, and the dialog store holds the question for every one-click control. The web's own classifier of local addresses is dropped.
- AR-002: a pasted code no longer replaces a typed address.
- AR-005: the announcement follows the node's local addresses and carries them in its TXT record; the row reads them there.
- AR-006: DEC-007. A "Needs connecting" row sends the setup code to its own address, as today; the rule "only to an address in the code" is for adding a node.
- Reviewer's suggestion taken: the writer of a code cuts the other addresses to 8.
- Intended behavior changed: No change of what the user asked for. The requirements say more exactly when a pair is local (REQ-007), when the owner is asked (REQ-008), and that the row shows the present address (REQ-011).
- Approval: Solution Designer, within the direction; the user is informed in the Solution Designer's conversation.
- Task size and risk: unchanged, Medium and High.
- Remaining gaps: none. New accepted risk R-3; R-1 closed.
- Next action: architecture review round 2.

Review result for SR-003: ARCH-REV-002, Pass (`design-review-report.md`). AR-001 to AR-006 resolved. AR-007 (Low, wording of which address "join first" uses with an empty field) needs no revision: implementation follows REQ-006. Sent to implementation by the reviewer.
