# Solution Revision Record — autobyteus-930

## SR-001 — 2026-12-23 — Requirements and design baseline

- Trigger: Project Task autobyteus-930, Ryan's words of 2026-12-23. Prior status: `N/A`
- Use cases: UC-001…UC-004. Requirements: REQ-001…REQ-004. Criteria: AC-001…AC-005. Decisions: DEC-001…DEC-003
- Sections written: all of `requirements-doc.md`, `investigation-notes.md`, `design-spec.md`, `follow-ups.md`
- Approval: Solution Designer within the direction, Ryan informed the same day with the before/after picture
- Design: `task_size=Small`, `architectural_risk=Low`; direct implementation, no independent architecture review
- Remaining gaps: none. Order rule: merge only after `v1.5.20` is tagged

## SR-002 — 2026-12-23 — The fade moves inside the message list (DI-1)

- Trigger: Implementation IR-001, `Design Impact` DI-1. Prior status: design `Ready` (SR-001)
- Reality check: a person with a mouse reads the chat on Windows, Linux or a Mac: everyday use, no coincidence. Accepted
- Affected: UC-001, UC-002, UC-004; REQ-002, REQ-003; AC-002, AC-004
- Changed: `design-spec.md` Intended Change (the fade rule replaced; the "Latest" button's rule dropped) and Design Walk; `requirements-doc.md` AC-002 (the scrollbar keeps its look); `investigation-notes.md` I-11, I-12
- Approval: intended behavior and the picture shown to Ryan are unchanged; no renewed approval
- Classification unchanged: `Small`, `Low`; direct implementation
- Order rule met: `v1.5.20` is tagged. Remaining gaps: none
