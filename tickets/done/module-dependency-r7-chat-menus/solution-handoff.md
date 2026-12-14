# Architecture Design Complete · autobyteus-100 (Task 98 Round 7) · module-dependency-r7-chat-menus

2026-12-14 UTC · SR-002 · task_size **Small**, architectural_risk **Low**.

## Request and approval
- User, 2026-12-14: "you decide … just follow the same approach and do it slowly and steady … it will gradually improve our code base architecture". Next item of autobyteus-98's ranked plan: rank 4, first cut. Project Task Manager created **autobyteus-100** (part of 98); its done-when and constraints are adopted verbatim (investigation-notes "Initial Request").
- Requirements SR-001 approved by the Solution Designer within the user's direction.
- **Standing user rules:** architecture review before implementation and an independent code review before merge (DEC-004); finalize without asking once reviews and validation pass, no release (DEC-005). Task 100 adds: re-fetch before the merge; tell the Project Task Manager the merge commit.

## Workspace
- Worktree /home/autobyteus/workspace/.codex/worktrees/module-dependency-r7-chat-menus, branch codex/module-dependency-r7-chat-menus, base origin/personal 4d7ac9f562f97fced3f83d7f5911ba2452bb2c2b.
- Ticket folder /home/autobyteus/workspace/.codex/worktrees/module-dependency-r7-chat-menus/tickets/in-progress/module-dependency-r7-chat-menus.

## Scope
- `git mv autobyteus-web/components/chat/chatComposerMenus.ts autobyteus-web/utils/chat/chatComposerMenus.ts` (import-free pure helpers, content unchanged); repoint 8 import specifiers (2 composables, 5 components incl. 3 in run-settings, the spec); add an `initialsFor` parity test (the one export no test calls).
- Measured beforehand in a throwaway worktree (evidence/SD-01): components/chat ↔ composables/agentInput and ↔ composables/chat removed at depths 2 and 3; 0 new pairs (the run-settings importers included); depth 1 unchanged, as the analysis predicted.
- No behavior, data or contract change; no shim at the old path.

## Expected output
- Architecture Reviewer: independent review of design-spec.md against the requirements; in particular the leaf home (DEC-002) and the spec staying put (DEC-003).
- Then, on pass: implementation with proofs AC-001–004, independent code review, API/E2E validation, delivery. Finalize per DEC-005 (re-fetch before the merge). No release. No user nodes or real data.

## Package
- /home/autobyteus/workspace/.codex/worktrees/module-dependency-r7-chat-menus/tickets/in-progress/module-dependency-r7-chat-menus/solution-handoff.md
- /home/autobyteus/workspace/.codex/worktrees/module-dependency-r7-chat-menus/tickets/in-progress/module-dependency-r7-chat-menus/requirements-doc.md
- /home/autobyteus/workspace/.codex/worktrees/module-dependency-r7-chat-menus/tickets/in-progress/module-dependency-r7-chat-menus/investigation-notes.md
- /home/autobyteus/workspace/.codex/worktrees/module-dependency-r7-chat-menus/tickets/in-progress/module-dependency-r7-chat-menus/design-spec.md
- /home/autobyteus/workspace/.codex/worktrees/module-dependency-r7-chat-menus/tickets/in-progress/module-dependency-r7-chat-menus/solution-revision-record.md
- /home/autobyteus/workspace/.codex/worktrees/module-dependency-r7-chat-menus/tickets/in-progress/module-dependency-r7-chat-menus/evidence/SD-01-move-experiment-cycle-check.log

## Route
get_handoff_rules: Architecture Design Complete, Small / Low matches the direct rule (→ /implementation_engineer). The user explicitly requires the Architecture Reviewer before implementation, so the package goes to /architecture_reviewer now; implementation starts from its pass handoff. Nothing goes to implementation in parallel.
