# Solution Revision Record — autobyteus-940

## Revision Index

| Revision ID | Phase | Trigger | Finding IDs | Prior Status | Current Status | Affected IDs | Result |
| --- | --- | --- | --- | --- | --- | --- | --- |
| SR-001 | Requirements | Task autobyteus-940 | N/A | N/A | Ready for Approval | UC-001 to UC-006, REQ-001 to REQ-007 | First baseline; DEC-001 with Ryan |
| SR-002 | Requirements | Ryan's answer, 2026-12-23 | N/A | Ready for Approval | Approved | UC-005, REQ-001, REQ-007, REQ-008, AC-008, AC-009, DEC-001, DEC-004 to DEC-006 | File button and Browse… removed; beta release added |
| SR-003 | Design | Approved requirements SR-002 | N/A | Approved, no design | Design Ready | UC-001 to UC-007 | One import call takes a file or a folder path; upload route removed. Medium / High |
| SR-004 | Design | ARCH-REV-001, Fail | AR-001 to AR-005 | Design Ready, review Fail | Design Ready | UC-001 to UC-005, REQ-002, REQ-003, REQ-007 | Path check moved to `services/` and opens what it found; leftovers of the upload listed |

## Revision Entries

### SR-001 — One path field for a file or a folder

- Classification: Initial Baseline
- Trigger: Ryan's request of 2026-12-23 and his screenshot
- Prior requirements/design status: N/A
- Current status: requirements Ready for Approval; design not started
- Why recorded: baseline used to ask Ryan DEC-001 (keep or remove the upload button)
- Sections written: `requirements-doc.md`, `investigation-notes.md`
- Supplements: none
- Approval: pending; DEC-002 and DEC-003 decided by the Solution Designer within the direction
- Task size / risk: N/A before design
- Remaining gaps: DEC-001
- Next action: record Ryan's answer, then design

### SR-002 — One absolute path, no file explorer, and a beta

- Classification: Refinement; intended behavior changed: Yes
- Trigger: Ryan's answer in the Solution Designer's conversation, 2026-12-23
- Prior / current requirements status: Ready for Approval / Approved
- Changed: UC-005 removed, REQ-001 and REQ-007 settled, REQ-008 and AC-009 added, DEC-001 and DEC-004 to DEC-006 decided
- Approval: User (Ryan), quoted in `requirements-doc.md`; baseline SR-002
- Design: not started; next action

### SR-003 — Design: one import call for a file or a folder path

- Classification: Initial design baseline; intended behavior changed: No
- Trigger: requirements approved at SR-002
- Requirements touched: UC-007 added as preserved behavior and UC-003's cases spelled out (evidence only, no renewed approval)
- Written: `design-spec.md`, `evidence/contract-prototype*`
- Task size / risk: Medium / High (node contract changes, a route is removed, consent for unchecked code)
- Route: architecture review
- Remaining gaps: none

### SR-004 — Corrections from the first architecture review

- Classification: Design Impact; intended behavior changed: No
- Trigger: `design-review-report.md`, ARCH-REV-001 (Fail, 9.4). All five findings hold against the code
- AR-001: the path check lives in `services/application-import-path.ts`, beside its only caller; no module cycle
- AR-002: the path check finds an unreadable file before the consent question. It opens the file instead of the suggested `fs.access`, because opening tries the read itself. It covers an unreadable folder too
- AR-003: the REST `status` branch of `ownerRefusal.ts` and its test cases are in the inventory
- AR-004: the stale words in `DESIGN.md:150` go; the requirements' line on rule files says so (evidence only)
- AR-005: the text of `APPLICATION_FILE_NOT_CHECKED` is written down
- Design cases 48, 56 and 60 in `docs/design-cases.md` name this ticket
- Approval: requirements baseline SR-002 stands; no renewed approval
- Task size / risk: Medium / High, unchanged
- Route: architecture review
- Remaining gaps: none
- Review result: Pass, ARCH-REV-002 (`design-review-report.md`, commit `35ffaa4dbd`), 2026-12-23
