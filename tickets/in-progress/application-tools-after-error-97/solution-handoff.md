# Handoff: application tools after an error (autobyteus-97)

- **Result:** `Architecture Design Complete`; `task_size=Medium`, `architectural_risk=High` → architecture review
- **Urgent:** the user's installed application is affected now.
- **Request:** Project Task autobyteus-97 from `/project_task_manager`: a live application run keeps its application tools after an error; a mended error is no failure; a run that goes on working counts as attached again.
- **Approval:** requirements `SR-004`, approved by the Solution Designer within the direction, user informed. The user approved the work on 2026-12-26. No open decision.
- **Workspace:** `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-97-application-tools-after-error`, branch `fix/autobyteus-97-application-tools-after-error`, base `origin/personal` @ `a7fef927d4`; to be finalized into `origin/personal`. Dependencies are installed (Node 22: `~/.nvm/versions/node/v22.23.2/bin`). The SDK packages' untracked `dist/` stays out of commits.
- **Documents:** this folder: `requirements-doc.md`, `investigation-notes.md`, `design-spec.md`, `solution-revision-record.md`, `follow-ups.md`, `evidence/reproduction.test.ts.txt`

## This round (SR-004)

Corrects CR-001 of the code review (CRR-001). The rest of the change is implemented and passed that review.

- An `ERROR` that names no effect is a failure; only `diagnostic` is mended.
- A paused compaction of a team member is told, once for each pause, from `COMPACTION_BLOCKED`.
- To implement: three rows of the team table in `team-run-lifecycle-observer.ts`, one old test line, three test cases, one paragraph in `application_orchestration.md`.
- Workspace now: branch HEAD `27a851b1e5` before this commit; `origin/personal` has moved on to `402992cdf6`.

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
- Done when: proved for a team and a single agent on a real node, merged, AutoByteus beta released, cleaned up, follow-ups recorded.

## Route

`get_handoff_rules`: High risk → `/architecture_reviewer`.
