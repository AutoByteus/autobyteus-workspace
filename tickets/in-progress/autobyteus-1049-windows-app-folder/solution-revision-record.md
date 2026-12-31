# Solution Revision Record

## Revision Index

| Revision ID | Phase | Trigger | Finding IDs | Prior Status | Current Status | Affected IDs | Result |
| --- | --- | --- | --- | --- | --- | --- | --- |
| SR-001 | Requirements | Initial baseline | N/A | N/A | Approved | REQ-001 to REQ-013 | Baseline approved within the direction |
| SR-002 | Design | Design completed | N/A | N/A | Ready | DS-001 to DS-006 | Medium / High, architecture review |

## Revision Entries

### SR-001 — Program and data in separate folders

- Phase and classification: Requirements, `Initial Baseline`
- Trigger: autobyteus-1049; the user's words quoted in the requirements' Decisions; reproduction on Windows (IN-1 to IN-5)
- Current status: requirements `Approved`; design not yet created
- Intended behavior changed: `Yes`, against today: the program goes into `App`, the data beside it by default
- Approval: Solution Designer within the direction, 2026-12-31. The user was shown the structure and the consequence for updates in this conversation.
- Relation to earlier work: replaces 843's default data folder (its REQ-001, DEC-001); 843's branch gets a note
- Next action: design

### SR-002 — Installer protection and folder rule

- Phase and classification: Design, first complete design
- Requirements basis: SR-001, unchanged
- Decisions that shaped it: `App` instead of 843's lasting guard; only `X:\AutoByteus` copies move; protection before the old uninstaller; order of registry steps found in the walk
- Classification: `Medium`, `High`
- Remaining gaps: U-1 (import into a path with Chinese characters), U-2 (pin), both checked on Windows
- Next action: architecture review
