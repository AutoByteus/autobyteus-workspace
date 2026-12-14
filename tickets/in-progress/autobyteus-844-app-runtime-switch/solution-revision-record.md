# Solution Revision Record — autobyteus-844

## Revision Index

| Revision ID | Phase | Trigger / Report / Round | Finding IDs | Prior Status | Current Status | Affected Behavior / Requirement IDs | Result |
| --- | --- | --- | --- | --- | --- | --- | --- |
| SR-001 | Requirements | Initial coherent baseline (Task autobyteus-844, 2026-12-14) | N/A | N/A | Ready for Approval | UC-001..UC-012, REQ-001..REQ-011, AC-001..AC-013, DEC-001..DEC-007 | DEC-001 asked of the founder |
| SR-002 | Requirements | The founder: a general switch, not locked to one runtime | N/A | Ready for Approval | Approved | UC-013, UC-014, REQ-012, AC-013..AC-015, DEC-001, DEC-008 | Approved within direction |

## Revision Entries

### SR-001 — the main product's failed-turn card in the app chat

- Phase and classification: Requirements, `Initial Baseline`.
- Trigger: the founder's question and screenshots (Lead Radar chat stuck on a Codex usage limit), via the PM.
- Current status: requirements `Ready for Approval`; design not started.
- IDs: UC-001..UC-012, REQ-001..REQ-011, AC-001..AC-013.
  - DEC-002..DEC-007 decided by the Solution Designer within the direction.
  - DEC-001 (does the pick also become the app's setting for new searches) is `Needs user`.
- Why recorded: the baseline put to the founder.
- Intended behavior changed: new behavior. The main product's card, Continue and Switch model, in the SDK chat panel.
- Approval impact: none yet.
- Remaining gaps:
  - DEC-001;
  - ASM-001 (the hand-over for an app-owned run, to probe in design);
  - coordination with 771's pick source.
- Next action:
  1. The founder's answer to DEC-001.
  2. Approve the requirements.
  3. Brief the Product Team (card and picker in the SDK panel, phone and desktop) and start the architecture design: contract first.

### SR-002 — switch at any time from the chat header; requirements approved

- Phase and classification: Requirements, `Refinement` (the founder widened the scope).
- Trigger: the founder in the Solution Designer's conversation, 2026-12-14:
  - "enable the runtime model switch for individual apps … otherwise the user is locked to one runtime … very nicely architectured … a general feature";
  - "the majority of vertical AI applications will have … this agent chat window".
- Changes:
  - UC-013 and UC-014 added (the header shows the conversation's model, and it can be switched at any time while the agent is not working), with REQ-012, AC-014 and AC-015;
  - AC-013 widened;
  - DEC-008 added: option B;
  - DEC-001 decided as recommended (this conversation only). It was asked twice and not answered, and the founder is informed.
- Intended behavior changed: Yes (widened).
- Approval: `Approved` at SR-002, by the Solution Designer within the founder's direction, with the founder informed in the same conversation.
- Next action:
  1. Product Team brief (card, picker and header model, phone and desktop).
  2. Architecture design, contract first.
  3. Coordinate the pick source with 771.
