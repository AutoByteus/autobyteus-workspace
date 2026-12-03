# Investigation Notes

## Meta

- Package: `org-lookups-704`. Task autobyteus-704: autobyteus-696's FU-001 (three web lookups that may not recognize an Org member's run since autobyteus-29's `dc9df13941`) and FU-004 (two stale doc spots).
- Worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/org-lookups-704`, branch `codex/org-lookups-704`, base `origin/personal` @ `8b912c1ee4`.

## Leads per lookup (code read; to be reproduced)

| # | Lookup | What it decides | Lead |
| --- | --- | --- | --- |
| L-1 | `stores/projectRunsStore.ts:122` `projectsListing` (used at `:153`) and `stores/projectRunsProjection.ts:94` | Which Project to read again after a run is stopped or removed. The Projects page's run list per Project | (a) After a stop or removal of an Org or Org-member run, the id matches no Project listing, so **every** loaded Project is read again (`listing.size ? … : Object.keys(snapshots)`). That is a wider read, not a wrong result. (b) A Project's run snapshot has only `agentDefinitions` and `teamDefinitions`, so **an Org started under a Project is never in that Project's run list**. Was that so before 29 as well? Then it is not a regression but an open product question. Check whether an Org can be started under a Project at all |
| L-2 | `stores/topLevelRunSources.ts:17` (users: `runListStore.ts:20`, `runHistoryNavigationStoreActions.ts:29`) | Which open contexts are top-level rows of the Workspace and phone run tree | An open agent context is included when its run is listed among standalone agents **or is not a delegated run**. An Org member's unit run is neither listed nor delegated, so **its open context would be added as a stray top-level agent row** whenever a member's view is open (684 and 688's member views). **The most likely user-visible regression** |
| L-3 | `stores/taskLocatorStore.ts` `locate(task, openRun)` | "Show Task in Projects" from a worker's summary | It chooses the board by `task.projectId` and opens the worker's own run, so an Org-member-delegated worker probably works. Prove it |

## FU-004 (docs)

- `autobyteus-server-ts/src/projects/domain/models.ts`: the doc comment on `TaskRootView.topRun` is stale for the Org case, and its "null when the tree is not known" clause describes nothing the only producer does.
- `autobyteus-server-ts/docs/modules/projects.md`: the Task root field list omits `displayName` and `openTarget`.
