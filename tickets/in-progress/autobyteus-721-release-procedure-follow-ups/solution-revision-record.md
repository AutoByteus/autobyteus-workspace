# Solution Revision Record — autobyteus-721

## Revision Index

| SR | Date | Kind | Status after |
| --- | --- | --- | --- |
| SR-001 | 2026-12-03 | Requirements baseline + design | Requirements Approved; Architecture Design Complete |
| SR-002 | 2026-12-03 | Approval-authority correction (constraint) | Unchanged; RELEASE.md merge held for the founder |

## Revision Entries

### SR-001 — Baseline: the signing gate checks the commit to tag, reviewed versions; asset count; Windows checks by hand

- **Trigger:** Task autobyteus-721 (FU-719-01…04), from `/project_task_manager`, 2026-12-03.
- **Prior status:** N/A.
- **Evidence:**
  - Reproduced: the gate's witness at head is v1.5.14-beta.6; with a temporary version-2 pin it is v1.5.15-beta.8.
  - Measured: 13 releases were checked against v1.5.14-beta.6; 28/28 published Linux records verify; 27 assets per release.
- **IDs:** BEH-001…006, UC-001…004, REQ-001…009, AC-001…010, DEC-721-01…06.
- **Canonical sections written:** all of `requirements-doc.md`, `investigation-notes.md`, `design-spec.md`; `docs/design-cases.md` Case 38.
- **Approval:** Solution Designer within the direction; user informed in the conversation. DEC-721-01 reads the Task's "fails when the pipeline differs from what was witnessed" as "nothing unreviewed is tagged, and the witness ran reviewed code", because exact equality would deadlock after every reviewed change. Reported to the PM. RELEASE.md wording awaits the PM's yes at delivery.
- **Classification:** Medium / High (a security gate's acceptance rules).
- **Routing:** per the handoff rules.
- **Remaining gaps:** AC-008 may be provable only after the merge.

### SR-002 — RELEASE.md needs the founder's own yes

- **Trigger:** PM message, 2026-12-03. The PM corrects its Task text: the founder did not delegate the RELEASE.md yes/no. A project rule file changes only with his yes. The PM puts the three RELEASE.md changes (design-spec "RELEASE.md Wording") to him. The PM has no objection to the design, DEC-721-01 included.
- **Prior status:** Requirements Approved; Architecture Design Complete (SR-001), in architecture review.
- **Changed:** requirements-doc status line and REQ-009; design-spec RELEASE.md heading and Change Sequence step 4, with the assessment that the code can merge without the RELEASE.md commit.
- **Approval impact:** none on the intended behavior. The constraint now names the right approver. The wording itself is unchanged.
- **Design / review / routing impact:** none for review or implementation. Delivery must not merge the RELEASE.md commit before the PM passes on the founder's answer. If the code part merges alone, delivery says so at delivery.
