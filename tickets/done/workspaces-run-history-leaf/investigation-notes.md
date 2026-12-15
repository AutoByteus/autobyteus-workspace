# Investigation Notes · autobyteus-114 (Task 98 Round 18) · workspaces-run-history-leaf

## Investigation Meta

- Date: 2026-12-15 UTC. Investigator: Solution Designer.
- Worktree `/home/autobyteus/workspace/.codex/worktrees/workspaces-run-history-leaf`, branch `codex/workspaces-run-history-leaf`, created right after `git fetch origin personal` from origin/personal `0c6fd3a63bfb37088f7bd779f8b103748512c91c` (includes autobyteus-848).
- S = `autobyteus-server-ts`.

## Initial Request And Clarifications

- **User:** "Yesss let's only work on dependency ticket let's continue with the next round" (2026-12-15). The standing rule is that I choose each round, one cut at a time.
- **Task autobyteus-114** (part of 98), IN_PROGRESS.
- **DIRECTION, as saved:** "give workspace-manager a local, unexported type `{ isFolderListed(rootPath): Promise<boolean> }`, the Round 11 pattern (autobyteus-106); the composition keeps passing the real ApplicationRunVisibility, which fits the shape."
- **CONSTRAINTS, as saved:**
  - as 101/103/105/106: re-fetch before the merge and tell the manager the merge commit;
  - no rule-file change without the user's yes; no publish, version or tag; no node touched; tests and scratch only;
  - bounded testing; no pausing without the founder's permission.
- **DONE WHEN, as saved:**
  - "(1) workspaces/ no longer imports from run-history/ (including type imports), and the autobyteus-98 module-cycle check shows run-history <-> workspaces removed at depths 1, 2 and 3 with 0 new pairs.
  - (2) Behaviour is unchanged: Workspaces still hides installed applications' folders while 'Show application runs' is off, shown by the existing tests plus a direct test of the injected rule if none pins it. The composition keeps passing the real ApplicationRunVisibility and no other file changes behaviour.
  - (3) The server typecheck is at its baseline and the affected suites pass (workspaces, application-run-visibility, standalone-application-host).
  - (4) Merged on origin/personal, docs synced where they name the module, worktree and branches cleaned up, follow-ups recorded, and the Project Task Manager told the merge commit."

## Source Log And Findings

| ID | Finding | How established |
| --- | --- | --- |
| E1 | `S/src/workspaces/workspace-manager.ts:18` `import type { ApplicationRunVisibility } from "../run-history/services/application-run-visibility.js"` is workspaces' only import of run-history. It is used only as `Pick<ApplicationRunVisibility, "isFolderListed">` (:42 field, :61 `useApplicationRunVisibility` parameter), and the method is called at :208 (`listVisibleWorkspaces`). | `grep -rn run-history src/workspaces`, Read |
| E2 | run-history → workspaces is real: `run-history/services/run-file-change-projection-service.ts:13` (value import of `getWorkspaceManager`) and `run-history/utils/workspace-path-normalizer.ts:1–4` (a multi-line re-export from `workspaces/workspace-path-utils.js`; a one-line search misses it). | Read |
| E3 | `isFolderListed(rootPath: string): Promise<boolean>` (`S/src/run-history/services/application-run-visibility.ts:45`). The studio composition `S/src/compositions/late-application-host.ts:22–32` creates the real `ApplicationRunVisibility` and passes it to `workspaces.useApplicationRunVisibility`. It has no direct test (`git grep late-application-host tests` finds none). The standalone host's call is pinned (`tests/unit/standalone-application-host/standalone-application-host-lifecycle.test.ts:587`). | Read, `git grep` |
| E4 | The injected rule is already pinned directly: `S/tests/unit/workspaces/workspace-manager.test.ts:162–181` ("autobyteus-732: leaves an installed application's folders out … while the visibility rule hides them") passes a plain `{ isFolderListed }`, and checks off, then on, plus opening by ID. The rule itself is pinned by `tests/integration/run-history/application-run-visibility.integration.test.ts:196`. | Read |
| E5 | **Measured** (evidence/SD-01). First in a throwaway worktree on `d8e37e680b`, then again on this base with a throwaway commit (undone): pairs 90→89, 225→224, 259→258; gone: `run-history <-> workspaces` (d1) and `run-history/services <-> workspaces` (d2, d3); 0 new. On the first base: server typecheck at its baseline (848 test-file errors in 275 files; production 0); workspaces, application-run-visibility and standalone-application-host tests 13 files, 79/79. | Run |
| E6 | Docs: `autobyteus-server-ts/docs/modules/workspaces.md:72–74` says the composition "hands it the run history's `ApplicationRunVisibility`, and `listVisibleWorkspaces` asks `isFolderListed`". That stays true. | `git grep` |

## Persisted Data And State Facts

None.

## Supplemental Artifact Inventory

None.

## Assumptions, Unknowns And Risks

- None. The change is type-only, and TypeScript checks the composition's argument against the local shape.

## Requirement Implications

- One type-only change plus a direct test of the studio wiring.

## Notes For Architecture Design

- Same pattern as Round 11 (`private-network/node-visibility.ts` `VisibilitySettings`).
