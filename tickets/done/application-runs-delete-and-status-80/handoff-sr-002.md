# Handoff SR-002 — Architecture Design Complete (autobyteus-80)

- From: Solution Designer, 2026-12-09 07:23 CET
- To: Architecture Reviewer (handoff rule: task_size Large / architectural_risk High)
- Task: autobyteus-80 in Project `project_f34a9537-07d7-449a-b78f-16368f1aa619` (assigned by `/project_task_manager`)

## Workspaces

- Platform: `/home/autobyteus/workspace/autobyteus-80`, branch `autobyteus-80-application-run-lifecycle`, base `origin/personal` at `dc9113da0e`; finalization target `personal`.
- Lead Radar: `/home/autobyteus/workspace/autobyteus-lead-radar-80`, branch `autobyteus-80-delete-searches`, base `origin/main` at `246f0ca` (repository AutoByteus/autobyteus-lead-radar); finalization target `main`. Its `node_modules` is an untracked symlink to the main checkout's; never commit it.
- Built server in the platform worktree (`autobyteus-server-ts/dist`) is the clean base build (the SD-02 prototype line was reverted and the server rebuilt).

## Package (absolute paths, folder `tickets/in-progress/application-runs-delete-and-status-80/`)

- `requirements-doc.md` — Approved at SR-001 (Solution Designer within the direction; user informed 2026-12-09).
- `investigation-notes.md` — sources, SD-01 reproduction, architecture rows A-01…A-20, SD-02 prototype.
- `design-spec.md` — Ready, SR-002.
- `solution-revision-record.md` — SR-001, SR-002.
- `follow-ups.md` — FU-001 (listing cannot require a minimum AutoByteus for an additive capability).
- `probes/sd01-application-run-status.e2e.test.ts` — reproduction of the status defect.
- `probes/sd02-application-run-deletion.e2e.test.ts`, `probes/sd02-run.log` — deletion prototype and its output.

## Classification

- task_size `Large`, architectural_risk `High`: new published SDK capability (`agentExecution.delete`); destructive operation over two databases and run memory; the studio's views start observing the application scope's runs (`NodeLiveRuns` via `LateApplicationHost`); change in the shared agent stream handler.

## What to look at first

1. Data contract (design-spec "Data Contract"): `delete(bindingId): Promise<void>`, unknown → resolves; the engine protocol op; the running feed's `agentActivityRevision`; Lead Radar `deleteSearch`.
2. DS-004 order and idempotence across `platform.sqlite` and `orchestration.sqlite`.
3. DS-001: an application's run session binds to the run's stream sequence (not to a looked-up run, A-04), takes no commands; the branch is chosen by `applicationRunOf`, never by a failed General lookup.
4. `NodeLiveRuns` as one owner of "the live run with this ID" across the two scopes; the projection, team projection, team view and run status entry receive it.

## Open with the user (delivery only)

- DEC-004: release order to finish (my recommendation: platform merge → AutoByteus beta → SDK 0.1.3 on npm → Lead Radar merged on `main`, no Lead Radar release without a separate yes). It does not change requirements or design.

## Coordination

- autobyteus-78 (Lead Radar follow-ups, "a search can stay running forever") touches Lead Radar's lifecycle service; this ticket adds a separate `SearchDeletionService` and one repository method. Coordinate if both are in flight.
