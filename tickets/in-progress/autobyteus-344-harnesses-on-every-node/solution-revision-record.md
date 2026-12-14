# Solution Revision Record

## Revision Index

| Revision ID | Phase | Trigger / Report / Round | Finding IDs | Prior Status | Current Status | Affected IDs | Result |
| --- | --- | --- | --- | --- | --- | --- | --- |
| SR-001 | Requirements | Project Task autobyteus-344 (founder's words 2026-12-14) | N/A | N/A | Approved | UC-001…UC-013, REQ-001…REQ-012 | Requirements drafted; the founder set the scope (DEC-002: harnesses in the AutoByteus image, not on the Mac/Linux desktop); DEC-004 asked |

## Revision Entries

### SR-001 — Every supported harness on every node, updating itself

- Phase and classification: Requirements (new request).
- Trigger: Task autobyteus-344, the founder's three voice messages of 2026-12-14.
- Prior status: N/A. Current status: requirements `Ready for Approval`; design not started.
- IDs: UC-001…UC-012, REQ-001…REQ-012, AC-001…AC-012, DEC-001…DEC-009.
- Evidence: investigation notes F-01…F-11 (the image lacks dsh and runs Node 22; dsh needs Node ≥ 24.22.3; updates only on the desktop's own node, off by default, no recovery; vendor terms; FU-006 already fixed).
- Approval: asked DEC-002…DEC-004 in the Solution Designer conversation, 2026-12-14. The founder answered DEC-002 with the computer approach ("for Mac or for Linux, the user normally installed by themselves but for our docker and for the computer feature … we make it available especially … Windows"); DEC-003 follows from it; DEC-004: the founder, "of course anti-gravity should be there" (keep it in the image). Requirements `Approved` by the founder's answers, 2026-12-14.
- Next action: architecture design; the design is shown to the founder before implementation (the Task: "Design first; show him").
