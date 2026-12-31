# Solution Revision Record

## Revision Index

| Revision ID | Phase | Trigger | Finding IDs | Prior Status | Current Status | Affected IDs | Result |
| --- | --- | --- | --- | --- | --- | --- | --- |
| SR-001 | Requirements | Initial baseline | N/A | N/A | Approved | REQ-001 to REQ-013 | Baseline approved within the direction |
| SR-002 | Design | Design completed | N/A | N/A | Superseded | DS-001 to DS-006 | Medium / High; review stopped before a result |
| SR-003 | Mixed | The user's feedback on SR-002 | N/A | Approved / Ready | Approved / Ready | REQ-004, REQ-006, REQ-011, REQ-013; DS-003, DS-004 | Simpler: nothing is moved; Medium / High, architecture review |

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

### SR-003 — As for a new user, nothing is moved

- Phase and classification: Mixed, `Refinement`
- Trigger: the user's feedback on SR-002, 2026-12-31 (requirements, DEC-006)
- Changed: the old program is no longer renamed and put back. The installer deletes the old copy's `UninstallString`, installs into `App` like a first install, and deletes old program files by name at the end. The installer no longer starts itself as an update; an all-users copy gets a different text. The pin repair is dropped.
- Unchanged: `App` beside the data, the default place of the data, uninstall, sharing, texts of the app
- Intended behavior changed: `Yes`, approved by the user's own words
- Classification: `Medium`, `High` (the installer still decides whether an old uninstaller runs over the data)
- Remaining gap: U-1
- Next action: architecture review
