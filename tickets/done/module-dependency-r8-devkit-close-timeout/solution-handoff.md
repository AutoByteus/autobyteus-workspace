# Architecture Design Complete · autobyteus-101 (Task 98 Round 8) · module-dependency-r8-devkit-close-timeout

2026-12-14 UTC · SR-002 · task_size **Small**, architectural_risk **Low**.

## Request and approval
- User, 2026-12-14: "you decide … just follow the same approach and do it slowly and steady". Next cut of autobyteus-98's ranked plan, rank 4, "devkit process lifetime". Project Task Manager created **autobyteus-101** (part of 98); its done-when and constraints are adopted verbatim (investigation-notes "Initial Request"), including **no devkit publish, version or tag this round**.
- Requirements SR-001 approved by the Solution Designer within the user's direction.
- **Standing user rules:** architecture review before implementation and an independent code review before merge (DEC-004); finalize without asking once reviews and validation pass, no release (DEC-005). Task 101 adds: re-fetch before the merge; tell the Project Task Manager the merge commit.

## Workspace
- Worktree /home/autobyteus/workspace/.codex/worktrees/module-dependency-r8-devkit-close-timeout, branch codex/module-dependency-r8-devkit-close-timeout, base origin/personal 0de9c32a7c04ade59cd30a387ae02a91406ffc99.
- Ticket folder /home/autobyteus/workspace/.codex/worktrees/module-dependency-r8-devkit-close-timeout/tickets/in-progress/module-dependency-r8-devkit-close-timeout.

## Scope
- Lines 1–27 of `autobyteus-application-devkit/src/development/development-process-lifetime.ts` (`ProcessShutdownTimeoutError`, `closeWithinTimeout`) move verbatim to a new import-free `src/engine/close-within-timeout.ts`. development-process-lifetime.ts imports them from engine. The engine controller imports from `./close-within-timeout.js`. Direct primitive tests cover pass-through of other errors, the cleared timer, the error name and message, and the 15 000 ms default.
- Measured beforehand (evidence/SD-01): development ↔ engine removed at depths 1, 2 and 3 (totals 94→93, 229→228, 263→262), 0 new. This is the series' first depth-1 reduction.
- No behavior or public API change (exports are `.` only). DESIGN.md:504 stays true, so no rule-file edit.

## Expected output
- Architecture Reviewer: independent review of design-spec.md, in particular the split line and home (DEC-002) and test placement (DEC-003).
- Then, on pass: implementation with proofs AC-001–004, independent code review, API/E2E validation, delivery. Finalize per DEC-005 (re-fetch before the merge). No release, publish, version or tag. No user nodes or real data.

## Package
- /home/autobyteus/workspace/.codex/worktrees/module-dependency-r8-devkit-close-timeout/tickets/in-progress/module-dependency-r8-devkit-close-timeout/solution-handoff.md
- /home/autobyteus/workspace/.codex/worktrees/module-dependency-r8-devkit-close-timeout/tickets/in-progress/module-dependency-r8-devkit-close-timeout/requirements-doc.md
- /home/autobyteus/workspace/.codex/worktrees/module-dependency-r8-devkit-close-timeout/tickets/in-progress/module-dependency-r8-devkit-close-timeout/investigation-notes.md
- /home/autobyteus/workspace/.codex/worktrees/module-dependency-r8-devkit-close-timeout/tickets/in-progress/module-dependency-r8-devkit-close-timeout/design-spec.md
- /home/autobyteus/workspace/.codex/worktrees/module-dependency-r8-devkit-close-timeout/tickets/in-progress/module-dependency-r8-devkit-close-timeout/solution-revision-record.md
- /home/autobyteus/workspace/.codex/worktrees/module-dependency-r8-devkit-close-timeout/tickets/in-progress/module-dependency-r8-devkit-close-timeout/evidence/SD-01-split-experiment-cycle-check.log

## Route
get_handoff_rules: Architecture Design Complete, Small / Low matches the direct rule (→ /implementation_engineer). The user explicitly requires the Architecture Reviewer before implementation, so the package goes to /architecture_reviewer now, and implementation starts from its pass handoff.
