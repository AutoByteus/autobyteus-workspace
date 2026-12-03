# Implementation Handoff

## Upstream Artifact Package

- Upstream review applicability and handoff-rule result: direct route (Medium / Low); the next stage is `/api_e2e_engineer`.
- Requirements doc: `tickets/in-progress/org-lookups-704/requirements-doc.md` (REQ-001…004, AC-001…004).
- Investigation notes: `tickets/in-progress/org-lookups-704/investigation-notes.md`.
- Solution revision record: `tickets/in-progress/org-lookups-704/solution-revision-record.md` (SR-001).
- Design spec (required on every route): `tickets/in-progress/org-lookups-704/design-spec.md`.
- Supplemental task artifacts: none.
- Design review report: `N/A — not applicable`.
- Architecture review revision record: `N/A — not applicable`.
- Triggering rework report, revision record, or evidence, when applicable: N/A.

## Current Implementation Summary

Each lookup was reproduced with a real Org: the design's setup, an Org whose manager delegates an Agent worker and a Team worker, each a Project Task. The base and the fix were run on desktop and phone.

- **L-2 (REQ-001): not reproduced. No change.**
  - **Desktop:** across six openings no Org member or worker became a top-level row. The openings: the Org, its manager's row, each worker's row, and each Task's card from the Projects panel. Each was read from the Runs view.
  - **Phone:** the same across four reads (listed, the Org, the manager's member view, the worker's view).
  - The store rule in `topLevelRunSources.ts` would count an Org unit's context if one were in the agent contexts store. No path puts one there today: Org members live in the Org's context; the run-history sync opens only runs listed among agent definitions; the delegated-runs store owns opened workers.
  - The path the lead had in mind was most likely the Task card. Before autobyteus-696, a Task an Org unit delegated had its `topRun` = the unit run (kind `agent`), and the card opened it with `openAgentRun`. 696 made `topRun` the Org, and the card now uses the Org's inspect action. That is inferred from the code (`useTaskRootNavigation.ts`) and was not run on a pre-696 commit.
  - Per the design (fix only what reproduces), no store change was made. Two probe cases keep it proven: SDV-08's L-2 and the phone's MSP-704-1.
- **L-3 (REQ-002): missing, not broken. Built.**
  - The Org's tree (`AgentOrgRunMemberTree.vue`) never passed a Task to its delegated rows, so an Org-delegated worker had no Task summary and no "Show Task in Projects". This held at `dc9df13941^`, at `829c46cb22^` (461) and since the locator came (`6bd2b694a8`, 10-11).
  - The fix wires the same composable as the Agent and Team trees (`useTaskWorkerTasks`), about seven lines in its owner, with no new model. Without a right panel, the worker's row opens first, as clicking it does.
  - A red spec came first.
- **L-1 (REQ-003): right.**
  - The Projects view matched the server's `projectRunHistory` before, after the stop and after the deletion: the Project's own Agent run is listed, and no Org. Both stop and delete were done from the Org's row. After each, every Task's line on the Projects page opened its worker.
  - An Org stop isn't one of the actions the Projects re-read watches. That changes nothing, since no Project lists an Org.
  - **An Org has never been startable under a Project:** no Org run input has ever had a `projectId`, and Project runs (347, `2f3cb2f411`) are Agent and Team runs only. This is recorded as the founder's product question in FU-001; nothing was built.
  - A delete waits for the runs the Org delegated (REQ-007, `agent-org-run-service.ts` `guarded`), so the case stops the workers first. With a worker running, the UI shows "Failed to delete Agent Org history. Please try again.", by design.
- **FU-004 (REQ-004):**
  - The `TaskRootView.topRun` comment in `src/projects/domain/models.ts` states the Org case (`listedTopRunOf`) and drops the "null when the tree is not known" clause; no producer returns null (`task-root-view-builder.ts:69`).
  - `docs/modules/projects.md` lists `displayName` and `openTarget {runKind, runId, agentRunId, nodeId?}`, checked against the GraphQL `TaskRootView`/`TaskRootOpenTarget` (`api/graphql/types/project-tasks.ts:54–77`).

Revision references:

- Implementation cycle: `Initial`
- Implementation revision record: `tickets/in-progress/org-lookups-704/implementation-revision-record.md`
- Current implementation revision ID: `IR-001`
- Related solution revision IDs: SR-001
- Related architecture-review, code-review, API/E2E and delivery revision IDs: N/A
- Triggering finding IDs: N/A (696's FU-001, FU-004)

## Routing Classification (Mandatory)

- Task size: `Medium`
- Architecture risk: `Low`
- Design classification section / evidence reference: `design-spec.md`, Task Size And Architectural Risk
- Classification confirmed or changed: `Confirmed`
- Evidence and rationale for confirmation or change: one small web change in an existing owner (the Org tree), a comment and a doc paragraph, and probe cases. No new model of Org units, and nothing that lists Orgs under Projects.
- Selected route: `Direct API/E2E`
- Lightweight implementation self-review completed for the direct route: `Yes`
- New design impact or escalation trigger: `None`

## Reviewed Behavior Implementation Trace

| Behavior ID | Approved Change / Preserved Outcome | Implemented Production Path / Key Files | Result / Notes |
| --- | --- | --- | --- |
| REQ-001 / AC-001 | No stray top-level row from an Org member's or worker's view, desktop and phone | none (not reproduced); `tests/e2e/stopped-delegator-org-lookups-cases.mjs` (SDV-08 L-2), `tests/e2e/mobile-stopped-delegator-cases.mjs` (MSP-704-1) | Pass on the base and the head |
| REQ-002 / AC-002 | "Show Task in Projects" from an Org-delegated worker: board chosen, card highlighted | `autobyteus-web/components/workspace/history/AgentOrgRunMemberTree.vue`; spec `WorkspaceAgentOrgDelegatedRows.spec.ts`; SDV-08 L-3 | Red on the base (spec and probe), green |
| REQ-003 / AC-003 | Projects view right after an Org stop and removal; Orgs under a Project stated | SDV-08 L-1; FU-001 | Pass; never startable under a Project (FU-001) |
| REQ-004 / AC-004 | The two doc spots | `autobyteus-server-ts/src/projects/domain/models.ts` (comment), `autobyteus-server-ts/docs/modules/projects.md` | Checked against `listed-top-run.ts`, `task-root-view-builder.ts` and the GraphQL type |

- Changes stayed within the requirements doc's Scope Guardrail: `Yes`

## Key Files Or Areas

- `autobyteus-web/components/workspace/history/AgentOrgRunMemberTree.vue`: `useTaskWorkerTasks`, `:task`, `@locate-task`.
- `autobyteus-web/components/workspace/history/__tests__/WorkspaceAgentOrgDelegatedRows.spec.ts`: the L-3 case.
- `autobyteus-web/tests/e2e/stopped-delegator-org-lookups-cases.mjs` (new; SDV-08), registered in `stopped-delegator-views-probe.mjs` (the default case list).
- `autobyteus-web/tests/e2e/mobile-stopped-delegator-cases.mjs` (MSP-704-1) and the case list in `mobile-shell-probe.mjs`'s header.
- `autobyteus-server-ts/src/projects/domain/models.ts` (comment only); `autobyteus-server-ts/docs/modules/projects.md`.

## Important Assumptions

- On the phone, Task summaries don't locate: Projects isn't on the phone (`useTaskWorkerTasks`, `isFeatureAvailableInRuntime('projects')`). L-3 is a desktop behavior.

## Known Risks

- **L-2:** the store rule itself is unchanged. A future path that opens an Org unit's run as a standalone agent run would show a stray row. SDV-08 and MSP-704-1 would catch that on the paths they open.

## Task Design Health Assessment Implementation Check

- Reviewed change posture: reproduce first; fix only what reproduces.
- Reviewed root-cause classification: L-2 not reproduced (removed by 696, as inferred); L-3 a missing wiring since the locator came; L-1 right.
- Reviewed refactor decision: `No Refactor Needed`.
- Implementation matched the reviewed assessment: `Yes`.
- If challenged, routed as `Design Impact`: `N/A`.
- Evidence / notes: `evidence/implementation/IMP-00-summary.log`.

## Legacy / Compatibility Removal Check

- Backward-compatibility mechanisms introduced: `None`
- Legacy old-behavior retained in scope: `No`
- Dead code in the touched files and modules removed (Core Principle 7): `Yes` (none found)
- Dead code found elsewhere, added to `follow-ups.md`: None
- Shared structures remain tight: `Yes` (the existing composable, no new shape)
- Canonical shared design guidance was reapplied during implementation: `Yes`
- Deviations from a design principle decided during implementation: `None`
- Changed source implementation files stayed within proactive size-pressure guardrails: `Yes`.
  - `AgentOrgRunMemberTree.vue` grew by 7 lines.
  - The SDV probe was already over 500 lines (716). Its new case went into its own module, so the probe grew only by its registration (+12).
- Notes: none.

## Persisted Data Transition Check (When Applicable)

- Approved decision: `Not Affected`.

## Environment Or Dependency Notes

- Every probe ran under `env -i` with an allowlist and a fresh HOME, with test data only. No Docker.
- Builds: the server (`setup/server-build.log`) and the phone bundle (`setup/mobile-web-build.log`), from this worktree.
- Evidence is kept in the ticket's `evidence/` folder, not in `/tmp` (the PM's notice of 2026-12-02).

## Checks Run

The checks ran on this round's tree: base `12ee8f0e34` plus this round's changes, which are the round's commit. The base runs had the component change stashed. The details and key lines are in `evidence/implementation/IMP-00-summary.log`.

| Check ID | Command Or Steps | Commit Tested | Environment | Code It Exercises | Behavior / Criteria IDs | Result (`Pass`/`Fail`) | Evidence Files | Look For |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| IMP-01 | `stopped-delegator-views-probe.mjs --cases SDV-08` | base component | macOS, headless Chrome, env -i | the Org tree, run lists, Projects view | AC-001…003 | L-2 Pass, L-3 Fail (red), L-1 Pass | `evidence/implementation/IMP-01-sdv08-base/` | `the agent worker's row in the Org's tree has no Task summary` |
| IMP-02 | `vitest run --maxWorkers=2 WorkspaceAgentOrgDelegatedRows.spec.ts [TaskWorkerTaskSummaryHosts.spec.ts]` | base component / this round's commit | macOS, env -i | `AgentOrgRunMemberTree.vue` | REQ-002 | red 1 failed, then 10 passed | `IMP-02-org-tree-spec-red.txt`, `IMP-02-org-tree-spec-green.txt` | `Tests  10 passed (10)` |
| IMP-03 | `mobile-shell-probe.mjs --cases=MSP-704-1` | this round's commit (the phone bundle has no change of this round that touches its run list) | macOS, phone bundle, paired headless Chrome, env -i | the phone run list | AC-001 | Pass | `IMP-03-msp-704-1/`, `IMP-03-msp-704-1.console.txt` | `MSP-704-1 Pass`; `strays: []` |
| IMP-04 | the whole `stopped-delegator-views-probe.mjs` | this round's web change, before SDV-08's own fixes | as IMP-01 | Org, Team and Agent delegator views | regression | SDV-01…07 Pass | `IMP-04-sdv-whole/` | `SDV-03 Pass`, `SDV-06 Pass`, `SDV-07 Pass` |
| IMP-05 | `stopped-delegator-views-probe.mjs --cases SDV-08` | this round's commit | as IMP-01 | as IMP-01 | AC-001…003 | Pass (L-2, L-3, L-1, browser) | `IMP-05-sdv08-head/` | `sdv-08-l3-agent-located.png`, `sdv-08-l3-team-located.png` |
| IMP-06 | `pnpm -C autobyteus-web typecheck` | this round's commit | macOS, env -i | the web package | — | Pass | `IMP-06-web-typecheck.log` | `production errors: 0`, `[typecheck] PASS` |

- Base merged this round: `No`
- Not run, and why:
  - The server's typecheck and build: the server change is a doc comment only.
  - The whole phone probe: only MSP-704-1 is this ticket's. The phone's other cases exercise nothing this round changed.
- **Load rule:** one heavy run at a time, with no wait loop. The 1-minute load was 23–80 from other work; each run's load is in its probe output. The runs were single cases, except the whole SDV probe (IMP-04, started at 44).

## Frontend Rendered-Result Check (When Applicable)

- Affected surfaces / journeys: the Workspace page's Org tree; each delegated worker's row now shows its Task's one-line summary, as the Agent and Team trees do.
- Approved UI/UX, interaction, requirement, or design references: REQ-002; the shared `WorkspaceDelegatedRunRow`/`TaskWorkerTaskSummary` (delegated-copy-task-locator).
- Existing design system, shared components, and adjacent product surfaces reviewed: `AgentRunTaskRows.vue`, `WorkspaceTeamExecutionTree.vue`.
- Testing guideline or development / preview instructions and rendered surface used: the probe's Nuxt dev frontend with a built backend, at 1440 × 1100.
- States, layouts, viewports, and interactions inspected:
  - the Agent and Team worker rows with their summary;
  - clicking the summary: the panel's board and the highlighted card (`sdv-08-l3-*-located.png`);
  - a Team worker's member row has none.
- Visual or interaction issues found and corrected: none in the product.
- Check IDs with the supporting evidence, and remaining unverified states or limitations: IMP-05. The phone shows summaries without locating (by design).

## Downstream Coverage Hints / Suggested Scenarios

- SDV-08 and MSP-704-1 on this commit; the whole SDV probe (now eight cases).
- "Show Task in Projects" on a page without a right panel: the worker's row opens first. That is covered by the spec, not by a probe.

## API / E2E / Executable Coverage Investigation And Execution Still Required

- API/E2E's own validation of AC-001…AC-004 on this commit.
