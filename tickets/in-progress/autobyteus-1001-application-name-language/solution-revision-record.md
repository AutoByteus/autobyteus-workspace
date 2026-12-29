# Solution Revision Record

| Revision ID | Phase | Trigger | Finding IDs | Prior Status | Current Status | Affected IDs | Result |
| --- | --- | --- | --- | --- | --- | --- | --- |
| SR-001 | Mixed (requirements and design) | Task autobyteus-1001, the user's words of 2026-12-29 | N/A | N/A | Requirements Approved, design Ready | UC-001 to UC-009, REQ-001 to REQ-009, DEC-001 to DEC-004 | Architecture Design Complete; ARCH-REV-001 Fail |
| SR-002 | Design | ARCH-REV-001 on SR-001 (`design-review-report.md`) | AR-001, AR-002, AR-003, AR-004 | Design Fail (Design Impact) | Requirements Approved, design Ready | UC-002, UC-004, UC-008; REQ-003, REQ-005, REQ-008; AC-003, AC-012 | Architecture Design Complete |

### SR-001: An application's name and description in the user's language

- Phase and classification: Initial Baseline
- Prior status: N/A
- Supplements: the two probes
- Intended behavior changed: `Yes` (new behavior)
- Approval: Solution Designer within the direction; the user is informed in the conversation
- Post-design classification: Medium, High (new public package key and API field)
- Remaining gaps: the page is not reloaded by a switch: rendered check (AC-004)
- Next action: architecture review

### SR-002: When the list is read, two orders, private records, two words

- Phase and classification: Design Impact
- Trigger: ARCH-REV-001 (Fail). Reality check of AR-001: a user with the desktop app and a browser window on one node installs and enters an application in one of them; an ordinary reason, no coincidence. All four accepted
- Prior status: SR-001, requirements Approved, design failed review
- AR-001: the host reads the list first when the node answers or an application is shown, and again for a running or shown application the list does not hold. Tried with the reviewer's probe, two more cases and the host's tests. It keeps one trigger more than the review's wording: an application shown before the first running list, as today
- AR-002: Key Vault's applications and the Agents page's groups sort by the shown name in AutoByteus's locale
- AR-003: the records stay inside the store
- AR-004: `GLOSSARY.md` in the mapping; the suggestion about `zh-CN` is taken into the developer document
- Design case 92 added to `docs/design-cases.md`
- Intended behavior changed: `No`; AC-012 added and AC-003 made explicit within REQ-005 and REQ-008
- Approval: unchanged
- Classification: unchanged, Medium and High
- Remaining gaps: the page is not reloaded by a switch: rendered check (AC-004)
- Next action: architecture re-review
