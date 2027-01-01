# Solution Revision Record

| Revision | Phase | Trigger | Findings | Prior Status | Current Status | Affected IDs | Result |
| --- | --- | --- | --- | --- | --- | --- | --- |
| SR-001 | Mixed | Task autobyteus-1070 | N/A | N/A | Approved; design Ready | REQ-001 to REQ-005 | Architecture Design Complete |

## SR-001 — Every waiting notice with the next input

- Classification: `Initial Baseline`, requirements and design.
- Trigger: the Task with the user's words and his comment on priority, 2027-01-01.
- Prior status: N/A. Current: requirements `Approved`, design `Ready`.
- Why: a restarted agent worked 47 minutes on old skill texts, because an input carried one notice only.
- Evidence: both gaps reproduced; 29 late skill notices and 16 affected wakes counted in real runs; the target contract proven as a prototype.
- Supplements added: `probes/` (2), `evidence/` (2). Product design: none.
- Intended behavior changed: `Yes`. It replaces DEC-006 of autobyteus-324 (one notice per message).
- Approval: the Solution Designer within the direction, 2027-01-01; the user informed in the message "Notices together: what I decided".
- Classification: `Medium`, `High` (shared message contract, every input of every runtime). Rationale in `design-spec.md`.
- Handoff: `handoff-architecture-review.md`.
- Project documents: `docs/design-cases.md` Case 103.
- Remaining gaps: R-1, a real runtime, for API/E2E.
- Next action: architecture review.
