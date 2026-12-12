# Handoff: Architecture Design Complete (SR-004, revised package)

- Package: `turn-failure-error-and-continue`, Project Task `autobyteus-83` (Project `project_f34a9537-07d7-449a-b78f-16368f1aa619`), requested by `/project_task_manager` from the user's (Ryan's) report of 2026-12-09 and his added scope.
- Classification: `Architecture Design Complete`; `task_size` Large; `architectural_risk` High. Route: `/architecture_reviewer`.
- Supersedes: `handoff-architecture-review-sr-003.md` (SR-003; its web part was marked provisional pending the Product design). Review this package as a whole at SR-004. Any review artifacts from SR-003 apply only to the basis they covered.
- Worktree: `/home/autobyteus/workspace/.codex/worktrees/turn-failure-error-and-continue`, branch `codex/turn-failure-error-and-continue`; base `origin/personal` at `211d405d3e`. `personal` has since moved to `526161cb80`, adding autobyteus-88 (tool-argument handling in `autobyteus-ts/src/tools`, the project-task, computer and send_message_to parsers) and autobyteus-752 records. That doesn't touch this design's area, but implementation rebases or merges first.
- Ticket folder: `/home/autobyteus/workspace/.codex/worktrees/turn-failure-error-and-continue/tickets/in-progress/turn-failure-error-and-continue/`

## What changed since SR-003

The user's decisions in the Product review and in the Solution Designer's conversation, 2026-12-10 (requirements SR-004; DEC-015):
- RI-1: the switch picker lists only models that can run now.
- RI-5: the continue notice is one sentence, "Continue the task where it was left off.", with no quoted request.
- RI-7: that sentence is shared with Model Routing's continue notice.
- RI-6 and "yes one rule": a collapsed "Show the full message" on every row whose input carried the hand-over. That covers the continue row after a switch, Model Routing's continue row, and the user's message after a Settings switch (new UC-015, REQ-011).
- Q-1: the button stays "Switch model".

Design consequences, in design-spec.md (Ownership Map):
- the shared `CONTINUE_TEXT`;
- the input `preface` on row payloads and traces, under one rule `prefaceShownWithInput`;
- the native runtime keeps a failed call's accepted input (REQ-006, AC-017), plus a provider message-sequence check;
- `FailedTurnContinuation` no longer reads the request.

## Approval basis

- Requirements SR-004: SR-001/SR-002 approved by the Solution Designer within the direction, with the user informed; SR-004 is the user's own decisions.
- Behavior-defining supplement: the Product UI/UX spec, `Approved` 2026-12-10, `/home/autobyteus/workspace/autobyteus-web-prototype/tickets/done/turn-failure-error-and-continue/ui-ux-spec.md` (design `0ac618ab`). Its Implementation Fidelity Boundary says what is normative: the card, the buttons, the form, the status, and the rows' texts and order. Notice rows follow the product's current row.
- User approval of the design: not required.

## Open risks and escalation triggers

Listed in design-spec.md (Task Size And Architectural Risk). New in SR-004:
- a provider that refuses two adjacent user messages where merging them would change their meaning;
- a writer of an input trace that cannot see the input's metadata.

U-001 (why the phone said "Stopped") is narrowed, not reproduced; implementation reproduces it first.

## Follow-ups

`follow-ups.md`: FU-001 (the sending agent is not told), FU-002 (Continue on peer runs), FU-004 (now Task autobyteus-89). FU-003 became autobyteus-88, now done.

## Context

The beta release autobyteus-91 waits for this ticket (the user's decision, 2026-12-10).
