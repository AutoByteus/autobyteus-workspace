# Solution Handoff

- Package: `autobyteus-950-controlled-node-actions` (Task autobyteus-950, Project project_a1377344-25db-482a-97cc-ecfdb0fb495a, delegated by `/project_task_manager` for the user)
- Result: `Architecture Design Complete`, SR-004. `task_size=Large`, `architectural_risk=High`
- Workspace: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-950-controlled-node-actions`, branch `codex/autobyteus-950-controlled-node-actions`, base `19397e0ec8`, finalization target `origin/personal` (104 commits ahead on 2026-12-25; only two documents of the touched area changed there). Nothing is committed
- Approval: requirements SR-004. The record correction within the direction; the visible design by the user's rule that it is approved when the Solution Designer's review passes (words in `product-design-review.md`). No decision waits for the user
- UI/UX specification: `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/controlled-paired-nodes-950/ui-ux-spec.md`, pictures VIS-01 to VIS-44 beside it (start with VIS-02). Reference: `npx nuxt dev --host 127.0.0.1 --port 3950` in that repository

## Request

The user paired his two computers, then added the other one under Controlled nodes with its access code. It had no button to open its window and no Remove, and was called a teammate's. Expected: a computer he controls shows both, however it was paired. He then asked for a UI design by the Product Team before the build goes on. That design is approved.

## What changed since the last review (SR-002, ARCH-REV-001)

- Unchanged: the correction of the pairing record on both nodes (DS-001, DS-003, the data contract).
- New: the two lists in their approved look (DS-002), Control on a paired row and the move (DS-004, DS-008), Pair, Unpair and Remove without a note from an old answer (DS-005), computers made here (DS-006), and the split of `NodeRow.vue`.

## Look at first

- DS-004: a node is held out of Controlled nodes until it accepted the code, and only the user's own action announces the move. The app also adds computers in the background through the same function.
- DS-005: what is still true of a reading after an Unpair.
- The ownership of row facts (`useNodeRowState`) and of a running change (`nodeChangeDialogStore.changeOf`).

## Constraints

No release without the user's word. His addresses, computer names, account and screenshot stay out of the repository. His nodes are not changed.

## State of the worktree

It holds the paused implementation of SR-002, not committed: server, connector, stores, tests, `NodeRow.vue`. The implementation engineer is paused and waits for this review.

## Evidence and open points

- Run: the row fault (F-2), the app adding a computer again (F-9). Read in the code only: F-3, F-4, F-8, F-11.
- Not run by anyone: the other node refuses an Unpair (R-2). AC-013 asks the build for it.
- Follow-ups FU-001 to FU-003, none urgent, not sent yet. autobyteus-952 touches the same rows and has no code yet.

It is an older bug: since v1.5.15, reproduced on the row of v1.5.20.

## Route

`/architecture_reviewer` (Large, High). Expected: independent review, then implementation.
