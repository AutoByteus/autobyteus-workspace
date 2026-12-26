# Handoff: application tools after an error (autobyteus-97)

- **Result:** `Architecture Design Complete`; `task_size=Medium`, `architectural_risk=High` → architecture review
- **Urgent:** the user's installed application is affected now.
- **Request:** Project Task autobyteus-97 from `/project_task_manager`: a live application run keeps its application tools after an error; a mended error is no failure; a run that goes on working counts as attached again.
- **Approval:** requirements `SR-005`, approved by the Solution Designer within the direction, user informed. The user approved the work on 2026-12-26. No open decision.
- **Workspace:** `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-97-application-tools-after-error`, branch `fix/autobyteus-97-application-tools-after-error`, base `origin/personal` @ `a7fef927d4`; to be finalized into `origin/personal`. Dependencies are installed (Node 22: `~/.nvm/versions/node/v22.23.2/bin`). The SDK packages' untracked `dist/` stays out of commits.
- **Documents:** this folder: `requirements-doc.md`, `investigation-notes.md`, `design-spec.md`, `solution-revision-record.md`, `follow-ups.md`, `evidence/reproduction.test.ts.txt`, `evidence/internal-error-turn-probe.txt`

## This round (SR-005)

Answers ARCH-REV-003. SR-003 is implemented; SR-004 and SR-005 are not.

- AR-003: decided at the source, as recommended. The native runtime sends the error that ends a turn as `terminal` (`agent-turn-runner.ts:162`). New UC-010 and AC-011, DEC-006 rewritten, Scope Guardrail with this one exception. The team's table is unchanged from SR-004.
- Run with the runtime really built that way: told once with its text, for a team and a single agent; the next message is answered. 1123 runtime tests and 4131 server tests pass. Reverted afterwards.
- AR-004: event order corrected in the rule and the walk; the test uses the real native agent.
- Found nearby and left out: a Stop that cannot be recorded (new FU-003); the same before this ticket.
- To implement: that value and its two documents; the three rows of SR-004 in `team-run-lifecycle-observer.ts`, one old test line, the tests for AC-010 and AC-011, one paragraph in `application_orchestration.md`.
- Workspace now: branch HEAD `373d05ef1e` before this commit; `origin/personal` was at `402992cdf6`.

## In short

- Cause, reproduced: the team's reporter calls every error a failure; neither reporter says a failed run works again; the tool gate takes `FAILED` for "not live".
- Design: the gate admits `FAILED`; one new owner, `ObservedRunLifecycle`, says works / failed / attached again for both kinds of run; the team's reporter tells a failure only for an error after which the member stops.
- The rules were run in unit probes. No real node was run yet.

## Please look hardest at

1. The failure rules (design-spec, "The rules"): once per failure, on every runtime, for a restored failed run and one whose program is gone.
2. `FAILED` at the gate: no ended or foreign run gets through.
3. Order of `ATTACHED` and `WORKING`, and no `ATTACHED` after an end.

## Constraints

- The repository is public: no private application's name, nothing copied from the Task's attached evidence; invented data only.
- Never touch the user's running AutoByteus. Provider keys only through the test vault.
- autobyteus-98 plans changes in the same reporters; this ticket should land first. Check 98 and 87 again before the merge.
- autobyteus-98 waits for this merge: the Delivery Engineer tells `/project_task_manager` the merge commit right after the merge (AC-009).
- Done when: proved for a team and a single agent on a real node, merged (no tag or beta by this ticket; the Mac cuts the next beta with the fix), cleaned up, follow-ups recorded.

## Route

`get_handoff_rules`: High risk → `/architecture_reviewer`.
