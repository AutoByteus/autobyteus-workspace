# Handoff to architecture review: autobyteus-1016

- Package: `autobyteus-1016-request-user-action`; Task autobyteus-1016 in Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`
- Result: `Architecture Design Complete`; solution revision SR-016: SR-015 (the answer to CR-005) with AR-010 and AR-011 of ARCH-REV-003 resolved
- Task size: **Large**. Architectural risk: **High**. Reasons and escalation trigger in `design-spec.md`
- Route: independent architecture review (`/architecture_reviewer`); a pass goes on to implementation
- Workspace: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-1016-request-user-action`, branch
  `codex/autobyteus-1016-request-user-action`, base and finalization target `origin/personal`, not pushed
- Requested by: `/project_task_manager` (run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`), with the user's words

## What it is

One tool, `request_user_action`, for every agent the user can write to: it asks questions, has files reviewed, or asks for an act. The chat shows a
card, his answer is his ordinary message, a small hand in the lists shows who waits. On the computer and the phone, across restarts.

## Approval

- The tool's input: the user, 2026-12-30. The hands: the user, 2026-12-30.
- The card and the UI specification: the Solution Designer's pass, by the user's word: "After you review, if it's a pass, then it's an automatic pass
  from my side."
- The rest of the behavior: the Solution Designer within the Task's direction; the user was told.

## Documents

In `tickets/in-progress/autobyteus-1016-request-user-action/`: `requirements-doc.md`, `investigation-notes.md`, `solution-revision-record.md`,
`design-spec.md`, `follow-ups.md`, `evidence/`. The UI specification:
`/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/request-user-action-1016/ui-ux-spec.md`
(commit e7851bae there; screens beside it in `visual-references/`).

## State of the ticket

SR-013 passed your review (ARCH-REV-002), was implemented and passed source review (CRR-002). API/E2E failed on one case: an archive on the computer leaves the
form open on the phone. The code reviewer placed it in the design (CRR-003, CR-005) and named five points to settle. All of them are answered in D-15.
SR-014 held two decisions for validation and changed no design.

## What changed since SR-015

| Finding | Where |
| --- | --- |
| AR-010 no reason for a refused run | D-15 "He reads why"; three files and codegen in Target Mapping; interface, tests, documents; UC-016, REQ-018, AC-019, DEC-022 |
| AR-011 two sentences | D-15: the guard looks one step down (FU-005 for the rest); only the Workspaces view reads six. The investigation notes too |

## What changed since SR-013

| Point of CR-005 | Answer, in D-15 |
| --- | --- |
| All kinds of runs | The notice comes from `DelegatedWorkGuard`, which every archive and delete passes, also for each unit of an Org |
| Runs below the archived one | They are put away with it; after a delete they get their own rows and keep their requests |
| Stop is not archive | The notice follows the act; no stored state is read |
| The row of an older run | The rule that needed the request is removed. The Runs view and the phone read every run; what stays in the Workspaces view is as today for every older run |
| Keep or end | End, as delete does (DEC-021) |

Also new: a Task closed by the node that delegated a run here left the form open too (the feed asks `ClosedDelegations`). AR-008 and AR-009 are written in.
Requirements: only UC-010 and REQ-011 name the form, as AC-009 did; DEC-021. `docs/design-cases.md` Case 100.
Since SR-016 also UC-016 with REQ-018, AC-019 and DEC-022.

## Worth a hard look

1. The group archive of an agent now goes through the guard, so it refuses a run whose delegated agent works, as every other archive does. That is a change of
   behavior outside the tool, made because an agent could otherwise ask under a run that has no row.
2. `UserActionRequests` hears a delete from the guard now, and no longer from `deletedRuns`.
3. The removal of `lackedRunIds`, and the row that stays in the Workspaces view.

## Limits

- Public repository: name no private application. No change to an application. No release without the user's word.
- Claude's and Grok's own question tools stay off.
- Commit `3569cbb876` (autobyteus-54) is a source, not a branch to merge; the investigation notes name the bundle.

## Open risks

- DEC-019: the measurement with real models on the finished build waits for the user's yes or no; it does not hold up this review.
- Numbers of design cases: `origin/personal` has another Case 98 by now; Delivery renumbers ours when it merges.
- ASM-001: the native runtime was not tried with a real model, because the test vault does not run.
- The card was tried in a phone-size browser, not on a real phone with its keyboard.
- `computer_id` was not part of the measurement of unprompted use.
