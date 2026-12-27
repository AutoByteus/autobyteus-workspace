# Solution Revision Record

| SR | Kind | Trigger | Prior status | Status | Affected | Approval impact | Next |
| --- | --- | --- | --- | --- | --- | --- | --- |
| SR-001 (2026-12-27) | Requirements and evidence | Project Task autobyteus-979; the terms check it asks for first | N/A | Draft | UC-001 to UC-003, DEC-001 | The user decides DEC-001 | Measure reading real accounts, then acceptance criteria |
| SR-002 (2026-12-27) | Requirements, evidence and design | The user's answers of 2026-12-27: two tools for the manager, on his word; can other accounts be read without a switch | SR-001 Draft | Requirements Approved; design Ready | UC-001 to UC-006, REQ-001 to REQ-007, AC-001 to AC-008, DEC-001 to DEC-003; E-03 measured, E-07 to E-12 added; `design-spec.md` new | Approved by the user; details by the Solution Designer, user informed | Medium / High: independent architecture review |
| SR-003 (2026-12-27) | Design | The user asked whether `account` means the current one: the name was unclear | SR-002 Ready | Ready | UC-001; `design-spec.md` Data Contract: the list tool's field `account` is now `accountInUse`, as in the switch tool's answer | Requirements unchanged | Unchanged: Medium / High; reviewer informed |
| SR-004 (2026-12-27) | Design | The user: good semantic names help the model a lot; all names of both tools checked | SR-003 Ready | Ready | UC-002, UC-003; Data Contract: the switch answer's `agentsNotStopped` is now `agentsFailedToStop` and explained in the description; naming rule added | Requirements unchanged | Unchanged: Medium / High; reviewer informed |
