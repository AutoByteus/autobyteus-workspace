# Architecture Design Complete · autobyteus-103 (Task 98 Round 9) · module-dependency-r9-devkit-standalone-target

2026-12-14 UTC · SR-002 · task_size **Small**, architectural_risk **Low**.

## Request and approval
- User, 2026-12-14: "Next round please", within the standing direction "you decide … follow the same approach and do it slowly and steady". Target: the devkit's last reciprocal pair, development ↔ standalone (noted by Round 8's Architecture Reviewer). Project Task Manager created **autobyteus-103** (part of 98); its done-when and constraints are adopted verbatim (investigation-notes "Initial Request"), including **no devkit publish, version or tag**.
- Requirements SR-001 approved by the Solution Designer within the user's direction.
- **Standing user rules:** architecture review before implementation and an independent code review before merge (DEC-004); finalize without asking once reviews and validation pass, no release (DEC-005). Task 103 adds: re-fetch before the merge; tell the Project Task Manager the merge commit.

## Workspace
- Worktree /home/autobyteus/workspace/.codex/worktrees/module-dependency-r9-devkit-standalone-target, branch codex/module-dependency-r9-devkit-standalone-target, base origin/personal 2bd95c6998750fdf118f10490f58db23273f50f1.
- Ticket folder /home/autobyteus/workspace/.codex/worktrees/module-dependency-r9-devkit-standalone-target/tickets/in-progress/module-dependency-r9-devkit-standalone-target.

## Scope
- `autobyteus-application-devkit/src/standalone/standalone-application-target.ts`: remove the type import of development's `ApplicationDevelopmentProjectState`; type the resolver's `state` input with a type owned in that file that lists only what it reads (`manifest.id`, `outputPackageRoot`). Callers unchanged. Direct resolver tests in `tests/application-devkit.test.mjs`.
- Measured beforehand (evidence/SD-01): development ↔ standalone removed at depths 1, 2 and 3 (devkit 12/28/1 → 12/27/0, no reciprocal pair left; totals 93/228/262 → 92/227/261), 0 new.
- No behavior or public API change. No doc names the module; no rule-file edit.
- Known workaround (autobyteus-49): run the cycle check before the devkit tests, or remove `autobyteus-application-devkit/.tmp-tests/` first.

## Expected output
- Architecture Reviewer: independent review of design-spec.md, in particular the narrowed input versus moving the project-state type (DEC-002) and test placement (DEC-003).
- Then, on pass: implementation with proofs AC-001–004, independent code review, API/E2E validation, delivery. Finalize per DEC-005 (re-fetch before the merge). No release, publish, version or tag. No user nodes or real data.

## Package
- /home/autobyteus/workspace/.codex/worktrees/module-dependency-r9-devkit-standalone-target/tickets/in-progress/module-dependency-r9-devkit-standalone-target/solution-handoff.md
- /home/autobyteus/workspace/.codex/worktrees/module-dependency-r9-devkit-standalone-target/tickets/in-progress/module-dependency-r9-devkit-standalone-target/requirements-doc.md
- /home/autobyteus/workspace/.codex/worktrees/module-dependency-r9-devkit-standalone-target/tickets/in-progress/module-dependency-r9-devkit-standalone-target/investigation-notes.md
- /home/autobyteus/workspace/.codex/worktrees/module-dependency-r9-devkit-standalone-target/tickets/in-progress/module-dependency-r9-devkit-standalone-target/design-spec.md
- /home/autobyteus/workspace/.codex/worktrees/module-dependency-r9-devkit-standalone-target/tickets/in-progress/module-dependency-r9-devkit-standalone-target/solution-revision-record.md
- /home/autobyteus/workspace/.codex/worktrees/module-dependency-r9-devkit-standalone-target/tickets/in-progress/module-dependency-r9-devkit-standalone-target/evidence/SD-01-standalone-experiment-cycle-check.log

## Route
get_handoff_rules: Architecture Design Complete, Small / Low matches the direct rule (→ /implementation_engineer). The user explicitly requires the Architecture Reviewer before implementation, so the package goes to /architecture_reviewer now, and implementation starts from its pass handoff.
