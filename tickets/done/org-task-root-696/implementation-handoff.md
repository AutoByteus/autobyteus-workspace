# Implementation Handoff — org-task-root-696 (autobyteus-696)

## Upstream Artifact Package

- Upstream review applicability and handoff-rule result: Small / Low, direct. Next: `/api_e2e_engineer`.
- Requirements doc: `requirements-doc.md` (REQ-001, REQ-002; AC-001…AC-004), SR-001.
- Investigation notes: `investigation-notes.md`.
- Solution revision record: `solution-revision-record.md`.
- Design spec: `design-spec.md`.
- Supplemental: `follow-ups.md` (FU-001, the PM's audit of other Org-member lookups; not built here).
- Design review report / architecture review revision record: `N/A — not applicable`.

## Current Implementation Summary

- Implementation cycle: `Initial`. Revision `IR-001` (`implementation-revision-record.md`). Related solution revision: SR-001.
- **The rule** is in `src/agent-collaboration/delegation/listed-top-run.ts`: `listedTopRunOf(tree, containers)`. A delegated run's row is listed in the view of its tree's top (SR-080). When that top is a unit run of an Org (`containers.containedInOf(top)`), it is that Org run, `{ kind: "agent_org", runId }` (CM-3: a unit's rows are listed in its container's view).
  - It reads the unit's own metadata through the container directory (cached there). So it holds after a restart too, which `containerOfSync` (containers read since start) would not.
  - `DelegationIndex.topOf` is unchanged, as are its other readers.
- **The wiring:** the Project Task service's `topRun` resolver (`compositions/collaboration-composition.ts`, in `composeCollaboration`) uses it. The resolver is async now (`TaskTopRunResolver` returns a Promise), so `buildTaskRootView`, `ProjectTaskViews` (`projectTask`, `taskWithoutProject`, `root`) and the two Temp-task reads in `ProjectTaskService` await it. No route, contract shape or stored data changed.
- **The web:** no change. `isTaskRootTopRunListed` already finds an `agent_org` top in `agentOrgHistory`. SDV-06 confirms the click opens the worker (Checks).

## Routing Classification (Mandatory)

- Task size `Small`, architecture risk `Low`, from `design-spec.md`. `Confirmed`: one resolver, its specs, and the async ripple through the root view's builders.
- Selected route: `Direct API/E2E`. Lightweight self-review: `Yes`. New design impact: `None`.

## Reviewed Behavior Implementation Trace

| Requirement | Where | Proof |
| --- | --- | --- |
| REQ-001 / AC-002 | `listed-top-run.ts`; `collaboration-composition.ts`; `task-root-view-builder.ts`, `project-task-views.ts`, `project-task-service.ts` (await) | `listed-top-run.test.ts`: an agent unit, a Team unit and a run at any depth below a unit are listed in the Org; Agent and Team tops are unchanged. `project-change-feed.e2e.test.ts` through the real composition: the Org case now asserts `topRun = { agent_org, <Org run> }`, and a new case does the same for a Team unit (an Org with a mounted Team, `/crew/manager` delegating). `settledTask` requires the feed to equal the GraphQL snapshot, so the feed carries the same value. Red with the base resolver, green with the fix; the whole file is 8/8 |
| REQ-001 / AC-001 | the web, unchanged | SDV-06, all 12 openings (Checks) |
| REQ-002 / AC-003 | — | SDV-06 on `cb5e1c80f3` and `dc9df13941` (Checks) |

- Scope Guardrail kept: `Yes`. Only the Task card's `topRun`; FU-001 is not built.

## Key Files Or Areas

- New: `autobyteus-server-ts/src/agent-collaboration/delegation/listed-top-run.ts` and its spec.
- Changed: `collaboration-composition.ts`, `task-root-view-builder.ts`, `project-task-views.ts`, `project-task-service.ts`. Specs: `task-root-view.test.ts` (awaits the builder), `tests/helpers/explicit-host-collaborators.ts` (an async `topRun`), `project-change-feed.e2e.test.ts`.

## Known Risks

- `containedInOf` reads a unit's metadata file the first time it is asked (then cached). A Task list now waits on that read for each root whose top has not been asked yet.

## Legacy / Compatibility Removal Check

- No compatibility path added; no dead code left in the touched files.

## Persisted Data Transition Check (When Applicable)

- `Not Affected`.

## Checks Run

| Check ID | Command Or Steps | Commit Tested | Environment | Code It Exercises | Behavior / Criteria IDs | Result | Evidence Files | Look For |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| IMP-01 | `vitest run tests/unit/agent-collaboration/delegation/listed-top-run.test.ts tests/unit/projects/`; `pnpm -C autobyteus-server-ts typecheck` | the fix (this commit's tree) | macOS, Node 22, `env -i` | `listed-top-run.ts`, the root view builders | AC-002 | Pass: 4/4 new, 308/308 projects unit; typecheck PASS at 969 | `evidence/implementation/IMP-01-unit-specs.log` | `Tests 308 passed`, `[typecheck] PASS` |
| IMP-02 | `RUN_AGY_FAILURE_E2E=1 ANTIGRAVITY_CLI_COMMAND=<worktree>/autobyteus-server-ts/tests/fixtures/agy-failure-cli.mjs vitest run tests/e2e/projects/project-change-feed.e2e.test.ts` (`-t "Org"`, then the whole file) | red: the base resolver (`DelegationIndex.topOf` alone) put back in the composition; green: the fix | same | the composition's resolver, the Task service, GraphQL and the `/ws/projects` feed | AC-002 | Red: both Org cases fail (`expected { kind: 'agent', … } to deeply equal { kind: 'agent_org', … }`). Green: both pass; the whole file is 8/8 | `evidence/implementation/IMP-02-feed-topRun.log` | `× Org root` (red); `Tests 8 passed (8)` |
| IMP-03 | `node autobyteus-web/tests/e2e/stopped-delegator-views-probe.mjs --cases SDV-06` under `env -i`, each on its own worktree's install, server build and probe | `cb5e1c80f3` (before autobyteus-29); `dc9df13941` (its merge); the fix | Chrome, isolated nodes | the Task card's opening, end to end | AC-003, AC-001 | `cb5e1c80f3`: Pass, 12/12. `dc9df13941`: **Fail on the Org only**: its Task row never shows `data-openable="true"`, while agent and Team delegators open 8/8. The fix: Pass, 12/12, with no web change | `evidence/implementation/IMP-03-sdv06/` (summary, the three runs' facts, the red screenshot, the fix's four Org openings) | `org: … "opened"` ×4 on the fix |

- Base merged this round: `No` (the branch is on `origin/personal` `b624aea78f`).
- **AC-003:** the regression is `dc9df13941` (autobyteus-29's merge), as the investigation read it.
- Not run, and why: the web's whole suites and the server's whole suites. The web is unchanged, and the server change is one resolver whose specs and feed e2e ran. TESTING.md has API/E2E run whole suites once per ticket (AC-004).
- Stopped before handing off: nothing of mine is running. The scratch bisect worktrees (`/tmp/sd696/before`, `/tmp/sd696/after`) are removed.

## API / E2E Still Required

- AC-004's whole suites once per ticket; the Projects panel's unit specs (the web is unchanged).
