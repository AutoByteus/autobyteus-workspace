# Solution Revision Record

| Revision ID | Phase | Trigger | Finding IDs | Prior Status | Current Status | Affected IDs | Result |
| --- | --- | --- | --- | --- | --- | --- | --- |
| SR-001 | Mixed | Task autobyteus-1068 | N/A | N/A | Requirements Approved, design Ready | UC-001 to UC-006, REQ-001 to REQ-006, AC-001 to AC-007 | One line under New chat's field, shared with the Agent Builder's |
| SR-002 | Requirements | The user, 2027-01-01 | N/A | Requirements Approved, design Ready | Requirements Draft, design Needs Revision | REQ-002, REQ-005, AC-001, AC-006, DEC-001, DEC-003, DEC-004 | Product Design requested; implementation paused |
| SR-003 | Mixed | Product Team, design commit `637d5273` | N/A | Requirements Draft, design Needs Revision | Requirements Approved, design Ready | REQ-001, REQ-002, REQ-005, AC-001, AC-006, DEC-001 | A sentence with a button and a quiet link; the shared component of SR-001 is dropped |
| SR-004 | Requirements | The user, on the running design | N/A | Requirements Approved, design Ready | Requirements Draft, design Needs Revision | REQ-001, REQ-002, REQ-005, AC-001, AC-006, DEC-001, DEC-003 | The Agent Builder's line, larger, at the top of the page |
| SR-005 | Mixed | The user's approval, design commit `f94beac0` | N/A | Requirements Draft, design Needs Revision | Requirements Approved by the user, design Ready | REQ-001, REQ-002, REQ-005, AC-001, AC-006, DEC-001, DEC-003 | The hint at the top, in the Agent Builder's look; a beta release is requested |

## SR-001 — Baseline

- Classification: Initial Baseline, requirements and design in one round.
- Trigger: the user's request of 2027-01-01 and his comment on the wording, in the Task.
- Approval: by the Solution Designer within the direction; the Task gives it wording, place, look and closing. The user is informed in the Solution Designer's conversation. No `Needs user` decision.
- Decisions: DEC-001 (words), DEC-002 (recognized by the package list, not by the builder's category), DEC-003 (place), DEC-004 (no close button).
- Design: `task_size=Small`, `architectural_risk=Low`. Evidence: INV-01 to INV-08, with a prototype run on an isolated node.
- Remaining gaps: none.
- Clarification (2027-01-01, question of the Implementation Engineer): "no icon" in REQ-005 means no icon beside the sentence; the external-link mark of the GitHub link stays, as in the prototype. Intended behavior unchanged.

## SR-002 — The Product Team designs the hint

- Classification: change of the user's direction for the look.
- Trigger, the user's words in the Solution Designer's conversation, 2027-01-01: "Is there a link there? Is there a link? Or maybe you can just dedicate to the product team. Ask the product team to design the UI."
- Affected: REQ-002, REQ-005, AC-001, AC-006, DEC-001, DEC-003, DEC-004. Unchanged: REQ-001, REQ-003, REQ-004, REQ-006 and how the package is recognized (DEC-002).
- Approval impact: SR-001's approval no longer covers the affected items. Implementation was asked to pause.
- Next: the Product Team's design, then its integration, renewed approval and a new size and risk classification.

## SR-003 — The Product Team's design is integrated

- Classification: Refinement after the returned Product design.
- Specification: `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/chat-package-hint-1068/ui-ux-spec.md`, integrated as `679fbd6e`, the hint unchanged since `637d5273`.
- Result checked: the running design, walked by the Solution Designer (`investigation-notes.md`, Product Design Findings). No change asked.
- Approval: the Solution Designer, 2027-01-01, under the user's standing rule for returned designs; the user is informed and has the link to try it.
- Intended behavior changed: `Yes`: words, the import as a button and first, GitHub second, away while a message starts. Unchanged: REQ-003, REQ-004, REQ-006, DEC-002 to DEC-004.
- Design: `ChatPackageHint.vue` instead of a component shared with the Agent Builder; the utility also owns the route to the import.
- Classification unchanged: `task_size=Small`, `architectural_risk=Low`; still web only, on the existing query and live list.

## SR-004 — The user rejects the Product Team's design

- Classification: Requirement Gap (look, words and place of the hint). Trigger: the user on the running design, 2027-01-01.
- His words: "Damage to the UI is terrible. I want to have the similar fonts and similar like the agent builder page and move those text up." "It was not even noticeable." "Look at the UI, even the text and how the font and the color", with a picture of the Agent Builder's line. "It should move on the top instead of below … There's so much space like on the top of the page … it attracts the user's eyes … it was like under it and with very small font and no color highlight at all."
- What was wrong in SR-003: small grey text and a white button at the bottom of the page, no colour. The Solution Designer's check walked the behavior and did not look whether the hint is noticed, nor put the two pages side by side.
- Direction: `evidence/sr-004/` (en, zh, small window, narrow): the Agent Builder's words, dark text and blue links, 20 px, at the top of the page above the title.
- Kept: recognition, one read, live list, route, no close button, no hint while the list is unknown. Implementation is paused at `64142cd642`.

## SR-005 — The user approves the revised design and asks for a beta

- Classification: Refinement after the returned Product design. Checked by the Solution Designer beside the Agent Builder page, then tried by the user.
- His words, 2027-01-01: "Approved. For this ticket we need to release a new beta version."
- Against SR-004's direction: the hint also stays while a message is starting, because it no longer stands where "Starting …" appears; low windows scroll instead of overlapping.
- Design: the hint gets the free height above the title instead of a place outside the flow.
- Release: a new beta version, by the delivery engineer after the merge, as `RELEASE.md` says.
- Classification unchanged: `task_size=Small`, `architectural_risk=Low`.
