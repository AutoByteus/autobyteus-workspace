# Investigation Notes

## Meta

- Package: `org-task-root-696`. Task autobyteus-696, the urgent follow-up FU-003 of autobyteus-688: SDV-06 (Org) red on the base.
- Worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/org-task-root-696`, branch `codex/org-task-root-696`, base `origin/personal` @ `b624aea78f`.
- Bisect worktrees (scratch, removed at the end):
  - `/tmp/sd696/before` = `cb5e1c80f3`, the first parent of `dc9df13941`;
  - `/tmp/sd696/after` = `dc9df13941`.

## The failure

`stopped-delegator-views-probe.mjs` SDV-06 (CR-461-076 / SR-080: "a worker opens from its Task's card", every delegator kind × worker kind × {Workspace panel, Projects page}):
- Agent and Team delegators open on all four paths.
- The Org delegator's Task row never shows a root with `data-openable="true"`.
- The same happens on `fd23fe4326` and on 688's branch (688's evidence).

It was green at autobyteus-461 (2026-11-17, "6 of 6 opened").

## The code path (read on `origin/personal`)

1. **Web.** `autobyteus-web/utils/projects/taskRootPresentation.ts` `presentTaskRoot`: `openable = started && !closed && topListed`. `isTaskRootTopRunListed(history, root.topRun)`:
   - an `agent_org` top must be in `agentOrgHistory`;
   - an `agent` top must be among the **standalone** agent runs of `workspaceGroups`;
   - an `agent_team` top must be among the Team runs.

   SR-080: the card opens its worker where the worker's row lives, which is the view of its tree's top.
2. **Server.** `TaskRootView.topRun` is built in `projects/services/task-root-view-builder.ts:66` from the resolver `topRun: (run) => tree.topOf(...)` (`compositions/collaboration-composition.ts:211`). `DelegationIndex.topOf` (`delegation-index.ts:98`) walks up the run's **delegation** parents only, never its container.
3. **The Org model since autobyteus-29** (org-teams-follow-definition, merged `dc9df13941`, 2026-11-22): an Org run is a **container** of unit runs. Under CM-3 "a delegation's delegating run is the unit run", and "the view, rows and history compose the units into today's Org" (`collaboration_model.md` CM-3, its row at line 298).
4. **Therefore,** for a Task an Org's manager delegates:
   - the delegating run is the manager's unit run (`{ kind: "agent" }`), which no delegation has a parent above, so `topOf` returns the unit run itself;
   - the web looks for it among standalone agent runs, but unit runs are listed inside their Org (the history composes them);
   - so `topListed` is false and the root is never openable.

   Before autobyteus-29 the delegating run was the Org run (`agent_org`), whose top is itself and which is in `agentOrgHistory`. That is why 461's run was green.

## Hypothesis to confirm

- The regression is `dc9df13941` (autobyteus-29). Confirm with SDV-06 (Org) on `/tmp/sd696/before` (expected green) and `/tmp/sd696/after` (expected red).
- The right behavior is what SR-080 and CM-3 together say: the Org's view lists its units' rows, so the card should find the worker in the **Org's** view. The product is wrong, not the probe. A user cannot open, from the Projects panel or page, a worker that an Org started.
- Fix direction (to design after confirmation): the root view's "top" for a unit run is its container. The row lives in the container's composed view.
