# Handoff: Architecture Design Complete (SR-003)

- Package: `turn-failure-error-and-continue`, Project Task `autobyteus-83` (Project `project_f34a9537-07d7-449a-b78f-16368f1aa619`), requested by `/project_task_manager` from the user's (Ryan's) report of 2026-12-09 and his added scope (Task comment, 2026-12-09).
- Classification: `Architecture Design Complete`; `task_size` Large; `architectural_risk` High (see design-spec.md, Task Size And Architectural Risk).
- Route: `/architecture_reviewer` (handoff rule for Large or High).
- Worktree: `/home/autobyteus/workspace/.codex/worktrees/turn-failure-error-and-continue`, branch `codex/turn-failure-error-and-continue`; base `origin/personal` at `211d405d3e` (personal has since moved to `0d5ff8db68` with records-only commits of autobyteus-752); finalization target `origin/personal`.
- Ticket folder: `/home/autobyteus/workspace/.codex/worktrees/turn-failure-error-and-continue/tickets/in-progress/turn-failure-error-and-continue/`

## Original request and goals

The user's Codex team member hit Codex's usage limit and showed "Stopped" with no error on phone and desktop; continuing needed a typed filler message. Done when: the failure shows where the user looks (status not "Stopped", the message and what to do, desktop and phone, Model Routing on or off); the failed turn continues without typing, safely for irreversible actions; from the failure itself the user switches the run or member to another usable runtime/model without Settings, ideally switch-then-continue in one flow. Constraint: never touch the user's Job Application Team run.

## Approval basis

- Requirements: `requirements-doc.md` at SR-002, approved by the Solution Designer within the direction (no `Needs user` decision); user informed (SR-001 on 2026-12-09; SR-002 on 2026-12-10, including the two cuts DEC-010/DEC-011 already told to him on 2026-12-09).
- Design: no user approval required by the direction.
- Behavior-defining supplements: none.

## What to review

- `design-spec.md` (SR-003): the data contract (run event `TURN_FAILED`, `<memoryDir>/turn_failures.jsonl`, `CONTINUE_TURN` on the agent, team and org streams, `fallbackLaunchSuggestion` query), spines DS-001..DS-008, ownership overlap check, status census (eight sites), dependency rules, the renamed in-place switch with a nullable cause, deviations (two over-limit files get 1–3 wiring lines), design walk.
- Evidence: `investigation-notes.md` ("Architecture Investigation Findings"; unknowns U-001..U-003), probes PRB-001/PRB-002 in `probes/`.

## Open risks and uncertainty

- U-001 (why the user's phone said "Stopped") narrowed but not reproduced; the design covers every `offline` site; implementation reproduces it first.
- Escalation triggers (design spec): a census site without its agent's memory directory; native `ASSISTANT_COMPLETE` without `is_error` or turn id on the run event; any needed change to Model Routing's behavior.
- R-001: the agent judges what it already did (DEC-002); the platform never replays the request and runs no tool.

## Follow-ups

`follow-ups.md`: FU-001 (sending agent not told of a recipient's failed turn), FU-002 (Continue/Switch on a peer node's run). Not sent yet; sent when the ticket leaves the team.

## Expected output

An architecture review result per the reviewer's workflow.

## Route record

- 2026-12-10: sent to `/architecture_reviewer` (run `architecture_reviewer_c80d98a6906d477c8800b4550c3a4722`), delivered.
- 2026-12-10: autobyteus-44's designer (run `solution_designer_fd58bc01341d4f5ca916aa658a4ab3a9`) was not running; the FU-001 takeover and the REQ-005 coordination note went to `/project_task_manager` to pass on.
