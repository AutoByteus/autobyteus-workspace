# Solution Revision Record — autobyteus-737

## Revision Index

| SR | Date | Kind | Status after |
| --- | --- | --- | --- |
| SR-001 | 2026-12-05 | Requirements baseline + design | Requirements Approved; design approved by the founder |

## Revision Entries

### SR-001 — Baseline: name the extension Tailscale; find the network extension by role

- **Trigger:** Task autobyteus-737 from `/project_task_manager`, 2026-12-05. The founder's words: "the extension module currently is very confusing. its actually for tailscale right?"; "first we should refactor obviously".
- **Prior status:** N/A.
- **Evidence:**
  - the published catalog and the 1.0.0 package name the extension "Private Network";
  - the web finds it by id in 3 places and hard-codes "Tailscale" as the label;
  - the server finds it by role;
  - DESIGN.md rules 9 and 10 settle compatibility and the id.
- **IDs:** BEH-001…008, UC-001…005, REQ-001…009, AC-001…010, SCN-001…006, DEC-737-01…07, FU-737-01.
- **Canonical sections written:** all of `requirements-doc.md`, `investigation-notes.md`, `design-spec.md`; `follow-ups.md`.
- **Approval:**
  - Requirements: Solution Designer within the direction, with the founder informed.
  - The design, its wording and the RELEASE.md wording (DEC-737-06) were approved by the founder on 2026-12-05 ("yesss", his answer to the message asking both).
- **Classification:** Medium / Low.
- **Routing:** Medium / Low, so `/implementation_engineer`, per the handoff rules (2026-12-05).
- **Remaining gaps:** none for design. The release steps wait for the founder's word.
