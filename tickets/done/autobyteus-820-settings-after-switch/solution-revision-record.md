# Solution revision record — autobyteus-820

| Revision | Phase | Trigger | Prior | Current | Coverage | Result |
| --- | --- | --- | --- | --- | --- | --- |
| SR-001 | Requirements + Design | Task 820, plus the founder's switch-form request and release request (2026-12-13) | N/A | Requirements Approved; Design Ready; Medium / High | UC-001..008, REQ-001..009, AC-001..010, DEC-001..005 | To architecture review |
| SR-002 | Design (+ supplement) | Product Design Completed (switch-model-settings-820) | Design Ready (SR-001), review held | Design Ready; Medium / High | UC-003, 005, 006; REQ-003/004/005/007/010 | To architecture review |
| SR-003 | Design (+ supplement amendment) | ARCH-REV-001 Fail (AR-001..004) | Design Ready (SR-002), review Fail | Design Ready; Medium / High | UC-001, 003, 005, 007; REQ-003/004/010; DEC-008 | To architecture review |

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

## SR-002 (2026-12-13): the approved Product UI integrated
- **Trigger:** Product Team "Design Completed" (`/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/switch-model-settings-820/ui-ux-spec.md`, revision 262c1cb8, integrated at bb5492ab).
  - Round 1: the founder's feedback (Cancel left, "Switch and continue" right).
  - Round 2: approved by the Solution Designer in his name (DEC-007).
- **Requirements:** the spec is linked as the behavior-defining supplement; the requirement texts are unchanged. Status SR-002.
- **Design:** DS-002 and DS-003 are revised to the spec: the desktop and phone rows, the 512 px card, the button order, the "This run now uses …" note with Save disabled, the phone note row, the "Suggested" group, the removed explanation line, and the "View decision" rule. The server is unchanged.
- **Classification:** Medium / High (unchanged).
- **Next:** architecture review of SR-002. SR-001 was never reviewed (held).

## SR-003 (2026-12-13): ARCH-REV-001 findings resolved
- **Trigger:** ARCH-REV-001 on SR-002 returned Fail with Design Impact (AR-001..004, plus a suggestion).
- **Requirements:** DEC-008 is added (Product's amendment to the note's wording, confirmed by the Product UI/UX Designer). No other requirement changed.
- **Design:** the design spec was rewritten, folding the SR-002 overlay into the body.
  - AR-001: re-read, compare per scope, and act only on a changed launch.
  - AR-002: delegated-row edits are followed by `delegatedLaunchDraftStore`.
  - AR-003: the phone rows take `allowed` and `suggested`; the signal is `isMobileRemoteAccessRuntime()`.
  - AR-004: one body; the note is new, not the existing refresh-required state.
  - The suggestion: the switch task-kind constant moves to the contracts package.
- **Evidence:** E13.
- **Classification:** Medium / High (unchanged).
- **Next:** ARCH-REV-002.
- **Review result (2026-12-13):** ARCH-REV-002 passed SR-003 at 9.95/10. One Low finding, AR-005, was handed to implementation to fix in passing: `followRowChanges` runs on the held tree's rows after the re-read, not on the revision watch. Under the founder's standing rule this Pass is his design approval. The reviewer sent the package to `/implementation_engineer`; there is no Solution Designer handoff.
- **Evidence decision DEC-009 (2026-12-13):** asked by API/E2E. The heavy runs happen on this host once no other work is left, even above load 20: serially, capped, with the load recorded. Basis: the founder's word on 808, applied as on 778. Nothing is waived. Requirements and design are unchanged.
- **DEC-010 (2026-12-13):** the founder told API/E2E to use impact-based testing. Whole suites for unrelated cases are dropped, and the recorded checks are reused. The targeted feature cases, the real UI on desktop and phone, the type gates, the contract dist and the fresh-start desktop build (TESTING.md, contract packages) stay. No acceptance criterion is waived.
