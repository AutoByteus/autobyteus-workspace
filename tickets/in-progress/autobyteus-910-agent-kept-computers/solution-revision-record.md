# Solution Revision Record

## Revision Index

| Revision ID | Phase | Trigger | Finding IDs | Prior Status | Current Status | Affected IDs | Result |
| --- | --- | --- | --- | --- | --- | --- | --- |
| SR-001 | Requirements | Task autobyteus-910 and Ryan's conversation, 2026-12-22 | N/A | N/A | Approved | All | Baseline |
| SR-002 | Design | Requirements approved | N/A | N/A | Ready | All | Design complete |

## Revision Entries

### SR-001 — Agents stop the user's computers and create ones that stay

- Classification: Initial Baseline
- Trigger: Ryan's direction and four messages (`investigation-notes.md`)
- Approval: Solution Designer within the direction, Ryan informed. He asked whether the requirement is clear; the answer named the three points and offered to take out point 2.
- Decided without him, and told to him: only he deletes a named computer; no stop during a command. Told as a proposal: the limit of 8. Not told yet: named computers are plain only (DEC-003).
- Remaining gaps: none

### SR-002 — Design

- Classification: Initial Baseline (design)
- Requirements changed: No
- Result: a named creation is an ordinary kept computer; `stop_computer` is the kept Stop with an admission rule; no stored data changes
- Size and risk: Medium / High (tool contract; ordering of one agent's stop against another's command)
- Downstream: architecture review
- Next action: hand off (`handoff-design.md`)
