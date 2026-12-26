# Solution Revision Record: extension-environment (autobyteus-94)

| Revision | Phase | Trigger | Prior | Current | Affected | Result |
| --- | --- | --- | --- | --- | --- | --- |
| SR-001 | Requirements | The Task, 2026-12-26 | N/A | Approved | REQ-001 to 009 | First baseline |
| SR-002 | Design | SR-001 approved; contract checked with a prototype | N/A | Design ready | All | Medium, High risk: architecture review |

## SR-001: an extension names the desktop it needs

- Classification: Initial Baseline.
- Intended behavior changed: Yes (new). Approved by the Solution Designer within the direction: the user asked for the
  field, the disabled card and the reason. No decision needs him. He was told in the Solution Designer's conversation, 2026-12-26.
- Supplements approved: `screens/card-states.png`.
- Within this round the prototype made two statements more exact, without changing the intent: REQ-006 (an unknown kind
  of requirement always means "Needs a newer AutoByteus"; an unknown form of one desktop does not count) and DEC-004
  (which Budgie calls itself GNOME).

## SR-002: design

- Classification: first design. Requirements unchanged.
- Sections: `design-spec.md` (new), `investigation-notes.md` (F-3 to F-7), `evidence/`.
- Size and risk: `Medium`, `High` (a field in the extension contract, which is frozen once released).
- Route: `/architecture_reviewer`; see `solution-handoff.md`.
- Remaining gaps: none. Next: architecture review.
