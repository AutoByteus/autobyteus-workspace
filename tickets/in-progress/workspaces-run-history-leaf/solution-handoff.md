# Architecture Design Complete · autobyteus-114 (Task 98 Round 18) · workspaces-run-history-leaf

2026-12-15 UTC · SR-002 · task_size **Small**, architectural_risk **Low**.

## Request and approval
- The user, 2026-12-15: "let's only work on dependency ticket, continue with the next round". The standing Task 98 rule is that I choose each round, one cut per round.
- **Task autobyteus-114** (part of 98), IN_PROGRESS. Its direction, constraints and done-when are adopted verbatim (investigation-notes "Initial Request").
- Requirements SR-001 were approved by the Solution Designer within that direction.
- Standing user rules: architecture review before implementation; independent code review before the merge; finalize without asking; no release. Tell the Project Task Manager the merge commit.

## Workspace
- Worktree /home/autobyteus/workspace/.codex/worktrees/workspaces-run-history-leaf, branch codex/workspaces-run-history-leaf, base origin/personal 0c6fd3a63bfb37088f7bd779f8b103748512c91c.
- Ticket folder /home/autobyteus/workspace/.codex/worktrees/workspaces-run-history-leaf/tickets/in-progress/workspaces-run-history-leaf.
- Install, prisma generate and prepare:shared have been run. The untracked `dist/` folders must never be committed.

## Scope
- `src/workspaces/workspace-manager.ts`:
  - drop the type import of run-history's `ApplicationRunVisibility`;
  - add a local, unexported `FolderListing = { isFolderListed(rootPath): Promise<boolean> }` at the field and the parameter (the Round 11 pattern).
- A new direct test of `createLateApplicationHost`'s wiring (`tests/unit/compositions/late-application-host.test.ts`), with a mutation. Today only the standalone host's call is pinned.
- Optional: one clause in `docs/modules/workspaces.md`.
- Measured (SD-01, twice): pairs 90→89, 225→224, 259→258; 0 new; typecheck at its baseline; affected suites 79/79.

## Expected output
- **Architecture Reviewer:** an independent review of design-spec.md (DEC-002, consumer-declared shape; DEC-003, the wiring test).
- **Then, on a pass:** implementation with AC-001–004, code review, API/E2E validation, delivery and finalization. No release, publish, version or tag. No user nodes or real data.

## Package
- /home/autobyteus/workspace/.codex/worktrees/workspaces-run-history-leaf/tickets/in-progress/workspaces-run-history-leaf/solution-handoff.md
- /home/autobyteus/workspace/.codex/worktrees/workspaces-run-history-leaf/tickets/in-progress/workspaces-run-history-leaf/requirements-doc.md
- /home/autobyteus/workspace/.codex/worktrees/workspaces-run-history-leaf/tickets/in-progress/workspaces-run-history-leaf/investigation-notes.md
- /home/autobyteus/workspace/.codex/worktrees/workspaces-run-history-leaf/tickets/in-progress/workspaces-run-history-leaf/design-spec.md
- /home/autobyteus/workspace/.codex/worktrees/workspaces-run-history-leaf/tickets/in-progress/workspaces-run-history-leaf/solution-revision-record.md
- /home/autobyteus/workspace/.codex/worktrees/workspaces-run-history-leaf/tickets/in-progress/workspaces-run-history-leaf/follow-ups.md
- /home/autobyteus/workspace/.codex/worktrees/workspaces-run-history-leaf/tickets/in-progress/workspaces-run-history-leaf/evidence/SD-01-measure.log

## Route
- `get_handoff_rules`: "Small / Low" matches the direct rule (→ /implementation_engineer).
- The user requires the Architecture Reviewer first, so the package goes to /architecture_reviewer now.
