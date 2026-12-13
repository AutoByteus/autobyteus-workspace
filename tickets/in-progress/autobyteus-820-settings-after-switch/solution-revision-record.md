# Solution revision record — autobyteus-820

| Revision | Phase | Trigger | Prior | Current | Coverage | Result |
| --- | --- | --- | --- | --- | --- | --- |
| SR-001 | Requirements + Design | Task 820, plus the founder's switch-form request and release request (2026-12-13) | N/A | Requirements Approved; Design Ready; Medium / High | UC-001..008, REQ-001..009, AC-001..010, DEC-001..005 | To architecture review |

## SR-001 (2026-12-13)
- **Trigger:**
  - the Task ("fix it now");
  - the founder in this conversation: the switch form's missing settings and look; "lets go with your reasonable solution design"; "this tickets needs new release".
- **Approval:** the requirements were approved within the Task's direction and the founder's words (DEC-001..003 are his; DEC-004/005 are the Solution Designer's, with him informed).
- **Evidence:** E1–E11, all `Read`. The reproduction is design step 0.
- **Design:** see [design-spec.md](design-spec.md).
  - A committed in-place switch reports its launch change, as a Save does.
  - Settings follows its run's change notice.
  - The switch form uses `RunSettingsCard`'s model and settings rows, and the switch carries the chosen settings (`switch_to.llm_config`).
- **Classification:** task_size Medium, architectural_risk High (a shared strict wire schema and the switch path of every root kind).

## Product Design Requested (2026-12-13)
- **Trigger:** the founder: "could you send to product design to work on the design first".
- **Sent to:** `/product_team` with [product-design-request.md](product-design-request.md). It covers the switch form's model and settings, Settings after a switch, and the lock line.
- **Impact:** the UI parts of design-spec.md (DS-002's note behaviour, DS-003) are pending the approved Product result. The architecture review of SR-001 is put on hold until the design is revised to it. The server parts (DS-001, `switch_to.llm_config`) are unchanged.
