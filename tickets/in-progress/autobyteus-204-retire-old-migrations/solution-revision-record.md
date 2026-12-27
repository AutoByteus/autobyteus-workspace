# Solution Revision Record — autobyteus-204

| Revision | Phase | Trigger | Prior | Current | Affected | Result |
|---|---|---|---|---|---|---|
| SR-001 | Requirements | Task reopened 2026-12-27 | N/A | Ready for Approval | UC-001..005, REQ-001..007 | First baseline; DEC-001, DEC-002 asked of the user |
| SR-002 | Requirements | The user's answer, 2026-12-27 | Ready for Approval | Approved | DEC-001, DEC-002, DEC-003; UC-003, UC-004; REQ-003 to REQ-006 | v1.5.14, hard cut |
| SR-003 | Design | Architecture investigation | N/A | Ready | All REQ | Design complete; Large / High |
| SR-004 | Design | Architecture review round 1 (ARCH-REV-001) | Ready | Ready | REQ-001, REQ-002, REQ-003, REQ-005 | AR-001 to AR-003 resolved; Large / High unchanged |
| SR-005 | Mixed | The PM put FU-004 into this Task, 2026-12-27 | Approved / Ready | Approved / Ready | REQ-007, AC-009 | Test repair added; Large / High unchanged; no new architecture review |
| SR-006 | Mixed | The PM: the short-folders test, and the order with autobyteus-978, 2026-12-27 | Approved / Ready | Approved / Ready | AC-004 | Second test repair added; this ticket merges before 978 |

## SR-001 — first requirements baseline

- Classification: Initial Baseline. The October records (SR-001..005 of the cancelled ticket) are history and linked from the investigation notes.
- Evidence: sizes recomputed; five probes on synthesized data.
- Changed from October: the recommendation for older data is to keep using the folder, not to move it and start empty.
- Approval: none yet. Design, classification and handoff: N/A.
- Next: the user's answer to DEC-001 and DEC-002, then architecture design.

## SR-002 — the user's decision: v1.5.14, hard cut

- Classification: Refinement; intended behavior changed from SR-001's recommendation.
- Trigger: the user, 2026-12-27: "You will decide which version is the best. So then we will do this hard cut ... If you think of 5.14 is the best version, then let's go for it." and "For people who haven't upgraded, we don't care about them."
- Changed: no notice, no seven kept migrations, no history-list fix for very old data. The waiting states of four features are removed (DEC-003, within the direction).
- The Task's older line "loses no data" for older data is replaced by this decision: the way in is v1.5.21.
- Approval: the user, SR-002 requirements.

## SR-003 — architecture design

- Classification: Initial design. Intended behavior changed: No.
- Evidence: the 72 IDs equal the order file of the v1.5.14 tag exactly; gate consumers and test users traced (investigation notes, Architecture Investigation).
- Result: `design-spec.md`; task size Large, architectural risk High.
- Follow-up recorded: FU-001.
- Next: independent architecture review.

## SR-004 — architecture review round 1

- Classification: Design Impact. Intended behavior changed: No; the approval of SR-002 stands.
- Trigger: `design-review-report.md`, ARCH-REV-001 (Fail), findings AR-001, AR-002, AR-003. All three pass the reality check.
- AR-001: shape 12 of `token-usage-earlier-usage-startup.e2e.test.ts` takes over the restore refusal; `blocked-team-root-reason-probe.mjs` is removed. A prototype showed that both hold.
- AR-002: `resetCollaborationRunHistoryCatalogState` and `resetTeamRunHistoryCatalogState` are removed with their test calls.
- AR-003: the missing files are in the tables, and the search in step 5 is wider.
- Reviewer's suggestion taken: the capability values go in step 2, with the gates.
- Also changed: v1.5.21 is tagged with the same 82 migrations, so ASM-001 is confirmed, the merge hold is lifted, and the branch holds the tag. AC-007 can run now.
- Sections changed in `design-spec.md`: Investigation Evidence, Target File Mapping, Tests, Documents, Removal Plan, Change Sequence, Risks, Design Walk, Guidance.
- Next: architecture review round 2.

## SR-005 — FU-004 is part of this Task

- Classification: Refinement (scope added by the Task). Product behavior changed: No.
- Trigger: `/project_task_manager`, 2026-12-27, and its Task comment: fix the two Team cases of `context-file-storage-runtime.e2e.test.ts` here, in their own commit; if they still fail on the member's own stream, stop and report a product fault.
- Changed: REQ-007, AC-009 and the guardrail in the requirements; one row in the design's test table; the answer about autobyteus-708 Round 2 in the investigation notes.
- Approval: the Solution Designer, within the Task's direction; the user informed in the conversation.
- Review: ARCH-REV-002 still covers the design. This adds one test repair and no product code, so it goes straight to implementation.
- For delivery: the report says what this ticket means for autobyteus-708 Round 2 (investigation notes). The worktrees `context-file-cases-708` and `context-file-cases-708-delivery` are not ours and are not deleted.

## SR-006 — the short-folders upgrade test, and the order with autobyteus-978

- Classification: Refinement (scope added by the Task). Product behavior changed: No.
- Trigger: two messages of `/project_task_manager`, 2026-12-27.
- The migration `20261204_application_short_folders` stays, so its test is repaired, not removed: AC-004 names it, and the design's test table says how.
- Order: this ticket merges first; autobyteus-978 adapts afterwards on its own branch. Nothing here changes for it.
- Approval: the Solution Designer, within the Task's direction; the user informed in the conversation.
- Review: ARCH-REV-002 still covers the design; test files only.
- For delivery: tell the Solution Designer as soon as this is in `personal`; 978 waits for it.
