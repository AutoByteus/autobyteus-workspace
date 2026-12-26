# Solution Revision Record: extension-environment (autobyteus-94)

| Revision | Phase | Trigger | Prior | Current | Affected | Result |
| --- | --- | --- | --- | --- | --- | --- |
| SR-001 | Requirements | The Task, 2026-12-26 | N/A | Approved | REQ-001 to 009 | First baseline |
| SR-002 | Design | SR-001 approved; contract checked with a prototype | N/A | Design ready | All | Medium, High risk: architecture review |
| SR-003 | Mixed | Architecture review ARCH-REV-001, round 1 | Design ready | Approved; design ready | UC-012, AC-010, AC-013, QR-001, DEC-007 to 009 | All five findings accepted; back to review |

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

## SR-003: the Windows app, and what the review found

- Trigger: `design-review-report.md`, ARCH-REV-001, Fail. Each finding was checked in the code and holds.

| Finding | What changed |
| --- | --- |
| AR-001 (Requirement Gap) | New UC-012, AC-013, DEC-008: in the Windows app Desktop Control has no Install; its own window says "This computer runs Windows." AC-010, DEC-007, QR-001 corrected. The sentence without a desktop is now "AutoByteus does not see a desktop here.", true for a server, SSH and Windows |
| AR-002 | The user's desktop: `UserDesktop`, `services/user-desktop.ts`, `userDesktop`, `UserDesktopGql`, a glossary entry. "Desktop session" was taken too (`GLOSSARY.md:635`) |
| AR-003 | One read of the host per request, passed on; a running read is shared |
| AR-004 | `docker/wsl/check-archive.sh` in the inventory, with the Windows check |
| AR-005 | The row is added |

- Intended behavior changed: Yes, for the Windows app. It follows from the user's words ("When the environment is not
  satisfied, it's basically disabled, the user cannot install it"), so approved by the Solution Designer within the
  direction; the user was told in the Solution Designer's conversation, 2026-12-26.
- Supplement: `screens/card-states.png` drawn again with the Windows card.
- The founder's word for the releases: DEC-009.
- Size and risk unchanged: `Medium`, `High`. Route: `/architecture_reviewer`, round 2. Remaining gaps: none.

**Evidence only, 2026-12-26, after SR-003:** the user himself confirmed the releases of this ticket; his words are in DEC-009. Nothing else changed.
