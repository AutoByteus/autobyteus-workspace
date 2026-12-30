# Handoff to architecture review: autobyteus-1016

- Package: `autobyteus-1016-request-user-action`; Task autobyteus-1016 in Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`
- Result: `Architecture Design Complete`; solution revision SR-012 (adds D-12 and UC-015: `get_agent_status` says that an agent waits for the user)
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

## Worth a hard look

1. D-2: which adapter names an application may not use. A tool of the same name in an application must keep working (UC-011).
2. D-7: what closes a request, and the messages that were queued before the agent asked.
3. D-9: one way to send for four senders, and who gives a draft back after a failure.
4. D-8 and the feed: a waiting run is always listed, one hand on the way to it.
5. D-3 to D-5: how each runtime learns of the tool; no system prompt changes.

## Limits

- Public repository: name no private application. No change to an application. No release without the user's word.
- Claude's and Grok's own question tools stay off.
- Commit `3569cbb876` (autobyteus-54) is a source, not a branch to merge; the investigation notes name the bundle.

## Open risks

- ASM-001: the native runtime was not tried with a real model, because the test vault does not run.
- The card was tried in a phone-size browser, not on a real phone with its keyboard.
- `computer_id` was not part of the measurement of unprompted use.
