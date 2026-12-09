# Handoff SR-003 — Architecture Design Complete (autobyteus-80)

- From: Solution Designer, 2026-12-09 08:35 CET
- To: Architecture Reviewer (handoff rule: task_size Large / architectural_risk High)
- Task: autobyteus-80 in Project `project_f34a9537-07d7-449a-b78f-16368f1aa619` (assigned by `/project_task_manager`)
- Supersedes: `handoff-sr-002.md` (its review was paused on 2026-12-09 07:30 CET; please review SR-003 instead).

## What changed since SR-002

The user decided (DEC-007) to remove the application platform's copy of the run machinery in this ticket instead of adding a combined live-run view (`NodeLiveRuns`, now dropped). One `AgentRunManager` and one `AgentTeamRunManager` hold every run; each run gets a **run execution profile** (General or Application) chosen by the manager from the run's own record (`applicationExecutionContext`). The Application profile is built without integrations and with the app's tools, so the security boundary stays structural. The deletion design (SDK `agentExecution.delete`, host sequence, feed revision, Lead Radar) is unchanged from SR-002.

## Workspaces

- Platform: `/home/autobyteus/workspace/autobyteus-80`, branch `autobyteus-80-application-run-lifecycle`, base `origin/personal` at `dc9113da0e`; finalization target `personal`.
- Lead Radar: `/home/autobyteus/workspace/autobyteus-lead-radar-80`, branch `autobyteus-80-delete-searches`, base `origin/main` at `246f0ca`; finalization target `main`. Its `node_modules` is an untracked symlink; never commit it.

## Package (folder `/home/autobyteus/workspace/autobyteus-80/tickets/in-progress/application-runs-delete-and-status-80/`)

- `requirements-doc.md` — Approved at SR-003 (REQ-001…011, AC-001…018, SCN-001…014, DEC-001…008; DEC-004 open with the user, delivery only).
- `investigation-notes.md` — A-01…A-28; second and third passes (git history of the split, profile-specific pieces, the 25 readers of live runs and their classification, UNK-003).
- `design-spec.md` — Ready, SR-003.
- `use-case-spines.md` — the user asked for this file: every use case's data-flow spine (DS-001…DS-020), ownership across spines with the overlap check, dependencies derived from the spines, owner → file mapping, and validation (works / cleaner than SR-002).
- `solution-revision-record.md` — SR-001…SR-003.
- `follow-ups.md` — FU-001.
- `probes/` — SD-01 reproduction, SD-02 deletion prototype.

## Classification

- task_size `Large`, architectural_risk `High`: the run creation path of every run; the integrations boundary moves from "which copy" to "which profile"; a published SDK capability; a destructive cross-database operation.

## What to look at first

1. `use-case-spines.md` §2 and the design's "Data Contract": the profile is derived from the run's record on every activation (never passed by a caller); a missing Application profile throws, never falls back to General.
2. `use-case-spines.md` §4.2 overlap check and the investigation's classification of the 25 readers of live runs: which see app runs now, and the three explicit rules (planner keeps app teams' members; busy-run recorder and run-ID router exclude app runs).
3. The deviation: two policy instances of `AgentRunService`/`TeamRunService` over the one machinery (design "Task Design Health Assessment").
4. The late attach of the Application profile (Dependency Rules, Principle 16 conditions) and the composition order, identical in the studio and the standalone host.
5. Deletion (DS-003/004/006) as reviewed in SR-002's package.

## Open with the user (delivery only)

- DEC-004 release order (recommended: platform merge → AutoByteus beta → SDK 0.1.3 on npm → Lead Radar merged on `main`; no Lead Radar release without a separate yes).

## Coordination

- autobyteus-78 touches Lead Radar's lifecycle service; this ticket adds `SearchDeletionService` and one repository method.
