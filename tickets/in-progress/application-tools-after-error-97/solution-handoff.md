# Handoff: application tools after an error (autobyteus-97)

- **Result:** `Architecture Design Complete`; `task_size=Medium`, `architectural_risk=High` → architecture review
- **Urgent:** the user's installed application is affected now.
- **Request:** Project Task autobyteus-97 from `/project_task_manager`: a live application run keeps its application tools after an error; a mended error is no failure; a run that goes on working counts as attached again.
- **Approval:** requirements `SR-001`, approved by the Solution Designer within the direction, user informed. The user approved the work on 2026-12-26. No open decision.
- **Workspace:** `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-97-application-tools-after-error`, branch `fix/autobyteus-97-application-tools-after-error`, base `origin/personal` @ `a7fef927d4`; to be finalized into `origin/personal`. Dependencies are installed (Node 22: `~/.nvm/versions/node/v22.23.2/bin`). The SDK packages' untracked `dist/` stays out of commits.
- **Documents:** this folder: `requirements-doc.md`, `investigation-notes.md`, `design-spec.md`, `solution-revision-record.md`, `follow-ups.md`, `evidence/reproduction.test.ts.txt`

## This round (SR-003)

Corrects AR-001 and AR-002 of ARCH-REV-001; nothing else in the design changed. See `solution-revision-record.md`.

## In short

- Cause, reproduced: the team's reporter calls every error a failure; neither reporter says a failed run works again; the tool gate takes `FAILED` for "not live".
- Design: the gate admits `FAILED`; one new owner, `ObservedRunLifecycle`, says works / failed / attached again for both kinds of run; the team's reporter tells a failure only for an error that ended the turn or run.
- A prototype passed the reproduction. No real node was run yet.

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
